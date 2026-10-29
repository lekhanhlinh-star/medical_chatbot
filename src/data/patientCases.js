const AVATAR_BASE = 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar'

// Keep public case names separate from the model IDs required by the backend.
export const PATIENT_CASES = [
  { id: 'gdm', title: '妊娠期糖尿病教案', avatar: 'GDM_patient.png', roleName: '藥師', roleType: 'pharmacist', roleGender: 'female' },
  { id: 'gdm2', title: '妊娠期糖尿病教案2', avatar: 'GDM2_patient.png', roleName: '藥師', roleType: 'pharmacist', roleGender: 'female' },
  { id: 'ppd', title: '產後憂鬱症教案', avatar: 'PPD_patient.png', roleName: '精神科醫師', roleType: 'psychiatrist', roleGender: 'female' },
  { id: 'ckd', title: '慢性腎臟病教案', avatar: 'CKD_patient.png', roleName: '營養師', roleType: 'dietitian', roleGender: 'male' },
  { id: 'ckd2', title: '慢性腎臟病教案2', avatar: 'CKD2_patient.png', roleName: '營養師', roleType: 'dietitian', roleGender: 'female' }
].map(({ avatar, ...patientCase }) => ({
  ...patientCase,
  image: `${AVATAR_BASE}/${avatar}`,
  doctorImage: `${AVATAR_BASE}/${avatar}`
}))

export function getPatientCase(id) {
  return PATIENT_CASES.find(patientCase => patientCase.id === id) || PATIENT_CASES[0]
}
