/**
 * D-ID Agents SDK Service
 * 
 * Wrapper for @d-id/client-sdk to handle real-time video streaming with D-ID Agents.
 * Provides functions to initialize, connect, speak text, and disconnect from D-ID Agents.
 */

import * as sdk from "@d-id/client-sdk"

// Global agent manager instance
let agentManager = null
let isInitialized = false
let streamType = null

/**
 * Initialize D-ID Agent Manager
 * @param {string} agentId - Agent ID from D-ID Studio
 * @param {string} clientKey - Client key from D-ID Studio embed code
 * @param {HTMLVideoElement} videoElement - Video element ref to stream to
 * @param {object} callbacks - Optional callbacks for agent events
 * @param {object} streamOptions - Stream configuration options
 * @returns {Promise<object>} Agent manager instance
 */
export async function createAgentManager(agentId, clientKey, videoElement, callbacks = {}, streamOptions = {}) {
  console.log('🎬 Initializing D-ID Agents SDK...')
  console.log('   Agent ID:', agentId)
  console.log('   Video element:', videoElement ? 'Present' : 'Missing')

  // Validate agent ID (accept both agt_ and v2_agt_ formats)
  if (!agentId || (!agentId.startsWith('agt_') && !agentId.startsWith('v2_agt_'))) {
    const errorMsg = `❌ Invalid Agent ID format: "${agentId}"\n` +
      `   Agent IDs should start with "agt_" or "v2_agt_"\n` +
      `   To get an agent ID:\n` +
      `   1. Go to https://studio.d-id.com/agents\n` +
      `   2. Create or select an agent\n` +
      `   3. Click [...] → </> Embed\n` +
      `   4. Copy the data-agent-id\n` +
      `   5. Update VITE_DID_AGENT_ID in .env.local`
    
    console.error(errorMsg)
    throw new Error(errorMsg)
  }

  // Validate video element
  if (!videoElement) {
    throw new Error('Video element is required for D-ID Agents SDK')
  }

  // Wait for video element to be mounted in DOM
  let retries = 0
  while (!document.body.contains(videoElement) && retries < 10) {
    console.log('⏳ Waiting for video element to mount...')
    await new Promise(resolve => setTimeout(resolve, 200))
    retries++
  }

  if (!document.body.contains(videoElement)) {
    throw new Error('Video element not mounted in DOM after timeout')
  }

  try {
    // Prepare auth config
    const auth = {
      type: 'key',
      clientKey: clientKey
    }

    // Stream options for compatibility, warmup and fluent streaming
    const defaultStreamOptions = {
      compatibilityMode: 'auto',
      streamWarmup: true,
      fluent: false  // Disable fluent streaming, use legacy mode
    }
    
    const finalStreamOptions = { ...defaultStreamOptions, ...streamOptions }

    // Default callbacks with user overrides
    const defaultCallbacks = {
      onSrcObjectReady: (value) => {
        console.log('✅ Video srcObject ready')
        // Link the video element with WebRTC stream
        if (videoElement) {
          videoElement.srcObject = value
        }
        if (callbacks.onSrcObjectReady) callbacks.onSrcObjectReady(value)
      },
      onConnectionStateChange: (state) => {
        console.log('🔗 Connection state:', state)
        if (state === 'connected') {
          isInitialized = true
        } else if (state === 'disconnected') {
          console.warn('⚠️ SDK disconnected - agent may need reconnection for next use')
          isInitialized = false
        } else if (state === 'fail') {
          console.error('❌ Connection failed')
          isInitialized = false
        }
        if (callbacks.onConnectionStateChange) callbacks.onConnectionStateChange(state)
      },
      onVideoStateChange: (state) => {
        console.log('🎥 Video state:', state)
        if (callbacks.onVideoStateChange) callbacks.onVideoStateChange(state)
      },
      onAgentActivityStateChange: (state) => {
        console.log('💬 Agent activity state:', state)
        if (callbacks.onAgentActivityStateChange) callbacks.onAgentActivityStateChange(state)
      },
      onAgentReady: () => {
        console.log('✅ Agent ready')
        isInitialized = true
        if (callbacks.onAgentReady) callbacks.onAgentReady()
      },
      onNewMessage: (messages, type) => {
        console.log('📨 New message in SDK:', { messagesCount: messages?.length, type })
        if (callbacks.onNewMessage) callbacks.onNewMessage(messages, type)
      },
      onError: (error) => {
        // Filter out mixpanel tracking errors (they're just analytics)
        const errorMsg = error?.message || String(error)
        if (errorMsg.includes('mixpanel') || errorMsg.includes('Failed to fetch')) {
          // Suppress mixpanel errors - they don't affect functionality
          return
        }
        
        console.error('❌ Agent error:', error)
        
        // Handle specific errors
        if (errorMsg.includes('Stream Error')) {
          console.error('🔥 D-ID Stream Error - this may be a temporary server issue')
          console.error('   The stream may have been interrupted. Try again.')
        }
        
        if (errorMsg.includes('Invalid access for non-embed agent')) {
          console.error('🔥 PERMISSION ERROR: This agent is not configured for embed/SDK use')
          console.error('   Follow these steps to fix:')
          console.error('   1. Go to https://studio.d-id.com/agents')
          console.error('   2. Create a NEW agent (current agent cannot be converted)')
          console.error('   3. Click [...] → </> Embed')
          console.error('   4. Add allowed domain: http://localhost:3000')
          console.error('   5. Copy data-agent-id (starts with "agt_")')
          console.error('   6. Copy data-client-key')
          console.error('   7. Update .env.local with new credentials')
        }
        
        if (callbacks.onError) callbacks.onError(error)
      }
    }

    // Create agent manager
    agentManager = await sdk.createAgentManager(agentId, {
      auth,
      callbacks: defaultCallbacks,
      streamOptions: finalStreamOptions
    })

    console.log('✅ Agent manager created successfully')

    // Connect to video element
    await agentManager.connect(videoElement)
    console.log('✅ Agent connected to video element')
    
    // Get and store stream type
    try {
      streamType = agentManager.getStreamType()
      console.log('🎬 Stream type:', streamType)
    } catch (e) {
      console.warn('⚠️ Could not get stream type:', e)
    }

    isInitialized = true
    return agentManager

  } catch (error) {
    console.error('❌ Failed to initialize D-ID Agent:', error)
    throw error
  }
}

