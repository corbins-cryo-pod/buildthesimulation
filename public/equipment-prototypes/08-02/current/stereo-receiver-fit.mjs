// Pure source-bound 12-01 receiver geometry evidence. No network, renderer,
// live seat, storage, microscope image, calibration or physical fit claim.
// Original revised hierarchy and flattened installed GLB must both match
// the exact known source bytes. No new mesh or second workpiece is generated.
import {metricLocalPoint,SEATS} from './coupon-inspection-handoff.mjs';

export const V12_SOURCE=Object.freeze({
 stationId:'12-01',revision:'d302b59cdb80878b396bab8cf2a1585759464d19',
 revisedEntry:'https://buildthesimulation.com/equipment-revised/12-01/ZEISS-Discovery-V12-Interactive.html',
 revisedScriptSha256:'aa659c8f08a399f2eef6d757878459ff209053a314f469231119acaf19a97851',
 donorSha256:'f523e79c6684b3ec8d826a0022e4ea9f98b6fb834fc98d7cf1f24b54ab7d7471',donorByteLength:850076,
 workingPath:'public/simulations/crystal-palace/working-models/12-01.glb.gz',
 workingGitBlob:'9a4fe6ea245b9baa3622066767973c4d2c9dc6f0',
 workingGzipSha256:'30325c06e9ab44ef868d1bc4667421ef641675831f5703a8e676f0d8efdc8563',workingGzipByteLength:174899,
 workingSha256:'3b40d943c02388b856d6a00909600b7cc505f641c457cf64b3e6d165d1edf651',workingByteLength:890088,
 originalRegisterGitBlob:'2ccaa3afa730b08b404707765fcae9c31d04d23d',
 originalRegisterSha256:'ddbe57602e80ed06cdc4cf10aeed7b3b31d2720810c7f79a9f7d40bdca7eff13',
 manual:'https://asset-downloads.zeiss.com/catalogs/download/mic/2a32330d-32e6-40a6-9690-c32339717e15/EN_IM_SteREO_Discovery_V05_IVD.pdf',
 product:'https://www.zeiss.com/microscopy/en/products/light-microscopes/stereo-and-zoom-microscopes/stereo-discovery-v12.html'
});
// Source constraints from the EXACT digest-pinned revised Jt/dx/fx/Nd,
// not the old 14-node register comparator or Phase V generic fixture.
export const V12_VIRTUAL=Object.freeze({focusMinMm:-4,focusMaxMm:24,serviceFocusMinMm:8,focusDefaultMm:3,
 coarseStepMm:2,fineStepMm:.5,stageAxisLimitMm:7,stageStepMm:1,zooms:Object.freeze([.8,1.6,3.2,6.4,10]),
 focusAxis:'Y',stageAxes:'X right, -Z away',focusRelativeToGridDatum:true});
