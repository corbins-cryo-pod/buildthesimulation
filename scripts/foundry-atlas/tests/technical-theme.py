"""Verify the published Foundry and Register theme, locally or on the live site."""
import argparse, os
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('base',help='HTTP URL of built static site')
parser.add_argument('--screens',type=Path)
args=parser.parse_args()
base=args.base.rstrip('/')
routes={
 'atlas':'/simulations/foundry/#atlas',
 'masmanidis':'/simulations/masmanidis-64d-foundry/',
 'neuropixels':'/simulations/neuropixels-foundry/',
 'handoff':'/simulations/foundry/process-handoff/',
 'register':'/simulations/equipment/',
 'simulator':'/simulations/equipment/03-02/simulator/',
 'prototype':'/equipment-prototypes/11-05/',
 'revision':'/equipment-revised/07-03/Nikon-Ts2FL-07-03.html',
 'revision-external-css':'/equipment-revised/14-11/index.html',
 'updated':'/equipment-phase4/07-03/'
}
PAIRS={'light':['rgb(245, 241, 230)','rgb(17, 17, 17)'],'dark':['rgb(38, 37, 35)','rgb(238, 229, 213)']}

def inspect(page,name,route,theme):
 response=page.goto(base+route,wait_until='domcontentloaded')
 assert response and response.status==200,(route,response.status if response else None)
 assert page.locator('html').get_attribute('data-theme')==theme,(route,theme)
 head=page.locator('#bts-technical-mast' if name not in {'register','simulator','atlas'} else 'main.wrap > header.hero')
 assert head.is_visible(),name
 if name not in {'register','simulator','atlas'}:
  assert head.evaluate('e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).color]')==PAIRS[theme],(name,theme)
  assert page.locator('h1').first.evaluate('e=>getComputedStyle(e).fontFamily').startswith('"Twentieth Century"'),name
 if name=='simulator':
  primary=page.locator('.equipment button.primary').first
  assert primary.evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(188, 164, 127)'
 assert page.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')<=1,(name,theme,page.viewport_size)
 if args.screens:
  args.screens.mkdir(parents=True,exist_ok=True)
  page.screenshot(path=str(args.screens/f"{name}-{theme}-{page.viewport_size['width']}.png"),animations='disabled')

with sync_playwright() as pw:
 options={'args':['--no-sandbox','--no-proxy-server','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 if os.environ.get('CHROME_BIN'):options['executable_path']=os.environ['CHROME_BIN']
 browser=pw.chromium.launch(**options)
 for width in [1440,390]:
  context=browser.new_context(viewport={'width':width,'height':890}, color_scheme='dark')
  context.add_init_script("""(() => { if (localStorage.getItem('bts_theme')===null) localStorage.setItem('bts_theme','light'); })()""")
  page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  for theme in ['light','dark']:
   for name,route in routes.items():inspect(page,name,route,theme)
   page.locator('[data-theme-toggle]').first.click()
   assert page.locator('html').get_attribute('data-theme')==('dark' if theme=='light' else 'light')
  page.goto(base+routes['register']);page.locator('#equipment-filter input[type=search]').fill('02-03')
  assert 0<page.locator('.eq-row:not([hidden])').count()<199
  assert page.locator('#equipment-02-03').is_visible()
  page.goto(base+routes['masmanidis']+'#foundry-playback');page.get_by_role('button',name='Play workflow',exact=False).first.click()
  page.wait_for_selector('.cr-world-canvas',timeout=20000)
  assert page.locator('.cr-world-canvas').count()==1
  assert not errors,errors
  context.close()
 browser.close()
print('Verified 40 viewport/theme/routes and both mobile and desktop Foundry playback.')
