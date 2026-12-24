from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 for w,h in [(1440,900),(390,844)]:
  errors=[]
  t=b.new_page(viewport=dict(width=w,height=h))
  t.on('console',lambda m:errors.append(m.text[:160]) if m.type=='error' else None)
  t.on('pageerror',lambda e:errors.append(str(e)[:200]))
  t.on('request',lambda r:errors.append('network') if r.url.startswith('http') else None)
  t.goto(Path(sys.argv[1]).resolve().as_uri())
  n=t.locator('nav button').count()
  assert n in [5,7]
  for i in [*range(n),0]:
   t.locator('nav button').nth(i).click()
   t.wait_for_timeout(330)
   info=t.locator('iframe:visible').evaluate('f=>[f.contentWindow.orbit?.read().route,f.contentDocument.body.innerText.length,f.contentDocument.documentElement.scrollWidth]')
   print(w,i,info)
   assert not errors,errors[:2]
   assert info[1]>50 and info[2]<=w and info[0]==t.evaluate('i=>pages[i][2]',i)
  t.locator('#how').click()
  t.locator('#close').click()
  t.close()
 b.close()
