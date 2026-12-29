"""Run against the candidate's real static entry point, Chromium WebGL software rendering.
No physical headset or real hardware test is implied."""
from pathlib import Path
import os, json, http.server, threading, tempfile, time
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]
PUBLIC=Path(os.environ.get('BTS_PUBLIC',ROOT/'public'))
OUT=Path(os.environ.get('BTS_QA_OUT',tempfile.gettempdir()))/'bts-08-02-browser'
OUT.mkdir(parents=True,exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw): super().__init__(*a,directory=PUBLIC,**kw)
 def log_message(self,*_): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{server.server_port}/equipment-prototypes/08-02/current/'
def ready(p,phase=None):
 p.wait_for_function("ph=>!!window.wedgeAudit&&wedgeAudit().scene.cyclePoseReady&&wedgeAudit().scene.render.finalPainted&&wedgeAudit().now>=wedgeAudit().readyAt&&(!ph||wedgeAudit().phase===ph)",arg=phase,timeout=45000)
def click(p,x):p.locator('#'+x).click()
def show_view(p,name):
 p.locator('[data-view='+name+']').click();ready(p)
def action(p,x,phase=None):click(p,x);ready(p,phase)
def set_input(p,x,v):p.locator('#'+x).fill(str(v));p.locator('#'+x).press('Tab');ready(p)
def cycle(p):
 for key,phase in [('aim-a','reset'),('semi','search1'),('semi','loop'),('aim-b','loop'),('semi','search2'),('semi','reset')]:action(p,key,phase)
def pointer_bond(p,key,search):
 action(p,key)
 p.locator('#scene canvas').scroll_into_view_if_needed();ready(p)
 pt=p.evaluate("wedgeControlPoint('gesture')");assert pt,'No visible physical Semi Auto hit'
 assert p.evaluate("p=>document.elementFromPoint(p.x,p.y)?.tagName==='CANVAS'",pt),pt
 p.mouse.move(pt['x'],pt['y']);p.mouse.down()
 ready(p,search)
 expected=p.evaluate("phase=>wedgeAudit().panel.searchUm[phase==='search1'?0:1]*1e-6",search)
 p.wait_for_function('z=>Math.abs(wedgeAudit().scene.tipLiftM-z)<=.00002',arg=expected,timeout=30000)
 before=p.evaluate('wedgeAudit().scene.viewName');p.locator('[data-view=contact]').evaluate('(e)=>e.focus({preventScroll:true})');p.keyboard.press('Enter')
 assert p.evaluate('v=>wedgeAudit().scene.viewName===v&&wedgeAudit().scene.physicalInput===\'semi\'',before)
 assert 'release the physical control before changing camera' in p.locator('#status').inner_text().lower()
 p.mouse.up();ready(p)
def physical_click(p,kind):
 p.locator('#scene canvas').scroll_into_view_if_needed();ready(p)
 pt=p.evaluate("kind=>wedgeControlPoint(kind)",kind);assert pt,'No visible physical '+kind+' surface'
 assert p.evaluate("q=>document.elementFromPoint(q.x,q.y)?.tagName==='CANVAS'",pt),pt
 p.mouse.click(pt['x'],pt['y']);ready(p)
def program_channel(p,channel,field='powerHundredth'):
 show_view(p,'controls')
 for _ in range(24):
  c=p.evaluate('wedgeAudit().program.cursor')
  if c.get('screen')=='channel' and c['wire']==0 and c['channel']==channel and c['field']==field:return
  if c.get('screen')=='modes' or c.get('wire',0)>0 or c.get('channel',0)>channel:physical_click(p,'keyUp')
  elif c.get('channel',0)<channel:physical_click(p,'keyDown')
  elif c['field']=='tearTenth':physical_click(p,'keyLeft')
  else:
   fields=['powerHundredth','timeTenth','forceTenth']
   physical_click(p,'keyUp' if fields.index(c['field'])>fields.index(field) else 'keyDown')
 raise AssertionError('Actual keypad cursor did not reach selected channel/field')
def begin_physical_hold(p):
 action(p,'aim-a','reset');show_view(p,'threeQuarter')
 p.locator('#scene canvas').scroll_into_view_if_needed();ready(p)
 pt=p.evaluate("wedgeControlPoint('gesture')");assert pt
 p.mouse.move(pt['x'],pt['y']);p.mouse.down();ready(p,'search1')
 p.wait_for_function('Math.abs(wedgeAudit().scene.tipLiftM-wedgeAudit().panel.searchUm[0]*1e-6)<=.00002',timeout=30000)
 return pt
def fixture_drag(p,kind,value):
 show_view(p,'fixture');p.locator('#scene canvas').scroll_into_view_if_needed()
 pt=p.evaluate("kind=>wedgeControlPoint(kind)",kind);assert pt,'No visible physically witnessed '+kind+' surface'
 target=p.evaluate("q=>wedgeFixturePoint(q.pt,q.kind,q.value)",{'pt':pt,'kind':kind,'value':value})
 assert target,'Could not project actual fixture drag'
 assert p.evaluate("q=>document.elementFromPoint(q.x,q.y)?.tagName==='CANVAS'",pt)
 p.mouse.move(pt['x'],pt['y']);p.mouse.down()
 p.mouse.move(target['x'],target['y'],steps=14);p.mouse.up();ready(p)
def optical_drag(p,control,view,value):
 show_view(p,view);p.locator('#scene canvas').scroll_into_view_if_needed()
 pt=p.evaluate("kind=>wedgeControlPoint(kind)",control);assert pt,'No visible physical '+control+' knob'
 target=p.evaluate("q=>wedgeOpticalPoint(q.pt,q.control,q.value)",{'pt':pt,'control':control,'value':value})
 assert target,'Could not project actual source optical rotation'
 assert p.evaluate("q=>document.elementFromPoint(q.x,q.y)?.tagName==='CANVAS'",pt)
 p.mouse.move(pt['x'],pt['y']);p.mouse.down()
 p.mouse.move(target['x'],target['y'],steps=12);p.mouse.up();ready(p)
def optical_adjust(p,key,delta):
 p.locator('[data-optics="'+key+','+str(delta)+'"]').click();ready(p)
def exact_optical(p,key,value):
 current=p.evaluate("key=>wedgeAudit().optics[key]",key)
 assert abs(current-value)<=1,(key,current,value)
 if current!=value:optical_adjust(p,key,1 if current<value else -1)
 assert p.evaluate("key=>wedgeAudit().optics[key]",key)==value
def manual_press_start(p,aim,phase,demand):
 action(p,aim);show_view(p,'threeQuarter');p.locator('#scene canvas').scroll_into_view_if_needed()
 pt=p.evaluate("wedgeControlPoint('manualZ')");assert pt,'No visible physical Manual Z control'
 assert p.evaluate("q=>document.elementFromPoint(q.x,q.y)?.tagName==='CANVAS'",pt)
 target=p.evaluate("q=>wedgeManualPressurePoint(q.pt,q.demand)",{'pt':pt,'demand':demand})
 assert target,'Could not project actual thumb pressure on model-local plane'
 p.mouse.move(pt['x'],pt['y']);p.mouse.down();ready(p,phase)
 p.mouse.move(target['x'],target['y'],steps=12)
 p.wait_for_function("d=>Math.abs(wedgeAudit().manualDemand-d)<1e-8||wedgeAudit().phase==='reset'",arg=demand)
 return target
def manual_press_finish(p,aim,approach,contact,after,revision):
 manual_press_start(p,aim,approach,1)
 ready(p,contact)
 if contact.startswith('manualContact'):
  assert p.evaluate('Math.abs(wedgeAudit().scene.tipLiftM)<=.000003'),p.evaluate('wedgeAudit()')
 assert p.evaluate('wedgeAudit().revision')==revision
 p.mouse.up();ready(p,after)
def download(p,id):
 with p.expect_download() as packet:click(p,id)
 return json.loads(Path(packet.value.path()).read_text())
def watch(p,errors):
 p.on('pageerror',lambda e:errors.append(str(e)))
 return p
