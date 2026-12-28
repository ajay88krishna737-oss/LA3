import { Geolocation } from '@capacitor/geolocation'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { supabase } from './supabaseClient'
import { useState, useRef, useEffect } from 'react'
import { BleClient } from '@capacitor-community/bluetooth-le'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import { connect } from 'mqtt'
import './App.css'
import LA3AI from './components/LA3AI'
const UsbSerial = registerPlugin('UsbSerial')
const widgetTypes = [
  'Switch', 'Horizontal Slider', 'Vertical Slider',
  'Gauge', 'Chart', 'LED Indicator',
  'Joystick', 'RGB Light', 'Value Display',
  'Button', 'Temperature', 'Alert Buzzer',
  'Drawing Pad', 'Voice Control', 'Camera View',
   'DC Motor', 'Motor Driver',
  'Relay Control', 'Sensor Input',"Universal Flight Dashboard"
]
const hardwareCategories = [
  'Sensors',
  'Motors & Drivers',
  'Cameras',
  'Relays & Switches',
  'Displays',
  'Communication Modules',
  'GPS & Navigation',
  'Custom Hardware'
]

const hardwareProtocols = [
  'GPIO Digital',
  'GPIO Analog',
  'I2C',
  'SPI',
  'UART',
  'PWM',
  'Wi-Fi',
  'Bluetooth',
  'MQTT'
]
const boardCapabilities = {
  'ESP32': {
    pwm: true,
    servo: true,
    analogOutput: true
  },
  'ESP32 C3': {
    pwm: true,
    servo: true,
    analogOutput: true
  },
  'ESP8266': {
    pwm: true,
    servo: true,
    analogOutput: true
  },
  'Arduino Uno': {
    pwm: true,
    servo: true,
    analogOutput: true
  },
  'Arduino Mega': {
    pwm: true,
    servo: true,
    analogOutput: true
  },
  'Arduino Nano': {
    pwm: true,
    servo: true,
    analogOutput: true
  },
  'STM32': {
    pwm: true,
    servo: true,
    analogOutput: true
  },
  'Raspberry Pi Pico': {
    pwm: true,
    servo: true,
    analogOutput: true
  },
  'Raspberry Pi': {
    pwm: true,
    servo: true,
    analogOutput: true
  }
}
export default function App() {
const [user, setUser] = useState(null)
const [authLoading, setAuthLoading] = useState(true)

useEffect(() => {
  let active = true
  let authEventReceived = false

  const timeoutId = setTimeout(() => {
    if (active) {
      console.error('LA3 authentication timeout')
      setAuthLoading(false)
    }
  }, 10000)

  const {
    data: { subscription }
  } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') {
      setIsPasswordRecovery(true)
    }
    if (!active) return

    authEventReceived = true
    clearTimeout(timeoutId)
    setUser(session?.user ?? null)
    setAuthLoading(false)
  })

  supabase.auth.getSession()
    .then(({ data, error }) => {
      if (!active || authEventReceived) return

      if (error) console.error('Session error:', error)

      clearTimeout(timeoutId)
      setUser(data?.session?.user ?? null)
      setAuthLoading(false)
    })
    .catch(error => {
      if (!active) return

      console.error('Session initialization failed:', error)
      clearTimeout(timeoutId)
      setAuthLoading(false)
    })

  return () => {
    active = false
    clearTimeout(timeoutId)
    subscription.unsubscribe()
  }
 }, [])


const [email, setEmail] = useState('')
const [password, setPassword] = useState('')
const [isSignUp, setIsSignUp] = useState(false)
const [showPassword, setShowPassword] = useState(false)
const [isPasswordRecovery, setIsPasswordRecovery] = useState(false)
const [newPassword, setNewPassword] = useState('')

async function handleAuth() {
  if (!email || !password) {
    alert('Enter email and password')
    return
  }

  const { data, error } = isSignUp
? await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: window.location.origin
    }
  })
    : await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    alert(error.message)
    return
  }

  if (isSignUp && !data.session) {
    alert('Account created! Check your email to confirm your account.')
  }
}
async function handleForgotPassword() {
  if (!email) {
    alert('Enter your registered email address first.')
    return
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin
  })

  if (error) {
    alert(error.message)
    return
  }

  alert('Password reset link sent! Check your email.')
}

async function handleUpdatePassword() {
  if (newPassword.length < 6) {
    alert('Password must be at least 6 characters.')
    return
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword
  })

  if (error) {
    alert(error.message)
    return
  }

  setIsPasswordRecovery(false)
  setNewPassword('')
  alert('Password updated successfully!')
}

async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) alert(error.message)
}
const [widgets, setWidgets] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem('la3Widgets') || '[]')
  } catch {
    return []
  }
})


const [cameraPhotos, setCameraPhotos] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem('la3CameraPhotos') || '[]')
  } catch {
    return []
  }
})

const [showCameraGallery, setShowCameraGallery] = useState(false)
const [currentPage, setCurrentPage] = useState(() => {
  const saved = localStorage.getItem('la3CurrentPage')
  return ['templates', 'workspace', 'location'].includes(saved)
    ? saved
    : 'templates'
})
const [theme, setTheme] = useState(
  () => localStorage.getItem('la3Theme') || 'dark'
)

const [settingsReturnPage, setSettingsReturnPage] = useState('templates')

const [aiReturnPage, setAiReturnPage] = useState('templates')

function openAIEngineer() {
  setAiReturnPage(currentPage)
  setCurrentPage('ai')
}

function openSettings() {
  setSettingsReturnPage(currentPage)
  setCurrentPage('settings')
}

useEffect(() => {
  document.body.dataset.theme = theme
  localStorage.setItem('la3Theme', theme)
}, [theme])

useEffect(() => {
  if (currentPage !== 'settings') {
    localStorage.setItem('la3CurrentPage', currentPage)
  }
}, [currentPage])
const [projects, setProjects] = useState(() => {
  try {
    const saved = JSON.parse(localStorage.getItem('la3Projects') || 'null')
    if (saved?.length) return saved

    return [{
      id: 'project-' + Date.now(),
      name: 'My First Project',
      widgets: JSON.parse(localStorage.getItem('la3Widgets') || '[]'),
      devices: JSON.parse(localStorage.getItem('la3Devices') || '[]')
    }]
  } catch {
    return []
  }
})

useEffect(() => {
    if (!user) {
      setProjectsOwnerId(null)
      return
    }

    let cancelled = false

    async function loadCloudProjects() {
      setProjectsOwnerId(null)

      const { data: cloudProjects, error } = await supabase
        .from('projects')
        .select('*')
        .eq('user_id', user.id)

      if (error) {
        console.error('Project loading failed:', error)
        alert('Could not load cloud projects: ' + error.message)
        return
      }

      if (cancelled) return

      const migrationKey = 'la3Migrated_' + user.id
      const migrationOwner = localStorage.getItem('la3ProjectsMigrationOwner')
      let finalProjects = cloudProjects || []

      const canMigrateLocal =
        !migrationOwner || migrationOwner === user.id

      if (
        !localStorage.getItem(migrationKey) &&
        finalProjects.length === 0 &&
        canMigrateLocal
      ) {
        let localProjects = []

        try {
          localProjects = JSON.parse(
            localStorage.getItem('la3Projects') || '[]'
          )
        } catch {
          localProjects = []
        }

        if (localProjects.length > 0) {
          const rows = localProjects.map(project => ({
            id: String(project.id),
            user_id: user.id,
            name: project.name,
            widgets: project.widgets || [],
            devices: project.devices || [],
            project_data: project.project_data || {}
          }))

          const { data: migrated, error: migrationError } =
            await supabase.from('projects').insert(rows).select()

          if (migrationError) {
            console.error('Project migration failed:', migrationError)
            alert('Project migration failed: ' + migrationError.message)
            return
          }

          finalProjects = migrated || []
        }

        localStorage.setItem('la3ProjectsMigrationOwner', user.id)
        localStorage.setItem(migrationKey, 'true')
      } else if (migrationOwner && migrationOwner !== user.id) {
        localStorage.setItem(migrationKey, 'true')
      } else if (finalProjects.length > 0 && !migrationOwner) {
        localStorage.setItem('la3ProjectsMigrationOwner', user.id)
      }

      if (cancelled) return

      setProjects(finalProjects)

      const lastProjectId = localStorage.getItem(
        'la3LastProject_' + user.id
      )
      const lastProject = finalProjects.find(
        project => String(project.id) === lastProjectId
      )

      if (lastProject) {
        setCurrentProjectId(lastProject.id)
        setWidgets(lastProject.widgets || [])
        setDevices(lastProject.devices || [])

        const saved = lastProject.project_data || {}
        setWidgetValues(saved.widgetValues || {})
        setPinValues(saved.pinValues || {})
        setDevicePinValues(saved.devicePinValues || {})
        setChartHistory(saved.chartHistory || {})
        setDrawings(saved.drawings || {})
        if (Array.isArray(saved.hardwareItems)) {
          setHardwareItems(saved.hardwareItems)
        }
        setCurrentPage('workspace')
      } else {
        setCurrentProjectId(null)
        setWidgets([])
        setDevices([])
        setCurrentPage('templates')
      }

      setProjectsOwnerId(user.id)
    }

    loadCloudProjects()

    return () => {
      cancelled = true
    }
  }, [user])

const [projectsOwnerId, setProjectsOwnerId] = useState(null)
const [currentProjectId, setCurrentProjectId] = useState(null)
const [projectName, setProjectName] = useState('')
const [showCreateProject, setShowCreateProject] = useState(false)
  const [editingWidget, setEditingWidget] = useState(null)
  const [widgetValues, setWidgetValues] = useState({})
const [pinValues, setPinValues] = useState({})
const [devicePinValues, setDevicePinValues] = useState({})
const [chartHistory, setChartHistory] = useState({})
  const [voiceText, setVoiceText] = useState('Tap to speak')
  const [voiceCommand, setVoiceCommand] = useState('')
  const [drawings, setDrawings] = useState({})
  const [dragging, setDragging] = useState(null)
  const [showDeleteZone, setShowDeleteZone] = useState(false)
  const [resizing, setResizing] = useState(null)
  const [showLibrary, setShowLibrary] = useState(false)
  const [showConnection, setShowConnection] = useState(false)
const [showHardwareLibrary, setShowHardwareLibrary] = useState(false)
const [hardwareItems, setHardwareItems] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem('la3Hardware') || '[]')
  } catch {
    return []
  }
})
useEffect(() => {
  localStorage.setItem('la3Hardware', JSON.stringify(hardwareItems))
}, [hardwareItems])
const [hardwareName, setHardwareName] = useState('')
const [hardwareCategory, setHardwareCategory] = useState('Sensors')
const [hardwareProtocol, setHardwareProtocol] = useState('GPIO Analog')
const [hardwarePin, setHardwarePin] = useState('34')
const [hardwareDirection, setHardwareDirection] = useState('Input')
const [hardwareUnit, setHardwareUnit] = useState('')
const [hardwareVirtualPin, setHardwareVirtualPin] = useState('V0')
const [hardwareDeviceId, setHardwareDeviceId] = useState('')
  const [devices, setDevices] = useState([])
  const [deviceName, setDeviceName] = useState('')
  const [selectedBoard, setSelectedBoard] = useState('ESP32')
  const [connectionType, setConnectionType] = useState('Wi-Fi')
  const [wifiSSID, setWifiSSID] = useState('')
  const [wifiMode, setWifiMode] = useState('router')
  const [wifiPassword, setWifiPassword] = useState('')
  const [mqttServer, setMqttServer] = useState('')
