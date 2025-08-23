import React, { useState } from 'react';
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
  Alert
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
  faIdCard
} from '@fortawesome/free-solid-svg-icons';

const VisitorRequests = () => {
  const [showModal, setShowModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Sample visitor requests data
  const [visitorRequests, setVisitorRequests] = useState([
    {
      id: 1,
      visitorName: 'John Smith',
      company: 'ABC Corporation',
      purpose: 'Meeting dengan tim IT',
      contactPerson: 'Jane Doe',
      phone: '+62 812-3456-7890',
      email: 'john.smith@abc.com',
      visitDate: '2024-01-15',
      visitTime: '14:00',
      duration: '2 jam',
      status: 'pending',
      requestDate: '2024-01-14',
      idCard: 'KTP123456789',
      vehicleNumber: 'B 1234 ABC'
    },
    {
      id: 2,
      visitorName: 'Sarah Johnson',
      company: 'XYZ Ltd',
      purpose: 'Presentasi produk',
      contactPerson: 'Mike Wilson',
      phone: '+62 812-3456-7891',
      email: 'sarah.johnson@xyz.com',
      visitDate: '2024-01-15',
      visitTime: '10:00',
      duration: '3 jam',
      status: 'approved',
      requestDate: '2024-01-13',
      idCard: 'KTP987654321',
      vehicleNumber: 'B 5678 XYZ'
    },
    {
      id: 3,
      visitorName: 'David Brown',
      company: 'Tech Solutions',
      purpose: 'Maintenance server',
      contactPerson: 'John Doe',
      phone: '+62 812-3456-7892',
      email: 'david.brown@tech.com',
      visitDate: '2024-01-16',
      visitTime: '09:00',
      duration: '4 jam',
      status: 'rejected',
      requestDate: '2024-01-14',
      idCard: 'KTP456789123',
      vehicleNumber: 'B 9012 DEF'
    },
    {
      id: 4,
      visitorName: 'Lisa Davis',
      company: 'Marketing Pro',
      purpose: 'Konsultasi marketing',
      contactPerson: 'Sarah Wilson',
      phone: '+62 812-3456-7893',
      email: 'lisa.davis@marketing.com',
      visitDate: '2024-01-15',
      visitTime: '15:30',
      duration: '1.5 jam',
      status: 'pending',
      requestDate: '2024-01-14',
      idCard: 'KTP789123456',
      vehicleNumber: 'B 3456 GHI'
    }
  ]);

  const handleViewDetails = (request) => {
    setSelectedRequest(request);
    setShowModal(true);
  };

  const handleApprove = (id) => {
    setVisitorRequests(visitorRequests.map(request => 
      request.id === id ? { ...request, status: 'approved' } : request
    ));
  };

  const handleReject = (id) => {
    setVisitorRequests(visitorRequests.map(request => 
      request.id === id ? { ...request, status: 'rejected' } : request
    ));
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

  const filteredRequests = visitorRequests.filter(request => {
    const matchesSearch = request.visitorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         request.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         request.contactPerson.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || request.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  const pendingCount = visitorRequests.filter(req => req.status === 'pending').length;
  const approvedCount = visitorRequests.filter(req => req.status === 'approved').length;
  const rejectedCount = visitorRequests.filter(req => req.status === 'rejected').length;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2>Permintaan Tamu</h2>
          <p className="text-muted">Kelola permintaan akses tamu ke gedung</p>
        </div>
        <div className="d-flex gap-2">
          <Button variant="success">
            <FontAwesomeIcon icon={faCheck} className="me-2" />
            Bulk Approve
          </Button>
          <Button variant="danger">
            <FontAwesomeIcon icon={faTimes} className="me-2" />
            Bulk Reject
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon icon={faUserPlus} size="2x" className="text-primary mb-2" />
            <h4>{visitorRequests.length}</h4>
            <p className="text-muted mb-0">Total Permintaan</p>
          </div>
        </Col>
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon icon={faClock} size="2x" className="text-warning mb-2" />
            <h4>{pendingCount}</h4>
            <p className="text-muted mb-0">Menunggu Persetujuan</p>
          </div>
        </Col>
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon icon={faCheck} size="2x" className="text-success mb-2" />
            <h4>{approvedCount}</h4>
            <p className="text-muted mb-0">Disetujui</p>
          </div>
        </Col>
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon icon={faTimes} size="2x" className="text-danger mb-2" />
            <h4>{rejectedCount}</h4>
            <p className="text-muted mb-0">Ditolak</p>
          </div>
        </Col>
      </Row>

      {/* Search and Filter */}
      <div className="dashboard-card mb-4">
        <Row>
          <Col md={6}>
            <InputGroup>
              <InputGroup.Text>
                <FontAwesomeIcon icon={faSearch} />
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder="Cari tamu, perusahaan, atau kontak..."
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
      </div>

      {/* Visitor Requests Table */}
      <div className="table-container">
        <Table responsive hover>
          <thead>
            <tr>
              <th>ID</th>
              <th>Nama Tamu</th>
              <th>Perusahaan</th>
              <th>Tujuan</th>
              <th>Kontak</th>
              <th>Tanggal Kunjungan</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filteredRequests.map((request) => (
              <tr key={request.id}>
                <td>
                  <strong>#{request.id}</strong>
                </td>
                <td>
                  <div>
                    <strong>{request.visitorName}</strong>
                    <br />
                    <small className="text-muted">{request.email}</small>
                  </div>
                </td>
                <td>
                  <Badge bg="secondary">{request.company}</Badge>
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
                    <strong>{request.visitDate}</strong>
                    <br />
                    <small className="text-muted">{request.visitTime} ({request.duration})</small>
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
                        >
                          <FontAwesomeIcon icon={faCheck} />
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleReject(request.id)}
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
      </div>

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
                  <h6>Informasi Tamu</h6>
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
                  <h6>Informasi Kunjungan</h6>
                  <div className="mb-3">
                    <strong>Tujuan:</strong> {selectedRequest.purpose}
                  </div>
                  <div className="mb-3">
                    <strong>Kontak Person:</strong> {selectedRequest.contactPerson}
                  </div>
                  <div className="mb-3">
                    <strong>Tanggal Kunjungan:</strong> {selectedRequest.visitDate}
                  </div>
                  <div className="mb-3">
                    <strong>Waktu:</strong> {selectedRequest.visitTime}
                  </div>
                  <div className="mb-3">
                    <strong>Durasi:</strong> {selectedRequest.duration}
                  </div>
                  <div className="mb-3">
                    <strong>Status:</strong> {getStatusBadge(selectedRequest.status)}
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
                    >
                      <FontAwesomeIcon icon={faCheck} className="me-1" />
                      Setujui
                    </Button>
                    <Button 
                      variant="danger" 
                      size="sm"
                      onClick={() => {
                        handleReject(selectedRequest.id);
                        setShowModal(false);
                      }}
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
      </Modal>
    </div>
  );
};

export default VisitorRequests;
