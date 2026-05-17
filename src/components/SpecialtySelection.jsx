import { useState } from 'react'
import './SpecialtySelection.css'

function SpecialtySelection({ onSelect, onLogout }) {
  const specialties = [
    {
      id: 'gdm',
      title: 'GDM: 妊娠期糖尿病教案',
      image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/man-working-as-pharmacist.jpg',
      doctorImage: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/man-working-as-pharmacist.jpg',
      roleName: '藥師',
      roleType: 'pharmacist',
      roleGender: 'male'
    },
    {
      id: 'ppd',
      title: 'PPD: 產後憂鬱症教案',
      image: 'https://img.freepik.com/premium-photo/portrait-smiling-young-asian-doctor-hospital-hallway_917313-8837.jpg',
      doctorImage: 'https://img.freepik.com/premium-photo/portrait-smiling-young-asian-doctor-hospital-hallway_917313-8837.jpg',
      roleName: '精神科醫師',
      roleType: 'psychiatrist',
      roleGender: 'male'
    },
    {
      id: 'ckd',
      title: 'CKD: 慢性腎臟病教案',
      image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/dietitian.png',
      doctorImage: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/dietitian.png',
      roleName: '營養師',
      roleType: 'dietitian',
      roleGender: 'female'
    }
  ]

  const handleSelectSpecialty = (specialty) => {
    console.log('Specialty selected:', specialty.id)
    console.log('Role name to save:', specialty.roleName)
    
    // Save to localStorage (matching original HTML behavior)
    localStorage.setItem('selectedSpecialty', specialty.id)
    localStorage.setItem('selectedDoctor', specialty.doctorImage)
    localStorage.setItem('selectedRole', specialty.roleType)
    localStorage.setItem('selectedRoleName', specialty.roleName)
    // save default gender for the role
    if (specialty.roleGender) {
      localStorage.setItem('selectedGender', specialty.roleGender)
    }
    
    // Verify it was saved
    console.log('Saved to localStorage:', {
      specialty: localStorage.getItem('selectedSpecialty'),
      doctor: localStorage.getItem('selectedDoctor'),
      role: localStorage.getItem('selectedRole'),
      roleName: localStorage.getItem('selectedRoleName'),
      gender: localStorage.getItem('selectedGender')
    })
    
    // Dispatch custom event to notify other components
    window.dispatchEvent(new Event('localStorageUpdated'))
    
    // Notify parent component (this will trigger navigation to ChatPage)
    onSelect()
  }

  return (
    <div className="specialty-container">
      <button 
        className="logout-button"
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
      
      <div className="specialty-content">
        <h1>選擇跨領域團隊合作照護教案</h1>
        
        <div className="specialty-list">
          {specialties.map(specialty => (
            <div 
              key={specialty.id}
              className="specialty-item"
              onClick={() => handleSelectSpecialty(specialty)}
            >
              <img 
                src={specialty.image} 
                alt={specialty.roleName} 
                className="specialty-avatar"
              />
              <div className="specialty-info">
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
