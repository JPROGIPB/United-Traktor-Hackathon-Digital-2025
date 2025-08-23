# Machine Learning Integration dengan Camera Feed

## 🧠 Overview

Sistem camera monitoring ini telah diintegrasikan dengan machine learning untuk memberikan kemampuan AI yang canggih dalam deteksi objek, pengenalan wajah, dan analisis perilaku.

## 🚀 Fitur ML yang Tersedia

### 1. **Object Detection (YOLO v8)**
- Deteksi manusia, kendaraan, dan objek lainnya
- Real-time bounding box detection
- Confidence scoring untuk setiap deteksi
- Support untuk 80+ class objects

### 2. **Face Recognition (FaceNet)**
- Pengenalan wajah real-time
- Database karyawan terintegrasi
- Access control otomatis
- Confidence threshold yang dapat disesuaikan

### 3. **License Plate Recognition (OCR)**
- Deteksi dan pembacaan plat nomor
- Support untuk berbagai format plat
- Vehicle tracking
- Database kendaraan terdaftar

### 4. **Behavior Analysis**
- Crowd density analysis
- Movement pattern detection
- Suspicious activity detection
- Social distancing monitoring

### 5. **Intrusion Detection**
- Zone-based monitoring
- Motion detection dengan AI
- Alert system otomatis
- False positive reduction

## 🔧 Setup dan Konfigurasi

### Prerequisites
```bash
# Python ML Backend
pip install torch torchvision
pip install opencv-python
pip install face-recognition
pip install ultralytics
pip install easyocr
pip install flask flask-cors

# Node.js Dependencies
npm install axios
npm install socket.io-client
```

### Environment Variables
```bash
# ML API Configuration
REACT_APP_ML_API_URL=http://localhost:5000/api/ml
REACT_APP_ML_API_KEY=your_ml_api_key_here

# Camera Configuration
REACT_APP_CAMERA_RTSP_URL=rtsp://camera_ip:554/stream
REACT_APP_CAMERA_USERNAME=admin
REACT_APP_CAMERA_PASSWORD=password

# ML Model Configuration
REACT_APP_YOLO_MODEL_PATH=./models/yolo_v8.pt
REACT_APP_FACENET_MODEL_PATH=./models/facenet.pth
REACT_APP_OCR_MODEL_PATH=./models/ocr_model.pth
```

## 📊 API Endpoints

### Object Detection
```javascript
POST /api/ml/detect-objects
{
  "image": "base64_image_data",
  "confidence_threshold": 0.5,
  "model": "yolo_v8"
}
```

### Face Recognition
```javascript
POST /api/ml/recognize-faces
{
  "image": "base64_image_data",
  "confidence_threshold": 0.8,
  "model": "facenet",
  "database": "employee_faces"
}
```

### License Plate Recognition
```javascript
POST /api/ml/recognize-license-plate
{
  "image": "base64_image_data",
  "model": "ocr_license_plate"
}
```

### Behavior Analysis
```javascript
POST /api/ml/analyze-behavior
{
  "video": "base64_video_data",
  "duration": 30,
  "analysis_type": ["crowd_density", "movement_pattern", "suspicious_activity"]
}
```

## 🎯 Implementasi di Frontend

### Menggunakan MLService
```javascript
import MLService from '../services/MLService';

// Object Detection
const detections = await MLService.detectObjects(imageData, 0.7);

// Face Recognition
const faces = await MLService.recognizeFaces(imageData, 0.8);

// Real-time Processing
MLService.processRealTime(videoElement, (results) => {
  console.log('ML Results:', results);
  // Update UI dengan hasil ML
});
```

### Komponen MLCameraFeed
```javascript
import MLCameraFeed from '../components/MLCameraFeed';

// Dalam App.js atau router
<MLCameraFeed />
```

## 🔄 Real-time Processing

### ML Processing Pipeline
1. **Frame Capture** - Mengambil frame dari video stream
2. **Preprocessing** - Resize dan normalize image
3. **ML Inference** - Menjalankan model AI
4. **Post-processing** - Filter dan format hasil
5. **UI Update** - Menampilkan hasil di dashboard