const [mqttTopic, setMqttTopic] = useState('la3/device/commands')
  const [mqttPort, setMqttPort] = useState('8884')
  const [mqttUsername, setMqttUsername] = useState('')
  const [mqttPassword, setMqttPassword] = useState('')
  const [mqttTLS, setMqttTLS] = useState(true)
  const [mqttStatus, setMqttStatus] = useState('Disconnected')
  const mqttClient = useRef(null)
const [bluetoothName, setBluetoothName] = useState('')

const [bluetoothDeviceId, setBluetoothDeviceId] = useState('')
const [bluetoothServiceUUID, setBluetoothServiceUUID] = useState('')
const [bluetoothCharacteristicUUID, setBluetoothCharacteristicUUID] = useState('')
const [bluetoothDevices, setBluetoothDevices] = useState([])
const [bluetoothStatus, setBluetoothStatus] = useState('Not scanning')
const [bluetoothConnectedIds, setBluetoothConnectedIds] = useState([])
const [usbDevices, setUsbDevices] = useState([])
const [usbStatus, setUsbStatus] = useState('Not connected')
const [usbConnectedId, setUsbConnectedId] = useState(null)
const [usbBaudRate, setUsbBaudRate] = useState(115200)
const [esp32IP, setEsp32IP] = useState('10.22.152.251')
const [deviceIP, setDeviceIP] = useState('')
const [mq135Value, setMq135Value] = useState(null)
// Universal Flight Dashboard settings
const [flightController, setFlightController] = useState('Custom Board')
const [flightConnection, setFlightConnection] = useState('Wi-Fi')
const [flightProtocol, setFlightProtocol] = useState('MAVLink')
const [flightImuAxes, setFlightImuAxes] = useState('6-axis')
const [flightBaudRate, setFlightBaudRate] = useState('115200')
const [flightCustomBoard, setFlightCustomBoard] = useState('')
const [showFlightConfig, setShowFlightConfig] = useState(false)
const [flightUsbDevices, setFlightUsbDevices] = useState([])
const [flightUsbSelectedId, setFlightUsbSelectedId] = useState(null)
const [flightUsbStatus, setFlightUsbStatus] = useState('Not connected')
// LA3 Live Location
const [phoneLocation, setPhoneLocation] = useState(null)
// LA3 IoT GPS tracking
const [iotLocations, setIotLocations] = useState({})
const [gpsSimulation, setGpsSimulation] = useState(false)
const [phoneGpsStatus, setPhoneGpsStatus] = useState('Not tracking')
const [phoneGpsWatchId, setPhoneGpsWatchId] = useState(null)
// Start phone GPS tracking

useEffect(() => {
  if (!gpsSimulation) return

  let step = 0

  const updateSimulatedGPS = () => {
    step += 1

    setIotLocations(prev => ({
      ...prev,
      'LA3-SIM-GPS': {
        deviceId: 'LA3-SIM-GPS',
        deviceName: 'LA3 Simulated GPS',
        simulated: true,
        latitude: 12.9716 + step * 0.0001,
        longitude: 77.5946 + step * 0.0001,
        altitude: 920,
        speed: 12.5,
        heading: 45,
        satellites: 9,
        hdop: 1.2,
        updatedAt: Date.now()
      }
    }))
  }

  updateSimulatedGPS()
  const timer = setInterval(updateSimulatedGPS, 2000)

  return () => clearInterval(timer)
}, [gpsSimulation])

async function startPhoneGPS() {
  try {
    setPhoneGpsStatus('Requesting permission...')

    if (phoneGpsWatchId !== null) {
      await Geolocation.clearWatch({ id: phoneGpsWatchId })
      setPhoneGpsWatchId(null)
    }

    if (Capacitor.isNativePlatform()) {
      const permission = await Geolocation.requestPermissions()

      if (permission.location !== 'granted') {
        throw new Error('Location permission denied')
      }
    }

    setPhoneGpsStatus('Searching for GPS...')

    const watchId = await Geolocation.watchPosition(
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 1000
      },
      (position, error) => {
        if (error) {
          setPhoneGpsStatus(error.message || 'GPS error')
          return
        }

        if (!position) return

        setPhoneLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          speed: position.coords.speed,
          heading: position.coords.heading
        })

        setPhoneGpsStatus('GPS Active')
      }
    )

    setPhoneGpsWatchId(watchId)

  } catch (error) {
    setPhoneGpsStatus(error.message || 'GPS failed')
  }
}

// Stop phone GPS tracking
async function stopPhoneGPS() {
  if (phoneGpsWatchId !== null) {
    await Geolocation.clearWatch({ id: phoneGpsWatchId })
    setPhoneGpsWatchId(null)
  }

  setPhoneGpsStatus('Not tracking')
}

// Clean up GPS when app closes
useEffect(() => {
  return () => {
    if (phoneGpsWatchId !== null) {
      Geolocation.clearWatch({ id: phoneGpsWatchId })
    }
  }
}, [phoneGpsWatchId])
async function readESP32(device, silent = false) {
  try {
    const targetIP =
      device.connectionConfig?.wifi?.ip || esp32IP

    if (!targetIP) {
      throw new Error('Enter this device IP address')
    }

    const response = await fetch(`http://${targetIP}/api/telemetry`, {
      method: 'GET',
      headers: {
        'X-LA3-Device-ID': device.deviceId,
        'X-LA3-Device-Secret': device.deviceSecret
      }
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Connection failed')
    }


    const gps = data.gps
    if (gps?.valid) {
      const latitude = Number(gps.latitude)
      const longitude = Number(gps.longitude)

      if (
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 && latitude <= 90 &&
        longitude >= -180 && longitude <= 180
      ) {
        setIotLocations(prev => ({
          ...prev,
          [device.deviceId]: {
            deviceId: device.deviceId,
            deviceName: device.name || device.deviceId,
            latitude,
            longitude,
            altitude: gps.altitude ?? null,
            speed: gps.speed ?? null,
            heading: gps.heading ?? null,
            satellites: gps.satellites ?? null,
            hdop: gps.hdop ?? null,
            updatedAt: Date.now()
          }
        }))
      }
    }

    setMq135Value(data.raw)

    const sensorData = data.sensors || {
      mq135: data.raw
    }

    const pinMap = {}

    hardwareItems.forEach(item => {
      if (item.sensorType) {
        pinMap[item.sensorType.toLowerCase()] =
          item.virtualPin || 'V0'
      }

      if (item.name) {
        pinMap[item.name.toLowerCase()] =
          item.virtualPin || 'V0'
      }
    })

    const updatedValues = {}

    Object.entries(sensorData).forEach(([sensor, value]) => {
      const pin = pinMap[sensor.toLowerCase()]

      if (pin && value !== undefined && value !== null) {
        updatedValues[pin] = value
      }
    })

    setDevicePinValues(prev => ({
      ...prev,
      [device.deviceId]: {
        ...(prev[device.deviceId] || {}),
        ...updatedValues
      }
    }))

    setChartHistory(prev => {
      const next = { ...prev }

      Object.entries(updatedValues).forEach(([pin, value]) => {
        const numericValue = Number(value)

        if (!Number.isFinite(numericValue)) return

        const key = `${device.deviceId}:${pin}`
        const history = next[key] || []

        next[key] = [
          ...history,
          { time: Date.now(), value: numericValue }
        ].slice(-30)
      })

      return next
    })

  } catch (error) {
    console.log('Device Error:', device.name, error.message)

    if (!silent) {
      alert(device.name + ' Error: ' + error.message)
    }
  }
}


async function sendGPIOCommand(widget, value) {
  const hardware = hardwareItems.find(
    item => item.virtualPin === widget.pin
  )

  if (!hardware) {
    alert('Assign hardware to this Virtual Pin in Hardware Library')
    return
  }

  if (hardware.direction !== 'Output') {
    alert('Set hardware direction to Output')
    return
  }

  const gpio = String(hardware.pin || '').trim()

  if (!gpio) {
    alert('Enter a valid hardware pin')
    return
  }

  const device = devices.find(
    device => device.deviceId === hardware.deviceId
  )

  if (!device) {
    alert('Select the ESP32 in Hardware Library')
    return
  }
try {
  if (device.connection === 'Bluetooth') {
    const config = device.connectionConfig?.bluetooth || {}

    const bleDeviceId = config.deviceId
    const serviceUUID = config.serviceUUID
    const characteristicUUID = config.characteristicUUID

    if (!bleDeviceId) {
      throw new Error('Select a Bluetooth device')
    }

    if (!serviceUUID || !characteristicUUID) {
      throw new Error('Enter BLE Service UUID and Characteristic UUID')
    }

if (!bluetoothConnectedIds.includes(bleDeviceId)) {
  throw new Error('Connect BLE first using the device card')
}
    const command = {
      deviceId: device.deviceId,
      board: device.board,
      pin: gpio,
      value: value ? 1 : 0,
      virtualPin: widget.pin || hardware.virtualPin || 'V0'
    }

    await BleClient.write(
      bleDeviceId,
      serviceUUID,
      characteristicUUID,
      JSON.stringify(command)
    )

    return
  }

  if (device.connection === 'MQTT') {
  const client = mqttClient.current

  if (!client || !client.connected) {
    throw new Error('Connect to MQTT broker first')
  }

  const topic = String(
    device.connectionConfig?.mqtt?.topic || mqttTopic
  ).trim()

  if (!topic) {
    throw new Error('Enter an MQTT command topic')
  }

  const command = {
    deviceId: device.deviceId,
    board: device.board,
    pin: gpio,
    value: value ? 1 : 0,
    virtualPin: widget.pin || hardware.virtualPin || 'V0'
  }

  client.publish(
    topic,
    JSON.stringify(command),
    { qos: 1 },
    error => {
      if (error) {
        alert('MQTT Error: ' + error.message)
      }
    }
  )

  return
}
if (device.connection === 'USB Serial') {
  const config = device.connectionConfig?.usb || {}

  if (device.status !== 'Connected') {
    throw new Error('Connect USB first using the device card')
  }

  const command = {
    deviceId: device.deviceId,
    board: device.board,
    pin: gpio,
    value: value ? 1 : 0,
    virtualPin: widget.pin || hardware.virtualPin || 'V0'
  }

  await UsbSerial.write({
    data: JSON.stringify(command) + '\n'
  })

  return
}
const targetIP =
  device.connection === 'Wi-Fi'
    ? device.connectionConfig?.wifi?.ip
    : device.connection === 'Ethernet'
      ? device.connectionConfig?.ethernet?.ip
      : ''

if (!targetIP) {
  throw new Error('Enter the device IP address in connection settings')
}

const response = await fetch(`http://${targetIP}/api/control`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-LA3-Device-ID': device.deviceId,
        'X-LA3-Device-Secret': device.deviceSecret
      },
      body: JSON.stringify({
        pin: gpio,
        value: value ? 1 : 0,
        virtualPin: widget.pin || hardware.virtualPin || 'V0'
      })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'GPIO command failed')
    }
  } catch (error) {
    alert('GPIO Error: ' + error.message)
  }
}
async function sendPWMCommand(widget, value) {
  const hardware = hardwareItems.find(
    item => item.virtualPin === widget.pin
  )

  if (!hardware) {
    alert('Assign PWM hardware in Hardware Library')
    return
  }

  if (hardware.protocol !== 'PWM') {
    alert('Set hardware protocol to PWM')
    return
  }

  if (hardware.direction !== 'Output') {
    alert('Set hardware direction to Output')
    return
  }

  const device = devices.find(
    item => item.deviceId === hardware.deviceId
  )

  if (!device) {
    alert('Select the ESP32 in Hardware Library')
    return
  }

const outputMode =
  /servo/i.test(hardware.name) ? 'Servo' : 'PWM'

const command = {
  type: 'PWM',
  mode: outputMode,
  deviceId: device.deviceId,
  board: device.board,
  pin: hardware.pin,
  value: Number(value),
  min: Number(widget.min ?? 0),
  max: Number(widget.max ?? (outputMode === 'Servo' ? 180 : 100)),
  unit: outputMode === 'Servo' ? 'degrees' : 'percent',
  virtualPin: widget.pin || hardware.virtualPin || 'V0'
}
  try {
    if (device.connection === 'MQTT') {
      const client = mqttClient.current
      const topic = String(
        device.connectionConfig?.mqtt?.topic || mqttTopic
      ).trim()

      if (!client || !client.connected) {
        throw new Error('Connect to MQTT broker first')
      }

      if (!topic) throw new Error('Enter MQTT command topic')

      client.publish(topic, JSON.stringify(command), { qos: 1 })
      return
    }

    if (device.connection === 'Bluetooth') {
      const config = device.connectionConfig?.bluetooth || {}

      if (!bluetoothConnectedIds.includes(config.deviceId)) {
        throw new Error('Connect BLE first using the device card')
      }

      if (!config.serviceUUID || !config.characteristicUUID) {
        throw new Error('Enter BLE Service and Characteristic UUID')
      }

      await BleClient.write(
        config.deviceId,
        config.serviceUUID,
        config.characteristicUUID,
        JSON.stringify(command)
      )
      return
    }

    if (device.connection === 'USB Serial') {
      if (device.status !== 'Connected') {
        throw new Error('Connect USB first using the device card')
      }

      await UsbSerial.write({
        data: JSON.stringify(command) + '\n'
      })
      return
    }

    const targetIP =
      device.connection === 'Wi-Fi'
        ? device.connectionConfig?.wifi?.ip
        : device.connection === 'Ethernet'
          ? device.connectionConfig?.ethernet?.ip
          : ''

    if (!targetIP) {
      throw new Error('Enter device IP address')
    }

    const response = await fetch(
      `http://${targetIP}/api/control`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-LA3-Device-ID': device.deviceId,
          'X-LA3-Device-Secret': device.deviceSecret
        },
        body: JSON.stringify(command)
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'PWM command failed')
    }
  } catch (error) {
    alert('PWM Error: ' + error.message)
  }
}
useEffect(() => {
  const wifiDevices = devices.filter(device =>
    device.connection === 'Wi-Fi' &&
    device.connectionConfig?.wifi?.ip
  )

  if (wifiDevices.length === 0) return

  const timer = setInterval(() => {
    wifiDevices.forEach(device => {
      readESP32(device, true)
    })
  }, 1000)

  return () => clearInterval(timer)
}, [devices, hardwareItems])

