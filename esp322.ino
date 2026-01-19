#include <SPI.h>
#include <MFRC522.h>
#include <WiFi.h>
#include <FirebaseESP32.h>
#include <ESPmDNS.h>
#include <WiFiUdp.h>
#include <ArduinoOTA.h>
#include <WebServer.h>
#include <Update.h>
#include <WiFiClientSecure.h>
#include <time.h>

// ==================== PIN CONFIGURATION ====================
#define SS_PIN 5
#define RST_PIN 22
#define TOUCH_PIN_1 13
#define TOUCH_PIN_2 12      // Direct solenoid control only
#define RELAY_PIN 14
#define BUZZER_PIN 27
#define BATTERY_PIN 34

// ==================== NETWORK CONFIGURATION ====================
const char* ssid = "Jul";
const char* password = "11223344";
const char* dnsName = "esp32-access";

// NTP servers for real time
const char* ntpServer = "pool.ntp.org";
const long  gmtOffset_sec = 7 * 3600; // adjust to your timezone (example: GMT+7)
const int   daylightOffset_sec = 0;

// ==================== WEB OTA AUTH ====================
const char* WEB_OTA_USER = "admin";
const char* WEB_OTA_PASS = "admin123";

// ==================== FIREBASE CONFIGURATION ====================
#define FIREBASE_HOST "merdekateam-hackaton-default-rtdb.asia-southeast1.firebasedatabase.app"
#define FIREBASE_AUTH "ft81YERMXkAda3IRvj27QHm7XWLF5QlkBKwd5KDk"

// ==================== TIMING CONSTANTS ====================
const unsigned long relayDuration = 5000;
const unsigned long faceRecoTimeout = 30000;    // 30s untuk menunggu face recognition
const unsigned long batteryUpdateInterval = 10000;
const unsigned long logicCheckInterval = 500;

// ==================== BATTERY CONFIG ====================
// Voltage Sensor Module: 0-25V input, output ke ESP32 pin 34
// KALIBRASI: Jika voltage real = 12V tapi terbaca 7.8V
// Maka ratio perlu disesuaikan: (12.0 / 7.8) × 5.0 = 7.69
// ATAU bisa juga sensor Anda punya ratio berbeda
const float REF_VOLTAGE = 3.3;              // ESP32 ADC reference voltage
const int ADC_RESOLUTION = 4095;            // 12-bit ADC (0-4095)
// Calibrated voltage divider ratio. Measured: battery ~12.62V, ADC pin reads ~2.51V
// ratio = battery_voltage / adc_voltage => 12.62 / 2.51 ≈ 5.0259
const float VOLTAGE_DIVIDER_RATIO = 5.0259;   // Dikalibrasi berdasarkan pengukuran terbaru
const float MAX_BATTERY_VOLTAGE = 12.6;     // Battery 12V full charge
const float MIN_BATTERY_VOLTAGE = 10.5;     // Battery 12V minimum safe discharge

// ==================== GLOBAL OBJECTS ====================
MFRC522 mfrc522(SS_PIN, RST_PIN);
FirebaseData firebaseData;
FirebaseAuth auth;
FirebaseConfig config;


WebServer server(80);

// ==================== RFID + FACE RECOGNITION STATE ====================
enum ValidationState {
  IDLE,
  WAITING_FACE_RECO,    // Setelah RFID tap, tunggu face recognition
  FACE_RECO_MATCHED,     // Face reco UID match dengan RFID
  FACE_RECO_MISMATCH,    // Face reco UID tidak match (ambiguity)
  VALIDATION_TIMEOUT     // Face reco timeout
};

ValidationState currentState = IDLE;
String pendingRFID_UID = "";
String pendingRFID_UserName = "";
String pendingRFID_EmployeeId = "";
unsigned long rfidTapTime = 0;

String faceReco_UID = "";
String faceReco_UserName = "";
bool faceRecoReceived = false;

// ==================== GLOBAL VARIABLES ====================
String uidString;
unsigned long lastBatteryUpdate = 0;

bool relayState = false;
unsigned long relayStartTime = 0;
// Track when a manual/validation-driven open occurred so DB "lock" states
// don't immediately override a recent manual open. Measured in millis().
unsigned long lastManualOpenTime = 0;

float batteryVoltage = 0.0;
int batteryPercentage = 0;

bool emergencyMode = false;
unsigned long lastEmergencyCheck = 0;
// Emergency policy: when emergency active, firmware can either force-lock (default)
// or keep-unlocked for egress. Policy can be set from Firebase at
// /logic_tables/door_status/emergency_policy -> "lock" or "unlock"
bool emergencyKeepUnlocked = false; // runtime policy

// Email throttling: avoid sending SMTP email on every button press
unsigned long lastEmailSentAt = 0;
unsigned long emailCooldownMs = 60000; // default 60s cooldown between direct SMTP sends

// Semaphore untuk prevent race condition
bool isProcessingValidation = false;

// ==================== DEVICE MONITORING ====================
unsigned long lastDeviceInfoUpdate = 0;
const unsigned long deviceInfoUpdateInterval = 30000;
unsigned long bootTime = 0;
unsigned long lastHeapCheck = 0;
float avgCpuUsage = 0;
int wifiReconnectCount = 0;
unsigned long lastWifiCheck = 0;
bool lastWifiStatus = false;
// Device identification and command processing
String deviceMacKey = "";
unsigned long lastCommandCheck = 0;
const unsigned long commandCheckInterval = 2000; // ms
unsigned long lastProcessedCmdTs = 0;
// Poll door status (from dashboard UI) interval
unsigned long lastDoorStatusCheck = 0;
const unsigned long doorStatusCheckInterval = 1000; // ms

// Guest request rate-limiting
unsigned long lastGuestRequestTs = 0;
const unsigned long GUEST_REQUEST_COOLDOWN_MS = 30000; // 30s cooldown to avoid spam

// ==================== SMTP / EMAIL CONFIG ====================
// NOTE: Gmail requires an App Password (if using 2FA) or allowing less-secure access (deprecated).
// Recommended: create an App Password and use that value as SMTP_PASS.
const char* SMTP_SERVER = "smtp.gmail.com";
const int SMTP_PORT = 465; // SSL
const char* SMTP_USER = "teammerdeka86@gmail.com"; // sender Gmail address
const char* SMTP_PASS = "bslw bfia gvby puci"; // Gmail App Password (keep secret)
const char* EMAIL_FROM = "teammerdeka86@gmail.com"; // From header
const char* EMAIL_TO = "teammerdeka86@gmail.com"; // Destination email for guest requests

// Small struct to pass job data to a FreeRTOS task
struct EmailJob { String to; String subject; String body; };

// Forward declarations for SMTP
bool sendEmailSMTP(const String &to, const String &subject, const String &body);
void smtpTask(void* pvParameters);

// CPU usage calculation
unsigned long lastCpuMeasurement = 0;
unsigned long busyTime = 0;
unsigned long totalTime = 0;

// Loop frequency
float loopFrequency = 0;
unsigned long loopCount = 0;
unsigned long lastLoopFreqUpdate = 0;

// ==================== FORWARD DECLARATIONS ====================
void beepBuzzer(int count);
void handleTouch2DirectSolenoid();
bool ensureAuth();
void grantAccessWithLog(String rfidUID, String rfidName, String faceUID, String faceName, bool isAmbiguous);
void checkFaceRecognitionResponse();
void calibrationTick();
void handleCalibrateStart();
void handleCalibrateStatus();
// Email helper (writes a request to Firebase outbox so a cloud function or external service can send it)
void pushEmailRequestToFirebase(const String &subject, const String &body);

// ==================== SETUP FUNCTION ====================
void setup() {
  Serial.begin(115200);
  
  initializePins();
  initializeRFID();
  connectToWiFi();
  // Sync time via NTP so logs use real-world timestamps
  syncTime();
  initializeMDNS();
  initializeFirebase();
  setupWebServer();
  setupOTA();
  
  // Reset states
  Firebase.setBool(firebaseData, "/logic_tables/rfid_validation/waiting", false);
  Firebase.setString(firebaseData, "/logic_tables/rfid_validation/rfid_uid", "");
  Firebase.setString(firebaseData, "/logic_tables/face_recognition/face_uid", "");
  Firebase.setBool(firebaseData, "/logic_tables/face_recognition/validated", false);
  
  bootTime = millis();
  
  Serial.println("=======================================");
  Serial.println("ESP32 Access Control v3.0");
  Serial.println("NEW: RFID → Face Recognition Sequential");
  Serial.println("=======================================");
  Serial.println("Web: http://" + String(dnsName) + ".local");
  Serial.println("IP: " + WiFi.localIP().toString());
  Serial.println("=======================================");
  Serial.println("LOGIC:");
  Serial.println("1. RFID tap → Wait Face Recognition (30s)");
  Serial.println("2. Face UID match RFID → Grant Access");
  Serial.println("3. Face UID ≠ RFID → Grant with Ambiguity Log");
  Serial.println("4. Touch 2 → Direct Solenoid (Emergency blocks)");
  Serial.println("=======================================");
  
  beepBuzzer(2);
}

