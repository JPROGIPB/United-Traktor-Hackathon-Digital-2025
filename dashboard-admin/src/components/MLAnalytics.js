import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Row, Col, Card, Badge, Alert, Button, Spinner, ListGroup } from 'react-bootstrap';
import MLService from '../services/MLService';
import { db } from '../config/firebase';
import { ref as dbRefF, get } from 'firebase/database';
import { Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(ArcElement, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const clamp = (v, min = 0, max = 100) => Math.max(min, Math.min(max, v));

function Gauge({ label, value, color }) {
  const display = Math.round(clamp(Number(value) || 0));
  const data = {
    labels: [label, ''],
    datasets: [
      {
        data: [display, 100 - display],
        backgroundColor: [color, '#e9ecef'],
        borderWidth: 0,
      },
    ],
  };

  const options = {
    rotation: -Math.PI,
    circumference: Math.PI,
    cutout: '72%',
    plugins: { legend: { display: false }, tooltip: { enabled: false } },
    maintainAspectRatio: false,
  };

  return (
    <Card className="h-100 text-center">
      <Card.Body style={{ position: 'relative', padding: '1rem' }}>
        <div style={{ height: 120, position: 'relative' }}>
          <Doughnut data={data} options={options} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: '38%', textAlign: 'center', fontWeight: 600 }}>
            <div style={{ fontSize: 18 }}>{display}%</div>
            <div style={{ fontSize: 12, color: '#6c757d' }}>{label}</div>
          </div>
        </div>
      </Card.Body>
    </Card>
  );
}

