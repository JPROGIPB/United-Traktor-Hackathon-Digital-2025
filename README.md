README singkat — Sistem Kontrol Akses (ESP32 + Dashboard + Face Backend)

Repositori ini berisi sistem kontrol akses pintar lengkap:
- Firmware ESP32 yang menangani RFID, sensor sentuh, pengendali relay, dan komunikasi ke Firebase.
- Dashboard React (`dashboard-admin`) untuk melihat telemetry perangkat, log akses, dan kontrol jarak jauh.
- Backend Python (`face_BE`) untuk face detection/encoding dan spoof detection (YOLO/ultralytics) yang menulis hasil ke Firebase.
- Fungsi cloud (opsional) untuk pengiriman email/otomasi di `functions/`.

File ini ringkas—menjelaskan alur sistem dan langkah cepat menjalankan tiap komponen.
---

## 1) Alur singkat saat ada RFID tap
1. ESP32 membaca kartu RFID (fungsi `handleRFID()`). Jika UID ada di `/karyawan`:
   - ESP32 menulis ke Firebase:
     - `/logic_tables/rfid_validation/waiting = true`
     - `/logic_tables/rfid_validation/rfid_uid` dan `/rfid_name`
   - ESP32 masuk status WAITING_FACE_RECO.
2. Backend face (thread `monitor_rfid_and_recognize()`) melihat `waiting == true` lalu sampling kamera beberapa frame:
   - deteksi wajah & hitung encoding (face_recognition),
   - cek spoof menggunakan YOLO (ultralytics),
   - bandingkan encoding ke `encodings.pickle`, hitung confidence & jumlah sample yang setuju.
3. Backend menulis hasil ke `/logic_tables/face_recognition`:
   - payload contoh: `{ validated, face_name, confidence, spoof, ts }`.
4. ESP32 mem-poll `/logic_tables/face_recognition` (fungsi `checkFaceRecognitionResponse()`):
   - jika `validated == true` → bandingkan UID/nama; jika cocok → buka relay dan catat ke `/access_logs`.
   - jika tidak cocok → masih bisa buka (tergantung kebijakan), tetapi tandai sebagai AMBIGUOUS dan kirim peringatan.
5. Jika tidak ada hasil yang valid sebelum timeout firmware (~30 detik), ESP32 mencatat timeout/penolakan dan kembali ke IDLE.

---

## 2) Tanggung jawab komponen (singkat)
- `esp322.ino`: firmware ESP32 — pembacaan sensor, kontrol relay, penulisan/penarikan data ke Firebase, pencatatan akses.
- `dashboard-admin/`: aplikasi React untuk tampilan, pengelolaan log, pendaftaran wajah dan kontrol jarak jauh. Menggunakan face-api.js / TFJS di browser untuk beberapa fitur.
- `face_BE/`: backend Python (Flask) untuk pemrosesan kamera, face recognition, dan spoof detection (YOLO).
- `functions/`: fungsi Node (opsional) untuk pengiriman email dan automasi.

---


## 3) Setup cepat & cara menjalankan (PowerShell singkat)

Persyaratan: Git, Node 18, npm, Python 3.8+ (conda direkomendasikan di Windows), PlatformIO/Arduino IDE untuk ESP32.

Frontend (dashboard)
```powershell
cd dashboard-admin
npm install
npm run download-models   # (jika perlu) mengunduh model face-api/tfjs ke public/models
npm start
```

Backend face (Python)
```powershell
cd face_BE
# (Direkomendasikan) buat environment conda/venv, lalu install dependensi
conda create -n faceenv python=3.10 -y
conda activate faceenv
conda install -c conda-forge dlib -y    # lebih mudah di Windows
# Install PyTorch sesuai petunjuk di https://pytorch.org
pip install -r face_recognition_package/requirements.txt
python main.py
```

Firmware (ESP32)
- Gunakan PlatformIO atau Arduino IDE. Pastikan board ESP32 telah diinstall.
- Pastikan library: MFRC522, FirebaseESP32, ArduinoOTA, dll. lalu upload `esp322.ino`.

Fungsi cloud (opsional)
```powershell
cd dashboard-admin/functions
npm install
# Deploy jika perlu
firebase login
firebase deploy --only functions
```

---

## 4) Lokasi data penting di Firebase (path)
- `/logic_tables/rfid_validation` — firmware menulis flag waiting dan UID RFID
- `/logic_tables/face_recognition` — backend menulis hasil face recognition
- `/access_logs` — log akses terstruktur (ditulis firmware)
- `/device_monitoring/<deviceKey>/` — telemetry perangkat (firmware)
- `/email_outbox/<deviceKey>/` — permintaan email (dikirim ke fungsi cloud atau service lain)

---

## 5) Troubleshooting singkat
- `dlib` pada Windows sering memerlukan build toolchain; rekomendasi: install lewat `conda-forge`.
- `ultralytics` (YOLO) membutuhkan PyTorch yang sesuai (pilih wheel CUDA atau CPU dari pytorch.org).
- Jika frontend tidak bisa terhubung ke backend: periksa CORS, firewall, dan pastikan backend berjalan.
- Jika halaman Access Log menampilkan data usang: pastikan dashboard terhubung ke project Firebase yang sama dan listener realtime aktif.

---

## 6) References in repo
- `requirements.txt` (root) — consolidated Python deps and frontend notes.
- `dashboard-admin/package.json` — exact frontend packages & scripts.
- `face_BE/face_recognition_package/requirements.txt` — original model deps.

Jika mau, saya bisa:
- menambahkan diagram ASCII/PNG alur RFID → backend → ESP32, atau
- membuat `CONTRIBUTING.md` berisi panduan setup terperinci untuk tiap komponen.

---

Short and to the point — tell me if you want this README expanded into separate HOWTOs for each component.
