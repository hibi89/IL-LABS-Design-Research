"""Compare frozen independent rounds in a private folder. No score imputation."""
from pathlib import Path
from datetime import datetime
from statistics import median
import sys,json,hashlib

def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def elapsed(row):
    a,b=(datetime.strptime(row[k],'%H:%M:%S') for k in ['start','end'])
    return (b-a).seconds

def compare(rounds):
    assert len(rounds)>=3
    arms=['ORIGINAL','CHAMPION','FUSION']
    pages=['P04','P06']
    observations={arm:{page:[] for page in pages} for arm in arms}
    seen=set()
    for folder in rounds:
        private=folder/'review'
        results=read(private/'delegated.json')
        key=read(private/'owner-only.json')['key']
        runs=read(folder/'runs.json')
        assert set(key.values())==set(runs)==set(arms)
        assert len(key)==len(arms)
        assert set(results)==set(pages)
        for arm,row in runs.items():
            assert row['sha'] not in seen
            seen.add(row['sha'])
        for page,v in results.items():
            for role in ['tech','visual']:
                raw=(private/(page+'-'+role+'.json')).read_bytes()
                assert hashlib.sha256(raw).hexdigest()==v['digests'][role]
            assert set(v['result'])==set(key)
            for ident,score in v['result'].items():
                arm=key[ident]
                sec=elapsed(runs[arm])
                assert 0<sec
                observations[arm][page].append(dict(design=score['design'],tech=score['technical'],
                    passed=score['technicalPass'],seconds=sec,withinBudget=sec<=1800 and runs[arm]['revisions']<=2))
    report={}
    for page in pages:
        data={}
        for a in arms:
            rows=observations[a][page]
            scores=[r['design'] for r in rows]
            peers=[[observations[b][page][i]['design'] for b in arms if b!=a] for i in range(len(rows))]
            seconds=[r['seconds'] for r in rows]
            data[a]=dict(scores=scores,median=median(scores),span=[min(scores),max(scores)],tech=[r['tech'] for r in rows],
                soleWins=sum(x>max(y) for x,y in zip(scores,peers)),tiedTop=sum(x==max(y) for x,y in zip(scores,peers)),
                clearWins=sum(x>=max(y)+5 for x,y in zip(scores,peers)),seconds=seconds,medianSeconds=median(seconds),
                techHolds=sum(not r['passed'] for r in rows),overBudget=sum(not r['withinBudget'] for r in rows))
        order=sorted(arms,key=lambda a:(-data[a]['median'],data[a]['medianSeconds']))
        margin=data[order[0]]['median']-data[order[1]]['median']
        report[page]=dict(results=data,margin=margin,close=margin<5,byMedian=order)
    return report
if __name__=='__main__':
    result=compare([Path(x) for x in sys.argv[1:]])
    print(json.dumps(result,ensure_ascii=False,indent=2))
