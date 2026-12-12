import { DataTexture, LinearFilter, LinearMipmapLinearFilter, ShaderChunk, Uint8BufferAttribute } from 'three';

// A local frame follows each blade from insertion to tip, even on curved,
// torn and asymmetric leaves. The zero row is reserved for bark, stalks and
// flowers so these surfaces can remain in the same opaque, indexed batch.
export class LeafCoordinates {
  bytes = [];
  push(across, along) {
    if (along === undefined) {
      this.bytes.push(0, 0);
      return;
    }
    this.bytes.push(Math.round(127.5 * (1 + Math.max(-1, Math.min(1, across)))),
      1 + Math.round(254 * Math.max(0, Math.min(1, along))));
  }
  attach(geometry) {
    geometry.setAttribute('uv', new Uint8BufferAttribute(this.bytes, 2, true));
    geometry.userData.leafCoordinates = true;
  }
}

// One linear lookup shared across all species. R is relative pigment density,
// G roughness, B thin-sheet transmission, A pale vein pigment. Mips integrate
// the fine relief at distance so the vein network doesn't shimmer in stereo.
function cuticle() {
  const width = 128, height = 256, data = new Uint8Array(width * height * 4);
  const byte = value => Math.round(255 * Math.max(0, Math.min(1, value)));
  let seed = 0x3d905e;
  const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - .5;
  const ridge = x => Math.max(0, 1 - Math.abs(x));
  for (let y = 0; y < height; y++) {
    const t = y / (height - 1);
    for (let x = 0; x < width; x++) {
      const u = x / (width - 1) * 2 - 1, w = Math.abs(u);
      const rib = ridge(u / (.038 - .022 * t));
      // Alternating secondaries curve toward the apex. Finer cross-veins
      // branch between them, with a slight phase shift on opposite sides.
      const line = (t - .24 * w + .10 * w*w) * 13 + .23 * Math.sin(t * 15 + u) + .16 * Math.sign(u);
      const arc = line - Math.round(line);
      const branch = ridge(arc * 11) * (1 - .8 * w);
      const fine = Math.sin(39 * w + 8 * Math.abs(arc) + 1.2 * Math.sin(line * 4));
      const mottling = Math.sin(21 * t + 11 * u) * Math.sin(17 * u - 9 * t) + noise();
      const vein = Math.min(1, rib + .58 * branch);
      const i = 4 * (y * width + x);
      data[i] = byte((.77 + .19 * t - .09 * w*w + .05 * fine + .065 * mottling + .42 * vein) / 1.5);
      data[i+1] = byte(.51 + .11 * w + .15 * vein + .065 * mottling);
      data[i+2] = byte((.19 + .15 * t + .06 * w) * (1 - .74 * vein) + .035 * mottling);
      data[i+3] = byte(vein);
    }
  }
  const map = new DataTexture(data, width, height);
  map.name = 'Botany | cuticle, roughness, transmission and veins';
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const treated = new WeakSet();

// Backlighting uses the actual incident light after shadow attenuation. It
// affects diffuse light only, leaving specular reflection on the facing side.
// Imported mixed batches have no per-leaf coordinates. A green pigment mask
// excludes their litter and woody stems without an extra vertex stream.
export function applyLeafTransmission(material, map = null, palm = false) {
  if (treated.has(material)) return;
  treated.add(material);
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  if (map) material.map = map;
  material.customProgramCacheKey = () => key + '|cuticle-' + (palm ? 'palm' : map ? 'packed' : 'pigment');
  material.onBeforeCompile = function(shader, renderer) {
    previous.call(this, shader, renderer);
    if (map) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        vec4 blade = texture2D(map, vMapUv);
        float lamina = step(.002, vMapUv.y);
        diffuseColor.rgb *= mix(vec3(1.), blade.r * 1.5 *
          (vec3(.97, 1., .96) + blade.a * vec3(.32, .10, .025)), lamina);
      `).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, blade.g, lamina);
      `);
    }
    // Palms already have species-specific scattering and opposite sky light.
    if (palm) return;
    // The large instanced drifts retain inexpensive Lambert materials. A
    // broad highlight models their waxy upper cuticle in the same draw.
    const wax = map && material.isMeshLambertMaterial;
    const chunk = material.isMeshLambertMaterial ? 'lights_lambert_pars_fragment' : 'lights_physical_pars_fragment';
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nfloat leafTransmission, waxiness;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${wax ? 'waxiness = lamina * (1. - blade.g);' : ''}
        leafTransmission = ${map ? 'lamina * blade.b' :
          '.29 * smoothstep(.005, .050, diffuseColor.g - max(diffuseColor.r, diffuseColor.b))'};
      `)
      .replace(`#include <${chunk}>`, ShaderChunk[chunk].replace(
        'vec3 irradiance = dotNL * directLight.color;', `
        vec3 irradiance = dotNL * directLight.color;
        float backLight = saturate(-dot(geometryNormal, directLight.direction));
        reflectedLight.directDiffuse += leafTransmission * backLight *
          vec3(.96, 1., .52) * directLight.color * BRDF_Lambert(material.diffuseColor);
        ${wax ? `
          float highlight = saturate(dot(reflect(-directLight.direction, geometryNormal), geometryViewDir));
          highlight *= highlight;
          highlight *= highlight;
          highlight *= highlight;
          reflectedLight.directDiffuse += irradiance * (.043 * waxiness * highlight * highlight);
        ` : ''}
      `));
  };
  material.needsUpdate = true;
}

