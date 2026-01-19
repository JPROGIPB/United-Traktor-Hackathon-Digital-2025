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

// ==================== PIN CONFIGURATION ====================
#define SS_PIN 5
#define RST_PIN 22
#define TOUCH_PIN_1 13
#define TOUCH_PIN_2 12  // 🔧 NEW: Touch sensor 2 for direct door control
#define RELAY_PIN 14
#define BUZZER_PIN 27
#define BATTERY_PIN 34   // 🔋 Battery sensor input

// ==================== NETWORK CONFIGURATION ====================
const char* ssid = "Jul";
const char* password = "11223344";

// ==================== DNS CONFIGURATION ====================
const char* dnsName = "esp32-access";  // DNS name untuk akses OTA

// ==================== WEB OTA AUTH ====================
const char* WEB_OTA_USER = "admin";       // Username Basic Auth untuk Web OTA
const char* WEB_OTA_PASS = "admin123";    // Password Basic Auth untuk Web OTA

// Helper to enforce Basic Auth on HTTP handlers
extern WebServer server; // forward declaration to ensure visibility
bool ensureAuth() {
  if (!server.authenticate(WEB_OTA_USER, WEB_OTA_PASS)) {
    server.requestAuthentication();
    return false;
  }
  return true;
}

// ==================== FIREBASE CONFIGURATION ====================
#define FIREBASE_HOST "merdekateam-hackaton-default-rtdb.asia-southeast1.firebasedatabase.app"
#define FIREBASE_AUTH "ft81YERMXkAda3IRvj27QHm7XWLF5QlkBKwd5KDk"

// ==================== SMTP/EMAIL CONFIGURATION ====================
#define SMTP_HOST "smtp.gmail.com"
#define SMTP_PORT 465
const char* EMAIL_SENDER = "teammerdeka86@gmail.com";      // Ganti dengan email pengirim
const char* EMAIL_APP_PASSWORD = "bslw bfia gvby puci";      // App Password Gmail
const char* EMAIL_RECIPIENT = "teammerdeka86@gmail.com";           // Tujuan notifikasi

// ==================== TIMING CONSTANTS ====================
const unsigned long relayDuration = 5000;            // 🔧 FIXED: Relay duration 5 seconds
const unsigned long guestWaitTimeout = 30000;       
const unsigned long doorStatusResetDelay = 10000;   
const unsigned long doorStatusCheckInterval = 1000; 
const unsigned long batteryUpdateInterval = 10000;  // 🔋 Update interval 10s
const unsigned long logicCheckInterval = 500;       // 🔄 Logic check interval
const unsigned long deviceStatusTimeout = 10000;    // ⏱ Device status auto-reset after 10s (diubah dari 30s ke 10s)

// ==================== BATTERY CONFIG ====================
const float REF_VOLTAGE = 3.3;   
const int ADC_RESOLUTION = 4095; 
const float VOLTAGE_DIVIDER_RATIO = 2.0; 
const float MAX_BATTERY_VOLTAGE = 12.6;  
const float MIN_BATTERY_VOLTAGE = 9.0;   

// ==================== GLOBAL OBJECTS ====================
MFRC522 mfrc522(SS_PIN, RST_PIN);
FirebaseData firebaseData;
FirebaseAuth auth;
FirebaseConfig config;
WebServer server(80);

// ==================== GLOBAL VARIABLES ====================
String uidString;
unsigned long lastAccessTime = 0;
unsigned long lastBatteryUpdate = 0;

// Relay control variables
bool relayState = false;
unsigned long relayStartTime = 0;

// Guest access variables
bool guestWaiting = false;
unsigned long guestRequestTime = 0;
unsigned long lastDoorStatusCheck = 0;
String guestSensorId = "";
String guestSensorName = "";

// Door status auto-reset variables
bool doorStatusActive = false;
unsigned long doorStatusActiveTime = 0;

// Battery status variables
float batteryVoltage = 0.0;
int batteryPercentage = 0;

// 🔄 NEW: Variables for logic control
bool lastAccessControlState = false;
bool lastDeviceStatusState = false;
unsigned long doorStatusTriggerTime = 0;
bool doorStatusManualOverride = false;
unsigned long lastLogicCheck = 0;
bool lastFirebaseDoorStatus = false;

// 🔄 NEW: Device status variables
unsigned long lastValidRFIDTime = 0;
bool deviceStatusActive = false;
String lastValidUser = "";
String lastValidEmployeeId = "";

// 🔧 NEW: Manual override for Touch 2 direct door control
bool touch2ManualOverride = false;
unsigned long touch2OverrideTime = 0;

// 🚨 NEW: Emergency mode variables
bool emergencyMode = false;
unsigned long lastEmergencyCheck = 0;

// Forward declaration for buzzer helper used in lambdas and early calls
void beepBuzzer(int count);
void sendGuestRequest(String sensorId, String sensorName);
void sendGuestEmailNotification(String sensorId, String sensorName);
void handleTouch2DirectDoor();  // 🔧 NEW: Direct door control via touch sensor 2

// ==================== SETUP FUNCTION ====================
void setup() {
  Serial.begin(115200);
  
  // Initialize pins
  initializePins();
  
  // Initialize RFID
  initializeRFID();
  
  // Connect to WiFi
  connectToWiFi();
  
  // Initialize mDNS untuk DNS endpoint
  initializeMDNS();
  
  // Initialize Firebase
  initializeFirebase();
  
  // Email uses direct SMTP over TLS; no separate initialization required
  
  // Setup web server
  setupWebServer();
  
  // Setup OTA dengan DNS
  setupOTA();
  
  // Initialize door status to 0 and device status to false
  Firebase.setBool(firebaseData, "/logic_tables/door_status/status", false);
  Firebase.setBool(firebaseData, "/logic_tables/device_status/status", false);
  
  Serial.println("=======================================");
  Serial.println("ESP32 Access Control System Ready");
  Serial.println("=======================================");
  Serial.println("Web OTA: http://" + String(dnsName) + ".local");
  Serial.println("IP Address: http://" + WiFi.localIP().toString());
  Serial.println("Endpoints:");
  Serial.println("  GET  /status - Device status");
  Serial.println("  POST /upload - Upload firmware");
  Serial.println("  GET  /restart - Restart device");
  Serial.println("  POST /door/open - Manual door control");
  Serial.println("=======================================");
  Serial.println("🔑 Device Status Logic: TRUE when valid RFID detected");
  Serial.println("⏱  Device Status Timeout: 10 seconds after last valid RFID"); // Diubah dari 30s ke 10s
  Serial.println("📋 RFID Check: Validates employeeId in karyawan database");
  Serial.println("👆 Touch 1 (Pin 13): Guest request");
  Serial.println("🚪 Touch 2 (Pin 12): Direct door control (bypasses access logic for 10s)");
  Serial.println("⏰ Relay Duration: 5 seconds");
  Serial.println("🔒 Touch 2 Override: Bypasses logic for 10 seconds");
  Serial.println("🚨 Emergency Mode: Blocks all access methods when active");
  
  beepBuzzer(2); // Startup beep
}