useEffect(() => {
  if (!user || projectsOwnerId !== user.id || !currentProjectId) return

  const saveWorkspaceLocally = () => {
    try {
      const savedProjects = JSON.parse(
        localStorage.getItem('la3Projects') || '[]'
      )

      const updatedProjects = savedProjects.map(project =>
        String(project.id) === String(currentProjectId)
          ? {
              ...project,
              widgets,
              devices,
              project_data: {
                widgetValues,
                pinValues,
                devicePinValues,
                chartHistory,
                drawings,
                hardwareItems
              }
            }
          : project
      )

      localStorage.setItem(
        'la3Projects',
        JSON.stringify(updatedProjects)
      )
    } catch (error) {
      console.error('Workspace background save failed:', error)
    }
  }

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      saveWorkspaceLocally()
    }
  }

  document.addEventListener('visibilitychange', handleVisibilityChange)
  window.addEventListener('pagehide', saveWorkspaceLocally)

  return () => {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    window.removeEventListener('pagehide', saveWorkspaceLocally)
  }
}, [
  user,
  projectsOwnerId,
  currentProjectId,
  widgets,
  devices,
  widgetValues,
  pinValues,
  devicePinValues,
  chartHistory,
  drawings,
  hardwareItems
])

useEffect(() => {
  if (!user || projectsOwnerId !== user.id || !currentProjectId) return

  setProjects(prev => prev.map(project =>
    project.id === currentProjectId
      ? {
          ...project,
          widgets,
          devices,
          project_data: {
            widgetValues,
            pinValues,
            devicePinValues,
            chartHistory,
            drawings,
            hardwareItems
          }
        }
      : project
  ))
}, [
  widgets,
  devices,
  widgetValues,
  pinValues,
  devicePinValues,
  chartHistory,
  drawings,
  hardwareItems,
  currentProjectId,
  projectsOwnerId,
  user
])

useEffect(() => {
  if (!projectsOwnerId || !user || projectsOwnerId !== user.id) return

  if (projects.length === 0) return

  const saveCloudProjects = async () => {
    const rows = projects.map(project => ({
      id: String(project.id),
      user_id: user.id,
      name: project.name,
      widgets: project.widgets || [],
      devices: project.devices || [],
      project_data: project.project_data || {},
      updated_at: new Date().toISOString()
    }))

    const { error } = await supabase
      .from('projects')
      .upsert(rows, { onConflict: 'id' })

    if (error) {
      console.error('Cloud save failed:', error)
      alert('Cloud save failed: ' + error.message)
    }
  }

  saveCloudProjects()
}, [projects, projectsOwnerId, user])

useEffect(() => {
    if (!user || projectsOwnerId !== user.id) return
    localStorage.setItem('la3Projects', JSON.stringify(projects))
  }, [projects, projectsOwnerId, user])

function connectMQTT() {

useEffect(() => {
  let dataListener;
  let errorListener;

  async function setupUSBListeners() {
    dataListener = await UsbSerial.addListener('data', event => {
      if (event.data) {
        const binary = atob(event.data);
        console.log('APM USB received:', binary);
      }
    });

    errorListener = await UsbSerial.addListener('usbError', event => {
      console.error('APM USB error:', event.error);
      setFlightUsbStatus('USB read error: ' + event.error);
    });
  }

  setupUSBListeners();

  return () => {
    dataListener?.remove();
    errorListener?.remove();
  };
}, []);

  if (!mqttServer.trim()) {
    setMqttStatus('Enter broker address')
    return
  }

  if (mqttClient.current) {
    mqttClient.current.end(true)
  }

  const protocol = mqttTLS ? 'wss' : 'ws'
  const brokerUrl = `${protocol}://${mqttServer.trim()}:${mqttPort}/mqtt`

  setMqttStatus('Connecting...')

  const client = connect(brokerUrl, {
    username: mqttUsername || undefined,
    password: mqttPassword || undefined,
    reconnectPeriod: 3000,
    connectTimeout: 10000,
    clean: true
  })

  mqttClient.current = client

  client.on('connect', () => setMqttStatus('Connected'))
  client.on('reconnect', () => setMqttStatus('Reconnecting...'))
  client.on('error', error => setMqttStatus('Error: ' + error.message))
  client.on('close', () => setMqttStatus('Disconnected'))
}

function disconnectMQTT() {
  if (mqttClient.current) {
    mqttClient.current.end(true)
    mqttClient.current = null
  }
  setMqttStatus('Disconnected')
}
function addHardware() {
  if (!hardwareName.trim()) {
    alert('Enter hardware name')
    return
  }

const newHardware = {
  id: Date.now(),
  name: hardwareName.trim(),
  category: hardwareCategory,
  sensorType: hardwareCategory === 'Sensors' ? hardwareName.trim() : '',
  protocol: hardwareProtocol,
  pin: hardwarePin.trim(),
  direction: hardwareDirection,
  unit: hardwareUnit.trim(),
virtualPin: hardwareVirtualPin,
  deviceId: hardwareDeviceId
}
  setHardwareItems(prev => [...prev, newHardware])

  setWidgets(prev => prev.map(widget => {
    if (
      widget.pin !== newHardware.virtualPin ||
      !['Horizontal Slider', 'Vertical Slider'].includes(widget.type)
    ) return widget

    const isServo = /servo/i.test(newHardware.name)

    return {
      ...widget,
      min: 0,
      max: isServo ? 180 : 100,
      unit: isServo ? '°' : '%'
    }
  }))

  setHardwareName('')
  setHardwarePin('34')
setHardwareVirtualPin('V0')
  setShowHardwareLibrary(false)
}
function addDevice() {
  if (!deviceName.trim()) {
    alert('Enter device name')
    return
  }

  const randomBytes = new Uint8Array(32)
  crypto.getRandomValues(randomBytes)

  const deviceSecret = Array.from(randomBytes)
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')

  const deviceId = `LA3-${selectedBoard.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${Date.now()}`

  setDevices(prev => [
    ...prev,
      {
        id: Date.now(),
        deviceId,
        deviceSecret,
        name: deviceName,
        board: selectedBoard,
        connection: connectionType,
        status: 'Not connected',

        connectionConfig: {
          wifi: {
            ssid: wifiSSID,
            mode: wifiMode,
            password: wifiPassword,
ip: connectionType === 'Wi-Fi'
  ? (
      wifiMode === 'hotspot' &&
      ['ESP32', 'ESP32 C3', 'ESP8266'].includes(selectedBoard)
        ? '192.168.4.1'
        : deviceIP.trim()
    )
  : ''
          },
ethernet: {
  ip: connectionType === 'Ethernet' ? deviceIP.trim() : ''
},
          mqtt: {
            server: mqttServer,
            port: mqttPort,
        username: mqttUsername,
password: mqttPassword,
tls: mqttTLS,
topic: mqttTopic 
          },
bluetooth: {
  name: bluetoothName,
  deviceId: bluetoothDeviceId,
  serviceUUID: bluetoothServiceUUID.trim(),
  characteristicUUID: bluetoothCharacteristicUUID.trim()
},
usb: {
  deviceId: usbConnectedId,
  baudRate: usbBaudRate
}
        }
      }
  ])

  setDeviceName('')
  setShowConnection(false)
}

async function scanBluetooth() {
  try {
    setBluetoothStatus('Scanning...')
    await BleClient.initialize()

    setBluetoothDevices([])

    await BleClient.requestLEScan({}, (result) => {
      setBluetoothDevices(prev => {
        const exists = prev.some(
          device => device.deviceId === result.device.deviceId
        )

        if (exists) return prev
        return [...prev, result.device]
      })
    })
    setBluetoothStatus('Scanning for devices...')
  } catch (error) {
    setBluetoothStatus('Bluetooth error: ' + error.message)
  }
}
async function connectBluetooth(device) {

  try {
const bleId = device.connectionConfig?.bluetooth?.deviceId
    if (!bleId) {
      throw new Error('Bluetooth device ID missing')
    }

    await BleClient.initialize()
    await BleClient.connect(bleId)

    setBluetoothConnectedIds(prev =>
      prev.includes(bleId) ? prev : [...prev, bleId]
    )

    setDevices(prev =>
      prev.map(d =>
        d.id === device.id ? {...d, status: 'Connected'} : d
      )
    )

    setBluetoothStatus('Connected to ' + device.name)
  } catch (error) {
    setBluetoothStatus('Connection error: ' + error.message)
    alert('Bluetooth Error: ' + error.message)
  }
}
async function scanUSB() {
  try {
    const response = await UsbSerial.listDevices()
    const devices = response.devices || []

    setUsbDevices(devices)
    setUsbStatus(
      devices.length
        ? `${devices.length} USB serial device(s) found`
        : 'No USB serial devices found'
    )
  } catch (error) {
    setUsbStatus('USB error: ' + error.message)
  }
}
async function scanFlightUSB() {
  try {
    setFlightUsbStatus('Scanning USB devices...')
    const response = await UsbSerial.listDevices()
    const devices = response.devices || []

    setFlightUsbDevices(devices)

    if (devices.length > 0) {
      setFlightUsbStatus(`${devices.length} USB device(s) found`)
    } else {
      setFlightUsbStatus('No USB serial devices found')
    }
  } catch (error) {
    setFlightUsbStatus('USB scan error: ' + error.message)
  }
}

