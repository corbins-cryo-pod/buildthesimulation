import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {gates,points,modes,targets} from './point-ledger.mjs';
import {createGesture,pickFrontmost} from './point-gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
// A detached geometric teaching tray, not a part of the cytometer.
export const xMap=x=>-.30+x*.05;
export const zMap=y=>.20-y*.05;
export const deskViews=Object.freeze({overview:Object.freeze([Object.freeze([.83,1.02,1.25]),Object.freeze([0,.06,0])]),cards:Object.freeze([Object.freeze([.04,1.32,.43]),Object.freeze([0,.06,0])])});
export function deskFov(view,aspect){
 if(!Object.hasOwn(deskViews,view)||!Number.isFinite(aspect)||aspect<=0)return null;
 const [p,t]=deskViews[view],cam=new T.PerspectiveCamera(42,aspect,.01,8);
 cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld();
 let tangent=0;
 for(const x of [-.53,.53])for(const y of [0,.17])for(const z of [-.48,.48]){
  const q=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse),depth=-q.z;
  if(depth<=0)return null;tangent=Math.max(tangent,Math.abs(q.x)/(depth*aspect),Math.abs(q.y)/depth);
 }
 return Math.max(42,T.MathUtils.radToDeg(2*Math.atan(tangent/.88)));
}
export function createRig(canvas,action,enabled,canDraw){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.01,8),r=new T.WebGLRenderer({canvas,antialias:true});
 const removeInputGuard=guardCanvasPointers(canvas);
 const controls=new OrbitControls(cam,canvas);controls.minDistance=.38;controls.maxDistance=3.0;controls.enablePan=true;
 const ray=new T.Raycaster(),owners=new Map(),meshes=[],textures=[];
 let disposed=false,view='overview',framedView=null,currentRevision=-1,lastFrame=null,configured=null;
 const nativeLost=()=>r.getContext().isContextLost();
 const mat=(color,roughness=.64,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const palette={base:mat('#373631',.69,.18),panel:mat('#ded0b5'),grid:mat('#968b77'),key:mat('#9c8060'),active:mat('#d6ad6a'),A:mat('#a97a39'),B:mat('#647c83'),Both:mat('#785b80'),Neither:mat('#9e9a91'),selected:mat('#f4e6be'),ink:mat('#4c473e')};
 function own(mesh,name){if(name&&Object.hasOwn(targets,name))owners.set(mesh,targets[name]);return mesh}
 function box(name,w,h,d,x,y,z,material,target=null){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.name=name;m.position.set(x,y,z);scene.add(m);meshes.push(m);own(m,target);return m}
 function plaque(name,word,x,y,z,w,d,target=null){
  const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#eee3ce';g.fillRect(0,0,512,128);g.strokeStyle='#48423a';g.lineWidth=5;g.strokeRect(3,3,506,122);
  g.fillStyle='#282620';g.font='bold 42px Twentieth Century, Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(word,256,64,470);
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);
  const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:tx,toneMapped:false,side:T.DoubleSide}));m.name=name;m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m);meshes.push(m);own(m,target);return m;
 }
 box('Fictional point tray base',1.06,.035,.96,0,.018,0,palette.base);
 box('Unitless drawing field',.66,.012,.66,0,.042,-.1,palette.panel);
 for(let i=0;i<=12;i++){
  box('Grid X '+i,.0015,.001,.60,xMap(i),.049,-.1,palette.grid);
  box('Grid Y '+i,.60,.001,.0015,0,.049,zMap(i),palette.grid);
 }
 plaque('Tray identity','FICTIONAL POINTS / NO SAMPLE',0,.039,-.455,.81,.038);
 plaque('X axis','X / 0—12',0,.051,.242,.36,.035);
 plaque('Y axis','Y / 0—12',-.405,.039,-.10,.15,.04);
 // A passive physical ledger board, outside the plotted coordinate field.
 const ledgerCanvas=document.createElement('canvas');ledgerCanvas.width=384;ledgerCanvas.height=512;const ledgerG=ledgerCanvas.getContext('2d'),ledgerTexture=new T.CanvasTexture(ledgerCanvas);ledgerTexture.colorSpace=T.SRGBColorSpace;textures.push(ledgerTexture);
 const ledgerPlane=new T.Mesh(new T.PlaneGeometry(.18,.24),new T.MeshBasicMaterial({map:ledgerTexture,toneMapped:false,side:T.DoubleSide}));ledgerPlane.name='Current abstract record plaque';ledgerPlane.rotation.x=-Math.PI/2;ledgerPlane.position.set(.427,.039,-.08);scene.add(ledgerPlane);meshes.push(ledgerPlane);
 function ledgerText(result,s){
  ledgerG.fillStyle='#eee3ce';ledgerG.fillRect(0,0,384,512);ledgerG.strokeStyle='#48423a';ledgerG.lineWidth=5;ledgerG.strokeRect(3,3,378,506);
  ledgerG.textAlign='left';ledgerG.textBaseline='middle';ledgerG.fillStyle='#282620';ledgerG.font='bold 34px Twentieth Century, Arial, sans-serif';
  for(const [i,line]of ['FIXED RECORD',result.selected.id,'X '+result.selected.x+'  /  Y '+result.selected.y,result.selected.classification,s.view.toUpperCase(),'N = '+result.activeIds.length,'FICTIONAL ONLY'].entries())ledgerG.fillText(line,16,37+72*i,352);
  ledgerTexture.needsUpdate=true;
 }
 const coincident=new Map(),markers=new Map(),frames=[];
 for(const p of points){
  const k=p.x+','+p.y,layer=coincident.get(k)||0;coincident.set(k,layer+1);
  const target='Point_'+p.id,mesh=new T.Mesh(new T.SphereGeometry(.012,16,10),palette.Neither);
  mesh.name=target;mesh.position.set(xMap(p.x),.076+layer*.026,zMap(p.y));scene.add(mesh);meshes.push(mesh);own(mesh,target);
  const ring=new T.Mesh(new T.TorusGeometry(.017,.0025,8,32),palette.selected);ring.name='Selection ring '+p.id;ring.rotation.x=-Math.PI/2;ring.position.set(xMap(p.x),.076+layer*.026,zMap(p.y));ring.visible=false;scene.add(ring);meshes.push(ring);
  markers.set(p.id,{mesh,ring});
 }
 for(const [slot,y,color]of [['A',.056,palette.A],['B',.064,palette.B]]){
  const line=Array.from({length:4},(_,i)=>box('Gate '+slot+' edge '+i,.01,.007,.007,0,y,0,color));frames.push({slot,line});
 }
 function frameGeometry(frame,g){
  const a=xMap(g.x0),b=xMap(g.x1),c=zMap(g.y0),d=zMap(g.y1),w=b-a,h=c-d;
  const [u,v,l,r]=frame.line;
  for(const [m,x,z,sx,sz]of [[u,(a+b)/2,c,w/.01,1],[v,(a+b)/2,d,w/.01,1],[l,a,(c+d)/2,.7,h/.007],[r,b,(c+d)/2,.7,h/.007]]){
   m.position.x=x;m.position.z=z;m.scale.set(sx,1,sz);
  }
 }
 const keys=new Map();
 for(let i=0;i<gates.length;i++){const item=gates[i],id='Gate_'+item.id,x=(i-2)*.166;keys.set(id,box(id,.152,.022,.052,x,.053,.298,palette.key,id));plaque('Control '+id,item.label.toUpperCase(),x,.065,.298,.142,.044,id)}
 for(const [i,id,title]of [[0,'Focus_left','A SLOT'],[1,'Focus_right','B SLOT'],[2,'Swap_pair','SWAP'],[3,'View_union','UNION'],[4,'View_intersection','BOTH'],[5,'View_A-only','A ONLY'],[6,'View_B-only','B ONLY']]){
  const x=(i-3)*.142;keys.set(id,box(id,.13,.022,.062,x,.053,.391,palette.key,id));plaque('Control '+id,title,x,.065,.391,.120,.052,id);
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
 function setView(k){if(!ready()||!Object.hasOwn(views,k))return;view=k;cameraInput.retire();const [p,t]=views[k];cam.position.set(...p);controls.target.set(...t);controls.update();render()}
 function witness(){const b=currentFrame();if(!b)return null;cam.updateMatrixWorld();return {box:{x:b.x,y:b.y,width:b.width,height:b.height},camera:cam.matrixWorld.elements.slice(),projection:cam.projectionMatrix.elements.slice(),backing:[canvas.width,canvas.height],zoom:cam.zoom,view,revision:currentRevision}}
 const g=createGesture(canvas,witness,(e,w)=>{
  const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},cam);
  const a=pickFrontmost(ray.intersectObjects(meshes.filter(m=>m.visible),false),owners);if(a)action(...a);
 },()=>enabled()&&!!currentFrame());
 const cameraInput=bindNativeOrbitPointers(controls,canvas,g.clear,()=>ready()&&!!viewport());
 g.install();controls.addEventListener('change',render);
 const ro=new ResizeObserver(()=>{cameraInput.retire();render()});ro.observe(canvas);
 const mo=new MutationObserver(render);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 function update(s,result){
  if(!ready()){clearFrame();return}
  if(currentRevision!==s.revision){g.clear();currentRevision=s.revision}
  for(const v of result.rows){const q=markers.get(v.id);q.mesh.material=palette[v.a?(v.b?'Both':'A'):(v.b?'B':'Neither')];q.ring.visible=v.id===s.selected}
  for(const f of frames)frameGeometry(f,f.slot==='A'?result.left:result.right);ledgerText(result,s);
  for(const [id,k]of keys)k.material=(id==='Focus_'+s.focus||id==='View_'+s.view||id==='Gate_'+s[s.focus])?palette.active:palette.key;
  render();
 }
 function dispose(){if(disposed)return;disposed=true;g.dispose();ro.disconnect();mo.disconnect();controls.removeEventListener('change',render);try{cameraInput.dispose()}finally{removeInputGuard()}for(const m of meshes)m.geometry.dispose();for(const x of textures)x.dispose();const ms=new Set([...Object.values(palette),...meshes.map(m=>m.material)]);for(const x of ms)x.dispose();r.dispose()}
 // Camera initialization occurs even before authority; only the first safe
 // publish draws the fully populated desk.
 const [pp,tt]=views.overview;cam.position.set(...pp);controls.target.set(...tt);controls.update();
 // r182 restores a fresh WebGLState whose native viewport initially equals
 // the floored drawing buffer, even if the unchanged CSS extent is fractional.
 // The admitted post-vendor restoration task invalidates sizing explicitly;
 // the next safe render must reapply the same rounded source viewport.
 function invalidateGraphics(){configured=null;clearFrame()}
 return {update,setView,nativeLost,invalidateGraphics,clearPointer:()=>cameraInput.retire(),dispose};
}
