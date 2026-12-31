import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createStation,exportComparison,targets} from '../../../../public/equipment/07-08/shapes.mjs';
import {parts,partById} from './documentary.mjs';
import {createGesture,pickFrontmost} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
const $=id=>document.getElementById(id),station=createStation();let sync3D=()=>{},departed=false,dispose=()=>{};
const dark=()=>document.documentElement.dataset.theme==='dark';
const names={octagon:'Regular octagon',square:'Square',disk:'Disk'},fm=x=>x.toFixed(2);
function chart(canvas,s){
 const g=canvas.getContext('2d'),{width:w,height:h}=canvas,k=Math.min(h,w)*.35/s.radiusMm, cx=w/2,cy=h*.51,rr=s.radiusMm*k,x=v=>cx+v*k,y=v=>cy-v*k;
 g.fillStyle=dark()?'#302f2d':'#e8dfce';g.fillRect(0,0,w,h);
 g.strokeStyle=dark()?'#b5a99266':'#655d5066';g.lineWidth=1;g.beginPath();g.moveTo(cx-rr-16,cy);g.lineTo(cx+rr+16,cy);g.moveTo(cx,cy-rr-15);g.lineTo(cx,cy+rr+15);g.stroke();
 if(s.overlay){g.strokeStyle=dark()?'#d9c9ac':'#71604b';g.lineWidth=2;g.setLineDash([5,6]);g.beginPath();g.arc(cx,cy,rr,0,Math.PI*2);g.stroke();g.setLineDash([]);}
 g.strokeStyle=dark()?'#efc87d':'#80531d';g.fillStyle='#b98b4f55';g.lineWidth=2.5;g.beginPath();
 if(s.vertices){for(let i=0;i<s.vertices.length;i++){const p=s.vertices[i];if(i)g.lineTo(x(p[0]),y(p[1]));else g.moveTo(x(p[0]),y(p[1]));}g.closePath();}
 else g.arc(cx,cy,rr,0,2*Math.PI);
 g.fill();g.stroke();
 for(const p of s.vertices??[]){g.fillStyle=dark()?'#f0d998':'#8a652e';g.beginPath();g.arc(x(p[0]),y(p[1]),3.2,0,Math.PI*2);g.fill();}
 g.fillStyle=dark()?'#e7ddc9':'#28241e';g.font='13px system-ui';g.textAlign='center';g.fillText(names[s.shape]+' · radius 24 mm',cx,28);g.fillText(s.overlay?'Dashed outline: reference disk':'Reference outline hidden',cx,h-12);g.textAlign='left';
}
function refresh(s){
 $('shape').value=s.shape;$('overlay').setAttribute('aria-pressed',String(s.overlay));$('overlay').textContent=(s.overlay?'Hide':'Show')+' reference circle';
 $('status').textContent=s.error??`${names[s.shape]} · area ${fm(s.areaMm2)} mm² · ${fm(s.coveragePct)}% of reference disk · perimeter ${fm(s.perimeterMm)} mm.`;
 chart($('shape-chart'),s);sync3D(s);
}
function act(k,v){if(!departed)refresh(station.dispatch(k,v));}
for(const k of ['overlay','reset'])$(k).addEventListener('click',e=>{if(e.isTrusted)act(k)});$('shape').addEventListener('change',e=>{if(e.isTrusted)act('select',e.target.value)});
$('json').addEventListener('click',e=>{
 if(!e.isTrusted||departed)return;
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(exportComparison(station.read()),null,2)+'\n'],{type:'application/json'}));
 a.href=u;a.download='octo-detached-shape.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
});
async function model(){
 const c=$('octo-model');let r,g,held=false,loaded=false,closed=false,generation=0,lastFrame=null,configured=null,cameraInput=null,removeInputGuard=()=>{};
 const asset=$('asset');
 const clearFrame=()=>{lastFrame=null;g?.clear();delete c.dataset.ready};
 const markHeld=()=>{held=true;generation++;configured=null;cameraInput?.retire();clearFrame();asset.textContent='Documentary graphics held; detached arithmetic remains available.'};
 const nativeLost=()=>{try{return !r||r.getContext().isContextLost()===true}catch{return true}};
 const ready=()=>{if(departed||closed)return false;if(nativeLost()){if(!held)markHeld();return false}return loaded&&!held};
 const waiting=()=>{cameraInput?.retire();clearFrame();asset.textContent='Documentary graphics awaiting a visible canvas.'};
 const reject=e=>{e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()};
 c.addEventListener('webglcontextlost',e=>{if(!e.isTrusted||e.target!==c||!nativeLost()){reject(e);return}e.preventDefault();if(!departed&&!closed)markHeld()},true);
 c.addEventListener('webglcontextrestored',e=>{if(!e.isTrusted||e.target!==c||!held||nativeLost()){reject(e);return}const token=++generation;setTimeout(()=>{if(departed||closed||token!==generation||!held||nativeLost())return;held=false;if(loaded)sync3D(station.read());else asset.textContent='Loading documentary model…'},0)},true);
 r=new T.WebGLRenderer({canvas:c,antialias:true});r.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(39,1,.001,4);removeInputGuard=guardCanvasPointers(c);const o=new OrbitControls(cam,c);o.minDistance=.08;o.maxDistance=2.8;
 cameraInput=bindNativeOrbitPointers(o,c,()=>g?.clear(),()=>ready()&&!!viewport());
 const releaseRenderer=()=>{if(closed)return;closed=true;generation++;clearFrame();cameraInput.dispose();removeInputGuard();r.dispose()};dispose=releaseRenderer;
 scene.add(new T.HemisphereLight('#edfaff','#d3baa2',2.5));
 for(const [xyz,j,col]of [[[.26,.70,.65],1.9,'#fff0d5'],[[-.42,.37,-.52],1.3,'#dbeaff']]){const l=new T.DirectionalLight(col,j);l.position.set(...xyz);scene.add(l);}
 const m=(await new GLTFLoader().loadAsync('/equipment/07-08/octo-documentary.glb')).scene;
 if(departed)return;scene.add(m);
 const paper=document.createElement('canvas');paper.width=480;paper.height=336;
 const tx=new T.CanvasTexture(paper);tx.colorSpace=T.SRGBColorSpace;
 const picture=new T.Mesh(new T.PlaneGeometry(.196,.139),new T.MeshBasicMaterial({map:tx,toneMapped:false}));m.getObjectByName('Shape_texture_datum').add(picture);
 // Every documentary draw and source hit uses the same live CSS/backing gate.
 // A ResizeObserver is only another trigger, never the authority for size.
 function viewport(){
  if(!ready())return null;
  const b=c.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.6);
  const v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};
  if(!Object.values(v).every(Number.isFinite)||v.width<=0||v.height<=0||v.ratio<=0||v.w<=0||v.h<=0){waiting();return null}return v;
 }
 const sameFrame=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
 const sizeOK=v=>!!configured&&configured.width===v.width&&configured.height===v.height&&configured.ratio===v.ratio;
 const backingOK=v=>sizeOK(v)&&c.width===v.w&&c.height===v.h&&r.getPixelRatio()===v.ratio&&cam.aspect===v.width/v.height;
 function render(){
  const v=viewport();if(!v)return false;
  if(!sameFrame(lastFrame,v)||!backingOK(v)){cameraInput.retire();clearFrame()}
  if(r.getPixelRatio()!==v.ratio)r.setPixelRatio(v.ratio);
  if(!sizeOK(v)||c.width!==v.w||c.height!==v.h){r.setSize(v.width,v.height,false);configured=v}
  if(cam.aspect!==v.width/v.height){cam.aspect=v.width/v.height;cam.updateProjectionMatrix()}
  if(!sameFrame(v,viewport())||!backingOK(v)){if(ready())waiting();return false}
  r.setClearColor(dark()?'#302f2d':'#e8dfce');if(!sameFrame(v,viewport())||!backingOK(v)){if(ready())waiting();return false}r.render(scene,cam);
  if(!sameFrame(v,viewport())||!backingOK(v)){if(ready())waiting();return false}
  lastFrame=v;c.dataset.ready='true';asset.textContent='Metric GLB loaded · legacy closed enclosure and separate shape plaque.';return true;
 }
 function currentFrame(){const v=viewport();if(!v)return null;if(!sameFrame(lastFrame,v)||!backingOK(v)||c.dataset.ready!=='true'){if(!render())return null;const q=viewport();if(sameFrame(lastFrame,q)&&backingOK(q))return q;if(q)waiting();return null}return v}
 sync3D=s=>{chart(paper,s);tx.needsUpdate=true;return render()};
 const views={whole:[[.30,.43,.90],[.128,.108,.02]],front:[[-.063,.30,.60],[0,.107,.109]],side:[[-.70,.37,-.21],[0,.107,0]],top:[[.22,.55,.48],[0,.14,-.04]],chart:[[.355,.23,.414],[.347,.148,.045]]};
 function set(k){if(!ready()||!Object.hasOwn(views,k))return;cameraInput.retire();const[a,b]=views[k];cam.position.set(...a);o.target.set(...b);o.update();render();}
 const partBounds=new T.Box3(),helper=new T.Box3Helper(partBounds,'#c99f55');scene.add(helper);helper.visible=false;
 const tag=document.createElement('canvas');tag.width=768;tag.height=144;
 const tagTexture=new T.CanvasTexture(tag);tagTexture.colorSpace=T.SRGBColorSpace;
 const sprite=new T.Sprite(new T.SpriteMaterial({map:tagTexture,depthTest:false,depthWrite:false,toneMapped:false}));sprite.scale.set(.22,.04125,1);scene.add(sprite);sprite.visible=false;
 let show=true;
 function inspect(id,move){
  const p=partById(id);if(!p)return;const bb=new T.Box3();for(const name of p.nodes){const node=m.getObjectByName(name);if(!node)throw Error('Missing exact documentary node '+name);bb.union(new T.Box3().setFromObject(node))}
  partBounds.copy(bb);const center=bb.getCenter(new T.Vector3());sprite.position.set(center.x,bb.max.y+.032,center.z);
  const c2=tag.getContext('2d');c2.fillStyle='#eee3ce';c2.fillRect(0,0,768,144);c2.strokeStyle='#48423a';c2.lineWidth=6;c2.strokeRect(3,3,762,138);c2.fillStyle='#282620';c2.font='bold 44px Arial';c2.textAlign='center';c2.textBaseline='middle';c2.fillText(p.label,384,72,730);tagTexture.needsUpdate=true;
  helper.visible=sprite.visible=show;$('octo-part-info').textContent=p.label+' · '+p.note;if(move)set(p.view);else render();
 }
 document.querySelectorAll('#octo0708 [data-view]').forEach(b=>b.addEventListener('click',e=>{if(e.isTrusted)set(b.dataset.view)}));
 $('camera-reset').addEventListener('click',e=>{if(e.isTrusted)set('whole')});
 $('octo-part').addEventListener('change',e=>{if(e.isTrusted)inspect(e.target.value,true)});
 $('octo-label').addEventListener('click',e=>{if(!e.isTrusted)return;show=!show;helper.visible=sprite.visible=show;$('octo-label').setAttribute('aria-pressed',String(show));$('octo-label').textContent=(show?'Hide':'Show')+' part label';render()});
 for(const p of parts)for(const name of p.nodes)if(!m.getObjectByName(name))throw Error('Missing source documentary node '+name);
 $('octo-part').disabled=$('octo-label').disabled=false;
 o.addEventListener('change',render);
 const ro=new ResizeObserver(()=>{cameraInput.retire();render()});ro.observe(c);
 const owners=new Map();for(const [name,a]of Object.entries(targets)){const node=m.getObjectByName(name);if(!node)throw Error('Missing original shape key '+name);owners.set(node,a)}
 const ray=new T.Raycaster();
 const witness=()=>{const b=currentFrame();if(!b)return null;cam.updateMatrixWorld();return{box:{x:b.x,y:b.y,width:b.width,height:b.height},camera:cam.matrixWorld.elements.slice(),projection:cam.projectionMatrix.elements.slice(),backing:[c.width,c.height],zoom:cam.zoom,shape:station.read().shape,overlay:station.read().overlay}};
 g=createGesture(c,witness,(e,w)=>{const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},cam);const a=pickFrontmost(ray.intersectObject(m,true),owners);if(a)act(a)},()=>!!currentFrame());g.install();
 dispose=()=>{g.dispose();ro.disconnect();helper.dispose();sprite.material.dispose();tagTexture.dispose();tx.dispose();releaseRenderer()};
 // Establish the camera and source labels without requiring a healthy renderer.
 const [a,b]=views.whole;cam.position.set(...a);o.target.set(...b);o.update();inspect('shell',false);loaded=true;
 sync3D(station.read());
}
window.addEventListener('pagehide',e=>{if(e.isTrusted&&(e.target===window||e.target===document)){departed=true;dispose()}},true);
new MutationObserver(()=>{if(!departed)refresh(station.read())}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
refresh(station.read());model().catch(()=>{if(!departed){dispose();$('asset').textContent='3D unavailable. The independent shape comparison remains available.';}});
