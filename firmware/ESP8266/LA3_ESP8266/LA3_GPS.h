#pragma once

#include <Arduino.h>
#include <TinyGPSPlus.h>

class LA3_GPS {
private:
    TinyGPSPlus parser;

public:
    void encode(uint8_t character) {
        parser.encode(character);
    }

    bool valid() {
        return parser.location.isValid() &&
               parser.location.age() < 5000;
    }

    double latitude() {
        return parser.location.lat();
    }

    double longitude() {
        return parser.location.lng();
    }

    double altitude() {
        return parser.altitude.isValid()
            ? parser.altitude.meters() : 0;
    }

    double speed() {
        return parser.speed.isValid()
            ? parser.speed.kmph() : 0;
    }

    double heading() {
        return parser.course.isValid()
            ? parser.course.deg() : 0;
    }

    uint32_t satellites() {
        return parser.satellites.isValid()
            ? parser.satellites.value() : 0;
    }

    double hdop() {
        return parser.hdop.isValid()
            ? parser.hdop.hdop() : 0;
    }

    int32_t ageMs() {
        return parser.location.isValid()
            ? parser.location.age() : -1;
    }
};
