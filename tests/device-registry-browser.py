from playwright.sync_api import sync_playwright
import os
ROOT=os.environ.get('SITE_ORIGIN','http://127.0.0.1:4323').rstrip('/')
BROWSER=os.environ.get('REGISTRY_BROWSER')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=BROWSER, headless=True, args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 messages=[]
 response=b.new_page().request.get(ROOT+'/devices/specifications.json')
 assert response.ok,response.status
 dataset=response.json()
 assert dataset['schema']==1 and len(dataset['devices'])>=153
 assert all(item['claims'] for item in dataset['devices'])
 assert any(c['status']=='inferred' and c.get('note') for item in dataset['devices'] for c in item['claims'])
 assert next(r for r in dataset['devices'] if r['slug']=='73-bisc-wireless-subdural-cmos-array')['metrics']['physicalSites']['plottedValue']==65536
 for width,height in [(1440,940),(390,844),(320,720)]:
  page=b.new_page(viewport={'width':width,'height':height},has_touch=width<600,is_mobile=width<600)
  page.on('pageerror', lambda err: messages.append(str(err)))
  for path in ['/devices/','/devices/compare/','/devices/models/','/devices/04-neuropixels-probe/','/devices/36-neuropixels-2-0/','/devices/73-bisc-wireless-subdural-cmos-array/','/devices/165-argus-ii-retinal-prosthesis/','/devices/218-axonova-tissue-engineered-nerve-graft/']:
   response=page.goto(ROOT+path,wait_until='domcontentloaded')
   assert response.status==200, (path,response.status)
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),(width,path,page.evaluate('document.documentElement.scrollWidth'))
  page.goto(ROOT+'/devices/compare/?device=01-utah-microelectrode-array',wait_until='networkidle')
  page.wait_for_function('document.querySelector("[data-count]").textContent.includes("plotted")')
  assert set(page.locator('tr[data-slug]').evaluate_all('rows => rows.map(r=>r.dataset.slug)')) == {d['slug'] for d in dataset['devices']}
  assert 'Utah' in page.locator('tr.selected').inner_text()
  page.locator('[data-metric]').select_option('recordingSampleRateHz')
  page.locator('[data-query]').fill('Neuropixels')
  assert page.locator('tbody tr:visible').count() >= 6
  assert page.locator('td[data-bars] .bar:visible').count() >= 1
  if page.locator(".filter-toggle").is_visible(): page.locator(".filter-toggle").click()
  page.locator('[data-logarithmic]').check()
  assert 'log₁₀' in page.locator('[data-count]').inner_text()
  page.locator('button[type=reset]').click()
  page.wait_for_function('count => document.querySelectorAll("tr[data-slug]:not([hidden])").length === count',arg=len(dataset['devices']))
  page.locator('[data-query]').fill('Neuropixels')
  page.locator('[data-slug="04-neuropixels-probe"] input').check()
  page.locator('[data-compare]').click()
  assert page.locator('#compare-matrix th[scope=col]').count() == 2
  page.reload(wait_until='networkidle')
  assert page.locator('#compare-matrix').is_visible()
  assert '960 sites' in page.locator('#compare-matrix').inner_text()
  page.goto(ROOT+'/devices/04-neuropixels-probe/',wait_until='domcontentloaded')
  sheet=page.locator('article.post section.content#engineering-datasheet')
  assert sheet.locator('table').count() >= 6
  assert sheet.locator('td').evaluate_all('(cells) => cells.some(cell => cell.textContent.trim() === "")')
  assert page.locator('.device-registry-surface').count()==0
  assert page.locator('#field-reference').count()==0
  assert page.locator('a[href="#field-reference"]').count()==0
  assert page.locator('article.post').evaluate('(post) => !!(post.querySelector(".content table").compareDocumentPosition(post.querySelector("#instrument-plate")) & Node.DOCUMENT_POSITION_FOLLOWING)')
  plate=page.locator('#instrument-plate')
  plate.locator('[data-load]').scroll_into_view_if_needed()
  assert plate.locator('canvas').count()==0
  plate.locator('[data-load]').click()
  plate.locator('canvas').wait_for(timeout=20000)
  plate.locator('[data-act=front]').click()
  labels=plate.locator('[data-act=labels]')
  labels.scroll_into_view_if_needed()
  labels.click()
  assert labels.get_attribute('aria-pressed')=='false'
  plate.locator('[data-part=contacts]').click()
  assert plate.locator('[data-part=contacts]').get_attribute('aria-pressed')=='true'
  plate.locator('[data-act=isolate]').click()
  assert plate.locator('[data-act=isolate]').get_attribute('aria-pressed')=='true'
  if width == 390:
   page.goto(ROOT+'/devices/73-bisc-wireless-subdural-cmos-array/#instrument-plate',wait_until='domcontentloaded')
   assert '7.68 ± 3.11' in page.locator('#engineering-datasheet table tr').filter(has_text='Noise floor or SNR').inner_text()
   assert '108.48 Mbit/s' in page.locator('#engineering-datasheet table tr').filter(has_text='Telemetry bandwidth').inner_text()
   plate=page.locator('#instrument-plate')
   plate.locator('[data-load]').click()
   plate.locator('canvas').wait_for(timeout=20000)
   plate.locator('[data-part=contacts]').click()
   assert plate.locator('[data-part=contacts]').get_attribute('aria-pressed')=='true'
   symbolic=next((r['url'] for r in dataset['devices'] if not r['interactiveModel'] and r['components']),None)
   assert symbolic
   page.goto(ROOT+symbolic+'#instrument-plate',wait_until='domcontentloaded')
   diagram=page.locator('#instrument-plate')
   assert diagram.get_attribute('data-plate-model')=='symbols'
   diagram.locator('[data-load]').click()
   diagram.locator('canvas').wait_for(timeout=20000)
   assert diagram.locator('[data-scale]').is_hidden()
  print(f'Browser layout and interactive controls passed at {width}px',flush=True)
  page.close()
 assert not messages,messages
 b.close()
print('3 desktop/mobile viewports: registry, compare, model finder, device routes, original tables, blank cells, and lazy 3D controls passed')