// ==================== DEVICE KEY / COMMAND HELPERS ====================
String buildDeviceKey() {
  if (deviceMacKey.length() > 0) return deviceMacKey;
  uint64_t mac = ESP.getEfuseMac();
  char buf[32];
  sprintf(buf, "%04X%08X", (uint16_t)((mac >> 32) & 0xFFFF), (uint32_t)(mac & 0xFFFFFFFF));
  deviceMacKey = String(buf);
  return deviceMacKey;
}

// Process a simple command string
void processCommand(const String &typ) {
  Serial.println("Processing command: " + typ);
  if (typ == "restart") {
    Serial.println("-> Restarting device now");
    // Mark this command as handled in both per-device and broadcast nodes so device
    // doesn't re-process the same restart after reboot. Retry a few times to give
    // Firebase a chance to accept the write before restarting.
    String key = buildDeviceKey();
    String perHandled = "/device_control/" + key + "/last_command/handled_by";
    String bcHandled = "/device_control/broadcast/last_command/handled/" + key;

    bool ok = false;
    int retries = 0;
    while (!ok && retries < 6) {
      ok = Firebase.setString(firebaseData, perHandled, key);
      if (!ok) {
        Serial.println("[CMD] Warning: failed to mark per-device command handled, retrying...");
        delay(200);
      }
      retries++;
    }
    bool bok = false;
    retries = 0;
    while (!bok && retries < 6) {
      bok = Firebase.setBool(firebaseData, bcHandled, true);
      if (!bok) {
        Serial.println("[CMD] Warning: failed to mark broadcast handled flag, retrying...");
        delay(200);
      }
      retries++;
    }

    // small pause to allow network flush
    delay(300);
    ESP.restart();
  } else if (typ == "open" || typ == "unlock") {
    // Open relay for relayDuration
    digitalWrite(RELAY_PIN, LOW);
    relayState = true;
    relayStartTime = millis();
    lastManualOpenTime = relayStartTime;
    // Log access (standardized)
    FirebaseJson j; 
    j.set("timestamp_ms", (unsigned long)millis());
    j.set("timestamp", (long)getEpochSeconds());
    j.set("device", buildDeviceKey());
    j.set("access_granted", true);
    j.set("method", "REMOTE_CMD");
    j.set("employeeId", "");
    j.set("name", "Remote Command");
    Firebase.pushJSON(firebaseData, "/access_logs", j);
    // Also push a human-readable notification so the dashboard Access Log can show it
    String msg = "Access granted to: Remote command (opened remotely)";
    pushNotification(msg);
    // update last_access under device_monitoring for dashboard
    {
      String key = buildDeviceKey();
      String laPath = "/device_monitoring/" + key + "/last_access";
      FirebaseJson la;
      la.set("granted", true);
      la.set("method", "REMOTE_CMD");
      la.set("name", "Remote Command");
      la.set("timestamp", (long)getEpochMillis());
      la.set("uid", "");
      Firebase.setJSON(firebaseData, laPath, la);
    }
    Serial.println("-> Remote open executed");
  } else if (typ == "lock") {
    digitalWrite(RELAY_PIN, HIGH);
    relayState = false;
    Serial.println("-> Remote lock executed");
  }
}

// Poll device_control per-device and broadcast last_command
void pollDeviceCommands() {
  if (millis() - lastCommandCheck < commandCheckInterval) return;
  lastCommandCheck = millis();

  String key = buildDeviceKey();
  // per-device
  String perPath = "/device_control/" + key + "/last_command";
  if (Firebase.getJSON(firebaseData, perPath)) {
    FirebaseJson &j = firebaseData.jsonObject();
    FirebaseJsonData jd;
    // Skip if this command has already been handled by this device (prevents re-processing after restart)
    if (j.get(jd, "handled_by")) {
      String handledBy = jd.to<String>();
      if (handledBy == key) {
        // Already handled by this device
        // Serial.println("[CMD] per-device command already handled by this device, skipping");
      } else {
        if (j.get(jd, "ts")) {
          unsigned long ts = (unsigned long)jd.to<int64_t>();
          if (ts > lastProcessedCmdTs) {
            if (j.get(jd, "type")) {
              String typ = jd.to<String>();
              // mark as handled by this device before executing so reboot won't re-run it
              Firebase.setString(firebaseData, perPath + "/handled_by", key);
              Serial.println("[CMD] Marked per-device command as handled by: " + key);
              // update local tracker
              lastProcessedCmdTs = ts;
              processCommand(typ);
            }
          }
        }
      }
    } else {
      // No handled_by present yet; process if newer
      if (j.get(jd, "ts")) {
        unsigned long ts = (unsigned long)jd.to<int64_t>();
        if (ts > lastProcessedCmdTs) {
          if (j.get(jd, "type")) {
            String typ = jd.to<String>();
            // mark as handled by this device before executing so reboot won't re-run it
            Firebase.setString(firebaseData, perPath + "/handled_by", key);
            Serial.println("[CMD] Marked per-device command as handled by: " + key);
            // update local tracker
            lastProcessedCmdTs = ts;
            processCommand(typ);
          }
        }
      }
    }
  }

  // broadcast
  String bcPath = "/device_control/broadcast/last_command";
  if (Firebase.getJSON(firebaseData, bcPath)) {
    FirebaseJson &jb = firebaseData.jsonObject();
    FirebaseJsonData jdb;
    // For broadcast commands, maintain a per-device handled flag under the broadcast node
    // so multiple devices don't clobber each other. Skip if already handled by this device.
    String handledFlagPath = bcPath + "/handled/" + key;
    bool alreadyHandled = false;
    if (Firebase.getBool(firebaseData, handledFlagPath)) {
      alreadyHandled = firebaseData.boolData();
    }
    if (alreadyHandled) {
      // Serial.println("[CMD] broadcast already handled for this device, skipping");
    } else {
      if (jb.get(jdb, "ts")) {
        unsigned long tsb = (unsigned long)jdb.to<int64_t>();
        if (tsb > lastProcessedCmdTs) {
          if (jb.get(jdb, "type")) {
            String typb = jdb.to<String>();
            // mark as handled for this device
            Firebase.setBool(firebaseData, handledFlagPath, true);
            Serial.println("[CMD] Marked broadcast command handled for device: " + key);
            lastProcessedCmdTs = tsb;
            processCommand(typb);
          }
        }
      }
    }
  }
}

// ==================== MAIN LOOP ====================
void loop() {
  ArduinoOTA.handle();
  
  static unsigned long lastWebServerCheck = 0;
  if (millis() - lastWebServerCheck >= 50) {
    server.handleClient();
    lastWebServerCheck = millis();
  }
  
  handleRelayTimer();
  handleTouchSensors();
  handleRFID();
  
  // NEW: Check face recognition response
  checkFaceRecognitionResponse();
  
  // Handle validation timeout
  if (currentState == WAITING_FACE_RECO && 
      millis() - rfidTapTime >= faceRecoTimeout) {
    Serial.println("⏰ Face recognition timeout!");
    currentState = VALIDATION_TIMEOUT;
    Firebase.setBool(firebaseData, "/logic_tables/rfid_validation/waiting", false);
    beepBuzzer(4);
    // Push a notification so the dashboard logs the denied access
    pushNotification("Access denied: Face recognition timeout for: " + pendingRFID_UserName);
    currentState = IDLE; // Reset to idle
  }
  
  if (millis() - lastBatteryUpdate >= batteryUpdateInterval) {
    updateBatteryStatus();
    lastBatteryUpdate = millis();
  }
  
  checkEmergencyMode();
  
  // Update device monitoring metrics
  calculateCpuUsage();
  calculateLoopFrequency();
  checkWifiStatus();
  
  if (millis() - lastDeviceInfoUpdate >= deviceInfoUpdateInterval) {
    sendDeviceInfoToFirebase();
    lastDeviceInfoUpdate = millis();
  }
  // Poll commands from DB
  pollDeviceCommands();

  // Poll door status set by dashboard UI
  if (millis() - lastDoorStatusCheck >= doorStatusCheckInterval) {
    lastDoorStatusCheck = millis();
    // read desired status from logic_tables/door_status/status
    if (Firebase.getBool(firebaseData, "/logic_tables/door_status/status")) {
      bool desired = firebaseData.boolData();
      // apply desired state: true => unlock (relay LOW active), false => lock (relay HIGH)
      unsigned long now = millis();
      // If the dashboard asks to unlock and we're locked, perform unlock
      if (desired && !relayState) {
        digitalWrite(RELAY_PIN, LOW);
        relayState = true;
        relayStartTime = now;
        lastManualOpenTime = relayStartTime; // record as manual-opened by DB command
        Serial.println("[DB] Door unlocked by dashboard state");
      }
      // If the dashboard asks to lock, ensure we don't immediately lock a door
      // that was just opened manually (touch or validation). Allow DB to lock
      // only if enough time passed since last manual open.
      else if (!desired && relayState) {
        const unsigned long bufferMs = 200; // small buffer to avoid race
        if (now - lastManualOpenTime >= (relayDuration + bufferMs)) {
          digitalWrite(RELAY_PIN, HIGH);
          relayState = false;
          Serial.println("[DB] Door locked by dashboard state");
        } else {
          Serial.println("[DB] Lock request ignored due to recent manual open");
        }
      }
    }
  }

  // Calibration tick (non-blocking)
  calibrationTick();
  
  delay(50);
}

