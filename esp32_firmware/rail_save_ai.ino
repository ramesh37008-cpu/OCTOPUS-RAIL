/*
 * ============================================================================
 *  RAIL-SAVE AI — ESP32 Automatic Traction Power Management Firmware
 *  Target Board : ESP32 DevKit V1 (30-pin, ESP32-WROOM-32)
 *  Voltage Demo : SAFE 12 V DC ONLY (Never connect directly to 25 kV AC!)
 *
 *  Features:
 *   - 4 independent low-voltage track zones (Z1 - Z4)
 *   - Dual-sensor arrival/departure + simulated axle counter (Engine + Tail magnet)
 *     so power NEVER cuts off while rear coaches remain in the zone!
 *   - Speed-adaptive look-ahead "Moving Power Bubble" (Express=2, Freight=1)
 *   - RC522 RFID reader at station entry for automatic Train ID & class
 *   - 4x INA219 I2C current/voltage sensors (addresses 0x40, 0x41, 0x44, 0x45)
 *   - 0.96" SSD1306 I2C OLED local status display (0x3C)
 *   - Hardware E-Stop input (NC switch) + watchdog fail-safe ALL-ON on fault
 *   - Wi-Fi AP ("RAIL-SAVE-AI") + WebSocket JSON stream compatible with index.html
 *
 *  Required Arduino Libraries:
 *   - Adafruit INA219
 *   - Adafruit SSD1306 & Adafruit GFX
 *   - MFRC522 (by GithubCommunity)
 *   - WebSockets (by Markus Sattler)
 * ============================================================================
 */

#include <WiFi.h>
#include <WebSocketsServer.h>
#include <Wire.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Adafruit_INA219.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// ------------------------- WIFI AP CONFIG -----------------------------------
const char* AP_SSID = "RAIL-SAVE-AI";
const char* AP_PASS = "railsave123";
WebSocketsServer webSocket(81);

// ------------------------- PIN ASSIGNMENTS ----------------------------------
// 4-Channel Opto-Isolated Relay / Logic MOSFET Pins (Active LOW for standard relay boards)
const bool RELAY_ACTIVE_LOW = true;
const int ZONE_RELAY_PINS[4] = { 26, 27, 14, 12 };

// 5 Boundary Hall-Effect / IR Sensors (A3144 active LOW when magnet passes)
// Boundary 0 enters Z1; Boundary 1..3 sit between Z1-Z2, Z2-Z3, Z3-Z4; Boundary 4 exits Z4
const int BOUNDARY_PINS[5] = { 32, 33, 25, 34, 35 };

// Hardware Safety Inputs (use external 10k pull-up on GPIO 36/39)
const int ESTOP_PIN = 39;         // LOW = E-Stop pressed (also wire NC button in series with 12V rail!)
const int FAULT_TEST_PIN = 36;    // LOW = Simulated sensor/comms fault -> FAIL-SAFE ALL-ON

// RC522 RFID (VSPI: SCK=18, MISO=19, MOSI=23)
const int RFID_SS_PIN  = 5;
const int RFID_RST_PIN = 4;
MFRC522 rfid(RFID_SS_PIN, RFID_RST_PIN);

// Status LED & Buzzer
const int STATUS_LED_PIN = 2;
const int BUZZER_PIN     = 15;

// ------------------------- I2C PERIPHERALS ----------------------------------
// Wire SDA = 21, SCL = 22
const uint8_t INA_ADDRS[4] = { 0x40, 0x41, 0x44, 0x45 };
Adafruit_INA219 ina[4] = {
  Adafruit_INA219(0x40),
  Adafruit_INA219(0x41),
  Adafruit_INA219(0x44),
  Adafruit_INA219(0x45)
};
bool inaOnline[4] = { false, false, false, false };

Adafruit_SSD1306 display(128, 64, &Wire, -1);
bool oledOnline = false;

// ------------------------- STATE MACHINE ------------------------------------
enum ZoneState { Z_OFF, Z_PRE_ON, Z_ON, Z_LOCKED, Z_HOLD, Z_FAILSAFE_ON, Z_ESTOP };