async function connectFlightUSB() {
  try {
    if (flightUsbSelectedId == null) {
      throw new Error('Scan and select your APM USB device first')
    }

    setFlightUsbStatus('Requesting USB permission...')

    const permission = await UsbSerial.requestPermission({
      deviceId: flightUsbSelectedId
    })

    if (!permission.granted) {
      throw new Error('USB permission denied')
    }

    const result = await UsbSerial.connect({
      deviceId: flightUsbSelectedId,
      baudRate: Number(flightBaudRate) || 115200
    })

if (!result.connected) {
  throw new Error('USB connection failed')
}

setFlightUsbStatus('Starting USB data reader...')

await UsbSerial.startReading()

setFlightUsbStatus('USB connected — waiting for APM data')

  } catch (error) {
    setFlightUsbStatus('USB error: ' + error.message)
    alert('Flight USB Error: ' + error.message)
  }
}

async function connectUSB(device) {
  try {
    const config = device.connectionConfig?.usb

    if (config?.deviceId == null) {
      throw new Error('Select a USB device first')
    }

    setUsbStatus('Requesting USB permission...')

    const permission = await UsbSerial.requestPermission({
      deviceId: config.deviceId
    })

    if (!permission.granted) {
      throw new Error('USB permission denied')
    }

    const result = await UsbSerial.connect({
      deviceId: config.deviceId,
      baudRate: config.baudRate || 115200
    })

    if (!result.connected) {
      throw new Error('USB connection failed')
    }

    setUsbConnectedId(config.deviceId)

    setDevices(prev =>
      prev.map(d =>
        d.id === device.id ? {...d, status: 'Connected'} : d
      )
    )

    setUsbStatus('USB serial connected')
  } catch (error) {
    setUsbStatus('USB error: ' + error.message)
    alert('USB Error: ' + error.message)
  }
}
async function disconnectBluetooth(device) {
  try {
    const bleId = device.connectionConfig?.bluetooth?.deviceId

    if (bleId) {
      await BleClient.disconnect(bleId)
    }

    setBluetoothConnectedIds(prev =>
      prev.filter(id => id !== bleId)
    )

    setDevices(prev =>
      prev.map(d =>
        d.id === device.id ? {...d, status: 'Not connected'} : d
      )
    )

    setBluetoothStatus('Disconnected')
  } catch (error) {
    alert('Bluetooth Disconnect Error: ' + error.message)
  }
}
async function startVoiceControl() {
  try {
    const permission = await SpeechRecognition.requestPermissions()

    if (permission.speechRecognition !== 'granted') {
      setVoiceText('Microphone permission denied')
      return
    }

    const { available } = await SpeechRecognition.available()

    if (!available) {
      setVoiceText('Speech recognition unavailable')
      return
    }

    setVoiceText('Listening...')

    const result = await SpeechRecognition.start({
      language: 'en-IN',
      maxResults: 1,
      prompt: 'Speak a command',
      popup: true,
      partialResults: false
    })

    const spoken = result.matches?.[0] || 'No speech detected'

    setVoiceText('Heard: ' + spoken)
    setVoiceCommand(spoken)

  } catch (error) {
    setVoiceText('Voice error: ' + (error?.message || 'Please try again'))
  }
}

function addWidget(type) {
  setWidgets(prev => {
    const usedPins = new Set(prev.map(w => w.pin))

    const freePin = Array.from(
      {length: 100},
      (_, i) => `V${i}`
    ).find(pin => !usedPins.has(pin))

    if (!freePin) {
      alert('All virtual pins are occupied!')
      return prev
    }

    return [
      ...prev,
      {
        id: Date.now() + Math.random(),
        type,
        title: type,
        pin: freePin,
        min: 0,
        max: type === 'Servo Motor' ? 180 : 100,
        x: 20,
        y: 20
      }
    ]
  })

  setShowLibrary(false)
}

  function deleteWidget(id) {
    setWidgets(prev => prev.filter(w => w.id !== id))
  }
function startResize(e, widget) {
  e.stopPropagation()
  e.preventDefault()
e.currentTarget.setPointerCapture(e.pointerId)
  setResizing({
    id: widget.id,
    startX: e.clientX,
    startY: e.clientY,
    width: widget.width || 145,
    height: widget.height || 110
  })
}

function handleResize(e) {
  if (!resizing) return

  const dx = e.clientX - resizing.startX
  const dy = e.clientY - resizing.startY

  setWidgets(prev => prev.map(w =>
    w.id === resizing.id
      ? {
          ...w,
          width: Math.max(100, resizing.width + dx),
          height: Math.max(80, resizing.height + dy)
        }
      : w
  ))
}
function startDrag(e, widget) {
  e.preventDefault()
setShowDeleteZone(true)
e.currentTarget.setPointerCapture(e.pointerId)
  setDragging({
    id: widget.id,
    offsetX: e.clientX - widget.x,
    offsetY: e.clientY - widget.y
  })
}

function handleDrag(e) {
  if (!dragging) return

  const canvas = document.querySelector('.dashboard-canvas')
  const rect = canvas.getBoundingClientRect()

  setWidgets(prev => prev.map(w =>
    w.id === dragging.id
      ? {
          ...w,
          x: Math.max(0, e.clientX - rect.left - dragging.offsetX),
          y: Math.max(0, e.clientY - rect.top - dragging.offsetY)
        }
      : w
  ))
}
  function saveCameraPhoto(widget) {
    const image = document.getElementById(`camera-${widget.id}`)

    if (!image || !image.complete || !image.naturalWidth) {
      alert('Camera image is not ready')
      return
    }

    try {
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight

      const ctx = canvas.getContext('2d')
      ctx.drawImage(image, 0, 0)

      const photo = canvas.toDataURL('image/jpeg', 0.85)

      const updated = [
        {
          id: Date.now(),
          title: widget.title || 'Camera Photo',
          src: photo,
          date: new Date().toLocaleString()
        },
        ...cameraPhotos
      ].slice(0, 10)

      localStorage.setItem('la3CameraPhotos', JSON.stringify(updated))
      setCameraPhotos(updated)
      alert('Photo saved in LA3 Gallery!')
    } catch (error) {
      alert('Snapshot failed. This camera may block photo capture.')
    }
  }
function createProject() {
  const name = projectName.trim()

  if (!name) {
    alert('Enter project name')
    return
  }

  const project = {
    id: 'project-' + Date.now(),
    name,
    widgets: [],
    devices: [],
    project_data: {
      widgetValues: {},
      pinValues: {},
      devicePinValues: {},
      chartHistory: {},
      drawings: {},
      hardwareItems: []
    }
  }

  setProjects(prev => [...prev, project])
  setProjectName('')
  setShowCreateProject(false)
}

function openProject(project, action) {
  setCurrentProjectId(project.id)
localStorage.setItem(
  'la3LastProject_' + user.id,
  String(project.id)
)
  setWidgets(project.widgets || [])
  setDevices(project.devices || [])

  const saved = project.project_data || {}
  setWidgetValues(saved.widgetValues || {})
  setPinValues(saved.pinValues || {})
  setDevicePinValues(saved.devicePinValues || {})
  setChartHistory(saved.chartHistory || {})
  setDrawings(saved.drawings || {})
  setHardwareItems(saved.hardwareItems || [])

  setCurrentPage(action === 'control' ? 'control' : 'workspace')
  setShowConnection(action === 'connect')
  setEditingWidget(null)
}
if (isPasswordRecovery) {
  return (
    <div className="app" style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      padding: '25px'
    }}>
      <h1>⚡ LA3 <span>v2.0</span></h1>
      <h2>Reset Your Password</h2>

      <input
        type="password"
        placeholder="Enter new password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
      />

      <button onClick={handleUpdatePassword}>
        Update Password
      </button>
    </div>
  )
}

if (authLoading) {
  return (
    <div className="app" style={{display:'flex', justifyContent:'center', alignItems:'center', minHeight:'100vh'}}>
      <h2>LA3 is loading...</h2>
    </div>
  )
}

if (!user) {
  return (
    <div className="app" style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      padding: '25px'
    }}>
      <h1>⚡ LA3 <span>v2.0</span></h1>
      <h2>Universal IoT Platform</h2>

      <h3>{isSignUp ? 'Create Your Account' : 'Welcome Back'}</h3>

      <input
        type="email"
        placeholder="Enter your email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />

      <div style={{
        display: 'flex',
        alignItems: 'center',
        width: '100%',
        maxWidth: '350px',
        gap: '6px'
      }}>
        <input
          type={showPassword ? 'text' : 'password'}
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={{ flex: 1, minWidth: 0 }}
        />

        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? '🙈' : '👁️'}
        </button>
      </div>

      {!isSignUp && (
        <button
          type="button"
          onClick={handleForgotPassword}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#4da6ff',
            cursor: 'pointer'
          }}
        >
          Forgot Password?
        </button>
      )}

      <button onClick={handleAuth}>
        {isSignUp ? 'Create Account' : 'Login'}
      </button>

      <p>
        {isSignUp ? 'Already have an account?' : "Don't have an account?"}
      </p>

      <button onClick={() => setIsSignUp(!isSignUp)}>
        {isSignUp ? 'Login Instead' : 'Sign Up'}
      </button>
    </div>
  )
}
if (currentPage === 'ai') {
  return <LA3AI onBack={() => setCurrentPage(aiReturnPage)} />
}

