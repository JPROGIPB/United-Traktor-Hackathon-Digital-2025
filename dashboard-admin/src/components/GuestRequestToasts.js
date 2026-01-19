import React, { useEffect, useState } from "react";
import { Toast, ToastContainer, Button } from "react-bootstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser, faCheck, faTimes, faVideo } from "@fortawesome/free-solid-svg-icons";
import { fetchGuestRequests, approveGuestRequest, rejectGuestRequest } from "../services/GuestRequestService";

const GuestRequestToasts = ({ emergencyMode = false, onOpenCam }) => {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const unsubscribe = fetchGuestRequests((requests) => {
      const waiting = (requests || []).filter((r) => (r.status || "waiting") === "waiting");
      // Limit visible toasts to last 5
      setToasts(waiting.slice(0, 5));
    });
    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const handleAccept = async (id) => {
    if (emergencyMode) return;
    try {
      await approveGuestRequest(id);
    } catch (e) {}
  };

  const handleDeny = async (id) => {
    if (emergencyMode) return;
    try {
      await rejectGuestRequest(id);
    } catch (e) {}
  };

  return (
  <ToastContainer position="top-end" className="p-3 toast-top-end">
      {toasts.map((req) => (
        <Toast key={req.id} bg="light" onClose={() => setToasts(toasts.filter((t) => t.id !== req.id))} autohide={false}>
          <Toast.Header closeButton>
            <FontAwesomeIcon icon={faUser} className="me-2" />
            <strong className="me-auto">Guest Request</strong>
            <small>{req.visitTime || req.requestDate}</small>
          </Toast.Header>
          <Toast.Body>
            <div className="mb-2">
              <div>
                <strong>{req.sensorName || req.userName || "Visitor"}</strong> meminta akses
              </div>
              <small className="text-muted">ID: {req.sensorId || req.userId}</small>
            </div>
            <div className="d-flex gap-2">
              <Button size="sm" variant="success" disabled={emergencyMode} onClick={() => handleAccept(req.id)}>
                <FontAwesomeIcon icon={faCheck} className="me-1" /> Accept
              </Button>
              <Button size="sm" variant="danger" disabled={emergencyMode} onClick={() => handleDeny(req.id)}>
                <FontAwesomeIcon icon={faTimes} className="me-1" /> Deny
              </Button>
              <Button size="sm" variant="info" onClick={() => onOpenCam && onOpenCam(req)}>
                <FontAwesomeIcon icon={faVideo} className="me-1" /> Open Cam
              </Button>
            </div>
          </Toast.Body>
        </Toast>
      ))}
    </ToastContainer>
  );
};

export default GuestRequestToasts;


