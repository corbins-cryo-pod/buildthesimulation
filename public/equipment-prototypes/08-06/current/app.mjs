import * as T from '/vendor/three/three.module.js';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {loadScience,LIMIT,ORIGINAL,SAMPLE,KEY} from './identity.mjs';
import {createModel,terminalAction,terminalSteps,heldTerminalOnly} from './state.mjs';
import {createController,localStorageEvent,forensicUTF16LE} from './controller.mjs';
import {loadOriginal,createRig,command} from './rig.mjs';
import {layoutLabels,projectFeatureGroup} from './labels.mjs';
const $=id=>document.getElementById(id),q=sel=>[...document.querySelectorAll(sel)],text=(id,s)=>{$(id).textContent=s},theme=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
const buttons=q('button').filter(x=>!x.matches('[data-view],#focus,#theme'));buttons.forEach(x=>x.disabled=true);
let ctrl,model,science,rig,renderer,scene,camera,orbit,grid,lastSnapshot=null,motion=null,raf=0,playback=null,playRAF=0,sourceReady=false,lastRay=null,lastAction=null,viewName='overall',importConsent=null,forensicSaved=null,consentedGeneration=null,capturedStorageArea=null,observedGraphicsLoss=false;
const canvas=$('model'),panel=$('model-panel'),labels=$('labels'),plot=$('plot');
const viewDefs={
 overall:{p:[.95,.90,1.35],t:[0,.335,0],width:1.45,bar:.1,label:'Overall'},front:{p:[0,.335,1.7],t:[0,.335,0],width:1.45,bar:.1,label:'Front'},rear:{p:[0,.335,-1.7],t:[0,.335,0],width:1.45,bar:.1,label:'Rear'},left:{p:[-1.7,.335,0],t:[0,.335,0],width:1.45,bar:.1,label:'Left'},right:{p:[1.7,.335,0],t:[0,.335,0],width:1.45,bar:.1,label:'Right'},
 microscope:{p:[-.55,.67,.78],t:[.055,.478,.13],width:.38,bar:.05,label:'Stereo microscope'},hook:{p:[.39,.30,.62],t:[0,.236,.053],width:.28,bar:.05,label:'Source cartridge and hook'},stage:{p:[.39,.27,.63],t:[0,.144,.049],width:.34,bar:.05,label:'Stage and same coupon'},'left-control':{p:[-.42,.30,.54],t:[-.174,.105,.13],width:.21,bar:.02,label:'Left joystick'},'right-control':{p:[.42,.30,.54],t:[.174,.105,.13],width:.21,bar:.02,label:'Right joystick'},
 coupon:{width:.10,bar:.01,label:'Original coupon detail'},link:{width:.040,bar:.005,label:'Selected original link detail'}};
