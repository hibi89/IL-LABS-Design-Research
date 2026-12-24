"""Offline shell smoke test. Run after static or Vite build."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):
        super().__init__(*a,directory=str(Path(__file__).resolve().parents[1]/"starter"/"dist"),**kw)
    def log_message(self,*a): pass
with ThreadingHTTPServer(("127.0.0.1",0),Handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    origin="http://127.0.0.1:%d/"%server.server_port
    b=pw.chromium.launch(channel="msedge")
    print(b.version)
    for w,h in [(1440,900),(390,844)]:
        p=b.new_page(viewport=dict(width=w,height=h),reduced_motion="reduce")
        errors=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        def guard(r):
            if r.request.url.startswith(origin):r.continue_()
            else:errors.append(r.request.url);r.abort()
        p.route("**/*",guard)
        p.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
        p.goto(origin)
        assert not errors,errors
        assert p.evaluate("!!window.orbit")
        p.evaluate("""() => {
          const check=x=>{if(!x)throw Error('state mismatch')}, o=window.orbit, d=document.querySelector('#app').dataset;
          const initial=JSON.stringify(o.read())
          for(const theme of ['light','dark']){
            if(d.theme!==theme)o.toggle()
            for(const path of ['/overview','/runs/R-204','/approvals']){
              o.navigate(path);check(d.route===path && d.theme===theme && location.hash==='#'+path)
            }
          }
          const r=o.read().requests[0]
          check(o.decide(r.id,'rejected',' ')==='reason')
          check(o.decide(r.id,'approved')==='ok' && o.decide(r.id,'approved')==='closed')
          o.reset();check(JSON.stringify(o.read())===initial)
          o.advance(r.expiresAt-o.read().now);check(o.read().requests[0].status==='expired')
          o.reset()
        }""")
        p.reload()
        assert p.evaluate("orbit.read().route==='/overview' && orbit.read().requests.length===7")
        assert not errors,errors
        p.close()
        print(w,h,"shell OK")
    b.close()
    server.shutdown()
