import { useState } from 'react'
import { Activity } from 'lucide-react'
import './LoginPage.css'

function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    // Simple credential check (default: KMUCHMH / 12345678)
    if (username === 'KMUCHMH' && password === '12345678') {
      // Store login state
      localStorage.setItem('isLoggedIn', 'true')
      localStorage.setItem('username', username)
      setIsLoading(false)
      onLoginSuccess()
    } else {
      setError('帳號或密碼錯誤')
      setIsLoading(false)
    }
  }

  return (
    <div className="login-container">
      <div className="login-brand">
        <div className="login-brand-icon">
          <Activity size={52} strokeWidth={2} color="#ffffff" />
        </div>
        <h1>醫療保健聊天系統</h1>
        <p>AI 醫療教育平台，透過情境模擬學習強化臨床技能</p>
        <div className="brand-tags">
          <span className="brand-tag">GDM</span>
          <span className="brand-tag">PPD</span>
          <span className="brand-tag">CKD</span>
        </div>
      </div>

      <div className="login-form-panel">
        <div className="login-box">
          <div className="login-header">
            <h2>歡迎登入</h2>
            <p>Healthcare Chatbot System</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="username">帳號</label>
              <input
                type="text"
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="請輸入帳號"
                required
                autoComplete="username"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">密碼</label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="請輸入密碼"
                required
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="error-message">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={isLoading}
            >
              {isLoading ? '登入中...' : '登入'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
