import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildRig,firstAction,CONTROL_NAMES,cardGlyphLayout} from '../src/lib/equipment/06-01/voxel-rig.mjs';
import {initial,transition,simulate,scaffold,parseRaw,append} from '../public/equipment/06-01/voxel.mjs';
// CPU-only canvas adapter for text texture object creation; no rendered image or GPU claim.
function syntheticCanvasContext(){
 return {font:'bold 12px Arial, sans-serif',fillRect(){},strokeRect(){},fillText(){},save(){},translate(){},scale(){},restore(){},
  // Deliberately modeled font metrics only; not a browser/raster claim.
  measureText(text){const n=Number(this.font.match(/(\d+)px/)[1]);return {actualBoundingBoxLeft:n*.03,actualBoundingBoxRight:n*(text.length*.65-.03),actualBoundingBoxAscent:n*.72,actualBoundingBoxDescent:n*.08};}
 };
}
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>syntheticCanvasContext()})};
function rayFrom(o,d=.25){
 const p=o.getWorldPosition(new T.Vector3()),q=o.getWorldQuaternion(new T.Quaternion()),normal=new T.Vector3(0,0,1).applyQuaternion(q);
 return new T.Raycaster(p.clone().addScaledVector(normal,d),normal.negate().normalize());
}
test('actual Three r182 named nearest teaching panel surfaces and occluder refusal',()=>{
 assert.equal(T.REVISION,'182');const r=buildRig();r.root.updateMatrixWorld(true);
 for(const [n,a]of Object.entries(CONTROL_NAMES)){
  const o=r.root.getObjectByName(n+'_legend');assert.ok(o);const ray=rayFrom(o);
  assert.equal(firstAction(r.root,ray),a,n);
 }
 const label=r.root.getObjectByName('Teaching control heading');assert.equal(firstAction(r.root,rayFrom(label)),null);
 const b=r.root.getObjectByName('GT2_Place_legend'),ray=rayFrom(b),block=new T.Mesh(new T.BoxGeometry(.03,.03,.03),new T.MeshBasicMaterial());
 block.position.copy(ray.ray.at(.08,new T.Vector3()));r.root.add(block);r.root.updateMatrixWorld(true);assert.equal(firstAction(r.root,ray),null);
});
test('same inert carrier and stage translate continuously and reach exact target, actual data mesh count',()=>{
 const rig=buildRig(),carrier=rig.carrier,stage=rig.stage;let s=initial();rig.setState(s);assert.equal(rig.isSettled(),true);
 s=transition(s,'mount');rig.setState(s);assert.equal(rig.isSettled(),false);assert.equal(stage.position.z,.2);assert.equal(carrier.position.z,.2);
 rig.animate(-1);assert.equal(stage.position.z,.2);rig.animate(.01);assert.ok(stage.position.z<.2&&stage.position.z>-.085);assert.equal(stage.position.z,carrier.position.z);
 for(let i=0;i<120&&!rig.isSettled();i++)rig.animate(.05);
 assert.equal(rig.isSettled(),true);assert.equal(stage.position.z,-.085);assert.equal(carrier.position.z,stage.position.z);assert.equal(rig.carrier,carrier);
 s=transition(s,'begin');rig.setState(s);assert.equal(rig.particle.count,0);s=transition(s,'step');rig.setState(s);
 assert.equal(rig.particle.count,824);assert.equal(rig.particle.count,simulate(s.design,s.kernel).metrics.cells);
 const matrix=new T.Matrix4();rig.particle.getMatrixAt(0,matrix);assert.ok(matrix.elements.every(Number.isFinite));
 s=transition(s,'eject');rig.setState(s);assert.equal(rig.particle.count,824);for(let i=0;i<120&&!rig.isSettled();i++)rig.animate(.05);assert.equal(carrier.position.z,.2);assert.equal(stage.position.z,.2);
});

