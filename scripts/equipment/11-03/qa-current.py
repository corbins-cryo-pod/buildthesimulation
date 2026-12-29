from pathlib import Path
from playwright.sync_api import sync_playwright
import hashlib,json,os,io
from PIL import Image
out=Path(os.environ.get('BTS_EVIDENCE','evidence'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['BTS_CHROMIUM'],headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 ctx=b.new_context(viewport={'width':1280,'height':1000},accept_downloads=True)
 pg=ctx.new_page(); errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 resp=pg.goto(os.environ.get('BTS_BASE','http://127.0.0.1:4314')+'/simulations/equipment/11-03/current/',wait_until='networkidle');print('HTTP',resp.status)
 pg.wait_for_function("document.querySelector('#otg-viewstatus')?.textContent.includes('loaded')",timeout=35000)
 pg.wait_for_function("!document.querySelector('#otg-connect').disabled",timeout=15000)
 def capture(name):pg.screenshot(path=out/(name+'.png'),full_page=True)
 def layout(page):
  page.evaluate('document.fonts.ready')
  return page.evaluate('''() => {const q=s=>document.querySelector(s),g=s=>getComputedStyle(q(s)),r=s=>q(s).getBoundingClientRect();return {grid:g('.otg-columns').display,tracks:g('.otg-columns').gridTemplateColumns,canvasHeight:r('#otg-model').height,canvasWidth:r('#otg-model').width,left:r('.otg-columns section:first-child').x,right:r('.otg-columns section:last-child').x,bodyFont:g('body').fontFamily,headingFont:g('#otpg-current h3').fontFamily,wide:g('.wrap-wide').maxWidth,paper:g('html').getPropertyValue('--paper').trim(),fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family)}}''')
 def swatch(page,name):
  data=page.locator('#otg-model').screenshot();(out/(name+'-canvas.png')).write_bytes(data);return Image.open(io.BytesIO(data)).convert('RGB').getpixel((12,12))
 desk=layout(pg);assert desk['grid']=='grid' and len(desk['tracks'].split())==2 and desk['canvasHeight']==420 and desk['right']>desk['left'] and desk['wide']=='1600px',desk
 assert 'TeX Gyre Schola' in desk['bodyFont'] and 'Twentieth Century' in desk['headingFont'] and any('TeX Gyre Schola' in f for f in desk['fonts']) and any('Twentieth Century' in f for f in desk['fonts']),desk
 light=swatch(pg,'light');assert min(light)>150,light
 capture('default')
 pg.locator('#otg-front').click();cv=pg.locator('#otg-model');box=cv.bounding_box();cv.click(position={'x':box['width']/2+box['height']*.187,'y':box['height']/2+box['height']*.031});assert pg.locator('#otg-port').input_value()=='4';capture('front-picked');pg.locator('#otg-rear').click();capture('rear');pg.locator('#otg-overview').click()
 pg.locator('select[name="1-mode"]').select_option('input')
 pg.locator('select[name="2-mode"]').select_option('output')
 pg.locator('select[name="2-start"]').select_option('trigger')
 pg.locator('select[name="2-trigger"]').select_option('1')
 pg.locator('input[name="2-period"]').fill('10')
 pg.locator('input[name="2-width"]').fill('3')
 pg.locator('input[name="2-count"]').fill('3')
 pg.locator('#otg-program button').click()
 key='bts.instrument.11-03.virtual.v1'
 raw=lambda:pg.evaluate('(k)=>localStorage.getItem(k)',key)
 assert json.loads(raw())['revision']==1
 pg.locator('#otg-port').select_option('1'); pg.locator('#otg-connect').click()
 pg.locator('#otg-port').select_option('2'); pg.locator('#otg-peer').select_option('virtual-observer'); pg.locator('#otg-connect').click()
 before=raw(); pg.locator('#otg-connect').click();assert raw()==before
 pg.locator('#otg-port').select_option('1');pg.locator('#otg-duration').fill('30');pg.locator('#otg-at').fill('2');pg.locator('#otg-trigger').click()
 r=raw();s=json.loads(r);assert len(s['run']['observed'])==6 and len(s['run']['edges'])==8
 pg.wait_for_timeout(650);assert raw()==r
 pg.locator('#otg-at').fill('31');pg.locator('#otg-trigger').click();assert raw()==r;pg.locator('#otg-at').fill('2')
 capture('trigger')
 with pg.expect_download() as dl:pg.locator('#otg-export').click()
 dl.value.save_as(out/'session.json');assert (out/'session.json').read_text()==r
 pg2=ctx.new_page();pg2.goto(pg.url,wait_until='networkidle');pg2.wait_for_function("document.querySelector('#otg-status').textContent.includes('Already open')")
 assert pg2.locator('#otg-connect').is_disabled()
 pg2.close();pg.reload(wait_until='networkidle');pg.wait_for_function("!document.querySelector('#otg-connect').disabled");assert raw()==r
 pg.locator('#otg-clear').click();assert json.loads(raw())['run'] is None
 pg.locator('#otg-import').set_input_files(out/'session.json');pg.wait_for_function("document.querySelector('#otg-status').textContent.includes('Imported verified')");assert raw()==r
 pg.locator('[data-theme-toggle]').first.click();capture('dark');dark=swatch(pg,'dark');assert max(dark)<70 and desk['paper']!=layout(pg)['paper'],(light,dark)
 pg.set_viewport_size({'width':390,'height':844});pg.wait_for_timeout(250);capture('mobile');assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth+2');mobile=layout(pg);assert mobile['grid']=='grid' and len(mobile['tracks'].split())==1 and mobile['canvasHeight']==320 and mobile['left']==mobile['right'],mobile
 pg.evaluate("document.querySelector('#otg-model').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
 pg.wait_for_function("document.querySelector('#otg-status').textContent.includes('3D source lost')");assert pg.locator('#otg-manual').is_disabled();assert raw()==r
 capture('source-lost')
 # Independent browser context: invalid stored text is neither reset nor exported as default state.
 bad_ctx=b.new_context(viewport={'width':1280,'height':1000},accept_downloads=True);bad=bad_ctx.new_page();bad.goto(pg.url,wait_until='networkidle');bad.evaluate('([k,v])=>localStorage.setItem(k,v)',[key,'not-json\n\u03bc']);bad.reload(wait_until='networkidle')
 bad.wait_for_function("document.querySelector('#otg-status').textContent.includes('Stored session is invalid')")
 assert bad.locator('#otg-connect').is_disabled() and bad.locator('#otg-import').is_disabled() and 'read-only template' in bad.locator('#otg-revision').inner_text()
 with bad.expect_download() as dl:bad.locator('#otg-export').click()
 assert dl.value.suggested_filename=='11-03-unvalidated-session.txt'
 dl.value.save_as(out/'malformed.txt');assert (out/'malformed.txt').read_bytes()=="not-json\n\u03bc".encode() and bad.evaluate('(k)=>localStorage.getItem(k)',key)=="not-json\n\u03bc"
 bad.screenshot(path=out/'malformed-readonly.png',full_page=True);bad_ctx.close()
 # Abort the actual GLB in a fresh context with a known valid persisted record.
 failed_ctx=b.new_context(viewport={'width':1280,'height':1000},accept_downloads=True);failed=failed_ctx.new_page()
 failed.route('**/equipment/11-03/otpg4.glb',lambda route:route.abort());failed.add_init_script(script="localStorage.setItem("+json.dumps(key)+","+json.dumps(r)+");")
 failed.goto(pg.url,wait_until='networkidle');failed.wait_for_function("document.querySelector('#otg-viewstatus').textContent.includes('Digital editing and runs are disabled')")
 assert failed.locator('#otg-connect').is_disabled() and failed.locator('#otg-manual').is_disabled() and failed.locator('#otg-import').is_disabled()
 with failed.expect_download() as dl:failed.locator('#otg-export').click()
 dl.value.save_as(out/'source-unavailable.json');assert (out/'source-unavailable.json').read_text()==r and failed.evaluate('(k)=>localStorage.getItem(k)',key)==r
 failed.screenshot(path=out/'source-unavailable.png',full_page=True);failed_ctx.close()
 assert not errors,errors
 print(json.dumps({'revision':s['revision'],'edges':len(s['run']['edges']),'observed':len(s['run']['observed']),'raw_sha256':hashlib.sha256(r.encode()).hexdigest(),'errors':errors,'desktop':desk,'mobile':mobile,'light_canvas_rgb':light,'dark_canvas_rgb':dark,'checks':['documented source GLB visible','front pick CH4','rear view','four-channel program','directed cables','duplicate rejected raw preserved','trigger and observer','idle raw unchanged','invalid run refused raw unchanged','download equal','exclusive second tab','reload','import','theme toggle','mobile width','source loss edit refusal raw preserved','desktop computed responsive CSS and loaded fonts','mobile computed single column and viewer height','rendered charcoal/tan pixel swatches','malformed raw export/read-only preservation','failed GLB disabled edits/valid raw export']}))
 b.close()