// ==================== MAIN LOOP ====================
void loop() {
  // Prioritize OTA handling
  ArduinoOTA.handle();
  
  // Handle web server with reduced frequency during OTA
  static unsigned long lastWebServerCheck = 0;
  if (millis() - lastWebServerCheck >= 50) { // Reduced from 100ms to 50ms
    server.handleClient();
    lastWebServerCheck = millis();
  }
  
  // Handle timeouts and timers
  handleGuestTimeout();
  handleRelayTimer();
  handleDoorStatusAutoReset();
  
  // Read touch sensors
  handleTouchSensors();
  
  // Monitor door status for waiting guests
  if (guestWaiting && millis() - lastDoorStatusCheck >= doorStatusCheckInterval) {
    checkDoorStatusForGuest(guestSensorId, guestSensorName);
    lastDoorStatusCheck = millis();
  }
  
  // Read RFID cards
  handleRFID();

  // 🔋 Update battery status periodically
  if (millis() - lastBatteryUpdate >= batteryUpdateInterval) {
    updateBatteryStatus();
    lastBatteryUpdate = millis();
  }
  
  // 🔄 NEW: Check logic-based door status
  checkLogicBasedDoorStatus();
  
  // 🔄 NEW: Monitor door status from Firebase and trigger relay
  monitorDoorStatusFromFirebase();
  
  // 🔄 NEW: Handle device status timeout (10 seconds)
  handleDeviceStatusTimeout();
  
  // 🚨 NEW: Check emergency mode status
  checkEmergencyMode();
  
  // Reduced delay for better OTA responsiveness
  delay(50);
}

