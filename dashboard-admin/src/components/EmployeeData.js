// src/components/EmployeeManager.js
import React, { useEffect, useState } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Row,
  Col,
  InputGroup,
  Badge
} from "react-bootstrap";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus,
  faEdit,
  faTrash,
  faSearch,
  faUser,
  faIdCard,
  faEnvelope,
  faPhone,
  faBuilding,
  faKey
} from "@fortawesome/free-solid-svg-icons";
import firebaseService from "../services/FirebaseService";

const EmployeeManager = () => {
  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Ambil data dari Firebase saat pertama kali load
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const data = await firebaseService.getEmployees();
        setEmployees(data);
      } catch (err) {
        console.error("Error fetching employees:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchEmployees();
  }, []);

  const handleAddEmployee = () => {
    setEditingEmployee(null);
    setShowModal(true);
  };

  const handleEditEmployee = (employee) => {
    setEditingEmployee(employee);
    setShowModal(true);
  };

  const handleDeleteEmployee = async (id) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus karyawan ini?")) {
      try {
        await firebaseService.deleteEmployee(id);
        setEmployees(employees.filter((emp) => emp.id !== id));
      } catch (err) {
        console.error("Gagal hapus employee:", err);
      }
    }
  };

  const handleSaveEmployee = async (employeeData) => {
    try {
      if (editingEmployee) {
        // update ke firebase
        await firebaseService.updateEmployee(editingEmployee.id, employeeData);
        setEmployees(
          employees.map((emp) =>
            emp.id === editingEmployee.id ? { ...employeeData, id: emp.id } : emp
          )
        );
      } else {
        // add baru ke firebase
        const newId = await firebaseService.addEmployee(employeeData);
        setEmployees([...employees, { ...employeeData, id: newId }]);
      }
      setShowModal(false);
    } catch (err) {
      console.error("Gagal simpan employee:", err);
    }
  };

  const filteredEmployees = employees.filter(
    (employee) =>
      employee.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      employee.employeeId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      employee.department?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <p>Loading employees...</p>;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2>Data Karyawan</h2>
          <p className="text-muted">Kelola data karyawan dan akses mereka</p>
        </div>
        <Button variant="primary" onClick={handleAddEmployee}>
          <FontAwesomeIcon icon={faPlus} className="me-2" />
          Tambah Karyawan
        </Button>
      </div>

      {/* Search */}
      <div className="dashboard-card mb-4">
        <Row>
          <Col md={6}>
            <InputGroup>
              <InputGroup.Text>
                <FontAwesomeIcon icon={faSearch} />
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder="Cari karyawan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </InputGroup>
          </Col>
        </Row>
      </div>

      {/* Tabel */}
      <Table responsive hover>
        <thead>
          <tr>
            <th>ID</th>
            <th>Nama</th>
            <th>Email</th>
            <th>Departemen</th>
            <th>Posisi</th>
            <th>Level Akses</th>
            <th>Status</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {filteredEmployees.map((employee) => (
            <tr key={employee.id}>
              <td>
                <strong>{employee.employeeId}</strong>
              </td>
              <td>
                <div>
                  <strong>{employee.name}</strong>
                  <br />
                  <small className="text-muted">{employee.phone}</small>
                </div>
              </td>
              <td>{employee.email}</td>
              <td>
                <Badge bg="secondary">{employee.department}</Badge>
              </td>
              <td>{employee.position}</td>
              <td>
                <Badge bg="info">{employee.accessLevel}</Badge>
              </td>
              <td>
                <Badge
                  bg={employee.status === "Active" ? "success" : "danger"}
                >
                  {employee.status}
                </Badge>
              </td>
              <td>
                <div className="d-flex gap-2">
                  <Button
                    variant="outline-primary"
                    size="sm"
                    onClick={() => handleEditEmployee(employee)}
                  >
                    <FontAwesomeIcon icon={faEdit} />
                  </Button>
                  <Button
                    variant="outline-danger"
                    size="sm"
                    onClick={() => handleDeleteEmployee(employee.id)}
                  >
                    <FontAwesomeIcon icon={faTrash} />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      {/* Modal Add/Edit */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            {editingEmployee ? "Edit Karyawan" : "Tambah Karyawan Baru"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <EmployeeForm
            employee={editingEmployee}
            onSave={handleSaveEmployee}
            onCancel={() => setShowModal(false)}
          />
        </Modal.Body>
      </Modal>
    </div>
  );
};

// Form Tambah/Edit
const EmployeeForm = ({ employee, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    name: employee?.name || "",
    employeeId: employee?.employeeId || "",
    email: employee?.email || "",
    phone: employee?.phone || "",
    department: employee?.department || "",
    position: employee?.position || "",
    accessLevel: employee?.accessLevel || "Level 1",
    status: employee?.status || "Active"
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Form onSubmit={handleSubmit}>
      <Row>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Nama</Form.Label>
            <Form.Control
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              required
            />
          </Form.Group>
        </Col>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Employee ID</Form.Label>
            <Form.Control
              type="text"
              value={formData.employeeId}
              onChange={(e) =>
                setFormData({ ...formData, employeeId: e.target.value })
              }
              required
            />
          </Form.Group>
        </Col>
      </Row>

      <Row>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Email</Form.Label>
            <Form.Control
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              required
            />
          </Form.Group>
        </Col>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Telepon</Form.Label>
            <Form.Control
              type="tel"
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: e.target.value })
              }
              required
            />
          </Form.Group>
        </Col>
      </Row>

      <Row>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Departemen</Form.Label>
            <Form.Select
              value={formData.department}
              onChange={(e) =>
                setFormData({ ...formData, department: e.target.value })
              }
              required
            >
              <option value="">Pilih Departemen</option>
              <option value="IT">IT</option>
              <option value="HR">HR</option>
              <option value="Finance">Finance</option>
              <option value="Marketing">Marketing</option>
            </Form.Select>
          </Form.Group>
        </Col>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Posisi</Form.Label>
            <Form.Control
              type="text"
              value={formData.position}
              onChange={(e) =>
                setFormData({ ...formData, position: e.target.value })
              }
              required
            />
          </Form.Group>
        </Col>
      </Row>

      <Form.Group className="mb-3">
        <Form.Label>Level Akses</Form.Label>
        <Form.Select
          value={formData.accessLevel}
          onChange={(e) =>
            setFormData({ ...formData, accessLevel: e.target.value })
          }
        >
          <option value="Level 1">Level 1 - Basic</option>
          <option value="Level 2">Level 2 - Manager</option>
          <option value="Level 3">Level 3 - Admin</option>
        </Form.Select>
      </Form.Group>

      <div className="d-flex justify-content-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Batal
        </Button>
        <Button variant="primary" type="submit">
          {employee ? "Update" : "Simpan"}
        </Button>
      </div>
    </Form>
  );
};

export default EmployeeManager;
