import test from 'node:test'
import assert from 'node:assert/strict'
import {createAdmin} from './admin.mjs'
test('counts, role and receipt before retry',()=>{
 const c=createAdmin(),start=c.read()
 assert.equal(start.agents.reduce((v,a)=>v+a.count,0),12847)
 assert.equal(start.agents.reduce((v,a)=>v+a.cents,0),428652)
 assert.equal(start.audit,null)
 const q={id:start.agents[0].id,command:'pause',confirm:true}
 assert.equal(c.act('command',q),'forbidden')
 c.act('role',{role:'operator'})
 assert.equal(c.act('command',{...q,confirm:false}),'confirm')
 assert.equal(c.act('command',q),'ok')
 assert.equal(c.read().agents[0].status,'running')
 assert.equal(c.act('command',q),'check_first')
 assert.equal(c.act('poll',q),'ok')
 assert.equal(c.read().agents[0].status,'stopped')
 assert.equal(c.act('command',{...q,command:'resume'}),'ok')
 c.act('role',{role:'viewer'})
 assert.equal(c.act('poll',q),'forbidden')
 c.reset();assert.deepEqual(c.read(),start)
})
test('invalid connection, changed settings and role switch cannot commit',()=>{
 const c=createAdmin(),s=c.read().settings
 c.act('role',{role:'admin'})
 const x={...s,connection:'연결 장애 예시'}
 assert.equal(c.act('test',{settings:x}),'unreachable')
 assert.equal(c.act('apply',{settings:x}),'test_first')
 assert.deepEqual(c.read().settings,s)
 x.connection='검증 수집기'
 assert.equal(c.act('test',{settings:x}),'ok')
 x.budget=7500
 assert.equal(c.act('apply',{settings:x}),'test_first')
 assert.equal(c.act('test',{settings:x}),'ok')
 assert.equal(c.act('apply',{settings:x}),'ok')
 assert.deepEqual(c.read().settings,x)
 assert.equal(c.read().audit,null)
 c.act('role',{role:'auditor'})
 assert.equal(c.act('apply',{settings:x}),'forbidden')
 assert.equal(c.read().audit[0].event,'설정 적용')
})