if (currentPage === 'location') {
  return (
    <div className="app location-page">
      <header className="topbar">
        <h2>📍 LA3 Live Location</h2>
        <button onClick={() => setCurrentPage('workspace')}>
          ← Back
        </button>
      </header>

      <section className="widget-library location-panel">
        <h3>📱 Phone GPS</h3>

        <p>Status: {phoneGpsStatus}</p>

        <button onClick={startPhoneGPS}>
          ▶ Start GPS
        </button>

        <button onClick={stopPhoneGPS}>
          ■ Stop GPS
        </button>

        {phoneLocation && (
          <>
            <p>Latitude: {phoneLocation.latitude}</p>
            <p>Longitude: {phoneLocation.longitude}</p>
            <p>Accuracy: {phoneLocation.accuracy} metres</p>
            <p>
              Speed: {phoneLocation.speed == null
                ? 'Unavailable'
                : `${(phoneLocation.speed * 3.6).toFixed(1)} km/h`}
            </p>
          </>
        )}
      </section>

      <section className="widget-library location-panel">
        <h3>🗺️ Live Map</h3>

        {phoneLocation ? (
          <iframe
            title="LA3 Live GPS Map"
            width="100%"
            height="350"
            style={{ border: 0, borderRadius: '12px' }}
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${phoneLocation.longitude - 0.01}%2C${phoneLocation.latitude - 0.01}%2C${phoneLocation.longitude + 0.01}%2C${phoneLocation.latitude + 0.01}&layer=mapnik&marker=${phoneLocation.latitude}%2C${phoneLocation.longitude}`}
          />
        ) : (
          <p>Start GPS to display your location on the map.</p>
        )}
      </section>
    
        <section className="widget-library location-panel">
          <h3>IoT GPS Devices</h3>
          <p>GPS Simulator: {gpsSimulation ? 'Running' : 'Stopped'}</p>
          <button onClick={() => setGpsSimulation(true)}>
            ▶ Start GPS Simulation
          </button>
          <button onClick={() => {
            setGpsSimulation(false)
            setIotLocations(prev => {
              const next = { ...prev }
              delete next['LA3-SIM-GPS']
              return next
            })
          }}>
            ■ Stop GPS Simulation
          </button>

          {Object.values(iotLocations).length === 0 ? (
            <p>No valid IoT GPS data received yet.</p>
          ) : Object.values(iotLocations).map(location => (
            <div key={location.deviceId}>
              <h4>{location.deviceName}</h4>
              <p>Latitude: {location.latitude}</p>
              <p>Longitude: {location.longitude}</p>
              <p>Altitude: {location.altitude ?? 'Unavailable'} m</p>
              <p>Speed: {location.speed ?? 'Unavailable'} km/h</p>
              <p>Satellites: {location.satellites ?? 'Unavailable'}</p>
              <p>HDOP: {location.hdop ?? 'Unavailable'}</p>
              <iframe
                title={`GPS Map ${location.deviceName}`}
                width="100%"
                height="300"
                style={{ border: 0, borderRadius: '12px' }}
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${location.longitude - 0.01}%2C${location.latitude - 0.01}%2C${location.longitude + 0.01}%2C${location.latitude + 0.01}&layer=mapnik&marker=${location.latitude}%2C${location.longitude}`}
              />
              <p>Last update: {new Date(location.updatedAt).toLocaleTimeString()}</p>
            </div>
          ))}
        </section>

