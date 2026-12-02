import { useState } from 'react'
import './App.css'

export default function App() {
  const [devices, setDevices] = useState([
    { id: 1, name: 'My First Device', board: 'ESP32', connection: 'Wi-Fi', status: 'Offline' }
  ])

  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [board, setBoard] = useState('ESP32')
  const [connection, setConnection] = useState('Wi-Fi')
  const [widgets, setWidgets] = useState([])
  const [selectedWidget, setSelectedWidget] = useState('Switch')
  const [draggedWidget, setDraggedWidget] = useState(null)
function addDevice() {
  const deviceName = name.trim()

  if (deviceName === '') {
    alert('Please enter a device name')
    return
  }

  setDevices(prev => [
    ...prev,
    {
      id: Date.now() + Math.random(),
      name: deviceName,
      board: board,
      connection: connection,
      status: 'Offline'
    }
  ])

  setName('')
  setBoard('ESP32')
  setConnection('Wi-Fi')
  setShowForm(false)

  alert('Device added successfully!')
}

function deleteDevice(id) {
  setDevices(prev => prev.filter(device => device.id !== id))
}
function addWidget() {
  setWidgets(prev => [
    ...prev,
    {
      id: Date.now() + Math.random(),
      type: selectedWidget,
      name: selectedWidget
    }
  ])
}
function deleteWidget(id) {
  setWidgets(prev => prev.filter(w => w.id !== id))
}

function duplicateWidget(widget) {
  setWidgets(prev => [
    ...prev,
    { ...widget, id: Date.now() + Math.random(), name: widget.name + ' Copy' }
  ])
}

function moveWidget(id, direction) {
  setWidgets(prev => {
    const items = [...prev]
    const index = items.findIndex(w => w.id === id)
    const next = index + direction

    if (next < 0 || next >= items.length) return prev

    ;[items[index], items[next]] = [items[next], items[index]]
    return items
  })
}
function editDevice(device) {
  const newName = prompt('Enter new device name:', device.name)

 if (newName === null || newName.trim() === '') return

  setDevices(prev =>
    prev.map(d =>
      d.id === device.id ? { ...d, name: newName.trim() } : d
    )
  )
}
  return (
    <div className="app">
      <header className="topbar">
        <h1>LA3 <span>v2.0</span></h1>
        <p>Universal IoT Platform</p>
      </header>

      <section className="welcome">
        <h2>Welcome to LA3</h2>
        <p>Your universal IoT workspace</p>
      </section>

      <section className="stats">
        <div className="stat-card">
          <p>Devices</p>
          <h2>{devices.length}</h2>
        </div>
        <div className="stat-card">
          <p>Online</p>
          <h2>{devices.filter(d => d.status === 'Online').length}</h2>
        </div>
        <div className="stat-card">
          <p>Widgets</p>
          <h2>03</h2>
        </div>
      </section>

      <section className="device-card">
        <h2>Device Manager</h2>
        <p>Manage your IoT boards</p>

        <button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ Add Device'}
        </button>

        {showForm && (
          <div className="device-form">
            <h3>New Device</h3>

            <input
              placeholder="Device name"
              value={name}
              onChange={e => setName(e.target.value)}
            />

            <p>Board</p>
            <select value={board} onChange={e => setBoard(e.target.value)}>
              <option>ESP32</option>
              <option>ESP32-C3</option>
              <option>ESP8266</option>
              <option>Arduino Uno</option>
              <option>Arduino Mega</option>
              <option>Arduino Nano</option>
              <option>STM32</option>
              <option>Raspberry Pi Pico</option>
              <option>Raspberry Pi</option>
            </select>

            <p>Connection</p>
            <select value={connection} onChange={e => setConnection(e.target.value)}>
              <option>Wi-Fi</option>
              <option>Bluetooth LE</option>
              <option>MQTT</option>
              <option>USB Serial</option>
              <option>Ethernet</option>
            </select>

            <button onClick={addDevice}>Save Device</button>
          </div>
        )}
      </section>

      <section className="device-list">
        <h2>My Devices</h2>

        {devices.map(device => (
          <div className="widget-card" key={device.id}>
            <h3>{device.name}</h3>
            <p>Board: {device.board}</p>
            <p>Connection: {device.connection}</p>
            <p>Status: {device.status}</p>
            <button onClick={() => deleteDevice(device.id)}>Delete Device</button>
          </div>
        ))}
      </section>
<section className="device-card">
  <h2>Widget Library</h2>
  <p>Choose a widget to add to your dashboard</p>

  <select
    value={selectedWidget}
    onChange={e => setSelectedWidget(e.target.value)}
  >
    <option>Switch</option>
    <option>Horizontal Slider</option>
    <option>Vertical Slider</option>
    <option>Joystick</option>
    <option>RGB Light</option>
    <option>Value Display</option>
    <option>Gauge</option>
    <option>LED Indicator</option>
    <option>Alert Buzzer</option>
    <option>Button</option>
    <option>Drawing Pad</option>
    <option>Chart</option>
  </select>

  <button onClick={addWidget}>+ Add Widget</button>

  <h2>My Dashboard</h2>
<div className="dashboard-canvas">
{widgets.map(widget => (
<div
  className="widget-card"
  key={widget.id}
  draggable="true"
  onDragStart={() => setDraggedWidget(widget.id)}
  onDragOver={e => e.preventDefault()}
  onDrop={() => {
    if (draggedWidget === null || draggedWidget === widget.id) return
    setWidgets(prev => {
      const items = [...prev]
      const from = items.findIndex(w => w.id === draggedWidget)
      const to = items.findIndex(w => w.id === widget.id)
      const [moved] = items.splice(from, 1)
      items.splice(to, 0, moved)
      return items
    })
    setDraggedWidget(null)
  }}
>
    <h3>{widget.name}</h3>
    <p>Type: {widget.type}</p>

    <button onClick={() => moveWidget(widget.id, -1)}>
      ↑ Move Up
    </button>

    <button onClick={() => moveWidget(widget.id, 1)}>
      ↓ Move Down
    </button>

    <button onClick={() => duplicateWidget(widget)}>
      Duplicate
    </button>

    <button onClick={() => deleteWidget(widget.id)}>
      Delete
    </button>
  </div>
))}
</div>
</section>
      <footer>LA3 v2.0 · Universal IoT Platform</footer>
    </div>
  )
}





