import React, { useState, useEffect } from "react";
import { ListGroup, Button, Badge, Row, Col, Card, Form, InputGroup, Alert, Modal } from "react-bootstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBell, faCheck, faTimes, faTrash, faSearch, faExclamationTriangle, faInfoCircle, faCheckCircle, faClock, faFilter, faEnvelope } from "@fortawesome/free-solid-svg-icons";

import { fetchNotifications, markAsRead, deleteNotification } from "../services/NotificationService";
import { useSettings } from '../contexts/SettingsContext';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [showRead, setShowRead] = useState(true);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const { t, language } = useSettings();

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
      if (unsubscribe && typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await markAsRead(id);
      // Tidak perlu update state manual karena real-time update
    } catch (error) {
      console.error("Error marking as read:", error);
      try { alert(t('delete_account')); } catch (e) {}
    }
  };

  const handleDeleteNotification = async (id) => {
    if (window.confirm(t('signout_confirm'))) {
      try {
        await deleteNotification(id);
        // Tidak perlu update state manual karena real-time update
      } catch (error) {
        console.error("Error deleting notification:", error);
        try { alert(t('saved_msg')); } catch (e) {}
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
    if (!timestamp) return "Unknown time";
    const n = Number(timestamp);
    if (isNaN(n)) return "Unknown time";
    try {
      const date = new Date(n);
      if (isNaN(date.getTime())) return "Unknown time";
      return date.toLocaleString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (e) {
      return "Unknown time";
    }
  };

  // Filter data
  const filteredNotifications = notifications.filter((n) => {
    const msg = n && n.message ? String(n.message) : "";
    const matchesSearch = msg.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesReadStatus = showRead || !n.read;
    // filter by type/priority if selected
    const matchesType = filterType === 'all' || (n && n.type === filterType);
    const matchesPriority = filterPriority === 'all' || (n && n.priority === filterPriority);
    return matchesSearch && matchesReadStatus && matchesType && matchesPriority;
  });

  // Icon berdasarkan tipe notifikasi
  const getNotificationIcon = (type) => {
    switch (type) {
      case "access":
        return faCheckCircle;
      case "guest":
        return faExclamationTriangle;
      default:
        return faInfoCircle;
    }
  };

  // Warna badge berdasarkan prioritas
  const getPriorityBadgeVariant = (priority) => {
    switch (priority) {
      case "high":
        return "danger";
      case "medium":
        return "warning";
      default:
        return "secondary";
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: "200px" }}>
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
        {t('notifications_menu')}
        <Badge bg="primary" className="ms-2">
          {notifications.filter((n) => !n.read).length}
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
                <Form.Control type="text" placeholder={language === 'id' ? 'Cari notifikasi...' : 'Search notifications...'} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </InputGroup>
            </Col>
            <Col md={3}>
              <Form.Select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                <option value="all">{language === 'id' ? 'Semua Tipe' : 'All Types'}</option>
                <option value="access">{language === 'id' ? 'Akses Diberikan' : 'Access Granted'}</option>
                <option value="guest">{language === 'id' ? 'Permintaan Tamu' : 'Guest Request'}</option>
                <option value="system">{language === 'id' ? 'Sistem' : 'System'}</option>
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
                <option value="all">{language === 'id' ? 'Semua Prioritas' : 'All Priorities'}</option>
                <option value="high">{language === 'id' ? 'Tinggi' : 'High'}</option>
                <option value="normal">{language === 'id' ? 'Normal' : 'Normal'}</option>
              </Form.Select>
            </Col>
          </Row>
          <Form.Check type="switch" id="show-read-switch" label="Tampilkan notifikasi yang sudah dibaca" checked={showRead} onChange={(e) => setShowRead(e.target.checked)} className="mt-2" />
        </Card.Body>
      </Card>

      {/* List Notifikasi */}
          {filteredNotifications.length === 0 ? (
        <Alert variant="info">
          <FontAwesomeIcon icon={faInfoCircle} className="me-2" />
          {notifications.length === 0 ? (language === 'id' ? 'Tidak ada notifikasi' : 'No notifications') : (language === 'id' ? 'Tidak ada notifikasi yang sesuai dengan filter' : 'No notifications match the filter')}
        </Alert>
      ) : (
        <ListGroup>
          {filteredNotifications.map((n) => (
            <ListGroup.Item key={n.id} action onClick={() => handleViewNotification(n)} className={!n.read ? "fw-bold" : ""}>
              <div className="d-flex justify-content-between align-items-start">
                <div className="flex-grow-1">
                  <div className="d-flex align-items-center mb-1">
                    <FontAwesomeIcon icon={getNotificationIcon(n.type)} className={`me-2 ${n.read ? "text-muted" : "text-primary"}`} />
                    <span className={n.read ? "text-muted" : ""}>{n.title}</span>
                    {!n.read && <FontAwesomeIcon icon={faEnvelope} className="text-primary ms-2" title="Belum dibaca" />}
                  </div>
                  <div className="text-muted small mb-1">{n.message}</div>
                  <div className="text-muted small">
                    <FontAwesomeIcon icon={faClock} className="me-1" />
                    {formatTimestamp(n.timestamp)}
                  </div>
                </div>
                <div className="d-flex flex-column align-items-end">
                  <Badge bg={getPriorityBadgeVariant(n.priority)} className="mb-1">
                    {language === 'id' ? n.priority : n.priority}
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
            <FontAwesomeIcon icon={getNotificationIcon(selectedNotification?.type)} className="me-2" />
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
            Prioritas: <Badge bg={getPriorityBadgeVariant(selectedNotification?.priority)}>{selectedNotification?.priority}</Badge>
          </div>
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
              <FontAwesomeIcon icon={faCheck} className="me-1" />
              Tandai Sudah Dibaca
            </Button>
          )}
        </Modal.Footer>
      </Modal>
    </div>
  );
  // primary render returned earlier in this component
};

export default Notifications;
