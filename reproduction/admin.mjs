import {createSession} from '../starter/core.mjs'
const {agents,now,baseline}=createSession().read()
const counts=[1310,765,1452,1680,954,703,293,1415,748,866,1534]
counts.push(baseline.daily.completed-counts.reduce((a,b)=>a+b,0))
function initial(){
 return {
  now,role:'viewer',org:'ORBIT 연구소',project:'운영 자동화',
  permissions:{viewer:['read'],operator:['read','command'],admin:['read','settings'],auditor:['read','audit']},
  agents:agents.map((a,i)=>({...a,team:['정산팀','운영팀','기획팀'][i%3],owner:'운영 '+(i%3+1)+'팀',
   model:i%2?'Wave 2':'Sol 1',version:'v2.'+(1+i%4),lastSignal:now-1000*(4+i*3),count:counts[i],
   active:a.status==='running'?i%4+1:0,connected:a.status!=='stopped',pending:null,
   runs:[{id:i===5?'R-204':'R-'+(700+i),at:now-60000*(i+1),status:a.status},{id:'R-'+(800+i),at:now-3600000*(i+1),status:'done'}],
   history:[{at:now-86400000,event:'모델 버전 확인'}]})),
  settings:{connection:'운영 수집기',notifications:true,budget:6000,retention:30,zone:'Asia/Seoul',theme:'light'},
  secretRef:'ORBIT_READONLY',rotated:'2026-12-20',tested:null,
  audit:['접근 권한 변경','연결 상태 변경','승인 결정','명령 실행','내보내기'].map((event,i)=>({
   at:now-(i+1)*600000,actor:['관리자','운영팀','지정 승인자','운영자','감사팀'][i],event,
   target:['운영팀','운영 수집기','RQ-300','AG-102','비용 내역'][i],result:'완료'}))
 }
}
export function createAdmin(){
 let s=initial()
 function log(event,target,result){
  s.now+=1000
  s.audit.unshift({at:s.now,actor:s.role,event,target,result})
 }
 function act(action,data={}){
  if(action==='role'){
   if(!Object.hasOwn(s.permissions,data.role))return 'invalid'
   s.role=data.role;s.tested=null;return 'ok'
  }
  if(action==='command'||action==='poll'){
   if(!s.permissions[s.role].includes('command'))return 'forbidden'
   const a=s.agents.find(x=>x.id===data.id)
   if(!a)return 'missing'
   if(action==='poll'){
    if(!a.pending)return 'no_pending'
    a.status=a.pending==='pause'?'stopped':'running'
    a.connected=true
    log('명령 수신',a.id,'완료')
    a.history.unshift({at:s.now,event:a.pending==='pause'?'신규 배정 정지 · 기존 작업 유지':'신규 배정 재개'})
    a.pending=null
    return 'ok'
   }
   if(a.pending)return 'check_first'
   if(data.confirm!==true)return 'confirm'
   if(!((data.command==='pause'&&a.status==='running')||(data.command==='resume'&&a.status==='stopped'&&a.connected)))return 'unsupported'
   a.pending=data.command
   log('명령 실행',a.id,'수신 대기')
   return 'ok'
  }
  if(action==='test'||action==='apply'){
   if(!s.permissions[s.role].includes('settings'))return 'forbidden'
   const x=data.settings
   if(!x||!['운영 수집기','검증 수집기','연결 장애 예시'].includes(x.connection)||
      !Number.isInteger(x.budget)||x.budget<=0||![7,30,90].includes(x.retention)||
      !['Asia/Seoul','UTC'].includes(x.zone)||!['light','dark'].includes(x.theme)||
      typeof x.notifications!=='boolean'||Object.keys(x).length!==6){s.tested=null;return 'invalid'}
   const snapshot=JSON.stringify(Object.keys(s.settings).map(k=>x[k]))
   if(action==='test'){
    s.tested=x.connection==='연결 장애 예시'?null:snapshot
    log('연결 검사',x.connection,s.tested?'성공':'실패')
    return s.tested?'ok':'unreachable'
   }
   if(snapshot!==s.tested)return 'test_first'
   s.settings=structuredClone(x);s.tested=null
   log('설정 적용',x.connection,'완료')
   return 'ok'
  }
  return 'unsupported'
 }
 return {act,reset(){s=initial()},read(){
  const result=structuredClone(s)
  if(!s.permissions[s.role].includes('audit'))result.audit=null
  return result
 }}
}