// ==================== INITIALIZATION FUNCTIONS ====================
void initializePins() {
  pinMode(RELAY_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(TOUCH_PIN_1, INPUT);
  pinMode(TOUCH_PIN_2, INPUT);  // 🔧 NEW: Touch sensor 2 for direct door control
  pinMode(BATTERY_PIN, INPUT);  // 🔋 Battery input
  digitalWrite(RELAY_PIN, HIGH);
  digitalWrite(BUZZER_PIN, LOW);
  Serial.println("✓ Pins initialized (Touch 1: Pin 13, Touch 2: Pin 12)");
}

void initializeRFID() {
  SPI.begin();
  mfrc522.PCD_Init();
  delay(4);
  mfrc522.PCD_DumpVersionToSerial();
  Serial.println("✓ RFID initialized - Ready to scan cards");
}

void connectToWiFi() {
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  
  Serial.println();
  Serial.println("✓ WiFi connected: " + WiFi.localIP().toString());
}

void initializeMDNS() {
  if (!MDNS.begin(dnsName)) {
    Serial.println("❌ Error setting up MDNS responder!");
    while (1) {
      delay(1000);
    }
  }
  Serial.println("✓ mDNS responder started");
  Serial.println("✓ DNS Name: http://" + String(dnsName) + ".local");
  
  // Add service to MDNS-SD
  MDNS.addService("http", "tcp", 80);
  MDNS.addService("arduino", "tcp", 3232);
}

void initializeFirebase() {
  config.host = FIREBASE_HOST;
  config.signer.tokens.legacy_token = FIREBASE_AUTH;
  Firebase.reconnectNetwork(true);
  Firebase.begin(&config, &auth);
  Serial.println("✓ Firebase initialized");
}

void setupOTA() {
  // Set hostname untuk OTA (sesuai dengan DNS name)
  ArduinoOTA.setHostname(dnsName);
  ArduinoOTA.setPassword("admin123");
  
  // Set port explicitly (default is 3232)
  ArduinoOTA.setPort(3232);
  
  // Set MDNS service name
  ArduinoOTA.setMdnsEnabled(true);
  
  // Set timeout untuk mencegah connection drop
  ArduinoOTA.setTimeout(30000); // 30 seconds timeout
  
  // OTA Event handlers
  ArduinoOTA.onStart([]() {
    String type;
    if (ArduinoOTA.getCommand() == U_FLASH) {
      type = "sketch";
    } else { // U_SPIFFS
      type = "filesystem";
    }
    Serial.println("🚀 OTA Update Start: " + type);
    Serial.println("📊 Free heap before OTA: " + String(ESP.getFreeHeap()) + " bytes");
    Serial.println("📡 WiFi Signal: " + String(WiFi.RSSI()) + " dBm");
    beepBuzzer(1);
  });
  
  ArduinoOTA.onEnd([]() {
    Serial.println("\n✅ OTA Update Finished!");
    Serial.println("📊 Free heap after OTA: " + String(ESP.getFreeHeap()) + " bytes");
    beepBuzzer(2);
  });
  
  ArduinoOTA.onProgress([](unsigned int progress, unsigned int total) {
    uint8_t percent = (total > 0) ? (progress * 100) / total : 0;
    Serial.printf("📥 Progress: %u%% (%u/%u bytes)\r", percent, progress, total);
    
    // Show progress every 5% untuk monitoring lebih detail
    static unsigned int lastPercent = 0;
    if (percent - lastPercent >= 5) {
      Serial.println();
      Serial.println("📊 Free heap during OTA: " + String(ESP.getFreeHeap()) + " bytes");
      Serial.println("📡 WiFi Signal: " + String(WiFi.RSSI()) + " dBm");
      lastPercent = percent;
    }
  });
  
  ArduinoOTA.onError([](ota_error_t error) {
    Serial.printf("❌ OTA Error[%u]: ", error);
    if (error == OTA_AUTH_ERROR) {
      Serial.println("Auth Failed - Check password");
    } else if (error == OTA_BEGIN_ERROR) {
      Serial.println("Begin Failed - Not enough space or invalid partition");
    } else if (error == OTA_CONNECT_ERROR) {
      Serial.println("Connect Failed - Network issue or timeout");
    } else if (error == OTA_RECEIVE_ERROR) {
      Serial.println("Receive Failed - Data corruption or connection lost");
    } else if (error == OTA_END_ERROR) {
      Serial.println("End Failed - Flash write error");
    }
    Serial.println("📊 Free heap on error: " + String(ESP.getFreeHeap()) + " bytes");
    Serial.println("📡 WiFi Signal: " + String(WiFi.RSSI()) + " dBm");
    beepBuzzer(5);
  });
  
  ArduinoOTA.begin();
  Serial.println("✓ OTA initialized");
  Serial.println("✓ Hostname: " + String(dnsName));
  Serial.println("✓ Port: 3232");
  Serial.println("✓ Password: admin123");
  Serial.println("✓ Timeout: 30 seconds");
  Serial.println("✓ IP: " + WiFi.localIP().toString());
  Serial.println("✓ mDNS: " + String(dnsName) + ".local");
}

// ==================== WEB SERVER SETUP ====================
void setupWebServer() {
  server.on("/status", HTTP_GET, handleStatusEndpoint);

  // Protected upload endpoint (POST handler requires auth inside upload handler)
  server.on("/upload", HTTP_POST, handleUploadComplete, handleUploadData);

  // Protected restart endpoint
  server.on("/restart", HTTP_GET, handleRestartEndpoint);

  server.on("/door/open", HTTP_POST, handleManualDoorOpen);
  server.on("/karyawan", HTTP_GET, handleKaryawanEndpoint);
  server.on("/ota-status", HTTP_GET, handleOTAStatusEndpoint);

  // Protected main page (OTA UI)
  server.on("/", HTTP_GET, handleMainPage);

  // Catch-all: any unknown path still requires auth so root shows prompt
  server.onNotFound([](){
    if (!ensureAuth()) return; // will trigger browser login prompt
    server.send(404, "text/plain", "Not Found");
  });
  server.begin();
  Serial.println("✓ Web server started");
}

// ==================== WEB SERVER HANDLERS ====================
void handleStatusEndpoint() {
  if (!ensureAuth()) return;
  String json = "{";
  json += "\"device\":\"ESP32 Access Control\",";
  json += "\"ip\":\"" + WiFi.localIP().toString() + "\",";
  json += "\"dns\":\"" + String(dnsName) + ".local\",";
  json += "\"uptime\":" + String(millis()) + ",";
  json += "\"free_heap\":" + String(ESP.getFreeHeap()) + ",";
  json += "\"max_alloc_heap\":" + String(ESP.getMaxAllocHeap()) + ",";
  json += "\"heap_size\":" + String(ESP.getHeapSize()) + ",";
  json += "\"free_sketch_space\":" + String(ESP.getFreeSketchSpace()) + ",";
  json += "\"sketch_size\":" + String(ESP.getSketchSize()) + ",";
  json += "\"relay_state\":" + String(relayState) + ",";
  json += "\"guest_waiting\":" + String(guestWaiting) + ",";
  json += "\"battery_voltage\":" + String(batteryVoltage, 2) + ",";
  json += "\"battery_percentage\":" + String(batteryPercentage) + ",";
  
  // 🔄 NEW: Add logic status
  bool accessControlStatus = false;
  bool deviceStatus = false;
  bool doorStatus = false;
  
  if (Firebase.getBool(firebaseData, "/logic_tables/access_control/status")) {
    accessControlStatus = firebaseData.boolData();
  }
  if (Firebase.getBool(firebaseData, "/logic_tables/device_status/status")) {
    deviceStatus = firebaseData.boolData();
  }
  if (Firebase.getBool(firebaseData, "/logic_tables/door_status/status")) {
    doorStatus = firebaseData.boolData();
  }
  
  // Calculate time remaining until device status timeout
  unsigned long timeRemaining = 0;
  if (deviceStatusActive && lastValidRFIDTime > 0) {
    if (millis() - lastValidRFIDTime < deviceStatusTimeout) {
      timeRemaining = deviceStatusTimeout - (millis() - lastValidRFIDTime);
    }
  }
  
  json += "\"access_control_status\":" + String(accessControlStatus) + ",";
  json += "\"device_status\":" + String(deviceStatus) + ",";
  json += "\"door_status\":" + String(doorStatus) + ",";
  json += "\"door_manual_override\":" + String(doorStatusManualOverride) + ",";
  json += "\"last_valid_user\":\"" + lastValidUser + "\",";
  json += "\"last_valid_employee_id\":\"" + lastValidEmployeeId + "\",";
  json += "\"device_status_active\":" + String(deviceStatusActive) + ",";
  json += "\"device_status_timeout_remaining_ms\":" + String(timeRemaining) + ",";
  json += "\"device_status_timeout_remaining_s\":" + String(timeRemaining / 1000) + ",";
  json += "\"emergency_mode\":" + String(emergencyMode);
  json += "}";
  
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", json);
}

void handleUploadComplete() {
  server.sendHeader("Connection", "close");
  server.sendHeader("Access-Control-Allow-Origin", "*");
  
  if (Update.hasError()) {
    Serial.println("❌ OTA Update Failed!");
    Update.printError(Serial);
    server.send(200, "text/plain", "FAIL - Check serial monitor for details");
  } else {
    Serial.println("✅ OTA Update Success!");
    server.send(200, "text/plain", "OK - Restarting device...");
  }
  
  delay(1000);
  ESP.restart();
}

void handleUploadData() {
  HTTPUpload& upload = server.upload();
  // Enforce Basic Auth for upload stream
  if (!server.authenticate(WEB_OTA_USER, WEB_OTA_PASS)) {
    return server.requestAuthentication();
  }
  
  if (upload.status == UPLOAD_FILE_START) {
    Serial.println("🚀 OTA Upload Started");
    Serial.println("File: " + upload.filename);
    Serial.println("Size: " + String(upload.totalSize) + " bytes");
    
    // Check available space
    uint32_t maxSketchSpace = (ESP.getFreeSketchSpace() - 0x1000) & 0xFFFFF000;
    Serial.println("Available space: " + String(maxSketchSpace) + " bytes");
    
    if (upload.totalSize > maxSketchSpace) {
      Serial.println("❌ File too large! Max: " + String(maxSketchSpace) + " bytes");
      return;
    }
    
    if (!Update.begin(UPDATE_SIZE_UNKNOWN)) {
      Serial.println("❌ Update.begin() failed!");
      Update.printError(Serial);
    } else {
      Serial.println("✅ Update.begin() success");
    }
    
  } else if (upload.status == UPLOAD_FILE_WRITE) {
    if (Update.write(upload.buf, upload.currentSize) != upload.currentSize) {
      Serial.println("❌ Update.write() failed!");
      Update.printError(Serial);
    } else {
      // Show progress every 10%
      static unsigned long lastProgress = 0;
      unsigned long progress = (upload.totalSize > 0) ? (upload.currentSize * 100 / upload.totalSize) : 0;
      if (progress - lastProgress >= 10) {
        Serial.println("📥 Progress: " + String(progress) + "%");
        lastProgress = progress;
      }
    }
    
  } else if (upload.status == UPLOAD_FILE_END) {
    Serial.println("🏁 OTA Upload Finished");
    if (Update.end(true)) {
      Serial.println("✅ Update.end() success - " + String(upload.totalSize) + " bytes written");
    } else {
      Serial.println("❌ Update.end() failed!");
      Update.printError(Serial);
    }
  }
}

void handleRestartEndpoint() {
  if (!server.authenticate(WEB_OTA_USER, WEB_OTA_PASS)) {
    return server.requestAuthentication();
  }
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "text/plain", "Restarting device...");
  delay(1000);
  ESP.restart();
}