checks=[];errs=[]
with sync_playwright() as w:
 chrome=os.environ.get('WORKSHOP_CHROME') or w.chromium.executable_path
 browser=w.chromium.launch(executable_path=chrome,headless=os.environ.get('BTS_HEADFUL')!='1',args=['--no-sandbox','--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=watch(browser.new_page(viewport={'width':1300,'height':985},accept_downloads=True),errs)
 try:
  page.goto(URL);ready(page)
  # Real rendered readiness, then prove static desktop can stop presenting
  # identical expensive frames without stopping its acquisition/simulation
  # frame callbacks. This is draw cadence, not a hardware FPS claim.
  # A fixed sleep alone cannot prove that Chrome actually scheduled a
  # window frame (a prior runner returned the same healthy counters after
  # 550ms). Keep a genuine minimum idle interval, then require observed
  # continued station skips AND independently observed native window RAF,
  # without a changed draw count, dirty/lost graphics or silent retry.
  page.bring_to_front()
  page.evaluate("()=>document.fonts.ready.then(()=>true)");ready(page)
  page.wait_for_function('wedgeAudit().scene.render.skipped>3')
  page.evaluate("""()=>{window.btsIdleRafCount=0;const tick=()=>{window.btsIdleRafCount++;
    window.btsIdleRafHandle=requestAnimationFrame(tick);};window.btsIdleRafHandle=requestAnimationFrame(tick);}""")
  idle_sample="""()=>{const canvas=document.querySelector('#scene canvas'),gl=canvas?.getContext('webgl2');
    return {render:wedgeAudit().scene.render,raf:window.btsIdleRafCount,visibility:document.visibilityState,
      hidden:document.hidden,focused:document.hasFocus(),fonts:document.fonts.status,actualContextAvailable:!!gl,
      actualContextLost:gl?gl.isContextLost():null};}"""
  idle_started=None;idle_before=None;idle_last=None;idle_samples=[]
  try:
   idle_before=page.evaluate(idle_sample);idle0=idle_before['render']
   # Measure at least 550ms AFTER the actual baseline was returned, not
   # time spent waiting for the baseline browser evaluation itself.
   idle_started=time.monotonic();idle_deadline=idle_started+10;idle_last=idle_before
   while time.monotonic()<=idle_deadline:
    render=idle_last['render'];elapsed=time.monotonic()-idle_started
    idle_samples.append({'elapsed':elapsed,**idle_last,'pageErrors':list(errs)})
    if (render['frames']!=idle0['frames'] or render.get('finalPainted') is not True or render.get('graphicsLost') is not False or
        render.get('pendingDraw') is not False or idle_last.get('actualContextAvailable') is not True or
        idle_last.get('actualContextLost') is not False or idle_last.get('visibility')!='visible' or idle_last.get('hidden') is not False or
        idle_last.get('fonts')!='loaded' or errs or render['skipped']<idle0['skipped'] or
        type(idle_last.get('raf')) is not int or idle_last['raf']<idle_before['raf'] or
        len(idle_samples)>1 and (render['skipped']<idle_samples[-2]['render']['skipped'] or idle_last['raf']<idle_samples[-2]['raf'])):
     raise AssertionError('Actual idle source changed, lost graphics/visibility, or invalidated rendered evidence during sampling')
    if .550<=elapsed<=10 and render['skipped']>idle0['skipped'] and idle_last['raf']>idle_before['raf']:break
    if time.monotonic()>=idle_deadline:raise AssertionError('Actual idle callback progress not demonstrated')
    page.wait_for_timeout(min(150,max(1,round((idle_deadline-time.monotonic())*1000))))
    idle_last=page.evaluate(idle_sample)
   else:
    raise AssertionError('Actual idle callback progress not demonstrated within 10 seconds')
   idle1=idle_last['render']
   assert idle1['frames']==idle0['frames'] and idle1['skipped']>idle0['skipped'] and idle1['finalPainted'],(idle0,idle1)
   print('Idle desktop actual render telemetry:',json.dumps({'before':idle0,'after':idle1,'elapsedSeconds':time.monotonic()-idle_started,
     'windowRAFBefore':idle_before['raf'],'windowRAFAfter':idle_last['raf'],'visibilityBefore':idle_before['visibility'],
     'visibilityAfter':idle_last['visibility'],'focusBefore':idle_before['focused'],'focusAfter':idle_last['focused'],
     'pageErrors':list(errs),'samples':idle_samples}),flush=True)
  except Exception:
   print('Idle desktop actual render evidence failure:',json.dumps({'before':idle_before,'last':idle_last,
     'elapsedSeconds':time.monotonic()-idle_started if idle_started is not None else None,'pageErrors':list(errs),'samples':idle_samples}),flush=True)
   raise
  finally:
   page.evaluate("()=>cancelAnimationFrame(window.btsIdleRafHandle)")
  checks.append('Actual renderer draws first settled source frame, then skips identical desktop draws while simulation callbacks continue; camera/theme/physical actions produce fresh rendered witnesses')
  assert page.evaluate('wedgeAudit().leaseOwner'),page.locator('#status').inner_text()
  tag_oblique=page.evaluate('wedgeInventoryWitness()');assert tag_oblique['visibleSamples']==9 and tag_oblique['widthCSS']>=40,tag_oblique
  page.screenshot(path=OUT/'three-quarter.png')
  assert page.evaluate("wedgeAudit().scene.viewName==='threeQuarter'&&wedgeAudit().scene.viewFit.maximumNDC<.88&&!wedgeAudit().scene.boardVisible")
  show_view(page,'front');page.wait_for_function("wedgeAudit().scene.viewName==='front'&&wedgeAudit().scene.viewFit.maximumNDC<.88")
  tag_front=page.evaluate('wedgeInventoryWitness()');assert tag_front['visibleSamples']==9 and tag_front['widthCSS']>=85 and tag_front['heightCSS']>=22,tag_front
  print('Actual inventory print metric/occlusion:',json.dumps({'front':tag_front,'threeQuarter':tag_oblique}),flush=True)
  page.screenshot(path=OUT/'front.png')
  checks.append('Actual front-right donor enamel inventory print retains visible 08-02 / K&S 4523D on all nine source-surface rays in true front and three-quarter at normal metric framing; source geometry unchanged')
  show_view(page,'threeQuarter');click(page,'practice-panel');ready(page);assert page.evaluate('wedgeAudit().scene.boardVisible')
  page.screenshot(path=OUT/'practice-panel.png');click(page,'practice-panel');assert not page.evaluate('wedgeAudit().scene.boardVisible')
  assert 'cannot fit' in page.locator('#compat-result').inner_text()
  state_witness='()=>{const a=wedgeAudit();return {revision:a.revision,events:a.events,accepted:a.accepted,phase:a.phase,sample:a.sampleId,raw:localStorage.getItem("bts.instrument.08-02.session.v2")}}'
  before_dry=page.evaluate(state_witness)
  assert 'author connector channel 64' in page.locator('#compat-result').inner_text()
  assert 'PCB-L01' in page.locator('#compat-board').inner_text()
  assert 'source D17 copper landing 203.2 × 50.8 µm (fully exposed)' in page.locator('#compat-board').inner_text()
  assert 'nominal registered via drill' in page.locator('#compat-board').inner_text()
  assert 'D11/D12 land coordinates match both faces, not the entire trace polygons' in page.locator('#compat-board').inner_text()
  assert 'connector row 32' in page.locator('#compat-board').inner_text()
  page.locator('#compat-channel').select_option('64');page.locator('#compat-face').select_option('bottom')
  assert 'cannot fit' in page.locator('#compat-result').inner_text()
  assert 'author connector channel 64' in page.locator('#compat-result').inner_text()
  assert 'Intan acquisition channel 32 (zero-based)' in page.locator('#compat-result').inner_text()
  assert 'PCB-R01' in page.locator('#compat-board').inner_text()
  assert 'measured continuity remain unverified' in page.locator('#compat-board').inner_text()
  click(page,'compat-round-toggle')
  r=page.locator('#compat-round').inner_text()
  assert '344.753 µm planar span' in r and '3.547 µm' in r and '101.6 µm' in r and 'Round stock is not enabled' in r
  page.locator('#compat-fit').screenshot(path=OUT/'64d-source-dry-comparison.png')
  click(page,'compat-round-toggle')
  assert page.evaluate(state_witness)==before_dry
  checks.append('Exact nominal 64D dry source landing/trace and separate author connector/acquisition mapping in the actual read-only page; ribbon refusal and unknown mounted heights retained, inert round-tool comparator cannot change workpiece or durable journal')
  # Actual source design geometry shares the one existing WebGL canvas.
  # It is an explicit desktop reference view, not the canonical sample.
  page.evaluate("window.originalSourceCanvas=document.querySelector('#scene canvas');window.originalSourceGL=originalSourceCanvas.getContext('webgl2')")
  click(page,'source-open')
  page.wait_for_function("wedgeAudit().scene?.render.sourceFinalPainted&&wedgeAudit().scene.sourceInspection.active")
  assert page.evaluate("document.querySelectorAll('#scene canvas').length===1&&originalSourceCanvas===document.querySelector('#scene canvas')&&originalSourceGL===originalSourceCanvas.getContext('webgl2')")
  assert page.evaluate("!wedgeAudit().scene.render.finalPainted&&wedgeAudit().scene.sourceInspection.unitScale.every(x=>x===1)&&wedgeAudit().scene.sourceInspection.actualRegisteredPose===null&&!wedgeAudit().scene.sourceInspection.operationQualified")
  assert 'SOURCE DESIGN · READ-ONLY' in page.locator('#source-view-note').inner_text()
  page.locator('#scene').scroll_into_view_if_needed();page.locator('#scene').screenshot(path=OUT/'64d-source-top.png')
  def source_view(name):
   page.locator('[data-source-view="'+name+'"]').click()
   page.wait_for_function("name=>wedgeAudit().scene.sourceInspection.mode===name&&wedgeAudit().scene.render.sourceFinalPainted",arg=name)
  def source_ray(kind,id):
   page.locator('#scene').scroll_into_view_if_needed()
   pt=page.evaluate("q=>wedgeSourcePoint(q.kind,q.id)",{'kind':kind,'id':id})
   assert pt,(kind,id,page.evaluate('wedgeAudit().scene.sourceInspection'))
   page.mouse.click(pt['x'],pt['y'])
  source_view('landing')
  source_ray('landing',63)
  assert page.locator('#compat-channel').input_value()=='63' and page.locator('#source-channel').input_value()=='63'
  assert page.evaluate("wedgeAudit().scene.sourceInspection.lastPick.channel===63&&wedgeAudit().scene.sourceInspection.lastPick.face==='bottom'&&wedgeAudit().scene.sourceInspection.lastPick.selectedLayer==='top'&&wedgeAudit().scene.sourceInspection.lastPick.selectedSourceRole==='D17 intended landing'")
  assert 'D17 intended landing' in page.locator('#source-pick').inner_text()
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted")
  page.locator('#scene').screenshot(path=OUT/'64d-source-landing.png')
  source_view('oblique');page.locator('#scene').screenshot(path=OUT/'64d-source-oblique.png')
  source_view('bottom');page.locator('#scene').screenshot(path=OUT/'64d-source-bottom.png')
  page.locator('#source-bottom-mask').uncheck()
  assert not page.evaluate('wedgeAudit().scene.sourceInspection.bottomMask')
  page.locator('#source-bottom-mask').check()
  source_view('connector');source_ray('connector',63)
  assert page.evaluate("wedgeAudit().scene.sourceInspection.lastPick.selectedLayer==='bottom'&&wedgeAudit().scene.sourceInspection.lastPick.selectedSourceRole==='D11 connector land'&&wedgeAudit().scene.sourceInspection.lastPick.channel===63")
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted");page.locator('#scene').screenshot(path=OUT/'64d-source-connector.png')
  source_view('top');page.locator('#source-drills').check()
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted&&wedgeAudit().scene.sourceInspection.drillOnly")
  source_ray('drill','T02@65')
  assert 'T02@65' in page.locator('#source-pick').inner_text() and 'no plating or electrical evidence' in page.locator('#source-pick').inner_text()
  assert page.evaluate("wedgeAudit().scene.sourceInspection.lastPick.channel===null&&wedgeAudit().scene.sourceInspection.lastPick.bondCreated===false")
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted");page.locator('#scene').screenshot(path=OUT/'64d-source-drills.png')
  page.locator('#source-drills').uncheck()
  page.locator('[data-theme-toggle]').click();page.wait_for_function("document.documentElement.dataset.theme==='dark'&&wedgeAudit().scene.render.sourceFinalPainted")
  page.locator('#scene').scroll_into_view_if_needed();page.locator('#scene').screenshot(path=OUT/'64d-source-dark.png')
  page.locator('[data-theme-toggle]').click();page.wait_for_function("document.documentElement.dataset.theme!=='dark'&&wedgeAudit().scene.render.sourceFinalPainted")
  # No view-only selection or deliberately attempted machine/program/specimen
  # action may mutate the exact current journal, even while the editor owns it.
  page.evaluate("document.querySelector('#power').click();document.querySelector('#load-example').click();document.querySelector('[data-program-key=save]').click();document.querySelector('#trial').click()")
  assert 'read-only source demonstration' in page.locator('#status').inner_text()
  assert page.evaluate(state_witness)==before_dry
  assert page.evaluate("wedgeControlPoint('power')===null&&wedgeLCDGlyph(0,0)===null&&!wedgeInventoryWitness().available")
  # Narrow-screen actual frame and correct source field refit, same canvas.
  page.set_viewport_size({'width':390,'height':844})
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted&&wedgeAudit().scene.sourceInspection.fit.fieldWidthMm<wedgeAudit().scene.sourceInspection.fit.fieldHeightMm")
  page.locator('#scene').scroll_into_view_if_needed();page.locator('#scene').screenshot(path=OUT/'64d-source-mobile.png')
  assert page.evaluate(state_witness)==before_dry
  page.set_viewport_size({'width':1300,'height':985})
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted&&wedgeAudit().scene.sourceInspection.fit.fieldWidthMm>wedgeAudit().scene.sourceInspection.fit.fieldHeightMm")
  pcb_before=page.evaluate("()=>{const a=wedgeAudit().scene.sourceInspection;return {mode:a.mode,channel:a.channel,face:a.face,fit:a.fit,topMask:a.topMask,bottomMask:a.bottomMask,drillOnly:a.drillOnly}}")
  # Independently authored source die, never an attached or current sample.
  # Switch only which reference is visible in the same scene/camera/context.
  page.locator('[data-source-design=die]').click()
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted&&wedgeAudit().scene.sourceInspection.design==='die'")
  assert page.evaluate("()=>{const a=wedgeAudit().scene.sourceInspection;return a.visibleModels.die&&!a.visibleModels.pcb&&a.unitScale.every(x=>x===1)&&a.dieScope.siliconDeviceLayerUm===21&&a.actualRegisteredPose===null&&a.actualEndpointDeltaZUm===null&&!a.operationQualified&&!a.bondCreated&&a.conductiveEdge===null&&!a.measuredElectricalContinuity&&a.dieScope.actualFabricatedDie===null}")
  assert page.evaluate("document.querySelectorAll('#scene canvas').length===1&&originalSourceCanvas===document.querySelector('#scene canvas')&&originalSourceGL===originalSourceCanvas.getContext('webgl2')")
  assert 'independently referenced source die' in page.locator('#source-part-note').inner_text()
  assert 'Native nominal 21 µm silicon die' in page.locator('#source-view-note').inner_text()
  page.locator('#scene').scroll_into_view_if_needed();page.locator('#scene').screenshot(path=OUT/'64d-die-source-top.png')
  source_view('oblique');page.locator('#scene').scroll_into_view_if_needed();page.locator('#scene').screenshot(path=OUT/'64d-die-source-oblique.png')
  source_view('bottom');assert page.evaluate("wedgeSourcePoint('die-site',63)===null&&wedgeSourcePoint('die-bond',63)===null")
  page.locator('#scene').scroll_into_view_if_needed();page.locator('#scene').screenshot(path=OUT/'64d-die-source-bottom.png')
  page.locator('#source-channel').select_option('1');page.locator('#source-face').select_option('bottom')
  source_view('site');source_ray('die-site',26)
  assert page.evaluate("()=>{const a=wedgeAudit().scene.sourceInspection,p=a.lastPick;return p.kind==='source-die-neural-metal-artwork'&&p.channel===26&&p.face==='bottom'&&p.selectedOpening==='site'&&p.sourceOpeningRecordId===a.dieSelection.siteOpeningRecordId&&p.authorConnectorChannel===a.pair.authorConnectorChannel&&p.intanAcquisitionZero===a.pair.intanAcquisitionZero&&p.conductiveEdge===null&&!p.measuredElectricalContinuity}")
  assert page.locator('#compat-channel').input_value()=='26' and page.locator('#source-channel').input_value()=='26'
  assert 'site opening record 32818' in page.locator('#source-pick').inner_text()
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted");page.locator('#scene').screenshot(path=OUT/'64d-die-source-site.png')
  source_view('bond');source_ray('die-bond',25)
  assert page.evaluate("()=>{const a=wedgeAudit().scene.sourceInspection,p=a.lastPick;return p.channel===25&&p.face==='bottom'&&p.selectedOpening==='bond'&&p.sourceOpeningRecordId===a.dieSelection.bondOpeningRecordId&&p.authorConnectorChannel===a.pair.authorConnectorChannel&&p.intanAcquisitionZero===a.pair.intanAcquisitionZero&&!p.operationQualified}")
  assert 'bond opening record 32413' in page.locator('#source-pick').inner_text()
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted");page.locator('#scene').screenshot(path=OUT/'64d-die-source-bond.png')
  source_view('marks')
  assert page.evaluate("()=>{const a=wedgeAudit().scene.sourceInspection;return !a.dieMask&&!a.dieVisibility.mask&&a.fit.sourceReadingProjection.includes('reflected display projection only')}")
  assert 'Author GDS lettering-reading projection (display reflection only)' in page.locator('#source-view-note').inner_text()
  source_ray('die-mark',32525)
  assert page.evaluate("()=>{const a=wedgeAudit().scene.sourceInspection,p=a.lastPick;return p.kind==='source-die-unassigned-metal'&&p.channel===null&&p.sourceRecordIds.length===1&&p.sourceRecordIds[0]===32525&&a.channel===25&&p.conductiveEdge===null}")
  assert 'no neural channel' in page.locator('#source-pick').inner_text()
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted");page.locator('#scene').screenshot(path=OUT/'64d-die-source-marks.png')
  page.locator('#source-die-mask').check()
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted&&wedgeAudit().scene.sourceInspection.dieVisibility.mask")
  assert page.evaluate("wedgeSourcePoint('die-mark',32525)===null")
  page.locator('#source-die-mask').uncheck();source_view('baseMarks');source_ray('die-mark',32542)
  assert page.evaluate("()=>{const a=wedgeAudit().scene.sourceInspection,p=a.lastPick;return p.channel===null&&p.sourceRecordIds[0]===32542&&a.channel===25&&!p.bondCreated}")
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted");page.locator('#scene').screenshot(path=OUT/'64d-die-source-base-mark.png')
  page.locator('[data-theme-toggle]').click();page.wait_for_function("document.documentElement.dataset.theme==='dark'&&wedgeAudit().scene.render.sourceFinalPainted")
  source_view('marks');page.locator('#scene').scroll_into_view_if_needed();page.locator('#scene').screenshot(path=OUT/'64d-die-source-dark-mark.png')
  page.locator('[data-theme-toggle]').click();page.wait_for_function("document.documentElement.dataset.theme!=='dark'&&wedgeAudit().scene.render.sourceFinalPainted")
  page.set_viewport_size({'width':390,'height':844})
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted&&wedgeAudit().scene.sourceInspection.fit.fieldWidthMm<wedgeAudit().scene.sourceInspection.fit.fieldHeightMm")
  page.locator('#scene').scroll_into_view_if_needed();page.locator('#scene').screenshot(path=OUT/'64d-die-source-mobile-mark.png')
  source_view('top');page.locator('#scene').scroll_into_view_if_needed();page.locator('#scene').screenshot(path=OUT/'64d-die-source-mobile.png')
  assert page.evaluate("!wedgeAudit().scene.sourceInspection.fit.sourceReadingProjection&&wedgeAudit().scene.sourceInspection.unitScale.every(x=>x===1)")
  # The source-only marking view, alternate camera and reference choice
  # cannot mutate the real workpiece or program or create any source seat.
  page.evaluate("document.querySelector('#power').click();document.querySelector('#load-example').click();document.querySelector('[data-program-key=save]').click();document.querySelector('#trial').click()")
  assert 'read-only source demonstration' in page.locator('#status').inner_text()
  assert page.evaluate(state_witness)==before_dry
  assert page.evaluate("wedgeControlPoint('power')===null&&wedgeLCDGlyph(0,0)===null&&!wedgeInventoryWitness().available")
  page.set_viewport_size({'width':1300,'height':985})
  page.locator('#source-channel').select_option(str(pcb_before['channel']));page.locator('#source-face').select_option(pcb_before['face'])
  page.locator('[data-source-design=pcb]').click()
  page.wait_for_function("wedgeAudit().scene.render.sourceFinalPainted&&wedgeAudit().scene.sourceInspection.design==='pcb'&&wedgeAudit().scene.sourceInspection.fit.fieldWidthMm>wedgeAudit().scene.sourceInspection.fit.fieldHeightMm")
  pcb_after=page.evaluate("()=>{const a=wedgeAudit().scene.sourceInspection;return {mode:a.mode,channel:a.channel,face:a.face,fit:a.fit,topMask:a.topMask,bottomMask:a.bottomMask,drillOnly:a.drillOnly}}")
  assert pcb_after==pcb_before,(pcb_before,pcb_after)
  assert page.evaluate("wedgeAudit().scene.sourceInspection.visibleModels.pcb&&!wedgeAudit().scene.sourceInspection.visibleModels.die&&wedgeSourcePoint('die-site',63)===null&&originalSourceCanvas===document.querySelector('#scene canvas')&&originalSourceGL===originalSourceCanvas.getContext('webgl2')")
  checks.append('Independent exact source die in the same WebGL canvas/context: nominal 21 µm silicon, genuine site/bond rays with source GDS IDs and author connector face, actual unassigned marking rays, source mask blockage, top/back/oblique and readable source-plan lettering projection (display reflection only), dark/mobile, no mounted component or current workpiece, exact return to prior PCB fit/selection/layer state and no journal or operation changes')
  click(page,'source-close');ready(page,'reset')
  assert page.evaluate("wedgeAudit().scene.sourceInspection===null&&wedgeSourcePoint('landing',1)===null&&originalSourceCanvas===document.querySelector('#scene canvas')&&originalSourceGL===originalSourceCanvas.getContext('webgl2')")
  assert page.evaluate(state_witness)==before_dry
  checks.append('Same existing WebGL canvas/context renders actual metric source PCB/reticle design at top, oblique, bottom, landing and connector scale. Actual source-surface D17/D11 rays and T02 nominal drill void, mask and viewport controls, consistent author-map selectors, unavailable hidden instrument witnesses and exact blocked machine/program/specimen mutations. Return to same parked machine and journal; no source seat or bond claim.')
  # The independently latched physical Tool Lifter works even unpowered.
  initial_lifter=page.evaluate('wedgeAudit().scene.lifterQuaternion')
  show_view(page,'lifter');physical_click(page,'toolLifter')
  page.wait_for_function("wedgeAudit().toolLifted&&Math.abs(wedgeAudit().scene.tipLiftM-.015)<.00002")
  assert page.locator('#power').get_attribute('aria-pressed')=='false'
  assert page.evaluate('wedgeAudit().scene.lifterQuaternion')!=initial_lifter
  page.screenshot(path=OUT/'manual-tool-lifter.png')
  assert download(page,'run-export')['setup']['toolLifted'] is True
  page.reload();ready(page,'reset')
  assert page.evaluate('wedgeAudit().toolLifted&&Math.abs(wedgeAudit().scene.tipLiftM-.015)<.00002')
  show_view(page,'threeQuarter')
  # Physical power rocker on the original detailed mesh.
  page.locator('#scene canvas').scroll_into_view_if_needed()
  pt=page.evaluate("wedgeControlPoint('power')");assert pt,'No visible physical rocker hit'
  page.mouse.click(pt['x'],pt['y']);ready(page)
  assert page.locator('#power').get_attribute('aria-pressed')=='true','physical power rocker did not change state'
  # Power changes the panel without moving an already-settled protected
  # head; wait for the genuine next rendered LCD frame, not just ready().
  page.wait_for_function("wedgeAudit().scene.lcdRows[3].includes('TOOL PROTECTED')")
  show_view(page,'display');page.screenshot(path=OUT/'lifter-protected-lcd.png')
  show_view(page,'lifter');physical_click(page,'toolLifter')
  page.wait_for_function("!wedgeAudit().toolLifted&&Math.abs(wedgeAudit().scene.tipLiftM-.0066)<.00002")
  # Both actual source focus knobs and corrected visible lateral zoom
  # grips are physically ray-picked and rotated in the instrument frame.
  f0=page.evaluate('wedgeAudit().scene.focusKnobQuaternion')
  optical_drag(page,'focusLeft','opticsLeft',3);assert page.evaluate('wedgeAudit().optics.focusTick')>0;exact_optical(page,'focusTick',3)
  assert page.evaluate('wedgeAudit().scene.focusKnobQuaternion')!=f0
  optical_drag(page,'focusRight','opticsRight',5);exact_optical(page,'focusTick',5)
  z0=page.evaluate('wedgeAudit().scene.zoomKnobQuaternion')
  optical_drag(page,'zoomRight','opticsRight',4);assert page.evaluate('wedgeAudit().optics.zoomTick')>0;exact_optical(page,'zoomTick',4)
  assert page.evaluate('wedgeAudit().scene.zoomKnobQuaternion')!=z0
  optical_drag(page,'zoomLeft','opticsLeft',7);exact_optical(page,'zoomTick',7)
  page.screenshot(path=OUT/'optics-left.png')
  show_view(page,'opticsRight');page.screenshot(path=OUT/'optics-right.png')
  optical_adjust(page,'pitchDeg',1);assert 'pivot lock' in page.locator('#status').inner_text().lower()
  click(page,'scope-lock');ready(page);optical_adjust(page,'pitchDeg',1);optical_adjust(page,'pitchDeg',1)
  assert page.evaluate('wedgeAudit().optics.pitchDeg===2&&!wedgeAudit().optics.pivotLocked')
  show_view(page,'opticsRight');physical_click(page,'ocularRight')
  page.wait_for_function("wedgeAudit().scene.scopeActive&&document.getElementById('scope-view-note').textContent.includes('GEOMETRIC OBJECTIVE VIEW')")
  assert 'no measured optical resolution' in page.locator('#scope-view-note').inner_text().lower()
  q=page.evaluate('wedgeAudit().scene.optics')
  assert 5.79<q['fieldDiameterMm']<36.5 and q['viewObstructed'] and q['firstOpaqueSurface'],q
  page.screenshot(path=OUT/'geometric-objective.png')
  # Return to the same actually rendered scope; its visible disclosure
  # must not vanish just because its source-derived text does not change.
  ready(page,'reset')
  scope_text=page.locator('#scope-view-note').inner_text()
  scope_pose=page.evaluate('wedgeAudit().scene.scopeCameraPose')
  scope_run_before=page.evaluate(state_witness)
  click(page,'source-open-top')
  page.wait_for_function("wedgeAudit().scene.sourceInspection.active&&wedgeAudit().scene.render.sourceFinalPainted&&!document.getElementById('source-view-note').hidden")
  assert page.evaluate("wedgeAudit().scene.scopeActive&&wedgeAudit().scene.scopeCameraPose===null&&document.getElementById('scope-view-note').hidden")
  click(page,'source-close');ready(page,'reset')
  page.wait_for_function("wedgeAudit().scene.scopeActive&&!document.getElementById('scope-view-note').hidden&&wedgeAudit().scene.scopeCameraPose!==null")
  assert page.locator('#scope-view-note').inner_text()==scope_text
  assert page.evaluate('wedgeAudit().scene.scopeCameraPose')==scope_pose
  assert page.evaluate(state_witness)==scope_run_before
  page.locator('#scene').scroll_into_view_if_needed();page.screenshot(path=OUT/'geometric-objective-return.png')
  optic_run=download(page,'run-export');saved_optics=optic_run['setup']['optics']
  assert any(e['action']=='scopeLock' and e['ok'] and e['payload'].get('poseReady') is True for e in optic_run['events'])
  assert any(e['action']=='scopeSet' and e['ok'] and e['payload'].get('field')=='pitchDeg' and e['payload'].get('poseReady') is True for e in optic_run['events'])
  page.reload();ready(page,'reset')
  assert page.evaluate('wedgeAudit().optics')==saved_optics
  assert page.evaluate('wedgeAudit().scene.focusKnobQuaternion')!=f0
  assert page.evaluate('wedgeAudit().scene.zoomKnobQuaternion')!=z0
  optical_adjust(page,'pitchDeg',-1);optical_adjust(page,'pitchDeg',-1);click(page,'scope-lock');ready(page)
  optical_drag(page,'focusLeft','opticsLeft',0);exact_optical(page,'focusTick',0)
  optical_drag(page,'zoomRight','opticsRight',0);exact_optical(page,'zoomTick',0)
  assert page.evaluate("wedgeAudit().optics.focusTick===0&&wedgeAudit().optics.zoomTick===0&&wedgeAudit().optics.pitchDeg===0&&wedgeAudit().optics.pivotLocked")
  # Source-informed shaped D keypad: real common-parameter cursor,
  # dedicated settings on the terminal channel, physical SAVE/LOAD bank.
  show_view(page,'controls')
  assert page.evaluate("wedgeAudit().program.config.wires[0].channels.every(c=>c.powerHundredth===null&&c.timeTenth===null&&c.forceTenth===null)")
  physical_click(page,'keyPlus')
  page.wait_for_function("wedgeAudit().program.config.wires[0].channels[0].powerHundredth===1&&wedgeAudit().scene.lcdRows[1].includes('0.01')")
  program_channel(page,1);physical_click(page,'keyPlus');physical_click(page,'keyPlus')
  assert page.evaluate("wedgeAudit().program.config.wires[0].channels[1].powerHundredth===2")
  physical_click(page,'keyDown');physical_click(page,'keyDown');physical_click(page,'keyRight')
  assert page.evaluate("wedgeAudit().program.cursor.field==='tearTenth'")
  physical_click(page,'keyPlus');physical_click(page,'tailPlus')
  assert page.evaluate("wedgeAudit().program.config.wires[0].tearTenth===1&&wedgeAudit().program.config.wires[0].tailTenth===1")
  physical_click(page,'keyLeft');physical_click(page,'keyDown')
  assert page.evaluate("wedgeAudit().program.cursor.screen==='modes'&&wedgeAudit().program.cursor.field==='timeMode'")
  physical_click(page,'keyPlus');physical_click(page,'keyDown');physical_click(page,'keyMinus')
  assert page.evaluate("wedgeAudit().program.config.timeMode==='long'&&wedgeAudit().program.config.tailMode==='short'")
  program_channel(page,1);physical_click(page,'loopMinus')
  page.wait_for_function("wedgeAudit().apex===150&&wedgeAudit().scene.lcdRows[1].includes('150U')")
  assert all(len(row)==20 for row in page.evaluate('wedgeAudit().scene.lcdRows'))
  page.screenshot(path=OUT/'controls.png')
  show_view(page,'display')
  slash=['00001','00001','00010','00100','01000','10000','10000']
  plus=['00000','00100','00100','11111','00100','00100','00000']
  assert page.evaluate("wedgeAudit().scene.render.finalPainted&&wedgeAudit().scene.lcdRows[0].includes('B2/2')")
  assert page.evaluate("wedgeLCDGlyph(0,wedgeAudit().scene.lcdRows[0].indexOf('/'))")==slash
  page.screenshot(path=OUT/'lcd.png')
  show_view(page,'controls');physical_click(page,'loopPlus')
  page.wait_for_function("wedgeAudit().apex===160&&wedgeAudit().scene.lcdRows[1].includes('160U')")
  physical_click(page,'keySave');physical_click(page,'keyPlus')
  page.wait_for_function("wedgeAudit().program.dialog==='save'&&wedgeAudit().program.slot===2&&wedgeAudit().scene.lcdRows[0].includes('SAVE')&&wedgeAudit().scene.lcdRows[2].includes('EMPTY SLOT')")
  show_view(page,'display')
  assert page.evaluate("wedgeAudit().scene.render.finalPainted&&wedgeAudit().scene.lcdRows[2].includes('+/-')")
  assert page.evaluate("wedgeLCDGlyph(2,wedgeAudit().scene.lcdRows[2].indexOf('+'))")==plus
  assert page.evaluate("wedgeLCDGlyph(2,wedgeAudit().scene.lcdRows[2].indexOf('/'))")==slash
  assert page.evaluate("wedgeLCDGlyph(3,wedgeAudit().scene.lcdRows[3].indexOf('/'))")==slash
  page.screenshot(path=OUT/'save-program-lcd.png')
  show_view(page,'controls');physical_click(page,'enter')
  assert page.evaluate("wedgeAudit().programMemory.revision===1&&wedgeAudit().programMemory.count===1&&wedgeAudit().program.sourceSlot.slot===2")
  assert page.evaluate("JSON.parse(localStorage.getItem('bts.instrument.08-02.session.v2')).schema==='bts.ks4523d.station.v1'")
  physical_click(page,'keyPlus');assert page.evaluate("wedgeAudit().program.config.wires[0].channels[1].powerHundredth===3")
  physical_click(page,'keyLoad');page.wait_for_function("wedgeAudit().scene.lcdRows[2].includes('OCCUPIED R1')");physical_click(page,'enter')
  assert page.evaluate("wedgeAudit().program.config.wires[0].channels[1].powerHundredth===2&&wedgeAudit().programMemory.revision===1")
  page.locator('#program-access summary').click()
  bank=download(page,'program-bank-export');assert bank['slots'][0]['slot']==2 and bank['revision']==1
  before_bank=page.evaluate("localStorage.getItem('bts.instrument.08-02.session.v2')")
  page.locator('#program-bank-preview').set_input_files({'name':'bank.json','mimeType':'application/json','buffer':json.dumps(bank).encode()})
  page.wait_for_function("document.getElementById('program-preview-result').textContent.includes('1 identical')")
  assert page.evaluate("localStorage.getItem('bts.instrument.08-02.session.v2')")==before_bank
  page.locator('#program-access summary').click()
  program_channel(page,1);physical_click(page,'searchMinus')
  page.wait_for_function("wedgeAudit().panel.channel===1&&wedgeAudit().panel.searchUm[1]===85&&wedgeAudit().scene.lcdRows[0].includes('B2')&&wedgeAudit().scene.lcdRows[0].includes('85U')")
  program_channel(page,0);physical_click(page,'searchPlus')
  page.wait_for_function("wedgeAudit().panel.channel===0&&wedgeAudit().panel.searchUm[0]===95&&wedgeAudit().scene.lcdRows[0].includes('95U')")
  show_view(page,'threeQuarter');physical_click(page,'stitch')
  assert 'last programmed bond channel' in page.locator('#status').inner_text().lower()
  program_channel(page,1)
  show_view(page,'threeQuarter');physical_click(page,'stitch')
  assert page.evaluate('wedgeAudit().panel.stitchPending&&wedgeAudit().panel.stitchCount===0')
  show_view(page,'controls');physical_click(page,'enter')
  page.wait_for_function("wedgeAudit().panel.stitchCount===1&&wedgeAudit().panel.searchUm.length===3&&wedgeAudit().scene.lcdRows[0].includes('B3')")
  saved_program=download(page,'run-export');assert saved_program['setup']['panel']['stitchCount']==1
  click(page,'mount');ready(page)
  # Existing physical STITCH/ADD controls only program the schedule. The
  # ordinary accessible trial still evaluates the two selected pads.
  def multi_pair_trial():
   assert page.locator('#trial').inner_text()=='Check selected pair'
   before=page.evaluate("JSON.parse(localStorage.getItem('bts.instrument.08-02.session.v2'))")
   click(page,'trial')
   comparator=page.locator('#result').inner_text()
   assert comparator.startswith('Two-pad teaching comparator passes · 26.10 µm minimum gap') and comparator.endswith('Full multi-wire/stitch schedule not evaluated or executable.'),comparator
   assert page.evaluate("wedgeAudit().result.ok&&wedgeAudit().revision===0&&wedgeAudit().accepted===0&&!wedgeAudit().pending")
   after=page.evaluate("JSON.parse(localStorage.getItem('bts.instrument.08-02.session.v2'))")
   assert after['programBank']==before['programBank']
   assert {k:v for k,v in after['activeRun'].items() if k!='events'}=={k:v for k,v in before['activeRun'].items() if k!='events'}
   events=after['activeRun']['events']
   assert len(events)==len(before['activeRun']['events'])+1 and events[:-1]==before['activeRun']['events']
   event=events[-1]
   assert event['action']=='trial' and event['payload']['type']=='trial' and event['ok'] is True and event['notice']=='Virtual route evaluated; the assembly is unchanged.'
   assert event['phaseBefore']==event['phaseAfter']=='reset' and event['revisionBefore']==event['revisionAfter']==0
   return after['programBank']
  stitch_comparator_bank=multi_pair_trial()
  click(page,'semi');assert 'multi-wire/stitch schedules' in page.locator('#status').inner_text().lower()
  assert page.evaluate("wedgeAudit().phase==='reset'&&wedgeAudit().revision===0")
  show_view(page,'controls');physical_click(page,'escape')
  assert page.evaluate('wedgeAudit().panel.stitchCount===0')
  program_channel(page,1);physical_click(page,'keyAdd')
  assert page.evaluate('wedgeAudit().program.config.wires.length===2')
  assert multi_pair_trial()==stitch_comparator_bank
  click(page,'semi');assert 'multi-wire/stitch schedules' in page.locator('#status').inner_text().lower()
  show_view(page,'controls');physical_click(page,'escape')
  assert page.evaluate('wedgeAudit().program.config.wires.length===1')
  program_channel(page,0)
  show_view(page,'lifter');physical_click(page,'toolLifter')
  click(page,'semi');assert 'lower the manual tool lifter' in page.locator('#status').inner_text().lower()
  show_view(page,'controls');physical_click(page,'mode');click(page,'manual-start')
  assert 'lower the manual tool lifter' in page.locator('#status').inner_text().lower()
  assert page.evaluate("wedgeAudit().phase==='reset'&&wedgeAudit().revision===0&&!wedgeAudit().pending")
  physical_click(page,'mode');show_view(page,'lifter');physical_click(page,'toolLifter')
  assert not page.evaluate('wedgeAudit().toolLifted')
  # OEM right-panel positions are derived from Fig.4-3, not aliases for
  # virtual form buttons. The 12.7 mm high reset must actually raise the tip.
  show_view(page,'rightPanel');physical_click(page,'setup');assert 'force calibration is not modeled' in page.locator('#status').inner_text().lower()
  physical_click(page,'test');assert 'ultrasonic diagnostics and calibration are not modeled' in page.locator('#status').inner_text().lower()
  assert page.evaluate("wedgeAudit().scene.temperatureStatus==='UNMODELED'")
  physical_click(page,'highReset')
  page.wait_for_function("wedgeAudit().panel.resetHigh&&Math.abs(wedgeAudit().scene.tipLiftM-.0127)<.00002&&wedgeAudit().scene.lcdRows[3].includes('HIGH')")
  physical_click(page,'areaLight');page.wait_for_function("wedgeAudit().panel.light&&wedgeAudit().scene.areaLight")
  page.screenshot(path=OUT/'right-panel.png')
  physical_click(page,'loadClamp');assert page.evaluate('wedgeAudit().panel.clampOpen')
  click(page,'semi');assert 'wire-loading clamp' in page.locator('#status').inner_text().lower()
  assert page.evaluate("wedgeAudit().phase==='reset'&&wedgeAudit().revision===0")
  show_view(page,'rightPanel');physical_click(page,'loadClamp')
  physical_click(page,'areaLight');physical_click(page,'highReset')
  page.wait_for_function("!wedgeAudit().panel.resetHigh&&!wedgeAudit().scene.areaLight&&Math.abs(wedgeAudit().scene.tipLiftM-.0066)<.00002")
  show_view(page,'controls');physical_click(page,'mode')
  page.wait_for_function("wedgeAudit().panel.mode==='manual'&&wedgeAudit().scene.lcdRows[0].includes('MANUAL Z')")
  click(page,'semi');assert 'use the progressive manual z control' in page.locator('#status').inner_text().lower()
  assert page.evaluate("wedgeAudit().phase==='reset'&&wedgeAudit().revision===0&&!wedgeAudit().pending")
  show_view(page,'controls');physical_click(page,'mode')
  assert page.evaluate("wedgeAudit().panel.mode==='semi'")
  action(page,'aim-a','reset');action(page,'semi','search1');action(page,'semi','loop')
  assert page.evaluate('wedgeAudit().pending')
  show_view(page,'rightPanel');physical_click(page,'panelReset')
  ready(page,'reset');assert page.evaluate('wedgeAudit().revision===0&&!wedgeAudit().pending')
  show_view(page,'threeQuarter')
  # Physical mouse translation under the actual cabinet occlusion checks.
  initial=page.evaluate('wedgeAudit().scene.stage')
  pt=page.evaluate("wedgeControlPoint('mouseDrag')");assert pt,'No visible physical Multi Mouse drag surface'
  page.mouse.move(pt['x'],pt['y']);page.mouse.down();page.wait_for_function("wedgeAudit().scene.physicalInput==='fine'")
  page.locator('[data-view=front]').evaluate('(e)=>e.focus({preventScroll:true})');page.keyboard.press('Enter')
  assert page.evaluate("wedgeAudit().scene.viewName==='threeQuarter'&&wedgeAudit().scene.physicalInput==='fine'")
  assert 'release the physical control before changing camera' in page.locator('#status').inner_text().lower()
  held_source=page.evaluate(state_witness)
  page.evaluate("document.querySelector('#source-open-top').click()")
  assert page.evaluate("wedgeAudit().scene.sourceInspection===null&&wedgeAudit().scene.physicalInput==='fine'") and page.evaluate(state_witness)==held_source
  assert 'parked, visibly settled desktop instrument' in page.locator('#source-pick').inner_text()
  page.mouse.move(pt['x']+22,pt['y']-7,steps=4);page.mouse.up();ready(page)
  moved=page.evaluate('wedgeAudit().scene.stage')
  assert moved!=initial,'Real mouse drag did not translate the stage'
  # Actual coarse holder separate from the fine table/mouse. The source
  # support/clearance limits are tested numerically; the direct browser
  # input uses the actual donor surface and its local metric drag plane.
  fine=page.evaluate('wedgeAudit().offset');mouse_before=page.evaluate('wedgeAudit().scene.mouse')
  fixture_drag(page,'grossDrag',[10000,0])
  page.wait_for_function('Math.abs(wedgeAudit().grossOffset[0]-10000)<=500')
  assert page.evaluate('wedgeAudit().offset')==fine
  mouse_after=page.evaluate('wedgeAudit().scene.mouse')
  assert max(abs(x-y) for x,y in zip(mouse_before,mouse_after))<.00005
  page.screenshot(path=OUT/'gross.png')
  click(page,'aim-a');assert 'coarse position' in page.locator('#status').inner_text().lower()
  click(page,'gross-home');ready(page);assert page.evaluate('wedgeAudit().grossOffset.join()===\'0,0\'')
  # A fully supported flange still cannot slide over the actual authored
  # protruding table screws. Continued real +X drag stops before contact;
  # the forward azimuth is separately reachable at full supported radius.
  fixture_drag(page,'grossDrag',[60000,0])
  blocked=page.evaluate('wedgeAudit().grossOffset')
  assert 0<blocked[0]<30000 and 'captive table screw' in page.locator('#status').inner_text().lower(),blocked
  click(page,'gross-home');ready(page)
  fixture_drag(page,'grossDrag',[0,-61000])
  page.wait_for_function('Math.abs(wedgeAudit().grossOffset[1]+60000)<1e-6')
  page.screenshot(path=OUT/'gross-forward.png')
  click(page,'gross-home');ready(page);assert page.evaluate('wedgeAudit().grossOffset.join()===\'0,0\'')
  before_holder=page.evaluate('wedgeAudit().scene.holderQuaternion')
  fixture_drag(page,'rotateDrag',45)
  actual_turn=page.evaluate('wedgeAudit().turnDeg');assert abs(actual_turn-135)<=1,actual_turn
  assert page.evaluate('wedgeAudit().scene.holderQuaternion')!=before_holder
  page.screenshot(path=OUT/'rotary-fixture.png')
  fixture_drag(page,'rotateDrag',90-actual_turn)
  assert abs(page.evaluate('wedgeAudit().turnDeg')-90)<=1
  if page.evaluate('wedgeAudit().turnDeg')!=90:set_input(page,'turn',90)
  show_view(page,'threeQuarter')
  # Theme should redraw the actual viewer without changing article state.
  page.locator('[data-theme-toggle]').click();ready(page)
  assert page.evaluate("document.documentElement.dataset.theme==='dark'")
  page.screenshot(path=OUT/'dark.png')
  page.locator('[data-theme-toggle]').click();ready(page)
  for view in ['rear','side','micro']:
   show_view(page,view);page.screenshot(path=OUT/(view+'.png'))
   if view=='rear':
    for control in ['power','gesture','mouseDrag','loopPlus','loopMinus','searchPlus','searchMinus','keyUp','keyDown','keyLeft','keyRight','keyPlus','keyMinus','keyAdd','keySave','keyLoad','tailPlus','tailMinus','mode','enter','escape','stitch','manualZ','panelReset','highReset','areaLight','loadClamp','grossDrag','rotateDrag','toolLifter','focusLeft','focusRight','zoomLeft','zoomRight','ocularLeft','ocularRight']:
     assert page.evaluate("control=>wedgeControlPoint(control)===null",control),'Rear ray selected a cabinet-occluded physical control: '+control
  # The elevated diagonal rear view actually exposes the edge of the
  # front keypad. Do not block a genuine visible control merely because
  # the camera is behind the machine. Direct centered Back above remains
  # a strict all-controls occlusion regression.
  show_view(page,'rearOblique')
  visible=page.evaluate("wedgeControlPoint('searchPlus')");assert visible,'Rear-oblique exposed physical Search+ unexpectedly hidden'
  before=page.evaluate('wedgeAudit().panel.searchUm[0]');assert before==95
  physical_click(page,'searchPlus');assert page.evaluate('wedgeAudit().panel.searchUm[0]')==100
  page.screenshot(path=OUT/'rear-oblique.png')
  show_view(page,'controls');physical_click(page,'searchMinus')
  assert page.evaluate('wedgeAudit().panel.searchUm[0]')==before
  show_view(page,'threeQuarter')
  # Real source pad/ceramic external geometric macro while at actual held search.
  action(page,'aim-a','reset');action(page,'semi','search1');show_view(page,'contact')
  page.wait_for_function("wedgeAudit().scene.viewName==='contact'&&wedgeAudit().scene.contactFrame?.phase==='search1'&&Math.abs(wedgeAudit().scene.contactFrame.tipNDC[0])<.5&&Math.abs(wedgeAudit().scene.contactFrame.tipNDC[1])<.5")
  assert 'EXTERNAL GEOMETRIC CONTACT VIEW' in page.locator('#macro-view-note').inner_text()
  assert page.evaluate("wedgeAudit().revision===0&&!wedgeAudit().pending")
  page.screenshot(path=OUT/'contact-search.png');action(page,'cancel','reset');show_view(page,'threeQuarter')
  set_input(page,'apex',120);click(page,'trial');assert '-12.30' in page.locator('#result').inner_text()
  cycle(page);assert page.evaluate('wedgeAudit().revision===0&&wedgeAudit().accepted===0')
  set_input(page,'apex',160);click(page,'trial');assert '26.10' in page.locator('#result').inner_text()
  assert page.locator('#trial').inner_text()=='Check clearance'
  assert page.locator('#result').inner_text().startswith('Clearance passes · 26.10 µm minimum gap')
  assert 'not evaluated or executable' not in page.locator('#result').inner_text()
  show_view(page,'threeQuarter')
  pointer_bond(page,'aim-a','search1');assert page.evaluate('wedgeAudit().pending')
  show_view(page,'contact');page.wait_for_function("wedgeAudit().scene.contactFrame?.phase==='loop'&&Math.abs(wedgeAudit().scene.contactFrame.tipNDC[0])<.5")
  page.screenshot(path=OUT/'contact-loop.png')
  show_view(page,'controls');physical_click(page,'loopPlus')
  assert 'finish or cancel' in page.locator('#status').inner_text().lower()
  assert page.evaluate('wedgeAudit().apex===160&&wedgeAudit().pending')
  physical_click(page,'searchMinus')
  page.wait_for_function("wedgeAudit().panel.searchUm[1]===80&&wedgeAudit().pending&&wedgeAudit().scene.lcdRows[1].includes('80 UM')")
  show_view(page,'threeQuarter')
  pointer_bond(page,'aim-b','search2');assert page.evaluate('wedgeAudit().revision===1&&wedgeAudit().accepted===1')
  original=download(page,'export');session=download(page,'run-export')
  assert original['revision']==1 and len(original['connectivity']['edges'])==1
  assert original['connectivity']['measuredElectricalContinuity'] is False
  assert any('COLLISION' in e.get('assessment',{}).get('issues',[]) for e in session['events'])
  show_view(page,'work');page.screenshot(path=OUT/'tool.png')
  show_view(page,'contact');page.wait_for_function("wedgeAudit().scene.contactFrame?.phase==='reset'");page.screenshot(path=OUT/'contact-accepted.png')
  assert any(e['action']=='programKey' and e['ok'] and e['payload'].get('key')=='loop' and e['payload'].get('delta')==-1 for e in session['events'])
  assert any(e['action']=='programKey' and not e['ok'] and e['payload'].get('key')=='loop' for e in session['events'])
  assert any(e['action']=='programKey' and e['ok'] and e['payload'].get('key')=='search' for e in session['events'])
  assert original['programWitnesses'][0]['first']['powerHundredth']==1 and original['programWitnesses'][0]['second']['powerHundredth']==2
  assert original['programWitnesses'][0]['second']['searchUm']==80 and not original['programWitnesses'][0]['second']['calibrated']
  assert any(e['action']=='panelReset' and e['ok'] for e in session['events'])
  checks.append('Actual source cap/keypad appearance, honest unmodeled heater, optional practice panel, separate true front/three-quarter metric framing, actual external pad/ceramic macro at search/loop/parked accepted ribbon')
  checks.append('Actual independently latched unpowered/powered Tool Lifter with inferred protection travel, physical lever/head motion, reload and both-mode inhibition; High/Low reset remains separate')
  checks.append('Both actual focus knobs and source-documented visible lateral zoom grips use real angular rays; pivot lock, source-derived geometric objective view with true obstruction, durable optical state and restore')
  checks.append('Actual final-painted physical 20×4 LCD texture samples unambiguously correct plus and slash glyphs in B2/2 and SAVE slot +/- / ESC; dedicated readable camera screenshots retained')
  checks.append('All 18 photo-derived source-named D keypad controls with physical cursor/±, dedicated Search/Loop/Tail, modes and raw Tear. Actual SAVE slot2, readout, LOAD exact roundtrip, separate bank export/import preview without writes. Stitch+ENTER and ADD schedule only; extra execution refused; ESC removes.')
  checks.append('Actual source-mapped B1/B2 Search controls and Manual-mode guard; physical high/low reset motion, light and loading-clamp interlock, reset cancels pending without edge')
  checks.append('Actual supported gross 1:1 drag, captive-screw-blocked lateral route vs reachable forward 60mm, independently witnessed physical rotary collar, fine stage/mouse unchanged, unreachable fine aim refuses, recenter and actual rotation restore')
  checks.append('Centered direct rear occludes all 36 named physical controls; genuine exposed Search+ on elevated rear oblique remains operable and restores its prior value')
  checks.append('Physical model rocker, direct stage drag, two actual Multi Mouse holds; theme, blocked and passing ribbon; finite geometry exports')
  page.reload();ready(page)
  assert page.evaluate('wedgeAudit().revision===1&&wedgeAudit().accepted===1')
  assert download(page,'export')==original
  click(page,'load-example');assert 'remove the coupon' in page.locator('#status').inner_text().lower()
  click(page,'mount');ready(page)
  unmounted_station_raw=page.evaluate("localStorage.getItem('bts.instrument.08-02.session.v2')")
  unmounted_session=download(page,'run-export')
  assert not unmounted_session['setup']['mounted'] and unmounted_session['revision']==1
  click(page,'load-example');ready(page)
  assert page.evaluate('wedgeAudit().accepted===0')
  assert page.evaluate('wedgeAudit().programMemory.count===1&&wedgeAudit().programMemory.revision===1&&wedgeAudit().program.config.wires[0].channels[0].powerHundredth===1')
  assert page.locator('#archives option').count()==1
  assert download(page,'archive-export')['revision']==1
  checks.append('Reload retained exact assembly; mounted replacement refused; archived original run export restored')
  page.close()
  p2=watch(browser.new_page(viewport={'width':390,'height':830},has_touch=True,is_mobile=True,color_scheme='dark',accept_downloads=True),errs)
  p2.goto(URL);ready(p2)
  p2.locator('#import').set_input_files({'name':'run.json','mimeType':'application/json','buffer':json.dumps(session).encode()})
  p2.wait_for_function('wedgeAudit().revision===1')
  assert download(p2,'export')==original
  assert p2.evaluate('wedgeAudit().programMemory.count===0&&wedgeAudit().programMemory.revision===0')
  assert p2.evaluate('document.documentElement.scrollWidth===innerWidth')
  assert p2.evaluate("wedgeAudit().scene.viewFit.maximumNDC<.88&&!wedgeAudit().scene.boardVisible")
  p2.screenshot(path=OUT/'mobile-viewport.png');p2.screenshot(path=OUT/'mobile.png',full_page=True)
  show_view(p2,'front');p2.wait_for_function("wedgeAudit().scene.viewName==='front'&&wedgeAudit().scene.viewFit.maximumNDC<.88");mobile_tag=p2.evaluate('wedgeInventoryWitness()');assert mobile_tag['visibleSamples']==9 and mobile_tag['widthCSS']>=40 and mobile_tag['heightCSS']>=10,mobile_tag;print('Actual mobile inventory print:',json.dumps(mobile_tag),flush=True);p2.screenshot(path=OUT/'mobile-true-front.png')
  checks.append('Mobile 390px/dark imported portable workpiece with exact accepted assembly and no horizontal overflow; actual full metric model fits both three-quarter and true-front camera aspect')
  p2.close()
  # Separate actual desktop Manual Z pressure workflow. Mouse starts on
  # the named physical side control and moves along the machine-local
  # input plane. Neither a partial release nor lost capture may bond.
  pm=watch(browser.new_page(viewport={'width':1180,'height':900},accept_downloads=True),errs);pm.goto(URL);ready(pm)
  physical_click(pm,'power');click(pm,'mount');ready(pm)
  show_view(pm,'controls');physical_click(pm,'mode')
  partial=manual_press_start(pm,'aim-a','manualApproach1',.8);ready(pm,'manualApproach1')
  assert pm.evaluate('wedgeAudit().revision===0&&!wedgeAudit().pending')
  pm.locator('[data-view=side]').evaluate('(e)=>e.focus({preventScroll:true})');pm.keyboard.press('Enter')
  assert 'release the physical control before changing camera' in pm.locator('#status').inner_text().lower()
  pm.mouse.move(partial['x'],partial['y'])
  assert pm.evaluate("wedgeAudit().scene.viewName==='threeQuarter'&&wedgeAudit().scene.manualInput==='pointer'&&wedgeAudit().manualDemand===.8&&wedgeAudit().revision===0&&!wedgeAudit().pending")
  pm.mouse.up();ready(pm,'reset');assert pm.evaluate('wedgeAudit().revision===0&&!wedgeAudit().pending')
  # A real viewport change must cancel a physically acquired ray before refit.
  manual_press_start(pm,'aim-a','manualApproach1',.8);ready(pm,'manualApproach1');before_resize=pm.evaluate('wedgeAudit().scene.resizeCancels+wedgeAudit().scene.rayGeometryCancels')
  pm.set_viewport_size({'width':1200,'height':900})
  pm.wait_for_function("n=>wedgeAudit().scene.resizeCancels+wedgeAudit().scene.rayGeometryCancels>n&&wedgeAudit().phase==='reset'&&wedgeAudit().scene.manualInput===null",arg=before_resize)
  assert pm.evaluate('wedgeAudit().revision===0&&!wedgeAudit().pending')
  pm.mouse.up();pm.set_viewport_size({'width':1180,'height':900});ready(pm,'reset')
  # Same dimensions, shifted true CSS canvas origin. A scroll is not a
  # valid continuation of an acquired physical pressure ray.
  partial=manual_press_start(pm,'aim-a','manualApproach1',.8);ready(pm,'manualApproach1')
  before_scroll=pm.evaluate("()=>({n:wedgeAudit().scene.rayGeometryCancels,top:document.querySelector('#scene canvas').getBoundingClientRect().top,left:document.querySelector('#scene canvas').getBoundingClientRect().left,scroll:window.scrollY})")
  shifted=pm.evaluate("()=>{window.scrollBy(0,window.scrollY>80?-80:80);return {top:document.querySelector('#scene canvas').getBoundingClientRect().top,left:document.querySelector('#scene canvas').getBoundingClientRect().left,scroll:window.scrollY}}")
  assert shifted['scroll']!=before_scroll['scroll'] and abs(shifted['top']-before_scroll['top'])>1,(before_scroll,shifted)
  pm.mouse.move(partial['x']+1,partial['y']+1)
  pm.wait_for_function("n=>wedgeAudit().scene.rayGeometryCancels>n&&wedgeAudit().phase==='reset'&&wedgeAudit().scene.manualInput===null",arg=before_scroll['n'])
  assert pm.evaluate('wedgeAudit().revision===0&&!wedgeAudit().pending')
  pm.mouse.up();ready(pm,'reset')
  set_input(pm,'apex',120)
  manual_press_finish(pm,'aim-a','manualApproach1','manualContact1','loop',0)
  manual_press_finish(pm,'aim-b','manualApproach2','reset','reset',0)
  assert 'rejected' in pm.locator('#status').inner_text().lower()
  set_input(pm,'apex',160)
  manual_press_finish(pm,'aim-a','manualApproach1','manualContact1','loop',0)
  held_target=manual_press_start(pm,'aim-b','manualApproach2',1);ready(pm,'manualContact2')
  assert pm.evaluate("wedgeAudit().revision===1&&wedgeAudit().scene.manualInput==='pointer'&&Math.abs(wedgeAudit().scene.tipLiftM)<=.000003&&wedgeAudit().scene.render.finalPainted")
  pm.screenshot(path=OUT/'manual-touchdown.png')
  # Genuine keyboard UI camera selection while the same physical pointer
  # remains captured at the actual accepted touchdown. Never create a fake pose.
  pm.locator('[data-view=contact]').evaluate('(e)=>e.focus({preventScroll:true})');pm.keyboard.press('Enter')
  pm.wait_for_function("wedgeAudit().scene.contactFrame?.phase==='manualContact2'&&wedgeAudit().scene.manualInput==='pointer'&&wedgeAudit().scene.manualViewFrozen&&wedgeAudit().revision===1&&Math.abs(wedgeAudit().scene.tipLiftM)<=.000003")
  assert pm.evaluate("Math.abs(wedgeAudit().scene.contactFrame.tipNDC[0])<.5&&Math.abs(wedgeAudit().scene.contactFrame.tipNDC[1])<.5")
  pm.screenshot(path=OUT/'manual-touchdown-macro.png')
  pm.mouse.move(held_target['x']+12,held_target['y']-8,steps=3)
  assert pm.evaluate("wedgeAudit().scene.manualViewFrozen&&wedgeAudit().manualDemand===1&&wedgeAudit().phase==='manualContact2'&&wedgeAudit().revision===1")
  pm.mouse.up();ready(pm,'reset');accepted_manual=download(pm,'export')
  assert accepted_manual['revision']==1 and len(accepted_manual['connectivity']['edges'])==1
  assert accepted_manual['connectivity']['measuredElectricalContinuity'] is False
  # A physical capture loss while partially pressed cannot make another
  # contact or discard the accepted previous ribbon.
  pm.evaluate("""()=>{const c=document.querySelector('#scene canvas');window.manualPointer={id:null,down:false,lost:false};window.addEventListener('pointerdown',e=>{if(e.target===c){window.manualPointer.id=e.pointerId;window.manualPointer.down=e.isTrusted;}},{capture:true});c.addEventListener('lostpointercapture',e=>{window.manualPointer.lost=e.isTrusted;});}""")
  pt=manual_press_start(pm,'aim-a','manualApproach1',.8)
  pm.evaluate("""()=>{const c=document.querySelector('#scene canvas'),id=window.manualPointer.id;if(!window.manualPointer.down||!c.hasPointerCapture(id))throw Error('Missing trusted Manual Z capture');c.releasePointerCapture(id);}""")
  pm.mouse.move(pt['x']+1,pt['y']+1);pm.wait_for_function('window.manualPointer.lost')
  ready(pm,'reset');pm.mouse.up();assert download(pm,'export')==accepted_manual
  saved_manual=download(pm,'run-export')
  assert sum(e['action']=='manualContact' and e['revisionAfter']>e['revisionBefore'] for e in saved_manual['events'])==1
  pm.reload();ready(pm,'reset');assert download(pm,'export')==accepted_manual
  checks.append('Physical camera changes during captured Semi/fine/partial Manual input are refused, full actual CSS canvas origin or viewport refit cancels/parks active physical ray, and accepted held Manual contact macro cannot reinterpret pointer movement; actual side-button progressive drag: partial release no bond; 120µm rejected; deliberate 160µm first/second contacts at settled real rendered tip commit one edge before release; trusted capture loss preserves accepted, reload exact')
  pm.close()
  # Same loaded machine, two independently valid historical fixture poses.
  # Direct A->B interpolation is known to cross a real source captive screw.
  # Import/replace is a durable historical restore, never an operation.
  fixture_runs=json.loads((ROOT/'tests/fixtures/equipment-08-02-gross-restore-v2.json').read_text())
  pg=watch(browser.new_page(viewport={'width':1180,'height':900},accept_downloads=True),errs);pg.goto(URL);ready(pg)
  def import_pose(saved):
   pg.locator('#import').set_input_files({'name':'pose.json','mimeType':'application/json','buffer':json.dumps(saved).encode()})
   pg.wait_for_function('id=>wedgeAudit().sampleId===id',arg=saved['sampleId'])
   ready(pg,'reset')
  def watch_pose(target):
   pg.evaluate("""target=>{window.poseSamples=[];let n=0;function f(){const a=window.wedgeAudit?.();if(a?.sampleId===target)window.poseSamples.push({gross:a.scene.gross,stage:a.scene.stage,ready:a.scene.cyclePoseReady});if(window.poseSamples.length<10&&n++<600)requestAnimationFrame(f);}requestAnimationFrame(f);}""",target)
  import_pose(fixture_runs['A']);assert pg.evaluate('wedgeAudit().grossOffset.join()===\'50000,-30000\'')
  watch_pose('gross-restore-B');import_pose(fixture_runs['B'])
  pg.wait_for_function('window.poseSamples.length>=10')
  for pose in pg.evaluate('window.poseSamples'):
   assert abs(pose['gross'][0]-.010)<1e-7 and abs(pose['gross'][2]+.044)<1e-7,pose
   assert abs(pose['stage'][0]-.0012)<1e-7 and abs(pose['stage'][2]-.167)<1e-7 and pose['ready'],pose
  assert 'without an unrecorded motion' in pg.locator('#status').inner_text().lower()
  click(pg,'mount');ready(pg);watch_pose('gross-restore-A');import_pose(fixture_runs['A'])
  pg.wait_for_function('window.poseSamples.length>=10')
  for pose in pg.evaluate('window.poseSamples'):
   assert abs(pose['gross'][0]-.050)<1e-7 and abs(pose['gross'][2]-.030)<1e-7 and pose['ready'],pose
  checks.append('Same loaded rig imports verified divergent coarse/fine/yaw snapshots and restores exact parked poses atomically on each observed frame; no interpolated screw crossing')
  pg.close()
  # True WebGL context loss while the physical Semi Auto is captured.
  # The accepted link already in the source journal must survive, the new
  # tentative operation must park in durable state, and no restored context
  # may silently re-arm the old editor.
  lossctx=browser.new_context(viewport={'width':1180,'height':900},accept_downloads=True)
  pl=watch(lossctx.new_page(),errs);pl.goto(URL);ready(pl)
  # Two independent noncrossing source fixture pairs: the first link is
  # already accepted; the second would otherwise pass clearance.
  lossmap=json.loads((ROOT/'public/equipment-prototypes/08-02/current/example-pad-map.json').read_text())
  lossmap['sampleId']='context-loss-two-pair'
  lossmap['pads'] += [{'id':'PAD-C','netId':'SENSE-2','centerUm':[0,450,0],'sizeUm':[200,180]},{'id':'PAD-D','netId':'SENSE-2','centerUm':[500,450,0],'sizeUm':[200,180]}]
  pl.locator('#import').set_input_files({'name':'loss-sample.json','mimeType':'application/json','buffer':json.dumps(lossmap).encode()})
  pl.wait_for_function("wedgeAudit().sampleId==='context-loss-two-pair'");ready(pl,'reset')
  action(pl,'power','reset');action(pl,'mount','reset');cycle(pl)
  retained=download(pl,'export');assert retained['revision']==1
  pl.locator('#from').select_option('PAD-C');pl.locator('#to').select_option('PAD-D');ready(pl,'reset')
  action(pl,'trial','reset');assert pl.evaluate('wedgeAudit().result.ok')
  action(pl,'aim-a','reset');action(pl,'semi','search1');action(pl,'semi','loop')
  action(pl,'aim-b','loop');show_view(pl,'threeQuarter');pl.locator('#scene canvas').scroll_into_view_if_needed();ready(pl,'loop')
  hold=pl.evaluate("wedgeControlPoint('gesture')");assert hold
  pl.mouse.move(hold['x'],hold['y']);pl.mouse.down();ready(pl,'search2')
  pl.wait_for_function("wedgeAudit().scene.physicalInput==='semi'&&wedgeAudit().phase==='search2'&&wedgeAudit().pending")
  before_loss=pl.evaluate('wedgeAudit().scene.render.frames')
  pl.evaluate("""()=>{const canvas=document.querySelector('#scene canvas'),gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context');if(!ext)throw Error('Required actual WebGL lose-context extension unavailable');window.lossProof={lost:false,restored:false,actual:false,actualBeforeAttempt:false,beforeQueuedEvent:false,attempted:false,revisionImmediately:null};window.lossGL=gl;window.lossExt=ext;canvas.addEventListener('webglcontextlost',e=>{window.lossProof.lost=e.isTrusted;window.lossProof.actual=gl.isContextLost();},{once:true});canvas.addEventListener('webglcontextrestored',e=>{window.lossProof.restored=e.isTrusted;},{once:true});ext.loseContext();window.lossProof.actualBeforeAttempt=gl.isContextLost();window.lossProof.beforeQueuedEvent=!window.lossProof.lost;if(!window.lossProof.actualBeforeAttempt||!window.lossProof.beforeQueuedEvent)throw Error('Loss was not yet actual in the test task');document.querySelector('#semi').click();window.lossProof.attempted=true;window.lossProof.revisionImmediately=wedgeAudit().revision;window.lossProof.glyphUnavailableImmediately=wedgeLCDGlyph(0,0)===null;window.lossProof.inventoryUnavailableImmediately=!wedgeInventoryWitness().available;}""")
  pl.wait_for_function("window.lossProof.lost&&window.lossProof.actual&&window.lossProof.actualBeforeAttempt&&window.lossProof.beforeQueuedEvent&&window.lossProof.attempted&&window.lossProof.revisionImmediately===1&&window.lossProof.glyphUnavailableImmediately&&window.lossProof.inventoryUnavailableImmediately&&wedgeAudit().graphicsLost&&wedgeAudit().scene.render.graphicsLost&&!wedgeAudit().leaseOwner&&wedgeAudit().storageBlocked")
  pl.mouse.up()
  assert pl.evaluate("wedgeAudit().phase==='reset'&&wedgeAudit().revision===1&&!wedgeAudit().pending&&!wedgeAudit().scene.render.finalPainted")
  assert download(pl,'export')==retained
  raw_lost=pl.evaluate("localStorage.getItem('bts.instrument.08-02.session.v2')")
  assert json.loads(raw_lost)['setup']['phase']=='reset'
  frozen_frames=pl.evaluate('wedgeAudit().scene.render.frames')
  pl.evaluate('window.lossExt.restoreContext()');pl.wait_for_function('window.lossProof.restored&&!window.lossGL.isContextLost()',timeout=45000)
  click(pl,'semi')
  assert pl.evaluate("wedgeAudit().graphicsLost&&wedgeAudit().scene.render.graphicsLost&&!wedgeAudit().leaseOwner")
  assert pl.evaluate("wedgeLCDGlyph(0,0)===null&&!wedgeInventoryWitness().available")
  assert pl.evaluate('wedgeAudit().scene.render.frames')==frozen_frames
  assert pl.evaluate("localStorage.getItem('bts.instrument.08-02.session.v2')")==raw_lost
  successor=watch(lossctx.new_page(),errs);successor.goto(URL);ready(successor,'reset')
  assert successor.evaluate("wedgeAudit().leaseOwner&&!wedgeAudit().graphicsLost&&wedgeAudit().revision===1&&!wedgeAudit().pending")
  assert download(successor,'export')==retained
  print('Actual WebGL context-loss telemetry:',json.dumps({'beforeFrames':before_loss,'frozenFrames':frozen_frames,'actualLoss':pl.evaluate('window.lossProof'),'successorLease':successor.evaluate('wedgeAudit().leaseOwner')}),flush=True)
  checks.append('Actual trusted WEBGL_lose_context during valid second physical contact search plus attempted release in the same actual-loss JS task preserves the first accepted link, blocks a new edge, durably parks tentative state, releases lease; actual restoration remains sticky frozen and fresh editor acquires retained run')
  # Exercise each new read-only helper as the FIRST call after a real
  # synchronous WebGL loss, independently of the prior mutation preflight.
  # Even though their geometry/bitmap still exists in CPU memory, neither
  # may report a live source witness in this actual preevent window.
  def witness_first_loss(p,first):
   assert p.evaluate("wedgeAudit().scene.render.finalPainted&&wedgeAudit().leaseOwner&&Array.isArray(wedgeLCDGlyph(0,0))&&wedgeInventoryWitness().available")
   p.evaluate("""first=>{const c=document.querySelector('#scene canvas'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_lose_context');if(!ext)throw Error('Required actual WebGL loss extension unavailable');window.witnessLoss={first,event:false};c.addEventListener('webglcontextlost',e=>{window.witnessLoss.event=e.isTrusted;},{once:true});ext.loseContext();window.witnessLoss.actualBefore=gl.isContextLost()&&!window.witnessLoss.event;if(!window.witnessLoss.actualBefore)throw Error('Expected actual loss before queued event');if(first==='glyph'){window.witnessLoss.glyph=wedgeLCDGlyph(0,0)===null;window.witnessLoss.inventory=!wedgeInventoryWitness().available;}else{window.witnessLoss.inventory=!wedgeInventoryWitness().available;window.witnessLoss.glyph=wedgeLCDGlyph(0,0)===null;}window.witnessLoss.sticky=wedgeAudit().graphicsLost&&!wedgeAudit().leaseOwner&&wedgeAudit().revision===1;}""",first)
   p.wait_for_function("window.witnessLoss.event&&window.witnessLoss.actualBefore&&window.witnessLoss.glyph&&window.witnessLoss.inventory&&window.witnessLoss.sticky")
   assert p.evaluate("wedgeAudit().phase==='reset'&&!wedgeAudit().pending&&!wedgeAudit().scene.render.finalPainted")
   assert p.evaluate("localStorage.getItem('bts.instrument.08-02.session.v2')")==raw_lost
   assert download(p,'export')==retained
   return p.evaluate('window.witnessLoss')
  glyph_loss=witness_first_loss(successor,'glyph')
  successor2=watch(lossctx.new_page(),errs);successor2.goto(URL);ready(successor2,'reset')
  assert successor2.evaluate("wedgeAudit().leaseOwner&&wedgeAudit().revision===1")
  inventory_loss=witness_first_loss(successor2,'inventory')
  print('Actual preevent diagnostic loss:',json.dumps({'glyphFirst':glyph_loss,'inventoryFirst':inventory_loss}),flush=True)
  checks.append('Actual WebGL loss before queued trusted event, independently first invoking each LCD and inventory read-only witness, returns unavailable for both, freezes old editor and retains exact prior accepted assembly; genuine restored context remains sticky unavailable')
  lossctx.close()
  # Separate browser profile: interrupted first contact never becomes a link.
  ctx3=browser.new_context(viewport={'width':1180,'height':900},accept_downloads=True)
  p3=watch(ctx3.new_page(),errs)
  p3.add_init_script("window.testPageShowPersisted=null;window.addEventListener('pageshow',e=>{window.testPageShowPersisted=e.persisted;});")
  p3.goto(URL);ready(p3)
  click(p3,'power');click(p3,'mount');action(p3,'aim-a','reset');action(p3,'semi','search1');action(p3,'semi','loop')
  assert p3.evaluate('wedgeAudit().pending&&wedgeAudit().revision===0')
  p3.reload();ready(p3,'reset');assert p3.evaluate('!wedgeAudit().pending&&wedgeAudit().revision===0')
  # Trusted pointercapture loss after a real mouse press must cancel rather
  # than treating the subsequent physical mouse-up as a bonding release.
  p3.evaluate("""()=>{const c=document.querySelector('#scene canvas'); window.testPointer={captured:null,downTrusted:false,lost:false}; window.addEventListener('pointerdown',e=>{if(e.target===c){window.testPointer.captured=e.pointerId;window.testPointer.downTrusted=e.isTrusted;}},{capture:true}); c.addEventListener('lostpointercapture',e=>{window.testPointer.lost=e.isTrusted;});}""")
  pt=begin_physical_hold(p3)
  p3.evaluate("""()=>{const c=document.querySelector('#scene canvas'),id=window.testPointer.captured;if(!window.testPointer.downTrusted||!c.hasPointerCapture(id))throw Error('Trusted physical press did not capture pointer');c.releasePointerCapture(id);}""")
  p3.mouse.move(pt['x']+1,pt['y']+1);p3.wait_for_function('window.testPointer.lost')
  ready(p3,'reset');p3.mouse.up();assert p3.evaluate('wedgeAudit().revision===0&&!wedgeAudit().pending')
  # A second tab cannot take the station lease even before an actual write.
  p4=watch(ctx3.new_page(),errs);p4.goto(URL);ready(p4)
  assert p3.evaluate('wedgeAudit().leaseOwner') and not p4.evaluate('wedgeAudit().leaseOwner')
  assert 'another editor' in p4.locator('#status').inner_text().lower()
  original_locked=download(p4,'run-export');click(p4,'semi');assert download(p4,'run-export')==original_locked
  assert 'inspection and export only' in p4.locator('#status').inner_text().lower()
  # Actual focus transfer (not a synthetic event) while a physical search is
  # held. Explicitly verify the browser's trusted blur signal before checking.
  # Chromium Playwright emulates focus on every page by default. Disable
  # this for both pages; then use genuine native focus transfer in a
  # headful browser, recording native focus and trusted event separately.
  for tab in [p3,p4]:
   cdp=ctx3.new_cdp_session(tab);cdp.send('Emulation.setFocusEmulationEnabled',{'enabled':False})
  p3.bring_to_front();p3.locator('#apex').click();p3.wait_for_function('document.hasFocus()')
  p3.evaluate("()=>{window.testBlur=false;window.addEventListener('blur',e=>{window.testBlur=e.isTrusted;},{once:true});}")
  pt=begin_physical_hold(p3);p4.bring_to_front();p4.locator('#apex').click()
  p4.wait_for_function('document.hasFocus()')
  print('Native focus transfer telemetry:',json.dumps({'firstFocused':p3.evaluate('document.hasFocus()'),'firstTrustedBlur':p3.evaluate('window.testBlur'),'secondFocused':p4.evaluate('document.hasFocus()')}),flush=True)
  p3.wait_for_function('window.testBlur');p3.wait_for_function('!document.hasFocus()');ready(p3,'reset')
  p3.mouse.up();assert p3.evaluate('wedgeAudit().revision===0&&!wedgeAudit().pending')
  # Isolate a second actual native focus transfer with no canvas pointer
  # capture to lose: the accessible held-search action still must park when
  # the browser genuinely blurs. This avoids attributing the first abort
  # solely to a physical capture-loss event.
  p3.bring_to_front();p3.locator('#apex').click();p3.wait_for_function('document.hasFocus()')
  p3.evaluate("()=>{window.testBlur=false;window.addEventListener('blur',e=>{window.testBlur=e.isTrusted;},{once:true});}")
  action(p3,'aim-a','reset');action(p3,'semi','search1')
  p4.bring_to_front();p4.locator('#apex').click();p4.wait_for_function('document.hasFocus()')
  p3.wait_for_function('window.testBlur&&!document.hasFocus()');ready(p3,'reset')
  assert p3.evaluate('wedgeAudit().revision===0&&!wedgeAudit().pending')
  # Real navigation releases the lifetime lease. The previous page, if
  # restored from BFCache, remains frozen or acquires a fresh read-only lease.
  page_before=download(p3,'run-export');p3.goto('about:blank')
  p4.reload();ready(p4);assert p4.evaluate('wedgeAudit().leaseOwner')
  assert download(p4,'run-export')==page_before
  p3.go_back();ready(p3);assert not p3.evaluate('wedgeAudit().leaseOwner')
  p3.wait_for_function("typeof window.testPageShowPersisted==='boolean'")
  back_cached=p3.evaluate('window.testPageShowPersisted')
  a=download(p3,'run-export');click(p3,'semi');assert download(p3,'run-export')==a
  p4.close();p3.reload();ready(p3);assert p3.evaluate('wedgeAudit().leaseOwner')
  checks.append('Trusted physical pointer capture loss and native headful focus transfer (also held search without canvas capture) prevent tentative bond from committing')
  checks.append('Exclusive same-origin editor lease rejects other writer, preserves inspect/export, releases on page navigation and permits handoff; previous page cannot mutate; pageshow.persisted='+str(back_cached))
  checks.append('Mid-cycle reload raises head and cancels pending contact')
  ctx3.close()
  # API absence must fail closed without suppressing detailed model inspection
  # or the portable run export. A separate context does not share the lease.
  p5=watch(browser.new_page(viewport={'width':1080,'height':900},accept_downloads=True),errs)
  p5.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined,configurable:true})")
  p5.goto(URL);ready(p5)
  assert not p5.evaluate('wedgeAudit().leaseOwner')
  assert 'inspection and export only' in p5.locator('#status').inner_text().lower()
  old=download(p5,'run-export')
  click(p5,'power');assert download(p5,'run-export')==old
  assert p5.evaluate('wedgeAudit().revision===0&&wedgeAudit().storageBlocked')
  checks.append('Actual Chromium API-disabled context remains detailed-model inspection/export-only; cannot mutate')
  p5.close()
  # Actual unavailable browser storage is different from a retained corrupt
  # raw save, or an absent WebLock. Neither a storage getter exception nor
  # a real getItem exception may make the detailed neutral inspector fail
  # during initial paint, or invent an empty instrument bank.
  for reason,script in [('getter',"Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Getter denied','SecurityError');},configurable:true})"),('read',"Object.defineProperty(Storage.prototype,'getItem',{value(){throw new DOMException('Read denied','SecurityError');},configurable:true})")]:
   px=watch(browser.new_page(viewport={'width':1080,'height':900},accept_downloads=True),errs)
   px.add_init_script(script);px.goto(URL);ready(px,'reset')
   assert px.evaluate("wedgeAudit().storageBlocked&&!wedgeAudit().leaseOwner&&wedgeAudit().programMemoryUnavailable&&wedgeAudit().programMemory===null&&wedgeAudit().unsavedInspection&&!wedgeAudit().recoveryBlocked")
   assert 'unsaved neutral example inspection' in px.locator('#sample').inner_text().lower()
   px.locator('#program-access summary').click()
   assert 'memory unavailable' in px.locator('#program-memory-status').inner_text().lower()
   assert px.locator('#program-bank-export').is_disabled() and px.locator('#program-bank-preview').is_disabled()
   assert not px.locator('#raw-recovery-export').is_visible() and px.locator('#run-export').is_enabled()
   neutral=download(px,'run-export');assert neutral['revision']==0 and neutral['setup']['power'] is False
   click(px,'power');assert download(px,'run-export')==neutral
   ready(px,'reset') # refusal repaints its status; require the actual new frame
   assert px.evaluate("wedgeAudit().scene.render.finalPainted&&wedgeAudit().phase==='reset'&&wedgeAudit().revision===0")
   print('Storage unavailable detailed inspection:',reason,flush=True);px.close()
  checks.append('Actual Chromium throwing localStorage getter and getItem preserve detailed neutral inspection, unavailable bank/no fictitious slots, frozen controls and explicit portable unsaved example export')
  # Startup failure is distinct from actual context loss in a running
  # instrument. Source retrieval genuinely responds 503 in this controlled
  # browser route; no substitute or partial renderer may stand in for it.
  fc=browser.new_context(viewport={'width':1080,'height':900},accept_downloads=True)
  pf=watch(fc.new_page(),errs);requests=[]
  pf.add_init_script("localStorage.setItem('bts.instrument.08-02.session.v2',"+json.dumps(unmounted_station_raw)+");")
  # Hold the actual source fetch until the existing UI controls are wired.
  # Because this accepted specimen is UNSEATED, its handoff would normally
  # be legal after initialization. Delayed refusal is not the mount guard.
  pf.route('**/equipment-prototypes/08-02/',lambda route:requests.append(route))
  pf.goto(URL,wait_until='domcontentloaded')
  pf.wait_for_function("typeof document.getElementById('load-example').onclick==='function'&&!window.wedgeAudit")
  for _ in range(100):
   if requests:break
   pf.wait_for_timeout(50)
  assert len(requests)==1 and pf.locator('#scene canvas').count()==0
  click(pf,'load-example')
  assert 'wait for the checked detailed instrument model' in pf.locator('#status').inner_text().lower()
  pre_import=json.loads((ROOT/'public/equipment-prototypes/08-02/current/example-pad-map.json').read_text());pre_import['sampleId']='pre-ready-handoff-refused'
  pf.locator('#import').set_input_files({'name':'pre-ready-handoff.json','mimeType':'application/json','buffer':json.dumps(pre_import).encode()})
  pf.wait_for_function("document.getElementById('import').value===''")
  assert 'wait for the checked detailed instrument model' in pf.locator('#status').inner_text().lower()
  assert pf.evaluate("localStorage.getItem('bts.instrument.08-02.session.v2')")==unmounted_station_raw
  assert pf.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('bts.instrument.08-02.session.v2.archive.')).length===0")
  assert download(pf,'export')==original and download(pf,'run-export')==unmounted_session
  requests[0].fulfill(status=503,content_type='text/plain',body='controlled unavailable source')
  def startup_failed(p,match):
   p.wait_for_function("m=>!!window.wedgeAudit&&wedgeAudit().startupFailure?.includes(m)&&wedgeAudit().storageBlocked&&!wedgeAudit().leaseOwner&&wedgeAudit().scene===null",arg=match,timeout=45000)
   assert p.locator('#scene canvas').count()==0 and p.locator('#vr').is_disabled() and p.locator('[data-view=front]').is_disabled()
   assert not p.evaluate('wedgeAudit().graphicsLost') and p.evaluate('wedgeAudit().startupCleanup.length===0')
   assert p.evaluate("typeof window.wedgeInventoryWitness==='undefined'&&typeof window.wedgeLCDGlyph==='undefined'")
   assert 'machine view unavailable' in p.locator('#loading').inner_text().lower()
  startup_failed(pf,'Detailed original asset unavailable (503)')
  assert len(requests)==1 and pf.evaluate("localStorage.getItem('bts.instrument.08-02.session.v2')")==unmounted_station_raw
  assert pf.evaluate("wedgeAudit().revision===1&&wedgeAudit().programMemory.revision===1&&!wedgeAudit().unsavedInspection")
  assert download(pf,'export')==original and download(pf,'run-export')==unmounted_session
  click(pf,'power');assert pf.evaluate("localStorage.getItem('bts.instrument.08-02.session.v2')")==unmounted_station_raw
  pf.screenshot(path=OUT/'startup-source-failure.png')
  # The original failed page stays open. It does not own the lifetime lock.
  fresh=watch(fc.new_page(),errs);fresh.goto(URL);ready(fresh,'reset')
  assert fresh.evaluate("wedgeAudit().leaseOwner&&!wedgeAudit().startupFailure&&wedgeAudit().revision===1&&wedgeAudit().programMemory.revision===1")
  assert download(fresh,'export')==original
  action(fresh,'power','reset');assert fresh.evaluate("localStorage.getItem('bts.instrument.08-02.session.v2')")!=unmounted_station_raw
  assert pf.evaluate("wedgeAudit().storageBlocked&&!wedgeAudit().leaseOwner&&wedgeAudit().revision===1")
  print('Actual source-startup failure and successor:',json.dumps({'requests':[r.request.url for r in requests],'preReadyBytesRetained':True,'failedLease':pf.evaluate('wedgeAudit().leaseOwner'),'successorLease':fresh.evaluate('wedgeAudit().leaseOwner'),'retainedRevision':pf.evaluate('wedgeAudit().revision')}),flush=True)
  fc.close()
  # A late real browser dependency failure after renderer/rig/canvas were
  # actually created must dispose rather than strand that context. The
  # injected ResizeObserver constructor fails explicitly after capturing
  # the real canvas/context, not a synthetic contextlost event.
  late=browser.new_context(viewport={'width':1080,'height':900},accept_downloads=True)
  plf=watch(late.new_page(),errs)
  plf.add_init_script("""Object.defineProperty(window,'ResizeObserver',{configurable:true,value:class{constructor(){const canvas=document.querySelector('#scene canvas'),gl=canvas?.getContext('webgl2');window.startupResourceProof={canvas,gl,initiallyLive:!!gl&&!gl.isContextLost()};throw new DOMException('Controlled viewport observer unavailable','NotSupportedError');}}})""")
  plf.goto(URL);startup_failed(plf,'Controlled viewport observer unavailable')
  plf.wait_for_function('window.startupResourceProof?.initiallyLive&&window.startupResourceProof.gl.isContextLost()&&!window.startupResourceProof.canvas.isConnected')
  assert plf.evaluate("wedgeAudit().unsavedInspection&&wedgeAudit().revision===0&&localStorage.getItem('bts.instrument.08-02.session.v2')===null")
  assert 'unsaved neutral example' in plf.locator('#sample').inner_text().lower()
  unsaved=download(plf,'run-export');assert unsaved['revision']==0 and unsaved['setup']['power'] is False
  click(plf,'power');assert download(plf,'run-export')==unsaved
  plf.screenshot(path=OUT/'startup-late-failure.png')
  fresh=watch(late.new_page(),errs);fresh.goto(URL);ready(fresh,'reset');assert fresh.evaluate('wedgeAudit().leaseOwner')
  print('Actual late-startup disposal:',json.dumps(plf.evaluate("()=>({initiallyLive:startupResourceProof.initiallyLive,contextLost:startupResourceProof.gl.isContextLost(),canvasDetached:!startupResourceProof.canvas.isConnected,cleanup:wedgeAudit().startupCleanup,lease:wedgeAudit().leaseOwner})")),flush=True)
  late.close()
  # An incompatible raw stored specimen remains byte-exact, even when
  # detailed source initialization itself is also unavailable.
  rawfail=watch(browser.new_page(viewport={'width':1080,'height':900},accept_downloads=True),errs)
  rawbytes='malformed startup-only historical bytes\n'
  rawfail.add_init_script("localStorage.setItem('bts.instrument.08-02.session.v2',"+json.dumps(rawbytes)+");")
  rawfail.route('**/equipment-prototypes/08-02/',lambda route:route.fulfill(status=503,content_type='text/plain',body='controlled unavailable source'))
  rawfail.goto(URL);startup_failed(rawfail,'Detailed original asset unavailable (503)')
  assert rawfail.evaluate("wedgeAudit().recoveryBlocked&&wedgeAudit().sampleId===null&&wedgeAudit().programMemory===null")
  assert rawfail.locator('#run-export').is_disabled() and rawfail.locator('#raw-recovery-export').is_visible()
  with rawfail.expect_download() as recovered_raw:click(rawfail,'raw-recovery-export')
  assert Path(recovered_raw.value.path()).read_bytes()==rawbytes.encode('utf-8')
  assert rawfail.evaluate("localStorage.getItem('bts.instrument.08-02.session.v2')")==rawbytes
  rawfail.close()
  checks.append('Delayed real source fetch refuses pre-ready new specimen/import on an otherwise unseated accepted workpiece, then controlled HTTP503 preserves exact bytes, no archive and verified export, freezes and releases editor for live same-origin successor; late viewport initialization failure retires actual allocated WebGL context/canvas with explicit unsaved example export; malformed historical retained raw exact recovery remains available, distinct from running-context loss')
  # Fixture was produced by 3fa226f's prior v2 replay implementation.
  # It records a descent that new conservative physical verification must
  # refuse, but original durable custody must remain accessible byte-for-byte.
  oldpath=ROOT/'tests/fixtures/equipment-08-02-legacy-touch-v2.json'
  oldraw=oldpath.read_text()
  pr=watch(browser.new_page(viewport={'width':1080,'height':900},accept_downloads=True),errs)
  archive_key='bts.instrument.08-02.session.v2.archive.1700000000000.old-exact-touch.r0'
  broken_key='bts.instrument.08-02.session.v2.archive.1700000000001.opaque'
  badbytes='{historical damaged bytes\n'
  surrogate_key='bts.instrument.08-02.session.v2.archive.1700000000002.invalid-code-units'
  invalid_units='\ud800ab\udc00'
  pr.add_init_script("try{if(location.pathname.includes('/08-02/current/')){localStorage.setItem('bts.instrument.08-02.session.v2',"+json.dumps(oldraw)+");localStorage.setItem("+json.dumps(archive_key)+","+json.dumps(oldraw)+");localStorage.setItem("+json.dumps(broken_key)+","+json.dumps(badbytes)+");localStorage.setItem("+json.dumps(surrogate_key)+","+json.dumps(invalid_units)+");}}catch{}")
  pr.goto(URL);ready(pr)
  assert 'saved run blocked' in pr.locator('#sample').inner_text().lower()
  assert pr.evaluate('wedgeAudit().recoveryBlocked&&wedgeAudit().sampleId===null')
  assert pr.locator('#run-export').is_disabled() and pr.locator('#raw-recovery-export').is_visible()
  with pr.expect_download() as rawpacket:click(pr,'raw-recovery-export')
  assert Path(rawpacket.value.path()).read_bytes()==oldraw.encode('utf-8')
  click(pr,'power');assert pr.evaluate("localStorage.getItem('bts.instrument.08-02.session.v2')")==oldraw
  assert pr.locator('#archives option').count()==3
  for key,raw in [(archive_key,oldraw),(broken_key,badbytes)]:
   pr.locator('#archives').select_option(key)
   assert pr.locator('#archive-export').is_disabled() and pr.locator('#archive-raw-export').is_enabled()
   assert 'original bytes retained' in pr.locator('#archive-status').inner_text().lower()
   with pr.expect_download() as rawarchive:click(pr,'archive-raw-export')
   assert Path(rawarchive.value.path()).read_bytes()==raw.encode('utf-8')
   assert pr.evaluate('key=>localStorage.getItem(key)',key)==raw
  pr.locator('#archives').select_option(surrogate_key)
  assert pr.locator('#archive-export').is_disabled()
  with pr.expect_download() as utf16arc:click(pr,'archive-raw-export')
  assert utf16arc.value.suggested_filename.endswith('.utf16le.bin')
  assert Path(utf16arc.value.path()).read_bytes()==invalid_units.encode('utf-16-le',errors='surrogatepass')
  assert pr.evaluate("key=>Array.from({length:localStorage.getItem(key).length},(_,i)=>localStorage.getItem(key).charCodeAt(i))",surrogate_key)==[0xd800,0x61,0x62,0xdc00]
  assert 'utf-16le code units' in pr.locator('#status').inner_text().lower()
  checks.append('Historical incompatible and unreadable archives separately expose exact raw original; validated export refused; no bytes altered; malformed UTF-16 uses explicitly labeled lossless code-unit fallback')
  checks.append('Stricter old-motion replay refuses unsafe historical v2, no fake demo export; exact retained original raw envelope remains downloadable and untouched')
  assert not errs,errs
 except Exception:
  for i,p in enumerate([p for c in browser.contexts for p in c.pages]):
   try:p.screenshot(path=OUT/f'failure-{i}.png');(OUT/f'failure-{i}.txt').write_text(p.locator('body').inner_text()[:12000])
   except Exception:pass
  raise

 browser.close()