// ==================== INITIALIZATION ====================
void initializePins() {
  pinMode(RELAY_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(TOUCH_PIN_1, INPUT);
  pinMode(TOUCH_PIN_2, INPUT);
  pinMode(BATTERY_PIN, INPUT);
  digitalWrite(RELAY_PIN, HIGH);  // Relay OFF (active LOW)
  digitalWrite(BUZZER_PIN, LOW);
  Serial.println("✓ Pins initialized");
}

void initializeRFID() {
  SPI.begin();
  mfrc522.PCD_Init();
  delay(4);
  mfrc522.PCD_DumpVersionToSerial();
  Serial.println("✓ RFID initialized");
}

void connectToWiFi() {
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  
  int timeout = 0;
  while (WiFi.status() != WL_CONNECTED && timeout < 20) {
    delay(500);
    Serial.print(".");
    timeout++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✓ WiFi connected: " + WiFi.localIP().toString());
  } else {
    Serial.println("\n❌ WiFi connection failed");
  }
}

void initializeMDNS() {
  if (!MDNS.begin(dnsName)) {
    Serial.println("❌ MDNS failed");
    return;
  }
  Serial.println("✓ mDNS: http://" + String(dnsName) + ".local");
  MDNS.addService("http", "tcp", 80);
}

void initializeFirebase() {
  config.host = FIREBASE_HOST;
  config.signer.tokens.legacy_token = FIREBASE_AUTH;
  Firebase.reconnectNetwork(true);
  Firebase.begin(&config, &auth);
  Serial.println("✓ Firebase initialized");
}

void setupOTA() {
  ArduinoOTA.setHostname(dnsName);
  ArduinoOTA.setPassword("admin123");
  ArduinoOTA.setPort(3232);
  
  ArduinoOTA.onStart([]() {
    Serial.println("🚀 OTA Start");
    beepBuzzer(1);
  });
  
  ArduinoOTA.onEnd([]() {
    Serial.println("\n✅ OTA Complete");
    beepBuzzer(2);
    // Record OTA completion to firebase outbox so an external service may notify admins
    pushEmailRequestToFirebase("OTA Complete: ESP32", "Device OTA finished successfully. Device: " + buildDeviceKey());
  });
  
  ArduinoOTA.onError([](ota_error_t error) {
    Serial.printf("❌ OTA Error[%u]\n", error);
    beepBuzzer(5);
  });
  
  ArduinoOTA.begin();
  Serial.println("✓ OTA ready");
}

// ==================== WEB SERVER ====================
bool ensureAuth() {
  if (!server.authenticate(WEB_OTA_USER, WEB_OTA_PASS)) {
    server.requestAuthentication();
    return false;
  }
  return true;
}

void setupWebServer() {
  server.on("/status", HTTP_GET, handleStatusEndpoint);
  server.on("/calibrate/start", HTTP_GET, handleCalibrateStart);
  server.on("/calibrate/status", HTTP_GET, handleCalibrateStatus);
  server.on("/upload", HTTP_POST, handleUploadComplete, handleUploadData);
  server.on("/restart", HTTP_GET, handleRestartEndpoint);
  server.on("/", HTTP_GET, handleMainPage);
  
  server.onNotFound([](){
    if (!ensureAuth()) return;
    server.send(404, "text/plain", "Not Found");
  });
  
  server.begin();
  Serial.println("✓ Web server started");
}

void handleStatusEndpoint() {
  if (!ensureAuth()) return;
  
  String stateStr = "IDLE";
  if (currentState == WAITING_FACE_RECO) stateStr = "WAITING_FACE";
  else if (currentState == FACE_RECO_MATCHED) stateStr = "MATCHED";
  else if (currentState == FACE_RECO_MISMATCH) stateStr = "MISMATCH";
  else if (currentState == VALIDATION_TIMEOUT) stateStr = "TIMEOUT";
  
  String json = "{";
  json += "\"device\":\"ESP32 Access v3.0\",";
  json += "\"ip\":\"" + WiFi.localIP().toString() + "\",";
  json += "\"uptime\":" + String(millis()) + ",";
  json += "\"free_heap\":" + String(ESP.getFreeHeap()) + ",";
  json += "\"relay_state\":" + String(relayState) + ",";
  json += "\"battery_voltage\":" + String(batteryVoltage, 2) + ",";
  json += "\"battery_percentage\":" + String(batteryPercentage) + ",";
  json += "\"emergency_mode\":" + String(emergencyMode) + ",";
  json += "\"validation_state\":\"" + stateStr + "\",";
  json += "\"pending_rfid_uid\":\"" + pendingRFID_UID + "\",";
  json += "\"pending_rfid_user\":\"" + pendingRFID_UserName + "\"";
  json += "}";
  
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", json);
}

void handleUploadComplete() {
  server.sendHeader("Connection", "close");
  if (Update.hasError()) {
    server.send(200, "text/plain", "FAIL");
  } else {
    server.send(200, "text/plain", "OK");
  }
  delay(1000);
  ESP.restart();
}

void handleUploadData() {
  HTTPUpload& upload = server.upload();
  if (!server.authenticate(WEB_OTA_USER, WEB_OTA_PASS)) {
    return server.requestAuthentication();
  }
  
  if (upload.status == UPLOAD_FILE_START) {
    Serial.println("🚀 Upload: " + upload.filename);
    if (!Update.begin(UPDATE_SIZE_UNKNOWN)) {
      Update.printError(Serial);
    }
  } else if (upload.status == UPLOAD_FILE_WRITE) {
    Update.write(upload.buf, upload.currentSize);
  } else if (upload.status == UPLOAD_FILE_END) {
    if (Update.end(true)) {
      Serial.println("✅ Upload OK");
    } else {
      Update.printError(Serial);
    }
  }
}

void handleRestartEndpoint() {
  if (!ensureAuth()) return;
  server.send(200, "text/plain", "Restarting...");
  delay(1000);
  ESP.restart();
}

void handleMainPage() {
  if (!ensureAuth()) return;
  
  String html = "<!DOCTYPE html><html><head>";
  html += "<meta charset='utf-8'/><meta name='viewport' content='width=device-width,initial-scale=1'/>";
  html += "<title>ESP32 Access v3.0</title>";
  html += "<style>body{font-family:Arial;margin:20px;background:#f5f5f5} .container{max-width:900px;margin:0 auto;background:#fff;padding:20px;border-radius:8px} h2{color:#333} .info{background:#e7f3ff;padding:10px;border-radius:6px;margin-bottom:12px} button{padding:8px 12px;border-radius:6px;border:1px solid #ccc;background:#4CAF50;color:#fff;cursor:pointer} table{width:100%;border-collapse:collapse;margin-top:12px} th,td{padding:8px;border:1px solid #ddd;text-align:left} .status-ok{color:green;font-weight:bold} .status-fail{color:red;font-weight:bold} .center{text-align:center}</style>";
  html += "</head><body><div class='container'>";
  html += "<h2>ESP32 Access Control v3.0</h2>";
  html += "<div class='info'><strong>IP:</strong> " + WiFi.localIP().toString();
  html += " &nbsp; <strong>Battery:</strong> " + String(batteryPercentage) + "%";
  html += " &nbsp; <strong>Emergency:</strong> " + String(emergencyMode ? "ACTIVE" : "OFF");
  html += "</div>";

  // Calibration controls
  html += "<h3>Device Calibration</h3>";
  html += "<div><button id='startCal'>Start Calibration</button> <span id='calStatus' style='margin-left:12px'>Idle</span></div>";
  html += "<table><thead><tr><th>Component</th><th>Status</th></tr></thead><tbody>";
  html += "<tr><td>RFID Reader (tap card)</td><td id='st_rfid'>-</td></tr>";
  html += "<tr><td>Touch Sensor 1</td><td id='st_touch1'>-</td></tr>";
  html += "<tr><td>Touch Sensor 2</td><td id='st_touch2'>-</td></tr>";
  html += "<tr><td>Webcam / Face Recognition</td><td id='st_webcam'>-</td></tr>";
  html += "<tr><td>Relay (pulse)</td><td id='st_relay'>-</td></tr>";
  html += "</tbody></table>";
  html += "<div style='margin-top:10px'><strong>Overall:</strong> <span id='st_overall'>-</span></div>";

  // OTA form
  html += "<h3>OTA Update</h3>";
  html += "<form method='POST' action='/upload' enctype='multipart/form-data'>";
  html += "<input type='file' name='update' accept='.bin' required>";
  html += "<input type='submit' value='Upload'>";
  html += "</form>";

  // JS for polling and control (split into safe concatenated strings)
  html += "<script>";
  html += "const startBtn = document.getElementById('startCal');";
  html += "const stR = document.getElementById('st_rfid');";
  html += "const stT1 = document.getElementById('st_touch1');";
  html += "const stT2 = document.getElementById('st_touch2');";
  html += "const stW = document.getElementById('st_webcam');";
  html += "const stRel = document.getElementById('st_relay');";
  html += "const stOverall = document.getElementById('st_overall');";
  html += "const calStatus = document.getElementById('calStatus');";
  html += "let pollInterval = null;";
  html += "function updateUI(obj) {";
  html += "  calStatus.textContent = obj.calibrating ? ('Running (step ' + obj.step + ')') : 'Idle';";
  html += "  stR.textContent = obj.rfid ? 'OK' : '-';";
  html += "  stR.className = obj.rfid ? 'status-ok' : '';";
  html += "  stT1.textContent = obj.touch1 ? 'OK' : '-';";
  html += "  stT1.className = obj.touch1 ? 'status-ok' : '';";
  html += "  stT2.textContent = obj.touch2 ? 'OK' : '-';";
  html += "  stT2.className = obj.touch2 ? 'status-ok' : '';";
  html += "  stW.textContent = obj.webcam ? 'OK' : '-';";
  html += "  stW.className = obj.webcam ? 'status-ok' : '';";
  html += "  stRel.textContent = obj.relay ? 'OK' : '-';";
  html += "  stRel.className = obj.relay ? 'status-ok' : '';";
  html += "  stOverall.textContent = obj.score_percent ? obj.score_percent + '%' : '-';";
  html += "}";
  html += "function fetchStatus(){";
  html += "  fetch('/calibrate/status',{method:'GET'})";
  html += "    .then(function(r){ return r.json(); })";
  html += "    .then(function(obj){ updateUI(obj); })";
  html += "    .catch(function(e){ console.log(e); });";
  html += "}";
  html += "startBtn.addEventListener('click', function(){";
  html += "  fetch('/calibrate/start',{method:'GET'})";
  html += "    .then(function(){ if (!pollInterval) pollInterval = setInterval(fetchStatus, 1000); })";
  html += "    .catch(function(e){ console.log(e); });";
  html += "});";
  html += "// start polling to show realtime status";
  html += "if (!pollInterval) pollInterval = setInterval(fetchStatus, 1000);";
  html += "</script>";

  html += "</div></body></html>";
  server.send(200, "text/html", html);
}
// Note: handleMainPage updated to include calibration UI

// ==================== CALIBRATION STATE ====================
bool calibrating = false;
unsigned long calStartTime = 0;
unsigned long calStepStart = 0;
int calStep = 0; // 1..5
const unsigned long CAL_STEP_TIMEOUT = 8000; // ms per step
bool cal_rfid_ok = false;
bool cal_touch1_ok = false;
bool cal_touch2_ok = false;
bool cal_webcam_ok = false;
bool cal_relay_ok = false;
bool cal_relay_pulsing = false;
unsigned long cal_relay_pulse_start = 0;
const unsigned long CAL_RELAY_PULSE_MS = 500;

void handleCalibrateStart() {
  if (!ensureAuth()) return;
  if (!calibrating) {
    calibrating = true;
    calStartTime = millis();
    calStep = 1;
    calStepStart = millis();
    cal_rfid_ok = cal_touch1_ok = cal_touch2_ok = cal_webcam_ok = false;
    // Kickoff first beep
    beepBuzzer(1);
  }
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", "{\"started\":true}");
}

void handleCalibrateStatus() {
  if (!ensureAuth()) return;
  String json = "{";
  json += "\"calibrating\": " + String(calibrating ? "true" : "false") + ",";
  json += "\"step\": " + String(calStep) + ",";
  json += "\"rfid\": " + String(cal_rfid_ok ? "true" : "false") + ",";
  json += "\"touch1\": " + String(cal_touch1_ok ? "true" : "false") + ",";
  json += "\"touch2\": " + String(cal_touch2_ok ? "true" : "false") + ",";
  json += "\"webcam\": " + String(cal_webcam_ok ? "true" : "false") + ",";
  json += "\"relay\": " + String(cal_relay_ok ? "true" : "false") + ",";
  // compute score_percent on the fly
  int passed = (cal_rfid_ok ? 1 : 0) + (cal_touch1_ok ? 1 : 0) + (cal_touch2_ok ? 1 : 0) + (cal_webcam_ok ? 1 : 0) + (cal_relay_ok ? 1 : 0);
  int percent = (passed * 100) / 5;
  json += "\"score_percent\": " + String(percent);
  json += "}";
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", json);
}

// Minimal non-blocking calibration tick called from loop()
void calibrationTick() {
  if (!calibrating) return;
  unsigned long now = millis();

  // Step timeouts and behavior
  if (calStep == 1) {
    // RFID check: beep already emitted on step start; wait for a tap
    // Check for card present
    if (mfrc522.PICC_IsNewCardPresent() && mfrc522.PICC_ReadCardSerial()) {
      // mark OK
      cal_rfid_ok = true;
      // consume card
      mfrc522.PICC_HaltA();
      mfrc522.PCD_StopCrypto1();
    }
    if (cal_rfid_ok || now - calStepStart >= CAL_STEP_TIMEOUT) {
      // move to next step
      calStep = 2;
      calStepStart = now;
      beepBuzzer(2);
    }
  } else if (calStep == 2) {
    // Touch sensor 1 check (TOUCH_PIN_1)
    int state = digitalRead(TOUCH_PIN_1);
    if (state == HIGH) cal_touch1_ok = true;
    if (cal_touch1_ok || now - calStepStart >= CAL_STEP_TIMEOUT) {
      calStep = 3;
      calStepStart = now;
      beepBuzzer(3);
    }
  } else if (calStep == 3) {
    // Touch sensor 2 check (TOUCH_PIN_2)
    int state = digitalRead(TOUCH_PIN_2);
    if (state == HIGH) cal_touch2_ok = true;
    if (cal_touch2_ok || now - calStepStart >= CAL_STEP_TIMEOUT) {
      calStep = 4;
      calStepStart = now;
      beepBuzzer(4);
    }
  } else if (calStep == 4) {
    // Webcam/Face recognition: check for any response on /logic_tables/face_recognition
    bool gotFace = false;
    // Try read face_uid or validated
    if (Firebase.getString(firebaseData, "/logic_tables/face_recognition/face_uid")) {
      String fu = firebaseData.stringData();
      if (fu.length() > 0) gotFace = true;
    }
    if (!gotFace) {
      if (Firebase.getBool(firebaseData, "/logic_tables/face_recognition/validated")) {
        if (firebaseData.boolData()) gotFace = true;
      }
    }
    if (gotFace) cal_webcam_ok = true;
    if (cal_webcam_ok || now - calStepStart >= CAL_STEP_TIMEOUT) {
      // advance to relay test step
      calStep = 5;
      calStepStart = now;
      // prepare relay pulse
      cal_relay_ok = false;
      cal_relay_pulsing = false;
      // beep for relay step (5 -> use 1 extra beep pattern)
      beepBuzzer(1);
    }
  }
  else if (calStep == 5) {
    // Relay test: pulse relay for short duration and detect state change
    if (!cal_relay_pulsing) {
      // start pulse: activate relay (LOW active)
      digitalWrite(RELAY_PIN, LOW);
      cal_relay_pulsing = true;
      cal_relay_pulse_start = now;
    } else {
      // check if pulse duration elapsed
      if (now - cal_relay_pulse_start >= CAL_RELAY_PULSE_MS) {
        // stop pulse
        digitalWrite(RELAY_PIN, HIGH);
        // we consider relay OK if we were able to pulse (assume hardware wiring)
        cal_relay_ok = true;
        // finish calibration
        calibrating = false;
        calStep = 0;
        // write summary to firebase
        String key = buildDeviceKey();
        String basePath = "/device_monitoring/" + key + "/calibration";
        Firebase.setBool(firebaseData, basePath + "/rfid", cal_rfid_ok);
        Firebase.setBool(firebaseData, basePath + "/touch1", cal_touch1_ok);
        Firebase.setBool(firebaseData, basePath + "/touch2", cal_touch2_ok);
        Firebase.setBool(firebaseData, basePath + "/webcam", cal_webcam_ok);
        Firebase.setBool(firebaseData, basePath + "/relay", cal_relay_ok);
        int passed = (cal_rfid_ok ? 1 : 0) + (cal_touch1_ok ? 1 : 0) + (cal_touch2_ok ? 1 : 0) + (cal_webcam_ok ? 1 : 0) + (cal_relay_ok ? 1 : 0);
        int percent = (passed * 100) / 5;
  Firebase.setInt(firebaseData, basePath + "/score_percent", percent);
  Firebase.setInt(firebaseData, basePath + "/timestamp_ms", (unsigned long)millis());
  Firebase.setInt(firebaseData, basePath + "/timestamp", (long)getEpochSeconds());
      }
    }
  }
}

// ==================== BATTERY ====================
float readBatteryVoltage() {
  int rawADC = analogRead(BATTERY_PIN);
  float voltage = (rawADC * REF_VOLTAGE / ADC_RESOLUTION) * VOLTAGE_DIVIDER_RATIO;
  
  // Debug output every read
  Serial.println("📊 Battery ADC: " + String(rawADC) + " → " + String(voltage, 2) + "V");
  
  return voltage;
}

int calculateBatteryPercentage(float voltage) {
  if (voltage >= MAX_BATTERY_VOLTAGE) return 100;
  if (voltage <= MIN_BATTERY_VOLTAGE) return 0;
  
  int percent = (int)((voltage - MIN_BATTERY_VOLTAGE) * 100 / (MAX_BATTERY_VOLTAGE - MIN_BATTERY_VOLTAGE));
  
  // Clamp to 0-100 range
  if (percent < 0) percent = 0;
  if (percent > 100) percent = 100;
  
  return percent;
}

void updateBatteryStatus() {
  batteryVoltage = readBatteryVoltage();
  batteryPercentage = calculateBatteryPercentage(batteryVoltage);
  
  // Battery data sekarang dikirim bersama device monitoring
  Serial.println("Battery: " + String(batteryVoltage, 2) + "V (" + String(batteryPercentage) + "%)");

  // Write to per-device monitoring path
  String key = buildDeviceKey();
  String base = "/device_monitoring/" + key + "/battery";
  Firebase.setFloat(firebaseData, base + "/voltage", batteryVoltage);
  Firebase.setInt(firebaseData, base + "/percentage", batteryPercentage);
  Firebase.setInt(firebaseData, base + "/timestamp_ms", (unsigned long)millis());
  Firebase.setInt(firebaseData, base + "/timestamp", (long)getEpochSeconds());
}

// ==================== CPU & MEMORY MONITORING ====================
void calculateCpuUsage() {
  unsigned long currentTime = millis();
  unsigned long deltaTime = currentTime - lastCpuMeasurement;
  
  if (deltaTime >= 1000) { // Calculate every second
    float cpuBusy = (float)busyTime / deltaTime * 100.0;
    avgCpuUsage = (avgCpuUsage * 0.7) + (cpuBusy * 0.3); // Moving average
    
    busyTime = 0;
    lastCpuMeasurement = currentTime;
  }
}

void calculateLoopFrequency() {
  loopCount++;
  unsigned long currentTime = millis();
  
  if (currentTime - lastLoopFreqUpdate >= 1000) {
    loopFrequency = (float)loopCount / ((currentTime - lastLoopFreqUpdate) / 1000.0);
    loopCount = 0;
    lastLoopFreqUpdate = currentTime;
  }
}

void checkWifiStatus() {
  unsigned long currentTime = millis();
  
  if (currentTime - lastWifiCheck >= 5000) {
    bool currentWifiStatus = (WiFi.status() == WL_CONNECTED);
    
    if (!currentWifiStatus && lastWifiStatus) {
      wifiReconnectCount++;
      Serial.println("WiFi disconnected! Reconnect count: " + String(wifiReconnectCount));
    }
    
    lastWifiStatus = currentWifiStatus;
    lastWifiCheck = currentTime;
  }
}

String getWifiQuality() {
  int rssi = WiFi.RSSI();
  if (rssi > -50) return "Excellent";
  else if (rssi > -60) return "Good";
  else if (rssi > -70) return "Fair";
  else return "Poor";
}

String getDeviceHealth() {
  float heapUsage = ((float)(ESP.getHeapSize() - ESP.getFreeHeap()) / ESP.getHeapSize()) * 100;
  
  if (heapUsage < 50 && avgCpuUsage < 50 && WiFi.RSSI() > -70) {
    return "Excellent";
  } else if (heapUsage < 70 && avgCpuUsage < 70 && WiFi.RSSI() > -80) {
    return "Good";
  } else if (heapUsage < 85 && avgCpuUsage < 85) {
    return "Fair";
  } else {
    return "Poor";
  }
}

void sendDeviceInfoToFirebase() {
  Serial.println("📊 Sending device info to Firebase...");
  
  // Calculate uptime
  unsigned long uptimeSeconds = millis() / 1000;
  unsigned long uptimeDays = uptimeSeconds / 86400;
  unsigned long uptimeHours = (uptimeSeconds % 86400) / 3600;
  unsigned long uptimeMinutes = (uptimeSeconds % 3600) / 60;
  
  // Memory information
  uint32_t totalHeap = ESP.getHeapSize();
  uint32_t freeHeap = ESP.getFreeHeap();
  uint32_t usedHeap = totalHeap - freeHeap;
  float heapUsagePercent = ((float)usedHeap / totalHeap) * 100;
  uint32_t maxAllocHeap = ESP.getMaxAllocHeap();
  float heapFragmentation = 100.0 - ((float)maxAllocHeap / freeHeap * 100.0);
  
  // Flash information
  uint32_t totalFlash = ESP.getFlashChipSize();
  uint32_t usedFlash = ESP.getSketchSize();
  uint32_t freeFlash = ESP.getFreeSketchSpace();
  float flashUsagePercent = ((float)usedFlash / totalFlash) * 100;
  
  // Network information
  String wifiQuality = getWifiQuality();
  String deviceHealth = getDeviceHealth();
  
  String key = buildDeviceKey();
  String basePath = "/device_monitoring/" + key;
  
  // METODE SEPERTI KODE ASLI: Individual Firebase calls
  // Lebih reliable untuk library versi lama
  
  // Device Info
  if (Firebase.setString(firebaseData, basePath + "/device_name", "ESP32 Access Control v3.0")) {
    Serial.println("✓ Device name updated");
  } else {
    Serial.println("❌ Device name failed: " + firebaseData.errorReason());
  }
  
  Firebase.setString(firebaseData, basePath + "/mac_address", WiFi.macAddress());
  Firebase.setString(firebaseData, basePath + "/ip_address", WiFi.localIP().toString());
  Firebase.setString(firebaseData, basePath + "/firmware_version", "v3.0.0");
  Firebase.setString(firebaseData, basePath + "/dns_name", String(dnsName) + ".local");
  Firebase.setString(firebaseData, basePath + "/chip_model", ESP.getChipModel());
  Firebase.setInt(firebaseData, basePath + "/chip_revision", ESP.getChipRevision());
  Firebase.setInt(firebaseData, basePath + "/cpu_freq_mhz", ESP.getCpuFreqMHz());
  
  // Uptime
  Firebase.setInt(firebaseData, basePath + "/uptime_seconds", uptimeSeconds);
  Firebase.setInt(firebaseData, basePath + "/uptime_days", uptimeDays);
  Firebase.setInt(firebaseData, basePath + "/uptime_hours", uptimeHours);
  Firebase.setInt(firebaseData, basePath + "/uptime_minutes", uptimeMinutes);
  
  // Memory
  Firebase.setInt(firebaseData, basePath + "/memory_total_heap", totalHeap);
  Firebase.setInt(firebaseData, basePath + "/memory_free_heap", freeHeap);
  Firebase.setInt(firebaseData, basePath + "/memory_used_heap", usedHeap);
  Firebase.setFloat(firebaseData, basePath + "/memory_heap_usage_percent", heapUsagePercent);
  Firebase.setInt(firebaseData, basePath + "/memory_max_alloc_heap", maxAllocHeap);
  Firebase.setFloat(firebaseData, basePath + "/memory_heap_fragmentation", heapFragmentation);
  
  // Flash
  Firebase.setInt(firebaseData, basePath + "/flash_total_size", totalFlash);
  Firebase.setInt(firebaseData, basePath + "/flash_sketch_size", usedFlash);
  Firebase.setInt(firebaseData, basePath + "/flash_free_space", freeFlash);
  Firebase.setFloat(firebaseData, basePath + "/flash_usage_percent", flashUsagePercent);
  
  // Performance
  Firebase.setFloat(firebaseData, basePath + "/cpu_usage_percent", avgCpuUsage);
  Firebase.setFloat(firebaseData, basePath + "/loop_frequency_hz", loopFrequency);
  
  // Network
  Firebase.setString(firebaseData, basePath + "/wifi_ssid", WiFi.SSID());
  Firebase.setInt(firebaseData, basePath + "/wifi_rssi", WiFi.RSSI());
  Firebase.setString(firebaseData, basePath + "/wifi_quality", wifiQuality);
  Firebase.setBool(firebaseData, basePath + "/wifi_connected", WiFi.status() == WL_CONNECTED);
  Firebase.setInt(firebaseData, basePath + "/wifi_reconnect_count", wifiReconnectCount);
  
  // Status
  Firebase.setString(firebaseData, basePath + "/device_health", deviceHealth);
  Firebase.setInt(firebaseData, basePath + "/last_update", millis());
  Firebase.setBool(firebaseData, basePath + "/emergency_mode", emergencyMode);
  Firebase.setBool(firebaseData, basePath + "/relay_active", relayState);
  Firebase.setInt(firebaseData, basePath + "/validation_state", (int)currentState);
  
  // Battery
  Firebase.setFloat(firebaseData, basePath + "/battery_voltage", batteryVoltage);
  Firebase.setInt(firebaseData, basePath + "/battery_percentage", batteryPercentage);

  // Aliases used by frontend SystemAnalytics (make sure keys exist)
  Firebase.setInt(firebaseData, basePath + "/battery_pct", batteryPercentage);

  // CPU aliases
  Firebase.setFloat(firebaseData, basePath + "/cpu_usage", avgCpuUsage);
  Firebase.setFloat(firebaseData, basePath + "/cpu_usage_percent", avgCpuUsage);
  Firebase.setFloat(firebaseData, basePath + "/loop_hz", loopFrequency);

  // Heap / memory aliases
  Firebase.setInt(firebaseData, basePath + "/heap_total", totalHeap);
  Firebase.setInt(firebaseData, basePath + "/heap_free", freeHeap);
  Firebase.setInt(firebaseData, basePath + "/heap_used", usedHeap);
  Firebase.setFloat(firebaseData, basePath + "/heap_used_pct", heapUsagePercent);
  Firebase.setFloat(firebaseData, basePath + "/heap_fragmentation", heapFragmentation);

  // Flash aliases
  Firebase.setInt(firebaseData, basePath + "/flash_total", totalFlash);
  Firebase.setInt(firebaseData, basePath + "/flash_used", usedFlash);

  // Network aliases
  Firebase.setInt(firebaseData, basePath + "/rssi", WiFi.RSSI());
  Firebase.setInt(firebaseData, basePath + "/reconnects", wifiReconnectCount);

  // Last updated timestamp in ms
  Firebase.setInt(firebaseData, basePath + "/last_update_ms", (long)getEpochMillis());
  
  Serial.println("✓ Device info update completed");
}

// ==================== RFID VALIDATION ====================
String normalizeHexId(String value) {
  String out = "";
  for (size_t i = 0; i < value.length(); i++) {
    char c = value.charAt(i);
    if ((c >= '0' && c <= '9') || (c >= 'A' && c <= 'F') || (c >= 'a' && c <= 'f')) {
      out += (char)toupper(c);
    }
  }
  return out;
}

bool validateRFIDInKaryawan(String rfidUid, String &userName, String &employeeId) {
  Serial.println("🔍 Validating RFID: " + rfidUid);
  
  if (!Firebase.getJSON(firebaseData, "/karyawan")) {
    Serial.println("❌ Failed to read karyawan database");
    return false;
  }
  
  FirebaseJson &json = firebaseData.jsonObject();
  FirebaseJsonData jsonData;
  size_t count = json.iteratorBegin();
  
  String scannedUid = normalizeHexId(rfidUid);
  bool found = false;
  
  for (size_t i = 0; i < count && !found; i++) {
    String key, value;
    int type = 0;
    json.iteratorGet(i, type, key, value);
    
    int slash = key.indexOf('/');
    String root = (slash >= 0) ? key.substring(0, slash) : key;
    
    if (json.get(jsonData, root + "/employeeId")) {
      String storedId = normalizeHexId(jsonData.to<String>());
      
      if (storedId == scannedUid) {
        String status = "Active";
        if (json.get(jsonData, root + "/status")) {
          status = jsonData.to<String>();
        }
        
        if (status == "Active") {
          if (json.get(jsonData, root + "/name")) {
            userName = jsonData.to<String>();
          }
          employeeId = storedId;
          found = true;
          Serial.println("✅ RFID Valid: " + userName + " (ID: " + employeeId + ")");
        }
      }
    }
  }
  
  json.iteratorEnd();
  return found;
}

// ==================== RFID HANDLING ====================
void handleRFID() {
  if (!mfrc522.PICC_IsNewCardPresent() || !mfrc522.PICC_ReadCardSerial()) return;
  
  // Emergency mode blocks RFID
  if (emergencyMode) {
    Serial.println("🚨 Emergency mode - RFID blocked");
    beepBuzzer(5);
    mfrc522.PICC_HaltA();
    mfrc522.PCD_StopCrypto1();
    return;
  }
  
  // Only process if IDLE (prevent duplicate taps)
  if (currentState != IDLE) {
    Serial.println("⚠ Already processing validation, ignore tap");
    mfrc522.PICC_HaltA();
    mfrc522.PCD_StopCrypto1();
    return;
  }
  
  uidString = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    uidString += String(mfrc522.uid.uidByte[i] < 0x10 ? "0" : "");
    uidString += String(mfrc522.uid.uidByte[i], HEX);
  }
  uidString.toUpperCase();
  
  Serial.println("📱 RFID Tap: " + uidString);
  
  String userName = "";
  String employeeId = "";
  
  if (validateRFIDInKaryawan(uidString, userName, employeeId)) {
    // Valid RFID - Enter waiting state
    pendingRFID_UID = uidString;
    pendingRFID_UserName = userName;
    pendingRFID_EmployeeId = employeeId;
    rfidTapTime = millis();
    currentState = WAITING_FACE_RECO;
    
    // Signal ke Firebase bahwa RFID valid, tunggu face recognition
    Firebase.setBool(firebaseData, "/logic_tables/rfid_validation/waiting", true);
    Firebase.setString(firebaseData, "/logic_tables/rfid_validation/rfid_uid", uidString);
    Firebase.setString(firebaseData, "/logic_tables/rfid_validation/rfid_name", userName);
    
    Serial.println("⏳ Waiting for Face Recognition (30s timeout)...");
    Serial.println("👤 Expected: " + userName + " (UID: " + uidString + ")");
    beepBuzzer(1);
    
  } else {
    Serial.println("❌ RFID not found in database");
    beepBuzzer(3);
    // Notify dashboard about denied RFID tap
    pushNotification("Access denied: Unknown RFID UID " + uidString);
  }
  
  mfrc522.PICC_HaltA();
  mfrc522.PCD_StopCrypto1();
}

