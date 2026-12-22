"""Exercise only local Astro output: simulations + register -> unified record -> exact ready HTML."""
from pathlib import Path
from hashlib import sha256
from playwright.sync_api import sync_playwright
import argparse,json,os,re
P=Path(__file__).resolve().parents[1]
q=argparse.ArgumentParser()
q.add_argument('--base',default='http://127.0.0.1:8766');q.add_argument('--require-ready',action='append',default=[])
q.add_argument('--out',type=Path,default=Path('/tmp/bts-equipment-revisions-browser.json'))
q.add_argument('--screenshot',type=Path);args=q.parse_args()
data=json.loads((P/'src/data/equipment-revisions.generated.json').read_text())['records']
d={row['id']:row for row in data}
R='/simulations/equipment/'
assert all(d[i]['status']=='ready' for i in args.require_ready)
chrome=os.getenv('CHROME_BIN',str(P.parents[1]/'production-equipment-qa/runtime/chrome-bin/chrome'))
checks={}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 ctx=b.new_context(viewport={'width':1320,'height':940},color_scheme='light',accept_downloads=True)
 ctx.route('**/*',lambda r: r.continue_() if r.request.url.startswith(args.base+'/') else r.abort())
 page=ctx.new_page();errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 def go(p):
  resp=page.goto(args.base+p,wait_until='domcontentloaded')
  assert resp and resp.status==200,(p,resp)
 def listing():
  page.wait_for_url(re.compile(re.escape(args.base+R)+r'(?:\?.*)?$'))
  page.wait_for_selector('#equipment-filter:not([hidden])');assert page.locator('.register-row').count()==199
 def shown(n):
  page.wait_for_function('n=>document.querySelector("#equipment-count").textContent.startsWith(n+" of ")',arg=n)
  assert page.locator('.register-row:visible').count()==n
 def nav(id):
  return page.locator('.register-row[data-id="'+id+'"] h3 a')
 go('/simulations/')
 page.locator('a[href="'+R+'"]').first.click();listing();shown(199)
 if args.screenshot:page.screenshot(path=str(args.screenshot/'equipment-revision-library-desktop.png'),timeout=15000)
 page.locator('#equipment-filter [name=q]').fill('02-07');shown(1);assert '02-07' in page.url and nav('02-07').is_visible()
 page.locator('#equipment-filter [name=kind]').select_option('documentary');shown(0);assert page.locator('#no-equipment').is_visible()
 page.get_by_role('button',name='Clear filters').click();shown(199)
 go(R+'revised/?q=synthecon&kind=documentary');listing();shown(1);assert nav('07-15').is_visible()
 go(R+'revised/?zone=07&kind=documentary');listing();shown(15)
 page.locator('#equipment-filter [name=status]').select_option('ready');shown(sum(r['status']=='ready' and r['kind']=='documentary' and r['id'].startswith('07-') for r in data))
 checks['simulationsCatalogueFilters']=True
 go(R)
 reg=page.locator('#equipment-02-07')
 assert reg.locator('.register-revision a').get_attribute('href')==R+'02-07/#revised-scope'
 reg.get_by_role('link',name='Spin coater',exact=True).click()
 assert page.url==args.base+R+'02-07/'
 page.get_by_role('link',name='Open simulator').wait_for()
 assert 'Bounded virtual exercise' in page.locator('#revised-scope').inner_text()
 checks['existingRecordDeepLinkAndOriginalSimulator']=True
 for id in ['02-07','07-15','15-13',*args.require_ready]:
  row=d[id]
  go(R+id+'/revised/')
  page.wait_for_url(args.base+R+id+'/')
  page.locator('#revised-evidence').click()
  page.locator('details[open] li').first.wait_for()
  label='Documentary model' if row['kind']=='documentary' else 'Bounded virtual exercise'
  assert label in page.locator('#revised-scope').inner_text()
  a=page.locator('a[data-preview-launch]')
  if row['status']!='ready':
   assert a.count()==0 and 'not yet available' in page.locator('.eq-sheet').inner_text()
  else:
   assert a.count()==1
   u=a.get_attribute('href')
   res=ctx.request.get(args.base+u)
   # Publication applies the site theme after unpacking the pinned preview.
   path=Path('equipment-revised')/id/row['entry']
   assert sha256((P/'public'/path).read_bytes()).hexdigest()==row['sha256']
   assert res.status==200 and res.body()==(P/'dist'/path).read_bytes()
   a.click()
   assert 'equipment-revised/'+id+'/' in page.url and not page.evaluate('window.top!==window')
   if id=='02-07':
    page.wait_for_selector('[data-ready=true]',timeout=30000)
    page.locator('[data-action="release"]').click();page.locator('[data-action="lid"]').click()
    assert page.locator('canvas').count()>0
   if id=='07-15':
    page.wait_for_selector('#scene[data-ready=true]',timeout=30000)
    page.locator('[data-action="square"]').click();page.wait_for_function('instrumentSnapshot().settled')
    page.locator('[data-action="record"]').click()
    with page.expect_download() as e:page.locator('#json').click()
    a1=json.loads(Path(e.value.path()).read_text());assert a1['areaMm2']==100 and a1['perimeterMm']==40 and not a1['capture']['physicalInstrumentConnected']
   checks['readyLaunchAndExactBytes-'+id]=True
 checks['unavailableDoesNotExposeLauncher']=any(r['status']!='ready' for r in data)
 ctx2=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,color_scheme='dark')
 ctx2.route('**/*',lambda r: r.continue_() if r.request.url.startswith(args.base+'/') else r.abort())
 p=ctx2.new_page();p.on('pageerror',lambda e:errs.append(str(e)))
 p.goto(args.base+R+'revised/?q=15-13',wait_until='domcontentloaded');p.wait_for_selector('#equipment-filter:not([hidden])')
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert p.locator('.register-row:visible').count()==1 and p.locator('.register-row:visible').get_attribute('data-id')=='15-13'
 if args.screenshot:p.screenshot(path=str(args.screenshot/'equipment-revision-library-mobile.png'),timeout=15000)
 p.locator('.register-row:visible h3 a').click();p.wait_for_url(args.base+R+'15-13/')
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errs,errs
 checks.update({'narrowWidth390':True,'browser':b.version,'pageErrors':errs})
 args.out.write_text(json.dumps(checks,indent=2)+'\n')
 print(checks);b.close()
