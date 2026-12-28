import { DataTexture, LinearFilter, RedFormat, TextureLoader, UnsignedByteType } from 'three';
import {observeOwnedTableNominalVertexHook,observeCapturedTableLampPredecessor,observeOwnedLampScene} from './palace-lamps.js';
import {observeOwnedTableRolledSteelMesh,observeOwnedTableBenchContactSource,captureOwnedTableBenchContactSources} from './table-model.js';
import {observedMaterialHook} from './palace-probes.js';

const floorSourceOwners=new WeakMap(),benchContactSources=new WeakMap();
const ownData=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
function currentOwnedBenchTexture(owner,texture,scene,root,mesh){
 const read=floorSourceOwners.get(owner);return !!read&&read(texture,scene,root,mesh)===true;
}
const contactRefusal=reason=>Object.freeze({kind:'palace-bench-contact-nominal-hook',ok:false,reason,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false});
// Exact actual floor owner, rolled steel producer, lamp/probe predecessor
// and wrapper identities. Read-only semantics only; no hook is invoked.
export function observeOwnedBenchContactHook(scene,root,mesh,material,lightingOwner,floorOwner){
 try{
  const q=benchContactSources.get(material),entry=q?.entries.find(e=>e.mesh===mesh);
  if(!q||!entry||q.scene!==scene||q.root!==root||q.lightingOwner!==lightingOwner||q.floorOwner!==floorOwner||ownData(mesh,'material')!==material||
     !observeOwnedTableRolledSteelMesh(scene,root,q.rolled)||!observeOwnedLampScene(lightingOwner,scene)||!currentOwnedBenchTexture(floorOwner,q.texture,scene,root,q.rolled))return contactRefusal('unrecognized-bench-contact-source');
  const source=observeOwnedTableBenchContactSource(scene,root,mesh);if(!source||source.kind!==entry.kind)return contactRefusal('current-authored-bench-contact-source-unavailable');
  if(observedMaterialHook(material,'onBeforeCompile')!==q.finalCompile||observedMaterialHook(material,'customProgramCacheKey')!==q.finalKey)return contactRefusal('current-bench-contact-hook-chain-changed');
  const previous=observeCapturedTableLampPredecessor(lightingOwner,root,mesh,material,entry.receipt,q.previous,q.previousKey);
  if(!previous.ok||previous.predecessorOnly!==true)return contactRefusal(previous.reason??'bench-contact-predecessor-unavailable');
  return Object.freeze({kind:'palace-bench-contact-nominal-hook',ok:true,reason:'exact-source-stock-finish-lamp-probe-bench-contact-chain',
    sourceTextureIdentity:true,stockBase:true,positionVaryingOnly:true,fragmentIndirectAttenuationOnly:true,fragmentProbe:previous.fragmentProbe,
    sourceKind:source.kind,sourceRows:source.rows,pendingRanges:source.pendingRanges,actualUploadVerified:false,
    contactCoordinatesOmitInstanceMatrix:source.kind==='directional-stainless-source-batch',renderedShadingAccuracyVerified:false,
    renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false});
 }catch{return contactRefusal('bench-contact-observation-unavailable');}
}


// The ground floor spans the XY plane of the Blender scene. In the walkthrough
// north is -Z. The map covers 32 m, centred on the original survey origin.
const projectContact = `
vec4 floorContactPosition = vec4(transformed, 1.0);
#ifdef USE_BATCHING
  floorContactPosition = batchingMatrix * floorContactPosition;
#endif
#ifdef USE_INSTANCING
  floorContactPosition = instanceMatrix * floorContactPosition;
#endif
vFloorContactPosition = (modelMatrix * floorContactPosition).xyz;`;

export async function loadFloorLighting(assetBase) {
  const texture = await new TextureLoader().loadAsync(new URL('floor-contact.webp?v=atrium1', assetBase).href);
  texture.format = RedFormat;
  texture.anisotropy = 4;
  return texture;
}