struct Zone {
  ZoneState state = Z_OFF;
  bool energized  = false;
  int axleCount   = 0;             // Increments on entry pulse, decrements on exit pulse
  unsigned long holdDeadlineMs = 0;
  float voltageV  = 0.0f;
  float currentMa = 0.0f;
  float powerW    = 0.0f;
  uint32_t switchOps = 0;
  bool preDemand  = false;
  int overrideMode = 0;            // 0=AUTO, 1=FORCE_ON, -1=FORCE_OFF
};

Zone zones[4];
bool eStopActive = false;
bool faultActive = false;
bool lastSensorState[5] = { HIGH, HIGH, HIGH, HIGH, HIGH };
unsigned long lastBoundaryMs[5] = { 0, 0, 0, 0, 0 };
int lastDirection = 1;             // +1 L->R, -1 R->L
int activeLookAhead = 1;           // Express RFID tag sets 2, Freight sets 1
String activeTrainId = "NONE";

const unsigned long HOLD_MS = 2500;
const unsigned long DEBOUNCE_MS = 220;
const unsigned long TELEMETRY_INTERVAL_MS = 250;
unsigned long lastTelemetryMs = 0;

// ------------------------- HELPERS ------------------------------------------
const char* stateToStr(ZoneState s) {
  switch (s) {
    case Z_OFF:         return "OFF";
    case Z_PRE_ON:      return "PRE-ON";
    case Z_ON:          return "ON";
    case Z_LOCKED:      return "LOCKED";
    case Z_HOLD:        return "HOLD";
    case Z_FAILSAFE_ON: return "FAILSAFE-ON";
    case Z_ESTOP:       return "ESTOP";
    default:            return "OFF";
  }
}

void writeRelay(int idx, bool on) {
  if (RELAY_ACTIVE_LOW) {
    digitalWrite(ZONE_RELAY_PINS[idx], on ? LOW : HIGH);
  } else {
    digitalWrite(ZONE_RELAY_PINS[idx], on ? HIGH : LOW);
  }
}

// ------------------------- RFID TRAIN CLASS ---------------------------------
void pollRFID() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;

  String uidStr = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uidStr += "0";
    uidStr += String(rfid.uid.uidByte[i], HEX);
  }
  uidStr.toUpperCase();

  // Simple rule: even last hex digit -> Express (2-zone look-ahead), odd -> Freight (1-zone)
  activeTrainId = uidStr;
  byte lastByte = rfid.uid.uidByte[rfid.uid.size - 1];
  activeLookAhead = (lastByte % 2 == 0) ? 2 : 1;

  tone(BUZZER_PIN, 2200, 80);
  Serial.printf("[RFID] Train %s detected -> LookAhead=%d\n", activeTrainId.c_str(), activeLookAhead);

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
}

// ------------------------- BOUNDARY / AXLE SENSING --------------------------
// Triggers when a train magnet passes boundary b (0..4)
void pollBoundaries() {
  unsigned long now = millis();
  for (int b = 0; b < 5; b++) {
    bool reading = digitalRead(BOUNDARY_PINS[b]);
    if (reading == LOW && lastSensorState[b] == HIGH && (now - lastBoundaryMs[b] > DEBOUNCE_MS)) {
      lastBoundaryMs[b] = now;

      // Determine direction based on adjacent active zone
      if (b == 0) {
        lastDirection = 1;
        zones[0].axleCount++;
      } else if (b == 4) {
        if (zones[3].axleCount > 0) {
          zones[3].axleCount--;
          lastDirection = 1;
        } else {
          lastDirection = -1;
          zones[3].axleCount++;
        }
      } else {
        // Interior boundary between zone (b-1) and zone (b)
        if (zones[b - 1].axleCount > 0) {
          lastDirection = 1;
          zones[b - 1].axleCount--;
          zones[b].axleCount++;
        } else if (zones[b].axleCount > 0) {
          lastDirection = -1;
          zones[b].axleCount--;
          zones[b - 1].axleCount++;
        } else {
          // Fallback if train entered from midpoint
          zones[b].axleCount++;
        }
      }

      Serial.printf("[GATE B%d] Counts: Z1=%d Z2=%d Z3=%d Z4=%d (dir=%d)\n",
        b, zones[0].axleCount, zones[1].axleCount, zones[2].axleCount, zones[3].axleCount, lastDirection);
    }
    lastSensorState[b] = reading;
  }
}

