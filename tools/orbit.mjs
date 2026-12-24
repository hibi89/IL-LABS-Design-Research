import {randomInt,randomBytes,createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,existsSync,realpathSync} from 'node:fs'
import {dirname,resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const file=fileURLToPath(import.meta.url), root=resolve(dirname(file),'..')
const rubric=readFileSync(join(root,'templates/scores.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(row=>{
 const [,,cat,name,max]=row.split(',')
 return {role:cat==='기술'?'tech':'visual',name,max:Number(max)}
})
assert.equal(rubric.length,17)
assert.equal(rubric.reduce((a,b)=>a+b.max,0),200)
const shuffle=xs=>{
 const a=[...xs]
 for(let i=a.length-1;i>0;i--){
  const j=randomInt(i+1); [a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
const modes={heat:['A','B','C','D','E'],final:['ORIGINAL','CHAMPION','FUSION'],duel:['ORIGINAL','CHAMPION']}
export function verifyLocks(dir,page){
 const stem=join(dir,page)
 const user=read(stem+'-user.json')
 assert.deepEqual(read(stem+'.locked.json'),user,'user ballot does not match final selection')
 for(const role of ['tech','visual']){
  const file=stem+'-'+role
  const actual=createHash('sha256').update(readFileSync(file+'.json')).digest('hex')
  assert.equal(readFileSync(file+'.seal','utf8').trim(),actual,'reviewer file changed after freeze')
 }
}
export function prepare(mode){
 assert(Object.hasOwn(modes,mode))
 const arms=shuffle(modes[mode]),n=arms.length
 const ids=arms.map(()=>randomBytes(5).toString('hex'))
 assert.equal(new Set(ids).size,n)
 const pages=mode==='heat'?['P01-P03-P05']:['P04','P06']
 const sheets={}
 for(const page of pages){
  const order=shuffle(ids),pairs=[]
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
   const p=[order[i],order[j]]
   if(j-i>n/2)p.reverse()
   pairs.push({left:p[0],right:p[1],vote:null})
  }
  const tasks=mode==='heat'?['incident','approval','cost','bottleneck']:page==='P04'?['top-cost','trace']:['checkpoint','approval-guard']
  const sheet={presentation:shuffle(ids),firstImpression:null,pairs:shuffle(pairs),purchase:null,tasks:[]}
  for(const [d,device] of ['desktop','mobile'].entries())for(let t=0;t<tasks.length;t++)
   for(let i=0;i<n;i++)sheet.tasks.push({device,task:tasks[t],id:order[(i+t+d)%n],success:null,seconds:null,misclicks:null})
  sheets[page]={user:sheet}
  for(const role of ['visual','tech'])sheets[page][role]={reviewer:'',scores:shuffle(ids).flatMap(id=>rubric.filter(x=>x.role===role).map(({name,max})=>({id,name,max,score:null,evidence:''})))}
  sheets[page].tech.checks=ids.map(id=>({id,passed:null,evidence:''}))
 }
 return {key:Object.fromEntries(ids.map((id,i)=>[id,arms[i]])),sheets}
}
const nonempty=s=>typeof s==='string'&&s.trim().length>0
export function grade(plan,{tech,visual,user},{delegated=false}={}){
 const ids=plan.user.presentation
 assert.deepEqual(user.presentation,ids)
 assert((delegated&&user.firstImpression===null)||Array.isArray(user.firstImpression),'ranking required')
 assert(nonempty(tech.reviewer)&&nonempty(visual.reviewer)&&tech.reviewer.trim()!==visual.reviewer.trim(),'separate reviewers required')
 const {pairs,tasks,purchase,firstImpression}=user
 if(firstImpression!==null)assert.deepEqual([...firstImpression].sort(),[...ids].sort())
 assert((delegated&&purchase===null)||[...ids,'none'].includes(purchase),'purchase incomplete')
 assert.equal(pairs.length,plan.user.pairs.length)
 assert.equal(tasks.length,plan.user.tasks.length)
 const result=Object.fromEntries(ids.map(id=>[id,{design:0,technical:0,points:0,votes:0,core:true,skipped:0,seconds:0,misclicks:0}]))
 pairs.forEach(({left,right,vote},i)=>{
  assert.deepEqual({left,right,vote:null},plan.user.pairs[i])
  if(delegated&&vote===null)return
  assert([left,right,'tie'].includes(vote),'vote incomplete')
  for(const id of [left,right])result[id].votes+=vote==='tie'?0.5:Number(vote===id)
 })
 let skipping=false
 tasks.forEach(({success,seconds,misclicks,...task},i)=>{
  assert.deepEqual({...task,success:null,seconds:null,misclicks:null},plan.user.tasks[i])
  if(success==='skipped'||(delegated&&success===null)){
   assert(seconds===null&&misclicks===null)
   skipping=true
   result[task.id].skipped++
   return
  }
  assert(!skipping)
  assert(typeof success==='boolean'&&Number.isFinite(seconds)&&seconds>=0&&Number.isSafeInteger(misclicks)&&misclicks>=0,'task incomplete')
  const r=result[task.id];r.core&&=success;r.seconds+=seconds;r.misclicks+=misclicks
 })
 for(const [role,form] of Object.entries({tech,visual})){
  assert.equal(form.scores.length,plan[role].scores.length)
  form.scores.forEach(({score,evidence,...item},i)=>{
   assert.deepEqual({...item,score:null,evidence:''},plan[role].scores[i])
   assert(Number.isFinite(score)&&score>=0&&score<=item.max&&nonempty(evidence),'missing evidence or invalid score')
   result[item.id][role==='visual'?'design':'technical']+=score
   result[item.id].points+=score
  })
 }
 assert.equal(tech.checks.length,ids.length)
 tech.checks.forEach(({id,passed,evidence},i)=>{
  assert.equal(id,plan.tech.checks[i].id)
  assert(typeof passed==='boolean' && nonempty(evidence),'technical check required')
  const r=result[id]
  if(!pairs.some(p=>p.vote!==null&&[p.left,p.right].includes(id)))r.votes=null
  r.technicalPass=passed
  if(r.skipped){
   if(r.core)r.core=null
   if(r.skipped===tasks.filter(t=>t.id===id).length)r.seconds=r.misclicks=null
  }
  r.next=!passed||r.core===false?'FIX_AND_RETEST':r.skipped?'PARTIAL_USER_TEST':'REVIEW'
 })
 return {result,firstImpression,purchase}
}
const read=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''))
const save=(p,data)=>writeFileSync(p,JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600})
if(process.argv[1]&&resolve(process.argv[1])===file){
 const [cmd,path,mode]=process.argv.slice(2)
 assert(path,'pass a new folder outside Git')
 const dir=resolve(path)
 if(cmd==='init'){
  for(let p=realpathSync(dirname(dir));;p=dirname(p)){
   assert(p!==realpathSync(root)&&!existsSync(join(p,'.git')),'outside source and Git only')
   if(dirname(p)===p)break
  }
  const plan=prepare(mode)
  mkdirSync(dir,{mode:0o700})
  save(join(dir,'owner-only.json'),plan)
  for(const [page,forms] of Object.entries(plan.sheets))for(const [role,form] of Object.entries(forms))save(join(dir,page+'-'+role+'.json'),form)
  console.log('Created local sheets. Never share owner-only.json.')
 }else{
  assert.equal(cmd,'grade')
  const {sheets}=read(join(dir,'owner-only.json'))
  const report={}
  for(const [page,forms] of Object.entries(sheets)){
   verifyLocks(dir,page)
   const filled=Object.fromEntries(Object.keys(forms).map(role=>[role,read(join(dir,page+'-'+role+'.json'))]))
   report[page]=grade(forms,filled)
  }
  save(join(dir,'blind-results.json'),report)
  console.log('Blind results saved. Preserve design scores. Review repair flags before unblinding.')
 }
}
