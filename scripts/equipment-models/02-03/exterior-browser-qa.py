#!/usr/bin/env python3
"""Prospective actual MLA150 three-way exterior evidence. No laser, physical operation, Quest or calibrated measurement."""
import argparse,functools,hashlib,http.server,json,pathlib,threading,math
from playwright.sync_api import sync_playwright
from PIL import Image
PATH="/equipment-prototypes/02-03/current/"
KEY="bts.instrument.02-03.current.v1"
MODES=["source","prior","refined"]
BROAD=["front","rear","side","broad","broadWhole","leftQuarter","auxiliaries"]
MACRO={"cabinet":1.55,"panel":.62,"service":.30,"rearService":1.25,"workstation":1.25,"chiller":.72,"console":.79}
def hash_bytes(b):return hashlib.sha256(b).hexdigest()
def audit(p):
    return p.evaluate("""()=>{const x=window.mla150Inspection;return {snapshot:x.snapshot(),metrics:x.metrics(),view:x.inspection(),exterior:x.exterior(),details:x.details(),labels:x.labels(),lease:x.leaseWritable(),writer:x.writable(),busy:x.busy(),lastInput:x.lastInput(),raw:localStorage.getItem('bts.instrument.02-03.current.v1'),status:document.querySelector('#event').textContent,authority:document.querySelector('#authority').textContent,scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight]}}""")
def settled(p):
    p.wait_for_function("()=>{const x=window.mla150Inspection;return x&&x.leaseWritable()&&!x.busy()}",timeout=20000)
    return audit(p)
def same_pose(a,b):
    for k in ['couponUUID','couponParent','couponPosition','windowY','stageZ','details']:assert a['metrics'][k]==b['metrics'][k],k
def same_state(a,b):
    assert a['snapshot']==b['snapshot'] and a['raw']==b['raw'] and a['lease']==b['lease'];same_pose(a,b)
def layout(p):
    return p.evaluate("""()=>{const c=document.querySelector('#instrument'),r=c.getBoundingClientRect();const rect=e=>{const v=e.getBoundingClientRect();return {left:v.left,top:v.top,right:v.right,bottom:v.bottom,width:v.width,height:v.height,docLeft:v.left+scrollX,docTop:v.top+scrollY,docRight:v.right+scrollX,docBottom:v.bottom+scrollY}};
      const adjacent=[];for(const sel of ['.mast','.intro','.notice','#authority','.viewer>.rail','.model-comparison','#model-caption','.views','.viewer>.caption:not(#model-caption)','.readouts','.operator','.outputs','.history','footer']){const e=document.querySelector(sel);if(!e)continue;const q=e.getBoundingClientRect();adjacent.push({selector:sel,rect:rect(e),overlap:q.width>0&&q.height>0&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top})}
      const hits=[];for(const y of [.02,.5,.98])for(const x of [.02,.5,.98]){const px=r.left+x*r.width,py=r.top+y*r.height,e=document.elementFromPoint(px,py);hits.push({x:px,y:py,id:e?.id??null,owned:e===c})}
      return {canvas:rect(c),client:[c.clientWidth,c.clientHeight],backing:[c.width,c.height],computed:[getComputedStyle(c).width,getComputedStyle(c).height],dpr:devicePixelRatio,scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight],adjacent,hits};}""")
def require_metric(d):
    assert d['canvas']==dict(left=0,top=0,right=1600,bottom=1200,width=1600,height=1200,docLeft=0,docTop=0,docRight=1600,docBottom=1200),d
    assert d['client']==d['backing']==[1600,1200] and d['computed']==['1600px','1200px'] and d['dpr']==1 and d['scroll']==[0,0],d
    assert len(d['hits'])==9 and all(x['owned'] for x in d['hits']) and not any(x['overlap'] for x in d['adjacent']),d
def scroll_metric(p):
    p.locator("#instrument").scroll_into_view_if_needed();p.evaluate("window.scrollTo(0,0)");require_metric(layout(p))
