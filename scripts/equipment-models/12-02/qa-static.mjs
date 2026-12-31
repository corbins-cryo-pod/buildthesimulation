// Independently compare exact approved source buildRig CPU model with prospective QA verifier.
// Actual-shaped synthetic receipts only, no browser, GPU or physical claim.
import * as T from '../../../public/vendor/three/three.module.js';
import {OrbitControls} from '../../../public/vendor/three/OrbitControls.js';
import {readFileSync as r} from 'node:fs';import {gunzipSync}from'node:zlib';import assert from'node:assert/strict';
import * as solver from '../../../public/equipment/12-02/reticle.mjs';
import {buildRig,fixedView} from '../../../public/equipment-prototypes/12-02/current/rig.mjs';
import {createCodec} from '../../../public/equipment-prototypes/12-02/current/session.mjs';
import {proof,replay} from './qa-model.mjs';
const inputs=['reference-plan.json','example-pitch.json','verification.json','vr-station.json','references.json'].map(n=>JSON.parse(r('public/equipment/12-02/'+n)));
const codec=createCodec(solver,...inputs),rows=[];const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
function fixture(asset='direct',raw=null,view='controls'){
 const q=buildRig(T,r('public/equipment/12-02/nikon-ti2-optical.glb'),gunzipSync(r('public/simulations/crystal-palace/working-models/12-02.glb.gz')),inputs[3]);q.setPose(solver.pose(codec.parseRaw(raw).state));
 const scene=new T.Scene();scene.add(q.root);q.selectAsset(asset);const f=fixedView(asset,view),aspect=802/642,w=Math.max(f.width,f.height*aspect),cam=new T.OrthographicCamera(-w/2,w/2,w/aspect/2,-w/aspect/2,f.near,f.far);const orbit=new OrbitControls(cam);orbit.enableDamping=false;orbit.enablePan=true;cam.position.fromArray(f.eye);orbit.target.fromArray(f.target);orbit.minZoom=.5;orbit.maxZoom=10;cam.updateProjectionMatrix();orbit.update();cam.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 const attrs={},meshes=[],groups=[];
 q.root.traverse(o=>{const e={name:o.name,uuid:o.uuid,parent:o.parent.uuid,world:o.matrixWorld.toArray(),local:o.matrix.toArray(),visible:o.visible};if(o.isMesh){const g=o.geometry;meshes.push({...e,geometry:g.uuid,material:{name:o.material.name,color:o.material.color.toArray(),opacity:o.material.opacity,flatShading:o.material.flatShading,transparent:o.material.transparent,side:o.material.side,depthWrite:o.material.depthWrite,metalness:o.material.metalness,roughness:o.material.roughness}});attrs[g.uuid]={attributes:Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,{dtype:a.array.constructor.name,itemSize:a.itemSize,count:a.count,bytes:bytes(a.array)}])),index:{dtype:g.index.array.constructor.name,count:g.index.count,bytes:bytes(g.index.array)}}}else groups.push(e)});
 const frame={host:{rect:[119,79,802,642],owner:true,contains:true,className:'host',border:['1px','1px','1px','1px']},theme:'light',canvas:{id:'ti2-model',same:true,owner:true,connected:true,rect:[120,80,800,640],backing:[802,642],dpr:1},camera:{uuid:cam.uuid,type:cam.type,matrix:cam.matrixWorld.toArray(),projection:cam.projectionMatrix.toArray(),position:cam.position.toArray(),quaternion:cam.quaternion.toArray(),zoom:1,left:cam.left,right:cam.right,top:cam.top,bottom:cam.bottom,near:cam.near,far:cam.far},contextLost:false,draw:1,scene:scene.uuid};
 const ray=new T.Raycaster(),hits=[];for(const a of [.02,.5,.98])for(const b of [.02,.5,.98]){const point=[Math.round(120+800*a),Math.round(80+640*b)];ray.setFromCamera({x:2*(point[0]-120)/800-1,y:1-2*(point[1]-80)/640},cam);hits.push({point,owned:true,hit:q.nearest(ray)})}
 assert(hits.some(x=>x.hit));return {name:'modeled-'+asset,raw,asset,view,theme:'light',whole:view==='top',geometry:{frame,meshes,groups,attrs},hits};
}
const a=fixture(),h=fixture('history'),raw20=codec.appendRaw(codec.appendRaw(null,{action:'toggle',value:null}),{action:'focus',value:1}),t=fixture('direct',raw20);
function yes(name,f){f();rows.push({name,accepted:true})}
function no(name,f){assert.throws(f,name);rows.push({name,accepted:false})}
yes('exact-direct-orthographic-native-shaped-matrices',()=>assert.equal(proof(a).counts.direct.triangles,12832));
yes('exact-history-rigid-passive-native-shaped-matrices',()=>assert(proof(h).hits.filter(Boolean).every(x=>x.action===null)));
yes('exact-20x-focus-original-source-pose',()=>assert.equal(proof(t).raw,raw20));
yes('original-separate-raster',()=>assert.equal(replay(raw20).state.mag,20));
const cases=[
 ['wrong-default-near-far',z=>{z.geometry.frame.camera.near=.1;z.geometry.frame.camera.far=2000}],
 ['wrong-current-matrix',z=>z.geometry.meshes[0].world[12]+=.1],
 ['wrong-physical-material',z=>z.geometry.meshes[0].material.color[0]+=.1],
 ['boolean-frame-ordinal',z=>z.geometry.frame.draw=true],
 ['native-canvas-foreign-owner',z=>z.geometry.frame.canvas.owner=false],
 ['duplicate-source-mesh-uuid',z=>z.geometry.meshes[1].uuid=z.geometry.meshes[0].uuid],
 ['duplicate-group-uuid',z=>z.geometry.groups[1].uuid=z.geometry.groups[0].uuid],
 ['history-foreign-effective-visibility',z=>z.geometry.groups.find(x=>x.name==='Rigid historical source base-center registration').visible=true],
 ['wrong-source-hit-uuid',z=>z.hits.find(x=>x.hit).hit.sourceUUID='foreign'],
 ['wrong-source-primitive',z=>z.hits.find(x=>x.hit).hit.primitive=9999],
 ['boolean-source-index',z=>z.hits.find(x=>x.hit).hit.nodeIndex=true],
 ['wrong-source-action',z=>z.hits.find(x=>x.hit).hit.action='foreign'],
 ['wrong-source-intersection',z=>z.hits.find(x=>x.hit).hit.world[0]+=.01],
 ['wrong-source-distance',z=>z.hits.find(x=>x.hit).hit.distance+=.1],
 ['wrong-retained-original-position-bytes',z=>{const o=z.geometry.attrs[z.geometry.meshes[0].geometry].attributes.position,b=Buffer.from(o.bytes,'base64');b[0]^=1;o.bytes=b.toString('base64')}],
 ['wrong-retained-original-index-bytes',z=>{const o=z.geometry.attrs[z.geometry.meshes[0].geometry].index,b=Buffer.from(o.bytes,'base64');b[0]^=1;o.bytes=b.toString('base64')}],
 ['wrong-native-ray-ownership',z=>z.hits[0].owned=false],
 ['forged-source-event-state',z=>z.raw=raw20],
 ['foreign-camera-position',z=>z.geometry.frame.camera.position[0]+=123],
 ['foreign-camera-quaternion',z=>z.geometry.frame.camera.quaternion=[0,0,0,1]],
 ['wrong-fixed-zoom',z=>z.geometry.frame.camera.zoom=9],
 ['wrong-fixed-frustum',z=>{z.geometry.frame.camera.left=-100;z.geometry.frame.camera.right=100}],
 ['wrong-backing',z=>z.geometry.frame.canvas.backing=[1,1]],
 ['wrong-common-root-world',z=>z.geometry.groups.find(x=>x.name==='Original Ti2-E source and distinct historical geometry').world[12]=999],
 ['wrong-historical-registration-matrix',z=>z.geometry.groups.find(x=>x.name==='Rigid historical source base-center registration').local[12]=999],
 ['wrong-named-fixed-view',z=>z.view='rear'],
 ['wrong-theme',z=>z.theme='dark'],
 ['wrong-whole-flag',z=>z.whole=true],['wrong-named-grid-pixel',z=>z.hits[0].point[0]+=1],['missing-grid-pixel',z=>z.hits.pop()],['duplicate-grid-pixel',z=>z.hits[0].point=z.hits[1].point]
];
for(const [name,mut]of cases)no(name,()=>{const z=structuredClone(a);mut(z);proof(z)});
// Exact above-source polar safety normalization observed in first actual,
// independent fixture real vendor controller. No tolerance widened.
const top=fixture('direct',null,'top'),htop=fixture('history',null,'top');
yes('pinned-vendor-top-polar-normalized-direct',()=>{assert.deepEqual(top.geometry.frame.camera.position,[.04,1.449999999999891,.0020011150000000004]);proof(top)});
yes('pinned-vendor-top-polar-normalized-history',()=>proof(htop));
no('unclamped-literal-top-eye-rejected',()=>{const z=structuredClone(top),f=fixedView('direct','top'),c=z.geometry.frame.camera,cam=new T.OrthographicCamera(c.left,c.right,c.top,c.bottom,c.near,c.far);cam.position.fromArray(f.eye);cam.lookAt(...f.target);cam.updateMatrixWorld(true);Object.assign(c,{position:cam.position.toArray(),quaternion:cam.quaternion.toArray(),matrix:cam.matrixWorld.toArray()});proof(z)});
console.log(JSON.stringify({scope:'modeled exact approved source geometry and typed independent QA controls only; no Chromium or physical operation',checks:rows,negative:rows.filter(x=>!x.accepted).length}));
