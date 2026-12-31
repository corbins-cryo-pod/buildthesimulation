import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {groups,fixtures,targets} from './ledger.mjs';
import {createGesture,pickFrontmost} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
// This is a new, detached authored record desk, not an Octo accessory.
export const deskGeometry=Object.freeze({width:.98,depth:.70,groups:Object.freeze(groups.map((g,i)=>Object.freeze({id:g,x:(i%4-1.5)*.222,z:i<4?-.09:.105})))});
export const deskViews=Object.freeze({overview:Object.freeze([Object.freeze([.67,.91,1.08]),Object.freeze([0,.035,0])]),records:Object.freeze([Object.freeze([.02,1.05,.43]),Object.freeze([0,.04,.025])])});
 // The complete slab and keys fit inside this conservative source envelope.
 // Frame the preset, not the user's live orbit; resize changes only projection.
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
 const removeInputGuard=guardCanvasPointers(canvas),controls=new OrbitControls(cam,canvas);controls.minDistance=.38;controls.maxDistance=2.7;controls.enablePan=true;
 const ray=new T.Raycaster(),owners=new Map(),meshes=[],textures=[];
 let disposed=false,view='overview',framedView=null,currentRevision=-1,configured=null,lastFrame=null,cameraInput=null;
 const nativeLost=()=>r.getContext().isContextLost();
 const mat=(color,roughness=.64,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const palette={base:mat('#373631',.69,.18),tile:mat('#d2c2a4'),tileFocus:mat('#e7b65e',.45),panel:mat('#807361'),fixture:mat('#9c8060'),active:mat('#d6ad6a'),A:mat('#ae8251'),B:mat('#5c625f'),unclassified:mat('#d5c7b0'),missing:mat('#8e8a81')};
 function own(mesh,name){if(name&&Object.hasOwn(targets,name))owners.set(mesh,targets[name]);return mesh}
 function box(name,w,h,d,x,y,z,material,target=null){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.name=name;m.position.set(x,y,z);scene.add(m);meshes.push(m);own(m,target);return m}
 function plaque(name,word,x,y,z,w,d,target=null){
  const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#eee3ce';g.fillRect(0,0,512,128);g.strokeStyle='#48423a';g.lineWidth=5;g.strokeRect(3,3,506,122);
  g.fillStyle='#282620';g.font='bold 48px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(word,256,64,470);
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);
  const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:tx,toneMapped:false,side:T.DoubleSide}));m.name=name;m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m);meshes.push(m);own(m,target);return m;
 }
 box('Record desk slab',.98,.035,.70,0,.018,0,palette.base);
 for(const x of [-.43,.43])for(const z of [-.29,.29])box('Inert desk support',.06,.035,.06,x,.0175,z,palette.panel);
 plaque('Record desk identity','FICTIONAL RECORDS',0,.038,-.30,.76,.046);
 const tiles=[],fixtureKeys=new Map(),viewKeys=new Map();
 for(const g of deskGeometry.groups){
  const target='Ledger_group_'+g.id;
  const tile=box(target,.196,.022,.154,g.x,.049,g.z,palette.tile,target);
  plaque('Label '+g.id,'GROUP '+g.id,g.x,.061,g.z-.053,.166,.038,target);
  const blocks=[];
  for(let j=0;j<4;j++)blocks.push(box('Record '+g.id+'-'+(j+1),.034,.028,.045,g.x+(j-1.5)*.042,.075,g.z+.028,palette.missing,target));
  tiles.push({group:g.id,tile,blocks});
 }
 const fids=Object.keys(fixtures),flabels=['COMPLETE','GAPS','NO RECORDS'];
 for(let i=0;i<fids.length;i++){
  const id=fids[i],name='Ledger_fixture_'+id,x=(i-1)*.30;
  fixtureKeys.set(id,box(name,.27,.024,.074,x,.049,-.217,palette.fixture,name));
  plaque('Fixture '+id,flabels[i],x,.062,-.217,.252,.057,name);
 }
 for(const [i,id,title]of [[0,'all','ALL GROUPS'],[1,'reported','REPORTED'],[2,'bounds','BOUNDS']]){
  const x=(i-1)*.3,name=id==='all'?'Ledger_group_all':'Ledger_view_'+id;
  viewKeys.set(id,box(name,.27,.024,.072,x,.049,.266,palette.fixture,name));
  plaque('View '+id,title,x,.062,.266,.251,.056,name);
 }
 scene.add(new T.HemisphereLight('#fff3db','#625949',2.0));
 for(const [pos,color,intensity]of [[[.5,1.2,.7],'#fff2d6',2],[[-.6,.8,-.9],'#d8e4e2',1.4]]){const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l)}
 const views=deskViews;
 const clear=()=>r.setClearColor(document.documentElement.dataset.theme==='dark'?'#302f2d':'#e8dfce');
 function ready(){return !disposed&&canDraw()&&!nativeLost()}
 // The station owns theme redraw and explicitly opts out of the generic
 // publisher's cached RAF on its canvas. Every source draw and hit shares
 // current finite CSS and floor-positive backing admission.
 function viewport(){
  if(!ready())return null;
  const b=canvas.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.6);
  const v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};
  if(!Object.values(v).every(Number.isFinite)||v.width<=0||v.height<=0||v.ratio<=0||v.w<=0||v.h<=0)return null;return v
 }
 const same=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
 const sizeOK=v=>configured?.width===v.width&&configured?.height===v.height&&configured?.ratio===v.ratio;
 const backingOK=v=>sizeOK(v)&&canvas.width===v.w&&canvas.height===v.h&&r.getPixelRatio()===v.ratio&&cam.aspect===v.width/v.height&&framedView===view;
 function park(){lastFrame=null;cameraInput?.retire();g.clear();return false}
 function render(){
  const v=viewport();if(!v)return park();if(!same(lastFrame,v)||!backingOK(v))park();
  if(r.getPixelRatio()!==v.ratio)r.setPixelRatio(v.ratio);
  if(!sizeOK(v)||canvas.width!==v.w||canvas.height!==v.h){r.setSize(v.width,v.height,false);configured=v}
  const aspect=v.width/v.height;
  if(cam.aspect!==aspect||framedView!==view){cam.aspect=aspect;cam.fov=deskFov(view,aspect);cam.updateProjectionMatrix();framedView=view}
  if(!same(v,viewport())||!backingOK(v))return park();
  clear();if(!same(v,viewport())||!backingOK(v))return park();r.render(scene,cam);
  if(!same(v,viewport())||!backingOK(v))return park();lastFrame=v;return true;
 }
 function currentFrame(){const v=viewport();if(!v){park();return null}if(!same(lastFrame,v)||!backingOK(v)){if(!render())return null;const q=viewport();if(same(lastFrame,q)&&backingOK(q))return q;park();return null}return v}
 function setView(k){if(!ready()||!Object.hasOwn(views,k))return;view=k;cameraInput.retire();const [p,t]=views[k];cam.position.set(...p);controls.target.set(...t);controls.update();render()}
 function witness(){const b=currentFrame();if(!b)return null;cam.updateMatrixWorld();return {box:{x:b.x,y:b.y,width:b.width,height:b.height},camera:cam.matrixWorld.elements.slice(),projection:cam.projectionMatrix.elements.slice(),backing:[canvas.width,canvas.height],zoom:cam.zoom,view,revision:currentRevision}}
 const g=createGesture(canvas,witness,(e,w)=>{
  const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},cam);
  const a=pickFrontmost(ray.intersectObjects(meshes,false),owners);if(a)action(...a);
 },()=>enabled()&&!!currentFrame());
 cameraInput=bindNativeOrbitPointers(controls,canvas,g.clear,()=>ready()&&!!viewport());g.install();controls.addEventListener('change',render);
 const ro=new ResizeObserver(()=>{cameraInput.retire();render()});ro.observe(canvas);
 const mo=new MutationObserver(render);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 function update(s,result){
  if(!ready())return;
  if(currentRevision!==s.revision){cameraInput.retire();currentRevision=s.revision}
  for(const t of tiles){const row=result.byGroup.find(x=>x.group===t.group);t.tile.material=s.group==='all'||s.group===t.group?palette.tileFocus:palette.tile;
   for(let j=0;j<t.blocks.length;j++){const label=row.records[j]?.label??'missing';t.blocks[j].material=palette[label]}}
  for(const [id,k]of fixtureKeys)k.material=s.fixture===id?palette.active:palette.fixture;
  for(const [id,k]of viewKeys)k.material=(id==='all'?s.group==='all':s.view===id)?palette.active:palette.fixture;
  render();
 }
 function dispose(){if(disposed)return;disposed=true;lastFrame=null;g.dispose();ro.disconnect();mo.disconnect();controls.removeEventListener('change',render);cameraInput.dispose();removeInputGuard();for(const m of meshes)m.geometry.dispose();for(const x of textures)x.dispose();const ms=new Set([...Object.values(palette),...meshes.map(m=>m.material)]);for(const x of ms)x.dispose();r.dispose()}
 // Camera initialization occurs even before authority; only the first safe
 // publish draws the fully populated desk.
 const [pp,tt]=views.overview;cam.position.set(...pp);controls.target.set(...tt);controls.update();
 return {update,setView,nativeLost,clearPointer:()=>cameraInput.retire(),dispose};
}
