import { LogOut } from 'lucide-react'
import { patientAgents } from '../config/patientAgents'
import './SpecialtySelection.css'

export default function SpecialtySelection({ onSelect, onLogout }) {
  const select = (agent) => {
    localStorage.setItem('selectedSpecialty', agent.key)
    onSelect()
  }
  return <div className="specialty-container">
    <button className="logout-button" onClick={onLogout}><LogOut size={16} />登出</button>
    <div className="specialty-content">
      <h1>AI虛擬病患問診學習系統</h1>
      <p className="specialty-subtitle">AI虛擬病患問診學習系統</p>
      <p className="specialty-instruction">請選擇病患，開始問診練習</p>
      <div className="specialty-list">
        {patientAgents.map(agent => <button type="button" key={agent.key} className="specialty-item" onClick={() => select(agent)} disabled={!agent.id || !agent.clientKey}>
          <img src={agent.image} alt="" className="specialty-avatar" />
          <div className="specialty-info"><span className="specialty-id-badge">{agent.name}</span><h3>{agent.label}</h3></div>
        </button>)}
      </div>
    </div>
  </div>
}
