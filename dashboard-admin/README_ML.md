# 🤖 Machine Learning Camera Feed System

## 🎯 Overview

Sistem camera monitoring yang diperkuat dengan **Machine Learning** untuk deteksi objek, pengenalan wajah, dan analisis perilaku real-time. Sistem ini menggabungkan teknologi AI modern dengan interface yang user-friendly.

## ✨ Fitur Utama

### 🧠 **AI-Powered Detection**
- **Object Detection** - Deteksi manusia, kendaraan, dan objek dengan YOLO v8
- **Face Recognition** - Pengenalan wajah real-time dengan FaceNet
- **License Plate Recognition** - Pembacaan plat nomor otomatis
- **Behavior Analysis** - Analisis perilaku dan crowd density
- **Intrusion Detection** - Deteksi intrusi dengan AI

### 📊 **Real-time Analytics**
- Live detection counters
- Confidence level monitoring
- Alert system otomatis
- Performance metrics
- ML model status

### 🎮 **Interactive Controls**
- ML ON/OFF toggle
- Confidence threshold adjustment
- Model selection
- Real-time processing controls
- Fullscreen mode

## 🚀 Quick Start

### 1. **Installation**
```bash
# Clone repository
git clone <repository-url>
cd dashboard-admin

# Install dependencies
npm install

# Start development server
npm start
```

### 2. **Access ML Camera Feed**
- Buka browser ke `http://localhost:3000`
- Klik menu **"ML Camera Feed"** di sidebar
- Klik **"Mulai ML Camera"** untuk memulai deteksi

### 3. **ML Features Demo**
- **Object Detection**: Lihat bounding box di sekitar objek
- **Face Recognition**: Identifikasi wajah dengan nama dan akses level
- **Real-time Processing**: Monitor confidence levels dan alert status

## 🛠️ Technical Architecture

### Frontend (React)
```
src/
├── components/
│   ├── MLCameraFeed.js      # Main ML component
│   ├── MLCameraFeed.css     # ML-specific styling
│   └── CameraFeed.js        # Basic camera component
├── services/
│   └── MLService.js         # ML API integration
└── App.js                   # Routing configuration
```

### ML Integration
```
MLService.js
├── detectObjects()          # YOLO object detection
├── recognizeFaces()         # FaceNet face recognition
├── recognizeLicensePlate()  # OCR license plate
├── analyzeBehavior()        # Behavior analysis
└── processRealTime()        # Real-time processing
```

## 📱 User Interface

### **ML Analytics Dashboard**
- **Faces Detected**: Jumlah wajah yang terdeteksi
- **Objects Detected**: Jumlah objek yang terdeteksi
- **ML Confidence**: Tingkat kepercayaan AI (0-100%)
- **Behavior Analysis**: Analisis kerumunan dan perilaku

### **Camera Controls**
- **Play/Pause**: Kontrol stream video
- **Record**: Rekam dengan ML annotations
- **Fullscreen**: Mode layar penuh
- **Snapshot**: Ambil screenshot dengan deteksi

### **ML Settings**
- **AI Model Selection**: Pilih model YOLO, FaceNet, atau custom
- **Confidence Threshold**: Atur tingkat kepercayaan (0-100%)
- **Processing Frequency**: Real-time, High, Medium, Low
- **Alert Configuration**: Email, SMS, Dashboard notifications

## 🔧 Configuration

### Environment Variables
```bash
# ML API Configuration
REACT_APP_ML_API_URL=http://localhost:5000/api/ml
REACT_APP_ML_API_KEY=your_api_key_here

# Camera Configuration
REACT_APP_CAMERA_RTSP_URL=rtsp://camera_ip:554/stream
REACT_APP_CAMERA_USERNAME=admin
REACT_APP_CAMERA_PASSWORD=password

# ML Model Configuration
REACT_APP_YOLO_MODEL_PATH=./models/yolo_v8.pt
REACT_APP_FACENET_MODEL_PATH=./models/facenet.pth
```

### ML Model Setup
```python
# Python Backend (Optional)
pip install torch torchvision opencv-python
pip install face-recognition ultralytics easyocr
pip install flask flask-cors

# Download Models
wget https://github.com/ultralytics/assets/releases/download/v0.0.0/yolov8n.pt
```

## 🎨 Customization

### **Custom Detection Rules**
```javascript
// Add custom detection logic
const customDetection = (mlResults) => {
  if (mlResults.faces.length > 5) {
    triggerCrowdAlert();
  }
  
  if (mlResults.objects.some(obj => obj.type === 'weapon')) {
    triggerSecurityAlert();
  }
};
```

