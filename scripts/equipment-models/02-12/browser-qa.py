"""Actual local Chromium evidence for the isolated 02-12 reference entry.
No physical microscope, Quest, native Palace or deployment proof.
"""
import argparse,base64,hashlib,json,pathlib,threading,traceback,zlib
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument('--public',type=pathlib.Path,required=True);P.add_argument('--out',type=pathlib.Path,required=True);P.add_argument('--chrome',required=True);P.add_argument('--dpr',type=float,default=.75);args=P.parse_args();args.out.mkdir(parents=True,exist_ok=True)
KEY='bts.instrument.02-12.inspection.v1';urlpath='/equipment-prototypes/02-12/current/index.html?evidence=1'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,fmt,*a):
  with (args.out/'http.log').open('a') as f:f.write(fmt%a+'\n')
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(args.public.resolve())));threading.Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_port)
result={'scope':'actual standalone software Chromium, static raw public source; not production build or deployment','checks':[],'requests':[],'errors':[],'warnings':[],'screens':[],'captureFailures':[],'waitingStage':'launch','physicalHeadset':False,'nativePalace':False,'measuredHardware':False,'dprRequested':args.dpr}
def save(): (args.out/'result.json').write_text(json.dumps(result,indent=2)+'\n')
def ck(name,v):
 result['checks'].append({'name':name,'pass':bool(v)});save();print(('PASS ' if v else 'FAIL ')+name,flush=True);assert v,name
def stage(name):result['waitingStage']=name;save();print('START '+name,flush=True)
def raw(p):return p.evaluate('(k)=>localStorage.getItem(k)',KEY)
def snapshot(p):return json.loads(raw(p))['snapshot']
def diag(p):return p.evaluate('window.__nikonInspection?.()')
def monitor(p):
 p.on('response',lambda r:result['requests'].append({'status':r.status,'url':r.url}))
 p.on('pageerror',lambda e:result['errors'].append(str(e)))
 p.on('console',lambda e:result['warnings'].append({'type':e.type,'text':e.text}) if e.type in ('error','warning') else None)
def click(p,q):p.locator(q).click(timeout=15000)
def ready(p,writer=True):
 p.goto(origin+urlpath,wait_until='domcontentloaded',timeout=60000);p.locator('#model').scroll_into_view_if_needed(timeout=15000)
 p.wait_for_function('()=>window.__nikonInspection?.().ready',timeout=45000)
 if writer:p.wait_for_function('()=>window.__nikonInspection?.().authority.writer',timeout=45000)
def ray(p,kind,views,expected,permit_refusal=False):
 stage('physical ray '+kind)
 opts=[]
 for v in views:
  click(p,'[data-view="'+v+'"]');p.locator('#model').scroll_into_view_if_needed();d=diag(p);t=d['targets'].get(kind)
  opts.append({'view':v,'targets':list(d['targets'])})
  if t:
   before=raw(p);p.mouse.click(t['x'],t['y']);p.wait_for_timeout(80);d=diag(p);r=d['lastRay']
   ok=r and r['kind']==kind and r['action']['type']==expected and r['accepted']==(not permit_refusal)
   result.setdefault('actualRayHits',[]).append({'view':v,'target':t,'hit':r});save()
   ck('trusted ray '+kind+' → '+expected,ok and ((raw(p)==before) if permit_refusal else (raw(p)!=before)));return
 result.setdefault('unavailableTargets',[]).append({'kind':kind,'attempts':opts});save();ck('actual visible target '+kind,False)
def dom(p,q,check=True):
 before=raw(p);click(p,q)
 if check:ck('trusted accessible control '+q,raw(p)!=before)
def export(p,selector,name):
 with p.expect_download(timeout=15000) as d:click(p,selector)
 f=args.out/name;d.value.save_as(f);return f.read_bytes()
def shot(p,name):
 try:
  p.evaluate("document.fonts.ready");p.screenshot(path=str(args.out/name),timeout=20000,animations='disabled')
  from PIL import Image
  im=Image.open(args.out/name);assert im.width>100 and im.height>100
  result['screens'].append({'file':name,'width':im.width,'height':im.height,'sha256':hashlib.sha256((args.out/name).read_bytes()).hexdigest()});save()
 except Exception as e:result['captureFailures'].append({'name':name,'error':str(e)});save();print('VISUAL CAPTURE FAILED '+name,flush=True)
