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
// G roughness, B thin-sheet transmission, A raised veins. Mips integrate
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
      const rib = ridge(u / (.047 - .029 * t));
      // Alternating secondaries curve toward the apex. Finer cross-veins
      // branch between them, with a slight phase shift on opposite sides.
      const line = (t - .24 * w + .10 * w*w) * 13 + .23 * Math.sin(t * 15 + u) + .16 * Math.sign(u);
      const arc = line - Math.round(line);
      const branch = ridge(arc * 9) * (1 - .68 * w);
      const fine = Math.sin(44 * w + 9 * Math.abs(arc) + 1.2 * Math.sin(line * 4));
      const mottling = Math.sin(21 * t + 11 * u) * Math.sin(17 * u - 9 * t) + noise();
      // Panels bulge slightly between veins. The thicker midrib is rougher
      // and passes less light than the more translucent tissue at the edge.
      const panel = Math.sin(Math.PI * arc) ** 2;
      const vein = Math.min(1, rib + .67 * branch + .1 * ridge((fine - .94) * 6));
      const pigment = .63 + .36 * t + .11 * panel - .12 * w*w + .04 * fine + .088 * mottling;
      const i = 4 * (y * width + x);
      data[i] = byte((pigment + .52 * vein) / 1.5);
      data[i+1] = byte(.48 + .12 * w + .21 * vein - .068 * panel + .07 * mottling);
      data[i+2] = byte((.24 + .19 * t + .085 * w) * (1 - .85 * vein) + .025 * mottling);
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

// A surface gradient in view space avoids a second map, tangent attributes,
// or neighbour samples. Texture filtering removes subpixel veins. Bound the
// slope for the tiny juvenile blades and the narrowest edge-on pinnae.
const bladeRelief = `
  float ridgeHeight = .00055 * blade.a + .00027 * blade.r;
  vec3 bladeDx = dFdx(-vViewPosition), bladeDy = dFdy(-vViewPosition);
  vec3 ridgeSlope = dFdx(ridgeHeight) * cross(bladeDy, normal)
                 + dFdy(ridgeHeight) * cross(normal, bladeDx);
  float area = dot(bladeDx, bladeDx) + dot(bladeDy, bladeDy);
  normal = normalize(normal - lamina * ridgeSlope * (2. / max(area, 1.e-6)));
`;

const waxReflection = `
  float facing = saturate(dot(geometryNormal, directLight.direction));
  float highlight = saturate(dot(reflect(-directLight.direction, geometryNormal), geometryViewDir));
  highlight *= highlight;
  highlight *= highlight;
  highlight *= highlight;
  reflectedLight.directDiffuse += directLight.color * (.049 * facing * waxiness * highlight * highlight);
`;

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
  material.customProgramCacheKey = () => key + '|cuticle-v2-' + (palm ? 'palm' : map ? 'packed' : 'pigment');
  material.onBeforeCompile = function(shader, renderer) {
    previous.call(this, shader, renderer);
    const chunk = material.isMeshLambertMaterial ? 'lights_lambert_pars_fragment' : 'lights_physical_pars_fragment';
    const wax = map && material.isMeshLambertMaterial;
    const pigment = map ? `
      vec4 blade = texture2D(map, vMapUv);
      float lamina = step(.002, vMapUv.y);
      diffuseColor.rgb *= mix(vec3(1.), blade.r * 1.5 *
        (vec3(.86, 1.035, 1.12) + blade.a * vec3(.32, .10, .025)), lamina);
    ` : `
      float lamina = smoothstep(.003, .039, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
      diffuseColor.rgb *= vec3(1.) + lamina * vec3(-.12, .04, .105);
    `;
    if (map) {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <map_fragment>', '')
        .replace('#include <normal_fragment_maps>', '$&\n' + bladeRelief)
        .replace('#include <roughnessmap_fragment>', `$&
          roughnessFactor = mix(roughnessFactor, blade.g, lamina);
        `);
    }
    // A cool understory bounce is strongest in shade. Only filter the
    // indirect term so a sunlit edge retains the colour of the actual sun.
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `$&
        ${wax ? 'float waxiness;' : ''}
        ${palm ? '' : 'float leafTransmission;'}
      `)
      .replace('#include <color_fragment>', `$&
        ${pigment}
        ${wax ? 'waxiness = lamina * (1. - blade.g);' : ''}
        ${palm ? '' : 'leafTransmission = lamina * ' + (map ? 'blade.b;' : '.34;')}
      `)
      .replace(`#include <${chunk}>`, ShaderChunk[chunk])
      .replace('#include <lights_fragment_end>', `$&
        vec3 bounce = reflectedLight.indirectDiffuse;
        reflectedLight.indirectDiffuse += lamina *
          (bounce * vec3(-.09, .28, .34) + vec3(.0, .0, .17 * bounce.g));
      `);
    // The large instanced drifts retain inexpensive Lambert materials. A
    // broad highlight models their waxy upper cuticle in the same draw.
    if (wax) shader.fragmentShader = shader.fragmentShader
      .replace('vec3 irradiance = dotNL * directLight.color;', '$&\n' + waxReflection);
    // Palms already have species-specific scattering and opposite sky light.
    if (palm) return;
    shader.fragmentShader = shader.fragmentShader
      .replace('vec3 irradiance = dotNL * directLight.color;', `$&
        float backLight = saturate(-dot(geometryNormal, directLight.direction));
        float forwardScatter = pow4(saturate(-dot(directLight.direction, geometryViewDir)));
        reflectedLight.directDiffuse += leafTransmission * backLight * (.94 + .58 * forwardScatter)
          * vec3(.98, 1., .69) * directLight.color * BRDF_Lambert(material.diffuseColor);
      `)
      .replace('#include <lights_fragment_begin>', ShaderChunk.lights_fragment_begin.replace(
        'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );', `$&
        irradiance += .55 * leafTransmission * getHemisphereLightIrradiance( hemisphereLights[ i ], -geometryNormal );
      `));
  };
  material.needsUpdate = true;
}

