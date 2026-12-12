import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping
} from 'three';

const finished = new WeakSet();
const soilNames = new Set([
  'Wrapped ridge soil and forest floor',
  'Escarpment | matched wrapped ridge soil'
]);

// One small, linear, tileable map shared by the survey and the added banks.
// Pack horizontal slopes, crumb shading and damp pockets in a single fetch.
// The original soil plate and surveyed colours still supply the broad pattern.
function loamTexture() {
  const size = 256, pixels = size * size;
  const height = new Float32Array(pixels), chips = new Float32Array(pixels);
  const packed = new Uint8Array(pixels * 4);
  let seed = 17331;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const index = (x,z) => (x & (size-1)) + (z & (size-1)) * size;
  const byte = x => Math.round(Math.min(1, Math.max(0, x)) * 255);

  // Periodic height octaves from soft hummocks down to grains of soil.
  const grid = new Float32Array(pixels);
  for (let cells = 8; cells <= size; cells *= 2) {
    for (let i = 0; i < cells*cells; i++) grid[i] = random() - .5;
    const step = size / cells, amplitude = Math.sqrt(step) * .42;
    for (let z = 0; z < size; z++) {
      const row = Math.floor(z / step) * cells, next = (row + cells) % (cells*cells);
      const v = z % step / step;
      for (let x = 0; x < size; x++) {
        const a = Math.floor(x / step), b = (a + 1) % cells, u = x % step / step;
        const n = (grid[row+a]*(1-u) + grid[row+b]*u)*(1-v)
                + (grid[next+a]*(1-u) + grid[next+b]*u)*v;
        height[z*size+x] += n * amplitude;
      }
    }
  }

  // Raised crumbs and narrow flakes of decomposing wood, including any
  // portions crossing a tile edge. Their crests stay drier than the hollows.
  for (let i = 0; i < 1150; i++) {
    const cx = Math.floor(random()*size), cz = Math.floor(random()*size);
    const angle = random()*Math.PI, c = Math.cos(angle), s = Math.sin(angle);
    const length = 1.3 + random()**3*6, width = 1 + random()*1.2;
    const tint = random(), radius = Math.ceil(Math.max(length,width));
    for (let z = -radius; z <= radius; z++) for (let x = -radius; x <= radius; x++) {
      const cap = 1 - ((x*c + z*s)/length)**2 - ((z*c - x*s)/width)**2;
      if (cap <= 0) continue;
      const j = index(cx+x, cz+z);
      chips[j] = Math.max(chips[j], cap*tint);
      height[j] += cap*(.34 + tint*.47);
    }
  }

  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
    const j = index(x,z), west = height[index(x-1,z)], east = height[index(x+1,z)];
    const north = height[index(x,z-1)], south = height[index(x,z+1)];
    const crest = height[j] - (west + east + north + south)*.25;
    packed[j*4] = byte(.5 + (west-east)*.54);
    packed[j*4+1] = byte(.5 + (north-south)*.54);
    packed[j*4+2] = byte(.47 + crest*.72 + chips[j]*.57);
    packed[j*4+3] = byte(.50 - height[j]*.21 - crest*.35);
  }
  const texture = new DataTexture(packed, size, size);
  texture.name = 'Forest | loam relief and moisture';
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// World projection keeps the detail continuous across seams. Fade it off steep
// rock faces and into the original distant surface, including its roughness.
const relief = `
{
  vec3 soilUp = inverseTransformDirection(normal,viewMatrix);
  float soilWeight = smoothstep(.5,.91,soilUp.y) *
    (1. - smoothstep(5.,16.,length(vViewPosition)));
  vec4 loam = texture2D(soilRelief,vSoilXZ*.62);
  vec3 tilt = vec3(loam.r-.5, 0., loam.g-.5);
  tilt -= soilUp * dot(soilUp,tilt);
  normal = normalize(normal + mat3(viewMatrix)*tilt*soilWeight*.93);
  float moss = smoothstep(-.006,.019,diffuseColor.g-diffuseColor.r);
  float damp = smoothstep(.25,.94,loam.a);
  vec3 tips = mix(vec3(1.34,.93,.52),vec3(1.04,1.28,.66),moss);
  vec3 colour = vec3(1. + (loam.b-.49)*.92 - (damp-.4)*.15);
  colour *= mix(vec3(1.),tips,smoothstep(.72,.99,loam.b));
  diffuseColor.rgb *= mix(vec3(1.),colour,soilWeight);
  roughnessFactor = mix(roughnessFactor,.91 - damp*mix(.48,.29,moss),soilWeight);
}
`;

export function finishForestSoil(forest, garden) {
  const targets = new Set();
  for (const root of [forest, garden]) root?.traverse(({material}) => {
    if (!material) return;
    for (const mat of Array.isArray(material) ? material : [material]) {
      if (mat?.isMeshStandardMaterial && !mat.transparent &&
          soilNames.has(mat.name) && !finished.has(mat)) targets.add(mat);
    }
  });
  if (!targets.size) return;
  const texture = loamTexture();
  let owners = targets.size;
  for (const material of targets) {
    const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + '|soil-relief';
    material.onBeforeCompile = function(shader,renderer) {
      compile.call(this,shader,renderer);
      shader.uniforms.soilRelief = {value:texture};
      const varying = 'varying vec2 vSoilXZ;\n';
      shader.vertexShader = varying + shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        vSoilXZ = (modelMatrix*vec4(transformed,1.)).xz;`);
      shader.fragmentShader = varying + 'uniform sampler2D soilRelief;\n' +
        shader.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + relief);
    };
    material.addEventListener('dispose', function release() {
      this.removeEventListener('dispose',release);
      if (--owners === 0) texture.dispose();
    });
    material.needsUpdate = true;
    finished.add(material);
  }
}
