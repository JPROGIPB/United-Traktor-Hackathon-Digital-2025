import React, { useState } from 'react';
import { Container, Row, Col, Card, Tab, Tabs, Alert } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faEye, 
  faUserCheck, 
  faDatabase, 
  faInfoCircle,
  faCog,
  faPlay,
  faStop
} from '@fortawesome/free-solid-svg-icons';
import FaceDetection from './FaceDetection';
import FaceRecognition from './FaceRecognition';
import FaceDatabaseManager from './FaceDatabaseManager';
import FaceApiStatus from './FaceApiStatus';
import './FaceApiDemo.css';

const FaceApiDemo = () => {
  const [activeTab, setActiveTab] = useState('detection');
  const [demoStatus, setDemoStatus] = useState('ready');

  const features = [
    {
      id: 'detection',
      title: 'Face Detection',
      icon: faEye,
      description: 'Deteksi wajah real-time dengan landmarks dan ekspresi',
      component: FaceDetection
    },
    {
      id: 'recognition',
      title: 'Face Recognition',
      icon: faUserCheck,
      description: 'Pengenalan wajah dengan database lokal',
      component: FaceRecognition
    },
    {
      id: 'database',
      title: 'Database Manager',
      icon: faDatabase,
      description: 'Kelola database wajah karyawan',
      component: FaceDatabaseManager
    }
  ];

  const getStatusColor = () => {
    switch (demoStatus) {
      case 'ready': return 'success';
      case 'running': return 'info';
      case 'error': return 'danger';
      default: return 'secondary';
    }
  };

  const getStatusIcon = () => {
    switch (demoStatus) {
      case 'ready': return faPlay;
      case 'running': return faStop;
      case 'error': return faInfoCircle;
      default: return faCog;
    }
  };

  return (
    <div className="face-api-demo">
      <Container fluid>
        {/* Header Section */}
        <Row className="mb-4">
          <Col>
            <Card className="demo-header">
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h1 className="demo-title">
                      <FontAwesomeIcon icon={faCog} className="me-3" />
                      Face-API.js Demo
                    </h1>
                    <p className="demo-subtitle">
                      Demonstrasi lengkap face detection dan recognition menggunakan face-api.js
                    </p>
                  </div>
                  <div className="status-indicator">
                    <Alert variant={getStatusColor()} className="mb-0">
                      <FontAwesomeIcon icon={getStatusIcon()} className="me-2" />
                      Status: {demoStatus.toUpperCase()}
                    </Alert>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Face API Status */}
        <Row className="mb-4">
          <Col>
            <FaceApiStatus onStatusChange={setDemoStatus} />
          </Col>
        </Row>

        {/* Features Overview */}
        <Row className="mb-4">
          <Col>
            <Card>
              <Card.Header>
                <h4>Fitur yang Tersedia</h4>
              </Card.Header>
              <Card.Body>
                <Row>
                  {features.map((feature) => (
                    <Col md={4} key={feature.id} className="mb-3">
                      <Card 
                        className={`feature-card ${activeTab === feature.id ? 'active' : ''}`}
                        onClick={() => setActiveTab(feature.id)}
                        style={{ cursor: 'pointer' }}
                      >
                        <Card.Body className="text-center">
                          <FontAwesomeIcon 
                            icon={feature.icon} 
                            size="3x" 
                            className={`feature-icon ${activeTab === feature.id ? 'active' : ''}`}
                          />
                          <h5 className="mt-3">{feature.title}</h5>
                          <p className="text-muted">{feature.description}</p>
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Main Content */}
        <Row>
          <Col>
            <Card>
              <Card.Body>
                <Tabs
                  activeKey={activeTab}
                  onSelect={(k) => setActiveTab(k)}
                  className="demo-tabs"
                >
                  {features.map((feature) => {
                    const Component = feature.component;
                    return (
                      <Tab 
                        key={feature.id} 
                        eventKey={feature.id} 
                        title={
                          <span>
                            <FontAwesomeIcon icon={feature.icon} className="me-2" />
                            {feature.title}
                          </span>
                        }
                      >
                        <div className="tab-content-wrapper">
                          <Component />
                        </div>
                      </Tab>
                    );
                  })}
                </Tabs>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Information Panel */}
        <Row className="mt-4">
          <Col>
            <Card className="info-panel">
              <Card.Header>
                <h5>
                  <FontAwesomeIcon icon={faInfoCircle} className="me-2" />
                  Informasi Teknis
                </h5>
              </Card.Header>
              <Card.Body>
                <Row>
                  <Col md={6}>
                    <h6>Teknologi yang Digunakan:</h6>
                    <ul>
                      <li><strong>face-api.js</strong> - Library JavaScript untuk face detection dan recognition</li>
                      <li><strong>TensorFlow.js</strong> - Machine learning framework untuk browser</li>
                      <li><strong>WebRTC</strong> - Untuk akses kamera real-time</li>
                      <li><strong>Canvas API</strong> - Untuk rendering deteksi dan overlay</li>
                    </ul>
                  </Col>
                  <Col md={6}>
                    <h6>Fitur Utama:</h6>
                    <ul>
                      <li>Deteksi wajah real-time dengan akurasi tinggi</li>
                      <li>Pengenalan wajah dengan database lokal</li>
                      <li>Deteksi landmarks wajah (68 titik)</li>
                      <li>Analisis ekspresi wajah (7 emosi)</li>
                      <li>Penyimpanan data di localStorage</li>
                      <li>Interface yang responsif dan user-friendly</li>
                    </ul>
                  </Col>
                </Row>
                
                <div className="mt-3">
                  <h6>Model yang Digunakan:</h6>
                  <div className="model-list">
                    <span className="badge bg-primary me-2">TinyFaceDetector</span>
                    <span className="badge bg-success me-2">FaceLandmark68Net</span>
                    <span className="badge bg-info me-2">FaceRecognitionNet</span>
                    <span className="badge bg-warning me-2">FaceExpressionNet</span>
                    <span className="badge bg-secondary me-2">SSDMobileNetV1</span>
                  </div>
                </div>

                <Alert variant="info" className="mt-3">
                  <strong>Catatan:</strong> Pastikan Anda memberikan izin akses kamera untuk menggunakan fitur deteksi dan recognition. 
                  Semua data wajah disimpan secara lokal di browser dan tidak dikirim ke server eksternal.
                </Alert>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default FaceApiDemo;