export function finishExteriorFoliage(root, forest) {
  const bark = forest && finishForestTimber(forest);
  let map;
  root.traverse(mesh => {
    if (!mesh.geometry?.userData.leafCoordinates) return;
    // Even batches sharing an already treated material need the shadow flag.
    // Use the cached canopy and architecture depth. Never submit the blades
    // as extra shadow casters.
    mesh.receiveShadow = true;
    if (treated.has(mesh.material)) return;
    map ??= cuticle();
    const palm = !!mesh.geometry.attributes.palmScatter;
    applyLeafTransmission(mesh.material, map, palm);
    if (palm && bark) finishPalmTrunk(mesh.material, bark);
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
  return bark;
}

// Render fibrous bark between the modeled leaf scars. The stem mask comes
// from the same per-blade UVs as the translucent palm material. Sample the
// original forest's bark and keep the smooth green crownshaft at the top.
function finishPalmTrunk(mat, bark) {
  const previous = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => key + '|palm-stem';
  mat.onBeforeCompile = function(shader, renderer) {
    previous.call(this, shader, renderer);
    shader.uniforms.palmBark = {value:bark.map};
    shader.vertexShader = 'varying vec3 vPalmPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vPalmPoint = position;');
    shader.fragmentShader = 'varying vec3 vPalmPoint;\nuniform sampler2D palmBark;\n' +
      shader.fragmentShader.replace('#include <normal_fragment_maps>', `$&
        if (lamina < .001) {
          float woody = 1. - smoothstep(.01,.08,diffuseColor.g-diffuseColor.r);
          vec3 q = vPalmPoint * vec3(1.2, -.76, 1.2);
          vec3 n = inverseTransformDirection(normal,viewMatrix);
          float axis = smoothstep(.22,.78,abs(n.x));
          vec3 bark = mix(texture2D(palmBark,q.xy).rgb,texture2D(palmBark,q.zy+.23).rgb,axis);
          float grain = dot(bark,vec3(.32,.56,.12));
          float scar = 6.15*vPalmPoint.y + .07*sin(q.x*8.+q.z*4.) + .10*grain;
          float seam = abs(fract(scar+.5)-.5);
          float width = max(.02,fwidth(scar));
          float ridge = (1. - smoothstep(.02,.04+width,seam)) * min(1.,.105/width);
          diffuseColor.rgb *= mix(1.,clamp(.62 + 1.65*grain - .38*ridge,.23,1.38),woody);
        }
      `);
  };
}
