import { useState, useEffect, useRef } from 'react'
import Sidebar from './Sidebar'
import ChatBox from './ChatBox'
import ChatInput from './ChatInput'
import SuggestedQuestions from './SuggestedQuestions'
import LoadingDialog from './LoadingDialog'
import { getInitialData, sendMessage, uploadAudio } from '../services/api'
import { createTalkAndWait, createTalkWithText, waitForCompletion } from '../services/did'
import './ChatPage.css'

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

  const [messages, setMessages] = useState([
    makeMessage('bot', '您好！我可以為您提供什麼協助？')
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
  const [responseWithAudio, setResponseWithAudio] = useState(false)
  const [videoUrl, setVideoUrl] = useState(null)
  const [videoMuted, setVideoMuted] = useState(true)
  // keep track of currently playing audio so we can stop it when needed
  const audioRef = useRef(null)
  const audioURLRef = useRef(null)
  const videoRef = useRef(null)
  const lastBotProcessedRef = useRef(-1)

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

  // watch messages and trigger face-talking when a new bot message arrives
  useEffect(() => {
    async function processNewBotMessages() {
      try {
        for (let i = lastBotProcessedRef.current + 1; i < messages.length; i++) {
          const m = messages[i]
          if (m && m.role === 'bot') {
            // mark as processed immediately to avoid duplicate work
            lastBotProcessedRef.current = i
            // trigger D-ID talk when selected image is either a local /static asset or an absolute http(s) URL
            if (selectedImg && (selectedImg.startsWith('/static/images/') || selectedImg.startsWith('http'))) {
              // build absolute URL for the avatar image
              const sourceUrl = selectedImg.startsWith('http') ? selectedImg : `${window.location.origin}${selectedImg}`
              // create payload for D-ID

              try {
                setIsLoading(true)

                // Only generate video if the UI checkbox/state `responseWithAudio` is enabled
                const respWithAudioFlag = !!responseWithAudio
                console.log('Response with audio flag:', respWithAudioFlag)
                if (respWithAudioFlag) {
                  const gender = localStorage.getItem('selectedGender') || selectedGender || 'male'
                  let d_id_voice_id = 'zh-TW-HsiaoChenNZeural'
                  if (String(gender).toLowerCase() === 'male') {
                    d_id_voice_id = 'zh-TW-YunJheNeural'
                  } else if (String(gender).toLowerCase() === 'female') {
                    d_id_voice_id = 'zh-CN-Xiaoxiao:DragonHDFlashLatestNeural'
                  }

                  console.log('🎬 Generating talking face video with D-ID (text-to-speech)...')
                  console.log('   Voice ID:', d_id_voice_id)
                  console.log('   Text length:', m.text ? m.text.length : 0)
                  console.log('   Text preview:', (m.text || '').slice(0, 100))

                  const start_time = Date.now()
                  // Create the talk (returns talk id)
                  const talkId = await createTalkWithText(m.text, sourceUrl, 'microsoft', d_id_voice_id, { pollInterval: 2000, timeout: 120000 })

                  if (talkId) {
                    console.log(`✅ Talk created with ID: ${talkId}`)
                    // Wait for completion (returns [videoUrl, statusMessage])
                    const [video_url, statusMsg] = await waitForCompletion(talkId, 120, 3)
                    if (video_url) {
                      console.log('✅ Video generated:', video_url)
                      const elapsed = (Date.now() - start_time) / 1000
                      console.log(`✅ D-ID TTS+Video: ${elapsed.toFixed(2)}s`)
                      await setVideoFromUrlCandidate(video_url)
                    setIsLoading(false)

                    } else {
                      console.warn('⚠️ Video generation failed:', statusMsg)
                      throw new Error(`D-ID video generation failed: ${statusMsg}`)
                    }
                  } else {
                    console.warn('⚠️ Failed to create D-ID talk')
                    throw new Error('Failed to create D-ID talk')
                  }
                } else {
                  // Audio/video responses disabled by UI checkbox — do not call D-ID.
                  console.log('D-ID generation skipped because responseWithAudio is false')
                  // continue to next message
                  continue
                }
              } catch (err) {
                console.error('Error creating D-ID talk:', err)
              } finally {
                setIsLoading(false)
              }
            }
          }
        }
      } catch (e) {
        console.error('Error processing bot messages for D-ID:', e)
      }
    }

    processNewBotMessages()
    // only re-run when messages or selectedImg change
  }, [messages, selectedImg])

  // When videoUrl changes, set the video element's src and try to play it
  useEffect(() => {
    if (!videoUrl) return
    const v = videoRef.current
    if (!v) {
      // video element not mounted yet — nothing to do
      return
    }

    try {
      // If src differs, assign it
      if (v.src !== videoUrl) {
        v.src = videoUrl
      }

      // Attempt unmuted autoplay when allowed; otherwise fall back to muted autoplay.
      const allowUnmuted = localStorage.getItem('allowAudioAutoplay') === 'true'
      const tryPlay = async () => {
        try {
          if (allowUnmuted) {
            v.muted = false
            setVideoMuted(false)
          } else {
            // try unmuted once; if blocked we'll mute below
            v.muted = false
          }

          const p = v.play()
          if (p && typeof p.then === 'function') {
            await p
          }
          // play succeeded unmuted
          setVideoMuted(false)
        } catch (err) {
          // Autoplay blocked with sound — mute and play silently
          // eslint-disable-next-line no-console
          console.warn('Unmuted autoplay blocked; falling back to muted autoplay', err)
          try {
            v.muted = true
            setVideoMuted(true)
            const p2 = v.play()
            if (p2 && typeof p2.then === 'function') p2.catch(() => {})
          } catch (e) {
            // ignore
          }
        }
      }

      // start attempt
      tryPlay()
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error setting videoRef src/play:', err)
    }

    // Cleanup: don't revoke external URLs; if using object URLs, revoke elsewhere
    return () => {}
  }, [videoUrl])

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

  const handleSendMessage = async (text, responseWithAudio) => {
    const modelType = localStorage.getItem('selectedSpecialty') || 'gdm'

    // Add user message
    setMessages(prev => [...prev, makeMessage('user', text)])
    setIsLoading(true)

    // stop any currently playing audio and clear video when user sends a new message
    setVideoUrl(null)
    if (audioRef.current) {
      try {
        audioRef.current.pause()
        audioRef.current.currentTime = 0
      } catch (e) {}
      audioRef.current = null
    }
    if (audioURLRef.current) {
      try { URL.revokeObjectURL(audioURLRef.current) } catch (e) {}
      audioURLRef.current = null
    }
    if (videoRef.current) {
      try {
        videoRef.current.pause()
        videoRef.current.currentTime = 0
      } catch (e) {}
    }

    try {
      const gender = localStorage.getItem('selectedGender') || selectedGender || 'male'
      const result = await sendMessage(text, selectedRole, gender, modelType, responseWithAudio)

      // Server now removes <think> tags, so answer is already clean
      const cleanedAnswer = result.answer

      // If responseWithAudio (video) is desired and we have an avatar image, create the D-ID video
      const wantsVideo = !!responseWithAudio && selectedImg && (selectedImg.startsWith('/static/images/') || selectedImg.startsWith('http'))

      if (wantsVideo) {
        const sourceUrl = selectedImg.startsWith('http') ? selectedImg : `${window.location.origin}${selectedImg}`
        try {
          const genderLocal = localStorage.getItem('selectedGender') || selectedGender || 'male'
          let d_id_voice_id = 'zh-TW-HsiaoChenNeural'
          if (String(genderLocal).toLowerCase() === 'male') d_id_voice_id = 'zh-TW-YunJheNeural'
          else if (String(genderLocal).toLowerCase() === 'female') d_id_voice_id = 'zh-CN-XiaoxiaoMultilingualNeural'

          const talkId = await createTalkWithText(cleanedAnswer, sourceUrl, 'microsoft', d_id_voice_id, { pollInterval: 2000, timeout: 120000 })
          if (talkId) {
            const [video_url, statusMsg] = await waitForCompletion(talkId, 120, 3)
            if (video_url) {
              await setVideoFromUrlCandidate(video_url)
              setMessages(prev => {
                const next = [...prev, makeMessage('bot', cleanedAnswer)]
                try { lastBotProcessedRef.current = next.length - 1 } catch (e) {}
                return next
              })
            } else {
              console.warn('D-ID video generation failed:', statusMsg)
              setMessages(prev => [...prev, makeMessage('bot', cleanedAnswer)])
            }
          } else {
            console.warn('Failed to create D-ID talk; appending message without video')
            setMessages(prev => [...prev, makeMessage('bot', cleanedAnswer)])
          }
        } catch (e) {
          console.error('Error generating video, appending bot message without video:', e)
          setMessages(prev => [...prev, makeMessage('bot', cleanedAnswer)])
        }
      } else {
        // No video desired — append bot message immediately
        setMessages(prev => {
          const next = [...prev, makeMessage('bot', cleanedAnswer)]
          try { lastBotProcessedRef.current = next.length - 1 } catch (e) {}
          return next
        })
        // Play audio if provided
        if (result.video_url) {
          setVideoUrl(result.video_url)
        } else if (result.audio_base64) {
          playRemoteMP3(result.audio_base64)
        }
      }
    } catch (error) {
      console.error('Error sending message:', error)
      setMessages(prev => [...prev, makeMessage('bot', '❌ 錯誤：無法獲取回應')])
    } finally {
      setIsLoading(false)
    }
  }

  // Upload recorded audio blob to server and handle transcription result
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

  const playRemoteMP3 = (audioBase64) => {
    // stop existing audio first
    if (audioRef.current) {
      try {
        audioRef.current.currentTime = 0
      } catch (e) {}
      audioRef.current = null
    }
    if (audioURLRef.current) {
      try { URL.revokeObjectURL(audioURLRef.current) } catch (e) {}
      audioURLRef.current = null
    }

    const audioBlob = new Blob(
      [new Uint8Array(atob(audioBase64).split('').map(char => char.charCodeAt(0)))],
      { type: 'audio/mp3' }
    )
    const audioURL = URL.createObjectURL(audioBlob)
    audioURLRef.current = audioURL
    const audio = new Audio(audioURL)
    audioRef.current = audio
    // when finished, revoke URL and clear refs
    audio.addEventListener('ended', () => {
      try { URL.revokeObjectURL(audioURLRef.current) } catch (e) {}
      audioURLRef.current = null
      audioRef.current = null
    })
    audio.play().catch(err => {
      console.error('Error playing audio:', err)
    })
  }

  // Find first http(s) URL recursively in an object
  const findFirstUrl = (obj) => {
    if (!obj) return null
    if (typeof obj === 'string') {
      if (obj.startsWith('http://') || obj.startsWith('https://')) return obj
      return null
    }
    if (Array.isArray(obj)) {
      for (const it of obj) {
        const u = findFirstUrl(it)
        if (u) return u
      }
      return null
    }
    if (typeof obj === 'object') {
      for (const k of Object.keys(obj)) {
        const u = findFirstUrl(obj[k])
        if (u) return u
      }
    }
    return null
  }

  // Validate and set a video URL candidate. Uses dev proxy to avoid CORS issues.
  const setVideoFromUrlCandidate = async (candidateUrl) => {
    if (!candidateUrl) return

    // revoke previous object URL if any
    try {
      if (videoRef.current && videoRef.current.dataset && videoRef.current.dataset.blobUrl) {
        URL.revokeObjectURL(videoRef.current.dataset.blobUrl)
        delete videoRef.current.dataset.blobUrl
      }
    } catch (e) {}

    // If this looks like an S3/d-id result URL, use the Vite dev proxy at `/s3-did` immediately.
    try {
      const u = new URL(candidateUrl)
      // heuristic: S3 host or d-id-talks bucket
      if (u.hostname.includes('.s3.') || u.hostname.includes('d-id-talks-prod.s3')) {
        const proxied = `/s3-did${u.pathname}${u.search}`
        console.log('Using dev proxy for video:', proxied)
        
        try {
          const proxiedResp = await fetch(proxied)
          if (proxiedResp && proxiedResp.ok) {
            const blob = await proxiedResp.blob()
            const blobUrl = URL.createObjectURL(blob)
            if (videoRef.current) videoRef.current.dataset.blobUrl = blobUrl
            setVideoUrl(blobUrl)
            return
          } else {
            console.warn('Proxy returned non-ok status, using proxied URL directly')
            setVideoUrl(proxied)
            return
          }
        } catch (e) {
          console.warn('Proxy fetch failed, falling back to proxied URL as src', e)
          setVideoUrl(proxied)
          return
        }
      }
    } catch (e) {
      console.warn('URL parsing failed or not an S3 URL, using original URL', e)
    }

    // For non-S3 URLs, set directly
    setVideoUrl(candidateUrl)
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

  return (
    <div className="container">
      <button 
        className="toggle-sidebar" 
        onClick={() => setIsSidebarVisible(!isSidebarVisible)}
      >
        選擇醫事人員
      </button>

      <button 
        className="back-to-selection"
        onClick={() => {
          // Stop any playing audio/video, then clear localStorage and go back to specialty selection
          setVideoUrl(null)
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
        }}
      >
        🔙 重新選擇教案
      </button>
      
      <button 
        className="logout-button-chat"
        onClick={onLogout}
        title="登出"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <polyline points="16 17 21 12 16 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <line x1="21" y1="12" x2="9" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        登出
      </button>

      <Sidebar
        isVisible={isSidebarVisible}
        onSelectCharacter={handleSelectCharacter}
      />

      <main className="main-content">
        <div className="left-column">
          <div className="selected-character">
            <h2 className="lesson-title">教案名稱: {localStorage.getItem('selectedSpecialty')?.toUpperCase() || 'GDM'}</h2>
            <div className="avatar-video-container">
              <img 
                src={selectedImg} 
                alt="選擇的醫事人員" 
                className={videoUrl ? 'avatar-hidden' : ''}
              />
              {videoUrl && (
                <>
                  <video
                    ref={videoRef}
                    className="talking-face-video"
                    src={videoUrl}
                    autoPlay
                    muted={videoMuted}
                    playsInline
                    onClick={() => {
                      try {
                        if (videoRef.current) {
                          if (videoRef.current.muted) {
                            videoRef.current.muted = false
                            setVideoMuted(false)
                            videoRef.current.play().catch(() => {})
                          } else {
                            videoRef.current.muted = true
                            setVideoMuted(true)
                          }
                        }
                      } catch (e) {}
                    }}
                    onEnded={() => setVideoUrl(null)}
                    title="Click to toggle mute"
                  />

                  {videoMuted && (
                    <div
                      className="unmute-overlay"
                      onClick={() => {
                        try {
                          if (videoRef.current) {
                            videoRef.current.muted = false
                            setVideoMuted(false)
                            localStorage.setItem('allowAudioAutoplay', 'true')
                            videoRef.current.play().catch(() => {})
                          }
                        } catch (e) {}
                      }}
                      role="button"
                      aria-label="Unmute video"
                    >
                      🔊 點擊解除靜音
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="role-name">
              {selectedRoleName}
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
              onSendMessage={handleSendMessage}
              onAudioUpload={handleAudioUpload}
              onDownloadChatLog={handleDownloadChatLog}
              responseWithAudio={responseWithAudio}
              setResponseWithAudio={setResponseWithAudio}
            />

            <SuggestedQuestions
              currentQuestion={currentQuestion}
              onQuestionClick={(question) => {
                handleSendMessage(question, responseWithAudio)
                handleQuestionChange()
              }}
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
