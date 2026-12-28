// Bounded local source visual resource ownership, not source input, custody,
// route, renderer, or measured hardware authority. No Storage access. The
// actual native rig retains this closure privately. The stock source byte
// guards mirror the independently reviewed Phase C appearance/GPU guards;
// unlike that detached display, this guard does not compute scene caches.
export const SOURCE_VISUAL_SCOPE='Disposable source visual lifetime fixture only; no actual source input, scene transport, retention, optics, production mutation or operation qualification.';
const need=(p,m)=>{if(!p)throw Error(m);};
const data=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);need(d&&Object.hasOwn(d,'value'),'Unexpected owned visual accessor: '+k);return d.value;};
const childrenAre=(o,c)=>{const a=data(o,'children');return Array.isArray(a)&&data(a,'length')===c.length&&
 Reflect.ownKeys(a).length===c.length+1&&c.every((n,i)=>data(a,String(i))===n);};
const vectorValues=(v,keys)=>keys.map(k=>data(v,k));
const posStamp=o=>vectorValues(data(o,'position'),['x','y','z']);
const qStamp=o=>vectorValues(data(o,'quaternion'),['_x','_y','_z','_w']);
const sStamp=o=>vectorValues(data(o,'scale'),['x','y','z']);
const exact=(a,b)=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
// Source-frame geometry is based on the actual effective local branch,
// not on a possibly stale matrixWorld/renderer cache. Auto-updating nodes
// use their exact TRS; a fixed node uses its own exact Matrix4 data.
// Snapshot/check also binds matrix and element identities, never calls an
// accessor, composes or updates a scene cache during observation.
function localFrameStamp(T,o){
 const auto=data(o,'matrixAutoUpdate'),world=data(o,'matrixWorldAutoUpdate');
 need(typeof auto==='boolean'&&world===true,'Unsupported source transform update flags.');
 if(auto)return {auto,world,fixed:null};
 const matrix=data(o,'matrix');need(Object.getPrototypeOf(matrix)===T.Matrix4.prototype,'Require stock fixed source Matrix4.');
 const elements=data(matrix,'elements');need(Array.isArray(elements)&&Object.getPrototypeOf(elements)===Array.prototype&&
  data(elements,'length')===16&&Reflect.ownKeys(elements).length===17,'Require dense fixed matrix elements.');
 const values=Array.from({length:16},(_,i)=>data(elements,String(i)));
 need(values.every(v=>typeof v==='number'&&Number.isFinite(v)),'Nonfinite fixed source Matrix4.');
 return {auto,world,fixed:{matrix,elements,values}};
}
function frameSame(T,o,p){
 const f=localFrameStamp(T,o);
 return f.auto===p.auto&&f.world===p.world&&(f.fixed===null?p.fixed===null:p.fixed!==null&&f.fixed.matrix===p.fixed.matrix&&
  f.fixed.elements===p.fixed.elements&&exact(f.fixed.values,p.fixed.values));
}
function pose(T,o){
 return {p:posStamp(o),q:qStamp(o),s:sStamp(o),pRef:data(o,'position'),qRef:data(o,'quaternion'),sRef:data(o,'scale'),
  name:data(o,'name'),visible:data(o,'visible'),layers:data(o,'layers'),layer:data(data(o,'layers'),'mask'),frame:localFrameStamp(T,o)};
}
function poseSame(T,o,p){
 return data(o,'position')===p.pRef&&data(o,'quaternion')===p.qRef&&data(o,'scale')===p.sRef&&data(o,'layers')===p.layers&&
  data(o,'name')===p.name&&exact(posStamp(o),p.p)&&exact(qStamp(o),p.q)&&exact(sStamp(o),p.s)&&data(o,'visible')===p.visible&&
  data(data(o,'layers'),'mask')===p.layer&&frameSame(T,o,p.frame);
}
// Bounded audited stock attributes/materials created by this fixture only.
// Check effective descriptor identity without calling any upload/render hook.
// This is not verification of GPU contents or a patched arbitrary JS realm.
function effectiveDescriptor(o,k){
 for(let q=o;q;q=Object.getPrototypeOf(q)){const d=Object.getOwnPropertyDescriptor(q,k);if(d)return d;}
 return undefined;
}
const effectiveMethod=(o,k)=>{const d=effectiveDescriptor(o,k);return d&&Object.hasOwn(d,'value')&&typeof d.value==='function'?d.value:null;};
function stockMethods(o,proto,keys){
 return keys.map(k=>{
  const fn=effectiveMethod(proto,k);
  need(fn&&!Object.hasOwn(o,k)&&effectiveMethod(o,k)===fn,'Unknown stock visual method: '+k);
  return [k,fn];
 });
}
const methodsSame=(o,rows)=>rows.every(([k,fn])=>!Object.hasOwn(o,k)&&effectiveMethod(o,k)===fn);
function stockAccessor(o,proto,k){
 const d=effectiveDescriptor(proto,k),current=effectiveDescriptor(o,k);
 need(d&&!Object.hasOwn(d,'value')&&!Object.hasOwn(o,k)&&current&&current.get===d.get&&current.set===d.set,'Unknown stock visual accessor: '+k);
 return {k,get:d.get,set:d.set};
}
function accessorSame(o,s){
 if(Object.hasOwn(o,s.k))return false;
 const d=effectiveDescriptor(o,s.k);
 return !!d&&!Object.hasOwn(d,'value')&&d.get===s.get&&d.set===s.set;
}
const attributeKeys=['isBufferAttribute','name','itemSize','count','normalized','usage','gpuType','version'];
const gpuMethods=['onUploadCallback','clearUpdateRanges','addUpdateRange','onUpload','setUsage','getX','getY','getZ','getW'];
const alternativeBufferFields=['isInterleavedBufferAttribute','isInstancedBufferAttribute','isGLBufferAttribute','isFloat16BufferAttribute',
 'isInstancedInterleavedBuffer','meshPerAttribute','data','buffer','elementSize'];
