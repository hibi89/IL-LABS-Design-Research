import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const maxima=[25,20,20,15,10,10]
export function assess({options,preference=null,decision=null,reason='',observations=[]}){
 assert(options.length>=2)
 const ids=new Set(options.map(x=>x.id))
 assert.equal(ids.size,options.length)
 for(const id of [preference,decision])assert(id===null||ids.has(id))
 const ranked=options.map(({id,scores,rationale})=>{
  assert(typeof id==='string'&&id.trim()&&rationale.trim()&&scores.length===maxima.length)
  let total=0
  for(const [i,n] of scores.entries()){
   assert(Number.isFinite(n)&&n>=0&&n<=maxima[i])
   total+=n
  }
  return {id,total}
 }).sort((a,b)=>b.total-a.total)
 const leaders=ranked.filter(x=>x.total===ranked[0].total).map(x=>x.id)
 if(decision!==null)assert(preference!==null && reason.trim(),'record owner preference and decision basis')
 const scenes=new Set()
 for(const {scene,consistent,taskFit,evidence} of observations){
  assert(decision!==null && ['P01','P03','P05'].includes(scene) && !scenes.has(scene))
  assert(typeof consistent==='boolean'&&typeof taskFit==='boolean'&&evidence.trim())
  scenes.add(scene)
 }
 return {ranked,leaders,preference,decision,
  status:decision!==null?'LOCKED':preference===null?'WAIT_OWNER':leaders.length===1&&leaders.includes(preference)?'CONFIRM':'COMPARE_TRADEOFFS',
  followUp:observations.some(x=>!x.consistent||!x.taskFit)?'REVIEW_SCENE':scenes.size===3?'DOCUMENTED':'UNASSESSED'}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
 console.log(JSON.stringify(assess(JSON.parse(readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''))),null,2))