// ==================== FACE RECOGNITION CHECK ====================
void checkFaceRecognitionResponse() {
  if (currentState != WAITING_FACE_RECO) return;
  if (isProcessingValidation) return; // Prevent race condition
  
  // Check if face recognition has responded
  if (Firebase.getBool(firebaseData, "/logic_tables/face_recognition/validated")) {
    bool faceValidated = firebaseData.boolData();
    
    if (faceValidated) {
      isProcessingValidation = true;
      
      // Get face recognition UID
      if (Firebase.getString(firebaseData, "/logic_tables/face_recognition/face_uid")) {
        faceReco_UID = firebaseData.stringData();
      }
      if (Firebase.getString(firebaseData, "/logic_tables/face_recognition/face_name")) {
        faceReco_UserName = firebaseData.stringData();
      }
      
      // Normalize UIDs untuk comparison
      String normalizedRFID = normalizeHexId(pendingRFID_UID);
      String normalizedFace = normalizeHexId(faceReco_UID);
      
      Serial.println("🎭 Face Recognition Response:");
      Serial.println("   Face UID: " + faceReco_UID + " (" + faceReco_UserName + ")");
      Serial.println("   RFID UID: " + pendingRFID_UID + " (" + pendingRFID_UserName + ")");
      
      bool isMatch = (normalizedRFID == normalizedFace);
      
      if (isMatch) {
        // PERFECT MATCH
        Serial.println("✅ UID MATCH - Identity Confirmed!");
        currentState = FACE_RECO_MATCHED;
        grantAccessWithLog(pendingRFID_UID, pendingRFID_UserName, 
                          faceReco_UID, faceReco_UserName, false);
        beepBuzzer(2);
        
      } else {
        // MISMATCH - Ambiguity detected
        Serial.println("⚠ UID MISMATCH - Ambiguous Identity Detected!");
        Serial.println("   RFID says: " + pendingRFID_UserName);
        Serial.println("   Face says: " + faceReco_UserName);
        currentState = FACE_RECO_MISMATCH;
        grantAccessWithLog(pendingRFID_UID, pendingRFID_UserName, 
                          faceReco_UID, faceReco_UserName, true);
        beepBuzzer(3); // Warning beep
      }
      
      // Reset Firebase flags
      Firebase.setBool(firebaseData, "/logic_tables/rfid_validation/waiting", false);
      Firebase.setBool(firebaseData, "/logic_tables/face_recognition/validated", false);
      Firebase.setString(firebaseData, "/logic_tables/face_recognition/face_uid", "");
      
      // Reset to IDLE after 2 seconds
      delay(2000);
      currentState = IDLE;
      pendingRFID_UID = "";
      pendingRFID_UserName = "";
      faceReco_UID = "";
      faceReco_UserName = "";
      
      isProcessingValidation = false;
    }
  }
}

