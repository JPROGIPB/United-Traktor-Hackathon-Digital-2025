import React, { useRef, useState, useEffect } from 'react';
import './MLComponents.css';

const BACKEND_URL = 'http://localhost:8000/src/routes/face_recognition';

const MLCameraFeed = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionCount, setDetectionCount] = useState(0);
  const [cameraStatus, setCameraStatus] = useState('inactive');

  const startDetection = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });

      videoRef.current.srcObject = stream;
      setCameraStatus('active');
      setIsDetecting(true);
      processFrame();
    } catch (error) {
      console.error('Camera error:', error);
      setCameraStatus('error');
    }
  };

  const processFrame = async () => {
    if (!isDetecting || !videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    try {
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      const response = await fetch(BACKEND_URL + '/detect-faces', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ image: imageData })
      });

      const data = await response.json();
      
      if (data.success && data.faces) {
        // Clear previous drawings
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(video, 0, 0);

        // Draw face detections
        data.faces.forEach(face => {
          const { location, name, confidence } = face;
          
          // Choose color based on if face is known
          const color = name === 'Unknown' ? '#FF0000' : '#00FF00';
          
          // Draw face box
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.strokeRect(
            location.left,
            location.top,
            location.right - location.left,
            location.bottom - location.top
          );

          // Draw name label background
          ctx.fillStyle = `${color}CC`; // Semi-transparent
          ctx.fillRect(
            location.left,
            location.top - 35,
            location.right - location.left,
            30
          );

          // Draw name and confidence
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 16px Arial';
          ctx.fillText(
            `${name} (${Math.round(confidence * 100)}%)`,
            location.left + 5,
            location.top - 10
          );
        });

        setDetectionCount(data.faces.length);
      }
    } catch (error) {
      console.error('Face detection error:', error);
    }

    if (isDetecting) {
      requestAnimationFrame(processFrame);
    }
  };

  const stopDetection = () => {
    const stream = videoRef.current?.srcObject;
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    videoRef.current.srcObject = null;
    setIsDetecting(false);
    setCameraStatus('inactive');
    setDetectionCount(0);
  };

  return (
    <div className="ml-camera-container">
      <div className="camera-header">
        <h2>Face Detection System</h2>
        <div className="status-panel">
          <div className="status-item">
            <span>Status: </span>
            <span className={`status-badge ${cameraStatus}`}>
              {cameraStatus.toUpperCase()}
            </span>
          </div>
          <div className="status-item">
            <span>Faces Detected: </span>
            <span className="detection-count">{detectionCount}</span>
          </div>
        </div>
      </div>

      <div className="camera-controls">
        <button
          className={`control-button ${isDetecting ? 'stop' : 'start'}`}
          onClick={isDetecting ? stopDetection : startDetection}
        >
          {isDetecting ? 'Stop Detection' : 'Start Detection'}
        </button>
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
    </div>
  );
};

export default MLCameraFeed;

