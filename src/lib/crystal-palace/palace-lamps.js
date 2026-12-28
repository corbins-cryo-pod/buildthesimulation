import {
  Color, Data3DTexture, Group, InstancedMesh, LatheGeometry, LinearFilter,
  Matrix4, MeshStandardMaterial, Material, RGBAFormat, Vector2,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BENCH_FIELD, createBenchField } from './task-light-field.js';
import { fixtures } from './palace-fixtures.js';
import { createPalaceIrradiance, irradianceGLSL } from './palace-irradiance.js';
import { createPalaceProbes, observedMaterialHook, hasStockMaterialHookChain, hasStockMaterialRenderHook } from './palace-probes.js';
import {captureOwnedTableFinishSources,observeCapturedTableFinishPredecessor} from './table-model.js';
import {captureOwnedWorking08FinishSources,observeCapturedWorking08FinishPredecessor} from './working-08-01-rest-source.js';
import {sourceSceneRoot,sourceOwnVisible} from './scene-source-membership.js';
const lampRootOwners=new WeakMap();
export function observeLampRootRoster(owner,scene){const observe=lampRootOwners.get(owner);return observe?observe(scene):null;}

const TAU = Math.PI * 2;
const WARM = 0xffce95;
const TASK = 0xffefd5;
const stockAlphaGetter=Object.getOwnPropertyDescriptor(Material.prototype,'alphaTest').get;
const ownData=(object,key)=>{const d=Object.getOwnPropertyDescriptor(object,key);return d&&Object.hasOwn(d,'value')?d.value:undefined;};

// Build profiles around a vertical axis. The shallow moulded ribs catch the
// environment on unlit opal glass and break up the highlights around lit shades.
function turn(profile, ribs = 0) {
  const geometry = new LatheGeometry(profile.map(([r,y]) => new Vector2(r,y)), ribs ? 48 : 24);
  if (ribs) {
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; ++i) {
      const x=p.getX(i), z=p.getZ(i);
      const flute=1+.022*Math.cos(ribs*Math.atan2(z,x));
      p.setXYZ(i,x*flute,p.getY(i),z*flute);
    }
    geometry.computeVertexNormals();
  }
  return geometry;
}

function fittings({drop, size, task}) {
  // The local origin is the shoulder of the shade. All section heights below
  // are measured from it. The suspension stem always reaches the surveyed steel.
  const top = drop/size;
  return {
    metal: [
      turn([[0,top-.14],[.085,top-.14],[.10,top-.10],[.13,top-.075],[.19,top-.035],[.19,top],[0,top]]),
      ...(!task ? [
        turn([[.025,0],[.025,top-.10]]),
        turn([[0,.03],[.115,.03],[.135,.06],[.13,.10],[.09,.135],[.10,.18],[.08,.22],[.053,.26],[.052,.32],[.037,.34],[0,.34]]),
        turn([[0,-.56],[.035,-.545],[.057,-.51],[.083,-.485],[.082,-.445],[.042,-.43],[0,-.43]]),
        turn([[.429,-.112],[.444,-.103],[.447,-.083],[.433,-.067]]),
      ] : [turn([[0,-.025],[.39,-.025],[.405,-.01],[.402,.045],[.36,.099],[.17,.145],[.08,.15],[0,.15]])]),
    ],
    enamel: task ? [] : [turn([[.14,.095],[.20,.096],[.235,.066],[.29,.039],[.345,-.01],[.418,-.057],[.445,-.065],[.447,-.082],[.42,-.092],[.30,-.02],[.14,.07]])],
    glass: [task
      ? turn([[0,-.20],[.16,-.197],[.27,-.167],[.35,-.10],[.383,-.038],[.385,-.016],[0,-.016]],16)
      : turn([[0,-.465],[.07,-.465],[.104,-.441],[.16,-.423],[.188,-.39],[.197,-.36],[.252,-.34],[.306,-.305],[.373,-.24],[.41,-.18],[.423,-.13],[.421,-.097],[.405,-.084],[0,-.084]],16)],
  };
}

