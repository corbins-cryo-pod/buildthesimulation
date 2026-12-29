import {createExample} from './engine.mjs';
import {pad,projected,searchHeight,panelOf,isManualPhase,grossOffsetOf,feedError,FEED_TOL_DEG,opticsOf,toolLiftedOf} from './device.mjs';
import {fieldDiameterM,minFocusTick} from './accessories.mjs';
import {createSession,applyDurably,abortForStorage,STORAGE_KEY,snapshotSession,restoreSession,assemblyReceipt,createSessionStore,acquireEditorLease,SESSION_SCHEMA,adoptWorkingProgram} from './session.mjs';
import {assess64D} from './compatibility.mjs';
import {buildScene} from './scene.mjs';
import {encodeRawRecovery} from './raw-recovery.mjs';
import {programScreen} from './program-controls.mjs';
import {channelCount,simpleTwoContact} from './program.mjs';
import {directHandEvidenceURL} from './direct-manual-xr-qa.mjs';
const $=id=>document.getElementById(id);
const directHandQA=directHandEvidenceURL(globalThis.location?.href),directHandOwner={};
let directHandDispatch=false;
let storage;try{storage=localStorage;}catch{}
// Acquire the station's lifetime exclusive lease before reading its current
// saved sample. A second tab may inspect/export but cannot originate changes.
const lease=await acquireEditorLease(navigator.locks);
const journal=createSessionStore(storage,STORAGE_KEY,lease.held);
// No readable storage means no active instrument memory can be inspected or
// owned. Keep the neutral example and its explicit portable export available.
if(journal.programUnavailable&&!journal.recoveryBlocked)lease.release();
let session=journal.initial,s=session.device,g,notice=journal.notice||lease.notice||'Power on, then seat the example coupon.',ok=!journal.notice&&!lease.notice,optionKey='';
let storageBlocked=!!journal.notice||!lease.held(),graphicsLost=false,startupFailure=null,startupCleanup=[];
let persistence=journal.notice||lease.notice||'This editor holds the station lease; each operation is saved in this browser.';
const profile=$('profile');
const unsavedInspection=()=>!journal.recoveryBlocked&&(journal.programUnavailable||!!startupFailure&&!journal.hasSavedRun());
function rawFile(name,raw){
 const out=encodeRawRecovery(name,raw);
 const href=URL.createObjectURL(new Blob([out.bytes],{type:out.type}));
 const a=document.createElement('a');a.href=href;a.download=out.name;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
 return out;
}
function file(name,value){rawFile(name,JSON.stringify(value,null,2)+'\n');}
function paintProfile(){
 const c=profile.getContext('2d'),w=profile.width,h=profile.height;
 const colors=getComputedStyle(document.documentElement);const paper=colors.getPropertyValue('--scene-panel').trim()||'#232321',ink=colors.getPropertyValue('--scene-text').trim()||'#eee5d5';
 c.fillStyle=paper;c.fillRect(0,0,w,h);
 c.fillStyle=ink;c.textBaseline='middle';c.font='700 14px Twentieth Century, TeX Gyre Schola, Arial';
 if(!s.mounted){c.fillText('Seat a coupon to inspect its pad map.',20,h/2);return;}
 const ps=s.assembly.input.pads,blocks=s.assembly.input.keepouts;
 const q=s.result;
 if(q?.points?.length){
  const first=q.points[0],last=q.points.at(-1),span=Math.max(q.spanUm,1);
  const mode=Math.abs(last.xUm-first.xUm)>Math.abs(last.yUm-first.yUm)?0:1;
  const xval=mode?'yUm':'xUm',b0=first[xval],b1=last[xval];
  const mapX=u=>52+(w-80)*u,mapZ=v=>h-34-(h-59)*v/Math.max(200,s.apex, ...blocks.map(b=>b.topUm));
  c.strokeStyle='#7ca493';c.beginPath();c.moveTo(52,16);c.lineTo(52,h-34);c.lineTo(w-28,h-34);c.stroke();
  c.fillStyle=ink;c.fillText('HEIGHT / µm',72,16);c.fillText('TRACK / '+span.toFixed(0)+' µm',w-146,h-14);
  // Only cross-sections with true lateral overlap and a known analytical gap are drawn.
  c.fillStyle='#897b6a';
  for(const b of blocks){if(!q.checks.find(k=>k.id===b.id&&k.gapUm!=null))continue;
   const a=(b.minUm[mode]-b0)/(b1-b0),z=(b.maxUm[mode]-b0)/(b1-b0),lo=Math.max(0,Math.min(a,z)),hi=Math.min(1,Math.max(a,z));
   if(hi>lo)c.fillRect(mapX(lo),mapZ(b.topUm),mapX(hi)-mapX(lo),mapZ(0)-mapZ(b.topUm));
  }
  c.fillStyle=q.ok?'#91c6a3':'#e48d69';
  c.beginPath();q.points.forEach((p,i)=>c[i?'lineTo':'moveTo'](mapX((p[xval]-b0)/(b1-b0)),mapZ(p.upperZUm)));
  for(const p of [...q.points].reverse())c.lineTo(mapX((p[xval]-b0)/(b1-b0)),mapZ(p.lowerZUm));c.closePath();c.fill();return;
 }
 const proj=projected(s),half=Math.max(360,...ps.map(p=>Math.abs(p.centerUm[0]-s.ctr[0])+p.sizeUm[0]/2),...blocks.flatMap(o=>[Math.abs(o.minUm[0]-s.ctr[0]),Math.abs(o.maxUm[0]-s.ctr[0])]))+40;
 const halfY=Math.max(115,...ps.map(p=>Math.abs(p.centerUm[1]-s.ctr[1])+p.sizeUm[1]/2),...blocks.flatMap(o=>[Math.abs(o.minUm[1]-s.ctr[1]),Math.abs(o.maxUm[1]-s.ctr[1])]))+25;
 const scale=Math.min((w-42)/(2*half),(h-52)/(2*halfY)),X=x=>w/2+(x-s.ctr[0])*scale,Y=y=>h/2-(y-s.ctr[1])*scale;
 c.fillStyle=ink;c.fillText('OPTICAL PLAN · predicted touchdown',16,18);
 for(const p of ps){
  c.fillStyle='#bc9a57';c.fillRect(X(p.centerUm[0]-p.sizeUm[0]/2),Y(p.centerUm[1]+p.sizeUm[1]/2),p.sizeUm[0]*scale,p.sizeUm[1]*scale);
  c.fillStyle='#fff4d3';c.fillText(p.id,X(p.centerUm[0]+p.sizeUm[0]/2)-5,Y(p.centerUm[1]-p.sizeUm[1]/2)+12);
 }
 for(const b of blocks){c.fillStyle='#827f72';c.fillRect(X(b.minUm[0]),Y(b.maxUm[1]),(b.maxUm[0]-b.minUm[0])*scale,(b.maxUm[1]-b.minUm[1])*scale);}
 const a=(90-s.turnDeg)*Math.PI/180,fx=Math.cos(a),fy=-Math.sin(a);
 c.strokeStyle='#e7c47d';c.beginPath();c.moveTo(w-58,h-28);c.lineTo(w-58+23*fx,h-28+23*fy);c.stroke();
 c.fillStyle='#e7c47d';c.beginPath();c.arc(w-58+23*fx,h-28+23*fy,2.5,0,Math.PI*2);c.fill();c.fillText('Feed',w-110,h-27);
 c.strokeStyle='#e7f8cf';c.beginPath();const x=X(proj[0]),y=Y(proj[1]);c.arc(x,y,8,0,Math.PI*2);c.moveTo(x-13,y);c.lineTo(x+13,y);c.moveTo(x,y-13);c.lineTo(x,y+13);c.stroke();
}
function paint(){
 const I=s.assembly.input;
 const program=programScreen(s,panelOf(s)),c=program.cursor,config=program.config,field=c.field;
 const wire=c.screen==='channel'?config.wires[c.wire]:null,ch=wire?.channels[c.channel];
 const selectField=program.dialog==='save'||program.dialog==='load'?'slot':field;
 const labels={powerHundredth:'Power (raw ×0.01)',timeTenth:'Time (raw ×0.1)',forceTenth:'Force (raw ×0.1)',tearTenth:'Tear (raw ×0.1)',timeMode:'Time scale',tailMode:'Tail scale',slot:'Virtual memory slot'};
 $('program-position').textContent=(program.dialog?'Confirmation · '+program.dialog:c.screen==='channel'?'Wire '+(c.wire+1)+' · bond '+(c.channel+1)+' · '+labels[field]:'Standard · '+labels[field])+' · '+channelCount(config)+' of 6 channels';
 $('program-value-label').textContent=labels[selectField]||'Raw display value';
 const isMode=!program.dialog&&c.screen==='modes',isSlot=['save','load'].includes(program.dialog);
 $('program-mode-value').hidden=!isMode;$('program-raw-value').hidden=isMode;
 const val=isSlot?program.slot:isMode?config[field]:field==='tearTenth'?wire?.tearTenth:ch?.[field];
 if(isMode)$('program-mode-value').value=val??'';
 else{const box=$('program-raw-value');box.value=val??'';box.min=isSlot?1:0;box.max=isSlot?200:field==='powerHundredth'?999:99;}
 const memory=journal.programInfo(program.slot);
 $('program-memory-status').textContent=memory?memory.count+' / 200 slots · bank r'+memory.revision+' · slot '+program.slot+(memory.slotRevision===null?' empty':' contains saved r'+memory.slotRevision+(program.dialog==='save'?' (ENTER overwrites this slot)':'')):journal.recoveryBlocked?'Instrument memory recovery blocked; retained raw save only.':'Instrument program memory unavailable; browser storage cannot be read. No slot status or bank fabricated.';
 $('program-bank-export').disabled=journal.programUnavailable;$('program-bank-preview').disabled=journal.programUnavailable;
 $('power').setAttribute('aria-pressed',String(s.power));$('mount').setAttribute('aria-pressed',String(s.mounted));
 $('mount').textContent=s.mounted?'Remove coupon':'Seat coupon';
 $('sample').textContent=journal.recoveryBlocked?'Saved run blocked by current verification; original bytes retained. Neutral machine inspection only.':unsavedInspection()?(journal.programUnavailable?'Browser storage unavailable. ':'Detailed machine startup failed. ')+'Unsaved neutral example inspection only; portable example export available.':I.sampleId+' · assembly r'+s.assembly.revision+' · '+s.assembly.bonds.length+' accepted link(s)';
 $('phase').textContent={reset:'Reset · head raised',search1:'First search · '+searchHeight(s)+' µm above pad',loop:'First bond pending · move to second pad',search2:'Second search · '+searchHeight(s)+' µm above pad',manualApproach1:'Manual Z · first progressive descent',manualApproach2:'Manual Z · second progressive descent',manualContact1:'Manual Z · first contact held; back off to loop',manualContact2:'Manual Z · accepted second contact held; back off to reset'}[s.phase];
 if(toolLiftedOf(s))$('phase').textContent='Manual Tool Lifter · head protected';
 $('semi').textContent=toolLiftedOf(s)?'Lower Tool Lifter before bonding':panelOf(s).mode==='manual'?'Semi Auto disabled in MANUAL mode':s.phase.startsWith('search')?'Multi Mouse: release to bond':'Multi Mouse: hold for search';
 const manual=isManualPhase(s.phase);$('manual-controls').hidden=panelOf(s).mode!=='manual';
 $('manual-start').disabled=manual;$('manual-pressure').disabled=!manual;$('manual-pressure').value=Math.round((s.manualDemand??0)*100);
 $('manual-return').disabled=!manual;$('manual-pressure-value').textContent=Math.round((s.manualDemand??0)*100)+'%';
 $('status').textContent=notice;$('status').classList.toggle('error',!ok);
 $('persistence').textContent=persistence;
 $('run-count').textContent=session.events.length+' recorded control outcomes';
 const opt=opticsOf(s);$('tool-lifter').setAttribute('aria-pressed',String(toolLiftedOf(s)));$('tool-lifter').textContent=toolLiftedOf(s)?'Lower Tool Lifter':'Raise Tool Lifter';
 $('scope-lock').setAttribute('aria-pressed',String(!opt.pivotLocked));$('scope-lock').textContent=opt.pivotLocked?'Release optic pivot lock':'Lock optic pivot';
 $('optics-readout').textContent='Focus '+(opt.focusTick*.5).toFixed(1)+' mm · minimum '+(minFocusTick(opt.pitchDeg)*.5).toFixed(1)+' mm at current pitch · '+(fieldDiameterM(s)*1000).toFixed(2)+' mm reference field · pitch '+opt.pitchDeg+'° / yaw '+opt.yawDeg+'° · pivot '+(opt.pivotLocked?'locked':'released');
 $('export').disabled=journal.recoveryBlocked||s.assembly.bonds.length===0;
 $('run-export').disabled=journal.recoveryBlocked;$('raw-recovery-export').hidden=!journal.recoveryBlocked;
 $('apex').value=s.apex;$('turn').value=s.turnDeg;
 const coarse=grossOffsetOf(s);$('gross-readout').textContent='Gross holder · X '+(coarse[0]/1000).toFixed(1)+' mm / Y '+(coarse[1]/1000).toFixed(1)+' mm';
 const f=feedError(s);
 $('feed').textContent=Math.abs(f)<=FEED_TOL_DEG?'Feed alignment: ready':'Feed alignment: '+Math.abs(f).toFixed(0)+'° off; rotate the ordered pads.';
 
 const key=JSON.stringify(I.pads.map(p=>p.id));
 if(key!==optionKey){
   optionKey=key;
   for(const k of ['from','to'])$(k).replaceChildren(...I.pads.map(p=>new Option(p.id,p.id)));
 }
 $('from').value=s.ids[0];$('to').value=s.ids[1];
 const r=s.result,multi=!simpleTwoContact(config);
 $('trial').textContent=multi?'Check selected pair':'Check clearance';
 const unsupportedSchedule=' · Full multi-wire/stitch schedule not evaluated or executable.';
 $('result').textContent=(r?(multi?(r.ok?'Two-pad teaching comparator passes':'Two-pad teaching comparator blocked'):(r.ok?'Clearance passes':'Route blocked'))+
  (r.gapUm==null?' · no intersecting obstacle':(' · '+r.gapUm.toFixed(2)+' µm minimum gap'))+
  (r.ok?' · '+r.lengthUm.toFixed(2)+' µm route length':(' · '+r.issues[0]?.message)):s.assembly.bonds.length?'Latest accepted link preserved in the assembly.':'No trial or accepted link.')+
  (multi?unsupportedSchedule:'');
 paintProfile();g?.sync(s,$('phase').textContent);
}
function act(a){
 // Only the explicit evidence adapter drives this special hand session.
 // Existing actual aim-B after the first release and ordinary cancel stay
 // available. Queryless desktop/controller/other routes are unchanged.
 if(directHandQA&&g?.directHandActive()&&!directHandDispatch&&
    !(g.directHandSessionActive()&&(a.type==='cancel'||a.type==='aim'&&a.index===1&&s.phase==='loop')))return false;
 if(startupFailure){notice='Detailed machine startup failed. This page is read-only; export this retained snapshot or reload for a fresh instrument/editor.';ok=false;paint();return false;}
 // WebGL loss is observable synchronously before the native loss event or
 // next animation frame. Every non-cancellation mutation preflights the
 // actual context. The loss handler may still durably cancel its own hold.
 if(a.type!=='cancel'&&g&&!g.checkGraphicsAvailable())return false;
 if(storageBlocked||!lease.held()){notice=lease.notice||'This editor is frozen because its lease or browser storage is stale or unavailable. Export or reload.';ok=false;paint();return false;}
 if(!g){notice='Wait for the checked detailed instrument model before operating it.';ok=false;paint();return false;}
 if(g.sourceActive()){notice='Return to the instrument before operating it. This is the read-only source demonstration.';ok=false;paint();return false;}
 if(a.type==='unsupported'){notice=a.notice||'This physical control is identified but not yet modeled.';ok=false;paint();return false;}
 if(a.type==='rotate90')a={type:'rotate',value:(s.turnDeg+90)%360};
 if(a.type==='toggleHeight')a={type:'height',value:s.apex===120?160:120};
 const poseReady=a.type==='release'?g.motionReady(s):a.type==='manualContact'?g.manualContactReady(s):
  ['press','manualStart'].includes(a.type)?g.cyclePoseReady(s):(['aim','jog','grossJog','rotate','toolLifter','scopeLock'].includes(a.type)||a.type==='scopeSet'&&['pitchDeg','yawDeg'].includes(a.field))?g.headMotionReady(s):(['manualMove','searchDelta'].includes(a.type)||a.type==='programKey'&&a.key==='search')?g.stagePoseReady(s):undefined;
 if(a.type!=='cancel'&&!g.checkGraphicsAvailable())return false;
 const r=applyDurably(session,{...a,now:performance.now(),poseReady,...(['release','manualContact'].includes(a.type)?{recordProgram:true}:{}),...(a.type==='grossJog'?{grossPoseReady:g.grossPoseReady(s)}:{})},journal);
 session=r.session;s=session.device;notice=r.notice;ok=r.ok;if(r.persistence)persistence=r.persistence;
 storageBlocked=r.blocked;paint();return ok;
}
const B=(id,f)=>{$(id).onclick=f;};
for(const k of ['power','mount','cancel','trial'])B(k,()=>act({type:k}));
B('tool-lifter',()=>act({type:'toolLifter'}));B('scope-lock',()=>act({type:'scopeLock'}));
for(const b of document.querySelectorAll('[data-optics]'))b.onclick=()=>{const [field,delta]=b.dataset.optics.split(',');act({type:'scopeSet',field,value:opticsOf(s)[field]+Number(delta)});};
function checkSelectedArchive(){
 const e=$('archives'),id=e.value,available=!!id;
 $('archive-raw-export').disabled=!available;
 if(!available){$('archive-export').disabled=true;$('archive-status').textContent='No archived run.';return;}
 const checked=journal.archiveStatus(id);$('archive-export').disabled=!checked.valid;$('archive-status').textContent=checked.notice;
}
function refreshArchive(){const e=$('archives'),rows=journal.archives();
 e.replaceChildren(...rows.map((r,i)=>new Option(r.sampleId!==null&&r.revision!==null?r.sampleId+' · r'+r.revision:'Unidentified historical archive '+(i+1)+' · raw recovery',r.id)));
 checkSelectedArchive();
}
function replacementReady(){
 if(directHandQA&&g?.directHandActive())return false;
 if(startupFailure){notice='Detailed machine startup failed. Export this retained snapshot or reload before changing specimens.';ok=false;paint();return false;}
 if(!g){notice='Wait for the checked detailed instrument model before changing specimens.';ok=false;paint();return false;}
 if(!g.checkGraphicsAvailable())return false;
 if(g.sourceActive()){notice='Return to the instrument before changing specimens. Source demonstration is read-only.';ok=false;paint();return false;}
 if(storageBlocked||!lease.held()){notice=lease.notice||'Export or reload the frozen editor before changing samples.';ok=false;paint();return false;}
 return true;
}
function replace(next){
 // Recheck after asynchronous import parsing, as well as at acquisition.
 if(!replacementReady())return false;
 const r=journal.replace(session,next);notice=r.notice;ok=r.ok;
 if(r.ok){
  session=r.session??next;s=session.device;persistence='Saved in this browser.';
  // Successful durable replacement/restore changes the historical parked
  // configuration, not the current physical actuation path. Snap the same
  // rig before the next frame. A refused save never changes the old pose.
  try{g?.restoreParkedPose(s);notice+=' Verified parked pose restored without an unrecorded motion.';}
  catch(e){storageBlocked=true;ok=false;notice='New run saved, but the instrument view needs a reload: '+e.message;}
  refreshArchive();
 }
 paint();return r.ok&&ok;
}
B('load-example',()=>{if(replacementReady())replace(adoptWorkingProgram(session,createSession({...createExample(),sampleId:'package-fanout-'+Date.now().toString(36)})));});
for(const [i,k] of ['aim-a','aim-b'].entries())B(k,()=>act({type:'aim',index:i}));
B('semi',()=>act({type:s.phase.startsWith('search')?'release':'press'}));
B('manual-start',()=>g?.accessibleManualStart());
$('manual-pressure').oninput=e=>g?.accessibleManualMove(e.target.valueAsNumber/100);
B('manual-return',()=>g?.accessibleManualRelease());
for(const b of document.querySelectorAll('[data-jog]'))b.onclick=()=>act({type:'jog',step:b.dataset.jog.split(',').map(Number)});
B('rotate90',()=>act({type:'rotate90'}));
B('gross-home',()=>act({type:'grossJog',step:grossOffsetOf(s).map(v=>-v)}));
for(const b of document.querySelectorAll('[data-gross]'))b.onclick=()=>act({type:'grossJog',step:b.dataset.gross.split(',').map(Number)});
$('turn').onchange=e=>act({type:'rotate',value:e.target.valueAsNumber});
$('apex').onchange=e=>act({type:'height',value:e.target.valueAsNumber});
for(const k of ['from','to'])$(k).onchange=()=>act({type:'ids',from:$('from').value,to:$('to').value});
$('example-link').onclick=e=>{e.preventDefault();file('example-pad-map.json',createExample());};
$('import').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;
 if(!replacementReady()){e.target.value='';return;}
 try{if(f.size>6_000_000)throw Error('Workpiece JSON must be below 6 MB.');
  const q=JSON.parse(await f.text());if(q.schema===SESSION_SCHEMA)replace(restoreSession(q));else replace(adoptWorkingProgram(session,createSession(q)));}
 catch(e){notice='Pad map not loaded: '+e.message;ok=false;paint();}finally{e.target.value='';}
};
B('export',()=>file('08-02-wedge-assembly.json',assemblyReceipt(session)));
B('run-export',()=>{if(!journal.recoveryBlocked)file('08-02-workpiece-run.json',snapshotSession(session));});
for(const b of document.querySelectorAll('[data-program-key]'))b.onclick=()=>{const [key,delta]=b.dataset.programKey.split(',');act({type:'programKey',key,...(delta?{delta:Number(delta)}:{})});};
B('program-apply',()=>{const p=programScreen(s,panelOf(s)),mode=!p.dialog&&p.cursor.screen==='modes',box=mode?$('program-mode-value'):$('program-raw-value');
 const value=mode?box.value||null:box.value===''?null:box.valueAsNumber;act({type:'programKey',key:'setRaw',value});});
