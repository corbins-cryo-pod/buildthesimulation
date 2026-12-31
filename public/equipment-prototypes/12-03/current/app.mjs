import * as T from '/vendor/three/three.module.js';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {createCodec,createCustody,KEY,sourceStorageEvent} from './session.mjs';
import {createPlanes} from './phantom-view.mjs';
import {ASSETS,decodeAsset,verifyBytes} from './original-model.mjs';
import {createRig,viewFor} from './rig.mjs';
import {bindStationPointers,guardNativeGL} from './pointer.mjs';
const $=id=>document.getElementById(id),host=$('lsm-host'),canvas=$('lsm-model'),plot=$('plot');
const SOLVER={bytes:4399,sha256:'d6875780e72f9ee9e8b6329b262105e0b7edb7cfdf21b4988475a5613d34d6d1'};
const SRC='/equipment/12-03/solver.mjs';
let departed=false,custody=null,codec=null,planes=null,rig=null,renderer=null,scene=null,camera=null,orbit=null,gl=null,ro=null,proposal=null,pendingRead=null,importGeneration=0,lastHit=null,pointerBinding=null,dropGL=null,live=false,view='whole',asset='direct';
const theme=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
const matte=()=>theme()==='dark'?'#302f2d':'#e8dfce';
const txt=(id,value)=>{$(id).textContent=String(value)};
let area=null,nativeGet=null,nativeSet=null;
try{area=window.localStorage;nativeGet=Storage.prototype.getItem;nativeSet=Storage.prototype.setItem}catch{}
function cleanupSurface(){
 if(ro){ro.disconnect();ro=null}
 const binding=pointerBinding,o=orbit,r=renderer;pointerBinding=null;orbit=null;renderer=null;
 try{if(binding)binding.dispose();else if(o)o.dispose()}
 finally{try{if(o)o.removeEventListener('change',draw);if(r)r.dispose()}
 finally{canvas.removeEventListener('webglcontextlost',onNativeLoss);canvas.removeEventListener('webglcontextrestored',onNativeRestore);if(dropGL){dropGL();dropGL=null}}}
}
function leave(ev){
 if(ev?.isTrusted!==true||ev.currentTarget!==window||departed)return;
 departed=true;custody?.depart();hold('Document departed; reload to reopen the exact virtual record.');
 $('custody').dataset.phase='departed';txt('authority','Document departed');
 window.removeEventListener('storage',onStorage);window.removeEventListener('bts:themechange',onTheme);window.removeEventListener('pagehide',leave,{capture:true});
 cleanupSurface();
}
function onStorage(ev){if(!departed&&custody&&sourceStorageEvent(ev,area)){custody.notifyStorage(ev,area);syncAuthority()}}
window.addEventListener('pagehide',leave,{capture:true});
window.addEventListener('storage',onStorage);
const dig=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
async function fetchExact(path){let res=await fetch(path,{cache:'no-store',credentials:'same-origin'});if(!res.ok)throw Error('Original source unavailable: '+path);return new Uint8Array(await res.arrayBuffer())}
async function verifiedSolver(){
 let b=await fetchExact(SRC);await verifyBytes(b,SOLVER,dig);
 const url=URL.createObjectURL(new Blob([b],{type:'text/javascript'}));
 try{return await import(url)}finally{URL.revokeObjectURL(url)}
}
async function inflateGzip(b){return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
const sourceActions=['orientation','channel','slice','cycle','measure','reset'],exportActions=['download','report','csv','png'];
function disableAll(){
 for(const id of [...sourceActions,...exportActions,'import','new','forensic'])$(id).disabled=true;
 for(const el of document.querySelectorAll('[data-asset],[data-view]'))el.disabled=true;
}
function invalidateImport(){importGeneration++;const old=pendingRead;pendingRead=null;if(old)custody?.discardReplacementRead(old.token)}
function closeConsent(){invalidateImport();proposal=null;if($('consent').open)$('consent').close()}
function hold(why){live=false;pointerBinding?.cancel();if(orbit)orbit.enabled=false;lastHit=null;canvas.hidden=true;$('data').hidden=true;$('plaque').hidden=true;$('hold').hidden=false;txt('hold',why);disableAll();closeConsent()}
function fail(why){hold(why);txt('authority','Unavailable');$('custody').dataset.phase='held'}
function syncAuthority(){
 if(!custody)return;
 const st=custody.status();$('custody').dataset.phase=st.phase;
 txt('authority',st.writer?'Exclusive virtual writer lease':st.phase==='ready'?'Known read-only virtual record':st.phase);
 const normal=st.phase==='ready'&&st.graphics&&!st.departed&&rig&&renderer,replace=(st.phase==='ready'||st.phase==='corrupt')&&st.writer&&rig;
 if(!normal){hold(st.reason??(st.graphics?'Stored record unavailable.':'Graphics unavailable; journal held.'));$('import').disabled=$('new').disabled=!replace;$('forensic').disabled=!(st.phase==='corrupt'&&st.graphics);return false}
 live=true;if(orbit)orbit.enabled=true;canvas.hidden=false;$('hold').hidden=true;$('data').hidden=false;for(const el of document.querySelectorAll('[data-asset],[data-view]'))el.disabled=false;
 for(const id of sourceActions)$(id).disabled=!st.writer;
 $('import').disabled=$('new').disabled=!replace;$('forensic').disabled=true;return true;
}
function labelProjection(){
 if(!lastHit||!live||!rig||lastHit.asset!==asset){$('plaque').hidden=true;return}
 const p=new T.Vector3(...lastHit.point).project(camera);if(Math.abs(p.x)>1||Math.abs(p.y)>1||Math.abs(p.z)>1){$('plaque').hidden=true;return}
 const probe=new T.Raycaster();probe.setFromCamera(new T.Vector2(p.x,p.y),camera);const hit=rig.nearest(probe);
 if(!hit||hit.uuid!==lastHit.uuid){$('plaque').hidden=true;return}
 const box=$('plaque');box.textContent=lastHit.label;box.hidden=false;
 box.style.left=Math.max(8,Math.min(host.clientWidth-box.offsetWidth-8,(p.x+1)*host.clientWidth/2+8))+'px';
 box.style.top=Math.max(8,Math.min(host.clientHeight-box.offsetHeight-8,(1-p.y)*host.clientHeight/2-12))+'px';
}
function draw(){if(!live||!renderer||!camera)return;renderer.render(scene,camera);if(live)labelProjection()}
function fixedView(name){
 if(!live||!camera)return;view=name;const v=viewFor(name),aspect=host.clientWidth/Math.max(1,host.clientHeight),w=Math.max(v.width,v.height*aspect);
 camera.left=-w/2;camera.right=w/2;camera.top=w/aspect/2;camera.bottom=-w/aspect/2;camera.near=v.near;camera.far=v.far;camera.zoom=1;camera.position.fromArray(v.eye);orbit.target.fromArray(v.target);camera.updateProjectionMatrix();orbit.update();camera.updateMatrixWorld(true);pointerBinding?.cancel();draw()
}
function resize(){if(!live||!renderer||!host.clientWidth||!host.clientHeight)return;renderer.setSize(host.clientWidth,host.clientHeight,false);const v=viewFor(view),a=host.clientWidth/host.clientHeight,w=Math.max(v.width,v.height*a);camera.left=-w/2;camera.right=w/2;camera.top=w/a/2;camera.bottom=-w/a/2;camera.updateProjectionMatrix();pointerBinding?.cancel();draw()}
function colorSet(){return theme()==='dark'?{panel:'#302e29',paper:'#252420',base:[35,34,31],signal:[237,224,195],ink:'#f3e9d2',accent:'#c19a61',grid:'#80746a'}:{panel:'#e7dfcf',paper:'#f0e9d9',base:[231,222,206],signal:[57,49,38],ink:'#252522',accent:'#a76d34',grid:'#aca38e'}}
function plotPlane(v){
 const q=v.selected,g=plot.getContext('2d'),[nx,ny]=q.shape,[dx,dy]=q.spacingUm,{width:w,height:h}=plot,C=colorSet(),scale=Math.min((w-60)/(nx*dx),(h-75)/(ny*dy)),sx=dx*scale,sy=dy*scale,x=(w-nx*sx)/2,y=(h+ny*sy)/2-10;
 g.fillStyle=C.panel;g.fillRect(0,0,w,h);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  let u=Math.max(0,Math.min(1,q.values[i+nx*j]-.04));g.fillStyle='rgb('+C.base.map((a,k)=>Math.round(a+(C.signal[k]-a)*u)).join(',')+')';g.fillRect(x+i*sx,y-(j+1)*sy,sx+.1,sy+.1)
 }
 const sel=v.planes.find(z=>z.selected),pt=sel.intersectionIndex;g.strokeStyle=C.grid;g.lineWidth=1;g.strokeRect(x,y-ny*sy,nx*sx,ny*sy);
 g.strokeStyle=C.accent;g.lineWidth=1;g.beginPath();g.moveTo(x+(pt[0]+.5)*sx,y);g.lineTo(x+(pt[0]+.5)*sx,y-ny*sy);g.moveTo(x,y-(pt[1]+.5)*sy);g.lineTo(x+nx*sx,y-(pt[1]+.5)*sy);g.stroke();
 g.strokeStyle=C.ink;g.lineWidth=3;g.beginPath();g.moveTo(w-30-.5*scale,h-18);g.lineTo(w-30,h-18);g.stroke();
 txt('plot-caption',q.orientation+' · '+q.displayAxes[0]+' → / '+q.displayAxes[1]+' ↑ · bar 0.5 µm · authored relative intensity');
}
function profileSvg(channel){
 const el=$('profiles'),ns='http://www.w3.org/2000/svg',C=colorSet(),children=[];
 const make=(tag,a,text)=>{let n=document.createElementNS(ns,tag);for(let[k,v]of Object.entries(a))n.setAttribute(k,v);if(text!==undefined)n.textContent=text;children.push(n)};
 for(const [i,row]of planes.centerLines(channel).entries()){
  const left=88,right=581,y=15+i*80,base=y+51,min=row.coordinateUm[0],max=row.coordinateUm.at(-1),X=v=>left+(v-min)/(max-min)*(right-left),Y=v=>base-(v-.04)*48;
  make('line',{x1:left,y1:base,x2:right,y2:base,stroke:C.grid});make('text',{x:7,y:y+24},row.axis+' µm');
  make('polyline',{points:row.values.map((v,k)=>X(row.coordinateUm[k])+','+Y(v)).join(' '),fill:'none',stroke:C.ink,'stroke-width':1.5});
  if(row.width.crossingsUm){let [a,b]=row.width.crossingsUm;make('line',{x1:X(a),x2:X(b),y1:Y(.54),y2:Y(.54),stroke:C.accent,'stroke-width':2});}
  make('text',{x:left,y:base+23},min.toFixed(2));make('text',{x:right,y:base+23,'text-anchor':'end'},max.toFixed(2));
 }el.replaceChildren(...children);
}
function renderState(){
 if(!syncAuthority())return;const q=custody.snapshot();if(!q){syncAuthority();return}const p=q.plane,v=planes.model(p.orientation,p.fixedIndex,p.channel),r=q.report,C=q.checkpoint;
 $('orientation').value=p.orientation;$('channel').value=p.channel;$('slice').max=String(({XY:31,XZ:37,YZ:41})[p.orientation]-1);$('slice').value=String(p.fixedIndex);
 txt('slice-label',String(p.fixedIndex)+' / '+$('slice').max);txt('sequence','Journal events '+q.sequence);txt('grid','41 × 37 × 31 · 0.10 / 0.12 / 0.20 µm');txt('plane',p.orientation+' · '+p.channel);txt('fixed',p.fixedAxis+' = '+p.fixedCoordinateUm.toFixed(2)+' µm');txt('cross',v.crossUm.map(x=>x.toFixed(2)).join(' / ')+' µm');
 for(const [i,id]of ['width-x','width-y','width-z'].entries()){let a=r?.widths[i];txt(id,!a?'No current report':a.widthUm===null?'Unresolved at background':a.widthUm.toFixed(6)+' µm')}
 txt('revision',r?String(r.revision):'No current report');$('download').disabled=false;for(const id of ['report','csv','png'])$(id).disabled=!r;
 if(q.sequence>=512)for(const id of sourceActions)$(id).disabled=true;
 plotPlane(v);profileSvg(p.channel);rig.refresh(v,theme());draw();
}
function act(type,payload=null){if(!custody||!live)return;try{if(custody.dispatch({type,payload})){invalidateImport();txt('status',type==='measure'?'Computed original analytic center widths.':'Virtual record updated.');renderState()}else syncAuthority()}catch(e){txt('status',e.message);renderState()}}
for(const node of document.querySelectorAll('[data-asset]'))node.addEventListener('click',e=>{if(e.isTrusted!==true||!live)return;asset=node.dataset.asset;rig.choose(asset);for(const x of document.querySelectorAll('[data-asset]'))x.setAttribute('aria-pressed',String(x===node));txt('asset-label',asset==='direct'?'Original direct metric source':asset==='history'?'Historical detailed source · passive':'Detached 3D phantom · 0.040 m per µm');lastHit=null;fixedView(asset==='phantom'?'phantom':'whole')});
for(const node of document.querySelectorAll('[data-view]'))node.addEventListener('click',e=>{if(e.isTrusted===true&&live)fixedView(asset==='phantom'?'phantom':node.dataset.view)});
for(const id of ['orientation','channel'])$(id).addEventListener('change',e=>{if(e.isTrusted===true)act(id,e.target.value)});
$('slice').addEventListener('change',e=>{if(e.isTrusted===true)act('slice',e.target.valueAsNumber)});
for(const id of ['cycle','measure','reset'])$(id).addEventListener('click',e=>{if(e.isTrusted===true)act(id)});
function download(b,name,mime){const u=URL.createObjectURL(b instanceof Blob?b:new Blob([b],{type:mime}));const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
$('download').addEventListener('click',e=>{if(e.isTrusted!==true)return;const x=custody?.exportJournal();if(x)download(x,'12-03-analytic-journal.json','application/json')});
$('report').addEventListener('click',e=>{if(e.isTrusted!==true)return;const x=custody?.exportReport();if(x)download(JSON.stringify(x,null,2),'12-03-analytic-report.json','application/json')});
$('csv').addEventListener('click',e=>{if(e.isTrusted!==true)return;try{let x=custody?.exportCSV();if(x)download(x,'12-03-analytic-plane.csv','text/csv')}catch(e){txt('status',e.message)}});
$('png').addEventListener('click',e=>{if(e.isTrusted!==true)return;const guard=custody?.captureGuard(),b=custody?.snapshot();if(!guard||!b?.report)return;const stamp=JSON.stringify(b.report);plot.toBlob(x=>{if(!x||!custody?.matchesGuard(guard))return;const now=custody.snapshot();if(now?.report&&now.sequence===b.sequence&&JSON.stringify(now.report)===stamp)download(x,'12-03-analytic-plane.png','image/png')},'image/png')});
$('forensic').addEventListener('click',e=>{if(e.isTrusted!==true)return;let x=custody?.forensic();if(x)download(x,'12-03-unvalidated-exact.utf16le','application/octet-stream')});
function offerProposal(t){
 if(!t)return;proposal=t;txt('consent-text','Replace the exact stored virtual journal with '+t.sequence+' typed events? No microscope operation or data acquisition.');try{$('consent').showModal();$('cancel').focus()}catch(error){custody?.cancelReplacement(t);proposal=null;throw error}
}
function proposed(bytes){try{const t=custody?.prepareReplacement(bytes);if(t)offerProposal(t);else syncAuthority()}catch(e){txt('replace-status',e.message)}}
function supersedeProposal(){invalidateImport();if(proposal){custody?.cancelReplacement(proposal);closeConsent()}}
async function onImportSelection(e){
 const input=$('import');if(e.isTrusted!==true||e.currentTarget!==input||e.target!==input||departed)return;
 supersedeProposal();const f=input.files[0];input.value='';if(!f)return;
 if(f.size>131072){txt('replace-status','File exceeds journal limit.');return}
 const token=custody?.beginReplacementRead();if(!token)return;
 const request={generation:importGeneration,token};pendingRead=request;
 try{
  const bytes=new Uint8Array(await f.arrayBuffer());
  if(departed||pendingRead!==request||request.generation!==importGeneration)return;
  const t=custody.prepareReplacementFromRead(token,bytes);if(departed||pendingRead!==request||request.generation!==importGeneration)return;
  if(t)offerProposal(t);pendingRead=null;
 }catch(error){
  if(departed||pendingRead!==request||request.generation!==importGeneration)return;
  pendingRead=null;custody?.discardReplacementRead(token);txt('replace-status',error.message)
 }
}
function onChooserIntent(e){const input=$('import');if(e.isTrusted===true&&e.currentTarget===input&&e.target===input&&!departed)supersedeProposal()}
$('import').addEventListener('click',onChooserIntent);
$('import').addEventListener('change',onImportSelection);
$('import').addEventListener('cancel',onChooserIntent);
$('new').addEventListener('click',e=>{if(e.isTrusted===true&&!departed&&codec){supersedeProposal();proposed(new TextEncoder().encode(codec.blankRaw()))}});
$('cancel').addEventListener('click',e=>{if(e.isTrusted===true&&proposal){custody?.cancelReplacement(proposal);closeConsent()}});
$('consent').addEventListener('cancel',e=>{if(e.isTrusted===true){invalidateImport();if(proposal){custody?.cancelReplacement(proposal);proposal=null}}});
$('affirm').addEventListener('click',e=>{if(e.isTrusted!==true||!proposal)return;const t=proposal;closeConsent();const ok=custody?.confirmReplacement(t);txt('replace-status',ok?'Exact journal replacement complete.':'Replacement refused; current custody unavailable.');renderState()});
function onTheme(){if(!departed&&live)renderState()}
window.addEventListener('bts:themechange',onTheme);
function frame(){let r=canvas.getBoundingClientRect();return [asset,r.x,r.y,r.width,r.height,...camera.matrixWorld.elements,...camera.projectionMatrix.elements]}
function pick(e){
 if(!live||asset==='phantom'||document.elementFromPoint(e.clientX,e.clientY)!==canvas||e.target!==canvas)return null;
 const r=canvas.getBoundingClientRect();if(r.width<=0||r.height<=0)return null;
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.x)/r.width-1,1-2*(e.clientY-r.y)/r.height),camera);return rig.nearest(ray)
}
function bindPointers(){
 pointerBinding=bindStationPointers(orbit,canvas,{
  live:()=>live&&!departed,frame,pick,
  select(now){lastHit=now;txt('feature',now.label+' · '+now.name);if(now.source&&now.asset==='direct'&&now.action==='cycle')act('cycle');draw()}
 });
}
function onNativeLoss(e){if(departed||e.isTrusted!==true||e.currentTarget!==canvas||e.target!==canvas||gl?.canvas!==canvas||gl.isContextLost()!==true)return;e.preventDefault();if(custody?.lost())hold('Native graphics context lost; exact journal held.')}
function onNativeRestore(e){if(departed||e.isTrusted!==true||e.currentTarget!==canvas||e.target!==canvas||gl?.canvas!==canvas||gl.isContextLost()!==false)return;if(custody?.restored()&&syncAuthority()){resize();renderState()}else syncAuthority()}
async function boot(){
 disableAll();if(!area||!nativeGet||!nativeSet||!crypto?.subtle)return fail('Native storage or source verification unavailable.');
 try{
  const [solver,d,h]=await Promise.all([verifiedSolver(),fetchExact(ASSETS.direct.path).then(b=>decodeAsset('direct',b,dig,inflateGzip)),fetchExact(ASSETS.history.path).then(b=>decodeAsset('history',b,dig,inflateGzip))]);if(departed)return;
  codec=createCodec(solver);planes=createPlanes(solver);custody=createCustody(codec,{read:()=>nativeGet.call(area,KEY),write:v=>nativeSet.call(area,KEY,v)},why=>{hold(why);queueMicrotask(syncAuthority)});if(!custody.init()||departed)return syncAuthority();
  if(document.fonts)await document.fonts.ready;if(departed)return;
  dropGL=guardNativeGL(canvas,()=>gl);renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.8));gl=renderer.getContext();if(gl?.canvas!==canvas||gl.isContextLost())throw Error('Exact native graphics context unavailable.');
  scene=new T.Scene();scene.background=new T.Color(matte());scene.add(new T.HemisphereLight(0xffffff,0x756c60,2.6));const key=new T.DirectionalLight(0xfff1d8,2.3);key.position.set(2,3,3);scene.add(key);
  camera=new T.OrthographicCamera(-1,1,1,-1,.00004,15);
  orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.5;orbit.maxZoom=10;orbit.addEventListener('change',draw);
  rig=createRig(T,d,h,plot);scene.add(rig.root);
  // Preserve the shared BTS theme attachment, then install outer exact current
  // authority/matte guard so shared queued RAF cannot render stale records.
  window.BTSViewer?.attach(renderer);const shared=renderer.render.bind(renderer);
  renderer.render=(s,c)=>{if(s!==scene||c!==camera||departed||!live||!custody)return;const st=custody.status();if(st.phase!=='ready'||!st.graphics||gl.isContextLost()){if(live)hold(st.reason??'Graphics or current journal unavailable.');return}scene.background.set(matte());renderer.setClearColor(matte(),1);return shared(s,c)};
  canvas.addEventListener('webglcontextlost',onNativeLoss);canvas.addEventListener('webglcontextrestored',onNativeRestore);
  bindPointers();ro=new ResizeObserver(resize);ro.observe(host);
  if(syncAuthority()){resize();fixedView('whole');renderState()}
  if(navigator.locks?.request){
   navigator.locks.request(KEY,{mode:'exclusive',ifAvailable:true},async lock=>{
    if(!lock||departed){if(!departed)syncAuthority();return}
    await new Promise(resolve=>{if(!custody.grantWriter(resolve))resolve();syncAuthority();if(live)renderState()});
   }).catch(()=>{if(!departed)syncAuthority()});
  }
 }catch(e){if(custody)custody.depart();fail('Original source validation or graphics unavailable: '+e.message);cleanupSurface()}
}
boot();