test('measured card layout fits actual bounding-box coordinates returned by context, with original margins and bounded condensation',()=>{
 const headings=[['CONCEPTUAL OPTICS',1024,Math.round(1024*.041/.41)],['SOURCE CABINET CLOSED',1024,Math.round(1024*.028/.41)],['GEOMETRIC TEACHING CONTROLS',1024,Math.round(1024*.035/.48)],['ENLARGED DATA • 1 µm = 10 mm',1024,Math.round(1024*.034/.38)]];
 const labels=['PLACE','BEGIN','LAYER','HOLD','EJECT','RECOVER'].map(x=>[x,1024,Math.round(1024*.025/.067)]);
 for(const [text,w,h] of [...headings,...labels]){
  const g=syntheticCanvasContext(),q=cardGlyphLayout(g,text,w,h);
  assert.equal(g.font,q.font);assert.equal(g.textAlign,'left');assert.equal(g.textBaseline,'alphabetic');
  assert.ok(q.scaleX>=.55&&q.scaleX<=1);
  assert.ok(q.ink.left>=q.padX-1e-9&&q.ink.right<=w-q.padX+1e-9&&q.ink.top>=q.padY-1e-9&&q.ink.bottom<=h-q.padY+1e-9);
  assert.ok(Math.abs(q.x-(q.left-q.right)/2)<1e-12&&Math.abs(q.y-(q.ascent-q.descent)/2)<1e-12);
  assert.equal(q.ink.left+q.ink.right,w);assert.equal(q.ink.top+q.ink.bottom,h);
  if(labels.some(x=>x[0]===text))assert.ok(q.size>76&&q.inkH>=h*.55);
 }
 assert.throws(()=>cardGlyphLayout({...syntheticCanvasContext(),measureText:()=>({})},'label',1024,75),/bounds unavailable/);
});
test('exact previous actual fixture camera/ray reproduces old nonphysical grid fault and corrects only three data overlays; static source and opaque blockers remain',async()=>{
 const rig=buildRig(),initialRaw=append(null,'design',scaffold());rig.setState(parseRaw(initialRaw).state);rig.animate(1);
 const bytes=readFileSync(new URL('../public/equipment/06-01/gt2-documentary.glb',import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'b3895f614a75e5544dc7c5c322dd922113d6497a84ad14b08e710302711e73e2');
 const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const cabinet=gltf.scene.getObjectByName('Cabinet');assert.ok(cabinet);rig.root.add(cabinet);rig.root.updateMatrixWorld(true);
 const rect={x:73.5,y:440.546875,w:744.1875,h:559.03125},parent={w:746.1875,h:561.03125};
 const cam=new T.PerspectiveCamera(40,parent.w/parent.h,.005,20);cam.position.set(1.12,1.32,1.59);cam.lookAt(.97,1.02,0);cam.updateMatrixWorld(true);
 const projected=o=>{const v=o.getWorldPosition(new T.Vector3()).project(cam);return [rect.x+(v.x+1)*rect.w/2,rect.y+(1-v.y)*rect.h/2]};
 const rayAt=(x,y)=>{const ray=new T.Raycaster();ray.setFromCamera({x:2*(x-rect.x)/rect.w-1,y:1-2*(y-rect.y)/rect.h},cam);return ray};
 const place=rig.root.getObjectByName('GT2_Place_legend'),center=projected(place);
 assert.deepEqual(center,[299.91784218544535,889.4707056721911]);
 const ray=rayAt(Math.fround(center[0]),Math.fround(center[1]));
 const annotated=[];rig.root.traverse(o=>{if(o.userData.nonphysicalDataOverlay)annotated.push(o)});
 assert.deepEqual(annotated.map(o=>o.name).sort(),['Computed lattice reference grid','Computed scan center lines','Exact input sample centers']);
 const grid=annotated.find(x=>x.isGridHelper||x.type==='GridHelper');assert.ok(grid);
 const restored=grid.raycast;grid.raycast=T.GridHelper.prototype.raycast;
 const old=ray.intersectObject(rig.root,true)[0];assert.equal(old.object,grid);assert.equal(old.distance,1.3359486290144464);assert.equal(firstAction(rig.root,ray),null);grid.raycast=restored;
 assert.equal(firstAction(rig.root,ray),'mount');assert.equal(ray.params.Line.threshold,1);assert.equal(ray.params.Points.threshold,1);
 for(const [n,action] of Object.entries(CONTROL_NAMES)){
  const [x,y]=projected(rig.root.getObjectByName(n+'_legend'));
  for(const dx of [-.6,0,.6])for(const dy of [-.6,0,.6])assert.equal(firstAction(rig.root,rayAt(Math.fround(x+dx),Math.fround(y+dy))),action,n);
 }
 assert.equal(rig.particle.raycast,T.InstancedMesh.prototype.raycast);
 assert.equal(cabinet.getObjectByName('Closed_right_upper_hood').raycast,T.Mesh.prototype.raycast);
 const staticRay=new T.Raycaster(new T.Vector3(.12,1.4000000000000004,2.9),new T.Vector3(-.004619114299752484,-.04086159305613662,-.9991541392578027));
 assert.equal(staticRay.intersectObject(rig.root,true)[0].object.name,'Closed_right_upper_hood');assert.equal(firstAction(rig.root,staticRay),null);
 const block=new T.Mesh(new T.BoxGeometry(.03,.03,.03),new T.MeshBasicMaterial());block.position.copy(ray.ray.at(.08,new T.Vector3()));rig.root.add(block);rig.root.updateMatrixWorld(true);
 assert.equal(ray.intersectObject(rig.root,true)[0].object,block);assert.equal(firstAction(rig.root,ray),null);
});