def arm_input(p,selector,events):
    p.evaluate("""([selector,events])=>{const el=document.querySelector(selector),controller=new AbortController(),records=[];if(!el||window.mlaVisualWitness)throw Error('Cannot arm passive witness');
      const listener=e=>records.push({type:e.type,trusted:e.isTrusted,target:e.target===el,x:e.clientX??null,y:e.clientY??null,button:e.button??null,primary:e.isPrimary??null,pointerType:e.pointerType??null});
      for(const type of events)el.addEventListener(type,listener,{capture:true,passive:true,signal:controller.signal});window.mlaVisualWitness={controller,records};}""",[selector,events])
def take_input(p):
    return p.evaluate("""()=>{const x=window.mlaVisualWitness;if(!x)return [];x.controller.abort();delete window.mlaVisualWitness;return x.records}""")
def trusted_button(p,sel,records,*,metric=True):
    row={'kind':'button','selector':sel,'before':audit(p)};records.append(row)
    try:
        loc=p.locator(sel);assert loc.count()==1 and loc.is_visible(),sel
        arm_input(p,sel,['click']);loc.click()
        if metric:scroll_metric(p)
        a=settled(p)
    finally:row['events']=take_input(p);row['after']=audit(p)
    assert len(row['events'])==1 and row['events'][0]['trusted'] and row['events'][0]['target'],row
    return a
def pose(p,name,records):
    a=trusted_button(p,'button[data-pose="'+name+'"]',records);assert a['view']['view']==name;return a
def mode(p,name,records):
    before=audit(p);after=trusted_button(p,'button[data-exterior="'+name+'"]',records)
    same_state(before,after);assert after['exterior']['mode']==name and after['writer']==(name!="source"),name
    assert sum(x['visible'] for x in after['exterior']['native'])==(0 if name=="source" else 20)
    return after
def arm_motion(p):
    # Passive real-browser frame observer: no RAF replacement, no timestamp
    # injection, no source mutation and no wait for expensive label snapshots.
    p.evaluate("""()=>{if(window.mlaVisualMotionQA)throw Error('Motion witness already armed');
      const x=window.mla150Inspection,q={initial:x.metrics(),started:performance.now(),frames:[],active:true,id:null};
      function sample(timestamp){if(!q.active)return;const m=x.metrics();
        q.frames.push({timestamp,observed:performance.now(),busy:x.busy(),scene:x.sceneVisible(),uuid:m?.couponUUID??null,parent:m?.couponParent??null,position:m?.couponPosition??null});
        if(q.active)q.id=requestAnimationFrame(sample);}
      window.mlaVisualMotionQA=q;q.id=requestAnimationFrame(sample);
    }""")
def take_motion(p):
    return p.evaluate("""()=>{const q=window.mlaVisualMotionQA;if(!q)return {initial:null,started:null,frames:[]};
      q.active=false;if(q.id!==null)cancelAnimationFrame(q.id);delete window.mlaVisualMotionQA;
      return {initial:q.initial,started:q.started,frames:q.frames};}""")
def ray_click(p,name,local,expected_hit,expected_action,records,*,finish=True,detail=False,watch_motion=False):
    row={'kind':'canvas','name':name,'beforeScroll':audit(p)};records.append(row)
    try:
        scroll_metric(p);before=audit(p);row['beforeClick']=before
        t=before['details'][name] if detail else p.evaluate("([name,local])=>mla150Inspection.rayTarget(name,local)",[name,local])
        row['target']=t;assert t['inside'] and t['hit']==expected_hit and t['action']==expected_action,t
        owner=p.evaluate("""([x,y])=>({x,y,inside:x>=0&&x<innerWidth&&y>=0&&y<innerHeight,canvas:document.elementFromPoint(x,y)===document.querySelector('#instrument')})""",[t['x'],t['y']])
        row['owner']=owner;assert owner['inside'] and owner['canvas'],owner
        arm_input(p,'#instrument',['pointerdown','pointerup'])
        if watch_motion:arm_motion(p)
        p.mouse.click(t['x'],t['y'])
        after=settled(p) if finish else audit(p)
    finally:row['events']=take_input(p);row['after']=audit(p)
    assert [e['type'] for e in row['events']]==['pointerdown','pointerup'] and all(e['trusted'] and e['target'] and e['primary'] and e['button']==0 and e['pointerType']=='mouse' and abs(e['x']-t['x'])<=1 and abs(e['y']-t['y'])<=1 for e in row['events']),row
    return after
