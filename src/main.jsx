import React from 'react'
import * as ReactModule from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
// import App from './App.test'  // Minimal test version
import './index.css'

// Add global error handler
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error)
})

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason)
})

// Debug: inspect resolved React module to detect duplicate or null exports
console.log('React default export:', React)
console.log('React module keys:', ReactModule && Object.keys(ReactModule))

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
