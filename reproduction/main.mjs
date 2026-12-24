import {createAdmin} from './admin.mjs'
export function mount(win,root){
 const routes=['/agents','/settings'],app=createAdmin()
 const start=routes.includes(win.location.hash.slice(1))?win.location.hash.slice(1):routes[0]
 let route=start,theme='light'
 const read=()=>({...app.read(),theme,route})
 function paint(){
  root.dataset.route=route
  root.dataset.theme=theme
  win.dispatchEvent(new win.CustomEvent('orbit-change',{detail:read()}))
 }
 function sync(){
  const hash=win.location.hash.slice(1)
  route=routes.includes(hash)?hash:start
  if(hash!==route)win.history.replaceState(null,'','#'+route)
  paint()
 }
 win.orbit={
  read,
  toggle(){theme=theme==='light'?'dark':'light';paint()},
  navigate(path){win.location.hash='#'+(routes.includes(path)?path:start);sync()},
  reset(){app.reset();theme='light';win.history.replaceState(null,'','#'+start);sync()},
  act(action,data){
   const result=app.act(action,data)
   if(action==='apply'&&result==='ok')theme=app.read().settings.theme
   if(result==='ok'||action==='test')paint()
   return result
  }
 }
 win.addEventListener('hashchange',()=>{if(win.location.hash!=='#'+route)sync()})
 sync()
}
if(typeof window!=='undefined')mount(window,document.querySelector('#app'))
