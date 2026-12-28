import {
  DataArrayTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, Vector2, Material,
} from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

// Bake order is four wings by day followed by the same four under the
// pendant lights. Keep filtering local to each panorama at every mip level.
const dayPeak = 2, nightPeak = 2.5;
export function decodePalaceProbes(buffer) {
  const { data, width, height } = new HDRLoader().setDataType(FloatType).parse(buffer);
  if (width !== 256 || height !== 1024) throw new Error('Invalid Palace reflection atlas');
  const texels = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; ++i) {
    const peak = i < data.length / 2 ? dayPeak : nightPeak;
    texels[i] = i % 4 === 3 ? 255 : data[i] * (255 / peak);
  }
  const texture = new DataArrayTexture(new Uint8Array(texels.buffer), width, height / 8, 8);
  texture.name = 'Laboratory | local reflections';
  texture.wrapS = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function probeUniforms() {
  return {
    palaceProbeMap: {value:null},
    palaceProbeLevel: {value:0},
    palaceProbeEnergy: {value:new Vector2(1,0)},
  };
}

// A single sampler shared by inward-facing glass and polished surfaces.
// A level ray from the glazing can travel the full diameter of the drum.
// Ray/cylinder intersection avoids the slipping corners of a box projection.
export const probeGLSL = `
  uniform highp sampler2DArray palaceProbeMap;
  uniform float palaceProbeLevel;
  uniform vec2 palaceProbeEnergy;

  vec3 palaceProbeHit(vec3 p, vec3 r) {
    float a = max(.00001, dot(r.xz,r.xz));
    float b = dot(p.xz,r.xz);
    float c = min(dot(p.xz,p.xz) - 15.65 * 15.65, -.01);
    float wall = (sqrt(b*b-a*c)-b)/a;
    float cap = (r.y > 0.0 ? 19.0-p.y : p.y) / max(.00001,abs(r.y));
    return p + r * min(wall,max(0.,cap));
  }

  vec3 palaceProbeWing(vec2 wing, vec3 hit, float mip) {
    float layer = wing.x + 2.0 * wing.y;
    vec2 origin = (2.0 * wing - 1.0) * (layer == 1.0 ? 6.75 : 8.5);
    vec3 dir = hit - vec3(origin.x,1.65,origin.y);
    vec2 uv = equirectUv(dir / max(.0001,length(dir)));
    uv.y = 1.0 - uv.y;
    vec3 light = vec3(0.);
    if (palaceProbeEnergy.x > .001)
      light += textureLod(palaceProbeMap,vec3(uv,layer),mip).rgb * palaceProbeEnergy.x;
    if (palaceProbeEnergy.y > .001)
      light += textureLod(palaceProbeMap,vec3(uv,layer+4.),mip).rgb * palaceProbeEnergy.y;
    return light;
  }

  vec3 palaceLocalReflection(vec3 p, vec3 ray, float mip, float weight, vec3 fallback) {
    if (palaceProbeLevel <= .001 || weight <= .001) return fallback;
    vec2 edge = abs(p.xz);
    float radius2 = dot(p.xz,p.xz);
    float amount = palaceProbeLevel * weight * smoothstep(4.,16.,radius2)
                 * (1. - smoothstep(248.,272.,radius2))
                 * (1. - smoothstep(4.0,8.4,p.y));
    if (amount <= .001) return fallback;
    vec2 wing = step(vec2(0.),p.xz);
    vec3 hit = palaceProbeHit(p,ray);
    vec3 local = palaceProbeWing(wing,hit,mip);
    // Cross only the nearer axis. The centre of the hall already fades to
    // the global map, so even at the crossing two probes suffice.
    if (min(edge.x,edge.y) < 1.4) {
      vec2 nextWing = edge.x < edge.y ? vec2(1.0-wing.x,wing.y) : vec2(wing.x,1.0-wing.y);
      float seam = .5 * (1. - smoothstep(0.,1.4,min(edge.x,edge.y)));
      local = mix(local,palaceProbeWing(nextWing,hit,mip),seam);
    }
    return mix(fallback,local,amount);
  }
`;

const reflectionGLSL = `
#if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
  if (palaceProbeLevel > .001) {
    float weight = 1.0 - smoothstep(0.48, 0.76, material.roughness);
    vec3 ray = reflect(-geometryViewDir, geometryNormal);
    ray = inverseTransformDirection(mix(ray,geometryNormal,pow4(material.roughness)),viewMatrix);
    float mip = log2(1.0 + 44.0 * pow2(material.roughness));
    radiance = palaceLocalReflection(vPalaceLampPosition,ray,mip,weight,radiance);
  }
#endif
`;

// Read-only identity observations; never execute an accessor or a
// caller-supplied hook to determine its semantics. Exact ambient Three
// Material stock methods are captured from this actual imported namespace.
const stockCompile=Material.prototype.onBeforeCompile,stockKey=Material.prototype.customProgramCacheKey,
  stockRender=Material.prototype.onBeforeRender;