### Performance Optimization
- **Batch Processing** - Memproses multiple frames sekaligus
- **Model Caching** - Menyimpan model di memory
- **GPU Acceleration** - Menggunakan CUDA jika tersedia
- **Async Processing** - Non-blocking ML operations

## 📈 Analytics Dashboard

### ML Metrics
- **Detection Accuracy** - Persentase deteksi yang benar
- **Processing Speed** - FPS untuk ML processing
- **Model Performance** - Accuracy dan latency
- **Alert Statistics** - Jumlah dan jenis alert

### Real-time Monitoring
- Live detection counters
- Confidence level indicators
- Alert level monitoring
- System health status

## 🛡️ Security Features

### Access Control
- Face-based authentication
- Role-based permissions
- Audit trail logging
- Secure API communication

### Data Privacy
- Local processing option
- Encrypted data transmission
- GDPR compliance
- Data retention policies

## 🔧 Customization

### Model Training
```python
# Custom YOLO Training
from ultralytics import YOLO

model = YOLO('yolov8n.pt')
model.train(data='custom_dataset.yaml', epochs=100)
```

### Face Database Management
```python
# Add new employee faces
import face_recognition

# Encode face
face_encoding = face_recognition.face_encodings(image)[0]

# Save to database
save_to_database(employee_id, face_encoding)
```

### Custom Detection Rules
```javascript
// Custom detection logic
const customDetection = (mlResults) => {
  if (mlResults.faces.length > 5) {
    triggerCrowdAlert();
  }
  
  if (mlResults.objects.some(obj => obj.type === 'weapon')) {
    triggerSecurityAlert();
  }
};
```

## 🚨 Alert System

### Alert Types
- **High Priority** - Security threats, unauthorized access
- **Medium Priority** - Suspicious behavior, crowd density
- **Low Priority** - General monitoring, system status

### Notification Methods
- **Email** - Detailed reports and alerts
- **SMS** - Critical security alerts
- **Dashboard** - Real-time notifications
- **Mobile App** - Push notifications

## 📊 Performance Monitoring

### System Metrics
- CPU usage untuk ML processing
- GPU utilization
- Memory consumption
- Network bandwidth

### ML Model Metrics
- Inference time
- Accuracy rates
- False positive rates
- Model drift detection

## 🔄 Deployment

### Production Setup
```bash
# Backend ML Service
cd ml-backend
python app.py

# Frontend React App
cd dashboard-admin
npm start

# Database
mongod --dbpath /data/db
```

### Docker Deployment
```dockerfile
# ML Backend Dockerfile
FROM python:3.9
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
EXPOSE 5000
CMD ["python", "app.py"]
```

## 🐛 Troubleshooting

### Common Issues
1. **ML API Connection Failed**
   - Check API URL and credentials
   - Verify network connectivity
   - Check firewall settings

2. **Low Detection Accuracy**
   - Adjust confidence thresholds
   - Retrain model with more data
   - Check lighting conditions

3. **High Processing Latency**
   - Enable GPU acceleration
   - Reduce processing frequency
   - Optimize model size

### Debug Mode
```javascript
// Enable debug logging
localStorage.setItem('ml_debug', 'true');

// View ML processing logs
console.log('ML Debug:', MLService.debugInfo);
```

## 📚 Resources

### Documentation
- [YOLO v8 Documentation](https://docs.ultralytics.com/)
- [Face Recognition Library](https://github.com/ageitgey/face_recognition)
- [OpenCV Python](https://opencv-python-tutroals.readthedocs.io/)

### Models
- [YOLO v8 Models](https://github.com/ultralytics/ultralytics)
- [FaceNet Models](https://github.com/davidsandberg/facenet)
- [EasyOCR Models](https://github.com/JaidedAI/EasyOCR)

### APIs
- [ML API Documentation](./api-docs.md)
- [Camera API Reference](./camera-api.md)
- [WebSocket Events](./websocket-events.md)

## 🤝 Contributing

Untuk berkontribusi pada pengembangan fitur ML:

1. Fork repository
2. Create feature branch
3. Implement ML features
4. Add tests
5. Submit pull request

## 📄 License

MIT License - Lihat file LICENSE untuk detail lebih lanjut.
