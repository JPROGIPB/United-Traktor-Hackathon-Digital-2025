import React from 'react';
import { Nav } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faTachometerAlt, 
  faShieldAlt, 
  faUsers, 
  faUserPlus, 
  faBell, 
  faVideo, 
  faDoorOpen,
  faChartLine,
  faUser,
  faEye,
  faUserCheck,
  faRobot,
  faVideoCamera
} from '@fortawesome/free-solid-svg-icons';

const Sidebar = () => {
  const location = useLocation();

  const menuItems = [
    {
      path: '/',
      icon: faTachometerAlt,
      label: 'Dashboard'
    },
    {
      path: '/security-access',
      icon: faShieldAlt,
      label: 'Security Access'
    },
    {
      path: '/employee-data',
      icon: faUsers,
      label: 'Data Karyawan'
    },
    {
      path: '/visitor-requests',
      icon: faUserPlus,
      label: 'Permintaan Tamu'
    },
    {
      path: '/notifications',
      icon: faBell,
      label: 'Notifikasi'
    },
    {
      path: '/camera-feed',
      icon: faVideo,
      label: 'Camera Feed'
    },
    {
      path: '/face-live',
      icon: faVideoCamera,
      label: 'Face Live'
    },
    {
      path: '/face-database',
      icon: faUser,
      label: 'Face Database'
    },
    {
      path: '/ml-analytics',
      icon: faChartLine,
      label: 'ML Analytics'
    },
    {
      path: '/smart-door',
      icon: faDoorOpen,
      label: 'Smart Door Control'
    },
    {
      path: '/face-api-demo',
      icon: faRobot,
      label: 'Face API Demo'
    },
    {
      path: '/face-detection',
      icon: faEye,
      label: 'Face Detection'
    },
    {
      path: '/face-recognition',
      icon: faUserCheck,
      label: 'Face Recognition'
    }
  ];

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h3>Admin Dashboard</h3>
        <small style={{ color: 'rgba(255,255,255,0.7)' }}>Security Management System</small>
      </div>
      
      <Nav className="flex-column">
        {menuItems.map((item) => (
          <Nav.Link
            key={item.path}
            as={Link}
            to={item.path}
            className={location.pathname === item.path ? 'active' : ''}
          >
            <FontAwesomeIcon icon={item.icon} />
            {item.label}
          </Nav.Link>
        ))}
      </Nav>
    </div>
  );
};

export default Sidebar;