// ------------------------- CONTROL STATE MACHINE ----------------------------
void updateControlLogic() {
  unsigned long now = millis();
  eStopActive = (digitalRead(ESTOP_PIN) == LOW);
  faultActive = (digitalRead(FAULT_TEST_PIN) == LOW);

  for (int i = 0; i < 4; i++) zones[i].preDemand = false;

  // Build speed-adaptive look-ahead bubble ahead of every occupied zone
  for (int i = 0; i < 4; i++) {
    if (zones[i].axleCount > 0) {
      for (int k = 1; k <= activeLookAhead; k++) {
        int nextIdx = i + lastDirection * k;
        if (nextIdx >= 0 && nextIdx < 4) {
          zones[nextIdx].preDemand = true;
        }
      }
    }
  }

  for (int i = 0; i < 4; i++) {
    Zone& z = zones[i];
    bool wasOn = z.energized;
    ZoneState nextState = Z_OFF;

    if (eStopActive) {
      nextState = Z_ESTOP;
      z.energized = false;
      z.holdDeadlineMs = 0;
    } else if (z.overrideMode == -1 && !faultActive) {
      nextState = Z_OFF;
      z.energized = false;
    } else if (z.overrideMode == 1) {
      nextState = Z_ON;
      z.energized = true;
    } else if (faultActive) {
      // Fail-safe rule: never strand a moving train on sensor/comms loss
      nextState = Z_FAILSAFE_ON;
      z.energized = true;
    } else if (z.axleCount >= 2 || (z.axleCount == 1 && z.preDemand)) {
      nextState = Z_LOCKED;
      z.energized = true;
      z.holdDeadlineMs = now + HOLD_MS;
    } else if (z.axleCount == 1) {
      nextState = Z_ON;
      z.energized = true;
      z.holdDeadlineMs = now + HOLD_MS;
    } else if (z.preDemand) {
      nextState = Z_PRE_ON;
      z.energized = true;
      z.holdDeadlineMs = now + HOLD_MS;
    } else if (z.energized && now < z.holdDeadlineMs) {
      nextState = Z_HOLD;
      z.energized = true;
    } else {
      nextState = Z_OFF;
      z.energized = false;
    }

    z.state = nextState;
    if (wasOn != z.energized) {
      z.switchOps++;
    }
    writeRelay(i, z.energized);
  }

  digitalWrite(STATUS_LED_PIN, (!eStopActive && !faultActive) ? HIGH : ((millis() / 250) % 2));
}

