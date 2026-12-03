 
import { useState, useRef, useEffect } from 'react'
import { BleClient } from '@capacitor-community/bluetooth-le'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import { connect } from 'mqtt'
import './App.css'
const widgetTypes = [
  'Switch', 'Horizontal Slider', 'Vertical Slider',
  'Gauge', 'Chart', 'LED Indicator',
  'Joystick', 'RGB Light', 'Value Display',
  'Button', 'Temperature', 'Alert Buzzer','Drawing Pad','Voice Control','Camera View'
]

export default function App() {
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
const [currentPage, setCurrentPage] = useState('templates')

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

const [currentProjectId, setCurrentProjectId] = useState(null)
const [projectName, setProjectName] = useState('')
const [showCreateProject, setShowCreateProject] = useState(false)
  const [editingWidget, setEditingWidget] = useState(null)
  const [widgetValues, setWidgetValues] = useState({})
  const [voiceText, setVoiceText] = useState('Tap to speak')
  const [voiceCommand, setVoiceCommand] = useState('')
  const [drawings, setDrawings] = useState({})
  const [dragging, setDragging] = useState(null)
  const [showDeleteZone, setShowDeleteZone] = useState(false)
  const [resizing, setResizing] = useState(null)
  const [showLibrary, setShowLibrary] = useState(false)
  const [showConnection, setShowConnection] = useState(false)
  const [devices, setDevices] = useState([])
  const [deviceName, setDeviceName] = useState('')
  const [selectedBoard, setSelectedBoard] = useState('ESP32')
  const [connectionType, setConnectionType] = useState('Wi-Fi')
  const [wifiSSID, setWifiSSID] = useState('')
  const [wifiMode, setWifiMode] = useState('router')
  const [wifiPassword, setWifiPassword] = useState('')
  const [mqttServer, setMqttServer] = useState('')
  const [mqttPort, setMqttPort] = useState('8884')
  const [mqttUsername, setMqttUsername] = useState('')
  const [mqttPassword, setMqttPassword] = useState('')
  const [mqttTLS, setMqttTLS] = useState(true)
  const [mqttStatus, setMqttStatus] = useState('Disconnected')
  const mqttClient = useRef(null)
  const [bluetoothName, setBluetoothName] = useState('')
  const [bluetoothDevices, setBluetoothDevices] = useState([])
  const [bluetoothStatus, setBluetoothStatus] = useState('Not scanning')
useEffect(() => {
  if (!currentProjectId) return

  setProjects(prev => prev.map(project =>
    project.id === currentProjectId
      ? { ...project, widgets, devices }
      : project
  ))
}, [widgets, devices, currentProjectId])

useEffect(() => {
  localStorage.setItem('la3Projects', JSON.stringify(projects))
}, [projects])

function connectMQTT() {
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
      status: 'Not connected'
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
        max: 100,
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
    devices: []
  }

  setProjects(prev => [...prev, project])
  setProjectName('')
  setShowCreateProject(false)
}

function openProject(project, action) {
  setCurrentProjectId(project.id)
  setWidgets(project.widgets || [])
  setDevices(project.devices || [])
  setCurrentPage(action === 'control' ? 'control' : 'workspace')
  setShowConnection(action === 'connect')
  setEditingWidget(null)
}

if (currentPage === 'templates') {
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img src="/la3-logo.png" alt="LA3 Logo" />
          <h2>LA3 <span>v2.0</span></h2>
        </div>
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
              onClick={e => {
                e.stopPropagation()

                if (window.confirm(`Delete "${project.name}"?`)) {
                  setProjects(prev =>
                    prev.filter(item => item.id !== project.id)
                  )
                }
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

{widgets.find(w => w.id === editingWidget)?.type === 'Camera View' && (
  <>
    <label>Camera Stream URL</label>
    <input
      type="url"
      placeholder="http://192.168.4.1/stream"
      value={widgets.find(w => w.id === editingWidget)?.cameraUrl || ''}
      onChange={e => setWidgets(prev => prev.map(w =>
        w.id === editingWidget ? {...w, cameraUrl: e.target.value} : w
      ))}
    />
  </>
)}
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
      <option value="hotspot">ESP32 Hotspot</option>
    </select>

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

    {bluetoothDevices.map(device => (
      <div key={device.deviceId}>
        {device.name || 'Unknown Device'}
        <button onClick={() => setBluetoothName(device.name || '')}>
          Select
        </button>
      </div>
    ))}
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
      Copy ESP32 Code
    </button>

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

        {widgets.map(widget => (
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
    onClick={() => setWidgetValues(prev => ({
      ...prev,
      [widget.id]: !prev[widget.id]
    }))}
  >
|    {widgetValues[widget.id] ? 'ON' : 'OFF'}
  </button>
)}

{widget.type === 'Horizontal Slider' && (
  <input
    className="horizontal-slider"
    type="range"
    min={widget.min ?? 0}
    max={widget.max ?? 100}
    value={widgetValues[widget.id] ?? (widget.min ?? 0)}
    onChange={e => setWidgetValues(prev => ({
      ...prev,
      [widget.id]: Number(e.target.value)
    }))}
    onPointerDown={e => e.stopPropagation()}
    onTouchStart={e => e.stopPropagation()}
  />
)}
           
            {widget.type === 'LED Indicator' && (
              <span style={{color: '#caff32'}}>● LED</span>
            )}

{widget.type === 'Button' && (
  <button
    className="original-button"
    onPointerDown={e => {
      e.stopPropagation()
      setWidgetValues(prev => ({ ...prev, [widget.id]: true }))
    }}
    onPointerUp={() => setWidgetValues(prev => ({
      ...prev, [widget.id]: false
    }))}
    onPointerCancel={() => setWidgetValues(prev => ({
      ...prev, [widget.id]: false
    }))}
    onPointerLeave={() => setWidgetValues(prev => ({
      ...prev, [widget.id]: false
    }))}
  >
    {widgetValues[widget.id] ? 'PRESSED' : 'PRESS'}
  </button>
)}
            {widget.type === 'Value Display' && <h2>--</h2>}
            {widget.type === 'Temperature' && <h2>-- °C</h2>}
            {widget.type === 'Gauge' && <h2>0%</h2>}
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
  {widget.type === 'Chart' && (
  <svg viewBox="0 0 200 100" width="100%" height="90">
    <polyline
      points="0,75 30,55 60,65 90,25 120,45 150,15 180,35 200,10"
      fill="none"
      stroke="#caff32"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray="300"
      className="chart-line"
    />
  </svg>
)}         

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
            {widget.type === 'RGB Light' && <input type="color" />}
{widget.type === 'Vertical Slider' && (
  <input
    className="vertical-slider"
    type="range"
    min="0"
    max="100"
    defaultValue="50"
    onPointerDown={e => e.stopPropagation()}
    onTouchStart={e => e.stopPropagation()}
  />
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
        ))}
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
