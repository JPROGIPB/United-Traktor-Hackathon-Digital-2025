const https = require('https');
const fs = require('fs');
const path = require('path');

// Model files yang diperlukan
const models = [
  // TinyFaceDetector
  'tiny_face_detector_model-weights_manifest.json',
  'tiny_face_detector_model-shard1',
  
  // FaceLandmark68Net
  'face_landmark_68_model-weights_manifest.json',
  'face_landmark_68_model-shard1',
  
  // FaceRecognitionNet
  'face_recognition_model-weights_manifest.json',
  'face_recognition_model-shard1',
  'face_recognition_model-shard2',
  
  // FaceExpressionNet
  'face_expression_model-weights_manifest.json',
  'face_expression_model-shard1',
  
  // SSDMobileNetV1
  'ssd_mobilenetv1_model-weights_manifest.json',
  'ssd_mobilenetv1_model-shard1',
  'ssd_mobilenetv1_model-shard2'
];

const baseUrl = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights/';
const modelsDir = path.join(__dirname, '..', 'public', 'models');

// Buat folder models jika belum ada
if (!fs.existsSync(modelsDir)) {
  fs.mkdirSync(modelsDir, { recursive: true });
}

function downloadFile(url, filename) {
  return new Promise((resolve, reject) => {
    const filePath = path.join(modelsDir, filename);
    const file = fs.createWriteStream(filePath);
    
    https.get(url, (response) => {
      if (response.statusCode === 200) {
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          console.log(`✅ Downloaded: ${filename}`);
          resolve();
        });
      } else {
        console.log(`❌ Failed to download: ${filename} (Status: ${response.statusCode})`);
        reject(new Error(`HTTP ${response.statusCode}`));
      }
    }).on('error', (err) => {
      console.log(`❌ Error downloading ${filename}:`, err.message);
      reject(err);
    });
  });
}

async function downloadAllModels() {
  console.log('🚀 Starting to download face-api.js models...');
  console.log(`📁 Saving to: ${modelsDir}`);
  
  for (const model of models) {
    const url = baseUrl + model;
    try {
      await downloadFile(url, model);
    } catch (error) {
      console.log(`⚠️  Skipping ${model} due to error`);
    }
  }
  
  console.log('✨ Download completed!');
  console.log('💡 You can now change the modelPath in FaceApiService.js to "/models"');
}

downloadAllModels().catch(console.error);
