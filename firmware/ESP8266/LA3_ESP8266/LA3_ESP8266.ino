#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <ArduinoJson.h>
#include <SoftwareSerial.h>
#include "LA3_GPS.h"
#include "secrets.h"

ESP8266WebServer server(80);
LA3_GPS gps;

const int GPS_RX_PIN = D5;
const int GPS_TX_PIN = D6;
const uint32_t GPS_BAUD = 9600;
SoftwareSerial gpsSerial(GPS_RX_PIN, GPS_TX_PIN);

void handleTelemetry() {
  if (server.header("X-LA3-Device-ID") != LA3_DEVICE_ID ||
      server.header("X-LA3-Device-Secret") != LA3_DEVICE_SECRET) {
    server.send(401, "application/json", "{\"error\":\"Unauthorized\"}");;
    return;
  }

  JsonDocument doc;
  doc["raw"] = nullptr;
  JsonObject sensors = doc["sensors"].to<JsonObject>();
  JsonObject location = doc["gps"].to<JsonObject>();

  bool valid = gps.valid();
  location["valid"] = valid;

  if (valid) {
    location["latitude"] = gps.latitude();
    location["longitude"] = gps.longitude();
  }

  location["altitude"] = gps.altitude();
  location["speed"] = gps.speed();
  location["heading"] = gps.heading();
  location["satellites"] = gps.satellites();
  location["hdop"] = gps.hdop();
  location["ageMs"] = gps.ageMs();

  String response;
  serializeJson(doc, response);
  server.send(200, "application/json", response);
}

void setup() {
  Serial.begin(115200);
  gpsSerial.begin(GPS_BAUD);
  WiFi.mode(WIFI_AP);
  WiFi.softAP("LA3-ESP8266", "LA3ESP32@123");

  server.collectHeaders(
    "X-LA3-Device-ID",
    "X-LA3-Device-Secret"
);

  server.on("/api/telemetry", HTTP_GET, handleTelemetry);
  server.begin();
}

void loop() {
  while (gpsSerial.available()) {
    gps.encode(gpsSerial.read());
  }

  server.handleClient();
}
