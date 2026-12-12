import {
  DataArrayTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping,
} from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

// Four Cycles panoramas in one array. Filtering stays within a single layer,
// including at the seam and at the coarsest mip. WebGL2 guarantees mipmap
// generation for RGBA8. The bake's peak radiance is below 2.0 in linear RGB.
export function decodePalaceProbes(buffer) {
  const { data, width, height } = new HDRLoader().setDataType(FloatType).parse(buffer);
  if (width !== 256 || height !== 512) throw new Error('Invalid Palace reflection atlas');
  const texels = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; ++i) texels[i] = i % 4 === 3 ? 255 : data[i] * 127.5;
  const texture = new DataArrayTexture(new Uint8Array(texels.buffer), width, height / 4, 4);
  texture.name = 'Laboratory | local reflections';
  texture.wrapS = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// Reuse the lamps' world position and the standard material's IBL intensity.
// The common hall HDR takes over at the borders of the four probe regions
// and above the lower lab. Only one local sample is needed at any point.
const reflectionGLSL = `
#if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
  if (palaceProbeLevel > 0.0) {
    vec3 p = vPalaceLampPosition;
    float weight = smoothstep(0.0, 2.5, min(abs(p.x), abs(p.z)))
                 * (1.0 - smoothstep(3.5, 7.5, p.y))
                 * (1.0 - smoothstep(0.48, 0.76, material.roughness));
    if (weight > 0.001) {
      vec2 wing = step(vec2(0.0), p.xz);
      float layer = wing.x + 2.0 * wing.y;
      vec2 origin = (2.0 * wing - 1.0) * (layer == 1.0 ? 6.75 : 8.5);
      vec3 ray = reflect(-geometryViewDir, geometryNormal);
      ray = inverseTransformDirection(mix(ray, geometryNormal, pow4(material.roughness)), viewMatrix);
      // Box-project into the hall envelope so reflected windows stay anchored
      // as a polished tool moves. Fade back to the hall at quadrant crossings.
      vec3 side = step(vec3(0.0), ray);
      vec3 limit = mix(vec3(-15.2, 0.0, -15.2), vec3(15.2, 14.0, 15.2), side);
      vec3 travel = abs(limit - p) / max(abs(ray), vec3(0.0001));
      vec3 hit = p + min(travel.x, min(travel.y, travel.z)) * ray;
      vec2 uv = equirectUv(normalize(hit - vec3(origin.x, 1.65, origin.y)));
      uv.y = 1.0 - uv.y;
      float mip = log2(1.0 + 52.0 * pow2(material.roughness));
      vec3 local = textureLod(palaceProbeMap, vec3(uv, layer), mip).rgb * 2.0;
      radiance = mix(radiance, local * envMapIntensity, palaceProbeLevel * weight);
    }
  }
#endif
`;

export function createPalaceProbes() {
  const map = { value: null }, level = { value: 0 };
  const abort = new AbortController();
  let enabled = false, requested = false;
  async function load() {
    try {
      const url = new URL('../../assets/palace-probes.hdr', import.meta.url);
      const response = await fetch(url, { signal: abort.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const bytes = await response.arrayBuffer();
      if (abort.signal.aborted) return;
      map.value = decodePalaceProbes(bytes);
      if (enabled) level.value = .72;
    } catch (error) {
      if (!abort.signal.aborted) console.warn('Using the hall reflection map', error);
    }
  }
  function setEnabled(value) {
    if (enabled === value || abort.signal.aborted) return;
    enabled = value;
    level.value = enabled && map.value ? .72 : 0;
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
    const previous = surface.onBeforeCompile, key = surface.customProgramCacheKey();
    surface.customProgramCacheKey = () => key + '|palace-probes-v1';
    surface.onBeforeCompile = function(shader, renderer) {
      previous.call(this, shader, renderer);
      shader.uniforms.palaceProbeMap = map;
      shader.uniforms.palaceProbeLevel = level;
      shader.fragmentShader = `
        uniform highp sampler2DArray palaceProbeMap;
        uniform float palaceProbeLevel;
      ` + shader.fragmentShader.replace('#include <lights_fragment_maps>',
        '#include <lights_fragment_maps>\n' + reflectionGLSL);
    };
  }
  function dispose() {
    abort.abort();
    level.value = 0;
    map.value?.dispose();
    map.value = null;
  }
  return { prepare, setEnabled, dispose };
}
