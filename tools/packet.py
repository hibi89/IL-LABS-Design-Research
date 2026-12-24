"""Private packaging only. Keep the owner folder and role folders separate."""
from pathlib import Path
import os,sys,shutil,json,re
from capture import digest,SCENES

def files(src,excluded):
    for base,dirs,names in os.walk(src):
        dirs[:]=sorted(x for x in dirs if x not in excluded)
        for d in dirs:
            if (Path(base)/d).is_symlink():raise ValueError("linked folder")
        for name in sorted(names):yield Path(base)/name

def read(path):return json.loads(path.read_text(encoding='utf-8-sig'))
def copy_folder(src,out,excluded=()):
    if out.exists():raise FileExistsError(out)
    if not src.is_dir():raise FileNotFoundError(src)
    for p in files(src,excluded):
        rel=p.relative_to(src)
        if p.is_symlink():raise ValueError('linked input')
        if not p.is_file():continue
        target=out/rel
        target.parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(p,target)
        os.utime(target,(1704067200,1704067200))

def check_inputs(root,secrets):
    flags=[]
    for p in root.rglob('*'):
        if not p.is_file():continue
        if p.suffix.lower() not in ['.js','.css','.mjs','.html','.jsx','.ts','.tsx','.json','.md','.svg','.png','.jpg','.webm','.ico','.woff2'] and p.name!='.gitignore':
            flags.append(str(p.relative_to(root)));continue
        data=p.read_bytes()
        s=p.name+' '+(data.decode('utf-8',errors='ignore') if p.suffix not in ('.png','.webm','.woff2','.ico','.jpg') else '')
        if any(x in s for x in secrets) or re.search(r'ORBIT-local-|UI.?UX.?Pro.?Max|transitions\.dev|외부 도구|자체 루프|[A-E]군\b|[A-Z]:[\\/]+Users[\\/]',s,re.I):
            flags.append(str(p.relative_to(root)))
    if flags:raise ValueError('inspect possible condition markers: '+str(flags))

def package(private,out,runfile):
    for p in [private,out,runfile]:
        assert not any((folder/'.git').exists() for folder in (p,*p.parents))
    assert not out.exists()
    runs=read(runfile)
    plan=read(private/'owner-only.json')
    key=plan['key']
    pages=list(plan['sheets'])
    heat=pages==['P01-P03-P05']
    assert heat or pages==['P04','P06']
    assert set(key.values())==set(runs) and len(key)==len(runs)
    assert len(key) in ((5,) if heat else (2,3))
    secrets=[v[k] for v in runs.values() for k in ['sha','folder']]
    hashes={}
    for id,arm in sorted(key.items()):
        assert re.fullmatch('[a-f0-9]{10}',id)
        v=runs[arm]
        version=runfile.parent/'versions'/v['sha']
        copy_folder(version/'source',out/'tech'/id,('dist','node_modules','.git','evidence'))
        for page in pages:
            folder=version if heat else version/page
            log=read(folder/'log.json')
            media=folder/'media'
            expected={f'{w}-{theme}-{name}' for w in (1440,390) for theme in ('light','dark') for _,name in SCENES[page]}
            assert set(log['frames'])==expected
            assert all(log['frames'][k]['route']==route and log['frames'][k]['theme']==k.split('-')[1]
                       for route,name in SCENES[page] for k in expected if k.endswith(name))
            assert {p.relative_to(media).as_posix():digest(p) for p in media.rglob('*') if p.is_file()}==log['hashes']
            assert all(f['title'].endswith('ORBIT') or f['title'].startswith('ORBIT') for f in log['frames'].values())
            for role in ('media','visual'):
                dest=out/role if heat else out/role/page
                copy_folder(media,dest/id)
            if heat:hashes[id]=log['hashes']
            else:hashes.setdefault(page,{})[id]=log['hashes']
    check_inputs(out,secrets)
    for role in ['tech','visual']:
        for page in pages:
            target='form.json' if heat else page+'-form.json'
            shutil.copyfile(private/(page+'-'+role+'.json'),out/role/target)
    (private/'sanitized-hashes.json').write_text(json.dumps(hashes,indent=2),encoding='utf8')
    print('Review copies prepared. Verify visible titles, paths and source comments before handoff.')
if __name__=='__main__':package(*[Path(x).resolve() for x in sys.argv[1:]])