export function applyFloorLighting(architecture, texture) {
  const surfaces = new Set();
  architecture.traverse(mesh => {
    if (!mesh.isMesh) return;
    for (const material of [].concat(mesh.material)) {
      if (/parquet|concrete|ground & lab.*solid/i.test(material.name)) surfaces.add(material);
    }
  });

  for (const surface of surfaces) {
    // The ground/lab batch includes walls. Limit contact attenuation to the
    // height of the ground finishes so the enclosure above retains its own light.
    const compile = surface.onBeforeCompile;
    surface.onBeforeCompile = function(shader, renderer) {
      compile.call(this, shader, renderer);
      shader.uniforms.floorContact = { value: texture };
      shader.vertexShader = 'varying vec3 vFloorContactPosition;\n' + shader.vertexShader
        .replace('#include <project_vertex>', '#include <project_vertex>\n' + projectContact);
      shader.fragmentShader = 'varying vec3 vFloorContactPosition;\nuniform sampler2D floorContact;\n' +
        shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          if (vFloorContactPosition.y < 0.035) {
            vec2 floorUV = vFloorContactPosition.xz * vec2(1.0, -1.0) / 32.0 + 0.5;
            diffuseColor.rgb *= texture2D(floorContact, floorUV).r;
          }`);
    };
    surface.needsUpdate = true;
  }
}

// The metal tops are a single merged mesh. Occlude indirect light, including
// the specular lobe that carries most of the energy in brushed stainless.
export function applyBenchContacts(furniture, texture, scene=null, lightingOwner=null, floorOwner=null) {
  const mesh=furniture.getObjectByName('Rolled stainless work surfaces'),surface=mesh?.material;
  if (!surface) return;
  // Optional evidence capture, never changes the ordinary wrapper path.
  // The existing normal key invocation remains exactly once below.
  let captured=null;
  if(scene&&lightingOwner&&floorOwner&&observeOwnedTableRolledSteelMesh(scene,furniture,mesh)&&observeOwnedLampScene(lightingOwner,scene)&&currentOwnedBenchTexture(floorOwner,texture,scene,furniture,mesh)){
    const sources=captureOwnedTableBenchContactSources(scene,furniture,mesh),previous=observedMaterialHook(surface,'onBeforeCompile'),previousKey=observedMaterialHook(surface,'customProgramCacheKey');
    const entries=sources?.map(sourceMesh=>({mesh:sourceMesh,source:observeOwnedTableBenchContactSource(scene,furniture,sourceMesh),receipt:observeOwnedTableNominalVertexHook(lightingOwner,furniture,sourceMesh,surface)}));
    if(previous&&previousKey&&entries?.length===2&&entries.every(e=>e.source&&e.receipt.ok&&ownData(e.mesh,'material')===surface))captured={scene,root:furniture,rolled:mesh,lightingOwner,floorOwner,texture,
      entries:Object.freeze(entries.map(e=>Object.freeze({mesh:e.mesh,kind:e.source.kind,receipt:e.receipt}))),previous,previousKey};
  }
  const compile = surface.onBeforeCompile, key = surface.customProgramCacheKey();
  surface.customProgramCacheKey = () => key + '|bench-contacts-v1';
  surface.onBeforeCompile = function(shader, renderer) {
    compile.call(this, shader, renderer);
    shader.uniforms.benchContact = {value:texture};
    shader.vertexShader = 'varying vec3 vBenchPoint;\n' + shader.vertexShader
      .replace('#include <project_vertex>', `#include <project_vertex>
        vBenchPoint = (modelMatrix * vec4(transformed,1.0)).xyz;`);
    shader.fragmentShader = 'uniform sampler2D benchContact;\nvarying vec3 vBenchPoint;\n' + shader.fragmentShader
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        vec2 benchUV = vBenchPoint.xz * vec2(1.,-1.) / 32. + .5;
        float benchAttenuation = texture2D(benchContact,benchUV).r;
        float contact = mix(1.,benchAttenuation,smoothstep(.877,.898,vBenchPoint.y));
        reflectedLight.indirectDiffuse *= contact;
        reflectedLight.indirectSpecular *= contact;`);
  };
  if(captured&&compile===captured.previous){
    const finalCompile=observedMaterialHook(surface,'onBeforeCompile'),finalKey=observedMaterialHook(surface,'customProgramCacheKey');
    if(finalCompile&&finalKey)benchContactSources.set(surface,Object.freeze({...captured,finalCompile,finalKey}));
  }
  surface.needsUpdate = true;
}

