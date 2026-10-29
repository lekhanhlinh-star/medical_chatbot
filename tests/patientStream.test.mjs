import test from 'node:test'
import assert from 'node:assert/strict'
import { createPatientStream } from '../src/services/patientStream.js'
const video = () => ({ srcObject: null, play: async () => {} })
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r }); return { promise, resolve } }

test('connection is shared within one room and streams exact backend answer', async () => {
  let created = 0, spoken, callbacks
  const media = video()
  const gate = deferred()
  const session = createPatientStream({ agentId: 'ckd2', clientKey: 'key', video: media }, async (id, options) => {
    created++; callbacks = options.callbacks
    assert.equal(id, 'ckd2')
    return { connect: () => gate.promise, disconnect: async () => {}, speak: async value => { spoken = value } }
  })
  const connecting = session.connect()
  const speaking = session.speak('我今年62歲。')
  gate.resolve()
  await Promise.all([connecting, speaking])
  callbacks.onSrcObjectReady('live-track')
  assert.equal(media.srcObject, 'live-track')
  assert.equal(created, 1)
  assert.deepEqual(spoken, { type: 'text', input: '我今年62歲。' })
  await session.disconnect()
  callbacks.onSrcObjectReady('late-track')
  assert.equal(media.srcObject, null)
  await assert.rejects(session.speak('late answer'), /closed/)
})

test('leaving a room while SDK loads disconnects late manager without connecting', async () => {
  const gate = deferred()
  let connects = 0, disconnects = 0
  const session = createPatientStream({ agentId: 'gdm', clientKey: 'key', video: video() }, () => gate.promise)
  const pending = session.connect()
  await session.disconnect()
  gate.resolve({ connect: async () => { connects++ }, disconnect: async () => { disconnects++ } })
  await assert.rejects(pending, /closed/)
  assert.equal(connects, 0)
  assert.ok(disconnects > 0)
})

test('network errors reach caller instead of being treated as successful speech', async () => {
  const session = createPatientStream({ agentId: 'ppd', clientKey: 'key', video: video() }, async () => ({
    connect: async () => {}, disconnect: async () => {}, speak: async () => { throw new Error('Failed to fetch') }
  }))
  await assert.rejects(session.speak('answer'), /Failed to fetch/)
  await session.disconnect()
})

test('failed connection can retry and rooms use separate managers', async () => {
  let attempts = 0
  const factory = async () => ({ connect: async () => { if (++attempts === 1) throw new Error('offline') }, disconnect: async () => {}, speak: async () => {} })
  const a = createPatientStream({ agentId: 'gdm', clientKey: 'key', video: video() }, factory)
  const b = createPatientStream({ agentId: 'ckd2', clientKey: 'key', video: video() }, factory)
  await assert.rejects(a.connect(), /offline/)
  await a.connect()
  await b.connect()
  assert.equal(attempts, 3)
  await Promise.all([a.disconnect(), b.disconnect()])
})
