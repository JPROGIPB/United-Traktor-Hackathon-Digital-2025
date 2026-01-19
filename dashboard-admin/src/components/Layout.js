import React, { useState } from "react";
import { Container, Navbar, Nav, Dropdown, Modal } from "react-bootstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser, faSignOutAlt, faCog, faBell, faBars } from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "../contexts/AuthContext";
import { logout } from "../services/AuthService";
import { useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import GuestRequestToasts from "./GuestRequestToasts";
import CameraFeed from "./CameraFeed";
import { useSettings } from '../contexts/SettingsContext';

const Layout = ({ children }) => {
  const { user, setUser, setIsAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [emergencyMode] = useState(false); // optional global state
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showCamModal, setShowCamModal] = useState(false);
  const { t } = useSettings();

  const handleLogout = async () => {
    try {
      const result = await logout();
      if (result.success) {
        setUser(null);
        setIsAuthenticated(false);
        navigate("/login");
      }
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleOpenCamFromToast = () => {
    setShowCamModal(true);
  };

  return (
    <div className="d-flex">
      <Sidebar isOpen={sidebarOpen} />
      <div className="main-content flex-grow-1">
        {/* Global Guest Request Toasts */}
        <GuestRequestToasts emergencyMode={emergencyMode} onOpenCam={handleOpenCamFromToast} />

        {/* Global Camera Modal */}
        <Modal show={showCamModal} onHide={() => setShowCamModal(false)} size="xl" centered>
          <Modal.Header closeButton>
            <Modal.Title>{t('camera_feed')}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <CameraFeed />
          </Modal.Body>
        </Modal>

        {/* Top Navigation Bar */}
        <Navbar expand="lg" className="border-bottom shadow-sm">
          <Container fluid>
            <div className="d-flex align-items-center gap-2">
              <button className="btn btn-outline-primary d-inline d-md-none" onClick={() => setSidebarOpen((prev) => !prev)} aria-label="Toggle sidebar">
                <FontAwesomeIcon icon={faBars} />
              </button>
              <Navbar.Brand className="fw-bold text-gradient mb-0">Admin Dashboard</Navbar.Brand>
            </div>

            <Navbar.Toggle aria-controls="basic-navbar-nav" />
            <Navbar.Collapse id="basic-navbar-nav">
              <Nav className="ms-auto nav-plain">
                {/* Notifications */}
                <Nav.Link href="#" className="position-relative">
                  <FontAwesomeIcon icon={faBell} size="lg" />
                  <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">3</span>
                </Nav.Link>

                {/* User Dropdown */}
                <Dropdown align="end">
                  <Dropdown.Toggle variant="link" className="text-decoration-none user-toggle">
                    <div className="d-flex align-items-center">
                      <div className="user-avatar me-2">
                        <FontAwesomeIcon icon={faUser} />
                      </div>
                      <span>{user?.displayName || user?.email || "User"}</span>
                    </div>
                  </Dropdown.Toggle>

                  <Dropdown.Menu>
                    <Dropdown.Header>
                      <div className="text-center">
                        <div className="user-avatar-large mb-2">
                          <FontAwesomeIcon icon={faUser} />
                        </div>
                        <div className="fw-bold">{user?.displayName || "Admin"}</div>
                        <small className="text-muted">{user?.email}</small>
                      </div>
                    </Dropdown.Header>
                    <Dropdown.Divider />
                    <Dropdown.Item href="#">
                      <FontAwesomeIcon icon={faCog} className="me-2" />
                      {t('settings')}
                    </Dropdown.Item>
                    <Dropdown.Divider />
                    <Dropdown.Item onClick={handleLogout} className="text-danger">
                      <FontAwesomeIcon icon={faSignOutAlt} className="me-2" />
                      {t('logout')}
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              </Nav>
            </Navbar.Collapse>
          </Container>
        </Navbar>

        {/* Main Content */}
        <div className="content-wrapper">
          <div className="p-4 fade-in">{children}</div>
        </div>
        {/* Mobile Backdrop */}
        {sidebarOpen && <div className="mobile-backdrop d-md-none" onClick={() => setSidebarOpen(false)} role="button" aria-label="Close sidebar" />}
      </div>
    </div>
  );
};

export default Layout;
