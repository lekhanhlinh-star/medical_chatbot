import './Sidebar.css'

function Sidebar({ isVisible, onSelectCharacter }) {
  // Get selected specialty from localStorage
  const selectedSpecialty = localStorage.getItem('selectedSpecialty') || 'gdm'
  
  // Define characters for each specialty
  const charactersBySpecialty = {
    ppd: [
      { src: '/avatars/pharmacist.png', alt: '藥師', role: 'pharmacist', gender: 'male' },
      { src: 'https://img.freepik.com/premium-photo/portrait-smiling-young-asian-doctor-hospital-hallway_917313-8837.jpg', alt: '精神科醫師', role: 'psychiatrist', gender: 'male' },
      { src: '/avatars/counselor.png', alt: '諮商心理師', role: 'counselor', gender: 'female' },
      { src: '/avatars/social_worker.png', alt: '社工師', role: 'social_worker', gender: 'female' }
    ],
    gdm: [
      { src: '/avatars/pharmacist.png', alt: '藥師', role: 'pharmacist', gender: 'male' },
      { src: '/avatars/dietitian.png', alt: '營養師', role: 'dietitian', gender: 'female' }
    ],
    gdm2: [
      { src: '/avatars/pharmacist.png', alt: '藥師', role: 'pharmacist', gender: 'male' },
      { src: '/avatars/dietitian.png', alt: '營養師', role: 'dietitian', gender: 'female' }
    ],
    ckd: [
      { src: '/avatars/pharmacist.png', alt: '藥師', role: 'pharmacist', gender: 'male' },
      { src: '/avatars/dietitian.png', alt: '營養師', role: 'dietitian', gender: 'female' }
    ]
  }
  
  // Get characters for current specialty
  const characters = charactersBySpecialty[selectedSpecialty === 'ckd2' ? 'ckd' : selectedSpecialty] || charactersBySpecialty.gdm

  return (
    <aside className={`sidebar ${isVisible ? '' : 'hidden'}`}>
      <h2>選擇要諮商的虛擬醫事人員</h2>
      <div className="character-list">
        {characters.map((char, index) => (
          <div
            key={index}
            className="character-item"
            onClick={() => onSelectCharacter(char.src, char.role, char.gender, char.alt)}
          >
            <img
              src={char.src}
              alt={char.alt}
              className="thumbnail"
            />
            <p className="character-name">{char.alt}</p>
          </div>
        ))}
      </div>
    </aside>
  )
}

export default Sidebar
