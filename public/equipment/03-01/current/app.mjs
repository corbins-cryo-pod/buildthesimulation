import * as T from 'three';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {engine,empty,STORE,MAX_RAW,LIMIT,HARD_LIMIT,reserve,terminal} from './state.mjs';
import {loadPinnedSources,store,acquire,download,downloadForensic,StorageReadDenied,corruptStore,captureReplacement,validateReplacement} from './session.mjs';
import {loadRig,pose,applyPose,applyTransition,nodeAction,VIEWS} from './rig.mjs';
import {makeExterior,firstVisibleHit,EXTERIOR_VIEWS} from './exterior.mjs';
const VIEWPOINTS=Object.freeze({...VIEWS,...EXTERIOR_VIEWS});
const $=x=>document.getElementById(x), all=x=>[...document.querySelectorAll(x)], canvas=$('canvas');
let e=null,session=null,journal=null,s=null,solver=null,rig=null,exterior=null,lease=null,renderer=null,scene=null,camera=null,orbit=null,grid=null,healthy=false,transition=null,raf=0,labels=true,view='overview',fatal='',down=null,sourceOK=false,rawFallback=null,rawReadable=false,storageDenied=false,unknownSaved=true,frameCount=0,contextEvents=[],epoch=0,repairSession=null;
const q=new T.Raycaster(), pointer=new T.Vector2();
function authority(message,fault=false){$('authority').textContent=message;$('authority').dataset.fault=String(fault)}
function notice(message,fault=false){$('action-status').textContent=message;$('action-status').dataset.fault=String(fault)}
function release(){if(lease){lease.release();lease=null;epoch++}}
function canWrite(){return !!(lease&&session&&s&&!unknownSaved&&healthy&&sourceOK&&!transition&&!fatal&&!session.lost())}
function canRepair(){return !!(lease&&repairSession&&unknownSaved&&rawReadable&&healthy&&sourceOK&&!transition&&!fatal&&!repairSession.lost())}
function replacementAuthority(){return {allowed:canWrite(),lease,session,epoch,state:s}}
function setWriter(){const write=canWrite(),available=!!(s&&write&&!s.hold), ordinary=available&&s.sequence<LIMIT,replace=write&&terminal(s);
 $('writer').textContent=canRepair()?'REPAIR ONLY':write?'EXCLUSIVE WRITER':transition?'MOVEMENT':'INSPECTION ONLY';
 const forensic=journal===null&&rawReadable&&typeof rawFallback==='string';
 $('export').disabled=journal===null&&!forensic;$('export').textContent=forensic?'Export retained raw · UTF-16LE':'Export exact journal';
 $('import').disabled=!replace;$('import-label').classList.toggle('disabled',!replace);$('reset-journal').disabled=!replace;
 $('repair-journal').hidden=!canRepair();$('repair-journal').disabled=!canRepair();
 for(const b of all('[data-exterior]'))b.disabled=!exterior||!healthy||!sourceOK||unknownSaved||!!transition;
 for(const b of all('[data-view], #labels-toggle'))b.disabled=!rig||!healthy||!sourceOK||unknownSaved;
 for(const b of all('[data-write], [data-pocket], [data-angle]'))b.disabled=!ordinary;
 $('sample').disabled=!ordinary||s?.custody!=='parked';$('diameter').disabled=$('sample').disabled;$('config').querySelector('button').disabled=$('sample').disabled;
 if(s){$('resume').hidden=!s.hold;$('resume').disabled=!write||!s.hold||s.sequence+1+reserve({...s,hold:false})>HARD_LIMIT;
   $('recover').hidden=!s.hold;$('recover').disabled=!write||!s.hold;
   $('cover').disabled=!available||(!ordinary&&s.cover!=='open');
   $('transfer').disabled=!available||(!ordinary&&s.custody!=='seated');
   for(const b of all('[data-pocket]'))b.disabled=!ordinary||s.cover!=='open'||s.custody!=='parked'||Number(b.dataset.pocket)===s.configuration.pocket;
   for(const b of all('[data-angle]'))b.disabled=!ordinary||Number(b.dataset.angle)===s.configuration.angleDeg;
   $('capacity').textContent=s.sequence>=LIMIT?'Ordinary journal limit reached. Only safe return, closure or paused recovery remains; export and start fresh from terminal custody.':'Journal '+s.sequence+' / '+LIMIT+' ordinary events. Additional bounded recovery reserve protects safe closure.';
 }
}
function fault(message,show3D=false){fatal=message;release();const exportable=journal!==null||(rawReadable&&typeof rawFallback==='string');
 authority(message+' · Inspection only. '+(exportable?'Export any recoverable journal.':'No journal export is available.'),true);
 if(show3D){$('labels').replaceChildren();$('viewport-fault').textContent=unknownSaved?'Saved custody unknown; no source or refined scene is displayed.':'3D inspection unavailable; no operation can be committed.';$('viewport-fault').hidden=false}setWriter()
}
function readStored(){if(storageDenied){rawFallback=null;rawReadable=false;return false}try{rawFallback=localStorage.getItem(STORE);rawReadable=true;return true}catch{storageDenied=true;rawFallback=null;rawReadable=false;return false}}
function storageFault(owner,message){
 // Never show a stale replay as the current saved custody after a storage
 // conflict, clear or denied read. A denied read must not expose cached raw.
 session=null;repairSession=null;epoch++;
 if(storageDenied||owner instanceof StorageReadDenied||owner?.readDenied?.()){storageDenied=true;rawFallback=null;rawReadable=false}
 else readStored();
 showUnknown();fault(rawReadable?message+' Saved custody unknown; reload to inspect.':'Persistent storage unreadable; saved custody unknown.',true)
}
function installKnown(j){
 journal=j;s=e.replay(j);unknownSaved=false;
 if(rig){rig.root.visible=true;if(grid)grid.visible=true;canvas.style.visibility='';applyPose(rig,pose(rig,s));if(exterior)setExterior(exterior.mode)}
 if(!fatal)$('viewport-fault').hidden=true;
 update()
}
function showUnknown(){
 s=null;journal=null;unknownSaved=true;transition=null;canvas.style.visibility='hidden';
 if(rig)rig.root.visible=false;if(grid)grid.visible=false;
 $('labels').replaceChildren();$('viewport-fault').textContent='Saved custody unknown; no source or refined scene is displayed.';$('viewport-fault').hidden=false;
 if($('action-status').dataset.fault!=='true')notice('Saved witness custody unknown; no operation is available.',true);
 update();requestDraw()
}
function mm(v,n=4){return Number(v).toFixed(n).replace(/\.?0+$/,'')+' mm'}
function chart(s){
 const a=s.configuration.angleDeg*Math.PI/180,shadow=90*Math.tan(a),left=100,right=440,y=175,top=85,edge=200;
 const rays=[-50,0,50,100,150,200].map(k=>{const sx=edge+k,ex=sx+shadow;if(ex>right+130)return '';return '<path d="M '+sx+' '+top+' L '+ex+' '+y+'" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#arrow)" opacity=".75"/>'}).join('');
 const analytic=.1*Math.tan(a);
 $('geometry').innerHTML='<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)"/></marker><clipPath id="diagramClip"><rect x="60" y="45" width="390" height="131"/></clipPath></defs>'+
 '<text x="12" y="20">GEOMETRIC SKETCH</text><text x="12" y="39">Angle '+s.configuration.angleDeg+'° from normal · edge 0.100 mm</text>'+
 '<g clip-path="url(#diagramClip)">'+rays+'</g><rect x="60" y="'+top+'" width="'+(edge-60)+'" height="'+(y-top)+'" fill="var(--shade)"/><path d="M 60 '+y+' H '+right+'" stroke="currentColor" stroke-width="2"/>'+
 '<path d="M '+edge+' '+top+' V '+y+'" stroke="currentColor" stroke-dasharray="4 4"/>'+
 '<path d="M '+edge+' '+(y+8)+' H '+(edge+shadow)+'" stroke="var(--accent)" stroke-width="5"/><text x="60" y="209">Generic opaque edge</text><text x="259" y="209">Shadow '+mm(analytic)+'</text>';
 const receipt=s.receipt??s.priorReceipt, r=receipt?.original,plot=$('chart');let markup='<text x="12" y="20">SYNTHETIC RELATIVE ILLUMINATION</text><path d="M 85 44 V 160 H 539" fill="none" stroke="currentColor"/><text x="66" y="59" text-anchor="end">1</text><text x="66" y="158" text-anchor="end">0</text>';
 if(r){const w=28, x0=85, vals=r.lightShadow.profile;
  for(let i=0;i<16;i++){const x=x0+i*w;const dark=vals[i].relativeIllumination===0;markup+='<rect x="'+(x+1)+'" y="47" width="26" height="108" fill="'+(dark?'var(--shade)':'var(--blank)')+'" stroke="var(--line)" stroke-width=".5"/><path d="M '+x+' '+(dark?154:49)+' H '+(x+w)+'" stroke="currentColor" stroke-width="2"/>'}
  const length=r.lightShadow.analyticalLengthMm,xx=x0+length/.025*w;
  markup+='<path d="M '+xx+' 42 V 164" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>';
 }else markup+='<text x="307" y="107" text-anchor="middle">No saved optical comparison.</text>';
 for(let i=0;i<=4;i++){const x=85+i*112;markup+='<path d="M '+x+' 160 V 166" stroke="currentColor"/><text x="'+x+'" y="183" text-anchor="middle">'+(i*.1).toFixed(1)+'</text>'}
 markup+='<text x="307" y="210" text-anchor="middle">Distance from edge (mm)</text>';plot.innerHTML=markup;
 $('obs-id').textContent=r?'#'+r.revision:'—';$('analytic').textContent=r?mm(r.lightShadow.analyticalLengthMm):'—';$('raster').textContent=r?mm(r.lightShadow.rasterLengthMm):'—';$('cells').textContent=r?r.lightShadow.shadowCells+' / 16':'—';
 $('plot-caption').textContent=r?(s.receipt?'Current observation. ':'Previous saved observation, not current settings. ')+'Dark = 0, light = 1; dashed line = analytic edge. Raster cells are 0.025 mm.':'No observation yet. Seat a fitting witness and read the separate optical card.';
 $('receipt-context').textContent=r?'Observation '+r.revision+' · '+r.sampleId+' · '+r.diameterMm+' mm · '+r.pocketId+' · '+r.referenceGeometry.angleFromNormalDeg+'° · original solver, virtual only. No tool operated; no measured or calibrated result.':'No measuring instrument, source current, deposit, material or thickness is modeled.';
}
function update(){if(!s||unknownSaved){
 $('sequence').textContent='REV —';$('cover-status').textContent=$('custody-status').textContent='Unknown';$('pocket-status').textContent=$('margin-status').textContent='—';
 $('sample').value=$('diameter').value='';$('sample').placeholder='Saved witness unknown';$('cover').textContent='Cover unavailable';$('transfer').textContent='Witness unavailable';
 for(const b of all('[data-pocket], [data-angle]'))b.setAttribute('aria-pressed','false');
 $('resume').hidden=$('recover').hidden=true;$('journal').replaceChildren();$('capacity').textContent='Saved journal state unknown.';
 for(const id of ['geometry','chart']){$(id).replaceChildren();$(id).setAttribute('hidden','');$(id).setAttribute('aria-hidden','true')}
 for(const id of ['obs-id','analytic','raster','cells'])$(id).textContent='—';
 $('plot-caption').textContent='Saved observation unavailable; no optical graph is displayed.';$('receipt-context').textContent='Saved witness and observation state unknown.';
 $('pose-tag').textContent='SAVED STATE UNKNOWN';$('exterior-caption').textContent='Both model views and saved custody diagnostics are unavailable.';
 setWriter();return
 }
 $('sample').placeholder='';for(const id of ['geometry','chart']){$(id).removeAttribute('hidden');$(id).removeAttribute('aria-hidden')}
 const c=s.configuration;$('sequence').textContent='REV '+String(s.sequence).padStart(3,'0');$('cover-status').textContent=s.cover==='open'?'Open':'Closed';$('custody-status').textContent=s.custody==='parked'?'Parked':'Seated'+(s.hold?' · held':'');$('pocket-status').textContent='P'+c.pocket;$('margin-status').textContent=mm(s.fit.clearanceMm,3);
 $('sample').value=c.sampleId;$('diameter').value=c.diameterMm;$('cover').textContent=s.cover==='open'?'Replace display cover':'Lift display cover';$('transfer').textContent=s.custody==='seated'?'Park same witness':'Seat same witness';
 for(const b of all('[data-pocket]'))b.setAttribute('aria-pressed',String(Number(b.dataset.pocket)===c.pocket));
 for(const b of all('[data-angle]'))b.setAttribute('aria-pressed',String(Number(b.dataset.angle)===c.angleDeg));
 const tb=$('journal');tb.replaceChildren();for(const r of [...journal.events].reverse()){const tr=document.createElement('tr'),{type,...payload}=r.command;
  for(const v of [r.sequence,type,Object.entries(payload).map(([k,v])=>k+': '+v).join(' · ')||'—']){const td=document.createElement('td');td.textContent=v;tr.append(td)}tb.append(tr)
 }if(!journal.events.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=3;td.textContent='No committed event.';tr.append(td);tb.append(tr)}
 chart(s);setWriter();requestDraw()
}
function doCommand(c){if(!canWrite()){notice('Inspection only or witness movement in progress; no command committed.',true);return}
 try{const before=s,prev=pose(rig,before);journal=session.append(c);epoch++;s=e.replay(journal);const next=pose(rig,s);
  if(c.type==='recover'){transition={start:performance.now(),duration:1250,a:prev,mid:{...prev,body:next.body,seated:false},b:next};}
  else if(['cover','transfer','configure'].includes(c.type)){transition={start:performance.now(),duration:c.type==='cover'?560:c.type==='transfer'?670:240,a:prev,b:next};}
  else applyPose(rig,next);
  notice('Committed '+c.type+' · sequence '+s.sequence+'.'+(c.type==='observe'?' Synthetic optical observation only.':''));update()
 }catch(error){notice(error.message,true);if(session?.lost())storageFault(session,'Session storage changed or readback failed.')}
}
function theme(){const style=getComputedStyle(document.documentElement);if(scene){scene.background=new T.Color(style.getPropertyValue('--bg3d').trim());grid?.material.color.set(style.getPropertyValue('--grid').trim());}requestDraw()}
function resize(){if(!renderer||!camera)return;const rect=canvas.getBoundingClientRect();if(rect.width<1||rect.height<1)return;
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(rect.width,rect.height,false);const ratio=rect.width/rect.height, span=VIEWPOINTS[view].span;
 // Matched orthographic poses share vertical metric span; portrait extends it to retain complete overview.
 const h=span/Math.min(1,ratio*1.12),w=h*ratio;camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();requestDraw()
}
function setView(v){if(!VIEWPOINTS[v]||!camera)return;view=v;$('viewport').dataset.view=v;const x=VIEWPOINTS[v];camera.position.fromArray(x.p);orbit.target.fromArray(x.t);camera.zoom=1;camera.lookAt(orbit.target);orbit.update();resize();for(const b of all('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===v));requestDraw()}
function setExterior(mode){
 if(!exterior)return;exterior.setMode(mode);
 for(const b of all('[data-exterior]'))b.setAttribute('aria-pressed',String(b.dataset.exterior===mode));
 if(unknownSaved){requestDraw();return}
 $('pose-tag').textContent=mode==='refined'?'REFINED EXTERIOR':'EXACT SOURCE';
 $('exterior-caption').textContent=mode==='refined'?'Photo-observed exterior motifs; authored dimensions, blank inactive panels. The same source witness and carrier remain.':'Exact original donor geometry and materials; teaching cradle and locator as previously authored.';
 requestDraw()
}
function screen(p){const w=p.clone().project(camera),rect=canvas.getBoundingClientRect();return {x:(w.x+1)*rect.width/2,y:(1-w.y)*rect.height/2,z:w.z}}
let labelRects=[];
function tag(label,p,active=false,node=null){const v=screen(p),rect=canvas.getBoundingClientRect();if(v.z<-1||v.z>1||v.x<12||v.x>rect.width-12||v.y<56||v.y>rect.height-8)return;
 if(node){q.setFromCamera(new T.Vector2(v.x/rect.width*2-1,1-v.y/rect.height*2),camera);const dist=q.ray.origin.distanceTo(p);const hit=firstVisibleHit(q,rig.root);if(hit&&hit.distance<dist-.018&&!nodeAction(hit.object,rig.root)?.includes(node))return;}
 const el=document.createElement('div');el.className='tag'+(active?' active':'');el.textContent=label;el.style.visibility='hidden';$('labels').append(el);
 const w=el.offsetWidth,h=el.offsetHeight;if(w>rect.width-12){el.remove();return}
 const x=Math.max(w/2+6,Math.min(rect.width-w/2-6,v.x));let y=v.y-9,place=null;
 for(let i=0;i<3;i++){const rr={left:x-w/2,right:x+w/2,top:y-h,bottom:y};if(rr.top>=54&&!labelRects.some(a=>rr.right+4>a.left&&rr.left-4<a.right&&rr.bottom+4>a.top&&rr.top-4<a.bottom)){place=rr;break}y-=h+6}
 if(!place){el.remove();return}
 labelRects.push(place);el.style.left=x+'px';el.style.top=y+'px';el.style.setProperty('--stem-x',(v.x-x)+'px');el.style.setProperty('--stem-height',(v.y-y)+'px');el.style.visibility='visible'}

function drawLabels(){const box=$('labels');box.replaceChildren();labelRects=[];if(!labels||!s||unknownSaved||!rig||!healthy)return;
 const p=(x,y,z)=>new T.Vector3(x,y,z),cover=rig.cover.position.clone().add(p(0,.207,0)),refined=exterior?.mode==='refined';
 if(['overview','front','rear','side','quarter'].includes(view)){
  tag('Display cover',cover,s.cover==='open','cover');
  if(view!=='rear'){tag('Witness · '+s.custody,rig.witness.position.clone().add(p(0,.007,0)),true,'transfer');tag('Optical card',rig.card.position.clone().add(p(0,.019,0)),false,'observe')}
  tag(refined?'Static rack · exterior only':'Static panels',p(-.44,1.45,.27));if(view!=='rear')tag('Bench enclosure',p(.33,.53,.37));return}
 else if(view==='rack'||view==='module'){
  if(refined){tag('IC4 class · inactive',p(-.443,1.410,.28));if(view==='rack'){tag('Sweep-control class · inactive',p(-.443,1.200,.28));tag('Blank power-unit housing',p(-.443,.825,.28));}}
  else tag('Original fixed panels',p(-.443,1.390,.27));
 }
 else if(view==='cabinet'){
  if(refined){tag('Static instrument bay',p(.065,.786,.40));tag('Opaque round port motif',p(.535,.680,.40));tag('Static latch',p(.716,.554,.41));}
  else tag('Original bench faces',p(.315,.67,.37));
 }
 else{tag('Cover',cover,s.cover==='open','cover');if(s.cover==='open'&&['carrier','top'].includes(view))for(let i=0;i<6;i++)tag('P'+(i+1),rig.pockets[i].position.clone().add(p(0,.015,0)),i+1===s.configuration.pocket,'pocket:'+(i+1));
  if(view==='chamber'&&refined)tag('Opaque viewing-boss motif',exterior.targets.boss.node.localToWorld(exterior.targets.boss.point.clone()),false,'cover');}
 if(!['rear','rack','module','cabinet'].includes(view)){tag('Witness · '+s.custody,rig.witness.position.clone().add(p(0,.007,0)),true,'transfer');tag('Optical card',rig.card.position.clone().add(p(0,.019,0)),false,'observe')}
}
function requestDraw(){if(renderer&&!raf)raf=requestAnimationFrame(draw)}
function draw(now){raf=0;if(!renderer||!rig||!healthy)return;
 try{if(transition){const t=Math.max(0,Math.min(1,(now-transition.start)/transition.duration));if(transition.mid){if(t<.56)applyTransition(rig,transition.a,transition.mid,t/.56);else applyTransition(rig,transition.mid,transition.b,(t-.56)/.44)}else applyTransition(rig,transition.a,transition.b,t);if(t===1){transition=null;setWriter()}else requestDraw()}renderer.render(scene,camera);frameCount++;drawLabels()}catch(ex){healthy=false;fault('Rendering fault: '+ex.message,true)}
}
function contextLost(event){event.preventDefault();contextEvents.push({type:'lost',trusted:event.isTrusted});const wasWriter=!!lease;healthy=false;transition=null;if(wasWriter&&session&&s&&!s.hold&&!(s.cover==='closed'&&s.custody==='parked'))try{journal=session.append({type:'hold'});epoch++;s=e.replay(journal);update()}catch(ex){notice('Could not persist recovery hold; prior readable raw retained when storage supports it.',true);if(session?.lost()){storageFault(session,'Storage authority lost during context interruption.');return}}
 fault('WebGL context lost; authority released. Reopen to inspect and resume committed custody.',true)}
function initGraphics(bytes){
 return loadRig(T,bytes).then(r=>{
  rig=r;exterior=makeExterior(T,rig);rig.root.visible=false;scene=new T.Scene();scene.add(rig.root);camera=new T.OrthographicCamera(-1,1,1,-1,.01,30);renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:false});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
  orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.minZoom=.65;orbit.maxZoom=4;orbit.minPolarAngle=.02;orbit.maxPolarAngle=Math.PI*.92;orbit.addEventListener('change',requestDraw);
  scene.add(new T.HemisphereLight(0xfff2d8,0x66606a,2.35));for(const [color,intensity,pos] of [[0xfff3db,3.5,[2,3,3]],[0xc9dbec,2.2,[-2,3,-2]],[0xffe4ba,1,[1,.7,-1]]]){const light=new T.DirectionalLight(color,intensity);light.position.fromArray(pos);scene.add(light)}
  grid=new T.GridHelper(4,40,0x957c59,0x957c59);grid.position.y=-.003;grid.material.transparent=true;grid.material.opacity=.26;grid.visible=false;scene.add(grid);
  new ResizeObserver(resize).observe($('viewport'));theme();setView('overview');setExterior('refined')
 })
}
for(const b of all('[data-view]'))b.addEventListener('click',event=>{if(event.isTrusted)setView(b.dataset.view)});
for(const b of all('[data-exterior]'))b.addEventListener('click',event=>{if(event.isTrusted&&healthy&&sourceOK&&!unknownSaved&&!transition)setExterior(b.dataset.exterior)});
$('labels-toggle').addEventListener('click',event=>{if(event.isTrusted){labels=!labels;$('labels-toggle').textContent='Labels '+(labels?'on':'off');$('labels-toggle').setAttribute('aria-pressed',String(labels));requestDraw()}});
$('theme').addEventListener('click',event=>{if(!event.isTrusted)return;const h=document.documentElement,cur=h.dataset.theme??'system',next={system:'light',light:'dark',dark:'system'}[cur];if(next==='system')delete h.dataset.theme;else h.dataset.theme=next;$('theme').textContent='Theme: '+next[0].toUpperCase()+next.slice(1);theme()});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);
for(const b of all('[data-write]:not([data-write=configure])'))b.addEventListener('click',event=>{if(event.isTrusted)doCommand({type:b.dataset.write})});
for(const b of all('[data-pocket]'))b.addEventListener('click',event=>{if(event.isTrusted)doCommand({type:'pocket',pocket:Number(b.dataset.pocket)})});
for(const b of all('[data-angle]'))b.addEventListener('click',event=>{if(event.isTrusted)doCommand({type:'angle',angleDeg:Number(b.dataset.angle)})});
$('config').addEventListener('submit',ev=>{ev.preventDefault();if(ev.isTrusted)doCommand({type:'configure',sampleId:$('sample').value,diameterMm:$('diameter').valueAsNumber})});
canvas.addEventListener('pointerdown',ev=>{if(ev.isTrusted&&ev.isPrimary&&ev.button===0)down={x:ev.clientX,y:ev.clientY,id:ev.pointerId}});
canvas.addEventListener('pointercancel',()=>down=null);
canvas.addEventListener('pointerup',ev=>{const a=down;down=null;if(!a||!ev.isTrusted||a.id!==ev.pointerId||Math.hypot(ev.clientX-a.x,ev.clientY-a.y)>6||!rig||!camera||!canWrite())return;const rect=canvas.getBoundingClientRect();pointer.set((ev.clientX-rect.left)/rect.width*2-1,1-(ev.clientY-rect.top)/rect.height*2);q.setFromCamera(pointer,camera);const hit=firstVisibleHit(q,rig.root);const act=hit&&nodeAction(hit.object,rig.root);if(act?.startsWith('pocket:'))doCommand({type:'pocket',pocket:Number(act.slice(-1))});else if(act)doCommand({type:act});else if(hit)notice('Static equipment geometry. No powered control is modeled.')});
canvas.addEventListener('webglcontextlost',contextLost);canvas.addEventListener('webglcontextrestored',event=>{contextEvents.push({type:'restored',trusted:event.isTrusted});healthy=true;
 if(unknownSaved){showUnknown();authority('Graphics restored · saved custody unknown. Reload to inspect.',true);setWriter();return}
 $('viewport-fault').hidden=true;if(rig&&s)applyPose(rig,pose(rig,s));requestDraw();authority('Graphics restored · inspection only. Reload to reacquire session.',true);setWriter()});