B('program-bank-export',()=>{try{file('08-02-instrument-program-bank.json',journal.programBank());}catch(e){notice=e.message;ok=false;paint();}});
$('program-bank-preview').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{
 if(f.size>2_000_000)throw Error('Program bank JSON must be below 2 MB.');
 const r=journal.programPreview(JSON.parse(await f.text())),counts={new:0,same:0,conflict:0};r.slots.forEach(x=>counts[x.status]++);
 $('program-preview-result').textContent='Preview only · '+counts.new+' new, '+counts.same+' identical, '+counts.conflict+' conflicting slot(s). No storage writes. Imported bank replacement/merge is not yet enabled.';
 }catch(e){$('program-preview-result').textContent='Bank preview refused: '+e.message;}finally{e.target.value='';}};
function reportRawEncoding(out){if(out.encoding!=='UTF-8'){notice='Original corrupt text preserved as '+out.encoding+' in '+out.name+'. It is not a validated JSON run.';ok=false;paint();}}
B('raw-recovery-export',()=>{const raw=journal.recoveryRaw();if(raw!==null)reportRawEncoding(rawFile('08-02-retained-original.json',raw));});
$('archives').onchange=checkSelectedArchive;
B('archive-export',()=>{try{file('08-02-archived-run.json',journal.archive($('archives').value));}catch(e){checkSelectedArchive();notice='Archive cannot be exported as a verified run. Use the explicitly labeled raw archive download.';ok=false;paint();}});
B('archive-raw-export',()=>{try{reportRawEncoding(rawFile('08-02-retained-archive-original.json',journal.archiveRaw($('archives').value)));}catch(e){notice=e.message;ok=false;paint();}});
refreshArchive();
for(let channel=1;channel<=64;channel++){for(const id of ['compat-channel','source-channel'])$(id).append(new Option('Channel '+channel,String(channel)));}
function assess(syncSource=true){const r=assess64D(Number($('compat-channel').value),$('compat-face').value);
 const b=r.boardNominal,n=b.nominalTrace,h=r.registrationHypothesis,w=r.roundWireComparator;
 $('compat-result').textContent='Die channel '+r.channel+' · author connector channel '+r.connectorPin+' · Intan acquisition channel '+r.amplifierZero+' (zero-based). Source die opening '+r.openingUm.map(x=>x.toFixed(3)).join(' × ')+' µm; teaching ribbon footprint '+r.footprintUm.join(' × ')+' µm. '+r.conclusion+' Dry registration only.';
 $('compat-board').textContent=b.landingId+' · source D17 copper landing '+b.copperSizeUm.join(' × ')+' µm (fully exposed); common mask opening '+b.maskOpening.sizeUm.join(' × ')+' µm. Gerber region '+n.sourceRegion+' reaches same-side connector row '+n.connectorRow+' and its nominal registered via drill. D11/D12 land coordinates match both faces, not the entire trace polygons. Manufacturer pin orientation and measured continuity remain unverified. The teaching ribbon cannot fit the intended D17 landing. The installed Foundry board mesh remains illustrative.';
 $('compat-round').textContent='*Inferred symmetric registration: '+h.planSpanUm.toFixed(3)+' µm planar span; actual mounted contact heights and delta-Z unknown.* *Assumed round-wire imprint '+w.assumedImprintUm.join(' × ')+' µm: centered transverse clearance '+w.centeredTransverseClearancePerSideUm.toFixed(2)+' µm per side, '+w.centeredClearanceAtFeedTolerancePerSideUm.toFixed(3)+' µm at ±'+w.feedToleranceDeg+'°.* Generic coupon alignment tolerances do not qualify this landing. OEM alternative '+w.oemAlternative.manufacturerPart+' has a source-listed physical tool width '+w.oemAlternative.sourceFootWidthUm+' µm, distinct from the assumed imprint. Round stock is not enabled; tool clearance, actual deformation and process validation remain unknown.';
 if(syncSource&&g?.sourceActive()){g.sourceSelect(r.channel,r.face);$('source-pick').textContent='Choose visible source geometry in the drawing. Former source-ray results are cleared.';paintSource();}}