void handleManualDoorOpen() {
  if (!ensureAuth()) return;
  triggerAccess("MANUAL", "Manual Web Control");

  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "text/plain", "Door opened manually");
}

void handleMainPage() {
  if (!server.authenticate(WEB_OTA_USER, WEB_OTA_PASS)) {
    return server.requestAuthentication();
  }
  // Read current status for display
  bool accessControlStatus = false;
  bool deviceStatus = false;
  bool doorStatus = false;
  
  if (Firebase.getBool(firebaseData, "/logic_tables/access_control/status")) {
    accessControlStatus = firebaseData.boolData();
  }
  if (Firebase.getBool(firebaseData, "/logic_tables/device_status/status")) {
    deviceStatus = firebaseData.boolData();
  }
  if (Firebase.getBool(firebaseData, "/logic_tables/door_status/status")) {
    doorStatus = firebaseData.boolData();
  }
  
  // Calculate time remaining until device status timeout
  unsigned long timeRemaining = 0;
  if (deviceStatusActive && lastValidRFIDTime > 0) {
    if (millis() - lastValidRFIDTime < deviceStatusTimeout) {
      timeRemaining = deviceStatusTimeout - (millis() - lastValidRFIDTime);
    }
  }
  
  String html = "<!DOCTYPE html><html><head>";
  html += "<title>ESP32 Access Control - OTA Update</title>";
  html += "<meta charset='UTF-8'>";
  html += "<style>";
  html += "body { font-family: Arial, sans-serif; margin: 40px; background-color: #f5f5f5; }";
  html += ".container { max-width: 800px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }";
  html += "h2 { color: #333; border-bottom: 2px solid #4CAF50; padding-bottom: 10px; }";
  html += "form { margin: 20px 0; }";
  html += "input[type='file'] { margin: 10px 0; padding: 10px; border: 1px solid #ddd; border-radius: 5px; width: 100%; }";
  html += "input[type='submit'] { background: #4CAF50; color: white; padding: 12px 24px; border: none; border-radius: 5px; cursor: pointer; font-size: 16px; }";
  html += "input[type='submit']:hover { background: #45a049; }";
  html += "a { display: inline-block; margin: 10px 5px; padding: 10px 15px; background: #2196F3; color: white; text-decoration: none; border-radius: 5px; }";
  html += "a:hover { background: #0b7dda; }";
  html += ".info { background: #e7f3ff; padding: 15px; border-radius: 5px; margin: 20px 0; }";
  html += ".status-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 20px 0; }";
  html += ".status-item { padding: 10px; border-radius: 5px; text-align: center; }";
  html += ".status-true { background: #d4edda; color: #155724; }";
  html += ".status-false { background: #f8d7da; color: #721c24; }";
  html += ".status-info { background: #d1ecf1; color: #0c5460; }";
  html += ".status-warning { background: #fff3cd; color: #856404; }";
  html += "</style>";
  html += "</head><body>";
  html += "<div class='container'>";
  html += "<h2>🚪 ESP32 Access Control System</h2>";
  html += "<div class='info'>";
  html += "<strong>DNS Access:</strong> http://" + String(dnsName) + ".local<br>";
  html += "<strong>IP Address:</strong> http://" + WiFi.localIP().toString() + "<br>";
  html += "<strong>Battery:</strong> " + String(batteryPercentage) + "% (" + String(batteryVoltage, 2) + "V)<br>";
  html += "<strong>Free Heap:</strong> " + String(ESP.getFreeHeap()) + " bytes<br>";
  html += "<strong>Free Sketch Space:</strong> " + String(ESP.getFreeSketchSpace()) + " bytes<br>";
  html += "<strong>Current Sketch Size:</strong> " + String(ESP.getSketchSize()) + " bytes";
  if (lastValidUser != "") {
    html += "<br><strong>Last Valid User:</strong> " + lastValidUser;
    html += "<br><strong>Employee ID:</strong> " + lastValidEmployeeId;
    html += "<br><strong>Device Status Timeout:</strong> " + String(timeRemaining / 1000) + " seconds remaining";
  }
  html += "</div>";
  
  html += "<h3>🔒 System Status</h3>";
  html += "<div class='status-grid'>";
  html += "<div class='status-item " + String(accessControlStatus ? "status-true" : "status-false") + "'>";
  html += "<strong>Access Control:</strong> " + String(accessControlStatus ? "ACTIVE" : "INACTIVE") + "</div>";
  html += "<div class='status-item " + String(deviceStatus ? "status-true" : "status-false") + "'>";
  html += "<strong>Device Status:</strong> " + String(deviceStatus ? "ACTIVE" : "INACTIVE") + "</div>";
  html += "<div class='status-item " + String(doorStatus ? "status-true" : "status-false") + "'>";
  html += "<strong>Door Status:</strong> " + String(doorStatus ? "OPEN" : "CLOSED") + "</div>";
  html += "<div class='status-item " + String(relayState ? "status-true" : "status-false") + "'>";
  html += "<strong>Relay State:</strong> " + String(relayState ? "ON" : "OFF") + "</div>";
  html += "<div class='status-item " + String(doorStatusManualOverride ? "status-true" : "status-false") + "'>";
  html += "<strong>Manual Override:</strong> " + String(doorStatusManualOverride ? "ACTIVE" : "INACTIVE") + "</div>";
  html += "<div class='status-item " + String(deviceStatusActive ? "status-warning" : "status-info") + "'>";
  html += "<strong>Device Status Timeout:</strong> " + String(timeRemaining / 1000) + "s";
  html += "</div>";
  html += "<div class='status-item " + String(emergencyMode ? "status-warning" : "status-info") + "'>";
  html += "<strong>Emergency Mode:</strong> " + String(emergencyMode ? "ACTIVE" : "INACTIVE");
  html += "</div>";
  html += "</div>";
  
  html += "<h3>OTA Firmware Update</h3>";
  html += "<form method='POST' action='/upload' enctype='multipart/form-data'>";
  html += "<input type='file' name='update' accept='.bin' required><br><br>";
  html += "<input type='submit' value='📤 Upload & Update Firmware'>";
  html += "</form>";
  html += "<br>";
  html += "<a href='/status'>📊 Device Status (JSON)</a>";
  html += "<a href='/ota-status'>🔧 OTA Status (JSON)</a>";
  html += "<a href='/restart'>🔄 Restart Device</a>";
  html += "<a href='http://" + String(dnsName) + ".local'>🌐 DNS Access</a>";
  html += "<form method='POST' action='/door/open' style='display:inline; margin-left:10px;'>";
  html += "<input type='submit' value='🚪 Manual Open Door' style='background:#ff9800;'>";
  html += "</form>";
  html += "</div>";
  html += "</body></html>";
  server.send(200, "text/html", html);
}

