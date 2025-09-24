import React, { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";
import { getEmployees } from "../services/EmployeeService";
import "./CameraFeed.css";

const CameraFeed = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [detectedEmployees, setDetectedEmployees] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [trainStatus, setTrainStatus] = useState("");
  const [personName, setPersonName] = useState("");
  const [showUploadForm, setShowUploadForm] = useState(false);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  // Load models and employee data
  useEffect(() => {
    const loadModels = async () => {
      const MODEL_URL = "/models";
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
      await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
    };
    
    const loadEmployees = async () => {
      try {
        const data = await getEmployees();
        setEmployees(data);
      } catch (error) {
        console.error("Error loading employees:", error);
      }
    };

    loadModels();
    loadEmployees();
  }, []);

  // Start video
  const startVideo = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setIsCameraOn(true);
        setIsLoading(false);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
    }
  };

  // Stop video
  const stopVideo = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOn(false);
    setIsStreaming(false);
    setDetectedEmployees([]);

    // Clear canvas
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  // Start streaming with backend recognition
  const startStreaming = async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/stream/start");
      const result = await response.json();
      
      if (!response.ok) throw new Error(result.detail || "Failed to start stream");
      
      setIsStreaming(true);
      
      // Start polling for recognition results
      pollRecognitionResults();
    } catch (err) {
      console.error("Error starting stream:", err);
    }
  };

  // Stop streaming
  const stopStreaming = async () => {
    try {
      await fetch("http://127.0.0.1:8000/api/stream/stop");
      setIsStreaming(false);
      setDetectedEmployees([]);
    } catch (err) {
      console.error("Error stopping stream:", err);
    }
  };

  // Poll for recognition results
  const pollRecognitionResults = () => {
    const pollInterval = setInterval(async () => {
      if (!isStreaming) {
        clearInterval(pollInterval);
        return;
      }

      try {
        const response = await fetch("http://127.0.0.1:8000/api/recognition/results");
        const data = await response.json();
        
        if (data.results && data.results.length > 0) {
          const recognizedEmployees = data.results.map(result => {
            // Find employee data from our list
            const employee = employees.find(emp => 
              emp.name.toLowerCase() === result.name.toLowerCase()
            );
            return {
              ...result,
              employee: employee || { name: result.name, employee_id: 'Unknown' }
            };
          });
          setDetectedEmployees(recognizedEmployees);
        }
      } catch (error) {
        console.error("Error polling recognition results:", error);
      }
    }, 1000); // Poll every second
  };

  // Face detection with face-api.js (fallback)
  useEffect(() => {
    let interval;
    if (isCameraOn && !isStreaming) {
      interval = setInterval(async () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (!video || !canvas) return;
        if (video.readyState !== 4) return;
        if (video.videoWidth === 0 || video.videoHeight === 0) return;

        const detections = await faceapi.detectAllFaces(
          video,
          new faceapi.TinyFaceDetectorOptions({
            inputSize: 416,
            scoreThreshold: 0.5,
          })
        );

        const displaySize = {
          width: video.videoWidth,
          height: video.videoHeight,
        };

        canvas.width = displaySize.width;
        canvas.height = displaySize.height;
        faceapi.matchDimensions(canvas, displaySize);

        const resizedDetections = faceapi.resizeResults(detections, displaySize);

        const context = canvas.getContext("2d");
        context.clearRect(0, 0, canvas.width, canvas.height);

        // Draw detection boxes
        resizedDetections.forEach((det) => {
          const { x, y, width, height } = det.box;
          context.strokeStyle = "lime";
          context.lineWidth = 3;
          context.strokeRect(x, y, width, height);
          
          // Add label
          context.fillStyle = "lime";
          context.font = "16px Arial";
          context.fillText("Face Detected", x, y - 10);
        });
      }, 100);
    }

    return () => clearInterval(interval);
  }, [isCameraOn, isStreaming]);

  // Handle training upload
  const handleTrain = async (e) => {
    e.preventDefault();
    setTrainStatus("⏳ Uploading and training...");

    if (!fileInputRef.current.files.length) {
      setTrainStatus("❌ Please select a file first");
      return;
    }

    const formData = new FormData();
    formData.append("file", fileInputRef.current.files[0]);
    formData.append("name", personName);

    try {
      // Try incremental training first (faster)
      let res = await fetch("http://127.0.0.1:8000/api/train/incremental", {
        method: "POST",
        body: formData,
      });

      // If incremental fails (no existing model), try full training
      if (!res.ok) {
        const errorData = await res.json();
        if (errorData.detail && errorData.detail.includes("No existing model found")) {
          setTrainStatus("⏳ No existing model found, training initial model...");
          res = await fetch("http://127.0.0.1:8000/api/train/", {
            method: "POST",
            body: formData,
          });
        } else {
          throw new Error(errorData.detail || "Failed to train model");
        }
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to train model");

      const trainingType = data.training_type || "unknown";
      setTrainStatus(`✅ ${trainingType} training completed: ${data.name || personName} successfully added`);
      setPersonName("");
      fileInputRef.current.value = null;
      
      // Refresh employee list after training
      const updatedEmployees = await getEmployees();
      setEmployees(updatedEmployees);
    } catch (err) {
      setTrainStatus("❌ Error: " + err.message);
    }
  };

  // Handle full retrain
  const handleFullRetrain = async () => {
    setTrainStatus("⏳ Full retraining model from all dataset...");
    
    try {
      const res = await fetch("http://127.0.0.1:8000/api/train/full-retrain", {
        method: "POST",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to retrain model");

      setTrainStatus("✅ Full retraining completed successfully");
      
      // Refresh employee list after training
      const updatedEmployees = await getEmployees();
      setEmployees(updatedEmployees);
    } catch (err) {
      setTrainStatus("❌ Error: " + err.message);
    }
  };

  return (
    <div className="camera-feed-container">
      <div className="camera-section">
        <h2 className="mb-4">Live Camera Feed</h2>
        
        {isLoading && !isCameraOn && <p>Memuat kamera...</p>}

        <div className="camera-box">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            onLoadedMetadata={() => {
              if (videoRef.current && canvasRef.current) {
                canvasRef.current.width = videoRef.current.videoWidth;
                canvasRef.current.height = videoRef.current.videoHeight;
              }
            }}
            className="camera-video"
          />
          <canvas
            ref={canvasRef}
            className="camera-canvas"
          />
          
          {isStreaming && (
            <div className="overlay-message">
              🔴 Live Recognition Active
            </div>
          )}
        </div>

        <div className="controls">
          {!isCameraOn ? (
            <button className="btn-on" onClick={startVideo}>
              📹 Start Camera
            </button>
          ) : (
            <>
              {!isStreaming ? (
                <button className="btn-on" onClick={startStreaming}>
                  🔴 Start Recognition
                </button>
              ) : (
                <button className="btn-off" onClick={stopStreaming}>
                  ⏹️ Stop Recognition
                </button>
              )}
              <button className="btn-off" onClick={stopVideo}>
                ⚪ Stop Camera
              </button>
            </>
          )}
        </div>

        {/* Upload & Train Section */}
        <div className="upload-section">
          <div className="upload-header">
            <h3>Upload & Train Model</h3>
            <button 
              className={`toggle-btn ${showUploadForm ? 'active' : ''}`}
              onClick={() => setShowUploadForm(!showUploadForm)}
            >
              {showUploadForm ? 'Hide Upload' : 'Show Upload'}
            </button>
          </div>
          
          {showUploadForm && (
            <div className="upload-form">
              <form onSubmit={handleTrain}>
                <div className="form-group">
                  <label htmlFor="personName">Employee Name:</label>
                  <input
                    type="text"
                    id="personName"
                    value={personName}
                    onChange={(e) => setPersonName(e.target.value)}
                    placeholder="Enter employee name"
                    required
                    className="form-input"
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="faceImage">Face Image:</label>
                  <input
                    type="file"
                    id="faceImage"
                    ref={fileInputRef}
                    accept="image/*"
                    required
                    className="form-input"
                  />
                </div>
                
                <button type="submit" className="train-btn">
                  🚀 Upload & Train
                </button>
                
                <button 
                  type="button" 
                  className="retrain-btn"
                  onClick={handleFullRetrain}
                  style={{ marginTop: '10px' }}
                >
                  🔄 Full Retrain Model
                </button>
              </form>
              
              {trainStatus && (
                <div className={`status-message ${trainStatus.includes('✅') ? 'success' : trainStatus.includes('❌') ? 'error' : 'info'}`}>
                  {trainStatus}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="detection-section">
        <h3>Detected Employees</h3>
        <div className="detection-table-container">
          <table className="detection-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Employee ID</th>
                <th>Email</th>
                <th>Department</th>
                <th>Role</th>
                <th>Phone</th>
                <th>Confidence</th>
                <th>Status</th>
                <th>Last Seen</th>
              </tr>
            </thead>
            <tbody>
              {detectedEmployees.length > 0 ? (
                detectedEmployees.map((detection, index) => (
                  <tr key={index} className="detected-row">
                    <td>{detection.employee.name || detection.name}</td>
                    <td>{detection.employee.employee_id || 'N/A'}</td>
                    <td>{detection.employee.email || 'N/A'}</td>
                    <td>{detection.employee.department || 'N/A'}</td>
                    <td>{detection.employee.role || 'N/A'}</td>
                    <td>{detection.employee.phone || 'N/A'}</td>
                    <td>
                      <span className={`confidence ${detection.confidence > 0.8 ? 'high' : detection.confidence > 0.6 ? 'medium' : 'low'}`}>
                        {(detection.confidence * 100).toFixed(1)}%
                      </span>
                    </td>
                    <td>
                      <span className={`status ${detection.employee.access_level || 'authorized'}`}>
                        {detection.employee.access_level || 'authorized'}
                      </span>
                    </td>
                    <td>{new Date().toLocaleTimeString()}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="no-data">
                    {isStreaming ? 'No employees detected' : 'Start recognition to see detected employees'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="employee-summary">
          <div className="summary-card">
            <h4>Total Employees</h4>
            <span className="summary-number">{employees.length}</span>
          </div>
          <div className="summary-card">
            <h4>Currently Detected</h4>
            <span className="summary-number">{detectedEmployees.length}</span>
          </div>
          <div className="summary-card">
            <h4>Recognition Status</h4>
            <span className={`summary-status ${isStreaming ? 'active' : 'inactive'}`}>
              {isStreaming ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CameraFeed;