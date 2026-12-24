"""Verify route, mock transitions and two-page packaging with temporary fixtures."""
import json,shutil,sys,subprocess,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from capture import local,capture,SCENES
from packet import package

def verify(seed):
    dist=seed/'dist'
    with local(dist) as host,sync_playwright() as pw:
        b=pw.chromium.launch(channel='msedge')
        for page in ['P04','P06']:
            route=SCENES[page][0][0]
            for w,h in [(1440,900),(390,844)]:
                p=b.new_page(viewport=dict(width=w,height=h))
                p.goto(host+'#'+route)
                p.evaluate("""route=>{
                 const o=window.orbit,check=value=>{if(!value)throw Error('invalid state')}
                 const first=JSON.stringify(o.read())
                 check(o.read().route===route&&o.read().ledger.charges.length===72)
                 o.toggle();check(o.read().theme==='dark')
                 o.navigate('/incidents/INC-24')
                 check(o.act('resume')==='check_first')
                 check(o.act('inspect')==='ok'&&o.act('request')==='ok')
                 check(o.act('approve','operator')==='forbidden')
                 check(o.act('resume')==='needs_approval')
                 check(o.act('approve','approver')==='ok')
                 check(o.act('resume')==='ok'&&o.act('resume')==='busy')
                 check(o.read().incident.attempts.length===1)
                 check(o.act('verify')==='ok')
                 o.navigate('/costs');o.reset();check(JSON.stringify(o.read())===first)
                }""",route)
                p.wait_for_timeout(100)
                assert p.evaluate('orbit.read().route')==route
                p.close()
        b.close()
    with tempfile.TemporaryDirectory() as tmp:
        root=Path(tmp)
        src=root/'dist'
        shutil.copytree(dist,src)
        html=src/'index.html'
        html.write_text(html.read_text(encoding='utf8').replace('<main id="app"></main>','<main id="app">Temporary acceptance fixture only</main>'),encoding='utf8')
        for page in ['P04','P06']:
            media=root/page/'media'
            report=capture(src,media,page)
            assert len(report['frames'])==4 and not report['errors'] and not report['overflow']
            (media.parent/'log.json').write_text(json.dumps(report))
        for mode in ['duel','final']:
            private=root/mode
            subprocess.run(['node',str(Path(__file__).with_name('orbit.mjs')),'init',str(private),mode],check=True)
            identities=json.loads((private/'owner-only.json').read_text())['key']
            runs={}
            for i,arm in enumerate(identities.values()):
                ref=mode+'-fixture-version-'+str(i)
                folder=root/'versions'/ref
                (folder/'source').mkdir(parents=True)
                shutil.copyfile(seed/'main.mjs',folder/'source/main.mjs')
                for page in ['P04','P06']:shutil.copytree(root/page,folder/page)
                runs[arm]={'folder':'temporary-producer-'+str(i),'sha':ref}
            runfile=root/'runs.json'
            runfile.write_text(json.dumps(runs))
            out=root/(mode+'-review')
            package(private,out,runfile)
            for page in ['P04','P06']:
                for role in ['tech','visual']:assert (out/role/(page+'-form.json')).is_file()
                for id in identities:
                    assert (out/'media'/page/id/'tour.webm').is_file()
                    assert (out/'visual'/page/id/'cover.png').read_bytes()==(out/'media'/page/id/('1440-light-'+page+'.png')).read_bytes()
            print(mode,'two separate packets verified')
if __name__=='__main__':verify(Path(sys.argv[1]))