void handleKaryawanEndpoint() {
  if (!ensureAuth()) return;
  server.sendHeader("Access-Control-Allow-Origin", "*");
  if (Firebase.getJSON(firebaseData, "/karyawan")) {
    FirebaseJson &json = firebaseData.jsonObject();
    String out;
    json.toString(out, true);
    server.send(200, "application/json", out);
  } else {
    String err = String("{\"error\":\"") + firebaseData.errorReason() + "\"}";
    server.send(500, "application/json", err);
  }
}

void handleOTAStatusEndpoint() {
  if (!ensureAuth()) return;
  String json = "{";
  json += "\"ota_hostname\":\"" + String(dnsName) + "\",";
  json += "\"ota_port\":3232,";
  json += "\"ota_password\":\"admin123\",";
  json += "\"ota_ip\":\"" + WiFi.localIP().toString() + "\",";
  json += "\"ota_mdns\":\"" + String(dnsName) + ".local\",";
  json += "\"ota_enabled\":true,";
  json += "\"free_heap\":" + String(ESP.getFreeHeap()) + ",";
  json += "\"free_sketch_space\":" + String(ESP.getFreeSketchSpace()) + ",";
  json += "\"sketch_size\":" + String(ESP.getSketchSize()) + ",";
  json += "\"wifi_connected\":" + String(WiFi.status() == WL_CONNECTED ? "true" : "false") + ",";
  json += "\"wifi_signal\":" + String(WiFi.RSSI()) + ",";
  json += "\"uptime\":" + String(millis());
  json += "}";
  
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.send(200, "application/json", json);
}

// ==================== BATTERY MONITOR FUNCTIONS ====================
float readBatteryVoltage() {
  int rawADC = analogRead(BATTERY_PIN);
  float voltage = (rawADC * REF_VOLTAGE / ADC_RESOLUTION) * VOLTAGE_DIVIDER_RATIO;
  return voltage;
}

int calculateBatteryPercentage(float voltage) {
  if (voltage >= MAX_BATTERY_VOLTAGE) return 100;
  if (voltage <= MIN_BATTERY_VOLTAGE) return 0;
  return (int)((voltage - MIN_BATTERY_VOLTAGE) * 100 / (MAX_BATTERY_VOLTAGE - MIN_BATTERY_VOLTAGE));
}

void updateBatteryStatus() {
  batteryVoltage = readBatteryVoltage();
  batteryPercentage = calculateBatteryPercentage(batteryVoltage);

  FirebaseJson json;
  json.set("voltage", batteryVoltage);
  json.set("percentage", batteryPercentage);
  json.set("timestamp", millis());

  if (Firebase.setJSON(firebaseData, "/battery_status", json)) {
    Serial.println("✓ Battery status updated to Firebase");
    Serial.println("Voltage: " + String(batteryVoltage, 2) + " V");
    Serial.println("Percentage: " + String(batteryPercentage) + " %");
  } else {
    Serial.println("❌ Failed to update battery status: " + firebaseData.errorReason());
  }
}

// ==================== DEVICE STATUS FUNCTIONS ====================
void setDeviceStatus(bool status, String user = "", String employeeId = "") {
  if (Firebase.setBool(firebaseData, "/logic_tables/device_status/status", status)) {
    deviceStatusActive = status;
    if (status) {
      lastValidRFIDTime = millis();
      lastValidUser = user;
      lastValidEmployeeId = employeeId;
      Serial.println("✅ Device Status set to TRUE - User: " + user + " (ID: " + employeeId + ")");
      Serial.println("⏰ Device Status will auto-reset to FALSE in 10 seconds");
    } else {
      lastValidUser = "";
      lastValidEmployeeId = "";
      Serial.println("🔴 Device Status set to FALSE");
    }
  } else {
    Serial.println("❌ Failed to set device status: " + firebaseData.errorReason());
  }
}

void handleDeviceStatusTimeout() {
  // Reset device status to false after 10 seconds timeout if no new valid RFID detected
  if (deviceStatusActive && (millis() - lastValidRFIDTime >= deviceStatusTimeout)) {
    setDeviceStatus(false);
    Serial.println("⏰ Device Status timeout after 10s - Reset to FALSE");
  }
}

