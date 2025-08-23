import React, { useState, useEffect } from 'react';
import { 
  Row, 
  Col, 
  Card, 
  Button, 
  Form, 
  ProgressBar, 
  Badge, 
  Alert,
  Modal,
  Table,
  Dropdown
} from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faBrain,
  faUpload,
  faDownload,
  faPlay,
  faStop,
  faCog,
  faChartLine,
  faExclamationTriangle,
  faCheckCircle,
  faClock,
  faTrash,
  faEdit,
  faEye
} from '@fortawesome/free-solid-svg-icons';
import MLService from '../services/MLService';
import './MLComponents.css';

const MLModelManager = () => {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [isTraining, setIsTraining] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [modelStatus, setModelStatus] = useState({});

  // Training configuration
  const [trainingConfig, setTrainingConfig] = useState({
    epochs: 100,
    batchSize: 16,
    learningRate: 0.001,
    dataset: 'custom_dataset.yaml',
    modelType: 'yolo_v8'
  });

  useEffect(() => {
    loadModels();
    loadModelStatus();
  }, []);

  const loadModels = async () => {
    try {
      const modelStatus = await MLService.getModelStatus();
      const modelList = Object.keys(modelStatus).map(key => ({
        name: key,
        ...modelStatus[key]
      }));
      setModels(modelList);
    } catch (error) {
      console.error('Error loading models:', error);
    }
  };

  const loadModelStatus = async () => {
    try {
      const status = await MLService.getModelStatus();
      setModelStatus(status);
    } catch (error) {
      console.error('Error loading model status:', error);
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    setUploadFile(file);
  };

  const handleUpload = async () => {
    if (!uploadFile) return;

    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setShowUploadModal(false);
          loadModels();
          return 100;
        }
        return prev + 10;
      });
    }, 200);
  };

  const startTraining = async () => {
    setIsTraining(true);
    setTrainingProgress(0);
    
    const interval = setInterval(() => {
      setTrainingProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsTraining(false);
          loadModels();
          setShowTrainingModal(false);
          return 100;
        }
        return prev + 2;
      });
    }, 1000);
  };

  const stopTraining = () => {
    setIsTraining(false);
    setTrainingProgress(0);
  };

  const getModelStatusBadge = (status) => {
    switch (status) {
      case 'active':
        return <Badge bg="success">Active</Badge>;
      case 'training':
        return <Badge bg="warning">Training</Badge>;
      case 'inactive':
        return <Badge bg="secondary">Inactive</Badge>;
      case 'error':
        return <Badge bg="danger">Error</Badge>;
      default:
        return <Badge bg="secondary">Unknown</Badge>;
    }
  };

  const getAccuracyColor = (accuracy) => {
    if (accuracy >= 0.9) return 'success';
    if (accuracy >= 0.7) return 'warning';
    return 'danger';
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2><FontAwesomeIcon icon={faBrain} className="me-2" />ML Model Manager</h2>
          <p className="text-muted">Kelola dan monitor model Machine Learning</p>
        </div>
        <div className="d-flex gap-2">
          <Button variant="primary" onClick={() => setShowUploadModal(true)}>
            <FontAwesomeIcon icon={faUpload} className="me-2" />
            Upload Model
          </Button>
          <Button variant="success" onClick={() => setShowTrainingModal(true)}>
            <FontAwesomeIcon icon={faPlay} className="me-2" />
            Train Model
          </Button>
        </div>
      </div>

      {/* Model Status Overview */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faBrain} size="2x" className="text-primary mb-2" />
              <h5>Total Models</h5>
              <h3>{models.length}</h3>
              <small className="text-muted">Available models</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faPlay} size="2x" className="text-success mb-2" />
              <h5>Active Models</h5>
              <h3>{models.filter(m => m.status === 'active').length}</h3>
              <small className="text-muted">Currently running</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faChartLine} size="2x" className="text-warning mb-2" />
              <h5>Training</h5>
              <h3>{isTraining ? 1 : 0}</h3>
              <small className="text-muted">In progress</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faExclamationTriangle} size="2x" className="text-danger mb-2" />
              <h5>Errors</h5>
              <h3>{models.filter(m => m.status === 'error').length}</h3>
              <small className="text-muted">Need attention</small>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Models Table */}
      <Card>
        <Card.Header>
          <h5>Model Management</h5>
        </Card.Header>
        <Card.Body>
          <Table responsive>
            <thead>
              <tr>
                <th>Model Name</th>
                <th>Status</th>
                <th>Accuracy</th>
                <th>Last Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {models.map((model, index) => (
                <tr key={index}>
                  <td>
                    <strong>{model.name}</strong>
                    <br />
                    <small className="text-muted">Type: {model.name.includes('yolo') ? 'Object Detection' : 'Face Recognition'}</small>
                  </td>
                  <td>{getModelStatusBadge(model.status)}</td>
                  <td>
                    <div className="d-flex align-items-center">
                      <ProgressBar 
                        now={model.accuracy * 100} 
                        variant={getAccuracyColor(model.accuracy)}
                        style={{ width: '60px', height: '8px' }}
                        className="me-2"
                      />
                      <span>{(model.accuracy * 100).toFixed(1)}%</span>
                    </div>
                  </td>
                  <td>
                    <FontAwesomeIcon icon={faClock} className="me-1" />
                    {new Date(model.last_updated).toLocaleDateString()}
                  </td>
                  <td>
                    <Dropdown>
                      <Dropdown.Toggle variant="outline-secondary" size="sm">
                        <FontAwesomeIcon icon={faCog} />
                      </Dropdown.Toggle>
                      <Dropdown.Menu>
                        <Dropdown.Item>
                          <FontAwesomeIcon icon={faEye} className="me-2" />
                          View Details
                        </Dropdown.Item>
                        <Dropdown.Item>
                          <FontAwesomeIcon icon={faEdit} className="me-2" />
                          Edit Configuration
                        </Dropdown.Item>
                        <Dropdown.Item>
                          <FontAwesomeIcon icon={faDownload} className="me-2" />
                          Download Model
                        </Dropdown.Item>
                        <Dropdown.Divider />
                        <Dropdown.Item className="text-danger">
                          <FontAwesomeIcon icon={faTrash} className="me-2" />
                          Delete Model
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

      {/* Training Progress */}
      {isTraining && (
        <Card className="mt-4">
          <Card.Header>
            <h5>Training Progress</h5>
          </Card.Header>
          <Card.Body>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span>Training Model: {trainingConfig.modelType}</span>
              <Button variant="danger" size="sm" onClick={stopTraining}>
                <FontAwesomeIcon icon={faStop} className="me-1" />
                Stop Training
              </Button>
            </div>
            <ProgressBar 
              now={trainingProgress} 
              variant="success"
              label={`${trainingProgress}%`}
            />
            <small className="text-muted">
              Epoch: {Math.floor(trainingProgress / 10)} / {trainingConfig.epochs}
            </small>
          </Card.Body>
        </Card>
      )}

      {/* Upload Model Modal */}
      <Modal show={showUploadModal} onHide={() => setShowUploadModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Upload ML Model</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Model File</Form.Label>
              <Form.Control 
                type="file" 
                accept=".pt,.pth,.onnx,.pb"
                onChange={handleFileUpload}
              />
              <Form.Text className="text-muted">
                Supported formats: PyTorch (.pt, .pth), ONNX (.onnx), TensorFlow (.pb)
              </Form.Text>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Model Name</Form.Label>
              <Form.Control 
                type="text" 
                placeholder="Enter model name"
                defaultValue={uploadFile?.name?.replace(/\.[^/.]+$/, "") || ""}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Model Type</Form.Label>
              <Form.Select>
                <option>Object Detection (YOLO)</option>
                <option>Face Recognition (FaceNet)</option>
                <option>License Plate Recognition (OCR)</option>
                <option>Custom Model</option>
              </Form.Select>
            </Form.Group>
            {uploadProgress > 0 && (
              <div className="mb-3">
                <ProgressBar now={uploadProgress} label={`${uploadProgress}%`} />
              </div>
            )}
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowUploadModal(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleUpload} disabled={!uploadFile}>
            Upload Model
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Training Configuration Modal */}
      <Modal show={showTrainingModal} onHide={() => setShowTrainingModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Train Custom Model</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Model Type</Form.Label>
                <Form.Select 
                  value={trainingConfig.modelType}
                  onChange={(e) => setTrainingConfig({...trainingConfig, modelType: e.target.value})}
                >
                  <option value="yolo_v8">YOLO v8</option>
                  <option value="yolo_v7">YOLO v7</option>
                  <option value="ssd">SSD</option>
                  <option value="faster_rcnn">Faster R-CNN</option>
                </Form.Select>
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Dataset Configuration</Form.Label>
                <Form.Control 
                  type="text" 
                  value={trainingConfig.dataset}
                  onChange={(e) => setTrainingConfig({...trainingConfig, dataset: e.target.value})}
                  placeholder="dataset.yaml"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Number of Epochs</Form.Label>
                <Form.Control 
                  type="number" 
                  value={trainingConfig.epochs}
                  onChange={(e) => setTrainingConfig({...trainingConfig, epochs: parseInt(e.target.value)})}
                  min="1"
                  max="1000"
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Batch Size</Form.Label>
                <Form.Control 
                  type="number" 
                  value={trainingConfig.batchSize}
                  onChange={(e) => setTrainingConfig({...trainingConfig, batchSize: parseInt(e.target.value)})}
                  min="1"
                  max="64"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Learning Rate</Form.Label>
                <Form.Control 
                  type="number" 
                  step="0.0001"
                  value={trainingConfig.learningRate}
                  onChange={(e) => setTrainingConfig({...trainingConfig, learningRate: parseFloat(e.target.value)})}
                  min="0.0001"
                  max="0.1"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>GPU Acceleration</Form.Label>
                <Form.Check 
                  type="switch" 
                  id="gpu-acceleration" 
                  defaultChecked 
                  label="Use GPU for training"
                />
              </Form.Group>
            </Col>
          </Row>
          
          <Alert variant="info">
           
            <strong>Training Information:</strong>
            <ul className="mb-0 mt-2">
              <li>Estimated time: {trainingConfig.epochs * 2} minutes</li>
              <li>Required GPU memory: 8GB+</li>
              <li>Dataset should be in YOLO format</li>
            </ul>
          </Alert>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowTrainingModal(false)}>
            Cancel
          </Button>
          <Button variant="success" onClick={startTraining}>
            <FontAwesomeIcon icon={faPlay} className="me-2" />
            Start Training
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default MLModelManager;
