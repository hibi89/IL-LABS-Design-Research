import {createSession} from '../starter/core.mjs'
import assert from 'node:assert/strict'
// Private evaluation inputs only. Never send generated keys to production sessions.
export function variant(index){
 assert(Number.isInteger(index)&&index>=0&&index<5)
 const state=createSession().read()
 const {agents,requests,run}=state
 const pool=agents.filter(a=>a.status==='running'||a.status==='error')
 const original=pool.map(a=>a.cents)
 const start=pool.findIndex(a=>a.status==='error')
 const swap=(a,b,k)=>{[a[k],b[k]]=[b[k],a[k]]}
 const fault=pool[(start+index)%pool.length]
 swap(pool[start],fault,'status')

 // Keep the failing workflow an invoice check, vary team and identity.
 pool.forEach((a,i)=>{a.name='송장 대조 '+String.fromCharCode(65+i)+'팀'})
 run.agentId=fault.id
 pool.forEach((a,i)=>{a.cents=original[(i-index+pool.length)%pool.length]})
 const steps=run.steps.filter(s=>s.status==='done')
 const durations=steps.map(s=>s.ms)
 steps.forEach((s,i)=>{s.ms=durations[(i+index)%steps.length]})


 return state
}
