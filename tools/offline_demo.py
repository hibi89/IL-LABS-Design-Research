"""Offline demo shell. Encapsulate each already-built module without an HTTP dependency."""
import base64,hashlib,re,json,sys
from pathlib import Path

def encoded(payload):return base64.b64encode(payload).decode('ascii')
def embed(root):
    html=(root/'index.html').read_text(encoding='utf-8')
    assets={p.name:p.read_bytes() for p in (root/'assets').iterdir() if p.is_file()}
    def asset(url):
        p=url.lstrip('./')
        assert p.startswith('assets/') and '/' not in p[7:]
        return assets[p[7:]]
    def public_images(s):
        for k,b in assets.items():
            if k.endswith('.svg'):s=s.replace('/assets/'+k,'data:image/svg+xml;base64,'+encoded(b))
        return s
    # srcdoc resolves relative History URLs against the outer file. Mirror hash routes locally.
    shim="""const originalReplace=history.replaceState.bind(history);history.replaceState=(state,title,url)=>{if(typeof url==='string'&&url.startsWith('#/')){location.hash=url;return}return originalReplace(state,title,url)};document.addEventListener('click',e=>{const h=e.target.closest('a')?.getAttribute('href');if(!e.defaultPrevented&&h?.startsWith('#/')){e.preventDefault();window.orbit.navigate(h.slice(1))}})"""
    html=html.replace('</head>','<script>'+shim+'</script></head>')
    scripts=["'sha256-"+encoded(hashlib.sha256(shim.encode()).digest())+"'"]
    def inline(m):
        js=public_images(asset(m[1]).decode('utf8')).replace('</script','<\\/script')
        scripts.append("'sha256-"+encoded(hashlib.sha256(js.encode()).digest())+"'")
        return '<script type="module">'+js+'</script>'
    html=re.sub(r'<script[^>]*src="([^"]+)"[^>]*></script>',inline,html)
    html=re.sub(r'<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>',lambda m:'<style>'+public_images(asset(m[1]).decode('utf8'))+'</style>',html)
    html=re.sub(r'<link rel="icon"[^>]*>','',html)
    assert scripts
    policy="default-src 'none'; script-src "+' '.join(scripts)+"; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'"
    html=re.sub('<meta http-equiv="Content-Security-Policy"[^>]*>',lambda m:'<meta http-equiv="Content-Security-Policy" content="'+policy+'">',html,count=1)
    return encoded(html.encode()),scripts

def build(dest,dirs):
    assert len(dirs) in [2,3]
    source=Path(__file__).with_name('offline.html').read_text(encoding='utf8')
    from html import escape
    notice=Path(__file__).with_name('react-notice.txt').read_text(encoding='utf8')
    source=source.replace('</dialog>', '<details><summary>React · React DOM · Scheduler</summary><pre style="white-space:pre-wrap">'+escape(notice)+'</pre></details></dialog>')
    bundles=[embed(x) for x in dirs]
    source=source.replace('__DATA__',json.dumps([x[0] for x in bundles]))
    scripts=[s for _,l in bundles for s in l]
    js=source.split('<script>')[1].split('</script>')[0]
    scripts.append("'sha256-"+encoded(hashlib.sha256(js.encode()).digest())+"'")
    source=source.replace('__HASHES__',' '.join(scripts))
    dest.write_text(source,encoding='utf8',newline='\n')
if __name__=='__main__':build(Path(sys.argv[1]),[Path(x) for x in sys.argv[2:]])