const rawArrayOverrides=['length','byteLength','byteOffset','buffer','BYTES_PER_ELEMENT','constructor','slice','subarray',Symbol.iterator];
const noAlternateBuffer=a=>alternativeBufferFields.every(k=>effectiveDescriptor(a,k)===undefined);
const rawArrayStock=(a,proto)=>ArrayBuffer.isView(a)&&Object.getPrototypeOf(a)===proto&&rawArrayOverrides.every(k=>!Object.hasOwn(a,k))&&!(typeof SharedArrayBuffer!=='undefined'&&a.buffer instanceof SharedArrayBuffer);
const emptyStockRanges=r=>Array.isArray(r)&&Object.getPrototypeOf(r)===Array.prototype&&data(r,'length')===0&&Reflect.ownKeys(r).length===1;
function attributeStamp(T,a){
 const arr=data(a,'array'),proto=Object.getPrototypeOf(a),ranges=data(a,'updateRanges');
 const stockClass=[[T.Float32BufferAttribute,Float32Array.prototype],[T.Uint16BufferAttribute,Uint16Array.prototype],[T.Uint32BufferAttribute,Uint32Array.prototype],
  [T.BufferAttribute,Float32Array.prototype],[T.BufferAttribute,Uint16Array.prototype],[T.BufferAttribute,Uint32Array.prototype]]
  .find(([C,arrayProto])=>C&&proto===C.prototype&&Object.getPrototypeOf(arr)===arrayProto);
 need(stockClass&&rawArrayStock(arr,stockClass[1])&&noAlternateBuffer(a)&&emptyStockRanges(ranges)&&data(a,'isBufferAttribute')===true,
  'Owned display requires stock static numeric GPU attributes.');
 return {a,proto,arr,arrayProto:stockClass[1],copy:arr.slice(),byteLength:arr.byteLength,byteOffset:arr.byteOffset,buffer:arr.buffer,
  ranges,meta:attributeKeys.map(k=>data(a,k)),methods:stockMethods(a,T.BufferAttribute.prototype,gpuMethods),
  update:stockAccessor(a,T.BufferAttribute.prototype,'needsUpdate')};
}
function attributeSame(a,s){
 if(a!==s.a||Object.getPrototypeOf(a)!==s.proto||data(a,'array')!==s.arr||!rawArrayStock(s.arr,s.arrayProto)||
  s.arr.byteLength!==s.byteLength||s.arr.byteOffset!==s.byteOffset||s.arr.buffer!==s.buffer||
  !noAlternateBuffer(a)||data(a,'updateRanges')!==s.ranges||!emptyStockRanges(s.ranges)||
  !methodsSame(a,s.methods)||!accessorSame(a,s.update)||!exact(attributeKeys.map(k=>data(a,k)),s.meta)||
  s.arr.length!==s.copy.length)return false;
 for(let i=0;i<s.copy.length;i++)if(!Object.is(s.arr[i],s.copy[i]))return false;
 return true;
}
function geometryStamp(T,g){
 const proto=Object.getPrototypeOf(g);
 need([T.BufferGeometry.prototype,T.BoxGeometry.prototype].includes(proto),'Unknown source geometry class.');
 const attrs=data(g,'attributes'),groups=data(g,'groups'),range=data(g,'drawRange'),morph=data(g,'morphAttributes');
 need(Object.getPrototypeOf(attrs)===Object.prototype&&Reflect.ownKeys(attrs).every(k=>typeof k==='string')&&
  Object.getPrototypeOf(groups)===Array.prototype&&Reflect.ownKeys(groups).length===groups.length+1&&
  Reflect.ownKeys(morph).length===0,'Unknown source geometry layout.');
 return {g,proto,attrs,fields:Reflect.ownKeys(attrs).map(k=>[k,attributeStamp(T,data(attrs,k))]),index:attributeStamp(T,data(g,'index')),
  groups,groupFields:Array.from({length:groups.length},(_,i)=>{const x=data(groups,String(i));return [x,data(x,'start'),data(x,'count'),data(x,'materialIndex')];}),range,
  rangeFields:[data(range,'start'),data(range,'count')],indirect:data(g,'indirect'),indirectOffset:data(g,'indirectOffset'),
  morphRelative:data(g,'morphTargetsRelative'),morph};
}
function geometrySame(g,s){
 const attrs=data(g,'attributes'),groups=data(g,'groups'),range=data(g,'drawRange');
 return g===s.g&&Object.getPrototypeOf(g)===s.proto&&attrs===s.attrs&&Reflect.ownKeys(attrs).length===s.fields.length&&s.fields.every(([k,a])=>attributeSame(data(attrs,k),a))&&
  attributeSame(data(g,'index'),s.index)&&groups===s.groups&&data(groups,'length')===s.groupFields.length&&Reflect.ownKeys(groups).length===s.groupFields.length+1&&
  s.groupFields.every((row,i)=>{const x=data(groups,String(i));return exact([x,data(x,'start'),data(x,'count'),data(x,'materialIndex')],row);})&&
  range===s.range&&exact([data(range,'start'),data(range,'count')],s.rangeFields)&&data(g,'morphAttributes')===s.morph&&Reflect.ownKeys(s.morph).length===0&&
  data(g,'indirect')===s.indirect&&data(g,'indirectOffset')===s.indirectOffset&&data(g,'morphTargetsRelative')===s.morphRelative;
}
// Exact current stock MeshStandardMaterial state. All source fixture maps
// are deliberately absent; a newly supplied map/texture is foreign, not a
// revised accepted workpiece appearance. Never sample or dispose that map.
const mapKeys=['map','lightMap','aoMap','emissiveMap','bumpMap','normalMap','displacementMap','roughnessMap','metalnessMap','alphaMap','envMap'];
const noForeignMaps=m=>mapKeys.every(k=>data(m,k)===null);
const materialKeys=['isMaterial','isMeshStandardMaterial','type','visible','side','transparent','opacity','vertexColors','wireframe',
 'wireframeLinewidth','wireframeLinecap','wireframeLinejoin','flatShading','fog','depthWrite','depthTest','depthFunc','colorWrite','_alphaTest','alphaHash',
 'shadowSide','precision','blending','blendSrc','blendDst','blendEquation','blendSrcAlpha','blendDstAlpha','blendEquationAlpha','blendAlpha',
 'stencilWrite','stencilWriteMask','stencilFunc','stencilRef','stencilFuncMask','stencilFail','stencilZFail','stencilZPass',
 'polygonOffset','polygonOffsetFactor','polygonOffsetUnits','dithering','alphaToCoverage','premultipliedAlpha','forceSinglePass','allowOverride','toneMapped',
 'clippingPlanes','clipIntersection','clipShadows','metalness','roughness','emissiveIntensity','lightMapIntensity','aoMapIntensity','bumpScale',
 'normalMapType','displacementScale','displacementBias','envMapIntensity','version'];
