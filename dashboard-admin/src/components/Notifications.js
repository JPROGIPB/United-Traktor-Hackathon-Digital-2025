import React, { useState } from 'react';
import { 
  ListGroup, 
  Button, 
  Badge, 
  Row, 
  Col, 
  Card,
  Form,
  InputGroup,
  Alert,
  Modal
} from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faBell, 
  faCheck, 
  faTimes, 
  faTrash, 
  faSearch,
  faExclamationTriangle,
  faInfoCircle,
  faCheckCircle,
  faClock,
  faFilter,
  faEnvelope,
  faEnvelopeOpen
} from '@fortawesome/free-solid-svg-icons';

const Notifications = () => {
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      title: 'Permintaan Akses Baru',
      message: 'John Smith dari ABC Corporation meminta akses untuk meeting dengan tim IT',
      type: 'warning',
      priority: 'high',
      timestamp: '2024-01-15 14:30:00',
      read: false,
      category: 'access_request'
    },
    {
      id: 2,
      title: 'Camera Motion Detected',
      message: 'Gerakan terdeteksi di area pintu utama pada Camera 1',
      type: 'info',
      priority: 'medium',
      timestamp: '2024-01-15 14:25:00',
      read: false,
      category: 'security_alert'
    },
    {
      id: 3,
      title: 'Akses Ditolak',
      message: 'Akses ditolak untuk user ID: EMP005 - Karyawan tidak terdaftar',
      type: 'danger',
      priority: 'high',
      timestamp: '2024-01-15 14:20:00',
      read: true,
      category: 'access_denied'
    },
    {
      id: 4,
      title: 'Sistem Backup Berhasil',
      message: 'Backup database keamanan berhasil diselesaikan pada 14:15:00',
      type: 'success',
      priority: 'low',
      timestamp: '2024-01-15 14:15:00',
      read: true,
      category: 'system'
    },
    {
      id: 5,
      title: 'Pintu Terbuka',
      message: 'Pintu utama telah dibuka oleh John Doe (EMP001)',
      type: 'info',
      priority: 'medium',
      timestamp: '2024-01-15 14:10:00',
      read: false,
      category: 'door_access'
    },
    {
      id: 6,
      title: 'Maintenance Jadwal',
      message: 'Jadwal maintenance sistem keamanan besok pukul 09:00 WIB',
      type: 'warning',
      priority: 'medium',
      timestamp: '2024-01-15 14:05:00',
      read: true,
      category: 'maintenance'
    }
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [showRead, setShowRead] = useState(true);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const getTypeIcon = (type) => {
    switch (type) {
      case 'warning':
        return <FontAwesomeIcon icon={faExclamationTriangle} className="text-warning" />;
      case 'danger':
        return <FontAwesomeIcon icon={faTimes} className="text-danger" />;
      case 'success':
        return <FontAwesomeIcon icon={faCheckCircle} className="text-success" />;
      case 'info':
        return <FontAwesomeIcon icon={faInfoCircle} className="text-info" />;
      default:
        return <FontAwesomeIcon icon={faBell} className="text-secondary" />;
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'high':
        return <Badge bg="danger">High</Badge>;
      case 'medium':
        return <Badge bg="warning">Medium</Badge>;
      case 'low':
        return <Badge bg="success">Low</Badge>;
      default:
        return <Badge bg="secondary">Unknown</Badge>;
    }
  };

  const handleMarkAsRead = (id) => {
    setNotifications(notifications.map(notification =>
      notification.id === id ? { ...notification, read: true } : notification
    ));
  };

  const handleMarkAllAsRead = () => {
    setNotifications(notifications.map(notification => ({ ...notification, read: true })));
  };

  const handleDeleteNotification = (id) => {
    setNotifications(notifications.filter(notification => notification.id !== id));
  };

  const handleViewNotification = (notification) => {
    setSelectedNotification(notification);
    setShowModal(true);
    if (!notification.read) {
      handleMarkAsRead(notification.id);
    }
  };

  const filteredNotifications = notifications.filter(notification => {
    const matchesSearch = notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         notification.message.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = filterType === 'all' || notification.type === filterType;
    const matchesPriority = filterPriority === 'all' || notification.priority === filterPriority;
    const matchesReadStatus = showRead || !notification.read;
    
    return matchesSearch && matchesType && matchesPriority && matchesReadStatus;
  });

  const unreadCount = notifications.filter(n => !n.read).length;
  const highPriorityCount = notifications.filter(n => n.priority === 'high' && !n.read).length;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2>Notifikasi</h2>
          <p className="text-muted">Kelola semua notifikasi sistem keamanan</p>
        </div>
        <div className="d-flex gap-2">
          <Button variant="outline-primary" onClick={handleMarkAllAsRead}>
            <FontAwesomeIcon icon={faCheck} className="me-2" />
            Tandai Semua Dibaca
          </Button>
          <Button variant="outline-danger">
            <FontAwesomeIcon icon={faTrash} className="me-2" />
            Hapus Semua
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon icon={faBell} size="2x" className="text-primary mb-2" />
            <h4>{notifications.length}</h4>
            <p className="text-muted mb-0">Total Notifikasi</p>
          </div>
        </Col>
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon icon={faEnvelope} size="2x" className="text-warning mb-2" />
            <h4>{unreadCount}</h4>
            <p className="text-muted mb-0">Belum Dibaca</p>
          </div>
        </Col>
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon icon={faExclamationTriangle} size="2x" className="text-danger mb-2" />
            <h4>{highPriorityCount}</h4>
            <p className="text-muted mb-0">Prioritas Tinggi</p>
          </div>
        </Col>
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon icon={faClock} size="2x" className="text-info mb-2" />
            <h4>24/7</h4>
            <p className="text-muted mb-0">Monitoring Aktif</p>
          </div>
        </Col>
      </Row>

      {/* Search and Filter */}
      <div className="dashboard-card mb-4">
        <Row>
          <Col md={4}>
            <InputGroup>
              <InputGroup.Text>
                <FontAwesomeIcon icon={faSearch} />
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder="Cari notifikasi..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </InputGroup>
          </Col>
          <Col md={2}>
            <Form.Select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">Semua Tipe</option>
              <option value="warning">Warning</option>
              <option value="danger">Danger</option>
              <option value="success">Success</option>
              <option value="info">Info</option>
            </Form.Select>
          </Col>
          <Col md={2}>
            <Form.Select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
            >
              <option value="all">Semua Prioritas</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Form.Select>
          </Col>
          <Col md={2}>
            <Form.Check
              type="switch"
              id="show-read-switch"
              label="Tampilkan Dibaca"
              checked={showRead}
              onChange={(e) => setShowRead(e.target.checked)}
            />
          </Col>
          <Col md={2}>
            <Button variant="outline-secondary" className="w-100">
              <FontAwesomeIcon icon={faFilter} className="me-2" />
              Filter
            </Button>
          </Col>
        </Row>
      </div>

      {/* Notifications List */}
      <Row>
        <Col lg={8}>
          <div className="dashboard-card">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5>Daftar Notifikasi</h5>
              <Badge bg="primary">{filteredNotifications.length} notifikasi</Badge>
            </div>
            
            {filteredNotifications.length === 0 ? (
              <Alert variant="info" className="text-center">
                <FontAwesomeIcon icon={faBell} size="2x" className="mb-3" />
                <h6>Tidak ada notifikasi</h6>
                <p className="mb-0">Tidak ada notifikasi yang sesuai dengan filter yang dipilih.</p>
              </Alert>
            ) : (
              <ListGroup>
                {filteredNotifications.map((notification) => (
                  <ListGroup.Item
                    key={notification.id}
                    className={`d-flex justify-content-between align-items-start p-3 ${
                      !notification.read ? 'notification-item' : ''
                    }`}
                    action
                    onClick={() => handleViewNotification(notification)}
                  >
                    <div className="d-flex align-items-start flex-grow-1">
                      <div className="me-3 mt-1">
                        {getTypeIcon(notification.type)}
                      </div>
                      <div className="flex-grow-1">
                        <div className="d-flex justify-content-between align-items-start">
                          <h6 className="mb-1">
                            {notification.title}
                            {!notification.read && (
                              <FontAwesomeIcon 
                                icon={faEnvelope} 
                                className="ms-2 text-primary" 
                                size="sm"
                              />
                            )}
                          </h6>
                          <div className="d-flex gap-2">
                            {getPriorityBadge(notification.priority)}
                            <small className="text-muted">
                              {new Date(notification.timestamp).toLocaleTimeString()}
                            </small>
                          </div>
                        </div>
                        <p className="mb-1 text-muted" style={{ fontSize: '0.9rem' }}>
                          {notification.message}
                        </p>
                        <small className="text-muted">
                          {new Date(notification.timestamp).toLocaleDateString()}
                        </small>
                      </div>
                    </div>
                    <div className="d-flex gap-1">
                      {!notification.read && (
                        <Button
                          variant="outline-primary"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkAsRead(notification.id);
                          }}
                        >
                          <FontAwesomeIcon icon={faCheck} />
                        </Button>
                      )}
                      <Button
                        variant="outline-danger"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNotification(notification.id);
                        }}
                      >
                        <FontAwesomeIcon icon={faTrash} />
                      </Button>
                    </div>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            )}
          </div>
        </Col>
        
        <Col lg={4}>
          <div className="dashboard-card">
            <h5>Kategori Notifikasi</h5>
            <div className="list-group list-group-flush">
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Access Request</span>
                <Badge bg="primary">{notifications.filter(n => n.category === 'access_request').length}</Badge>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Security Alert</span>
                <Badge bg="warning">{notifications.filter(n => n.category === 'security_alert').length}</Badge>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Access Denied</span>
                <Badge bg="danger">{notifications.filter(n => n.category === 'access_denied').length}</Badge>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>System</span>
                <Badge bg="info">{notifications.filter(n => n.category === 'system').length}</Badge>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Door Access</span>
                <Badge bg="success">{notifications.filter(n => n.category === 'door_access').length}</Badge>
              </div>
            </div>
          </div>
        </Col>
      </Row>

      {/* Notification Detail Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>
            {selectedNotification && (
              <div className="d-flex align-items-center">
                {getTypeIcon(selectedNotification.type)}
                <span className="ms-2">{selectedNotification.title}</span>
              </div>
            )}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedNotification && (
            <div>
              <div className="mb-3">
                <strong>Pesan:</strong>
                <p className="mt-2">{selectedNotification.message}</p>
              </div>
              <div className="mb-3">
                <strong>Prioritas:</strong> {getPriorityBadge(selectedNotification.priority)}
              </div>
              <div className="mb-3">
                <strong>Kategori:</strong> {selectedNotification.category.replace('_', ' ').toUpperCase()}
              </div>
              <div className="mb-3">
                <strong>Waktu:</strong> {new Date(selectedNotification.timestamp).toLocaleString()}
              </div>
              <div className="mb-3">
                <strong>Status:</strong> 
                {selectedNotification.read ? (
                  <Badge bg="success" className="ms-2">Dibaca</Badge>
                ) : (
                  <Badge bg="warning" className="ms-2">Belum Dibaca</Badge>
                )}
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>
            Tutup
          </Button>
          {selectedNotification && !selectedNotification.read && (
            <Button 
              variant="primary"
              onClick={() => {
                handleMarkAsRead(selectedNotification.id);
                setShowModal(false);
              }}
            >
              Tandai Dibaca
            </Button>
          )}
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default Notifications;
