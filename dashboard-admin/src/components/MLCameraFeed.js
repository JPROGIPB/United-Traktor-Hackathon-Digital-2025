import React, { useRef, useEffect, useState } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as faceapi from 'face-api.js';
import './MLComponents.css';

const MLCameraFeed = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionCount, setDetectionCount] = useState(0);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [stream, setStream] = useState(null);

  useEffect(() => {
    loadModels();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const loadModels = async () => {
    try {
      // Load face-api.js models
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
        faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
        faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
        faceapi.nets.faceExpressionNet.loadFromUri('/models')
      ]);
      setIsModelLoaded(true);
      console.log('Models loaded successfully');
    } catch (error) {
      console.error('Error loading models:', error);
    }
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: 640,
          height: 480,
          facingMode: 'user'
        }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        setStream(mediaStream);
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsDetecting(false);
  };

  const startDetection = () => {
    if (!isModelLoaded) {
      alert('Models belum dimuat. Silakan tunggu sebentar.');
      return;
    }
    
    if (!stream) {
      startCamera();
    }
    
    setIsDetecting(true);
    detectFaces();
  };

  const detectFaces = async () => {
    if (!isDetecting || !videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Wait for video to be ready
    if (video.readyState === 4) {
      // Set canvas size to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Detect faces
      const detections = await faceapi.detectAllFaces(
        video,
        new faceapi.TinyFaceDetectorOptions()
      ).withFaceLandmarks().withFaceExpressions();

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw detections
      if (detections.length > 0) {
        setDetectionCount(detections.length);
        
        detections.forEach(detection => {
          const box = detection.detection.box;
          
          // Draw bounding box
          ctx.strokeStyle = '#00ff00';
          ctx.lineWidth = 2;
          ctx.strokeRect(box.x, box.y, box.width, box.height);
          
          // Draw confidence score
          ctx.fillStyle = '#00ff00';
          ctx.font = '16px Arial';
          ctx.fillText(
            `Confidence: ${Math.round(detection.detection.score * 100)}%`,
            box.x,
            box.y - 10
          );

          // Draw facial landmarks
          const landmarks = detection.landmarks;
          landmarks.positions.forEach(point => {
            ctx.fillStyle = '#ff0000';
            ctx.beginPath();
            ctx.arc(point.x, point.y, 2, 0, 2 * Math.PI);
            ctx.fill();
          });

          // Draw expression
          const expressions = detection.expressions;
          const dominantExpression = Object.keys(expressions).reduce((a, b) => 
            expressions[a] > expressions[b] ? a : b
          );
          
          ctx.fillStyle = '#ffffff';
          ctx.font = '14px Arial';
          ctx.fillText(
            dominantExpression,
            box.x,
            box.y + box.height + 20
          );
        });
      } else {
        setDetectionCount(0);
      }
    }

    // Continue detection
    if (isDetecting) {
      requestAnimationFrame(detectFaces);
    }
  };

  return (
    <div className="ml-camera-feed">
      <div className="camera-header">
        <h2>ML Camera Feed - Face Detection</h2>
        <div className="camera-controls">
          <button 
            className={`control-btn ${isDetecting ? 'stop' : 'start'}`}
            onClick={isDetecting ? stopCamera : startDetection}
            disabled={!isModelLoaded}
          >
            {isDetecting ? 'Stop Camera' : 'Start Detection'}
          </button>
          <div className="status-indicator">
            <span className={`status-dot ${isModelLoaded ? 'loaded' : 'loading'}`}></span>
            {isModelLoaded ? 'Model Ready' : 'Loading Model...'}
          </div>
        </div>
      </div>

      <div className="camera-container">
        <div className="video-wrapper">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="camera-video"
          />
          <canvas
            ref={canvasRef}
            className="detection-canvas"
          />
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
        </div>
      </div>

      <div className="camera-footer">
        <p>
          <strong>Note:</strong> Pastikan browser Anda mendukung WebRTC dan izin kamera telah diberikan.
          Model TensorFlow.js akan dimuat secara otomatis saat halaman dibuka.
        </p>
      </div>
    </div>
  );
};

export default MLCameraFeed;
