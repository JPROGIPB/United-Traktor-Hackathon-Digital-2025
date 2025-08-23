# ML Camera Feed - Face Detection Component

## Overview
Komponen ML Camera Feed menggunakan TensorFlow.js dan face-api.js untuk melakukan deteksi wajah real-time melalui webcam. Komponen ini dapat mendeteksi wajah, landmark wajah, dan ekspresi wajah.

## Fitur
- ✅ Real-time face detection
- ✅ Facial landmark detection (68 titik)
- ✅ Expression recognition (senyum, sedih, marah, dll)
- ✅ Confidence scoring
- ✅ Bounding box visualization
- ✅ Responsive design
- ✅ Dark mode support

## Dependencies
Pastikan dependensi berikut sudah terinstall:

```bash
npm install @tensorflow/tfjs @tensorflow/tfjs-backend-webgl face-api.js
```

## Setup Model
1. Download model face-api.js dari: https://github.com/justadudewhohacks/face-api.js/tree/master/weights
2. Letakkan file model di folder `public/models/`
3. File yang diperlukan:
   - `tiny_face_detector_model-weights_manifest.json`
   - `tiny_face_detector_model-shard1`
   - `face_landmark_68_model-weights_manifest.json`
   - `face_landmark_68_model-shard1`
   - `face_recognition_model-weights_manifest.json`
   - `face_recognition_model-shard1`
   - `face_expression_model-weights_manifest.json`
   - `face_expression_model-shard1`

## Cara Penggunaan

### 1. Import Komponen
```javascript
import MLCameraFeed from './components/MLCameraFeed';
```

### 2. Tambahkan ke Route
```javascript
<Route path="/ml-camera-feed" element={<MLCameraFeed />} />
```

### 3. Akses melalui Menu
Komponen sudah tersedia di sidebar dengan nama "ML Camera Feed"

## Fungsi Utama

### Load Models
```javascript
const loadModels = async () => {
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
    faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
    faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
    faceapi.nets.faceExpressionNet.loadFromUri('/models')
  ]);
};
```

### Start Camera
```javascript
const startCamera = async () => {
  const mediaStream = await navigator.mediaDevices.getUserMedia({
    video: {
      width: 640,
      height: 480,
      facingMode: 'user'
    }
  });
};
```

### Face Detection
```javascript
const detections = await faceapi.detectAllFaces(
  video,
  new faceapi.TinyFaceDetectorOptions()
).withFaceLandmarks().withFaceExpressions();
```

## State Management
- `isDetecting`: Status deteksi aktif/nonaktif
- `detectionCount`: Jumlah wajah yang terdeteksi
- `isModelLoaded`: Status model sudah dimuat
- `stream`: Media stream dari kamera

## Styling
Komponen menggunakan CSS classes yang sudah didefinisikan di `MLComponents.css`:
- `.ml-camera-feed`: Container utama
- `.camera-header`: Header dengan kontrol
- `.video-wrapper`: Wrapper untuk video dan canvas
- `.detection-info`: Panel informasi deteksi

## Browser Compatibility
- Chrome 67+
- Firefox 60+
- Safari 11+
- Edge 79+

## Permissions
Browser akan meminta izin untuk mengakses kamera. Pastikan user memberikan izin untuk menggunakan fitur ini.

## Troubleshooting

### Model tidak dimuat
- Pastikan file model sudah ada di folder `public/models/`
- Cek network tab di browser developer tools
- Pastikan server berjalan dengan benar

### Kamera tidak bisa diakses
- Pastikan browser mendukung WebRTC
- Cek izin kamera di browser settings
- Pastikan tidak ada aplikasi lain yang menggunakan kamera

### Performa lambat
- Gunakan browser yang mendukung WebGL
- Pastikan GPU tersedia dan aktif
- Kurangi resolusi video jika diperlukan

## Customization

### Mengubah Resolusi Video
```javascript
const mediaStream = await navigator.mediaDevices.getUserMedia({
  video: {
    width: 1280,  // Ubah resolusi
    height: 720,
    facingMode: 'user'
  }
});
```

### Mengubah Model Deteksi
```javascript
// Gunakan model yang berbeda
const detections = await faceapi.detectAllFaces(
  video,
  new faceapi.SsdMobilenetv1Options()  // Ganti model
).withFaceLandmarks().withFaceExpressions();
```

### Menambahkan Fitur Baru
Komponen dapat diperluas dengan menambahkan:
- Face recognition
- Age detection
- Gender detection
- Emotion analysis yang lebih detail

## Security Considerations
- Pastikan HTTPS digunakan untuk production
- Implementasikan rate limiting jika diperlukan
- Pertimbangkan privacy policy untuk penggunaan kamera
- Simpan data dengan aman sesuai regulasi

## Performance Tips
- Gunakan `requestAnimationFrame` untuk smooth detection
- Implementasikan debouncing untuk mengurangi beban CPU
- Gunakan Web Workers untuk processing yang berat
- Optimasi model size sesuai kebutuhan

## Support
Untuk masalah atau pertanyaan, silakan buat issue di repository atau hubungi tim development.