$('compat-channel').onchange=assess;$('compat-face').onchange=assess;assess();
function paintSource(){
 const a=g?.audit().sourceInspection,active=!!a;
 $('source-tools').hidden=!active;$('source-view-note').hidden=!active;
 if(graphicsLost&&g?.sourceActive()){$('source-view-note').textContent='SOURCE DESIGN · Graphics context lost. Rendering is frozen; reload before further inspection.';$('source-view-note').hidden=false;}
 $('source-open').disabled=active||!!startupFailure||graphicsLost||!g;$('source-open-top').disabled=$('source-open').disabled;
 $('source-close').hidden=!active;
 const buttons=document.querySelectorAll('[data-source-view]'),design=a?.design??'pcb';
 for(const b of buttons)b.setAttribute('aria-pressed',String(active&&a.mode===b.dataset.sourceView));
 for(const b of document.querySelectorAll('[data-source-design]'))b.setAttribute('aria-pressed',String(active&&design===b.dataset.sourceDesign));
 for(const item of document.querySelectorAll('[data-source-part]'))item.hidden=item.dataset.sourcePart!==design;
 if(!active)return;
 $('source-channel').value=String(a.channel);$('source-face').value=a.face;
 $('source-top-mask').checked=a.topMask;$('source-bottom-mask').checked=a.bottomMask;$('source-drills').checked=a.drillOnly;$('source-die-mask').checked=a.dieMask??true;
 $('source-part-note').textContent=design==='die'?'Only the independently referenced source die is shown. No PCB, actual attachment or current specimen.':'Only the independent nominal PCB and its reticle plan guides are shown. No mounted die or current specimen.';
 const field=a.fit.fieldWidthMm.toFixed(3)+' × '+a.fit.fieldHeightMm.toFixed(3)+' mm geometric field. ';
 const reading=a.fit.sourceReadingProjection?' Author GDS lettering-reading projection (display reflection only).':'';
 $('source-view-note').textContent='SOURCE DESIGN · READ-ONLY · '+(design==='die'?'DIE · ':'')+a.mode.toUpperCase()+' · '+field+(design==='die'?'Native nominal 21 µm silicon die; source planes only, not actual mounted stack or this instrument’s specimen.'+reading:'Native metric board; not this instrument’s specimen, an actual seat, or a bonded assembly.');
 $('source-map').textContent=design==='die'?'Source-marked 64D short · Ch '+a.channel+' · '+a.face+' author connector '+a.pair.authorConnectorChannel+' · Intan '+a.pair.intanAcquisitionZero+' (zero-based). Site record '+a.dieSelection.siteOpeningRecordId+' · bond record '+a.dieSelection.bondOpeningRecordId+' · '+a.dieSelection.metalFragmentRecordIds.length+' source metal fragments. Actual stack/mount unknown.'
  :'Ch '+a.channel+' · '+a.face+' author connector map · '+a.pair.physicalLandingId+' · nominal plane span '+a.pair.planSpanUm.toFixed(3)+' µm. Viewed layer: '+a.fit.viewedLayer+'. Actual mount and delta-Z unknown.';
}
function sourcePick(p){
 if(!p){$('source-pick').textContent='No visible source metal or nominal PCB drill opening was selected on that ray.';paintSource();return;}
 if(p.channel!==null){$('compat-channel').value=String(p.channel);assess(false);}
 if(p.kind==='source-die-unassigned-metal')$('source-pick').textContent='Unassigned source marking · layer 1 record '+p.sourceRecordIds.join(', ')+' · no neural channel, no measured or fabricated connection.';
 else if(p.kind==='source-die-neural-metal-artwork')$('source-pick').textContent='Source die Ch '+p.channel+' · '+p.face+' author face map · '+(p.selectedOpening?'nominal '+p.selectedOpening+' opening record '+p.sourceOpeningRecordId:'source metal route (not a measured exposed conductor)')+' · source metal records '+p.sourceRecordIds.join(', ')+'. No actual contact or continuity.';
 else $('source-pick').textContent=p.kind==='source-dry-drill-opening'
  ?'Nominal drill opening '+p.sourceDrillId+' · '+p.diameterUm+' µm diameter · '+p.layer+' opening plane. Source void only; no plating or electrical evidence.'
  :p.selectedLayer+' · '+p.selectedSourceRole+' · '+(p.selectedSourceRegion?'region '+p.selectedSourceRegion:'flash '+p.selectedSourceFlashOrdinal)+' · '+(p.channel===null?'unassigned copper, net unknown':'source channel '+p.channel)+'. Not a bond or measured continuity.';
 paintSource();
}
function openSource(){
 if(!g){$('source-pick').textContent='Wait for the checked detailed instrument.';$('compat-source-status').textContent=$('source-pick').textContent;return;}
 const r=g.openSource(Number($('compat-channel').value),$('compat-face').value);$('source-pick').textContent=r.notice;$('compat-source-status').textContent=r.notice;paintSource();
 if(r.ok)$('scene').scrollIntoView({block:'start',behavior:'auto'});
}
function closeSource(){
 if(g?.closeSource()){$('source-pick').textContent='Returned to the instrument. No workpiece or program changes.';$('compat-source-status').textContent=$('source-pick').textContent;paintSource();}
}
B('source-open',openSource);B('source-open-top',openSource);B('source-close',closeSource);
 $('source-channel').onchange=e=>{$('compat-channel').value=e.target.value;assess();};
 $('source-face').onchange=e=>{$('compat-face').value=e.target.value;assess();};