// ==================== ACCESS GRANT WITH LOGGING ====================
void grantAccessWithLog(String rfidUID, String rfidName, String faceUID, String faceName, bool isAmbiguous) {
  if (relayState) return; // Relay already active
  
  // Open solenoid
  digitalWrite(RELAY_PIN, LOW);
  relayState = true;
  relayStartTime = millis();
  lastManualOpenTime = relayStartTime;
  
  // Create detailed log
  FirebaseJson json;
  json.set("timestamp_ms", (long)getEpochMillis());
  json.set("timestamp", (long)getEpochMillis());
  json.set("access_granted", true);
  json.set("is_ambiguous", isAmbiguous);
  json.set("rfid_uid", rfidUID);
  json.set("rfid_name", rfidName);
  json.set("face_uid", faceUID);
  json.set("face_name", faceName);
  
  if (isAmbiguous) {
    json.set("warning", "IDENTITY AMBIGUITY DETECTED");
    json.set("details", "RFID UID does not match Face Recognition UID");
    json.set("action_required", "Manual verification recommended");
    Serial.println("⚠⚠⚠ ACCESS GRANTED WITH AMBIGUITY WARNING ⚠⚠⚠");
  } else {
    json.set("validation_status", "CONFIRMED");
    Serial.println("✅ ACCESS GRANTED - Identity Confirmed");
  }
  
  // Log ke Firebase
  Firebase.pushJSON(firebaseData, "/access_logs", json);

  // Also push a human-readable notification for the dashboard
  String humanMsg = "Access granted to: " + rfidName;
  if (isAmbiguous) {
    humanMsg += " (AMBIGUOUS - face mismatch)";
  }
  pushNotification(humanMsg);

  // Update last_access under device_monitoring for dashboard
  {
    String key = buildDeviceKey();
    String laPath = "/device_monitoring/" + key + "/last_access";
    FirebaseJson la;
    la.set("granted", true);
    la.set("method", isAmbiguous ? "AMBIGUOUS" : "VALIDATION");
    la.set("name", rfidName);
    la.set("timestamp", (long)getEpochMillis());
    la.set("uid", rfidUID);
    Firebase.setJSON(firebaseData, laPath, la);
  }

  // If ambiguous, add an email request to notify admins (written to Firebase outbox)
  if (isAmbiguous) {
    String subj = "ALERT: Ambiguous Access - " + pendingRFID_UserName;
    String body = "Ambiguous access detected on device " + buildDeviceKey() + "\n";
    body += "RFID: " + rfidUID + " (" + rfidName + ")\n";
    body += "Face: " + faceUID + " (" + faceName + ")\n";
    body += "Timestamp: " + String((long)getEpochSeconds()) + "\n";
    pushEmailRequestToFirebase(subj, body);
  }
  
  Serial.println("🚪 Door opened for: " + rfidName);
  if (isAmbiguous) {
    Serial.println("📋 Logged as AMBIGUOUS access");
  }
}

