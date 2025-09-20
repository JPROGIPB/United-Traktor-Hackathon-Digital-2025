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

import { fetchNotifications, markAsRead } from "../services/NotificationService";

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [showRead, setShowRead] = useState(true);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Load dari Firebase
  useEffect(() => {
    const loadData = async () => {
      const data = await fetchNotifications();
      setNotifications(data);
    };
    loadData();
  }, []);

  const handleMarkAsRead = async (id) => {
    await markAsRead(id); 
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    );
  };

  const handleDeleteNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const handleViewNotification = (n) => {
    setSelectedNotification(n);
    setShowModal(true);
    if (!n.read) handleMarkAsRead(n.id);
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

  return (
    <div>
      <h2>Notifikasi</h2>
      {/* Search & filter */}
      <InputGroup className="mb-3">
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

      {/* List notifikasi */}
      {filteredNotifications.length === 0 ? (
        <Alert variant="info">Tidak ada notifikasi</Alert>
      ) : (
        <ListGroup>
          {filteredNotifications.map((n) => (
            <ListGroup.Item
              key={n.id}
              action
              onClick={() => handleViewNotification(n)}
            >
              <div className="d-flex justify-content-between align-items-center">
                <span>
                  {n.title}{" "}
                  {!n.read && (
                    <FontAwesomeIcon icon={faEnvelope} className="text-primary" />
                  )}
                </span>
                <Badge bg="secondary">{n.priority}</Badge>
              </div>
              <small className="text-muted">{n.message}</small>
            </ListGroup.Item>
          ))}
        </ListGroup>
      )}

      {/* Modal detail */}
      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>{selectedNotification?.title}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>{selectedNotification?.message}</p>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default Notifications;
