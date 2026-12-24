"""Create a portable, score-free local gallery from anonymous final captures."""
from pathlib import Path
import base64,hashlib,json,sys,struct
def build(media,order,target):
    assert 2<=len(order)<=3 and len(set(order))==len(order)
    frames=[]
    for ident in order:
        card={}
        for page in ['P04','P06']:
            for width,height in [(1440,900),(390,844)]:
                for theme in ['light','dark']:
                    key=f'{width}-{theme}-{page}'
                    src=media/page/ident/(key+'.png')
                    png=src.read_bytes()
                    assert png[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',png[16:24])==(width,height)
                    card[key]='data:image/png;base64,'+base64.b64encode(png).decode()
        frames.append(card)
    template=Path(__file__).with_name('showcase.html').read_text(encoding='utf8')
    with target.open('x',encoding='utf8') as f:f.write(template.replace('__FRAMES__',json.dumps(frames)))
    print(len(order)*8,hashlib.sha256(target.read_bytes()).hexdigest())
if __name__=='__main__':
    build(Path(sys.argv[1]),sys.argv[3:],Path(sys.argv[2]))
