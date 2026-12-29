import * as T from '/vendor/three/three.module.js';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {loadScience,LIMIT,ORIGINAL,SAMPLE,KEY} from './identity.mjs';
import {createModel,terminalAction,terminalSteps,canObserve,heldTerminalOnly} from './state.mjs';
import {createController,localStorageEvent,forensicUTF16LE} from './controller.mjs';
import {loadOriginal,createRig,command} from './rig.mjs';
import {layoutLabels,projectFeatureGroup} from './labels.mjs';
const $=id=>document.getElementById(id),q=(sel)=>[...document.querySelectorAll(sel)],text=(id,s)=>{$(id).textContent=s},theme=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
const buttons=q('button').filter(x=>!x.matches('[data-view],#focus,#theme'));buttons.forEach(x=>x.disabled=true);
let ctrl,model,science,rig,renderer,scene,camera,orbit,grid,lastSnapshot=null,motion=null,raf=0,sourceReady=false,lastRay=null,lastAction=null,viewName='overall',importConsent=null,forensicSaved=null,consentedGeneration=null,capturedStorageArea=null;
const canvas=$('model'),panel=$('model-panel'),labels=$('labels'),overlay=$('overlay');
const viewDefs={overall:{p:[1.36,.98,1.55],t:[.1675,.34,.02],width:1.45,bar:.1,label:'Overall'},front:{p:[.1675,.34,1.72],t:[.1675,.34,.02],width:1.45,bar:.1,label:'Front'},rear:{p:[.1675,.34,-1.68],t:[.1675,.34,.02],width:1.45,bar:.1,label:'Rear'},left:{p:[-1.5325,.34,.02],t:[.1675,.34,.02],width:1.45,bar:.1,label:'Left'},right:{p:[1.8675,.34,.02],t:[.1675,.34,.02],width:1.45,bar:.1,label:'Right'},
 optics:{p:[.45,.56,.65],t:[.055,.37,.085],width:.56,bar:.05,label:'Optics carriage'},arm:{p:[-.70,.40,.75],t:[.005,.24,.015],width:.43,bar:.05,label:'Pivot and original tool'},stage:{p:[.33,.35,.58],t:[.035,.122,.10],width:.47,bar:.05,label:'Positioning table'},z:{p:[.37,.21,.50],t:[.123,.115,.205],width:.16,bar:.01,label:'Z control'},controller:{p:[.79,.25,.65],t:[.50,.085,.016],width:.42,bar:.05,label:'Separate control box'},'controller-rear':{p:[.76,.23,-.65],t:[.50,.085,.016],width:.40,bar:.05,label:'Rear control ports'},
 die:{width:.008,bar:.001,label:'Original die detail'},coupon:{width:.016,bar:.002,label:'Original carrier detail'}};
