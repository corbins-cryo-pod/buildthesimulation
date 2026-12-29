#!/usr/bin/env python3
"""Actual HTTP/Chromium test of isolated station. No external network or hardware."""
import argparse,hashlib,json,pathlib,threading,math,sys
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument('--public',default='public');P.add_argument('--chrome',required=True);P.add_argument('--out',required=True);args=P.parse_args()
out=pathlib.Path(args.out);out.mkdir(parents=True,exist_ok=True)
base=pathlib.Path(args.public).resolve();KEY='bts.instrument.11-05.optical.v1';checks=[];errors=[];requests=[]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
h=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(base)));threading.Thread(target=h.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{h.server_port}/equipment-prototypes/11-05/current/'
def check(name,v):
    checks.append({'name':name,'pass':bool(v)})
    if not v:raise AssertionError(name)
def monitor(page):
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
    page.on('request',lambda r:requests.append(r.url))
    return page
def diag(p):return p.evaluate('window.__pm100dInspection()')
def ready(p,writer=True):
    p.goto(url);p.wait_for_function('window.__pm100dInspection?.().healthy===true',timeout=45000)
    if writer:p.wait_for_function('window.__pm100dInspection().writer===true',timeout=15000)
    p.evaluate('document.fonts.ready')
def click(p,t):p.locator(f'[data-action="{t}"]').click()
def point(p,name,view):
    p.locator(f'[data-view="{view}"]').click();p.locator('#model').scroll_into_view_if_needed();p.wait_for_timeout(250)
    x,y=diag(p)['points'][name]
    p.mouse.click(x,y)
def raw(p):return p.evaluate('(key)=>localStorage.getItem(key)',KEY)
def snapshot(p,name):p.screenshot(path=str(out/(name+'.png')),full_page=True)
def export(p,id):
    with p.expect_download() as d:p.locator('#'+id).click()
    return pathlib.Path(d.value.path()).read_bytes()
def upload(p,id,value):p.locator('#'+id).set_input_files({'name':'fixture.json','mimeType':'application/json','buffer':json.dumps(value).encode() if not isinstance(value,bytes) else value})
def close(a,b,t=1e-8):return abs(a-b)<t
try:
 with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=args.chrome,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=browser.new_context(viewport={'width':1280,'height':960},accept_downloads=True)
    p=monitor(ctx.new_page());ready(p)
    d=diag(p);check('exact source hash + original 228-node donor loaded',d['sourceSha']=='41916fac0a83ae24f4591b6e09e3def6d8541bb70aa18ed3f20192bcac2e7d33')
    check('initial exclusive writer neutral, no writes',d['writer'] and d['events']==0 and raw(p) is None)
    check('correct source fonts actually loaded',p.evaluate("document.fonts.check('40px BTSBodoni')&&document.fonts.check('16px BTSCentury')&&document.fonts.check('16px BTSLabel')&&getComputedStyle(document.querySelector('h1')).fontFamily.includes('BTSBodoni')"))
    check('light background',d['background']=='e3d8c5')
    snapshot(p,'01-neutral')
    click(p,'capture');check('power off refusal journaled',diag(p)['events']==1 and 'POWER OFF' in p.locator('#status').inner_text())
    point(p,'Power_slider','port');check('actual donor side power slider ray action',diag(p)['state']['power'] and diag(p)['lastAction']['type']=='power')
    point(p,'Plug_DB9','port');check('actual donor DB9 plug moves to source pose',diag(p)['state']['db9'] and close(diag(p)['poses']['DB9'][0],-.1047,1e-6))
    check('nominal DB9 lead route length retained',close(diag(p)['cableLengths']['DB9'],.16284142357632112,1e-6))
    point(p,'Analog_SMA_OUT_electrical','port');check('electrical analog SMA passive, cannot mate optical path',not diag(p)['state']['fiber'] and diag(p)['events']==3)
    click(p,'cover');check('dark cap actual visible',diag(p)['coverVisible'])
    click(p,'right');click(p,'ok');click(p,'ok');check('dark zero actual control menu',diag(p)['state']['zero_mA']==.000002 and p.locator('#reading').inner_text()=='0 W')
    click(p,'fiber');check('shield and fiber mutually excluded',not diag(p)['state']['fiber'] and 'Remove' in p.locator('#status').inner_text())
    snapshot(p,'02-dark-zero')
    click(p,'cover');point(p,'Plug_Fiber','sensor');check('actual donor SMA ray action and mating pose',diag(p)['state']['fiber'] and close(diag(p)['poses']['Fiber'][2],.0143,1e-6))
    check('nominal optical teaching lead route length retained',close(diag(p)['cableLengths']['Fiber'],.10618331073812094,1e-6))
    click(p,'capture');check('zeroed 470 nm indication 0.4 mW',p.locator('#reading').inner_text()=='0.0004 W' and len(diag(p)['state']['captures'])==1)
    point(p,'Key_Lambda','console');check('actual lambda key opens source-like menu',diag(p)['state']['menu']=='lambda')
    point(p,'Key_Right','console');check('actual direction key moves focus',diag(p)['state']['focus']==0)
    point(p,'Key_OK','console');check('actual OK applies 440 nm mismatch',diag(p)['state']['lambda']==440 and p.locator('#reading').inner_text()=='0.001 W')
    click(p,'capture');snapshot(p,'03-keypad-mismatch')
    current=raw(p);check('two actual captures, explicitly not calibrated',len(diag(p)['state']['captures'])==2 and all(not r['calibrated'] and not r['measured'] for r in diag(p)['state']['captures']))
    bad=diag(p)['state']['input'];bad['outputPower_W']=9;upload(p,'optical-file',bad);p.wait_for_function("document.querySelector('#status').textContent.includes('disagrees')");check('inconsistent imported receipt cannot replace saved bytes',raw(p)==current)
    receipt=diag(p)['state']['input'];receipt['sampleId']='QA-SECOND';receipt['revision']=2;receipt['tau']=.2;receipt['spectrum']['density_mW_per_nm']=[0,.020000000000000004,0];receipt['outputPower_mW']=.20000000000000004;receipt['outputPower_W']=.00020000000000000004
    upload(p,'optical-file',receipt);p.wait_for_function("window.__pm100dInspection().state.input.sampleId==='QA-SECOND'");check('compatible new sample retained as distinct source handoff',p.locator('#reading').inner_text()=='0.0005 W')
    click(p,'delta');check('relative display reference',p.locator('#reading').inner_text()=='0 W')
    current=raw(p);exported=export(p,'session-export');check('session export exact byte-for-byte',exported==current.encode())
    data=json.loads(export(p,'capture-export'));check('indication export captures upstream identity',len(data['indications'])==2 and data['indications'][0]['inputReceipt']['sampleId']=='SPECTRUM-TRI-01')
    peer=monitor(ctx.new_page());ready(peer,False);check('same-origin peer read-only',not diag(peer)['writer'] and peer.locator('[data-action=power]').is_disabled());check('peer replay reflects same raw journal',diag(peer)['events']==diag(p)['events'])
    p.bring_to_front();p.locator('[data-view=console]').click()
    p.evaluate("window.qaGLExt=document.querySelector('#model').getContext('webgl2').getExtension('WEBGL_lose_context');window.qaGLExt.loseContext()")
    p.wait_for_function('!window.__pm100dInspection().healthy');check('actual GL loss locks mutations',p.locator('[data-action=power]').is_disabled() and raw(p)==current)
    p.wait_for_timeout(1200);p.evaluate('window.qaGLExt.restoreContext()');p.wait_for_function('window.__pm100dInspection().healthy',timeout=30000);check('actual GL restore preserves raw state',raw(p)==current and diag(p)['writer'])
    p.close();peer.close();q=monitor(ctx.new_page());ready(q);check('actual new tab obtains released lease and replays bytes',raw(q)==current and diag(q)['state']['relative'] is not None)
    q.emulate_media(color_scheme='dark');q.wait_for_function("window.__pm100dInspection().background==='302d28'");check('dark scene matches page',diag(q)['background']=='302d28' and q.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--base').trim()")== '#25231f')
    snapshot(q,'04-dark')
    q.locator('#replace').check();upload(q,'session-file',exported);q.wait_for_function("document.querySelector('#status').textContent.includes('Replay verified')");check('actual replay export imported losslessly',raw(q)==current)
    q.close();ctx.close()
    mobile=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,accept_downloads=True)
    m=monitor(mobile.new_page());ready(m);check('narrow viewport has no page overflow',m.evaluate('document.documentElement.scrollWidth<=innerWidth'));check('narrow graph label actual CSS size at least 13 px',diag(m)['graphLabelCssPx']>=12.999)
    click(m,'power');click(m,'db9');click(m,'fiber');click(m,'capture');check('narrow actual touch-capable DOM flow works',len(diag(m)['state']['captures'])==1)
    snapshot(m,'05-narrow');mobile.close()
    # Source integrity refusal isolated in separate fresh browser context.
    badctx=browser.new_context();badp=monitor(badctx.new_page())
    def corrupt(route):
        data=bytearray((base/'equipment-prototypes/11-05/current/instrument.glb').read_bytes());data[-1]^=1;route.fulfill(status=200,content_type='model/gltf-binary',body=bytes(data))
    badp.route('**/instrument.glb',corrupt);badp.goto(url);badp.wait_for_function("document.querySelector('#render-state').textContent==='Unavailable'");check('exact source hash mismatch disables actions and no storage write',badp.locator('[data-action=power]').is_disabled() and raw(badp) is None and 'hash mismatch' in badp.locator('#status').inner_text());badctx.close()
    # Corrupt local data on localhost only; reload must retain raw bytes and refuse mutations.
    corruptctx=browser.new_context(accept_downloads=True);cp=monitor(corruptctx.new_page());ready(cp);cp.evaluate('(key)=>localStorage.setItem(key,"{bad fixture")',KEY);cp.reload();cp.wait_for_function('window.__pm100dInspection?.().healthy===true');check('corrupt journal retained and ordinary controls locked',raw(cp)=='{bad fixture' and cp.locator('[data-action=power]').is_disabled());check('raw corrupt bytes export',export(cp,'raw-export')==b'{bad fixture');cp.locator('#replace').check();cp.locator('#repair').click();check('explicit corrupt replacement creates clean session',diag(cp)['events']==0 and raw(cp)!='{bad fixture' and not cp.locator('[data-action=power]').is_disabled())
    corruptctx.close()
    check('no page/console errors',not errors)
    check('all requests stay in localhost',all(r.startswith(f'http://127.0.0.1:{h.server_port}/') or r.startswith('blob:') for r in requests))
    browser.close()
finally:
    result={'checks':checks,'errors':errors,'requests':requests,'files':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in out.glob('*.png')},'physicalHeadsetTested':False,'measuredOptics':False}
    (out/'result.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2));h.shutdown()
