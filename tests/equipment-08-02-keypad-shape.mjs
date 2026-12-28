import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../public/vendor/three/three.module.js';
import {detailedModel,requiredSourceNode} from '../public/equipment-prototypes/08-02/current/model-asset.mjs';
import {keypadVisual} from '../public/equipment-prototypes/08-02/current/keypad-visual.mjs';
import {KEYPAD_SHAPE} from '../public/equipment-prototypes/08-02/current/keypad-shape-data.mjs';
import {createNativeRig} from '../public/equipment-prototypes/08-02/current/native-rig.mjs';
import {state,run,panelOf} from '../public/equipment-prototypes/08-02/current/device.mjs';
import {fitPerspective} from '../public/equipment-prototypes/08-02/current/metric-camera.mjs';
registerHooks({resolve(x,c,n){return n(x==='/vendor/three/three.module.js'?new URL('../public/vendor/three/three.module.js',import.meta.url).href:x,c);}});
const loader=async()=>{const {GLTFLoader}=await import('../public/simulations/foundry/cleanroom-gltf.js');return detailedModel(new GLTFLoader(),{fetchAsset:async()=>({ok:true,text:async()=>readFileSync(new URL('../public/equipment-prototypes/08-02/index.html',import.meta.url),'utf8')})});};
const visible=o=>{for(;o;o=o.parent)if(o.visible===false)return false;return true;};
const opaque=o=>(Array.isArray(o.material)?o.material:[o.material]).some(m=>m?.visible!==false&&(m?.opacity??1)>.1);
const nearest=(root,ray)=>ray.intersectObject(root,true).find(h=>visible(h.object)&&opaque(h.object));
const read=()=>JSON.parse(readFileSync(new URL('../docs/equipment-development/08-02-keypad-photo-contours.json',import.meta.url),'utf8'));
test('source-derived 18 D keys with no AD STEP, projective layout to exact donor membrane, no original photo pixels',()=>{
 assert.deepEqual(KEYPAD_SHAPE,read());assert.equal(Object.keys(KEYPAD_SHAPE.caps).length,18);
 assert.ok(Object.keys(KEYPAD_SHAPE.caps).every(k=>!k.includes('STEP')));
 assert.equal(KEYPAD_SHAPE.authoredPlateMm[0],118);assert.equal(KEYPAD_SHAPE.authoredPlateMm[1],137);
 assert.ok(KEYPAD_SHAPE.minOutlineGapMm>2.0&&KEYPAD_SHAPE.virtualBevelMm<=.2);
 for(const c of Object.values(KEYPAD_SHAPE.caps)){
  assert.ok(c.outlineMm.length>=10&&c.outlineMm.length<30);
  assert.ok(c.outlineMm.every(([x,z])=>Math.abs(x+c.centerMm[0])<59&&Math.abs(z+c.centerMm[1])<68.5));
 }
 const cap=k=>KEYPAD_SHAPE.caps[k];
 for(const k of ['SEARCH','LOOP','TAIL'])assert.ok(cap(k+'_PLUS').centerMm[1]<cap(k+'_MINUS').centerMm[1]);
 // The central sectors are now curved and concave. Photo geometry must
 // not become four oversized convex direction buttons over the ± pair.
 for(const k of ['UP','DOWN','LEFT','RIGHT']){
  const q=cap(k).outlineMm,cross=[];
  for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],c=q[(i+2)%q.length];cross.push((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]));}
  assert.ok(cross.some(v=>v>0)&&cross.some(v=>v<0),k);
 }
});
test('optional photo-informed keypad: actual donor source restoration, all 18 real rays, no rear alias, no detached LED',async()=>{
 const root=await loader(),host=new T.Group();host.position.set(2.8,1.1,-3.4);host.rotation.y=.7;root.rotation.y=-.4;host.add(root);host.updateMatrixWorld(true);
 const parent=requiredSourceNode(root,'Keypad'),membrane=requiredSourceNode(root,'Membrane keypad charcoal'),ink=requiredSourceNode(root,'Keypad • Warm white buttons');
 const old={mesh:membrane.geometry,mat:membrane.material,ink:ink.visible,box:new T.Box3().setFromObject(root,true)};
 const source=new Map(Object.keys(KEYPAD_SHAPE.caps).map(k=>{const g=requiredSourceNode(parent,'Key_'+k),c=requiredSourceNode(g,k+' keycap');return [k,{g,c,pos:g.position.clone(),geometry:c.geometry,material:c.material}];}));
 let borrowedDisposed=0;[old.mesh,old.mat,...[...source.values()].flatMap(x=>[x.geometry,x.material])].forEach(g=>g.addEventListener('dispose',()=>borrowedDisposed++));
 const rig=keypadVisual(T,parent,{photoShape:true});assert.equal(rig.photoShape,true);assert.equal(rig.items.length,18);
 assert.throws(()=>keypadVisual(T,parent),/live visual binding/);
 host.updateMatrixWorld(true);
 assert.equal(ink.visible,false);assert.deepEqual(membrane.geometry.attributes.position.array,old.mesh.attributes.position.array);assert.deepEqual(membrane.geometry.attributes.normal.array,old.mesh.attributes.normal.array);
 const now=new T.Box3().setFromObject(root,true);assert.ok(now.min.distanceTo(old.box.min)<1e-9&&now.max.distanceTo(old.box.max)<1e-9);
 const normal=new T.Vector3(0,1,0).applyQuaternion(parent.getWorldQuaternion(new T.Quaternion())),controlHits={};
 let vertices=0;
 for(const [name,x] of source){
  const [X,Z]=KEYPAD_SHAPE.caps[name].centerMm;
  assert.ok(Math.abs(x.g.position.x-X*.001)<1e-12&&Math.abs(x.g.position.z-Z*.001)<1e-12);
  const p=x.c.geometry.attributes.position,uv=x.c.geometry.attributes.uv,box=new T.Box3().setFromBufferAttribute(p);
  assert.ok(Math.abs(box.max.y-box.min.y-.0018)<1e-9);
  assert.ok(uv.array.every(v=>Number.isFinite(v)&&v>=-1e-6&&v<=1+1e-6));
  const center=x.g.getWorldPosition(new T.Vector3()),ray=new T.Raycaster(center.clone().addScaledVector(normal,.08),normal.clone().negate());
  const hit=nearest(root,ray);assert.equal(hit?.object,x.c,name);controlHits[name]=true;vertices+=p.count;
  // 1.3mm expected virtual press travel retains top above the source membrane.
  const Y=x.g.position.y;x.g.position.y-=.0013;host.updateMatrixWorld(true);assert.equal(nearest(root,ray)?.object,x.c,name);x.g.position.y=Y;host.updateMatrixWorld(true);
 }
 // Direct view from the actual rear, not arbitrary cap-front ray.
 root.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(root,true),c=new T.PerspectiveCamera(42,1.22,.00016,24);
 const rearDir=new T.Vector3(0,0,-1).applyQuaternion(root.getWorldQuaternion(new T.Quaternion()));
 fitPerspective(T,c,b,rearDir,{margin:.86});
 for(const x of source.values()){
  const q=x.g.getWorldPosition(new T.Vector3()).project(c),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(q.x,q.y),c);
  assert.notEqual(nearest(root,ray)?.object,x.c);
 }
 const manual=rig.items.find(x=>x.group.name==='Key_MANUAL'),before=manual.label.texture.image.data.slice();rig.manualIndicator(true);assert.notDeepEqual(manual.label.texture.image.data,before);rig.manualIndicator(false);assert.deepEqual(manual.label.texture.image.data,before);
 rig.dispose();rig.dispose();assert.equal(ink.visible,old.ink);assert.equal(membrane.geometry,old.mesh);assert.equal(membrane.material,old.mat);
 for(const x of source.values()){assert.ok(x.g.position.equals(x.pos));assert.equal(x.c.geometry,x.geometry);assert.equal(x.c.material,x.material);}
 assert.equal(borrowedDisposed,0);
 const second=keypadVisual(T,parent,{photoShape:true});second.dispose();
 console.log('All',Object.keys(controlHits).length,'actual rays; derived cap vertices',vertices,'source resource restoration exact.');
});