// Preserve the original bake everywhere except where a floor-standing tool has
// moved. Those patches use a second bake containing the fixed benches and shell.
export async function createEquipmentFloorShadows(texture, base) {
  const fixed = await new TextureLoader().loadAsync(new URL('fixed-floor-contact.webp?v=atrium1', base).href);
  const source = texture.image;
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext('2d');
  const pixels = canvas.width / 32;
  const moved = new Map();
  function repaint() {
    if (!moved.size) {
      texture.image = source;
    } else {
      context.drawImage(source, 0, 0);
      for (const {bounds} of moved.values()) {
        const [x0,,z0,x1,,z1] = bounds;
        const x = Math.max(0, Math.floor((16 + x0 - 1.1) * pixels));
        const y = Math.max(0, Math.floor((16 + z0 - 1.2) * pixels));
        const w = Math.min(canvas.width, Math.ceil((16 + x1 + .45) * pixels)) - x;
        const h = Math.min(canvas.height, Math.ceil((16 + z1 + .45) * pixels)) - y;
        if (w > 0 && h > 0) context.drawImage(fixed.image, x,y,w,h, x,y,w,h);
      }
      texture.image = canvas;
    }
    texture.needsUpdate = true;
  }
  return {
    update(id, bounds, delta, phase) {
      if (!context || bounds[1] > .18 || phase === 'update' || phase === 'begin') return;
      const m = delta.elements;
      const [x0,y0,z0,x1,,z1] = bounds;
      const x = (x0+x1)/2, z = (z0+z1)/2;
      const dx = m[0]*x + m[4]*y0 + m[8]*z + m[12]-x;
      const dz = m[2]*x + m[6]*y0 + m[10]*z + m[14]-z;
      if (Math.hypot(dx,dz) > .04 || Math.abs(m[0]-1) > .005) moved.set(id,{bounds});
      else if (!moved.delete(id)) return;
      repaint();
    },
    dispose() { fixed.dispose(); }
  };
}

