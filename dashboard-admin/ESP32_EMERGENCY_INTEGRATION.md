# ESP32 Emergency Mode Integration

## 🚨 **Integrasi Emergency Mode dengan ESP32**

ESP32 sekarang terintegrasi dengan emergency mode dari dashboard admin. Ketika emergency mode aktif, semua metode akses di ESP32 akan diblokir.

## 🔧 **Perubahan pada ESP32 (esp322.ino)**

### **1. Variabel Emergency Mode**

```cpp
// 🚨 NEW: Emergency mode variables
bool emergencyMode = false;
unsigned long lastEmergencyCheck = 0;
```

### **2. Fungsi Check Emergency Mode**

```cpp
void checkEmergencyMode() {
  // Check emergency mode status every 1 second to avoid flooding Firebase
  if (millis() - lastEmergencyCheck < 1000) return;
  lastEmergencyCheck = millis();

  if (Firebase.getBool(firebaseData, "/logic_tables/door_status/emergency_mode")) {
    bool newEmergencyMode = firebaseData.boolData();

    if (newEmergencyMode != emergencyMode) {
      emergencyMode = newEmergencyMode;
      if (emergencyMode) {
        Serial.println("🚨 Emergency Mode ACTIVATED - All access methods BLOCKED");
        beepBuzzer(3); // 3 beeps to indicate emergency mode activation
      } else {
        Serial.println("✅ Emergency Mode DEACTIVATED - Access methods restored");
        beepBuzzer(1); // 1 beep to indicate emergency mode deactivation
      }
    }
  }
}
```

### **3. Blokir RFID Access**

```cpp
void handleRFID() {
  // ... RFID detection code ...

  // 🚨 NEW: Check emergency mode first - block all access if emergency mode is active
  if (emergencyMode) {
    Serial.println("🚨 Emergency Mode Active - RFID access BLOCKED");
    beepBuzzer(5); // 5 beeps to indicate emergency mode block
    mfrc522.PICC_HaltA();
    mfrc522.PCD_StopCrypto1();
    return;
  }

  // ... rest of RFID validation code ...
}
```

### **4. Blokir Touch 2 Direct Door Control**

```cpp
void handleTouch2DirectDoor() {
  // 🚨 NEW: Check emergency mode first - block all access if emergency mode is active
  if (emergencyMode) {
    Serial.println("🚨 Emergency Mode Active - Touch 2 access BLOCKED");
    beepBuzzer(5); // 5 beeps to indicate emergency mode block
    return;
  }

  // ... rest of touch 2 door control code ...
}
```

### **5. Blokir Guest Request (Touch 1)**

```cpp
void sendGuestRequest(String sensorId, String sensorName) {
  // 🚨 NEW: Check emergency mode first - block all access if emergency mode is active
  if (emergencyMode) {
    Serial.println("🚨 Emergency Mode Active - Guest request BLOCKED");
    beepBuzzer(5); // 5 beeps to indicate emergency mode block
    return;
  }

  // ... rest of guest request code ...
}
```

## 🔥 **Firebase Structure**

```
logic_tables/
  door_status/
    status: true/false (door lock status)
    emergency_mode: true/false (emergency mode status)
```

## 🎯 **Cara Kerja**

### **Normal Mode (emergency_mode = false):**

- ✅ RFID cards berfungsi normal
- ✅ Touch 1 (Guest request) berfungsi normal
- ✅ Touch 2 (Direct door control) berfungsi normal
- ✅ Face recognition berfungsi normal

### **Emergency Mode (emergency_mode = true):**

- ❌ RFID cards diblokir (5 beeps)
- ❌ Touch 1 (Guest request) diblokir (5 beeps)
- ❌ Touch 2 (Direct door control) diblokir (5 beeps)
- ❌ Face recognition diblokir
- ❌ Semua metode akses diblokir

## 🔊 **Audio Feedback**

### **Emergency Mode Activation:**

- 3 beeps pendek = Emergency mode diaktifkan

### **Emergency Mode Deactivation:**

- 1 beep pendek = Emergency mode dinonaktifkan

### **Access Blocked:**

- 5 beeps pendek = Akses diblokir karena emergency mode

## 📊 **Status Monitoring**

### **Web Interface:**

- Status emergency mode ditampilkan di web interface ESP32
- URL: `http://esp32-access.local` atau `http://[IP_ADDRESS]`

### **JSON Endpoint:**

- Endpoint: `/status`
- Field: `"emergency_mode": true/false`

## 🔄 **Real-time Updates**

- ESP32 memeriksa status emergency mode setiap 1 detik
- Perubahan status langsung diterapkan tanpa restart
- Audio feedback untuk setiap perubahan status

## ⚠️ **Keamanan**

1. **Emergency mode** hanya bisa diaktifkan dari dashboard admin
2. **Status emergency** tersimpan di Firebase Realtime Database
3. **Real-time sync** antara dashboard dan ESP32
4. **Audio feedback** untuk indikasi status
5. **Semua metode akses** diblokir saat emergency mode aktif

## 🚀 **Testing**

### **1. Test Normal Mode:**

1. Pastikan emergency mode = false di Firebase
2. Test RFID card - harus berfungsi normal
3. Test Touch 1 - harus berfungsi normal
4. Test Touch 2 - harus berfungsi normal

### **2. Test Emergency Mode:**

1. Aktifkan emergency mode dari dashboard admin
2. Test RFID card - harus diblokir (5 beeps)
3. Test Touch 1 - harus diblokir (5 beeps)
4. Test Touch 2 - harus diblokir (5 beeps)

### **3. Test Mode Switching:**

1. Aktifkan emergency mode - harus ada 3 beeps
2. Test akses - harus diblokir
3. Nonaktifkan emergency mode - harus ada 1 beep
4. Test akses - harus berfungsi normal

Emergency mode sekarang terintegrasi penuh dengan ESP32 untuk keamanan maksimal!


