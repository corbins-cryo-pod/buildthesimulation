// Local geometric preparation only. Not a full Palace blocker set, render,
// joint/frame, registered-action or input permit. Explicitly supplied scope
// roots must belong to the exact scene. No source scene cache/geometry writes.
// Unknown visible geometry refuses; unknown material at a geometric contact
// refuses rather than being treated as transparent or an eligible target.
import {observeOwnedNominalVertexHook} from './palace-lamps.js';
import {observedMaterialHook} from './palace-probes.js';

function nominalMaterialClass(T,m){
 if(!m)return null;
 const p=Object.getPrototypeOf(m);
 for(const C of [T.MeshStandardMaterial,T.MeshPhysicalMaterial,T.MeshBasicMaterial,T.MeshPhongMaterial,T.MeshLambertMaterial])
  if(C&&p===C.prototype)return C;
 return null;
}
function nominalVertexFlags(T,m){
 const C=nominalMaterialClass(T,m);if(!C)return false;
 const d=Object.getOwnPropertyDescriptor(m,'defines'),expected=C===T.MeshStandardMaterial?['STANDARD']:C===T.MeshPhysicalMaterial?['STANDARD','PHYSICAL']:[];
 if(expected.length){
  if(!d||!Object.hasOwn(d,'value')||Object.getPrototypeOf(d.value)!==Object.prototype)return false;
  const keys=Reflect.ownKeys(d.value);
  if(keys.length!==expected.length||expected.some(k=>{const v=Object.getOwnPropertyDescriptor(d.value,k);return !v||!Object.hasOwn(v,'value')||v.value!=='';}))return false;
 }else if(d)return false;
 const displacement=Object.getOwnPropertyDescriptor(m,'displacementMap');
 return C===T.MeshBasicMaterial?!displacement:!!displacement&&Object.hasOwn(displacement,'value')&&displacement.value===null;
}
function nominalOpaqueFlags(T,m){
 if(!nominalVertexFlags(T,m))return false;
 const values={visible:true,transparent:false,opacity:1,alphaMap:null,_alphaTest:0,alphaHash:false,wireframe:false,
  depthTest:true,depthWrite:true,colorWrite:true,stencilWrite:false,polygonOffset:false,depthFunc:T.LessEqualDepth,
  blending:T.NormalBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendEquation:T.AddEquation,
  blendSrcAlpha:null,blendDstAlpha:null,blendEquationAlpha:null,alphaToCoverage:false,premultipliedAlpha:false,
  forceSinglePass:false,clipIntersection:false,clipShadows:false};
 const own=k=>Object.getOwnPropertyDescriptor(m,k);
 const data=k=>{const d=own(k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
 if(Object.entries(values).some(([k,v])=>data(k)!==v)||own('alphaTest')||
  ![T.FrontSide,T.BackSide,T.DoubleSide].includes(data('side')))return false;
 const clipping=data('clippingPlanes');return clipping===null||Array.isArray(clipping)&&clipping.length===0;
}

const sourceObservations=new WeakMap();
function scopedHit({T,scene,roots,donor,origin,direction,length,layerMask,lightingOwner=null}={},maxLength=.054){
  const result=(ok,reason,fields={})=>Object.freeze({kind:'scoped-nominal-triangle-observation',ok,reason,
    completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false,
    ...fields});
  try{
    const own=(o,k)=>Object.getOwnPropertyDescriptor(o,k);
    const data=(o,k)=>{const d=own(o,k);if(!d||!Object.hasOwn(d,'value'))throw Error('unsupported-own-data');return d.value;};
    const visibility=o=>{const v=data(o,'visible');if(typeof v!=='boolean')throw Error('unsupported-visible-descriptor');return v;};
    const maskNumber=m=>Number.isInteger(m)&&m>=-2147483648&&m<=4294967295;
    const actualLayerMask=o=>{const layers=data(o,'layers'),m=data(layers,'mask');
      if(Object.getPrototypeOf(layers)!==T.Layers.prototype||!maskNumber(m))throw Error('unsupported-layer-descriptor');return m|0;};
    const finite=v=>typeof v==='number'&&Number.isFinite(v);
    const array=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(a,i)&&finite(a[i])).every(Boolean);
    const vector=a=>array(a,3)?new T.Vector3().fromArray(a):null;
    const from=vector(origin),dir=vector(direction);
    if(!scene?.isScene||scene.parent!==null||!Array.isArray(roots)||!roots.length||!donor?.isObject3D||
      !from||!dir||Math.abs(dir.lengthSq()-1)>1e-9||!finite(length)||length<=0||length>maxLength||
      !maskNumber(layerMask)||(layerMask|0)===0)return result(false,'invalid-scope-or-segment');
    const chain=node=>{
      const c=[];
      for(let n=node;n;n=n.parent){
        if(c.includes(n)||!n.isObject3D||n.matrixWorldAutoUpdate!==true)return null;
        c.push(n);if(n===scene)return c;
        if(!n.parent?.children.includes(n))return null;
      }return null;
    };
    const under=(o,r)=>chain(o)?.includes(r)===true;
    if(!Array.from({length:roots.length},(_,i)=>Object.hasOwn(roots,i)&&Object.hasOwn(own(roots,i),'value')).every(Boolean)||
      !roots.every((r,i)=>r?.isObject3D&&chain(r)&&roots.every((q,j)=>i===j||!under(r,q)))||
      !roots.some(r=>under(donor,r)))return result(false,'foreign-or-overlapping-scope');
    // Compose the *current* authored stock local transforms privately. Never
    // call Object3D.updateMatrix/updateWorldMatrix or a source mesh raycast.
    const world=node=>{
      const c=chain(node);if(!c)return null;
      const m=new T.Matrix4();
      for(let i=c.length-1;i>=0;i--){
        const n=c[i],local=n.matrixAutoUpdate===true
          ?new T.Matrix4().compose(n.position,n.quaternion,n.scale):n.matrix.clone();
        if(!array(local.elements,16)||Math.abs(local.determinant())<1e-12)return null;
        m.multiply(local);
      }return array(m.elements,16)?m:null;
    };
    // Only exact supported stock attributes (no custom read methods,
    // interleaved/normalized formats, morph or GPU-only geometry). The
    // actual 4523D recovered donor uses ordinary float positions/indices.
    const rawAttr=(a,size,index=false)=>{
      if(!a||!(a instanceof T.BufferAttribute)||a.isInterleavedBufferAttribute||a.isGLBufferAttribute||
        data(a,'itemSize')!==size||data(a,'normalized')!==false||
        a.getX!==T.BufferAttribute.prototype.getX||a.getY!==T.BufferAttribute.prototype.getY||a.getZ!==T.BufferAttribute.prototype.getZ)
        return null;
      const raw=data(a,'array'),count=data(a,'count');
      const supported=index?[Uint8Array,Uint16Array,Uint32Array]:[Float32Array,Float64Array];
      if(!supported.some(C=>Object.getPrototypeOf(raw)===C.prototype)||Object.hasOwn(raw,'length')||Object.hasOwn(raw,Symbol.iterator)||
        !Number.isInteger(count)||count<1||raw.length!==count*size)return null;
      const values=new (index?Uint32Array:Float64Array)(raw.length);
      for(let i=0;i<raw.length;i++){if(!finite(raw[i]))return null;values[i]=raw[i];}
      return {count,values};
    };
    const hookKind=m=>{
      if(!nominalVertexFlags(T,m)||observedMaterialHook(m,'onBeforeRender')!==T.Material.prototype.onBeforeRender)return null;
      if(observedMaterialHook(m,'onBeforeCompile')===T.Material.prototype.onBeforeCompile&&observedMaterialHook(m,'customProgramCacheKey')===T.Material.prototype.customProgramCacheKey)
        return 'stock';
      // Only the real source module can attest the actual per-instance
      // wrapper chain. Do not accept a caller's observation method/boolean.
      return observeOwnedNominalVertexHook(lightingOwner,m).ok===true?'lamp':null;
    };
    // One local immutable observation per actual material in this synchronous
    // scan, never a persistent scene/frame cache. Fresh proof at positive
    // return and full re-observation before native attribution.
    const materialStatus=new Map();
    const status=m=>{
      let q=materialStatus.get(m);
      if(!q){const hook=hookKind(m);q={hook,opaque:!!hook&&nominalOpaqueFlags(T,m)};materialStatus.set(m,q);}return q;
    };
    // Private triangle intersection rather than Mesh.raycast, preserving
    // actual indexed face number, group material, draw range and side.
    const ray=new T.Ray(from,dir),hits=[];
    let scanned=0,triangles=0;
    const visit=node=>{
      const c=chain(node);if(!c)throw Error('scope-membership-changed');
      if(c.map(visibility).some(v=>v!==true))return;
      if(node.isMesh||node.isSprite||node.isLine||node.isPoints||Object.hasOwn(node,'geometry')){
        if((actualLayerMask(node)&layerMask)!==0){
          if(!node.isMesh||node.isInstancedMesh||node.isSkinnedMesh||node.isBatchedMesh||
            node.raycast!==T.Mesh.prototype.raycast||node.onBeforeRender!==T.Object3D.prototype.onBeforeRender||
            node.morphTargetInfluences?.length)throw Error('unsupported-visible-geometry');
          const g=data(node,'geometry'),attrs=data(g,'attributes');
          if(!g.isBufferGeometry||Object.keys(data(g,'morphAttributes')).length)throw Error('unsupported-visible-geometry');
          const sourceIndex=data(g,'index'),pos=rawAttr(data(attrs,'position'),3),idx=sourceIndex===null?null:rawAttr(sourceIndex,1,true);
          if(!pos||sourceIndex!==null&&!idx)throw Error('unsupported-visible-attribute');
          // Potential vertex displacement can move triangles into the
          // short segment even when the nominal bounding box misses it.
          const materialSource=data(node,'material'),materialList=Array.isArray(materialSource)?materialSource:[materialSource];
          // Preflight every relevant material's actual own visibility
          // descriptor before any invisible-material skip. An unsupported
          // accessor is not a physical absence observation.
          if(!materialList.length||!Array.from({length:materialList.length},(_,i)=>Object.hasOwn(materialList,i)&&Object.hasOwn(own(materialList,i),'value')).every(Boolean))
            throw Error('unsupported-material-list');
          const materialVisible=materialList.map(visibility);
          if(materialList.some((m,i)=>materialVisible[i]&&!status(m).hook))throw Error('unsupported-vertex-displacement-or-material-hook');
          // Exact drawn ranges and groups are own data snapshots before
          // any geometric exclusion; an unknown accessor cannot hide a
          // nearer triangle or later manufacture a larger rendered range.
          const count=idx?idx.count:pos.count,drawRange=data(g,'drawRange'),
            range={start:data(drawRange,'start'),count:data(drawRange,'count')},materials=materialList;
          if(!Number.isInteger(range.start)||range.start<0||!(range.count===Infinity||Number.isInteger(range.count)&&range.count>=0))
            throw Error('unsupported-draw-range');
          const rawGroups=Array.isArray(materialSource)?data(g,'groups'):null;
          if(rawGroups!==null&&(!Array.isArray(rawGroups)||!Array.from({length:rawGroups.length},(_,i)=>
            Object.hasOwn(rawGroups,i)&&Object.hasOwn(own(rawGroups,i),'value')).every(Boolean)))
            throw Error('unsupported-draw-group');
          const ranges=rawGroups===null?[{start:0,count,materialIndex:0}]:rawGroups.map(r=>({
            start:data(r,'start'),count:data(r,'count'),materialIndex:data(r,'materialIndex')}));
          for(const r of ranges)if(!Number.isInteger(r.start)||!Number.isInteger(r.count)||!Number.isInteger(r.materialIndex)||
            r.start<0||r.count<0||r.start%3||r.count%3)throw Error('unsupported-draw-group');
          const m=world(node);if(!m)throw Error('unsupported-current-transform');
          const inverse=m.clone().invert(),localRay=ray.clone().applyMatrix4(inverse);
          const min=new T.Vector3(Infinity,Infinity,Infinity),max=new T.Vector3(-Infinity,-Infinity,-Infinity);
          const vertex=k=>{const j=idx?idx.values[k]:k;if(j>=pos.count)throw Error('invalid-index');return new T.Vector3().fromArray(pos.values,3*j);};
          for(let k=0;k<pos.count;k++){const v=new T.Vector3().fromArray(pos.values,3*k);min.min(v);max.max(v);}
          const bounds=new T.Box3(min,max);
          // Conservative AABB segment test in local space (use transformed
          // actual end rather than treating normalized local distance as m).
          const localEnd=ray.at(length,new T.Vector3()).applyMatrix4(inverse);
          const span=localEnd.distanceTo(localRay.origin),boxPoint=localRay.intersectBox(bounds,new T.Vector3());
          scanned++;
          if(!bounds.containsPoint(localRay.origin)&&(!boxPoint||boxPoint.distanceTo(localRay.origin)>span+1e-9)){
            for(const child of node.children)visit(child);return;
          }
          for(const r of ranges){
            const material=materials[r.materialIndex];if(!material)throw Error('unknown-material');
            if(materialVisible[r.materialIndex]===false)continue;
            const start=Math.max(r.start,range.start),end=Math.min(r.start+r.count,range.start+range.count,count);
            if(start%3||end%3)throw Error('unsupported-draw-range');
            for(let i=start;i+2<end;i+=3){
              const a=vertex(i),b=vertex(i+1),c=vertex(i+2),p=new T.Vector3();triangles++;
              // Unknown material still blocks if nominal triangle crossed
              // from either side. No false transparent exclusion.
              const info=status(material),known=info.opaque,side=known?material.side:T.DoubleSide;
              if(![T.FrontSide,T.BackSide,T.DoubleSide].includes(side))throw Error('unsupported-material-side');
              // Deliberately test both sides geometrically first: a
              // back-facing nearer exit is still a physical ambiguity
              // (e.g. fingertip begins inside a FrontSide enclosure).
              // It cannot become a positive source face or be ignored.
              const hit=localRay.intersectTriangle(a,b,c,false,p);
              if(!hit)continue;
              const point=p.applyMatrix4(m),distance=point.clone().sub(from).dot(dir);
              if(distance< -1e-9||distance>length+1e-9||ray.at(distance,new T.Vector3()).distanceTo(point)>1e-7)continue;
              const facing=b.clone().sub(a).cross(c.clone().sub(a)).dot(localRay.direction);
              const faceVisible=side===T.DoubleSide||side===T.FrontSide&&facing<0||side===T.BackSide&&facing>0;
              hits.push({node,geometry:g,faceIndex:i/3,point,distance,known,material,faceVisible,hook:info.hook,
                vertices:[...a.toArray(),...b.toArray(),...c.toArray()],matrix:m.elements.slice()});
            }
          }
        }
      }
      for(const child of node.children)visit(child);
    };
    for(const root of roots)visit(root);
    hits.sort((a,b)=>a.distance-b.distance);
    const h=hits[0],metrics={scannedMeshes:scanned,trianglesTested:triangles};
    if(!h)return result(false,'no-scoped-triangle',metrics);
    // Authored 1 µm origin ambiguity, not a manufacturing tolerance.
    // Never silently drop a physical crossing in that interval.
    if(h.distance<=1e-6)return result(false,'origin-contact-ambiguous',metrics);
    const tied=hits.filter(x=>Math.abs(x.distance-h.distance)<=.0001);
    if(tied.some(x=>!x.known))return result(false,'unsupported-nearest-material',metrics);
    if(tied.some(x=>!x.faceVisible))return result(false,'backface-or-inside-ambiguous',metrics);
    // A known same-mesh shared edge may have two adjacent triangles;
    // overlapping groups with contradictory material cannot qualify.
    if(tied.some(x=>x.node!==h.node||x.material!==h.material))
      return result(false,'ambiguous-nearest-surface',metrics);
    if(!under(h.node,donor))return result(false,'nearer-scoped-blocker',{...metrics,meshName:h.node.name,faceIndex:h.faceIndex,distanceM:h.distance});
    if(hookKind(h.material)!==h.hook||!nominalOpaqueFlags(T,h.material))return result(false,'current-scoped-material-changed',metrics);
    const donorWorld=world(donor);
    const rigid=donorWorld&&Math.abs(donorWorld.determinant()-1)<1e-6&&
      [0,4,8].map(i=>new T.Vector3().fromArray(donorWorld.elements,i)).every((a,i,axes)=>Math.abs(a.lengthSq()-1)<1e-6&&axes.every((b,j)=>i===j||Math.abs(a.dot(b))<1e-6));
    if(!rigid||!chain(h.node))return result(false,'source-membership-changed',metrics);
    const machine=h.point.clone().applyMatrix4(donorWorld.clone().invert()).toArray();
    const observation=result(true,'scoped-opaque-donor-triangle',{...metrics,meshName:h.node.name,faceIndex:h.faceIndex,
      pointWorldM:Object.freeze(h.point.toArray()),pointMachineM:Object.freeze(machine),distanceM:h.distance});
    // Actual object identity and per-face geometry stay private, never a
    // lookup by name or an authority token. This is scoped fixture data.
    sourceObservations.set(observation,{node:h.node,geometry:h.geometry,material:h.material,faceIndex:h.faceIndex,
      vertices:h.vertices,matrix:h.matrix,rootMatrix:donorWorld.elements.slice(),point:machine,path:chain(h.node),hook:h.hook,
      context:{T,scene,donor,roots:roots.slice(),origin:from.toArray(),direction:dir.toArray(),length,layerMask,lightingOwner}});
    return observation;
  }catch(e){return result(false,'unsupported-scoped-observation:'+String(e?.message??e));}
}

// Preserve the original *short direct-contact* scope exactly. The separate
// inventory reference observation can examine a full ordinary pointer ray
// through the supplied actual nominal triangle roots, never a trimmed ray.
export function scopedOpaqueHit(args){return scopedHit(args,.054);}
export function scopedInventoryReferenceHit(args,rig,verifyInventory){
 const fail=reason=>Object.freeze({kind:'scoped-inventory-reference-observation',ok:false,reason,completeScene:false,
  renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false});
 try{
  const method=Object.getOwnPropertyDescriptor(rig??{},'observeInventoryTriangle')?.value;
  if(typeof verifyInventory!=='function'||typeof method!=='function'||rig?.root!==args?.donor)return fail('inventory-source-unavailable');
  const observed=scopedHit(args,2.3),q=sourceObservations.get(observed);
  if(!q)return fail(observed.reason);
  const request={object:q.node,geometry:q.geometry,material:q.material,faceIndex:q.faceIndex,
      pointWorldM:observed.pointWorldM,matrixWorld:q.matrix};
  if(method(request)!==true||verifyInventory(rig,request)!==true)return fail('nearest-not-original-inventory-print');
  return Object.freeze({kind:'scoped-inventory-reference-observation',ok:true,reason:'scoped-original-inventory-print-triangle',
    completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false,
    faceIndex:q.faceIndex,pointWorldM:observed.pointWorldM,distanceM:observed.distanceM});
 }catch{return fail('inventory-source-unavailable');}
}

// Separate read-only source attribution for an explicitly provided actual
// rig fixture. The source-owned live bridge must itself select that rig; no
// input or scene visibility authority follows from this result. Reobserve
// the same privately captured short scope exactly once before attribution.
export function attributeScopedHit(observation,rig,verifyRegistry){
  const fail=reason=>Object.freeze({kind:'scoped-source-attribution',ok:false,reason,completeScene:false,
    renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false});
  try{
    const first=sourceObservations.get(observation),methodName=first?.hook==='lamp'?'observeRegisteredTriangleIdentity':'observeRegisteredTriangle';
    const method=Object.getOwnPropertyDescriptor(rig??{},methodName)?.value;
    if(!first||rig?.root!==first.context.donor||typeof method!=='function'||typeof verifyRegistry!=='function')
      return fail('unrecognized-source-observation');
    const fresh=scopedOpaqueHit(first.context),second=sourceObservations.get(fresh);
    const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
    if(!second||first.node!==second.node||first.geometry!==second.geometry||first.material!==second.material||
      first.hook!==second.hook||first.faceIndex!==second.faceIndex||!equal(first.vertices,second.vertices)||!equal(first.matrix,second.matrix)||
      !equal(first.rootMatrix,second.rootMatrix)||!equal(first.point,second.point)||!equal(first.path,second.path))
      return fail('current-scoped-triangle-changed');
    const expected=Object.freeze({scene:first.context.scene,object:second.node,geometry:second.geometry,
      material:second.material,faceIndex:second.faceIndex,pointMachineM:Object.freeze(second.point.slice()),layerMask:first.context.layerMask});
    if(second.hook==='lamp'&&observeOwnedNominalVertexHook(first.context.lightingOwner,second.material).ok!==true)
      return fail('current-lamp-owner-unavailable');
    const attributed=method.call(rig,expected);
    if(!attributed?.ok)return fail(attributed?.reason??'source-registry-unavailable');
    // Pass the exact native module's exported brand validator supplied by
    // the trusted fixture. A future actual host must bind that validated
    // module and exact current WorkingDetail rig, not caller injection.
    if(verifyRegistry(attributed,rig,{...expected,method})!==true||
      attributed.faceIndex!==second.faceIndex||attributed.meshName!==second.node.name||
      !Array.isArray(attributed.pointMachineM)||!equal(attributed.pointMachineM,second.point))
      return fail('unrecognized-native-registry-observation');
    // The native public module certifies identity only for the non-stock
    // path; the actual Astro owner independently proves hook semantics.
    if(second.hook==='lamp'&&(attributed?.kind!=='registry-triangle-identity-only'||
      attributed.materialHookVerified!==false||observeOwnedNominalVertexHook(first.context.lightingOwner,second.material).ok!==true))
      return fail('current-lamp-owner-unavailable');
    if(second.hook==='stock'&&(attributed?.kind!=='registry-triangle-attribution'||attributed.materialHookVerified!==true))
      return fail('stock-registry-hook-unavailable');
    return Object.freeze({kind:'scoped-source-attribution',ok:true,reason:'scoped-triangle-reobserved-and-attributed',
      scopeReobserved:true,materialHook:second.hook==='lamp'?'source-owned-lamp':'stock',completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false,
      registryAttribution:attributed,action:attributed.action,meshName:attributed.meshName,faceIndex:attributed.faceIndex,
      pointMachineM:attributed.pointMachineM});
  }catch{return fail('source-attribution-unavailable');}
}
