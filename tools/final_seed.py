"""Build an isolated UI-free common tree for P04/P06. Never copy heat candidates."""
from pathlib import Path
import sys,shutil,json
root=Path(__file__).resolve().parents[1]
def make(out):
    out=out.resolve()
    if any((p/'.git').exists() for p in out.parents):raise ValueError('use a new external directory')
    out.mkdir()
    for name in ('.gitignore','baseline.json','core.mjs','index.html','package-lock.json'):
        shutil.copyfile(root/'starter'/name,out/name)
    pkg=json.loads((root/'starter/package.json').read_text())
    pkg['scripts']['test']='node --test scenarios.test.mjs'
    (out/'package.json').write_text(json.dumps(pkg,indent=2)+'\n',encoding='utf8')
    for name in ('main.mjs','scenarios.mjs','scenarios.test.mjs','BRIEF.md'):
        s=(root/'finals'/name).read_text(encoding='utf8')
        (out/name).write_text(s.replace('../starter/core.mjs','./core.mjs'),encoding='utf8',newline='\n')
if __name__=='__main__':make(Path(sys.argv[1]))