export default function MLAnalytics() {
  const [cpu, setCpu] = useState(0);
  const [mem, setMem] = useState(0);
  const [net, setNet] = useState(0);
  const [cpuHistory, setCpuHistory] = useState([]);
  const [modelInfo, setModelInfo] = useState(null);
  const [statusInfo, setStatusInfo] = useState(null);
  const [dataSource, setDataSource] = useState('api');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const pollingRef = useRef(null);
  const modelInfoRef = useRef(null);

  const pollStatus = useCallback(async () => {
    // Prefer ML API if available, otherwise fallback to Firebase RTDB
    try {
      const t0 = performance.now();
      await MLService.healthCheck();
      const t1 = performance.now();
      const latencyMs = Math.round(t1 - t0);
      const netScore = clamp(100 - (latencyMs / 500) * 100);

      const status = await MLService.getModelStatus().catch(() => ({}));
      const cpuVal = Number(status.cpu_usage) || 0;
      const memVal = Number(status.memory_usage) || 0;

      setCpu(clamp(cpuVal));
      setMem(clamp(memVal));
      setNet(clamp(netScore));
      setStatusInfo(status || null);
      setCpuHistory((s) => {
        const next = [...s, { t: new Date().toLocaleTimeString(), v: clamp(cpuVal) }];
        return next.slice(-36);
      });
      setError(null);
      setDataSource('api');
      setLoading(false);
    } catch (e) {
      // API down -> fallback to Firebase
      try {
        const faceSnap = await get(dbRefF(db, '/logic_tables/face_recognition'));
        const faceVal = faceSnap.exists() ? faceSnap.val() : null;
        const devSnap = await get(dbRefF(db, '/device_monitoring'));
        const devVal = devSnap.exists() ? devSnap.val() : {};

        // pick first device if available
        const firstDevice = Object.values(devVal)[0] || {};
        const cpuVal = Number(firstDevice.cpu_usage ?? firstDevice.cpu_usage_percent ?? firstDevice.cpu ?? 0) || 0;
        const memVal = Number(firstDevice.heap_used_pct ?? firstDevice.memory_heap_usage_percent ?? firstDevice.memory_usage ?? 0) || 0;

        setCpu(clamp(cpuVal));
        setMem(clamp(memVal));
        // network score: derive from last_update_ms recency
        const lastMs = firstDevice.last_update_ms || firstDevice.last_update || 0;
        let netScore = 0;
        if (lastMs) {
          const age = (Date.now() - Number(lastMs));
          netScore = clamp(Math.max(0, 100 - age / 1000));
        } else {
          netScore = 50;
        }
        setNet(clamp(netScore));
        setStatusInfo({ is_streaming: false, model_loaded: !!faceVal });
        setModelInfo(null);
        setCpuHistory((s) => {
          const next = [...s, { t: new Date().toLocaleTimeString(), v: clamp(cpuVal) }];
          return next.slice(-36);
        });
        setError(null);
        setDataSource('firebase');
        setLoading(false);
      } catch (inner) {
        setError(inner?.message || String(inner));
        setLoading(false);
      }
    }
  }, []);

  const refreshModelInfo = useCallback(async () => {
    try {
      const info = await MLService.getModelInfo().catch(() => null);
      setModelInfo(info || null);
    } catch (e) {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    // initial
    pollStatus();
    refreshModelInfo();

    // poll status frequently, model info less often
    pollingRef.current = setInterval(pollStatus, 3000);
    modelInfoRef.current = setInterval(refreshModelInfo, 15000);

    return () => {
      clearInterval(pollingRef.current);
      clearInterval(modelInfoRef.current);
    };
  }, [pollStatus, refreshModelInfo]);

  const cpuLineData = {
    labels: cpuHistory.map((p) => p.t),
    datasets: [
      {
        label: 'CPU %',
        data: cpuHistory.map((p) => p.v),
        borderColor: '#007bff',
        backgroundColor: 'rgba(0,123,255,0.12)',
        fill: true,
        tension: 0.3,
        pointRadius: 0,
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    plugins: { legend: { display: false }, tooltip: { mode: 'index', intersect: false } },
    scales: { x: { display: false }, y: { min: 0, max: 100 } },
    maintainAspectRatio: false,
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4>ML Analytics</h4>
        <div>
          <Badge bg="secondary">Auto-refresh every 3s</Badge>
          <Badge bg={dataSource === 'api' ? 'primary' : 'warning'} style={{ marginLeft: 8 }}>{dataSource === 'api' ? 'API' : 'Firebase'}</Badge>
        </div>
      </div>

      {error && <Alert variant="danger">{String(error)}</Alert>}

      <Row className="g-3 mb-3">
        <Col md={4}>
          <Gauge label="CPU" value={cpu} color="#007bff" />
        </Col>
        <Col md={4}>
          <Gauge label="Memory" value={mem} color="#28a745" />
        </Col>
        <Col md={4}>
          <Gauge label="Network" value={net} color="#ffc107" />
        </Col>
      </Row>

      <Row>
        <Col md={8}>
          <Card className="mb-3">
            <Card.Header>CPU history</Card.Header>
            <Card.Body style={{ height: 180 }}>
              {loading ? (
                <div className="d-flex justify-content-center align-items-center" style={{ height: '100%' }}>
                  <Spinner animation="border" />
                </div>
              ) : (
                <Line data={cpuLineData} options={lineOptions} />
              )}
            </Card.Body>
          </Card>

          <Card>
            <Card.Header>Recognition snapshot</Card.Header>
            <Card.Body>
              <div className="text-muted">Latest recognition status and sample metrics.</div>
              <ListGroup variant="flush" className="mt-2">
                <ListGroup.Item>
                  Streaming: <strong>{statusInfo?.is_streaming ? 'Yes' : 'No'}</strong>
                </ListGroup.Item>
                <ListGroup.Item>
                  Model loaded: <strong>{statusInfo?.model_loaded ? 'Yes' : 'No'}</strong>
                </ListGroup.Item>
                <ListGroup.Item>
                  Active detections: <strong>{statusInfo?.active_detections ?? '-'}</strong>
                </ListGroup.Item>
              </ListGroup>
            </Card.Body>
          </Card>
        </Col>

        <Col md={4}>
          <Card className="mb-3">
            <Card.Header>Model info</Card.Header>
            <Card.Body>
              {modelInfo ? (
                <ListGroup variant="flush">
                  <ListGroup.Item>
                    Accuracy: <strong>{modelInfo.accuracy != null ? `${(modelInfo.accuracy * 100).toFixed(2)}%` : 'N/A'}</strong>
                  </ListGroup.Item>
                  <ListGroup.Item>
                    F1 score: <strong>{modelInfo.f1_score != null ? modelInfo.f1_score.toFixed(3) : 'N/A'}</strong>
                  </ListGroup.Item>
                  <ListGroup.Item>
                    Known persons: <strong>{modelInfo.known_persons?.length ?? modelInfo.known_count ?? 'N/A'}</strong>
                  </ListGroup.Item>
                  <ListGroup.Item>
                    Total encodings: <strong>{modelInfo.total_encodings ?? 'N/A'}</strong>
                  </ListGroup.Item>
                  <ListGroup.Item>
                    Model version: <strong>{modelInfo.version ?? 'unknown'}</strong>
                  </ListGroup.Item>
                </ListGroup>
              ) : (
                <div className="text-muted">Model info not available.</div>
              )}
            </Card.Body>
          </Card>

          <Card>
            <Card.Header>Quick actions</Card.Header>
            <Card.Body>
              <div className="d-grid gap-2">
                <Button size="sm" variant="outline-primary" onClick={() => { pollStatus(); refreshModelInfo(); }}>
                  Refresh now
                </Button>
                <Button size="sm" variant="outline-warning" onClick={() => MLService.retrainModel().then(() => refreshModelInfo()).catch(() => {})}>
                  Retrain model
                </Button>
                <Button size="sm" variant="outline-secondary" onClick={() => MLService.initialize().then(() => { pollStatus(); refreshModelInfo(); }).catch(() => {})}>
                  Reconnect
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