$('reload').addEventListener('click',event=>{if(event.isTrusted)location.reload()});
$('export').addEventListener('click',event=>{if(!event.isTrusted||!rawReadable||storageDenied)return;const owner=session??repairSession;try{
 // Recheck access and exact current raw even for read-only forensic exports.
 // A newly denied read cannot export an older cached known or corrupt string.
 if(owner)owner.current();else{
  let live;try{live=localStorage.getItem(STORE)}catch(error){throw new StorageReadDenied(error)}
  if(live!==rawFallback){storageFault(null,'Journal changed before export.');return}
 }
 if(unknownSaved||journal===null){if(typeof rawFallback==='string')downloadForensic(rawFallback);return}
 let raw=session?.raw()??rawFallback;if(raw===null)raw=e.serialize(journal);if(typeof raw==='string')download(raw)
 }catch(ex){notice('Export unavailable: '+ex.message,true);if(ex instanceof StorageReadDenied||owner?.lost())storageFault(ex instanceof StorageReadDenied?ex:owner,'Storage authority lost before export.')}});
function applyImported(raw,token){const owner=validateReplacement(replacementAuthority,token),next=owner.replace(raw);epoch++;installKnown(next)}
$('import').addEventListener('change',async event=>{const file=event.target.files[0];event.target.value='';if(!event.isTrusted||!file)return;
 try{const token=captureReplacement(replacementAuthority);if(file.size>MAX_RAW*4)throw Error('Journal file exceeds bounded import size.');const raw=await file.text(),candidate=e.replay(e.parse(raw));
  validateReplacement(replacementAuthority,token);if(!confirm('Replace the terminal browser journal with this validated import? Imported virtual custody: '+candidate.custody+', cover '+candidate.cover+(candidate.hold?', paused.':'.')+' Export the current journal first if needed.'))return;
  applyImported(raw,token);notice('Imported canonical source-pinned journal after terminal replacement.')}catch(ex){notice('Import refused: '+ex.message,true);if(session?.lost())storageFault(session,'Storage authority lost.')}
});
$('reset-journal').addEventListener('click',event=>{if(!event.isTrusted)return;
 try{const token=captureReplacement(replacementAuthority);if(!confirm('Start a new empty journal? This replaces the current terminal record. Export it first if needed.'))return;
  applyImported(e.serialize(empty()),token);notice('Started new terminal journal.')}catch(ex){notice('Reset refused: '+ex.message,true);if(session?.lost())storageFault(session,'Storage authority lost.')}
});
$('repair-journal').addEventListener('click',event=>{if(!event.isTrusted||!canRepair())return;
 const token={lease,epoch,owner:repairSession,raw:repairSession.raw()};
 try{token.owner.current();if(!confirm('Replace this unreadable journal with a new empty record? Export the original corrupt raw first if needed.'))return;
  if(!canRepair()||lease!==token.lease||epoch!==token.epoch||repairSession!==token.owner||repairSession.raw()!==token.raw)throw Error('Repair authority changed.');
  session=token.owner.repair();repairSession=null;epoch++;installKnown(session.current());authority('Corrupt journal explicitly replaced · exclusive browser writer.');notice('Repair committed after exact raw check.');update()
 }catch(ex){notice('Repair refused: '+ex.message,true);if(ex instanceof StorageReadDenied||session?.lost()||token.owner.lost())storageFault(ex instanceof StorageReadDenied?ex:session?.lost()?session:token.owner,'Repair storage authority lost.')}
});
window.addEventListener('pagehide',()=>{if(lease&&transition&&s&&!s.hold&&!(s.cover==='closed'&&s.custody==='parked'))try{journal=session.append({type:'hold'});epoch++;s=e.replay(journal)}catch{if(session?.lost())storageFault(session,'Storage authority lost during page release.')}release()});
window.addEventListener('pageshow',event=>{if(event.persisted&&!lease){authority('Restored cached inspection. Reload to reacquire session.',true);setWriter()}});
window.addEventListener('storage',ev=>{if(ev.key===STORE||ev.key===null)storageFault(null,'Journal changed or cleared from another context.')});
function auditTargets(){
 if(!rig||!camera||!s||unknownSaved)return {};
 const point=(n,x=0,y=0,z=0)=>n.position.clone().add(new T.Vector3(x,y,z));
 const pts={cover:point(rig.cover,0,.205,0),witness:point(rig.witness,0,.002,0),card:point(rig.card,0,.012,0),...Object.fromEntries(rig.pockets.map((p,i)=>['P'+(i+1),point(p,0,.003,0)]))};
 const rect=canvas.getBoundingClientRect(),result={};
 for(const [name,p]of Object.entries(pts)){const v=screen(p),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(v.x/rect.width*2-1,1-v.y/rect.height*2),camera);const hit=firstVisibleHit(ray,rig.root);result[name]={x:v.x,y:v.y,hit:hit?nodeAction(hit.object,rig.root):null,inside:v.x>=0&&v.x<=rect.width&&v.y>=0&&v.y<=rect.height}}return result;
}
function auditDetails(){
 if(!exterior||exterior.mode!=='refined'||!camera||!s||unknownSaved)return {};
 const rect=canvas.getBoundingClientRect(),out={};for(const [name,t] of Object.entries(exterior.targets)){
  const point=t.node.localToWorld(t.point.clone()),v=screen(point),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(v.x/rect.width*2-1,1-v.y/rect.height*2),camera);const hit=firstVisibleHit(ray,rig.root);
  out[name]={x:v.x,y:v.y,inside:v.x>=0&&v.x<=rect.width&&v.y>=0&&v.y<=rect.height,expectedAction:t.expectedAction,hit:hit?nodeAction(hit.object,rig.root):null,object:hit?.object.name??null,refined:!!hit?.object.userData.btsExterior};
 }return out
}
function auditView(){return camera&&s&&!unknownSaved?{view,position:camera.position.toArray(),target:orbit.target.toArray(),up:camera.up.toArray(),zoom:camera.zoom,
 left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom,projection:camera.projectionMatrix.toArray(),worldInverse:camera.matrixWorldInverse.toArray(),canvas:canvas.getBoundingClientRect().toJSON(),drawingBuffer:[canvas.width,canvas.height]}:null}
