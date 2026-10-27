import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import handler from '../api/login.js'

function configure(user='site-a',pass='test-password-a',secret='session-secret-a') {
  process.env.APP_LOGIN_USERNAME=user
  process.env.APP_LOGIN_PASSWORD=pass
  process.env.APP_SESSION_SECRET=secret
}
function request(method,body,headers={}) {
  const res={code:200,headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(body){this.body=body;return this}}
  handler({method,body,headers:{host:'site.test',...headers}},res)
  return res
}
function login() { return request('POST',{username:process.env.APP_LOGIN_USERNAME,password:process.env.APP_LOGIN_PASSWORD}) }
const session = res => res.headers['Set-Cookie'].split(';')[0]

test('only configured account accepted; signed session and logout work',()=>{
  configure()
  assert.equal(request('GET').body.authenticated,false)
  assert.equal(request('POST',{username:'other-site',password:'test-password-a'}).code,401)
  assert.equal(request('POST',{username:'site-a',password:'incorrect'}).code,401)
  const success=login()
  assert.equal(success.code,200)
  assert.match(success.headers['Set-Cookie'],/HttpOnly; Secure; SameSite=Lax/)
  assert.equal(request('GET',null,{cookie:session(success)}).body.authenticated,true)
  assert.equal(request('GET',null,{cookie:session(success)+'tampered'}).body.authenticated,false)
  const logout=request('DELETE')
  assert.match(logout.headers['Set-Cookie'],/Max-Age=0/)
  assert.equal(success.headers['Cache-Control'],'private, no-store')
})
test('sessions isolated between projects and invalidated by credential changes',()=>{
  configure()
  const cookie=session(login())
  configure('site-b','test-password-b','session-secret-b')
  assert.equal(request('GET',null,{cookie}).body.authenticated,false)
  assert.equal(request('POST',{username:'site-a',password:'test-password-a'}).code,401)
  configure('site-a','changed-password','session-secret-a')
  assert.equal(request('GET',null,{cookie}).body.authenticated,false)
})
test('expired sessions rejected; invalid origin and requests rejected',()=>{
  configure()
  const first=session(login()).split('=')[1].split('.')[0]
  const data=JSON.parse(Buffer.from(first,'base64url').toString())
  data.exp=Date.now()-1000
  const payload=Buffer.from(JSON.stringify(data)).toString('base64url')
  const signature=createHmac('sha256',process.env.APP_SESSION_SECRET).update(payload).digest('base64url')
  assert.equal(request('GET',null,{cookie:'__Host-medical_session='+payload+'.'+signature}).body.authenticated,false)
  assert.equal(request('POST',{username:'site-a',password:'test-password-a'},{origin:'https://other.test'}).code,403)
  assert.equal(request('POST','{invalid').code,400)
  assert.equal(request('PUT').code,405)
  delete process.env.APP_LOGIN_PASSWORD
  assert.equal(request('POST',{}).code,503)
})