const materialVectors=[['color',['r','g','b']],['emissive',['r','g','b']],['blendColor',['r','g','b']],['normalScale',['x','y']],
 ['envMapRotation',['_x','_y','_z','_order']]];
const materialHooks=['onBeforeCompile','customProgramCacheKey','onBeforeRender'];
const alternateMaterialFlags=['isMeshPhysicalMaterial','isShaderMaterial','isRawShaderMaterial','isNodeMaterial'];
const noAlternateMaterial=m=>alternateMaterialFlags.every(k=>effectiveDescriptor(m,k)===undefined);
function materialStamp(T,m){
 need(Object.getPrototypeOf(m)===T.MeshStandardMaterial.prototype&&noForeignMaps(m)&&noAlternateMaterial(m)&&
  data(m,'isMeshStandardMaterial')===true&&data(m,'clippingPlanes')===null,'Use exact owned texture-free stock appearance.');
 return {m,proto:T.MeshStandardMaterial.prototype,values:materialKeys.map(k=>data(m,k)),
  vectors:materialVectors.map(([k,fields])=>{const value=data(m,k);return {k,fields,value,values:vectorValues(value,fields)};}),
  methods:stockMethods(m,T.Material.prototype,materialHooks),alpha:stockAccessor(m,T.Material.prototype,'alphaTest'),
  update:stockAccessor(m,T.Material.prototype,'needsUpdate'),
  defines:data(m,'defines'),defineFields:Reflect.ownKeys(data(m,'defines')).map(k=>[k,data(m.defines,k)])};
}
function materialSame(m,s){
 return m===s.m&&Object.getPrototypeOf(m)===s.proto&&noForeignMaps(m)&&noAlternateMaterial(m)&&exact(materialKeys.map(k=>data(m,k)),s.values)&&
  s.vectors.every(({k,fields,value,values})=>data(m,k)===value&&exact(vectorValues(value,fields),values))&&
  data(m,'defines')===s.defines&&Reflect.ownKeys(s.defines).length===s.defineFields.length&&s.defineFields.every(([k,v])=>data(s.defines,k)===v)&&
  methodsSame(m,s.methods)&&accessorSame(m,s.alpha)&&accessorSame(m,s.update);
}