Object.defineProperty(window,'bts0301Audit',{value:()=>Object.freeze({sourceOK,healthy,writer:canWrite(),repairOnly:canRepair(),epoch,frameCount,contextEvents:contextEvents.map(x=>({...x})),targets:auditTargets(),detailTargets:auditDetails(),exterior:exterior&&s&&!unknownSaved?exterior.summary():null,inspection:auditView(),raw:rawReadable?(session?.raw()??rawFallback):null,unknownSaved,storageDenied,state:s&&!unknownSaved?JSON.parse(JSON.stringify(s)):null,source:rig&&s&&!unknownSaved?{sha:rig.hash,triangles:rig.triangles,originalNodes:rig.nodes.map(x=>x.name),witnessObjects:rig.nodes.filter(x=>x.name==='witness').length,body:rig.witness.position.toArray(),bodyScale:rig.witness.scale.toArray(),cover:rig.cover.position.toArray(),bounds:rig.bounds.min.toArray().concat(rig.bounds.max.toArray()),screen:canvas.getBoundingClientRect().toJSON(),camera:camera.position.toArray(),background:scene.background.getHexString()}:null,transition:!!transition}),writable:false,configurable:false});
(async()=>{
 if(!readStored()){showUnknown();fault('Persistent storage unreadable; saved custody unknown.',true)}
 try{const [model,exactSolver]=await loadPinnedSources();solver=exactSolver;e=engine(solver);
  await initGraphics(model);sourceOK=true;
  // Verify source bytes and renderer even for unknown custody. Show no
  // source/refined geometry, prior chart or pose until a saved replay is known.
  let initialCorrupt=false;
  if(rawReadable&&!fatal){try{installKnown(rawFallback===null?empty():e.parse(rawFallback))}catch(ex){initialCorrupt=true;showUnknown();authority('Persistent journal refused: '+ex.message+' · exact forensic code-unit export available.',true)}}
  else showUnknown();
  renderer.render(scene,camera);frameCount++;const gl=renderer.getContext();if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Context unavailable at startup.');healthy=true;
  if(!fatal&&rawReadable){lease=await acquire();if(lease)epoch++;if(fatal){release()}else if(lease){
    try{session=store(e,localStorage);installKnown(session.current());authority('Original model and solver verified · exclusive browser writer.')}
    catch(ex){
      if(ex instanceof StorageReadDenied||session?.readDenied?.()){storageFault(ex instanceof StorageReadDenied?ex:session,'Storage authority lost during startup.')}
      else{
       session=null;
       try{
         if(!readStored())throw new StorageReadDenied(Error('Storage read failed.'));
         repairSession=corruptStore(e,localStorage,rawFallback);showUnknown();
         authority('Unreadable journal retained exactly · exclusive repair only. Export its original UTF-16LE code units before explicit replacement.',true);
       }catch(error){storageFault(error,'Persistent journal invalid or inaccessible.')}
      }
    }
   }else authority(initialCorrupt?'Unreadable journal retained · inspection only; no exclusive repair lease.':'Read-only inspection · another writer owns this journal or Web Locks are unavailable.',initialCorrupt);
  }
  update()
 }catch(ex){if(!s)showUnknown();fault('Startup refused: '+ex.message,true);setWriter()}
})();
