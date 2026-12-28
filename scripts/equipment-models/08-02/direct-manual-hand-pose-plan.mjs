export function planDirectHandPose(T,q){
 // Test-only, not an input admission, rig observer or actuator. The
 // pinned IWER 2.9 stock local-floor reference is rooted in its GlobalSpace.
 // Confirm that today's actual captured target-ray agrees with the current
 // public hand pose before using that source-proven coordinate relationship.
 const TOUCH=1e-7,ENDPOINT=1e-8,RIGID=1e-6;
 const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
 const valid=q&&['nearest','outward-tangent','full-travel','neutral'].includes(q.objective)&&
  vector(q.targetRay,16)&&vector(q.rigWorld,16)&&vector(q.machineWorld,16)&&
  vector(q.handPosition,3)&&vector(q.handQuaternion,4)&&vector(q.thumb,3)&&
  vector(q.quat,4)&&vector(q.stockThumb,3)&&vector(q.normal,3);
 if(!valid)throw Error('Invalid explicit stock pose planning inputs');
 const one=new T.Vector3(1,1,1),rigid=m=>{
  const p=new T.Vector3(),r=new T.Quaternion(),s=new T.Vector3();m.decompose(p,r,s);
  return m.determinant()>0&&s.distanceTo(one)<=RIGID&&m.elements.every((v,i)=>Math.abs(v-new T.Matrix4().compose(p,r,s).elements[i])<=RIGID);
 };
 const root=new T.Matrix4().fromArray(q.machineWorld),xrRig=new T.Matrix4().fromArray(q.rigWorld);
 if(!rigid(root)||!rigid(xrRig)||!rigid(new T.Matrix4().fromArray(q.targetRay)))throw Error('Nonmetric current source/reference');
 const actualPublic=new T.Matrix4().compose(new T.Vector3(...q.handPosition.map(Math.fround)),
  new T.Quaternion(...q.handQuaternion.map(Math.fround)),one).elements.map(Math.fround);
 // Translation is an exact Float32 stock target-ray value in local-floor.
 // Rotational decomposition/recomposition is independently bounded.
 if(![12,13,14].every(i=>actualPublic[i]===q.targetRay[i])||
    !actualPublic.every((v,i)=>Math.abs(v-q.targetRay[i])<=RIGID))
  throw Error('Captured target-ray is not this actual stock global/local-floor pose');
 const globalFromMachine=xrRig.clone().invert().multiply(root),machineFromGlobal=globalFromMachine.clone().invert();
 const stockQ=new T.Quaternion(...q.quat).normalize();
 const rotation=new T.Quaternion().setFromRotationMatrix(globalFromMachine).multiply(stockQ).normalize();
 const target=new T.Vector3(...q.thumb),normal=new T.Vector3(...q.normal);
 if(Math.abs(normal.length()-1)>RIGID)throw Error('Invalid source patch normal');
 const nominal=target.clone().applyMatrix4(globalFromMachine).sub(new T.Vector3(...q.stockThumb).applyQuaternion(rotation));
 // Public IWER Vector3/Quaternion store their components in Float32Arrays.
 // Enumerate at most the neighboring two representable values either side
 // of the nearest representation, exactly 5^3 pure arithmetic candidates.
 // No input event, hand update, frame or collision callback is executed.
 const buffer=new ArrayBuffer(4),f32=new Float32Array(buffer),u32=new Uint32Array(buffer);
 function neighbors(x){
  f32[0]=x;const base=f32[0],bits=u32[0],negative=base<0;
  return [-2,-1,0,1,2].map(d=>{
   if(base===0){u32[0]=d<0?0x80000000+Math.abs(d):d;}
   else u32[0]=bits+(negative?-d:d);
   const v=f32[0];if(!Number.isFinite(v))throw Error('Unrepresentable public hand position');return v;
  });
 }
 const fixedQuaternion=rotation.toArray().map(Math.fround),Q=new T.Quaternion(...fixedQuaternion);
 const xs=neighbors(nominal.x),ys=neighbors(nominal.y),zs=neighbors(nominal.z);
 const stock=q.stockThumb;let chosen=null,examined=0,legal=0;
 for(const x of xs)for(const y of ys)for(const z of zs){
  examined++;
  // Exact stock target-ray float32 matrix, then stock joint translation
  // with the pinned IWER/gl-matrix ordered Float32 assignment.
  const M=new T.Matrix4().compose(new T.Vector3(x,y,z),Q,one).elements.map(Math.fround);
  const predicted=new T.Vector3(...[0,1,2].map(i=>Math.fround(M[i]*stock[0]+M[4+i]*stock[1]+M[8+i]*stock[2]+M[12+i]))).applyMatrix4(machineFromGlobal);
  const difference=predicted.clone().sub(target),errorM=difference.length(),normalOffsetM=normal.dot(difference);
  if(errorM>TOUCH||q.objective==='outward-tangent'&&(normalOffsetM<0||normalOffsetM>TOUCH)||
     ['full-travel','neutral'].includes(q.objective)&&Math.abs(difference.x)>ENDPOINT)continue;
  legal++;
  if(!chosen||errorM<chosen.errorM)chosen={position:[x,y,z],predictedLocal:predicted.toArray(),
    difference:difference.toArray(),errorM,normalOffsetM};
 }
 if(!chosen)throw Error('No representable stock pose within existing source tolerances; no command');
 return Object.freeze({...chosen,quaternion:fixedQuaternion,nominalPosition:nominal.toArray(),
  objective:q.objective,examined,legal,inputAuthority:false,physicalFitVerified:false});
}
