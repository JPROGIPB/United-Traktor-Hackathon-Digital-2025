# Door Unlock Time Update - 5 Seconds

## 🔧 **Perubahan Waktu Unlock**

### **Sebelum:**

- Manual unlock auto-lock setelah **10 detik**
- Accept request auto-lock setelah **10 detik**

### **Sesudah:**

- Manual unlock auto-lock setelah **5 detik**
- Accept request auto-lock setelah **5 detik**

## 📁 **File yang Diperbarui**

### 1. **SmartDoorControl.js**

```javascript
// Manual unlock - Auto-lock setelah 5 detik
setTimeout(() => {
  handleDoorControl("locked");
}, 5000); // 5 detik = 5000ms

// Accept request - Auto-lock setelah 5 detik
setTimeout(() => {
  handleDoorControl("locked");
}, 5000); // 5 detik = 5000ms
```

### 2. **esp322.ino**

```cpp
// Relay duration diubah dari 10 detik ke 5 detik
const unsigned long relayDuration = 5000; // 5 seconds

// Door status auto-reset setelah 5 detik
if (currentDoorStatus && millis() - doorStatusTriggerTime >= 5000) {
  if (Firebase.setBool(firebaseData, "/logic_tables/door_status/status", false)) {
    Serial.println("🔄 Logic-based door status auto-reset to FALSE after 5s");
  }
}
```

### 3. **Dokumentasi**

- ✅ `SMART_DOOR_FIREBASE.md` - Diperbarui dengan waktu 5 detik
- ✅ `DOOR_UNLOCK_TIME_UPDATE.md` - Diperbarui dengan waktu 5 detik

## 🎯 **Cara Kerja**

1. **Manual Unlock**:

   - User mengklik tombol "Unlock" pada Pintu Utama
   - Pintu akan unlock secara otomatis
   - Setelah **5 detik**, pintu akan lock kembali secara otomatis

2. **Accept Request**:

   - User mengklik "Accept" pada pending request
   - Pintu akan unlock secara otomatis
   - Setelah **5 detik**, pintu akan lock kembali secara otomatis

3. **Manual Lock**:
   - User mengklik tombol "Lock"
   - Pintu akan lock langsung tanpa timeout

## ⏱️ **Timing**

- **Manual Unlock**: Auto-lock setelah 5 detik
- **Accept Request**: Auto-lock setelah 5 detik
- **Manual Lock**: Lock langsung tanpa timeout
- **Deny Request**: Tidak mengubah status pintu

## 🔄 **Sinkronisasi Dashboard & ESP32**

- **Dashboard**: Auto-lock setelah 5 detik
- **ESP32**: Relay duration 5 detik
- **Firebase**: Door status auto-reset setelah 5 detik

Semua komponen sekarang sinkron dengan waktu unlock 5 detik untuk keamanan yang lebih ketat!


