import * as faceapi from 'face-api.js';

class FaceApiService {
  constructor() {
    this.isInitialized = false;
    this.modelsLoaded = false;
    this.faceDescriptors = new Map(); // Store face descriptors for recognition
    this.modelPaths = [
      'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights',
      'https://justadudewhohacks.github.io/face-api.js/weights',
      '/models'
    ];
    this.currentModelPathIndex = 0;
  }

  get modelPath() {
    return this.modelPaths[this.currentModelPathIndex];
  }

  async initialize() {
    if (this.isInitialized) return;

    let lastError = null;
    
    for (let i = 0; i < this.modelPaths.length; i++) {
      this.currentModelPathIndex = i;
      const currentPath = this.modelPath;
      
      try {
        console.log(`🔄 Trying to load models from: ${currentPath}`);
        
        // Load all required models
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(currentPath),
          faceapi.nets.faceLandmark68Net.loadFromUri(currentPath),
          faceapi.nets.faceRecognitionNet.loadFromUri(currentPath),
          faceapi.nets.faceExpressionNet.loadFromUri(currentPath),
          faceapi.nets.ssdMobilenetv1.loadFromUri(currentPath)
        ]);

        this.modelsLoaded = true;
        this.isInitialized = true;
        console.log(`✅ face-api.js initialized successfully from: ${currentPath}`);
        return;
        
      } catch (error) {
        console.warn(`❌ Failed to load from ${currentPath}:`, error.message);
        lastError = error;
        
        if (i < this.modelPaths.length - 1) {
          console.log(`🔄 Trying next path...`);
        }
      }
    }
    
    console.error('❌ Failed to initialize face-api.js from all paths');
    throw new Error(`Failed to load models from any source. Last error: ${lastError?.message}`);
  }

  async detectFaces(imageElement) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      const detections = await faceapi
        .detectAllFaces(imageElement, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks();

      return detections;
    } catch (error) {
      console.error('Face detection error:', error);
      throw error;
    }
  }

  async detectFacesFromCanvas(canvas) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      const detections = await faceapi
        .detectAllFaces(canvas, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks();

      return detections;
    } catch (error) {
      console.error('Face detection from canvas error:', error);
      throw error;
    }
  }

  async recognizeFaces(imageElement, threshold = 0.6) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      const detections = await this.detectFaces(imageElement);
      const results = [];

      for (const detection of detections) {
        // Compute face descriptor for recognition
        const descriptor = await faceapi.computeFaceDescriptor(imageElement);
        let bestMatch = null;
        let bestDistance = Infinity;

        // Compare with known faces
        for (const [name, knownDescriptor] of this.faceDescriptors) {
          const distance = faceapi.euclideanDistance(descriptor, knownDescriptor);
          if (distance < bestDistance && distance < threshold) {
            bestDistance = distance;
            bestMatch = name;
          }
        }

        results.push({
          detection,
          name: bestMatch || 'Unknown',
          confidence: bestMatch ? 1 - bestDistance : 0,
          distance: bestDistance
        });
      }

      return results;
    } catch (error) {
      console.error('Face recognition error:', error);
      throw error;
    }
  }

  async addFaceToDatabase(name, imageElement) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      const detections = await faceapi
        .detectAllFaces(imageElement, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks();

      if (detections.length === 0) {
        throw new Error('No face detected in the image');
      }

      if (detections.length > 1) {
        throw new Error('Multiple faces detected. Please use an image with only one face.');
      }

      // Compute face descriptor using the detected face
      const descriptor = await faceapi.computeFaceDescriptor(imageElement);
      this.faceDescriptors.set(name, descriptor);
      
      // Save to localStorage for persistence
      this.saveFaceDescriptors();
      
      return {
        success: true,
        message: `Face added for ${name}`,
        descriptor: descriptor
      };
    } catch (error) {
      console.error('Add face to database error:', error);
      throw error;
    }
  }

  async addFaceFromFile(name, file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = async () => {
        try {
          const result = await this.addFaceToDatabase(name, img);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = URL.createObjectURL(file);
    });
  }

  removeFaceFromDatabase(name) {
    this.faceDescriptors.delete(name);
    this.saveFaceDescriptors();
    return {
      success: true,
      message: `Face removed for ${name}`
    };
  }

  getKnownFaces() {
    return Array.from(this.faceDescriptors.keys());
  }

  saveFaceDescriptors() {
    try {
      const descriptorsArray = Array.from(this.faceDescriptors.entries());
      localStorage.setItem('faceDescriptors', JSON.stringify(descriptorsArray));
    } catch (error) {
      console.error('Failed to save face descriptors:', error);
    }
  }

  loadFaceDescriptors() {
    try {
      const saved = localStorage.getItem('faceDescriptors');
      if (saved) {
        const descriptorsArray = JSON.parse(saved);
        this.faceDescriptors = new Map(descriptorsArray);
        console.log(`Loaded ${this.faceDescriptors.size} face descriptors`);
      }
    } catch (error) {
      console.error('Failed to load face descriptors:', error);
    }
  }

  async getFaceExpressions(imageElement) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      const detections = await faceapi
        .detectAllFaces(imageElement, new faceapi.TinyFaceDetectorOptions())
        .withFaceExpressions();

      return detections.map(detection => ({
        box: detection.detection.box,
        expressions: detection.expressions
      }));
    } catch (error) {
      console.error('Face expression detection error:', error);
      throw error;
    }
  }

  async getFaceLandmarks(imageElement) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      const detections = await faceapi
        .detectAllFaces(imageElement, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks();

      return detections.map(detection => ({
        box: detection.detection.box,
        landmarks: detection.landmarks
      }));
    } catch (error) {
      console.error('Face landmarks detection error:', error);
      throw error;
    }
  }

  // Utility method to draw detection results on canvas
  drawDetections(canvas, detections, options = {}) {
    const ctx = canvas.getContext('2d');
    const {
      drawBox = true,
      drawLandmarks = false,
      drawExpressions = false,
      drawLabels = true
    } = options;

    detections.forEach(({ detection, name, confidence, expressions, landmarks }) => {
      const { x, y, width, height } = detection.box;

      if (drawBox) {
        ctx.strokeStyle = name === 'Unknown' ? '#FF0000' : '#00FF00';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, width, height);
      }

      if (drawLabels && name) {
        ctx.fillStyle = name === 'Unknown' ? '#FF0000CC' : '#00FF00CC';
        ctx.fillRect(x, y - 30, width, 25);
        
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px Arial';
        const label = confidence ? `${name} (${Math.round(confidence * 100)}%)` : name;
        ctx.fillText(label, x + 5, y - 10);
      }

      if (drawLandmarks && landmarks) {
        ctx.fillStyle = '#00FF00';
        landmarks.positions.forEach(point => {
          ctx.beginPath();
          ctx.arc(point.x, point.y, 2, 0, 2 * Math.PI);
          ctx.fill();
        });
      }

      if (drawExpressions && expressions) {
        const dominantExpression = Object.keys(expressions).reduce((a, b) => 
          expressions[a] > expressions[b] ? a : b
        );
        
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '12px Arial';
        ctx.fillText(
          `${dominantExpression}: ${Math.round(expressions[dominantExpression] * 100)}%`,
          x, y + height + 20
        );
      }
    });
  }
}

// Create singleton instance
const faceApiService = new FaceApiService();

// Load saved descriptors on initialization
faceApiService.loadFaceDescriptors();

export default faceApiService;
