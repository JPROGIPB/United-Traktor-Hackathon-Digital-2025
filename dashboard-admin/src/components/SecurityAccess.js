import React, { useEffect, useState } from "react";
import { Row, Col, Card, Button } from "react-bootstrap";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faUsers,
  faUserPlus,
  faBell,
  faVideo,
  faDoorOpen,
  faShieldAlt,
  faChartLine,
} from "@fortawesome/free-solid-svg-icons";
import { getEmployees } from "../services/EmployeeService";
import { useSettings } from '../contexts/SettingsContext';

const SecurityAccess = () => {
  const [employees, setEmployees] = useState([]);
  const [pendingRequests, setPendingRequests] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      const data = await getEmployees();
      setEmployees(data);

      // hitung jumlah permintaan pending dari status
      const pending = data.filter((e) => e.status === "pending").length;
      setPendingRequests(pending);
    };
    fetchData();
  }, []);

  const { t, language } = useSettings();

  const securityModules = [
    {
      title: t('employee_data') || 'Data Karyawan',
      description: language === 'id' ? 'Kelola data karyawan dan akses mereka' : 'Manage employee data and their access',
      icon: faUsers,
      path: "/employee-data",
      color: "primary",
      count: employees.length,
    },
    {
      title: t('visitor_requests') || 'Permintaan Tamu',
      description: language === 'id' ? 'Lihat dan kelola permintaan akses tamu' : 'View and manage guest access requests',
      icon: faUserPlus,
      path: "/visitor-requests",
      color: "warning",
      count: pendingRequests,
    },
    {
      title: t('notifications_menu') || 'Notifikasi',
      description: language === 'id' ? 'Lihat semua notifikasi sistem keamanan' : 'View all security system notifications',
      icon: faBell,
      path: "/notifications",
      color: "info",
      count: 12,
    },
    {
      title: t('camera_feed') || 'Camera Feed',
      description: language === 'id' ? 'Monitor kamera keamanan real-time' : 'Monitor real-time security cameras',
      icon: faVideo,
      path: "/camera-feed",
      color: "success",
      count: 4,
    },
    {
      title: t('smart_door') || 'Smart Door Control',
      description: language === 'id' ? 'Kontrol pintu pintar dan akses' : 'Control smart doors and access',
      icon: faDoorOpen,
      path: "/smart-door",
      color: "danger",
      count: 2,
    },
    {
      title: t('ml_analytics') || 'Analytics',
      description: language === 'id' ? 'Analisis data keamanan dan laporan' : 'Analyze security data and reports',
      icon: faChartLine,
      path: "/",
      color: "secondary",
      count: "24/7",
    },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2>Security Access Control</h2>
          <p className="text-muted">
            Kelola semua aspek keamanan dan akses sistem
          </p>
        </div>
        <div className="d-flex align-items-center">
          <FontAwesomeIcon
            icon={faShieldAlt}
            size="2x"
            className="text-primary me-3"
          />
          <div>
            <h5 className="mb-0">Status Sistem</h5>
            <span className="badge bg-success">Semua Sistem Online</span>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <Row className="mb-4">
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon
              icon={faUsers}
              size="3x"
              className="text-primary mb-3"
            />
            <h4>{employees.length}</h4>
            <p className="text-muted mb-0">Karyawan Terdaftar</p>
          </div>
        </Col>
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon
              icon={faUserPlus}
              size="3x"
              className="text-warning mb-3"
            />
            <h4>{pendingRequests}</h4>
            <p className="text-muted mb-0">Permintaan Pending</p>
          </div>
        </Col>
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon
              icon={faVideo}
              size="3x"
              className="text-success mb-3"
            />
            <h4>4</h4>
            <p className="text-muted mb-0">Camera Aktif</p>
          </div>
        </Col>
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon
              icon={faDoorOpen}
              size="3x"
              className="text-danger mb-3"
            />
            <h4>2</h4>
            <p className="text-muted mb-0">Pintu Terkontrol</p>
          </div>
        </Col>
      </Row>

      {/* Security Modules */}
      <Row>
        {securityModules.map((module, index) => (
          <Col lg={4} md={6} key={index} className="mb-4">
            <Card className="h-100 shadow-sm">
              <Card.Body className="d-flex flex-column">
                <div className="d-flex align-items-center mb-3">
                  <div
                    className={`bg-${module.color} bg-opacity-10 p-3 rounded me-3`}
                  >
                    <FontAwesomeIcon
                      icon={module.icon}
                      size="2x"
                      className={`text-${module.color}`}
                    />
                  </div>
                  <div>
                    <h5 className="mb-1">{module.title}</h5>
                    <span className="badge bg-secondary">{module.count}</span>
                  </div>
                </div>
                <p className="text-muted flex-grow-1">{module.description}</p>
                <Link to={module.path}>
                  <Button
                    variant={module.color}
                    className="w-100 btn-custom"
                  >
                    Akses Modul
                  </Button>
                </Link>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Recent Security Events */}
      <Row className="mt-4">
        <Col lg={8}>
          <div className="dashboard-card">
            <h5>Event Keamanan Terbaru</h5>
            <div className="table-responsive">
              <table className="table table-hover">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Event</th>
                    <th>User</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>14:30</td>
                    <td>Akses Pintu Utama</td>
                    <td>John Doe</td>
                    <td>
                      <span className="badge bg-success">Berhasil</span>
                    </td>
                  </tr>
                  <tr>
                    <td>14:25</td>
                    <td>Permintaan Tamu</td>
                    <td>Jane Smith</td>
                    <td>
                      <span className="badge bg-warning">Pending</span>
                    </td>
                  </tr>
                  <tr>
                    <td>14:20</td>
                    <td>Camera Motion Detected</td>
                    <td>Camera 1</td>
                    <td>
                      <span className="badge bg-info">Detected</span>
                    </td>
                  </tr>
                  <tr>
                    <td>14:15</td>
                    <td>Akses Ditolak</td>
                    <td>Unknown User</td>
                    <td>
                      <span className="badge bg-danger">Ditolak</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </Col>
        <Col lg={4}>
          <div className="dashboard-card">
            <h5>Status Keamanan</h5>
            <div className="list-group list-group-flush">
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Firewall</span>
                <span className="badge bg-success">Aktif</span>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Intrusion Detection</span>
                <span className="badge bg-success">Aktif</span>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Access Control</span>
                <span className="badge bg-success">Aktif</span>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Backup System</span>
                <span className="badge bg-success">Aktif</span>
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </div>
  );
};

export default SecurityAccess;
