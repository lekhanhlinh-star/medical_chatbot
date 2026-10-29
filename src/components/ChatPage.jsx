import { useState, useEffect, useRef } from 'react'
import { LogOut, MessageSquareText, RotateCcw, Volume2 } from 'lucide-react'
import Sidebar from './Sidebar'
import ChatBox from './ChatBox'
import ChatInput from './ChatInput'
import LoadingDialog from './LoadingDialog'
import { getInitialData, sendMessage, uploadAudio } from '../services/api'
import { createPatientStream } from '../services/patientStream'
import { getPatientStreamConfig } from '../data/patientStreamConfig'
import { getPatientCase } from '../data/patientCases'
import './ChatPage.css'

const INITIAL_PATIENT_MESSAGES = {
  gdm: '醫生你好……我就是……上次抽血，說我那個血糖測試不太好？護士說要來跟醫生談一下。其實我覺得我整個人還好啦，沒有什麼特別不舒服……',
  ppd: '你好……其實……我也不知道該從哪裡說起……我……我最近都睡不著……',
  ckd: '醫生你好……那個，我上次公司體檢報告說什麼肌酸太高，叫我來看腎臟科……',
  ckd2: '醫生您好……',
  gdm2: '醫生好，就……上次喝糖水的檢查沒過，而且醫生說寶寶好像有點大，叫我來看看。'
}

