import React from 'react';
import { Row, Col, Card } from 'react-bootstrap';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faUsers, 
  faUserCheck, 
  faUserTimes, 
  faClock 
} from '@fortawesome/free-solid-svg-icons';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

const Dashboard = () => {
  // Sample data for charts
  const visitorData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        label: 'Tamu Masuk',
        data: [65, 59, 80, 81, 56, 55],
        fill: false,
        borderColor: 'rgb(75, 192, 192)',
        tension: 0.1,
      },
      {
        label: 'Tamu Ditolak',
        data: [28, 48, 40, 19, 86, 27],
        fill: false,
        borderColor: 'rgb(255, 99, 132)',
        tension: 0.1,
      },
    ],
  };

  const weeklyData = {
    labels: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'],
    datasets: [
      {
        label: 'Jumlah Tamu',
        data: [12, 19, 3, 5, 2, 3, 7],
        backgroundColor: [
          'rgba(255, 99, 132, 0.2)',
          'rgba(54, 162, 235, 0.2)',
          'rgba(255, 206, 86, 0.2)',
          'rgba(75, 192, 192, 0.2)',
          'rgba(153, 102, 255, 0.2)',
          'rgba(255, 159, 64, 0.2)',
          'rgba(199, 199, 199, 0.2)',
        ],
        borderColor: [
          'rgba(255, 99, 132, 1)',
          'rgba(54, 162, 235, 1)',
          'rgba(255, 206, 86, 1)',
          'rgba(75, 192, 192, 1)',
          'rgba(153, 102, 255, 1)',
          'rgba(255, 159, 64, 1)',
          'rgba(199, 199, 199, 1)',
        ],
        borderWidth: 1,
      },
    ],
  };

  const statusData = {
    labels: ['Disetujui', 'Ditolak', 'Menunggu'],
    datasets: [
      {
        data: [70, 20, 10],
        backgroundColor: [
          'rgba(75, 192, 192, 0.2)',
          'rgba(255, 99, 132, 0.2)',
          'rgba(255, 206, 86, 0.2)',
        ],
        borderColor: [
          'rgba(75, 192, 192, 1)',
          'rgba(255, 99, 132, 1)',
          'rgba(255, 206, 86, 1)',
        ],
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Statistik Tamu',
      },
    },
  };

  return (
    <div>
      <h2 className="mb-4">Dashboard Overview</h2>
      
      {/* Statistics Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <div className="stat-card">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <h3>156</h3>
                <p>Total Tamu Hari Ini</p>
              </div>
              <FontAwesomeIcon icon={faUsers} size="2x" />
            </div>
          </div>
        </Col>
        <Col md={3}>
          <div className="stat-card">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <h3>142</h3>
                <p>Tamu Disetujui</p>
              </div>
              <FontAwesomeIcon icon={faUserCheck} size="2x" />
            </div>
          </div>
        </Col>
        <Col md={3}>
          <div className="stat-card">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <h3>14</h3>
                <p>Tamu Ditolak</p>
              </div>
              <FontAwesomeIcon icon={faUserTimes} size="2x" />
            </div>
          </div>
        </Col>
        <Col md={3}>
          <div className="stat-card">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <h3>8</h3>
                <p>Menunggu Persetujuan</p>
              </div>
              <FontAwesomeIcon icon={faClock} size="2x" />
            </div>
          </div>
        </Col>
      </Row>

      {/* Charts */}
      <Row>
        <Col lg={8}>
          <div className="chart-container">
            <Line data={visitorData} options={chartOptions} />
          </div>
        </Col>
        <Col lg={4}>
          <div className="chart-container">
            <Doughnut data={statusData} options={chartOptions} />
          </div>
        </Col>
      </Row>

      <Row>
        <Col lg={12}>
          <div className="chart-container">
            <Bar data={weeklyData} options={chartOptions} />
          </div>
        </Col>
      </Row>

      {/* Recent Activity */}
      <Row>
        <Col lg={6}>
          <div className="dashboard-card">
            <h5>Aktivitas Terbaru</h5>
            <div className="list-group list-group-flush">
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <div>
                  <strong>John Doe</strong> - Tamu masuk
                  <br />
                  <small className="text-muted">2 menit yang lalu</small>
                </div>
                <span className="badge bg-success">Disetujui</span>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <div>
                  <strong>Jane Smith</strong> - Permintaan akses
                  <br />
                  <small className="text-muted">5 menit yang lalu</small>
                </div>
                <span className="badge bg-warning">Menunggu</span>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <div>
                  <strong>Mike Johnson</strong> - Akses ditolak
                  <br />
                  <small className="text-muted">10 menit yang lalu</small>
                </div>
                <span className="badge bg-danger">Ditolak</span>
              </div>
            </div>
          </div>
        </Col>
        <Col lg={6}>
          <div className="dashboard-card">
            <h5>Status Sistem</h5>
            <div className="list-group list-group-flush">
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Camera System</span>
                <span className="badge bg-success">Online</span>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Smart Door</span>
                <span className="badge bg-success">Online</span>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Database</span>
                <span className="badge bg-success">Online</span>
              </div>
              <div className="list-group-item d-flex justify-content-between align-items-center">
                <span>Network</span>
                <span className="badge bg-success">Online</span>
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
