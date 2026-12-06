
#include <WiFi.h>
#include <WebServer.h>
#include <ArduinoJson.h>
#include <ESP32Servo.h>
#include "secrets.h"

// LA3 ESP32 DevKit V1 - Hotspot Firmware

const char* AP_SSID = "LA3-ESP32";
const char* AP_PASSWORD = "LA3ESP32@123";

WebServer server(80);
Servo servoMotor;

const int safeOutputPins[] = {
  4, 13, 14, 16, 17, 18, 19,
  21, 22, 23, 25, 26, 27, 32, 33
};

bool isSafeOutputPin(int pin) {
  for (int p : safeOutputPins) {
    if (p == pin) return true;
  }
  return false;
}

void addCorsHeaders() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  server.sendHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, X-LA3-Device-ID, X-LA3-Device-Secret"
  );
}

void sendResponse(int code, const char* body) {
  addCorsHeaders();
  server.send(code, "application/json", body);
}

void handleOptions() {
  addCorsHeaders();
  server.send(204);
}

void handleControl() {
  if (server.header("X-LA3-Device-ID") != LA3_DEVICE_ID ||
      server.header("X-LA3-Device-Secret") != LA3_DEVICE_SECRET) {
    sendResponse(401, "{\"error\":\"Unauthorized\"}");
    return;
  }

  StaticJsonDocument<512> doc;

  if (deserializeJson(doc, server.arg("plain"))) {
    sendResponse(400, "{\"error\":\"Invalid JSON\"}");
    return;
  }

  String type = doc["type"] | "";
  String mode = doc["mode"] | "";
  int pin = doc["pin"] | -1;
  float value = doc["value"] | 0;

  if (!isSafeOutputPin(pin)) {
    sendResponse(400, "{\"error\":\"Unsafe or unsupported GPIO pin\"}");
    return;
  }

  if (type == "PWM") {
    if (mode == "Servo") {
      if (!servoMotor.attached()) {
        servoMotor.setPeriodHertz(50);
        servoMotor.attach(pin, 500, 2500);
      }

      servoMotor.write(constrain((int)value, 0, 180));
    } else {
      int duty = constrain((int)(value * 255.0 / 100.0), 0, 255);
      analogWrite(pin, duty);
    }
  } else {
    pinMode(pin, OUTPUT);
    digitalWrite(pin, value ? HIGH : LOW);
  }

  sendResponse(200, "{\"success\":true}");
}

void setup() {
  Serial.begin(115200);

  WiFi.mode(WIFI_AP);

  if (!WiFi.softAP(AP_SSID, AP_PASSWORD)) {
    Serial.println("Hotspot creation failed!");
    return;
  }

  Serial.println("LA3 ESP32 Hotspot Ready");
  Serial.print("SSID: ");
  Serial.println(AP_SSID);
  Serial.print("IP: ");
  Serial.println(WiFi.softAPIP());

  const char* headers[] = {
    "X-LA3-Device-ID",
    "X-LA3-Device-Secret"
  };

  server.collectHeaders(headers, 2);

  server.on("/", HTTP_GET, []() {
    addCorsHeaders();
    server.send(200, "text/plain", "LA3 ESP32 Ready");
  });

  server.on("/api/control", HTTP_OPTIONS, handleOptions);
  server.on("/api/control", HTTP_POST, handleControl);

  server.begin();
}

void loop() {
  server.handleClient();
}
