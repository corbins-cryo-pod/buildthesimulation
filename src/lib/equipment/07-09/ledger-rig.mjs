import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {conditions,records,targets} from './ledger.mjs';
import {createGesture,pickFrontmost} from './gesture.mjs';
// A separate abstract source-document tray, never an instrument accessory.
export const deskGeometry=Object.freeze({width:.98,depth:.70,cards:Object.freeze(conditions.map((id,i)=>Object.freeze({id,x:(i%3-1)*.277,z:i<3?-.12:.115})))});
export const deskViews=Object.freeze({overview:Object.freeze([Object.freeze([.67,.91,1.08]),Object.freeze([0,.035,0])]),cards:Object.freeze([Object.freeze([.02,1.05,.43]),Object.freeze([0,.04,.025])])});
// Exact conservative authored envelope; adapt projection for presets, not live orbit.
export function deskFov(view,aspect){
 if(!Object.hasOwn(deskViews,view)||!Number.isFinite(aspect)||aspect<=0)return null;
 const [p,t]=deskViews[view],camera=new T.PerspectiveCamera(42,aspect,.01,8);
 camera.position.set(...p);camera.lookAt(...t);camera.updateMatrixWorld();
 let tangent=0;
 for(const x of [-.49,.49])for(const y of [0,.089])for(const z of [-.35,.35]){
  const q=new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse),depth=-q.z;
  tangent=Math.max(tangent,Math.abs(q.x)/(depth*aspect),Math.abs(q.y)/depth);
 }
 return Math.max(42,T.MathUtils.radToDeg(2*Math.atan(tangent/.9)));
}
export function createRig(canvas,action,enabled,canDraw){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.01,8),r=new T.WebGLRenderer({canvas,antialias:true});
 const controls=new OrbitControls(cam,canvas);controls.minDistance=.38;controls.maxDistance=2.7;controls.enablePan=true;
 const ray=new T.Raycaster(),owners=new Map(),meshes=[],textures=[];
 let disposed=false,view='overview',framedView=null,currentRevision=-1,lastFrame=null,configured=null;
 const nativeLost=()=>r.getContext().isContextLost();
 const mat=(color,roughness=.64,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const palette={base:mat('#373631',.69,.18),tile:mat('#d2c2a4'),panel:mat('#807361'),key:mat('#9c8060'),active:mat('#d6ad6a'),left:mat('#d6ad6a'),right:mat('#737e79'),K:mat('#ae8251'),L:mat('#5c625f'),missing:mat('#8e8a81'),off:mat('#b4a996')};
 function own(mesh,name){if(name&&Object.hasOwn(targets,name))owners.set(mesh,targets[name]);return mesh}
 function box(name,w,h,d,x,y,z,material,target=null){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.name=name;m.position.set(x,y,z);scene.add(m);meshes.push(m);own(m,target);return m}
 function plaque(name,word,x,y,z,w,d,target=null){
  const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#eee3ce';g.fillRect(0,0,512,128);g.strokeStyle='#48423a';g.lineWidth=5;g.strokeRect(3,3,506,122);
  g.fillStyle='#282620';g.font='bold 42px Twentieth Century, Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(word,256,64,470);
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);
  const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:tx,toneMapped:false,side:T.DoubleSide}));m.name=name;m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m);meshes.push(m);own(m,target);return m;
 }
 box('Fictional record tray slab',.98,.035,.70,0,.018,0,palette.base);
 for(const x of [-.43,.43])for(const z of [-.29,.29])box('Inert tray support',.06,.035,.06,x,.0175,z,palette.panel);
 plaque('Tray identity','FICTIONAL RECORDS ONLY',0,.038,-.30,.76,.046);
 const tiles=[],keys=new Map();
 for(const card of deskGeometry.cards){
  const target='Record_'+card.id,r=records.find(v=>v.conditionId===card.id);
  const tile=box(target,.238,.022,.174,card.x,.049,card.z,palette.tile,target);
  plaque('ID '+card.id,card.id+' / '+r.recordId,card.x,.061,card.z-.051,.217,.036,target);
  const label=r.observation??'UNKNOWN';plaque('Observation '+card.id,label,card.x,.061,card.z-.008,.217,.037,target);
  box('Nominal record marker '+card.id,.085,.017,.038,card.x,.07,card.z+.036,palette[r.observation==='Label K'?'K':r.observation==='Label L'?'L':'missing'],target);
  const left=box('Left selector '+card.id,.041,.019,.038,card.x-.081,.07,card.z+.036,palette.off,target),right=box('Right selector '+card.id,.041,.019,.038,card.x+.081,.07,card.z+.036,palette.off,target);
  tiles.push({id:card.id,tile,left,right});
 }
 for(const [i,id,title]of [[0,'Focus_left','LEFT SLOT'],[1,'Focus_right','RIGHT SLOT'],[2,'Swap_pair','SWAP'],[3,'View_labels','LABELS'],[4,'View_provenance','SOURCE']]){
  const x=(i-2)*.174;
  keys.set(id,box(id,.16,.024,.074,x,.049,.276,palette.key,id));
  plaque('Control '+id,title,x,.062,.276,.150,.057,id);
 }
 scene.add(new T.HemisphereLight('#fff3db','#625949',2.0));
 for(const [pos,color,intensity]of [[[.5,1.2,.7],'#fff2d6',2],[[-.6,.8,-.9],'#d8e4e2',1.4]]){const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l)}
 const views=deskViews;
 const clear=()=>r.setClearColor(document.documentElement.dataset.theme==='dark'?'#302f2d':'#e8dfce');
 function ready(){return !disposed&&canDraw()&&!nativeLost()}
 function clearFrame(){lastFrame=null;g.clear()}
 function viewport(){
  if(!ready()){clearFrame();return null}
  const b=canvas.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.6);
  const v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};
  if(!Object.values(v).every(Number.isFinite)||v.width<=0||v.height<=0||v.ratio<=0||v.w<=0||v.h<=0){clearFrame();return null}return v;
 }
 const sameFrame=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
 const sizeOK=v=>!!configured&&configured.width===v.width&&configured.height===v.height&&configured.ratio===v.ratio;
 const backingOK=v=>sizeOK(v)&&canvas.width===v.w&&canvas.height===v.h&&r.getPixelRatio()===v.ratio&&cam.aspect===v.width/v.height&&framedView===view;
 function render(){
  const v=viewport();if(!v)return false;
  if(!sameFrame(lastFrame,v)||!backingOK(v))clearFrame();
  if(r.getPixelRatio()!==v.ratio)r.setPixelRatio(v.ratio);
  if(!sizeOK(v)||canvas.width!==v.w||canvas.height!==v.h){r.setSize(v.width,v.height,false);configured=v}
  if(cam.aspect!==v.width/v.height||framedView!==view){cam.aspect=v.width/v.height;cam.fov=deskFov(view,cam.aspect);cam.updateProjectionMatrix();framedView=view}
  if(!sameFrame(v,viewport())||!backingOK(v)){clearFrame();return false}
  clear();if(!sameFrame(v,viewport())||!backingOK(v)){clearFrame();return false}
  r.render(scene,cam);if(!sameFrame(v,viewport())||!backingOK(v)){clearFrame();return false}
  lastFrame=v;return true;
 }
 function currentFrame(){const v=viewport();if(!v)return null;if(!sameFrame(lastFrame,v)||!backingOK(v)){if(!render())return null;const q=viewport();if(sameFrame(lastFrame,q)&&backingOK(q))return q;clearFrame();return null}return v}
 function setView(k){if(!ready()||!Object.hasOwn(views,k))return;view=k;g.clear();const [p,t]=views[k];cam.position.set(...p);controls.target.set(...t);controls.update();render()}
 function witness(){const b=currentFrame();if(!b)return null;cam.updateMatrixWorld();return {box:{x:b.x,y:b.y,width:b.width,height:b.height},camera:cam.matrixWorld.elements.slice(),projection:cam.projectionMatrix.elements.slice(),backing:[canvas.width,canvas.height],zoom:cam.zoom,view,revision:currentRevision}}
 const g=createGesture(canvas,witness,(e,w)=>{
  const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},cam);
  const a=pickFrontmost(ray.intersectObjects(meshes,false),owners);if(a)action(...a);
 },()=>enabled()&&!!currentFrame());
 g.install();controls.addEventListener('change',render);
 const ro=new ResizeObserver(()=>{g.clear();render()});ro.observe(canvas);
 const mo=new MutationObserver(render);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 function update(s,result){
  if(!ready()){clearFrame();return}
  if(currentRevision!==s.revision){g.clear();currentRevision=s.revision}
  for(const t of tiles){t.left.material=s.left===t.id?palette.left:palette.off;t.right.material=s.right===t.id?palette.right:palette.off}
  for(const [id,k]of keys)k.material=(id==='Focus_'+s.focus||id==='View_'+s.view)?palette.active:palette.key;
  render();
 }
 function dispose(){if(disposed)return;disposed=true;g.dispose();ro.disconnect();mo.disconnect();controls.removeEventListener('change',render);controls.dispose();for(const m of meshes)m.geometry.dispose();for(const x of textures)x.dispose();const ms=new Set([...Object.values(palette),...meshes.map(m=>m.material)]);for(const x of ms)x.dispose();r.dispose()}
 // Camera initialization occurs even before authority; only the first safe
 // publish draws the fully populated desk.
 const [pp,tt]=views.overview;cam.position.set(...pp);controls.target.set(...tt);controls.update();
 return {update,setView,nativeLost,clearPointer:g.clear,dispose};
}
