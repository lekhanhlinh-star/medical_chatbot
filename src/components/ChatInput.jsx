import { Download, Mic, Send, Square } from 'lucide-react'
import { useRef, useState } from 'react'
import './ChatInput.css'

function ChatInput({ disabled = false, onSendMessage, onAudioUpload, onDownloadChatLog, responseWithAudio, setResponseWithAudio }) {
  const [inputText, setInputText] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])

  const handleSend = () => {
    if (!disabled && inputText.trim()) {
      onSendMessage(inputText.trim(), !!responseWithAudio)
      setInputText('')
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleMicClick = async () => {
    if (!isRecording) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        mediaRecorderRef.current = new MediaRecorder(stream)
        audioChunksRef.current = []

        mediaRecorderRef.current.ondataavailable = (e) => {
          if (e.data.size > 0) {
            audioChunksRef.current.push(e.data)
          }
        }

        mediaRecorderRef.current.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' })
          stream.getTracks().forEach((track) => track.stop())

          if (onAudioUpload) {
            const transcription = await onAudioUpload(audioBlob)
            if (transcription) {
              setInputText(transcription)
            }
          }
        }

        mediaRecorderRef.current.start()
        setIsRecording(true)
      } catch (error) {
        console.error('Error accessing microphone:', error)
        alert('無法訪問麥克風。請確認瀏覽器已授予麥克風權限。')
      }
    } else {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop()
      }
      setIsRecording(false)
    }
  }

  return (
    <>
      <div className="chat-input-container">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="請輸入訊息..."
        />
        <button disabled={disabled} onClick={handleSend} className="send-btn">
          <Send size={16} />
          發送
        </button>
        <button disabled={disabled && !isRecording} onClick={handleMicClick} className={`mic-btn ${isRecording ? 'recording' : ''}`}>
          {isRecording ? <Square size={16} /> : <Mic size={16} />}
        </button>
      </div>

      <div className="chat-options">
        <label>
          <input
            type="checkbox"
            checked={!!responseWithAudio}
            onChange={(e) => setResponseWithAudio && setResponseWithAudio(e.target.checked)}
          />
          回應含語音
        </label>
        <button onClick={onDownloadChatLog} className="download-btn">
          <Download size={14} />
          下載聊天記錄
        </button>
      </div>
    </>
  )
}

export default ChatInput
