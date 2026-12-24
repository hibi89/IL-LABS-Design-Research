import {createSession} from './core.mjs'
export function mount(win,root){
  const session=createSession()
  function render(){
    const state=session.read()
    root.dataset.route=state.route
    root.dataset.theme=state.theme
    win.dispatchEvent(new win.CustomEvent('orbit-change',{detail:state}))
  }
  function sync(){
    session.navigate(win.location.hash.slice(1))
    const hash='#'+session.read().route
    if(win.location.hash!==hash) win.history.replaceState(null,'',hash)
    render()
  }
  win.orbit={
    read:session.read,
    navigate(path){session.navigate(path); win.location.hash='#'+session.read().route; sync()},
    toggle(){session.toggle();render()},
    reset(){session.reset();win.history.replaceState(null,'','#/overview');render()},
    advance(ms){session.advance(ms);render()},
    decide(...args){const result=session.decide(...args); if(result==='ok')render();return result}
  }
  win.addEventListener('hashchange',()=>{if(win.location.hash!=='#'+session.read().route)sync()})
  sync()
}
if(typeof window!=='undefined') mount(window,document.querySelector('#app'))