</div>
  )
}
if (currentPage === 'settings') {
  return (
    <div className="app settings-page">
      <header className="topbar">
        <h2>⚙️ Settings</h2>
        <button onClick={() => setCurrentPage(settingsReturnPage)}>
          ← Back
        </button>
      </header>

      <section className="widget-library">
        <h3>Appearance</h3>
        <p>Choose your preferred theme</p>

        <button onClick={() => setTheme('dark')}>
          🌙 Dark Mode {theme === 'dark' ? '✓' : ''}
        </button>

        <button onClick={() => setTheme('light')}>
          ☀️ Light Mode {theme === 'light' ? '✓' : ''}
        </button>
      </section>

      <section className="widget-library">
        <h3>About LA3</h3>
        <p>
          I am studying and learning to make and upload this app.
          If you have any suggestions, message me.
        </p>
      </section>

      <section className="widget-library">
        <h3>Instagram</h3>
        <a
          href="https://www.instagram.com/ajay__krishna/"
          target="_blank"
          rel="noopener noreferrer"
        >
          @ajay__krishna
        </a>
      </section>

      <section className="widget-library">
        <h3>Account</h3>
        <button
          onClick={async () => {
            if (!window.confirm('Are you sure you want to logout?')) return
            await signOut()
          }}
        >
          🚪 Logout
        </button>
      </section>
    </div>
  )
}
if (currentPage === 'templates') {
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img src="/la3-logo.png" alt="LA3 Logo" />
          <h2>LA3 <span>v2.0</span></h2>
        </div>
      <button onClick={openSettings}>⚙️ Settings</button>
      </header>

      <main className="templates-page">
        <h2>My Templates</h2>
        <p>Your IoT Projects</p>

        <button
          className="create-project-card"
          onClick={() => setShowCreateProject(true)}
        >
          <h3>＋ Create New Template</h3>
        </button>

        {projects.map(project => (
          <section
            className="project-card"
            key={project.id}
            onClick={() => openProject(project, 'workspace')}
          >
            <h3>{project.name}</h3>

<button
  className="delete-project-button"
  onClick={async e => {
    e.stopPropagation()

    if (!window.confirm(`Delete "${project.name}"?`)) return

    if (!user || projectsOwnerId !== user.id) {
      alert('Projects are still loading. Please try again.')
      return
    }

    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', String(project.id))
      .eq('user_id', user.id)

    if (error) {
      alert('Delete failed: ' + error.message)
      return
    }

    setProjects(prev =>
      prev.filter(item => item.id !== project.id)
    )
  }}
>
  🗑️ Delete
</button>


          </section>

        ))}
        {showCreateProject && (
          <section className="widget-library">
            <h3>Create Template</h3>

            <input
              value={projectName}
              onChange={e => setProjectName(e.target.value)}
              placeholder="Enter project name"
            />

            <button onClick={createProject}>Create</button>
            <button onClick={() => setShowCreateProject(false)}>
              Cancel
            </button>
          </section>
        )}
      </main>
    </div>
  )
}
  return (
    <div className="app">

<header className="topbar">

<div className="brand">
  <img src="/la3-logo.png" alt="LA3 Logo" />
  <h2>LA3 <span>v2.0</span></h2>
</div>
  <div>
    <button onClick={openSettings}>⚙️ Settings</button>
<button onClick={() => setCurrentPage('location')}>
  📍 Live Location
</button>
<button onClick={openAIEngineer}>
  🤖 AI Engineer
</button>
    {currentPage === 'workspace' ? (
      <button onClick={() => setCurrentPage('control')}>
        💾 Save Workspace
      </button>
    ) : (
      <button onClick={() => setCurrentPage('workspace')}>
        ✏️ Edit
      </button>
    )}
    {currentPage === 'workspace' && (
      <button onClick={() => setShowConnection(!showConnection)}>
        ⚡ Connect Device
      </button>
)}
{currentPage === 'workspace' && (
  <button onClick={() => setShowHardwareLibrary(!showHardwareLibrary)}>
    🔧 Hardware Library
  </button>
)}
{currentPage === 'workspace' && showHardwareLibrary && (
  <section className="widget-library">
    <div className="library-heading">
      <h3>🔧 Add Custom Hardware</h3>
      <button onClick={() => setShowHardwareLibrary(false)}>✕</button>
    </div>

    <label>Connected Device</label>
    <select
      value={hardwareDeviceId}
      onChange={e => setHardwareDeviceId(e.target.value)}
    >
      <option value="">Select Device</option>
      {devices.map(device => (
        <option key={device.id} value={device.deviceId}>
          {device.name} ({device.board})
        </option>
      ))}
    </select>

    <label>Hardware Name</label>
    <input
      value={hardwareName}
      onChange={e => setHardwareName(e.target.value)}
      placeholder="Example: MQ135, L298N, ESP32-CAM"
    />

    <label>Category</label>
    <select
      value={hardwareCategory}
      onChange={e => setHardwareCategory(e.target.value)}
    >
      {hardwareCategories.map(item => (
        <option key={item} value={item}>{item}</option>
      ))}
    </select>

    <label>Communication Protocol</label>
    <select
      value={hardwareProtocol}
      onChange={e => setHardwareProtocol(e.target.value)}
    >
      {hardwareProtocols.map(item => (
        <option key={item} value={item}>{item}</option>
      ))}
    </select>

    <label>GPIO Pin / Address</label>
    <input
      value={hardwarePin}
      onChange={e => setHardwarePin(e.target.value)}
      placeholder="Example: GPIO34 or 0x76"
    />

    <label>Direction</label>
    <select
      value={hardwareDirection}
      onChange={e => setHardwareDirection(e.target.value)}
    >
      <option>Input</option>
      <option>Output</option>
      <option>Input/Output</option>
    </select>

    <label>Unit (optional)</label>
    <input
      value={hardwareUnit}
      onChange={e => setHardwareUnit(e.target.value)}
      placeholder="Example: °C, %, ppm"
    />
<label>Virtual Pin</label>
<select
  value={hardwareVirtualPin}
  onChange={e => setHardwareVirtualPin(e.target.value)}
>
  {Array.from({ length: 100 }, (_, i) => (
    <option key={i} value={`V${i}`}>V{i}</option>
  ))}
</select>
<button onClick={addHardware}>+ Save Hardware</button>

<div className="hardware-list">
  <h3>My Custom Hardware</h3>

  {hardwareItems.length === 0 ? (
    <p>No hardware added yet.</p>
  ) : (
    hardwareItems.map(item => (
      <div className="hardware-item" key={item.id}>
        <strong>{item.name}</strong>
        <p>Category: {item.category}</p>
        <p>Protocol: {item.protocol}</p>
<p>Virtual Pin: {item.virtualPin || 'V0'}</p>
        <p>Pin / Address: {item.pin}</p>
        <p>Direction: {item.direction}</p>
        {item.unit && <p>Unit: {item.unit}</p>}

        <button onClick={() =>
          setHardwareItems(prev =>
            prev.filter(hardware => hardware.id !== item.id)
          )
        }>
          🗑 Delete
        </button>
      </div>
    ))
  )}
</div>
</section>
)}
      <button onClick={() => {
        setShowConnection(false)
        setCurrentPage('templates')
      }}>
        📁 My Templates
      </button>
  </div>
{editingWidget !== null && (
  <section className="widget-library">
    <h3>⚙️ Widget Settings</h3>

    <label>Widget Title</label>
    <input
      value={widgets.find(w => w.id === editingWidget)?.title || ''}
      onChange={e => setWidgets(prev => prev.map(w =>
        w.id === editingWidget ? {...w, title: e.target.value} : w
      ))}
    />

    <label>Virtual Pin</label>
    <select
      value={widgets.find(w => w.id === editingWidget)?.pin || 'V0'}
      onChange={e => {
        const pin = e.target.value
        const used = widgets.some(w =>
          w.id !== editingWidget && w.pin === pin
        )

        if (used) {
          alert('Pin already in use! Choose another pin.')
          return
        }

        setWidgets(prev => prev.map(w =>
          w.id === editingWidget ? {...w, pin} : w
        ))
      }}
    >
      {Array.from({length: 100}, (_, i) => `V${i}`)
        .filter(pin =>
          pin === widgets.find(w => w.id === editingWidget)?.pin ||
          !widgets.some(w => w.id !== editingWidget && w.pin === pin)
        )
        .map(pin => (
          <option key={pin} value={pin}>{pin}</option>
        ))}
    </select>

    <label>Minimum Value</label>
    <input
      type="number"
      value={widgets.find(w => w.id === editingWidget)?.min ?? 0}
      onChange={e => setWidgets(prev => prev.map(w =>
        w.id === editingWidget ? {...w, min: Number(e.target.value)} : w
      ))}
    />

    <label>Maximum Value</label>
    <input
      type="number"
      value={widgets.find(w => w.id === editingWidget)?.max ?? 100}
      onChange={e => setWidgets(prev => prev.map(w =>
        w.id === editingWidget ? {...w, max: Number(e.target.value)} : w
      ))}
    />

    <button onClick={() => setEditingWidget(null)}>Save Settings</button>
  </section>
)}
</header>
{showConnection && (
  <section className="device-card">
    <h3>Add New Device</h3>

    <label>Device Name</label>
    <input
      value={deviceName}
      onChange={e => setDeviceName(e.target.value)}
      placeholder="Enter device name"
    />

    <label>Select Board</label>
    <select
      value={selectedBoard}
      onChange={e => setSelectedBoard(e.target.value)}
    >
      {['ESP32', 'ESP32 C3', 'ESP8266', 'Arduino Uno', 'Arduino Mega', 'Arduino Nano', 'STM32', 'Raspberry Pi Pico', 'Raspberry Pi'].map(board => (
        <option key={board}>{board}</option>
      ))}
    </select>

    <label>Connection Type</label>
    <select
      value={connectionType}
      onChange={e => setConnectionType(e.target.value)}
    >
      {['Wi-Fi', 'Bluetooth', 'MQTT', 'USB Serial', 'Ethernet'].map(item => (
        <option key={item}>{item}</option>
      ))}
    </select>

{connectionType === 'Wi-Fi' && (
  <>
    <label>Wi-Fi Mode</label>
    <select
      value={wifiMode}
      onChange={e => setWifiMode(e.target.value)}
    >
      <option value="router">Router Wi-Fi</option>
<option value="hotspot">
  {selectedBoard === 'ESP8266'
    ? 'ESP8266 Hotspot'
    : selectedBoard === 'ESP32' || selectedBoard === 'ESP32 C3'
      ? 'ESP32 Hotspot'
      : 'LA3 Device Hotspot'}
</option>
    </select>

<input
  placeholder="Device IP Address (e.g. 192.168.1.50)"
  value={deviceIP}
  onChange={e => setDeviceIP(e.target.value)}
/>
    <input
      placeholder="Wi-Fi Name (SSID)"
      value={wifiSSID}
      onChange={e => setWifiSSID(e.target.value)}
    />

    <input
      placeholder="Wi-Fi Password"
      type="password"
      value={wifiPassword}
      onChange={e => setWifiPassword(e.target.value)}
    />
  </>
)}

{connectionType === 'MQTT' && (
  <>
    <input
      placeholder="MQTT Broker URL (e.g. broker.example.com)"
      value={mqttServer}
      onChange={e => setMqttServer(e.target.value)}
    />
<input
  placeholder="MQTT Command Topic"
  value={mqttTopic}
  onChange={e => setMqttTopic(e.target.value)}
/>
    <input
      placeholder="MQTT Port (8883 for TLS)"
      type="number"
      value={mqttPort}
      onChange={e => setMqttPort(e.target.value)}
    />

    <input
      placeholder="MQTT Username"
      value={mqttUsername}
      onChange={e => setMqttUsername(e.target.value)}
    />

    <input
      placeholder="MQTT Password"
      type="password"
      value={mqttPassword}
      onChange={e => setMqttPassword(e.target.value)}
    />

    <label>
      <input
        type="checkbox"
        checked={mqttTLS}
        onChange={e => setMqttTLS(e.target.checked)}
      />
      Enable secure TLS
    </label>
    <p>MQTT Status: {mqttStatus}</p>

    <button type="button" onClick={connectMQTT}>
      Connect MQTT
    </button>

    <button type="button" onClick={disconnectMQTT}>
      Disconnect MQTT
    </button>
  </>
)}
{connectionType === 'Bluetooth' && (
  <>
    <button onClick={scanBluetooth}>
      Scan Bluetooth Devices
    </button>

    <p>{bluetoothStatus}</p>
<input
  placeholder="BLE Service UUID"
  value={bluetoothServiceUUID}
  onChange={e => setBluetoothServiceUUID(e.target.value)}
/>

<input
  placeholder="BLE Characteristic UUID"
  value={bluetoothCharacteristicUUID}
  onChange={e => setBluetoothCharacteristicUUID(e.target.value)}
/>

<p>
  Selected: {bluetoothName || 'No device selected'}
</p>
    {bluetoothDevices.map(device => (
      <div key={device.deviceId}>
        {device.name || 'Unknown Device'}
<button onClick={() => {
  setBluetoothName(device.name || '')
  setBluetoothDeviceId(device.deviceId)
}}>
          Select
        </button>
      </div>
    ))}
  </>
)}
{connectionType === 'USB Serial' && (
  <>
    <button type="button" onClick={scanUSB}>
      Scan USB Devices
    </button>

    <p>{usbStatus}</p>

    <label>USB Serial Device</label>

    {usbDevices.map(device => (
      <div key={device.deviceId}>
        <p>
          {device.name || 'USB Serial Adapter'}
          {' '} (VID: {device.vendorId}, PID: {device.productId})
        </p>
        <button
          type="button"
          onClick={() => setUsbConnectedId(device.deviceId)}
        >
          {usbConnectedId === device.deviceId ? 'Selected' : 'Select'}
        </button>
      </div>
    ))}

    <label>Baud Rate</label>
    <select
      value={usbBaudRate}
      onChange={e => setUsbBaudRate(Number(e.target.value))}
    >
      <option value={9600}>9600</option>
      <option value={19200}>19200</option>
      <option value={38400}>38400</option>
      <option value={57600}>57600</option>
      <option value={115200}>115200</option>
    </select>
  </>
)}
    <button onClick={addDevice}>Add Device</button>
    <button onClick={() => setShowConnection(false)}>Cancel</button>
  </section>
)}

{devices.length > 0 && (
  <section className="device-card">
    <h3>My Devices</h3>


{devices.map(device => (
  <div key={device.id}>
    <h4>{device.name}</h4>
    <p>Board: {device.board}</p>
    <p>Connection: {device.connection}</p>
    <p>Status: {device.status}</p>
{device.connection === 'Bluetooth' && (
  <>
    <button
      onClick={() => connectBluetooth(device)}
      disabled={bluetoothConnectedIds.includes(
        device.connectionConfig?.bluetooth?.deviceId
      )}
    >
      Connect BLE
    </button>

    <button
      onClick={() => disconnectBluetooth(device)}
      disabled={!bluetoothConnectedIds.includes(
        device.connectionConfig?.bluetooth?.deviceId
      )}
    >
      Disconnect BLE
    </button>
  </>
)}
{device.connection === 'USB Serial' && (
  <button
    onClick={() => connectUSB(device)}
    disabled={device.status === 'Connected'}
  >
    {device.status === 'Connected' ? 'USB Connected' : 'Connect USB'}
  </button>
)}
    <p>Device ID: {device.deviceId}</p>
    <button onClick={() => navigator.clipboard.writeText(device.deviceId)}>
      Copy Device ID
    </button>

    <p>Device Secret: {device.deviceSecret}</p>
    <button onClick={() => navigator.clipboard.writeText(device.deviceSecret)}>
      Copy Device Secret
    </button>

    <button onClick={() => navigator.clipboard.writeText(
      `#define LA3_DEVICE_ID "${device.deviceId}"\n#define LA3_DEVICE_SECRET "${device.deviceSecret}"`
    )}>
Copy Firmware Credentials
    </button>
<button onClick={() => readESP32(device)}>
  Read MQ135
</button>

<p>
  MQ135 Value: {mq135Value ?? 'Not read yet'}
</p>


    <button onClick={() =>
      setDevices(prev => prev.filter(d => d.id !== device.id))
    }>
      Delete Device
    </button>
  </div>
))}

  </section>
)}
<main
  className="dashboard-canvas"
onPointerMove={e => {
  handleDrag(e)
  handleResize(e)
}}


onPointerUp={e => {
  if (dragging) {
    const zone = document.querySelector('.delete-zone')
    const rect = zone?.getBoundingClientRect()

    if (rect) {
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom

      if (inside) {
        setWidgets(prev =>
          prev.filter(w => w.id !== dragging.id)
        )
      }
    }
  }

  setDragging(null)
  setResizing(null)
  setShowDeleteZone(false)
}}

  onPointerCancel={() => setDragging(null)}
>      
  {widgets.length === 0 && (
          <div className="empty-message">
            <h2>My Workspace</h2>
            <p>Your IoT workspace is empty.</p>
            <p>Tap + to add your first widget.</p>
          </div>
        )}

{widgets.map(widget => {
  const currentPinValue =
    devicePinValues[widget.deviceId]?.[widget.pin] ??
    pinValues[widget.pin]

  const currentChartHistory =
    chartHistory[`${widget.deviceId}:${widget.pin}`] ||
    chartHistory[widget.pin] ||
    []

  return (
    <div
      className="widget-card"

  key={widget.id}


onPointerDown={e => {
  if (currentPage !== 'workspace') return
  if (e.target.closest('button, input, select, .joystick-base, .resize-handle')) return
  startDrag(e, widget)
}}
style={{
  position: 'absolute',
  left: widget.x,
  top: widget.y,
  width: widget.width || 145,
  height: widget.height || 110,
  touchAction: 'none',
  cursor: 'grab'
}}

>
<div className="widget-heading">
  <h3>{widget.title || widget.type}</h3>
  {currentPage === 'workspace' && (
    <button
      className="settings-button"
      onPointerDown={e => e.stopPropagation()}
      onClick={() => setEditingWidget(widget.id)}
    >
      ⚙️
    </button>
  )}
</div>       
  
{widget.type === 'Switch' && (
  <button
    className={`original-switch ${widgetValues[widget.id] ? 'active' : ''}`}
    onPointerDown={e => e.stopPropagation()}
    onClick={() => {
      const nextValue = !widgetValues[widget.id]

      setWidgetValues(prev => ({
        ...prev,
        [widget.id]: nextValue
      }))

      sendGPIOCommand(widget, nextValue)
    }}
  >
    {widgetValues[widget.id] ? 'ON' : 'OFF'}
  </button>
)}

{widget.type === 'Horizontal Slider' && (
  <div
    onPointerDown={e => e.stopPropagation()}
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      width: '100%'
    }}
  >
    <h3 style={{ textAlign: 'center', margin: 0 }}>
      {widgetValues[widget.id] ?? (widget.min ?? 0)}
      {widget.unit || ''}
    </h3>

    <input
      className="horizontal-slider"
      type="range"
      min={widget.min ?? 0}
      max={widget.max ?? 100}
      value={widgetValues[widget.id] ?? (widget.min ?? 0)}
onChange={e => {
  const nextValue = Number(e.target.value)

  setWidgetValues(prev => ({
    ...prev,
    [widget.id]: nextValue
  }))

  sendPWMCommand(widget, nextValue)
}}
      onTouchStart={e => e.stopPropagation()}
    />

    <small style={{ display: 'flex', justifyContent: 'space-between' }}>
      <span>{widget.min ?? 0}</span>
      <span>{widget.max ?? 100}</span>
    </small>
  </div>
)}

{widget.type === 'LED Indicator' && (
  <div style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px'
  }}>
    <span style={{
      color: Number(currentPinValue ?? 0) > 0
        ? '#caff32'
        : '#666',
      fontSize: '38px',
      textShadow: Number(currentPinValue ?? 0) > 0
        ? '0 0 15px #caff32'
        : 'none'
    }}>●</span>
    <span>{Number(currentPinValue ?? 0) > 0 ? 'ON' : 'OFF'}</span>
    <small>{widget.pin}</small>
  </div>
)}
           
{widget.type === 'Button' && (
  <button
    className="original-button"
    onPointerDown={e => {
      e.stopPropagation()
      setWidgetValues(prev => ({ ...prev, [widget.id]: true }))
      sendGPIOCommand(widget, true)
    }}
    onPointerUp={() => {
      setWidgetValues(prev => ({ ...prev, [widget.id]: false }))
      sendGPIOCommand(widget, false)
    }}
    onPointerCancel={() => {
      setWidgetValues(prev => ({ ...prev, [widget.id]: false }))
      sendGPIOCommand(widget, false)
    }}
    onPointerLeave={() => {
      setWidgetValues(prev => ({ ...prev, [widget.id]: false }))
      sendGPIOCommand(widget, false)
    }}
  >
    {widgetValues[widget.id] ? 'PRESSED' : 'PRESS'}
  </button>
)}
{widget.type === 'Value Display' && (
  <div>
<h2>{currentPinValue ?? widgetValues[widget.id] ?? '--'}</h2>
    <p>{widget.pin}</p>
  </div>
)}
{widget.type === 'Temperature' && (
  <div>
    <h2>
      {currentPinValue ?? '--'} {widget.unit || '°C'}
    </h2>
    <p>{widget.pin}</p>
  </div>
)}

{widget.type === 'Gauge' && (() => {
  const value = Number(currentPinValue ?? 0)
  const min = Number(widget.min ?? 0)
  const max = Number(widget.max ?? 100)
  const safeMax = max > min ? max : min + 1
  const percent = Math.max(0, Math.min(100,
    ((value - min) / (safeMax - min)) * 100
  ))
  const circumference = 2 * Math.PI * 48

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      width: '100%'
    }}>
      <svg viewBox="0 0 120 120" width="100%" height="130">
        <circle
          cx="60" cy="60" r="48"
          fill="none"
          stroke="#344054"
          strokeWidth="9"
        />
        <circle
          cx="60" cy="60" r="48"
          fill="none"
          stroke="#caff32"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          transform="rotate(-90 60 60)"
        />
        <text
          x="60" y="57"
          textAnchor="middle"
          fill="white"
          fontSize="23"
          fontWeight="bold"
        >
          {currentPinValue ?? '--'}
        </text>
        <text
          x="60" y="74"
          textAnchor="middle"
          fill="#aab2c0"
          fontSize="9"
        >
          VALUE
        </text>
      </svg>
      <small>{widget.pin || 'No pin selected'}</small>
      <small>{min} — {safeMax}</small>
    </div>
  )
})()}
{widget.type === 'Voice Control' && (
  <div style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
    width: '100%'
  }}>
    <button
      onPointerDown={e => e.stopPropagation()}
      onClick={startVoiceControl}
      style={{
        background: '#caff32',
        color: '#111',
        borderRadius: '50%',
        width: '64px',
        height: '64px',
        fontSize: '24px'
      }}
    >
      🎤
    </button>

    <div style={{fontSize: '12px', overflowWrap: 'anywhere'}}>
      {voiceText}
    </div>

    <div style={{fontSize: '11px', color: '#caff32'}}>
      Command: {voiceCommand || 'None'}
    </div>
  </div>
)}
{widget.type === 'Drawing Pad' && (
  <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '5px' }}>
    <canvas
      width={600}
      height={300}
      style={{
        width: '100%',
        height: '150px',
        background: '#171a20',
        border: '1px solid #687',
        borderRadius: '8px',
        touchAction: 'none'
      }}
      ref={canvas => {
        if (!canvas || canvas.dataset.ready) return
        canvas.dataset.ready = 'true'
        const ctx = canvas.getContext('2d')
        ctx.strokeStyle = '#caff32'
        ctx.lineWidth = 6
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'

        let drawing = false

        canvas.onpointerdown = e => {
          e.stopPropagation()
          drawing = true
          canvas.setPointerCapture(e.pointerId)
          const rect = canvas.getBoundingClientRect()
          ctx.beginPath()
          ctx.moveTo(
            (e.clientX - rect.left) * 600 / rect.width,
            (e.clientY - rect.top) * 300 / rect.height
          )
        }

        canvas.onpointermove = e => {
          if (!drawing) return
          const rect = canvas.getBoundingClientRect()
          ctx.lineTo(
            (e.clientX - rect.left) * 600 / rect.width,
            (e.clientY - rect.top) * 300 / rect.height
          )
          ctx.stroke()
        }

        canvas.onpointerup = () => {
          drawing = false
        }

        canvas.onpointercancel = () => {
          drawing = false
        }

        canvas.clearDrawing = () => ctx.clearRect(0, 0, 600, 300)
      }}
    />
    <button
      onPointerDown={e => e.stopPropagation()}
      onClick={e => {
        const canvas = e.currentTarget.parentElement.querySelector('canvas')
        canvas?.clearDrawing?.()
      }}
    >
      Clear
    </button>
  </div>
)}
{widget.type === 'Chart' && (() => {
  const history = currentChartHistory || []
  const min = Number(widget.min ?? 0)
  const max = Number(widget.max ?? 100)
  const safeMax = max > min ? max : min + 1
  const range = safeMax - min

  const chartLeft = 32
  const chartRight = 194
  const chartTop = 10
  const chartBottom = 105
  const chartWidth = chartRight - chartLeft
  const chartHeight = chartBottom - chartTop

  const points = history.map((item, index) => {
    const x = history.length > 1
      ? chartLeft + index * chartWidth / (history.length - 1)
      : chartRight

    const value = Math.max(min, Math.min(safeMax, Number(item.value)))
    const y = chartBottom - ((value - min) / range) * chartHeight

    return `${x},${y}`
  }).join(' ')

  return (
    <div style={{width: '100%', textAlign: 'center'}}>
      <svg viewBox="0 0 220 145" width="100%" role="img">
        {[0, 1, 2, 3, 4].map(i => {
          const y = chartTop + i * chartHeight / 4
          const value = safeMax - i * range / 4

          return (
            <g key={i}>
              <line
                x1={chartLeft}
                y1={y}
                x2={chartRight}
                y2={y}
                stroke="#465064"
                strokeWidth="0.6"
                strokeDasharray="3 3"
              />
              <text
                x="27"
                y={y + 3}
                textAnchor="end"
                fill="#aab2c0"
                fontSize="7"
              >
                {Number(value.toFixed(1))}
              </text>
            </g>
          )
        })}

        <line
          x1={chartLeft}
          y1={chartTop}
          x2={chartLeft}
          y2={chartBottom}
          stroke="#aab2c0"
        />
        <line
          x1={chartLeft}
          y1={chartBottom}
          x2={chartRight}
          y2={chartBottom}
          stroke="#aab2c0"
        />

        {history.length > 0 && (
          <polyline
            points={points}
            fill="none"
            stroke="#caff32"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {history.length > 0 && (
          <circle
            cx={Number(points.split(' ').at(-1).split(',')[0])}
            cy={Number(points.split(' ').at(-1).split(',')[1])}
            r="3"
            fill="#caff32"
          />
        )}

        <text
          x="113"
          y="140"
          textAnchor="middle"
          fill="#caff32"
          fontSize="8"
        >
          {widget.xAxisLabel || 'Time'}
        </text>

        <text
          x="8"
          y="58"
          textAnchor="middle"
          fill="#caff32"
          fontSize="8"
          transform="rotate(-90 8 58)"
        >
          {widget.yAxisLabel || 'Value'}
        </text>

        <text x={chartLeft} y="116" fill="#aab2c0" fontSize="7">
          {history.length ? new Date(history[0].time).toLocaleTimeString() : '--'}
        </text>
        <text x={chartRight} y="116" textAnchor="end" fill="#aab2c0" fontSize="7">
          {history.length ? new Date(history.at(-1).time).toLocaleTimeString() : '--'}
        </text>
      </svg>

      <div style={{textAlign: 'center'}}>
        <strong>{currentPinValue ?? '--'}</strong>
        <small> {widget.pin}</small>
      </div>
    </div>
  )
})()}
{widget.type === 'Joystick' && (
  <div
    className="joystick-base"
    onPointerDown={e => {
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
    }}
    onPointerMove={e => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return

      const rect = e.currentTarget.getBoundingClientRect()
      const x = e.clientX - rect.left - rect.width / 2
      const y = e.clientY - rect.top - rect.height / 2
      const limit = rect.width / 2 - 22
      const distance = Math.hypot(x, y)
      const scale = distance > limit ? limit / distance : 1

      setWidgetValues(prev => ({
        ...prev,
        [widget.id]: {
          x: x * scale,
          y: y * scale
        }
      }))
    }}
    onPointerUp={e => {
      setWidgetValues(prev => ({
        ...prev,
        [widget.id]: { x: 0, y: 0 }
      }))
    }}
  >
    <div
      className="joystick-knob"
      style={{
        transform: `translate(${widgetValues[widget.id]?.x || 0}px, ${widgetValues[widget.id]?.y || 0}px)`
      }}
    />
  </div>
)}           
{widget.type === 'Servo Motor' && (
  <div onPointerDown={e => e.stopPropagation()}>
    <h3>{widgetValues[widget.id] ?? 90}°</h3>
    <input
      type="range"
      min={widget.min ?? 0}
      max={widget.max ?? 180}
      value={widgetValues[widget.id] ?? 90}
      onPointerDown={e => e.stopPropagation()}
      onChange={e => setWidgetValues(prev => ({
        ...prev,
        [widget.id]: Number(e.target.value)
      }))}
    />
  </div>
)}
{widget.type === 'DC Motor' && (
  <div onPointerDown={e => e.stopPropagation()}>
    <h3>Speed: {widgetValues[widget.id]?.speed ?? 0}%</h3>

    <input
      type="range"
      min="0"
      max="100"
      value={widgetValues[widget.id]?.speed ?? 0}
      onChange={e => setWidgetValues(prev => ({
        ...prev,
        [widget.id]: {
          ...prev[widget.id],
          speed: Number(e.target.value)
        }
      }))}
    />

    <div>
      <button onClick={() => setWidgetValues(prev => ({
        ...prev,
        [widget.id]: {...prev[widget.id], direction: 'Forward'}
      }))}>Forward</button>

      <button onClick={() => setWidgetValues(prev => ({
        ...prev,
        [widget.id]: {...prev[widget.id], direction: 'Reverse'}
      }))}>Reverse</button>

      <button onClick={() => setWidgetValues(prev => ({
        ...prev,
        [widget.id]: {speed: 0, direction: 'Stop'}
      }))}>Stop</button>
    </div>

    <p>{widgetValues[widget.id]?.direction || 'Stopped'}</p>
  </div>
)}
{widget.type === 'Motor Driver' && (
  <div onPointerDown={e => e.stopPropagation()}>
    <label>Driver Type</label>
    <select
      value={widgetValues[widget.id]?.driver || 'L298N'}
      onChange={e => setWidgetValues(prev => ({
        ...prev,
        [widget.id]: {
          ...prev[widget.id],
          driver: e.target.value
        }
      }))}
    >
      <option value="L298N">L298N</option>
      <option value="L293D">L293D</option>
      <option value="TB6612FNG">TB6612FNG</option>
      <option value="BTS7960">BTS7960</option>
      <option value="Custom">Custom Driver</option>
    </select>

    <p>Motor A: {widgetValues[widget.id]?.motorA || 'Stop'}</p>
    <button onClick={() => setWidgetValues(prev => ({
      ...prev,
      [widget.id]: {...prev[widget.id], motorA: 'Forward'}
    }))}>A Forward</button>
    <button onClick={() => setWidgetValues(prev => ({
      ...prev,
      [widget.id]: {...prev[widget.id], motorA: 'Reverse'}
    }))}>A Reverse</button>
    <button onClick={() => setWidgetValues(prev => ({
      ...prev,
      [widget.id]: {...prev[widget.id], motorA: 'Stop'}
    }))}>A Stop</button>

    <p>Motor B: {widgetValues[widget.id]?.motorB || 'Stop'}</p>
    <button onClick={() => setWidgetValues(prev => ({
      ...prev,
      [widget.id]: {...prev[widget.id], motorB: 'Forward'}
    }))}>B Forward</button>
    <button onClick={() => setWidgetValues(prev => ({
...prev,
      [widget.id]: {...prev[widget.id], motorB: 'Reverse'}
    }))}>B Reverse</button>
    <button onClick={() => setWidgetValues(prev => ({
      ...prev,
      [widget.id]: {...prev[widget.id], motorB: 'Stop'}
    }))}>B Stop</button>
  </div>
)}
{widget.type === 'Relay Control' && (
  <div onPointerDown={e => e.stopPropagation()}>
    <h3>
      Relay: {widgetValues[widget.id] ? 'ON' : 'OFF'}
    </h3>

    <button
      onClick={() => setWidgetValues(prev => ({
        ...prev,
        [widget.id]: !prev[widget.id]
      }))}
    >
      {widgetValues[widget.id] ? 'Turn OFF' : 'Turn ON'}
    </button>
  </div>
)}
{widget.type === 'Sensor Input' && (
  <div onPointerDown={e => e.stopPropagation()}>
    <h3>{widgetValues[widget.id]?.value ?? '--'}</h3>

    <select
      value={widgetValues[widget.id]?.sensor || 'MQ135'}
      onChange={e => setWidgetValues(prev => ({
        ...prev,
        [widget.id]: {
          ...prev[widget.id],
          sensor: e.target.value
        }
      }))}
    >
      <option>MQ135</option>
      <option>DHT11</option>
      <option>DHT22</option>
      <option>LDR</option>
      <option>Ultrasonic</option>
      <option>Soil Moisture</option>
      <option>Flame Sensor</option>
      <option>Custom Sensor</option>
    </select>

    <p>Waiting for hardware data...</p>
  </div>
)}
{widget.type === 'RGB Light' && (
  <div
    onPointerDown={e => e.stopPropagation()}
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '10px'
    }}
  >
    <div
      style={{
        width: '75px',
        height: '75px',
        borderRadius: '50%',
        background: widgetValues[widget.id]?.color || '#ff0000',
        boxShadow: `0 0 25px ${widgetValues[widget.id]?.color || '#ff0000'}`,
        border: '3px solid white'
      }}
    />

    <input
      type="color"
      value={widgetValues[widget.id]?.color || '#ff0000'}
      onChange={e => setWidgetValues(prev => ({
        ...prev,
        [widget.id]: {
          ...prev[widget.id],
          color: e.target.value
        }
      }))}
    />

    <small>{widgetValues[widget.id]?.color || '#ff0000'}</small>
  </div>
)}

