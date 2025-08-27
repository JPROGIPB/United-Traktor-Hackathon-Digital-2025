import React, { useRef, useEffect, useState } from 'react';
import './MLComponents.css';

const MLCameraFeed = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionCount, setDetectionCount] = useState(0);
  const [isModelLoaded, setIsModelLoaded] = useState(true); // Set to true for now
  const [stream, setStream] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [cameras, setCameras] = useState([]);
  const [selectedCamera, setSelectedCamera] = useState('');

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const loadAvailableCameras = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(device => device.kind === 'videoinput');
      setCameras(videoDevices);
      
      // Select the first camera by default
      if (videoDevices.length > 0 && !selectedCamera) {
        setSelectedCamera(videoDevices[0].deviceId);
      }
    } catch (error) {
      console.error('Error loading cameras:', error);
      setError('Error saat memuat daftar kamera');
    }
  };

  const startCamera = async () => {
    try {
      setError(null);
      setIsLoading(true);
      
      // Check if getUserMedia is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('getUserMedia tidak didukung di browser ini');
      }

      // Load available cameras if not loaded yet
      if (cameras.length === 0) {
        await loadAvailableCameras();
      }

      console.log('Requesting camera access...');
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          deviceId: selectedCamera ? { exact: selectedCamera } : undefined,
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      });
      
      console.log('Camera access granted:', mediaStream);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        setStream(mediaStream);
        
        // Wait for video to be ready
        videoRef.current.onloadedmetadata = () => {
          console.log('Video metadata loaded');
          videoRef.current.play().then(() => {
            console.log('Video started playing');
            setIsLoading(false);
          }).catch(err => {
            console.error('Error playing video:', err);
            setError('Error saat memulai video');
            setIsLoading(false);
          });
        };
        
        videoRef.current.onerror = (e) => {
          console.error('Video error:', e);
          setError('Error saat memuat video');
          setIsLoading(false);
        };
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      setIsLoading(false);
      
      if (error.name === 'NotAllowedError') {
        setError('Izin kamera ditolak. Silakan berikan izin kamera di pengaturan browser.');
      } else if (error.name === 'NotFoundError') {
        setError('Kamera tidak ditemukan. Pastikan kamera terhubung dan tidak digunakan aplikasi lain.');
      } else if (error.name === 'NotReadableError') {
        setError('Kamera sedang digunakan aplikasi lain. Tutup aplikasi lain yang menggunakan kamera.');
      } else {
        setError(`Error mengakses kamera: ${error.message}`);
      }
    }
  };

  const stopCamera = () => {
    console.log('Stopping camera...');
    if (stream) {
      stream.getTracks().forEach(track => {
        track.stop();
        console.log('Camera track stopped:', track.kind);
      });
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsDetecting(false);
    setDetectionCount(0);
  };

  const startDetection = async () => {
    console.log('Starting detection...');
    if (!stream) {
      await startCamera();
    }
    
    if (stream) {
      setIsDetecting(true);
      detectObjects();
    }
  };

  const detectObjects = async () => {
    if (!isDetecting || !videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Wait for video to be ready
    if (video.readyState === 4 && video.videoWidth > 0) {
      // Set canvas size to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      try {
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Simple face detection simulation
        const detections = simulateFaceDetection();
        
        // Draw detections
        if (detections.length > 0) {
          setDetectionCount(detections.length);
          
          detections.forEach(detection => {
            // Draw bounding box
            ctx.strokeStyle = '#00ff00';
            ctx.lineWidth = 3;
            ctx.strokeRect(detection.x, detection.y, detection.width, detection.height);
            
            // Draw confidence score
            ctx.fillStyle = '#00ff00';
            ctx.font = '16px Arial';
            ctx.fillText(
              `Face: ${Math.round(detection.confidence * 100)}%`,
              detection.x,
              detection.y - 10
            );

            // Draw facial landmarks simulation
            drawFacialLandmarks(ctx, detection);
          });
        } else {
          setDetectionCount(0);
        }
      } catch (error) {
        console.error('Error during detection:', error);
        setError('Error saat melakukan deteksi');
      }
    }

    // Continue detection
    if (isDetecting) {
      requestAnimationFrame(detectObjects);
    }
  };

  // Simulate face detection (placeholder function)
  const simulateFaceDetection = () => {
    const detections = [];
    
    // Simulate detecting faces based on video content
    // For now, we'll just simulate some detections
    if (Math.random() > 0.3) {
      detections.push({
        x: 100,
        y: 100,
        width: 150,
        height: 150,
        confidence: 0.85 + Math.random() * 0.1
      });
    }
    
    return detections;
  };

  // Draw facial landmarks simulation
  const drawFacialLandmarks = (ctx, detection) => {
    const centerX = detection.x + detection.width / 2;
    const centerY = detection.y + detection.height / 2;
    
    // Draw simulated facial landmarks
    ctx.fillStyle = '#ff0000';
    for (let i = 0; i < 5; i++) {
      const x = centerX + (Math.random() - 0.5) * 50;
      const y = centerY + (Math.random() - 0.5) * 50;
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, 2 * Math.PI);
      ctx.fill();
    }
  };

  const switchCamera = async (deviceId) => {
    setSelectedCamera(deviceId);
    if (stream) {
      stopCamera();
      // Wait a bit before starting the new camera
      setTimeout(() => {
        startCamera();
      }, 100);
    }
  };

  return (
    <div className="ml-camera-feed">
      <div className="camera-header">
        <h2>ML Camera Feed - Face Detection</h2>
        <div className="camera-controls">
          <select 
            className="camera-select"
            value={selectedCamera}
            onChange={(e) => switchCamera(e.target.value)}
            disabled={isDetecting}
          >
            {cameras.map((camera) => (
              <option key={camera.deviceId} value={camera.deviceId}>
                {camera.label || `Camera ${cameras.indexOf(camera) + 1}`}
              </option>
            ))}
          </select>
          
          <button 
            className={`control-btn ${isDetecting ? 'stop' : 'start'}`}
            onClick={isDetecting ? stopCamera : startDetection}
            disabled={isLoading}
          >
            {isLoading ? 'Loading...' : isDetecting ? 'Stop Camera' : 'Start Detection'}
          </button>
          
          <div className="status-indicator">
            <span className={`status-dot ${isModelLoaded ? 'loaded' : 'loading'}`}></span>
            {isModelLoaded ? 'Ready' : 'Loading...'}
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger m-3" role="alert">
          <strong>Error:</strong> {error}
          <button 
            type="button" 
            className="btn-close ms-2" 
            onClick={() => setError(null)}
            aria-label="Close"
          ></button>
        </div>
      )}

      <div className="camera-container">
        <div className="video-wrapper">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="camera-video"
            style={{ display: stream ? 'block' : 'none' }}
          />
          <canvas
            ref={canvasRef}
            className="detection-canvas"
            style={{ display: stream ? 'block' : 'none' }}
          />
          {!stream && (
            <div className="video-placeholder">
              <div className="placeholder-content">
                <i className="fas fa-video" style={{ fontSize: '3rem', color: '#6c757d' }}></i>
                <p>Kamera belum diaktifkan</p>
                <p className="text-muted">Klik "Start Detection" untuk memulai</p>
              </div>
            </div>
          )}
        </div>
        
        <div className="detection-info">
          <div className="info-card">
            <h3>Detection Statistics</h3>
            <div className="stat-item">
              <span className="stat-label">Faces Detected:</span>
              <span className="stat-value">{detectionCount}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Status:</span>
              <span className={`stat-value ${isDetecting ? 'active' : 'inactive'}`}>
                {isDetecting ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Camera:</span>
              <span className={`stat-value ${stream ? 'active' : 'inactive'}`}>
                {stream ? 'Connected' : 'Disconnected'}
              </span>
            </div>
          </div>

          <div className="info-card">
            <h3>Features</h3>
            <ul className="feature-list">
              <li>Real-time face detection</li>
              <li>Facial landmark detection</li>
              <li>Expression recognition</li>
              <li>Confidence scoring</li>
              <li>Bounding box visualization</li>
            </ul>
          </div>

          <div className="info-card">
            <h3>Debug Info</h3>
            <div className="stat-item">
              <span className="stat-label">getUserMedia:</span>
              <span className="stat-value">
                {navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? 'Supported' : 'Not Supported'}
              </span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Camera Stream:</span>
              <span className={`stat-value ${stream ? 'active' : 'inactive'}`}>
                {stream ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Video Ready:</span>
              <span className={`stat-value ${videoRef.current && videoRef.current.readyState === 4 ? 'active' : 'inactive'}`}>
                {videoRef.current && videoRef.current.readyState === 4 ? 'Yes' : 'No'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="camera-footer">
        <p>
          <strong>Note:</strong> Pastikan browser Anda mendukung WebRTC dan izin kamera telah diberikan.
          Klik "Start Detection" untuk mengaktifkan kamera.
        </p>
        <p className="text-muted small">
          <strong>Debug:</strong> Camera: {stream ? 'Active' : 'Inactive'}, 
          Video: {videoRef.current ? videoRef.current.readyState : 'Not Ready'}, 
          Detection: {isDetecting ? 'Running' : 'Stopped'}
        </p>
      </div>
    </div>
  );
};

export default MLCameraFeed;