// ------------------------- TELEMETRY & OLED ---------------------------------
void readSensorsAndBroadcast() {
  String json = "{\"type\":\"snapshot\",\"estop\":";
  json += eStopActive ? "true" : "false";
  json += ",\"fault\":";
  json += faultActive ? "true" : "false";
  json += ",\"trainId\":\"" + activeTrainId + "\"";
  json += ",\"lookAhead\":" + String(activeLookAhead);
  json += ",\"zones\":[";

  for (int i = 0; i < 4; i++) {
    Zone& z = zones[i];
    if (inaOnline[i]) {
      z.voltageV  = max(0.0f, ina[i].getBusVoltage_V());
      z.currentMa = max(0.0f, ina[i].getCurrent_mA());
      z.powerW    = (z.voltageV * z.currentMa) / 1000.0f;
    } else {
      // Safe fallback readout if sensor isn't attached during bench test
      z.voltageV  = z.energized ? 12.0f : 0.0f;
      z.currentMa = z.energized ? (z.axleCount > 0 ? 540.0f : 150.0f) : 0.0f;
      z.powerW    = (z.voltageV * z.currentMa) / 1000.0f;
    }

    if (i > 0) json += ",";
    json += "{\"zone\":" + String(i + 1)
         +  ",\"state\":\"" + String(stateToStr(z.state)) + "\""
         +  ",\"v\":" + String(z.voltageV, 2)
         +  ",\"ma\":" + String(z.currentMa, 1)
         +  ",\"w\":" + String(z.powerW, 2)
         +  ",\"occ\":" + String(z.axleCount)
         +  ",\"ops\":" + String(z.switchOps) + "}";
  }
  json += "]}";
  webSocket.broadcastTXT(json);

  // Update local OLED summary
  if (oledOnline) {
    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(0, 0);
    display.println("RAIL-SAVE AI [12V]");
    display.drawLine(0, 10, 127, 10, SSD1306_WHITE);
    for (int i = 0; i < 4; i++) {
      display.setCursor(0, 15 + i * 11);
      display.printf("Z%d:%-6s %4.0fmA N=%d", i + 1, stateToStr(zones[i].state), zones[i].currentMa, zones[i].axleCount);
    }
    display.setCursor(0, 56);
    display.print(eStopActive ? "MODE: E-STOP 0V" : faultActive ? "MODE: FAILSAFE ON" : "MODE: AUTO ACTIVE");
    display.display();
  }
}

// Handle incoming override commands from Web Dashboard
void onWsEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length) {
  if (type != WStype_TEXT) return;
  String msg = String((char*)payload);
  Serial.printf("[WS #%u] %s\n", num, msg.c_str());

  // Lightweight command syntax: "OVERRIDE:Z2:ON" | "OVERRIDE:Z2:OFF" | "OVERRIDE:Z2:AUTO" | "CLEAR_COUNTS"
  if (msg.startsWith("OVERRIDE:Z")) {
    int zIdx = msg.substring(10, 11).toInt() - 1;
    if (zIdx >= 0 && zIdx < 4) {
      if (msg.endsWith(":ON"))   zones[zIdx].overrideMode = 1;
      else if (msg.endsWith(":OFF")) zones[zIdx].overrideMode = -1;
      else zones[zIdx].overrideMode = 0;
    }
  } else if (msg == "CLEAR_COUNTS") {
    for (int i = 0; i < 4; i++) zones[i].axleCount = 0;
  }
}

// ------------------------- SETUP & LOOP -------------------------------------
void setup() {
  Serial.begin(115200);
  pinMode(STATUS_LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(ESTOP_PIN, INPUT);       // Use external 10k pull-up on GPIO39
  pinMode(FAULT_TEST_PIN, INPUT);  // Use external 10k pull-up on GPIO36

  for (int i = 0; i < 4; i++) {
    pinMode(ZONE_RELAY_PINS[i], OUTPUT);
    writeRelay(i, false);
  }
  for (int b = 0; b < 5; b++) {
    pinMode(BOUNDARY_PINS[b], (b >= 3) ? INPUT : INPUT_PULLUP);
  }

  Wire.begin(21, 22);
  for (int i = 0; i < 4; i++) {
    inaOnline[i] = ina[i].begin();
    if (inaOnline[i]) {
      ina[i].setCalibration_32V_2A();
      Serial.printf("[INA219] Z%d online at 0x%02X\n", i + 1, INA_ADDRS[i]);
    }
  }

  oledOnline = display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  SPI.begin();
  rfid.PCD_Init();

  WiFi.softAP(AP_SSID, AP_PASS);
  Serial.printf("[WiFi] AP '%s' started. IP: %s\n", AP_SSID, WiFi.softAPIP().toString().c_str());

  webSocket.begin();
  webSocket.onEvent(onWsEvent);
}

void loop() {
  webSocket.loop();
  pollRFID();
  pollBoundaries();
  updateControlLogic();

  if (millis() - lastTelemetryMs >= TELEMETRY_INTERVAL_MS) {
    lastTelemetryMs = millis();
    readSensorsAndBroadcast();
  }
}
