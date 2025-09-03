import React, { useRef, useState, useEffect, useCallback } from 'react';
import faceApiService from '../services/FaceApiService';
import './FaceDetection.css';

const FaceDetection = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionCount, setDetectionCount] = useState(0);
  const [cameraStatus, setCameraStatus] = useState('inactive');
  const [detectionResults, setDetectionResults] = useState([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState(null);
  const [detectionOptions, setDetectionOptions] = useState({
    drawBox: true,
    drawLandmarks: false,
    drawExpressions: false,
    drawLabels: true
  });

  // Initialize face-api.js
  useEffect(() => {
    const initializeFaceApi = async () => {
      try {
        setError(null);
        await faceApiService.initialize();
        setIsInitialized(true);
        console.log('Face-api.js initialized successfully');
      } catch (err) {
        setError('Failed to initialize face-api.js: ' + err.message);
        console.error('Initialization error:', err);
      }
    };

    initializeFaceApi();
  }, []);

  const startDetection = useCallback(async () => {
    if (!isInitialized) {
      setError('Face-api.js is not initialized yet');
      return;
    }

    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraStatus('active');
        setIsDetecting(true);
        processFrame();
      }
    } catch (err) {
      setError('Camera access denied or not available: ' + err.message);
      setCameraStatus('error');
      console.error('Camera error:', err);
    }
  }, [isInitialized]);

  const processFrame = useCallback(async () => {
    if (!isDetecting || !videoRef.current || !canvasRef.current || !isInitialized) {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Set canvas size to match video
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    try {
      // Draw current video frame to canvas
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Detect faces using face-api.js
      const detections = await faceApiService.detectFacesFromCanvas(canvas);
      
      // Clear canvas and redraw video frame
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Draw detection results
      if (detections.length > 0) {
        faceApiService.drawDetections(canvas, detections, detectionOptions);
        setDetectionCount(detections.length);
        setDetectionResults(detections);
      } else {
        setDetectionCount(0);
        setDetectionResults([]);
      }

    } catch (err) {
      console.error('Detection error:', err);
      setError('Detection error: ' + err.message);
    }

    // Continue processing if still detecting
    if (isDetecting) {
      requestAnimationFrame(processFrame);
    }
  }, [isDetecting, isInitialized, detectionOptions]);

  const stopDetection = useCallback(() => {
    const stream = videoRef.current?.srcObject;
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsDetecting(false);
    setCameraStatus('inactive');
    setDetectionCount(0);
    setDetectionResults([]);
  }, []);

  const toggleDetectionOption = (option) => {
    setDetectionOptions(prev => ({
      ...prev,
      [option]: !prev[option]
    }));
  };

  const getStatusColor = () => {
    switch (cameraStatus) {
      case 'active': return '#28a745';
      case 'error': return '#dc3545';
      default: return '#6c757d';
    }
  };

  return (
    <div className="face-detection-container">
      <div className="detection-header">
        <h2>Face Detection dengan face-api.js</h2>
        <div className="status-panel">
          <div className="status-item">
            <span>Status: </span>
            <span 
              className="status-badge" 
              style={{ backgroundColor: getStatusColor() }}
            >
              {cameraStatus.toUpperCase()}
            </span>
          </div>
          <div className="status-item">
            <span>Faces Detected: </span>
            <span className="detection-count">{detectionCount}</span>
          </div>
          <div className="status-item">
            <span>API Status: </span>
            <span className={`api-status ${isInitialized ? 'ready' : 'loading'}`}>
              {isInitialized ? 'READY' : 'LOADING...'}
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="error-message">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="detection-controls">
        <button
          className={`control-button ${isDetecting ? 'stop' : 'start'}`}
          onClick={isDetecting ? stopDetection : startDetection}
          disabled={!isInitialized}
        >
          {isDetecting ? 'Stop Detection' : 'Start Detection'}
        </button>

        <div className="detection-options">
          <h4>Detection Options:</h4>
          <div className="options-grid">
            <label className="option-item">
              <input
                type="checkbox"
                checked={detectionOptions.drawBox}
                onChange={() => toggleDetectionOption('drawBox')}
              />
              Draw Face Box
            </label>
            <label className="option-item">
              <input
                type="checkbox"
                checked={detectionOptions.drawLandmarks}
                onChange={() => toggleDetectionOption('drawLandmarks')}
              />
              Draw Landmarks
            </label>
            <label className="option-item">
              <input
                type="checkbox"
                checked={detectionOptions.drawExpressions}
                onChange={() => toggleDetectionOption('drawExpressions')}
              />
              Show Expressions
            </label>
            <label className="option-item">
              <input
                type="checkbox"
                checked={detectionOptions.drawLabels}
                onChange={() => toggleDetectionOption('drawLabels')}
              />
              Show Labels
            </label>
          </div>
        </div>
      </div>

      <div className="video-container">
        <video
          ref={videoRef}
          className="camera-video"
          autoPlay
          playsInline
          muted
        />
        <canvas
          ref={canvasRef}
          className="detection-overlay"
        />
      </div>

      {detectionResults.length > 0 && (
        <div className="detection-results">
          <h4>Detection Results:</h4>
          <div className="results-grid">
            {detectionResults.map((detection, index) => (
              <div key={index} className="result-item">
                <h5>Face {index + 1}</h5>
                <div className="result-details">
                  <p><strong>Confidence:</strong> {Math.round(detection.detection.score * 100)}%</p>
                  <p><strong>Box:</strong> {JSON.stringify(detection.detection.box)}</p>
                  {detection.expressions && (
                    <div className="expressions">
                      <strong>Expressions:</strong>
                      <ul>
                        {Object.entries(detection.expressions).map(([emotion, value]) => (
                          <li key={emotion}>
                            {emotion}: {Math.round(value * 100)}%
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="info-panel">
        <h4>Informasi:</h4>
        <ul>
          <li>Komponen ini menggunakan face-api.js untuk deteksi wajah real-time</li>
          <li>Mendukung deteksi multiple wajah sekaligus</li>
          <li>Dapat menampilkan landmarks wajah dan ekspresi</li>
          <li>Bekerja sepenuhnya di browser tanpa backend</li>
        </ul>
      </div>
    </div>
  );
};

export default FaceDetection;