const anchorNames={optics:'Optics shift',arm:'Teaching pivot grip*',light:'Viewing light',x:'X micrometer*',y:'Y micrometer*',z:'Z micrometer*',die:'Same die',coupon:'Same carrier',prism:'Beam splitter',controlBox:'Controller (inspection)'};
const svgNS='http://www.w3.org/2000/svg',leaders=document.createElementNS(svgNS,'svg');leaders.setAttribute('aria-hidden','true');labels.append(leaders);
const labelSpans=[];for(const [k,name] of Object.entries(anchorNames)){const el=document.createElement('span');el.dataset.anchor=k;el.textContent=name;labels.append(el);labelSpans.push(el)}
let labelLayout=null;
const dpr=()=>Math.min(devicePixelRatio||1,1.5);
const known=()=>ctrl?.view().session.snapshot??null;
const rawKnown=()=>!!ctrl?.view().session.rawKnown;
function graphicsOK(){return sourceReady&&renderer&&rig&&!renderer.getContext().isContextLost()}
function setTheme(){const dark=theme()==='dark';text('theme',dark?'Light':'Dark');if(!scene)return;const color=getComputedStyle(document.documentElement).getPropertyValue('--model').trim();scene.background=new T.Color(color);grid.material.color.set(dark?0x514939:0xb8ad96);render();if(known())drawOverlay(known())}
$('theme').onclick=e=>{if(!e.isTrusted)return;const next=theme()==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('bts_theme',next)}catch{}setTheme()};
window.addEventListener('bts:themechange',setTheme);window.addEventListener('bts:viewer-theme',setTheme);new MutationObserver(setTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
function scaleView(){if(!renderer||!camera)return;const w=Math.max(1,panel.clientWidth),h=Math.max(1,panel.clientHeight),v=viewDefs[viewName],width=v.width,height=width*h/w;renderer.setPixelRatio(dpr());renderer.setSize(w,h,false);camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();$('metric-bar').querySelector('i').style.width=(v.bar/(width/camera.zoom)*w)+'px';text('bar-label',(v.bar*1000).toFixed(0)+' mm');text('view-caption',v.label+' · '+(width/camera.zoom>=.1?(width/camera.zoom).toFixed(3)+' m':(width/camera.zoom*1000).toFixed(2)+' mm')+' width');render()}
function snapView(k){
 if(!camera||!viewDefs[k])return;
 const s=known();if(['die','coupon'].includes(k)&&!s)return;
 viewName=k;const v=viewDefs[k];let p=v.p,t=v.t;
 if(k==='die'||k==='coupon'){
  const o=k==='die'?rig.die:rig.coupon,center=o.getWorldPosition(new T.Vector3()),off=k==='die'?(s.armDown?new T.Vector3(.013,-.001,.008):new T.Vector3(.005,.003,.013)):new T.Vector3(.003,.016,.010);
  t=center.toArray();p=center.clone().add(off).toArray();
 }
 camera.position.fromArray(p);camera.zoom=1;orbit.target.fromArray(t);orbit.update();q('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===k));scaleView();
}
function rayAt(x,y){const rect=canvas.getBoundingClientRect(),r=new T.Raycaster();r.setFromCamera(new T.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera);return rig.hit(r)}
function projectedAnchors(){
 if(!rig||!camera||!known()||!rig.root.visible||!graphicsOK())return {};
 const rect=canvas.getBoundingClientRect(),out={};for(const [kind,p]of Object.entries(rig.anchors())){
  const v=p.clone().project(camera);if(Math.abs(v.x)>1||Math.abs(v.y)>1||v.z< -1||v.z>1)continue;
  const x=rect.left+(v.x+1)*rect.width/2,y=rect.top+(1-v.y)*rect.height/2;
  const hit=rayAt(x,y);
  // Control anchors are only offered if the first actual intersected surface is that named control.
  if(['x','y','z','optics','arm','light'].includes(kind)&&hit?.kind!==kind)continue;
  if(!['x','y','z','optics','arm','light'].includes(kind)&&(!hit||!hit.name.includes(kind==='die'?'virtual_die':kind==='coupon'?'carrier_teaching_coupon':kind==='prism'?'prism_window':kind==='controlBox'?'controller_display':kind)&&!hit.name.includes('Authored_'+(kind==='die'?'bump_':kind==='coupon'?'pad_':kind))))continue;
  out[kind]={x,y,localX:x-rect.left,localY:y-rect.top,firstHit:hit};
 }return out;
}
function drawLabels(){
 if(!rig||!$('show-labels').checked||!known()||motion||!graphicsOK()){labels.hidden=true;labelLayout=null;return}
 labels.hidden=false;const pts=projectedAnchors(),rect=canvas.getBoundingClientRect(),width=rect.width,height=rect.height;
 const localRect=e=>{const b=e.getBoundingClientRect();return {left:b.left-rect.left,top:b.top-rect.top,right:b.right-rect.left,bottom:b.bottom-rect.top}};
 const micro=['die','coupon'].includes(viewName),rail=width<=480&&['overall','front','rear','left','right'].includes(viewName);
 const featureGroup=micro?projectFeatureGroup(T,viewName==='die'?rig.die:rig.coupon,camera,width,height):null;
 const items=[];
 for(const e of labelSpans){
  const p=pts[e.dataset.anchor];e.hidden=!p||(micro&&e.dataset.anchor!==viewName);
  if(!e.hidden){const b=e.getBoundingClientRect();items.push({kind:e.dataset.anchor,x:p.localX,y:p.localY,width:b.width,height:b.height})}
 }
 const layout=layoutLabels({width,height,items,avoid:[localRect($('view-caption')),localRect($('metric-bar'))],featureBounds:featureGroup?.bounds??null,rail,micro});
 leaders.replaceChildren();leaders.setAttribute('viewBox','0 0 '+width+' '+height);
 for(const e of labelSpans){
  const b=layout.placed.find(x=>x.kind===e.dataset.anchor);e.hidden=!b;
  if(!b)continue;
  e.style.left=b.left+'px';e.style.top=b.top+'px';
  if(b.leader){const line=document.createElementNS(svgNS,'line');for(const [key,value] of Object.entries(b.leader))line.setAttribute(key,value);leaders.append(line)}
 }
 // This passive evidence reports actual DOM rectangles after the layout.
 labelLayout={rail,micro,width,height,featureGroup,eligible:items.map(x=>x.kind),omitted:layout.omitted,visible:labelSpans.filter(e=>!e.hidden).map(e=>({kind:e.dataset.anchor,...localRect(e)})),placements:layout.placed};
}
function render(){if(!graphicsOK()||!rig.root.visible||canvas.hidden)return;renderer.render(scene,camera);drawLabels()}
function scheduleMotion(from,to){
 stopMotion();
 const token={from,to,start:performance.now(),progress:0};motion=token;rig.project(from);drawLabels();
 function frame(now){
  if(motion!==token)return;
  if(!graphicsOK()||!known()||!rig.root.visible){stopMotion();return}
  const fraction=Number.isFinite(now)?Math.max(0,Math.min(1,(now-token.start)/420)):token.progress;
  const t=Math.max(token.progress,fraction),k=t*t*(3-2*t);token.progress=t;
  rig.animateFrom(token.from,token.to,k);render();
  if(motion!==token)return;
  if(!graphicsOK()||!known()||!rig.root.visible){stopMotion();return}
  if(t<1){raf=requestAnimationFrame(frame);return}
  motion=null;raf=0;rig.project(token.to);if(['die','coupon'].includes(viewName))snapView(viewName);else render();sync(ctrl.view())
 }
 raf=requestAnimationFrame(frame)
}
function stopMotion(){const pending=raf;motion=null;raf=0;if(pending)cancelAnimationFrame(pending)}
function fmt(n,d=3){return Math.abs(n)<.5*10**(-d)?(0).toFixed(d):n.toFixed(d)}
function drawOverlay(s){
 if(!model||!s)return;const ctx=overlay.getContext('2d'),w=overlay.width,h=overlay.height,style=getComputedStyle(document.documentElement),get=x=>style.getPropertyValue(x).trim(),gold=get('--gold'),teal=get('--teal'),ink=get('--ink'),bg=get('--model'),scale=.43,X=x=>w/2+x*scale,Y=y=>h/2-y*scale;
 const data=model.observe(s);ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.lineWidth=1;ctx.strokeStyle=get('--grid');for(let i=-750;i<=750;i+=250){ctx.beginPath();ctx.moveTo(X(i),34);ctx.lineTo(X(i),h-36);ctx.stroke()}for(let i=-500;i<=500;i+=250){ctx.beginPath();ctx.moveTo(30,Y(i));ctx.lineTo(w-30,Y(i));ctx.stroke()}
 ctx.font='700 15px Century, sans-serif';ctx.fillStyle=ink;ctx.fillText(canObserve(s)?'Modeled VAS overlay · synthetic':'Reconstructed last modeled geometry · not live camera',18,24);
 const circle=(p,r,color)=>{ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(X(p.xUm),Y(p.yUm),r*scale,0,Math.PI*2);ctx.stroke()};
 const cross=(p,color)=>{ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(X(p.xUm)-8,Y(p.yUm));ctx.lineTo(X(p.xUm)+8,Y(p.yUm));ctx.moveTo(X(p.xUm),Y(p.yUm)-8);ctx.lineTo(X(p.xUm),Y(p.yUm)+8);ctx.stroke()};
 for(const p of science.solver.pads){circle(p,science.solver.padRadiusUm,gold);ctx.fillStyle=gold;ctx.fillText(p.id,X(p.xUm)+25,Y(p.yUm)-14)}for(const p of data.centers)circle(p,science.solver.bumpRadiusUm,teal);for(const p of science.solver.fiducials){cross(p,gold);ctx.fillStyle=gold;ctx.fillText(p.id,X(p.xUm)+9,Y(p.yUm)+17)}for(const p of data.fiducials)cross(p,teal);
 ctx.fillStyle=gold;ctx.fillText('Carrier pad / fiducial',17,h-13);ctx.fillStyle=teal;ctx.fillText('Die bump / fiducial',w-205,h-13);
 const line=ctx;line.strokeStyle=ink;line.beginPath();line.moveTo(w-130,h-45);line.lineTo(w-130+100*scale,h-45);line.stroke();line.fillStyle=ink;line.fillText('100 µm',w-130,h-50);
}
function inputFixed(value,lo,hi){if(typeof value!=='string'||!/^[-+]?\d+(?:\.\d{0,3})?$/.test(value))throw Error('Use up to three decimal places.');const negative=value.startsWith('-'),[a,b='']=value.replace(/^[-+]/,'').split('.');const n=Number(a)*1000+Number(b.padEnd(3,'0')),v=negative?-n:n;if(!Number.isSafeInteger(v)||v<lo||v>hi)throw Error('Input outside model range.');return v===0?0:v}
function stageInput(){return {xNm:inputFixed($('pose-x').value,-LIMIT.xyNm,LIMIT.xyNm),yNm:inputFixed($('pose-y').value,-LIMIT.xyNm,LIMIT.xyNm),thetaMdeg:inputFixed($('pose-t').value,-LIMIT.thetaMdeg,LIMIT.thetaMdeg)}}
const opts=()=>({step:Number($('jog-step').value),sign:Number($('jog-sign').value)});
function dispatch(a){
 if(!ctrl||motion){text('action-status','Wait for the current physical model motion.');return}
 const r=ctrl.dispatch(a);lastAction={action:a,accepted:r.ok,error:r.error??null};text('action-status',r.ok?'Recorded '+a.type+' in exact operator journal.':r.error);return r;
}
function sync(v){
 if(consentedGeneration!==v.generation){$('replace-confirm').checked=false;importConsent=null;consentedGeneration=null}
 const s=v.session.snapshot,visible=!!s&&!v.session.invalid&&!v.session.unknown&&graphicsOK()&&v.healthy,author=v.writer&&!motion;
 text('authority',v.fault?'Fault · reload required':v.writer?'Exclusive writer · exact session':v.waiting?'Waiting for lease':v.blockedAfterLoss?'Graphics restored · explicit lease required':'Inspection only');
 text('persistence-status',v.session.unknown?'Storage unknown; no current projection or export.':v.session.invalid?'Invalid known raw; exact UTF-16LE forensic export only until separate repair consent.':v.session.raw===null?'Known empty journal, no prior stored bytes.':v.session.failed?'Last confirmed bytes retained; no writer. Reload required.':'Exact stored session available.');
 text('revision',s?'Revision '+s.revision:'Revision —');$('model-empty').hidden=visible;canvas.hidden=!visible;overlay.hidden=!visible;rig.root.visible=visible;
 if(!visible){stopMotion();lastSnapshot=null;labels.hidden=true;labels.querySelectorAll('span').forEach(e=>e.hidden=true);text('model-empty',v.session.unknown?'Current storage state is unknown. Reload required.':v.session.invalid?'Invalid journal: model and report withheld.':v.fault?'Authority unavailable; model withheld.':'Source graphics unavailable.');text('optics-state','—');text('arm-state','—');text('custody','—');text('dry-gap','—');text('correction','No current source state.');text('z-readout','—');text('report-summary','No current report projection.');text('overlay-note','No current state.');text('alternate-result','');$('pairs').replaceChildren();text('reserve','—');$('pose-x').dataset.inputDigest='';for(const id of ['pose-x','pose-y','pose-t'])$(id).value='';text('ray-status','Model input unavailable.');lastRay=null;lastAction=null;if(v.fault||v.session.unknown)text('action-status','Current state unavailable. No operator mutation; reload required.')}
 else{
  const changed=lastSnapshot&&JSON.stringify(lastSnapshot)!==JSON.stringify(s);
  const movement=changed&&['armDown','opticsParked','aligned','clearanceUm','input'].some(k=>JSON.stringify(lastSnapshot[k])!==JSON.stringify(s[k]));
  if(movement&&v.writer&&!s.hold&&!motion)scheduleMotion(lastSnapshot,s);else if(!motion){rig.project(s);render()}
  lastSnapshot=s;
  const d=model.observe(s),i=rig.inspect(s);
  text('optics-state',s.opticsParked?'Parked':'Overlay');text('arm-state',s.armDown?'Lowered (dry)':'Raised');text('custody','Tool / stage');text('dry-gap',s.armDown?motion?'Moving…':fmt(i.bodyGapM*1e6,1)+' µm *':'Arm raised');
  text('correction',d.correction?'Inverse correction ΔX '+fmt(d.correction.xUm)+' µm, ΔY '+fmt(d.correction.yUm)+' µm, θ '+fmt(d.correction.deg)+'°; fit RMS '+fmt(d.correction.rmsUm,6)+' µm.':'Observed input ΔX '+fmt(d.measured.xUm)+' µm, ΔY '+fmt(d.measured.yUm)+' µm, θ '+fmt(d.measured.deg)+'°.');
  text('z-readout','Nominal source-stage drop '+fmt(s.clearanceUm/1000,1)+' mm *; '+(s.clearanceUm===LIMIT.zMinUm?'nominal dry position':'extra dry clearance.'));
  if(!s.input||$('pose-x').dataset.inputDigest!==JSON.stringify(s.input)){const hash=JSON.stringify(s.input);$('pose-x').dataset.inputDigest=hash;$('pose-x').value=String(s.input.xNm/1000);$('pose-y').value=String(s.input.yNm/1000);$('pose-t').value=String(s.input.thetaMdeg/1000)}
  $('pairs').replaceChildren(...d.connections.map(c=>{const tr=document.createElement('tr');for(const item of [c.bumpId+' → '+c.padId,fmt(c.distanceUm),fmt(c.overlapFraction*100,1)+'%',c.status]){const td=document.createElement('td');td.textContent=item;tr.append(td)}return tr}));
  if(s.report){const report=model.diagnostic(s.report),n=report.live.connections.filter(c=>c.status==='geometric-pass').length;text('report-summary','Saved dry input receipt r'+s.report.revision+' (session r'+s.report.sessionRevision+'): current runtime '+n+'/5 geometric passes, E '+report.live.connections.find(c=>c.bumpId==='E').status+'. Historical receipt; no bond or conductive edge.')}
  else text('report-summary','No dry input receipt.');
  text('overlay-note',canObserve(s)?'Active modeled optical comparison. No camera measurements.':'Reconstructed geometry for inspection; no live camera or optical acquisition.');
  if($('alternate').checked){const x=model.observe(s,{counterfactual:true});text('alternate-result','Counterfactual only, E defect omitted: '+x.connections.filter(c=>c.status==='geometric-pass').length+'/5 modeled passes. Same real virtual specimen unchanged.')}else text('alternate-result','');
  text('reserve',(LIMIT.events-s.revision)+' event slots remain; '+terminalSteps(s)+' ordered motion/control steps to terminal pose.'+(s.hold?' Graphics hold.':''));
  drawOverlay(s);
 }
 const active=author&&!motion&&visible,permit=a=>active&&model.permitted(s,a),toggle=(id,a,label)=>{text(id,label);$(id).disabled=!permit(a)};
 const actionS=s??{};
 toggle('light',{type:'light',on:!actionS.light},actionS.light?'Virtual viewing light off':'Virtual viewing light on');
 toggle('align',{type:'align'},'Align fiducials');toggle('optics',{type:actionS.opticsParked?'restore-optics':'park-optics'},actionS.opticsParked?'Restore optics':'Park optics');toggle('arm',{type:actionS.armDown?'raise-arm':'lower-arm'},actionS.armDown?'Raise arm':'Lower arm (dry)');
 toggle('record',{type:'record'},'Record dry geometry');toggle('recover',{type:'recover'},'Recover held pose');
 $('return-step').disabled=!s||!terminalAction(s)||!permit(terminalAction(s));$('lease').disabled=!v.healthy||v.writer||v.waiting||!!v.fault;
 $('set-pose').disabled=!active||!canObserve(s);for(const id of ['pose-x','pose-y','pose-t'])$(id).disabled=$('set-pose').disabled;for(const b of q('[data-jog]'))b.disabled=!permit({type:'jog',axis:b.dataset.jog,step:Number(b.dataset.sign)*opts().step});
 $('z-up').disabled=!permit({type:'z',clearanceUm:(s?.clearanceUm??0)+100});$('z-down').disabled=!permit({type:'z',clearanceUm:(s?.clearanceUm??0)-100});
 $('report-json').disabled=$('report-csv').disabled=!visible||!s?.report||!v.session.rawKnown;$('export-raw').disabled=!v.session.rawKnown||v.session.invalid||v.session.raw===null;$('export-forensic').disabled=!v.session.rawKnown||!v.session.invalid||v.session.raw===null;
 if(forensicSaved!==v.session.raw)forensicSaved=null;
 $('replace-confirm').disabled=!v.canReplace||v.session.invalid&&forensicSaved!==v.session.raw;
 text('replace-label',v.session.invalid?'I saved the exact invalid raw and authorize repair.':'I authorize replacing the terminal session with an exact validated archive or an empty session.');
 $('choose-import').disabled=$('new-session').disabled=$('replace-confirm').disabled||!$('replace-confirm').checked||!!motion;
}
function trusted(id,fn){$(id).addEventListener('click',e=>{if(e.isTrusted)try{fn()}catch(err){text('action-status',err.message)}})}
trusted('light',()=>dispatch({type:'light',on:!known()?.light}));trusted('align',()=>dispatch({type:'align'}));trusted('optics',()=>dispatch({type:known()?.opticsParked?'restore-optics':'park-optics'}));trusted('arm',()=>dispatch({type:known()?.armDown?'raise-arm':'lower-arm'}));trusted('record',()=>dispatch({type:'record'}));trusted('set-pose',()=>dispatch({type:'pose',input:stageInput()}));trusted('z-up',()=>dispatch({type:'z',clearanceUm:known().clearanceUm+100}));trusted('z-down',()=>dispatch({type:'z',clearanceUm:known().clearanceUm-100}));trusted('recover',()=>dispatch({type:'recover'}));trusted('return-step',()=>dispatch(terminalAction(known())));trusted('lease',()=>ctrl.retry());for(const b of q('[data-jog]'))b.addEventListener('click',e=>{if(e.isTrusted)dispatch({type:'jog',axis:b.dataset.jog,step:Number(b.dataset.sign)*opts().step})});
for(const id of ['jog-step','jog-sign','alternate'])$(id).addEventListener('change',()=>{if(ctrl)sync(ctrl.view())});
$('show-labels').addEventListener('change',drawLabels);
for(const b of q('[data-view]'))b.addEventListener('click',e=>{if(e.isTrusted)snapView(b.dataset.view)});
trusted('focus',()=>{const active=document.body.dataset.modelFocus==='true';document.body.dataset.modelFocus=String(!active);text('focus',active?'Enlarge model':'Return to bench');window.scrollTo(0,0);requestAnimationFrame(scaleView)});
function download(data,name,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function guardedExport(fn){if(!ctrl?.verifyCurrentForExport()){text('action-status','Exact current storage not available; download refused.');return}fn(ctrl.view().session)}
trusted('export-raw',()=>guardedExport(s=>{if(!s.invalid&&s.raw!==null)download(s.raw,'08-04-session.json','application/json')}));
trusted('export-forensic',()=>guardedExport(s=>{if(s.invalid&&s.raw!==null){download(forensicUTF16LE(s.raw),'08-04-invalid-raw-utf16le.bin','application/octet-stream');forensicSaved=s.raw;sync(ctrl.view())}}));
trusted('report-json',()=>guardedExport(s=>{if(s.snapshot?.report)download(JSON.stringify(model.diagnostic(s.snapshot.report),null,2),'08-04-dry-geometric-diagnostic.json','application/json')}));
trusted('report-csv',()=>guardedExport(s=>{if(s.snapshot?.report){const csv=model.reportCSV(s.snapshot.report).trimEnd().split('\n');csv[0]+=',solver_sha256,scope,physical_bond,conductive_edge,material_modified,measured_electrical_continuity';for(let i=1;i<csv.length;i++)csv[i]+=','+ORIGINAL.solver.sha256+',synthetic dry geometry,false,null,false,false';download(csv.join('\n')+'\n','08-04-dry-geometric-diagnostic.csv','text/csv')}}));
$('replace-confirm').addEventListener('change',e=>{if(!ctrl)return;if(e.isTrusted&&$('replace-confirm').checked&&!$('replace-confirm').disabled)consentedGeneration=ctrl.view().generation;else{$('replace-confirm').checked=false;ctrl.cancelConsent();importConsent=null;consentedGeneration=null}sync(ctrl.view())});
function token(){if(!$('replace-confirm').checked||consentedGeneration!==ctrl.view().generation||motion)throw Error('Explicit current confirmation required.');return ctrl.importToken({repairInvalid:ctrl.view().session.invalid})}
function replace(raw,t){if(!$('replace-confirm').checked||consentedGeneration!==ctrl.view().generation){ctrl.cancelConsent();throw Error('Confirmation withdrawn.')}const r=ctrl.replace(raw,t,true);$('replace-confirm').checked=false;importConsent=null;sync(ctrl.view());text('action-status',r.ok?'Exact validated session restored.':r.error)}
trusted('choose-import',()=>{importConsent=token();$('import-file').value='';$('import-file').click()});
$('import-file').addEventListener('change',async e=>{const t=importConsent,f=e.target.files?.[0];if(!t||!f)return;try{if(f.size>LIMIT.rawChars*4)throw Error('Import too large.');const b=new Uint8Array(await f.arrayBuffer());const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);if(raw.length>LIMIT.rawChars)throw Error('Import too large.');replace(raw,t)}catch(err){ctrl.cancelConsent();importConsent=null;text('action-status',err.message)}});
$('import-file').addEventListener('cancel',()=>{ctrl?.cancelConsent();importConsent=null});
trusted('new-session',()=>replace(model.serialize([]),token()));
function handleStorage(e){
 if(!ctrl||!e?.isTrusted||(e.key!==KEY&&e.key!==null))return;
 // A genuinely identified other area is not this instrument's storage.
 if(capturedStorageArea&&e.storageArea&&e.storageArea!==capturedStorageArea)return;
 let area;
 try{area=window.localStorage}catch{ctrl.storageUnavailable('Local storage getter denied during relevant event; current state unknown. Reload.');return}
 if(!area||capturedStorageArea&&area!==capturedStorageArea){ctrl.storageUnavailable('Local storage area changed; current state unknown. Reload.');return}
 capturedStorageArea=area;
 if(localStorageEvent(e,area))ctrl.observeStorage(e);
}
window.addEventListener('storage',handleStorage);
window.addEventListener('pagehide',()=>{stopMotion();ctrl?.close()});
async function start(){
 try{
  [science]=await Promise.all([loadScience()]);const root=await loadOriginal(T);model=createModel(science.solver,science.reference);rig=createRig(T,root,science.solver);
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(dpr());scene=new T.Scene();scene.add(root,new T.HemisphereLight(0xfff5e3,0x9a9790,2.15));const sun=new T.DirectionalLight(0xfff2de,2.3);sun.position.set(.7,1.4,1.0);scene.add(sun);const fill=new T.DirectionalLight(0xd8e2e4,.75);fill.position.set(-.5,.75,-.7);scene.add(fill);
  grid=new T.GridHelper(3,30,0x9f9176,0xb8ad96);grid.position.y=-.0003;grid.material.transparent=true;grid.material.opacity=.36;scene.add(grid);
  camera=new T.OrthographicCamera(-1,1,1,-1,.00015,20);orbit=new OrbitControls(camera,canvas);orbit.minZoom=.3;orbit.maxZoom=25;orbit.enableDamping=false;orbit.addEventListener('change',()=>{render();if(camera)scaleView()});
  sourceReady=true;text('source-status','Original GLB, solver, reference and interaction contract verified · same-body metric model');
  try{capturedStorageArea=window.localStorage}catch{/* controller read will revoke unknown state */}
  ctrl=createController({model,storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},locks:navigator.locks,probe:graphicsOK,notify:sync});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stopMotion();ctrl.loss();text('action-status','Actual graphics context lost. Writer released; no further ray or control writes.')});
  canvas.addEventListener('webglcontextrestored',()=>{if(!graphicsOK())return;sync(ctrl.view());ctrl.rendered();text('action-status','Graphics restored. Request writer and explicit recovery before further motion.')});
  let press=null;canvas.addEventListener('pointerdown',e=>{if(e.isTrusted)press=[e.clientX,e.clientY]});canvas.addEventListener('pointercancel',()=>press=null);canvas.addEventListener('pointerup',e=>{
   if(!e.isTrusted||!press||Math.hypot(e.clientX-press[0],e.clientY-press[1])>5||motion||!known()||!graphicsOK()){press=null;return}press=null;const hit=rayAt(e.clientX,e.clientY),a=command(hit?.kind,known(),opts());if(!a){lastRay={hit,accepted:false,action:null};text('ray-status','First surface: '+(hit?.name??'none')+'; no control action.');return}const r=dispatch(a);lastRay={hit,action:a,accepted:!!r?.ok};text('ray-status',hit.name+' → '+a.type+' · '+(r?.ok?'recorded':'refused'));
  });
  new ResizeObserver(()=>scaleView()).observe(panel);document.fonts?.ready.then(drawLabels);snapView('overall');setTheme();sync(ctrl.view());await ctrl.rendered();
  text('action-status',ctrl.view().writer?'Ready. Raise/overlay configuration, same two inert bodies.':'Inspection only until exclusive writer available.');
 }catch(e){sourceReady=false;canvas.hidden=true;overlay.hidden=true;labels.hidden=true;buttons.forEach(b=>b.disabled=true);text('source-status','Source or graphics unavailable: '+e.message);text('model-empty','Source verification or graphics failure; no writer or projected state.');text('action-status','No storage mutation or fallback.');if(ctrl)ctrl.fail(e.message)}
}
Object.defineProperty(globalThis,'__fineplacerInspection',{value:()=>({ready:sourceReady&&!!ctrl,authority:ctrl?.view()??null,motion:!!motion,poseVisible:!!rig?.root.visible&&!canvas.hidden,theme:theme(),lastRay,lastAction,actual:known()&&rig?.root.visible?rig.inspect(known()):null,targets:projectedAnchors(),labelLayout:labels.hidden?null:labelLayout,camera:camera?{view:viewName,orthographic:camera.isOrthographicCamera,horizontalWidthM:(camera.right-camera.left)/camera.zoom,position:camera.position.toArray(),target:orbit.target.toArray(),zoom:camera.zoom}:null,canvas:{width:canvas.width,height:canvas.height,clientWidth:canvas.clientWidth,clientHeight:canvas.clientHeight,visible:!canvas.hidden}}),writable:false});
start();
