import baseline from './baseline.json' with {type:'json'}

export const routes = ['/overview','/runs/R-204','/approvals']
const start = Date.parse('2026-12-24T10:00:00+09:00')
const agents = [
  ['수요 예측','running',35800], ['지출 검토','waiting',48240],
  ['자료 수집','running',17522], ['문서 색인','running',72500],
  ['재고 예측','running',32950], ['송장 대조','error',35440],
  ['재고 감사','stopped',19500], ['고객 분류','running',48900],
  ['배포 검토','waiting',23540], ['물류 추적','running',31260],
  ['매출 분석','running',46700], ['문의 요약','running',16300]
].map(([name,status,cents],i)=>({id:'AG-'+(101+i),name,status,cents}))

const steps = [
  ['접수',[],230,'done'], ['발주서 조회',[1],1830,'done'],
  ['송장 추출',[1],3420,'done'], ['형식 검사',[3],590,'done'],
  ['금액 대조',[2,4],960,'done'], ['원장 확인',[5],1500,'failed'],
  ['처리 결과 기록',[6],null,'blocked'], ['담당자 알림',[6],null,'blocked']
].map(([label,parents,ms,status],i)=>({id:i+1,label,parents,ms,status,
  error:status==='failed'?'LEDGER_TIMEOUT · 원장 응답 시간 초과':null}))

const requests = [
  [102,'운송비 정산',26,410,'보통','운송 내역 대조 완료'],
  [109,'검색 모델 교체',14,620,'높음','분류 오류 개선'],
  [102,'보관료 지급',52,780,'보통','월별 청구 검토 완료'],
  [109,'요약기 업데이트',35,240,'낮음','누락 문장 보완'],
  [102,'반품비 환급',8,180,'보통','회수 확인 완료'],
  [102,'검수비 지급',70,390,'낮음','검수 보고서 접수'],
  [109,'색인기 교체',95,560,'높음','검색 지연 개선']
].map(([agent,title,minutes,cents,risk,reason],i)=>({
  id:'RQ-'+(301+i),agentId:'AG-'+agent,title,risk,reason,cents,
  expiresAt:start+minutes*60000,status:'pending',runId:'R-'+(311+i),
  requester:agent===102?'정산팀':'운영팀',target:agent===102?'전표 '+(501+i):'서비스 '+(701+i),
  before:agent===102?'미집행':'v1',after:agent===102?'집행 요청':'v2',reversible:agent===109
}))

export function createSession() {
  const initial={baseline,agents,requests,run:{id:'R-204',agentId:'AG-106',steps},
    now:start,theme:'light',route:routes[0],events:[]}
  let s=structuredClone(initial)
  function finish(item,status,reason=''){
    item.status=status
    s.events.push({seq:s.events.length+1,at:s.now,id:item.id,status,reason})
  }
  return {
    read:()=>structuredClone(s),
    reset(){ s=structuredClone(initial) },
    navigate(path){ s.route=routes.includes(path)?path:routes[0] },
    toggle(){ s.theme=s.theme==='light'?'dark':'light' },
    advance(ms){
      if(!Number.isSafeInteger(ms)||ms<0||s.now+ms>8640000000000000) throw RangeError('time')
      const until=s.now+ms
      for(const r of [...s.requests].sort((a,b)=>a.expiresAt-b.expiresAt)){
        if(r.status==='pending' && r.expiresAt<=until){
          s.now=r.expiresAt
          finish(r,'expired')
        }
      }
      s.now=until
    },
    decide(id,status,reason=''){
      const r=s.requests.find(x=>x.id===id)
      if(!r) return 'missing'
      if(r.status!=='pending') return r.status==='expired'?'expired':'closed'
      if(!['approved','rejected','cancelled'].includes(status)) return 'invalid'
      if(status==='rejected' && (typeof reason!=='string'||!reason.trim())) return 'reason'
      finish(r,status,status==='rejected'?reason.trim():'')
      return 'ok'
    }
  }
}
