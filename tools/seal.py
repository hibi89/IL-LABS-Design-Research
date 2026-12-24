"""Seal independent reviewer submissions without reading the assignment map."""
import json,sys,hashlib,math
from pathlib import Path

def read(path):return json.loads(path.read_text(encoding='utf-8-sig'))
def require(ok):
    if not ok:raise ValueError("invalid or incomplete submission")
def seal(folder,submission,page,role):
    require(role in ('tech','visual') and page in ('P01-P03-P05','P04','P06'))
    for p in [folder,submission]:
        require(not any((q/'.git').exists() for q in [p,*p.parents]))
    form=folder/(page+'-'+role+'.json')
    lock=folder/(page+'-'+role+'.seal')
    require(not lock.exists())
    original=read(form)
    answer=read(submission)
    require(original.keys()==answer.keys() and not original['reviewer'] and answer['reviewer'].strip())
    for a,b in zip(original['scores'],answer['scores'],strict=True):
        require({**b,'score':None,'evidence':''}==a)
        n=b['score']
        require(type(n) in (int,float) and math.isfinite(n) and 0<=n<=a['max'] and b['evidence'].strip())
    if role=='tech':
        for a,b in zip(original['checks'],answer['checks'],strict=True):
            require({**b,'passed':None,'evidence':''}==a and type(b['passed']) is bool and b['evidence'].strip())
    data=json.dumps(answer,ensure_ascii=False,indent=2).encode()
    tmp=folder/(page+'-'+role+'.tmp')
    with tmp.open('xb') as f:f.write(data)
    tmp.replace(form)
    with lock.open('x') as f:f.write(hashlib.sha256(data).hexdigest())
    print(role,len(answer['scores']),'sealed')
if __name__=='__main__':seal(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve(),sys.argv[3],sys.argv[4])
