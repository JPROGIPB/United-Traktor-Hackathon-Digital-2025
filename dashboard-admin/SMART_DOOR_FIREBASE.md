# Smart Door Control - Firebase Integration

## 🔧 **Perubahan yang Dilakukan**

### 1. **Mengurangi dari 2 Pintu menjadi 1 Pintu**

- **Sebelum**: Pintu Utama + Pintu Server Room
- **Sesudah**: Hanya Pintu Utama saja

### 2. **Integrasi Firebase Realtime Database**

- **Path**: `logic_tables/door_status/status`
- **Logic**:
  - `false` = Pintu Terkunci (Locked)
  - `true` = Pintu Terbuka (Unlocked)

### 3. **Real-time Updates**

- Status pintu diupdate secara real-time dari Firebase
- Perubahan status langsung terlihat di UI
- Tidak perlu refresh halaman

## 🏗️ **Struktur Firebase Database**

```json
{
  "logic_tables": {
    "door_status": {
      "status": false // false = locked, true = unlocked
    }
  }
}
```

## 📁 **File yang Dibuat/Dimodifikasi**

### 1. **DoorService.js** (Baru)

```javascript
// Service untuk mengelola door status di Firebase
export const fetchDoorStatus = (callback) => {
  const doorStatusRef = ref(db, "logic_tables/door_status/status");
  return onValue(doorStatusRef, callback);
};

export const lockDoor = async () => {
  return await updateDoorStatus(false);
};

export const unlockDoor = async () => {
  return await updateDoorStatus(true);
};
```

### 2. **SmartDoorControl.js** (Dimodifikasi)

- Mengurangi dari array `doors` menjadi single `door`
- Menambahkan `doorStatus` state untuk Firebase
- Menambahkan `loading` state untuk UI feedback
- Mengintegrasikan Firebase listener

## 🔄 **Flow Kerja**

### 1. **Inisialisasi**

```javascript
useEffect(() => {
  const unsubscribe = fetchDoorStatus((status) => {
    setDoorStatus(status);
    setDoor((prev) => ({
      ...prev,
      status: status ? "unlocked" : "locked",
    }));
  });
  return () => unsubscribe();
}, []);
```

### 2. **Lock Door**

```javascript
const handleDoorControl = async (action) => {
  setLoading(true);
  try {
    let result;
    if (action === "unlocked") {
      result = await unlockDoor(); // Set Firebase ke true
    } else {
      result = await lockDoor(); // Set Firebase ke false
    }

    if (result.success) {
      // Status akan diupdate otomatis melalui Firebase listener
      console.log(result.message);
    }
  } catch (error) {
    alert("Gagal mengontrol pintu");
  } finally {
    setLoading(false);
  }
};
```

### 3. **Real-time Updates**

- Firebase listener mendengarkan perubahan di `logic_tables/door_status/status`
- Ketika nilai berubah, UI otomatis terupdate
- Tidak perlu manual refresh atau polling

## 🎯 **Fitur yang Dipertahankan**

### 1. **Door Control**

- ✅ Lock/Unlock button
- ✅ Real-time status display
- ✅ Loading state
- ✅ Connection status

### 2. **Access Management**

- ✅ Pending requests
- ✅ Accept/Deny functionality
- ✅ Access history
- ✅ Quick stats

### 3. **UI/UX**

- ✅ Responsive design
- ✅ Modal untuk detail pintu
- ✅ Access history modal
- ✅ Real-time updates

## 📊 **Data Structure**

### 1. **Door Object**

```javascript
const door = {
  id: 1,
  name: "Pintu Utama",
  location: "Lobby Utama",
  status: "locked", // 'locked' atau 'unlocked'
  accessLevel: "Level 2+",
  lastAccess: "2024-01-15 14:30:00",
  lastUser: "John Doe (EMP001)",
  batteryLevel: 85,
  connection: "online",
};
```

### 2. **Firebase Status**

```javascript
// Firebase: logic_tables/door_status
status: false = Pintu Terkunci
status: true  = Pintu Terbuka
emergency_mode: false = Normal Mode
emergency_mode: true  = Emergency Mode (Block All Access)
```

## 🔧 **Testing**

### 1. **Manual Testing**

1. Buka Smart Door Control
2. Klik "Unlock" - Firebase harus berubah ke `true`
3. Klik "Lock" - Firebase harus berubah ke `false`
4. Status UI harus update secara real-time

### 2. **Firebase Console**

1. Buka Firebase Console
2. Navigate ke Realtime Database
3. Lihat path `logic_tables/door_status/status`
4. Nilai harus berubah sesuai aksi di UI

### 3. **Real-time Testing**

1. Buka 2 browser/tab
2. Di tab 1: Klik Unlock
3. Di tab 2: Status harus berubah otomatis
4. Tidak perlu refresh halaman

## 🚀 **Keuntungan**

### 1. **Real-time Updates**

- Status pintu terupdate secara real-time
- Multiple user bisa melihat status yang sama
- Tidak perlu polling atau refresh

### 2. **Simplified Architecture**

- Hanya 1 pintu untuk fokus
- Logic yang lebih sederhana
- Maintenance yang lebih mudah

### 3. **Firebase Integration**

- Data tersimpan di cloud
- Real-time synchronization
- Scalable untuk multiple devices

## 📝 **Cara Penggunaan**

### 1. **Lock Door**

- Klik tombol "Lock" (merah)
- Firebase `logic_tables/door_status/status` berubah ke `false`
- UI menampilkan status "Terkunci"

### 2. **Unlock Door**

- Klik tombol "Unlock" (hijau)
- Firebase `logic_tables/door_status/status` berubah ke `true`
- UI menampilkan status "Terbuka"
- **Auto-lock setelah 5 detik**

### 3. **Access Requests**

- Pending requests tetap berfungsi
- Accept request akan unlock door selama 5 detik
- Deny request tidak mengubah status door

### 4. **Emergency Unlock**

- Klik tombol "Emergency" (kuning)
- Pintu akan unlock secara otomatis
- **Semua metode akses diblokir** (RFID, Face Recognition, Touch)
- Klik "Emergency ON" untuk deaktivasi
- Pintu akan lock dan akses kembali normal

## 🔄 **Next Steps**

1. **Testing**: Pastikan semua fungsi berjalan dengan baik
2. **Firebase Setup**: Pastikan Firebase Realtime Database sudah dikonfigurasi
3. **ESP Integration**: Hubungkan dengan ESP32/ESP8266 untuk kontrol fisik
4. **Monitoring**: Tambahkan logging untuk audit trail

Semua perubahan telah diimplementasikan dan Smart Door Control sekarang terintegrasi dengan Firebase Realtime Database!
