import React, { useState } from 'react';
import { 
  Table, 
  Button, 
  Modal, 
  Form, 
  Row, 
  Col, 
  Card, 
  Badge,
  InputGroup,
  Dropdown
} from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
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
} from '@fortawesome/free-solid-svg-icons';

const EmployeeData = () => {
  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Sample employee data
  const [employees, setEmployees] = useState([
    {
      id: 1,
      name: 'John Doe',
      employeeId: 'EMP001',
      email: 'john.doe@company.com',
      phone: '+62 812-3456-7890',
      department: 'IT',
      position: 'Software Engineer',
      accessLevel: 'Level 3',
      status: 'Active',
      joinDate: '2023-01-15'
    },
    {
      id: 2,
      name: 'Jane Smith',
      employeeId: 'EMP002',
      email: 'jane.smith@company.com',
      phone: '+62 812-3456-7891',
      department: 'HR',
      position: 'HR Manager',
      accessLevel: 'Level 2',
      status: 'Active',
      joinDate: '2022-08-20'
    },
    {
      id: 3,
      name: 'Mike Johnson',
      employeeId: 'EMP003',
      email: 'mike.johnson@company.com',
      phone: '+62 812-3456-7892',
      department: 'Finance',
      position: 'Accountant',
      accessLevel: 'Level 1',
      status: 'Active',
      joinDate: '2023-03-10'
    },
    {
      id: 4,
      name: 'Sarah Wilson',
      employeeId: 'EMP004',
      email: 'sarah.wilson@company.com',
      phone: '+62 812-3456-7893',
      department: 'Marketing',
      position: 'Marketing Specialist',
      accessLevel: 'Level 1',
      status: 'Inactive',
      joinDate: '2022-11-05'
    }
  ]);

  const handleAddEmployee = () => {
    setEditingEmployee(null);
    setShowModal(true);
  };

  const handleEditEmployee = (employee) => {
    setEditingEmployee(employee);
    setShowModal(true);
  };

  const handleDeleteEmployee = (id) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus karyawan ini?')) {
      setEmployees(employees.filter(emp => emp.id !== id));
    }
  };

  const handleSaveEmployee = (employeeData) => {
    if (editingEmployee) {
      // Edit existing employee
      setEmployees(employees.map(emp => 
        emp.id === editingEmployee.id ? { ...employeeData, id: emp.id } : emp
      ));
    } else {
      // Add new employee
      const newEmployee = {
        ...employeeData,
        id: Math.max(...employees.map(emp => emp.id)) + 1,
        status: 'Active'
      };
      setEmployees([...employees, newEmployee]);
    }
    setShowModal(false);
  };

  const filteredEmployees = employees.filter(employee =>
    employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    employee.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    employee.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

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

      {/* Statistics Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon icon={faUser} size="2x" className="text-primary mb-2" />
            <h4>{employees.length}</h4>
            <p className="text-muted mb-0">Total Karyawan</p>
          </div>
        </Col>
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon icon={faUser} size="2x" className="text-success mb-2" />
            <h4>{employees.filter(emp => emp.status === 'Active').length}</h4>
            <p className="text-muted mb-0">Karyawan Aktif</p>
          </div>
        </Col>
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon icon={faUser} size="2x" className="text-warning mb-2" />
            <h4>{employees.filter(emp => emp.status === 'Inactive').length}</h4>
            <p className="text-muted mb-0">Karyawan Inaktif</p>
          </div>
        </Col>
        <Col md={3}>
          <div className="dashboard-card text-center">
            <FontAwesomeIcon icon={faKey} size="2x" className="text-info mb-2" />
            <h4>3</h4>
            <p className="text-muted mb-0">Level Akses</p>
          </div>
        </Col>
      </Row>

      {/* Search and Filter */}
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
          <Col md={3}>
            <Form.Select>
              <option>Semua Departemen</option>
              <option>IT</option>
              <option>HR</option>
              <option>Finance</option>
              <option>Marketing</option>
            </Form.Select>
          </Col>
          <Col md={3}>
            <Form.Select>
              <option>Semua Status</option>
              <option>Aktif</option>
              <option>Inaktif</option>
            </Form.Select>
          </Col>
        </Row>
      </div>

      {/* Employee Table */}
      <div className="table-container">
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
                  <Badge bg={employee.status === 'Active' ? 'success' : 'danger'}>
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
      </div>

      {/* Add/Edit Employee Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            {editingEmployee ? 'Edit Karyawan' : 'Tambah Karyawan Baru'}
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

// Employee Form Component
const EmployeeForm = ({ employee, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    name: employee?.name || '',
    employeeId: employee?.employeeId || '',
    email: employee?.email || '',
    phone: employee?.phone || '',
    department: employee?.department || '',
    position: employee?.position || '',
    accessLevel: employee?.accessLevel || 'Level 1'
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
            <Form.Label>Nama Lengkap</Form.Label>
            <InputGroup>
              <InputGroup.Text>
                <FontAwesomeIcon icon={faUser} />
              </InputGroup.Text>
              <Form.Control
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                required
              />
            </InputGroup>
          </Form.Group>
        </Col>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Employee ID</Form.Label>
            <InputGroup>
              <InputGroup.Text>
                <FontAwesomeIcon icon={faIdCard} />
              </InputGroup.Text>
              <Form.Control
                type="text"
                value={formData.employeeId}
                onChange={(e) => setFormData({...formData, employeeId: e.target.value})}
                required
              />
            </InputGroup>
          </Form.Group>
        </Col>
      </Row>

      <Row>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Email</Form.Label>
            <InputGroup>
              <InputGroup.Text>
                <FontAwesomeIcon icon={faEnvelope} />
              </InputGroup.Text>
              <Form.Control
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                required
              />
            </InputGroup>
          </Form.Group>
        </Col>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Telepon</Form.Label>
            <InputGroup>
              <InputGroup.Text>
                <FontAwesomeIcon icon={faPhone} />
              </InputGroup.Text>
              <Form.Control
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                required
              />
            </InputGroup>
          </Form.Group>
        </Col>
      </Row>

      <Row>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Departemen</Form.Label>
            <InputGroup>
              <InputGroup.Text>
                <FontAwesomeIcon icon={faBuilding} />
              </InputGroup.Text>
              <Form.Select
                value={formData.department}
                onChange={(e) => setFormData({...formData, department: e.target.value})}
                required
              >
                <option value="">Pilih Departemen</option>
                <option value="IT">IT</option>
                <option value="HR">HR</option>
                <option value="Finance">Finance</option>
                <option value="Marketing">Marketing</option>
              </Form.Select>
            </InputGroup>
          </Form.Group>
        </Col>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Posisi</Form.Label>
            <Form.Control
              type="text"
              value={formData.position}
              onChange={(e) => setFormData({...formData, position: e.target.value})}
              required
            />
          </Form.Group>
        </Col>
      </Row>

      <Form.Group className="mb-3">
        <Form.Label>Level Akses</Form.Label>
        <Form.Select
          value={formData.accessLevel}
          onChange={(e) => setFormData({...formData, accessLevel: e.target.value})}
          required
        >
          <option value="Level 1">Level 1 - Basic Access</option>
          <option value="Level 2">Level 2 - Manager Access</option>
          <option value="Level 3">Level 3 - Admin Access</option>
        </Form.Select>
      </Form.Group>

      <div className="d-flex justify-content-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Batal
        </Button>
        <Button variant="primary" type="submit">
          {employee ? 'Update' : 'Simpan'}
        </Button>
      </div>
    </Form>
  );
};

export default EmployeeData;