// ==================== RELAY TIMER ====================
void handleRelayTimer() {
  if (relayState && millis() - relayStartTime >= relayDuration) {
    digitalWrite(RELAY_PIN, HIGH);
    relayState = false;
    Serial.println("🔒 Door auto-closed");
  }
}

// ==================== TOUCH SENSORS ====================
void handleTouchSensors() {
  static bool lastTouch2State = false;
  bool currentTouch2 = digitalRead(TOUCH_PIN_2) == HIGH;
  bool currentTouch1 = digitalRead(TOUCH_PIN_1) == HIGH;
  
  // Touch 2: Direct solenoid control only
  if (currentTouch2 && !lastTouch2State) {
    handleTouch2DirectSolenoid();
  }
  
  lastTouch2State = currentTouch2;
  // Touch 1: Guest request (not direct solenoid). Trigger email outbox entry and log.
  static bool lastTouch1State = false;
  if (currentTouch1 && !lastTouch1State) {
    unsigned long now = millis();
    if (now - lastGuestRequestTs >= GUEST_REQUEST_COOLDOWN_MS) {
      lastGuestRequestTs = now;
      Serial.println("📩 Guest request via Touch 1 detected");

    // Log to firebase guest_requests (top-level push) and create an email outbox entry
  String key = buildDeviceKey();
  FirebaseJson j;
  long tsMs = (long)getEpochMillis();
  // Primary timestamps
  j.set("timestamp", tsMs);
  j.set("timestamp_ms", tsMs);
  // Device / sensor info
  j.set("device", key);
  j.set("sensor_id", "TOUCH_1");
  j.set("sensor_name", "Guest Touch Sensor 1");
  // Status & handling
  j.set("status", "waiting");
  j.set("handled", false);
  // Approval / rejection / notification metadata (defaults)
  j.set("approvedAt", 0);
  j.set("approvedBy", "-");
  j.set("notificationSent", false);
  j.set("notifiedAt", 0);
  j.set("rejectedAt", 0);
  j.set("rejectedBy", "-");

  Firebase.pushJSON(firebaseData, "/guest_requests", j);

      // Push an email request for admins
      String subj = "Guest Request at Device " + key;
      String body = "A guest request was raised by touching sensor 1 on device " + key + " at " + String((long)getEpochSeconds());
      body += "\nPlease check the access panel.";
      pushEmailRequestToFirebase(subj, body);

      // Also try to send SMTP email directly (fire-and-forget task) but throttle
      unsigned long now = millis();
      if (now - lastEmailSentAt >= emailCooldownMs) {
        EmailJob *job = new EmailJob{String(EMAIL_TO), subj, body};
        if (xTaskCreate(smtpTask, "smtpTask", 8192, job, 1, NULL) != pdPASS) {
          // fallback: try synchronous send (blocking)
          Serial.println("⚠ Failed to start smtpTask, sending synchronously...");
          bool ok = sendEmailSMTP(String(EMAIL_TO), subj, body);
          Serial.println(ok ? "✉️ SMTP send OK" : "❌ SMTP send failed");
          delete job;
        } else {
          lastEmailSentAt = now;
          Serial.println("✉️ Guest SMTP email scheduled");
        }
      } else {
        Serial.println("⚠️ Guest SMTP throttled (recent email sent)");
      }

      // Provide local feedback
      beepBuzzer(2);
    } else {
      Serial.println("⚠ Guest request ignored due to cooldown");
    }
  }
  lastTouch1State = currentTouch1;
}

