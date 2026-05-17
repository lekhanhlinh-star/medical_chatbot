import { useEffect, useRef, useState } from 'react'
import './ChatBox.css'

function ChatBox({ messages }) {
  const chatLogRef = useRef(null)
  const [isCentered, setIsCentered] = useState(false)

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    if (chatLogRef.current) {
      const el = chatLogRef.current
      // If content is taller than the container, scroll to bottom and don't center
      if (el.scrollHeight > el.clientHeight) {
        el.classList.remove('centered')
        setIsCentered(false)
        el.scrollTop = el.scrollHeight
      } else {
        // content shorter than container — center vertically
        el.classList.add('centered')
        setIsCentered(true)
      }
    }
  }, [messages])

  // also re-evaluate on window resize to keep centering consistent
  useEffect(() => {
    const handleResize = () => {
      const el = chatLogRef.current
      if (!el) return
      if (el.scrollHeight > el.clientHeight) {
        el.classList.remove('centered')
        setIsCentered(false)
      } else {
        el.classList.add('centered')
        setIsCentered(true)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return (
    <div className="chat-box">
      <h2>對話紀錄</h2>
      <div className="chat-log" ref={chatLogRef}>
        {messages.map((msg, index) => (
          <div key={index} className={`chat-message ${msg.role}`}>
            <div className="bubble">
              <div className="message-body">{msg.text}</div>
              {msg.time && <div className="timestamp">{msg.time}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default ChatBox