test('actual native 18-key photo-shaped hardware routes exact program controls and paints source LCD state',async()=>{
 const root=await loader();root.position.y=.9;const scene=new T.Scene();scene.add(root);
 const rig=createNativeRig(T,root,{programMemory:s=>({slot:s.program.slot,slotRevision:s.program.slot===2?1:null})}),p=requiredSourceNode(root,'Keypad');let s=state(),clock=0;
 const normal=new T.Vector3(0,1,0).applyQuaternion(p.getWorldQuaternion(new T.Quaternion()));
 const expected={loopPlus:['loop',1],loopMinus:['loop',-1],searchPlus:['search',1],searchMinus:['search',-1],tailPlus:['tail',1],tailMinus:['tail',-1],keyUp:['up'],keyDown:['down'],keyLeft:['left'],keyRight:['right'],keyPlus:['plus'],keyMinus:['minus'],keyAdd:['add'],keySave:['save'],keyLoad:['load'],enter:['enter'],escape:['escape']};
 function pick(key){const node=rig.physicalControl(key),pt=node.getWorldPosition(new T.Vector3()),ray=new T.Raycaster(pt.clone().addScaledVector(normal,.08),normal.clone().negate());return rig.pick(ray);}
 scene.updateMatrixWorld(true);
 for(const [k,[value,delta]] of Object.entries(expected)){const a=pick(k);assert.equal(a?.type,'programKey',k);assert.equal(a.key,value,k);if(delta)assert.equal(a.delta,delta,k);}
 assert.equal(pick('mode').type,'manualMode');
 function apply(a,expect=true){const r=run(s,{...a,now:clock+=1000});assert.equal(r.ok,expect,r.notice);s=r.state;rig.advance(s,clock);scene.updateMatrixWorld(true);return r;}
 apply({type:'power'});
 assert.equal(s.program,undefined);
 const key=rig.physicalControl('keyPlus'),y=key.position.y,action=pick('keyPlus');rig.pulseSurface(action,clock+1000);apply(action);assert.ok(key.position.y<y);assert.ok(rig.lcd.rows()[1].includes('0.01'));rig.advance(s,clock+200);assert.equal(key.position.y,y);
 for(let i=0;i<3;i++)apply(pick('keyDown'));assert.ok(rig.lcd.rows()[0].includes('B2/2'));
 apply(pick('loopPlus'));assert.equal(s.apex,170);assert.ok(rig.lcd.rows()[1].includes('170U'));
 apply(pick('tailPlus'));assert.equal(s.program.config.wires[0].tailTenth,1);assert.ok(rig.lcd.rows()[2].includes('TAIL 0.1'));
 apply(pick('keySave'));assert.ok(rig.lcd.rows()[0].includes('SAVE'));assert.ok(rig.lcd.rows()[2].includes('EMPTY SLOT'));apply({type:'toolLifter'});assert.equal(s.toolLifted,true);assert.equal(s.program.dialog,'save');
 apply(pick('keyPlus'));assert.equal(s.program.slot,2);assert.ok(rig.lcd.rows()[2].includes('OCCUPIED R1')&&rig.lcd.rows()[3].includes('OVERWRITE'));apply(pick('enter'),false);
 apply(pick('escape'));assert.equal(s.program.dialog,null);
 apply({type:'toolLifter'});apply(pick('mode'));assert.ok(rig.lcd.rows()[0].includes('MANUAL Z'));
 assert.equal(panelOf(s).mode,'manual');rig.dispose();
});
