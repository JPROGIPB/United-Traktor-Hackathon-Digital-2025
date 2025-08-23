# Camera Troubleshooting Guide

## Masalah: Kamera tidak muncul atau tidak bisa diakses

### 1. Periksa Izin Browser

**Chrome/Edge:**
1. Klik ikon kunci (🔒) di address bar
2. Pastikan "Camera" diizinkan
3. Jika diblokir, klik "Allow" dan refresh halaman

**Firefox:**
1. Klik ikon kamera di address bar
2. Pilih "Allow" untuk izin kamera
3. Refresh halaman

**Safari:**
1. Buka Safari Preferences > Websites > Camera
2. Pastikan situs diizinkan untuk mengakses kamera

### 2. Periksa Hardware

1. **Kamera terhubung:** Pastikan kamera terhubung ke komputer
2. **Kamera tidak digunakan aplikasi lain:** Tutup aplikasi lain yang menggunakan kamera (Zoom, Teams, dll.)
3. **Driver kamera:** Update driver kamera jika diperlukan

### 3. Periksa Browser Support

**Browser yang didukung:**
- Chrome 67+
- Firefox 60+
- Safari 11+
- Edge 79+

**Test browser support:**
```javascript
// Buka console browser dan jalankan:
console.log('getUserMedia supported:', !!navigator.mediaDevices?.getUserMedia);
```

### 4. Debug dengan Camera Test

1. Akses `/camera-test` untuk testing kamera sederhana
2. Periksa console browser untuk error messages
3. Periksa debug info yang ditampilkan

### 5. Error Messages dan Solusi

**"getUserMedia tidak didukung di browser ini"**
- Gunakan browser yang lebih baru
- Pastikan menggunakan HTTPS (untuk production)

**"Izin kamera ditolak"**
- Berikan izin kamera di pengaturan browser
- Refresh halaman setelah memberikan izin

**"Kamera tidak ditemukan"**
- Periksa koneksi kamera
- Pastikan kamera tidak digunakan aplikasi lain
- Restart browser

**"Kamera sedang digunakan aplikasi lain"**
- Tutup aplikasi lain yang menggunakan kamera
- Restart browser
- Restart komputer jika diperlukan

### 6. Testing Langkah demi Langkah

1. **Test dasar:**
   - Buka `/camera-test`
   - Klik "Start Camera"
   - Periksa apakah video muncul

2. **Test ML Camera Feed:**
   - Buka `/ml-camera-feed`
   - Klik "Start Detection"
   - Periksa console untuk error

3. **Periksa console browser:**
   - F12 untuk membuka Developer Tools
   - Lihat tab Console untuk error messages
   - Periksa tab Network untuk request yang gagal

### 7. Solusi untuk Development

**Jika menggunakan localhost:**
- Pastikan menggunakan `http://localhost:3000` bukan `file://`
- Beberapa browser memerlukan HTTPS untuk getUserMedia

**Jika menggunakan HTTPS:**
- Pastikan sertifikat SSL valid
- Beberapa browser memblokir getUserMedia pada HTTPS yang tidak valid

### 8. Alternative Solutions

**Jika kamera masih bermasalah:**

1. **Gunakan browser berbeda:**
   - Coba Chrome jika menggunakan Firefox
   - Coba Firefox jika menggunakan Chrome

2. **Disable extensions:**
   - Nonaktifkan extension yang mungkin memblokir kamera
   - Test dalam mode incognito/private

3. **Reset browser settings:**
   - Reset pengaturan kamera di browser
   - Clear cache dan cookies

### 9. Log Debugging

**Periksa log berikut di console:**

```javascript
// Saat start camera
console.log('Requesting camera access...');
console.log('Camera access granted:', mediaStream);

// Saat video ready
console.log('Video metadata loaded');
console.log('Video started playing');

// Saat error
console.error('Camera error:', error);
```

### 10. Contact Support

Jika masalah masih berlanjut:
1. Catat error message yang muncul
2. Catat browser dan versi yang digunakan
3. Catat sistem operasi
4. Sertakan screenshot dari console error

## Quick Fix Checklist

- [ ] Berikan izin kamera di browser
- [ ] Tutup aplikasi lain yang menggunakan kamera
- [ ] Refresh halaman
- [ ] Test di browser berbeda
- [ ] Test di mode incognito
- [ ] Periksa console untuk error
- [ ] Pastikan menggunakan HTTPS (production)
- [ ] Restart browser
- [ ] Restart komputer (jika diperlukan)
