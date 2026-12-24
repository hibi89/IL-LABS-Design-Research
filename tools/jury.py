"""Local ORBIT review. Pass private round, sanitized media root and page code."""
import json, os, secrets, sys, threading, mimetypes, math
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit,unquote
from copy import deepcopy

def validate(base,form,finish=False):
    def need(ok):
        if not ok: raise ValueError("invalid ballot")
    need(form.keys()==base.keys() and form["presentation"]==base["presentation"])
    ids=base["presentation"]
    rank=form["firstImpression"]
    if rank is None:rank=[]
    need(isinstance(rank,list) and len(set(rank))==len(rank) and set(rank)<=set(ids))
    ready=len(rank)==len(ids)
    for a,b in zip(base["pairs"],form["pairs"],strict=True):
        need({**b,"vote":None}==a)
        if b["vote"] is None: ready=False
        else: need(ready and b["vote"] in (a["left"],a["right"],"tie"))
    skipped=False
    for a,b in zip(base["tasks"],form["tasks"],strict=True):
        need({**b,"seconds":None,"success":None,"misclicks":None}==a)
        if b["success"]=="skipped":
            need(ready and b["seconds"] is None and b["misclicks"] is None)
            skipped=True
            continue
        need(not skipped)
        if b["success"] is None:
            need(b==a)
            ready=False
        else:
            need(ready and type(b["success"]) is bool and type(b["seconds"]) in (int,float)
                 and math.isfinite(b["seconds"]) and b["seconds"]>=0 and type(b["misclicks"]) is int and b["misclicks"]>=0)
    if form["purchase"] is not None:need(ready and form["purchase"] in ids+["none"])
    if finish:need(ready and form["purchase"] is not None)

def serve(private,media,page,port):
    source=private/(page+"-user.json")
    plan=json.loads((private/"owner-only.json").read_text(encoding="utf-8-sig"))["sheets"][page]["user"]
    draft=private/(page+".draft.json")
    locked=private/(page+".locked.json")
    secret=secrets.token_hex(20)
    mutex=threading.Lock()
    def read():
        return json.loads((locked if locked.exists() else draft if draft.exists() else source).read_text(encoding="utf-8-sig"))
    def persist(path,data):
        tmp=path.with_suffix(".part")
        tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2,allow_nan=False),encoding="utf-8")
        os.replace(tmp,path)
    def tasktext():
        return json.loads((private/(page+".prompts.json")).read_text(encoding="utf-8-sig"))
    class H(BaseHTTPRequestHandler):
        def log_message(self,*a):pass
        def send(self,b,kind="application/json",status=200):
            self.send_response(status)
            self.send_header("Content-Type",kind)
            self.send_header("Content-Length",str(len(b)))
            self.send_header("Cache-Control","no-store")
            self.send_header("X-Content-Type-Options","nosniff")
            self.send_header("Referrer-Policy","no-referrer")
            if kind.startswith("text/html"):
                self.send_header("Content-Security-Policy","default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'")
            self.end_headers()
            self.wfile.write(b)
        def do_GET(self):
            if self.headers.get("Host")!=host:return self.send_error(403)
            name=unquote(urlsplit(self.path).path)
            if name=="/":return self.send(Path(__file__).with_name("jury.html").read_bytes(),"text/html; charset=utf-8")
            if name=="/state":
                with mutex:
                    obj=dict(form=read(),locked=locked.exists(),token=secret,prompts=tasktext(),page=page)
                    return self.send(json.dumps(obj).encode())
            parts=name.strip("/").split("/")
            if len(parts)<3 or parts[0]!="media" or parts[1] not in plan["presentation"]:return self.send_error(404)
            root=(media/parts[1]).resolve()
            p=root.joinpath(*parts[2:]).resolve()
            if not p.is_relative_to(root) or not p.is_file() or p.suffix.lower() not in (".html",".js",".mjs",".css",".svg",".json",".webm",".png",".jpg",".woff2",".ico"):
                return self.send_error(404)
            kind={".js":"text/javascript",".mjs":"text/javascript",".webm":"video/webm"}.get(p.suffix,mimetypes.guess_type(str(p))[0])
            self.send(p.read_bytes(),kind or "application/octet-stream")
        def do_POST(self):
            if (self.path not in ("/save","/lock") or self.headers.get("Host")!=host or self.headers.get("Origin")!="http://"+host or self.headers.get("X-Review")!=secret):
                return self.send_error(403)
            with mutex:
                if locked.exists():return self.send_error(409)
                try:
                    n=int(self.headers.get("Content-Length","0"))
                    if not 0<n<100000:raise ValueError()
                    payload=json.loads(self.rfile.read(n))
                    if payload["prev"]!=read():return self.send_error(409)
                    form=payload["form"]
                    validate(plan,form,self.path=="/lock")
                except (ValueError,TypeError,KeyError,AttributeError):return self.send_error(400)
                persist(draft,form)
                if self.path=="/lock":
                    persist(source,form)
                    persist(locked,form)
                self.send(b'{}')
    server=ThreadingHTTPServer(("127.0.0.1",port),H)
    host="127.0.0.1:%s"%server.server_port
    return server
if __name__=="__main__":
    private,media,page,port=sys.argv[1:]
    server=serve(Path(private),Path(media),page,int(port))
    print("Ready",server.server_address,flush=True)
    server.serve_forever()
