import * as T from '/vendor/three/three.module.js';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {createCodec,createCustody,KEY,LIMIT,sourceStorageEvent} from './session.mjs';
import {ASSETS,SOLVER,TEXTURE,decodeAsset,verifyBytes} from './original-model.mjs';
import {createRig,viewFor} from './rig.mjs';
import {bindStationPointers,guardNativeGL} from './pointer.mjs';
import {ENVELOPE} from './slicing.mjs';
const $=id=>document.getElementById(id),host=$('f4-host'),canvas=$('f4-model'),plot=$('slice-plot'),oldPlot=$('clearance-plot');
let departed=false,startupInvalidated=false,bootCaptured=false,bootRaw=null,custody=null,codec=null,rig=null,renderer=null,scene=null,camera=null,orbit=null,gl=null,ro=null,proposal=null,pendingRead=null,importGeneration=0,lastHit=null,pointerBinding=null,dropGL=null,bitmap=null,texture=null,live=false,surfaceReady=false,poseChosen=false,view='whole',asset='direct';
const theme=()=>document.documentElement.dataset.theme==='dark'?'dark':'light',matte=()=>theme()==='dark'?'#302f2d':'#e8dfce',txt=(id,v)=>{$(id).textContent=String(v)};
let area=null,nativeGet=null,nativeSet=null;
try{area=window.localStorage;nativeGet=Storage.prototype.getItem;nativeSet=Storage.prototype.setItem}catch{}
function cleanupSurface(){
 if(ro){ro.disconnect();ro=null}
 const binding=pointerBinding,o=orbit,r=renderer,g=rig,b=bitmap,t=texture;pointerBinding=null;orbit=null;renderer=null;rig=null;bitmap=null;texture=null;
 try{if(binding)binding.dispose();else if(o)o.dispose()}
 finally{try{if(o)o.removeEventListener('change',draw);if(g)g.dispose();else t?.dispose();if(r)r.dispose()}
 finally{b?.close();canvas.removeEventListener('webglcontextlost',onNativeLoss);canvas.removeEventListener('webglcontextrestored',onNativeRestore);if(dropGL){dropGL();dropGL=null}}}
}
function leave(e){
 if(e?.isTrusted!==true||e.currentTarget!==window||departed)return;
 departed=true;startupInvalidated=true;custody?.depart();hold('Document departed; reload to reopen the exact virtual record.');
 $('custody').dataset.phase='departed';txt('authority','Document departed');
 window.removeEventListener('storage',onStorage);window.removeEventListener('bts:themechange',onTheme);window.removeEventListener('pagehide',leave,{capture:true});
 cleanupSurface()
}
function onStorage(e){
 if(departed||!sourceStorageEvent(e,area))return;
 if(custody){custody.notifyStorage(e,area);syncAuthority()}
 else if(bootCaptured){startupInvalidated=true;fail('Stored bytes changed during source initialization. Reload to reopen.')}
}
window.addEventListener('pagehide',leave,{capture:true});window.addEventListener('storage',onStorage);
function startupCurrent(){
 if(departed||startupInvalidated||!bootCaptured)return false;
 if(custody)return !['held','departed'].includes(custody.status().phase);
 try{if(nativeGet.call(area,KEY)===bootRaw)return true}catch{}
 startupInvalidated=true;fail('Stored bytes changed or became unavailable during source initialization. Reload to reopen.');return false
}
const dig=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
async function fetchExact(path){let r=await fetch(path,{cache:'no-store',credentials:'same-origin'});if(!r.ok||r.redirected)throw Error('Original source unavailable: '+path);return new Uint8Array(await r.arrayBuffer())}
async function verifiedSolver(){
 const b=await fetchExact(SOLVER.path);await verifyBytes(b,SOLVER,dig);if(!startupCurrent())throw Error('Source initialization departed.');
 const url=URL.createObjectURL(new Blob([b],{type:'text/javascript'}));
 try{return await import(url)}finally{URL.revokeObjectURL(url)}
}
async function inflateGzip(b){return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
const sourceActions=['clearance-select','clearance-cycle','clearance-inspect','clearance-reset','slice-orientation','slice-spacing','slice-placement','slice-elevation','slice-support','slice-index','slice-next','slice-inspect','slice-reset'];
const exportActions=['download','clearance-report','slice-report','csv','png'];
const assetViews={direct:['whole','cabinet','front','rear','detached'],history:['whole','cabinet','front','rear'],build:['build'],coupon:['coupon']};
function disableAll(){
 for(const id of [...sourceActions,...exportActions,'import','new','forensic'])$(id).disabled=true;
 for(const e of document.querySelectorAll('[data-asset],[data-view]'))e.disabled=true
}
function invalidateImport(){importGeneration++;const old=pendingRead;pendingRead=null;if(old)custody?.discardReplacementRead(old.token)}
function closeConsent(){invalidateImport();proposal=null;if($('consent').open)$('consent').close()}
function hold(why){live=false;surfaceReady=false;pointerBinding?.cancel();if(orbit)orbit.enabled=false;lastHit=null;canvas.hidden=true;$('data').hidden=true;$('plaque').hidden=true;$('hold').hidden=false;txt('hold',why);disableAll();closeConsent()}
function fail(why){hold(why);txt('authority','Unavailable');$('custody').dataset.phase='held'}
// The custody controller calls this only after permanent retirement and
// releasing its writer. Publish that terminal status even when GL is lost;
// the normal authority synchronizer intentionally avoids storage while lost.
function retireSurface(why){$('custody').dataset.phase='held';txt('authority','held');hold(why);queueMicrotask(syncAuthority)}
function viewButtons(){for(const el of document.querySelectorAll('[data-view]'))el.disabled=!live||!assetViews[asset].includes(el.dataset.view)}
function syncAuthority(){
 if(!custody)return;
 if(gl?.isContextLost()){hold('Native graphics context unavailable; exact journal held.');return false}
 const st=custody.status();$('custody').dataset.phase=st.phase;txt('authority',st.writer?'Exclusive virtual writer lease':st.phase==='ready'?'Known read-only virtual record':st.phase);
 const normal=st.phase==='ready'&&st.graphics&&!st.departed&&rig&&renderer,replace=(st.phase==='ready'||st.phase==='corrupt')&&st.writer&&rig&&renderer;
 if(!normal){hold(st.reason??(st.graphics?'Stored record unavailable.':'Graphics unavailable; journal held.'));$('import').disabled=$('new').disabled=!replace;$('forensic').disabled=!(st.phase==='corrupt'&&st.graphics&&rig&&renderer);return false}
 live=true;if(orbit)orbit.enabled=true;canvas.hidden=false;$('hold').hidden=true;$('data').hidden=false;for(const el of document.querySelectorAll('[data-asset]'))el.disabled=false;viewButtons();
 for(const id of sourceActions)$(id).disabled=!st.writer;
 $('import').disabled=$('new').disabled=!replace;$('forensic').disabled=true;return true
}
function labelProjection(){
 if(!lastHit||!live||!rig||lastHit.asset!==asset){$('plaque').hidden=true;return}
 const p=new T.Vector3(...lastHit.point).project(camera);if(Math.abs(p.x)>1||Math.abs(p.y)>1||Math.abs(p.z)>1){$('plaque').hidden=true;return}
 const probe=new T.Raycaster();probe.setFromCamera(new T.Vector2(p.x,p.y),camera);const hit=rig.nearest(probe);
 if(!hit||hit.uuid!==lastHit.uuid){$('plaque').hidden=true;return}
 const box=$('plaque');box.textContent=lastHit.label;box.hidden=false;
 box.style.left=Math.max(8,Math.min(host.clientWidth-box.offsetWidth-8,(p.x+1)*host.clientWidth/2+8))+'px';
 box.style.top=Math.max(8,Math.min(host.clientHeight-box.offsetHeight-8,(1-p.y)*host.clientHeight/2-12))+'px'
}
function draw(){if(!surfaceReady||!live||!renderer||!camera)return;renderer.render(scene,camera);if(live)labelProjection()}
function fixedView(name){
 if(!live||!camera||!assetViews[asset].includes(name))return;view=name;poseChosen=true;const v=viewFor(name),a=host.clientWidth/Math.max(1,host.clientHeight),safe=a||1,w=Math.max(v.width,v.height*safe);
 camera.left=-w/2;camera.right=w/2;camera.top=w/safe/2;camera.bottom=-w/safe/2;camera.near=v.near;camera.far=v.far;camera.zoom=1;camera.position.fromArray(v.eye);orbit.target.fromArray(v.target);camera.updateProjectionMatrix();orbit.update();camera.updateMatrixWorld(true);pointerBinding?.cancel();draw()
}
function resize(){
 if(!live||!renderer||!host.clientWidth||!host.clientHeight)return;renderer.setSize(host.clientWidth,host.clientHeight,false);const v=viewFor(view),a=host.clientWidth/host.clientHeight,w=Math.max(v.width,v.height*a);camera.left=-w/2;camera.right=w/2;camera.top=w/a/2;camera.bottom=-w/a/2;camera.updateProjectionMatrix();pointerBinding?.cancel();draw()
}
const colors=()=>theme()==='dark'?{bg:'#302e29',ink:'#f3e9d2',line:'#cab38d',part:'#81aa9b',support:'#c49b5b',outside:'#cb795f',touch:'#c9a36d'}:{bg:'#e7dfcf',ink:'#252522',line:'#82735f',part:'#648d7c',support:'#a86c35',outside:'#b85e45',touch:'#b18145'};
const mm=x=>String(x/1000);
function textChart(g,C,title){g.fillStyle=C.ink;g.font='bold 30px "BTS Century", Georgia, serif';g.textAlign='center';g.fillText(title,g.canvas.width/2,38)}
function plotClearance(c){
 const g=oldPlot.getContext('2d'),C=colors(),w=oldPlot.width,h=oldPlot.height,s=2.12,x=w/2,y=210;
 g.fillStyle=C.bg;g.fillRect(0,0,w,h);textChart(g,C,'Independent box · X–Z');
 const area=(d,dx)=>[x+dx*s-d[0]*s/2,y-d[2]*s/2,d[0]*s,d[2]*s];
 g.lineWidth=3;g.strokeStyle=C.line;g.strokeRect(...area(c.windowMm,0));g.fillStyle=c.status==='outside'?C.outside:c.status==='touching'?C.touch:C.part;g.fillRect(...area(c.objectMm,c.centerMm[0]));g.strokeStyle=C.ink;g.strokeRect(...area(c.objectMm,c.centerMm[0]));
 g.font='bold 25px "BTS Century", Georgia, serif';g.textAlign='left';g.fillStyle=C.ink;g.fillText('X width →     Z height ↑',22,h-24)
}
function plotSlice(v){
 const g=plot.getContext('2d'),C=colors(),{part}=v.geometry,cur=v.current,w=plot.width,h=plot.height,lo=[part.min[0]-1200,part.min[1]-1200],hi=[part.max[0]+1200,part.max[1]+1200],s=Math.min((w-80)/(hi[0]-lo[0]),(h-125)/(hi[1]-lo[1])),cx=(lo[0]+hi[0])/2,cy=(lo[1]+hi[1])/2,X=x=>w/2+(x-cx)*s,Y=y=>h/2+12-(y-cy)*s;
 g.fillStyle=C.bg;g.fillRect(0,0,w,h);textChart(g,C,'Synthetic layer '+(cur.index+1));
 const rect=b=>[X(b.min[0]),Y(b.max[1]),(b.max[0]-b.min[0])*s,(b.max[1]-b.min[1])*s];
 g.strokeStyle=C.line;g.lineWidth=2;g.setLineDash([8,6]);g.strokeRect(...rect({min:part.min,max:part.max}));g.setLineDash([]);
 if(cur.part){g.fillStyle=C.part;g.fillRect(...rect(cur.part));g.strokeStyle=C.ink;g.strokeRect(...rect(cur.part))}
 for(const p of cur.posts){g.fillStyle=C.support;g.fillRect(...rect(p));g.strokeStyle=C.ink;g.strokeRect(...rect(p))}
 if(lo[0]<=ENVELOPE.max[0]&&ENVELOPE.max[0]<=hi[0]){g.strokeStyle=C.outside;g.lineWidth=3;g.setLineDash([8,5]);g.beginPath();g.moveTo(X(ENVELOPE.max[0]),Y(lo[1]));g.lineTo(X(ENVELOPE.max[0]),Y(hi[1]));g.stroke();g.setLineDash([])}
 g.strokeStyle=C.ink;g.lineWidth=4;g.beginPath();g.moveTo(w-30-1000*s,h-24);g.lineTo(w-30,h-24);g.stroke();g.font='bold 25px "BTS Century", Georgia, serif';g.textAlign='left';g.fillStyle=C.ink;g.fillText('X–Y section · 1 mm bar',20,h-21)
}
function renderState(drawNow=true){
 if(!syncAuthority())return;const q=custody.snapshot();if(!q){syncAuthority();return}
 const c=q.clearance,v=q.slice,r=q.report,s=q.checkpoint.slice;
 $('clearance-select').value=c.mode;txt('clearance-status',c.status.toUpperCase()+' · minimum '+c.minimumMm+' mm');txt('clearance-faces',c.faces.map(x=>x.axis+': '+x.minusMm+' mm / '+x.plusMm+' mm').join('\n'));
 for(const [id,key]of [['slice-orientation','orientation'],['slice-spacing','spacingUm'],['slice-placement','placement'],['slice-elevation','elevation'],['slice-support','support']])$(id).value=String(s[key]);
 $('slice-index').max=String(v.geometry.sliceCount-1);$('slice-index').value=String(s.index);
 if(s.elevation==='base')$('slice-support').disabled=true;
 txt('slice-index-label',String(s.index+1)+' / '+v.geometry.sliceCount);txt('sequence','Journal events '+q.sequence);
 txt('envelope-limit',v.envelope.status.toUpperCase()+' · minimum '+mm(v.envelope.minimumUm)+' mm');
 txt('envelope-faces',v.envelope.faces.map(x=>x.axis+': '+mm(x.minusUm)+' / '+mm(x.plusUm)+' mm').join('\n'));
 txt('occupied',v.summary.partOccupied+' part slices · '+v.summary.postOccupied+' support slices');
 txt('slice-mid',mm(v.current.midpointUm2/2)+' mm above nominal base');txt('section-area',v.current.partAreaUm2/1e6+' mm² part · '+v.current.postAreaUm2/1e6+' mm² supports');
 txt('contacts',v.contacts.length?v.contacts.map(c=>c.id+': '+c.state+' · gap '+mm(c.signedGapUm)+' mm · overlap '+c.overlapVolumeUm3/1e9+' mm³').join('\n'):s.elevation==='raised'?'Raised fixture without authored supports.':'Base fixture; no separate supports.');
 txt('revision',r?.slice?'Synthetic geometric report R'+r.slice.revision:'No current synthetic report');txt('clearance-revision',r?.clearance?'Original detached report R'+r.clearance.revision:'No current clearance report');
 $('download').disabled=false;$('clearance-report').disabled=!r?.clearance;for(const id of ['slice-report','csv','png'])$(id).disabled=!r?.slice;
 if(q.sequence>=LIMIT)for(const id of sourceActions)$(id).disabled=true;
 plotClearance(c);plotSlice(v);rig.refresh(q,theme());if(drawNow){if(!surfaceReady){if(!poseChosen)fixedView(({direct:'whole',history:'cabinet',build:'build',coupon:'coupon'})[asset]);surfaceReady=true;resize()}else draw()}
}
function act(type,payload=null){
 if(!custody||!live||departed)return;
 try{if(custody.dispatch({type,payload})){invalidateImport();txt('status',type.endsWith('inspect')?'Computed bounded geometric inspection.':'Virtual record updated.');renderState()}else syncAuthority()}
 catch(e){txt('status',e.message);renderState()}
}
for(const node of document.querySelectorAll('[data-asset]'))node.addEventListener('click',e=>{
 if(e.isTrusted!==true||!live)return;asset=node.dataset.asset;rig.choose(asset);for(const x of document.querySelectorAll('[data-asset]'))x.setAttribute('aria-pressed',String(x===node));
 txt('asset-label',({direct:'Original direct metric source',history:'Historical detailed source · passive; rigid datum',build:'Authored nominal envelope · true scale',coupon:'Authored coupon · magnified ×10'})[asset]);lastHit=null;viewButtons();fixedView(({direct:'whole',history:'cabinet',build:'build',coupon:'coupon'})[asset])
});
for(const node of document.querySelectorAll('[data-view]'))node.addEventListener('click',e=>{if(e.isTrusted===true&&live)fixedView(node.dataset.view)});
for(const id of ['clearance-select','slice-orientation','slice-placement','slice-elevation','slice-support'])$(id).addEventListener('change',e=>{if(e.isTrusted===true&&e.target===$(id))act(id,e.target.value)});
$('slice-spacing').addEventListener('change',e=>{if(e.isTrusted===true&&e.target===$('slice-spacing'))act('slice-spacing',Number(e.target.value))});
$('slice-index').addEventListener('change',e=>{if(e.isTrusted===true&&e.target===$('slice-index'))act('slice-index',e.target.valueAsNumber)});
for(const id of ['clearance-cycle','clearance-inspect','clearance-reset','slice-next','slice-inspect','slice-reset'])$(id).addEventListener('click',e=>{if(e.isTrusted===true)act(id)});
function download(b,name,mime){const u=URL.createObjectURL(b instanceof Blob?b:new Blob([b],{type:mime}));const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
$('download').addEventListener('click',e=>{if(e.isTrusted!==true)return;const x=custody?.exportJournal();if(x)download(x,'06-04-geometry-journal.json','application/json')});
for(const [id,key]of [['clearance-report','clearance'],['slice-report','slice']])$(id).addEventListener('click',e=>{if(e.isTrusted!==true)return;const x=custody?.exportReport()?.[key];if(x)download(JSON.stringify(x,null,2),'06-04-'+key+'-report.json','application/json')});
$('csv').addEventListener('click',e=>{if(e.isTrusted!==true)return;try{let x=custody?.exportCSV();if(x)download(x,'06-04-synthetic-slices.csv','text/csv')}catch(e){txt('status',e.message)}});
$('png').addEventListener('click',e=>{if(e.isTrusted!==true)return;const guard=custody?.captureGuard(),b=custody?.snapshot();if(!guard||!b?.report?.slice)return;const stamp=JSON.stringify(b.report.slice);plot.toBlob(x=>{if(!x||!custody?.matchesGuard(guard))return;const now=custody.snapshot();if(now?.report?.slice&&now.sequence===b.sequence&&JSON.stringify(now.report.slice)===stamp)download(x,'06-04-synthetic-layer.png','image/png')},'image/png')});
$('forensic').addEventListener('click',e=>{if(e.isTrusted!==true)return;let x=custody?.forensic();if(x)download(x,'06-04-unvalidated-exact.utf16le','application/octet-stream')});
function offerProposal(t){
 if(!t)return;proposal=t;txt('consent-text','Replace the exact stored virtual journal with '+t.sequence+' typed events? No printer operation or manufacturing.');try{$('consent').showModal();$('cancel').focus()}catch(error){custody?.cancelReplacement(t);proposal=null;throw error}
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
 if(!live||document.elementFromPoint(e.clientX,e.clientY)!==canvas||e.target!==canvas)return null;
 const r=canvas.getBoundingClientRect();if(r.width<=0||r.height<=0)return null;
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.x)/r.width-1,1-2*(e.clientY-r.y)/r.height),camera);return rig.nearest(ray)
}
function bindPointers(){
 pointerBinding=bindStationPointers(orbit,canvas,{
  live:()=>live&&!departed,frame,pick,
  select(now){lastHit=now;txt('feature',now.label+' · '+now.name);if(now.source&&now.asset==='direct'&&now.action==='clearance-cycle')act('clearance-cycle');draw()}
 });
}
function onNativeLoss(e){if(departed||e.isTrusted!==true||e.currentTarget!==canvas||e.target!==canvas||gl?.canvas!==canvas||gl.isContextLost()!==true)return;e.preventDefault();if(custody?.lost())hold('Native graphics context lost; exact journal held.')}
function onNativeRestore(e){if(departed||e.isTrusted!==true||e.currentTarget!==canvas||e.target!==canvas||gl?.canvas!==canvas||gl.isContextLost()!==false)return;if(custody?.restored()&&syncAuthority())renderState();else syncAuthority()}
async function boot(){
 disableAll();if(!area||!nativeGet||!nativeSet||!crypto?.subtle)return fail('Native storage or source verification unavailable.');
 try{
  bootRaw=nativeGet.call(area,KEY);if(bootRaw!==null&&typeof bootRaw!=='string')throw Error('Invalid native storage return.');bootCaptured=true;
  const [solver,d,h]=await Promise.all([verifiedSolver(),fetchExact(ASSETS.direct.path).then(b=>decodeAsset('direct',b,dig,inflateGzip)),fetchExact(ASSETS.history.path).then(b=>decodeAsset('history',b,dig,inflateGzip))]);if(!startupCurrent())return;
  if(typeof createImageBitmap!=='function'||!h.image)throw Error('Original historical label decoder unavailable.');
  const image=await createImageBitmap(new Blob([h.image],{type:'image/png'}),{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});
  if(!startupCurrent()){image.close();return}
  if(image.width!==TEXTURE.width||image.height!==TEXTURE.height){image.close();throw Error('Original historical label dimensions differ.')}
  bitmap=image;texture=new T.Texture(bitmap);texture.colorSpace=T.SRGBColorSpace;texture.flipY=false;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.needsUpdate=true;
  codec=createCodec(solver);let first=true;
  custody=createCustody(codec,{read:()=>{const v=nativeGet.call(area,KEY);if(first){first=false;if(v!==bootRaw)throw Error('Current source startup raw changed.')}return v},write:v=>nativeSet.call(area,KEY,v)},retireSurface);
  if(!custody.init()||departed){cleanupSurface();return syncAuthority()}
  if(document.fonts){await document.fonts.load('bold 30px "BTS Century"');await document.fonts.ready}
  if(!startupCurrent()){cleanupSurface();return}
  dropGL=guardNativeGL(canvas,()=>gl);renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.8));gl=renderer.getContext();
  if(gl?.canvas!==canvas||gl.isContextLost())throw Error('Exact native graphics context unavailable.');
  scene=new T.Scene();scene.background=new T.Color(matte());scene.add(new T.HemisphereLight(0xffffff,0x756c60,2.6));const key=new T.DirectionalLight(0xfff1d8,2.3);key.position.set(2,3,3);scene.add(key);
  camera=new T.OrthographicCamera(-1,1,1,-1,.001,15);
  orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.5;orbit.maxZoom=10;orbit.addEventListener('change',draw);
  rig=createRig(T,d,h,texture);scene.add(rig.root);
  // Shared theme support is retained. The outer receiver checks native
  // availability and exact current raw before any underlying draw.
  window.BTSViewer?.attach(renderer);const shared=renderer.render.bind(renderer);
  renderer.render=(s,c)=>{
   if(s!==scene||c!==camera||departed||!surfaceReady||!live||!custody)return;
   if(gl.isContextLost()){hold('Native graphics unavailable; exact journal held.');return}
   const st=custody.status();if(st.phase!=='ready'||!st.graphics){if(live)hold(st.reason??'Current journal unavailable.');return}
   scene.background.set(matte());renderer.setClearColor(matte(),1);return shared(s,c)
  };
  canvas.addEventListener('webglcontextlost',onNativeLoss);canvas.addEventListener('webglcontextrestored',onNativeRestore);bindPointers();ro=new ResizeObserver(resize);ro.observe(host);
  if(syncAuthority())renderState()
  if(navigator.locks?.request){
   navigator.locks.request(KEY,{mode:'exclusive',ifAvailable:true},async lock=>{
    if(!lock||departed){if(!departed)syncAuthority();return}
    await new Promise(resolve=>{if(!custody.grantWriter(resolve))resolve();syncAuthority();if(live)renderState()})
   }).catch(()=>{if(!departed)syncAuthority()})
  }
 }catch(e){if(custody)custody.depart();if(!departed&&!startupInvalidated)fail('Original source validation or graphics unavailable: '+e.message);cleanupSurface()}
}
boot();
