import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, Vector4, MeshStandardMaterial
} from 'three';
import {observedMaterialHook,hasStockMaterialHookChain,hasStockMaterialRenderHook} from './palace-probes.js';

// One packed, linear sample per surface. RG encodes the two slopes of a
// periodic height field, B the finish variation and A the pigment / pores.
// Keep both 256² tiles shared by the room, the editor and every instrument.
function makeTile(brushed) {
  const size = 256, n = size * size;
  const heights = new Float32Array(n), data = new Uint8ClampedArray(n * 4);
  let seed = 0x58dd710;
  const noise = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - .5);
  for (let y = 0; y < size; y++) {
    const stripe = noise(), offset = noise() * 6.2831853;
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const fine = noise(), pore = !brushed && noise() < -.481 ? .45 : 0;
      // The brushed finish follows a pass of the wheel. Break up long
      // grooves so that they do not form perfectly parallel ruled lines.
      const grain = brushed ? .65 * stripe + .19 * Math.sin(x * 6.2831853 / size + offset) + .24 * fine
        : .76 * fine + .28 * noise() - pore;
      heights[i] = grain;
      data[4 * i + 2] = 128 - 142 * grain + 48 * noise();
      data[4 * i + 3] = 148 + 135 * grain + 50 * noise() - 90 * pore;
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      data[4 * i] = 128 + 152 * (heights[y * size + (x + 255) % size] - heights[y * size + (x + 1) % size]);
      data[4 * i + 1] = 128 + 152 * (heights[(i + n - size) % n] - heights[(i + size) % n]);
    }
  }
  const map = new DataTexture(new Uint8Array(data.buffer), size, size);
  map.name = brushed ? 'Palace | satin grain' : 'Palace | cast grain';
  map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.anisotropy = 4;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// Repeats per metre along/across the grain, slope strength, roughness range.
const profiles = {
  steel:  new Vector4(1.25, 4, .090, .36),
  brass:  new Vector4(2.80, 6, .056, .29),
  iron:   new Vector4(2.25, 2.25, .130, .37),
  enamel: new Vector4(3.50, 3.50, .045, .23),
  resin:  new Vector4(.65, .65, .056, .29),
};

// Use the lengths of the basis vectors, not raw vertex coordinates: the
// exported bays store quantized positions and the furniture uses scaled unit
// boxes. Keep texture coordinates attached to moving parts as they rotate.
const vertex = `
  mat4 finishTransform = modelMatrix;
  #ifdef USE_INSTANCING
    finishTransform = finishTransform * instanceMatrix;
  #endif
  #ifdef USE_BATCHING
    finishTransform = finishTransform * batchingMatrix;
  #endif
  vFinishPosition = transformed * vec3(length(finishTransform[0].xyz),
    length(finishTransform[1].xyz), length(finishTransform[2].xyz));`;

const grain = `
  // The castings have no UVs. Project from the dominant face axis so
  // vertical window frames and the return lips of tops keep their grain.
  vec3 finishAxis = abs(cross(dFdx(vFinishPosition), dFdy(vFinishPosition)));
  vec2 finishUV = finishAxis.y > max(finishAxis.x, finishAxis.z) ? vFinishPosition.xz :
    (finishAxis.x > finishAxis.z ? vFinishPosition.zy : vFinishPosition.xy);
  vec4 finishSample = texture2D(palaceFinish, finishUV * finishProfile.xy);
  float finishWeight = 1.0;
  float finishVariation = finishSample.b - 0.5;
  float finishCavity = max(0.0, 0.33 - finishSample.a);`;

// The GLB has a single vertex-coloured solid batch including walls, raised
// edging and the cool grey microfabrication floor. Keep the coating on the
// actual slab only. The larger scale varies its buffing over walking distance.
const resin = `
  finishWeight = float(abs(vFinishPosition.y) < 0.005 && finishAxis.y > max(finishAxis.x, finishAxis.z));
  #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
    finishWeight *= step(0.32, vColor.g);
  #endif
  vec4 finishBuff = texture2D(palaceFinish, finishUV * 0.026);
  finishVariation += (finishBuff.b - 0.5) * 0.62;
  vec2 finishWidth = max(fwidth(finishUV), vec2(0.0001));
  vec2 finishEdge = abs(fract(finishUV / 1.2 + 0.5) - 0.5) * 1.2;
  vec2 finishJoint = (1.0 - smoothstep(vec2(0.0), finishWidth + 0.001, finishEdge))
    * min(vec2(1.0), 0.003 / finishWidth);
  finishCavity += 0.36 * max(finishJoint.x, finishJoint.y);
  diffuseColor.rgb *= 1.0 + (finishBuff.a - 0.58) * 0.19 * finishWeight;`;

// Recover the surface gradient in camera space from the two local slopes.
// This also works on flat-shaded meshes with no tangent buffer.
const relief = `
  vec3 finishX = cross(dFdy(-vViewPosition), normal);
  vec3 finishY = cross(normal, dFdx(-vViewPosition));
  vec2 finishSlope = (finishSample.rg - vec2(128.0 / 255.0)) * finishProfile.z * finishWeight;
  float finishDet = dot(dFdx(-vViewPosition), finishX);
  vec3 finishGradient = finishX * dot(finishSlope, dFdx(finishUV))
                      + finishY * dot(finishSlope, dFdy(finishUV));
  normal = normalize(normal + finishGradient * sign(finishDet) / max(abs(finishDet), 1e-12));`;

