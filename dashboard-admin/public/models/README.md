# Face-API.js Models

Untuk menggunakan face-api.js, Anda perlu mengunduh model-model berikut dan menempatkannya di folder ini:

## Model yang Diperlukan:

1. **TinyFaceDetector** - untuk deteksi wajah
   - File: `tiny_face_detector_model-weights_manifest.json`
   - File: `tiny_face_detector_model-shard1`

2. **FaceLandmark68Net** - untuk deteksi landmarks wajah
   - File: `face_landmark_68_model-weights_manifest.json`
   - File: `face_landmark_68_model-shard1`

3. **FaceRecognitionNet** - untuk pengenalan wajah
   - File: `face_recognition_model-weights_manifest.json`
   - File: `face_recognition_model-shard1`
   - File: `face_recognition_model-shard2`

4. **FaceExpressionNet** - untuk deteksi ekspresi
   - File: `face_expression_model-weights_manifest.json`
   - File: `face_expression_model-shard1`

5. **SSDMobileNetV1** - alternatif detektor wajah
   - File: `ssd_mobilenetv1_model-weights_manifest.json`
   - File: `ssd_mobilenetv1_model-shard1`
   - File: `ssd_mobilenetv1_model-shard2`

## Cara Download:

1. Kunjungi: https://github.com/justadudewhohacks/face-api.js/tree/master/weights
2. Download semua file model di atas
3. Tempatkan di folder `public/models/`

## Alternatif:

Anda juga bisa menggunakan CDN untuk model-model ini dengan mengubah path di `FaceApiService.js`:

```javascript
this.modelPath = 'https://justadudewhohacks.github.io/face-api.js/weights';
```

## Catatan:

- Model-model ini cukup besar (total ~10MB)
- Pastikan koneksi internet stabil saat pertama kali load
- Model akan di-cache di browser setelah pertama kali diunduh
