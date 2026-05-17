import { LogOut } from 'lucide-react'
import './SpecialtySelection.css'

function SpecialtySelection({ onSelect, onLogout }) {
  const specialties = [
    {
      id: 'gdm',
      title: 'GDM: å¦Šå¨ æœŸç³–å°¿ç—…æ•™æ¡ˆ',
      image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/man-working-as-pharmacist.jpg',
      doctorImage: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/man-working-as-pharmacist.jpg',
      roleName: 'è—¥å¸«',
      roleType: 'pharmacist',
      roleGender: 'male'
    },
    {
      id: 'ppd',
      title: 'PPD: ç”¢å¾Œæ†‚é¬±ç—‡æ•™æ¡ˆ',
      image: 'https://img.freepik.com/premium-photo/portrait-smiling-young-asian-doctor-hospital-hallway_917313-8837.jpg',
      doctorImage: 'https://img.freepik.com/premium-photo/portrait-smiling-young-asian-doctor-hospital-hallway_917313-8837.jpg',
      roleName: 'ç²¾ç¥žç§‘é†«å¸«',
      roleType: 'psychiatrist',
      roleGender: 'male'
    },
    {
      id: 'ckd',
      title: 'CKD: æ…¢æ€§è…Žè‡Ÿç—…æ•™æ¡ˆ',
      image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/dietitian.png',
      doctorImage: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/dietitian.png',
      roleName: 'ç‡Ÿé¤Šå¸«',
      roleType: 'dietitian',
      roleGender: 'female'
    }
  ]

  const SPECIALTY_LABELS = {
    gdm: { label: '妊娠期糖尿病教案', roleName: '藥師' },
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
        <h1>é¸æ“‡è·¨é ˜åŸŸåœ˜éšŠåˆä½œç…§è­·æ•™æ¡ˆ</h1>

        <p className="specialty-subtitle">跨領域團隊合作照護教案</p>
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
