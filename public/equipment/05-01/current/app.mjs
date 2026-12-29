import * as T from 'three';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {engine,empty,STORE,MAX_RAW,LIMIT,HARD_LIMIT,reserve,terminal,SETTINGS} from './state.mjs';
import {loadPinnedSources,loadExample,store,acquire,download,downloadForensic,corruptStore,captureReplacement,validateReplacement} from './session.mjs';
import {loadRig,installMonitor,pose,applyPose,mixPose,scanPose,recoveryPoses,pickSource,VIEWS} from './rig.mjs';
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],canvas=$('canvas');
let e=null,s=null,journal=null,session=null,lease=null,repairSession=null,renderer=null,scene=null,camera=null,orbit=null,grid=null,rig=null,healthy=false,sourceOK=false,rawFallback=null,fatal='',epoch=0,labels=true,view='overview',raf=0,transition=null,frameCount=0,down=null,contextEvents=[],rawReadable=false,unknownSaved=false;
const ray=new T.Raycaster(),pointer=new T.Vector2();
function authority(message,fault=false){$('authority').textContent=message;$('authority').dataset.fault=String(fault)}
function notice(message,fault=false){$('action-status').textContent=message;$('action-status').dataset.fault=String(fault)}
function release(){if(lease){lease.release();lease=null;epoch++}}
function canWrite(){return !!(lease&&session&&healthy&&sourceOK&&!transition&&!fatal&&!session.lost())}
function canRepair(){return !!(lease&&repairSession&&healthy&&sourceOK&&!transition&&!fatal&&!repairSession.lost())}
function safeDeclare(s){return !!s&&s.hood&&!s.down&&!s.loaded&&!s.hold&&s.eventCount<LIMIT}
function auth(){return {allowed:canWrite(),lease,session,epoch,state:s}}
function setWriter(){const write=canWrite(),available=!!(s&&write&&!s.hold),ordinary=available&&s.eventCount<LIMIT,replace=write&&terminal(s),declare=write&&safeDeclare(s);
 $('writer').textContent=canRepair()?'REPAIR ONLY':write?'EXCLUSIVE WRITER':transition?'MOVEMENT':'INSPECTION ONLY';
 $('export').disabled=journal===null&&(!rawReadable||rawFallback===null);$('export').textContent=journal===null&&rawReadable&&rawFallback!==null?'Export retained raw · UTF-16LE':'Export exact journal';$('import').disabled=!replace;$('import-label').classList.toggle('disabled',!replace);$('reset-journal').disabled=!replace;
 $('repair-journal').hidden=!canRepair();$('repair-journal').disabled=!canRepair();
 for(const b of all('[data-write],[data-setting]'))b.disabled=!ordinary;
 $('example').disabled=!declare;$('surface-file').disabled=!declare;$('surface-label').classList.toggle('disabled',!declare);$('row').disabled=!declare;
 $('export-result').disabled=$('export-csv').disabled=!s?.receipt;
 if(s){$('resume').hidden=$('recover').hidden=!s.hold;$('resume').disabled=!write||!s.hold||s.eventCount+1+reserve({...s,hold:false})>HARD_LIMIT;$('recover').disabled=!write||!s.hold;
  $('power').disabled=!available||(!ordinary&&!s.power);$('hood').disabled=!available||(!ordinary&&!((s.hood&&!s.loaded)||(!s.hood&&s.loaded)));
  $('tower').disabled=!available||(!ordinary&&!s.down);$('load').disabled=!available||(!ordinary&&!s.loaded);
  document.querySelector('[data-write=standard]').disabled=!declare;
  $('capacity').textContent=s.eventCount>=LIMIT?'Ordinary event limit. Safely raise, park, close, switch off, export and start fresh.':'Journal '+s.eventCount+' / '+LIMIT+' events · '+s.scanSamples+' virtual trace points used. Recovery reserve retained.';
 }
}
function fault(message,graphics=false){fatal=message;release();authority(message+' · Inspection only. Export any retained raw journal.',true);if(graphics){$('labels').replaceChildren();$('viewport-fault').hidden=false}setWriter()}
function storageFault(owner,message){if(owner?.readDenied?.()){session=null;repairSession=null;rawReadable=false;rawFallback=null;showUnknown();fault('Persistent storage unreadable; no journal export is available.')}else fault(message)}
const fmt=(x,n=6)=>x===null||x===undefined?'—':Number(x.toFixed(n)).toString();
function palette(){const st=getComputedStyle(document.documentElement);return {bg:st.getPropertyValue('--panel').trim(),ink:st.getPropertyValue('--ink').trim(),muted:st.getPropertyValue('--muted').trim(),line:st.getPropertyValue('--line').trim(),accent:st.getPropertyValue('--accent').trim(),shade:st.getPropertyValue('--shade').trim(),paper:st.getPropertyValue('--paper').trim()}}
function graph(c,state,compact=false){const g=c.getContext('2d'),w=c.width,h=c.height,k=w/960,p=palette(),receipt=state.receipt??state.priorReceipt,r=receipt?.original;
 g.fillStyle=p.bg;g.fillRect(0,0,w,h);g.fillStyle=p.ink;g.font='bold '+(compact?23:19)*k+'px BTSLabels,Arial';g.fillText(compact?'VIRTUAL PROFILE · NO HARDWARE':'VIRTUAL SURFACE PROFILE · HEIGHT (µm)',20*k,26*k);
 if(compact&&!state.power){g.fillStyle=p.muted;g.font=19*k+'px BTSLabels,Arial';g.fillText('Virtual indicator off',20*k,65*k);return}
 const segments=r?.sourceProfile.segments??state.sample.segments,trace=r?.runs??[];
 const x0=r?Math.min(...trace[0].trace.map(q=>q.x)):state.center-state.length/2,x1=r?Math.max(...trace[0].trace.map(q=>q.x)):state.center+state.length/2;
 const visible=segments.filter(q=>q[1]>=x0&&q[0]<=x1);let values=visible.flatMap(q=>[q[2],q[2]]);for(const run of trace)for(const q of run.trace)values.push(q.z,q.envelope);
 if(!values.length)values=[0,1];const lo=Math.min(...values),hi=Math.max(...values),pad=Math.max(.004,(hi-lo)*.12),y0=lo-pad,y1=hi+pad;
 const L=91*k,R=w-25*k,U=49*k,B=h-55*k,X=x=>L+(x-x0)/(x1-x0)*(R-L),Y=y=>B-(y-y0)/(y1-y0)*(B-U);
 g.strokeStyle=p.line;g.lineWidth=1*k;g.fillStyle=p.muted;g.font=14*k+'px BTSLabels,Arial';
 for(let i=0;i<=6;i++){const x=L+(R-L)*i/6;g.beginPath();g.moveTo(x,U);g.lineTo(x,B);g.stroke();if(i%2===0)g.fillText(fmt(x0+(x1-x0)*i/6,2),x-13*k,B+21*k)}
 for(let i=0;i<=4;i++){const y=U+(B-U)*i/4;g.beginPath();g.moveTo(L,y);g.lineTo(R,y);g.stroke();g.fillText(fmt(y1-(y1-y0)*i/4,3),6*k,y+5*k)}
 g.fillText('Sample X (µm)',L,h-12*k);g.textAlign='right';g.fillText(r?(state.receipt?'Current virtual scan':'Previous saved scan'):'Declared ideal surface only',R,h-12*k);g.textAlign='left';
 g.save();g.beginPath();g.rect(L,U,R-L,B-U);g.clip();
 if(r)for(const [a,b]of r.windowsUm){g.globalAlpha=.14;g.fillStyle=p.shade;g.fillRect(X(a),U,X(b)-X(a),B-U);g.globalAlpha=1}
 // Original sample-local surface, with no claim of physical topography.
 g.strokeStyle=p.muted;g.lineWidth=1.8*k;g.setLineDash([4*k,5*k]);g.beginPath();visible.forEach((q,i)=>{const a=Math.max(x0,q[0]),b=Math.min(x1,q[1]);if(!i)g.moveTo(X(a),Y(q[2]));else g.lineTo(X(a),Y(q[2]));g.lineTo(X(b),Y(q[2]))});g.stroke();g.setLineDash([]);
 if(r){for(const run of trace){g.strokeStyle=run.direction==='forward'?p.accent:p.ink;g.lineWidth=2.6*k;g.setLineDash(run.direction==='reverse'?[8*k,5*k]:[]);g.beginPath();run.trace.forEach((q,i)=>i?g.lineTo(X(q.x),Y(q.z)):g.moveTo(X(q.x),Y(q.z)));g.stroke()}}g.restore();g.setLineDash([]);
 if(r&&!compact){g.fillStyle=p.accent;g.fillText('Forward',L+10*k,U+16*k);g.fillStyle=p.ink;g.fillText('Reverse (dashed)',L+100*k,U+16*k);g.fillStyle=p.muted;g.fillText('Declared surface (dotted)',L+247*k,U+16*k)}
}
function showUnknown(){
 unknownSaved=true;s=null;journal=null;transition=null;
 if(rig)rig.root.visible=false;if(grid)grid.visible=false;
 $('labels').replaceChildren();$('viewport-fault').textContent='Saved custody unknown. No specimen, pose or scan state is displayed.';$('viewport-fault').hidden=false;
 update();requestDraw()
}
function installKnown(j){journal=j;s=e.replay(j);unknownSaved=false;rig.root.visible=true;if(grid)grid.visible=true;
 $('viewport-fault').hidden=true;$('viewport-fault').textContent='3D inspection unavailable; no operation can be committed.';applyPose(rig,pose(rig,s))}
