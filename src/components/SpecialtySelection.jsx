import { LogOut } from 'lucide-react'
import './SpecialtySelection.css'

function SpecialtySelection({ onSelect, onLogout }) {
  const specialties = [
    {
      id: 'gdm',
      title: 'GDM: 妊娠期糖尿病教案',
      image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/GDM_patient.png',
      doctorImage: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/GDM_patient.png',
      roleName: '藥師',
      roleType: 'pharmacist',
      roleGender: 'male'
    },
    {
      id: 'gdm2',
      title: 'GDM2: 妊娠期糖尿病教案2',
      image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/GDM2_patient.png',
      doctorImage: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/GDM2_patient.png',
      roleName: '藥師',
      roleType: 'pharmacist',
      roleGender: 'male'
    },
    {
      id: 'ppd',
      title: 'PPD: 產後憂鬱症教案',
      image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/PPD_patient.png',
      doctorImage: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/PPD_patient.png',
      roleName: '精神科醫師',
      roleType: 'psychiatrist',
      roleGender: 'male'
    },
    {
      id: 'ckd',
      title: 'CKD: 慢性腎臟病教案',
      image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/CKD_patient.png',
      doctorImage: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/CKD_patient.png',
      roleName: '營養師',
      roleType: 'dietitian',
      roleGender: 'female'
    }
  ]

  const SPECIALTY_LABELS = {
    gdm: { label: '妊娠期糖尿病教案', roleName: '藥師' },
    gdm2: { label: '妊娠期糖尿病教案2', roleName: '藥師' },
    ppd: { label: '產後憂鬱症教案', roleName: '精神科醫師' },
    ckd: { label: '慢性腎臟病教案', roleName: '營養師' },
  }

  const handleSelectSpecialty = (specialty) => {
    console.log('Specialty selected:', specialty.id)
    console.log('Role name to save:', specialty.roleName)

    localStorage.setItem('selectedSpecialty', specialty.id)
    localStorage.setItem('selectedDoctor', specialty.doctorImage)
    localStorage.setItem('selectedRole', specialty.roleType)
    localStorage.setItem('selectedRoleName', SPECIALTY_LABELS[specialty.id]?.roleName || specialty.roleName)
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
          {specialties.map((specialty) => (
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
                <span className="specialty-id-badge">{specialty.id.toUpperCase()}</span>
                <h3>{SPECIALTY_LABELS[specialty.id]?.label}</h3>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default SpecialtySelection
