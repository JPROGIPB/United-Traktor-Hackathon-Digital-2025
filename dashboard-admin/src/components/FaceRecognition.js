import React, { useRef, useState, useEffect, useCallback } from 'react';
import faceApiService from '../services/FaceApiService';
import './FaceRecognition.css';

const FaceRecognition = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [cameraStatus, setCameraStatus] = useState('inactive');
  const [recognitionResults, setRecognitionResults] = useState([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState(null);
  const [knownFaces, setKnownFaces] = useState([]);
  const [recognitionThreshold, setRecognitionThreshold] = useState(0.6);
  const [isAddingFace, setIsAddingFace] = useState(false);
  const [newFaceName, setNewFaceName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  // Initialize face-api.js and load known faces
  useEffect(() => {
    const initializeFaceApi = async () => {
      try {
        setError(null);
        await faceApiService.initialize();
        setIsInitialized(true);
        
        // Load known faces from localStorage
        const faces = faceApiService.getKnownFaces();
        setKnownFaces(faces);
        
        console.log('Face Recognition initialized successfully');
      } catch (err) {
        setError('Failed to initialize face-api.js: ' + err.message);
        console.error('Initialization error:', err);
      }
    };

    initializeFaceApi();
  }, []);

  const startRecognition = useCallback(async () => {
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
        setIsRecognizing(true);
        processFrame();
      }
    } catch (err) {
      setError('Camera access denied or not available: ' + err.message);
      setCameraStatus('error');
      console.error('Camera error:', err);
    }
  }, [isInitialized]);

  const processFrame = useCallback(async () => {
    if (!isRecognizing || !videoRef.current || !canvasRef.current || !isInitialized) {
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

      // Recognize faces using face-api.js
      const results = await faceApiService.recognizeFaces(video, recognitionThreshold);
      
      // Clear canvas and redraw video frame
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Draw recognition results
      if (results.length > 0) {
        faceApiService.drawDetections(canvas, results, {
          drawBox: true,
          drawLabels: true,
          drawLandmarks: false,
          drawExpressions: false
        });
        setRecognitionResults(results);
      } else {
        setRecognitionResults([]);
      }

    } catch (err) {
      console.error('Recognition error:', err);
      setError('Recognition error: ' + err.message);
    }

    // Continue processing if still recognizing
    if (isRecognizing) {
      requestAnimationFrame(processFrame);
    }
  }, [isRecognizing, isInitialized, recognitionThreshold]);

  const stopRecognition = useCallback(() => {
    const stream = videoRef.current?.srcObject;
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsRecognizing(false);
    setCameraStatus('inactive');
    setRecognitionResults([]);
  }, []);

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewImage(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const addFaceFromFile = async () => {
    if (!selectedFile || !newFaceName.trim()) {
      setError('Please select an image file and enter a name');
      return;
    }

    try {
      setIsAddingFace(true);
      setError(null);
      
      const result = await faceApiService.addFaceFromFile(newFaceName.trim(), selectedFile);
      
      if (result.success) {
        // Update known faces list
        const faces = faceApiService.getKnownFaces();
        setKnownFaces(faces);
        
        // Reset form
        setNewFaceName('');
        setSelectedFile(null);
        setPreviewImage(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        
        alert(`Face added successfully for ${newFaceName}`);
      }
    } catch (err) {
      setError('Failed to add face: ' + err.message);
    } finally {
      setIsAddingFace(false);
    }
  };

  const addFaceFromCamera = async () => {
    if (!newFaceName.trim()) {
      setError('Please enter a name for the face');
      return;
    }

    if (!videoRef.current || !canvasRef.current) {
      setError('Camera is not active');
      return;
    }

    try {
      setIsAddingFace(true);
      setError(null);
      
      const result = await faceApiService.addFaceToDatabase(newFaceName.trim(), videoRef.current);
      
      if (result.success) {
        // Update known faces list
        const faces = faceApiService.getKnownFaces();
        setKnownFaces(faces);
        
        // Reset form
        setNewFaceName('');
        
        alert(`Face added successfully for ${newFaceName}`);
      }
    } catch (err) {
      setError('Failed to add face: ' + err.message);
    } finally {
      setIsAddingFace(false);
    }
  };

  const removeFace = (name) => {
    if (window.confirm(`Are you sure you want to remove ${name} from the database?`)) {
      faceApiService.removeFaceFromDatabase(name);
      const faces = faceApiService.getKnownFaces();
      setKnownFaces(faces);
    }
  };

  const getStatusColor = () => {
    switch (cameraStatus) {
      case 'active': return '#28a745';
      case 'error': return '#dc3545';
      default: return '#6c757d';
    }
  };

  return (
    <div className="face-recognition-container">
      <div className="recognition-header">
        <h2>Face Recognition dengan face-api.js</h2>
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
            <span>Known Faces: </span>
            <span className="known-count">{knownFaces.length}</span>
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

      <div className="recognition-controls">
        <div className="control-section">
          <h4>Recognition Controls</h4>
          <div className="control-buttons">
            <button
              className={`control-button ${isRecognizing ? 'stop' : 'start'}`}
              onClick={isRecognizing ? stopRecognition : startRecognition}
              disabled={!isInitialized}
            >
              {isRecognizing ? 'Stop Recognition' : 'Start Recognition'}
            </button>
          </div>
          
          <div className="threshold-control">
            <label htmlFor="threshold">
              Recognition Threshold: {recognitionThreshold.toFixed(2)}
            </label>
            <input
              id="threshold"
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={recognitionThreshold}
              onChange={(e) => setRecognitionThreshold(parseFloat(e.target.value))}
              className="threshold-slider"
            />
            <small>Lower values = more strict matching</small>
          </div>
        </div>

        <div className="add-face-section">
          <h4>Add New Face</h4>
          <div className="add-face-form">
            <div className="form-group">
              <input
                type="text"
                placeholder="Enter face name"
                value={newFaceName}
                onChange={(e) => setNewFaceName(e.target.value)}
                className="name-input"
              />
            </div>
            
            <div className="form-group">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="file-input"
              />
              {previewImage && (
                <div className="preview-container">
                  <img src={previewImage} alt="Preview" className="preview-image" />
                </div>
              )}
            </div>
            
            <div className="form-actions">
              <button
                onClick={addFaceFromFile}
                disabled={!selectedFile || !newFaceName.trim() || isAddingFace}
                className="add-button"
              >
                {isAddingFace ? 'Adding...' : 'Add from File'}
              </button>
              <button
                onClick={addFaceFromCamera}
                disabled={!newFaceName.trim() || !isRecognizing || isAddingFace}
                className="add-button"
              >
                {isAddingFace ? 'Adding...' : 'Add from Camera'}
              </button>
            </div>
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
          className="recognition-overlay"
        />
      </div>

      {recognitionResults.length > 0 && (
        <div className="recognition-results">
          <h4>Recognition Results:</h4>
          <div className="results-grid">
            {recognitionResults.map((result, index) => (
              <div key={index} className={`result-item ${result.name === 'Unknown' ? 'unknown' : 'known'}`}>
                <h5>{result.name}</h5>
                <div className="result-details">
                  <p><strong>Confidence:</strong> {Math.round(result.confidence * 100)}%</p>
                  <p><strong>Distance:</strong> {result.distance.toFixed(4)}</p>
                  <p><strong>Detection Score:</strong> {Math.round(result.detection.detection.score * 100)}%</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {knownFaces.length > 0 && (
        <div className="known-faces-section">
          <h4>Known Faces Database</h4>
          <div className="faces-grid">
            {knownFaces.map((name, index) => (
              <div key={index} className="face-item">
                <div className="face-info">
                  <span className="face-name">{name}</span>
                  <button
                    onClick={() => removeFace(name)}
                    className="remove-button"
                    title="Remove face"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="info-panel">
        <h4>Informasi Face Recognition:</h4>
        <ul>
          <li>Menggunakan face-api.js untuk pengenalan wajah real-time</li>
          <li>Dapat menambahkan wajah baru dari file gambar atau kamera</li>
          <li>Threshold dapat disesuaikan untuk akurasi yang lebih baik</li>
          <li>Data wajah disimpan di localStorage browser</li>
          <li>Mendukung pengenalan multiple wajah sekaligus</li>
        </ul>
      </div>
    </div>
  );
};

export default FaceRecognition;
