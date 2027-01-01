import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {faces,profiles,sites,cap,markLimit,scoreColor,targetFor} from './coverage-ledger.mjs';
import {createGesture,pickFrontmost} from './gesture.mjs';
import {guardCanvasPointers,bindNativeOrbitPointers} from './camera-input.mjs';
const planeY=.068,spacing=.068,centreZ=-.14;
export const deskBounds=Object.freeze([Object.freeze([-.731,0,-.601]),Object.freeze([.731,.141,.551])]);
export const deskViews=Object.freeze({overview:Object.freeze([Object.freeze([.92,.95,1.25]),Object.freeze([0,.06,-.03])]),cards:Object.freeze([Object.freeze([.015,1.67,.36]),Object.freeze([0,.06,-.03])])});
export function deskFov(view,aspect){
 if(!Object.hasOwn(deskViews,view)||!Number.isFinite(aspect)||aspect<=0)return null;
 const [p,t]=deskViews[view],cam=new T.PerspectiveCamera(42,aspect,.01,8);cam.position.set(...p);cam.lookAt(...t);cam.updateMatrixWorld();
 let tangent=0;for(const x of [deskBounds[0][0],deskBounds[1][0]])for(const y of [deskBounds[0][1],deskBounds[1][1]])for(const z of [deskBounds[0][2],deskBounds[1][2]]){
  const q=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse),depth=-q.z;if(depth<=0)return null;tangent=Math.max(tangent,Math.abs(q.x)/(depth*aspect),Math.abs(q.y)/depth)
 }return Math.max(42,T.MathUtils.radToDeg(2*Math.atan(tangent/.88)))
}
export function sitePosition(face,id){const p=sites.find(q=>q.id===id);if(!faces.includes(face)||!p)throw RangeError('Unknown fictional locus');return [(face==='A'?-.35:.35)+spacing*p.x,planeY,centreZ-spacing*p.y]}
export function markerHeight(score){if(!Number.isInteger(score)||score<0||score>cap)throw RangeError('Unknown fictional score');return .009+.003*score}
// One canvas texel density in both physical face axes. No baked 4:1
// texture can squash the different title, slot, card and move faces.
export function plaqueRasterSize(w,d){
 if(!Number.isFinite(w)||!Number.isFinite(d)||w<=0||d<=0||w>2||d>2)throw RangeError('Invalid fictional plaque face');
 return [Math.max(1,Math.round(w*2048)),Math.max(1,Math.round(d*2048))];
}
export function plaqueRegions(w,h,count){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<24||h<24||![1,2].includes(count))throw RangeError('Invalid fictional plaque raster');
 const px=Math.max(4,Math.round(w*.055)),py=Math.max(4,Math.round(h*.085));
 const width=w-2*px,height=h-2*py;
 if(count===1)return [{x:px,y:py,width,height}];
 const gap=Math.max(3,Math.round(h*.04)),primary=Math.floor((height-gap)*.57);
 return [{x:px,y:py,width,height:primary},{x:px,y:py+primary+gap,width,height:height-gap-primary}];
}
// Measure the actual loaded native font (and repaint after its load).
// Center the *ink*, not the advance box, and never use fillText(maxWidth)
// or independent X/Y scaling. The bounded descending integer search
// proves no larger whole-pixel canonical font fits that exact line.
export function fitPlaqueLine(g,text,region){
 if(typeof text!=='string'||!text||!Object.values(region).every(Number.isFinite)||region.width<=0||region.height<=0)throw TypeError('Invalid fictional plaque line');
 g.textAlign='left';g.textBaseline='alphabetic';
 for(let size=Math.ceil(region.height*2);size>=1;size--){
  g.font='bold '+size+'px Twentieth Century, Arial, sans-serif';const m=g.measureText(text);
  const L=m.actualBoundingBoxLeft,R=m.actualBoundingBoxRight,A=m.actualBoundingBoxAscent,D=m.actualBoundingBoxDescent;
  if(![L,R,A,D].every(Number.isFinite)||L+R<=0||A+D<=0)throw Error('Native plaque ink metrics unavailable');
  if(L+R>region.width||A+D>region.height)continue;
  return {fontSize:size,x:region.x+(region.width+L-R)/2,y:region.y+(region.height+A-D)/2,inkWidth:L+R,inkHeight:A+D};
 }
 throw Error('No fitting fictional plaque text');
}