// ==================== RFID VALIDATION FUNCTION ====================
String normalizeHexId(String value) {
  String out = "";
  out.reserve(value.length());
  for (size_t i = 0; i < value.length(); i++) {
    char c = value.charAt(i);
    if ((c >= '0' && c <= '9') || (c >= 'A' && c <= 'F') || (c >= 'a' && c <= 'f')) {
      out += (char)toupper(c);
    }
  }
  return out;
}

bool validateRFIDInKaryawan(String rfidUid, String &userName, String &employeeId) {
  Serial.println("🔍 Searching for RFID UID: " + rfidUid + " in karyawan database");

  // Download all karyawan data once
  if (!Firebase.getJSON(firebaseData, "/karyawan")) {
    Serial.println("❌ Failed to read karyawan database");
    return false;
  }

  FirebaseJson &json = firebaseData.jsonObject();
  FirebaseJsonData jsonData;

  // Build a unique list of top-level keys only (order-independent)
  size_t count = json.iteratorBegin();
  Serial.println("📊 JSON nodes: " + String(count));
  String roots = ","; // comma-wrapped list for simple membership checks
  bool found = false;

  for (size_t i = 0; i < count; i++) {
    String key;
    String value;
    int type = 0;
    json.iteratorGet(i, type, key, value);

    // Extract root key (text before first '/')
    int slash = key.indexOf('/') ;
    String root = (slash >= 0) ? key.substring(0, slash) : key;
    if (roots.indexOf(String(",") + root + ",") >= 0) {
      continue; // already processed this root
    }
    roots += root + ",";

    // Read employeeId from JSON without additional network calls
    if (json.get(jsonData, root + "/employeeId")) {
      String storedEmployeeId = normalizeHexId(jsonData.to<String>());
      String scannedUid = normalizeHexId(rfidUid);
      Serial.println("🔑 Checking entry " + root + " - EmployeeID: " + storedEmployeeId);

      if (storedEmployeeId == scannedUid) {
        // Optionally check status is Active
        String status = "Active";
        if (json.get(jsonData, root + "/status")) {
          status = jsonData.to<String>();
        }
        if (status != "Active") {
          Serial.println("⚠  Entry status is not Active, skipping");
          continue;
        }

        // Read name
        if (json.get(jsonData, root + "/name")) {
          userName = jsonData.to<String>();
        } else {
          userName = "";
        }
        employeeId = storedEmployeeId;
        found = true;
        Serial.println("✅ RFID Validated - User: " + userName + " (EmployeeID: " + employeeId + ")");
        break;
      }
    } else {
      Serial.println("⚠  Entry " + root + " missing employeeId field");
    }
  }

  json.iteratorEnd();
  // Debug: count of unique roots discovered
  int uniqueCount = 0; for (int p = 0; p < roots.length(); p++) { if (roots.charAt(p) == ',') uniqueCount++; }
  // roots starts and ends with ',', so unique entries = uniqueCount - 1
  if (roots.length() > 1) uniqueCount -= 1; else uniqueCount = 0;
  Serial.println("📋 Unique karyawan entries discovered: " + String(uniqueCount));
  return found;
}

// ==================== DOOR STATUS LOGIC FUNCTIONS ====================
void checkLogicBasedDoorStatus() {
  // Check every logicCheckInterval to avoid flooding Firebase
  if (millis() - lastLogicCheck < logicCheckInterval) return;
  lastLogicCheck = millis();
  
  // 🔧 NEW: Check if Touch 2 manual override is active (bypass logic for 10 seconds)
  if (touch2ManualOverride && millis() - touch2OverrideTime < 10000) {
    Serial.println("🔒 Touch 2 Manual Override Active - Logic bypassed");
    return; // Skip logic check when manual override is active
  } else if (touch2ManualOverride && millis() - touch2OverrideTime >= 10000) {
    // Reset manual override after 10 seconds
    touch2ManualOverride = false;
    Serial.println("🔄 Touch 2 Manual Override expired - Logic re-enabled");
  }
  
  // Read access_control status
  bool accessControlStatus = false;
  if (Firebase.getBool(firebaseData, "/logic_tables/access_control/status")) {
    accessControlStatus = firebaseData.boolData();
  } else {
    Serial.println("❌ Failed to read access_control status");
    return;
  }
  
  // Read device_status status
  bool deviceStatus = false;
  if (Firebase.getBool(firebaseData, "/logic_tables/device_status/status")) {
    deviceStatus = firebaseData.boolData();
  } else {
    Serial.println("❌ Failed to read device_status status");
    return;
  }
  
  // Read current door status
  bool currentDoorStatus = false;
  if (Firebase.getBool(firebaseData, "/logic_tables/door_status/status")) {
    currentDoorStatus = firebaseData.boolData();
  }
  
  // 🔧 FIXED LOGIC: Door status should ONLY be true when BOTH access_control AND device_status are true
  bool shouldDoorBeOpen = accessControlStatus && deviceStatus;
  
  if (shouldDoorBeOpen) {
    // Both conditions are met - door should be open
    if (!currentDoorStatus) {
      // Set door status to true in Firebase
      if (Firebase.setBool(firebaseData, "/logic_tables/door_status/status", true)) {
        doorStatusTriggerTime = millis();
        Serial.println("✅ Both conditions met (Access Control: " + String(accessControlStatus) + ", Device Status: " + String(deviceStatus) + ") - Door status set to TRUE");
      } else {
        Serial.println("❌ Failed to set door status to TRUE");
      }
    }
    
    // Auto-reset door status to false after 5 seconds
    if (currentDoorStatus && millis() - doorStatusTriggerTime >= 5000) {
      if (Firebase.setBool(firebaseData, "/logic_tables/door_status/status", false)) {
        Serial.println("🔄 Logic-based door status auto-reset to FALSE after 5s");
      }
    }
  } else {
    // Either condition is false - door should be closed immediately (unless manual override is active)
    if (currentDoorStatus && !touch2ManualOverride) {
      if (Firebase.setBool(firebaseData, "/logic_tables/door_status/status", false)) {
        Serial.println("❌ Conditions not met (Access Control: " + String(accessControlStatus) + ", Device Status: " + String(deviceStatus) + ") - Door status set to FALSE");
      }
    }
  }
}

