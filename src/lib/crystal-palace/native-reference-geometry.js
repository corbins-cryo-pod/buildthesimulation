// Local nominal geometry prerequisite for a future *active* 08-02 reader.
// No scene insertion, render, input, route, custody, lease or media operation.
// The existing reference content renderer supplies its one 1800 x 1240 texture.
import {isNativeWedgeMount,observedNativeWedgeRegisteredRows} from './assembly/wedge-native-layout.js';
const plans=new WeakMap(),surfaces=new WeakSet();
export const REFERENCE_SURFACE=Object.freeze({widthM:.5,heightM:.5*1240/1800,
  centreLocalM:Object.freeze([-.70,.49,.40]),yawRad:.50,halfDepthM:.005,
  texturePixels:Object.freeze([1800,1240]),clearanceM:.025});
const fail=(reason,fields={})=>Object.freeze({ok:false,reason,completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false,...fields});
const inert=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);if(!d||!Object.hasOwn(d,'value'))throw Error('unsupported-own-data');return d.value;};
const finite=v=>typeof v==='number'&&Number.isFinite(v);
// Snapshot only the audited stock own-data child list. Never invoke an
// overridden includes/iterator/index getter or accept a stale parent pointer.
// No arbitrary proxy/patched-realm claim; this is the actual Three hierarchy.
function membershipChildren(parent){
 const a=inert(parent,'children');
 if(!Array.isArray(a)||Object.getPrototypeOf(a)!==Array.prototype)throw Error('unsupported-children');
 const length=inert(a,'length');
 if(!Number.isSafeInteger(length)||length<0||Reflect.ownKeys(a).length!==length+1)throw Error('unsupported-children');
 const result=[],seen=new Set();
 for(let i=0;i<length;i++){
  const child=inert(a,String(i));
  if(!child||inert(child,'isObject3D')!==true||inert(child,'parent')!==parent||seen.has(child))throw Error('invalid-child-membership');
  seen.add(child);result.push(child);
 }
 return result;
}
function chain(scene,node){
 if(!scene||inert(scene,'isScene')!==true||inert(scene,'parent')!==null)return null;
 const nodes=[],seen=new Set();
 for(let n=node;n;){
  if(inert(n,'isObject3D')!==true||seen.has(n)||inert(n,'matrixWorldAutoUpdate')!==true)return null;
  seen.add(n);nodes.push(n);
  if(n===scene){membershipChildren(scene);return nodes;}
  const parent=inert(n,'parent');
  if(!parent||!membershipChildren(parent).some(child=>child===n))return null;
  n=parent;
 }
 return null;
}
// Distinct pure scene ownership predicate shared by the existing plane and
// its source-anchor observation. No renderer or route membership authority.
export function hasNativeReferenceSceneMembership(scene,node,{direct=false}={}){
 try{
  const c=chain(scene,node);
  return !!c&&(!direct||c.length===2);
 }catch{return false;}
}
function world(T,scene,node){
 const c=chain(scene,node);if(!c)return null;
 const m=new T.Matrix4();
 for(let i=c.length-1;i>=0;i--){
  const n=c[i],q=inert(n,'matrixAutoUpdate')===true?new T.Matrix4().compose(n.position,n.quaternion,n.scale):n.matrix;
  if(!q?.elements?.every(finite)||Math.abs(q.determinant())<1e-12)return null;m.multiply(q);
 }return m;
}
function shown(scene,node){
 const c=chain(scene,node);if(!c)throw Error('foreign-scoped-root');
 return c.map(n=>{const x=inert(n,'visible');if(typeof x!=='boolean')throw Error('unsupported-visibility');return x;}).every(Boolean);
}
function dataArray(attribute,size,types){
 if(!attribute||attribute.isInterleavedBufferAttribute||attribute.isGLBufferAttribute||inert(attribute,'normalized')!==false||
    inert(attribute,'itemSize')!==size)throw Error('unsupported-nominal-attribute');
 const a=inert(attribute,'array'),n=inert(attribute,'count');
 if(!types.some(C=>Object.getPrototypeOf(a)===C.prototype)||!Number.isSafeInteger(n)||n<1||a.length!==n*size||
    Object.hasOwn(a,'length')||Object.hasOwn(a,Symbol.iterator))throw Error('unsupported-nominal-array');
 const q=new Float64Array(a.length);for(let i=0;i<a.length;i++){if(!finite(a[i]))throw Error('nonfinite-nominal-array');q[i]=a[i];}
 return {q,n};
}
// Conservative *nominal* geometric bound of every current authored vertex,
// including every current table-model instance. Does not call mesh.raycast,
// computeBoundingBox, material hooks, renderer or matrix cache updates.
// Unsupported source geometry refuses; no renderer/pixel assertion follows.
function boxes(T,scene,root,inv,kind){
 if(!chain(scene,root))throw Error('foreign-scoped-root');const result=[];
 function visit(o){
  if(!shown(scene,o))return;
  if(o.isMesh){
   if(o.isSkinnedMesh||o.isBatchedMesh||o.morphTargetInfluences?.length)throw Error('unsupported-nominal-mesh');
   const g=inert(o,'geometry'),attr=inert(g,'attributes'),mat=inert(o,'material'),ms=Array.isArray(mat)?mat:[mat];
   if(!g.isBufferGeometry||Object.keys(inert(g,'morphAttributes')).length||!ms.length)throw Error('unsupported-nominal-mesh');
   const visible=ms.map(m=>{const x=inert(m,'visible');if(typeof x!=='boolean')throw Error('unsupported-visibility');return x;});
   if(visible.some(Boolean)){
    const {q,n}=dataArray(inert(attr,'position'),3,[Float32Array,Float64Array]),m=world(T,scene,o);
    if(!m)throw Error('unsupported-current-transform');
    const parent=inv.clone().multiply(m);
    const add=(matrix,instance=null)=>{
     const b=new T.Box3();for(let i=0;i<n;i++)b.expandByPoint(new T.Vector3().fromArray(q,i*3).applyMatrix4(matrix));
     if(b.isEmpty()||!b.min.toArray().every(finite)||!b.max.toArray().every(finite))throw Error('invalid-nominal-bound');
     result.push({b,kind,name:o.name,instance,object:o});
    };
    if(o.isInstancedMesh){
     const p=dataArray(inert(o,'instanceMatrix'),16,[Float32Array,Float64Array]),count=inert(o,'count');
     if(!Number.isSafeInteger(count)||count<0||count>p.n)throw Error('unsupported-current-instances');
     for(let i=0;i<count;i++){
      const u=new T.Matrix4().fromArray(p.q,i*16);
      if(!u.elements.every(finite)||Math.abs(u.determinant())<1e-12)throw Error('unsupported-current-instance-transform');
      add(parent.clone().multiply(u),i);
     }
    }else add(parent);
   }
  }else if(o.isLine||o.isPoints||o.isSprite||Object.hasOwn(o,'geometry'))throw Error('unsupported-nominal-geometry');
  for(const child of membershipChildren(o))visit(child);
 }
 visit(root);return result;
}
function distance(a,b){return Math.hypot(...[0,1,2].map(i=>Math.max(0,a.min.getComponent(i)-b.max.getComponent(i),b.min.getComponent(i)-a.max.getComponent(i))));}
function segmentBlocks(T,a,b,box){
 const d=b.clone().sub(a),len=d.length();if(!finite(len)||len<=0)return true;
 const ray=new T.Ray(a,d.multiplyScalar(1/len));
 if(box.containsPoint(a))return true;
 const p=ray.intersectBox(box,new T.Vector3());return !!p&&p.distanceTo(a)<=len;
}
const opFrame=(T,row)=>new T.Matrix4().makeRotationY(row[4]).setPosition(row[0],row[6],row[1]);
// No best-effort alternate floating panel. Exact supplied current roots and
// registered bounds only; real unprovided scene blockers stay unverified.
// Candidate is a nonphysical virtual reading plane, not OEM hardware.
export function measureNativeReferenceAnchor({T,scene,placement,donor,bench,routeCard,otherRoots=[],registeredPlan}={}){
 try{
  if(!isNativeWedgeMount(placement)||!placement.operator||!scene||!donor||!bench||!routeCard||
     inert(scene,'isScene')!==true||inert(donor,'isObject3D')!==true||inert(bench,'isObject3D')!==true||
     inert(routeCard,'isMesh')!==true||!Array.isArray(otherRoots)||!registeredPlan||
     !chain(scene,donor)||!chain(scene,bench)||!chain(scene,routeCard)||!shown(scene,donor)||!shown(scene,bench))
   return fail('source-scope-unavailable');
  const registeredRows=observedNativeWedgeRegisteredRows(registeredPlan,placement);
  if(!registeredRows)return fail('registered-source-plan-unavailable');
  const row=placement.row,registered=registeredRows['08-02'];
  if(!Array.isArray(registered)||registered.length!==7||registered.some((v,i)=>v!==row[i]))return fail('registered-row-mismatch');
  const roots=[donor,bench,routeCard,...otherRoots];
  if(roots.some((r,i)=>!r||inert(r,'isObject3D')!==true||roots.some((q,j)=>i!==j&&chain(scene,r)?.includes(q))))return fail('ambiguous-scope');
  const frame=opFrame(T,row),inv=frame.clone().invert(),base=REFERENCE_SURFACE;
  const actualRoot=world(T,scene,donor);
  if(!actualRoot||actualRoot.elements.some((v,i)=>Math.abs(v-frame.elements[i])>1e-4))return fail('current-source-operator-frame-mismatch');
  const s=placement.placementMode==='installed-owner'?base:Object.freeze({...base,centreLocalM:Object.freeze([.70,.49,.40]),yawRad:-.50});
  const local=new T.Matrix4().makeRotationY(s.yawRad).setPosition(...s.centreLocalM),envelope=new T.Box3();
  const corners=[];
  for(const x of [-s.widthM/2,s.widthM/2])for(const y of [-s.heightM/2,s.heightM/2]){
   corners.push(new T.Vector3(x,y,0).applyMatrix4(local));
   for(const z of [-s.halfDepthM,s.halfDepthM])envelope.expandByPoint(new T.Vector3(x,y,z).applyMatrix4(local));
  }
  const aisleGap=s.centreLocalM[0]<0?-placement.operator.aisleWidthM/2-envelope.max.x:envelope.min.x-placement.operator.aisleWidthM/2;
  if(aisleGap<s.clearanceM)return fail('operator-aisle-clearance');
  const all=roots.flatMap((r,i)=>boxes(T,scene,r,inv,['source','bench','route-card'][i]??'other'));
  if(!all.some(x=>x.kind==='source')||!all.some(x=>x.kind==='bench'))return fail('source-or-bench-geometry-unavailable');
  const minima={source:Infinity,bench:Infinity,'route-card':Infinity,other:Infinity,registered:Infinity};let nearestRegistered=null;
  for(const {b,kind} of all)minima[kind]=Math.min(minima[kind],distance(envelope,b));
  for(const [id,r] of Object.entries(registeredRows)){
   if(id==='08-02')continue;
   if(!Array.isArray(r)||r.length!==7||!r.every(finite)||r[2]<=0||r[3]<=0||r[5]<r[6])return fail('invalid-registered-envelope');
   const m=inv.clone().multiply(opFrame(T,r)),b=new T.Box3();
   for(const x of [-r[2],r[2]])for(const y of [0,r[5]-r[6]])for(const z of [-r[3],r[3]])b.expandByPoint(new T.Vector3(x,y,z).applyMatrix4(m));
   const d=distance(envelope,b);if(d<minima.registered){minima.registered=d;nearestRegistered=id;}
  }
  const min=Object.entries(minima).sort((a,b)=>a[1]-b[1])[0];
  if(min[1]<s.clearanceM)return fail('nominal-panel-clearance-'+min[0],{minimumM:min[1],...(min[0]==='registered'?{stationId:nearestRegistered}:{})});
  // Actual source operator landing geometry: nativeWedgeView uses front
  // depth + .73m; both existing seated/standing source eye heights. These
  // are modeled viewpoints, not tracked eyes, optical or ergonomics claims.
  const points=[...corners,new T.Vector3(...s.centreLocalM)],land=row[3]+.73;
  const eyeChecks=[1.16,1.64].map(y=>{
   const p=new T.Vector3(0,y-row[6],land);
   return {eyeHeightM:y,clear:points.every(q=>!all.some(({b})=>segmentBlocks(T,p,q,b))),sampled:points.length};
  });
  if(eyeChecks.some(q=>!q.clear))return fail('nominal-reference-view-blocked',{eyes:Object.freeze(eyeChecks.map(Object.freeze))});
  const finiteMin=Object.freeze(Object.fromEntries(Object.entries(minima).map(([k,v])=>[k,finite(v)?v:null])));
  const p=Object.freeze({ok:true,reason:'scoped-fixed-reading-plane-geometry',completeScene:false,
   renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false,virtualOnly:true,
   tableId:placement.operator.tableId,placementMode:placement.placementMode??'temporary',
   widthM:s.widthM,heightM:s.heightM,texturePixels:s.texturePixels,modelLocalM:s.centreLocalM,yawRad:s.yawRad,
   worldMatrix:Object.freeze(frame.multiply(local).elements.slice()),
   envelopeLocalM:Object.freeze([...envelope.min.toArray(),...envelope.max.toArray()]),
   aisleGapM:aisleGap,minimumM:finiteMin,scopedBounds:all.length,eyes:Object.freeze(eyeChecks.map(Object.freeze)),
   viewing:'Deliberate '+(s.centreLocalM[0]<0?'leftward':'rightward')+' look from the operator landing; no camera follow, default-screen fit or actual headset visibility asserted.'});
  plans.set(p,{T,scene,placement,donor,bench,routeCard,otherRoots:[...otherRoots],registeredPlan});return p;
 }catch(e){return fail('unsupported-nominal-reference:'+String(e?.message??e));}
}
// Exact registered geometry receipt re-observation, not input authority.
// The host supplies its real private scene, donor and installed certificate.
export function observeNativeReferenceAnchorCurrent(p,{T,scene,placement,donor}={}){
 try{
  const original=plans.get(p);
  if(!original||p?.ok!==true||p.placementMode!=='installed-owner'||original.T!==T||
     original.scene!==scene||original.placement!==placement||original.donor!==donor)return false;
  const current=measureNativeReferenceAnchor(original);
  return current.ok===true&&JSON.stringify(current)===JSON.stringify(p);
 }catch{return false;}
}

