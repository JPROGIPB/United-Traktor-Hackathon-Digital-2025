import React, { useState, useEffect } from 'react';
import { 
  Row, 
  Col, 
  Card, 
  Button, 
  Form, 
  Table, 
  Badge, 
  Modal,
  Alert,
  Image,
  Dropdown,
  InputGroup
} from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import faceApiService from '../services/FaceApiService';
import firebaseService from '../services/FirebaseService';
import './FaceDatabaseManager.css';

import { 
  faUser,
  faPlus,
  faEdit,
  faTrash,
  faSearch,
  faUpload,
  faCamera,
  faIdCard,
  faBuilding,
  faEnvelope,
  faPhone,
  faShieldAlt,
  faExclamationTriangle,
  faCheckCircle,
  faBrain,
  faDatabase
} from '@fortawesome/free-solid-svg-icons';

const FaceDatabaseManager = () => {
  const [employees, setEmployees] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isFaceApiInitialized, setIsFaceApiInitialized] = useState(false);
  const [faceApiError, setFaceApiError] = useState(null);
  const [knownFaces, setKnownFaces] = useState([]);

  // Form state for new employee
  const [newEmployee, setNewEmployee] = useState({
    id: '',
    name: '',
    email: '',
    phone: '',
    department: '',
    position: '',
    accessLevel: 'authorized',
    faceImage: null,
    employeeId: '',
    joinDate: '',
    status: 'active'
  });

  // Sample employee data
  const sampleEmployees = [
    {
      id: 'EMP001',
      name: 'John Doe',
      email: 'john.doe@company.com',
      phone: '+62 812-3456-7890',
      department: 'IT',
      position: 'Senior Developer',
      accessLevel: 'authorized',
      employeeId: 'EMP001',
      joinDate: '2023-01-15',
      status: 'active',
      faceImage: 'https://via.placeholder.com/150x150/007bff/ffffff?text=JD',
      lastAccess: '2024-01-15 14:30:00',
      confidence: 0.95
    },
    {
      id: 'EMP002',
      name: 'Jane Smith',
      email: 'jane.smith@company.com',
      phone: '+62 812-3456-7891',
      department: 'HR',
      position: 'HR Manager',
      accessLevel: 'authorized',
      employeeId: 'EMP002',
      joinDate: '2023-03-20',
      status: 'active',
      faceImage: 'https://via.placeholder.com/150x150/28a745/ffffff?text=JS',
      lastAccess: '2024-01-15 13:45:00',
      confidence: 0.92
    },
    {
      id: 'EMP003',
      name: 'Bob Johnson',
      email: 'bob.johnson@company.com',
      phone: '+62 812-3456-7892',
      department: 'Security',
      position: 'Security Officer',
      accessLevel: 'restricted',
      employeeId: 'EMP003',
      joinDate: '2023-06-10',
      status: 'active',
      faceImage: 'https://via.placeholder.com/150x150/dc3545/ffffff?text=BJ',
      lastAccess: '2024-01-15 12:15:00',
      confidence: 0.88
    }
  ];

  useEffect(() => {
    const load = async () => {
      try {
        const remote = await firebaseService.getEmployees();
        if (Array.isArray(remote) && remote.length > 0) {
          // normalize fields that UI expects
          const mapped = remote.map((r, idx) => ({
            id: r.id || `EMP${String(idx + 1).padStart(3, '0')}`,
            name: r.name || r.fullName || 'Unknown',
            email: r.email || r.emailAddress || '-',
            phone: r.phone || '-',
            department: r.department || r.dept || 'General',
            position: r.position || r.job || '-',
            accessLevel: r.accessLevel || 'authorized',
            employeeId: r.employeeId || r.id || `EMP${String(idx + 1).padStart(3, '0')}`,
            joinDate: r.joinDate || r.hireDate || '',
            status: r.status || 'active',
            faceImage: r.faceImage || r.photoUrl || 'https://via.placeholder.com/150x150/6c757d/ffffff?text=NA',
            lastAccess: r.lastAccess || 'Never',
            confidence: typeof r.confidence === 'number' ? r.confidence : 0
          }));
          setEmployees(mapped);
        } else {
          setEmployees(sampleEmployees);
        }
      } catch (err) {
        console.warn('Failed to load employees from Firebase, using sample data', err.message);
        setEmployees(sampleEmployees);
      }

      // Initialize face-api (keep existing behavior)
      initializeFaceApi();
    };

    load();
  }, []);

  const initializeFaceApi = async () => {
    try {
      await faceApiService.initialize();
      setIsFaceApiInitialized(true);
      const faces = faceApiService.getKnownFaces();
      setKnownFaces(faces);
    } catch (error) {
      setFaceApiError('Failed to initialize face-api.js: ' + error.message);
      console.error('Face API initialization error:', error);
    }
  };

  const handleAddEmployee = () => {
    if (newEmployee.name && newEmployee.email) {
      const employee = {
        ...newEmployee,
        id: `EMP${String(employees.length + 1).padStart(3, '0')}`,
        faceImage: newEmployee.faceImage || 'https://via.placeholder.com/150x150/6c757d/ffffff?text=NEW',
        lastAccess: 'Never',
        confidence: 0.0
      };
      setEmployees([...employees, employee]);
      setShowAddModal(false);
      resetForm();
    }
  };

  const handleEditEmployee = () => {
    if (selectedEmployee) {
      const updatedEmployees = employees.map(emp => 
        emp.id === selectedEmployee.id ? { ...emp, ...newEmployee } : emp
      );
      setEmployees(updatedEmployees);
      setShowEditModal(false);
      setSelectedEmployee(null);
      resetForm();
    }
  };

  const handleDeleteEmployee = (employeeId) => {
    if (window.confirm('Are you sure you want to delete this employee?')) {
      const employee = employees.find(emp => emp.id === employeeId);
      if (employee && isFaceApiInitialized) {
        // Remove from face-api.js database
        faceApiService.removeFaceFromDatabase(employee.name);
        const faces = faceApiService.getKnownFaces();
        setKnownFaces(faces);
      }
      setEmployees(employees.filter(emp => emp.id !== employeeId));
    }
  };

  const resetForm = () => {
    setNewEmployee({
      id: '',
      name: '',
      email: '',
      phone: '',
      department: '',
      position: '',
      accessLevel: 'authorized',
      faceImage: null,
      employeeId: '',
      joinDate: '',
      status: 'active'
    });
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const imageData = e.target.result;
        setNewEmployee({ ...newEmployee, faceImage: imageData });
        
        // If face-api.js is initialized and we have a name, try to add face to database
        if (isFaceApiInitialized && newEmployee.name.trim()) {
          try {
            await faceApiService.addFaceFromFile(newEmployee.name.trim(), file);
            const faces = faceApiService.getKnownFaces();
            setKnownFaces(faces);
            console.log(`Face added to database for ${newEmployee.name}`);
          } catch (error) {
            console.error('Failed to add face to database:', error);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const openEditModal = (employee) => {
    setSelectedEmployee(employee);
    setNewEmployee(employee);
    setShowEditModal(true);
  };

  const filteredEmployees = employees.filter(employee => {
    const matchesSearch = employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         employee.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         employee.employeeId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment = filterDepartment === 'all' || employee.department === filterDepartment;
    return matchesSearch && matchesDepartment;
  });

  const getAccessLevelBadge = (level) => {
    switch (level) {
      case 'authorized':
        return <Badge bg="success">Authorized</Badge>;
      case 'restricted':
        return <Badge bg="warning">Restricted</Badge>;
      case 'denied':
        return <Badge bg="danger">Denied</Badge>;
      default:
        return <Badge bg="secondary">Unknown</Badge>;
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'active':
        return <Badge bg="success">Active</Badge>;
      case 'inactive':
        return <Badge bg="secondary">Inactive</Badge>;
      case 'suspended':
        return <Badge bg="danger">Suspended</Badge>;
      default:
        return <Badge bg="secondary">Unknown</Badge>;
    }
  };

  const departments = ['IT', 'HR', 'Security', 'Finance', 'Marketing', 'Operations'];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2><FontAwesomeIcon icon={faUser} className="me-2" />Face Database Manager</h2>
          <p className="text-muted">Kelola database wajah karyawan untuk face recognition dengan face-api.js</p>
          {faceApiError && (
            <Alert variant="warning" className="mt-2">
              <FontAwesomeIcon icon={faExclamationTriangle} className="me-2" />
              {faceApiError}
            </Alert>
          )}
        </div>
        <div className="d-flex gap-2">
          <Button 
            variant="outline-info" 
            onClick={initializeFaceApi}
            disabled={isFaceApiInitialized}
          >
            <FontAwesomeIcon icon={faBrain} className="me-2" />
            {isFaceApiInitialized ? 'Face API Ready' : 'Initialize Face API'}
          </Button>
          <Button variant="primary" onClick={() => setShowAddModal(true)}>
            <FontAwesomeIcon icon={faPlus} className="me-2" />
            Add Employee
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faUser} size="2x" className="text-primary mb-2" />
              <h5>Total Employees</h5>
              <h3>{employees.length}</h3>
              <small className="text-muted">Registered faces</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faDatabase} size="2x" className="text-info mb-2" />
              <h5>Face API Database</h5>
              <h3>{knownFaces.length}</h3>
              <small className="text-muted">Known faces</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faCheckCircle} size="2x" className="text-success mb-2" />
              <h5>Authorized</h5>
              <h3>{employees.filter(emp => emp.accessLevel === 'authorized').length}</h3>
              <small className="text-muted">Full access</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faShieldAlt} size="2x" className="text-warning mb-2" />
              <h5>Restricted</h5>
              <h3>{employees.filter(emp => emp.accessLevel === 'restricted').length}</h3>
              <small className="text-muted">Limited access</small>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Search and Filter */}
      <Card className="mb-4">
        <Card.Body>
          <Row>
            <Col md={6}>
              <InputGroup>
                <InputGroup.Text>
                  <FontAwesomeIcon icon={faSearch} />
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Search by name, email, or employee ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={3}>
              <Form.Select
                value={filterDepartment}
                onChange={(e) => setFilterDepartment(e.target.value)}
              >
                <option value="all">All Departments</option>
                {departments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </Form.Select>
            </Col>
            <Col md={3}>
              <Button variant="outline-secondary" className="w-100">
                <FontAwesomeIcon icon={faUpload} className="me-2" />
                Bulk Import
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Employees Table */}
      <Card>
        <Card.Header>
          <h5>Employee Database</h5>
        </Card.Header>
        <Card.Body>
          <Table responsive>
            <thead>
              <tr>
                <th>Photo</th>
                <th>Employee Info</th>
                <th>Department</th>
                <th>Access Level</th>
                <th>Status</th>
                <th>Last Access</th>
                <th>Confidence</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((employee) => (
                <tr key={employee.id}>
                  <td>
                    <Image 
                      src={employee.faceImage} 
                      rounded 
                      width="50" 
                      height="50"
                      className="border"
                    />
                  </td>
                  <td>
                    <div>
                      <strong>{employee.name}</strong>
                      <br />
                      <small className="text-muted">
                        <FontAwesomeIcon icon={faIdCard} className="me-1" />
                        {employee.employeeId}
                      </small>
                      <br />
                      <small className="text-muted">
                        <FontAwesomeIcon icon={faEnvelope} className="me-1" />
                        {employee.email}
                      </small>
                    </div>
                  </td>
                  <td>
                    <div>
                      <FontAwesomeIcon icon={faBuilding} className="me-1" />
                      {employee.department}
                      <br />
                      <small className="text-muted">{employee.position}</small>
                    </div>
                  </td>
                  <td>{getAccessLevelBadge(employee.accessLevel)}</td>
                  <td>{getStatusBadge(employee.status)}</td>
                  <td>
                    <small>
                      {employee.lastAccess === 'Never' ? (
                        <span className="text-muted">Never</span>
                      ) : (
                        new Date(employee.lastAccess).toLocaleString()
                      )}
                    </small>
                  </td>
                  <td>
                    <div className="d-flex align-items-center">
                      <div
                        className={`badge confidence-dot ${employee.confidence > 0.9 ? 'bg-success' : 
                                       employee.confidence > 0.7 ? 'bg-warning' : 'bg-danger'}`}
                      />
                      <span className="ms-2">{(employee.confidence * 100).toFixed(1)}%</span>
                    </div>
                  </td>
                  <td>
                    <Dropdown>
                      <Dropdown.Toggle variant="outline-secondary" size="sm">
                        <FontAwesomeIcon icon={faEdit} />
                      </Dropdown.Toggle>
                      <Dropdown.Menu>
                        <Dropdown.Item onClick={() => openEditModal(employee)}>
                          <FontAwesomeIcon icon={faEdit} className="me-2" />
                          Edit Employee
                        </Dropdown.Item>
                        <Dropdown.Item>
                          <FontAwesomeIcon icon={faCamera} className="me-2" />
                          Update Photo
                        </Dropdown.Item>
                        <Dropdown.Item>
                          <FontAwesomeIcon icon={faShieldAlt} className="me-2" />
                          Change Access Level
                        </Dropdown.Item>
                        <Dropdown.Divider />
                        <Dropdown.Item 
                          className="text-danger"
                          onClick={() => handleDeleteEmployee(employee.id)}
                        >
                          <FontAwesomeIcon icon={faTrash} className="me-2" />
                          Delete Employee
                        </Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      {/* Add Employee Modal */}
      <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Add New Employee</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Full Name *</Form.Label>
                <Form.Control
                  type="text"
                  value={newEmployee.name}
                  onChange={(e) => setNewEmployee({...newEmployee, name: e.target.value})}
                  placeholder="Enter full name"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Email *</Form.Label>
                <Form.Control
                  type="email"
                  value={newEmployee.email}
                  onChange={(e) => setNewEmployee({...newEmployee, email: e.target.value})}
                  placeholder="Enter email address"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Phone Number</Form.Label>
                <Form.Control
                  type="tel"
                  value={newEmployee.phone}
                  onChange={(e) => setNewEmployee({...newEmployee, phone: e.target.value})}
                  placeholder="Enter phone number"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Department</Form.Label>
                <Form.Select
                  value={newEmployee.department}
                  onChange={(e) => setNewEmployee({...newEmployee, department: e.target.value})}
                >
                  <option value="">Select Department</option>
                  {departments.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Position</Form.Label>
                <Form.Control
                  type="text"
                  value={newEmployee.position}
                  onChange={(e) => setNewEmployee({...newEmployee, position: e.target.value})}
                  placeholder="Enter job position"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Access Level</Form.Label>
                <Form.Select
                  value={newEmployee.accessLevel}
                  onChange={(e) => setNewEmployee({...newEmployee, accessLevel: e.target.value})}
                >
                  <option value="authorized">Authorized</option>
                  <option value="restricted">Restricted</option>
                  <option value="denied">Denied</option>
                </Form.Select>
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Join Date</Form.Label>
                <Form.Control
                  type="date"
                  value={newEmployee.joinDate}
                  onChange={(e) => setNewEmployee({...newEmployee, joinDate: e.target.value})}
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Face Photo</Form.Label>
                <Form.Control
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                />
                <Form.Text className="text-muted">
                  Upload a clear photo of the employee's face for recognition
                </Form.Text>
              </Form.Group>
            </Col>
          </Row>
          {newEmployee.faceImage && (
            <div className="text-center mt-3">
              <Image 
                src={newEmployee.faceImage} 
                rounded 
                width="150" 
                height="150"
                className="border"
              />
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowAddModal(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleAddEmployee}>
            Add Employee
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Employee Modal */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Edit Employee</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Full Name *</Form.Label>
                <Form.Control
                  type="text"
                  value={newEmployee.name}
                  onChange={(e) => setNewEmployee({...newEmployee, name: e.target.value})}
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Email *</Form.Label>
                <Form.Control
                  type="email"
                  value={newEmployee.email}
                  onChange={(e) => setNewEmployee({...newEmployee, email: e.target.value})}
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Phone Number</Form.Label>
                <Form.Control
                  type="tel"
                  value={newEmployee.phone}
                  onChange={(e) => setNewEmployee({...newEmployee, phone: e.target.value})}
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Department</Form.Label>
                <Form.Select
                  value={newEmployee.department}
                  onChange={(e) => setNewEmployee({...newEmployee, department: e.target.value})}
                >
                  <option value="">Select Department</option>
                  {departments.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Position</Form.Label>
                <Form.Control
                  type="text"
                  value={newEmployee.position}
                  onChange={(e) => setNewEmployee({...newEmployee, position: e.target.value})}
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Access Level</Form.Label>
                <Form.Select
                  value={newEmployee.accessLevel}
                  onChange={(e) => setNewEmployee({...newEmployee, accessLevel: e.target.value})}
                >
                  <option value="authorized">Authorized</option>
                  <option value="restricted">Restricted</option>
                  <option value="denied">Denied</option>
                </Form.Select>
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Status</Form.Label>
                <Form.Select
                  value={newEmployee.status}
                  onChange={(e) => setNewEmployee({...newEmployee, status: e.target.value})}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                </Form.Select>
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Update Face Photo</Form.Label>
                <Form.Control
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                />
              </Form.Group>
            </Col>
          </Row>
          {newEmployee.faceImage && (
            <div className="text-center mt-3">
              <Image 
                src={newEmployee.faceImage} 
                rounded 
                width="150" 
                height="150"
                className="border"
              />
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowEditModal(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleEditEmployee}>
            Update Employee
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default FaceDatabaseManager;
