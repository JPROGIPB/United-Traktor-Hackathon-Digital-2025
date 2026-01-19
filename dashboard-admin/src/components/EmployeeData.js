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
import { useSettings } from '../contexts/SettingsContext';
import { API_BASE } from '../config';

const EmployeeManager = () => {
  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Ambil data dari Firebase saat pertama kali load
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const data = await firebaseService.getEmployees(8000);
        // set employees immediately; do NOT try to fetch photos from Storage
        // because this deployment doesn't store photo URLs in the DB.
        setEmployees(data);
        // stop loading after we've set the DB-provided data
        setLoading(false);
      } catch (err) {
        console.error("Error fetching employees:", err);
        setEmployees([]);
        setError(err.message || String(err));
      } finally {
        // ensure loading is false in all cases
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
  const { t, language } = useSettings();
  if (loading) return <p>{language === 'id' ? 'Memuat karyawan...' : 'Loading employees...'}</p>;
  if (error) return <div className="alert alert-danger">{language === 'id' ? 'Gagal memuat karyawan: ' : 'Failed to load employees: '}{error}</div>;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2>{t('employee_data') || 'Data Karyawan'}</h2>
          <p className="text-muted">{language === 'id' ? 'Kelola data karyawan dan akses mereka' : 'Manage employee data and their access'}</p>
        </div>
        <Button variant="primary" onClick={handleAddEmployee}>
          <FontAwesomeIcon icon={faPlus} className="me-2" />
          {language === 'id' ? 'Tambah Karyawan' : 'Add Employee'}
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
                placeholder={language === 'id' ? 'Cari karyawan...' : 'Search employees...'}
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
            <th>Photo</th>
            <th>ID</th>
            <th>{language === 'id' ? 'Nama' : 'Name'}</th>
            <th>{language === 'id' ? 'Email' : 'Email'}</th>
            <th>{language === 'id' ? 'Departemen' : 'Department'}</th>
            <th>{language === 'id' ? 'Posisi' : 'Position'}</th>
            <th>{language === 'id' ? 'Level Akses' : 'Access Level'}</th>
            <th>{language === 'id' ? 'Status' : 'Status'}</th>
            <th>{language === 'id' ? 'Aksi' : 'Actions'}</th>
          </tr>
        </thead>
        <tbody>
          {filteredEmployees.map((employee) => (
            <tr key={employee.id}>
              <td style={{ width: 80 }}>
                {employee.photoUrl ? (
                  <img src={employee.photoUrl} alt={employee.name} style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8 }} />
                ) : (
                  <>
                    <img
                      src={`${API_BASE}/profil_employee/${encodeURIComponent(employee.employeeId || employee.name || '')}.jpg`}
                      alt={employee.name}
                      style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8 }}
                      onError={(e) => {
                        // try alternative filename using name instead of employeeId
                        const alt = `${API_BASE}/profil_employee/${encodeURIComponent(employee.name || employee.employeeId || '')}.jpg`;
                        if (e.currentTarget.src !== alt) {
                          e.currentTarget.src = alt;
                        } else {
                          // hide image element and leave placeholder
                          e.currentTarget.style.display = 'none';
                        }
                      }}
                    />
                    <div style={{ width:56, height:56, display:'flex', alignItems:'center', justifyContent:'center', background:'#f1f3f5', borderRadius:8 }}>
                      <FontAwesomeIcon icon={faUser} />
                    </div>
                  </>
                )}
              </td>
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
            {editingEmployee ? (language === 'id' ? 'Edit Karyawan' : 'Edit Employee') : (language === 'id' ? 'Tambah Karyawan Baru' : 'Add New Employee')}
          </Modal.Title>
        </Modal.Header>
          <Modal.Body>
          <EmployeeForm
            employee={editingEmployee}
            onSave={handleSaveEmployee}
            onCancel={() => setShowModal(false)}
            language={language}
            t={t}
          />
        </Modal.Body>
      </Modal>
    </div>
  );
};

// Form Tambah/Edit
const EmployeeForm = ({ employee, onSave, onCancel, language, t }) => {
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
          {language === 'id' ? 'Batal' : 'Cancel'}
        </Button>
        <Button variant="primary" type="submit">
          {employee ? (language === 'id' ? 'Perbarui' : 'Update') : (language === 'id' ? 'Simpan' : 'Save')}
        </Button>
      </div>
    </Form>
  );
};

export default EmployeeManager;
