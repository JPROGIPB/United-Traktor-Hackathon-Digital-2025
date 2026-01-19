import React, { useState, useEffect } from "react";
import { useRef } from "react";
import { Row, Col, Card, Button, Badge, Alert, Modal, Form, ListGroup, ProgressBar } from "react-bootstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDoorOpen, faDoorClosed, faLock, faUnlock, faCheck, faTimes, faExclamationTriangle, faClock, faUser, faIdCard, faVideo, faHistory, faCog, faShieldAlt, faKey } from "@fortawesome/free-solid-svg-icons";
import { fetchDoorStatus, lockDoor, unlockDoor, setEmergencyMode as setEmergencyModeRemote, fetchEmergencyMode as fetchEmergencyModeRemote, sendRestartCommand } from "../services/DoorService";
import { fetchAccessLogs } from "../services/AccessLogService";
import { getDatabase, ref, onValue } from 'firebase/database';
import { db } from '../config/firebase';
import { fetchGuestRequests, bulkApproveRequests, bulkRejectRequests } from "../services/GuestRequestService";

const SmartDoorControl = () => {
  // Data Pintu - Hanya satu pintu
  const [door, setDoor] = useState({
      id: 1,
    name: "Pintu Utama",
    location: "Lobby Utama",
    status: "locked",
    accessLevel: "Level 2+",
    lastAccess: "",
    lastUser: "",
    batteryLevel: null,
    connection: "online",
  });

  // Door status dari Firebase
  const [doorStatus, setDoorStatus] = useState(false); // false = locked, true = unlocked
  const [loading, setLoading] = useState(false);

  // Emergency mode state
  const [emergencyMode, setEmergencyMode] = useState(false);

  // Real-time guest requests for list section only (no local toasts)
  const [pendingRequests, setPendingRequests] = useState([]);

  // Data Access History (subscribe to real access logs)
  const [accessHistory, setAccessHistory] = useState([]);

  // subscribe to device_monitoring battery info (take first device if available)
  useEffect(() => {
    const dbRef = ref(db, '/device_monitoring/');
    const unsub = onValue(dbRef, (snap) => {
      const val = snap.val() || {};
      // Prefer known device ID if present
      const preferredId = 'D076C955B594';
      let deviceNode = null;
      if (val[preferredId]) deviceNode = val[preferredId];
      else {
        const keys = Object.keys(val);
        if (keys.length > 0) deviceNode = val[keys[0]];
      }
      if (deviceNode) {
        // battery may be under /battery/percentage or battery_percentage
        const batt = Number(deviceNode.battery?.percentage ?? deviceNode.battery_percentage ?? deviceNode.battery_pct ?? deviceNode.battery?.percent ?? -1);
        // last_access object written by ESP: {granted, method, name, timestamp, uid}
        const lastAccessObj = deviceNode.last_access ?? deviceNode.lastAccess ?? null;
        const lastUser = lastAccessObj?.name ?? deviceNode.last_valid_user ?? "";
        const lastAccessTime = lastAccessObj?.timestamp ? new Date(Number(lastAccessObj.timestamp)).toLocaleString() : deviceNode.last_access_time ?? "";
        const wifiConnected = deviceNode.wifi_connected ?? deviceNode.wifi?.connected ?? deviceNode.wifi_connected === undefined ? true : deviceNode.wifi_connected;
        setDoor((prev) => ({
          ...prev,
          batteryLevel: batt >= 0 ? batt : prev.batteryLevel,
          lastUser: lastUser || prev.lastUser,
          lastAccess: lastAccessTime || prev.lastAccess,
          connection: wifiConnected ? 'online' : 'offline',
        }));
      }
    });
    return () => unsub();
  }, []);

  // Selected door dan modal
  const [selectedDoor, setSelectedDoor] = useState(null);
  const [showDoorModal, setShowDoorModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // Add ESP modal
  const [showAddESPModal, setShowAddESPModal] = useState(false);
  const [newLink, setNewLink] = useState("");
  const [newESP, setNewESP] = useState({
    espId: "",
    name: "",
    location: "",
    accessLevel: "Level 1",
  });

  // Calibration modal / state
  const [showCalibModal, setShowCalibModal] = useState(false);
  const [calibIp, setCalibIp] = useState("");
  const [calibUser, setCalibUser] = useState("admin");
  const [calibPass, setCalibPass] = useState("admin123");
  const [calibStatus, setCalibStatus] = useState({
    calibrating: false,
    step: 0,
    rfid: false,
    touch1: false,
    touch2: false,
    webcam: false,
    relay: false,
    score_percent: 0,
  });
  const [calibPolling, setCalibPolling] = useState(false);
  const calibPollRef = useRef(null);

  // Listen to Firebase door status changes
  useEffect(() => {
    const unsubscribe = fetchDoorStatus((status) => {
      setDoorStatus(status);
      setDoor((prev) => ({
        ...prev,
        status: status ? "unlocked" : "locked",
      }));
    });

    return () => unsubscribe();
  }, []);

  // Listen to Firebase emergency mode changes
  useEffect(() => {
    const unsubscribe = fetchEmergencyModeRemote((isEmergency) => {
      setEmergencyMode(isEmergency);
    });

    return () => unsubscribe();
  }, []);

  // Subscribe to guest_requests in Firebase for list updates
  useEffect(() => {
    const unsubscribe = fetchGuestRequests((requests) => {
      const waiting = (requests || []).filter((r) => (r.status || "waiting") === "waiting");
      setPendingRequests(waiting);
    });

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  // Subscribe to access logs
  useEffect(() => {
    const unsub = fetchAccessLogs((logs) => {
      setAccessHistory(logs);
    });
    return () => {
      if (unsub && typeof unsub === 'function') unsub();
    };
  }, []);

  // Fungsi Badge
  const getDoorStatusBadge = (status) => {
    switch (status) {
      case "locked":
        return <Badge bg="danger">Terkunci</Badge>;
      case "unlocked":
        return <Badge bg="success">Terbuka</Badge>;
      case "maintenance":
        return <Badge bg="warning">Maintenance</Badge>;
      default:
        return <Badge bg="secondary">Unknown</Badge>;
    }
  };

  const getConnectionBadge = (connection) => {
    switch (connection) {
      case "online":
        return <Badge bg="success">Online</Badge>;
      case "offline":
        return <Badge bg="danger">Offline</Badge>;
      default:
        return <Badge bg="secondary">Unknown</Badge>;
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case "high":
        return <Badge bg="danger">High</Badge>;
      case "medium":
        return <Badge bg="warning">Medium</Badge>;
      case "low":
        return <Badge bg="success">Low</Badge>;
      default:
        return <Badge bg="secondary">Unknown</Badge>;
    }
  };

  const handleDoorControl = async (action) => {
    setLoading(true);
    try {
      let result;
      if (action === "unlocked") {
        result = await unlockDoor();

        // Auto-lock setelah 5 detik untuk manual unlock
        setTimeout(() => {
          handleDoorControl("locked");
        }, 5000);
      } else {
        result = await lockDoor();
      }

      if (result.success) {
        // Status akan diupdate otomatis melalui Firebase listener
        console.log(result.message);
      } else {
        alert(result.error);
      }
    } catch (error) {
      console.error("Error controlling door:", error);
      alert("Gagal mengontrol pintu");
    } finally {
      setLoading(false);
    }
  };

  const handleEmergencyUnlock = async () => {
    setLoading(true);
    try {
      if (emergencyMode) {
        // Deactivate emergency mode
        const result = await setEmergencyModeRemote(false);
        if (result.success) {
          // Lock door when deactivating emergency mode
          await handleDoorControl("locked");
        } else {
          alert(result.error);
        }
      } else {
        // Activate emergency mode
        const result = await setEmergencyModeRemote(true);
        if (result.success) {
          // Unlock door for emergency
          await handleDoorControl("unlocked");
        } else {
          alert(result.error);
        }
      }
    } catch (error) {
      console.error("Error handling emergency unlock:", error);
      alert("Gagal mengontrol emergency mode");
    } finally {
      setLoading(false);
    }
  };

  const handleAccessRequest = async (requestId, action) => {
    const request = pendingRequests.find((req) => req.id === requestId);
    if (!request) return;

    setPendingRequests(pendingRequests.filter((req) => req.id !== requestId));

    const newHistoryEntry = {
      id: Date.now(),
      doorId: request.doorId || 1,
      userName: request.userName || request.sensorName || "Guest",
      userId: request.userId || request.sensorId || "VISITOR",
      action: action,
      timestamp: new Date().toISOString(),
      method: "manual",
    };
    setAccessHistory([newHistoryEntry, ...accessHistory]);

    if (action === "granted") {
      // Unlock door untuk 5 detik
      await handleDoorControl("unlocked");
        setTimeout(() => {
        handleDoorControl("locked");
      }, 5000);
    }
  };

  const handleBulkApprove = async () => {
    if (emergencyMode || pendingRequests.length === 0) return;
    const ok = window.confirm(`Terima semua (${pendingRequests.length}) request?`);
    if (!ok) return;
    try {
      await bulkApproveRequests();
    } catch (e) {
      console.error("Bulk approve error", e);
    }
  };

  const handleBulkReject = async () => {
    if (emergencyMode || pendingRequests.length === 0) return;
    const ok = window.confirm(`Tolak semua (${pendingRequests.length}) request?`);
    if (!ok) return;
    try {
      await bulkRejectRequests();
    } catch (e) {
      console.error("Bulk reject error", e);
    }
  };

  const getBatteryColor = (level) => {
    if (level > 70) return "success";
    if (level > 30) return "warning";
    return "danger";
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2>Smart Door Control</h2>
          <p className="text-muted">Kontrol pintu pintar dan kelola akses</p>
          {emergencyMode && (
            <Alert variant="warning" className="mt-2 mb-0">
              <FontAwesomeIcon icon={faExclamationTriangle} className="me-2" />
              <strong>Emergency Mode Active</strong> - All access methods (RFID, Face Recognition, Touch) are blocked
            </Alert>
          )}
        </div>
        <div className="d-flex gap-2">
          <Button variant="outline-primary" onClick={() => setShowHistoryModal(true)}>
            <FontAwesomeIcon icon={faHistory} className="me-2" />
            Riwayat Akses
          </Button>
          <Button variant="outline-secondary" onClick={async () => {
            setLoading(true);
            // Try to send restart to broadcast and optionally to known IP
            try {
              await sendRestartCommand(null, {});
              alert('Perintah restart dikirim ke perangkat (broadcast).');
            } catch (e) {
              console.error(e);
              alert('Gagal mengirim perintah restart');
            } finally {
              setLoading(false);
            }
          }}>
            <FontAwesomeIcon icon={faExclamationTriangle} className="me-2" />
            Restart ESP
          </Button>
          <Button variant="outline-primary" onClick={() => setShowCalibModal(true)}>
            <FontAwesomeIcon icon={faCog} className="me-2" />
            Kalibrasi
          </Button>
          <Button variant="outline-success" onClick={() => setShowAddESPModal(true)}>
            <FontAwesomeIcon icon={faKey} className="me-2" />
            Add OTA
          </Button>
        </div>
      </div>

      {/* Door Status Overview */}
      <Row className="mb-4">
        <Col md={6}>
            <div className="dashboard-card">
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <h5>{door.name}</h5>
                  <p className="text-muted mb-1">{door.location}</p>
                  <div className="d-flex gap-2 mb-2">
                    {getDoorStatusBadge(door.status)}
                    {getConnectionBadge(door.connection)}
                  </div>
                </div>
                <div className="text-end">
                  <div className="mb-2">
                    <small className="text-muted">Battery</small>
                  <ProgressBar now={door.batteryLevel} variant={getBatteryColor(door.batteryLevel)} style={{ width: "60px", height: "8px" }} />
                    <small>{door.batteryLevel}%</small>
                  </div>
                  <Badge bg="info">{door.accessLevel}</Badge>
                </div>
              </div>

              <div className="mb-3">
                <small className="text-muted">Last Access:</small>
                <br />
                <strong>{door.lastUser}</strong>
                <br />
                <small className="text-muted">{door.lastAccess}</small>
              </div>

              <div className="d-flex gap-2">
              <Button variant={door.status === "unlocked" ? "success" : "outline-success"} className="flex-fill" onClick={() => handleDoorControl("unlocked")} disabled={door.connection === "offline" || loading || emergencyMode}>
                  <FontAwesomeIcon icon={faUnlock} className="me-2" />
                {loading ? "Loading..." : "Unlock"}
              </Button>
              <Button variant={door.status === "locked" ? "danger" : "outline-danger"} className="flex-fill" onClick={() => handleDoorControl("locked")} disabled={door.connection === "offline" || loading || emergencyMode}>
                <FontAwesomeIcon icon={faLock} className="me-2" />
                {loading ? "Loading..." : "Lock"}
                </Button>
                <Button
                variant={emergencyMode ? "warning" : "outline-warning"}
                onClick={handleEmergencyUnlock}
                disabled={door.connection === "offline" || loading}
                title={emergencyMode ? "Deactivate Emergency Mode" : "Activate Emergency Mode - Blocks all access methods"}
              >
                <FontAwesomeIcon icon={faExclamationTriangle} className="me-2" />
                {emergencyMode ? "Emergency ON" : "Emergency"}
                </Button>
                <Button
                  variant="outline-info"
                  onClick={() => {
                    setSelectedDoor(door);
                    setShowDoorModal(true);
                  }}
                >
                  <FontAwesomeIcon icon={faVideo} />
                </Button>
              </div>
            </div>
          </Col>
      </Row>

      {/* Pending Access Requests */}
      <Row>
        <Col lg={8}>
          <div className="dashboard-card">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5>Pending Access Requests</h5>
              <div className="d-flex align-items-center gap-2">
              <Badge bg="warning">{pendingRequests.length} requests</Badge>
                <Button size="sm" variant="success" disabled={emergencyMode || pendingRequests.length === 0} onClick={handleBulkApprove}>
                  <FontAwesomeIcon icon={faCheck} className="me-1" /> Accept All
                </Button>
                <Button size="sm" variant="danger" disabled={emergencyMode || pendingRequests.length === 0} onClick={handleBulkReject}>
                  <FontAwesomeIcon icon={faTimes} className="me-1" /> Deny All
                </Button>
              </div>
            </div>

            {pendingRequests.length === 0 ? (
              <Alert variant="info" className="text-center">
                <FontAwesomeIcon icon={faCheck} size="2x" className="mb-3" />
                <h6>Tidak ada permintaan pending</h6>
                <p className="mb-0">Semua permintaan akses telah diproses.</p>
              </Alert>
            ) : (
              <ListGroup>
                {pendingRequests.map((request) => (
                    <ListGroup.Item key={request.id} className="p-3">
                      <div className="d-flex justify-content-between align-items-start">
                        <div className="flex-grow-1">
                          <div className="d-flex align-items-center mb-2">
                            <FontAwesomeIcon icon={faUser} className="me-2" />
                          <strong>{request.userName || request.sensorName}</strong>
                          <Badge bg="secondary" className="ms-2">
                            {request.userId || request.sensorId}
                          </Badge>
                            {getPriorityBadge(request.priority)}
                          </div>
                          <div className="mb-2">
                            <small className="text-muted">
                              <FontAwesomeIcon icon={faDoorOpen} className="me-1" />
                            Requesting access to: <strong>{door.name}</strong>
                            </small>
                          </div>
                          <div className="mb-2">
                          <small className="text-muted">Purpose: {request.purpose || "-"}</small>
                          </div>
                          <small className="text-muted">
                            <FontAwesomeIcon icon={faClock} className="me-1" />
                          Requested: {request.requestTime || request.requestDate}
                          </small>
                        </div>
                        <div className="d-flex flex-column gap-2">
                        <Button variant="success" size="sm" className="btn-accept" onClick={() => handleAccessRequest(request.id, "granted")} disabled={emergencyMode}>
                            <FontAwesomeIcon icon={faCheck} className="me-1" />
                            Accept
                          </Button>
                        <Button variant="danger" size="sm" className="btn-deny" onClick={() => handleAccessRequest(request.id, "denied")} disabled={emergencyMode}>
                            <FontAwesomeIcon icon={faTimes} className="me-1" />
                            Deny
                          </Button>
                        </div>
                      </div>
                    </ListGroup.Item>
                ))}
              </ListGroup>
            )}
          </div>
        </Col>

        <Col lg={4}>
          {/* Quick Stats */}
          <div className="dashboard-card mb-3">
            <h5>Quick Stats</h5>
            <div className="list-group list-group-flush">
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Total Doors</span>
                <Badge bg="primary">1</Badge>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Online Doors</span>
                <Badge bg="success">{door.connection === "online" ? "1" : "0"}</Badge>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Unlocked Doors</span>
                <Badge bg="warning">{door.status === "unlocked" ? "1" : "0"}</Badge>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Pending Requests</span>
                <Badge bg="danger">{pendingRequests.length}</Badge>
              </div>
            </div>
          </div>

          {/* Recent Access History */}
          <div className="dashboard-card">
            <h5>Recent Access</h5>
            <div style={{ maxHeight: "300px", overflowY: "auto" }}>
              {accessHistory.slice(0, 5).map((entry) => (
                  <div key={entry.id} className="border-bottom pb-2 mb-2">
                    <div className="d-flex justify-content-between align-items-start">
                      <div>
                        <strong>{entry.userName}</strong>
                        <br />
                      <small className="text-muted">{door.name}</small>
                      </div>
                      <div className="text-end">
                      <Badge bg={entry.action === "granted" ? "success" : "danger"}>{entry.action === "granted" ? "Granted" : "Denied"}</Badge>
                        <br />
                      <small className="text-muted">{new Date(entry.timestamp).toLocaleTimeString()}</small>
                      </div>
                    </div>
                  </div>
              ))}
            </div>
          </div>
        </Col>
      </Row>

      {/* Door Detail Modal */}
      <Modal show={showDoorModal} onHide={() => setShowDoorModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            {selectedDoor && (
              <div className="d-flex align-items-center">
                <FontAwesomeIcon icon={faDoorOpen} className="me-2" />
                {selectedDoor.name} - {selectedDoor.location}
              </div>
            )}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedDoor && (
            <div>
              <Row>
                <Col md={6}>
                  <h6>Door Information</h6>
                  <div className="mb-3">
                    <strong>Status:</strong> {getDoorStatusBadge(selectedDoor.status)}
                  </div>
                  <div className="mb-3">
                    <strong>Connection:</strong> {getConnectionBadge(selectedDoor.connection)}
                  </div>
                  <div className="mb-3">
                    <strong>Access Level:</strong> {selectedDoor.accessLevel}
                  </div>
                  <div className="mb-3">
                    <strong>Battery Level:</strong> {selectedDoor.batteryLevel}%
                  </div>
                </Col>
                <Col md={6}>
                  <h6>Last Access</h6>
                  <div className="mb-3">
                    <strong>User:</strong> {selectedDoor.lastUser}
                  </div>
                  <div className="mb-3">
                    <strong>Time:</strong> {selectedDoor.lastAccess}
                  </div>
                </Col>
              </Row>
              
              <div className="mt-4">
                <h6>Quick Actions</h6>
                <div className="d-flex gap-2">
                  <Button variant={selectedDoor.status === "unlocked" ? "success" : "outline-success"} onClick={() => handleDoorControl("unlocked")} disabled={loading}>
                    <FontAwesomeIcon icon={faUnlock} className="me-2" />
                    {loading ? "Loading..." : "Unlock Door"}
                  </Button>
                  <Button variant={selectedDoor.status === "locked" ? "danger" : "outline-danger"} onClick={() => handleDoorControl("locked")} disabled={loading}>
                    <FontAwesomeIcon icon={faLock} className="me-2" />
                    {loading ? "Loading..." : "Lock Door"}
                  </Button>
                  <Button variant="outline-warning">
                    <FontAwesomeIcon icon={faExclamationTriangle} className="me-2" />
                    Emergency Unlock
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Modal.Body>
      </Modal>

      {/* Access History Modal */}
      <Modal show={showHistoryModal} onHide={() => setShowHistoryModal(false)} size="xl">
        <Modal.Header closeButton>
          <Modal.Title>Access History</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="table-responsive">
            <table className="table table-hover">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Door</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Method</th>
                </tr>
              </thead>
              <tbody>
                {accessHistory.map((entry) => (
                    <tr key={entry.id}>
                      <td>{new Date(entry.timestamp).toLocaleString()}</td>
                    <td>{door.name}</td>
                      <td>
                        <strong>{entry.userName}</strong>
                        <br />
                        <small className="text-muted">{entry.userId}</small>
                      </td>
                      <td>
                      <Badge bg={entry.action === "granted" ? "success" : "danger"}>{entry.action === "granted" ? "Granted" : "Denied"}</Badge>
                      </td>
                      <td>
                        <Badge bg="info">{entry.method}</Badge>
                      </td>
                    </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal.Body>
      </Modal>

     {/* Add ESP Modal */}
<Modal show={showAddESPModal} onHide={() => setShowAddESPModal(false)}>
  <Modal.Header closeButton>
    <Modal.Title>ADD OTA</Modal.Title>
  </Modal.Header>
  <Modal.Body>
    <Form>
      <Form.Group className="mb-3">
        <Form.Label>Masukkan Link OTA</Form.Label>
              <Form.Control type="text" value={newLink} onChange={(e) => setNewLink(e.target.value)} placeholder="Contoh: /ota/config/ESP001" />
      </Form.Group>
    </Form>
  </Modal.Body>
  <Modal.Footer>
    <Button variant="secondary" onClick={() => setShowAddESPModal(false)}>
      Close
    </Button>
          <a href={newLink} className="btn btn-primary" onClick={() => setShowAddESPModal(false)}>
      Add OTA
    </a>
  </Modal.Footer>
</Modal>

{/* Calibration Modal */}
<Modal show={showCalibModal} onHide={() => {
  setShowCalibModal(false);
  // cleanup polling
  if (calibPollRef.current) {
    clearInterval(calibPollRef.current);
    calibPollRef.current = null;
    setCalibPolling(false);
  }
}}>
  <Modal.Header closeButton>
    <Modal.Title>Kalibrasi Perangkat</Modal.Title>
  </Modal.Header>
  <Modal.Body>
    <Form>
      <Form.Group className="mb-3">
        <Form.Label>ESP IP Address (contoh: 192.168.1.50)</Form.Label>
        <Form.Control type="text" value={calibIp} onChange={(e) => setCalibIp(e.target.value)} placeholder="192.168.x.x" />
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Label>Username</Form.Label>
        <Form.Control type="text" value={calibUser} onChange={(e) => setCalibUser(e.target.value)} />
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Label>Password</Form.Label>
        <Form.Control type="password" value={calibPass} onChange={(e) => setCalibPass(e.target.value)} />
      </Form.Group>
    </Form>

    <div className="mt-3">
      <h6>Status Kalibrasi</h6>
      <div className="mb-2">
        <strong>Overall:</strong> {calibStatus.calibrating ? (<Badge bg="warning">Sedang berjalan</Badge>) : (<Badge bg={calibStatus.score_percent >= 80 ? 'success' : 'secondary'}>{calibStatus.score_percent}%</Badge>)}
      </div>
      <ListGroup>
        <ListGroup.Item>
          RFID: {calibStatus.rfid ? <Badge bg="success">OK</Badge> : <Badge bg="danger">-</Badge>}
        </ListGroup.Item>
        <ListGroup.Item>
          Touch 1: {calibStatus.touch1 ? <Badge bg="success">OK</Badge> : <Badge bg="danger">-</Badge>}
        </ListGroup.Item>
        <ListGroup.Item>
          Touch 2: {calibStatus.touch2 ? <Badge bg="success">OK</Badge> : <Badge bg="danger">-</Badge>}
        </ListGroup.Item>
        <ListGroup.Item>
          Webcam/Face: {calibStatus.webcam ? <Badge bg="success">OK</Badge> : <Badge bg="danger">-</Badge>}
        </ListGroup.Item>
        <ListGroup.Item>
          Relay: {calibStatus.relay ? <Badge bg="success">OK</Badge> : <Badge bg="danger">-</Badge>}
        </ListGroup.Item>
      </ListGroup>
    </div>
  </Modal.Body>
  <Modal.Footer>
    <div className="me-auto">{calibPolling && <small className="text-muted">Polling status...</small>}</div>
    <Button variant="secondary" onClick={() => {
      setShowCalibModal(false);
      if (calibPollRef.current) { clearInterval(calibPollRef.current); calibPollRef.current = null; setCalibPolling(false); }
    }}>Close</Button>
    <Button variant="primary" onClick={async () => {
      if (!calibIp) { alert('Masukkan IP ESP terlebih dahulu'); return; }
      // send start request
      try {
        const url = `http://${calibIp}/calibrate/start`;
        const headers = {};
        if (calibUser) {
          headers['Authorization'] = 'Basic ' + btoa(`${calibUser}:${calibPass}`);
        }
        const res = await fetch(url, { method: 'GET', headers });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        // trigger polling
        setCalibStatus((p) => ({ ...p, calibrating: true }));
        setCalibPolling(true);
        if (calibPollRef.current) { clearInterval(calibPollRef.current); calibPollRef.current = null; }
        calibPollRef.current = setInterval(async () => {
          try {
            const sUrl = `http://${calibIp}/calibrate/status`;
            const sRes = await fetch(sUrl, { method: 'GET', headers });
            if (!sRes.ok) { console.warn('Status fetch failed', sRes.status); return; }
            const json = await sRes.json();
            setCalibStatus(json);
            if (!json.calibrating) {
              if (calibPollRef.current) { clearInterval(calibPollRef.current); calibPollRef.current = null; }
              setCalibPolling(false);
            }
          } catch (e) {
            console.warn('Poll error', e);
          }
        }, 2000);
      } catch (e) {
        alert('Gagal memulai kalibrasi: ' + (e.message || e));
        setCalibStatus((p) => ({ ...p, calibrating: false }));
        setCalibPolling(false);
      }
    }} disabled={calibPolling}>{calibStatus.calibrating ? 'Kalibrasi berjalan...' : 'Mulai Kalibrasi'}</Button>
  </Modal.Footer>
</Modal>
</div>
);
};
export default SmartDoorControl;
