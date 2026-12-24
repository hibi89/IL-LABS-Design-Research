import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession,routes} from './core.mjs'
import {mount} from './main.mjs'
const {agents,requests,run,baseline,now}=createSession().read()
test('fixed totals and unique agent ids',()=>{
  assert.equal(agents.length,baseline.agents.total)
  assert.equal(new Set(agents.map(a=>a.id)).size,agents.length)
  for(const status of ['waiting','running','error','stopped'])
    assert.equal(agents.filter(a=>a.status===status).length,baseline.agents[status])
  assert.ok(agents.every(a=>Number.isSafeInteger(a.cents)&&a.cents>=0))
  assert.equal(agents.reduce((n,a)=>n+a.cents,0),428652)
  assert.equal(Math.round(baseline.monthly.cost*100),428652)
  assert.deepEqual(baseline.daily,{completed:12847,successRatePercent:98.7})
  assert.equal(baseline.monthly.budget,6000)
  assert.equal(baseline.monthly.currency,'USD')
})
test('unique maxima, fault and downstream path',()=>{
  for(const ns of [agents.map(a=>a.cents),run.steps.filter(s=>s.status==='done').map(s=>s.ms)])
    assert.equal(ns.filter(n=>n===Math.max(...ns)).length,1)
  assert.deepEqual(agents.filter(a=>a.status==='error').map(a=>a.id),[run.agentId])
  const seen=new Set(),blocked=new Set()
  for(const step of run.steps){
    assert.ok(!seen.has(step.id)&&step.parents.every(id=>seen.has(id)))
    assert.equal(step.parents.some(id=>blocked.has(id)),step.status==='blocked')
    if(step.status!=='done')blocked.add(step.id)
    seen.add(step.id)
  }
  assert.equal(run.steps.filter(s=>s.status==='failed').length,1)
  assert.ok(blocked.size>1&&run.steps.some(s=>s.parents.length>1))
  assert.ok(run.steps.some(s=>run.steps.filter(t=>t.parents.includes(s.id)).length>1))
})
test('seven distinct live requests for both waiting agents',()=>{
  assert.equal(requests.length,baseline.pendingApprovals)
  assert.equal(new Set(requests.map(r=>r.id)).size,7)
  assert.ok(requests.every(r=>r.status==='pending'&&r.expiresAt>now))
  assert.deepEqual(new Set(requests.map(r=>r.agentId)),new Set(agents.filter(a=>a.status==='waiting').map(a=>a.id)))
})
test('terminal actions, replay and reset',()=>{
  for(const status of ['approved','rejected','cancelled']){
    const s=createSession(),before=s.read(),id=requests[0].id
    assert.equal(s.decide('?',status),'missing')
    assert.equal(s.decide(id,'pending'),'invalid')
    assert.equal(s.decide(id,'rejected','   '),'reason')
    assert.deepEqual(s.read(),before)
    assert.equal(s.decide(id,status,' 검토 '),'ok')
    assert.equal(s.decide(id,'approved'),'closed')
    assert.equal(s.read().events.length,1)
    assert.equal(s.read().requests[0].status,status)
    s.advance(7200000)
    assert.equal(s.read().events.length,7)
    s.reset()
    assert.deepEqual(s.read(),before)
  }
})
test('clock boundary and deterministic event order',()=>{
  const s=createSession(),r=requests[0]
  assert.throws(()=>s.advance(-1),RangeError)
  s.advance(r.expiresAt-now-1)
  assert.equal(s.read().requests[0].status,'pending')
  s.advance(1)
  assert.equal(s.decide(r.id,'approved'),'expired')
  s.advance(7200000)
  assert.deepEqual(s.read().events.map(e=>e.at),requests.map(r=>r.expiresAt).sort((a,b)=>a-b))
})
test('mock host routing, theme, history, isolation',()=>{
  const root={dataset:{}},win=Object.assign(new EventTarget(),{CustomEvent,location:{hash:''},
    history:{replaceState(a,b,hash){win.location.hash=hash}}})
  mount(win,root)
  const s=win.orbit,initial=s.read()
  for(const path of routes){s.navigate(path);assert.equal(root.dataset.route,path)}
  s.toggle()
  assert.equal(root.dataset.theme,'dark')
  win.location.hash='#/bad'
  win.dispatchEvent(new Event('hashchange'))
  assert.equal(root.dataset.route,routes[0])
  s.read().requests.pop()
  assert.equal(s.read().requests.length,7)
  s.reset()
  assert.deepEqual(s.read(),initial)
})
