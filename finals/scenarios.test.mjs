import test from 'node:test'
import assert from 'node:assert/strict'
import {createLedger,createIncident} from './scenarios.mjs'
import {createSession} from '../starter/core.mjs'
test('charges reconcile to every agent and usage line',()=>{
 const {charges,budgetCents,exceptions}=createLedger()
 const sum=a=>a.reduce((n,x)=>n+x.cents,0)
 assert.equal(charges.length,72)
 assert.equal(new Set(charges.map(x=>x.runId)).size,72)
 assert.equal(sum(charges),428652)
 assert.equal(budgetCents-sum(charges),171348)
 assert(exceptions.every(x=>x.cents===null))
 for(const a of createSession().read().agents)assert.equal(sum(charges.filter(x=>x.agentId===a.id)),a.cents)
 for(const c of charges){
  assert.equal(sum(c.items),c.cents)
  for(const x of c.items)assert.equal(x.rate*x.quantity,x.cents)
 }
})
test('prior effects, approval and verification gate new execution',()=>{
 const s=createIncident(),first=s.read()
 for(const a of ['resume','request'])assert.equal(s.act(a),'check_first')
 assert.equal(s.act('inspect'),'ok')
 assert.equal(s.act('resume'),'needs_approval')
 assert.equal(s.act('request'),'ok')
 assert.equal(s.act('approve'),'forbidden')
 assert.equal(s.act('resume'),'needs_approval')
 assert.equal(s.act('approve','approver'),'ok')
 assert.equal(s.act('resume','approver'),'forbidden')
 assert.equal(s.act('resume'),'ok')
 assert.equal(s.act('resume'),'busy')
 assert.equal(s.read().attempts.length,1)
 assert.equal(s.read().attempts[0].parent,first.run.id)
 assert.deepEqual(s.read().run,first.run)
 assert.equal(s.act('verify'),'ok')
 assert.equal(s.act('resume'),'closed')
 s.reset()
 assert.deepEqual(s.read(),first)
})
test('rejection cannot become approval on replay',()=>{
 const s=createIncident()
 s.act('inspect');s.act('request');s.act('deny','approver')
 assert.equal(s.act('approve','approver'),'not_pending')
 assert.equal(s.act('resume'),'needs_approval')
 assert.equal(s.read().attempts.length,0)
})
