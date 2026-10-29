// One D-ID manager per room; SDK owns stream/session IDs and WebRTC negotiation.
export function createPatientStream({ agentId, clientKey, video, onState, onVideo, onPresenter, onError }, createManager) {
  let manager
  let pending
  let disposed = false
  let connected = false
  let closing
  const expired = error => /(?:missing or invalid|invalid or missing) session_id|session.*expired|stream.*(?:not found|expired)/i.test(error?.message || '')
  const release = () => {
    if (!manager) return Promise.resolve()
    if (!closing) closing = Promise.resolve().then(() => manager.disconnect()).catch(() => {})
    return closing
  }
  const connect = () => {
    if (disposed) return Promise.reject(new Error('Stream closed'))
    if (pending) return pending
    if (connected) return Promise.resolve(manager)
    pending = (async () => {
      if (!agentId || !clientKey) throw new Error('Missing patient streaming configuration')
      onState?.('connecting')
      if (!manager) {
        const factory = createManager || (await import('@d-id/client-sdk')).createAgentManager
        manager = await factory(agentId, {
          auth: { type: 'key', clientKey },
          streamOptions: { compatibilityMode: 'auto', streamWarmup: true, fluent: false },
          callbacks: {
            onSrcObjectReady: stream => {
              if (disposed) return
              video.srcObject = stream
              if (stream) video.play().catch(() => {})
              return stream
            },
            onConnectionStateChange: state => {
              if (disposed) return
              connected = state === 'connected'
              if (!connected) onVideo?.('STOP')
              onState?.(state)
            },
            onVideoStateChange: state => { if (!disposed) onVideo?.(state) },
            onError: (error, context) => {
              if (disposed || expired(error)) return
              // SDK context includes auth headers; retain only safe request metadata.
              onError?.(error, { url: context?.url?.split('?')[0], method: context?.options?.method })
            }
          }
        })
        if (disposed) throw new Error('Stream closed')
        onPresenter?.(manager.agent?.presenter)
        await manager.connect()
      } else {
        // reconnect() closes the previous transport and keeps the SDK chat context.
        await manager.reconnect()
      }
      if (disposed) throw new Error('Stream closed')
      connected = true
      onState?.('connected')
      return manager
    })().catch(async error => {
      connected = false
      await release()
      manager = null
      closing = null
      if (!disposed) { onState?.('fail'); onError?.(error) }
      throw error
    }).finally(() => { pending = null })
    return pending
  }
  return {
    connect,
    async speak(text) {
      // D-ID's Speak demo requires at least three characters.
      if (!text || text.trim().length < 3) return
      let current = await connect()
      if (disposed) throw new Error('Stream closed')
      try {
        await current.speak({ type: 'text', input: text })
      } catch (error) {
        // Retry only an explicitly rejected expired session, never an ambiguous network failure.
        if (disposed || !expired(error)) throw error
        connected = false
        current = await connect()
        if (disposed) throw new Error('Stream closed')
        await current.speak({ type: 'text', input: text })
      }
    },
    async disconnect() {
      disposed = true
      connected = false
      video.srcObject = null
      // A pending SDK connect must finish before it can be safely closed.
      if (!pending) await release()
    }
  }
}