// A low-order directional irradiance field covers *every* fixture at all viewing
// distances. Two small 3D textures carry the incoming light and principal direction
// for warm hall lamps and neutral task lights separately. They also account for the
// opaque gallery deck. Normals and world position come from the actual moving mesh.
const FIELD_XZ = 33, FIELD_Y = 24, WIDTH = 34, HEIGHT = 24, BOTTOM = -1;

function behindGalleryDeck(x, y, z, dx, dy, dz) {
  const t = (9.35 - y) / dy;
  if (!(t > 0 && t < 1)) return false;
  const gx = x + t * dx, gz = z + t * dz;
  const radiusSq = gx * gx + gz * gz;
  return radiusSq > 11.06 ** 2 && radiusSq < 13.49 ** 2;
}

function lightFields(sources) {
  const count=FIELD_XZ*FIELD_XZ*FIELD_Y;
  const bytes=[new Uint8Array(4*count),new Uint8Array(4*count)];
  const sums = new Float64Array(8);
  let i=0;
  for (let iz=0;iz<FIELD_XZ;iz++) for (let iy=0;iy<FIELD_Y;iy++) for (let ix=0;ix<FIELD_XZ;ix++,i+=4) {
    const x=((ix+.5)/FIELD_XZ-.5)*WIDTH, y=BOTTOM+(iy+.5)/FIELD_Y*HEIGHT, z=((iz+.5)/FIELD_XZ-.5)*WIDTH;
    sums.fill(0);
    for (const lamp of sources) {
      const dx=lamp.x-x,dy=lamp.y-y,dz=lamp.z-z,d2=dx*dx+dy*dy+dz*dz;
      if (d2>=lamp.range*lamp.range) continue;
      // A segment passing through the annular balcony floor has no line of sight.
      if (behindGalleryDeck(x, y, z, dx, dy, dz)) continue;
      const inverse=1/Math.sqrt(Math.max(.0025,d2)), cosine=dy*inverse;
      const field=1-d2*d2/lamp.range**4;
      // The opaque spun shade cuts off direct light over the canopy. Opal glass
      // distributes light both downwards and sideways over the gallery ironwork.
      const forward=Math.max(0,Math.min(1,(cosine+.35)*1.22));
      const strength=lamp.power*field*field*(.045+.955*forward)/Math.max(.65,d2);
      const k=lamp.task ? 4 : 0;
      sums[k]+=dx*inverse*strength;sums[k+1]+=cosine*strength;
      sums[k+2]+=dz*inverse*strength;sums[k+3]+=strength;
    }
    for (let bank=0;bank<2;bank++) {
      const k=bank*4, energy=sums[k+3], scale=energy ? 127.5/energy : 0;
      for (let c=0;c<3;c++) bytes[bank][i+c]=Math.round(127.5+sums[k+c]*scale);
      bytes[bank][i+3]=Math.round(255*energy/(1.65+energy));
    }
  }
  return bytes.map(data=>{
    const volume=new Data3DTexture(data,FIELD_XZ,FIELD_Y,FIELD_XZ);
    volume.format=RGBAFormat;
    volume.minFilter=volume.magFilter=LinearFilter;
    volume.needsUpdate=true;
    return volume;
  });
}