const anchorNames={seat:'Source seat',tray:'Virtual rest*',hook:'Virtual hook',run:'Replay*',previous:'Previous link*',next:'Next link*',focus:'Inspect link*',B1:'B1 · P1/P2',B2:'B2 · P3/P4',B3:'B3 · P5/P6'};
const svgNS='http://www.w3.org/2000/svg',leaders=document.createElementNS(svgNS,'svg');leaders.setAttribute('aria-hidden','true');labels.append(leaders);
const labelSpans=[];for(const [k,name] of Object.entries(anchorNames)){const el=document.createElement('span');el.dataset.anchor=k;el.textContent=name;labels.append(el);labelSpans.push(el)}
let labelLayout=null;
const dpr=()=>Math.min(devicePixelRatio||1,1.5),known=()=>ctrl?.view().session.snapshot??null;
function graphicsOK(){return sourceReady&&renderer&&rig&&!renderer.getContext().isContextLost()}
function setTheme(){const dark=theme()==='dark';text('theme',dark?'Light':'Dark');if(!scene)return;const color=getComputedStyle(document.documentElement).getPropertyValue('--model').trim();scene.background=new T.Color(color);grid.material.color.set(dark?0x514939:0xb8ad96);render();if(known()&&!plot.hidden)drawGraph(known(),playback?.shown??8)}
$('theme').onclick=e=>{if(!e.isTrusted)return;const next=theme()==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('bts_theme',next)}catch{}setTheme()};
window.addEventListener('bts:themechange',setTheme);window.addEventListener('bts:viewer-theme',setTheme);new MutationObserver(setTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
function scaleView(){if(!renderer||!camera)return;const w=Math.max(1,panel.clientWidth),h=Math.max(1,panel.clientHeight),v=viewDefs[viewName],width=v.width,height=width*h/w;renderer.setPixelRatio(dpr());renderer.setSize(w,h,false);camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();$('metric-bar').querySelector('i').style.width=(v.bar/(width/camera.zoom)*w)+'px';text('bar-label',(v.bar*1000).toFixed(0)+' mm');caption();render()}
function caption(){if(!camera)return;const v=viewDefs[viewName],width=v.width/camera.zoom,s=known();text('view-caption',v.label+(['coupon','link'].includes(viewName)&&s?' · '+s.selected:'')+' · '+(width>=.1?width.toFixed(3)+' m':(width*1000).toFixed(1)+' mm')+' width')}
function snapView(k){
 if(!camera||!viewDefs[k])return;const s=known();if(['coupon','link'].includes(k)&&!s)return;
 viewName=k;const v=viewDefs[k];let p=v.p,t=v.t;
 if(k==='coupon'||k==='link'){
  const center=rig.board.getWorldPosition(new T.Vector3());
  if(k==='link'){center.x+=science.solver.fixture.bonds.find(x=>x.id===s.selected).xMm/1000;center.y+=.008}
  const off=k==='link'?new T.Vector3(.045,.035,.09):new T.Vector3(.07,.095,.15);t=center.toArray();p=center.clone().add(off).toArray()
 }
 camera.position.fromArray(p);camera.zoom=1;orbit.target.fromArray(t);orbit.update();q('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===k));scaleView()
}
function rayAt(x,y){const rect=canvas.getBoundingClientRect(),r=new T.Raycaster();r.setFromCamera(new T.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera);return rig.hit(r)}
function projectedAnchors(){
 if(!rig||!camera||!known()||!rig.root.visible||!graphicsOK()||motion)return {};
 const rect=canvas.getBoundingClientRect(),out={};
 for(const [kind,candidates]of Object.entries(rig.anchorCandidates())){
  for(const p of candidates){const v=p.clone().project(camera);if(Math.abs(v.x)>1||Math.abs(v.y)>1||v.z< -1||v.z>1)continue;
   const x=rect.left+(v.x+1)*rect.width/2,y=rect.top+(1-v.y)*rect.height/2,hit=rayAt(x,y);
   if(hit?.kind!==kind)continue;out[kind]={x,y,localX:x-rect.left,localY:y-rect.top,firstHit:hit};break
  }
 }return out
}
function drawLabels(){
 if(!rig||!$('show-labels').checked||!known()||motion||!graphicsOK()||!rig.root.visible||canvas.hidden){labels.hidden=true;labelLayout=null;return}
 labels.hidden=false;const pts=projectedAnchors(),rect=canvas.getBoundingClientRect(),width=rect.width,height=rect.height;
 const localRect=e=>{const b=e.getBoundingClientRect();return {left:b.left-rect.left,top:b.top-rect.top,right:b.right-rect.left,bottom:b.bottom-rect.top}};
 const micro=['coupon','link'].includes(viewName),rail=width<=480&&['overall','front','rear','left','right'].includes(viewName);
 const featureGroup=micro?projectFeatureGroup(T,rig.specimen,camera,width,height):null,items=[];
 for(const e of labelSpans){const p=pts[e.dataset.anchor];e.hidden=!p||(micro&&e.dataset.anchor!==known().selected);if(!e.hidden){const b=e.getBoundingClientRect();items.push({kind:e.dataset.anchor,x:p.localX,y:p.localY,width:b.width,height:b.height})}}
 const layout=layoutLabels({width,height,items,avoid:[localRect($('view-caption')),localRect($('metric-bar'))],featureBounds:featureGroup?.bounds??null,rail,micro});
 leaders.replaceChildren();leaders.setAttribute('viewBox','0 0 '+width+' '+height);
 for(const e of labelSpans){const b=layout.placed.find(x=>x.kind===e.dataset.anchor);e.hidden=!b;if(!b)continue;e.style.left=b.left+'px';e.style.top=b.top+'px';if(b.leader){const line=document.createElementNS(svgNS,'line');for(const [key,value]of Object.entries(b.leader))line.setAttribute(key,value);leaders.append(line)}}
 labelLayout={rail,micro,width,height,featureGroup,eligible:items.map(x=>x.kind),omitted:layout.omitted,visible:labelSpans.filter(e=>!e.hidden).map(e=>({kind:e.dataset.anchor,...localRect(e)})),placements:layout.placed}
}
function render(){if(!graphicsOK()||!known()||!rig.root.visible||canvas.hidden)return;renderer.render(scene,camera);drawLabels()}
function scheduleMotion(from,to){
 stopMotion();const token={from,to,start:performance.now(),progress:0};motion=token;rig.project(from);drawLabels();
 function frame(now){
  if(motion!==token)return;if(!graphicsOK()||!known()||!rig.root.visible){stopMotion();return}
  const fraction=Number.isFinite(now)?Math.max(0,Math.min(1,(now-token.start)/520)):token.progress,t=Math.max(token.progress,fraction),k=t*t*(3-2*t);token.progress=t;
  rig.animateFrom(token.from,token.to,k);render();
  if(motion!==token)return;if(!graphicsOK()||!known()||!rig.root.visible){stopMotion();return}
  if(t<1){raf=requestAnimationFrame(frame);return}
  motion=null;raf=0;rig.project(token.to);if(['coupon','link'].includes(viewName))snapView(viewName);else render();sync(ctrl.view())
 }
 raf=requestAnimationFrame(frame)
}
function stopMotion(){const pending=raf;motion=null;raf=0;if(pending)cancelAnimationFrame(pending)}
function stopPlayback(){const pending=playRAF;playback=null;playRAF=0;if(pending)cancelAnimationFrame(pending)}
function schedulePlayback(s){
 stopPlayback();const token={receipt:s.receipt,start:performance.now(),shown:1};playback=token;drawGraph(s,1);
 function traceFrame(now){
  if(playback!==token)return;const current=known();if(!graphicsOK()||plot.hidden||current?.receipt!==token.receipt){stopPlayback();if(graphicsOK()&&current&&!plot.hidden)drawGraph(current);return}
  const f=Number.isFinite(now)?Math.max(0,Math.min(1,(now-token.start)/1400)):(token.shown-1)/7;
  token.shown=Math.max(token.shown,Math.min(8,Math.floor(f*7)+1));drawGraph(current,token.shown);
  if(playback!==token)return;if(token.shown<8){playRAF=requestAnimationFrame(traceFrame);return}playback=null;playRAF=0
 }
 playRAF=requestAnimationFrame(traceFrame)
}
function drawNarrowGraph(ctx,w,h,s,count){
 // Logical CSS-pixel chart. DPR controls only the existing canvas backing;
 // the original fixed source inputs, domains and passive receipt are intact.
 const style=getComputedStyle(document.documentElement),get=x=>style.getPropertyValue(x).trim(),gold=get('--gold'),ink=get('--ink'),bg=get('--model'),gridColor=get('--grid');
 const compact=w<300,left=52,right=22,top=compact?82:60,bottom=h-63,X=v=>left+v/200*(w-left-right),Y=v=>bottom-v/.35*(bottom-top);
 ctx.save();ctx.setTransform(plot.width/w,0,0,plot.height/h,0,0);ctx.textBaseline='alphabetic';ctx.textAlign='left';
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.fillStyle=ink;ctx.font='700 15px Century, sans-serif';ctx.fillText('Fixed synthetic source trace',10,19);ctx.fillText('· no sensor measurement',10,39);
 ctx.save();ctx.textAlign='right';ctx.fillText('Pull force (N)',w-10,compact?59:39);ctx.restore();
 ctx.lineWidth=1;ctx.strokeStyle=gridColor;ctx.font='700 17px Century,sans-serif';
 for(let x=0;x<=200;x+=50){ctx.beginPath();ctx.moveTo(X(x),Y(0));ctx.lineTo(X(x),Y(.35));ctx.stroke();ctx.fillStyle=ink;ctx.save();ctx.textAlign='center';ctx.fillText(String(x),X(x),Y(0)+19);ctx.restore()}
 for(let i=0;i<=7;i++){const y=i*.05;ctx.beginPath();ctx.moveTo(X(0),Y(y));ctx.lineTo(X(200),Y(y));ctx.stroke();ctx.fillStyle=ink;ctx.fillText(y.toFixed(2),6,Y(y)+5)}
 ctx.fillStyle=ink;ctx.font='700 15px Century,sans-serif';ctx.save();ctx.textAlign='center';ctx.fillText('Vertical displacement (µm)',w/2,h-9);ctx.restore();
 if(!s.receipt){ctx.save();ctx.textAlign='center';ctx.fillText('No saved synthetic replay.',X(100),Y(.19));ctx.restore();ctx.restore();return}
 const event=model.diagnostic(s.receipt).event,points=event.trace.samples.slice(0,count),peak=event.peak;
 ctx.strokeStyle=gold;ctx.fillStyle=gold;ctx.lineWidth=2;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(X(p[1]),Y(p[2])):ctx.moveTo(X(p[1]),Y(p[2])));ctx.stroke();
 for(const p of points){ctx.beginPath();ctx.arc(X(p[1]),Y(p[2]),3,0,Math.PI*2);ctx.fill()}
 if(count>peak.index){ctx.fillStyle=ink;ctx.font='700 15px Century,sans-serif';ctx.save();ctx.textAlign='right';ctx.fillText('0.32 N at 140 µm',Math.max(left+126,Math.min(w-10,X(peak.displacementUm)-8)),Y(peak.forceN)-8);ctx.restore()}
 ctx.restore()
}
function drawGraph(s,count=8){
 if(!model||!s||plot.hidden)return;
 const cssWidth=plot.clientWidth;
 // Hidden ancestors have zero visible width. Do not resize or redraw them.
 if(Number.isFinite(cssWidth)&&cssWidth<=0)return;
 if(Number.isFinite(cssWidth)&&cssWidth<=480){
  if(plot.style.height!=='300px')plot.style.height='300px';
  const w=cssWidth,h=plot.clientHeight||298,scale=Math.max(1,Math.min(2,globalThis.devicePixelRatio||1)),bw=Math.round(w*scale),bh=Math.round(h*scale);
  if(plot.width!==bw)plot.width=bw;if(plot.height!==bh)plot.height=bh;
  drawNarrowGraph(plot.getContext('2d'),w,h,s,count);return
 }
 if(plot.style?.height)plot.style.height='';if(plot.width!==1056)plot.width=1056;if(plot.height!==480)plot.height=480;
 const ctx=plot.getContext('2d'),w=plot.width,h=plot.height,style=getComputedStyle(document.documentElement),get=x=>style.getPropertyValue(x).trim(),gold=get('--gold'),ink=get('--ink'),bg=get('--model'),gridColor=get('--grid'),X=v=>82+v/200*(w-125),Y=v=>h-70-v/.35*(h-120);
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.font='700 20px Century, sans-serif';ctx.fillStyle=ink;ctx.fillText('Fixed synthetic source trace · no sensor measurement',24,30);
 // Keep the force unit on the header row, outside the plotted tick labels.
 ctx.save();ctx.font='700 17px Century,sans-serif';ctx.textAlign='right';ctx.fillText('Pull force (N)',w-24,30);ctx.restore();
 ctx.lineWidth=1;ctx.strokeStyle=gridColor;ctx.font='700 17px Century,sans-serif';
 for(let x=0;x<=200;x+=50){ctx.beginPath();ctx.moveTo(X(x),Y(0));ctx.lineTo(X(x),Y(.35));ctx.stroke();ctx.fillStyle=ink;ctx.fillText(String(x),X(x)-11,Y(0)+26)}
 for(let i=0;i<=7;i++){const y=i*.05;ctx.beginPath();ctx.moveTo(X(0),Y(y));ctx.lineTo(X(200),Y(y));ctx.stroke();ctx.fillStyle=ink;ctx.fillText(y.toFixed(2),18,Y(y)+5)}
 ctx.fillStyle=ink;ctx.fillText('Vertical displacement (µm)',w/2-110,h-13);
 if(!s.receipt){ctx.font='700 21px Century,sans-serif';ctx.fillText('No saved synthetic replay.',X(22),Y(.19));return}
 const event=model.diagnostic(s.receipt).event,points=event.trace.samples.slice(0,count),peak=event.peak;
 ctx.strokeStyle=gold;ctx.fillStyle=gold;ctx.lineWidth=3;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(X(p[1]),Y(p[2])):ctx.moveTo(X(p[1]),Y(p[2])));ctx.stroke();
 for(const p of points){ctx.beginPath();ctx.arc(X(p[1]),Y(p[2]),5,0,Math.PI*2);ctx.fill()}
 if(count>peak.index){ctx.fillStyle=ink;ctx.font='700 17px Century,sans-serif';ctx.fillText('0.32 N at 140 µm',X(peak.displacementUm)-150,Y(peak.forceN)-12)}
}
function tableRows(id,rows){const target=$(id);target.replaceChildren();for(const row of rows){const tr=document.createElement('tr');for(const v of row){const td=document.createElement('td');td.textContent=v;tr.append(td)}target.append(tr)}}
function dispatch(a){
 if(!ctrl||motion){text('action-status','Wait for current virtual model motion.');return}
 const r=ctrl.dispatch(a);lastAction=known()&&graphicsOK()?{action:a,accepted:r.ok,error:r.error??null}:null;
 if(known())text('action-status',r.ok?'Recorded '+a.type+' in exact operator journal.':r.error);
 if(r.ok&&a.type==='replay'&&known()?.receipt)schedulePlayback(known());return r
}
function sync(v){
 if(consentedGeneration!==v.generation){$('replace-confirm').checked=false;importConsent=null;consentedGeneration=null}
 const s=v.session.snapshot,visible=!!s&&!v.session.invalid&&!v.session.unknown&&graphicsOK()&&v.healthy,author=v.writer&&!motion;
 text('authority',v.fault?'Fault · reload required':v.writer?'Exclusive writer · exact session':v.waiting?'Waiting for lease':v.blockedAfterLoss?'Graphics restored · explicit lease required':'Inspection only');
 text('persistence-status',v.session.unknown?'Storage unknown; no current projection or export.':v.session.invalid?'Invalid known raw; exact UTF-16LE forensic export only until separate repair consent.':v.session.raw===null?'Known empty journal, no prior stored bytes.':v.session.failed?'Last confirmed bytes retained; no writer. Reload required.':'Exact stored session available.');
 text('revision',s?'Revision '+s.revision:'Revision —');$('model-empty').hidden=visible;canvas.hidden=!visible;plot.hidden=!visible;rig.root.visible=visible;
 if(!visible){stopMotion();stopPlayback();lastSnapshot=null;labels.hidden=true;labelLayout=null;labels.querySelectorAll('span').forEach(e=>e.hidden=true);text('model-empty',v.session.unknown?'Current storage state is unknown. Reload required.':v.session.invalid?'Invalid journal: model and report withheld.':'Source state or graphics unavailable.');for(const id of ['custody','selected','hook-state','assembly-revision','peak','peak-displacement','classification','reserve'])text(id,'—');text('custody-note','No current source custody.');text('stage-note','No current source stage.');text('report-summary','No current report projection.');text('lineage','No current state.');text('trace-note','No current state.');$('bonds').replaceChildren();$('samples').replaceChildren();lastRay=null;lastAction=null;text('ray-status','Model input unavailable.');if(v.fault||v.session.unknown)text('action-status','Current state unavailable. No operator mutation; reload required.')}
 else{
  const movement=lastSnapshot&&(s.selected!==lastSnapshot.selected||s.engaged!==lastSnapshot.engaged||s.seated!==lastSnapshot.seated||s.assembly.revision!==lastSnapshot.assembly.revision);
  if(movement&&v.writer&&!s.hold&&!motion)scheduleMotion(lastSnapshot,s);else if(!motion){rig.project(s);render()}
  lastSnapshot=s;caption();text('custody',s.seated?'On stage':'Inert rest*');text('selected',s.selected);text('hook-state',s.hold?'Held':s.engaged?'Engaged*':'Parked');text('assembly-revision','R'+s.assembly.revision);text('custody-note','Same '+SAMPLE.sampleId+' · '+(s.seated?'original source stage':'authored front rest')+'. No new body.');text('stage-note','Original fixture offset '+(-science.solver.fixture.bonds.find(b=>b.id===s.selected).xMm)+' mm · authored selection; park before custody or fixture movement.');
  tableRows('bonds',s.assembly.bonds.map(b=>[b.id,b.pads.join(' / '),b.state==='invalidated'?'Invalidated (synthetic)':'Pre-existing synthetic link']));text('lineage',s.assembly.revision===0?'R0 initial three-link synthetic fixture.':'R0 → R1 · only '+s.receipt.bondId+' invalidated by the fixed synthetic replay; other two unchanged.');
  if(s.receipt){const e=model.diagnostic(s.receipt).event;text('peak',e.peak.forceN.toFixed(2)+' N / '+e.peak.forceMilliN+' mN');text('peak-displacement',e.peak.displacementUm+' µm at '+e.peak.timeS.toFixed(1)+' s');text('classification','Wire-break*');text('report-summary','Saved exact input R0 → R1 for '+e.bondId+'; '+e.peak.forceGramForce.toFixed(3)+' gf from fixed unit conversion, not actual strength.');tableRows('samples',e.trace.samples.map(p=>[p[0].toFixed(1),String(p[1]),p[2].toFixed(3)]));text('trace-note','Eight original fixed samples; wire-break label predeclared. Line segments are a visual guide between samples. No measured force or strength.')}
  else{for(const id of ['peak','peak-displacement','classification'])text(id,'—');text('report-summary','No saved synthetic event.');$('samples').replaceChildren();text('trace-note','Record a fixed synthetic replay to inspect the original eight discrete samples.')}
  if(playback?.receipt!==s.receipt)stopPlayback();drawGraph(s,playback?.shown??8);
  text('reserve',(LIMIT.events-s.revision)+' event slots remain; '+terminalSteps(s)+' ordered hook return step(s) to terminal pose.')
 }
 const active=author&&!motion&&visible,permit=a=>active&&model.permitted(s,a),toggle=(id,a,label)=>{text(id,label);$(id).disabled=!permit(a)};
 toggle('seat',{type:'seat',seated:!s?.seated},s?.seated?'Move coupon to rest':'Seat same coupon');
 for(const id of ['B1','B2','B3'])$('select-'+id).disabled=!permit({type:'select',bondId:id});for(const k of ['previous','next']){const a=command(k,s);$(k).disabled=!a||!permit(a)}
 toggle('engage',{type:s?.engaged?'park':'engage'},s?.engaged?'Park virtual hook':'Engage virtual hook');$('replay').disabled=!permit({type:'replay'});$('play').disabled=!visible||!s?.receipt||!!motion;
 $('recover').disabled=!permit({type:'recover'});const ta=s?terminalAction(s):null;$('return-step').disabled=!ta||!permit(ta);$('lease').disabled=!v.healthy||v.writer||v.waiting||!!v.fault||!!motion;
 $('export-raw').disabled=!v.session.rawKnown||v.session.raw===null||v.session.invalid;$('export-forensic').disabled=!v.session.rawKnown||!v.session.invalid||v.session.raw===null;$('report-json').disabled=!visible||!s?.receipt;$('report-csv').disabled=$('report-json').disabled;
 $('replace-confirm').disabled=!v.canReplace||!!motion||(v.session.invalid&&forensicSaved!==v.session.raw);$('choose-import').disabled=$('replace-confirm').disabled||!$('replace-confirm').checked;$('new-session').disabled=$('choose-import').disabled;
 text('replace-label',v.session.invalid?'I saved the exact invalid raw and authorize repair.':'I authorize replacing the terminal virtual session with an exact validated archive or an empty session.')
}
function trusted(id,fn){$(id).addEventListener('click',e=>{if(!e.isTrusted)return;try{fn()}catch(err){text('action-status',err.message)}})}
for(const k of Object.keys(viewDefs))q('[data-view="'+k+'"]').forEach(b=>b.addEventListener('click',e=>{if(e.isTrusted&&!motion)snapView(k)}));
$('show-labels').addEventListener('change',drawLabels);
trusted('focus',()=>{const active=document.body.dataset.modelFocus==='true';document.body.dataset.modelFocus=String(!active);text('focus',active?'Enlarge model':'Return to bench');window.scrollTo(0,0);requestAnimationFrame(scaleView)});
trusted('seat',()=>dispatch({type:'seat',seated:!known().seated}));for(const id of ['B1','B2','B3'])trusted('select-'+id,()=>dispatch({type:'select',bondId:id}));for(const k of ['previous','next'])trusted(k,()=>{const a=command(k,known());if(a)dispatch(a)});
trusted('engage',()=>dispatch({type:known()?.engaged?'park':'engage'}));trusted('replay',()=>dispatch({type:'replay'}));trusted('play',()=>{if(ctrl.verifyCurrentForExport()&&known()?.receipt&&!motion)schedulePlayback(known())});
trusted('recover',()=>dispatch({type:'recover'}));trusted('return-step',()=>{const a=terminalAction(known());if(a)dispatch(a)});trusted('lease',()=>ctrl.retry());
function download(data,name,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type}));a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
function guardedExport(fn){if(!ctrl?.verifyCurrentForExport()){text('action-status','Exact current storage not available; download refused.');return}fn(ctrl.view().session)}
trusted('export-raw',()=>guardedExport(s=>{if(!s.invalid&&s.raw!==null)download(s.raw,'08-06-session.json','application/json')}));
trusted('export-forensic',()=>guardedExport(s=>{if(s.invalid&&s.raw!==null){download(forensicUTF16LE(s.raw),'08-06-invalid-raw-utf16le.bin','application/octet-stream');forensicSaved=s.raw;sync(ctrl.view())}}));
trusted('report-json',()=>guardedExport(s=>{if(s.snapshot?.receipt)download(JSON.stringify(model.diagnostic(s.snapshot.receipt),null,2),'08-06-fixed-replay-diagnostic.json','application/json')}));
trusted('report-csv',()=>guardedExport(s=>{if(s.snapshot?.receipt)download(model.reportCSV(s.snapshot.receipt),'08-06-source-trace.csv','text/csv')}));
$('replace-confirm').addEventListener('change',e=>{if(!ctrl)return;if(e.isTrusted&&$('replace-confirm').checked&&!$('replace-confirm').disabled)consentedGeneration=ctrl.view().generation;else{$('replace-confirm').checked=false;ctrl.cancelConsent();importConsent=null;consentedGeneration=null}sync(ctrl.view())});
function token(){if(!$('replace-confirm').checked||consentedGeneration!==ctrl.view().generation||motion)throw Error('Explicit current confirmation required.');return ctrl.importToken({repairInvalid:ctrl.view().session.invalid})}
function replace(raw,t){if(!$('replace-confirm').checked||consentedGeneration!==ctrl.view().generation){ctrl.cancelConsent();throw Error('Confirmation withdrawn.')}stopPlayback();lastSnapshot=null;const r=ctrl.replace(raw,t,true);$('replace-confirm').checked=false;importConsent=null;sync(ctrl.view());text('action-status',r.ok?'Exact validated virtual session restored.':r.error)}
trusted('choose-import',()=>{importConsent=token();$('import-file').value='';$('import-file').click()});
$('import-file').addEventListener('change',async e=>{const t=importConsent,f=e.target.files?.[0];if(!t||!f)return;try{if(f.size>LIMIT.rawChars*4)throw Error('Import too large.');const b=new Uint8Array(await f.arrayBuffer());const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);if(raw.length>LIMIT.rawChars)throw Error('Import too large.');replace(raw,t)}catch(err){ctrl.cancelConsent();importConsent=null;text('action-status',err.message)}});
$('import-file').addEventListener('cancel',()=>{ctrl?.cancelConsent();importConsent=null});
trusted('new-session',()=>replace(model.serialize([]),token()));
function handleStorage(e){
 if(!ctrl||!e?.isTrusted||(e.key!==KEY&&e.key!==null))return;
 if(capturedStorageArea&&e.storageArea&&e.storageArea!==capturedStorageArea)return;
 let area;try{area=window.localStorage}catch{ctrl.storageUnavailable('Local storage getter denied during relevant event; current state unknown. Reload.');return}
 if(!area||capturedStorageArea&&area!==capturedStorageArea){ctrl.storageUnavailable('Local storage area changed; current state unknown. Reload.');return}
 capturedStorageArea=area;if(localStorageEvent(e,area))ctrl.observeStorage(e)
}
window.addEventListener('storage',handleStorage);
window.addEventListener('pagehide',()=>{stopMotion();stopPlayback();ctrl?.close()});
// Capture at the canvas before Three's normal-phase listeners. An injected
// event must not even alter Three's own internal context/renderer state.
function guardGraphicsEvent(e){
 const gl=renderer?.getContext(),lost=!!gl?.isContextLost(),isLoss=e.type==='webglcontextlost';
 if(!e.isTrusted||!gl||(isLoss?!lost:lost||!observedGraphicsLoss)){e.stopImmediatePropagation();return}
 if(isLoss){observedGraphicsLoss=true;e.preventDefault()}
}
function onGraphicsLost(e){
 if(!e.isTrusted||!observedGraphicsLoss||graphicsOK()||!ctrl)return;
 stopMotion();stopPlayback();ctrl.loss();
 if(!ctrl.view().session.unknown)text('action-status','Actual graphics context lost. Writer released; no further ray or control writes.')
}
function onGraphicsRestored(e){
 if(!e.isTrusted||!observedGraphicsLoss||!graphicsOK()||!ctrl)return;
 observedGraphicsLoss=false;const pending=ctrl.rendered(),v=ctrl.view();
 if(v.healthy&&!v.fault&&!v.session.unknown)text('action-status','Graphics restored. Request writer and explicit recovery before further motion.');
 return pending;
}
async function start(){
 try{
  science=await loadScience();const root=await loadOriginal(T);model=createModel(science.solver,science.reference,science.example);rig=createRig(T,root,science.solver);rig.root.visible=false;canvas.hidden=true;plot.hidden=true;labels.hidden=true;
  canvas.addEventListener('webglcontextlost',guardGraphicsEvent,true);canvas.addEventListener('webglcontextrestored',guardGraphicsEvent,true);
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(dpr());scene=new T.Scene();scene.add(root,new T.HemisphereLight(0xfff5e3,0x9a9790,2.15));const sun=new T.DirectionalLight(0xfff2de,2.3);sun.position.set(.7,1.4,1.0);scene.add(sun);const fill=new T.DirectionalLight(0xd8e2e4,.75);fill.position.set(-.5,.75,-.7);scene.add(fill);
  grid=new T.GridHelper(2,20,0x9f9176,0xb8ad96);grid.position.y=-.0003;grid.material.transparent=true;grid.material.opacity=.36;scene.add(grid);
  camera=new T.OrthographicCamera(-1,1,1,-1,.00015,20);orbit=new OrbitControls(camera,canvas);orbit.minZoom=.3;orbit.maxZoom=25;orbit.enableDamping=false;orbit.addEventListener('change',scaleView);
  sourceReady=true;text('source-status','Original GLB, fixed solver, event, reference and interaction contract verified');
  try{capturedStorageArea=window.localStorage}catch{/* controller read revokes unknown state */}
  ctrl=createController({model,storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},locks:navigator.locks,probe:graphicsOK,notify:sync});
  canvas.addEventListener('webglcontextlost',onGraphicsLost);
  canvas.addEventListener('webglcontextrestored',onGraphicsRestored);
  let press=null;canvas.addEventListener('pointerdown',e=>{if(e.isTrusted)press=[e.clientX,e.clientY]});canvas.addEventListener('pointercancel',()=>press=null);canvas.addEventListener('pointerup',e=>{
   if(!e.isTrusted||!press||Math.hypot(e.clientX-press[0],e.clientY-press[1])>5||motion||!known()||!graphicsOK()){press=null;return}press=null;const hit=rayAt(e.clientX,e.clientY);
   if(hit?.kind==='focus'){snapView('link');lastRay={hit,accepted:true,action:null,viewOnly:true};text('ray-status',hit.name+' → virtual inspection view only');return}
   const a=command(hit?.kind,known());if(!a){lastRay={hit,accepted:false,action:null};text('ray-status','First surface: '+(hit?.name??'none')+'; no control action.');return}
   const r=dispatch(a);if(!known()||!graphicsOK()){lastRay=null;return}lastRay={hit,action:a,accepted:!!r?.ok};text('ray-status',hit.name+' → '+a.type+' · '+(r?.ok?'recorded':'refused'))
  });
  new ResizeObserver(scaleView).observe(panel);
  let lastPlotWidth=null;new ResizeObserver(()=>{const w=plot.clientWidth;if(w===lastPlotWidth)return;lastPlotWidth=w;const s=known();if(w>0&&s&&!plot.hidden)drawGraph(s,playback?.shown??8)}).observe(plot);
  document.fonts?.ready.then(drawLabels);snapView('overall');setTheme();sync(ctrl.view());await ctrl.rendered();
  text('action-status',ctrl.view().writer?'Ready. Same source three-link fixture, parked virtual hook.':'Inspection only until exclusive writer available.')
 }catch(e){sourceReady=false;canvas.hidden=true;plot.hidden=true;labels.hidden=true;buttons.forEach(b=>b.disabled=true);text('source-status','Source or graphics unavailable: '+e.message);text('model-empty','Source verification or graphics failure; no writer or projected state.');text('action-status','No storage mutation or fallback.');if(ctrl)ctrl.fail(e.message)}
}
Object.defineProperty(globalThis,'__dageInspection',{value:()=>({ready:sourceReady&&!!ctrl,authority:ctrl?.view()??null,motion:!!motion,playback:playback?{shown:playback.shown}:null,poseVisible:!!rig?.root.visible&&!canvas.hidden,theme:theme(),lastRay,lastAction,actual:known()&&rig?.root.visible&&!canvas.hidden?rig.inspect(known()):null,targets:projectedAnchors(),labelLayout:labels.hidden?null:labelLayout,camera:camera?{view:viewName,orthographic:camera.isOrthographicCamera,horizontalWidthM:(camera.right-camera.left)/camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),zoom:camera.zoom}:null,canvas:{width:canvas.width,height:canvas.height,clientWidth:canvas.clientWidth,clientHeight:canvas.clientHeight,visible:!canvas.hidden}}),writable:false});
start();
