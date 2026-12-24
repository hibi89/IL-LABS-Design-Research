"""Capture anonymous local builds. Keep all output outside source control."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from contextlib import contextmanager
from playwright.sync_api import sync_playwright
import sys,json,shutil,re,hashlib
from urllib.parse import urlsplit

@contextmanager
def local(root):
    class H(SimpleHTTPRequestHandler):
        def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
        def log_message(self,*a):pass
    with ThreadingHTTPServer(("127.0.0.1",0),H) as s:
        t=Thread(target=s.serve_forever,daemon=True)
        t.start()
        try:yield "http://127.0.0.1:%s/"%s.server_port
        finally:s.shutdown();t.join()

def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()

def copy_build(source,dest):
    if not (source/'index.html').is_file():raise FileNotFoundError(source)
    dest.mkdir(parents=True)
    for p in source.rglob('*'):
        if p.is_symlink():raise ValueError('linked asset')
        if not p.is_file():continue
        if p.suffix.lower() not in ('.html','.css','.js','.mjs','.json','.woff2','.png','.svg','.ico','.jpg'):
            raise ValueError('unexpected asset '+p.name)
        to=dest/p.relative_to(source)
        to.parent.mkdir(parents=True,exist_ok=True)
        if p.suffix in ('.html','.css','.js','.mjs','.json','.svg'):
            s=p.read_text(encoding='utf-8')
            if re.search(r'([a-z]:[\\/]+Users[\\/]|ORBIT-local-|sourceMappingURL=)',s,re.I):raise ValueError('metadata')
            if p.name=='index.html':
                s=re.sub(r'<title[^>]*>.*?</title>','<title>ORBIT</title>',s,flags=re.I|re.S)
                s=re.sub(r'''(href|src)=(["'])/(?!/)''',r'\1=\2./',s)
            to.write_text(s,encoding='utf-8',newline='\n')
        else:shutil.copyfile(p,to)

SCENES={'P01-P03-P05':[('/overview','P01'),('/runs/R-204','P03'),('/approvals','P05')],
        'P02':[('/agents','P02')],'P07':[('/settings','P07')],
        'P04':[('/costs','P04')],'P06':[('/incidents/INC-24','P06')]}
def capture(source,dest,page='P01-P03-P05'):
    routes=SCENES[page]
    copy_build(source,dest/'app')
    report={'errors':[],'frames':{}}
    with local(dest) as url,sync_playwright() as pw:
        browser=pw.chromium.launch(channel='msedge')
        report['version']=browser.version
        for w,h in [(1440,900),(390,844)]:
            ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,locale='ko-KR',timezone_id='Asia/Seoul',
                color_scheme='light',reduced_motion='no-preference',service_workers='block',**({'record_video_dir':str(dest),'record_video_size':dict(width=w,height=h)} if w==1440 else {}))
            p=ctx.new_page()
            errors=report['errors']
            def guard(r):
                if r.request.url.startswith(url+'app/'):r.continue_()
                else:errors.append('blocked '+urlsplit(r.request.url).scheme);r.abort()
            p.route('**/*',guard)
            p.on('pageerror',lambda e:errors.append(str(e)[:180]))
            p.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
            p.on('response',lambda r:errors.append('HTTP '+str(r.status)) if r.status>=400 else None)
            p.goto(url+'app/index.html#'+routes[0][0],wait_until='load')
            assert p.evaluate('!!window.orbit'),errors
            p.evaluate('orbit.reset()')
            for theme in ('light','dark'):
                if p.evaluate('orbit.read().theme')!=theme:p.evaluate('orbit.toggle()')
                for route,name in routes:
                    p.evaluate('path=>{orbit.navigate(path);window.scrollTo(0,0)}',route)
                    p.evaluate("async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}")
                    p.wait_for_timeout(1250)
                    key=f'{w}-{theme}-{name}'
                    details=p.evaluate("""()=>({route:orbit.read().route,theme:orbit.read().theme,width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,title:document.title,words:document.body.innerText.trim().length,buttons:document.querySelectorAll('button,a').length})""")
                    assert details['route']==route and details['theme']==theme and details['words']>20,details
                    report['frames'][key]=details
                    p.screenshot(path=dest/(key+'.png'),animations='disabled')
                    if details['height']>h:
                        p.screenshot(path=dest/(key+'-full.png'),animations='disabled',full_page=True)
                    p.wait_for_timeout(650)
            video=p.video
            ctx.close()
            if video:video.path().rename(dest/'tour.webm')
        browser.close()
    shutil.copyfile(dest/('1440-light-'+routes[0][1]+'.png'),dest/'cover.png')
    report['hashes']={p.relative_to(dest).as_posix():digest(p) for p in dest.rglob('*') if p.is_file()}
    report['overflow']=[k for k,v in report['frames'].items() if v['width']>int(k.split('-')[0])]
    return report

if __name__=='__main__':
    src,out,log=map(Path,sys.argv[1:4])
    assert not log.exists() and not out.exists()
    for folder in [out,log]:
        assert not any((p/'.git').exists() for p in folder.resolve().parents)
    data=capture(src,out,*sys.argv[4:])
    log.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
    print(data['version'],len(data['frames']),data['overflow'],data['errors'][:3])