function update(){if(!s){
 $('sequence').textContent='REV —';for(const k of ['power-status','hood-status','tower-status','custody-status'])$(k).textContent='Unknown';
 $('power').textContent='Virtual power control';$('hood').textContent='Draft hood control';$('tower').textContent='Stylus tower control';$('load').textContent='Load / park coupon';$('sample-id').textContent='Saved coupon unknown';$('sample-detail').textContent='No specimen identity or declared surface is available.';
 for(const x of all('[data-setting]')){if(x.type==='checkbox')x.checked=false;else if(x.tagName==='SELECT')x.selectedIndex=-1;else x.value=''}
 for(const k of ['scan-rev','mean-step','modeled-u','ref-u'])$(k).textContent='—';
 $('receipt-context').textContent='Saved scan state unavailable. No numerical graph or trace is displayed.';
 $('graph').getContext('2d').clearRect(0,0,$('graph').width,$('graph').height);$('graph').hidden=true;
 $('runs').replaceChildren();$('journal').replaceChildren();$('capacity').textContent='Saved journal state unknown.';
 $('resume').hidden=$('recover').hidden=true;setWriter();return
 }$('graph').hidden=false;
 $('sequence').textContent='REV '+String(s.eventCount).padStart(3,'0');$('power-status').textContent=s.power?'On · virtual':'Off';$('hood-status').textContent=s.hood?'Open':'Closed';$('tower-status').textContent=s.down?'Lowered':'Raised';$('custody-status').textContent=(s.loaded?'Seated':'Parked')+(s.hold?' · held':'');
 $('power').textContent=s.power?'Virtual power off':'Virtual power on';$('hood').textContent=s.hood?'Close draft hood':'Open draft hood';$('tower').textContent=s.down?'Raise stylus':'Lower stylus';$('load').textContent=s.loaded?'Park same coupon':'Load same coupon';
 $('sample-id').textContent=s.sample.sampleId+' · source revision '+s.sample.revision;$('sample-detail').textContent=s.sample.map?'Original simulated film map · row '+s.sample.map.row:s.sample.reference?'Ideal reference · '+s.sample.reference.heightUm+' ± '+s.sample.reference.expandedUm+' µm':'Declared ideal line · '+s.sample.segments.length+' segments';
 for(const x of all('[data-setting]')){const k=x.dataset.setting;if(x.type==='checkbox')x.checked=s[k];else x.value=s[k]}
 const rec=s.receipt??s.priorReceipt,r=rec?.original;
 $('scan-rev').textContent=r?'#'+r.scanRevision:'—';$('mean-step').textContent=fmt(r?.meanStepUm);$('modeled-u').textContent=fmt(r?.modeledExpandedUm);$('ref-u').textContent=r?.referenceExpandedUm!==null&&r?.referenceExpandedUm!==undefined?'± '+fmt(r.referenceExpandedUm):'—';
 $('receipt-context').textContent=r?(s.receipt?'Current virtual acquisition. ':'Previous saved acquisition, not current settings. ')+r.sampleId+' · source revision '+r.sampleRevision+' · virtual '+r.calibrationId+' · digitizing '+r.recipe.incrementNm+' nm. No real measurement or calibration.':'No saved acquisition; reference interval is separate from modeled repeatability.';
 const runs=$('runs');runs.replaceChildren();for(const q of r?.runs??[]){const tr=document.createElement('tr');for(const v of [q.direction,fmt(q.signedStepUm),fmt(q.slopeUmPerMm),q.counts.join(' / '),fmt(q.trace.at(-1).time,4)]){const td=document.createElement('td');td.textContent=v;tr.append(td)}runs.append(tr)}
 const tb=$('journal');tb.replaceChildren();for(const item of [...journal.events].reverse()){const tr=document.createElement('tr'),cmd=item.command,detail=cmd.type==='declare'?cmd.profile.sampleId+' · source revision '+cmd.profile.revision:cmd.type==='settings'?cmd.key+': '+cmd.value:'—';for(const v of [item.sequence,cmd.type,detail]){const td=document.createElement('td');td.textContent=v;tr.append(td)}tb.append(tr)}
 if(!journal.events.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=3;td.textContent='No committed event.';tr.append(td);tb.append(tr)}
 graph($('graph'),s);if(rig?.monitor){graph(rig.monitor.canvas,s,true);rig.monitor.tex.needsUpdate=true}setWriter();requestDraw()
}
function doCommand(cmd){if(!canWrite()){notice('Inspection only or motion active; no command committed.',true);return}
 try{const before=s,a=pose(rig,s);journal=session.append(cmd);epoch++;s=e.replay(journal);const b=pose(rig,s);
  if(cmd.type==='recover')transition={start:performance.now(),duration:2600,poses:recoveryPoses(rig,before,s)};
  else if(cmd.type==='scan')transition={start:performance.now(),duration:Math.min(2600,s.receipt.original.runs.length*1100),runs:s.receipt.original.runs};
  else if(['hood','tower','load'].includes(cmd.type))transition={start:performance.now(),duration:cmd.type==='load'?1150:cmd.type==='hood'?620:400,a,b};
  else applyPose(rig,b);
  notice('Committed '+cmd.type+' · event '+s.eventCount+(cmd.type==='scan'?' · simulated trace(s), no physical measurement.':'.'));update()
 }catch(ex){notice(ex.message,true);if(session?.lost())storageFault(session,'Storage authority lost.')}
}
function theme(){const p=palette();if(scene){const st=getComputedStyle(document.documentElement);scene.background=new T.Color(st.getPropertyValue('--bg3d').trim());grid?.material.color.set(st.getPropertyValue('--grid').trim())}if(s)update();requestDraw()}
function resize(){if(!renderer||!camera)return;const rect=canvas.getBoundingClientRect();if(rect.width<1||rect.height<1)return;renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(rect.width,rect.height,false);const ratio=rect.width/rect.height,h=VIEWS[view].span/Math.min(1,ratio*.95),w=h*ratio;camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();requestDraw()}
function setView(v){if(!VIEWS[v]||!camera)return;view=v;const x=VIEWS[v];camera.position.fromArray(x.p);orbit.target.fromArray(x.t);camera.zoom=1;camera.lookAt(orbit.target);orbit.update();resize();for(const b of all('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===v));requestDraw()}
function screen(p){const v=p.clone().project(camera),rect=canvas.getBoundingClientRect();return {x:(v.x+1)*rect.width/2,y:(1-v.y)*rect.height/2,z:v.z}}
const world=(n,y=0)=>n.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,y,0));
function tag(label,p,active=false){const v=screen(p),r=canvas.getBoundingClientRect();if(v.z<-1||v.z>1||v.x<35||v.x>r.width-35||v.y<53||v.y>r.height-6)return;const el=document.createElement('div');el.className='tag'+(active?' active':'');el.textContent=label;el.style.left=v.x+'px';el.style.top=(v.y-9)+'px';$('labels').append(el)}
function drawLabels(){$('labels').replaceChildren();if(!labels||!s||!rig||!healthy)return;
 tag('Hood handle',world(rig.node('hood_handle'),.018),s.hood);tag('Coupon · '+(s.loaded?'seated':'parked'),world(rig.coupon,.006),true);
 if(['stage','tower','cradle'].includes(view)||s.hood)tag('Stylus tower',world(rig.tower,.035),s.down);
 if(['overview','front','quarter','display'].includes(view)){tag('Virtual power',world(rig.node('status_lamp'),.013),s.power);tag('Acquire trace',world(rig.node('station_start'),.008));}
 if(['stage','tower'].includes(view))tag('Source stylus tip',world(rig.tip,.004),s.down)
}
function requestDraw(){if(renderer&&!raf)raf=requestAnimationFrame(draw)}
function draw(now){raf=0;if(!renderer||!rig||!healthy)return;
 try{if(transition){const t=Math.min(1,Math.max(0,(now-transition.start)/transition.duration));
   if(transition.poses){const p=transition.poses,u=Math.min(p.length-1,t*(p.length-1)),i=Math.min(p.length-2,Math.floor(u));mixPose(rig,p[i],p[i+1],u-i)}
   else if(transition.runs){const runs=transition.runs,u=Math.min(runs.length,t*runs.length),i=Math.min(runs.length-1,Math.floor(u));scanPose(rig,s,runs[i].trace,u-i)}
   else mixPose(rig,transition.a,transition.b,t);
   if(t===1){transition=null;applyPose(rig,pose(rig,s));setWriter()}else requestDraw()}
  renderer.render(scene,camera);frameCount++;drawLabels()
 }catch(ex){healthy=false;fault('Rendering fault: '+ex.message,true)}
}
function contextLost(ev){ev.preventDefault();contextEvents.push({type:'lost',trusted:ev.isTrusted});const wasWriter=!!lease;healthy=false;transition=null;
 if(wasWriter&&session&&s&&!s.hold&&!terminal(s))try{journal=session.append({type:'hold'});epoch++;s=e.replay(journal);update()}catch{notice('Could not persist recovery hold; prior readable raw retained when storage supports it.',true);if(session?.readDenied?.()){storageFault(session,'Storage authority lost.');return}}
 fault('WebGL context lost; authority released. Reopen to inspect committed custody.',true)
}
async function initGraphics(bytes){rig=await loadRig(T,bytes);rig.root.visible=false;scene=new T.Scene();scene.add(rig.root);camera=new T.OrthographicCamera(-1,1,1,-1,.005,30);renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.minZoom=.55;orbit.maxZoom=5;orbit.minPolarAngle=.02;orbit.maxPolarAngle=Math.PI*.92;orbit.addEventListener('change',requestDraw);
 scene.add(new T.HemisphereLight(0xfff2d8,0x66606a,2.35));for(const [color,intensity,pos]of [[0xfff3db,3.5,[2,3,3]],[0xc9dbec,2.2,[-2,3,-2]],[0xffe4ba,1,[1,.7,-1]]]){const light=new T.DirectionalLight(color,intensity);light.position.fromArray(pos);scene.add(light)}
 grid=new T.GridHelper(2,40,0x957c59,0x957c59);grid.position.y=-.003;grid.material.transparent=true;grid.material.opacity=.26;grid.visible=false;scene.add(grid);installMonitor(T,rig);new ResizeObserver(resize).observe($('viewport'));theme();setView('overview')}
for(const b of all('[data-view]'))b.addEventListener('click',ev=>{if(ev.isTrusted)setView(b.dataset.view)});
$('labels-toggle').addEventListener('click',ev=>{if(ev.isTrusted){labels=!labels;$('labels-toggle').textContent='Labels '+(labels?'on':'off');$('labels-toggle').setAttribute('aria-pressed',String(labels));requestDraw()}});
$('theme').addEventListener('click',ev=>{if(!ev.isTrusted)return;const h=document.documentElement,cur=h.dataset.theme??'system',next={system:'light',light:'dark',dark:'system'}[cur];if(next==='system')delete h.dataset.theme;else h.dataset.theme=next;$('theme').textContent='Theme: '+next[0].toUpperCase()+next.slice(1);theme()});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);
for(const b of all('[data-write]'))b.addEventListener('click',ev=>{if(ev.isTrusted)doCommand({type:b.dataset.write})});
for(const b of all('[data-setting]'))b.addEventListener('change',ev=>{if(!ev.isTrusted)return;const k=b.dataset.setting,v=b.type==='checkbox'?b.checked:k==='direction'?b.value:b.tagName==='SELECT'?Number(b.value):b.valueAsNumber;doCommand({type:'settings',key:k,value:v})});
async function declareWith(fetchRaw,example,row){try{const token=captureReplacement(auth,safeDeclare),raw=await fetchRaw(),profile=e.prepareSample(raw,row);validateReplacement(auth,token,safeDeclare);doCommand({type:'declare',profile,example})}catch(ex){notice('Surface declaration refused: '+ex.message,true);if(session?.lost())storageFault(session,'Storage authority lost.')}}
$('example').addEventListener('click',ev=>{if(ev.isTrusted)declareWith(()=>loadExample(),true,undefined)});
$('surface-file').addEventListener('change',ev=>{const f=ev.target.files[0];ev.target.value='';if(!ev.isTrusted||!f)return;const row=$('row').value===''?undefined:$('row').valueAsNumber;declareWith(async()=>{if(f.size>1000000)throw Error('Surface file exceeds 1 MB.');return JSON.parse(await f.text())},false,row)});
canvas.addEventListener('pointerdown',ev=>{if(ev.isTrusted&&ev.isPrimary&&ev.button===0)down={x:ev.clientX,y:ev.clientY,id:ev.pointerId}});
canvas.addEventListener('pointercancel',()=>down=null);
canvas.addEventListener('pointerup',ev=>{const a=down;down=null;if(!a||!ev.isTrusted||a.id!==ev.pointerId||Math.hypot(ev.clientX-a.x,ev.clientY-a.y)>6||!rig||!camera||!canWrite())return;const r=canvas.getBoundingClientRect();pointer.set((ev.clientX-r.left)/r.width*2-1,1-(ev.clientY-r.top)/r.height*2);ray.setFromCamera(pointer,camera);const hit=pickSource(ray,rig);if(hit?.action)doCommand({type:hit.action});else if(hit)notice('Source geometry inspection; no physical factory control modeled.')});
canvas.addEventListener('webglcontextlost',contextLost);canvas.addEventListener('webglcontextrestored',ev=>{contextEvents.push({type:'restored',trusted:ev.isTrusted});healthy=true;if(rig&&s&&!unknownSaved){$('viewport-fault').hidden=true;applyPose(rig,pose(rig,s))}requestDraw();authority(unknownSaved?(fatal||'Saved custody unknown.')+' · Reload to inspect; no operational scene displayed.':'Graphics restored · inspection only. Reload to reacquire session.',true);setWriter()});
$('reload').addEventListener('click',ev=>{if(ev.isTrusted)location.reload()});
$('export').addEventListener('click',ev=>{if(!ev.isTrusted)return;try{if(journal&&s){const raw=session?.raw()??e.serialize(journal);download(raw)}else if(rawReadable&&typeof rawFallback==='string')downloadForensic(rawFallback)}catch(ex){notice('Export unavailable: '+ex.message,true)}});
$('export-result').addEventListener('click',ev=>{if(ev.isTrusted&&s?.receipt)download(JSON.stringify(s.receipt.original),'05-01-virtual-trace-'+s.receipt.original.scanRevision+'.json')});
$('export-csv').addEventListener('click',ev=>{if(ev.isTrusted&&s?.receipt)download(e.csv(s.receipt.original),'05-01-virtual-trace-'+s.receipt.original.scanRevision+'.csv','text/csv')});
function applyImported(raw,token){const owner=validateReplacement(auth,token);const next=owner.replace(raw);epoch++;installKnown(next);update()}
$('import').addEventListener('change',async ev=>{const f=ev.target.files[0];ev.target.value='';if(!ev.isTrusted||!f)return;try{const token=captureReplacement(auth);if(f.size>MAX_RAW*4)throw Error('Journal file exceeds bounded import size.');const raw=await f.text(),q=e.replay(e.parse(raw));validateReplacement(auth,token);if(!confirm('Replace terminal journal with validated virtual custody: '+(q.loaded?'seated':'parked')+', hood '+(q.hood?'open':'closed')+(q.hold?', held.':'.')+' Export current first if needed.'))return;applyImported(raw,token);notice('Imported canonical source-pinned journal.')}catch(ex){notice('Import refused: '+ex.message,true);if(session?.lost())storageFault(session,'Storage authority lost.')}});
$('reset-journal').addEventListener('click',ev=>{if(!ev.isTrusted)return;try{const token=captureReplacement(auth);if(!confirm('Replace terminal record with new empty journal? Export first if needed.'))return;applyImported(e.serialize(empty()),token);notice('Started fresh terminal journal.')}catch(ex){notice('Reset refused: '+ex.message,true);if(session?.lost())storageFault(session,'Storage authority lost.')}});
$('repair-journal').addEventListener('click',ev=>{if(!ev.isTrusted||!canRepair())return;const token={lease,epoch,owner:repairSession,raw:repairSession.raw()};try{token.owner.current();if(!confirm('Replace unreadable journal with a new empty record? Export corrupt raw first.'))return;if(!canRepair()||lease!==token.lease||epoch!==token.epoch||repairSession!==token.owner||repairSession.raw()!==token.raw)throw Error('Repair authority changed.');session=token.owner.repair();repairSession=null;epoch++;installKnown(session.current());authority('Corrupt journal explicitly replaced · exclusive browser writer.');notice('Repair committed.');update()}catch(ex){notice('Repair refused: '+ex.message,true);if(token.owner.lost())storageFault(token.owner,'Repair storage authority lost.')}});
window.addEventListener('pagehide',()=>{if(lease&&transition&&s&&!s.hold&&!terminal(s))try{journal=session.append({type:'hold'});epoch++;s=e.replay(journal)}catch{}release()});
window.addEventListener('pageshow',ev=>{if(ev.persisted&&!lease){authority('Cached inspection; reload to reacquire session.',true);setWriter()}});
window.addEventListener('storage',ev=>{if(ev.key===STORE||ev.key===null){if(lease)fault('Journal changed from another context.');else authority('Another context changed the journal. Reload for current inspection.',true)}});
function auditTargets(){if(!rig||!camera||!s||unknownSaved)return {};const pts={hood:world(rig.node('hood_handle')),coupon:world(rig.coupon,.001),load:world(rig.node('sample_action'),.006),tower:world(rig.node('Drive and sensor head')),power:world(rig.node('status_lamp')),scan:world(rig.node('station_start'),.003)},rect=canvas.getBoundingClientRect(),out={};for(const [k,p]of Object.entries(pts)){const v=screen(p),q=new T.Raycaster();q.setFromCamera(new T.Vector2(v.x/rect.width*2-1,1-v.y/rect.height*2),camera);const hit=pickSource(q,rig);out[k]={x:v.x,y:v.y,hit:hit?.action??null,inside:v.x>=0&&v.x<=rect.width&&v.y>=0&&v.y<=rect.height}}return out}
Object.defineProperty(window,'bts0501Audit',{value:()=>Object.freeze({sourceOK,healthy,writer:canWrite(),repairOnly:canRepair(),epoch,frameCount,contextEvents:contextEvents.map(x=>({...x})),targets:auditTargets(),raw:rawReadable?(session?.raw()??rawFallback):null,state:s&&!unknownSaved?JSON.parse(JSON.stringify(s)):null,unknownSaved,source:rig&&s&&!unknownSaved?{sha:rig.hash,triangles:rig.triangles,nodes:rig.nodes.map(x=>x.name),couponObjects:rig.nodes.filter(x=>x.name==='coupon_anchor').length,body:rig.coupon.position.toArray(),stage:rig.stage.position.toArray(),tower:rig.tower.position.toArray(),hood:rig.hood.rotation.x,tip:world(rig.tip).toArray(),seat:rig.seat.toArray(),park:rig.park.toArray(),background:scene.background.getHexString(),screen:canvas.getBoundingClientRect().toJSON()}:null,transition:!!transition}),writable:false,configurable:false});
(async()=>{
 try{rawFallback=localStorage.getItem(STORE);rawReadable=true}catch{rawReadable=false;rawFallback=null;showUnknown();fault('Persistent storage unreadable; no journal export is available.')}
 try{const [bytes,solver]=await loadPinnedSources();e=engine(solver);await initGraphics(bytes);sourceOK=true;
  let corrupt=false;
  if(rawReadable){try{installKnown(rawFallback===null?empty():e.parse(rawFallback))}catch(ex){corrupt=true;showUnknown();authority('Persistent journal refused: '+ex.message+' · exact forensic code-unit export available.',true)}}
  else showUnknown();
  renderer.render(scene,camera);frameCount++;const gl=renderer.getContext();if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Graphics unavailable at startup.');healthy=true;
  if(!fatal&&rawReadable){lease=await acquire();if(lease)epoch++;if(fatal){release()}else if(lease){
    try{session=store(e,localStorage);installKnown(session.current());authority('Original model and solver verified · exclusive virtual writer.')}
    catch(ex){session=null;
     try{rawFallback=localStorage.getItem(STORE);rawReadable=true;repairSession=corruptStore(e,localStorage,rawFallback);showUnknown();authority('Unreadable journal retained exactly · exclusive repair only. Export its original UTF-16LE code units before explicit replacement.',true)}
     catch(err){rawReadable=false;rawFallback=null;showUnknown();fault('Persistent journal inaccessible: '+err.message)}
    }
   }else authority(corrupt?'Unreadable journal retained · inspection only; no exclusive repair lease.':'Read-only inspection · another writer owns journal or Web Locks unavailable.',corrupt);
  }
  update()
 }catch(ex){if(!s)showUnknown();fault('Startup refused: '+ex.message,true)}
})();
