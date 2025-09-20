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
  InputGroup,
  Spinner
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
  faDatabase,
  faSync
} from '@fortawesome/free-solid-svg-icons';

const FaceDatabaseManagerFirebase = () => {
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Form state for new employee
  const [newEmployee, setNewEmployee] = useState({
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

  // Load employees from Firebase
  useEffect(() => {
    loadEmployees();
    initializeFaceApi();
  }, []);

  const loadEmployees = async () => {
    try {
      setLoading(true);
      setError(null);
      const employeesData = await firebaseService.getEmployees();
      setEmployees(employeesData);
    } catch (err) {
      console.error('Error loading employees:', err);
      setError('Failed to load employees from Firebase');
    } finally {
      setLoading(false);
    }
  };

  const initializeFaceApi = async () => {
    try {
      await faceApiService.initialize();
      setIsFaceApiInitialized(true);
      setFaceApiError(null);
    } catch (error) {
      console.error('Face API initialization failed:', error);
      setFaceApiError('Face API initialization failed');
    }
  };

  const handleAddEmployee = async () => {
    try {
      setLoading(true);
      setError(null);

      const employeeData = {
        name: newEmployee.name,
        email: newEmployee.email,
        phone: newEmployee.phone,
        department: newEmployee.department,
        role: newEmployee.position,
        access_level: newEmployee.accessLevel,
        status: newEmployee.status,
        employee_id: newEmployee.employeeId,
        join_date: newEmployee.joinDate ? new Date(newEmployee.joinDate) : new Date()
      };

      const result = await firebaseService.addEmployee(employeeData);
      
      // Upload face image if provided
      if (newEmployee.faceImage) {
        const imageUrl = await firebaseService.uploadFile(
          newEmployee.faceImage, 
          `face_images/${result.id}/${Date.now()}_${newEmployee.faceImage.name}`
        );
        
        await firebaseService.addFaceImage({
          employeeId: result.id,
          imageUrl: imageUrl,
          mimeType: newEmployee.faceImage.type
        });
      }

      setShowAddModal(false);
      setNewEmployee({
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
      
      await loadEmployees();
    } catch (err) {
      console.error('Error adding employee:', err);
      setError('Failed to add employee');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateEmployee = async () => {
    try {
      setLoading(true);
      setError(null);

      const updateData = {
        name: selectedEmployee.name,
        email: selectedEmployee.email,
        phone: selectedEmployee.phone,
        department: selectedEmployee.department,
        role: selectedEmployee.position,
        access_level: selectedEmployee.accessLevel,
        status: selectedEmployee.status,
        employee_id: selectedEmployee.employeeId
      };

      await firebaseService.updateEmployee(selectedEmployee.id, updateData);
      setShowEditModal(false);
      await loadEmployees();
    } catch (err) {
      console.error('Error updating employee:', err);
      setError('Failed to update employee');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEmployee = async (employeeId) => {
    if (window.confirm('Are you sure you want to delete this employee?')) {
      try {
        setLoading(true);
        setError(null);
        await firebaseService.deleteEmployee(employeeId);
        await loadEmployees();
      } catch (err) {
        console.error('Error deleting employee:', err);
        setError('Failed to delete employee');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSearch = async () => {
    if (searchTerm.trim()) {
      try {
        setLoading(true);
        const searchResults = await firebaseService.searchEmployees(searchTerm);
        setEmployees(searchResults);
      } catch (err) {
        console.error('Error searching employees:', err);
        setError('Search failed');
      } finally {
        setLoading(false);
      }
    } else {
      loadEmployees();
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setNewEmployee({ ...newEmployee, faceImage: file });
    }
  };

  const filteredEmployees = employees.filter(employee => {
    const matchesSearch = employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         employee.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment = filterDepartment === 'all' || employee.department === filterDepartment;
    return matchesSearch && matchesDepartment;
  });

  const getAccessLevelBadge = (level) => {
    const variants = {
      'admin': 'danger',
      'authorized': 'success',
      'restricted': 'warning',
      'guest': 'secondary'
    };
    return <Badge bg={variants[level] || 'secondary'}>{level}</Badge>;
  };

  const getStatusBadge = (status) => {
    const variants = {
      'active': 'success',
      'inactive': 'secondary',
      'suspended': 'warning',
      'terminated': 'danger'
    };
    return <Badge bg={variants[status] || 'secondary'}>{status}</Badge>;
  };

  return (
    <div className="face-database-manager">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>
          <FontAwesomeIcon icon={faDatabase} className="me-2" />
          Face Database Manager
        </h2>
        <div className="d-flex gap-2">
          <Button 
            variant="outline-primary" 
            onClick={loadEmployees}
            disabled={loading}
          >
            <FontAwesomeIcon icon={faSync} className="me-1" />
            Refresh
          </Button>
          <Button 
            variant="primary" 
            onClick={() => setShowAddModal(true)}
            disabled={loading}
          >
            <FontAwesomeIcon icon={faPlus} className="me-1" />
            Add Employee
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {faceApiError && (
        <Alert variant="warning">
          <FontAwesomeIcon icon={faExclamationTriangle} className="me-2" />
          {faceApiError}
        </Alert>
      )}

      {/* Search and Filter Controls */}
      <Card className="mb-4">
        <Card.Body>
          <Row>
            <Col md={6}>
              <InputGroup>
                <Form.Control
                  type="text"
                  placeholder="Search employees..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
                <Button variant="outline-secondary" onClick={handleSearch}>
                  <FontAwesomeIcon icon={faSearch} />
                </Button>
              </InputGroup>
            </Col>
            <Col md={3}>
              <Form.Select
                value={filterDepartment}
                onChange={(e) => setFilterDepartment(e.target.value)}
              >
                <option value="all">All Departments</option>
                <option value="IT">IT</option>
                <option value="HR">HR</option>
                <option value="Finance">Finance</option>
                <option value="Marketing">Marketing</option>
                <option value="Operations">Operations</option>
              </Form.Select>
            </Col>
            <Col md={3}>
              <div className="d-flex align-items-center">
                <FontAwesomeIcon 
                  icon={faCheckCircle} 
                  className={`me-2 ${isFaceApiInitialized ? 'text-success' : 'text-danger'}`} 
                />
                <small className={isFaceApiInitialized ? 'text-success' : 'text-danger'}>
                  Face API {isFaceApiInitialized ? 'Ready' : 'Not Ready'}
                </small>
              </div>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Employees Table */}
      <Card>
        <Card.Header>
          <h5 className="mb-0">
            <FontAwesomeIcon icon={faUsers} className="me-2" />
            Employees ({filteredEmployees.length})
          </h5>
        </Card.Header>
        <Card.Body>
          {loading ? (
            <div className="text-center py-4">
              <Spinner animation="border" variant="primary" />
              <p className="mt-2">Loading employees...</p>
            </div>
          ) : (
            <div className="table-responsive">
              <Table hover>
                <thead>
                  <tr>
                    <th>Photo</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Position</th>
                    <th>Access Level</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.map((employee) => (
                    <tr key={employee.id}>
                      <td>
                        <div className="employee-photo">
                          <FontAwesomeIcon icon={faUser} size="2x" />
                        </div>
                      </td>
                      <td>
                        <div>
                          <strong>{employee.name}</strong>
                          {employee.employee_id && (
                            <div className="text-muted small">{employee.employee_id}</div>
                          )}
                        </div>
                      </td>
                      <td>{employee.email || '-'}</td>
                      <td>{employee.department || '-'}</td>
                      <td>{employee.role || '-'}</td>
                      <td>{getAccessLevelBadge(employee.access_level)}</td>
                      <td>{getStatusBadge(employee.status)}</td>
                      <td>
                        <Dropdown>
                          <Dropdown.Toggle variant="outline-secondary" size="sm">
                            Actions
                          </Dropdown.Toggle>
                          <Dropdown.Menu>
                            <Dropdown.Item 
                              onClick={() => {
                                setSelectedEmployee(employee);
                                setShowEditModal(true);
                              }}
                            >
                              <FontAwesomeIcon icon={faEdit} className="me-2" />
                              Edit
                            </Dropdown.Item>
                            <Dropdown.Item 
                              onClick={() => handleDeleteEmployee(employee.id)}
                              className="text-danger"
                            >
                              <FontAwesomeIcon icon={faTrash} className="me-2" />
                              Delete
                            </Dropdown.Item>
                          </Dropdown.Menu>
                        </Dropdown>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Add Employee Modal */}
      <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            <FontAwesomeIcon icon={faPlus} className="me-2" />
            Add New Employee
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Full Name *</Form.Label>
                  <Form.Control
                    type="text"
                    value={newEmployee.name}
                    onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
                    placeholder="Enter full name"
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Employee ID</Form.Label>
                  <Form.Control
                    type="text"
                    value={newEmployee.employeeId}
                    onChange={(e) => setNewEmployee({ ...newEmployee, employeeId: e.target.value })}
                    placeholder="Enter employee ID"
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
                    value={newEmployee.email}
                    onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })}
                    placeholder="Enter email address"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Phone</Form.Label>
                  <Form.Control
                    type="tel"
                    value={newEmployee.phone}
                    onChange={(e) => setNewEmployee({ ...newEmployee, phone: e.target.value })}
                    placeholder="Enter phone number"
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Department</Form.Label>
                  <Form.Select
                    value={newEmployee.department}
                    onChange={(e) => setNewEmployee({ ...newEmployee, department: e.target.value })}
                  >
                    <option value="">Select Department</option>
                    <option value="IT">IT</option>
                    <option value="HR">HR</option>
                    <option value="Finance">Finance</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Operations">Operations</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Position</Form.Label>
                  <Form.Control
                    type="text"
                    value={newEmployee.position}
                    onChange={(e) => setNewEmployee({ ...newEmployee, position: e.target.value })}
                    placeholder="Enter position"
                  />
                </Form.Group>
              </Col>
            </Row>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Access Level</Form.Label>
                  <Form.Select
                    value={newEmployee.accessLevel}
                    onChange={(e) => setNewEmployee({ ...newEmployee, accessLevel: e.target.value })}
                  >
                    <option value="authorized">Authorized</option>
                    <option value="admin">Admin</option>
                    <option value="restricted">Restricted</option>
                    <option value="guest">Guest</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Status</Form.Label>
                  <Form.Select
                    value={newEmployee.status}
                    onChange={(e) => setNewEmployee({ ...newEmployee, status: e.target.value })}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="suspended">Suspended</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>
            <Form.Group className="mb-3">
              <Form.Label>Face Image</Form.Label>
              <Form.Control
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
              />
              <Form.Text className="text-muted">
                Upload a clear photo of the employee's face for recognition
              </Form.Text>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowAddModal(false)}>
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={handleAddEmployee}
            disabled={loading || !newEmployee.name}
          >
            {loading ? (
              <>
                <Spinner size="sm" className="me-2" />
                Adding...
              </>
            ) : (
              'Add Employee'
            )}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Employee Modal */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>
            <FontAwesomeIcon icon={faEdit} className="me-2" />
            Edit Employee
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedEmployee && (
            <Form>
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Full Name *</Form.Label>
                    <Form.Control
                      type="text"
                      value={selectedEmployee.name}
                      onChange={(e) => setSelectedEmployee({ ...selectedEmployee, name: e.target.value })}
                      placeholder="Enter full name"
                      required
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Employee ID</Form.Label>
                    <Form.Control
                      type="text"
                      value={selectedEmployee.employee_id || ''}
                      onChange={(e) => setSelectedEmployee({ ...selectedEmployee, employee_id: e.target.value })}
                      placeholder="Enter employee ID"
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
                      value={selectedEmployee.email || ''}
                      onChange={(e) => setSelectedEmployee({ ...selectedEmployee, email: e.target.value })}
                      placeholder="Enter email address"
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Phone</Form.Label>
                    <Form.Control
                      type="tel"
                      value={selectedEmployee.phone || ''}
                      onChange={(e) => setSelectedEmployee({ ...selectedEmployee, phone: e.target.value })}
                      placeholder="Enter phone number"
                    />
                  </Form.Group>
                </Col>
              </Row>
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Department</Form.Label>
                    <Form.Select
                      value={selectedEmployee.department || ''}
                      onChange={(e) => setSelectedEmployee({ ...selectedEmployee, department: e.target.value })}
                    >
                      <option value="">Select Department</option>
                      <option value="IT">IT</option>
                      <option value="HR">HR</option>
                      <option value="Finance">Finance</option>
                      <option value="Marketing">Marketing</option>
                      <option value="Operations">Operations</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Position</Form.Label>
                    <Form.Control
                      type="text"
                      value={selectedEmployee.role || ''}
                      onChange={(e) => setSelectedEmployee({ ...selectedEmployee, role: e.target.value })}
                      placeholder="Enter position"
                    />
                  </Form.Group>
                </Col>
              </Row>
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Access Level</Form.Label>
                    <Form.Select
                      value={selectedEmployee.access_level || 'authorized'}
                      onChange={(e) => setSelectedEmployee({ ...selectedEmployee, access_level: e.target.value })}
                    >
                      <option value="authorized">Authorized</option>
                      <option value="admin">Admin</option>
                      <option value="restricted">Restricted</option>
                      <option value="guest">Guest</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Status</Form.Label>
                    <Form.Select
                      value={selectedEmployee.status || 'active'}
                      onChange={(e) => setSelectedEmployee({ ...selectedEmployee, status: e.target.value })}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="suspended">Suspended</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
              </Row>
            </Form>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowEditModal(false)}>
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={handleUpdateEmployee}
            disabled={loading || !selectedEmployee?.name}
          >
            {loading ? (
              <>
                <Spinner size="sm" className="me-2" />
                Updating...
              </>
            ) : (
              'Update Employee'
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default FaceDatabaseManagerFirebase;