export function observedMaterialHook(surface,key){
  for(let o=surface;o;o=Object.getPrototypeOf(o)){
    const d=Object.getOwnPropertyDescriptor(o,key);
    if(d)return Object.hasOwn(d,'value')&&typeof d.value==='function'?d.value:null;
  }return null;
}
export function hasStockMaterialHookChain(surface){
  return observedMaterialHook(surface,'onBeforeCompile')===stockCompile&&
    observedMaterialHook(surface,'customProgramCacheKey')===stockKey&&observedMaterialHook(surface,'onBeforeRender')===stockRender;
}
export function hasStockMaterialRenderHook(surface){return observedMaterialHook(surface,'onBeforeRender')===stockRender;}

export function createPalaceProbes() {
  const uniforms = probeUniforms();
  const {palaceProbeMap:map, palaceProbeLevel:level, palaceProbeEnergy:energy} = uniforms;
  // Apply radiometric weights here, once. The hall fallback already contains
  // scene.environmentIntensity. Multiplying the night bake by that daylight
  // factor would dim the reflected lamps a second time.
  function setLighting(day, cloud, lamps) {
    const sun = Math.max(0,Math.min(1,day));
    const cover = Math.max(0,Math.min(1,cloud));
    const artificial = Math.max(0,Math.min(1,lamps));
    energy.value.set(dayPeak * (.075 + .64 * sun) * (1. - .42 * cover),
      nightPeak * artificial * (.76 - .28 * sun));
  }
  setLighting(1,0,0);
  const abort = new AbortController(),fragmentHooks=new WeakMap();
  let enabled = false, requested = false;
  async function load() {
    try {
      const url = new URL('../../assets/palace-probes.hdr', import.meta.url);
      const response = await fetch(url, { signal: abort.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const bytes = await response.arrayBuffer();
      if (abort.signal.aborted) return;
      map.value = decodePalaceProbes(bytes);
      if (enabled) level.value = .83;
    } catch (error) {
      if (!abort.signal.aborted) console.warn('Using the hall reflection map', error);
    }
  }
  function setEnabled(value) {
    if (enabled === value || abort.signal.aborted) return;
    enabled = value;
    level.value = enabled && map.value ? .83 : 0;
    if (enabled && !requested && typeof window !== 'undefined') {
      requested = true;
      void load();
    }
  }
  function prepare(surface) {
    // Reserve space for shadow, lamp, GI, finish and IBL samplers. Complex
    // physical materials and authored environment maps keep their original IBL.
    if (surface.transparent || surface.isMeshPhysicalMaterial || surface.envMap ||
        surface.roughness >= .76 || surface.metalness < .1 ||
        Object.values(surface).filter(value => value?.isTexture).length > 5) return;
    const beforeCompile=observedMaterialHook(surface,'onBeforeCompile'),beforeKey=observedMaterialHook(surface,'customProgramCacheKey');
    const previous = surface.onBeforeCompile, key = surface.customProgramCacheKey();
    surface.customProgramCacheKey = () => key + '|palace-probes-v2';
    surface.onBeforeCompile = function(shader, renderer) {
      previous.call(this, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + probeGLSL)
        .replace('#include <lights_fragment_maps>',
        '#include <lights_fragment_maps>\n' + reflectionGLSL);
    };
    if(beforeCompile&&beforeKey&&beforeCompile===previous){
      const afterCompile=observedMaterialHook(surface,'onBeforeCompile'),afterKey=observedMaterialHook(surface,'customProgramCacheKey');
      if(afterCompile&&afterKey)fragmentHooks.set(surface,Object.freeze({beforeCompile,beforeKey,afterCompile,afterKey}));
    }
  }
  // This instance can attest only its actual fragment-only wrapper and
  // exact incoming callback identities, never the semantics of those
  // previous callbacks. The lamp owner separately verifies its stock base.
  function observeFragmentHook(surface,beforeCompile,beforeKey){
    const q=fragmentHooks.get(surface);
    return !abort.signal.aborted&&!!q&&q.beforeCompile===beforeCompile&&q.beforeKey===beforeKey&&
      observedMaterialHook(surface,'onBeforeCompile')===q.afterCompile&&
      observedMaterialHook(surface,'customProgramCacheKey')===q.afterKey&&hasStockMaterialRenderHook(surface);
  }
  // Previous actual fragment-only wrapper identity; never claims current
  // hook authority. A specific later source owner must prove its own chain.
  function observeCapturedFragmentPredecessor(surface,beforeCompile,beforeKey,afterCompile,afterKey){
    const q=fragmentHooks.get(surface);
    return !abort.signal.aborted&&!!q&&q.beforeCompile===beforeCompile&&q.beforeKey===beforeKey&&q.afterCompile===afterCompile&&q.afterKey===afterKey&&hasStockMaterialRenderHook(surface);
  }
  function dispose() {
    abort.abort();
    level.value = 0;
    map.value?.dispose();
    map.value = null;
  }
  return { prepare, observeFragmentHook, observeCapturedFragmentPredecessor, setEnabled, setLighting, uniforms, dispose };
}
