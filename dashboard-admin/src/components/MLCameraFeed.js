import React, { useRef, useState, useEffect } from 'react';
import './MLComponents.css';

const BACKEND_URL = 'http://localhost:5000/api/face-detection';

const MLCameraFeed = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionCount, setDetectionCount] = useState(0);
  const [cameraStatus, setCameraStatus] = useState('inactive');

  const processFrame = async () => {
    if (!isDetecting || !videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Set canvas size
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame
    ctx.drawImage(video, 0, 0);

    try {
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      const response = await fetch(`${BACKEND_URL}/detect_faces`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageData })
      });

      const data = await response.json();
      
      if (data.success && data.faces) {
        // Clear previous drawings
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(video, 0, 0);

        // Draw detection boxes and labels
        data.faces.forEach((face, index) => {
          const { location } = face;
          
          // Draw green box
          ctx.strokeStyle = '#00FF00';
          ctx.lineWidth = 3;
          ctx.strokeRect(
            location.left,
            location.top,
            location.right - location.left,
            location.bottom - location.top
          );

          // Draw label background
          ctx.fillStyle = 'rgba(0, 255, 0, 0.7)';
          ctx.fillRect(
            location.left,
            location.top - 30,
            80,
            30
          );

          // Draw face number
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 16px Arial';
          ctx.fillText(
            `Face ${index + 1}`,
            location.left + 5,
            location.top - 10
          );
        });

        // Update detection count
        setDetectionCount(data.faces.length);
      }
    } catch (error) {
      console.error('Detection error:', error);
    }

    // Continue detection loop
    if (isDetecting) {
      requestAnimationFrame(processFrame);
    }
  };

  const startDetection = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 }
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
    <div className="face-detection-container">
      <div className="detection-header">
        <h2>Face Detection System</h2>
        <div className="status-bar">
          <span className={`status-indicator ${cameraStatus}`}>
            Camera Status: {cameraStatus}
          </span>
          <span className="face-count">
            Faces Detected: {detectionCount}
          </span>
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

