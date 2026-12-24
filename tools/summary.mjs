import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {grade,verifyLocks} from './orbit.mjs'

const median=values=>{
 const a=[...values].sort((x,y)=>x-y), n=a.length
 return n?(a[Math.floor(n/2)]+a[Math.floor((n-1)/2)])/2:null
}
export function summarize(plan,forms){
 const {result,firstImpression,purchase}=grade(plan,forms)
 const entries=Object.entries(result).map(([id,x])=>{
  const devices={}
  for(const device of ['desktop','mobile']){
   const tasks=forms.user.tasks.filter(t=>t.id===id&&t.device===device)
   const attempted=tasks.filter(t=>typeof t.success==='boolean')
   const completed=attempted.filter(t=>t.success)
   devices[device]={completed:completed.length,total:tasks.length,attempted:attempted.length,skipped:tasks.length-attempted.length,medianSuccessfulSeconds:median(completed.map(t=>t.seconds)),misclicks:attempted.length?attempted.reduce((n,t)=>n+t.misclicks,0):null}
  }
  return {id,design:x.design,technical:x.technical,followUp:x.next,first:firstImpression.indexOf(id)+1,votes:x.votes,purchased:purchase===id,devices}
 })
 const top=(k)=>entries.filter(x=>x[k]===Math.max(...entries.map(y=>y[k]))).map(x=>x.id)
 const designOrder=entries.sort((a,b)=>b.design-a.design)
 return {designOrder,designLeaders:top('design'),preferenceLeaders:top('votes'),purchase,
  close:entries[0].design-entries[1].design<5,repairs:entries.filter(x=>x.followUp==='FIX_AND_RETEST').map(x=>x.id)}
}
export function contrasts(summary,key){
 const s=Object.fromEntries(summary.designOrder.map(x=>[key[x.id],x.design]))
 assert.deepEqual(Object.keys(s).sort(),['A','B','C','D','E'])
 const {A,B,C,D,E}=s
 return {externalAlone:C-A,externalWithLoop:D-B,loopAlone:B-A,loopWithExternal:D-C,interaction:D-B-C+A,referenceAndReviewTogether:E-D}
}
// No automatic winner. Do not open the private key until all responses are frozen.
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const dir=resolve(process.argv[2])
 const read=name=>JSON.parse(readFileSync(join(dir,name+'.json'),'utf8').replace(/^\uFEFF/,''))
 const {sheets}=read('owner-only')
 const saved=read('blind-results'),report={}
 for(const [page,sheet] of Object.entries(sheets)){
  verifyLocks(dir,page)
  const forms=Object.fromEntries(['tech','visual','user'].map(role=>[role,read(page+'-'+role)]))
  assert.deepEqual(forms.user,read(page+'.locked'))
  assert.deepEqual(grade(sheet,forms),saved[page])
  report[page]=summarize(sheet,forms)
 }
 writeFileSync(join(dir,'summary.json'),JSON.stringify(report,null,2),{flag:'wx',mode:0o600})
}