void monitorDoorStatusFromFirebase() {
  static unsigned long lastDoorCheck = 0;
  
  // Check every 500ms
  if (millis() - lastDoorCheck < 500) return;
  lastDoorCheck = millis();
  
  if (Firebase.getBool(firebaseData, "/logic_tables/door_status/status")) {
    bool currentDoorStatus = firebaseData.boolData();
    
    // If door status changed to 1 and relay is not active, trigger relay
    if (currentDoorStatus && !lastFirebaseDoorStatus && !relayState) {
      digitalWrite(RELAY_PIN, LOW);
      relayState = true;
      relayStartTime = millis();
      Serial.println("🚪 Door status triggered relay");
      beepBuzzer(1);
    }
    
    lastFirebaseDoorStatus = currentDoorStatus;
  }
}

// ==================== ACCESS CONTROL FUNCTIONS ====================
void handleGuestTimeout() {
  if (guestWaiting && millis() - guestRequestTime >= guestWaitTimeout) {
    guestWaiting = false;
    Serial.println("❌ Guest access timeout");
    beepBuzzer(3);
  }
}

void handleRelayTimer() {
  if (relayState && millis() - relayStartTime >= relayDuration) {
    digitalWrite(RELAY_PIN, HIGH);
    relayState = false;
    Serial.println("🔒 Door closed automatically");
  }
}

void handleDoorStatusAutoReset() {
  // Handle manual door status reset after 10 seconds
  if (doorStatusActive && millis() - doorStatusActiveTime >= doorStatusResetDelay) {
    doorStatusActive = false;
    Serial.println("🔄 Door status auto-reset");
  }
}

void handleTouchSensors() {
  static bool lastTouch1State = false;
  static bool lastTouch2State = false;

  bool currentTouch1 = digitalRead(TOUCH_PIN_1) == HIGH;
  bool currentTouch2 = digitalRead(TOUCH_PIN_2) == HIGH;

  // Touch 1: Guest request (existing functionality)
  if (currentTouch1 && !lastTouch1State) {
    sendGuestRequest("TOUCH_1", "Guest Touch Sensor 1");
  }

  // Touch 2: Direct door control (new functionality)
  if (currentTouch2 && !lastTouch2State) {
    handleTouch2DirectDoor();
  }

  lastTouch1State = currentTouch1;
  lastTouch2State = currentTouch2;
}

void handleTouch2DirectDoor() {
  // 🚨 NEW: Check emergency mode first - block all access if emergency mode is active
  if (emergencyMode) {
    Serial.println("🚨 Emergency Mode Active - Touch 2 access BLOCKED");
    beepBuzzer(5); // 5 beeps to indicate emergency mode block
    return;
  }
  
  // 🔧 NEW: Touch 2 directly sets door_status to true (bypasses access_control and device_status logic)
  if (Firebase.setBool(firebaseData, "/logic_tables/door_status/status", true)) {
    doorStatusTriggerTime = millis();
    touch2ManualOverride = true;  // 🔧 NEW: Activate manual override to prevent logic override
    touch2OverrideTime = millis();
    Serial.println("🚪 Touch 2 pressed - Door status set to TRUE (Direct control - Manual Override Active)");
    beepBuzzer(2); // Double beep to indicate direct door control
  } else {
    Serial.println("❌ Failed to set door status via Touch 2: " + firebaseData.errorReason());
    beepBuzzer(3);
  }
}

void sendGuestRequest(String sensorId, String sensorName) {
  // 🚨 NEW: Check emergency mode first - block all access if emergency mode is active
  if (emergencyMode) {
    Serial.println("🚨 Emergency Mode Active - Guest request BLOCKED");
    beepBuzzer(5); // 5 beeps to indicate emergency mode block
    return;
  }
  
  FirebaseJson json;
  json.set("approvedAt", 0);
  json.set("approvedBy", "-");
  json.set("sensor_id", sensorId);
  json.set("sensor_name", sensorName);
  json.set("status", "waiting");
  json.set("timestamp", millis());

  if (Firebase.pushJSON(firebaseData, "/guest_requests", json)) {
    Serial.println("📨 Guest request queued: " + sensorId + " - " + sensorName);
    beepBuzzer(1);
    sendGuestEmailNotification(sensorId, sensorName);
  } else {
    Serial.println("❌ Failed to push guest request: " + firebaseData.errorReason());
    beepBuzzer(3);
  }
}

void checkDoorStatusForGuest(String sensorId, String sensorName) {
  if (Firebase.getBool(firebaseData, "/door_status")) {
    if (firebaseData.boolData()) {
      triggerAccess(sensorId, sensorName);
      guestWaiting = false;
    }
  }
}

