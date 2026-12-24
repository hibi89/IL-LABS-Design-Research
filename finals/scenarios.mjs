import {createSession} from '../starter/core.mjs'

// All rates and operational events are synthetic. Money is in integer cents.
export function createLedger(){
 const {agents,baseline,now}=createSession().read()
 const charges=[]
 for(const [i,agent] of agents.entries()){
  let left=agent.cents
  for(const [j,day] of [1,6,12,17,21,24].entries()){
   const amount=j===5?left:Math.floor(agent.cents*([11,15,13,21,16][j]+(i+j)%3)/100)
   left-=amount
   const model=(i+j)%2
   let rest=amount
   const items=['입력','출력','캐시','기타'].map((kind,k)=>{
    const rate=[[2,6,1,1],[3,8,1,1]][model][k]
    const units=k===3?rest:Math.floor(amount*[.34,.53,.09][k]/rate)
    rest-=units*rate
    return {kind,quantity:units,unit:k===3?'건':'천 토큰',rate,cents:units*rate}
   })
   charges.push({id:'CH-'+(1000+i*6+j),agentId:agent.id,agent:agent.name,org:'ORBIT 연구소',
    project:i%2?'운영 자동화':'업무 분석',provider:model?'동해':'미르',model:model?'Wave 2':'Sol 1',
    at:Date.parse('2026-12-'+String(day).padStart(2,'0')+'T09:00:00+09:00'),
    runId:i===5&&j===5?'R-204':'R-'+(500+i*6+j),items,cents:amount,status:j===5?'estimated':'confirmed'})
  }
 }
 return {charges,now,budgetCents:baseline.monthly.budget*100,currency:'USD',alertPercent:70,hardCap:false,
  exceptions:[{id:'U-01',status:'no_rate',reason:'신규 모델 단가 확인 중',cents:null},
              {id:'U-02',status:'missing',reason:'일부 사용량 지연',cents:null}]}
}

export function createIncident(){
 const {run,now}=createSession().read()
 const start=now-8*60*1000
 const original={id:'INC-24',run,owner:'운영 1팀',kind:'응답 지연',hypothesis:'원장 서비스 지연 가능성',
  lastSuccess:5,affected:[7,8],sideEffect:'지급 요청 중복 위험',outcome:'unknown',approval:'none',
  state:'open',attempts:[],timeline:[
   {at:start-1500,event:'금액 대조 완료'},
   {at:start,event:'원장 확인 시간 초과'},
   {at:start+20000,event:'하위 작업 2건 대기'},
   {at:start+60000,event:'운영 1팀 담당 확인'}]}
 let s=structuredClone(original)
 function record(event){
  s.timeline.push({at:now+(s.timeline.length-4)*1000,event})
  return 'ok'
 }
 function act(action,role='operator'){
  if(s.state==='resolved')return 'closed'
  if(action==='approve'||action==='deny'){
   if(role!=='approver')return 'forbidden'
   if(s.approval!=='pending')return 'not_pending'
   s.approval=action==='approve'?'approved':'denied'
   return record(action==='approve'?'재개 승인':'재개 반려')
  }
  if(role!=='operator')return 'forbidden'
  if(action==='verify'){
   if(s.state!=='checking')return 'not_checking'
   s.state='resolved';s.attempts.at(-1).status='succeeded'
   return record('원장 및 하위 작업 정상 확인 · 사건 종료')
  }
  if(s.state!=='open')return 'busy'
  if(action==='inspect'){
   if(s.outcome!=='unknown')return 'already_checked'
   s.outcome='not_applied'
   return record('읽기 전용 조회 · 지급 미처리 확인')
  }
  if(s.outcome==='unknown')return 'check_first'
  if(action==='request'){
   if(s.approval!=='none')return 'already_requested'
   s.approval='pending'
   return record('마지막 정상 지점에서 재개 요청')
  }
  if(action==='resume'){
   if(s.approval!=='approved')return 'needs_approval'
   s.attempts.push({id:'R-205',parent:run.id,from:6,status:'checking'})
   s.state='checking'
   return record('새 시도 접수 · 결과 검증 대기')
  }
  return 'unsupported'
 }
 return {read:()=>structuredClone(s),act,reset(){s=structuredClone(original)}}
}