// All three fields store world-space irradiance and its principal direction.
// A broadened, inexpensive rational specular lobe replaces proximity-selected
// point/spot lights. The reflection vector still changes naturally with view.
const fieldGLSL = irradianceGLSL + `
varying vec3 vPalaceLampPosition;
uniform highp sampler3D hallLampField;
uniform highp sampler3D taskLampField;
uniform highp sampler3D benchLampField;
uniform vec3 hallLampColour;
uniform vec3 taskLampColour;
uniform vec3 benchLampColour;
uniform float palaceLampLevel;
uniform float palaceBenchLevel;
void palaceFieldContribution(vec4 field, vec3 n, vec3 v, vec3 colour, float roughness, vec3 f0, float level, inout vec3 diffuse, inout vec3 specular) {
  vec3 direction=field.rgb*2.0-1.0;
  float coherence=min(1.0,length(direction));
  float energy=1.65*field.a/max(0.02,1.0-field.a);
  float spread=1.0-coherence;
  float cosine=max(0.0,dot(n,direction)+0.27*spread);
  vec3 radiance=colour*(energy*level);
  diffuse+=radiance*cosine;
  vec3 l=direction/max(.01,coherence);
  float ndl=max(0.0,dot(n,l));
  float reflection=max(0.0,dot(reflect(-v,n),l));
  // Wider emitter and low directional coherence soften glints instead of
  // producing sharp singularities on the polished steel.
  float width=max(.10,roughness*roughness+.20*spread);
  float denom=1.0+(1.0-reflection)*6.0/width;
  float highlight=coherence*ndl/(denom*denom*width);
  specular+=radiance*f0*min(2.5,highlight)*.34;
}
`;
const lightGLSL = `
vec3 palaceNormalWS=inverseTransformDirection(geometryNormal,viewMatrix);
vec3 palaceIndirect=palaceBounce(vPalaceLampPosition,palaceNormalWS.y,palaceLampLevel);
reflectedLight.indirectDiffuse+=palaceIndirect*BRDF_Lambert(material.diffuseContribution);
if (palaceLampLevel > 0.001 || palaceBenchLevel > 0.001) {
  vec3 uv=(vPalaceLampPosition+vec3(17.0,1.0,17.0))/vec3(34.0,24.0,34.0);
  vec3 n=palaceNormalWS;
  vec3 v=inverseTransformDirection(geometryViewDir,viewMatrix);
  vec3 artificialDiffuse=vec3(0.0),artificialSpecular=vec3(0.0);
  if(palaceLampLevel>.001 && all(greaterThanEqual(uv,vec3(0.0))) && all(lessThanEqual(uv,vec3(1.0)))) {
    palaceFieldContribution(texture(hallLampField,uv),n,v,hallLampColour,material.roughness,material.specularColorBlended,palaceLampLevel,artificialDiffuse,artificialSpecular);
    palaceFieldContribution(texture(taskLampField,uv),n,v,taskLampColour,material.roughness,material.specularColorBlended,palaceLampLevel,artificialDiffuse,artificialSpecular);
  }
  vec3 buv=(vPalaceLampPosition+vec3(17.0,0.0,17.0))/vec3(34.0,3.2,34.0);
  if(palaceBenchLevel>.001 && all(greaterThanEqual(buv,vec3(0.0))) && all(lessThanEqual(buv,vec3(1.0)))) {
    palaceFieldContribution(texture(benchLampField,buv),n,v,benchLampColour,material.roughness,material.specularColorBlended,palaceBenchLevel,artificialDiffuse,artificialSpecular);
  }
  reflectedLight.indirectDiffuse+=artificialDiffuse*BRDF_Lambert(material.diffuseContribution);
  reflectedLight.indirectSpecular+=artificialSpecular;
}
`;

// Actual module-private owner instance binding. A caller-provided object
// or mutable public observation method cannot manufacture this provenance.
const lampObservationOwners=new WeakMap(),tableLampObservationOwners=new WeakMap(),lampSceneOwners=new WeakMap(),tableLampPredecessorOwners=new WeakMap(),working08LampOwners=new WeakMap();
// Exact source-created lamp owner and scene identity, not a supplied boolean.
export function observeOwnedLampScene(owner,scene){return lampSceneOwners.get(owner)?.(scene)===true;}
export function observeOwnedNominalVertexHook(owner,material){
  const observe=lampObservationOwners.get(owner);
  return observe?observe(material):Object.freeze({kind:'palace-lamp-nominal-vertex-hook',ok:false,
    reason:'unrecognized-lamp-owner',renderedVisibilityVerified:false,operationQualified:false,inputAuthority:false});
}

