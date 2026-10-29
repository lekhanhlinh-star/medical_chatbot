// Each chat room owns its manager. Never share a WebRTC session between cases.
export function createPatientStream({ agentId, clientKey, video, onState, onVideo, onError }, createManager) {
  let manager
  let pending
  let disposed = false
  let connected = false
  const notify = callback => value => { if (!disposed) callback?.(value) }
  const connect = () => {
    if (disposed) return Promise.reject(new Error('Stream closed'))
    if (connected) return Promise.resolve(manager)
    if (pending) return pending
    pending = (async () => {
      if (!agentId || !clientKey) throw new Error('Missing patient streaming configuration')
      onState?.('connecting')
      const factory = createManager || (await import('@d-id/client-sdk')).createAgentManager
      const current = await factory(agentId, {
        auth: { type: 'key', clientKey },
        streamOptions: { compatibilityMode: 'auto', streamWarmup: true, fluent: false },
        callbacks: {
          onSrcObjectReady: stream => {
            if (disposed) return
            video.srcObject = stream
            video.play().catch(() => {}) // The visible unmute control handles autoplay restrictions.
          },
          onConnectionStateChange: state => {
            if (disposed) return
            connected = state === 'connected'
            onState?.(state)
          },
          onVideoStateChange: notify(onVideo),
          onError: notify(onError)
        }
      })
      manager = current
      if (disposed) { await current.disconnect(); throw new Error('Stream closed') }
      await current.connect()
      if (disposed) { await current.disconnect(); throw new Error('Stream closed') }
      connected = true
      onState?.('connected')
      return current
    })().catch(async error => {
      connected = false
      if (manager) { await manager.disconnect().catch(() => {}); manager = null }
      if (!disposed) { onState?.('fail'); onError?.(error) }
      throw error
    }).finally(() => { pending = null })
    return pending
  }
  return {
    connect,
    async speak(text) {
      const current = await connect()
      if (disposed) throw new Error('Stream closed')
      await current.speak({ type: 'text', input: text })
    },
    async disconnect() {
      disposed = true
      connected = false
      if (manager) await manager.disconnect().catch(() => {})
      video.srcObject = null
    }
  }
}
