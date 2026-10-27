import { useState, useEffect } from 'react'
import LoginPage from './components/LoginPage'
import ChatPage from './components/PatientChatPage'
import SpecialtySelection from './components/SpecialtySelection'
// import StreamingDemo from './components/StreamingDemo'
import './App.css'

function App() {
  console.log('App component rendering...')
  
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [currentView, setCurrentView] = useState('selection') // 'selection', 'chat', 'streaming'
  const [selectedSpecialtyId, setSelectedSpecialtyId] = useState(null)
  
  // Check login status on mount
  useEffect(() => {
    const loggedIn = localStorage.getItem('isLoggedIn') === 'true'
    setIsLoggedIn(loggedIn)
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
  
  const handleLogout = () => {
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