export function finishExteriorFoliage(root, forest) {
  if (forest) finishForestTimber(forest);
  let map;
  root.traverse(mesh => {
    if (!mesh.geometry?.userData.leafCoordinates || treated.has(mesh.material)) return;
    map ??= cuticle();
    applyLeafTransmission(mesh.material, map, !!mesh.geometry.attributes.palmScatter);
  });
  forest?.traverse(mesh => {
    const mat = mesh.material;
    if (!mat?.isMeshStandardMaterial || treated.has(mat)) return;
    if (mat.name !== 'Leaf-cuticle and vein network' && mat.name !== 'Authored botanical pigments and ground litter') return;
    applyLeafTransmission(mat);
  });
}

// Reuse the surveyed fig's colour and normal plates on the large, otherwise
// untextured secondary trunks. Project in world metres across the two vertical
// planes, blending between them around the bole. No new image or draw call.
export function finishForestTimber(forest) {
  const timber = new Set();
  let bark;
  forest.traverse(mesh => {
    const m = mesh.material;
    if (m?.name === 'Weathered banyan cortex and fluted bark') bark = m;
    if (m?.isMeshStandardMaterial && m.name === 'Forest timber, lianas and moss') timber.add(m);
  });
  if (!bark?.map || !bark.normalMap) return;
  for (const mat of timber) {
    if (treated.has(mat) || mat.map) continue;
    treated.add(mat);
    const previous = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + '|forest-bole';
    mat.onBeforeCompile = function(shader, renderer) {
      previous.call(this, shader, renderer);
      shader.uniforms.barkColour = {value:bark.map};
      shader.uniforms.barkNormal = {value:bark.normalMap};
      shader.vertexShader = 'varying vec3 vTimber;\n' + shader.vertexShader.replace(
        '#include <project_vertex>', `#include <project_vertex>
          vTimber = (modelMatrix * vec4(transformed,1.)).xyz;`);
      shader.fragmentShader = 'varying vec3 vTimber;\nuniform sampler2D barkColour, barkNormal;\n' +
        shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec3 nWorld = inverseTransformDirection(normal,viewMatrix);
          float axis = smoothstep(.25,.75,abs(nWorld.x));
          vec2 a = vTimber.xy * vec2(.78,-.49);
          vec2 b = vTimber.zy * vec2(.78,-.49) + .25;
          vec3 cortex = mix(texture2D(barkColour,a).rgb,texture2D(barkColour,b).rgb,axis);
          vec2 slope = mix(texture2D(barkNormal,a).rg,texture2D(barkNormal,b).rg,axis) * 2. - 1.;
          vec3 relief = vec3(slope.x*(1.-axis),slope.y,slope.x*axis);
          normal = normalize(normal + mat3(viewMatrix) * relief * .46);
          diffuseColor.rgb *= vec3(.24,.28,.28) + cortex * vec3(.86,1.01,1.16);
        `);
    };
    mat.needsUpdate = true;
  }
}
