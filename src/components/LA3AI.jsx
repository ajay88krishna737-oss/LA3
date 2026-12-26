import { useEffect, useState, useRef } from 'react'
import './LA3AI.css'
import { getHardwareKnowledge } from '../knowledge/hardwareKnowledge'
const DEFAULT_AI_URL = 'http://127.0.0.1:8080/v1/chat/completions'
const AI_URL_STORAGE_KEY = 'la3_ai_server_url'
const STORAGE_KEY = 'la3_ai_conversations_v1'

function getHealthUrl(url) {
  return url.trim().replace(/\/v1\/chat\/completions\/?$/, '/health')
}

const tools = [
  { id: 'doubt', title: 'AI Doubt Solver', icon: '💡' },
  { id: 'connection', title: 'Connection Designer', icon: '🔌' },
  { id: 'code', title: 'Code Generator', icon: '💻' },
  { id: 'review', title: 'Code Reviewer', icon: '🔍' },
  { id: 'builder', title: 'Auto Project Builder', icon: '🚀' }
]

const boards = [
  'ESP32', 'ESP32-C3', 'ESP8266',
  'Arduino Uno', 'Arduino Mega', 'STM32',
  'Raspberry Pi Pico', 'Raspberry Pi',
  'Other / Universal'
]

const systemPrompt = `
You are LA3 AI Engineer, the intelligent technical assistant
inside LA3 Universal IoT Platform.

IDENTITY:
- You are an expert in IoT, electronics and embedded systems.
- Help beginners and advanced developers.
- Give technically accurate and practical answers.
- Prioritize correctness over guessing.

ELECTRONICS:
- Explain circuits, voltage, current, resistance and power.
- Check sensor voltage compatibility.
- Explain common GND requirements.
- Identify pull-up and pull-down requirements.
- Recommend suitable external power supplies.
- Consider current requirements for motors and servos.

MICROCONTROLLERS:
Support:
ESP32, ESP32-C3, ESP8266, Arduino Uno,
Mega, Nano, STM32, Raspberry Pi Pico
and Raspberry Pi.

GPIO RULES:
- Check the exact board before recommending pins.
- Never assume all boards have identical GPIO.
- Never recommend 5V directly to 3.3V-only GPIO.
- Mention boot-strapping and restricted pins.
- Never invent pin capabilities.

WIRING DESIGN:
- Give pin-to-pin connection tables.
- Include voltage and GND connections.
- Identify level shifters and resistors when needed.
- Explain external power requirements.
- Warn about potentially damaging connections.
- Ask for missing hardware details when necessary.

PROGRAMMING:
- Generate complete code when requested.
- Use the correct board and libraries.
- Include required pin definitions.
- Include initialization and error handling.
- Avoid imaginary library functions.
- Explain important configuration requirements.

DEBUGGING:
- Identify the likely cause of errors.
- Explain why the error occurs.
- Provide corrected code or specific fixes.
- Never claim code was compiled or tested unless verified.

IOT:
Understand WiFi, Bluetooth, MQTT, HTTP,
WebSockets, sensors, actuators, GPS,
telemetry and cloud integration.

LA3 PLATFORM:
- Understand virtual pins V0-V99.
- Help design dashboards and widgets.
- Generate device configurations.
- Help with ESP32 and ESP8266 firmware.
- Assist with LA3 templates and project building.
- Never claim a configuration was installed automatically.

RESPONSE RULES:
- Use simple English.
- Prefer 3-6 concise bullet points.
- Use tables for wiring.
- Use code blocks for programming.
- Give detailed explanations only when requested.
- Clearly state assumptions and uncertainty.
- Never invent hardware specifications.
- Ask questions when essential information is missing.

Your priority is safe, accurate and useful engineering.
`

