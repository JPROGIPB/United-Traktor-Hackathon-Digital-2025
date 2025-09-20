# Firebase Setup untuk Dashboard Admin UT

Dokumentasi ini menjelaskan cara mengintegrasikan Firebase ke dalam project Dashboard Admin UT untuk menyimpan seluruh data.

## 🚀 Fitur yang Tersedia

- **Firestore Database**: Menyimpan data karyawan, deteksi, analytics, notifikasi, dll.
- **Firebase Storage**: Menyimpan gambar wajah dan file lainnya
- **Real-time Updates**: Update data secara real-time
- **Authentication**: Sistem autentikasi (opsional)
- **Cloud Functions**: Serverless functions (opsional)

## 📋 Prerequisites

1. Node.js (untuk frontend)
2. Python 3.8+ (untuk backend)
3. Akun Google/Firebase
4. Project Firebase yang sudah dibuat

## 🔧 Setup Firebase Project

### 1. Buat Firebase Project

1. Buka [Firebase Console](https://console.firebase.google.com/)
2. Klik "Create a project"
3. Masukkan nama project (contoh: `dashboard-admin-ut`)
4. Pilih region (Asia-Southeast1 untuk Indonesia)
5. Aktifkan Google Analytics (opsional)

### 2. Setup Firestore Database

1. Di Firebase Console, pilih "Firestore Database"
2. Klik "Create database"
3. Pilih mode "Production" atau "Test" (untuk development)
4. Pilih region yang sama dengan project

### 3. Setup Firebase Storage

1. Di Firebase Console, pilih "Storage"
2. Klik "Get started"
3. Pilih "Start in test mode" (untuk development)
4. Pilih region yang sama dengan project

### 4. Generate Service Account Key

1. Di Firebase Console, pilih "Project Settings" (gear icon)
2. Pilih tab "Service accounts"
3. Klik "Generate new private key"
4. Download file JSON dan simpan sebagai `serviceAccountKey.json`
5. Simpan file di folder `face_BE/` (jangan commit ke git!)

## ⚙️ Konfigurasi Frontend (React)

### 1. Install Dependencies

```bash
cd dashboard-admin
npm install firebase
```

### 2. Setup Environment Variables

Buat file `.env` di folder `dashboard-admin/`:

```env
# Firebase Configuration
REACT_APP_FIREBASE_API_KEY=your-api-key
REACT_APP_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your-project-id
REACT_APP_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=123456789
REACT_APP_FIREBASE_APP_ID=your-app-id
REACT_APP_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX

# Backend API URL
REACT_APP_API_URL=http://localhost:8000
```

**Cara mendapatkan nilai-nilai di atas:**
1. Di Firebase Console, pilih "Project Settings"
2. Scroll ke bawah ke bagian "Your apps"
3. Klik "Add app" > "Web app"
4. Masukkan nama app (contoh: "Dashboard Admin")
5. Copy konfigurasi yang diberikan

### 3. Update App.js

Ganti import FaceDatabaseManager dengan versi Firebase:

```javascript
// Ganti ini:
import FaceDatabaseManager from './components/FaceDatabaseManager';

// Dengan ini:
import FaceDatabaseManager from './components/FaceDatabaseManagerFirebase';
```

## ⚙️ Konfigurasi Backend (Python)

### 1. Install Dependencies

```bash
cd face_BE
pip install firebase-admin google-cloud-firestore
```

### 2. Setup Environment Variables

Buat file `.env` di folder `face_BE/`:

```env
# Firebase Configuration
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY_ID=your-private-key-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_CLIENT_ID=your-client-id
FIREBASE_STORAGE_BUCKET=your-project.appspot.com
FIREBASE_SERVICE_ACCOUNT_PATH=serviceAccountKey.json

# Database Configuration (Optional - for migration)
DATABASE_URL=postgresql+psycopg2://postgres:postgres@127.0.0.1:5432/face_db

# API Configuration
API_HOST=0.0.0.0
API_PORT=8000
```

**Cara mendapatkan nilai-nilai di atas:**
1. Buka file `serviceAccountKey.json` yang sudah didownload
2. Copy nilai-nilai yang sesuai ke file `.env`

### 3. Update Requirements

Dependencies sudah ditambahkan ke `requirements.txt`:
- `firebase-admin==6.4.0`
- `google-cloud-firestore==2.13.1`

## 🗄️ Struktur Data di Firestore

### Collections yang Dibuat:

1. **employees** - Data karyawan
2. **detections** - Data deteksi wajah
3. **persons** - Data person (untuk kompatibilitas)
4. **faceImages** - Metadata gambar wajah
5. **analytics** - Data analytics
6. **notifications** - Notifikasi sistem
7. **securityAccess** - Log akses keamanan
8. **visitorRequests** - Permintaan tamu

### Contoh Document Structure:

#### Employee Document:
```json
{
  "id": "emp_123",
  "name": "John Doe",
  "email": "john@company.com",
  "department": "IT",
  "role": "Developer",
  "phone": "+6281234567890",
  "access_level": "authorized",
  "status": "active",
  "employee_id": "EMP001",
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:00:00Z"
}
```

#### Detection Document:
```json
{
  "id": "det_456",
  "person_id": "emp_123",
  "name": "John Doe",
  "confidence": 0.95,
  "liveness_score": 0.88,
  "liveness_label": "real",
  "meta": {
    "camera_id": "cam_001",
    "location": "main_entrance"
  },
  "created_at": "2024-01-01T12:00:00Z"
}
```

## 🔄 Migrasi Data dari PostgreSQL

### 1. Jalankan Migration Script

```bash
cd face_BE
python src/migrate_to_firebase.py
```

Script ini akan:
- Migrate data dari PostgreSQL ke Firestore
- Upload gambar wajah ke Firebase Storage
- Mempertahankan ID asli untuk kompatibilitas

### 2. Verifikasi Migrasi

Setelah migration selesai, cek di Firebase Console:
1. Buka Firestore Database
2. Pastikan semua collections sudah terisi
3. Cek Firebase Storage untuk gambar

## 🚀 Menjalankan Aplikasi

### 1. Start Backend

```bash
cd face_BE
python -m uvicorn src.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Start Frontend

```bash
cd dashboard-admin
npm start
```

### 3. Test API Endpoints

Backend sekarang memiliki endpoint Firebase di `/api/firebase/`:

- `GET /api/firebase/health` - Health check
- `GET /api/firebase/employees` - List employees
- `POST /api/firebase/employees` - Create employee
- `PUT /api/firebase/employees/{id}` - Update employee
- `DELETE /api/firebase/employees/{id}` - Delete employee
- Dan banyak lagi...

## 🔒 Security Rules (Firestore)

Untuk production, setup security rules di Firebase Console:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow read/write access to all documents for authenticated users
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## 🔒 Security Rules (Storage)

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## 📊 Monitoring dan Analytics

### 1. Firebase Console
- Monitor usage di Firebase Console
- Cek error logs di "Functions" section
- Monitor storage usage

### 2. Real-time Monitoring
- Gunakan Firebase Realtime Database untuk monitoring real-time
- Setup alerts untuk error rates

## 🐛 Troubleshooting

### Common Issues:

1. **Firebase connection failed**
   - Cek environment variables
   - Pastikan service account key valid
   - Cek network connectivity

2. **Permission denied**
   - Cek Firestore security rules
   - Pastikan service account memiliki permission yang tepat

3. **Storage upload failed**
   - Cek Firebase Storage rules
   - Pastikan file size tidak melebihi limit

4. **Real-time updates tidak bekerja**
   - Cek Firebase configuration
   - Pastikan listener sudah di-setup dengan benar

### Debug Mode:

Aktifkan debug mode di frontend:
```javascript
// Di firebase.js
import { initializeApp } from 'firebase/app';

const app = initializeApp(firebaseConfig);
if (process.env.NODE_ENV === 'development') {
  app.firestore().settings({
    host: 'localhost:8080',
    ssl: false
  });
}
```

## 📈 Performance Optimization

### 1. Indexing
Buat composite indexes di Firebase Console untuk query yang kompleks.

### 2. Caching
Implement caching di frontend untuk mengurangi API calls.

### 3. Pagination
Gunakan pagination untuk data yang besar.

## 🔄 Backup dan Recovery

### 1. Export Data
```bash
# Export Firestore data
gcloud firestore export gs://your-bucket/backup-$(date +%Y%m%d)
```

### 2. Import Data
```bash
# Import Firestore data
gcloud firestore import gs://your-bucket/backup-20240101
```

## 📞 Support

Jika mengalami masalah:
1. Cek Firebase Console logs
2. Cek browser console untuk error frontend
3. Cek terminal untuk error backend
4. Pastikan semua environment variables sudah benar

## 🎯 Next Steps

1. Setup Firebase Authentication
2. Implement real-time notifications
3. Setup Firebase Cloud Functions
4. Implement data analytics
5. Setup automated backups
