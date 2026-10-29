const configs = {
  gdm: [import.meta.env.VITE_DID_AGENT_ID_GDM, import.meta.env.VITE_DID_CLIENT_KEY_GDM],
  gdm2: [import.meta.env.VITE_DID_AGENT_ID_GDM2, import.meta.env.VITE_DID_CLIENT_KEY_GDM2],
  ppd: [import.meta.env.VITE_DID_AGENT_ID_PPD, import.meta.env.VITE_DID_CLIENT_KEY_PPD],
  ckd: [import.meta.env.VITE_DID_AGENT_ID_CKD, import.meta.env.VITE_DID_CLIENT_KEY_CKD],
  ckd2: [import.meta.env.VITE_DID_AGENT_ID_CKD2, import.meta.env.VITE_DID_CLIENT_KEY_CKD2]
}
export function getPatientStreamConfig(id) {
  const [agentId, clientKey] = configs[id] || []
  return { agentId, clientKey }
}