function sourceLayerChanged(){$('source-pick').textContent='Choose visible source geometry in this view.';paintSource();}
for(const b of document.querySelectorAll('[data-source-design]'))b.onclick=()=>{const r=g?.sourceDesign(b.dataset.sourceDesign);if(r?.ok)sourceLayerChanged();else if(r?.notice)$('source-pick').textContent=r.notice;};
for(const b of document.querySelectorAll('[data-source-view]'))b.onclick=()=>{if(g?.sourceView(b.dataset.sourceView)){sourceLayerChanged();if(['marks','baseMarks'].includes(b.dataset.sourceView))$('source-pick').textContent='Source insulation-opening artwork hidden to inspect original marking polygons. No fabricated exposure is inferred.';}};
$('source-die-mask').onchange=e=>{if(g?.sourceDieMask(e.target.checked))sourceLayerChanged();};
for(const layer of ['top','bottom'])$('source-'+layer+'-mask').onchange=e=>{if(g?.sourceMask(layer,e.target.checked))sourceLayerChanged();};
$('source-drills').onchange=e=>{if(g?.sourceDrill(e.target.checked))sourceLayerChanged();};
paintSource();
window.addEventListener('storage',e=>{
 if((e.key===STORAGE_KEY||e.key===null)&&!journal.isCurrent()){
  storageBlocked=true;session=abortForStorage(session,performance.now());s=session.device;
  notice='Another browser tab changed this station. Head parked; export or reload before operating.';ok=false;persistence='Current editor frozen; other tab retains its save.';paint();
 }
});
// Browser pagehide includes real navigation and a move to BFCache. Park any
// tentative contact before voluntarily releasing the lease; an abrupt crash
// remains covered by replay recovery. A cached document may not write again
// until a fresh load acquires the lease against the latest durable snapshot.
function freezeAfterGraphicsLoss(){
 if(graphicsLost)return;
 graphicsLost=true;
 // A true WebGL context loss is not permission to commit or to keep a
 // hidden editor lease. Cancel tentative state before releasing ownership.
 // Only the durable/recovered journal pose is reported as parked: there
 // is no rendered tip witness while this graphics context is unavailable.
 if(s.phase!=='reset'){
  if(lease.held()&&!storageBlocked){
   const r=applyDurably(session,{type:'cancel',now:performance.now()},journal);
   session=r.session;s=session.device;
  }else{session=abortForStorage(session,performance.now());s=session.device;}
 }
 const durable=lease.held()&&!storageBlocked&&journal.isCurrent()&&s.phase==='reset';
 lease.release();storageBlocked=true;ok=false;
 notice=durable?'Graphics context lost. Tentative contact canceled; accepted links retained in the parked journal. Reload for a fresh graphics/editor session.':'Graphics context lost. Previous durable run retained; reload will conservatively recover any interrupted contact. No new accepted link.';
 persistence='Graphics and input frozen; inspection/export of the retained workpiece remains available. No automatic re-arm.';
 paint();paintSource();
}
// A failed startup is not the loss of an already running machine. It
// never substitutes a simplified model, and must not strand the station
// lock while the owner inspects or downloads retained bytes.
const audit=()=>({leaseOwner:lease.held(),storageBlocked,graphicsLost,startupFailure,startupCleanup:[...startupCleanup],phase:s.phase,readyAt:Math.max(s.searchReadyAt,s.stageReadyAt,s.headReadyAt,s.manualReadyAt??0),now:performance.now(),revision:s.assembly.revision,apex:s.apex,offset:[...s.offset],grossOffset:[...grossOffsetOf(s)],turnDeg:s.turnDeg,manualDemand:s.manualDemand??0,optics:{...opticsOf(s)},toolLifted:toolLiftedOf(s),panel:{...panelOf(s),searchUm:[...panelOf(s).searchUm]},program:programScreen(s,panelOf(s)),programMemory:journal.programInfo(programScreen(s,panelOf(s)).slot),programMemoryUnavailable:journal.programUnavailable,unsavedInspection:unsavedInspection(),pending:!!s.assembly.pending,accepted:s.assembly.bonds.length,events:session.events.length,sampleId:journal.recoveryBlocked?null:s.assembly.input.sampleId,recoveryBlocked:journal.recoveryBlocked,feedErrorDeg:feedError(s),result:s.result,scene:g?.audit()??null});
function freezeAfterStartupFailure(error){
 if(startupFailure)return;
 startupFailure=error?.message??String(error);
 const failedScene=g;g=null;
 if(s.phase!=='reset'){
  if(lease.held()&&!storageBlocked){const r=applyDurably(session,{type:'cancel',now:performance.now()},journal);session=r.session;s=session.device;}
  else{session=abortForStorage(session,performance.now());s=session.device;}
 }
 lease.release();storageBlocked=true;ok=false;
 startupCleanup=[...(error?.startupCleanup??[])];
 if(error?.assetDisposal)startupCleanup.push({resource:'unvalidated source',message:error.assetDisposal});
 if(failedScene)try{startupCleanup.push(...(failedScene.dispose?.()??[]));}catch(e){startupCleanup.push({resource:'initialized scene',message:e.message});}
 let loading=$('loading');if(!loading){loading=document.createElement('p');loading.id='loading';$('scene').append(loading);}
 loading.textContent='Machine view unavailable: '+startupFailure;
 notice='Detailed machine startup failed. Editor lease released; no substitute instrument or new accepted link. '+(journal.recoveryBlocked?'Download the exact retained raw save.':journal.hasSavedRun()?'Retained workpiece inspection/export is available.':'Unsaved neutral example inspection and export are available.')+' Reload for a fresh instrument.';
 persistence='Input frozen after startup failure. This page no longer owns the instrument editor.';
 for(const b of document.querySelectorAll('[data-view]'))b.disabled=true;
 $('practice-panel').disabled=true;$('vr').disabled=true;$('vr').textContent='VR unavailable';
 for(const name of ['wedgeControlPoint','wedgeManualPressurePoint','wedgeFixturePoint','wedgeOpticalPoint','wedgeLCDGlyph','wedgeInventoryWitness','wedgeSourcePoint','wedgeDirectHandQA'])delete window[name];
 window.wedgeAudit=audit;paint();paintSource();
}
window.addEventListener('pagehide',()=>{
 if(lease.held()&&!storageBlocked&&s.phase!=='reset'){
  const r=applyDurably(session,{type:'cancel',now:performance.now()},journal);
  session=r.session;s=session.device;
 }else if(s.phase!=='reset'){session=abortForStorage(session,performance.now());s=session.device;}
 lease.release();storageBlocked=true;ok=false;
 notice='Editor lease released during navigation. Inspect/export this snapshot, or reload to edit the current station.';
 persistence='This page can no longer write the station journal.';paint();
});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&s.phase!=='reset')act({type:'cancel'});});
window.addEventListener('bts:themechange',paint);document.fonts?.ready.then(paint);
paint();
(async()=>{try{
 const directQA=directHandQA?{
  admission:()=>({owner:directHandOwner,lease,journal,run:session,editable:!startupFailure&&!graphicsLost&&!storageBlocked}),
  dispatch:a=>{directHandDispatch=true;try{return act(a);}finally{directHandDispatch=false;}}
 }:null;
 g=await buildScene($('scene'),()=>s,act,profile,freezeAfterGraphicsLoss,sourcePick,paintSource,directQA);g.setProgramMemory(state=>journal.programInfo(programScreen(state,panelOf(state)).slot));$('loading').remove();paint();
 for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{if(g.sourceActive())closeSource();g.view(b.dataset.view);};
 B('practice-panel',()=>g.togglePractice());
 window.wedgeControlPoint=type=>g.controlPoint(type);
 window.wedgeInventoryWitness=()=>g.inventoryWitness();
 window.wedgeSourcePoint=(kind,id)=>g.sourcePoint(kind,id);paintSource();
 window.wedgeManualPressurePoint=(pt,demand)=>g.manualPressurePoint(pt,demand);
 window.wedgeFixturePoint=(pt,kind,value)=>g.fixturePoint(pt,kind,value);
 window.wedgeOpticalPoint=(pt,control,value)=>g.opticalPoint(pt,control,value);
 window.wedgeLCDGlyph=(row,column)=>g.lcdGlyph(row,column);
 window.wedgeAudit=audit;
 if(directHandQA)window.wedgeDirectHandQA=full=>g?.directHandAudit(full)??null;
 if(await navigator.xr?.isSessionSupported('immersive-vr').catch(()=>false)){
  $('vr').disabled=false;$('vr').textContent='Enter VR';
  B('vr',()=>g.enter().catch(e=>{notice=e.message;ok=false;paint();}));
 }
}catch(e){freezeAfterStartupFailure(e);}})();