def one_event(before,after,typ,source):
    prior=before['snapshot']['journal'];current=after['snapshot']['journal'];assert current[:-1]==prior and len(current)==len(prior)+1 and current[-1]['type']==typ and current[-1]['seq']==len(prior)+1
    assert after['lastInput']==source and after['metrics']['couponUUID']==before['metrics']['couponUUID']
    assert json.loads(after['raw'])==after['snapshot'],(typ,after['status'])
def same_camera(a,b):
    for k in ['view','zoom','left','right','top','bottom','drawingBuffer']:assert a[k]==b[k],k
    return {k:max(abs(x-y) for x,y in zip(a[k],b[k])) for k in ['position','target','projection','worldInverse']}
def width_check(p):
    d=p.evaluate("()=>({viewport:[innerWidth,innerHeight],root:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,body:document.body.clientWidth,bodyScroll:document.body.scrollWidth,scrollX})")
    assert d['root']==d['rootScroll'] and d['bodyScroll']<=d['root'] and d['scrollX']==0,d;return d
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--public',required=True,type=pathlib.Path);ap.add_argument('--out',required=True,type=pathlib.Path);ap.add_argument('--chrome',required=True);ap.add_argument('--revision',required=True);ap.add_argument('--headful',action='store_true');args=ap.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    result={'revision':args.revision,'captures':[],'actions':[],'inputs':[],'cameraComparisons':[],'pageErrors':[],'consoleErrors':[],'requests':[],'responses':[],'pass':False}
    class H(http.server.SimpleHTTPRequestHandler):
      def log_message(self,*a):pass
      def do_GET(self):result['requests'].append(self.path);super().do_GET()
      def send_response(self,code,message=None):
       result['responses'].append({'path':self.path,'status':code});super().send_response(code,message)
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(args.public.resolve())))
    threading.Thread(target=srv.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{srv.server_port}{PATH}'
    def open_page(ctx):
      p=ctx.new_page();p.on('pageerror',lambda e:result['pageErrors'].append(str(e)));p.on('console',lambda m:result['consoleErrors'].append(m.text) if m.type=='error' else None)
      p.goto(url,wait_until="networkidle");p.evaluate('document.fonts.ready');return p
    def log(label,a,other=None):
      result['actions'].append({'step':label,'audit':a,'extra':other})
    def capture(p,file,width,*,metric=True,full=False):
      if metric:scroll_metric(p)
      a=audit(p);d=layout(p) if metric else None;f=args.out/(file+'.png')
      c={'file':f.name,'mode':a['exterior']['mode'],'camera':a['view'],'labels':a['labels'],'raw':a['raw'],'body':a['metrics']['couponUUID'],'bodyPosition':a['metrics']['couponPosition'],'layoutBefore':d}
      result['captures'].append(c)
      if metric:
       require_metric(d);p.locator('#instrument').screenshot(path=str(f),animations='disabled')
      else:p.screenshot(path=str(f),full_page=full,animations='disabled')
      with Image.open(f) as im:
       c.update(width=im.width,height=im.height,sha256=hash_bytes(f.read_bytes()));assert len(im.convert('RGB').resize((80,80)).getcolors(6400) or [])>30
      if metric:
       c['layoutAfter']=layout(p);require_metric(c['layoutAfter']);post=audit(p)['view']
       assert (c['width'],c['height'])==(1600,1200) and a['view']['drawingBuffer']==[1600,1200]
       assert abs(a['view']['right']-a['view']['left']-width)<1e-10 and abs(a['view']['top']-a['view']['bottom']-width*.75)<1e-10 and a['view']['zoom']==1
       assert same_camera(a['view'],post)==dict(position=0.,target=0.,projection=0.,worldInverse=0.)
      return c
    def compare(records,keys):
      for key in keys:
       for other in ['prior','refined']:
        delta=same_camera(records['source'][key]['camera'],records[other][key]['camera']);assert max(delta.values())<=1e-12,(key,other,delta)
        result['cameraComparisons'].append({'view':key,'comparison':other,'residuals':delta})
    css="""html,body{margin:0!important;padding:0!important;min-width:0!important}
      .mast,.intro,.notice,#authority{display:none!important}
      main.wrap{width:1600px!important;max-width:none!important;padding:0!important;margin:0!important}
      .workbench{display:block!important;width:1600px!important;margin:0!important;padding:0!important;gap:0!important}
      .workbench .viewer{display:flex!important;flex-direction:column!important;width:1600px!important;max-width:none!important;border:0!important;margin:0!important;padding:0!important}
      #instrument{order:-1!important;width:1600px!important;height:1200px!important;max-width:none!important;flex:none!important;border:0!important;margin:0!important;padding:0!important}
    """
    def fixture(p):
      style=p.add_style_tag(content=css)
      p.wait_for_function("()=>{const c=document.querySelector('#instrument');return c.clientWidth===1600&&c.clientHeight===1200&&c.width===1600&&c.height===1200}")
      scroll_metric(p);return style
    try:
      with sync_playwright() as pw:
       b=pw.chromium.launch(executable_path=args.chrome,headless=not args.headful,args=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
       result['browserVersion']=b.version
       ctx=b.new_context(viewport={'width':1920,'height':1440},device_scale_factor=1,color_scheme='light')
       p=open_page(ctx);a=settled(p);assert a['raw'] is None and a['metrics']['couponParent']=='authored_transfer_tray' and len(a['metrics']['details'])==20
       result['renderer']=a['view']['renderer'];assert "WebGL 2" in result['renderer']['version'];style=fixture(p)
       regs={};inputs=result['inputs']
       for m in MODES:
        mode(p,m,inputs);regs[m]={}
        for v in BROAD:
         pose(p,v,inputs);regs[m][v]=capture(p,m+'-metric-'+v,3.55 if v=='broadWhole' else 3.30)
       compare(regs,BROAD)
       regs={}
       for m in MODES:
        mode(p,m,inputs);regs[m]={}
        for v,w in MACRO.items():
         pose(p,v,inputs);c=capture(p,m+'-macro-'+v,w);regs[m][v]=c
         expected={'cabinet':['HEIDELBERG INSTRUMENTS','MLA 150'],'panel':['EMO','LIGHT','WINDOW'],'service':['TEMP','RESET'],'chiller':['CHILLER']}.get(v,[])
         if m=='refined':
          for label in expected:
           labs=[x for x in c['labels'] if x['legend']==label];assert len(labs)==1 and labs[0]['inside'] and labs[0]['inkHeightPx']>=14,(v,label,labs)
         if m in ('prior','refined') and v=='panel':
          labs=[x for x in c['labels'] if x['name'].startswith('authored_teaching_label_')];assert len(labs)==4 and all(x['inside'] and x['inkHeightPx']>=14 for x in labs),labs
       compare(regs,MACRO)
       # The source mode is inspection only, despite retained writer lease and one body.
       mode(p,'source',inputs);before=pose(p,'panel',inputs)
       assert not p.locator('button[data-act="window"]').is_enabled()
       a=ray_click(p,'window_button',[0,.01,0],'window_button','window',inputs);same_state(before,a);assert not a['writer'] and a['lease'];log('source model inspection-only physical hit',a)
       mode(p,'refined',inputs)
       for k,v in {'fascia':'cabinet','rear':'rearService','operatorTrim':'panel','temperature':'service','workstation':'workstation','chiller':'chiller'}.items():
        before=pose(p,v,inputs);t=before['details'][k];assert t['authored'] and t['action'] is None and t['hit']
        a=ray_click(p,k,None,t['hit'],None,inputs,detail=True);same_state(before,a);log('refined static first-hit refusal '+k,a)
       before=pose(p,'panel',inputs);a=ray_click(p,'window_button',[0,.01,0],'window_button','window',inputs);one_event(before,a,'window','model:window_button');assert a['metrics']['windowY']==-.72 and a['metrics']['stageZ']==.195;log('trusted source loading window',a)
       regs={}
       for m in MODES:
        mode(p,m,inputs);pose(p,'stage',inputs);regs[m]={'stage':capture(p,m+'-stage-open',1.02)}
       compare(regs,['stage'])
       mode(p,'refined',inputs);before=pose(p,'tray',inputs)
       witness={'before':before['metrics']};result['motionWitness']=witness
       # Arm the passive RAF observer before the trusted real coupon ray. The
       # full audit scans label ink and can consume the animation interval; a
       # later polling wait is not evidence of whether that motion happened.
       try:
        a=ray_click(p,'coupon_surface',[0,.5,0],'coupon_surface','mount',inputs,finish=False,watch_motion=True)
        a=settled(p)
       finally:
        witness.update(take_motion(p));witness['terminal']=audit(p)
       assert witness['initial']['couponUUID']==before['metrics']['couponUUID'] and witness['initial']['couponPosition']==before['metrics']['couponPosition']
       frames=witness['frames'];assert frames and all(f['uuid']==before['metrics']['couponUUID'] and f['scene'] and f['position'] is not None for f in frames)
       assert all(frames[i]['timestamp']<frames[i+1]['timestamp'] and frames[i]['observed']<=frames[i+1]['observed'] for i in range(len(frames)-1))
       moved=[f for f in frames if f['busy'] and any(abs(v-q)>.002 for v,q in zip(f['position'],before['metrics']['couponPosition']))]
       witness['busyMoved']=moved;assert moved,{'frames':frames,'before':before['metrics'],'terminal':witness['terminal']['metrics']}
       # Record an actual full in-progress audit if one was available; a
       # lightweight actual frame is separately retained, never fabricated.
       observed=inputs[-1]['after']
       in_progress=observed if observed['busy'] and observed['metrics']['couponUUID']==before['metrics']['couponUUID'] and any(abs(v-q)>.002 for v,q in zip(observed['metrics']['couponPosition'],before['metrics']['couponPosition'])) else None
       result['actions'].append({'step':'real same-body motion in progress','audit':in_progress,'extra':{'passiveActualFrame':moved[0],'frameCount':len(frames),'busyMovedCount':len(moved)}})
       one_event(before,a,'mount','model:coupon_surface');assert a['metrics']['couponParent']=='stage' and a['metrics']['couponUUID']==before['metrics']['couponUUID'];log('same physical source coupon mounted',a)
       regs={}
       for m in MODES:
        mode(p,m,inputs);pose(p,'coupon',inputs);regs[m]={'couponAid':capture(p,m+'-coupon-with-aid',.12)}
       compare(regs,['couponAid'])
       mode(p,'refined',inputs);before=pose(p,'stage',inputs);a=ray_click(p,'vacuum_push',[0,.5,0],'vacuum_push','vacuum',inputs);one_event(before,a,'vacuum','model:vacuum_push')
       before=pose(p,'coupon',inputs);a=ray_click(p,'aid_handle',[0,.5,0],'aid_handle','aid',inputs);one_event(before,a,'aid','model:aid_handle')
       regs={}
       for m in MODES:
        mode(p,m,inputs);pose(p,'coupon',inputs);regs[m]={'heldCoupon':capture(p,m+'-coupon-held',.12)}
       compare(regs,['heldCoupon'])
       mode(p,'refined',inputs);before=pose(p,'panel',inputs);a=ray_click(p,'window_button',[0,.01,0],'window_button','window',inputs);one_event(before,a,'window','model:window_button')
       before=pose(p,'console',inputs);a=ray_click(p,'authored_job_screen',[-.14,-.07,0],'authored_job_screen','register',inputs);one_event(before,a,'register','model:authored_job_screen')
       before=a;a=ray_click(p,'authored_job_screen',[.14,-.07,0],'authored_job_screen','calculate',inputs);one_event(before,a,'calculate','model:authored_job_screen')
       s=a['snapshot']['state'];pred=s['result']['prediction'];assert s['job']['sampleId']=='MLA-COUPON-001' and s['job']['parentRevision']==0 and len(pred['grid']['dose'])==20000 and pred['metrics']['peakDose_mJ_cm2']==80
       assert all(not s['result']['flags'][k] for k in ['actualOpticalExposure','physicalMetrology','calibrated','operationQualified','materialRevisionChanged','developedResist'])
       log('exact ideal default commanded raster; same material R0',a);capture(p,'refined-console-prediction',.79)
       before=pose(p,'panel',inputs);a=ray_click(p,'window_button',[0,.01,0],'window_button','window',inputs);one_event(before,a,'window','model:window_button')
       before=pose(p,'stage',inputs);a=ray_click(p,'vacuum_push',[0,.5,0],'vacuum_push','vacuum',inputs);one_event(before,a,'vacuum','model:vacuum_push')
       before=pose(p,'coupon',inputs);a=ray_click(p,'coupon_surface',[.3,.5,0],'coupon_surface','retrieve',inputs);one_event(before,a,'retrieve','model:coupon_surface');assert a['metrics']['couponParent']=='authored_transfer_tray';log('same source coupon returned using visible off-center face',a)
       before=pose(p,'panel',inputs);a=ray_click(p,'window_button',[0,.01,0],'window_button','window',inputs);one_event(before,a,'window','model:window_button')
       before=a;style.evaluate('(e)=>e.remove()');p.wait_for_function("()=>document.querySelector('.mast').getBoundingClientRect().height>0&&document.querySelector('#instrument').clientWidth<1600")
       a=trusted_button(p,'button#theme',inputs,metric=False);same_state(before,a);assert a['view']['sceneBackground']=='262725' and a['view']['sceneBackground']!=before['view']['sceneBackground'];log('real native dark theme from restored normal layout',a)
       style=fixture(p);regs={}
       for m in MODES:
        mode(p,m,inputs);pose(p,'broadWhole',inputs);regs[m]={'dark':capture(p,m+'-dark-whole',3.55)}
       compare(regs,['dark'])
       style.evaluate('(e)=>e.remove()');p.wait_for_function("()=>document.querySelector('.mast').getBoundingClientRect().height>0&&document.querySelector('#instrument').clientWidth<1600")
       a=settled(p);assert a['raw']==before['raw'];log('exact metric fixture removed, normal layout restored',a);ctx.close()
       narrow=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,color_scheme='dark')
       mob=open_page(narrow);a=settled(mob)
       for m in MODES:
        prior=audit(mob);mob.locator('button[data-exterior="'+m+'"]').tap();a=settled(mob);same_state(prior,a);assert a['exterior']['mode']==m;log('narrow true touch exterior '+m,a,width_check(mob));capture(mob,'narrow-'+m,None,metric=False,full=True)
       for command in ['window','mount','vacuum','aid','vacuum','retrieve','window']:
        prior=audit(mob);mob.locator('button[data-act="'+command+'"]').tap();a=settled(mob);one_event(prior,a,command,'operator');width_check(mob)
       assert a['metrics']['couponParent']=='authored_transfer_tray' and not a['snapshot']['state']['window'];log('narrow real touch same-body full handling',a,width_check(mob));capture(mob,'narrow-recovered',None,metric=False,full=True)
       narrow.close();assert not result['pageErrors'] and not result['consoleErrors'],(result['pageErrors'],result['consoleErrors'])
       assert result['responses'] and all(r['status'] in (200,304) for r in result['responses']),result['responses']
       assert any(r['path']=='/favicon.ico' and r['status']==200 for r in result['responses']),result['responses']
       result['pass']=True;b.close()
    finally:
      (args.out/'exterior-evidence.json').write_text(json.dumps(result,indent=2)+'\n');srv.shutdown()
if __name__=='__main__':main()
