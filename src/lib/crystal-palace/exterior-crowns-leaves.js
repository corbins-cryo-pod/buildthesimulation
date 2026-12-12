import { Uint8BufferAttribute } from 'three';

const prepared = new WeakSet();

// The detailed forest packs green leaf pairs, litter and stems together.
// Mark only complete, isolated kites sharing a single midrib. Reject joined
// strips, pruned indices and unfamiliar triangulations. The vertex code is
// a single byte per vertex, with 0 reserved for every unmodified surface.
function leafCorners(geometry) {
  if (geometry.hasAttribute('crownCorner')) return;
  const {position, color} = geometry.attributes, indices = geometry.index?.array;
  if (!position || !indices || color?.count !== position.count) return;
  const degree = new Uint16Array(position.count);
  const corners = new Uint8Array(position.count);
  for (let i=0;i<indices.length;i++) degree[indices[i]]++;
  for (let i=0;i+5<indices.length;i+=3) {
    const a=indices[i], b=indices[i+1], c=indices[i+2], d=indices[i+5];
    if (indices[i+3]!==a || indices[i+4]!==c ||
        degree[a]!==2 || degree[b]!==1 || degree[c]!==2 || degree[d]!==1) continue;
    if (color.getY(a) < Math.max(color.getX(a),color.getZ(a)) + .012) continue;
    corners[a]=1; corners[b]=2; corners[c]=3; corners[d]=4;
    i+=3;
  }
  geometry.setAttribute('crownCorner',new Uint8BufferAttribute(corners,1));
}

// Turn the two sharp shoulders of each kite into a curved margin. The leaf
// keeps its real, folded centre line. Below a few pixels keep full coverage
// and integrate the rib into the pigment to avoid shimmer across eyes.
function roundMargins(mat) {
  if (prepared.has(mat)) return;
  prepared.add(mat);
  const previous=mat.onBeforeCompile, key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'|crown-margins';
  mat.onBeforeCompile=function(shader,renderer) {
    previous.call(this,shader,renderer);
    shader.vertexShader='attribute float crownCorner;\nvarying vec2 vCrownBlade;\n'+
      shader.vertexShader.replace('#include <begin_vertex>', `$&
        // Origin, left shoulder, apex, right shoulder. Unmarked = (0,-1).
        vCrownBlade = crownCorner == 0. ? vec2(0.,-1.) :
          crownCorner == 1. ? vec2(0.) : crownCorner == 2. ? vec2(-1.,.5) :
          crownCorner == 3. ? vec2(0.,1.) : vec2(1.,.5);
      `);
    shader.fragmentShader='varying vec2 vCrownBlade;\n'+shader.fragmentShader
      .replace('#include <color_fragment>', `$&
        float crownWidth = abs(vCrownBlade.x);
        float crownT = vCrownBlade.y;
        float crownDetail = 1. - smoothstep(.12,.58,fwidth(vCrownBlade.x));
        if (crownT >= 0.) {
          float shoulder = crownT * (1. - crownT);
          if (crownWidth*crownWidth > 4. * shoulder * (1. - .55 * crownDetail)) discard;
          float rib = 1. - smoothstep(.012,.080,crownWidth);
          float tone = .81 + .31*crownT - .12*crownWidth;
          diffuseColor.rgb *= tone + rib * crownDetail * vec3(.39,.27,.09);
        }
      `);
  };
  mat.needsUpdate=true;
}

export function finishCrownMargins(forest) {
  // A material can span multiple sectors. Do not activate the attribute on
  // a shared shader unless every mesh using it has a matching input.
  const ready = new Set(), incomplete = new Set();
  forest.traverse(mesh => {
    const mat = mesh.material;
    if (!mesh.isMesh || !mat?.isMeshStandardMaterial ||
        mat.name !== 'Authored botanical pigments and ground litter') return;
    const g = mesh.geometry;
    leafCorners(g);
    (g.hasAttribute('crownCorner') ? ready : incomplete).add(mat);
  });
  for (const mat of ready) if (!incomplete.has(mat)) roundMargins(mat);
}
