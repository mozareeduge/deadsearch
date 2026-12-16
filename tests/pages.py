from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
url=sys.argv[1] if len(sys.argv)>1 else Path('docs/index.html').resolve().as_uri()
with sync_playwright() as p:
 b=p.chromium.launch()
 t=b.new_page(reduced_motion="reduce")
 t.set_default_timeout(7000)
 errors=[]
 t.on('pageerror',lambda e: (errors.append(e),print(e)))
 def click(label):
  t.get_by_role('button',name=label,exact=True).click()
 def frame():
  return int(t.locator('main').get_attribute('data-frame'))
 for w,h in [(1366,768),(390,844)]:
  t.set_viewport_size(dict(width=w,height=h))
  t.goto(url)
  t.evaluate('document.fonts.ready')
  print(w,'controls',t.locator('[role=button]').count())
  if w>400:
   for i,x in enumerate(['Degree','PageRank','Harmonic','K-core','Betweenness']):
    click(x)
    assert frame()==[2,3,4,5,1][i]
    assert t.locator('[data-entity]').count()==10
   t.mouse.move(400,60);t.mouse.down();t.mouse.move(500,60);t.mouse.up()
   assert frame()==6
   click('DeadSearch')
  for x in ['DECEASED','BURIAL','GRAVE','ROW_IN_SECTION','SECTION','ROUTE_TARGET','routing(part)']:
   click(x)
   print(x,frame())
  assert frame()==21 and t.locator('rect[width="560"]').count()==176
  t.mouse.click(10,10)
  assert frame()==15
  t.keyboard.press('Escape')
  assert frame()==14
  click('ROW_IN_SECTION')
  click('۲ مکرر')
  assert frame()==22
  click('Fold / unfold')
  assert frame()==23
  click('Fold / unfold')
  assert frame()==22
  click('DeadSearch')
  click('BURIAL')
  t.get_by_role('button',name='23/36').click()
  assert frame()==20
  click('DeadSearch')
  for i,name in enumerate(['CEMETERY_ORG','MATCH','SEARCH_QUERY','VISITOR']):
   click(name)
   assert frame()==16+i
   click('DeadSearch')
  t.get_by_role('link',name='/bzo').click()
  assert t.locator('#s11').count()==1
  t.goto(url)
  t.get_by_role('link',name='Statement',exact=True).click()
  t.get_by_role('link',name='Open DECEASED').click()
  assert t.get_by_text('txtFatherName',exact=True).is_visible()
  t.keyboard.press('Escape')
  t.get_by_role('link',name='Reading the diagram',exact=True).click()
  assert t.evaluate('document.documentElement.scrollWidth <= innerWidth')
  for i in range(5):
   t.locator('#guide dt a').nth(i).click()
   assert frame()==i+1
   t.go_back()
  print(w,'statement and five index links passed')
 assert not errors
 b.close()