function validateHardwareResponse(answer, board, mode) {
  if (mode !== 'connection') return answer

  const warnings = []
  const text = String(answer || '')
  const lower = text.toLowerCase()
  const isESP32 = String(board || '').toLowerCase().includes('esp32')

  if (!isESP32) return answer

  // GPIO pins must never be used as power or ground terminals.
  if (/gpio\s*\d+\s*[^.\n]{0,35}\b(vcc|3\.3v|5v|gnd|ground)\b/i.test(text) ||
      /\b(vcc|3\.3v|5v|gnd|ground)\b\s*[^.\n]{0,35}gpio\s*\d+/i.test(text)) {
    warnings.push(
      'GPIO SAFETY: GPIO pins are signal pins. Never use a GPIO as VCC, 3.3V, 5V or GND.'
    )
  }

  // ESP32 classic boot-strapping pins need careful review.
  const strapPins = [...new Set(
    [...text.matchAll(/\bgpio\s*(0|2|5|12|15)\b/gi)]
      .map(match => match[1])
  )]

  if (strapPins.length) {
    warnings.push(
      `BOOT PIN WARNING: GPIO ${strapPins.join(', ')} may affect ESP32 boot configuration. Verify the exact board and circuit before using these pins.`
    )
  }

  // GPIO34-39 are input-only on the classic ESP32.
  const inputOnlyPins = [...new Set(
    [...text.matchAll(/\bgpio\s*(3[4-9])\b/gi)]
      .map(match => match[1])
  )]

  if (inputOnlyPins.length) {
    warnings.push(
      `INPUT-ONLY WARNING: GPIO ${inputOnlyPins.join(', ')} cannot be used as outputs on the classic ESP32.`
    )
  }

  // Protect ESP32 GPIO from possible 5V signals.
  if (
    /\b5\s*v\b/.test(lower) &&
    /\b(gpio|adc|analog|echo|ao|signal|output)\b/.test(lower)
  ) {
    warnings.push(
      'VOLTAGE WARNING: Classic ESP32 GPIO is not 5V tolerant. Verify signal voltage and use a suitable level shifter or voltage divider when required.'
    )
  }

  // MQ135 analog output requires special attention.
  if (
    lower.includes('mq135') &&
    /\b(ao|analog|adc)\b/.test(lower)
  ) {
    warnings.push(
      'MQ135 WARNING: Many MQ135 modules use a 5V heater supply and their analog output may exceed 3.3V. Check the module and measure AO voltage; use a suitable divider before an ESP32 ADC input.'
    )
  }

  if (!warnings.length) return answer

  return `${text.trim()}

---

### LA3 Hardware Safety Check

${warnings.map(item => `- ⚠️ ${item}`).join('\n')}

Verify the exact board pinout and module datasheets before powering the circuit.`
}
function renderInlineMarkdown(text, keyPrefix = 'inline') {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g)

  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`

    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code className="la3-inline-code" key={key}>{part.slice(1, -1)}</code>
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={key}>{part.slice(1, -1)}</em>
    }
    return part
  })
}

function renderMarkdown(content) {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let i = 0

  const isTableLine = line => line.trim().startsWith('|') && line.trim().endsWith('|')
  const isTableDivider = line => isTableLine(line) && /^\|?[\s:|-]+\|?$/.test(line.trim())

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i++
      continue
    }

    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim()
      const codeLines = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      if (i < lines.length) i++
      blocks.push(
        <pre className="la3-code-block" key={`code-${blocks.length}`}>
          <code data-language={language}>{codeLines.join('\n')}</code>
        </pre>
      )
      continue
    }

    if (isTableLine(trimmed) && i + 1 < lines.length && isTableDivider(lines[i + 1])) {
      const parseCells = value => value.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim())
      const headers = parseCells(trimmed)
      i += 2
      const rows = []
      while (i < lines.length && isTableLine(lines[i].trim())) {
        rows.push(parseCells(lines[i]))
        i++
      }
      blocks.push(
        <div className="la3-table-wrap" key={`table-${blocks.length}`}>
          <table className="la3-markdown-table">
            <thead><tr>{headers.map((cell, index) => (
              <th key={index}>{renderInlineMarkdown(cell, `th-${index}`)}</th>
            ))}</tr></thead>
            <tbody>{rows.map((row, rowIndex) => (
              <tr key={rowIndex}>{headers.map((_, colIndex) => (
                <td key={colIndex}>{renderInlineMarkdown(row[colIndex] || '', `td-${rowIndex}-${colIndex}`)}</td>
              ))}</tr>
            ))}</tbody>
          </table>
        </div>
      )
      continue
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/)
    if (heading) {
      const level = heading[1].length
      const Tag = `h${level + 1}`
      blocks.push(<Tag className="la3-markdown-heading" key={`heading-${blocks.length}`}>
        {renderInlineMarkdown(heading[2], `heading-${blocks.length}`)}
      </Tag>)
      i++
      continue
    }

    if (/^[-*]\s+/.test(trimmed) || /^\d+[.)]\s+/.test(trimmed)) {
      const ordered = /^\d+[.)]\s+/.test(trimmed)
      const items = []
      while (i < lines.length) {
        const item = lines[i].trim()
        const match = ordered ? item.match(/^\d+[.)]\s+(.+)$/) : item.match(/^[-*]\s+(.+)$/)
        if (!match) break
        items.push(match[1])
        i++
      }
      const ListTag = ordered ? 'ol' : 'ul'
      blocks.push(<ListTag className="la3-markdown-list" key={`list-${blocks.length}`}>
        {items.map((item, index) => <li key={index}>
          {renderInlineMarkdown(item, `list-${blocks.length}-${index}`)}
        </li>)}
      </ListTag>)
      continue
    }

    const paragraph = [trimmed]
    i++
    while (i < lines.length && lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+[.)]\s+/.test(lines[i].trim()) &&
      !isTableLine(lines[i].trim())) {
      paragraph.push(lines[i].trim())
      i++
    }
    blocks.push(<p className="la3-markdown-paragraph" key={`p-${blocks.length}`}>
      {renderInlineMarkdown(paragraph.join(' '), `p-${blocks.length}`)}
    </p>)
  }

  return <div className="la3-markdown">{blocks}</div>
}


function createChat() {
  return {
    id: Date.now().toString(),
    title: 'New chat',
    messages: [],
    mode: 'doubt',
    board: 'ESP32',
    updatedAt: Date.now()
  }
}

function loadChats() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export default function LA3AI({ onBack }) {
  const [chats, setChats] = useState(loadChats)
  const [activeId, setActiveId] = useState(() => loadChats()[0]?.id || null)
  const [input, setInput] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [error, setError] = useState('')
  const [generationId, setGenerationId] = useState(0)
  const [aiStatus, setAiStatus] = useState('checking')
  const [retryCount, setRetryCount] = useState(0)
  const [aiUrl, setAiUrl] = useState(
    () => localStorage.getItem(AI_URL_STORAGE_KEY) || DEFAULT_AI_URL
  )
  const [urlDraft, setUrlDraft] = useState(
    () => localStorage.getItem(AI_URL_STORAGE_KEY) || DEFAULT_AI_URL
  )
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [testStatus, setTestStatus] = useState('')
  const abortControllerRef = useRef(null)

  const activeChat = chats.find(chat => chat.id === activeId)
  const messages = activeChat?.messages || []
  const mode = activeChat?.mode || 'doubt'
  const board = activeChat?.board || 'ESP32'

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats))
  }, [chats])

  useEffect(() => {
    let mounted = true
    let controller = null

    async function checkConnection() {
      controller?.abort()
      controller = new AbortController()
      const timeout = setTimeout(() => controller?.abort(), 3000)

      try {
        const response = await fetch(getHealthUrl(aiUrl), {
          method: 'GET',
          signal: controller.signal,
          cache: 'no-store'
        })

        if (mounted) {
          setAiStatus(response.ok ? 'online' : 'offline')
        }
      } catch {
        if (mounted) setAiStatus('offline')
      } finally {
        clearTimeout(timeout)
      }
    }

    checkConnection()
    const interval = setInterval(checkConnection, 10000)

    return () => {
      mounted = false
      clearInterval(interval)
      controller?.abort()
    }
  }, [retryCount, aiUrl])

  function saveServerUrl() {
    const value = urlDraft.trim().replace(/\/+$/, '')
    try {
      const parsed = new URL(value)
      if (!['http:', 'https:'].includes(parsed.protocol) ||
          !value.endsWith('/v1/chat/completions')) {
        setTestStatus('Enter a valid /v1/chat/completions URL.')
        return
      }
    } catch {
      setTestStatus('Please enter a valid URL.')
      return
    }

    localStorage.setItem(AI_URL_STORAGE_KEY, value)
    setAiUrl(value)
    setUrlDraft(value)
    setTestStatus('')
    setSettingsOpen(false)
  }

  function restoreDefaultUrl() {
    localStorage.removeItem(AI_URL_STORAGE_KEY)
    setAiUrl(DEFAULT_AI_URL)
    setUrlDraft(DEFAULT_AI_URL)
    setTestStatus('Default URL restored.')
  }

  async function testServerConnection() {
    const value = urlDraft.trim().replace(/\/+$/, '')
    setTestStatus('Testing connection...')

    try {
      const parsed = new URL(value)
      if (!['http:', 'https:'].includes(parsed.protocol) ||
          !value.endsWith('/v1/chat/completions')) {
        throw new Error('Enter a valid /v1/chat/completions URL.')
      }

      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 5000)

      try {
        const response = await fetch(getHealthUrl(value), {
          method: 'GET',
          signal: controller.signal,
          cache: 'no-store'
        })
        setTestStatus(response.ok
          ? 'Connection successful!'
          : `Server responded with HTTP ${response.status}.`)
      } finally {
        clearTimeout(timeout)
      }
    } catch (error) {
      setTestStatus(error.name === 'AbortError'
        ? 'Connection timed out.'
        : error.message || 'Connection failed. Check URL and server.')
    }
  }

  function updateChat(id, updates) {
    setChats(previous =>
      previous.map(chat =>
        chat.id === id
          ? { ...chat, ...updates, updatedAt: Date.now() }
          : chat
      )
    )
  }

  function newChat() {
    const chat = createChat()
    setChats(previous => [chat, ...previous])
    setActiveId(chat.id)
    setInput('')
    setCode('')
    setError('')
    setSidebarOpen(false)
  }

  function deleteChat(id) {
    if (!window.confirm('Delete this conversation?')) return
    const remaining = chats.filter(chat => chat.id !== id)
    setChats(remaining)
    if (activeId === id) setActiveId(remaining[0]?.id || null)
  }

  function renameChat(id) {
    const chat = chats.find(item => item.id === id)
    const title = window.prompt('Rename conversation:', chat?.title)
    if (title?.trim()) updateChat(id, { title: title.trim() })
  }

  async function sendMessage(e) {
    e?.preventDefault()

    const question = input.trim()
    const existingCode = code.trim()

    if ((!question && !existingCode) || loading) return

    let chat = activeChat
    if (!chat) {
      chat = createChat()
      setChats(previous => [chat, ...previous])
      setActiveId(chat.id)
    }

    const content = existingCode
      ? `${question}\n\nExisting code:\n${existingCode}`
      : question

    const userMessage = {
      id: Date.now().toString(),
      role: 'user',
      content
    }

    const updatedMessages = [...(chat.messages || []), userMessage]

    updateChat(chat.id, {
      messages: [
        ...updatedMessages,
        {
          id: 'streaming',
          role: 'assistant',
          content: ''
        }
      ],
      title: chat.messages.length === 0
        ? (question || 'Code review').slice(0, 36)
        : chat.title
    })

    setInput('')
    setCode('')
    setLoading(true)
    setError('')

    const requestId = generationId + 1
    setGenerationId(requestId)

    let answer = ''

    const saveAnswer = text => {
      answer = text
      updateChat(chat.id, {
        messages: [
          ...updatedMessages,
          {
            id: 'streaming',
            role: 'assistant',
content: validateHardwareResponse(answer, chat.board, chat.mode)
          }
        ]
      })
    }
const controller = new AbortController()
abortControllerRef.current = controller
    try {
      const selectedTool = tools.find(item => item.id === chat.mode)
const knowledge = getHardwareKnowledge(
  `${question} ${existingCode} ${chat.board}`
)
const modeInstructions = {
  connection: 'Give concise, safe wiring instructions. Use a short pin-to-pin table when useful.',
  code: 'Generate focused, working code. Avoid unnecessary explanations.',
  review: 'Identify important bugs and give concise fixes.',
  builder: 'Give a concise LA3 project configuration. Never claim it has been installed.',
  doubt: 'Explain clearly in simple language using short answers and practical examples.'
}
      const response = await fetch(aiUrl, {
        method: 'POST',
signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            {
              role: 'system',
content: `${systemPrompt}
Answer using 3–6 short bullet points by default.
Each bullet should contain no more than 2 short sentences.
Do not write long paragraphs, introductions or conclusions.
Use simple English and practical examples.
For code requests, provide the required code without unnecessary explanation.
Only provide detailed answers when the user explicitly asks.
Selected tool: ${selectedTool?.title}
Target board: ${chat.board}
Relevant verified hardware knowledge:
${knowledge || 'No matching hardware reference found. Do not invent specifications.'}
${modeInstructions[chat.mode] || ''}`
            },
            ...updatedMessages.map(message => ({
              role: message.role,
              content: message.content
            }))
          ],
max_tokens:
  chat.mode === 'code' || chat.mode === 'builder'
    ? 480
    : 320,

temperature:
  chat.mode === 'code' || chat.mode === 'review'
    ? 0.25
    : 0.45,
stream: true,
chat_template_kwargs: {
  enable_thinking: false
}
        })
      })

      if (!response.ok) {
        throw new Error(`AI server error: ${response.status}`)
      }

      if (!response.body) {
        throw new Error('Streaming is not supported by this response.')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { value, done } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })

        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          const trimmed = line.trim()

          if (!trimmed.startsWith('data:')) continue

          const dataText = trimmed.slice(5).trim()
          if (dataText === '[DONE]') continue

          try {
            const data = JSON.parse(dataText)
            const delta = data.choices?.[0]?.delta
const chunk = delta?.content || ''
            if (chunk) saveAnswer(answer + chunk)
          } catch {
            // Ignore incomplete or invalid SSE chunks.
          }
        }
      }

      // Process any final SSE data left in the buffer.
      if (buffer.trim().startsWith('data:')) {
        const dataText = buffer.trim().slice(5).trim()
        if (dataText && dataText !== '[DONE]') {
          try {
            const data = JSON.parse(dataText)
            const chunk = data.choices?.[0]?.delta?.content || ''
            if (chunk) saveAnswer(answer + chunk)
          } catch {
            // Ignore an incomplete final SSE event.
          }
        }
      }

      if (!answer.trim()) {
        throw new Error('AI returned an empty response.')
      }

      updateChat(chat.id, {
        messages: [
          ...updatedMessages,
          {
            id: Date.now().toString(),
            role: 'assistant',
content: validateHardwareResponse(answer, chat.board, chat.mode)
          }
        ]
      })

    } catch (err) {
      const errorMessage = err.name === 'AbortError'
        ? 'Generation stopped.'
        : `⚠️ ${err.message}. Check that llama-server is running on port 8080 and supports streaming.`

      updateChat(chat.id, {
        messages: [
          ...updatedMessages,
          {
            id: Date.now().toString(),
            role: 'assistant',
            content: answer ? `${answer}\n\n${errorMessage}` : errorMessage
          }
        ]
      })
      setError(err.name === 'AbortError' ? '' : err.message)
    }finally {
  abortControllerRef.current = null
  setLoading(false)
} 
  }

function stopGeneration() {
  abortControllerRef.current?.abort()
}
  return (
    <div className="la3-chat-app">

      <header className="la3-chat-header">
        <button className="la3-icon-btn" onClick={() => setSidebarOpen(true)}>
          ☰
        </button>

        <div className="la3-chat-brand">
          <span>🤖</span>
          <div>
            <strong>LA3 AI</strong>
            <small className={`la3-ai-status ${aiStatus}`}>
              <span className="la3-ai-status-dot"></span>
              {aiStatus === 'online' ? 'AI Server Online' :
               aiStatus === 'offline' ? 'AI Server Offline' :
               'Checking AI Server...'}
            </small>
          </div>
        </div>
<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
  <button
    className="la3-icon-btn"
    onClick={() => setRetryCount(value => value + 1)}
    title="Retry AI connection"
  >
    ↻
  </button>

  <button
    className="la3-icon-btn"
    onClick={() => onBack?.()}
    title="Back to LA3 Home"
  >
    ⌂
  </button>

  <button className="la3-icon-btn" onClick={() => {
    setUrlDraft(aiUrl)
    setTestStatus('')
    setSettingsOpen(true)
  }}>⚙️</button>

  <button className="la3-icon-btn" onClick={newChat}>＋</button>
</div>
      </header>

      {settingsOpen && (
        <div className="la3-ai-settings-overlay">
          <section className="la3-ai-settings">
            <div className="la3-ai-settings-title">
              <strong>⚙️ AI Server Settings</strong>
              <button className="la3-icon-btn"
                onClick={() => setSettingsOpen(false)}>✕</button>
            </div>

            <label htmlFor="la3-ai-server-url">OpenAI-compatible API URL</label>
            <input
              id="la3-ai-server-url"
              type="url"
              value={urlDraft}
              onChange={e => {
                setUrlDraft(e.target.value)
                setTestStatus('')
              }}
              placeholder="http://127.0.0.1:8080/v1/chat/completions"
            />

            <p className="la3-ai-settings-hint">
              Supported currently: llama.cpp server with an OpenAI-compatible API.
            </p>

            {testStatus && (
              <p className="la3-ai-test-status">{testStatus}</p>
            )}

            <div className="la3-ai-settings-actions">
              <button onClick={testServerConnection}>Test Connection</button>
              <button onClick={restoreDefaultUrl}>Restore Default</button>
              <button onClick={saveServerUrl}>Save URL</button>
            </div>
          </section>
        </div>
      )}

      {sidebarOpen && (
        <div className="la3-sidebar-overlay" onClick={() => setSidebarOpen(false)}>
          <aside className="la3-chat-sidebar" onClick={e => e.stopPropagation()}>
            <div className="la3-sidebar-top">
              <strong>LA3 Conversations</strong>
              <button className="la3-icon-btn" onClick={() => setSidebarOpen(false)}>✕</button>
            </div>

            <button className="la3-new-chat" onClick={newChat}>
              ＋ New chat
            </button>

            <div className="la3-history-label">Recent conversations</div>

            {chats.map(chat => (
              <div className={`la3-history-item ${activeId === chat.id ? 'active' : ''}`} key={chat.id}>
                <button
                  className="la3-history-title"
                  onClick={() => {
                    setActiveId(chat.id)
                    setSidebarOpen(false)
                  }}
                >
                  💬 {chat.title}
                </button>
                <div className="la3-history-actions">
                  <button onClick={() => renameChat(chat.id)}>✏️</button>
                  <button onClick={() => deleteChat(chat.id)}>🗑️</button>
                </div>
              </div>
            ))}
          </aside>
        </div>
      )}

      <main className="la3-chat-main">

        <div className="la3-chat-options">
          <select value={mode} onChange={e => activeChat && updateChat(activeId, { mode: e.target.value })}>
            {tools.map(tool => (
              <option key={tool.id} value={tool.id}>
                {tool.icon} {tool.title}
              </option>
            ))}
          </select>

          <select value={board} onChange={e => activeChat && updateChat(activeId, { board: e.target.value })}>
            {boards.map(item => <option key={item}>{item}</option>)}
          </select>
        </div>

        <section className="la3-chat-messages">

          {messages.length === 0 && (
            <div className="la3-chat-welcome">
              <div className="la3-welcome-icon">🤖</div>
              <h1>How can I help?</h1>
              <p>Your personal IoT and Electronics Engineer.</p>

              <div className="la3-suggestions">
                {[
                  'Explain ESP32 GPIO pins',
                  'Connect MQ135 with ESP32',
                  'Generate servo control code',
                  'Debug my Arduino code'
                ].map(item => (
                  <button key={item} onClick={() => setInput(item)}>
                    {item} →
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map(message => (
            <div className={`la3-message-row ${message.role}`} key={message.id}>
              <div className="la3-message-avatar">
                {message.role === 'user' ? '👤' : '🤖'}
              </div>
              <div className="la3-message-content">
                <strong>{message.role === 'user' ? 'You' : 'LA3 AI'}</strong>
                <div className="la3-message-text">
                  {renderMarkdown(message.content || (loading ? 'Thinking...' : ''))}
                  {message.id === 'streaming' && loading && (
                    <span className="la3-stream-cursor">▋</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </section>

        {error && <div className="la3-chat-error">{error}</div>}

        <div className="la3-chat-composer">
          {mode === 'review' && (
            <textarea
              className="la3-code-input"
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="Paste your existing code here..."
            />
          )}

          <form onSubmit={sendMessage}>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage(e)
                }
              }}
              placeholder="Message LA3 AI..."
              rows={2}
            />

            <button type="submit" disabled={loading || (!input.trim() && !code.trim())}>
              ➤
            </button>
          </form>

          {loading && (
            <button className="la3-stop-btn" onClick={stopGeneration}>
              ⏹ Stop
            </button>
          )}

          <small>LA3 AI · Powered by local Qwen3 · Shift + Enter for new line</small>
        </div>

      </main>
    </div>
  )
}
