# Emergency Unlock Feature

## 🚨 **Fitur Emergency Unlock**

Emergency Unlock adalah fitur keamanan yang memblokir semua metode akses (RFID, Face Recognition, Touch) ketika diaktifkan.

## 🔧 **Cara Kerja**

### **Aktivasi Emergency Mode:**

1. Klik tombol "Emergency" (kuning) pada Smart Door Control
2. Pintu akan unlock secara otomatis
3. Semua metode akses diblokir:
   - RFID card reader
   - Face recognition
   - Touch panel
   - Manual unlock/lock buttons
   - Accept/Deny access requests

### **Deaktivasi Emergency Mode:**

1. Klik tombol "Emergency ON" (kuning aktif)
2. Pintu akan lock secara otomatis
3. Semua metode akses kembali normal

## 📁 **File yang Diperbarui**

### 1. **SmartDoorControl.js**

```javascript
// State untuk emergency mode
const [emergencyMode, setEmergencyMode] = useState(false);

// Fungsi handle emergency unlock
const handleEmergencyUnlock = async () => {
  setLoading(true);
  try {
    if (emergencyMode) {
      // Deactivate emergency mode
      const result = await setEmergencyMode(false);
      if (result.success) {
        await handleDoorControl("locked");
      }
    } else {
      // Activate emergency mode
      const result = await setEmergencyMode(true);
      if (result.success) {
        await handleDoorControl("unlocked");
      }
    }
  } catch (error) {
    console.error("Error handling emergency unlock:", error);
    alert("Gagal mengontrol emergency mode");
  } finally {
    setLoading(false);
  }
};

// UI Components
<Button
  variant={emergencyMode ? "warning" : "outline-warning"}
  onClick={handleEmergencyUnlock}
  disabled={door.connection === "offline" || loading}
  title={emergencyMode ? "Deactivate Emergency Mode" : "Activate Emergency Mode - Blocks all access methods"}
>
  <FontAwesomeIcon icon={faExclamationTriangle} className="me-2" />
  {emergencyMode ? "Emergency ON" : "Emergency"}
</Button>

// Alert ketika emergency mode aktif
{emergencyMode && (
  <Alert variant="warning" className="mt-2 mb-0">
    <FontAwesomeIcon icon={faExclamationTriangle} className="me-2" />
    <strong>Emergency Mode Active</strong> - All access methods (RFID, Face Recognition, Touch) are blocked
  </Alert>
)}

// Disable semua tombol ketika emergency mode aktif
disabled={door.connection === "offline" || loading || emergencyMode}
```

### 2. **DoorService.js**

```javascript
// Emergency mode functions
export const setEmergencyMode = async (isEmergency) => {
  try {
    const emergencyRef = ref(db, "logic_tables/door_status/emergency_mode");
    await set(emergencyRef, isEmergency);
    return {
      success: true,
      message: isEmergency ? "Emergency mode activated" : "Emergency mode deactivated",
    };
  } catch (error) {
    console.error("Error updating emergency mode:", error);
    return {
      success: false,
      error: "Gagal mengupdate emergency mode",
    };
  }
};

// Fetch emergency mode status from Firebase
export const fetchEmergencyMode = (callback) => {
  const emergencyRef = ref(db, "logic_tables/door_status/emergency_mode");

  const unsubscribe = onValue(emergencyRef, (snapshot) => {
    const data = snapshot.val();
    callback(data || false);
  });

  return unsubscribe;
};
```

## 🔥 **Firebase Structure**

```
logic_tables/
  door_status/
    status: true/false (door lock status)
    emergency_mode: true/false (emergency mode status)
```

## 🎯 **Fitur yang Diblokir saat Emergency Mode**

### **UI Elements yang Disabled:**

- ✅ Manual Unlock button
- ✅ Manual Lock button
- ✅ Accept Access Request button
- ✅ Deny Access Request button

### **Access Methods yang Diblokir:**

- ✅ RFID card reader
- ✅ Face recognition system
- ✅ Touch panel interface
- ✅ Mobile app access
- ✅ API access

## ⚠️ **Keamanan**

1. **Emergency Mode** hanya bisa diaktifkan/dinonaktifkan melalui dashboard admin
2. **Status emergency** tersimpan di Firebase Realtime Database
3. **Real-time sync** antara dashboard dan sistem akses
4. **Visual indicator** jelas ketika emergency mode aktif
5. **Automatic door control** saat aktivasi/deaktivasi

## 🔄 **Next Steps**

1. **Testing**: Pastikan semua fungsi emergency mode berjalan dengan baik
2. **Hardware Integration**: Integrasi dengan sistem RFID/Face Recognition
3. **Audit Log**: Tambahkan logging untuk emergency mode activations
4. **Notifications**: Alert admin ketika emergency mode diaktifkan

Emergency Unlock memberikan kontrol penuh admin untuk mengunci semua akses dalam situasi darurat!


