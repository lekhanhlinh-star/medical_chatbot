import { useEffect, useRef, useState } from 'react'
import { LogOut, RotateCcw, Download, Send } from 'lucide-react'
import { patientAgents } from '../config/patientAgents'
import ChatBox from './ChatBox'
import './ChatPage.css'
import './PatientChatPage.css'

const STATES = { disconnected: '尚未連線', connecting: '連線中…', connected: '已連線', fail: '連線失敗', closed: '連線已結束' }

export default function PatientChatPage({ onReset, onLogout }) {
  const agent = patientAgents.find(a => a.key === localStorage.getItem('selectedSpecialty')) || patientAgents.find(a => a.key === 'gdm')
  const [state, setState] = useState('disconnected')
  const [error, setError] = useState('')
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [idle, setIdle] = useState('')
  const [muted, setMuted] = useState(false)
  const videoRef = useRef(null)
  const managerRef = useRef(null)
  const mounted = useRef(true)
  const connecting = useRef(false)
  const sending = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      const manager = managerRef.current
      managerRef.current = null
      manager?.disconnect().catch(() => {})
    }
  }, [])

  async function connect() {
    if (connecting.current || state === 'connected') return
    if (!agent?.id || !agent?.clientKey) { setError('此病患尚未完成設定，請聯絡管理員。'); return }
    connecting.current = true
    setError('')
    setState('connecting')
    setMessages([])
    try {
      await managerRef.current?.disconnect().catch(() => {})
      const { createAgentManager } = await import('@d-id/client-sdk')
      const manager = await createAgentManager(agent.id, {
        auth: { type: 'key', clientKey: agent.clientKey },
        streamOptions: { compatibilityMode: 'auto', streamWarmup: true },
        callbacks: {
          onSrcObjectReady(stream) {
            if (mounted.current && videoRef.current) {
              videoRef.current.srcObject = stream
              videoRef.current.play().catch(() => {})
            }
          },
          onConnectionStateChange(next) {
            if (!mounted.current) return
            setState(next)
            if (['disconnected', 'closed', 'fail'].includes(next)) { setBusy(false); sending.current = false; setPlaying(false) }
          },
          onVideoStateChange(next) { if (mounted.current) setPlaying(next === 'START') },
          onNewMessage(items, type) {
            if (!mounted.current) return
            setMessages(items.filter(m => ['user', 'assistant'].includes(m.role) && m.content).map(m => ({ role: m.role === 'user' ? 'user' : 'bot', text: m.content })))
            if (type === 'answer') { setBusy(false); sending.current = false }
          },
          onError() {
            if (!mounted.current) return
            setError('連線或回應發生問題，請重試。')
            setBusy(false)
            sending.current = false
          }
        }
      })
      if (!mounted.current) { await manager.disconnect().catch(() => {}); return }
      managerRef.current = manager
      setIdle(manager.agent?.presenter?.idle_video || '')
      await manager.connect()
      if (!mounted.current) { await manager.disconnect().catch(() => {}); return }
    } catch (err) {
      if (import.meta.env.DEV) console.warn('D-ID connection:', err?.message, err?.status);
      if (mounted.current) { setState('fail'); setError('無法連接病患，請稍後重試或聯絡管理員。') }
      await managerRef.current?.disconnect().catch(() => {})
      managerRef.current = null
    } finally {
      connecting.current = false
    }
  }

  async function send(event) {
    event.preventDefault()
    const input = text.trim()
    if (!input || sending.current || state !== 'connected' || !managerRef.current) return
    sending.current = true
    setBusy(true)
    setError('')
    setText('')
    try {
      await managerRef.current.chat(input)
    } catch {
      if (mounted.current) { setText(input); setError('訊息未送出，請重試。') }
    } finally {
      sending.current = false
      if (mounted.current) setBusy(false)
    }
  }

  async function leave(callback) {
    setState('closed')
    await managerRef.current?.disconnect().catch(() => {})
    managerRef.current = null
    callback()
  }

  function download() {
    const blob = new Blob([messages.map(m => `${m.role === 'user' ? '使用者' : '病患'}: ${m.text}`).join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${agent.key}-conversation.txt`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <div className="container patient-page">
    <header className="app-header">
      <div className="app-header-title">AI虛擬病患問診學習系統</div>
      <div className="app-header-right">
        <button className="header-btn-secondary" onClick={() => leave(onReset)} disabled={state === 'connecting'}><RotateCcw size={15} />重新選擇教案</button>
        <button className="header-btn-danger" onClick={() => leave(onLogout)} disabled={state === 'connecting'}><LogOut size={15} />登出</button>
      </div>
    </header>
    <main className="main-content">
      <section className="left-column">
        <div className="selected-character">
          <h2 className="lesson-title">{agent.label}</h2>
          <div className="patient-media">
            {idle ? <video src={idle} poster={agent.image} autoPlay muted loop playsInline hidden={playing} /> : <img src={agent.image} alt={agent.name} hidden={playing} />}
            <video ref={videoRef} autoPlay playsInline muted={muted} hidden={!playing} aria-label="病患即時影像" />
          </div>
          <p className="patient-status" role="status">{STATES[state] || '連線中…'}</p>
          <button className="patient-connect" onClick={connect} disabled={state === 'connecting' || state === 'connected'}>{state === 'connected' ? '已連接病患' : state === 'connecting' ? '連線中…' : '開始問診'}</button>
          <label className="patient-mute"><input type="checkbox" checked={muted} onChange={e => setMuted(e.target.checked)} />靜音</label>
        </div>
      </section>
      <section className="right-column">
        <div className="chat-panel">
          <div className="chat-panel-header">{agent.name} · 對話紀錄</div>
          <ChatBox messages={messages} />
          {!messages.length && <p className="patient-hint">點選「開始問診」連線後，即可與虛擬病患對話。</p>}
          {error && <p className="patient-error" role="alert">{error}</p>}
          <form className="patient-input" onSubmit={send}>
            <label className="sr-only" htmlFor="patient-message">訊息</label>
            <input id="patient-message" value={text} onChange={e => setText(e.target.value)} placeholder="請輸入訊息…" disabled={state !== 'connected' || busy} maxLength={2000} />
            <button type="submit" disabled={state !== 'connected' || busy || !text.trim()}><Send size={16} />{busy ? '回應中…' : '發送'}</button>
          </form>
          <button className="patient-download" onClick={download} disabled={!messages.length}><Download size={14} />下載聊天記錄</button>
        </div>
      </section>
    </main>
  </div>
}
