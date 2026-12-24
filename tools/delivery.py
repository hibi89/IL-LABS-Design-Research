from pathlib import Path
import json, shutil,sys,zipfile,hashlib
from offline_demo import build

def package(manifest,path):
    setup=json.loads(manifest.read_text(encoding='utf8'))
    path.mkdir()
    tools=Path(__file__).resolve().parent
    for folder,src in setup.items():
        assert folder in ('overview','operations','administration','recovery')
        root=Path(src)
        assert (root/'package-lock.json').is_file() and not (root/'package-lock.json').is_symlink()
        for p in root.rglob('*'):
            rel=p.relative_to(root)
            if any(x in ('.git','dist','evidence','node_modules','.vite','__pycache__') for x in rel.parts):continue
            if p.is_symlink():raise ValueError('linked asset')
            if not p.is_file() or p.name in ['BRIEF.md','README.md','source.lock.json','verify.mjs','build.mjs','.gitignore']:continue
            assert p.suffix.lower() in ['.mjs','.js','.jsx','.html','.css','.ts','.tsx','.json','.svg','.ico','.woff2','.png'],p.name
            assert not any(x.startswith('.') for x in rel.parts)
            dest=path/folder/rel
            dest.parent.mkdir(exist_ok=True,parents=True)
            shutil.copyfile(p,dest)
    (path/'tools').mkdir()
    for name in ('offline.html','offline_demo.py','offline_test.py','react-notice.txt'):
        shutil.copyfile(tools/name,path/'tools'/name)
    shutil.copyfile(tools/'delivery.md',path/'README.md')
    build(path/'ORBIT.html',[Path(setup[x])/'dist' for x in ['overview','operations','administration','recovery'] if x in setup])

def archive(root):
    files=sorted(p for p in root.rglob('*') if p.is_file())
    assert not any('node_modules' in p.parts or '.git' in p.parts for p in files)
    digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
    hashes={p.relative_to(root).as_posix():digest(p) for p in files}
    (root/'SHA256.json').write_text(json.dumps(hashes,indent=2),encoding='utf8')
    target=root.with_suffix('.zip')
    with zipfile.ZipFile(target,'x',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
        for p in files+[root/'SHA256.json']:z.write(p,p.relative_to(root).as_posix())
    with zipfile.ZipFile(target) as z:
        assert z.testzip() is None
        for n,v in hashes.items():assert hashlib.sha256(z.read(n)).hexdigest()==v
    print(len(files),digest(target))
if __name__=='__main__':
    if sys.argv[1]=='pack':package(Path(sys.argv[2]),Path(sys.argv[3]))
    elif sys.argv[1]=='archive':archive(Path(sys.argv[2]))
    else:raise ValueError('expected pack or archive')
