import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepare,grade} from './orbit.mjs'
function fill(plan){
 const f=structuredClone(plan)
 for(const role of ['tech','visual']){
  f[role].reviewer=role
  for(const r of f[role].scores){r.score=r.max;r.evidence='fixture'}
 }
 f.user.firstImpression=[...f.user.presentation].reverse()
 for(const p of f.user.pairs)p.vote='tie'
 f.user.purchase='none'
 for(const t of f.user.tasks)Object.assign(t,{success:true,seconds:5,misclicks:0})
 return f
}
for(const [mode,n] of [['heat',5],['final',3],['duel',2]])test(mode,()=>{
 for(let i=0;i<40;i++){
  const {key,sheets}=prepare(mode)
  assert.equal(Object.keys(sheets).length,mode==='heat'?1:2)
  for(const s of Object.values(sheets)){
   const {pairs,tasks}=s.user
   assert.equal(new Set(pairs.map(p=>[p.left,p.right].sort().join())).size,n*(n-1)/2)
   assert.equal(tasks.length,n*(mode==='heat'?8:4))
   const {result}=grade(s,fill(s))
   for(const id of Object.keys(key)){
    if(n>2)assert.equal(pairs.filter(p=>p.left===id).length,(n-1)/2)
    assert.equal(result[id].points,200)
    assert.equal(result[id].votes,(n-1)/2)
    assert(result[id].core)
   }
  }
 }
})
const s=Object.values(prepare('heat').sheets)[0]
for(const [name,alter] of Object.entries({
 missing:f=>f.tech.scores[0].score=null,
 overflow:f=>f.visual.scores[0].score=21,
 duplicate:f=>f.tech.reviewer=f.visual.reviewer,
 tamper:f=>f.visual.scores[0].max=500,
 vote:f=>f.user.pairs[0].vote='other',
 ranking:f=>f.user.firstImpression=null,
 evidence:f=>f.tech.scores[0].evidence=' ',
 omitted:f=>f.user.tasks.pop()
}))test(name,()=>{const f=fill(s);alter(f);assert.throws(()=>grade(s,f))})
test('core failure excludes even perfect scores',()=>{
 const f=fill(s),t=f.user.tasks[0];t.success=false
 const r=grade(s,f).result[t.id]
 assert.equal(r.points,200);assert.equal(r.core,false)
})
