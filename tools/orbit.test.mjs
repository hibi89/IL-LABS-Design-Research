import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepare,grade} from './orbit.mjs'
function fill(plan){
 const f=structuredClone(plan)
 for(const role of ['tech','visual']){
  f[role].reviewer=role
  for(const r of f[role].scores){r.score=r.max;r.evidence='fixture'}
 }
 for(const c of f.tech.checks)Object.assign(c,{passed:true,evidence:'fixture'})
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
test('core failure preserves design and requests retest',()=>{
 const f=fill(s),t=f.user.tasks[0];t.success=false
 const r=grade(s,f).result[t.id]
 assert.equal(r.points,200);assert.equal(r.core,false);assert.equal(r.design,160);assert.equal(r.next,'FIX_AND_RETEST')
})
test('technical finding leaves design intact',()=>{
 const f=fill(s),c=f.tech.checks[0]
 c.passed=false
 const r=grade(s,f).result[c.id]
 assert.equal(r.next,'FIX_AND_RETEST')
 assert.equal(r.design,160)
 assert.equal(r.technical,40)
 c.passed=null
 assert.throws(()=>grade(s,f))
})
test('separate retest preserves original findings',()=>{
 const f=fill(s),c=f.tech.checks[0]
 c.passed=false
 const before=grade(s,f)
 c.passed=true
 assert.equal(grade(s,f).result[c.id].next,'REVIEW')
 assert.equal(before.result[c.id].next,'FIX_AND_RETEST')
})
import {assess} from './concept.mjs'
import concept from '../records/orbit-01/concept.json' with {type:'json'}
test('owner choice never inferred, disagreement is explicit',()=>{
 const a=structuredClone(concept)
 Object.assign(a,{preference:null,decision:null,observations:[],reason:''})
 assert.equal(assess(a).status,'WAIT_OWNER')
 a.preference='02'
 assert.equal(assess(a).status,'COMPARE_TRADEOFFS')
 a.decision='02'
 assert.throws(()=>assess(a))
 a.reason='fixture'
 assert.equal(assess(a).status,'LOCKED')
 a.observations.push({scene:'P01',consistent:true,taskFit:false,evidence:'fixture'})
 assert.equal(assess(a).followUp,'REVIEW_SCENE')
 a.options[0].scores[0]=26
 assert.throws(()=>assess(a))
})
import {variant} from './variants.mjs'
test('five alternative task sets keep totals, graph, and unique answers',()=>{
 const sets=Array.from({length:5},(_,i)=>{
  const state=variant(i)
  const max=(items,k)=>items.reduce((a,b)=>a[k]>b[k]?a:b)
  return {state,key:{incident:state.run.agentId,cost:max(state.agents,"cents").id,bottleneck:max(state.run.steps.filter(s=>s.status==="done"),"ms").id}}
 })
 for(const task of Object.keys(sets[0].key))assert.equal(new Set(sets.map(x=>x.key[task])).size,5)
 for(const {state:{agents,run,requests},key} of sets){
  assert.equal(agents.reduce((n,x)=>n+x.cents,0),428652)
  assert.deepEqual(agents.filter(a=>a.status==='error').map(a=>a.id),[run.agentId])
  assert.equal(run.agentId,key.incident)
  assert.equal(requests.filter(x=>x.status==='pending').length,7)
  assert.deepEqual(run.steps.map(x=>x.parents),sets[0].state.run.steps.map(x=>x.parents))
  for(const [items,k,answer] of [[agents,'cents',key.cost],[run.steps.filter(x=>x.status==='done'),'ms',key.bottleneck]]){
   const high=Math.max(...items.map(x=>x[k]))
   assert.deepEqual(items.filter(x=>x[k]===high).map(x=>x.id),[answer])
  }
 }
})
import {summarize,contrasts} from './summary.mjs'
test('design, preference, technical and combined effects stay separate',()=>{
 const {key,sheets}=prepare('heat')
 const plan=Object.values(sheets)[0],f=fill(plan)
 const [a,b]=f.user.presentation
 f.tech.scores.find(x=>x.id===a).score=0
 f.tech.checks.find(x=>x.id===a).passed=false
 for(const x of f.visual.scores)if(x.id!==a)x.score=x.max-1
 for(const t of f.user.tasks)if(t.device==='mobile'&&t.id===b)t.success=false
 const r=summarize(plan,f)
 assert.deepEqual(r.designLeaders,[a])
 assert(r.repairs.includes(a)&&r.repairs.includes(b))
 assert.equal(r.designOrder.find(x=>x.id===b).devices.mobile.medianSuccessfulSeconds,null)
 assert.equal(r.preferenceLeaders.length,5)
 assert.equal(r.close,false)
 assert.equal(Object.keys(contrasts(r,key)).length,6)
 assert.deepEqual(contrasts({designOrder:[100,120,110,140,151].map((design,i)=>({id:i,design}))},['A','B','C','D','E']),
   {externalAlone:10,externalWithLoop:20,loopAlone:20,loopWithExternal:30,interaction:10,referenceAndReviewTogether:11})
})
test('delegated review does not invent owner preferences or timed outcomes',()=>{
 const f=fill(s); f.user=structuredClone(s.user)
 assert.throws(()=>grade(s,f))
 const a=grade(s,f,{delegated:true})
 assert.equal(a.purchase,null); assert.equal(a.firstImpression,null)
 for(const r of Object.values(a.result)){
  assert.equal(r.design,160);assert.equal(r.technical,40);assert.equal(r.votes,null)
  assert.equal(r.seconds,null);assert.equal(r.core,null);assert.equal(r.skipped,8)
 }
})
