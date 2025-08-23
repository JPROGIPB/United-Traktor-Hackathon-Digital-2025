// ML Service for Camera Feed Integration
class MLService {
  constructor() {
    this.baseURL = process.env.REACT_APP_ML_API_URL || 'http://localhost:5000/api/ml';
    this.apiKey = process.env.REACT_APP_ML_API_KEY;
    this.useMockData = true; // Set to true to always use mock data
  }

  // Headers for API requests
  getHeaders() {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.apiKey}`,
      'X-API-Version': '1.0'
    };
  }

  // Object Detection using YOLO
  async detectObjects(imageData, confidence = 0.5) {
    if (this.useMockData) {
      return this.getMockObjectDetections();
    }

    try {
      const response = await fetch(`${this.baseURL}/detect-objects`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          image: imageData,
          confidence_threshold: confidence,
          model: 'yolo_v8'
        })
      });

      if (!response.ok) {
        throw new Error(`ML API Error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response format - expected JSON');
      }

      const result = await response.json();
      return result.detections || [];
    } catch (error) {
      console.error('Object Detection Error:', error);
      // Fallback to mock data
      return this.getMockObjectDetections();
    }
  }

  // Face Recognition using FaceNet
  async recognizeFaces(imageData, confidence = 0.8) {
    if (this.useMockData) {
      return this.getMockFaceRecognition();
    }

    try {
      const response = await fetch(`${this.baseURL}/recognize-faces`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          image: imageData,
          confidence_threshold: confidence,
          model: 'facenet',
          database: 'employee_faces'
        })
      });

      if (!response.ok) {
        throw new Error(`ML API Error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response format - expected JSON');
      }

      const result = await response.json();
      return result.faces || [];
    } catch (error) {
      console.error('Face Recognition Error:', error);
      // Fallback to mock data
      return this.getMockFaceRecognition();
    }
  }

  // License Plate Recognition
  async recognizeLicensePlate(imageData) {
    if (this.useMockData) {
      return this.getMockLicensePlateData();
    }

    try {
      const response = await fetch(`${this.baseURL}/recognize-license-plate`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          image: imageData,
          model: 'ocr_license_plate'
        })
      });

      if (!response.ok) {
        throw new Error(`ML API Error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response format - expected JSON');
      }

      const result = await response.json();
      return result.plates || [];
    } catch (error) {
      console.error('License Plate Recognition Error:', error);
      return this.getMockLicensePlateData();
    }
  }

  // Behavior Analysis
  async analyzeBehavior(videoData, duration = 30) {
    if (this.useMockData) {
      return this.getMockBehaviorAnalysis();
    }

    try {
      const response = await fetch(`${this.baseURL}/analyze-behavior`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          video: videoData,
          duration: duration,
          analysis_type: ['crowd_density', 'movement_pattern', 'suspicious_activity']
        })
      });

      if (!response.ok) {
        throw new Error(`ML API Error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response format - expected JSON');
      }

      const result = await response.json();
      return result.analysis || {};
    } catch (error) {
      console.error('Behavior Analysis Error:', error);
      return this.getMockBehaviorAnalysis();
    }
  }

  // Intrusion Detection
  async detectIntrusion(imageData, zoneConfig) {
    if (this.useMockData) {
      return this.getMockIntrusionData();
    }

    try {
      const response = await fetch(`${this.baseURL}/detect-intrusion`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          image: imageData,
          zones: zoneConfig,
          sensitivity: 'high'
        })
      });

      if (!response.ok) {
        throw new Error(`ML API Error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response format - expected JSON');
      }

      const result = await response.json();
      return result.intrusions || [];
    } catch (error) {
      console.error('Intrusion Detection Error:', error);
      return this.getMockIntrusionData();
    }
  }

  // Crowd Analysis
  async analyzeCrowd(imageData) {
    if (this.useMockData) {
      return this.getMockCrowdAnalysis();
    }

    try {
      const response = await fetch(`${this.baseURL}/analyze-crowd`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          image: imageData,
          analysis: ['count', 'density', 'social_distancing']
        })
      });

      if (!response.ok) {
        throw new Error(`ML API Error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response format - expected JSON');
      }

      const result = await response.json();
      return result.crowd_data || {};
    } catch (error) {
      console.error('Crowd Analysis Error:', error);
      return this.getMockCrowdAnalysis();
    }
  }

  // Vehicle Detection and Classification
  async detectVehicles(imageData) {
    if (this.useMockData) {
      return this.getMockVehicleDetections();
    }

    try {
      const response = await fetch(`${this.baseURL}/detect-vehicles`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          image: imageData,
          detection_type: ['car', 'truck', 'motorcycle', 'bus']
        })
      });

      if (!response.ok) {
        throw new Error(`ML API Error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response format - expected JSON');
      }

      const result = await response.json();
      return result.vehicles || [];
    } catch (error) {
      console.error('Vehicle Detection Error:', error);
      return this.getMockVehicleDetections();
    }
  }

  // Access Control Verification
  async verifyAccess(faceData, accessLevel) {
    if (this.useMockData) {
      return this.getMockAccessVerification();
    }

    try {
      const response = await fetch(`${this.baseURL}/verify-access`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          face_data: faceData,
          access_level: accessLevel,
          location: 'main_entrance'
        })
      });

      if (!response.ok) {
        throw new Error(`ML API Error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response format - expected JSON');
      }

      const result = await response.json();
      return result.access_granted || false;
    } catch (error) {
      console.error('Access Verification Error:', error);
      return this.getMockAccessVerification();
    }
  }

  // Get ML Model Status
  async getModelStatus() {
    if (this.useMockData) {
      return this.getMockModelStatus();
    }

    try {
      const response = await fetch(`${this.baseURL}/model-status`, {
        method: 'GET',
        headers: this.getHeaders()
      });

      if (!response.ok) {
        throw new Error(`ML API Error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response format - expected JSON');
      }

      const result = await response.json();
      return result.models || {};
    } catch (error) {
      console.error('Model Status Error:', error);
      // Return mock data instead of throwing error
      return this.getMockModelStatus();
    }
  }

  // Update ML Model
  async updateModel(modelName, modelData) {
    if (this.useMockData) {
      return true; // Mock success
    }

    try {
      const response = await fetch(`${this.baseURL}/update-model`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify({
          model_name: modelName,
          model_data: modelData
        })
      });

      if (!response.ok) {
        throw new Error(`ML API Error: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Invalid response format - expected JSON');
      }

      const result = await response.json();
      return result.success || false;
    } catch (error) {
      console.error('Model Update Error:', error);
      return false;
    }
  }

  // Mock Data Methods (Fallback)
  getMockObjectDetections() {
    return [
      {
        type: 'person',
        confidence: 0.95,
        bbox: [100, 150, 200, 400],
        label: 'Person',
        class_id: 0
      },
      {
        type: 'car',
        confidence: 0.87,
        bbox: [300, 200, 150, 100],
        label: 'Vehicle',
        class_id: 2
      },
      {
        type: 'backpack',
        confidence: 0.73,
        bbox: [120, 300, 80, 120],
        label: 'Backpack',
        class_id: 24
      }
    ];
  }

  getMockFaceRecognition() {
    return [
      {
        id: 'JD001',
        name: 'John Doe',
        confidence: 0.92,
        bbox: [120, 160, 80, 80],
        accessLevel: 'authorized',
        department: 'IT',
        employee_id: 'EMP001'
      },
      {
        id: 'JS002',
        name: 'Jane Smith',
        confidence: 0.88,
        bbox: [250, 180, 75, 75],
        accessLevel: 'authorized',
        department: 'HR',
        employee_id: 'EMP002'
      }
    ];
  }

  getMockLicensePlateData() {
    return [
      {
        plate: 'B 1234 ABC',
        confidence: 0.94,
        bbox: [400, 250, 120, 40],
        vehicle_type: 'sedan',
        color: 'white'
      }
    ];
  }

  getMockBehaviorAnalysis() {
    return {
      crowd_density: Math.random() * 100,
      movement_pattern: 'normal',
      suspicious_activity: false,
      alert_level: 'low',
      people_count: Math.floor(Math.random() * 20) + 1,
      social_distancing_violations: 0
    };
  }

  getMockIntrusionData() {
    return [
      {
        zone: 'restricted_area_1',
        confidence: 0.89,
        timestamp: new Date().toISOString(),
        severity: 'high'
      }
    ];
  }

  getMockCrowdAnalysis() {
    return {
      count: Math.floor(Math.random() * 50) + 1,
      density: Math.random() * 100,
      social_distancing_score: Math.random() * 100,
      mask_compliance: Math.random() * 100
    };
  }

  getMockVehicleDetections() {
    return [
      {
        type: 'car',
        confidence: 0.91,
        bbox: [300, 200, 150, 100],
        color: 'white',
        make: 'Toyota',
        model: 'Camry'
      }
    ];
  }

  getMockAccessVerification() {
    return {
      access_granted: Math.random() > 0.3,
      confidence: Math.random() * 0.3 + 0.7,
      reason: 'Face recognized'
    };
  }

  getMockModelStatus() {
    return {
      yolo_v8: { status: 'active', accuracy: 0.94, last_updated: '2024-01-15' },
      facenet: { status: 'active', accuracy: 0.92, last_updated: '2024-01-15' },
      ocr_license_plate: { status: 'active', accuracy: 0.89, last_updated: '2024-01-15' }
    };
  }

  // Utility Methods
  imageToBase64(imageElement) {
    const canvas = document.createElement('canvas');
    canvas.width = imageElement.videoWidth || imageElement.width;
    canvas.height = imageElement.videoHeight || imageElement.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(imageElement, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.8);
  }

  videoToBase64(videoElement) {
    const canvas = document.createElement('canvas');
    canvas.width = videoElement.videoWidth;
    canvas.height = videoElement.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoElement, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.8);
  }

  // Real-time Processing
  async processRealTime(videoElement, callback) {
    if (!videoElement) return;

    const processFrame = async () => {
      try {
        const imageData = this.videoToBase64(videoElement);
        
        // Process multiple ML tasks in parallel
        const [objects, faces, behavior] = await Promise.all([
          this.detectObjects(imageData),
          this.recognizeFaces(imageData),
          this.analyzeBehavior(imageData)
        ]);

        callback({
          objects,
          faces,
          behavior,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error('Real-time processing error:', error);
      }
    };

    // Process every 1 second
    setInterval(processFrame, 1000);
  }
}

export default new MLService();
