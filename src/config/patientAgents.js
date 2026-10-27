export function createPatientAgents(env) {
  return [
    { key: 'ckd', label: '慢性腎臟病 · 病患 1', name: 'CKD Patient', image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/CKD_patient.png', id: env.VITE_DID_AGENT_ID_CKD, clientKey: env.VITE_DID_CLIENT_KEY_CKD },
    { key: 'ppd', label: '產後憂鬱症 · 病患 1', name: 'PPD Patient', image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/PPD_patient.png', id: env.VITE_DID_AGENT_ID_PPD, clientKey: env.VITE_DID_CLIENT_KEY_PPD },
    { key: 'gdm2', label: '妊娠期糖尿病（二） · 病患 1', name: 'GDM2 Patient', image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/GDM2_patient.png', id: env.VITE_DID_AGENT_ID_GDM2, clientKey: env.VITE_DID_CLIENT_KEY_GDM2 },
    { key: 'gdm', label: '妊娠期糖尿病 · 病患 1', name: 'GDM Patient', image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/GDM_patient.png', id: env.VITE_DID_AGENT_ID_GDM, clientKey: env.VITE_DID_CLIENT_KEY_GDM },
    { key: 'ckd_alt', label: '慢性腎臟病 · 病患 2', name: 'CKD Patient', image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/CKD_patient.png', id: env.VITE_DID_AGENT_ID_CKD_ALT, clientKey: env.VITE_DID_CLIENT_KEY_CKD_ALT },
    { key: 'ppd_alt', label: '產後憂鬱症 · 病患 2', name: 'PPD Patient', image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/PPD_patient.png', id: env.VITE_DID_AGENT_ID_PPD_ALT, clientKey: env.VITE_DID_CLIENT_KEY_PPD_ALT },
    { key: 'gdm2_alt', label: '妊娠期糖尿病（二） · 病患 2', name: 'GDM2 Patient', image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/GDM2_patient.png', id: env.VITE_DID_AGENT_ID_GDM2_ALT, clientKey: env.VITE_DID_CLIENT_KEY_GDM2_ALT },
    { key: 'gdm_alt', label: '妊娠期糖尿病 · 病患 2', name: 'GDM Patient', image: 'https://ai-runpod-audio-1.s3.ap-southeast-2.amazonaws.com/avatar/GDM_patient.png', id: env.VITE_DID_AGENT_ID_GDM_ALT, clientKey: env.VITE_DID_CLIENT_KEY_GDM_ALT },
  ]
}

export const patientAgents = createPatientAgents(import.meta.env || {})