export function buildDesk(textureFor){
 const scene=new T.Scene(),owners=new Map(),meshes=[],keyMeshes=new Map(),markers=new Map(),highlights=new Map();
 const base=new T.MeshStandardMaterial({color:'#373631',roughness:.69,metalness:.18}),panel=new T.MeshStandardMaterial({color:'#c5b69b',roughness:.75,metalness:.06});
 const key=new T.MeshStandardMaterial({color:'#9c8060'}),active=new T.MeshStandardMaterial({color:'#d6ad6a'}),muted=new T.MeshStandardMaterial({color:'#968b77'}),ringA=new T.MeshBasicMaterial({color:'#f4e6be'}),ringB=new T.MeshBasicMaterial({color:'#7aa5b2'});
 const levels=Array.from({length:cap+1},(_,i)=>new T.MeshBasicMaterial({color:scoreColor(i),toneMapped:false}));
 const add=(name,geometry,material,pos,action=null)=>{const m=new T.Mesh(geometry,material);m.name=name;m.position.set(...pos);scene.add(m);meshes.push(m);if(action)owners.set(m,action);return m};
 const box=(name,w,h,d,x,y,z,m,action=null)=>add(name,new T.BoxGeometry(w,h,d),m,[x,y,z],action);
 function plaque(name,text,x,y,z,w,d,action=null){
  const m=add(name,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:textureFor(name,text,w,d),toneMapped:false,side:T.DoubleSide}),[x,y,z],action);m.rotation.x=-Math.PI/2;return m
 }
 box('Detached fictional surface index base',1.46,.035,1.14,0,.018,-.03,base);
 plaque('Board identity','FICTIONAL MARKS / TWO INDEPENDENT FACES',0,.037,-.545,1.22,.065);
 for(const face of faces){
  const cx=face==='A'?-.35:.35;add('Fictional disk '+face,new T.CylinderGeometry(.25,.25,.024,96),panel,[cx,.054,centreZ]);
  plaque('Face '+face+' identity','FACE '+face+' / INERT INDEX',cx,.039,.16,.49,.055);
  const map=new Map();
  for(const p of sites){
   const a=targetFor(face,p.id),[x,y,z]=sitePosition(face,p.id);
   const body=add('Mark column '+face+' '+p.id,new T.CylinderGeometry(.021,.021,1,24),levels[0],[x,y,z],a);
   const text=plaque('Locus plaque '+face+' '+p.id,p.id,x,y,z,.036,.021,a);map.set(p.id,{body,text});
  }
  const ring=add('Matched locus ring '+face,new T.TorusGeometry(.026,.0018,10,32),ringA,[cx,planeY,centreZ]);ring.rotation.x=-Math.PI/2;markers.set(face,map);highlights.set(face,ring)
 }
 for(const [i,n]of [0,4,8,12].entries()){
  const x=-.45+i*.30;box('Fictional score swatch '+n,.085,.011,.075,x-.06,.045,.245,levels[n]);plaque('Fictional score label '+n,String(n),x+.035,.04,.245,.084,.069)
 }
 const controls=[['Face A','FACE A',['face','A']],['Face B','FACE B',['face','B']],['Even','EVEN',['profile','even']],['Centre','CENTRE',['profile','centre']],['Rim','RIM',['profile','rim']],['Mark','MARK',['mark']],['Reset','RESET',['reset']]];
 for(const [i,[name,text,action]]of controls.entries()){
  const x=-.60+i*.20,a=Object.freeze(action),body=box('Key '+name,.178,.023,.095,x,.047,.425,key,a);plaque('Control '+name,text,x,.060,.425,.168,.081,a);keyMeshes.set(name,body)
 }
 function update(s,result){
  for(const face of faces){
   const map=markers.get(face);
   for(const p of result.faces[face].rows){const m=map.get(p.id),[x,y,z]=sitePosition(face,p.id),h=markerHeight(p.score);m.body.scale.y=h;m.body.position.set(x,y+h/2,z);m.body.material=levels[p.score];m.text.position.set(x,y+h+.001,z)}
   const selected=result.faces[face].rows.find(p=>p.id===s.site),[x,y,z]=sitePosition(face,s.site),ring=highlights.get(face);ring.position.set(x,y+markerHeight(selected.score)+.003,z);ring.material=face===s.face?ringA:ringB;owners.set(ring,targetFor(face,s.site))
  }
  for(const [name,m]of keyMeshes){const choice=name==='Face '+s.face||name.toLowerCase()===s.profile,limited=name==='Mark'&&s.counts[s.face][s.profile]>=markLimit;m.material=limited?muted:choice?active:key}
  scene.updateMatrixWorld(true)
 }
 scene.add(new T.HemisphereLight('#fff3db','#625949',2.0));
 for(const [pos,color,intensity]of [[[.5,1.2,.7],'#fff2d6',2],[[-.6,.8,-.9],'#d8e4e2',1.4]]){const l=new T.DirectionalLight(color,intensity);l.position.set(...pos);scene.add(l)}
 const materials=new Set([base,panel,key,active,muted,ringA,ringB,...levels,...meshes.map(m=>m.material)]);
 return {scene,meshes,owners,markers,highlights,keyMeshes,materials,update}
}
export function createRig(canvas,action,enabled,canDraw){
 const cam=new T.PerspectiveCamera(42,1,.01,8),r=new T.WebGLRenderer({canvas,antialias:true}),removeInputGuard=guardCanvasPointers(canvas),controls=new OrbitControls(cam,canvas);
 controls.minDistance=.35;controls.maxDistance=3.5;controls.enablePan=true;
 const textures=[],labelPainters=[];
 function textureFor(name,word,w,d){
  const lines=Array.isArray(word)?word:[word],c=document.createElement('canvas');[c.width,c.height]=plaqueRasterSize(w,d);const g=c.getContext('2d');
  const paint=()=>{const W=c.width,H=c.height,edge=Math.max(1,Math.round(H*.022)),inset=Math.max(2,Math.round(H*.025));
   g.fillStyle='#eee3ce';g.fillRect(0,0,W,H);g.strokeStyle='#48423a';g.lineWidth=edge;g.strokeRect(inset,inset,W-2*inset,H-2*inset);
   g.fillStyle='#282620';const regions=plaqueRegions(W,H,lines.length);
   for(const [i,text]of lines.entries()){const fit=fitPlaqueLine(g,text,regions[i]);g.fillText(text,fit.x,fit.y)}
  };
  paint();const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;textures.push(tx);labelPainters.push(()=>{paint();tx.needsUpdate=true});return tx
 }
 const desk=buildDesk(textureFor),{scene,meshes,owners}=desk,ray=new T.Raycaster();
 let disposed=false,view='overview',framedView=null,currentRevision=-1,lastFrame=null,configured=null;
 const nativeLost=()=>r.getContext().isContextLost();
 const views=deskViews,clear=()=>r.setClearColor(document.documentElement.dataset.theme==='dark'?'#302f2d':'#e8dfce');
 function ready(){return !disposed&&canvas.isConnected&&canvas.ownerDocument===document&&document.defaultView===window&&canDraw()&&!nativeLost()}
 function clearFrame(){lastFrame=null;g.clear()}
 function viewport(){
  if(!ready()){clearFrame();return null}const b=canvas.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.6);
  const v={x:b.x,y:b.y,width:b.width,height:b.height,ratio,w:Math.floor(b.width*ratio),h:Math.floor(b.height*ratio)};
  if(!Object.values(v).every(Number.isFinite)||v.width<=0||v.height<=0||v.ratio<=0||v.w<=0||v.h<=0){clearFrame();return null}return v
 }
 const sameFrame=(a,b)=>!!a&&!!b&&Object.keys(a).every(k=>a[k]===b[k]);
 const sizeOK=v=>!!configured&&configured.width===v.width&&configured.height===v.height&&configured.ratio===v.ratio;
 const backingOK=v=>sizeOK(v)&&canvas.width===v.w&&canvas.height===v.h&&r.getPixelRatio()===v.ratio&&cam.aspect===v.width/v.height&&framedView===view;
 function render(){
  const v=viewport();if(!v)return false;
  if(!sameFrame(lastFrame,v)||!backingOK(v))clearFrame();if(r.getPixelRatio()!==v.ratio)r.setPixelRatio(v.ratio);
  if(!sizeOK(v)||canvas.width!==v.w||canvas.height!==v.h){r.setSize(v.width,v.height,false);configured=v}
  if(cam.aspect!==v.width/v.height||framedView!==view){const f=deskFov(view,v.width/v.height);if(f===null){clearFrame();return false}cam.aspect=v.width/v.height;cam.fov=f;cam.updateProjectionMatrix();framedView=view}
  if(!sameFrame(v,viewport())||!backingOK(v)){clearFrame();return false}clear();if(!sameFrame(v,viewport())||!backingOK(v)){clearFrame();return false}
  r.render(scene,cam);if(!sameFrame(v,viewport())||!backingOK(v)){clearFrame();return false}lastFrame=v;return true
 }
 function currentFrame(){const v=viewport();if(!v)return null;if(!sameFrame(lastFrame,v)||!backingOK(v)){if(!render())return null;const q=viewport();if(sameFrame(lastFrame,q)&&backingOK(q))return q;clearFrame();return null}return v}
 function setView(k){if(!ready()||!Object.hasOwn(views,k))return;view=k;cameraInput.retire();const [p,t]=views[k];cam.position.set(...p);controls.target.set(...t);controls.update();render()}
 function witness(){const b=currentFrame();if(!b)return null;cam.updateMatrixWorld();return {box:{x:b.x,y:b.y,width:b.width,height:b.height},camera:cam.matrixWorld.elements.slice(),projection:cam.projectionMatrix.elements.slice(),backing:[canvas.width,canvas.height],zoom:cam.zoom,view,revision:currentRevision}}
 const g=createGesture(canvas,witness,(e,w)=>{const b=w.box;ray.setFromCamera({x:2*(e.clientX-b.x)/b.width-1,y:1-2*(e.clientY-b.y)/b.height},cam);const a=pickFrontmost(ray.intersectObjects(meshes.filter(m=>m.visible),false),owners);if(a)action(...a)},()=>enabled()&&!!currentFrame());
 const cameraInput=bindNativeOrbitPointers(controls,canvas,g.clear,()=>ready()&&!!viewport());
 g.install();controls.addEventListener('change',render);
 const ro=new ResizeObserver(()=>{cameraInput.retire();render()});ro.observe(canvas);
 const mo=new MutationObserver(render);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 function update(s,result){if(!ready()){clearFrame();return}if(currentRevision!==s.revision){g.clear();currentRevision=s.revision}desk.update(s,result);render()}
 function dispose(){if(disposed)return;disposed=true;g.dispose();ro.disconnect();mo.disconnect();controls.removeEventListener('change',render);try{cameraInput.dispose()}finally{removeInputGuard()}for(const m of meshes)m.geometry.dispose();for(const t of textures)t.dispose();for(const m of desk.materials)m.dispose();r.dispose()}
 const [pp,tt]=views.overview;cam.position.set(...pp);controls.target.set(...tt);controls.update();
 document.fonts?.load('bold 42px "Twentieth Century"').then(()=>{if(disposed)return;for(const paint of labelPainters)paint();render()}).catch(()=>{});
 function invalidateGraphics(){configured=null;clearFrame()}
 return {update,setView,nativeLost,invalidateGraphics,clearPointer:()=>cameraInput.retire(),dispose};
}
