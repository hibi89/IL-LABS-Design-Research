import {createLedger,createIncident} from './scenarios.mjs'
const routes=['/costs','/incidents/INC-24']
export function mount(win,root){
 const incident=createIncident(),ledger=createLedger()
 const initial=routes.includes(win.location.hash.slice(1))?win.location.hash.slice(1):routes[0]
 let route=initial,theme='light'
 const read=()=>({route,theme,ledger:structuredClone(ledger),incident:incident.read()})
 function render(){
  root.dataset.route=route
  root.dataset.theme=theme
  win.dispatchEvent(new win.CustomEvent('orbit-change',{detail:read()}))
 }
 function sync(){
  const next=win.location.hash.slice(1)
  route=routes.includes(next)?next:initial
  if(next!==route)win.history.replaceState(null,'','#'+route)
  render()
 }
 win.orbit={
  read,
  toggle(){theme=theme==='light'?'dark':'light';render()},
  navigate(path){win.location.hash='#'+(routes.includes(path)?path:initial);sync()},
  reset(){incident.reset();theme='light';win.history.replaceState(null,'','#'+initial);sync()},
  act(action,role){const response=incident.act(action,role);if(response==='ok')render();return response}
 }
 win.addEventListener('hashchange',()=>{if(win.location.hash!=='#'+route)sync()})
 sync()
}
if(typeof window!=='undefined')mount(window,document.querySelector('#app'))
