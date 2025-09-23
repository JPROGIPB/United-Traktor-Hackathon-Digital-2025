import React, { useState, useEffect } from 'react';
import { 
  Row, 
  Col, 
  Card, 
  Button, 
  Badge, 
  Alert,
  Modal,
  Form,
  ListGroup,
  ProgressBar
} from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faDoorOpen, 
  faDoorClosed, 
  faLock, 
  faUnlock,
  faCheck,
  faTimes,
  faExclamationTriangle,
  faClock,
  faUser,
  faIdCard,
  faVideo,
  faHistory,
  faCog,
  faShieldAlt,
  faKey
} from '@fortawesome/free-solid-svg-icons';

const SmartDoorControl = () => {
  // Data Pintu
  const [doors, setDoors] = useState([
    {
      id: 1,
      name: 'Pintu Utama',
      location: 'Lobby Utama',
      status: 'locked',
      accessLevel: 'Level 2+',
      lastAccess: '2024-01-15 14:30:00',
      lastUser: 'John Doe (EMP001)',
      batteryLevel: 85,
      connection: 'online'
    },
    {
      id: 2,
      name: 'Pintu Server Room',
      location: 'Basement',
      status: 'locked',
      accessLevel: 'Level 3',
      lastAccess: '2024-01-15 14:25:00',
      lastUser: 'Admin (ADM001)',
      batteryLevel: 92,
      connection: 'online'
    }
  ]);

  // Data Pending Requests
  const [pendingRequests, setPendingRequests] = useState([
    {
      id: 1,
      doorId: 1,
      userName: 'Jane Smith',
      userId: 'VIS001',
      company: 'ABC Corporation',
      purpose: 'Meeting dengan tim IT',
      requestTime: '2024-01-15 14:35:00',
      status: 'pending',
      priority: 'medium'
    },
    {
      id: 2,
      doorId: 2,
      userName: 'David Brown',
      userId: 'EMP005',
      company: 'Internal',
      purpose: 'Maintenance server',
      requestTime: '2024-01-15 14:32:00',
      status: 'pending',
      priority: 'high'
    }
  ]);

  // Data Access History
  const [accessHistory, setAccessHistory] = useState([
    {
      id: 1,
      doorId: 1,
      userName: 'John Doe',
      userId: 'EMP001',
      action: 'granted',
      timestamp: '2024-01-15 14:30:00',
      method: 'card'
    },
    {
      id: 2,
      doorId: 2,
      userName: 'Admin',
      userId: 'ADM001',
      action: 'granted',
      timestamp: '2024-01-15 14:25:00',
      method: 'biometric'
    },
    {
      id: 3,
      doorId: 1,
      userName: 'Unknown User',
      userId: 'UNK001',
      action: 'denied',
      timestamp: '2024-01-15 14:20:00',
      method: 'card'
    }
  ]);

  // Selected door dan modal
  const [selectedDoor, setSelectedDoor] = useState(null);
  const [showDoorModal, setShowDoorModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // Add ESP modal
  const [showAddESPModal, setShowAddESPModal] = useState(false);
  const [newESP, setNewESP] = useState({
    espId: '',
    name: '',
    location: '',
    accessLevel: 'Level 1'
  });

  useEffect(() => {
    // Simulate real-time updates
    const interval = setInterval(() => {
      if (Math.random() > 0.7) {
        const newRequest = {
          id: Date.now(),
          doorId: Math.floor(Math.random() * 2) + 1,
          userName: `User ${Math.floor(Math.random() * 100)}`,
          userId: `VIS${Math.floor(Math.random() * 1000)}`,
          company: 'External Company',
          purpose: 'Business meeting',
          requestTime: new Date().toLocaleString(),
          status: 'pending',
          priority: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)]
        };
        setPendingRequests(prev => [newRequest, ...prev]);
      }
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  // Fungsi Badge
  const getDoorStatusBadge = (status) => {
    switch (status) {
      case 'locked': return <Badge bg="danger">Terkunci</Badge>;
      case 'unlocked': return <Badge bg="success">Terbuka</Badge>;
      case 'maintenance': return <Badge bg="warning">Maintenance</Badge>;
      default: return <Badge bg="secondary">Unknown</Badge>;
    }
  };

  const getConnectionBadge = (connection) => {
    switch (connection) {
      case 'online': return <Badge bg="success">Online</Badge>;
      case 'offline': return <Badge bg="danger">Offline</Badge>;
      default: return <Badge bg="secondary">Unknown</Badge>;
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'high': return <Badge bg="danger">High</Badge>;
      case 'medium': return <Badge bg="warning">Medium</Badge>;
      case 'low': return <Badge bg="success">Low</Badge>;
      default: return <Badge bg="secondary">Unknown</Badge>;
    }
  };

  const handleDoorControl = (doorId, action) => {
    setDoors(doors.map(door => 
      door.id === doorId ? { ...door, status: action } : door
    ));
  };

  const handleAccessRequest = (requestId, action) => {
    const request = pendingRequests.find(req => req.id === requestId);
    if (!request) return;

    setPendingRequests(pendingRequests.filter(req => req.id !== requestId));

    const newHistoryEntry = {
      id: Date.now(),
      doorId: request.doorId,
      userName: request.userName,
      userId: request.userId,
      action: action,
      timestamp: new Date().toLocaleString(),
      method: 'manual'
    };
    setAccessHistory([newHistoryEntry, ...accessHistory]);

    if (action === 'granted') {
      const door = doors.find(d => d.id === request.doorId);
      if (door) {
        handleDoorControl(request.doorId, 'unlocked');
        setTimeout(() => {
          handleDoorControl(request.doorId, 'locked');
        }, 30000);
      }
    }
  };

  const getBatteryColor = (level) => {
    if (level > 70) return 'success';
    if (level > 30) return 'warning';
    return 'danger';
  };

  // Fungsi Add ESP
  const handleAddESP = () => {
    if (!newESP.espId || !newESP.name || !newESP.location) {
      alert('Semua field harus diisi!');
      return;
    }

    const newDoor = {
      id: doors.length + 1,
      name: newESP.name,
      location: newESP.location,
      status: 'locked',
      accessLevel: newESP.accessLevel,
      lastAccess: '-',
      lastUser: '-',
      batteryLevel: 100,
      connection: 'offline',
      espId: newESP.espId
    };

    setDoors([...doors, newDoor]);
    setNewESP({ espId: '', name: '', location: '', accessLevel: 'Level 1' });
    setShowAddESPModal(false);
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2>Smart Door Control</h2>
          <p className="text-muted">Kontrol pintu pintar dan kelola akses</p>
        </div>
        <div className="d-flex gap-2">
          <Button variant="outline-primary" onClick={() => setShowHistoryModal(true)}>
            <FontAwesomeIcon icon={faHistory} className="me-2" />
            Riwayat Akses
          </Button>
          <Button variant="outline-secondary">
            <FontAwesomeIcon icon={faCog} className="me-2" />
            Pengaturan
          </Button>
          <Button variant="outline-success" onClick={() => setShowAddESPModal(true)}>
            <FontAwesomeIcon icon={faKey} className="me-2" />
            Add ESP Device
          </Button>
        </div>
      </div>

      {/* Door Status Overview */}
      <Row className="mb-4">
        {doors.map(door => (
          <Col md={6} key={door.id}>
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
                    <ProgressBar 
                      now={door.batteryLevel} 
                      variant={getBatteryColor(door.batteryLevel)}
                      style={{ width: '60px', height: '8px' }}
                    />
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
                <Button
                  variant={door.status === 'unlocked' ? 'success' : 'outline-success'}
                  className="flex-fill"
                  onClick={() => handleDoorControl(door.id, 'unlocked')}
                  disabled={door.connection === 'offline'}
                >
                  <FontAwesomeIcon icon={faUnlock} className="me-2" />
                  Unlock
                </Button>
                <Button
                  variant={door.status === 'locked' ? 'danger' : 'outline-danger'}
                  className="flex-fill"
                  onClick={() => handleDoorControl(door.id, 'locked')}
                  disabled={door.connection === 'offline'}
                >
                  <FontAwesomeIcon icon={faLock} className="me-2" />
                  Lock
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
        ))}
      </Row>

      {/* Pending Access Requests */}
      <Row>
        <Col lg={8}>
          <div className="dashboard-card">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5>Pending Access Requests</h5>
              <Badge bg="warning">{pendingRequests.length} requests</Badge>
            </div>

            {pendingRequests.length === 0 ? (
              <Alert variant="info" className="text-center">
                <FontAwesomeIcon icon={faCheck} size="2x" className="mb-3" />
                <h6>Tidak ada permintaan pending</h6>
                <p className="mb-0">Semua permintaan akses telah diproses.</p>
              </Alert>
            ) : (
              <ListGroup>
                {pendingRequests.map(request => {
                  const door = doors.find(d => d.id === request.doorId);
                  return (
                    <ListGroup.Item key={request.id} className="p-3">
                      <div className="d-flex justify-content-between align-items-start">
                        <div className="flex-grow-1">
                          <div className="d-flex align-items-center mb-2">
                            <FontAwesomeIcon icon={faUser} className="me-2" />
                            <strong>{request.userName}</strong>
                            <Badge bg="secondary" className="ms-2">{request.userId}</Badge>
                            {getPriorityBadge(request.priority)}
                          </div>
                          <div className="mb-2">
                            <small className="text-muted">
                              <FontAwesomeIcon icon={faDoorOpen} className="me-1" />
                              Requesting access to: <strong>{door?.name}</strong>
                            </small>
                          </div>
                          <div className="mb-2">
                            <small className="text-muted">
                              <FontAwesomeIcon icon={faIdCard} className="me-1" />
                              Company: {request.company}
                            </small>
                          </div>
                          <div className="mb-2">
                            <small className="text-muted">
                              Purpose: {request.purpose}
                            </small>
                          </div>
                          <small className="text-muted">
                            <FontAwesomeIcon icon={faClock} className="me-1" />
                            Requested: {request.requestTime}
                          </small>
                        </div>
                        <div className="d-flex flex-column gap-2">
                          <Button
                            variant="success"
                            size="sm"
                            className="btn-accept"
                            onClick={() => handleAccessRequest(request.id, 'granted')}
                          >
                            <FontAwesomeIcon icon={faCheck} className="me-1" />
                            Accept
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            className="btn-deny"
                            onClick={() => handleAccessRequest(request.id, 'denied')}
                          >
                            <FontAwesomeIcon icon={faTimes} className="me-1" />
                            Deny
                          </Button>
                        </div>
                      </div>
                    </ListGroup.Item>
                  );
                })}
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
                <Badge bg="primary">{doors.length}</Badge>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Online Doors</span>
                <Badge bg="success">{doors.filter(d => d.connection === 'online').length}</Badge>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Unlocked Doors</span>
                <Badge bg="warning">{doors.filter(d => d.status === 'unlocked').length}</Badge>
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
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {accessHistory.slice(0, 5).map(entry => {
                const door = doors.find(d => d.id === entry.doorId);
                return (
                  <div key={entry.id} className="border-bottom pb-2 mb-2">
                    <div className="d-flex justify-content-between align-items-start">
                      <div>
                        <strong>{entry.userName}</strong>
                        <br />
                        <small className="text-muted">{door?.name}</small>
                      </div>
                      <div className="text-end">
                        <Badge bg={entry.action === 'granted' ? 'success' : 'danger'}>
                          {entry.action === 'granted' ? 'Granted' : 'Denied'}
                        </Badge>
                        <br />
                        <small className="text-muted">
                          {new Date(entry.timestamp).toLocaleTimeString()}
                        </small>
                      </div>
                    </div>
                  </div>
                );
              })}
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
                  <Button
                    variant={selectedDoor.status === 'unlocked' ? 'success' : 'outline-success'}
                    onClick={() => handleDoorControl(selectedDoor.id, 'unlocked')}
                  >
                    <FontAwesomeIcon icon={faUnlock} className="me-2" />
                    Unlock Door
                  </Button>
                  <Button
                    variant={selectedDoor.status === 'locked' ? 'danger' : 'outline-danger'}
                    onClick={() => handleDoorControl(selectedDoor.id, 'locked')}
                  >
                    <FontAwesomeIcon icon={faLock} className="me-2" />
                    Lock Door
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
                {accessHistory.map(entry => {
                  const door = doors.find(d => d.id === entry.doorId);
                  return (
                    <tr key={entry.id}>
                      <td>{new Date(entry.timestamp).toLocaleString()}</td>
                      <td>{door?.name}</td>
                      <td>
                        <strong>{entry.userName}</strong>
                        <br />
                        <small className="text-muted">{entry.userId}</small>
                      </td>
                      <td>
                        <Badge bg={entry.action === 'granted' ? 'success' : 'danger'}>
                          {entry.action === 'granted' ? 'Granted' : 'Denied'}
                        </Badge>
                      </td>
                      <td>
                        <Badge bg="info">{entry.method}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Modal.Body>
      </Modal>

      {/* Add ESP Modal */}
      <Modal show={showAddESPModal} onHide={() => setShowAddESPModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Add ESP Device</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>ESP ID</Form.Label>
              <Form.Control 
                type="text" 
                value={newESP.espId} 
                onChange={e => setNewESP({...newESP, espId: e.target.value})}
                placeholder="Enter ESP ID" 
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Door Name</Form.Label>
              <Form.Control 
                type="text" 
                value={newESP.name} 
                onChange={e => setNewESP({...newESP, name: e.target.value})}
                placeholder="Enter Door Name" 
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Location</Form.Label>
              <Form.Control 
                type="text" 
                value={newESP.location} 
                onChange={e => setNewESP({...newESP, location: e.target.value})}
                placeholder="Enter Door Location" 
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Access Level</Form.Label>
              <Form.Select 
                value={newESP.accessLevel} 
                onChange={e => setNewESP({...newESP, accessLevel: e.target.value})}
              >
                <option>Level 1</option>
                <option>Level 2</option>
                <option>Level 3</option>
              </Form.Select>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowAddESPModal(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleAddESP}>
            Add Device
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default SmartDoorControl;
