from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge')
 for width in [1440,390]:
  t=b.new_page(viewport=dict(width=width,height=930))
  err=[]
  t.on('pageerror',lambda e:err.append(str(e)))
  t.goto(Path(sys.argv[1]).resolve().as_uri())
  for page in ['비용 분석','장애와 복구']:
   for size,w in [('PC',1440),('모바일',390)]:
    for theme in ['밝게','어둡게']:
     for name in (page,size,theme):t.get_by_role('button',name=name,exact=True).click()
     t.evaluate("async()=>Promise.all(Array.from(document.querySelectorAll('section img')).map(x=>x.decode()))")
     assert t.locator('section img').evaluate_all("imgs=>imgs.map(i=>i.naturalWidth)")==[w]*3
     assert t.evaluate('document.documentElement.scrollWidth')<=width
     t.locator('.shot').first.click()
     t.keyboard.press('ArrowRight')
     assert t.locator('dialog [aria-pressed=true]').inner_text()=='시안 2'
     t.keyboard.press('Escape')
  assert not err,err
  print('gallery',width,'OK')
  t.close()
 b.close()