// Separate exact table-root/source-chain observation; existing stock-only
// lamp observer remains unchanged. No broadphase/render/input caller.
export function observeOwnedTableNominalVertexHook(owner,root,mesh,material){
 const observe=tableLampObservationOwners.get(owner);return observe?observe(root,mesh,material):Object.freeze({kind:'palace-table-finish-lamp-hook',ok:false,
  reason:'unrecognized-lamp-owner',renderedVisibilityVerified:false,operationQualified:false,inputAuthority:false});
}
export function observeCapturedTableLampPredecessor(owner,root,mesh,material,receipt,compile,key){
 const observe=tableLampPredecessorOwners.get(owner);return observe?observe(root,mesh,material,receipt,compile,key):Object.freeze({kind:'palace-table-finish-lamp-hook',ok:false,reason:'unrecognized-lamp-owner',renderedVisibilityVerified:false,operationQualified:false,inputAuthority:false});
}
// Exact source-created 08-01 root/material predecessor, not a generic
// shader whitelist or material-name classification.
export function observeOwnedWorking08NominalVertexHook(owner,root,material,id){
 try{return working08LampOwners.get(owner)?.(root,material,id)??null;}catch{return null;}
}
export function createPalaceLamps(scene) {
  const group=new Group();
  group.name='Palace interior lighting';
  const material={
    metal:new MeshStandardMaterial({color:0xa88350,metalness:.78,roughness:.32}),
    enamel:new MeshStandardMaterial({color:0x294542,metalness:.56,roughness:.30}),
    glass:new MeshStandardMaterial({color:0xe5dbca,roughness:.35,emissive:WARM,emissiveIntensity:0}),
    task:new MeshStandardMaterial({color:0xe5e6dc,roughness:.40,emissive:TASK,emissiveIntensity:0}),
  };
  material.metal.name='Brushed antique brass';material.enamel.name='Spun enamel shades';
  material.glass.name='Fluted opal pendant glass';material.task.name='Cleanroom opal diffusers';
  const geometries=[],sources=[];
  const transform=new Matrix4();
  for (const row of fixtures) {
    const instances=[];
    for (let i=0;i<row.count;i++) {
      const theta=(row.start+i*row.step)*TAU/360;
      const x=row.radius*Math.sin(theta),z=row.radius*Math.cos(theta),y=row.mount-row.drop;
      transform.makeScale(row.size,row.size,row.size).setPosition(x,y,z);
      instances.push(transform.clone());
      sources.push({x, y:row.task ? y : y - row.size * .24, z, task:!!row.task, power:row.power, range:row.range});
    }
    if (row.task) continue;
    for (const [finish,pieces] of Object.entries(fittings(row))) {
      if (!pieces.length) continue;
      const geo=mergeGeometries(pieces);
      for (const piece of pieces) piece.dispose();
      geometries.push(geo);
      const mesh=new InstancedMesh(geo,row.task && finish==='glass'?material.task:material[finish],row.count);
      mesh.name=row.name+' · '+finish;
      instances.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
      mesh.computeBoundingSphere();group.add(mesh);
    }
  }
  const volumes=lightFields(sources);
  const bounce=createPalaceIrradiance();
  const probes=createPalaceProbes();
  const bench=createBenchField(),benchTexture=new Data3DTexture(bench.bytes,BENCH_FIELD.nx,BENCH_FIELD.ny,BENCH_FIELD.nz);
  benchTexture.format=RGBAFormat;benchTexture.minFilter=benchTexture.magFilter=LinearFilter;benchTexture.needsUpdate=true;
  const level={value:0}, benchLevel={value:1}, warm={value:new Color(WARM)}, neutral={value:new Color(TASK)}, benchColour={value:new Color(0xffe7c2)};
  const prepared=new WeakSet(),nominalVertexHooks=new WeakMap(),nominalTableHooks=new WeakMap(),nominalWorking08Hooks=new WeakMap();let observationDisposed=false;
  const serviceDiffusers=new Set();
  function prepare(root) {
    // Only the exact private table factory root can return source receipts.
    // Capture all genuine batches before the first shared material is
    // wrapped. No callback is executed by this observational capture.
    const tableSources=captureOwnedTableFinishSources(root);
    const working08Sources=captureOwnedWorking08FinishSources(root);
    root.traverse(node=>{
      if (!node.isMesh) return;
      for (const surface of [].concat(node.material)) {
        if (!surface?.isMeshStandardMaterial || prepared.has(surface)) continue;
        prepared.add(surface);
        if (surface.name === 'Services | opal LED diffuser') {
          serviceDiffusers.add(surface);
          surface.emissiveIntensity = level.value * 2.4;
        }
        const stockBase=hasStockMaterialHookChain(surface);
        const capturedPrevious=observedMaterialHook(surface,'onBeforeCompile'),capturedPreviousKey=observedMaterialHook(surface,'customProgramCacheKey');
        const tableEntries=tableSources?.filter(q=>q.material===surface)??[];
        const working08=working08Sources?.find(q=>q.material===surface);
        const exactWorking08Base=working08&&observeCapturedWorking08FinishPredecessor(root,surface,working08,capturedPrevious,capturedPreviousKey);
        const exactTableBase=tableEntries.some(q=>q.mesh===node&&observeCapturedTableFinishPredecessor(root,node,surface,q.receipt,capturedPrevious,capturedPreviousKey).ok===true);
        const previous=surface.onBeforeCompile, previousKey=surface.customProgramCacheKey();
        surface.customProgramCacheKey=()=>previousKey+'|palace-world-fields-v3';
        surface.onBeforeCompile=function(shader,renderer) {
          previous.call(this,shader,renderer);
          Object.assign(shader.uniforms,bounce.uniforms,{hallLampField:{value:volumes[0]},taskLampField:{value:volumes[1]},
            hallLampColour:warm,taskLampColour:neutral,benchLampField:{value:benchTexture},benchLampColour:benchColour,palaceLampLevel:level,palaceBenchLevel:benchLevel});
          shader.vertexShader='varying vec3 vPalaceLampPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
            vec4 lampPosition=vec4(transformed,1.0);
            #ifdef USE_BATCHING
              lampPosition=batchingMatrix*lampPosition;
            #endif
            #ifdef USE_INSTANCING
              lampPosition=instanceMatrix*lampPosition;
            #endif
            vPalaceLampPosition=(modelMatrix*lampPosition).xyz;`);
          shader.fragmentShader=fieldGLSL+'\n'+shader.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+lightGLSL);
        };
        const lampCompile=observedMaterialHook(surface,'onBeforeCompile'),lampKey=observedMaterialHook(surface,'customProgramCacheKey');
        probes.prepare(surface);
        // Existing rendering/prepare calls above are unchanged. This
        // instance-owned observation records only a known stock base plus
        // exact actual lamp and optional fragment-only probe chain.
        const finalCompile=observedMaterialHook(surface,'onBeforeCompile'),finalKey=observedMaterialHook(surface,'customProgramCacheKey');
        const probe=finalCompile!==lampCompile||finalKey!==lampKey;
        if(stockBase&&previous===capturedPrevious&&lampCompile&&lampKey&&finalCompile&&finalKey&&
          (!probe||probes.observeFragmentHook(surface,lampCompile,lampKey)))
          nominalVertexHooks.set(surface,Object.freeze({lampCompile,lampKey,finalCompile,finalKey,probe}));
        if(exactTableBase&&previous===capturedPrevious&&lampCompile&&lampKey&&finalCompile&&finalKey&&
           (!probe||probes.observeFragmentHook(surface,lampCompile,lampKey)))
          nominalTableHooks.set(surface,Object.freeze({root,entries:Object.freeze(tableEntries.slice()),previous:capturedPrevious,
            previousKey:capturedPreviousKey,lampCompile,lampKey,finalCompile,finalKey,probe}));
        if(exactWorking08Base&&previous===capturedPrevious&&lampCompile&&lampKey&&finalCompile&&finalKey&&
          (!probe||probes.observeFragmentHook(surface,lampCompile,lampKey)))
          nominalWorking08Hooks.set(surface,Object.freeze({root,receipt:working08,previous:capturedPrevious,previousKey:capturedPreviousKey,lampCompile,lampKey,finalCompile,finalKey,probe}));
        surface.needsUpdate=true;
      }
    });
  }
  function observeNominalVertexHook(surface){
    const refuse=reason=>Object.freeze({kind:'palace-lamp-nominal-vertex-hook',ok:false,reason,
      renderedVisibilityVerified:false,operationQualified:false,inputAuthority:false});
    try{
      const q=nominalVertexHooks.get(surface);
      if(observationDisposed||!q||Object.getPrototypeOf(surface)!==MeshStandardMaterial.prototype)
        return refuse('unrecognized-stock-material-owner');
      if(observedMaterialHook(surface,'onBeforeCompile')!==q.finalCompile||
         observedMaterialHook(surface,'customProgramCacheKey')!==q.finalKey||!hasStockMaterialRenderHook(surface)||
         q.probe&&!probes.observeFragmentHook(surface,q.lampCompile,q.lampKey))
        return refuse('current-hook-chain-changed');
      // This local prerequisite is intentionally limited to ordinary opaque
      // stock materials. Geometry/scene/render/input provenance is separate.
      const clip=ownData(surface,'clippingPlanes');
      if(ownData(surface,'visible')!==true||ownData(surface,'transparent')!==false||ownData(surface,'opacity')!==1||
         ownData(surface,'alphaMap')!==null||Object.hasOwn(surface,'alphaTest')||Object.hasOwn(MeshStandardMaterial.prototype,'alphaTest')||
         Object.getOwnPropertyDescriptor(Material.prototype,'alphaTest')?.get!==stockAlphaGetter||ownData(surface,'_alphaTest')!==0||
         ownData(surface,'alphaHash')!==false||ownData(surface,'displacementMap')!==null||ownData(surface,'wireframe')!==false||
         !(clip===null||Array.isArray(clip)&&clip.length===0)||ownData(surface,'depthTest')!==true||ownData(surface,'depthWrite')!==true)
        return refuse('unsupported-nominal-material');
      return Object.freeze({kind:'palace-lamp-nominal-vertex-hook',ok:true,reason:'exact-stock-lamp-hook-chain',
        stockBase:true,lampWorldPositionVaryingOnly:true,fragmentProbe:q.probe,
        renderedVisibilityVerified:false,operationQualified:false,inputAuthority:false});
    }catch{return refuse('material-hook-observation-unavailable');}
  }
  const capturedTableLampReceipts=new WeakMap();
  function observeTableNominalVertexHook(root,mesh,surface,predecessor=null){
    const refuse=reason=>Object.freeze({kind:'palace-table-finish-lamp-hook',ok:false,reason,renderedVisibilityVerified:false,operationQualified:false,inputAuthority:false});
    try{
      const q=nominalTableHooks.get(surface),entry=q?.entries.find(e=>e.mesh===mesh&&e.material===surface);
      if(observationDisposed||!q||q.root!==root||!entry)return refuse('unrecognized-table-finish-lamp-source');
      if(!hasStockMaterialRenderHook(surface))return refuse('current-table-hook-chain-changed');
      if(predecessor){
        const prior=capturedTableLampReceipts.get(predecessor.receipt);
        if(!prior||prior.q!==q||prior.root!==root||prior.mesh!==mesh||prior.surface!==surface||predecessor.compile!==q.finalCompile||predecessor.key!==q.finalKey||
           q.probe&&!probes.observeCapturedFragmentPredecessor(surface,q.lampCompile,q.lampKey,q.finalCompile,q.finalKey))return refuse('captured-table-lamp-predecessor-mismatch');
      }else if(observedMaterialHook(surface,'onBeforeCompile')!==q.finalCompile||observedMaterialHook(surface,'customProgramCacheKey')!==q.finalKey||
        q.probe&&!probes.observeFragmentHook(surface,q.lampCompile,q.lampKey))return refuse('current-table-hook-chain-changed');
      const finish=observeCapturedTableFinishPredecessor(root,mesh,surface,entry.receipt,q.previous,q.previousKey);
      if(!finish.ok||finish.predecessorOnly!==true)return refuse(finish.reason??'table-finish-source-unavailable');
      const result=Object.freeze({kind:'palace-table-finish-lamp-hook',ok:true,reason:predecessor?'exact-captured-table-lamp-predecessor':'exact-source-stock-finish-lamp-chain',
        stockBase:true,finishPositionVaryingOnly:true,lampWorldPositionVaryingOnly:true,fragmentReliefOnly:true,fragmentProbe:q.probe,
        authoredTableMesh:true,sourceMembershipOnly:true,...(predecessor?{predecessorOnly:true}:{}),renderedVisibilityVerified:false,operationQualified:false,inputAuthority:false});
      if(!predecessor)capturedTableLampReceipts.set(result,Object.freeze({q,root,mesh,surface}));return result;
    }catch{return refuse('table-lamp-hook-observation-unavailable');}
  }
  function observeWorking08NominalVertexHook(root,surface,id){
    const q=nominalWorking08Hooks.get(surface);
    if(observationDisposed||!q||q.root!==root||q.receipt.id!==id||!hasStockMaterialRenderHook(surface)||
      observedMaterialHook(surface,'onBeforeCompile')!==q.finalCompile||observedMaterialHook(surface,'customProgramCacheKey')!==q.finalKey||
      q.probe&&!probes.observeFragmentHook(surface,q.lampCompile,q.lampKey)||
      !observeCapturedWorking08FinishPredecessor(root,surface,q.receipt,q.previous,q.previousKey))return null;
    return Object.freeze({kind:'working-08-01-exact-finish-lamp-hook-chain',ok:true,id,profile:q.receipt.profile,
      stockBase:true,finishPositionVaryingOnly:q.receipt.profile!==null,lampWorldPositionVaryingOnly:true,
      fragmentProbe:q.probe,renderedVisibilityVerified:false,operationQualified:false,inputAuthority:false});
  }
  prepare(group);
  scene.add(group);
  let pendingSources=[],lastCapture=-Infinity;
  let skyLevel = 1, cloudLevel = 0;
  function setDaylight(day, cloud = 0) {
    skyLevel = day;
    cloudLevel = cloud;
    bounce.setDaylight(day, cloud);
    probes.setLighting(day, cloud, level.value);
  }
  function setLevel(value) {
    level.value=Math.min(1,Math.max(0,value));
    probes.setLighting(skyLevel, cloudLevel, level.value);
    material.glass.emissiveIntensity=level.value*3.1;
    for (const surface of serviceDiffusers) surface.emissiveIntensity=level.value*2.4;
  }
  function setBenchLevel(value){benchLevel.value=Math.min(1,Math.max(0,value));}
  function setBenchSources(sources){pendingSources=sources??[];}
  function update(_eye,now=performance.now()){
    // A stationary room does no CPU field work or texture upload. During
    // manipulation, throttle uploads; subsequent changes remain queued.
    if(now-lastCapture<90)return false;
    lastCapture=now;
    const dirty=bench.update(pendingSources);
    if(dirty){benchTexture.needsUpdate=true;return true;}
    return false;
  }
  function diagnostics(){return {hallSources:sources.length,benchSources:bench.sourceCount,nativeArtificialLights:0,level:level.value,benchLevel:benchLevel.value,benchTextureVersion:benchTexture.version};}
  function dispose() {
    observationDisposed=true;
    group.removeFromParent();
    group.traverse(node=>{if (node.isInstancedMesh) node.dispose();});
    for (const geo of geometries) geo.dispose();
    for (const finish of Object.values(material)) finish.dispose();
    for (const volume of volumes) volume.dispose();
    benchTexture.dispose();
    bounce.dispose();
    probes.dispose();
  }
  const result={prepare,observeNominalVertexHook,setLevel,setBenchLevel,setBenchSources,update,diagnostics,dispose,
    setDaylight,probeUniforms:probes.uniforms,setLocalReflections:probes.setEnabled};
  lampSceneOwners.set(result,current=>{
    try{
      if(observationDisposed||current!==scene||ownData(group,'parent')!==scene)return false;
      const children=ownData(scene,'children'),n=ownData(children??{},'length');
      if(!Array.isArray(children)||Object.getPrototypeOf(children)!==Array.prototype||!Number.isSafeInteger(n)||n<0||Reflect.ownKeys(children).length!==n+1)return false;
      const found=new Set();for(let i=0;i<n;i++){const child=ownData(children,String(i));if(!child||found.has(child)||ownData(child,'parent')!==scene)return false;found.add(child);}
      return found.has(group);
    }catch{return false;}
  });lampObservationOwners.set(result,observeNominalVertexHook);working08LampOwners.set(result,observeWorking08NominalVertexHook);tableLampObservationOwners.set(result,observeTableNominalVertexHook);tableLampPredecessorOwners.set(result,(root,mesh,surface,receipt,compile,key)=>observeTableNominalVertexHook(root,mesh,surface,{receipt,compile,key}));
  lampRootOwners.set(result,currentScene=>!observationDisposed&&currentScene===scene&&sourceSceneRoot(scene,group)?
    Object.freeze({object:group,source:'palace-lamp-source',visible:sourceOwnVisible(group),sourceOwnershipOnly:true}):null);return result;
}