### **Custom ML Models**
```python
# Train custom YOLO model
from ultralytics import YOLO

model = YOLO('yolov8n.pt')
model.train(data='custom_dataset.yaml', epochs=100)
model.export(format='onnx')
```

### **Custom Face Database**
```python
# Add employee faces
import face_recognition

face_encoding = face_recognition.face_encodings(image)[0]
save_to_database(employee_id, face_encoding, name, department)
```

## 📊 Performance Optimization

### **Real-time Processing**
- **GPU Acceleration**: Menggunakan CUDA jika tersedia
- **Model Caching**: Menyimpan model di memory
- **Batch Processing**: Memproses multiple frames
- **Async Operations**: Non-blocking ML processing

### **Memory Management**
- **Stream Cleanup**: Otomatis membersihkan stream
- **Canvas Optimization**: Efficient rendering
- **State Management**: Optimized React state updates

## 🚨 Alert System

### **Alert Types**
- **🔴 High Priority**: Security threats, unauthorized access
- **🟡 Medium Priority**: Suspicious behavior, crowd density
- **🟢 Low Priority**: General monitoring, system status

### **Notification Methods**
- **📧 Email**: Detailed reports and alerts
- **📱 SMS**: Critical security alerts
- **🖥️ Dashboard**: Real-time notifications
- **📱 Mobile**: Push notifications

## 🔒 Security Features

### **Access Control**
- Face-based authentication
- Role-based permissions
- Audit trail logging
- Secure API communication

### **Data Privacy**
- Local processing option
- Encrypted data transmission
- GDPR compliance
- Data retention policies

## 🐛 Troubleshooting

### **Common Issues**

1. **ML API Connection Failed**
   ```bash
   # Check API URL and credentials
   # Verify network connectivity
   # Check firewall settings
   ```

2. **Low Detection Accuracy**
   ```bash
   # Adjust confidence thresholds
   # Retrain model with more data
   # Check lighting conditions
   ```

3. **High Processing Latency**
   ```bash
   # Enable GPU acceleration
   # Reduce processing frequency
   # Optimize model size
   ```

### **Debug Mode**
```javascript
// Enable debug logging
localStorage.setItem('ml_debug', 'true');

// View ML processing logs
console.log('ML Debug:', MLService.debugInfo);
```

## 📈 Monitoring & Analytics

### **System Metrics**
- CPU usage untuk ML processing
- GPU utilization
- Memory consumption
- Network bandwidth

### **ML Model Metrics**
- Inference time
- Accuracy rates
- False positive rates
- Model drift detection

## 🔄 Deployment

### **Production Setup**
```bash
# Build for production
npm run build

# Serve with nginx
sudo cp -r build/* /var/www/html/

# Configure nginx
sudo nano /etc/nginx/sites-available/ml-camera
```

### **Docker Deployment**
```dockerfile
# Dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## 🤝 Contributing

### **Development Workflow**
1. Fork repository
2. Create feature branch (`git checkout -b feature/ml-enhancement`)
3. Commit changes (`git commit -am 'Add ML feature'`)
4. Push to branch (`git push origin feature/ml-enhancement`)
5. Create Pull Request

### **Code Standards**
- ESLint configuration
- Prettier formatting
- React best practices
- ML model optimization

## 📚 Resources

### **Documentation**
- [ML Integration Guide](./ML_INTEGRATION.md)
- [API Documentation](./api-docs.md)
- [Camera Setup Guide](./camera-setup.md)

### **External Resources**
- [YOLO v8 Documentation](https://docs.ultralytics.com/)
- [Face Recognition Library](https://github.com/ageitgey/face_recognition)
- [OpenCV Python](https://opencv-python-tutroals.readthedocs.io/)

### **Models & Libraries**
- [YOLO v8 Models](https://github.com/ultralytics/ultralytics)
- [FaceNet Models](https://github.com/davidsandberg/facenet)
- [EasyOCR Models](https://github.com/JaidedAI/EasyOCR)

## 📄 License

MIT License - Lihat file [LICENSE](./LICENSE) untuk detail lebih lanjut.

## 🙏 Acknowledgments

- **Ultralytics** untuk YOLO v8
- **Face Recognition** library
- **OpenCV** untuk computer vision
- **React Bootstrap** untuk UI components

---

**🎉 Selamat menggunakan ML Camera Feed System!**

Untuk pertanyaan atau dukungan, silakan buat issue di repository ini.
