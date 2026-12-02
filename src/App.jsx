
import { useState } from 'react'
import { BleClient } from '@capacitor-community/bluetooth-le'
import './App.css'
const widgetTypes = [
  'Switch', 'Horizontal Slider', 'Vertical Slider',
  'Gauge', 'Chart', 'LED Indicator',
  'Joystick', 'RGB Light', 'Value Display',
  'Button', 'Temperature', 'Alert Buzzer'
]

export default function App() {
  const [widgets, setWidgets] = useState([])
  const [dragging, setDragging] = useState(null)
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
  const [bluetoothName, setBluetoothName] = useState('')
  const [bluetoothDevices, setBluetoothDevices] = useState([])
  const [bluetoothStatus, setBluetoothStatus] = useState('Not scanning')

function addDevice() {
  if (!deviceName.trim()) {
    alert('Enter device name')
    return
  }

  setDevices(prev => [
    ...prev,
    {
      id: Date.now(),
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
function addWidget(type) {
    setWidgets(prev => [
      ...prev,
{
  id: Date.now() + Math.random(),
  type,
  x: 20,
  y: 20
}
    ])
    setShowLibrary(false)
  }

  function deleteWidget(id) {
    setWidgets(prev => prev.filter(w => w.id !== id))
  }
function startResize(e, widget) {
  e.stopPropagation()
  e.preventDefault()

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
  return (
    <div className="app">
      <header className="topbar">
        <h2>LA3 <span>v2.0</span></h2>
        <button onClick={() => setShowConnection(!showConnection)}>
          ⚡ Connect Device
        </button>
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
      <input
        placeholder="MQTT Server Address"
        value={mqttServer}
        onChange={e => setMqttServer(e.target.value)}
      />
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
onPointerUp={() => {
  setDragging(null)
  setResizing(null)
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
  onPointerDown={e => startDrag(e, widget)}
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
            <h3>{widget.type}</h3>

            {widget.type === 'Switch' && (
              <label>
                <input type="checkbox" /> ON / OFF
              </label>
            )}

            {widget.type.includes('Slider') && (
              <input type="range" min="0" max="100" />
            )}

            {widget.type === 'LED Indicator' && (
              <span style={{color: '#caff32'}}>● LED</span>
            )}

            {widget.type === 'Button' && (
              <button onClick={() => alert('Button pressed')}>PRESS</button>
            )}

            {widget.type === 'Value Display' && <h2>--</h2>}
            {widget.type === 'Temperature' && <h2>-- °C</h2>}
            {widget.type === 'Gauge' && <h2>0%</h2>}
            {widget.type === 'Chart' && <p>Chart data will appear here</p>}
            {widget.type === 'Joystick' && <p>Joystick control</p>}
            {widget.type === 'RGB Light' && <input type="color" />}
            {widget.type === 'Vertical Slider' && <input type="range" />}
            {widget.type === 'Alert Buzzer' && <button>Activate</button>}
<div
  className="resize-handle"
  onPointerDown={e => startResize(e, widget)}
  title="Resize widget"
>
  ↘
</div>
            <button onClick={() => deleteWidget(widget.id)}>Delete</button>
          </div>
        ))}
      </main>

      <button className="add-widget-button"
        onClick={() => setShowLibrary(!showLibrary)}>
        +
      </button>

      {showLibrary && (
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