const scoped='Nominal geometry and existing virtual travel constraints, not hardware qualification, rendered inspection or optical calibration.';
const trusted=new WeakSet();
const finite=x=>typeof x==='number'&&Number.isFinite(x);
function check(x,message){if(!x)throw Error(message);}
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;}
function inertRequest(o,keys){
 if(!o||Object.getPrototypeOf(o)!==Object.prototype)return null;
 const actual=Reflect.ownKeys(o),allowed=new Set(keys),out={};
 if(actual.length!==keys.length||actual.some(k=>!allowed.has(k)))return null;
 for(const k of keys){const d=Object.getOwnPropertyDescriptor(o,k);if(!d?.enumerable||!Object.hasOwn(d,'value'))return null;out[k]=d.value;}
 return out;
}
const id4=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mul(a,b){return Array.from({length:16},(_,i)=>{const r=i%4,c=Math.floor(i/4);return a[r]*b[c*4]+a[r+4]*b[c*4+1]+a[r+8]*b[c*4+2]+a[r+12]*b[c*4+3];});}
function point(m,x,y,z){return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];}
const translation=(x,y,z)=>{const a=id4();a[12]=x;a[13]=y;a[14]=z;return a;};
function nodeMatrix(n){
 if(n.matrix){check(n.matrix.length===16&&n.matrix.every(finite),'Invalid source matrix.');return n.matrix.slice();}
 const [x,y,z,w]=n.rotation??[0,0,0,1],s=n.scale??[1,1,1],t=n.translation??[0,0,0];
 check([x,y,z,w,...s,...t].every(finite),'Invalid source TRS.');
 return [(1-2*(y*y+z*z))*s[0],2*(x*y+z*w)*s[0],2*(x*z-y*w)*s[0],0,
  2*(x*y-z*w)*s[1],(1-2*(x*x+z*z))*s[1],2*(y*z+x*w)*s[1],0,
  2*(x*z+y*w)*s[2],2*(y*z-x*w)*s[2],(1-2*(x*x+y*y))*s[2],0,...t,1];
}
async function sha(bytes){check(globalThis.crypto?.subtle,'SHA-256 unavailable.');return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');}
function snapshotBytes(bytes,size){
 check(ArrayBuffer.isView(bytes)&&Object.getPrototypeOf(bytes)===Uint8Array.prototype&&
  !['length','byteLength','byteOffset','buffer','constructor','slice','subarray'].some(k=>Object.hasOwn(bytes,k))&&
  !Object.hasOwn(bytes,Symbol.iterator)&&bytes.length===size,'Expected exact bounded source bytes.');
 return new Uint8Array(bytes);
}
function glb(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 check(d.getUint32(0,true)===0x46546c67&&d.getUint32(4,true)===2&&d.getUint32(8,true)===bytes.length,'Invalid GLB header.');
 const j=d.getUint32(12,true),offset=20+j;
 check(j>0&&offset+8<=bytes.length&&d.getUint32(16,true)===0x4e4f534a,'Invalid GLB JSON.');
 const g=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,offset)));
 const len=d.getUint32(offset,true);
 check(d.getUint32(offset+4,true)===0x004e4942&&offset+8+len===bytes.length,'Invalid GLB binary.');
 return {g,bin:new DataView(bytes.buffer,bytes.byteOffset+offset+8,len)};
}
function accessor(model,i,type){
 const {g,bin}=model,a=g.accessors[i],v=g.bufferViews[a?.bufferView];
 check(a&&v&&v.buffer===0&&!a.sparse&&!a.normalized&&a.type===type&&Number.isSafeInteger(a.count)&&a.count>=0,'Unsupported source accessor.');
 const info={5121:[1,'getUint8'],5123:[2,'getUint16'],5125:[4,'getUint32'],5126:[4,'getFloat32']}[a.componentType],width=type==='VEC3'?3:1;
 check(info&&((type==='VEC3'&&a.componentType===5126)||(type==='SCALAR'&&a.componentType!==5126)),'Unexpected geometry attribute.');
 const [size,read]=info,start=(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??size*width;
 check(Number.isSafeInteger(start)&&Number.isSafeInteger(stride)&&start>=0&&stride>=size*width&&start+(Math.max(0,a.count-1))*stride+width*size<=bin.byteLength,'Invalid source range.');
 const out=new Float64Array(a.count*width);
 for(let n=0;n<a.count;n++)for(let c=0;c<width;c++)out[n*width+c]=bin[read](start+n*stride+c*size,true);
 check(out.every(finite),'Nonfinite source geometry.');return out;
}
function bounds(pos){let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<pos.length;i++) {const k=i%3;min[k]=Math.min(min[k],pos[i]);max[k]=Math.max(max[k],pos[i]);}return {min,max};}
function decode(model,installedPose=false){
 const g=model.g,groups=new Map(),meshes=new Map(),seen=new Set();
 function walk(i,parent,path){
  check(Number.isInteger(i)&&g.nodes[i]&&!seen.has(i),'Source graph not a single-parent hierarchy.');seen.add(i);
  const n=g.nodes[i],name=n.name,m=nodeMatrix(n);
  if(installedPose){
   if(name==='V12_FocusCarriage')m[13]+=.003;
   if(name==='V12_CoarseFocus'||name==='V12_FineFocus'){
    // Both exact source group rotations are identity; Nd adds these
    // local rotations from the 3mm default authored focus setting.
    check(m.slice(0,12).every((x,i)=>x===id4()[i]),'Unexpected source focus pivot orientation.');
    const a=name==='V12_CoarseFocus'?.315:1.65,c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;
   }
  }
  const w=mul(parent,m),anc=[...path,name];
  check(typeof name==='string'&&!groups.has(name),'Source node identity is ambiguous.');groups.set(name,{matrix:w,anc});
  if(n.mesh!==undefined){
   const key=name.replaceAll('.','');check(!meshes.has(key),'Flattened mesh identity is ambiguous.');
   const ps=g.meshes[n.mesh].primitives.map(p=>{
    check((p.mode??4)===4,'Source is not indexed triangles.');
    const pos=accessor(model,p.attributes.POSITION,'VEC3'),indices=accessor(model,p.indices,'SCALAR');
    check(indices.length%3===0&&indices.every(x=>Number.isSafeInteger(x)&&x>=0&&x<pos.length/3),'Invalid source triangle index.');
    for(let j=0;j<pos.length;j+=3){const q=point(w,pos[j],pos[j+1],pos[j+2]);pos.set(q,j);}
    return {pos,indices};
   });
   const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
   for(const p of ps){const b=bounds(p.pos);for(let k=0;k<3;k++){min[k]=Math.min(min[k],b.min[k]);max[k]=Math.max(max[k],b.max[k]);}}
   meshes.set(key,{name,anc,ps,min,max});
  }
  for(const child of n.children??[])walk(child,w,anc);
 }
 for(const id of g.scenes[g.scene??0].nodes)walk(id,installedPose?translation(.01,.887,-.92):id4(),[]);
 check(seen.size===g.nodes.length,'Source graph has unobserved nodes.');
 return {groups,meshes};
}
function match(donor,installed){
 let vertices=0,triangles=0,maxErrorM=0;
 check(donor.meshes.size===170&&installed.meshes.size===170,'Expected 170 exact mesh identities.');
 for(const [name,a] of donor.meshes){
  const b=installed.meshes.get(name);check(b&&a.ps.length===b.ps.length,'Source mesh absent or primitive layout changed.');
  for(let i=0;i<a.ps.length;i++){
   const p=a.ps[i],q=b.ps[i];check(p.pos.length===q.pos.length&&p.indices.length===q.indices.length,'Source vertex/index count differs.');
   for(let j=0;j<p.indices.length;j++)check(p.indices[j]===q.indices[j],'Triangle identity differs.');
   for(let j=0;j<p.pos.length;j++)maxErrorM=Math.max(maxErrorM,Math.abs(p.pos[j]-q.pos[j]));
   vertices+=p.pos.length/3;triangles+=p.indices.length/3;
  }
 }
 check(vertices===20440&&triangles===18708&&maxErrorM<=2e-9,'Source neutral hierarchy does not match actual installed vertex geometry.');
 return {meshes:170,vertices,triangles,indexIdentity:true,maxErrorMm:maxErrorM*1000,computationalToleranceMm:2e-6,
  defaultPose:{placementTranslationM:[.01,.887,-.92],focusMm:3,coarseLocalXRad:.315,fineLocalXRad:1.65}};
}
const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
function hull(points){
 const xs=[...new Map(points.map(p=>[p.join(','),p])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const lo=[],hi=[];for(const p of xs){while(lo.length>=2&&cross(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p);}
 for(const p of xs.slice().reverse()){while(hi.length>=2&&cross(hi.at(-2),hi.at(-1),p)<=0)hi.pop();hi.push(p);}
 return [...lo.slice(0,-1),...hi.slice(0,-1)];
}
function sourceDatum(local,flat){
 const mesh=n=>{const m=local.meshes.get(n);check(m,'Missing required source mesh '+n);return m;};
 const datum=n=>{const g=local.groups.get(n);check(g,'Missing source datum '+n);return g.matrix.slice(12,15).map(v=>v*1000);};
 const plate=mesh('V12_ObjectPlate120'),top=plate.max[1],center=[(plate.min[0]+plate.max[0])/2,(plate.min[2]+plate.max[2])/2];
 const pp=[];let capTriangles=0;
 for(const p of plate.ps)for(let j=0;j<p.indices.length;j+=3){
  const a=[...p.indices.subarray(j,j+3)].map(i=>[...p.pos.subarray(i*3,i*3+3)]);
  if(a.every(v=>Math.abs(v[1]-top)<1e-8)){capTriangles++;for(const v of a)pp.push([(v[0]-center[0])*1000,(v[2]-center[1])*1000]);}
 }
 const polygon=hull(pp);check(polygon.length===72&&capTriangles===70,'Expected real 72-sided plate and 70 triangulated top faces.');
 const inradius=Math.min(...polygon.map((a,i)=>{const b=polygon[(i+1)%polygon.length];return cross(a,b,[0,0])/Math.hypot(b[0]-a[0],b[1]-a[1]);}));
 const grid=datum('V12_GridDatum'),optical=datum('V12_ObjectiveFrontDatum'),stage=datum('V12_ObjectStage');
 const carriage=[...local.meshes.values()].filter(o=>o.anc.includes('V12_FocusCarriage'));
 const focusLowMm=Math.min(...carriage.map(m=>m.min[1]))*1000;
 const carrier=mesh('V12_GridCarrier'),reticle=mesh('V12_RaisedFiducial');
 check(inradius>59.9&&Math.abs(grid[0]-center[0]*1000)<1e-5&&Math.abs(grid[2]-center[1]*1000)<1e-5&&Math.abs(focusLowMm-optical[1])<1e-5,'Source plate or objective datum mismatch.');
 const box=m=>({minMm:m.min.map(x=>x*1000),maxMm:m.max.map(x=>x*1000)});
 const parked=[...local.meshes.entries()].filter(([,m])=>m.anc.includes('V12_TeachingCoupon')).map(([k,m])=>({donorNodeName:m.name,installedNodeName:flat.meshes.get(k)?.name}));
 check(parked.length===33&&parked.every(m=>typeof m.installedNodeName==='string')&&parked.some(m=>m.donorNodeName==='V12_RaisedFiducial')&&parked.some(m=>m.donorNodeName==='V12_StageManualTab'),'Complete original reticle group required.');
 return {plate:{node:'V12_ObjectPlate120',centerXZMm:center.map(v=>v*1000),topYMm:top*1000,polygonXZRelativeMm:polygon,inradiusMm:inradius,topTriangleCount:capTriangles,bounds:box(plate)},
  stageDatumMm:stage,gridDatumMm:grid,objectiveFrontDatumMm:optical,minimumFocusCarriageYMm:focusLowMm,
  sourceGridCarrier:box(carrier),sourceRaisedFiducial:box(reticle),reticleGroup:'V12_TeachingCoupon',reticleMeshNames:parked.map(p=>p.donorNodeName),reticleMeshCorrespondence:parked,
  actualSourceAxes:'+X right, +Y up, +Z toward operator; travel +stageY is -Z.',
  actualStageClampModeled:false,actualStageRetentionVerified:false};
}
export async function verifyStereoReceiverSource(donorBytes,workingGzipBytes){
 const d=snapshotBytes(donorBytes,V12_SOURCE.donorByteLength),z=snapshotBytes(workingGzipBytes,V12_SOURCE.workingGzipByteLength);
 check(await sha(d)===V12_SOURCE.donorSha256&&await sha(z)===V12_SOURCE.workingGzipSha256,'Exact receiver source SHA-256 mismatch.');
 check(typeof DecompressionStream==='function','Gzip decoding unavailable; no source verification.');
 // Known exact compressed hash and bounded compressed length checked first.
 const work=new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 check(work.length===V12_SOURCE.workingByteLength&&await sha(work)===V12_SOURCE.workingSha256,'Installed GLB source mismatch.');
 const g=glb(d),w=glb(work);
 check(g.g.nodes.length===185&&w.g.nodes.length===170,'Exact donor/installed hierarchy was changed.');
 const local=decode(g),posed=decode(g,true),flat=decode(w);
 const source=freeze({schema:'bts.12-01-source-geometry-witness.v1',scope:scoped,source:V12_SOURCE,
  correspondence:match(posed,flat),datum:sourceDatum(local,flat),virtualControls:V12_VIRTUAL,operationQualified:false});
 trusted.add(source);return source;
}

const requestKeys=['purpose','support','reticleParked','focusMm','stageXmm','stageYmm'];
function refused(code,reason){return {eligible:false,code,reason,scope:scoped,actualStageFitVerified:false,actualRetentionVerified:false,operationQualified:false,storageWrites:0};}
export function assessStereoReceiverFit(proof,plan,request){
 try{
  if(!trusted.has(proof))return refused('UNVERIFIED_SOURCE','Use exact verified donor and working model source bytes.');
  // This existing helper establishes the private source-plan trust boundary;
  // do not admit a clone/reconstructed caller custody or geometry.
  metricLocalPoint(plan,[250,0,0]);
  const q=inertRequest(request,requestKeys);
  if(!q)return refused('INVALID_REQUEST','Supply exact inert receiver geometry request.');
  const {purpose,support,reticleParked,focusMm,stageXmm,stageYmm}=q;
  if(!['seat','inspect'].includes(purpose)||!['bare','passive-tray'].includes(support)||typeof reticleParked!=='boolean'||
     ![focusMm,stageXmm,stageYmm].every(finite))return refused('INVALID_REQUEST','Invalid receiver purpose, support or positions.');
  if((purpose==='seat'?SEATS.tray:SEATS.stage)!==plan.seat)return refused('WRONG_CUSTODY','Hypothetical coupon is not at the requested receiver seat boundary.');
  if(focusMm<V12_VIRTUAL.focusMinMm||focusMm>V12_VIRTUAL.focusMaxMm||Math.max(Math.abs(stageXmm),Math.abs(stageYmm))>V12_VIRTUAL.stageAxisLimitMm)
   return refused('TRAVEL_LIMIT','Requested pose exceeds exact authored virtual travel.');
  if(!reticleParked)return refused('RETICLE_OCCUPIED','Existing complete reticle group occupies the objective axis; explicit withdrawal/park required.');
  if(purpose==='seat'&&focusMm<V12_VIRTUAL.serviceFocusMinMm)return refused('SERVICE_CLEARANCE','Existing source requires focus >=8mm before load/removal.');
  const d=proof.datum,g=plan.geometry,[width,depth,thick]=g.authoredCouponVisual.sizeUm.map(v=>v/1000),
   bottomZmm=(g.authoredCouponVisual.centerUm[2]-g.authoredCouponVisual.sizeUm[2]/2)/1000,
   couponTopZmm=Math.max(...g.bonds.flatMap(b=>b.points.map(p=>p.upperZUm)),...g.keepouts.map(k=>k.topUm),
     g.padVisual.centerZUm+g.padVisual.thicknessUm/2)/1000;
  // Derived only from authored source coordinates, not a measured stage
  // thickness, holder, grip geometry, tolerance or optical working distance.
  const supportTopMm=d.gridDatumMm[1]+bottomZmm,traySupportHeightMm=supportTopMm-d.plate.topYMm;
  const barePadPlaneMm=d.plate.topYMm-bottomZmm,bareFocusRelativeMm=barePadPlaneMm-d.gridDatumMm[1];
  const directRadialMm=Math.hypot(width/2,depth/2),trayWidthMm=(d.sourceGridCarrier.maxMm[0]-d.sourceGridCarrier.minMm[0]),
   trayDepthMm=(d.sourceGridCarrier.maxMm[2]-d.sourceGridCarrier.minMm[2]);
  const worstXYRadialMm=Math.hypot(trayWidthMm/2+V12_VIRTUAL.stageAxisLimitMm,trayDepthMm/2+V12_VIRTUAL.stageAxisLimitMm);
  const marginMm=d.plate.inradiusMm-worstXYRadialMm;
  const proposedCouponTopMm=d.gridDatumMm[1]+couponTopZmm;
  check(width===4&&depth===4&&thick===.22&&traySupportHeightMm>0&&marginMm>0,'Unsupported authored source geometry.');
  const direct={footprintInsideBarePlate:directRadialMm<d.plate.inradiusMm,radialMarginMm:d.plate.inradiusMm-directRadialMm,
   padDatumYMm:barePadPlaneMm,requiredVirtualFocusRelativeMm:bareFocusRelativeMm,
   withinExistingVirtualFocusRange:bareFocusRelativeMm>=V12_VIRTUAL.focusMinMm&&bareFocusRelativeMm<=V12_VIRTUAL.focusMaxMm,
   retentionVerified:false,actualFitVerified:false};
  const tray={kind:'inferred passive handling envelope only; no OEM adapter or clamp',
   outerPlanSizeMm:[trayWidthMm,trayDepthMm],supportPlaneYMm:supportTopMm,supportHeightAbovePlateMm:traySupportHeightMm,
   nominalMaximumAssemblyHeightAbovePlateMm:proposedCouponTopMm-d.plate.topYMm,
   worstXYRadialMm,conservativeSupportMarginMm:marginMm,
   preservedGridDatumMm:d.gridDatumMm.slice(),
   retentionGeometry:null,material:null,fitValidatedOnHardware:false,insertionSweepValidated:false};
  const selectedPadPlaneMm=support==='passive-tray'?d.gridDatumMm[1]:barePadPlaneMm;
  const selectedCouponTopMm=selectedPadPlaneMm+couponTopZmm;
  const currentHeadClearanceMm=d.minimumFocusCarriageYMm+focusMm-selectedCouponTopMm;
  const minHeadClearanceMm=d.minimumFocusCarriageYMm+V12_VIRTUAL.focusMinMm-selectedCouponTopMm;
  const serviceHeadClearanceMm=d.minimumFocusCarriageYMm+V12_VIRTUAL.serviceFocusMinMm-selectedCouponTopMm;
  const targetPadRealizationMm=[d.gridDatumMm[0]+stageXmm,selectedPadPlaneMm,d.gridDatumMm[2]-stageYmm];
  // The reticleParked request is explicitly hypothetical; no actual
  // scene visibility/collision or tray manufacturing proof is inferred.
  const result={
   // 'eligible' means only a geometric planning envelope. Nothing is seated.
   eligible:support==='passive-tray'&&currentHeadClearanceMm>0&&minHeadClearanceMm>0,
   code:support==='passive-tray'?'NOMINAL_ENVELOPE_ONLY':'BARE_OUTSIDE_FOCUS_OR_RETENTION',
   scope:scoped,actualStageFitVerified:false,actualRetentionVerified:false,operationQualified:false,
   source:{stationId:'12-01',donorSha256:V12_SOURCE.donorSha256,workingSha256:V12_SOURCE.workingSha256,revisedScriptSha256:V12_SOURCE.revisedScriptSha256},
   workpiece:{stationId:plan.source.stationId,sampleId:plan.source.sampleId,revision:plan.source.revision,
    sourceRawSha256:plan.sourceRawSha256,geometrySha256:plan.geometrySha256,units:g.units,frame:g.frame,
    connectivity:g.connectivity,actualMaterial:g.actualMaterial,actualDefects:g.actualDefects},
   ownership:{sequence:plan.sequence,seat:plan.seat,owner:plan.owner,changed:false},purpose,
   reticle:{group:d.reticleGroup,requiredParkedMeshNames:d.reticleMeshNames,sourceMeshCorrespondence:d.reticleMeshCorrespondence,declaredParkedInHypotheticalRequest:true,actualParkVerified:false},
   virtualPose:{support,focusMm,stageXmm,stageYmm,padDatumReceiverLocalMm:targetPadRealizationMm,
    actualSettledPoseVerified:false,receiverFitOnly:true,
    proposedMetricLocalTransform:{sourceCentroidUm:g.transform.subtractPlanCentroidUm,sourceAxes:g.transform.threeAxes,
     metresPerUm:g.transform.metresPerUm,translationM:targetPadRealizationMm.map(v=>v/1000),
     proposedYawDeg:0,bonderHolderYawNotApplied:true,actualReceiverOrientationVerified:false}},
   direct,tray,geometryClearance:{currentHeadClearanceMm,minHeadClearanceMm,serviceHeadClearanceMm,measured:false},
   calibration:null,opticalImage:null,measuredContinuity:null,storageWrites:0
  };
  return freeze(result);
 }catch{return refused('INVALID_SOURCE_OR_WORKPIECE','Receiver geometry admission refused. No action or state change.');}
}
