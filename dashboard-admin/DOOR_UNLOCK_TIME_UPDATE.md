# Door Unlock Time Update

## 🔧 **Perubahan Waktu Unlock**

### **Sebelum:**

- Accept request akan unlock door selama **30 detik**
- Manual unlock tidak ada auto-lock

### **Sesudah:**

- Accept request akan unlock door selama **5 detik**
- **Manual unlock juga auto-lock setelah 5 detik**

## 📁 **File yang Diperbarui**

### 1. **SmartDoorControl.js**

```javascript
const handleDoorControl = async (action) => {
  setLoading(true);
  try {
    let result;
    if (action === "unlocked") {
      result = await unlockDoor();

      // Auto-lock setelah 5 detik untuk manual unlock
      setTimeout(() => {
        handleDoorControl("locked");
      }, 5000); // 5 detik = 5000ms
    } else {
      result = await lockDoor();
    }
    // ... rest of function
  }
};
```

### 2. **SMART_DOOR_FIREBASE.md**

- ✅ Dokumentasi diperbarui dengan waktu baru
- ✅ Manual unlock section diperbarui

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

Sekarang semua unlock (manual dan accept request) memiliki timeout 5 detik untuk keamanan yang konsisten!