const meshKeys=['onBeforeRender','onAfterRender','onBeforeShadow','onAfterShadow','updateMatrix','updateWorldMatrix','add','remove','removeFromParent','dispatchEvent'];
function objectMethods(T,o,mesh=false){
 const proto=mesh?T.Mesh.prototype:T.Object3D.prototype;
 need(mesh?Object.getPrototypeOf(o)===proto:!!o.isObject3D,'Unknown source object class.');
 return stockMethods(o,proto,mesh?[...meshKeys,'raycast']:meshKeys);
}
function chainStamp(T,node,stop){
 const chain=[];for(let o=node;o;o=data(o,'parent')){
  need(!chain.some(q=>q.o===o),'Cyclic source placement.');
  chain.push({o,pose:pose(T,o),methods:objectMethods(T,o),parent:data(o,'parent')});
  if(o===stop)break;
 }
 need(chain.at(-1)?.o===stop,'Source placement is detached.');
 return chain;
}
function pathSame(T,chain){
 return chain.every(({o,parent,pose:p,methods},i)=>data(o,'parent')===parent&&poseSame(T,o,p)&&methodsSame(o,methods)&&
  (i===chain.length-1||stockChildren(parent).filter(x=>x===o).length===1));
}
function stockChildren(o){
 const a=data(o,'children');need(Array.isArray(a)&&Object.getPrototypeOf(a)===Array.prototype&&
  Reflect.ownKeys(a).length===data(a,'length')+1,'Unaccounted source child list.');
 return Array.from({length:a.length},(_,i)=>data(a,String(i)));
}
function exactMembership(o,children){
 return childrenAre(o,children)&&stockChildren(o).every(n=>data(n,'parent')===o);
}
const attemptAll=(rows,fn,errors)=>{for(const row of rows)try{fn(row);}catch(e){errors.push(e);}};
function safeDetach(n,knownParents,errors,stockRemove,stockDispatch){
 try{
  const p=data(n,'parent');
  if(p===null)return;
  // These are our exact original mesh/body handles. Removing *that* node
  // from a genuinely stock unexpected parent never disposes the parent or
  // any sibling. Unknown foreign callbacks/child layout refuse instead.
  const children=stockChildren(p);need(children.filter(x=>x===n).length===1,'Owned visual has invalid parent membership.');
  if(!knownParents.includes(p))need(p.isObject3D===true,'Owned visual now has an unsupported parent.');
  need(effectiveMethod(n,'dispatchEvent')===stockDispatch&&effectiveMethod(p,'dispatchEvent')===stockDispatch,
   'Unsupported foreign removal callback.');
  // Three may throw a caller's removal listener AFTER it removes a child.
  stockRemove.call(p,n);
 }catch(e){errors.push(e);}
}
function oneDispose(o,done,errors,stockDispose){
 if(done.has(o))return;done.add(o);
 try{stockDispose.call(o);}catch(e){errors.push(e);}
}
function finish(errors,message){if(errors.length)throw new AggregateError(errors,message);}
const localPermits=new WeakSet();
export async function createDisposableSourceVisualPermit(){
 if(typeof globalThis.window!=='undefined'||globalThis.process?.release?.name!=='node'||!globalThis.process?.env?.NODE_TEST_CONTEXT)
  throw Error('Source visual fixture permit is available only in the Node test runner.');
 // The same real Node-only package check as the reviewed transaction
 // fixture, not a public success boolean or browser/production entry.
 await import('node:worker_threads');
 const permit=Object.freeze({kind:'private-disposable-source-visual'});localPermits.add(permit);return permit;
}
export function createSourceVisualLifetime(permit,T,root,origin,payload,meshes,materials,recipe){
 need(localPermits.has(permit),'Require one-use private Node source visual fixture permit.');localPermits.delete(permit);
 // Only the genuine native-rig closure calls this with its exact objects.
 // Its one-use Node permit is never a production or source authority.
 // No new workpiece Mesh, geometry or material allocated here.
 const accepted=[materials.coupon,materials.gold,materials.guard];
 need(new Set(accepted).size===3&&recipe?.sampleId==='package-fanout-01'&&recipe.revision===1&&recipe.bonds.length===1&&
  meshes.length===7&&new Set(meshes).size===7&&meshes.every(n=>data(n,'parent')===null)&&exactMembership(payload,[])&&data(payload,'parent')===origin,
  'Require exact direct accepted teaching source body.');
 need(data(payload,'rotation').y===Math.PI/2&&exact(sStamp(payload),[1,1,1]),'Exact source payload yaw/scale differs.');
 const scene=(()=>{const seen=new Set();let n=root;while(data(n,'parent')){need(!seen.has(n),'Cyclic source placement.');seen.add(n);n=data(n,'parent');}return n;})();
 const sourcePath=chainStamp(T,payload,scene),rootIndex=sourcePath.findIndex(q=>q.o===root);
 need(rootIndex>0&&sourcePath[1]?.o===origin&&scene.isScene===true,'Require source metric root in the actual local fixture scene.');
 const usedMats=new Set(),rows=meshes.map(n=>{
  const g=data(n,'geometry'),m=data(n,'material');need(accepted.includes(m)&&n.isMesh===true&&data(n,'castShadow')&&data(n,'receiveShadow')&&childrenAre(n,[]),'Unexpected source workpiece child.');
  usedMats.add(m);return {n,g,m,pose:pose(T,n),methods:objectMethods(T,n,true),geometry:geometryStamp(T,g),
   cast:data(n,'castShadow'),receive:data(n,'receiveShadow')};
 });
 need(new Set(rows.map(q=>q.g)).size===7&&usedMats.size===3,'Unexpected accepted resource identities.');
 const stamps=accepted.map(m=>materialStamp(T,m)),done=new WeakSet();
 const stockRemove=T.Object3D.prototype.remove,stockDispatch=T.Object3D.prototype.dispatchEvent,stockGeoDispose=T.BufferGeometry.prototype.dispose,stockMatDispose=T.Material.prototype.dispose;
 const body=new T.Group(),transfer=new T.Group(),home=new T.Group();
 body.name='08-02 · same accepted source body (detached local fixture)';
 transfer.name='Detached virtual transfer (no placement)';
 home.name='Detached source home (unmounted, no placement)';
 const bodyPose=pose(T,body),transferPose=pose(T,transfer),homePose=pose(T,home),stockBodySet=T.Vector3.prototype.set;
 const bodySetStock=()=>!Object.hasOwn(body.position,'set')&&effectiveMethod(body.position,'set')===stockBodySet;
 const groupMethods=[body,transfer,home].map(o=>({o,methods:objectMethods(T,o)}));
 let status='source',rigOwned=true,travelerOwned=false,retired=false,receiver=null,receiverUsed=false,carrier=null;
 const materialIntact=()=>stamps.every(s=>materialSame(s.m,s));
 const bodyIntact=(parent,expectedBody=bodyPose)=>{
  try{return !retired&&data(body,'parent')===parent&&data(transfer,'parent')===null&&data(home,'parent')===null&&
   bodySetStock()&&poseSame(T,body,expectedBody)&&poseSame(T,transfer,transferPose)&&poseSame(T,home,homePose)&&groupMethods.every(({o,methods})=>methodsSame(o,methods))&&
   (!rigOwned||data(payload,'parent')===origin&&exactMembership(payload,[]))&&exactMembership(body,meshes)&&exactMembership(transfer,parent===transfer?[body]:[])&&exactMembership(home,parent===home?[body]:[])&&
   rows.every(({n,g,m,pose:p,methods,geometry,cast,receive})=>data(n,'parent')===body&&childrenAre(n,[])&&poseSame(T,n,p)&&methodsSame(n,methods)&&
     data(n,'geometry')===g&&geometrySame(g,geometry)&&data(n,'material')===m&&data(n,'castShadow')===cast&&data(n,'receiveShadow')===receive)&&materialIntact();
  }catch{return false;}
 };
 // Carrier mode is confined to an actual Node test fixture. The native
 // fixture supplies only the exact internally constructed test scope,
 // never a caller success flag or destination.
 function carrierIntact(){
  try{return carrier!==null&&!retired&&travelerOwned&&status==='carrier'&&carrier.current()&&
    data(home,'parent')===null&&childrenAre(home,[])&&bodySetStock()&&groupMethods.every(({o,methods})=>methodsSame(o,methods))&&
    (!rigOwned||data(payload,'parent')===origin&&exactMembership(payload,[]))&&exactMembership(body,meshes)&&
    rows.every(({n,g,m,pose:p,methods,geometry,cast,receive})=>data(n,'parent')===body&&childrenAre(n,[])&&poseSame(T,n,p)&&methodsSame(n,methods)&&
      data(n,'geometry')===g&&geometrySame(g,geometry)&&data(n,'material')===m&&data(n,'castShadow')===cast&&data(n,'receiveShadow')===receive)&&materialIntact();
  }catch{return false;}
 }
 function configureCarrier(scope){
  if(carrier||!sourceIntact()||!scope||scope.sourceRoot!==root||scope.sourceBody!==payload||scope.scene!==scene||!scope.current())return false;
  carrier=scope;return true;
 }
 function releaseCarrier(errors){if(carrier)try{carrier.cleanup();}catch(e){errors.push(e);}}
 function stepCarrier(distance){
  if(!carrierIntact()){if(carrier)hideCommitted();return null;}
  try{
   const out=carrier.step(distance);need(carrierIntact(),'Local carrier source integrity lost.');return out;
  }catch(e){try{hideCommitted();}catch(clean){throw new AggregateError([e,clean],'Local carrier fixture motion failure.',{cause:e});}throw e;}
 }
 function beginCarrierReset(s){need(carrierIntact(),'Local source carrier position not current before reset.');return carrier.beginReset(s);}
 function observeCarrierReset(s,time){
  need(carrier&&status==='carrier'&&travelerOwned&&!retired,'No exact local source carrier reset.');
  const accepted=carrier.observeReset(s,time);need(accepted&&carrierIntact(),'Actual source reset fixture integrity lost.');return true;
 }
 function finishCarrierReset(s){
  need(carrierIntact(),'Local source reset/visual not current.');const result=carrier.finishReset(s);
  need(result&&carrierIntact(),'Local source reset completion integrity lost.');return result;
 }
 function startCarrier(){
  if(!carrierIntact())return false;
  try{return carrier.startCarry()&&carrierIntact();}catch{return false;}
 }
 function startCandidateSeat(){
  if(!carrierIntact())return false;
  try{return carrier.startReceiverSeat()&&carrierIntact();}catch{return false;}
 }
 function sourceIntact(){
  try{return (!carrier||carrier.current())&&!retired&&status==='source'&&rigOwned&&data(payload,'parent')===origin&&pathSame(T,sourcePath)&&exactMembership(payload,meshes)&&
    data(body,'parent')===null&&childrenAre(body,[])&&data(transfer,'parent')===null&&childrenAre(transfer,[])&&data(home,'parent')===null&&childrenAre(home,[])&&
    bodySetStock()&&poseSame(T,body,bodyPose)&&poseSame(T,transfer,transferPose)&&poseSame(T,home,homePose)&&groupMethods.every(({o,methods})=>methodsSame(o,methods))&&materialIntact()&&
    rows.every(({n,g,m,pose:p,methods,geometry,cast,receive})=>childrenAre(n,[])&&poseSame(T,n,p)&&methodsSame(n,methods)&&
      data(n,'geometry')===g&&geometrySame(g,geometry)&&data(n,'material')===m&&data(n,'castShadow')===cast&&data(n,'receiveShadow')===receive);
  }catch{return false;}
 }
 function releaseMaterials(errors){if(!rigOwned&&!travelerOwned&&!receiver)attemptAll(accepted,m=>oneDispose(m,done,errors,stockMatDispose),errors);}
 function detachableCarrierBody(errors){
  if(!carrier)return true;
  try{need(stockChildren(body).length===0,'Unknown foreign child remains in local carrier body.');return true;}catch(e){errors.push(e);return false;}
 }
 function hideOwnedVisual(errors){
  try{const d=Object.getOwnPropertyDescriptor(body,'visible');need(d&&Object.hasOwn(d,'value')&&d.writable&&typeof d.value==='boolean','Unsafe body visibility descriptor.');
   if(!carrier||stockChildren(body).every(n=>meshes.includes(n)))body.visible=false;
  }catch(e){errors.push(e);}
  attemptAll(rows,({n})=>{try{const d=Object.getOwnPropertyDescriptor(n,'visible');need(d&&Object.hasOwn(d,'value')&&d.writable&&typeof d.value==='boolean','Unsafe owned visibility descriptor.');n.visible=false;}catch(e){errors.push(e);}safeDetach(n,[payload,body],errors,stockRemove,stockDispatch);},errors);
  if(detachableCarrierBody(errors))safeDetach(body,[transfer,home,...(receiver?.tray?[receiver.tray]:[])],errors,stockRemove,stockDispatch);
 }
 function hideCommitted(){
  // No storage rollback; an actual fixture write may have occurred. Never
  // resurrect an explicitly released traveler or dispose borrowed body.
  if(status==='reconciliation-required'||status==='travel-retired-borrowed'||status==='travel-disposed')return false;
  if(status==='source'||status==='transferring')travelerOwned=true;
  retired=true;status='reconciliation-required';const errors=[];hideOwnedVisual(errors);releaseCarrier(errors);finish(errors,'Retire partial source fixture visual.');
 }
 function take(){
  need(status==='source'&&!travelerOwned,'Source fixture transfer is one-use.');
  if(!sourceIntact()){hideCommitted();throw Error('Source visual drifted after fixture write.');}
  travelerOwned=true;status='transferring';
  try{
   // Object3D.add preserves each exact child local geometry/pose/material.
   // The new neutral parent is only a detached local illustration.
   body.add(...meshes);
   if(carrier){carrier.activate(body,transfer);status='carrier';need(exactMembership(payload,[])&&carrierIntact(),'Original local carrier body did not settle.');}
   else{transfer.add(body);status='transfer';need(exactMembership(payload,[])&&bodyIntact(transfer),'Original source body movement did not settle.');}
   return true;
  }catch(cause){try{hideCommitted();}catch(e){throw new AggregateError([cause,e],'Transfer failed after fixture write.',{cause});}throw cause;}
 }
 function returnHome(){
  if(carrier||status!=='transfer'||receiver)return false;
  if(!bodyIntact(transfer)){hideCommitted();return false;}
  try{home.add(body);status='home';need(bodyIntact(home),'Detached source return changed body identity.');return true;}
  catch(cause){try{hideCommitted();}catch(e){throw new AggregateError([cause,e],'Detached return failed.',{cause});}throw cause;}
 }
 function releaseRig(){
  if(!rigOwned)return false;rigOwned=false;const errors=[];
  if(!travelerOwned&&!receiver){
   retired=true;status='source-disposed';releaseCarrier(errors);
   attemptAll(rows,({n})=>safeDetach(n,[payload],errors,stockRemove,stockDispatch),errors);
   attemptAll(rows,({g})=>oneDispose(g,done,errors,stockGeoDispose),errors);
  }
  releaseMaterials(errors);finish(errors,'Source fixture rig resource release failed.');return true;
 }

 function releaseTraveler(){
  if(!travelerOwned){if(carrier){const errors=[];releaseCarrier(errors);finish(errors,'Unused local carrier cleanup failed.');}return false;}travelerOwned=false;retired=true;const errors=[];
  if(receiver){
   // The exact existing receiver borrower still owns a resource pin. Hide
   // only our known body and leave its allocations alive until release.
   status='travel-retired-borrowed';hideOwnedVisual(errors);
  }else{
   status='travel-disposed';attemptAll(rows,({n})=>safeDetach(n,[payload,body],errors,stockRemove,stockDispatch),errors);
   if(detachableCarrierBody(errors))safeDetach(body,[transfer,home],errors,stockRemove,stockDispatch);
   attemptAll(rows,({g})=>oneDispose(g,done,errors,stockGeoDispose),errors);
  }
  releaseCarrier(errors);releaseMaterials(errors);finish(errors,'Traveling source fixture resource release failed.');return true;
 }
 function receiverIntact(r,attached){
  try{
   if(receiver!==r||!travelerOwned||retired)return false;
   if(!attached)return status==='transfer'&&bodyIntact(transfer)&&r.tray===null&&r.root===null;
   return status==='receiver'&&r.tray&&r.root&&data(r.tray,'parent')===r.root&&
    stockChildren(r.root).filter(n=>n===r.tray).length===1&&bodyIntact(r.tray,r.bodyPose)&&
    chainStamp(T,r.root,scene).at(-1)?.o===scene;
  }catch{return false;}
 }
 function reserveReceiver(){
  if(carrier||receiver||receiverUsed||!travelerOwned||status!=='transfer'||!bodyIntact(transfer))return null;
  // One local borrow from the exact established source fixture. Its
  // actual receiver owns the support tray, never our original resources.
  const r={tray:null,root:null,bodyPose:null};receiver=r;
  function attach(tray,receiverRoot,bodyLocalY){
   if(!receiverIntact(r,false)||typeof bodyLocalY!=='number'||!Number.isFinite(bodyLocalY)||bodyLocalY<=0||
      Object.getPrototypeOf(tray)!==T.Group.prototype||data(tray,'parent')!==null||
      stockChildren(tray).length!==1||receiverRoot===root||!data(receiverRoot,'parent'))return false;
   try{
    chainStamp(T,receiverRoot,scene);objectMethods(T,tray);objectMethods(T,receiverRoot);
    r.tray=tray;r.root=receiverRoot;receiverUsed=true;status='receiver-attaching';
    // Compare the intended local datum, not a newly observed transform
    // which could silently be incorrect after a changed vector method.
    stockBodySet.call(body.position,0,bodyLocalY,0);r.bodyPose={...bodyPose,p:[0,bodyLocalY,0]};
    tray.add(body);
    need(bodyIntact(tray,r.bodyPose)&&data(tray,'parent')===null,'Actual body failed detached tray reparent.');
    return true;
   }catch(cause){try{hideCommitted();}catch(e){throw new AggregateError([cause,e],'Source body receiver attachment failure.',{cause});}throw cause;}
  }
  function confirm(){
   if(receiver!==r||status!=='receiver-attaching'||!r.root||!r.tray)return false;
   status='receiver';
   if(!receiverIntact(r,true)){hideCommitted();return false;}
   return true;
  }
  function detach(){
   // Receiver removes its own tray from its own root FIRST. Then only
   // the source lifetime reparents the existing exact body.
   if(receiver!==r||status!=='receiver'||retired||!travelerOwned||!r.tray||
      data(r.tray,'parent')!==null||!bodyIntact(r.tray,r.bodyPose))return false;
   try{
    transfer.add(body);stockBodySet.call(body.position,0,0,0);
    r.tray=null;r.root=null;r.bodyPose=null;status='transfer';
    need(receiverIntact(r,false),'Same body failed exact detached unseat.');return true;
   }catch(cause){try{hideCommitted();}catch(e){throw new AggregateError([cause,e],'Source body receiver detachment failure.',{cause});}throw cause;}
  }
  function release(){
   if(receiver!==r)return false;
   const errors=[];
   if(travelerOwned&&!retired&&status==='receiver'){
    try{if(!detach())hideCommitted();}catch(e){errors.push(e);}
   }else if(travelerOwned&&!retired&&(status==='receiver-attaching'||!receiverIntact(r,false))){
    try{hideCommitted();}catch(e){errors.push(e);}
   }
   receiver=null;
   if(!travelerOwned){
    // Last resource borrower retired. Original rig material ref, if any,
    // remains separately held until that exact source rig is disposed.
    status='travel-disposed';retired=true;
    attemptAll(rows,({g})=>oneDispose(g,done,errors,stockGeoDispose),errors);
   }
   releaseMaterials(errors);finish(errors,'Source receiver borrow cleanup failed.');return true;
  }
  return Object.freeze({attach,confirm,detach,release,intact:attached=>receiverIntact(r,attached)});
 }
 function report(){return Object.freeze({scope:SOURCE_VISUAL_SCOPE,status,sourceMeshCount:rows.length,
  bodyUuid:body.uuid,transferUuid:transfer.uuid,homeUuid:home.uuid,rigOwned,travelerOwned,retired,receiverBorrowed:receiver!==null,receiverAttached:status==='receiver',receiverUsed,
  sourceIntact:sourceIntact(),travelerIntact:status==='carrier'?carrierIntact():status==='transfer'?bodyIntact(transfer):status==='home'?bodyIntact(home):status==='receiver'?receiverIntact(receiver,true):false,
  ...(carrier?{carrierIllustration:carrier.report()}:{}),detachedOnly:!carrier,actualPlacementVerified:false,inputAuthority:false,operationQualified:false});}
 // The actual private constructor stamps newly issued unattached meshes
 // BEFORE Object3D.add can invoke any source/child-added callback. Only
 // an exact post-attachment sourceIntact observation can admit removal.
 return Object.freeze({sourceIntact,configureCarrier,stepCarrier,beginCarrierReset,observeCarrierReset,finishCarrierReset,startCarrier,startCandidateSeat,take,hideCommitted,returnHome,releaseRig,releaseTraveler,reserveReceiver,report,
  // Actual object handles only for the PRIVATE Node fixture facade.
  visual:()=>Object.freeze({body,transfer,home,meshes:Object.freeze(meshes.slice())})});
}