print(json.dumps({'scope':'Chromium WebGL software rendering and DOM access; no physical headset','checks':checks,'screenshots':[str(OUT/x) for x in ['front.png','three-quarter.png','practice-panel.png','64d-source-dry-comparison.png','64d-source-top.png','64d-source-landing.png','64d-source-oblique.png','64d-source-bottom.png','64d-source-connector.png','64d-source-drills.png','64d-source-dark.png','64d-source-mobile.png','64d-die-source-top.png','64d-die-source-oblique.png','64d-die-source-bottom.png','64d-die-source-site.png','64d-die-source-bond.png','64d-die-source-marks.png','64d-die-source-base-mark.png','64d-die-source-dark-mark.png','64d-die-source-mobile-mark.png','64d-die-source-mobile.png','manual-tool-lifter.png','lifter-protected-lcd.png','optics-left.png','optics-right.png','geometric-objective.png','geometric-objective-return.png','gross.png','gross-forward.png','rotary-fixture.png','controls.png','lcd.png','save-program-lcd.png','right-panel.png','manual-touchdown.png','manual-touchdown-macro.png','tool.png','contact-search.png','contact-loop.png','contact-accepted.png','mobile.png','mobile-viewport.png','mobile-true-front.png','dark.png','rear.png','rear-oblique.png','side.png','micro.png','startup-source-failure.png','startup-late-failure.png']]},indent=2))
