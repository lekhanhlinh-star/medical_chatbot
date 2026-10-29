import { useState } from 'react'
import { HeartPulse, Lock, User } from 'lucide-react'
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

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      const data = await response.json()
      if (!response.ok || !data.success) {
        setError(data.error || '登入失敗，請稍後再試。')
        return
      }
      localStorage.setItem('username', data.username)
      onLoginSuccess()
    } catch {
      setError('無法連接登入服務，請稍後再試。')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card-header">
          <div className="login-logo">
            <HeartPulse size={34} strokeWidth={2} color="#ffffff" />
          </div>
          <h1>醫療保健聊天系統</h1>
          <p>跨領域照護 AI 教學平台</p>
        </div>

        <div className="login-card-body">
          <h2>系統登入</h2>
          <form onSubmit={handleSubmit} autoComplete="off">
            <div className="login-field">
              <label htmlFor="username">帳號</label>
              <div className="login-input-wrap">
                <User size={15} className="field-icon" />
                <input
                  type="text"
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="請輸入帳號"
                  required
                  autoFocus
                  autoComplete="username"
                />
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="password">密碼</label>
              <div className="login-input-wrap">
                <Lock size={15} className="field-icon" />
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
            </div>

            {error && <p className="login-error">{error}</p>}

            <button type="submit" className="login-submit" disabled={isLoading}>
              {isLoading ? '登入中...' : '登入系統'}
            </button>
          </form>
        </div>

        <div className="login-card-footer">
          <span className="login-tag">GDM 妊娠糖尿病</span>
          <span className="login-tag">PPD 產後憂鬱</span>
          <span className="login-tag">CKD 慢性腎病</span>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