// Exact source-created owner and known authored finish wrapper identities.
// This is a local nominal shader prerequisite, not mesh/scene/render authority.
const nominalFinishOwners=new WeakMap();
const ownData=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
const refuseFinish=reason=>Object.freeze({kind:'palace-finish-nominal-hook',ok:false,reason,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false});
export function observeOwnedNominalFinishHook(owner,material){
 const source=nominalFinishOwners.get(owner);return source?source.observe(material):refuseFinish('unrecognized-finish-owner');
}
// A previously branded actual source receipt plus exact captured predecessor
// functions can attest that predecessor only. This is NOT a current material
// hook success or arbitrary callback approval.
export function observeCapturedNominalFinishPredecessor(owner,material,receipt,compile,key){
 const source=nominalFinishOwners.get(owner);return source?source.captured(material,receipt,compile,key):refuseFinish('unrecognized-finish-owner');
}
let shared;
export function createPalaceFinishes() {
  const pool = shared ??= {users:0, cast:makeTile(false), satin:makeTile(true)};
  pool.users++;
  const treated = new WeakSet(),nominalHooks=new WeakMap(),capturedReceipts=new WeakMap();
  let closed = false;
  function apply(material, kind) {
    if (closed || !material?.isMeshStandardMaterial || treated.has(material) || !profiles[kind]) return;
    treated.add(material);
    const texture = kind === 'steel' || kind === 'brass' ? pool.satin : pool.cast;
    const floor = kind === 'resin';
    const stockBase=hasStockMaterialHookChain(material),capturedCompile=observedMaterialHook(material,'onBeforeCompile');
    const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + (floor ? '|palace-resin' : '|palace-metal');
    material.onBeforeCompile = function(shader, renderer) {
      compile.call(this, shader, renderer);
      shader.uniforms.palaceFinish = {value:texture};
      shader.uniforms.finishProfile = {value:profiles[kind]};
      shader.vertexShader = 'varying vec3 vFinishPosition;\n' + shader.vertexShader
        .replace('#include <project_vertex>', '#include <project_vertex>\n' + (floor
          ? 'vFinishPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;' : vertex));
      shader.fragmentShader = `
        uniform sampler2D palaceFinish;
        uniform vec4 finishProfile;
        varying vec3 vFinishPosition;
      ` + shader.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          ${grain}
          ${floor ? resin : ''}
          diffuseColor.rgb *= 1.0 + ((finishSample.a - 0.58) * 0.34 - finishCavity * 0.56) * finishWeight;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor + finishWeight * (
            ${floor ? '0.34 - roughnessFactor +' : ''} finishProfile.w * finishVariation + finishCavity * 0.35), 0.055, 1.0);`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
          metalnessFactor *= 1.0 - finishWeight * ${floor ? '1.0' : 'finishCavity'};`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + relief)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
          reflectedLight.indirectDiffuse *= 1.0 - finishWeight * finishCavity * 0.48;`);
    };
    const finishCompile=observedMaterialHook(material,'onBeforeCompile'),finishKey=observedMaterialHook(material,'customProgramCacheKey');
    if(stockBase&&capturedCompile===compile&&finishCompile&&finishKey&&Object.getPrototypeOf(material)===MeshStandardMaterial.prototype)
      nominalHooks.set(material,Object.freeze({kind,finishCompile,finishKey}));
    material.needsUpdate = true;
  }
  function observe(material,previous=null){
    try{
      const q=nominalHooks.get(material);
      if(closed||!q||Object.getPrototypeOf(material)!==MeshStandardMaterial.prototype)return refuseFinish('unrecognized-stock-finish-material');
      if(!hasStockMaterialRenderHook(material)||ownData(material,'displacementMap')!==null||ownData(material,'visible')!==true||
         ownData(material,'transparent')!==false||ownData(material,'opacity')!==1||ownData(material,'wireframe')!==false||
         ownData(material,'alphaMap')!==null||ownData(material,'_alphaTest')!==0||Object.hasOwn(material,'alphaTest')||ownData(material,'alphaHash')!==false||
         ownData(material,'depthTest')!==true||ownData(material,'depthWrite')!==true)return refuseFinish('unsupported-nominal-finish-material');
      const clip=ownData(material,'clippingPlanes');if(!(clip===null||Array.isArray(clip)&&clip.length===0))return refuseFinish('unsupported-nominal-finish-material');
      if(previous!==null){
        const r=capturedReceipts.get(previous.receipt);
        if(!r||r.material!==material||r.q!==q||previous.compile!==q.finishCompile||previous.key!==q.finishKey)
          return refuseFinish('captured-finish-predecessor-mismatch');
      }else if(observedMaterialHook(material,'onBeforeCompile')!==q.finishCompile||observedMaterialHook(material,'customProgramCacheKey')!==q.finishKey)
        return refuseFinish('current-finish-hook-changed');
      const result=Object.freeze({kind:'palace-finish-nominal-hook',ok:true,reason:previous===null?'exact-current-stock-finish-hook':'exact-captured-stock-finish-predecessor',
        profile:q.kind,stockBase:true,finishPositionVaryingOnly:true,fragmentReliefOnly:true,predecessorOnly:previous!==null,
        renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false});
      if(previous===null)capturedReceipts.set(result,Object.freeze({material,q}));
      return result;
    }catch{return refuseFinish('finish-hook-observation-unavailable');}
  }
  function dispose() {
    if (closed) return;
    closed = true;
    if (--pool.users === 0) {
      pool.cast.dispose();
      pool.satin.dispose();
      shared = null;
    }
  }
  const owner={apply, grain:pool.satin, dispose};nominalFinishOwners.set(owner,Object.freeze({observe,captured:(material,receipt,compile,key)=>observe(material,{receipt,compile,key})}));return owner;
}
