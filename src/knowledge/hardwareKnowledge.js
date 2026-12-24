
export const hardwareKnowledge = [
  {
    keywords: ['esp32', 'gpio', 'pin', 'voltage'],
    title: 'ESP32 GPIO Safety',
    content: `
ESP32 classic GPIO operates at 3.3V logic.
GPIO pins are not 5V tolerant.
Avoid input-only GPIO34-39 for outputs.
GPIO34-39 have no internal pull-up or pull-down.
Check boot-strapping pins before using them.
Use common GND between connected modules.
`
  },
  {
    keywords: ['hc-sr04', 'ultrasonic', 'distance', 'echo'],
    title: 'HC-SR04 Ultrasonic Sensor',
    content: `
VCC: 5V.
GND: Common GND.
TRIG: ESP32 output GPIO.
ECHO: 5V signal, requires voltage divider
before connecting to ESP32 GPIO.
Example divider: 1k ohm from ECHO to GPIO
and 2k ohm from GPIO to GND.
Measure the resulting voltage before connection.
`
  },
  {
    keywords: ['dht11', 'temperature', 'humidity'],
    title: 'DHT11 Sensor',
    content: `
DHT11 measures temperature and humidity.
VCC: Compatible supply according to module.
GND: Common GND.
DATA: Suitable digital GPIO.
Use a pull-up resistor when required by
the bare sensor or module.
Typical sampling interval: at least 1 second.
`
  },
  {
    keywords: ['mpu6050', 'gyroscope', 'accelerometer', 'i2c'],
    title: 'MPU6050',
    content: `
MPU6050 provides 3-axis acceleration
and 3-axis gyroscope measurements.
Communication: I2C.
SDA and SCL connect to board I2C pins.
Use a compatible 3.3V logic interface.
Check breakout board voltage compatibility.
Default I2C address is commonly 0x68.
`
  },
  {
    keywords: ['mq135', 'air quality', 'gas sensor'],
    title: 'MQ135 Gas Sensor',
    content: `
MQ135 detects changes in several gas concentrations.
Many modules use a 5V heater supply.
Analog output may approach 5V.
Never connect a potentially 5V analog output
directly to ESP32 ADC.
Use a suitable voltage divider.
Allow adequate sensor preheating.
Do not treat raw readings as calibrated ppm.
`
  },
  {
    keywords: ['servo', 'sg90', 'motor', 'pwm'],
    title: 'Servo Motor',
    content: `
SG90 signal uses PWM control.
Power the servo using a suitable regulated supply.
Do not power multiple servos from an ESP32 GPIO.
Connect external supply GND to board GND.
Check supply voltage and current requirements.
`
  }
]

export function getHardwareKnowledge(question) {
  const text = question.toLowerCase()

  const matches = hardwareKnowledge.filter(item =>
    item.keywords.some(keyword => text.includes(keyword))
  )

  if (!matches.length) return ''

  return matches.map(item =>
    `### ${item.title}\n${item.content}`
  ).join('\n\n')
}
