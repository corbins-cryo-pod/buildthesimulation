// QA-only exact source-bound metric evidence. Reads frozen stock source;
// never mutates the product scene, model, or input.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {SOURCE_FRAME} from './review.mjs';
const PINS={"public/models/crystal-palace-vr/machines-grab.glb":{"bytes":1992228,"git":"5484b2f3cad534bc111e504722612ce3ea7a92a4","sha256":"4edbc4e8d0f84a6d4dbf6ddb51569d303de2164e95550609f615d300fc0d6a90"},"public/models/crystal-palace-vr/equipment-footprints.json":{"bytes":18177,"git":"48cc996f315e8a310aff0f47ba217280cb03e892","sha256":"16de469fd652825a6f064ff61668de963f5c8f600383ba0c56363fb8d5e9504c"},"src/lib/crystal-palace/approved-furniture-layout.json":{"bytes":53581,"git":"df6019806fd37a57d3a6da2d4350ff4f6fc4e21c","sha256":"f1877e63f1a70bdbaf241285235a7978be0319eddbef0847d476b94884932593"},"src/lib/crystal-palace/table-layout.js":{"bytes":23658,"git":"db72ed4999863309bc84701421f138047f2dd7e6","sha256":"4137a6ee79e4ae556f071517b5dc9c044c0b3426c1ff25b429472268d36715a4"},"src/lib/crystal-palace/equipment-targets.js":{"bytes":19791,"git":"b87731fff89dade7bd2053736efa574eff036afc","sha256":"f22cab273b0ef947f28e5319febdee599c539c7f64ac3cc7e347da21904a1d95"},"src/lib/crystal-palace/native-wedge-host.js":{"bytes":60124,"git":"38d05387b6a01faf6f21afdccd444ac19d8be4de","sha256":"75da65ee5a3c254cbfe24957b31364d6bb902274dce41c5ac043effc044df14c"},"public/equipment-prototypes/08-02/index.html":{"bytes":4485813,"git":"a2273421493e34ba4908aa6e127fc2ae82efc091","sha256":"0e4ad197ce8a6947157f2dee0d537376cdf7ceedd8522eafaa3ff1a966224316"},"public/equipment-prototypes/08-02/current/model-asset.mjs":{"bytes":12890,"git":"aa9a748a5e9d48dcbae8be3580dd515c6b8ebc9d","sha256":"2e8ed9eae8a2205f4ad1e237b56820a73d85df6ed033b96ffb408387d6215f63"},"public/equipment-prototypes/08-02/current/startup-resources.mjs":{"bytes":2078,"git":"85d33a5ca98bb4bc15bb41f8b70bafbe410c6e52","sha256":"9b6596a526369bb19d5475538bad0e858587401efafda0ae092b23fb8ead362b"},"package-lock.json":{"bytes":218781,"git":"f09f076f9778c7792deb19a8e391138474a8f319","sha256":"5aa68af45465d1042ecb0cb2bc29f26868a4c7f738509f1ffac5d9ce567b37c0"}};
const digest=(a,d)=>createHash(a).update(d).digest('hex');
export function assertExactBytes(bytes,pin){
 assert(pin&&Number.isInteger(pin.bytes)&&typeof pin.git==='string'&&typeof pin.sha256==='string','missing exact frozen pin');
 assert.equal(bytes.length,pin.bytes,'source bytes');
 assert.equal(digest('sha256',bytes),pin.sha256,'source SHA256');
 assert.equal(digest('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])),pin.git,'source Git blob');
 return bytes;
}
const expectedBasis=[.12637205,0,-.99198294,0,0,1,0,0,.99198294,0,.12637205,0,11.99037933,.89999998,1.52749562,1];
const expectedFootprint=[11.99038,1.5275,.34,.35,1.44409,1.43,.9];
const expectedLocal=[-.34,0,-.35,.34,.53,.35];
function parseGLB(b){
 assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
 const n=b.readUInt32LE(12);assert.equal(b.readUInt32LE(16),0x4e4f534a);assert(n>0&&20+n<=b.length);
 return JSON.parse(b.subarray(20,20+n).toString('utf8').trim());
}
const exact=(a,b)=>assert.deepEqual(a,b);
export async function deriveSourceFrame(root){
 const dir=resolve(root),data={};
 for(const [name,pin] of Object.entries(PINS))data[name]=assertExactBytes(await readFile(resolve(dir,name)),pin);
 const getJSON=p=>JSON.parse(data[p].toString('utf8'));
 const asset=getJSON('public/models/crystal-palace-vr/equipment-footprints.json');
 const layout=getJSON('src/lib/crystal-palace/approved-furniture-layout.json');
 const machines=parseGLB(data['public/models/crystal-palace-vr/machines-grab.glb']);
 const nodes=machines.nodes,match=nodes.map((n,i)=>[n,i]).filter(([n])=>n.extras?.equipmentId==='08-02');
 assert.equal(match.length,1);assert.equal(match[0][1],777);
 const n=match[0][0];assert.equal(n.name,'Station_08-02');exact(n.extras.equipmentBasis,expectedBasis);exact(n.extras.equipmentLocalBounds,expectedLocal);
 // Stock displacement binds the authored original world node. Verify its
 // unique GLB parent chain carries no other transform before applying delta.
 const ancestry=[];let idx=777;
 for(;;){
  assert(!ancestry.includes(idx));ancestry.push(idx);const node=nodes[idx];
  assert(!node.matrix||JSON.stringify(node.matrix)===JSON.stringify([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]));
  exact(node.translation??[0,0,0],[0,0,0]);exact(node.rotation??[0,0,0,1],[0,0,0,1]);exact(node.scale??[1,1,1],[1,1,1]);
  const parents=nodes.map((p,i)=>[p,i]).filter(([p])=>p.children?.includes(idx));assert(parents.length<=1);
  if(!parents.length){assert(machines.scenes[machines.scene??0].nodes.includes(idx));break;}idx=parents[0][1];
 }
 const src=asset.stations['08-02'];exact(src,expectedFootprint);
 const selected=layout.tables.filter(x=>x.kind==='device'&&x.source==='08-02');assert.equal(selected.length,1);const dest=selected[0];assert.equal(dest.id,'device:08-02');exact([dest.x,dest.y,dest.z,dest.yaw],[9.26,.9,2.0217,-1.5633]);
 assert.equal(layout.tables.filter(x=>x.id==='custom:25'&&x.kind==='custom').length,1);
 const row=[dest.x,dest.z,src[2],src[3],src[4]+dest.yaw,dest.y+src[5]-src[6],dest.y];
 exact(row,SOURCE_FRAME.placement.row);
 const lock=getJSON('package-lock.json');assert.equal(lock.packages['node_modules/three'].version,'0.182.0');
 const three=await import(pathToFileURL(resolve(dir,'node_modules/three/build/three.module.js')).href);
 const {GLTFLoader}=await import(pathToFileURL(resolve(dir,'node_modules/three/examples/jsm/loaders/GLTFLoader.js')).href);
 assert.equal(three.REVISION,'182');
 const model=await import(pathToFileURL(resolve(dir,'public/equipment-prototypes/08-02/current/model-asset.mjs')).href);
 assert.equal(model.MODEL_SHA256,SOURCE_FRAME.source);
 const html=data['public/equipment-prototypes/08-02/index.html'];
 const donor=model.embeddedModel(html.toString('utf8'));assert.equal(donor.length,2761576);assert.equal(digest('sha256',donor),SOURCE_FRAME.source);
 const group=await model.detailedModel(new GLTFLoader(),{fetchAsset:async p=>{assert.equal(p,model.MODEL_SOURCE);return new Response(html);}});
 group.updateMatrixWorld(true);
 const neutral=new three.Box3().setFromObject(group,true),center=neutral.getCenter(new three.Vector3()),base=group.position.clone(),sourceLocal=group.matrix.clone();
 exact(neutral.min.toArray(),[-0.3400000035762787,-3.7592843699085776e-8,-0.3500000014901161]);
 exact(neutral.max.toArray(),[0.3400000035762787,0.5300000309944153,0.3499999865889549]);
 exact(center.toArray(),[0,0.2649999967007858,-7.450580596923828e-9]);exact(base.toArray(),[0,0,0]);exact(sourceLocal.elements,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 // Exact original stationPose/homeDelta, source-local bound and host alignment.
 const [x,z,,,a]=src,[X,Z,,,A]=row,theta=Math.atan2(Math.sin(A-a),Math.cos(A-a));
 const delta=new three.Matrix4().makeRotationY(theta).setPosition(X-Math.cos(theta)*x-Math.sin(theta)*z,row[6]-src[6],Z+Math.sin(theta)*x-Math.cos(theta)*z);
 const anchor=new three.Matrix4().fromArray(n.extras.equipmentBasis).premultiply(delta);
 const local=new three.Box3(new three.Vector3().fromArray(n.extras.equipmentLocalBounds,0),new three.Vector3().fromArray(n.extras.equipmentLocalBounds,3));
 const offset=local.getCenter(new three.Vector3()).sub(center);offset.y=local.min.y-neutral.min.y;
 exact(offset.toArray(),[0,3.7592843699085776e-8,7.450580596923828e-9]);
 const world=anchor.clone().multiply(sourceLocal.clone().setPosition(base.clone().add(offset))),m=world.elements;
 const a0=m.slice(0,3),b0=m.slice(4,7),c0=m.slice(8,11),dot=(u,v)=>u.reduce((p,x,i)=>p+x*v[i],0);
 const gram=[dot(a0,a0),dot(b0,b0),dot(c0,c0),dot(a0,b0),dot(a0,c0),dot(b0,c0),dot([a0[1]*b0[2]-a0[2]*b0[1],a0[2]*b0[0]-a0[0]*b0[2],a0[0]*b0[1]-a0[1]*b0[0]],c0)];
 // Exact source-derived matrix and Gram must agree with the reviewed constants,
 // not merely be close to an arbitrary near-rigid transform.
 exact(m,SOURCE_FRAME.matrix);exact(gram,SOURCE_FRAME.gram);
 const scale=Math.sqrt(gram[0]),residual=scale-1;
 return {scope:'frozen installed 08-02 authenticated stock source; no measured physical calibration, no source correction',pins:PINS,source:SOURCE_FRAME.source,placement:SOURCE_FRAME.placement,nodeIndex:777,ancestry,stockBasis:expectedBasis,stockFootprint:src,approvedDestination:{x:dest.x,y:dest.y,z:dest.z,yaw:dest.yaw},theta,delta:delta.elements,anchor:anchor.elements,neutral:{min:neutral.min.toArray(),max:neutral.max.toArray(),center:center.toArray()},sourceLocal:sourceLocal.elements,offset:offset.toArray(),matrix:m,gram,determinant:gram[6],relativeXZScaleResidual:residual,spanResidualMetres:1.2*residual,spanResidualPixels:1600*residual,threeRevision:three.REVISION,expectation:'exact source matrix/Gram, actual live matrix comparison remains original strict 1e-9, no general nonrigid allowance; camera lookAt and fixed 1.20m projection unchanged'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 assert(process.argv.length===4,'source-basis.mjs ROOT OUT');
 const receipt=await deriveSourceFrame(process.argv[2]);await writeFile(process.argv[3],JSON.stringify(receipt,null,2)+'\n');
 console.log(JSON.stringify({matrix:receipt.matrix,gram:receipt.gram,relativeXZScaleResidual:receipt.relativeXZScaleResidual,spanResidualMetres:receipt.spanResidualMetres,spanResidualPixels:receipt.spanResidualPixels}));
}
