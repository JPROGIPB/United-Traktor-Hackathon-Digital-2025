import React, { useEffect, useState } from "react";
import { Row, Col } from "react-bootstrap";
import { Line, Bar, Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend } from "chart.js";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUsers, faUserCheck, faUserTimes, faClock } from "@fortawesome/free-solid-svg-icons";
import { getEmployees } from "../services/EmployeeService";
import './Dashboard.css';
import { fetchAccessLogs } from "../services/AccessLogService";

// Register Chart.js
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend);

const Dashboard = () => {
  const [employees, setEmployees] = useState([]);
  const [accessLogs, setAccessLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Ambil data employees (API) + subscribe access logs (Firebase)
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const data = await getEmployees();
        setEmployees(data);
      } catch (err) {
        console.error("Gagal ambil data employees:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    const unsubscribe = fetchAccessLogs((logs) => {
      setAccessLogs(logs);
    });

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  // Agregasi access logs → chart
  const getLastSixMonthsLabels = () => {
    const labels = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(d.toLocaleString("id-ID", { month: "short" }));
    }
    return labels;
  };

  const sumByMonth = (predicate) => {
    const counts = Array(6).fill(0);
    const now = new Date();
    accessLogs.forEach((log) => {
      const ts = new Date(log.timestamp);
      const diffMonths = (now.getFullYear() - ts.getFullYear()) * 12 + (now.getMonth() - ts.getMonth());
      if (diffMonths >= 0 && diffMonths < 6) {
        if (predicate(log)) {
          const idx = 5 - diffMonths;
          counts[idx] += 1;
        }
      }
    });
    return counts;
  };

  const visitorData = {
    labels: getLastSixMonthsLabels(),
    datasets: [
      {
        label: "Akses Disetujui",
        data: sumByMonth((l) => l.type === "access_granted"),
        borderColor: "rgb(34, 197, 94)",
        tension: 0.25,
      },
      {
        label: "Akses Ditolak",
        data: sumByMonth((l) => l.type === "access_denied"),
        borderColor: "rgb(239, 68, 68)",
        tension: 0.25,
      },
    ],
  };

  const weeklyCounts = () => {
    const counts = Array(7).fill(0);
    accessLogs.forEach((log) => {
      const d = new Date(log.timestamp);
      const js = d.getDay();
      const idx = js === 0 ? 6 : js - 1;
      counts[idx] += 1;
    });
    return counts;
  };
  const weeklyData = {
    labels: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"],
    datasets: [
      {
        label: "Jumlah Akses (minggu ini)",
        data: weeklyCounts(),
        backgroundColor: "rgba(59, 130, 246, 0.2)",
        borderColor: "rgba(59, 130, 246, 1)",
        borderWidth: 1,
      },
    ],
  };

  const statusData = {
    labels: ["Granted", "Denied", "Security"],
    datasets: [
      {
        data: [accessLogs.filter((l) => l.type === "access_granted").length, accessLogs.filter((l) => l.type === "access_denied").length, accessLogs.filter((l) => l.type === "security_breach").length],
        backgroundColor: ["rgba(16, 185, 129, 0.8)", "rgba(239, 68, 68, 0.8)", "rgba(245, 158, 11, 0.8)"],
        borderColor: ["rgba(16, 185, 129, 1)", "rgba(239, 68, 68, 1)", "rgba(245, 158, 11, 1)"],
        borderWidth: 2,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        labels: {
          usePointStyle: true,
          padding: 20,
        },
      },
      title: {
        display: true,
        text: "Statistik Tamu",
        font: {
          size: 16,
          weight: "bold",
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1,
        },
      },
    },
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: "400px" }}>
        <div className="text-center">
          <div className="spinner-border text-primary mb-3" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="text-muted">Memuat data dashboard...</p>
        </div>
      </div>
    );
  }

  const formatNow = (d) => {
    return d.toLocaleString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  };

  const formatClock = (d) => d.toLocaleTimeString('id-ID');

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">Dashboard Overview</h2>
        <div className="text-end text-muted dashboard-header-right">
          <div className="dashboard-time-box">
            <FontAwesomeIcon icon={faClock} className="fa-clock" />
            <div>
              <div className="time-value">{formatClock(now)}</div>
              <div className="time-sub">{formatNow(now)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Statistik Karyawan */}
      <Row className="mb-4">
        <Col md={3}>
          <div className="stat-card">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <h3>{employees.length}</h3>
                <p>Total Employee</p>
              </div>
              <FontAwesomeIcon icon={faUsers} size="2x" />
            </div>
          </div>
        </Col>
        <Col md={3}>
          <div className="stat-card">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <h3>{employees.filter((e) => e.status === "approved").length}</h3>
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
                <h3>{employees.filter((e) => e.status === "rejected").length}</h3>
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
                <h3>{employees.filter((e) => e.status === "pending").length}</h3>
                <p>Menunggu Persetujuan</p>
              </div>
              <FontAwesomeIcon icon={faClock} size="2x" />
            </div>
          </div>
        </Col>
      </Row>

      {/* Charts */}
      <Row>
        <Col lg={9}>
          <div className="chart-container" style={{ height: "400px" }}>
            <Line data={visitorData} options={chartOptions} />
          </div>
        </Col>
        <Col lg={3}>
          <div className="chart-container" style={{ height: "400px" }}>
            <Doughnut data={statusData} options={chartOptions} />
          </div>
        </Col>
      </Row>

      <Row>
        <Col lg={12}>
          <div className="chart-container" style={{ height: "300px" }}>
            <Bar data={weeklyData} options={chartOptions} />
          </div>
        </Col>
      </Row>

      {/* Daftar Karyawan */}
      <Row>
        <Col lg={12}>
          <div className="dashboard-card">
            <h5>Daftar Karyawan</h5>
            <table className="table">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Jabatan</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp.id}>
                    <td>{emp.name}</td>
                    <td>{emp.position}</td>
                    <td>{emp.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
