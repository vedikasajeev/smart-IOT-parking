#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <Firebase_ESP_Client.h>
#include "secrets.h"

// MobiPark two-bay sensor bridge.
// GPIO 25 = Slot 1 sensor OUT; GPIO 26 = Slot 2 sensor OUT.
static const int SLOT1_PIN = 25;
static const int SLOT2_PIN = 26;

// Common IR obstacle modules are active LOW. If yours reports LOW when clear,
// change this to HIGH after testing with Serial Monitor.
static const int SENSOR_ACTIVE_LEVEL = LOW;

FirebaseData fbdo;
FirebaseAuth auth;
FirebaseConfig config;

unsigned long lastUpdate = 0;
const unsigned long UPDATE_INTERVAL_MS = 1500;

String readSlotState(int pin) {
  return digitalRead(pin) == SENSOR_ACTIVE_LEVEL ? "occupied" : "empty";
}

void setup() {
  Serial.begin(115200);
  pinMode(SLOT1_PIN, INPUT_PULLUP);
  pinMode(SLOT2_PIN, INPUT_PULLUP);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("Wi-Fi connected. IP: ");
  Serial.println(WiFi.localIP());

  config.api_key = FIREBASE_API_KEY;
  config.database_url = "https://mobipark-iot-default-rtdb.firebaseio.com";

  auth.user.email = DEVICE_EMAIL;
  auth.user.password = DEVICE_PASSWORD;

  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);
  Serial.println("Firebase client started; waiting for authentication.");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    WiFi.reconnect();
    delay(500);
    return;
  }

  if (millis() - lastUpdate < UPDATE_INTERVAL_MS) return;
  lastUpdate = millis();

  String slot1 = readSlotState(SLOT1_PIN);
  String slot2 = readSlotState(SLOT2_PIN);

  Serial.printf("Slot 1: %s | Slot 2: %s\n", slot1.c_str(), slot2.c_str());

  if (Firebase.ready()) {
    if (!Firebase.RTDB.setString(&fbdo, "/slots/slot1/status", slot1)) {
      Serial.print("Slot 1 Firebase error: ");
      Serial.println(fbdo.errorReason());
    }
    if (!Firebase.RTDB.setString(&fbdo, "/slots/slot2/status", slot2)) {
      Serial.print("Slot 2 Firebase error: ");
      Serial.println(fbdo.errorReason());
    }
  } else {
    Serial.println("Firebase is not ready yet; check device email/password and API key.");
  }
}
