import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {initial,act,info,validate} from '../../../../public/equipment/07-09/solver.mjs';
import archive from '../../../../public/equipment/07-09/drawing-archive.json';
import {parts,partById,poses,fitFov,resolveSourceNodes} from './documentary.mjs';
import {createGesture,pickFrontmost} from './gesture.mjs';
const src='/equipment/07-09/',top=document.querySelector('#lonza09-exhibit'),el=k=>top.querySelector('#lonza09-'+k);
const data=validate(archive);let s=initial(),repaint=()=>{},dispose=()=>{},departed=false;
const dark=()=>document.documentElement.dataset.theme==='dark';
const status=(m,e=false)=>{el('status').textContent=m;el('status').dataset.error=String(e)};
function dispatch(a){if(departed)return;const u=act(data,s,a);s=u.state;status(u.message,!u.ok);sync()}
function draw(c){
 const g=c.getContext('2d'),q=info(data,s),{left,right,top,joint,base}=q.observedEdgesPx,w=c.width,h=c.height,k=w/180,x=d=>k*d,y=d=>k*d,bound=q.framePx[1],night=dark();
 const paper=night?'#302f2d':'#e8dfce',ink=night?'#f0e7d5':'#302d28',grid=night?'#6d6557':'#c7b99f',upper=night?'#aa8e68':'#9b805d',lower=night?'#666860':'#777467';
 g.fillStyle=paper;g.fillRect(0,0,w,h);g.strokeStyle=grid;g.lineWidth=Math.max(1,k*.19);
 for(let i=0;i<=180;i+=10){g.beginPath();g.moveTo(x(i),0);g.lineTo(x(i),y(bound));g.stroke()}
 for(let i=0;i<=bound;i+=10){g.beginPath();g.moveTo(0,y(i));g.lineTo(w,y(i));g.stroke()}
 g.fillStyle=upper;g.fillRect(x(left),y(top),x(right-left),y(joint-top));
 g.fillStyle=lower;g.fillRect(x(left),y(joint),x(right-left),y((base===null?bound:base)-joint));
 g.strokeStyle=ink;g.lineWidth=k*.5;g.beginPath();g.moveTo(x(left),y(13));g.lineTo(x(right),y(13));g.moveTo(x(left),y(11));g.lineTo(x(left),y(15));g.moveTo(x(right),y(11));g.lineTo(x(right),y(15));g.stroke();
 g.font='bold 26px Twentieth Century, Arial, sans-serif';g.textAlign='center';g.fillStyle=ink;g.fillText(q.results.widthMm+' mm observed width',x(90),y(10),w-18);
 g.fillStyle='#fff7e8';g.fillText('UPPER',x(90),y(46));
 if(base===null){g.fillStyle=paper;g.fillRect(0,y(bound),w,h-y(bound));g.strokeStyle=night?'#e0b67c':'#805d38';g.setLineDash([k*3,k*2]);g.beginPath();g.moveTo(0,y(bound));g.lineTo(w,y(bound));g.stroke();g.setLineDash([]);g.fillStyle=ink;g.fillText('BASE OUTSIDE SAVED VIEW',x(90),y(103),w-18)}
 else{g.fillText('LOWER',x(90),y(86));g.fillStyle=ink;g.fillText(q.results.totalHeightMm+' mm observed total height',x(90),y(111),w-18)}
 g.textAlign='start';
}
function sync(){const q=info(data,s),d=q.results;el('next').disabled=el('export').disabled=departed;el('result').textContent=q.viewId+' · width '+d.widthMm+' mm · upper segment '+d.upperHeightMm+' mm · lower segment '+(d.lowerHeightMm===null?'unknown':d.lowerHeightMm+' mm')+' · total height '+(d.totalHeightMm===null?'unknown (base cropped)':d.totalHeightMm+' mm')+'.';draw(el('diagram'));repaint()}
for(const a of ['next','reset'])el(a).addEventListener('click',e=>{if(e.isTrusted)dispatch(a)});
el('export').addEventListener('click',e=>{if(!e.isTrusted||departed)return;const q=info(data,s),href=URL.createObjectURL(new Blob([JSON.stringify(q,null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=href;a.download=q.drawingId+'-'+q.viewId+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000)});
async function model(){
 const c=el('canvas');let r,g,held=false,loaded=false,closed=false,generation=0,lastFrame=null,configured=null,view='orbit',framedView=null;
 const asset=el('model');
 const clearFrame=()=>{lastFrame=null;g?.clear();delete c.dataset.ready};
 const markHeld=()=>{held=true;generation++;configured=null;clearFrame();asset.textContent='Documentary graphics held; detached drawing remains available.'};
 const nativeLost=()=>{try{return !r||r.getContext().isContextLost()===true}catch{return true}};
 const ready=()=>{if(departed||closed)return false;if(nativeLost()){if(!held)markHeld();return false}return loaded&&!held};
 const waiting=()=>{clearFrame();asset.textContent='Documentary graphics awaiting a visible canvas.'};
 const reject=e=>{e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()};
 c.addEventListener('webglcontextlost',e=>{if(!e.isTrusted||e.target!==c||!nativeLost()){reject(e);return}e.preventDefault();if(!departed&&!closed)markHeld()},true);
 c.addEventListener('webglcontextrestored',e=>{if(!e.isTrusted||e.target!==c||!held||nativeLost()){reject(e);return}const token=++generation;setTimeout(()=>{if(departed||closed||token!==generation||!held||nativeLost())return;held=false;if(loaded)repaint();else asset.textContent='Loading documentary model…'},0)},true);
 r=new T.WebGLRenderer({canvas:c,antialias:true,powerPreference:'low-power'});r.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.016,15),o=new OrbitControls(cam,c);o.minDistance=.16;o.maxDistance=4;
 const releaseRenderer=()=>{if(closed)return;closed=true;generation++;clearFrame();o.dispose();r.dispose()};dispose=releaseRenderer;
 scene.add(new T.HemisphereLight('#edfaff','#d3baa2',2.3));
 for(const [a,i]of [[[1.5,4,4],2.4],[[-3,3,-2],1.5]]){const l=new T.DirectionalLight('#fff0d5',i);l.position.fromArray(a);scene.add(l)}
 const model=await new GLTFLoader().loadAsync(src+'lonza-core-x.glb');
 if(departed)return;const m=model.scene,get=resolveSourceNodes(model);scene.add(m);m.updateMatrixWorld(true);
 for(const p of parts)for(const n of p.nodes)get(n);
 const box=n=>new T.Box3().setFromObject(get(n)),bounds={bts_bench_anchor:box('bts_bench_anchor'),stack:box('lonza_core_closed_module').union(box('lonza_x_closed_module')),detached_outline_exhibit:box('detached_outline_exhibit')};
 const panel=get('detached_outline_panel'),paper=document.createElement('canvas');paper.width=540;paper.height=360;
 const tx=new T.CanvasTexture(paper);tx.colorSpace=T.SRGBColorSpace;tx.magFilter=T.NearestFilter;
 const display=new T.Mesh(new T.PlaneGeometry(.191,.1273),new T.MeshBasicMaterial({map:tx,toneMapped:false}));display.position.z=.008;panel.add(display);
 // All draws and hit witnesses share one exact live viewport admission gate.
 function viewport(){
  if(!ready())return null;const b=c.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.6);
  const v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};
  if(!Object.values(v).every(Number.isFinite)||v.width<=0||v.height<=0||v.ratio<=0||v.w<=0||v.h<=0){waiting();return null}return v;
 }
 const sameFrame=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
 const sizeOK=v=>!!configured&&configured.width===v.width&&configured.height===v.height&&configured.ratio===v.ratio;
 const backingOK=v=>sizeOK(v)&&c.width===v.w&&c.height===v.h&&r.getPixelRatio()===v.ratio&&cam.aspect===v.width/v.height&&framedView===view;
 function render(){
  const v=viewport();if(!v)return false;
  if(!sameFrame(lastFrame,v)||!backingOK(v))clearFrame();
  if(r.getPixelRatio()!==v.ratio)r.setPixelRatio(v.ratio);
  if(!sizeOK(v)||c.width!==v.w||c.height!==v.h){r.setSize(v.width,v.height,false);configured=v}
  if(cam.aspect!==v.width/v.height||framedView!==view){cam.aspect=v.width/v.height;cam.fov=fitFov(poses[view],bounds[poses[view][2]],cam.aspect);cam.updateProjectionMatrix();framedView=view}
  if(!sameFrame(v,viewport())||!backingOK(v)){if(ready())waiting();return false}
  r.setClearColor(dark()?'#302f2d':'#e8dfce');if(!sameFrame(v,viewport())||!backingOK(v)){if(ready())waiting();return false}r.render(scene,cam);
  if(!sameFrame(v,viewport())||!backingOK(v)){if(ready())waiting();return false}
  lastFrame=v;c.dataset.ready='true';asset.textContent='Metric GLB loaded · closed Core/X and separate drawing archive.';return true;
 }
 function currentFrame(){const v=viewport();if(!v)return null;if(!sameFrame(lastFrame,v)||!backingOK(v)||c.dataset.ready!=='true'){if(!render())return null;const q=viewport();if(sameFrame(lastFrame,q)&&backingOK(q))return q;if(q)waiting();return null}return v}
 repaint=()=>{draw(paper);tx.needsUpdate=true;return render()};
 function set(k){if(!ready()||!Object.hasOwn(poses,k))return;view=k;g?.clear();const[a,b]=poses[k];cam.position.fromArray(a);o.target.fromArray(b);o.update();render()}
 const partBounds=new T.Box3(),helper=new T.Box3Helper(partBounds,'#c99f55');scene.add(helper);helper.visible=false;
 const tag=document.createElement('canvas');tag.width=768;tag.height=144;const tagTexture=new T.CanvasTexture(tag);tagTexture.colorSpace=T.SRGBColorSpace;
 const sprite=new T.Sprite(new T.SpriteMaterial({map:tagTexture,depthTest:false,depthWrite:false,toneMapped:false}));sprite.scale.set(.18,.03375,1);scene.add(sprite);sprite.visible=false;
 let show=true;
 function inspect(id,move){
  const p=partById(id);if(!p)return;g?.clear();const bb=new T.Box3();for(const n of p.nodes)bb.union(box(n));partBounds.copy(bb);const center=bb.getCenter(new T.Vector3());sprite.position.set(center.x,bb.max.y+.025,center.z);
  const q=tag.getContext('2d');q.fillStyle='#eee3ce';q.fillRect(0,0,768,144);q.strokeStyle='#48423a';q.lineWidth=6;q.strokeRect(3,3,762,138);q.fillStyle='#282620';q.font='bold 44px Twentieth Century, Arial, sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText(p.label,384,72,730);tagTexture.needsUpdate=true;
  helper.visible=sprite.visible=show;el('part-info').textContent=p.label+' · '+p.note;if(move)set(p.view);else render();
 }
 top.querySelectorAll('[data-lonza09-view]').forEach(b=>b.addEventListener('click',e=>{if(e.isTrusted)set(b.dataset.lonza09View)}));
 el('part').addEventListener('change',e=>{if(e.isTrusted&&!departed)inspect(e.target.value,true)});
 el('label').addEventListener('click',e=>{if(!e.isTrusted||departed)return;g?.clear();show=!show;helper.visible=sprite.visible=show;el('label').setAttribute('aria-pressed',String(show));el('label').textContent=(show?'Hide':'Show')+' part label';render()});
 el('part').disabled=el('label').disabled=false;o.addEventListener('change',render);
 const ro=new ResizeObserver(()=>{g?.clear();render()});ro.observe(c);
 const owners=new Map([[panel,'next'],[display,'next']]),ray=new T.Raycaster();
 const witness=()=>{const b=currentFrame();if(!b)return null;cam.updateMatrixWorld();return{box:{x:b.x,y:b.y,width:b.width,height:b.height},camera:cam.matrixWorld.elements.slice(),projection:cam.projectionMatrix.elements.slice(),backing:[c.width,c.height],zoom:cam.zoom,view,drawing:s.view,labelVisible:show}};
 g=createGesture(c,witness,(e,w)=>{const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},cam);if(sprite.visible&&ray.intersectObject(sprite)[0])return;const a=pickFrontmost(ray.intersectObject(m,true),owners);if(a)dispatch(a)},()=>!!currentFrame());g.install();
 dispose=()=>{g.dispose();ro.disconnect();helper.dispose();sprite.material.dispose();tagTexture.dispose();tx.dispose();display.geometry.dispose();display.material.dispose();releaseRenderer()};
 const[a,b]=poses.orbit;cam.position.fromArray(a);o.target.fromArray(b);o.update();inspect('core',false);loaded=true;repaint();
}
window.addEventListener('pagehide',e=>{if(e.isTrusted&&(e.target===window||e.target===document)){departed=true;dispose()}},true);
new MutationObserver(()=>{if(!departed)sync()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
status('Ready: both height edges are visible in the full drawing.');sync();model().catch(()=>{if(!departed){dispose();el('model').textContent='3D unavailable. The detached drawing review remains available.'}});