function ChatPage({ onReset, onLogout }) {
  console.log('ChatPage rendering...')

  // Helper to create message objects with timestamp
  function makeMessage(role, text) {
    return {
      role,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  }

  const selectedSpecialty = localStorage.getItem('selectedSpecialty') || 'gdm'
  const [messages, setMessages] = useState([
    makeMessage('bot', INITIAL_PATIENT_MESSAGES[selectedSpecialty] || '您好……')
  ])
  const [selectedImg, setSelectedImg] = useState()
  const [selectedRole, setSelectedRole] = useState('pharmacist')
  const [selectedGender, setSelectedGender] = useState('male')
  const [selectedRoleName, setSelectedRoleName] = useState('藥師')
  const [isSidebarVisible, setIsSidebarVisible] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [questions, setQuestions] = useState([
    '這個疾病的症狀有哪些？',
    '需要注意什麼飲食禁忌？',
    '藥物的副作用是什麼？'
  ])
  const [currentQuestion, setCurrentQuestion] = useState('這個疾病的症狀有哪些？')
  const [responseWithAudio, setResponseWithAudio] = useState(true)
  const [streamState, setStreamState] = useState('new')
  const [streamError, setStreamError] = useState('')
  const [streamPlaying, setStreamPlaying] = useState(false)
  const [presenter, setPresenter] = useState(null)
  const [idleReady, setIdleReady] = useState(false)
  const [liveReady, setLiveReady] = useState(false)
  const [streamAttempt, setStreamAttempt] = useState(0)
  const [videoMuted, setVideoMuted] = useState(true)
  // keep track of currently playing audio so we can stop it when needed
  const audioRef = useRef(null)
  const audioURLRef = useRef(null)
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const roomActiveRef = useRef(true)
  const sendingRef = useRef(false)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    console.log('ChatPage useEffect running...')
    
    // Function to load saved values from localStorage
    const loadFromLocalStorage = () => {
      const savedDoctor = localStorage.getItem('selectedDoctor')
      const savedRole = localStorage.getItem('selectedRole')
      const savedGender = localStorage.getItem('selectedGender')
      const savedRoleName = localStorage.getItem('selectedRoleName')
      
      console.log('Loading from localStorage:', { savedDoctor, savedRole, savedGender, savedRoleName })
      
      if (savedDoctor) setSelectedImg(savedDoctor)
      if (savedRole) setSelectedRole(savedRole)
      if (savedGender) setSelectedGender(savedGender)
      if (savedRoleName) setSelectedRoleName(savedRoleName)
    }

    // Load immediately on mount
    loadFromLocalStorage()

    // Listen for storage events (when localStorage changes in another tab/window)
    // and custom event for same-page updates
    const handleStorageChange = () => {
      loadFromLocalStorage()
    }

    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('localStorageUpdated', handleStorageChange)

    // Load questions from backend (non-blocking)
    loadInitialData().catch(err => {
      console.error('Failed to load initial data, using fallback:', err)
    })

    // cleanup on unmount: stop any playing audio and revoke blob URL
    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('localStorageUpdated', handleStorageChange)
      
      try {
        if (audioRef.current) {
          audioRef.current.pause()
          audioRef.current = null
        }
        if (audioURLRef.current) {
          URL.revokeObjectURL(audioURLRef.current)
          audioURLRef.current = null
        }
        if (videoRef.current && videoRef.current.dataset && videoRef.current.dataset.blobUrl) {
          try { URL.revokeObjectURL(videoRef.current.dataset.blobUrl) } catch (e) {}
          try { delete videoRef.current.dataset.blobUrl } catch (e) {}
        }
      } catch (e) {
        // ignore
      }
    }
  }, [])

  // Global user interaction handler: if the user clicks anywhere, remember it and allow unmuted autoplay for future videos.
  useEffect(() => {
    const stored = localStorage.getItem('allowAudioAutoplay') === 'true'
    if (stored) return // already allowed

    const onFirstInteraction = () => {
      try {
        localStorage.setItem('allowAudioAutoplay', 'true')
        // Unmute current video if present
        if (videoRef.current) {
          try { videoRef.current.muted = false; setVideoMuted(false); videoRef.current.play().catch(() => {}) } catch (e) {}
        }
      } catch (e) {}
      // remove listener after first interaction
      document.removeEventListener('click', onFirstInteraction)
    }

    document.addEventListener('click', onFirstInteraction)
    return () => document.removeEventListener('click', onFirstInteraction)
  }, [])

  useEffect(() => {
    roomActiveRef.current = true
    return () => { roomActiveRef.current = false }
  }, [])

  useEffect(() => {
    if (!responseWithAudio) {
      setStreamState('off')
      setStreamPlaying(false)
      return
    }
    let active = true
    setStreamError('')
    setPresenter(null)
    setIdleReady(false)
    setLiveReady(false)
    const session = createPatientStream({
      ...getPatientStreamConfig(selectedSpecialty),
      video: videoRef.current,
      onState: state => { if (active) { setStreamState(state); if (state === 'connected') setStreamError('') } },
      onPresenter: value => { if (active) setPresenter(value) },
      onVideo: state => { if (active) setStreamPlaying(state === 'START') },
      onError: (error, context) => {
        if (active) {
          setStreamError('即時影像連線失敗，文字對話仍可使用。請重試。')
          setStreamPlaying(false)
          console.error('Patient stream failed:', error, context)
        }
      }
    })
    streamRef.current = session
    session.connect().catch(() => {}) // Error is displayed by onError above.
    return () => {
      active = false
      if (streamRef.current === session) streamRef.current = null
      void session.disconnect()
      setStreamPlaying(false)
    }
  }, [selectedSpecialty, responseWithAudio, streamAttempt])

  const loadInitialData = async () => {
    console.log('Loading initial data...')
    try {
      const modelType = localStorage.getItem('selectedSpecialty') || 'gdm'
      const data = await getInitialData(modelType)
      console.log('Data received:', data)
      
      if (data.success && data.questions && data.questions.length > 0) {
        setQuestions(data.questions)
        setCurrentQuestion(data.random_question || data.questions[0])
        console.log('Questions loaded successfully')
      }
    } catch (error) {
      console.error('Error loading initial data:', error)
      // Keep using fallback questions (already set in state)
    }
  }

  const handleSelectCharacter = (src, role, gender, roleName) => {
    localStorage.setItem('selectedDoctor', src)
    localStorage.setItem('selectedRole', role)
    localStorage.setItem('selectedGender', gender)
    localStorage.setItem('selectedRoleName', roleName || '藥師')
    setSelectedImg(src)
    setSelectedRole(role)
    setSelectedGender(gender)
    setSelectedRoleName(roleName || '藥師')
    setIsSidebarVisible(false)
  }

  const handleSendMessage = async (text, withAudio) => {
    if (sendingRef.current) return
    sendingRef.current = true
    setSending(true)
    setMessages(prev => [...prev, makeMessage('user', text)])
    setIsLoading(true)
    // Capture this room's stream so late answers cannot speak in a different room.
    const session = withAudio ? streamRef.current : null
    try {
      const gender = localStorage.getItem('selectedGender') || selectedGender || 'female'
      const result = await sendMessage(text, selectedRole, gender, selectedSpecialty, false)
      if (!roomActiveRef.current) return
      if (!result.answer) throw new Error('Empty backend answer')
      setMessages(prev => [...prev, makeMessage('bot', result.answer)])
      setIsLoading(false)
      if (session && streamRef.current === session) {
        try {
          await session.speak(result.answer)
        } catch (error) {
          if (roomActiveRef.current && streamRef.current === session) {
            setStreamError('即時影像播放失敗，回答已顯示。請重新連線。')
            console.error('Patient speech failed:', error)
          }
        }
      }
    } catch (error) {
      if (roomActiveRef.current) setMessages(prev => [...prev, makeMessage('bot', '❌ 錯誤：無法獲取回應')])
    } finally {
      sendingRef.current = false
      if (roomActiveRef.current) { setSending(false); setIsLoading(false) }
    }
  }

  const handleAudioUpload = async (audioBlob) => {
    setIsLoading(true)
    try {
      const transcription = await uploadAudio(audioBlob)
      // `uploadAudio` may return a string or an object { transcript }
      const text = typeof transcription === 'string' ? transcription : (transcription?.transcript || '')

      if (text && text.trim().length > 0) {
        // send the transcribed text as a user message
        await handleSendMessage(text, responseWithAudio)
        return text
      }

      // Nothing transcribed
      setMessages(prev => [...prev, makeMessage('bot', '❌ 錯誤：無法辨識音訊')])
      return null
    } catch (error) {
      console.error('Error uploading audio:', error)
      setMessages(prev => [...prev, makeMessage('bot', '❌ 錯誤：無法辨識音訊')])
      return null
    } finally {
      setIsLoading(false)
    }
  }

  const handleQuestionChange = () => {
    const filtered = questions.filter(q => q.trim() !== currentQuestion.trim())
    if (filtered.length > 0) {
      const newQuestion = filtered[Math.floor(Math.random() * filtered.length)]
      setCurrentQuestion(newQuestion)
    }
  }

  const handleDownloadChatLog = () => {
    const chatText = messages
      .map(msg => `${msg.role === 'bot' ? 'Bot' : 'User'}: ${msg.text}`)
      .join('\n')
    
    const blob = new Blob([chatText], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'chatlog.txt'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleReset = () => {
    try {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.currentTime = 0
        audioRef.current = null
      }
      if (audioURLRef.current) {
        URL.revokeObjectURL(audioURLRef.current)
        audioURLRef.current = null
      }
      if (videoRef.current) {
        videoRef.current.pause()
        videoRef.current.currentTime = 0
      }
    } catch (e) {}
    localStorage.removeItem('selectedSpecialty')
    localStorage.removeItem('selectedDoctor')
    localStorage.removeItem('selectedRole')
    localStorage.removeItem('selectedRoleName')
    localStorage.removeItem('selectedGender')
    onReset()
  }

  return (
    <div className="container">
      <header className="app-header">
        <div className="app-header-title">
          <MessageSquareText size={18} />
          AI虛擬病患問診學習系統
        </div>

        <div className="app-header-right">
          <button className="header-btn-secondary" onClick={handleReset}>
            <RotateCcw size={15} />
            重新選擇教案
          </button>
          <button className="header-btn-danger" onClick={onLogout}>
            <LogOut size={15} />
            登出
          </button>
        </div>
      </header>

      <Sidebar
        isVisible={isSidebarVisible}
        onSelectCharacter={handleSelectCharacter}
      />

      <main className="main-content">
        <div className="left-column">
          <div className="selected-character">
            <h2 className="lesson-title">教案名稱: {getPatientCase(selectedSpecialty).title}</h2>
            <div className="avatar-video-container">
              <img src={presenter?.source_url || presenter?.thumbnail || selectedImg || getPatientCase(selectedSpecialty).image}
                alt="AI虛擬病人" onError={event => {
                  const fallback = getPatientCase(selectedSpecialty).image
                  if (event.currentTarget.src !== fallback) event.currentTarget.src = fallback
                }} />
              {responseWithAudio && presenter?.idle_video && <video key={presenter.idle_video} src={presenter.idle_video}
                className="talking-face-video" autoPlay loop muted playsInline
                onPlaying={() => setIdleReady(true)} onError={() => setIdleReady(false)}
                style={{ opacity: idleReady && !(streamPlaying && liveReady) ? 1 : 0, pointerEvents: 'none' }}
                aria-label="病患待機影像" />}
              <video ref={videoRef} className="talking-face-video" autoPlay playsInline
                onPlaying={() => setLiveReady(true)} onEmptied={() => setLiveReady(false)}
                onError={() => setLiveReady(false)} muted={videoMuted}
                style={{ opacity: streamPlaying && liveReady ? 1 : 0, pointerEvents: 'none' }}
                aria-label="病患即時影像" />
            </div>
              {responseWithAudio && videoMuted && (
                <button className="avatar-sound-button" onClick={() => {
                  setVideoMuted(false)
                  if (videoRef.current) {
                    videoRef.current.muted = false
                    videoRef.current.play().catch(() => {})
                  }
                }}><Volume2 size={16} />點擊開啟聲音</button>
              )}
            {responseWithAudio && <p role="status" className="stream-status">
              {streamError || (streamPlaying ? '即時影像播放中' : streamState === 'connected' ? '即時影像已連線' : ['fail', 'closed', 'disconnected'].includes(streamState) ? '即時影像已斷線' : '正在連接即時影像…')}
            </p>}
            {responseWithAudio && (streamError || ['fail', 'closed', 'disconnected'].includes(streamState)) && (
              <button className="header-btn-secondary" onClick={() => setStreamAttempt(n => n + 1)}>重新連線</button>
            )}
            <div className="role-name">
              AI虛擬病人
            </div>
          </div>
        </div>

        <div className="right-column">
          <div className="chat-panel">
            <div className="chat-panel-header">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{verticalAlign:'middle', marginRight:8}}>
                <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10z" stroke="#2b2b2b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              對話紀錄
            </div>
            <ChatBox messages={messages} />

            <div className="controls">
            <ChatInput
              disabled={sending || streamPlaying}
              onSendMessage={handleSendMessage}
              onAudioUpload={handleAudioUpload}
              onDownloadChatLog={handleDownloadChatLog}
              responseWithAudio={responseWithAudio}
              setResponseWithAudio={setResponseWithAudio}
            />

            </div>
          </div>
        </div>
      </main>

      <LoadingDialog isVisible={isLoading} />
    </div>
  )
}

export default ChatPage
