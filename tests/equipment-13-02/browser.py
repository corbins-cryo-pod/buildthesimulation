"""Actual Chromium static-entry smoke, never physical headset testing."""
import http.server, threading, functools, pathlib, json, os
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]
OUT=ROOT/'.git'/'qa-13-02'; OUT.mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=ROOT/'public'));threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/equipment-prototypes/13-02/current/'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('BTS_BROWSER','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    context=browser.new_context(viewport={'width':1500,'height':1000},color_scheme='light')
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    page.wait_for_function('window.crossbeamStationStatus?.().ready && crossbeamStationStatus().writer',timeout=30000)
    def status(): return page.evaluate('crossbeamStationStatus()')
    def click(a): page.locator(f'[data-action="{a}"]').click()
    def model_click(node,action):
        page.locator('#model').scroll_into_view_if_needed()
        target=status()['projectedPoints'][node]
        box=page.locator('#model').bounding_box()
        page.mouse.click(box['x']+target['x']*box['width'],box['y']+target['y']*box['height'])
        observed=status()['lastSelection']
        assert observed['source']=='pointer' and observed['action']==action and observed['accepted'], observed
    page.screenshot(path=OUT/'01-whole-light.png')
    initial=status()
    model_click('DoorHandle','open');page.wait_for_function('Math.abs(crossbeamStationStatus().drawerZ-.34)<.002')
    click('load');click('close');page.wait_for_function('Math.abs(crossbeamStationStatus().drawerZ)<.002');page.locator('[data-view="console"]').click();model_click('CaptureKey','capture');page.locator('#preset').click();click('capture')
    assert status()['state']['events'][-1]['type']=='capture'
    click('crop');click('capture');click('home');click('pump')
    def stage_bounds():
        page.wait_for_function("""() => {
          const canvas=document.querySelector('#model'), d=crossbeamStationStatus().stageCallouts;
          return d && d.canvas.width===canvas.clientWidth && d.canvas.height===canvas.clientHeight && d.labels.some(l=>l.id==='stage' && l.visible);
        }""")
        d=status()['stageCallouts'];w=d['canvas']['width'];h=d['canvas']['height'];protected=d['protectedBounds']
        assert d['protectedSource']=='CouponRoot',d
        expected={'stage':'YawRoot','sem':'SemLandmarkNose','fib':'FibLandmarkNose'}
        visible=[l for l in d['labels'] if l['visible']]
        assert len(visible)>=1 and any(l['id']=='stage' for l in visible),d
        def overlap(a,b): return a['left']<b['right'] and a['right']>b['left'] and a['top']<b['bottom'] and a['bottom']>b['top']
        for l in visible:
            b=l['bounds'];assert l['sourceNode']==expected[l['id']] and l['anchor']['inFrame'] and l['leaderVisible'],l
            assert 8<=b['left']<b['right']<=w-8 and 8<=b['top']<b['bottom']<=h-8 and 100<=b['right']-b['left']<=174 and 26<=b['bottom']-b['top']<=34,l
            assert not overlap(b,protected),{'label':l,'protectedCoupon':protected}
            start,end=l['leaderEndpoints'];anchor=l['anchor']
            assert abs(start['x']-anchor['x'])<1 and abs(start['y']-anchor['y'])<1,l
            assert b['left']-1<=end['x']<=b['right']+1 and b['top']-1<=end['y']<=b['bottom']+1 and min(abs(end['x']-b['left']),abs(end['x']-b['right']),abs(end['y']-b['top']),abs(end['y']-b['bottom']))<1,l
            for other in visible:
                if other['id']!=l['id']:assert not overlap(b,other['bounds']),{'first':l,'second':other}
        return d
    page.locator('[data-view="stage"]').click();desktop_stage=stage_bounds();assert len([l for l in desktop_stage['labels'] if l['visible']])==3
    page.screenshot(path=OUT/'02-stage-light.png');page.locator('#model').screenshot(path=OUT/'07-stage-desktop.png')
    # A real wheel zoom changes camera depth. Bounds are actual sprite corners, not expected CSS dimensions.
    page.locator('#model').hover();page.mouse.wheel(0,160)
    page.wait_for_function("(old) => {const d=crossbeamStationStatus().stageCallouts;return d && Math.hypot(...d.camera.position.map((v,i)=>v-old[i]))>0.001}",arg=desktop_stage['camera']['position'])
    zoom_stage=stage_bounds()
    assert abs(next(l for l in zoom_stage['labels'] if l['id']=='stage')['anchor']['depth']-next(l for l in desktop_stage['labels'] if l['id']=='stage')['anchor']['depth'])>0.001
    page.set_viewport_size({'width':390,'height':844});page.locator('[data-view="stage"]').click()
    narrow_stage=stage_bounds();assert narrow_stage['canvas']['width']<=390 and len([l for l in narrow_stage['labels'] if l['visible']])==3
    page.locator('#model').screenshot(path=OUT/'08-stage-narrow.png')
    (OUT/'stage-callout-bounds.json').write_text(json.dumps({'desktop':desktop_stage,'zoom':zoom_stage,'narrow':narrow_stage},indent=2))
    page.set_viewport_size({'width':1500,'height':1000})
    page.locator('[data-view="macro"]').click();page.wait_for_timeout(300);page.screenshot(path=OUT/'03-macro-before.png')
    tri=status()['macroTriangles'];page.locator('#serial').click();assert status()['state']['revision']==0 and 'first material subtraction' in page.locator('#status').inner_text();page.locator('#preview').click();assert status()['state']['revision']==0
    click('cut');assert status()['state']['revision']==1;assert status()['macroTriangles']!=tri
    page.screenshot(path=OUT/'04-macro-after.png')
    click('cut');assert status()['state']['revision']==1;assert 'No remaining material' in page.locator('#status').inner_text()
    page.locator('#serial').click();assert status()['state']['revision']==2
    # Export the mounted revision 2. Reload, deliberately edit unsaved fields, and continue from committed y=24.
    with page.expect_download() as d: page.locator('#export').click()
    mounted=OUT/'mounted-r2.json';d.value.save_as(mounted)
    mounted_raw=json.loads(mounted.read_text());assert mounted_raw['revision']==2 and mounted_raw['custody']=='mounted'
    page.reload();page.wait_for_function('window.crossbeamStationStatus?.().ready && crossbeamStationStatus().writer',timeout=30000);assert status()['state']==mounted_raw
    assert page.locator('#y0').input_value()=='20' and page.locator('#y1').input_value()=='24'
    page.locator('#y0').fill('0');page.locator('#y1').fill('20')
    page.locator('#serial').click();assert status()['state']['revision']==3
    assert status()['state']['events'][-1]=={'type':'cut','x0':10,'x1':50,'y0':12,'y1':14,'z0':10,'z1':30}
    r3=status()['state']
    click('vent');click('open');click('recover');click('close')
    # Import the mounted checkpoint from a recovered local session; continue the exact same successor.
    page.on('dialog',lambda d:d.accept());page.locator('#import').set_input_files(mounted)
    page.wait_for_function('crossbeamStationStatus().state.revision===2 && crossbeamStationStatus().state.custody==="mounted"')
    assert page.locator('#y0').input_value()=='20' and page.locator('#y1').input_value()=='24'
    page.locator('#serial').click();assert status()['state']==r3
    page.locator('[data-view="macro"]').click();page.emulate_media(color_scheme='dark');page.wait_for_timeout(300);page.screenshot(path=OUT/'05-macro-dark.png')
    click('vent');click('open');click('recover');click('close')
    with page.expect_download() as d: page.locator('#export').click()
    dest=OUT/'session.json';d.value.save_as(dest)
    raw=json.loads(dest.read_text());assert raw['revision']==3 and raw['custody']=='recovered' and raw['physicalCalibration'] is False
    page.reload();page.wait_for_function('window.crossbeamStationStatus?.().ready && crossbeamStationStatus().writer',timeout=30000);assert status()['state']==raw
    another=context.new_page();another.goto(url);another.wait_for_function('window.crossbeamStationStatus?.().ready',timeout=30000);assert another.evaluate('crossbeamStationStatus().writer') is False
    another.close()
    # Delay file I/O only; change actual station state through reset while the old import awaits.
    # Restore the native read method before releasing the delayed promise.
    page.evaluate("""() => {const native=File.prototype.text;File.prototype.text=async function(){
      const text=await native.call(this);await new Promise(r=>{window.importReadRelease=()=>{File.prototype.text=native;r()}});
      return text;
    }}""")
    page.locator('#import').set_input_files(dest)
    page.wait_for_function('typeof window.importReadRelease==="function"')
    page.locator('#reset').click();assert status()['state']['revision']==0
    reset_raw=page.evaluate('localStorage.getItem("bts.instrument.13-02.geometry.v1")')
    page.evaluate('window.importReadRelease()')
    page.wait_for_function('document.querySelector("#status").textContent.includes("Station changed during import")')
    assert status()['state']['revision']==0 and page.evaluate('localStorage.getItem("bts.instrument.13-02.geometry.v1")')==reset_raw
    page.locator('#import').set_input_files(dest);page.wait_for_function('crossbeamStationStatus().state.revision===3');assert status()['state']==raw
    page.set_viewport_size({'width':390,'height':844});page.screenshot(path=OUT/'06-narrow-dark.png',full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    print(json.dumps({'browser':browser.version,'initialNamed':len(initial['named']),'initialTriangles':tri,'changedTriangles':status()['macroTriangles'],'recoveredRevision':raw['revision'],'materialCounts':raw['counts'],'errors':errors,'physicalQuest':False,'screenshots':8,'stageCalloutBounds':{'desktop':desktop_stage['canvas'],'zoom':zoom_stage['canvas'],'narrow':narrow_stage['canvas']},'staticEntryOnly':True}))
    browser.close()
server.shutdown()
