import React, { useState, useEffect } from "react";
import { 
  ListGroup, Button, Badge, Row, Col, Card, Form,
  InputGroup, Alert, Modal
} from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faBell, faCheck, faTimes, faTrash, faSearch,
  faExclamationTriangle, faInfoCircle, faCheckCircle,
  faClock, faFilter, faEnvelope
} from '@fortawesome/free-solid-svg-icons';

import { fetchNotifications, markAsRead, deleteNotification } from "../services/NotificationService";

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [showRead, setShowRead] = useState(true);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load real-time data dari Firebase
  useEffect(() => {
    const unsubscribe = fetchNotifications((data) => {
      setNotifications(data);
      setLoading(false);
    });

    // Cleanup function
    return () => {
      // Jika menggunakan onValue, kita perlu memutuskan listener
      // Biasanya onValue mengembalikan unsubscribe function
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await markAsRead(id);
      // Tidak perlu update state manual karena real-time update
    } catch (error) {
      console.error('Error marking as read:', error);
      alert('Gagal menandai notifikasi sebagai sudah dibaca');
    }
  };

  const handleDeleteNotification = async (id) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus notifikasi ini?')) {
      try {
        await deleteNotification(id);
        // Tidak perlu update state manual karena real-time update
      } catch (error) {
        console.error('Error deleting notification:', error);
        alert('Gagal menghapus notifikasi');
      }
    }
  };

  const handleViewNotification = (n) => {
    setSelectedNotification(n);
    setShowModal(true);
    if (!n.read) {
      handleMarkAsRead(n.id);
    }
  };

  // Format timestamp menjadi tanggal yang lebih readable
  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'Unknown time';
    const date = new Date(timestamp);
    return date.toLocaleString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Filter data
  const filteredNotifications = notifications.filter(n => {
    const matchesSearch = n.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          n.message.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "all" || n.type === filterType;
    const matchesPriority = filterPriority === "all" || n.priority === filterPriority;
    const matchesReadStatus = showRead || !n.read;
    return matchesSearch && matchesType && matchesPriority && matchesReadStatus;
  });

  // Icon berdasarkan tipe notifikasi
  const getNotificationIcon = (type) => {
    switch (type) {
      case 'access':
        return faCheckCircle;
      case 'guest':
        return faExclamationTriangle;
      default:
        return faInfoCircle;
    }
  };

  // Warna badge berdasarkan prioritas
  const getPriorityBadgeVariant = (priority) => {
    switch (priority) {
      case 'high':
        return 'danger';
      case 'medium':
        return 'warning';
      default:
        return 'secondary';
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '200px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2>
        <FontAwesomeIcon icon={faBell} className="me-2" />
        Notifikasi
        <Badge bg="primary" className="ms-2">
          {notifications.filter(n => !n.read).length}
        </Badge>
      </h2>

      {/* Search & Filter Section */}
      <Card className="mb-3">
        <Card.Body>
          <Row>
            <Col md={6}>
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
            <Col md={3}>
              <Form.Select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="all">Semua Tipe</option>
                <option value="access">Akses Diberikan</option>
                <option value="guest">Permintaan Tamu</option>
                <option value="system">Sistem</option>
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
              >
                <option value="all">Semua Prioritas</option>
                <option value="high">Tinggi</option>
                <option value="normal">Normal</option>
              </Form.Select>
            </Col>
          </Row>
          <Form.Check
            type="switch"
            id="show-read-switch"
            label="Tampilkan notifikasi yang sudah dibaca"
            checked={showRead}
            onChange={(e) => setShowRead(e.target.checked)}
            className="mt-2"
          />
        </Card.Body>
      </Card>

      {/* List Notifikasi */}
      {filteredNotifications.length === 0 ? (
        <Alert variant="info">
          <FontAwesomeIcon icon={faInfoCircle} className="me-2" />
          {notifications.length === 0 ? 'Tidak ada notifikasi' : 'Tidak ada notifikasi yang sesuai dengan filter'}
        </Alert>
      ) : (
        <ListGroup>
          {filteredNotifications.map((n) => (
            <ListGroup.Item
              key={n.id}
              action
              onClick={() => handleViewNotification(n)}
              className={!n.read ? 'fw-bold' : ''}
            >
              <div className="d-flex justify-content-between align-items-start">
                <div className="flex-grow-1">
                  <div className="d-flex align-items-center mb-1">
                    <FontAwesomeIcon 
                      icon={getNotificationIcon(n.type)} 
                      className={`me-2 ${n.read ? 'text-muted' : 'text-primary'}`}
                    />
                    <span className={n.read ? 'text-muted' : ''}>
                      {n.title}
                    </span>
                    {!n.read && (
                      <FontAwesomeIcon 
                        icon={faEnvelope} 
                        className="text-primary ms-2" 
                        title="Belum dibaca"
                      />
                    )}
                  </div>
                  <div className="text-muted small mb-1">{n.message}</div>
                  <div className="text-muted small">
                    <FontAwesomeIcon icon={faClock} className="me-1" />
                    {formatTimestamp(n.timestamp)}
                  </div>
                </div>
                <div className="d-flex flex-column align-items-end">
                  <Badge 
                    bg={getPriorityBadgeVariant(n.priority)} 
                    className="mb-1"
                  >
                    {n.priority}
                  </Badge>
                  <Button
                    variant="outline-danger"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteNotification(n.id);
                    }}
                    title="Hapus notifikasi"
                  >
                    <FontAwesomeIcon icon={faTrash} />
                  </Button>
                </div>
              </div>
            </ListGroup.Item>
          ))}
        </ListGroup>
      )}

      {/* Modal Detail Notifikasi */}
      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>
            <FontAwesomeIcon 
              icon={getNotificationIcon(selectedNotification?.type)} 
              className="me-2"
            />
            {selectedNotification?.title}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>{selectedNotification?.message}</p>
          <div className="text-muted small">
            <FontAwesomeIcon icon={faClock} className="me-1" />
            Waktu: {formatTimestamp(selectedNotification?.timestamp)}
          </div>
          <div className="text-muted small">
            Prioritas: <Badge bg={getPriorityBadgeVariant(selectedNotification?.priority)}>
              {selectedNotification?.priority}
            </Badge>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button 
            variant="secondary" 
            onClick={() => setShowModal(false)}
          >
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
              <FontAwesomeIcon icon={faCheck} className="me-1" />
              Tandai Sudah Dibaca
            </Button>
          )}
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default Notifications;
