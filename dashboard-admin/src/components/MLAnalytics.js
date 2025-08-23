import React, { useState, useEffect } from 'react';
import { 
  Row, 
  Col, 
  Card, 
  Button, 
  Form, 
  Badge, 
  Alert,
  ProgressBar,
  Table,
  Dropdown
} from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import './MLComponents.css';
import { 
  faChartLine,
  faChartBar,
  faChartPie,
  faBrain,
  faEye,
  faUser,
  faCar,
  faExclamationTriangle,
  faCheckCircle,
  faClock,
  faDownload,
  faFilter,
  faCalendar,
  faCog,
  faRefresh
} from '@fortawesome/free-solid-svg-icons';

const MLAnalytics = () => {
  const [timeRange, setTimeRange] = useState('24h');
  const [selectedCamera, setSelectedCamera] = useState('all');
  const [analyticsData, setAnalyticsData] = useState({});
  const [performanceMetrics, setPerformanceMetrics] = useState({});
  const [detectionHistory, setDetectionHistory] = useState([]);

  // Sample analytics data
  const sampleAnalytics = {
    totalDetections: 1247,
    faceRecognitions: 892,
    objectDetections: 355,
    accuracy: 94.2,
    processingTime: 0.8,
    alerts: 23,
    falsePositives: 12,
    systemUptime: 99.8
  };

  const samplePerformance = {
    cpu: 45,
    gpu: 78,
    memory: 62,
    network: 23,
    fps: 28,
    latency: 120
  };

  const sampleDetectionHistory = [
    {
      id: 1,
      timestamp: '2024-01-15 14:30:00',
      camera: 'Camera 1',
      type: 'face_recognition',
      confidence: 0.95,
      details: 'John Doe - Authorized Access',
      status: 'success'
    },
    {
      id: 2,
      timestamp: '2024-01-15 14:28:00',
      camera: 'Camera 2',
      type: 'object_detection',
      confidence: 0.87,
      details: 'Vehicle Detected - Plate: B 1234 ABC',
      status: 'success'
    },
    {
      id: 3,
      timestamp: '2024-01-15 14:25:00',
      camera: 'Camera 4',
      type: 'face_recognition',
      confidence: 0.92,
      details: 'Unknown Person - Unauthorized',
      status: 'alert'
    },
    {
      id: 4,
      timestamp: '2024-01-15 14:22:00',
      camera: 'Camera 1',
      type: 'behavior_analysis',
      confidence: 0.78,
      details: 'Suspicious Activity Detected',
      status: 'warning'
    }
  ];

  useEffect(() => {
    setAnalyticsData(sampleAnalytics);
    setPerformanceMetrics(samplePerformance);
    setDetectionHistory(sampleDetectionHistory);
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'success':
        return <Badge bg="success">Success</Badge>;
      case 'alert':
        return <Badge bg="danger">Alert</Badge>;
      case 'warning':
        return <Badge bg="warning">Warning</Badge>;
      default:
        return <Badge bg="secondary">Unknown</Badge>;
    }
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 0.9) return 'success';
    if (confidence >= 0.7) return 'warning';
    return 'danger';
  };

  const getPerformanceColor = (value, threshold) => {
    if (value <= threshold) return 'success';
    if (value <= threshold * 1.5) return 'warning';
    return 'danger';
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2><FontAwesomeIcon icon={faChartLine} className="me-2" />ML Analytics Dashboard</h2>
          <p className="text-muted">Monitor performa dan analisis Machine Learning</p>
        </div>
        <div className="d-flex gap-2">
          <Form.Select 
            value={timeRange} 
            onChange={(e) => setTimeRange(e.target.value)}
            style={{ width: 'auto' }}
          >
            <option value="1h">Last Hour</option>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </Form.Select>
          <Form.Select 
            value={selectedCamera} 
            onChange={(e) => setSelectedCamera(e.target.value)}
            style={{ width: 'auto' }}
          >
            <option value="all">All Cameras</option>
            <option value="camera1">Camera 1</option>
            <option value="camera2">Camera 2</option>
            <option value="camera3">Camera 3</option>
            <option value="camera4">Camera 4</option>
          </Form.Select>
          <Button variant="outline-secondary">
            <FontAwesomeIcon icon={faDownload} className="me-2" />
            Export Report
          </Button>
          <Button variant="outline-primary">
            <FontAwesomeIcon icon={faRefresh} className="me-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faBrain} size="2x" className="text-primary mb-2" />
              <h5>Total Detections</h5>
              <h3>{analyticsData.totalDetections?.toLocaleString()}</h3>
              <small className="text-muted">Last {timeRange}</small>
              <ProgressBar 
                now={85} 
                variant="primary" 
                className="mt-2"
                style={{ height: '4px' }}
              />
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faUser} size="2x" className="text-success mb-2" />
              <h5>Face Recognitions</h5>
              <h3>{analyticsData.faceRecognitions?.toLocaleString()}</h3>
              <small className="text-muted">Success rate: {analyticsData.accuracy}%</small>
              <ProgressBar 
                now={analyticsData.accuracy} 
                variant="success" 
                className="mt-2"
                style={{ height: '4px' }}
              />
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faCar} size="2x" className="text-warning mb-2" />
              <h5>Object Detections</h5>
              <h3>{analyticsData.objectDetections?.toLocaleString()}</h3>
              <small className="text-muted">Vehicles, people, objects</small>
              <ProgressBar 
                now={72} 
                variant="warning" 
                className="mt-2"
                style={{ height: '4px' }}
              />
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <FontAwesomeIcon icon={faExclamationTriangle} size="2x" className="text-danger mb-2" />
              <h5>Security Alerts</h5>
              <h3>{analyticsData.alerts}</h3>
              <small className="text-muted">False positives: {analyticsData.falsePositives}</small>
              <ProgressBar 
                now={15} 
                variant="danger" 
                className="mt-2"
                style={{ height: '4px' }}
              />
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Performance Metrics */}
      <Row className="mb-4">
        <Col lg={8}>
          <Card>
            <Card.Header>
              <h5>System Performance</h5>
            </Card.Header>
            <Card.Body>
              <Row>
                <Col md={6}>
                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                      <span>CPU Usage</span>
                      <span className="text-muted">{performanceMetrics.cpu}%</span>
                    </div>
                    <ProgressBar 
                      now={performanceMetrics.cpu} 
                      variant={getPerformanceColor(performanceMetrics.cpu, 50)}
                      className="mt-1"
                    />
                  </div>
                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                      <span>GPU Usage</span>
                      <span className="text-muted">{performanceMetrics.gpu}%</span>
                    </div>
                    <ProgressBar 
                      now={performanceMetrics.gpu} 
                      variant={getPerformanceColor(performanceMetrics.gpu, 80)}
                      className="mt-1"
                    />
                  </div>
                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                      <span>Memory Usage</span>
                      <span className="text-muted">{performanceMetrics.memory}%</span>
                    </div>
                    <ProgressBar 
                      now={performanceMetrics.memory} 
                      variant={getPerformanceColor(performanceMetrics.memory, 70)}
                      className="mt-1"
                    />
                  </div>
                </Col>
                <Col md={6}>
                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                      <span>Network Usage</span>
                      <span className="text-muted">{performanceMetrics.network}%</span>
                    </div>
                    <ProgressBar 
                      now={performanceMetrics.network} 
                      variant={getPerformanceColor(performanceMetrics.network, 30)}
                      className="mt-1"
                    />
                  </div>
                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                      <span>Processing FPS</span>
                      <span className="text-muted">{performanceMetrics.fps} FPS</span>
                    </div>
                    <ProgressBar 
                      now={(performanceMetrics.fps / 30) * 100} 
                      variant={getPerformanceColor(performanceMetrics.fps, 25)}
                      className="mt-1"
                    />
                  </div>
                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                      <span>System Uptime</span>
                      <span className="text-muted">{analyticsData.systemUptime}%</span>
                    </div>
                    <ProgressBar 
                      now={analyticsData.systemUptime} 
                      variant="success"
                      className="mt-1"
                    />
                  </div>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>
        <Col lg={4}>
          <Card>
            <Card.Header>
              <h5>Detection Accuracy</h5>
            </Card.Header>
            <Card.Body className="text-center">
              <div className="position-relative" style={{ width: '150px', height: '150px', margin: '0 auto' }}>
                <svg width="150" height="150" viewBox="0 0 150 150">
                  <circle
                    cx="75"
                    cy="75"
                    r="60"
                    fill="none"
                    stroke="#e9ecef"
                    strokeWidth="12"
                  />
                  <circle
                    cx="75"
                    cy="75"
                    r="60"
                    fill="none"
                    stroke="#28a745"
                    strokeWidth="12"
                    strokeDasharray={`${2 * Math.PI * 60 * (analyticsData.accuracy / 100)} ${2 * Math.PI * 60}`}
                    strokeDashoffset={2 * Math.PI * 60 * 0.25}
                    transform="rotate(-90 75 75)"
                  />
                </svg>
                <div className="position-absolute top-50 start-50 translate-middle">
                  <h3 className="mb-0">{analyticsData.accuracy}%</h3>
                  <small className="text-muted">Accuracy</small>
                </div>
              </div>
              <div className="mt-3">
                <div className="d-flex justify-content-between">
                  <span>Processing Time</span>
                  <span>{analyticsData.processingTime}ms</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span>Latency</span>
                  <span>{performanceMetrics.latency}ms</span>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Detection History */}
      <Card>
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5>Recent Detections</h5>
            <div className="d-flex gap-2">
              <Button variant="outline-secondary" size="sm">
                <FontAwesomeIcon icon={faFilter} className="me-1" />
                Filter
              </Button>
              <Button variant="outline-secondary" size="sm">
                <FontAwesomeIcon icon={faDownload} className="me-1" />
                Export
              </Button>
            </div>
          </div>
        </Card.Header>
        <Card.Body>
          <Table responsive>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Camera</th>
                <th>Type</th>
                <th>Confidence</th>
                <th>Details</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {detectionHistory.map((detection) => (
                <tr key={detection.id}>
                  <td>
                    <div>
                      <FontAwesomeIcon icon={faClock} className="me-1 text-muted" />
                      {new Date(detection.timestamp).toLocaleString()}
                    </div>
                  </td>
                  <td>
                    <Badge bg="info">{detection.camera}</Badge>
                  </td>
                  <td>
                    <div>
                      <FontAwesomeIcon 
                        icon={detection.type === 'face_recognition' ? faUser : 
                              detection.type === 'object_detection' ? faCar : faEye} 
                        className="me-1" 
                      />
                      {detection.type.replace('_', ' ').toUpperCase()}
                    </div>
                  </td>
                  <td>
                    <div className="d-flex align-items-center">
                      <div 
                        className={`badge ${getConfidenceColor(detection.confidence)}`}
                        style={{ width: '12px', height: '12px', borderRadius: '50%' }}
                      />
                      <span className="ms-2">{(detection.confidence * 100).toFixed(1)}%</span>
                    </div>
                  </td>
                  <td>
                    <small>{detection.details}</small>
                  </td>
                  <td>{getStatusBadge(detection.status)}</td>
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
                          <FontAwesomeIcon icon={faDownload} className="me-2" />
                          Download Image
                        </Dropdown.Item>
                        <Dropdown.Item>
                          <FontAwesomeIcon icon={faChartLine} className="me-2" />
                          Analyze Pattern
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

      {/* Alerts and Warnings */}
      <Row className="mt-4">
        <Col md={6}>
          <Alert variant="warning">
            <FontAwesomeIcon icon={faExclamationTriangle} className="me-2" />
            <strong>Performance Warning:</strong> GPU usage is high (78%). Consider optimizing model inference.
          </Alert>
        </Col>
        <Col md={6}>
          <Alert variant="info">
            <FontAwesomeIcon icon={faCheckCircle} className="me-2" />
            <strong>System Status:</strong> All ML models are running optimally. Accuracy maintained at 94.2%.
          </Alert>
        </Col>
      </Row>
    </div>
  );
};

export default MLAnalytics;