// ==================== SMTP/EMAIL FUNCTIONS ====================
static const char BASE64_TABLE[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

String base64Encode(const String &input) {
  const uint8_t *data = (const uint8_t *)input.c_str();
  size_t len = input.length();
  String out;
  out.reserve(((len + 2) / 3) * 4);
  for (size_t i = 0; i < len; i += 3) {
    uint32_t n = (uint32_t)data[i] << 16;
    if (i + 1 < len) n |= (uint32_t)data[i + 1] << 8;
    if (i + 2 < len) n |= (uint32_t)data[i + 2];
    out += BASE64_TABLE[(n >> 18) & 63];
    out += BASE64_TABLE[(n >> 12) & 63];
    out += (i + 1 < len) ? BASE64_TABLE[(n >> 6) & 63] : '=';
    out += (i + 2 < len) ? BASE64_TABLE[n & 63] : '=';
  }
  return out;
}

bool readSmtpResponse(WiFiClientSecure &client, int expectCode, uint32_t timeoutMs = 8000) {
  uint32_t start = millis();
  while (client.connected() && millis() - start < timeoutMs) {
    while (client.available()) {
      String line = client.readStringUntil('\n');
      line.trim();
      if (line.length() >= 3 && isDigit(line[0]) && isDigit(line[1]) && isDigit(line[2])) {
        int code = line.substring(0, 3).toInt();
        // Lines with '-' indicate more lines; final line has space
        if (line.length() >= 4 && line[3] == ' ') {
          return code == expectCode;
        }
      }
    }
    delay(10);
  }
  return false;
}

bool smtpCommand(WiFiClientSecure &client, const String &cmd, int expectCode) {
  if (cmd.length()) {
    client.print(cmd);
  }
  return readSmtpResponse(client, expectCode);
}

void sendGuestEmailNotification(String sensorId, String sensorName) {
  WiFiClientSecure client;
  client.setInsecure(); // For simplicity; consider setCACert for production

  if (!client.connect(SMTP_HOST, SMTP_PORT)) {
    Serial.println("❌ SMTP TLS connect failed");
    return;
  }

  if (!readSmtpResponse(client, 220)) {
    Serial.println("❌ SMTP banner not received");
    client.stop();
    return;
  }

  // EHLO
  if (!smtpCommand(client, String("EHLO ") + dnsName + "\r\n", 250)) {
    Serial.println("❌ EHLO failed");
    client.stop();
    return;
  }

  // AUTH LOGIN
  if (!smtpCommand(client, "AUTH LOGIN\r\n", 334)) {
    Serial.println("❌ AUTH LOGIN not accepted");
    client.stop();
    return;
  }

  String userB64 = base64Encode(String(EMAIL_SENDER));
  if (!smtpCommand(client, userB64 + "\r\n", 334)) {
    Serial.println("❌ Username rejected");
    client.stop();
    return;
  }
  String passB64 = base64Encode(String(EMAIL_APP_PASSWORD));
  if (!smtpCommand(client, passB64 + "\r\n", 235)) {
    Serial.println("❌ Password rejected");
    client.stop();
    return;
  }

  // MAIL FROM, RCPT TO
  if (!smtpCommand(client, String("MAIL FROM:<") + EMAIL_SENDER + ">\r\n", 250)) {
    Serial.println("❌ MAIL FROM failed");
    client.stop();
    return;
  }
  if (!smtpCommand(client, String("RCPT TO:<") + EMAIL_RECIPIENT + ">\r\n", 250)) {
    Serial.println("❌ RCPT TO failed");
    client.stop();
    return;
  }

  if (!smtpCommand(client, "DATA\r\n", 354)) {
    Serial.println("❌ DATA not accepted");
    client.stop();
    return;
  }

  String subject = String("Guest Request from ") + sensorName;
  String body;
  body += "Guest request received\r\n";
  body += "Sensor ID: " + sensorId + "\r\n";
  body += "Sensor Name: " + sensorName + "\r\n";
  body += "Status: waiting\r\n";
  body += "Timestamp(ms): " + String(millis()) + "\r\n";

  // Email headers
  client.print("From: \"ESP32 Access\" <" + String(EMAIL_SENDER) + ">\r\n");
  client.print("To: <" + String(EMAIL_RECIPIENT) + ">\r\n");
  client.print("Subject: " + subject + "\r\n");
  client.print("MIME-Version: 1.0\r\n");
  client.print("Content-Type: text/plain; charset=UTF-8\r\n");
  client.print("Content-Transfer-Encoding: 7bit\r\n\r\n");
  client.print(body + "\r\n.\r\n");

  if (!readSmtpResponse(client, 250)) {
    Serial.println("❌ Sending DATA failed");
    client.stop();
    return;
  }

  smtpCommand(client, "QUIT\r\n", 221);
  client.stop();
  Serial.println("✅ Email notification sent");
}

void handleRFID() {
  if (!mfrc522.PICC_IsNewCardPresent() || !mfrc522.PICC_ReadCardSerial()) return;
  
  uidString = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    uidString += String(mfrc522.uid.uidByte[i] < 0x10 ? "0" : "");
    uidString += String(mfrc522.uid.uidByte[i], HEX);
  }
  uidString.toUpperCase();
  
  Serial.println("📱 RFID detected: " + uidString);
  
  // 🚨 NEW: Check emergency mode first - block all access if emergency mode is active
  if (emergencyMode) {
    Serial.println("🚨 Emergency Mode Active - RFID access BLOCKED");
    beepBuzzer(5); // 5 beeps to indicate emergency mode block
    mfrc522.PICC_HaltA();
    mfrc522.PCD_StopCrypto1();
    return;
  }
  
  // 🔑 NEW: Validate RFID by searching through karyawan database for matching employeeId
  String userName = "";
  String employeeId = "";
  
  if (validateRFIDInKaryawan(uidString, userName, employeeId)) {
    // Valid RFID found in karyawan database
    setDeviceStatus(true, userName, employeeId);
    // 🔧 FIXED: Don't trigger relay directly here - relay should only be controlled by door_status
    // The relay will be triggered by monitorDoorStatusFromFirebase() when door_status becomes true
    Serial.println("✅ Valid RFID detected - Device status set to TRUE");
    Serial.println("🔑 Relay will be triggered when door_status becomes TRUE (requires access_control = TRUE)");
  } else {
    Serial.println("❌ Access denied - RFID not found in karyawan database");
    beepBuzzer(3);
    
    // Set device status to FALSE for invalid RFID
    setDeviceStatus(false);
  }
  
  mfrc522.PICC_HaltA();
  mfrc522.PCD_StopCrypto1();
}

void triggerAccess(String sensorId, String sensorName) {
  if (relayState) return;

  digitalWrite(RELAY_PIN, LOW);
  relayState = true;
  relayStartTime = millis();
  
  // Log access
  FirebaseJson json;
  json.set("user", sensorName);
  json.set("sensor_id", sensorId);
  json.set("timestamp", millis());
  json.set("access_granted", true);
  json.set("method", sensorId.startsWith("UID") ? "RFID_VALIDATION" : "MANUAL");
  Firebase.pushJSON(firebaseData, "/access_logs", json);

  Serial.println("🎛  Access granted for: " + sensorName);
}

// ==================== EMERGENCY MODE FUNCTIONS ====================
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
  } else {
    // If we can't read emergency mode, assume it's false (normal mode)
    if (emergencyMode) {
      emergencyMode = false;
      Serial.println("⚠  Emergency mode read failed - Assuming normal mode");
    }
  }
}

// ==================== UTILITY FUNCTIONS ====================
void beepBuzzer(int count) {
  for (int i = 0; i < count; i++) {
    digitalWrite(BUZZER_PIN, HIGH);
    delay(100);
    digitalWrite(BUZZER_PIN, LOW);
    if (i < count - 1) delay(100);
  }
}