// Procedural soft contact attenuation for the installed layout; a single
// fixed-resolution world-space texture replaces stale baked equipment silhouettes.
// Stamps describe footprint approximations, not full ray-traced occlusion.
const CONTACT_SIZE=1024, CONTACT_WIDTH=32;
export function makeFloorContactData({tables=[],stations={},walls=[],benchtop=false},size=CONTACT_SIZE){
  const data=new Uint8Array(size*size);data.fill(255);
  const pixel=CONTACT_WIDTH/size;
  function stamp(x,z,w,d,yaw,soft,opacity){
    const c=Math.cos(yaw),s=Math.sin(yaw),extentX=Math.abs(c)*w+Math.abs(s)*d+soft*2.5,extentZ=Math.abs(s)*w+Math.abs(c)*d+soft*2.5;
    const x0=Math.max(0,Math.floor((x-extentX+16)/pixel)),x1=Math.min(size-1,Math.ceil((x+extentX+16)/pixel));
    const z0=Math.max(0,Math.floor((16-z-extentZ)/pixel)),z1=Math.min(size-1,Math.ceil((16-z+extentZ)/pixel));
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const dx=(i+.5)*pixel-16-x,dz=16-(j+.5)*pixel-z,u=dx*c-dz*s,v=dx*s+dz*c;
      const a=Math.max(0,Math.abs(u)-w),b=Math.max(0,Math.abs(v)-d),distance=a*a+b*b;
      const shade=Math.round(255*(1-opacity*Math.exp(-distance/(soft*soft))));
      const k=i+size*j;data[k]=Math.min(data[k],shade);
    }
  }
  if(benchtop){
    for(const [x,z,w,d,yaw,top,bottom] of Object.values(stations)){
      // A floor-standing unit behind a table must never stain the worktop.
      if(bottom<.87 || bottom>1.08 || top<.9)continue;
      const lift=Math.max(0,bottom-.90);
      stamp(x,z,w*.90,d*.90,yaw,.075+lift,.56*(1-lift/.19));
    }
    return data;
  }
  for(const [x,z,X,Z] of walls){
    stamp((x+X)/2,(z+Z)/2,Math.hypot(X-x,Z-z)/2,.045,Math.atan2(z-Z,X-x),.11,.15);
  }
  for(const r of Object.values(stations)){
    const [x,z,w,d,yaw,top,bottom]=r;
    if(bottom<.18&&top>.08)stamp(x,z,w,d,yaw,.14,.41);
  }
  for(const t of tables){
    for(const m of t.modules??[]){
      const yaw=m.yaw+(m.front===-1?Math.PI:0),c=Math.cos(yaw),s=Math.sin(yaw);
      const point=(u,v)=>[m.x+c*u+s*v,m.z-s*u+c*v];
      const depth=Math.max(.12,m.depth),width=Math.max(.12,m.width);
      // A faint broad worktop ambient shadow and tighter contact at the legs.
      stamp(m.x,m.z,width*.48,depth*.48,yaw,.26,.15);
      for(const u of [-width/2+.05,width/2-.05])for(const v of [-depth/2+.06,depth/2-.06])stamp(...point(u,v),.032,.032,yaw,.07,.42);
      if(m.cabinet){
        const w=Math.min(width*.56,.505),d=Math.min(depth-.084,.64);
        if(d>.1)stamp(...point(-(width-w)*.46,(depth-d)/2),w/2,d/2,yaw,.12,.36);
      }
    }
  }
  return data;
}
export function createLayoutFloorLighting({plan,walls=[],size=CONTACT_SIZE}){
  const source=plan.sourceFootprints.stations,stations={...plan.revisedFootprints.stations};
  const data=makeFloorContactData({tables:plan.tables,stations,walls},size);
  function contactMap(bytes){
    const map=new DataTexture(bytes,size,size,RedFormat,UnsignedByteType);
    map.minFilter=map.magFilter=LinearFilter;
    map.needsUpdate=true;
    return map;
  }
  const texture=contactMap(data);
  const benchTexture=contactMap(makeFloorContactData({stations,benchtop:true},size));
  let dirty=false,last=-Infinity,enabled=true,disposed=false;
  const owner={texture,benchTexture,
    update(id,_bounds,delta,phase){
      const r=source[id];if(!r||phase==='update')return;
      if(phase==='begin'){
        // Remove the old footprint while a tool is in the visitor's hands.
        if(stations[id]){delete stations[id];dirty=true;}
        return;
      }
      const m=delta.elements,[x,z,w,d,a,top,bottom]=r;
      const X=m[0]*x+m[4]*bottom+m[8]*z+m[12],Z=m[2]*x+m[6]*bottom+m[10]*z+m[14],Y=m[1]*x+m[5]*bottom+m[9]*z+m[13];
      const angle=a+Math.atan2(m[8],m[0]),old=stations[id];
      if(old&&Math.hypot(old[0]-X,old[1]-Z,old[6]-Y)<.015&&Math.abs(Math.sin((old[4]-angle)/2))<.005)return;
      stations[id]=[X,Z,w,d,angle,Y+top-bottom,Y];dirty=true;
    },
    setEnabled(value){if(enabled===!!value)return;enabled=!!value;dirty=true;},
    flush(now=performance.now()){
      if(!dirty||now-last<160)return false;
      if(enabled)data.set(makeFloorContactData({tables:plan.tables,stations,walls},size));else data.fill(255);
      const bench=benchTexture.image.data;
      if(enabled)bench.set(makeFloorContactData({stations,benchtop:true},size));else bench.fill(255);
      benchTexture.needsUpdate=true;
      texture.needsUpdate=true;dirty=false;last=now;return true;
    },
    dispose(){disposed=true;texture.dispose();benchTexture.dispose();}
  };
  floorSourceOwners.set(owner,(current,scene,root,mesh)=>!disposed&&current===benchTexture&&ownData(owner,'benchTexture')===benchTexture&&observeOwnedTableRolledSteelMesh(scene,root,mesh,plan));return owner;
}
