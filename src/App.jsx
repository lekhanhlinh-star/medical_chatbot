import { useState, useEffect } from 'react'
import LoginPage from './components/LoginPage'
import ChatPage from './components/ChatPage'
import SpecialtySelection from './components/SpecialtySelection'
// import StreamingDemo from './components/StreamingDemo'
import './App.css'

function App() {
  console.log('App component rendering...')
  
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [currentView, setCurrentView] = useState('selection') // 'selection', 'chat', 'streaming'
  const [selectedSpecialtyId, setSelectedSpecialtyId] = useState(null)
  
  // Check login status on mount
  useEffect(() => {
    let active = true
    localStorage.removeItem('isLoggedIn')
    fetch('/api/login', { credentials: 'same-origin', cache: 'no-store' })
      .then(response => response.ok ? response.json() : { authenticated: false })
      .then(data => { if (active) setIsLoggedIn(data.authenticated === true) })
      .catch(() => { if (active) setIsLoggedIn(false) })
      .finally(() => { if (active) setCheckingSession(false) })
    return () => { active = false }
  }, [])
  
  // Check if URL has ?demo=streaming parameter
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('demo') === 'streaming') {
      setCurrentView('streaming')
    }
  }, [])
  
  // NOTE: do NOT auto-open the chat even if `selectedSpecialty` exists in localStorage.
  // This ensures that when users arrive via external/system links they first see the
  // specialty selection screen and explicitly choose a teaching plan.
  
  const handleSpecialtySelected = () => {
    // Get the selected specialty ID to use as key for ChatPage
    const specialtyId = localStorage.getItem('selectedSpecialty')
    setSelectedSpecialtyId(specialtyId)
    setCurrentView('chat')
  }
  
  const handleBackToSelection = () => {
    setCurrentView('selection')
  }
  
  const handleLoginSuccess = () => {
    setIsLoggedIn(true)
  }
  
  const handleLogout = async () => {
    try {
      const response = await fetch('/api/login', { method: 'DELETE', credentials: 'same-origin' })
      if (!response.ok) throw new Error('Logout failed')
    } catch {
      window.alert('登出失敗，請稍後再試。')
      return
    }
    localStorage.removeItem('isLoggedIn')
    localStorage.removeItem('username')
    localStorage.removeItem('selectedSpecialty')
    localStorage.removeItem('selectedDoctor')
    localStorage.removeItem('selectedRole')
    localStorage.removeItem('selectedRoleName')
    localStorage.removeItem('selectedGender')
    setIsLoggedIn(false)
    setCurrentView('selection')
  }
  
  if (checkingSession) return <div className="app" role="status">載入中…</div>

  // If not logged in, show login page
  if (!isLoggedIn) {
    return (
      <div className="app">
        <LoginPage onLoginSuccess={handleLoginSuccess} />
      </div>
    )
  }
  
  return (
    <div className="app">
      {currentView === 'selection' ? (
        <SpecialtySelection onSelect={handleSpecialtySelected} onLogout={handleLogout} />
      ) : (
        <ChatPage key={selectedSpecialtyId} onReset={handleBackToSelection} onLogout={handleLogout} />
      )}
    </div>
  )
}

export default App
