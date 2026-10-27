import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

const COOKIE = '__Host-medical_session'
const LIFETIME = 8 * 60 * 60
const digest = value => createHash('sha256').update(value).digest()
const equals = (a, b) => timingSafeEqual(digest(a), digest(b))

function cookie(value, age) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`
}

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store')
  const username = process.env.APP_LOGIN_USERNAME
  const password = process.env.APP_LOGIN_PASSWORD
  const secret = process.env.APP_SESSION_SECRET
  if (!username || !password || !secret) return res.status(503).json({ error: '登入設定尚未完成，請聯絡管理員。' })

  const sign = value => createHmac('sha256', secret).update(value).digest('base64url')
  const version = digest(`${username}\0${password}`).toString('base64url')
  if (req.method === 'GET') {
    const raw = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1)
    try {
      if (!raw || raw.length > 4096) throw new Error('No session')
      const [payload, signature, extra] = raw.split('.')
      if (!payload || !signature || extra || !equals(signature, sign(payload))) throw new Error('Invalid session')
      const data = JSON.parse(Buffer.from(payload, 'base64url').toString())
      if (data.u !== username || data.v !== version || !Number.isFinite(data.exp) || data.exp <= Date.now()) throw new Error('Expired session')
      return res.status(200).json({ authenticated: true, username })
    } catch {
      return res.status(200).json({ authenticated: false })
    }
  }

  const origin = req.headers.origin
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.host) throw new Error('Invalid origin')
    } catch { return res.status(403).json({ error: 'Forbidden' }) }
  }
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', cookie('', 0))
    return res.status(200).json({ success: true })
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, DELETE')
    return res.status(405).json({ error: 'Method not allowed' })
  }
  let body
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body } catch { return res.status(400).json({ error: 'Invalid request' }) }
  if (!body || typeof body.username !== 'string' || typeof body.password !== 'string' || body.username.length > 256 || body.password.length > 1024) return res.status(400).json({ error: 'Invalid request' })
  const validUsername = equals(body.username, username)
  const validPassword = equals(body.password, password)
  if (!validUsername || !validPassword) return res.status(401).json({ error: '帳號或密碼錯誤，請重新輸入' })
  const payload = Buffer.from(JSON.stringify({ u: username, exp: Date.now() + LIFETIME * 1000, v: version })).toString('base64url')
  res.setHeader('Set-Cookie', cookie(`${payload}.${sign(payload)}`, LIFETIME))
  return res.status(200).json({ success: true, username })
}
