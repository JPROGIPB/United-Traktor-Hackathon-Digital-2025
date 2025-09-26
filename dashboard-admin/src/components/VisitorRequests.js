import React, { useState, useEffect } from 'react';
import { 
  Table, 
  Button, 
  Modal, 
  Form, 
  Row, 
  Col, 
  Card, 
  Badge,
  InputGroup,
  Alert,
  Spinner
} from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faCheck, 
  faTimes, 
  faEye, 
  faSearch,
  faUserPlus,
  faClock,
  faCalendar,
  faBuilding,
  faPhone,
  faEnvelope,
  faIdCard,
  faDoorOpen,
  faDoorClosed,
  faBell
} from '@fortawesome/free-solid-svg-icons';
import { 
  ref, 
  onValue, 
  update, 
  push, 
  set, 
  off,
  query,
  orderByChild
} from 'firebase/database';
import { db } from '../config/firebase';
// src/components/VisitorRequests.js
import PushNotificationSubscribe from './PushNotificationSubscribe';

const VisitorRequests = () => {
  const [showModal, setShowModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [visitorRequests, setVisitorRequests] = useState([]);
  const [doorStatus, setDoorStatus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [lastNotifiedRequest, setLastNotifiedRequest] = useState(null);

  // Listen to Firebase realtime updates
  useEffect(() => {
    // Listen to guest_requests
    const guestRequestsRef = query(ref(db, 'guest_requests'), orderByChild('timestamp'));
    const guestRequestsListener = onValue(guestRequestsRef, (snapshot) => {
      const requestsData = snapshot.val();
      if (requestsData) {
        const requestsArray = Object.entries(requestsData).map(([key, value]) => ({
          id: key,
          ...value,
          visitorName: value.visitorName || `Tamu ${key}`,
          company: value.company || 'Tidak diketahui',
          purpose: value.purpose || 'Kunjungan',
          contactPerson: value.contactPerson || 'Admin',
          phone: value.phone || '-',
          email: value.email || '-',
          visitDate: value.visitDate || new Date(value.timestamp).toISOString().split('T')[0],
          visitTime: value.visitTime || new Date(value.timestamp).toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit' 
          }),
          duration: value.duration || '1 jam',
          status: mapFirebaseStatus(value.status),
          requestDate: value.requestDate || new Date(value.timestamp).toISOString().split('T')[0],
          idCard: value.idCard || '-',
          vehicleNumber: value.vehicleNumber || '-',
          timestamp: value.timestamp,
          notificationSent: value.notificationSent || false
        }));
        
        // Sort by timestamp descending (newest first)
        requestsArray.sort((a, b) => b.timestamp - a.timestamp);
        setVisitorRequests(requestsArray);

        // Check for new requests that need notification
        checkNewRequestsForNotification(requestsArray);
      } else {
        setVisitorRequests([]);
      }
      setLoading(false);
    });

    // Listen to door status
    const doorStatusRef = ref(db, 'logic_tables/door_status/status');
    const doorStatusListener = onValue(doorStatusRef, (snapshot) => {
      setDoorStatus(snapshot.val());
    });

    return () => {
      off(guestRequestsRef, 'value', guestRequestsListener);
      off(doorStatusRef, 'value', doorStatusListener);
    };
  }, []);

  // Map Firebase status to UI status
  const mapFirebaseStatus = (firebaseStatus) => {
    switch (firebaseStatus) {
      case 'waiting': return 'pending';
      case 'approved': return 'approved';
      case 'rejected': return 'rejected';
      default: return 'pending';
    }
  };

  // Check for new requests that need notification
  const checkNewRequestsForNotification = async (requests) => {
    const pendingRequests = requests.filter(req => 
      req.status === 'pending' && !req.notificationSent
    );

    for (const request of pendingRequests) {
      // Skip if this is the same request we just notified
      if (lastNotifiedRequest === request.id) continue;

      try {
        await sendNewRequestNotification(request);
        
        // Mark as notified in Firebase
        await update(ref(db, `guest_requests/${request.id}`), {
          notificationSent: true,
          notifiedAt: Date.now()
        });

        setLastNotifiedRequest(request.id);
        console.log(`Notification sent for request: ${request.id}`);

      } catch (error) {
        console.error('Error sending notification for request:', request.id, error);
      }
    }
    const checkNewRequestsForNotification = async (requests) => {
  const pendingRequests = requests.filter(req => 
    req.status === 'pending' && !req.notificationSent
  );

  for (const request of pendingRequests) {
    try {
      // Cukup update flag di database, Firebase Functions akan trigger otomatis
      await update(ref(db, `guest_requests/${request.id}`), {
        notificationSent: true,
        notifiedAt: Date.now()
      });

      console.log(`📧 Trigger email notification untuk: ${request.id}`);
      
    } catch (error) {
      console.error('Error updating notification status:', error);
    }
  }
};
    // Simpan notifikasi ke Firebase
    await push(ref(db, 'admin_notifications'), {
      ...emailData,
      requestId: request.id,
      sentAt: Date.now(),
      type: 'new_request_notification',
      status: 'sent',
      recipient: 'teammerdeka86@gmail.com'
    });

    console.log('Admin notification sent for new request:', request.id);
  };

  const handleViewDetails = (request) => {
    setSelectedRequest(request);
    setShowModal(true);
  };

  const handleApprove = async (id) => {
    setProcessing(true);
    try {
      // Update status in Firebase
      await update(ref(db, `guest_requests/${id}`), {
        status: 'approved',
        approvedAt: Date.now(),
        approvedBy: 'admin'
      });

      // Open door for 10 seconds
      await openDoorFor10Seconds();

      // Send email notification to visitor
      await sendEmailNotification(id, 'approved');

      // Send notification to admin about approval
      await sendApprovalNotificationToAdmin(id);

    } catch (error) {
      console.error('Error approving request:', error);
      alert('Gagal menyetujui permintaan');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (id) => {
    setProcessing(true);
    try {
      // Update status in Firebase
      await update(ref(db, `guest_requests/${id}`), {
        status: 'rejected',
        rejectedAt: Date.now(),
        rejectedBy: 'admin'
      });

      // Send email notification to visitor
      await sendEmailNotification(id, 'rejected');

      // Send notification to admin about rejection
      await sendRejectionNotificationToAdmin(id);

    } catch (error) {
      console.error('Error rejecting request:', error);
      alert('Gagal menolak permintaan');
    } finally {
      setProcessing(false);
    }
  };

  // Send notification to admin about approval
  const sendApprovalNotificationToAdmin = async (requestId) => {
    const request = visitorRequests.find(req => req.id === requestId);
    if (!request) return;

    const emailData = {
      to: 'teammerdeka86@gmail.com',
      subject: `✅ Permintaan Tamu Disetujui - ${request.visitorName}`,
      message: `
        Permintaan tamu berikut telah DISETUJUI:
        
        Nama Tamu: ${request.visitorName}
        Perusahaan: ${request.company}
        Tujuan: ${request.purpose}
        Waktu Approval: ${new Date().toLocaleString('id-ID')}
        
        Pintu telah dibuka otomatis untuk tamu.
        
        Sistem Keamanan Gedung
      `,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #27ae60;">✅ Permintaan Tamu Disetujui</h2>
          <p>Permintaan tamu berikut telah disetujui:</p>
          <div style="background-color: #d5f4e6; padding: 15px; border-radius: 5px;">
            <p><strong>Nama Tamu:</strong> ${request.visitorName}</p>
            <p><strong>Perusahaan:</strong> ${request.company}</p>
            <p><strong>Tujuan:</strong> ${request.purpose}</p>
            <p><strong>Waktu Approval:</strong> ${new Date().toLocaleString('id-ID')}</p>
          </div>
          <p style="color: #27ae60; font-weight: bold;">Pintu telah dibuka otomatis untuk tamu.</p>
        </div>
      `
    };

    await push(ref(db, 'admin_notifications'), {
      ...emailData,
      requestId: requestId,
      sentAt: Date.now(),
      type: 'approval_notification',
      status: 'sent'
    });
  };

  // Send notification to admin about rejection
  const sendRejectionNotificationToAdmin = async (requestId) => {
    const request = visitorRequests.find(req => req.id === requestId);
    if (!request) return;

    const emailData = {
      to: 'teammerdeka86@gmail.com',
      subject: `❌ Permintaan Tamu Ditolak - ${request.visitorName}`,
      message: `
        Permintaan tamu berikut telah DITOLAK:
        
        Nama Tamu: ${request.visitorName}
        Perusahaan: ${request.company}
        Tujuan: ${request.purpose}
        Waktu Rejection: ${new Date().toLocaleString('id-ID')}
        
        Sistem Keamanan Gedung
      `,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #e74c3c;">❌ Permintaan Tamu Ditolak</h2>
          <p>Permintaan tamu berikut telah ditolak:</p>
          <div style="background-color: #fadbd8; padding: 15px; border-radius: 5px;">
            <p><strong>Nama Tamu:</strong> ${request.visitorName}</p>
            <p><strong>Perusahaan:</strong> ${request.company}</p>
            <p><strong>Tujuan:</strong> ${request.purpose}</p>
            <p><strong>Waktu Rejection:</strong> ${new Date().toLocaleString('id-ID')}</p>
          </div>
        </div>
      `
    };

    await push(ref(db, 'admin_notifications'), {
      ...emailData,
      requestId: requestId,
      sentAt: Date.now(),
      type: 'rejection_notification',
      status: 'sent'
    });
  };

  const openDoorFor10Seconds = async () => {
    try {
      // Open door
      await update(ref(db, 'logic_tables/door_status'), {
        status: true,
        lastOpened: Date.now()
      });

      // Close door after 10 seconds
      setTimeout(async () => {
        await update(ref(db, 'logic_tables/door_status'), {
          status: false
        });
      }, 10000);

    } catch (error) {
      console.error('Error controlling door:', error);
    }
  };

  const handleManualDoorOpen = async () => {
    setProcessing(true);
    try {
      await openDoorFor10Seconds();
      alert('Pintu dibuka selama 10 detik');
    } catch (error) {
      console.error('Error opening door:', error);
      alert('Gagal membuka pintu');
    } finally {
      setProcessing(false);
    }
  };

  const sendEmailNotification = async (requestId, action) => {
    try {
      const request = visitorRequests.find(req => req.id === requestId);
      if (!request) return;

      const emailData = {
        to: request.email,
        subject: action === 'approved' ? 'Permintaan Kunjungan Disetujui' : 'Permintaan Kunjungan Ditolak',
        message: action === 'approved' 
          ? `Halo ${request.visitorName},\n\nPermintaan kunjungan Anda pada ${request.visitDate} pukul ${request.visitTime} telah disetujui. Pintu akan terbuka otomatis saat kedatangan.\n\nTerima kasih.`
          : `Halo ${request.visitorName},\n\nMaaf, permintaan kunjungan Anda pada ${request.visitDate} pukul ${request.visitTime} tidak dapat disetujui.\n\nSilakan hubungi administrator untuk informasi lebih lanjut.`
      };

      // Simpan log notifikasi ke Firebase
      await push(ref(db, 'email_notifications'), {
        ...emailData,
        requestId: requestId,
        sentAt: Date.now(),
        status: 'sent'
      });

    } catch (error) {
      console.error('Error sending email notification:', error);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <Badge bg="warning">Menunggu</Badge>;
      case 'approved':
        return <Badge bg="success">Disetujui</Badge>;
      case 'rejected':
        return <Badge bg="danger">Ditolak</Badge>;
      default:
        return <Badge bg="secondary">Unknown</Badge>;
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '-';
    const date = new Date(timestamp);
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '-';
    const date = new Date(timestamp);
    return date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Calculate statistics
  const pendingCount = visitorRequests.filter(req => req.status === 'pending').length;
  const approvedCount = visitorRequests.filter(req => req.status === 'approved').length;
  const rejectedCount = visitorRequests.filter(req => req.status === 'rejected').length;

  // Filter requests based on search term and status
  const filteredRequests = visitorRequests.filter(request => {
    const matchesSearch = 
      request.visitorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.purpose.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || request.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  const newRequestsCount = visitorRequests.filter(req => 
    req.status === 'pending' && !req.notificationSent
  ).length;

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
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
          <h2>
            Permintaan Tamu 
            {newRequestsCount > 0 && (
              <Badge bg="danger" className="ms-2">
                <FontAwesomeIcon icon={faBell} className="me-1" />
                {newRequestsCount} Baru
              </Badge>
            )}
          </h2>
          <p className="text-muted">Kelola permintaan akses tamu ke gedung</p>
        </div>
        <div className="d-flex gap-2">
          <Button 
            variant={doorStatus ? "success" : "outline-success"} 
            onClick={handleManualDoorOpen}
            disabled={processing}
          >
            <FontAwesomeIcon 
              icon={doorStatus ? faDoorOpen : faDoorClosed} 
              className="me-2" 
            />
            {doorStatus ? 'Pintu Terbuka' : 'Buka Pintu Manual'}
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
            <Col md={6}>
              <InputGroup>
                <InputGroup.Text>
                  <FontAwesomeIcon icon={faSearch} />
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Cari tamu, perusahaan, tujuan, atau kontak..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={3}>
              <Form.Select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">Semua Status</option>
                <option value="pending">Menunggu</option>
                <option value="approved">Disetujui</option>
                <option value="rejected">Ditolak</option>
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Select>
                <option>Semua Tanggal</option>
                <option>Hari Ini</option>
                <option>Minggu Ini</option>
                <option>Bulan Ini</option>
              </Form.Select>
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
                  <th>Sensor</th>
                  <th>Tujuan</th>
                  <th>Kontak</th>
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
                        <small className="text-muted">{request.email}</small>
                      </div>
                    </td>
                    <td>
                      <Badge bg="info">{request.sensor_name}</Badge>
                    </td>
                    <td>
                      <div style={{ maxWidth: '200px' }}>
                        {request.purpose}
                      </div>
                    </td>
                    <td>
                      <div>
                        <strong>{request.contactPerson}</strong>
                        <br />
                        <small className="text-muted">{request.phone}</small>
                      </div>
                    </td>
                    <td>
                      <div>
                        <strong>{formatTimestamp(request.timestamp)}</strong>
                        <br />
                        <small className="text-muted">{formatTime(request.timestamp)}</small>
                      </div>
                    </td>
                    <td>
                      {getStatusBadge(request.status)}
                    </td>
                    <td>
                      <div className="d-flex gap-2">
                        <Button
                          variant="outline-info"
                          size="sm"
                          onClick={() => handleViewDetails(request)}
                        >
                          <FontAwesomeIcon icon={faEye} />
                        </Button>
                        {request.status === 'pending' && (
                          <>
                            <Button
                              variant="outline-success"
                              size="sm"
                              onClick={() => handleApprove(request.id)}
                              disabled={processing}
                            >
                              <FontAwesomeIcon icon={faCheck} />
                            </Button>
                            <Button
                              variant="outline-danger"
                              size="sm"
                              onClick={() => handleReject(request.id)}
                              disabled={processing}
                            >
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
                    <strong>Kontak Person:</strong> {selectedRequest.contactPerson}
                  </div>
                  <div className="mb-3">
                    <strong>Waktu Request:</strong> {new Date(selectedRequest.timestamp).toLocaleString('id-ID')}
                  </div>
                  <div className="mb-3">
                    <strong>Status:</strong> {getStatusBadge(selectedRequest.status)}
                  </div>
                  <div className="mb-3">
                    <strong>Status Pintu:</strong> 
                    <Badge bg={doorStatus ? "success" : "secondary"} className="ms-2">
                      {doorStatus ? 'Terbuka' : 'Tertutup'}
                    </Badge>
                  </div>
                </Col>
              </Row>
              
              {selectedRequest.status === 'pending' && (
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
    </div>
  );
};

export default VisitorRequests;