// Detached depth-tested plane only; caller owns the existing content texture.
// No new texture/renderer/DOM/scene attachment. One plane per plan at a time.
export function createDetachedNativeReferenceSurface(T,p,texture){
 if(!plans.has(p)||plans.get(p).T!==T||surfaces.has(p)||!(texture instanceof T.CanvasTexture)||texture.image?.width!==1800||texture.image?.height!==1240)
  throw Error('Require exact scoped plan and existing reference content texture.');
 const proof=plans.get(p),current=measureNativeReferenceAnchor(proof);
 if(!current.ok||JSON.stringify(current)!==JSON.stringify(p))throw Error('Current scoped reference geometry changed.');
 const geometry=new T.PlaneGeometry(p.widthM,p.heightM);
 let material,node;try{
  material=new T.MeshBasicMaterial({map:texture,toneMapped:false,depthTest:true,depthWrite:true});
  node=new T.Mesh(geometry,material);node.name='08-02 · fixed equipment reference (detached prototype)';
  node.matrixAutoUpdate=false;node.matrix.fromArray(p.worldMatrix);node.visible=false;
 }catch(e){geometry.dispose();material?.dispose();throw e;}
 surfaces.add(p);let closed=false;
 return Object.freeze({node,detachedOnly:true,inputAuthority:false,dispose(){if(closed)return;closed=true;geometry.dispose();material.dispose();surfaces.delete(p);}});
}

// Conservative nominal bench blocker observation for the *entire* supplied
// reference segment. The actual source table uses instanced finish shaders;
// this does not claim rendered visibility or arbitrate a complete scene.
export function observeNativeReferenceBenchSegment({T,scene,bench,origin,point}={}){
 try{
  if(!Array.isArray(origin)||!Array.isArray(point)||origin.length!==3||point.length!==3||
    !origin.every(finite)||!point.every(finite)||!bench?.isObject3D||!shown(scene,bench))return fail('bench-scope-unavailable');
  const a=new T.Vector3().fromArray(origin),b=new T.Vector3().fromArray(point),d=a.distanceTo(b);
  if(d<=0||d>2.3)return fail('invalid-reference-segment');
  const bounds=boxes(T,scene,bench,new T.Matrix4(),'bench');
  if(!bounds.length)return fail('bench-scope-unavailable');
  if(bounds.some(q=>segmentBlocks(T,a,b,q.b)))return fail('nominal-bench-blocker');
  return Object.freeze({ok:true,reason:'supplied-nominal-bench-segment-clear',completeScene:false,
    renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false,scopedBounds:bounds.length});
 }catch(e){return fail('unsupported-nominal-reference:'+String(e?.message??e));}
}
