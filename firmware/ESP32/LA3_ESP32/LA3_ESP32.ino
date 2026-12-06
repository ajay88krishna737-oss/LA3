
#include <WiFi.h>
#include <WebServer.h>
#include <ArduinoJson.h>
#include <ESP32Servo.h>

// LA3 ESP32 Firmware
// ESP32 DevKit V1

const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

const char* DEVICE_ID = "YOUR_DEVICE_ID";
const char* DEVICE_SECRET = "YOUR_DEVICE_SECRET";

WebServer server(80);
Servo servoMotor;

void handleControl() {
  if (server.header("X-LA3-Device-ID") != DEVICE_ID ||
      server.header("X-LA3-Device-Secret") != DEVICE_SECRET) {
    server.send(401, "application/json", "{\"error\":\"Unauthorized\"}");
    return;
  }

  StaticJsonDocument<512> doc;

  if (deserializeJson(doc, server.arg("plain"))) {
    server.send(400, "application/json", "{\"error\":\"Invalid JSON\"}");
    return;
  }

  String type = doc["type"] | "";
  String mode = doc["mode"] | "";
  int pin = doc["pin"] | -1;
  float value = doc["value"] | 0;

  if (pin < 0 || pin > 39) {
    server.send(400, "application/json", "{\"error\":\"Invalid pin\"}");
    return;
  }

  if (type == "PWM") {
    if (mode == "Servo") {
      if (pin == 6 || pin == 7 || pin == 8 ||
          pin == 9 || pin == 10 || pin == 11) {
        server.send(400, "application/json", "{\"error\":\"Flash pin not allowed\"}");
        return;
      }

      if (!servoMotor.attached()) {
        servoMotor.setPeriodHertz(50);
        servoMotor.attach(pin, 500, 2500);
      }

      servoMotor.write(constrain((int)value, 0, 180));
    } else {
      if (pin >= 34) {
        server.send(400, "application/json", "{\"error\":\"Pin does not support output\"}");
        return;
      }

      int duty = constrain((int)(value * 255.0 / 100.0), 0, 255);
      analogWrite(pin, duty);
    }
  } else {
    pinMode(pin, OUTPUT);
    digitalWrite(pin, value ? HIGH : LOW);
  }

  server.send(200, "application/json", "{\"success\":true}");
}

void setup() {
  Serial.begin(115200);

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to WiFi");

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println();
  Serial.print("LA3 ESP32 IP: ");
  Serial.println(WiFi.localIP());

  const char* headers[] = {
    "X-LA3-Device-ID",
    "X-LA3-Device-Secret"
  };
  server.collectHeaders(headers, 2);

  server.on("/api/control", HTTP_POST, handleControl);

  server.on("/", HTTP_GET, []() {
    server.send(200, "text/plain", "LA3 ESP32 Ready");
  });

  server.begin();
}

void loop() {
  server.handleClient();
}
