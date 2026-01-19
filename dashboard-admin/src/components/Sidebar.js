import React, { useState, useRef } from "react";
import { Nav } from "react-bootstrap";
import { Link, useLocation } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTachometerAlt, faShieldAlt, faUsers, faUserPlus, faBell, faVideo, faDoorOpen, faChartLine, faUser, faCog } from "@fortawesome/free-solid-svg-icons";
import { useSettings } from '../contexts/SettingsContext';

const Sidebar = ({ isOpen = false }) => {
  const location = useLocation();
  const { t, preference } = useSettings();
  // navRef removed since scroll controls are removed

  const menuItems = [
    { path: "/", icon: faTachometerAlt, labelKey: 'home' },
    { path: "/security-access", icon: faShieldAlt, labelKey: 'security_access' },
    { path: "/employee-data", icon: faUsers, labelKey: 'employee_data' },
    { path: "/visitor-requests", icon: faUserPlus, labelKey: 'visitor_requests' },
    { path: "/access-log", icon: faChartLine, labelKey: 'access_log' },
    { path: "/notifications", icon: faBell, labelKey: 'notifications_menu' },
    { path: "/camera-feed", icon: faVideo, labelKey: 'camera_feed' },
    { path: "/face-database", icon: faUser, labelKey: 'face_database' },
  { path: "/ml-analytics", icon: faChartLine, labelKey: 'Sistem Analitik' },
    { path: "/smart-door", icon: faDoorOpen, labelKey: 'smart_door' },
    { path: "/settings", icon: faCog, labelKey: 'settings' }
  ];

  return (
    <div className={`sidebar ${isOpen ? "show" : ""}`}>
      <div className="sidebar-header d-flex flex-column align-items-center">
        <div style={{ width: '100%', display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: 12 }}>
          {/* logo on the left */}
          <img src="/logo192.png" alt="Smart Door" style={{ width: 40, height: 40, objectFit: 'contain', borderRadius: 6 }} />
          <div>
            <h3 className="text-gradient" style={{ margin: 0 }}>{t('home')} Admin</h3>
            <small className="sidebar-subtitle">{t('description')}</small>
          </div>
        </div>
      </div>

      <Nav className="flex-column">
        {menuItems.map((item) => (
          <Nav.Link
            key={item.path}
            as={Link}
            to={item.path}
            className={location.pathname === item.path ? "active" : ""}
            title={t(item.labelKey)}
          >
            {item.icon && <FontAwesomeIcon icon={item.icon} />}
            <span className="nav-label">{t(item.labelKey)}</span>
          </Nav.Link>
        ))}
      </Nav>
    </div>
  );
};

export default Sidebar;