void handleTouch2DirectSolenoid() {
  // Emergency mode blocks Touch 2
  if (emergencyMode) {
    Serial.println("🚨 Emergency mode - Touch 2 blocked");
    beepBuzzer(5);
    return;
  }
  
  if (relayState) {
    Serial.println("⚠ Relay already active");
    return;
  }
  
  // Direct solenoid control - bypass all logic
  digitalWrite(RELAY_PIN, LOW);
  relayState = true;
  relayStartTime = millis();
  lastManualOpenTime = relayStartTime;
  
  Serial.println("🔓 Touch 2 - Direct Solenoid Control");
  Serial.println("   (Bypassing all validation logic)");
  
  // Log manual access
  FirebaseJson json;
  json.set("timestamp_ms", (long)getEpochMillis());
  json.set("timestamp", (long)getEpochMillis());
  json.set("access_granted", true);
  json.set("method", "TOUCH_2_DIRECT");
  json.set("bypass_validation", true);
  json.set("note", "Direct solenoid control via Touch 2");
  Firebase.pushJSON(firebaseData, "/access_logs", json);
  // Push a notification for the dashboard to show
  pushNotification("Access granted to: Touch 2 (manual direct solenoid)");
  // update last_access
  {
    String key = buildDeviceKey();
    String laPath = "/device_monitoring/" + key + "/last_access";
    FirebaseJson la;
    la.set("granted", true);
    la.set("method", "TOUCH_2_DIRECT");
    la.set("name", "Touch 2");
    la.set("timestamp", (long)getEpochMillis());
    la.set("uid", "");
    Firebase.setJSON(firebaseData, laPath, la);
  }
  
  beepBuzzer(1);
}

