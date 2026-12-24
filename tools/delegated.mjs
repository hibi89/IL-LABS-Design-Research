import {grade} from './orbit.mjs'
import {readFileSync,existsSync,writeFileSync,realpathSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,dirname} from 'node:path'
import assert from 'node:assert/strict'
const root=realpathSync(process.argv[2])
for(let p=root;;p=dirname(p)){
 assert(!existsSync(join(p,'.git')))
 if(dirname(p)===p)break
}
const read=n=>JSON.parse(readFileSync(join(root,n),'utf8').replace(/^\uFEFF/,''))
const sha=n=>createHash('sha256').update(readFileSync(join(root,n))).digest('hex')
const {sheets}=read('owner-only.json')
const results={}
for(const [page,plan] of Object.entries(sheets)){
 const forms={},digests={}
 for(const role of ['tech','visual']){
  const base=page+'-'+role
  const hash=sha(base+'.json')
  assert.equal(hash,readFileSync(join(root,base+'.seal'),'utf8').trim())
  forms[role]=read(base+'.json')
  digests[role]=hash
 }
 const source=['.locked.json','.draft.json','-user.json'].map(s=>page+s).find(n=>existsSync(join(root,n)))
 forms.user=read(source)
 digests.user=sha(source)
 const {result,firstImpression,purchase}=grade(plan,forms,{delegated:true})
 results[page]={mode:'delegated',source,digests,firstImpression,purchase,partialTasks:forms.user.tasks.filter(t=>typeof t.success==='boolean').length,result}
}
writeFileSync(join(root,'delegated.json'),JSON.stringify(results,null,2),{flag:'wx'})
console.log('Independent evaluations verified, original user data preserved.')