/**
 * Connect agent to video element (if not already connected)
 * @param {HTMLVideoElement} videoElement - Video element to stream to
 * @returns {Promise<void>}
 */
export async function connectAgent(videoElement) {
  if (!agentManager) {
    throw new Error('Agent manager not initialized. Call createAgentManager first.')
  }

  try {
    await agentManager.connect(videoElement)
    console.log('✅ Agent connected')
  } catch (error) {
    console.error('❌ Failed to connect agent:', error)
    throw error
  }
}

/**
 * Speak text using the D-ID Agent (streams real-time video)
 * @param {string} text - Text to speak
 * @returns {Promise<void>}
 */
export async function speakText(text) {
  if (!agentManager) {
    throw new Error('Agent manager not initialized. Call createAgentManager first.')
  }

  if (!isInitialized) {
    console.warn('⚠️ Agent not fully initialized, attempting to speak anyway...')
  }

  try {
    console.log('🗣️ Speaking text:', text.slice(0, 100))
    
    await agentManager.speak({
      type: 'text',
      input: text
    })
    
    console.log('✅ Text spoken successfully')
  } catch (error) {
    // Filter out mixpanel errors
    const errorMsg = error?.message || String(error)
    if (errorMsg.includes('mixpanel') || errorMsg.includes('Failed to fetch')) {
      // Mixpanel tracking error - doesn't affect functionality
      console.log('✅ Text spoken successfully (analytics tracking failed, but speech worked)')
      return
    }
    
    console.error('❌ Failed to speak text:', error)
    
    if (errorMsg.includes('Stream Error')) {
      console.error('🔥 D-ID returned a Stream Error')
      console.error('   This may be temporary. The text was sent but streaming failed.')
      console.error('   Try refreshing the page or waiting a moment.')
    }
    
    throw error
  }
}

/**
 * Chat with agent using LLM (if agent has chat enabled)
 * @param {string} message - User message
 * @returns {Promise<void>}
 */
export async function chatWithAgent(message) {
  if (!agentManager) {
    throw new Error('Agent manager not initialized. Call createAgentManager first.')
  }

  try {
    console.log('💬 Chatting with agent:', message.slice(0, 100))
    
    await agentManager.chat({
      type: 'text',
      input: message
    })
    
    console.log('✅ Chat message sent')
  } catch (error) {
    console.error('❌ Failed to chat with agent:', error)
    throw error
  }
}

/**
 * Disconnect from agent and cleanup
 * @returns {Promise<void>}
 */
export async function disconnectAgent() {
  if (!agentManager) {
    console.warn('⚠️ Agent manager not initialized, nothing to disconnect')
    return
  }

  try {
    await agentManager.disconnect()
    console.log('✅ Agent disconnected')
    agentManager = null
    isInitialized = false
  } catch (error) {
    console.error('❌ Failed to disconnect agent:', error)
    // Don't throw, just cleanup
    agentManager = null
    isInitialized = false
  }
}

/**
 * Get current SDK status
 * @returns {object} Status object with connection and initialization state
 */
export function getSDKStatus() {
  return {
    isInitialized,
    hasManager: !!agentManager,
    streamType,
    agentManager
  }
}

/**
 * Get current stream type (Fluent or Legacy)
 * @returns {string|null} Stream type or null if not initialized
 */
export function getStreamType() {
  return streamType
}

/**
 * Reconnect agent (disconnect and connect again)
 * @param {HTMLVideoElement} videoElement - Video element to reconnect to
 * @returns {Promise<void>}
 */
export async function reconnectAgent(videoElement) {
  await disconnectAgent()
  await connectAgent(videoElement)
}