{widget.type === 'Alert Buzzer' && (
  <div
    onPointerDown={e => e.stopPropagation()}
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '10px'
    }}
  >
    <div style={{
      fontSize: '42px',
      color: widgetValues[widget.id]?.buzzerOn ? '#ff3333' : '#888'
    }}>
      🔔
    </div>

    <button
      onClick={() => {
        const active = !widgetValues[widget.id]?.buzzerOn

        if (active) {
          if (
            typeof navigator !== 'undefined' &&
            typeof navigator.vibrate === 'function'
          ) {
            navigator.vibrate([500, 200, 500, 200, 500])
          } else {
            alert('Vibration is not supported on this device.')
            return
          }
        } else {
          navigator.vibrate(0)
        }

        setWidgetValues(prev => ({
          ...prev,
          [widget.id]: {
            ...prev[widget.id],
            buzzerOn: active
          }
        }))
      }}
      style={{
        padding: '10px 18px',
        borderRadius: '10px',
        border: 'none',
        background: widgetValues[widget.id]?.buzzerOn ? '#ff3333' : '#caff32',
        color: '#111',
        fontWeight: 'bold'
      }}
    >
      {widgetValues[widget.id]?.buzzerOn ? 'STOP ALERT' : 'START ALERT'}
    </button>

    <small>
      {widgetValues[widget.id]?.buzzerOn ? 'Alert Active' : 'Alert Off'}
    </small>
  </div>
)}
{widget.type === 'Vertical Slider' && (
  <div
    onPointerDown={e => e.stopPropagation()}
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '8px'
    }}
  >
    <strong>
      {widgetValues[widget.id] ?? (widget.min ?? 0)}
      {widget.unit || ''}
    </strong>

    <input
      className="vertical-slider"
      type="range"
      min={widget.min ?? 0}
      max={widget.max ?? 100}
      value={widgetValues[widget.id] ?? (widget.min ?? 0)}
      onChange={e => {
        const nextValue = Number(e.target.value)

        setWidgetValues(prev => ({
          ...prev,
          [widget.id]: nextValue
        }))

        sendPWMCommand(widget, nextValue)
      }}
      onTouchStart={e => e.stopPropagation()}
    />

    <small>{widget.min ?? 0} — {widget.max ?? 100}</small>
  </div>
)}
{widget.type === 'Camera View' && (
  <div className="camera-view">
    <p>📷 {widget.title || 'Camera View'}</p>

    {widget.cameraUrl ? (
<img
  id={`camera-${widget.id}`}
  src={widget.cameraUrl}
        alt="ESP32 Camera Live View"
        style={{
          width: '100%',
          maxHeight: '220px',
          objectFit: 'contain',
          borderRadius: '8px'
        }}
        onPointerDown={e => e.stopPropagation()}
        onError={e => {
          e.currentTarget.style.display = 'none'
        }}
      />
    ) : (
      <p>Camera URL not configured</p>
    )}

    <button
      onPointerDown={e => e.stopPropagation()}
      onClick={() => setEditingWidget(widget.id)}
    >
      Camera Settings
    </button>
<button
  onPointerDown={e => e.stopPropagation()}
  onClick={() => saveCameraPhoto(widget)}
>
  Save Photo
</button>
<button
  onPointerDown={e => e.stopPropagation()}
  onClick={() => setShowCameraGallery(!showCameraGallery)}
>
  🖼️ Camera Gallery ({cameraPhotos.length})
</button>

{showCameraGallery && (
  <div>
    <h4>Saved Camera Photos</h4>
    {cameraPhotos.length === 0 ? (
      <p>No photos saved yet</p>
    ) : (
      cameraPhotos.map(photo => (
        <div key={photo.id}>
          <img
            src={photo.src}
            alt={photo.title}
            style={{ width: '100%', borderRadius: '8px' }}
          />
          <p>{photo.date}</p>
        </div>
      ))
    )}
  </div>
)}
  </div>
)}
{widget.type === "Universal Flight Dashboard" && (
  <div className="apm-dashboard">
<button
  className="flight-settings-toggle"
  onClick={e => {
    e.stopPropagation()
    setShowFlightConfig(v => !v)
  }}
>
  {showFlightConfig ? '✕ Hide Settings' : '⚙ Controller Settings'}
</button>
{showFlightConfig && (
  <div className="flight-config">
      <h3>⚙ CONTROLLER CONFIGURATION</h3>

      <label>Flight Controller / Board</label>
      <select
        value={flightController}
        onChange={e => setFlightController(e.target.value)}
      >
        <option>Custom Board</option>
        <option>APM / ArduPilot</option>
        <option>Pixhawk</option>
        <option>PX4</option>
        <option>Betaflight</option>
        <option>INAV</option>
        <option>STM32</option>
        <option>ESP32</option>
        <option>ESP8266</option>
        <option>Arduino</option>
        <option>Raspberry Pi Pico</option>
      </select>

      {flightController === 'Custom Board' && (
        <input
          placeholder="Enter custom board name"
          value={flightCustomBoard}
          onChange={e => setFlightCustomBoard(e.target.value)}
        />
      )}

      <label>Connection</label>
      <select
        value={flightConnection}
        onChange={e => setFlightConnection(e.target.value)}
      >
        <option>Wi-Fi</option>
        <option>Bluetooth / BLE</option>
        <option>USB Serial</option>
        <option>UART</option>
        <option>MQTT</option>
        <option>Ethernet</option>
      </select>

      <label>Telemetry Protocol</label>
      <select
        value={flightProtocol}
        onChange={e => setFlightProtocol(e.target.value)}
      >
        <option>MAVLink</option>
        <option>MSP</option>
        <option>CRSF</option>
        <option>UART JSON</option>
        <option>MQTT JSON</option>
        <option>Custom</option>
      </select>

      <label>IMU Sensor Configuration</label>
      <select
        value={flightImuAxes}
        onChange={e => setFlightImuAxes(e.target.value)}
      >
        <option>3-axis</option>
        <option>6-axis</option>
        <option>9-axis</option>
      </select>

      <label>Serial Baud Rate</label>
      <select
        value={flightBaudRate}
        onChange={e => setFlightBaudRate(e.target.value)}
      >
        <option>9600</option>
        <option>57600</option>
        <option>115200</option>
        <option>230400</option>
        <option>460800</option>
        <option>921600</option>


      </select>

      {flightConnection === 'USB Serial' && (
        <div className="flight-usb-panel">
          <h3>USB SERIAL CONNECTION</h3>

          <button type="button" onClick={scanFlightUSB}>
            Scan USB Devices
          </button>

          <p>{flightUsbStatus}</p>

          {flightUsbDevices.map(device => (
            <div key={device.deviceId}>
              <p>
                {device.name || 'USB Serial Device'}
                {' '} (VID: {device.vendorId}, PID: {device.productId})
              </p>
              <button
                type="button"
                onClick={() => setFlightUsbSelectedId(device.deviceId)}
              >
                {flightUsbSelectedId === device.deviceId
                  ? 'Selected'
                  : 'Select'}
              </button>
            </div>
          ))}

          <button type="button" onClick={connectFlightUSB}>
            Connect USB
          </button>
        </div>
      )}
  </div>
)}
    <h3>✈ APM 2.8 Flight Telemetry</h3>

    <div className="apm-status">
      <span>DISCONNECTED</span>
      <span>DISARMED</span>
    </div>

    <div className="apm-hud">
      <div className="apm-horizon">
        <div className="apm-sky">PITCH / ROLL</div>
        <div className="apm-ground"></div>
        <span>＋</span>
      </div>
      <div className="apm-compass">
        <h2>000°</h2>
        <small>HEADING</small>
      </div>
    </div>

    <div className="apm-grid">
      {[
        ['ALTITUDE', '-- m'],
        ['GROUND SPEED', '-- m/s'],
        ['VERTICAL SPEED', '-- m/s'],
        ['YAW', '--°'],
        ['WAYPOINT DISTANCE', '-- m'],
        ['AIR SPEED', '-- m/s'],
        ['BATTERY VOLTAGE', '-- V'],
        ['BATTERY CURRENT', '-- A'],
        ['BATTERY LEVEL', '-- %'],
        ['GPS SATELLITES', '--'],
        ['GPS FIX', 'NO FIX'],
        ['VIBRATION', '--']
      ].map(([label, value]) => (
        <div className="apm-metric" key={label}>
          <small>{label}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>

    <div className="apm-footer">
      EKF: -- | MAVLINK: WAITING
    </div>
  </div>
)}
{currentPage === 'workspace' && (
  <div
    className="resize-handle"
onPointerDown={e => {
  e.stopPropagation()
  startResize(e, widget)
}}
    onTouchStart={e => e.stopPropagation()}
    title="Resize widget"
  >
    ↘
  </div>
)}
          </div>
        )
        })}
      </main>
{currentPage === 'workspace' && showDeleteZone && (
  <div className="delete-zone">
    🗑 Drop here to delete
  </div>
)}

{currentPage === 'workspace' && (
  <button
    className="add-widget-button"
    onClick={() => setShowLibrary(!showLibrary)}
  >
    +
  </button>
)}

{currentPage === 'workspace' && showLibrary && (
  <section className="widget-library">
    <div className="library-heading">
      <h3>Select Widget</h3>
      <button onClick={() => setShowLibrary(false)}>✕</button>
    </div>

    <div className="widget-options">
      {widgetTypes.map(type => (
        <button key={type} onClick={() => addWidget(type)}>
          + {type}
        </button>
      ))}
    </div>
  </section>
)}

    </div>
  )
}