def lose(p):
 p.evaluate("""()=>{const gl=document.querySelector('#model').getContext('webgl2')||document.querySelector('#model').getContext('webgl');const ex=gl.getExtension('WEBGL_lose_context');if(!ex)throw Error('Actual graphics loss unavailable');ex.loseContext()}""")
try:
 with sync_playwright() as pw:
  stage('actual browser launch')
  b=pw.chromium.launch(executable_path=args.chrome,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  result['browser']=b.version
  c=b.new_context(viewport={'width':1440,'height':1000},device_scale_factor=args.dpr,accept_downloads=True,reduced_motion='reduce')
  p=c.new_page();monitor(p);stage('actual source and owner');ready(p)
  d=diag(p);result['initial']=d['rig'];ck('actual exact original GLB, 1:1 source, blank exclusive owner',d['sourceSHA']=='aab4bc73bfc4593e07682e82035f492a901ee6a9b85804c543c3b733920b41d1' and d['rig']['rootScale']==[1,1,1] and raw(p) is None)
  ck('actual loaded model and light viewer theme',d['actualBackdrop']=='e8dfce')
  ray(p,'coupon',['tray','overall'],'pick');ck('one actual specimen held',snapshot(p)['custody']=='held')
  ray(p,'seat',['stage','tray','overall'],'seat');ck('same coupon seated',snapshot(p)['custody']=='seated')
  ray(p,'coarse',['left','overall'],'coarse');ck('actual approach position',snapshot(p)['zUm']==-30)
  ray(p,'fine',['right','left'],'fine');dom(p,'[data-fine="10"]');dom(p,'[data-fine="10"]')
  ck('actual nominal focus and 17.5 mm working gap',snapshot(p)['zUm']==0 and abs(diag(p)['rig']['workingGapM']-.0175)<1e-6)
  ray(p,'light',['overall','tray','right'],'light')
  before=diag(p)['rig']['bodyWorldCenterM'];ray(p,'x',['right','overall'],'xy')
  ck('actual 10 µm physical carriage movement, not visual exaggeration',abs(diag(p)['rig']['bodyWorldCenterM'][0]-before[0]+10e-6)<1e-7)
  dom(p,'[data-xy="x:-1"]');ck('center returned exactly',snapshot(p)['xUm']==0)
  ray(p,'objective',['stage','overall'],'objective',True)
  dom(p,'[data-action="capture"]');s=snapshot(p);ck('actual 10× captured row 80 px /40 µm',s['captures']['10']['optical']['measurement']['pixelPitch']==80 and s['captures']['10']['optical']['measurement']['pitchUm']==40)
  pg=export(p,'#export-pgm','capture10.pgm');md=json.loads(export(p,'#export-capture','capture10.json'));pix=pg.split(b'\n',3)[3]
  ck('actual exported 512×320 raw grayscale bytes and metadata checksum',len(pix)==512*320 and hashlib.sha256(pix).hexdigest()==md['image']['gray8SHA256'] and f'{zlib.crc32(pix):08x}'==md['image']['crc32'])
  ray(p,'coarse',['left','overall'],'coarse');ray(p,'objective',['stage','overall'],'objective')
  ck('manual actual 20× detent',snapshot(p)['objective']==20)
  ray(p,'coarse',['left','overall'],'coarse');dom(p,'[data-fine="10"]');dom(p,'[data-fine="10"]');dom(p,'[data-fine="10"]')
  ck('actual nominal 20× focus and 4.5 mm working gap',snapshot(p)['zUm']==0 and abs(diag(p)['rig']['workingGapM']-.0045)<1e-6)
  dom(p,'[data-action="capture"]');dom(p,'[data-action="compare"]');s=snapshot(p)
  ck('actual separately captured 80/160 px and both 40 µm',s['comparison']['pixelPitch']==[80,160] and s['comparison']['physicalPitchUm']==[40,40] and s['comparison']['agreesWithinOnePixel'])
  p.locator('#export-record').select_option('20');pg=export(p,'#export-pgm','capture20.pgm');md=json.loads(export(p,'#export-capture','capture20.json'));pix=pg.split(b'\n',3)[3]
  ck('actual 20× exported raw pixel bytes agree',len(pix)==512*320 and hashlib.sha256(pix).hexdigest()==md['image']['gray8SHA256'] and f'{zlib.crc32(pix):08x}'==md['image']['crc32'])
  from PIL import Image
  from io import BytesIO
  png=Image.open(BytesIO(export(p,'#export-png','capture20.png'))).convert('L')
  ck('actual clean captured PNG is exact grayscale pixels',png.size==(512,320) and png.tobytes()==pix)
  comparison=export(p,'#export-compare','comparison.json');ck('actual export comparison exactly current record',json.loads(comparison)==s['comparison'])
  saved=raw(p);(args.out/'paired-session.json').write_text(saved)
  ck('actual export exact saved raw',export(p,'#export-raw','paired-export.json').decode()==saved)
  stage('actual competing tab');peer=c.new_page();monitor(peer);ready(peer,False)
  peer.wait_for_function('()=>!window.__nikonInspection().authority.waiting',timeout=15000)
  ck('same actual original raw passive peer; no writer',raw(peer)==saved and not diag(peer)['authority']['writer'] and peer.locator('[data-action="capture"]').is_disabled())
  p.bring_to_front()
  stage('optional composed viewport evidence after valid core');click(p,'[data-view="overall"]');shot(p,'desktop-light.png')
  click(p,'#theme');ck('actual renderer dark scene follows site theme',diag(p)['theme']=='dark' and diag(p)['actualBackdrop']=='302f2d');click(p,'[data-view="stage"]');shot(p,'stage-dark.png')
  stage('actual genuine host graphics loss');lose(p);p.wait_for_function('(k)=>JSON.parse(localStorage.getItem(k)).snapshot.hold',arg=KEY,timeout=20000)
  held=raw(p);(args.out/'held-session.json').write_text(held)
  ck('actual loss records one hold, same specimen and light safely off',json.loads(held)['snapshot']['revision']==s['revision']+1 and json.loads(held)['snapshot']['custody']=='seated' and not json.loads(held)['snapshot']['light'])
  peer.bring_to_front();peer.wait_for_function('async k=>!(await navigator.locks.query()).held.some(x=>x.name===k)',arg=KEY,timeout=15000)
  peer.wait_for_function('()=>!window.__nikonInspection().authority.waiting',timeout=15000);click(peer,'#reacquire');peer.wait_for_function('()=>window.__nikonInspection().authority.writer',timeout=15000)
  ck('actual passive successor acquires original lease with exact held bytes',raw(peer)==held)
  dom(peer,'[data-action="recover"]');ck('actual explicit recovery retains specimen and leaves illumination off',snapshot(peer)['custody']=='seated' and not snapshot(peer)['light'] and not snapshot(peer)['hold'])
  recovered=raw(peer);(args.out/'recovered-session.json').write_text(recovered)
  peer.evaluate("(key)=>{const f=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('test quota','QuotaExceededError');return f.call(this,k,v)}}",KEY)
  lose(peer);peer.wait_for_function('()=>window.__nikonInspection().authority.session.failed',timeout=20000)
  ck('actual failed loss write preserves previous raw and disables writer',raw(peer)==recovered and not diag(peer)['authority']['writer'])
  (args.out/'failed-hold-retained.json').write_text(raw(peer));peer.close();p.close();c.close()
  stage('fresh narrow actual browser');n=b.new_context(viewport={'width':390,'height':844},device_scale_factor=args.dpr,is_mobile=True,has_touch=True,reduced_motion='reduce');q=n.new_page();monitor(q);ready(q)
  ck('actual narrow page does not overflow horizontally',q.evaluate('document.documentElement.scrollWidth===innerWidth'));shot(q,'narrow.png');n.close()
  # Adversarial saved-state fixtures are seeded on a non-application same-origin document,
  # not represented as user-generated histories. All subsequent controls are trusted clicks.
  stage('actual bounded near-capacity terminal recovery')
  bc=b.new_context(viewport={'width':1440,'height':1000},device_scale_factor=args.dpr,accept_downloads=True);bp=bc.new_page();monitor(bp)
  bp.goto(origin+'/equipment-prototypes/02-12/current/model-manifest.json')
  seeded=bp.evaluate('''async k=>{
   const m=await import('/equipment-prototypes/02-12/current/state.mjs');
   const events=[{type:'pick'},{type:'seat'},{type:'coarse'},{type:'fine',deltaUm:10},{type:'fine',deltaUm:10},{type:'fine',deltaUm:10},{type:'light',on:true},{type:'xy',axis:'x',deltaUm:30},{type:'xy',axis:'x',deltaUm:-1},{type:'xy',axis:'y',deltaUm:30}];
   let s=events.reduce(m.apply,m.initial()),j=0;
   for(;;){const a={type:'intensity',percent:j++%2?100:110};try{s=m.apply(s,a);events.push(a)}catch(e){if(!/reserved/.test(e.message))throw e;break}}
   const raw=m.serialize(events);localStorage.setItem(k,raw);return raw;
  }''',KEY)
  (args.out/'capacity-seeded.json').write_text(seeded);ready(bp)
  ck('actual seeded approached state forbids replacement and capture at reserve boundary',raw(bp)==seeded and bp.locator('#replace-confirm').is_disabled() and bp.locator('[data-action="capture"]').is_disabled())
  lose(bp);bp.wait_for_function('(k)=>JSON.parse(localStorage.getItem(k)).snapshot.hold',arg=KEY,timeout=20000)
  held=raw(bp);(args.out/'capacity-held.json').write_text(held)
  bp.wait_for_function('async k=>!(await navigator.locks.query()).held.some(x=>x.name===k)',arg=KEY,timeout=15000)
  bq=bc.new_page();monitor(bq);ready(bq)
  ck('actual low-budget holds forbid premature recover or replacement',raw(bq)==held and bq.locator('[data-action="recover"]').is_disabled() and bq.locator('#replace-confirm').is_disabled())
  dom(bq,'[data-action="coarse"]');after_park=raw(bq)
  lose(bq);bq.wait_for_function('()=>!window.__nikonInspection().authority.lease',timeout=15000)
  ck('actual repeated GL loss while already held retains exact raw bytes',raw(bq)==after_park and snapshot(bq)['hold'])
  bq.wait_for_function('async k=>!(await navigator.locks.query()).held.some(x=>x.name===k)',arg=KEY,timeout=15000)
  br=bc.new_page();monitor(br);ready(br)
  br.locator('#step').select_option('30');dom(br,'[data-xy="x:-1"]')
  br.locator('#step').select_option('1');dom(br,'[data-xy="x:1"]')
  br.locator('#step').select_option('30');dom(br,'[data-xy="y:-1"]')
  dom(br,'[data-action="lift"]');dom(br,'[data-action="return"]')
  ck('actual same specimen terminal tray while hold remains',snapshot(br)['custody']=='tray' and snapshot(br)['hold'] and diag(br)['rig']['specimenId']=='BTS-LV100ND-CARRIER-A')
  dom(br,'[data-action="recover"]');s2=snapshot(br)
  ck('actual explicit terminal recovery at finite bound',s2['custody']=='tray' and not s2['hold'] and not s2['light'] and s2['xUm']==s2['yUm']==0 and s2['revision']<=160)
  (args.out/'capacity-terminal.json').write_text(raw(br));bc.close()

  stage('actual terminal restoration, stale consent and centered index')
  ic=b.new_context(viewport={'width':1440,'height':1000},device_scale_factor=args.dpr,accept_downloads=True);ip=ic.new_page();monitor(ip);ready(ip)
  click(ip,'#replace-confirm');ck('actual terminal consent enabled',ip.locator('#new-session').is_enabled())
  dom(ip,'[data-action="pick"]');ck('actual nonterminal action revokes stale consent',not ip.locator('#replace-confirm').is_checked() and ip.locator('#new-session').is_disabled())
  dom(ip,'[data-action="return"]');ip.locator('#step').select_option('30');dom(ip,'[data-xy="x:1"]')
  ck('actual parked method rejects objective while off-center',ip.locator('[data-objective="20"]').is_disabled())
  dom(ip,'[data-xy="x:-1"]');click(ip,'#replace-confirm')
  ip.locator('#import-file').set_input_files({'name':'saved.json','mimeType':'application/json','buffer':saved.encode()})
  ip.wait_for_function('(p)=>localStorage.getItem(p.key)===p.raw',arg={'key':KEY,'raw':saved},timeout=15000)
  ck('actual explicit terminal import restores validated saved nonterminal pose and exact raw',snapshot(ip)['custody']=='seated' and diag(ip)['rig']['bodyParent']=='stage_translation' and raw(ip)==saved and ip.locator('#new-session').is_disabled())
  ic.close()
  stage('actual corrupt raw exact forensic and explicit repair')
  fc=b.new_context(viewport={'width':1440,'height':1000},device_scale_factor=args.dpr,accept_downloads=True);fp=fc.new_page();monitor(fp)
  fp.goto(origin+'/equipment-prototypes/02-12/current/model-manifest.json')
  fp.evaluate('(k)=>localStorage.setItem(k,String.fromCharCode(120,0,0xd800,13,10,0xdfff))',KEY);ready(fp)
  ck('actual invalid state no fabricated current pose, identity or report',diag(fp)['authority']['session']['invalid'] and diag(fp)['rig'] is None and fp.locator('#custody').inner_text()=='Unknown' and fp.locator('#export-compare').is_disabled() and fp.locator('#replace-confirm').is_disabled())
  forensic=export(fp,'#export-raw','corrupt-exact.utf16le.bin')
  ck('actual raw download preserves NUL D800 CRLF and DFFF exact UTF-16LE',forensic==bytes([120,0,0,0,0,216,13,0,10,0,255,223]))
  click(fp,'#repair-confirm');click(fp,'#replace-confirm');click(fp,'#new-session')
  fp.wait_for_function('(k)=>JSON.parse(localStorage.getItem(k)).snapshot.custody==="tray"',arg=KEY,timeout=15000)
  ck('actual separately authorized repair restores known terminal original pose',not diag(fp)['authority']['session']['invalid'] and diag(fp)['rig']['specimenId']=='BTS-LV100ND-CARRIER-A')
  terminal_saved=raw(fp);fc.close()
  stage('actual initial and active denied storage read')
  dc=b.new_context(viewport={'width':1440,'height':1000},device_scale_factor=args.dpr,accept_downloads=True);dp=dc.new_page();monitor(dp)
  dp.goto(origin+'/equipment-prototypes/02-12/current/model-manifest.json')
  dp.evaluate('(p)=>localStorage.setItem(p.key,p.raw)',{'key':KEY,'raw':terminal_saved})
  denied_script='''(k)=>{
    const get=Storage.prototype.getItem,set=Storage.prototype.setItem;
    window.__qaDeniedWrites=0;window.__qaPrior=()=>get.call(localStorage,k);
    Storage.prototype.getItem=function(x){if(x===k)throw new DOMException('test read denied','SecurityError');return get.call(this,x)};
    Storage.prototype.setItem=function(x,v){if(x===k)window.__qaDeniedWrites++;return set.call(this,x,v)};
  }'''
  dp.add_init_script(script='('+denied_script+')('+json.dumps(KEY)+')');ready(dp,False)
  ck('actual initial denied read has no pose/identity/export or writes',diag(dp)['authority']['session']['unknown'] and diag(dp)['authority']['session']['snapshot'] is None and diag(dp)['rig'] is None and not diag(dp)['authority']['writer'] and dp.locator('#export-raw').is_disabled() and dp.evaluate('window.__qaDeniedWrites')==0 and dp.evaluate('window.__qaPrior()')==terminal_saved)
  dp.close();dq=dc.new_page();monitor(dq);ready(dq)
  ck('actual independent reload sees exact known prior terminal bytes',raw(dq)==terminal_saved)
  click(dq,'#replace-confirm');dq.evaluate(denied_script,KEY);click(dq,'#new-session')
  dq.wait_for_function('()=>window.__nikonInspection().authority.session.unknown',timeout=15000)
  ck('actual active consent-CAS denial revokes lease and no fabricated current scene',not diag(dq)['authority']['lease'] and not diag(dq)['authority']['writer'] and diag(dq)['authority']['fault'] and diag(dq)['rig'] is None and dq.locator('#custody').inner_text()=='Unknown' and dq.evaluate('window.__qaDeniedWrites')==0 and dq.evaluate('window.__qaPrior()')==terminal_saved)
  ck('actual last-observed raw only download retains code units',export(dq,'#export-raw','last-observed-raw.utf16le.bin')==terminal_saved.encode('utf-16le'))
  dq.wait_for_function('async k=>!(await navigator.locks.query()).held.some(x=>x.name===k)',arg=KEY,timeout=15000)
  dr=dc.new_page();monitor(dr);ready(dr);ck('actual successor reads and acquires exact prior raw',raw(dr)==terminal_saved);dc.close()
  ck('no application page errors',not result['errors'])
  result['waitingStage']='complete';b.close()
except Exception as e:
 result['failure']=str(e);traceback.print_exc()
finally:
 save();server.shutdown();server.server_close()
if result.get('failure') or any(not r['pass'] for r in result['checks']):raise SystemExit(1)
