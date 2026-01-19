import React, { useState, useEffect } from "react";
import { Table, Button, Modal, Form, Row, Col, Card, Badge, InputGroup, Alert, Spinner } from "react-bootstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faTimes, faEye, faSearch, faUserPlus, faClock, faCalendar, faBuilding, faPhone, faEnvelope, faIdCard, faDoorOpen, faDoorClosed, faEdit, faSave, faUndo } from "@fortawesome/free-solid-svg-icons";
import { ref, onValue, update, push, set, off, query, orderByChild } from "firebase/database";
import { db } from "../config/firebase";

const VisitorRequests = () => {
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [editingRequest, setEditingRequest] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDate, setFilterDate] = useState("all");
  const [visitorRequests, setVisitorRequests] = useState([]);
  const [doorStatus, setDoorStatus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Safe parse timestamp helper (reusable)
  const parseValidDate = (ts) => {
    if (ts === undefined || ts === null) return null;
    // if numeric-ish, normalize seconds -> ms
    let num = null;
    if (typeof ts === "number") num = ts;
    else if (/^\d+$/.test(String(ts))) num = Number(ts);

    if (num !== null) {
      // If timestamp looks like seconds (10 digits), convert to ms
      if (num > 0 && num < 1e12) num = num * 1000;
      const d = new Date(num);
      if (!isNaN(d.getTime())) return d;
    }

    const d = new Date(ts);
    return isNaN(d.getTime()) ? null : d;
  };

  // Sample sensor data
  const sensorOptions = [
    { id: "sensor_001", name: "Pintu Utama Gedung A" },
    { id: "sensor_002", name: "Pintu Belakang Gedung A" },
    { id: "sensor_003", name: "Pintu Utama Gedung B" },
    { id: "sensor_004", name: "Parkir Basement" },
    { id: "sensor_005", name: "Lobi Utama" },
  ];

  // Listen to Firebase realtime updates
  useEffect(() => {
    const guestRequestsRef = query(ref(db, "guest_requests"), orderByChild("timestamp"));
    const guestRequestsListener = onValue(guestRequestsRef, (snapshot) => {
      const requestsData = snapshot.val();
      if (requestsData) {
        const requestsArray = Object.entries(requestsData).map(([key, value]) => {
          const parsedTs = parseValidDate(value.timestamp) || parseValidDate(value.createdAt) || null;
          // Find sensor name
          const sensor = sensorOptions.find((s) => s.id === value.sensor_id) || sensorOptions.find((s) => s.name === value.sensor_name) || { id: value.sensor_id || "unknown", name: value.sensor_name || "Sensor Tidak Diketahui" };

          return {
            id: key,
            ...value,
            // Enhanced data mapping with fallbacks
            visitorName: value.visitorName || value.name || `Tamu ${key.substring(0, 6)}`,
            company: value.company || value.perusahaan || "Tidak diketahui",
            purpose: value.purpose || value.tujuan || "Kunjungan Bisnis",
            contactPerson: value.contactPerson || value.kontakPerson || "Admin",
            phone: value.phone || value.telepon || value.hp || "-",
            email: value.email || value.emailAddress || "-",
            visitDate: value.visitDate || value.tanggalKunjungan || (parsedTs ? parsedTs.toISOString().split("T")[0] : "-"),
            visitTime:
              value.visitTime ||
              value.waktuKunjungan ||
              (parsedTs
                ? parsedTs.toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "-"),
            duration: value.duration || value.durasi || "1 jam",
            status: mapFirebaseStatus(value.status),
            requestDate: value.requestDate || value.tanggalRequest || (parsedTs ? parsedTs.toISOString().split("T")[0] : "-"),
            idCard: value.idCard || value.ktp || value.noKTP || "-",
            vehicleNumber: value.vehicleNumber || value.platKendaraan || value.nopol || "-",
            sensor_id: value.sensor_id || sensor.id,
            sensor_name: value.sensor_name || sensor.name,
            timestamp: value.timestamp,
            additionalNotes: value.additionalNotes || value.catatanTambahan || "",
            visitType: value.visitType || value.tipeKunjungan || "Umum",
            numberOfVisitors: value.numberOfVisitors || value.jumlahTamu || 1,
            department: value.department || value.departemen || "Umum",
            priority: value.priority || value.prioritas || "normal",
          };
        });

        requestsArray.sort((a, b) => b.timestamp - a.timestamp);
        setVisitorRequests(requestsArray);
      } else {
        setVisitorRequests([]);
      }
      setLoading(false);
    });

    const doorStatusRef = ref(db, "logic_tables/door_status/status");
    const doorStatusListener = onValue(doorStatusRef, (snapshot) => {
      setDoorStatus(snapshot.val());
    });

    return () => {
      off(guestRequestsRef, "value", guestRequestsListener);
      off(doorStatusRef, "value", doorStatusListener);
    };
  }, []);

  const mapFirebaseStatus = (firebaseStatus) => {
    switch (firebaseStatus) {
      case "waiting":
      case "pending":
        return "pending";
      case "approved":
      case "accepted":
        return "approved";
      case "rejected":
      case "denied":
        return "rejected";
      default:
        return "pending";
    }
  };

  const handleViewDetails = (request) => {
    setSelectedRequest(request);
    setShowModal(true);
  };

  const handleEdit = (request) => {
    setEditingRequest({ ...request });
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!editingRequest) return;

    setSaving(true);
    try {
      // Prepare updated data
      const updatedData = {
        visitorName: editingRequest.visitorName,
        company: editingRequest.company,
        purpose: editingRequest.purpose,
        contactPerson: editingRequest.contactPerson,
        phone: editingRequest.phone,
        email: editingRequest.email,
        visitDate: editingRequest.visitDate,
        visitTime: editingRequest.visitTime,
        duration: editingRequest.duration,
        idCard: editingRequest.idCard,
        vehicleNumber: editingRequest.vehicleNumber,
        sensor_id: editingRequest.sensor_id,
        sensor_name: editingRequest.sensor_name,
        additionalNotes: editingRequest.additionalNotes,
        visitType: editingRequest.visitType,
        numberOfVisitors: editingRequest.numberOfVisitors,
        department: editingRequest.department,
        priority: editingRequest.priority,
        lastUpdated: Date.now(),
        updatedBy: "admin",
      };

      await update(ref(db, `guest_requests/${editingRequest.id}`), updatedData);
      setShowEditModal(false);
      setEditingRequest(null);
    } catch (error) {
      console.error("Error updating request:", error);
      alert("Gagal menyimpan perubahan");
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field, value) => {
    setEditingRequest((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleApprove = async (id) => {
    setProcessing(true);
    try {
      await update(ref(db, `guest_requests/${id}`), {
        status: "approved",
        approvedAt: Date.now(),
        approvedBy: "admin",
      });

      await openDoorFor10Seconds();
      await sendEmailNotification(id, "approved");
    } catch (error) {
      console.error("Error approving request:", error);
      alert("Gagal menyetujui permintaan");
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (id) => {
    setProcessing(true);
    try {
      await update(ref(db, `guest_requests/${id}`), {
        status: "rejected",
        rejectedAt: Date.now(),
        rejectedBy: "admin",
        rejectionReason: "Ditolak oleh administrator",
      });

      await sendEmailNotification(id, "rejected");
    } catch (error) {
      console.error("Error rejecting request:", error);
      alert("Gagal menolak permintaan");
    } finally {
      setProcessing(false);
    }
  };

  const openDoorFor10Seconds = async () => {
    try {
      await update(ref(db, "logic_tables/door_status"), {
        status: true,
        lastOpened: Date.now(),
        openedFor: "visitor_approval",
      });

      setTimeout(async () => {
        await update(ref(db, "logic_tables/door_status"), {
          status: false,
        });
      }, 10000);
    } catch (error) {
      console.error("Error controlling door:", error);
    }
  };

  const sendEmailNotification = async (requestId, action) => {
    try {
      const request = visitorRequests.find((req) => req.id === requestId);
      if (!request) return;

      const emailData = {
        to: request.email,
        subject: action === "approved" ? "Permintaan Kunjungan Disetujui" : "Permintaan Kunjungan Ditolak",
        message:
          action === "approved"
            ? `Halo ${request.visitorName},\n\nPermintaan kunjungan Anda telah disetujui.\n\nDetail Kunjungan:\n- Tanggal: ${request.visitDate}\n- Waktu: ${request.visitTime}\n- Tujuan: ${request.purpose}\n- Lokasi: ${request.sensor_name}\n\nPintu akan terbuka otomatis saat kedatangan.\n\nTerima kasih.`
            : `Halo ${request.visitorName},\n\nMaaf, permintaan kunjungan Anda tidak dapat disetujui.\n\nDetail Kunjungan:\n- Tanggal: ${request.visitDate}\n- Waktu: ${request.visitTime}\n- Tujuan: ${request.purpose}\n\nSilakan hubungi administrator untuk informasi lebih lanjut.`,
      };

      await push(ref(db, "email_notifications"), {
        ...emailData,
        requestId: requestId,
        sentAt: Date.now(),
        status: "sent",
      });
    } catch (error) {
      console.error("Error sending email notification:", error);
    }
  };

  const handleManualDoorOpen = async () => {
    setProcessing(true);
    try {
      await openDoorFor10Seconds();
      alert("Pintu dibuka selama 10 detik");
    } catch (error) {
      console.error("Error opening door:", error);
      alert("Gagal membuka pintu");
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "pending":
        return <Badge bg="warning">Menunggu</Badge>;
      case "approved":
        return <Badge bg="success">Disetujui</Badge>;
      case "rejected":
        return <Badge bg="danger">Ditolak</Badge>;
      default:
        return <Badge bg="secondary">Unknown</Badge>;
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case "high":
        return <Badge bg="danger">Tinggi</Badge>;
      case "medium":
        return <Badge bg="warning">Sedang</Badge>;
      case "low":
        return <Badge bg="secondary">Rendah</Badge>;
      default:
        return <Badge bg="info">Normal</Badge>;
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return "-";
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return "-";
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const filteredRequests = visitorRequests.filter((request) => {
    const matchesSearch =
      request.visitorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.purpose.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.phone.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = filterStatus === "all" || request.status === filterStatus;

    // Date filtering
    const now = new Date();
    const requestDateObj = parseValidDate(request.timestamp);

    let matchesDate = true;
    if (filterDate === "today") {
      matchesDate = requestDateObj ? requestDateObj.toDateString() === now.toDateString() : false;
    } else if (filterDate === "week") {
      // compute start of week (Sunday)
      const copy = new Date(now);
      const startOfWeek = new Date(copy.setDate(copy.getDate() - copy.getDay()));
      matchesDate = requestDateObj ? requestDateObj >= startOfWeek : false;
    } else if (filterDate === "month") {
      matchesDate = requestDateObj ? requestDateObj.getMonth() === now.getMonth() && requestDateObj.getFullYear() === now.getFullYear() : false;
    }

    return matchesSearch && matchesStatus && matchesDate;
  });

  const pendingCount = visitorRequests.filter((req) => req.status === "pending").length;
  const approvedCount = visitorRequests.filter((req) => req.status === "approved").length;
  const rejectedCount = visitorRequests.filter((req) => req.status === "rejected").length;

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: "50vh" }}>
        <Spinner animation="border" variant="primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2>Permintaan Tamu</h2>
          <p className="text-muted">Kelola permintaan akses tamu ke gedung</p>
        </div>
        <div className="d-flex gap-2">
          <Button variant={doorStatus ? "success" : "outline-success"} onClick={handleManualDoorOpen} disabled={processing}>
            <FontAwesomeIcon icon={doorStatus ? faDoorOpen : faDoorClosed} className="me-2" />
            {doorStatus ? "Pintu Terbuka" : "Buka Pintu Manual"}
            {processing && <Spinner animation="border" size="sm" className="ms-2" />}
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faUserPlus} size="2x" className="text-primary mb-2" />
              <h4>{visitorRequests.length}</h4>
              <p className="text-muted mb-0">Total Permintaan</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faClock} size="2x" className="text-warning mb-2" />
              <h4>{pendingCount}</h4>
              <p className="text-muted mb-0">Menunggu Persetujuan</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faCheck} size="2x" className="text-success mb-2" />
              <h4>{approvedCount}</h4>
              <p className="text-muted mb-0">Disetujui</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faTimes} size="2x" className="text-danger mb-2" />
              <h4>{rejectedCount}</h4>
              <p className="text-muted mb-0">Ditolak</p>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Search and Filter */}
      <Card className="mb-4">
        <Card.Body>
          <Row>
            <Col md={4}>
              <InputGroup>
                <InputGroup.Text>
                  <FontAwesomeIcon icon={faSearch} />
                </InputGroup.Text>
                <Form.Control type="text" placeholder="Cari tamu, perusahaan, tujuan, atau kontak..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </InputGroup>
            </Col>
            <Col md={3}>
              <Form.Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="all">Semua Status</option>
                <option value="pending">Menunggu</option>
                <option value="approved">Disetujui</option>
                <option value="rejected">Ditolak</option>
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Select value={filterDate} onChange={(e) => setFilterDate(e.target.value)}>
                <option value="all">Semua Tanggal</option>
                <option value="today">Hari Ini</option>
                <option value="week">Minggu Ini</option>
                <option value="month">Bulan Ini</option>
              </Form.Select>
            </Col>
            <Col md={2}>
              <Button
                variant="outline-secondary"
                onClick={() => {
                  setSearchTerm("");
                  setFilterStatus("all");
                  setFilterDate("all");
                }}
              >
                <FontAwesomeIcon icon={faUndo} className="me-1" />
                Reset
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Visitor Requests Table */}
      <Card>
        <Card.Body>
          <div className="table-responsive">
            <Table hover>
              <thead className="table-light">
                <tr>
                  <th>ID</th>
                  <th>Nama Tamu</th>
                  <th>Perusahaan</th>
                  <th>Sensor</th>
                  <th>Tujuan</th>
                  <th>Prioritas</th>
                  <th>Waktu Request</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <strong>#{request.id.substring(0, 6)}</strong>
                    </td>
                    <td>
                      <div>
                        <strong>{request.visitorName}</strong>
                        <br />
                        <small className="text-muted">
                          <FontAwesomeIcon icon={faPhone} className="me-1" />
                          {request.phone}
                        </small>
                      </div>
                    </td>
                    <td>
                      <div>
                        <strong>{request.company}</strong>
                        <br />
                        <small className="text-muted">
                          <FontAwesomeIcon icon={faEnvelope} className="me-1" />
                          {request.email}
                        </small>
                      </div>
                    </td>
                    <td>
                      <Badge bg="info">{request.sensor_name}</Badge>
                    </td>
                    <td>
                      <div style={{ maxWidth: "200px" }}>{request.purpose}</div>
                    </td>
                    <td>{getPriorityBadge(request.priority)}</td>
                    <td>
                      <div>
                        <strong>{formatTimestamp(request.timestamp)}</strong>
                        <br />
                        <small className="text-muted">{formatTime(request.timestamp)}</small>
                      </div>
                    </td>
                    <td>{getStatusBadge(request.status)}</td>
                    <td>
                      <div className="d-flex gap-2">
                        <Button variant="outline-info" size="sm" onClick={() => handleViewDetails(request)}>
                          <FontAwesomeIcon icon={faEye} />
                        </Button>
                        <Button variant="outline-warning" size="sm" onClick={() => handleEdit(request)}>
                          <FontAwesomeIcon icon={faEdit} />
                        </Button>
                        {request.status === "pending" && (
                          <>
                            <Button variant="outline-success" size="sm" onClick={() => handleApprove(request.id)} disabled={processing}>
                              <FontAwesomeIcon icon={faCheck} />
                            </Button>
                            <Button variant="outline-danger" size="sm" onClick={() => handleReject(request.id)} disabled={processing}>
                              <FontAwesomeIcon icon={faTimes} />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>

            {filteredRequests.length === 0 && (
              <div className="text-center py-4">
                <p className="text-muted">Tidak ada permintaan tamu yang ditemukan</p>
              </div>
            )}
          </div>
        </Card.Body>
      </Card>

      {/* Visitor Details Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Detail Permintaan Tamu</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedRequest && (
            <div>
              <Row>
                <Col md={6}>
                  <h6 className="border-bottom pb-2">Informasi Tamu</h6>
                  <div className="mb-3">
                    <strong>Nama:</strong> {selectedRequest.visitorName}
                  </div>
                  <div className="mb-3">
                    <strong>Perusahaan:</strong> {selectedRequest.company}
                  </div>
                  <div className="mb-3">
                    <strong>Email:</strong> {selectedRequest.email}
                  </div>
                  <div className="mb-3">
                    <strong>Telepon:</strong> {selectedRequest.phone}
                  </div>
                  <div className="mb-3">
                    <strong>No. KTP:</strong> {selectedRequest.idCard}
                  </div>
                  <div className="mb-3">
                    <strong>No. Kendaraan:</strong> {selectedRequest.vehicleNumber}
                  </div>
                  <div className="mb-3">
                    <strong>Jumlah Tamu:</strong> {selectedRequest.numberOfVisitors} orang
                  </div>
                </Col>
                <Col md={6}>
                  <h6 className="border-bottom pb-2">Informasi Kunjungan</h6>
                  <div className="mb-3">
                    <strong>Sensor:</strong> {selectedRequest.sensor_name}
                  </div>
                  <div className="mb-3">
                    <strong>Sensor ID:</strong> {selectedRequest.sensor_id}
                  </div>
                  <div className="mb-3">
                    <strong>Tujuan:</strong> {selectedRequest.purpose}
                  </div>
                  <div className="mb-3">
                    <strong>Tipe Kunjungan:</strong> {selectedRequest.visitType}
                  </div>
                  <div className="mb-3">
                    <strong>Departemen:</strong> {selectedRequest.department}
                  </div>
                  <div className="mb-3">
                    <strong>Prioritas:</strong> {getPriorityBadge(selectedRequest.priority)}
                  </div>
                  <div className="mb-3">
                    <strong>Kontak Person:</strong> {selectedRequest.contactPerson}
                  </div>
                  <div className="mb-3">
                    <strong>Waktu Request:</strong>
                    <div>
                      {formatTimestamp(selectedRequest.timestamp)} <br />
                      <small className="text-muted">{formatTime(selectedRequest.timestamp)}</small>
                    </div>
                  </div>
                  <div className="mb-3">
                    <strong>Status:</strong> {getStatusBadge(selectedRequest.status)}
                  </div>
                  <div className="mb-3">
                    <strong>Status Pintu:</strong>
                    <Badge bg={doorStatus ? "success" : "secondary"} className="ms-2">
                      {doorStatus ? "Terbuka" : "Tertutup"}
                    </Badge>
                  </div>
                  {selectedRequest.additionalNotes && (
                    <div className="mb-3">
                      <strong>Catatan Tambahan:</strong>
                      <div className="mt-1 p-2 bg-light rounded">{selectedRequest.additionalNotes}</div>
                    </div>
                  )}
                </Col>
              </Row>

              {selectedRequest.status === "pending" && (
                <Alert variant="warning" className="mt-3">
                  <strong>Permintaan ini masih menunggu persetujuan.</strong>
                  <div className="mt-2">
                    <Button
                      variant="success"
                      size="sm"
                      className="me-2"
                      onClick={() => {
                        handleApprove(selectedRequest.id);
                        setShowModal(false);
                      }}
                      disabled={processing}
                    >
                      <FontAwesomeIcon icon={faCheck} className="me-1" />
                      Setujui & Buka Pintu
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        handleReject(selectedRequest.id);
                        setShowModal(false);
                      }}
                      disabled={processing}
                    >
                      <FontAwesomeIcon icon={faTimes} className="me-1" />
                      Tolak
                    </Button>
                  </div>
                </Alert>
              )}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>
            Tutup
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Visitor Modal */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Edit Permintaan Tamu</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {editingRequest && (
            <Form>
              <Row>
                <Col md={6}>
                  <h6 className="border-bottom pb-2">Informasi Tamu</h6>

                  <Form.Group className="mb-3">
                    <Form.Label>Nama Tamu *</Form.Label>
                    <Form.Control type="text" value={editingRequest.visitorName} onChange={(e) => handleInputChange("visitorName", e.target.value)} />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label>Perusahaan</Form.Label>
                    <Form.Control type="text" value={editingRequest.company} onChange={(e) => handleInputChange("company", e.target.value)} />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label>Email</Form.Label>
                    <Form.Control type="email" value={editingRequest.email} onChange={(e) => handleInputChange("email", e.target.value)} />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label>Telepon</Form.Label>
                    <Form.Control type="text" value={editingRequest.phone} onChange={(e) => handleInputChange("phone", e.target.value)} />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label>No. KTP</Form.Label>
                    <Form.Control type="text" value={editingRequest.idCard} onChange={(e) => handleInputChange("idCard", e.target.value)} />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label>No. Kendaraan</Form.Label>
                    <Form.Control type="text" value={editingRequest.vehicleNumber} onChange={(e) => handleInputChange("vehicleNumber", e.target.value)} />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <h6 className="border-bottom pb-2">Informasi Kunjungan</h6>

                  <Form.Group className="mb-3">
                    <Form.Label>Sensor</Form.Label>
                    <Form.Select
                      value={editingRequest.sensor_id}
                      onChange={(e) => {
                        const selectedSensor = sensorOptions.find((s) => s.id === e.target.value);
                        handleInputChange("sensor_id", e.target.value);
                        handleInputChange("sensor_name", selectedSensor?.name || editingRequest.sensor_name);
                      }}
                    >
                      {sensorOptions.map((sensor) => (
                        <option key={sensor.id} value={sensor.id}>
                          {sensor.name}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label>Tujuan *</Form.Label>
                    <Form.Control as="textarea" rows={2} value={editingRequest.purpose} onChange={(e) => handleInputChange("purpose", e.target.value)} />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label>Kontak Person</Form.Label>
                    <Form.Control type="text" value={editingRequest.contactPerson} onChange={(e) => handleInputChange("contactPerson", e.target.value)} />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label>Prioritas</Form.Label>
                    <Form.Select value={editingRequest.priority} onChange={(e) => handleInputChange("priority", e.target.value)}>
                      <option value="normal">Normal</option>
                      <option value="low">Rendah</option>
                      <option value="medium">Sedang</option>
                      <option value="high">Tinggi</option>
                    </Form.Select>
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label>Jumlah Tamu</Form.Label>
                    <Form.Control type="number" min="1" value={editingRequest.numberOfVisitors} onChange={(e) => handleInputChange("numberOfVisitors", parseInt(e.target.value))} />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label>Catatan Tambahan</Form.Label>
                    <Form.Control as="textarea" rows={2} value={editingRequest.additionalNotes} onChange={(e) => handleInputChange("additionalNotes", e.target.value)} />
                  </Form.Group>
                </Col>
              </Row>
            </Form>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowEditModal(false)}>
            Batal
          </Button>
          <Button variant="primary" onClick={handleSaveEdit} disabled={saving}>
            <FontAwesomeIcon icon={faSave} className="me-1" />
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default VisitorRequests;