// ==================== EMERGENCY MODE ====================
void checkEmergencyMode() {
  if (millis() - lastEmergencyCheck < 1000) return;
  lastEmergencyCheck = millis();
  
  // Read emergency_mode and optional policy
  if (Firebase.getBool(firebaseData, "/logic_tables/door_status/emergency_mode")) {
    bool newEmergencyMode = firebaseData.boolData();

    // Try to read policy (string) - default: lock
    if (Firebase.getString(firebaseData, "/logic_tables/door_status/emergency_policy")) {
      String pol = firebaseData.stringData();
      pol.toLowerCase();
      if (pol == "unlock") emergencyKeepUnlocked = true;
      else emergencyKeepUnlocked = false;
    }

    if (newEmergencyMode != emergencyMode) {
      emergencyMode = newEmergencyMode;

      if (emergencyMode) {
        Serial.println("🚨🚨🚨 EMERGENCY MODE ACTIVATED 🚨🚨🚨");
        Serial.println("   ALL ACCESS METHODS BLOCKED");

        // Apply policy: either force-lock or force-unlock for egress
        if (emergencyKeepUnlocked) {
          // keep unlocked for egress
          if (!relayState) {
            digitalWrite(RELAY_PIN, LOW);
            relayState = true;
            relayStartTime = millis();
            Serial.println("   🔓 Relay forced UNLOCK for emergency (egress)");
          } else {
            Serial.println("   🔓 Relay already unlocked (egress)");
          }
        } else {
          // force lock
          if (relayState) {
            digitalWrite(RELAY_PIN, HIGH);
            relayState = false;
            Serial.println("   🔒 Relay force closed");
          } else {
            Serial.println("   🔒 Relay already locked");
          }
        }

        // Reset all states
        currentState = IDLE;
        pendingRFID_UID = "";
        Firebase.setBool(firebaseData, "/logic_tables/rfid_validation/waiting", false);

        beepBuzzer(5);

        // Push email but throttle direct SMTP sends to avoid spam (also push to firebase outbox)
        pushEmailRequestToFirebase("EMERGENCY ACTIVATED: ESP32", "Emergency mode activated on device " + buildDeviceKey() + " at " + String((long)getEpochSeconds()));
        unsigned long now = millis();
        if (now - lastEmailSentAt >= emailCooldownMs) {
          // Fire-and-forget SMTP task
          EmailJob *job = new EmailJob{String(EMAIL_TO), String("EMERGENCY ACTIVATED: ESP32"), String("Emergency mode activated on device " + buildDeviceKey())};
          if (xTaskCreate(smtpTask, "smtpTask", 8192, job, 1, NULL) != pdPASS) {
            delete job;
          } else {
            lastEmailSentAt = now;
            Serial.println("✉️ Emergency SMTP email scheduled");
          }
        } else {
          Serial.println("⚠️ Emergency SMTP throttled (recent email sent)");
        }

      } else {
        Serial.println("✅ Emergency mode deactivated - Normal operation");
        beepBuzzer(2);
        pushEmailRequestToFirebase("EMERGENCY CLEARED: ESP32", "Emergency mode cleared on device " + buildDeviceKey() + " at " + String((long)getEpochSeconds()));
        unsigned long now = millis();
        if (now - lastEmailSentAt >= emailCooldownMs) {
          EmailJob *job = new EmailJob{String(EMAIL_TO), String("EMERGENCY CLEARED: ESP32"), String("Emergency mode cleared on device " + buildDeviceKey())};
          if (xTaskCreate(smtpTask, "smtpTask", 8192, job, 1, NULL) == pdPASS) {
            lastEmailSentAt = now;
            Serial.println("✉️ Emergency-cleared SMTP email scheduled");
          } else {
            delete job;
          }
        } else {
          Serial.println("⚠️ Emergency-cleared SMTP throttled (recent email sent)");
        }
      }
    }
  } else {
    // If we can't read emergency mode path, keep previous value but log
    Serial.println("⚠  Failed to read emergency_mode from Firebase (keep previous state: " + String(emergencyMode ? "ON" : "OFF") + ")");
  }
}

// Writes an email request into Firebase under /email_outbox/<deviceKey>/<ts>
void pushEmailRequestToFirebase(const String &subject, const String &body) {
  String key = buildDeviceKey();
  long ts = getEpochMillis();
  String path = "/email_outbox/" + key + "/" + String(ts);
  FirebaseJson j;
  j.set("subject", subject);
  j.set("body", body);
  j.set("timestamp", (long)ts);
  j.set("timestamp_ms", (long)ts);
  j.set("device", key);
  bool ok = Firebase.pushJSON(firebaseData, path, j);
  if (ok) {
    Serial.println("✉️ Email request pushed to Firebase outbox: " + path);
  } else {
    Serial.println("❌ Failed to push email request: " + firebaseData.errorReason());
  }
}

// ==================== UTILITY ====================
void beepBuzzer(int count) {
  for (int i = 0; i < count; i++) {
    digitalWrite(BUZZER_PIN, HIGH);
    delay(100);
    digitalWrite(BUZZER_PIN, LOW);
    if (i < count - 1) delay(100);
  }
}

// -------------------- Time helpers --------------------
void syncTime() {
  if (WiFi.status() != WL_CONNECTED) return;
  configTime(gmtOffset_sec, daylightOffset_sec, ntpServer);
  Serial.println("⌚ Syncing time via NTP...");
  // wait up to 5 seconds
  time_t now = time(nullptr);
  int attempts = 0;
  while (now < 1600000000 && attempts < 10) {
    delay(500);
    now = time(nullptr);
    attempts++;
  }
  if (now >= 1600000000) {
    Serial.println("✓ Time synced: " + String(ctime(&now)));
  } else {
    Serial.println("❌ Time sync failed - using millis() fallback");
  }
}

long getEpochSeconds() {
  time_t now = time(nullptr);
  if (now < 1600000000) {
    // fallback: approximate using millis since boot + compile-time epoch not available
    return (long)(millis() / 1000);
  }
  return (long)now;
}

// Return epoch milliseconds (best-effort). Combines getEpochSeconds() and current millis fraction.
long getEpochMillis() {
  long s = getEpochSeconds();
  unsigned long ms = millis() % 1000;
  return (long)(s * 1000L + ms);
}

// ----------------- SMTP utilities -----------------
// Basic Base64 encoder for username/password auth
String base64Encode(const String &input) {
  const char* b64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  String out;
  int val = 0, valb = -6;
  for (unsigned char c : input) {
    val = (val << 8) + c;
    valb += 8;
    while (valb >= 0) {
      out += b64[(val >> valb) & 0x3F];
      valb -= 6;
    }
  }
  if (valb > -6) out += b64[((val << 8) >> (valb + 8)) & 0x3F];
  while (out.length() % 4) out += '=';
  return out;
}

// sendEmailSMTP: simple SMTP over SSL (Gmail). Returns true if sequence completes.
bool sendEmailSMTP(const String &to, const String &subject, const String &body) {
  WiFiClientSecure client;
  client.setInsecure(); // skip cert verification (optional but simpler)
  Serial.println("🔌 Connecting to SMTP server...");
  if (!client.connect(SMTP_SERVER, SMTP_PORT)) {
    Serial.println("❌ SMTP connect failed");
    return false;
  }

  auto readResponse = [&](int timeout=5000) -> String {
    unsigned long start = millis();
    String resp = "";
    while (millis() - start < timeout) {
      while (client.available()) {
        char c = client.read();
        resp += c;
      }
      if (resp.length()) break;
      delay(10);
    }
    return resp;
  };

  String resp = readResponse();
  Serial.println("SMTP: " + resp);

  // EHLO
  client.println("EHLO esp32");
  Serial.println(readResponse());

  // AUTH LOGIN
  client.println("AUTH LOGIN");
  Serial.println(readResponse());
  client.println(base64Encode(String(SMTP_USER)));
  Serial.println(readResponse());
  client.println(base64Encode(String(SMTP_PASS)));
  Serial.println(readResponse());

  // MAIL FROM
  client.println("MAIL FROM:<" + String(EMAIL_FROM) + ">");
  Serial.println(readResponse());

  // RCPT TO
  client.println("RCPT TO:<" + to + ">");
  Serial.println(readResponse());

  // DATA
  client.println("DATA");
  Serial.println(readResponse());

  // Headers
  client.println("From: " + String(EMAIL_FROM));
  client.println("To: " + to);
  client.println("Subject: " + subject);
  client.println("Content-Type: text/plain; charset=utf-8");
  client.println();
  client.println(body);
  client.println(".");
  Serial.println(readResponse());

  // QUIT
  client.println("QUIT");
  Serial.println(readResponse());

  client.stop();
  return true;
}

// smtpTask wrapper to call sendEmailSMTP
void smtpTask(void* pvParameters) {
  EmailJob *job = (EmailJob*)pvParameters;
  if (job) {
    bool ok = sendEmailSMTP(job->to, job->subject, job->body);
    Serial.println(ok ? "SMTP task: sent" : "SMTP task: failed");
    delete job;
  }
  vTaskDelete(NULL);
}

// Push a human-readable notification message into /notifications so the
// frontend AccessLogService (which listens on /notifications) can display it.
void pushNotification(const String &message) {
  String key = buildDeviceKey();
  long ts = getEpochMillis();
  FirebaseJson j;
  j.set("message", message);
  j.set("timestamp", (long)ts);
  j.set("timestamp_ms", (long)ts);
  j.set("device", key);
  j.set("read", false);
  bool ok = Firebase.pushJSON(firebaseData, "/notifications", j);
  if (ok) {
    Serial.println("🔔 Notification pushed: " + message);
  } else {
    Serial.println("❌ Failed to push notification: " + firebaseData.errorReason());
  }
}