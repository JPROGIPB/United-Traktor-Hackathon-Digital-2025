import React, { useEffect, useState } from "react";
import { Row, Col } from "react-bootstrap";
import { Line, Bar, Doughnut } from "react-chartjs-2";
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
} from "chart.js";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUsers, faUserCheck, faUserTimes, faClock } from "@fortawesome/free-solid-svg-icons";
import { getEmployees } from "../services/EmployeeService";

// Register Chart.js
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
  const [employees, setEmployees] = useState([]);

  // Ambil data dari Firebase
  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getEmployees();
        setEmployees(data);
      } catch (err) {
        console.error("Gagal ambil data employees:", err);
      }
    };
    fetchData();
  }, []);

  // Data untuk chart (dummy atau bisa diambil dari employees)
  const visitorData = {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    datasets: [
      {
        label: "Tamu Masuk",
        data: [65, 59, 80, 81, 56, 55],
        borderColor: "rgb(75, 192, 192)",
        tension: 0.1,
      },
      {
        label: "Tamu Ditolak",
        data: [28, 48, 40, 19, 86, 27],
        borderColor: "rgb(255, 99, 132)",
        tension: 0.1,
      },
    ],
  };

  const weeklyData = {
    labels: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"],
    datasets: [
      {
        label: "Jumlah Tamu",
        data: [12, 19, 3, 5, 2, 3, 7],
        backgroundColor: [
          "rgba(255, 99, 132, 0.2)",
          "rgba(54, 162, 235, 0.2)",
          "rgba(255, 206, 86, 0.2)",
          "rgba(75, 192, 192, 0.2)",
          "rgba(153, 102, 255, 0.2)",
          "rgba(255, 159, 64, 0.2)",
          "rgba(199, 199, 199, 0.2)",
        ],
        borderColor: [
          "rgba(255, 99, 132, 1)",
          "rgba(54, 162, 235, 1)",
          "rgba(255, 206, 86, 1)",
          "rgba(75, 192, 192, 1)",
          "rgba(153, 102, 255, 1)",
          "rgba(255, 159, 64, 1)",
          "rgba(199, 199, 199, 1)",
        ],
        borderWidth: 1,
      },
    ],
  };

  const statusData = {
    labels: ["Disetujui", "Ditolak", "Menunggu"],
    datasets: [
      {
        data: [
          employees.filter((e) => e.status === "approved").length,
          employees.filter((e) => e.status === "rejected").length,
          employees.filter((e) => e.status === "pending").length,
        ],
        backgroundColor: [
          "rgba(75, 192, 192, 0.2)",
          "rgba(255, 99, 132, 0.2)",
          "rgba(255, 206, 86, 0.2)",
        ],
        borderColor: [
          "rgba(75, 192, 192, 1)",
          "rgba(255, 99, 132, 1)",
          "rgba(255, 206, 86, 1)",
        ],
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { position: "top" },
      title: { display: true, text: "Statistik Tamu" },
    },
  };

  return (
    <div>
      <h2 className="mb-4">Dashboard Overview</h2>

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
