import { LogOut } from 'lucide-react'
import './SpecialtySelection.css'
import { PATIENT_CASES } from '../data/patientCases'

function SpecialtySelection({ onSelect, onLogout }) {
  const handleSelectSpecialty = (specialty) => {
    console.log('Specialty selected:', specialty.id)
    console.log('Role name to save:', specialty.roleName)

    localStorage.setItem('selectedSpecialty', specialty.id)
    localStorage.setItem('selectedDoctor', specialty.doctorImage)
    localStorage.setItem('selectedRole', specialty.roleType)
    localStorage.setItem('selectedRoleName', specialty.roleName)
    if (specialty.roleGender) {
      localStorage.setItem('selectedGender', specialty.roleGender)
    }

    console.log('Saved to localStorage:', {
      specialty: localStorage.getItem('selectedSpecialty'),
      doctor: localStorage.getItem('selectedDoctor'),
      role: localStorage.getItem('selectedRole'),
      roleName: localStorage.getItem('selectedRoleName'),
      gender: localStorage.getItem('selectedGender')
    })

    window.dispatchEvent(new Event('localStorageUpdated'))
    onSelect()
  }

  return (
    <div className="specialty-container">
      <button
        className="logout-button"
        onClick={onLogout}
        title="登出"
      >
        <LogOut size={16} />
        登出
      </button>

      <div className="specialty-content">
        <h1>AI虛擬病患問診學習系統教案</h1>

        <p className="specialty-subtitle">AI虛擬病患問診學習系統教案</p>
        <p className="specialty-instruction">請選擇要進行情境模擬的教學方案</p>
        <div className="specialty-list">
          {PATIENT_CASES.map((specialty) => (
            <div
              key={specialty.id}
              className="specialty-item"
              onClick={() => handleSelectSpecialty(specialty)}
            >
              <img
                src={specialty.image}
                alt={specialty.title}
                className="specialty-avatar"
              />
              <div className="specialty-info">
                <span className="specialty-id-badge">{specialty.id.toUpperCase()}</span>
                <h3>{specialty.title}</h3>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default SpecialtySelection
