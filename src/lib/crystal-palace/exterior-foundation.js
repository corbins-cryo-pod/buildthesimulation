// The survey was cut around the old Palace footprint. Follow its exact cut edge
// so the new triangles share the survey's slope, UVs, pigments and normals.
import { ShapeUtils, Vector2, Vector3 } from 'three';

// Mix the original loam with patches of moss around the damp garden borders.
// Its existing soil texture supplies the fine grain. Lighting and surface
// normals still come from the survey, including on the newly joined seam.
function mossyBorders(material) {
  const prepare=material.onBeforeCompile;
  material.onBeforeCompile=function(shader,renderer) {
    prepare.call(this,shader,renderer);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec2 vGardenSoil;')
      .replace('#include <project_vertex>',`#include <project_vertex>
        vGardenSoil=(modelMatrix*vec4(transformed,1.0)).xz;`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec2 vGardenSoil;
        float gardenHash(vec2 p) {
          vec3 q=fract(vec3(p.xyx)*.1031);
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float gardenNoise(vec2 p) {
          vec2 cell=floor(p), f=fract(p);
          f=f*f*(3.0-2.0*f);
          return mix(mix(gardenHash(cell),gardenHash(cell+vec2(1,0)),f.x),
                     mix(gardenHash(cell+vec2(0,1)),gardenHash(cell+vec2(1,1)),f.x),f.y);
        }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        float gardenDistance=length(vGardenSoil);
        if (gardenDistance<41.0) {
          float drift=gardenNoise(vGardenSoil*.60)*.56+gardenNoise(vGardenSoil*2.6)*.31+gardenNoise(vGardenSoil*10.4)*.13;
          float grain=clamp(dot(diffuseColor.rgb,vec3(.27,.61,.12))*4.5,.08,.91);
          float cover=smoothstep(.30,.62,drift)*(1.0-smoothstep(26.0,41.0,gardenDistance));
          vec3 moss=mix(vec3(.018,.033,.010),vec3(.080,.115,.039),grain*.71+drift*.29);
          diffuseColor.rgb=mix(diffuseColor.rgb,moss,cover*.88);
        }`);
  };
  material.needsUpdate=true;
}

export function joinSoilToFoundation(forest) {
  forest?.updateWorldMatrix(true, true);
  forest?.traverse(mesh => {
    if (!/wrapped ridge soil/i.test(mesh.material?.name)) return;
    const g = mesh.geometry, index = g?.index, position = g?.attributes.position;
    if (!index || !position || g.groups.length || g.userData.foundationClosed) return;

    const near = new Map(), point = new Vector3();
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      if (Math.hypot(point.x, point.z) < 18) near.set(i, new Vector2(point.x, point.z));
    }
    const exposed = new Map();
    for (let i = 0; i < index.count; i += 3) {
      for (let j = 0; j < 3; j++) {
        const a = index.getX(i + j), b = index.getX(i + (j + 1) % 3);
        if (!near.has(a) || !near.has(b)) continue;
        const key = Math.min(a, b) * position.count + Math.max(a, b);
        if (exposed.has(key)) exposed.delete(key);
        else exposed.set(key, [a, b]);
      }
    }
    const next = new Map(exposed.values()), first = next.keys().next().value;
    if (first === undefined || next.size !== exposed.size) return;
    const loop = [];
    let vertex = first;
    do {
      if (!next.has(vertex)) return;
      loop.push(vertex);
      vertex = next.get(vertex);
      next.delete(loop.at(-1));
    } while (vertex !== first);
    if (next.size || loop.length < 3) return;
    const contour = loop.map(i => near.get(i));
    // Only close the released, palace-sized opening. A partial or revised
    // survey must never be capped across a valley or a watercourse.
    if (Math.abs(ShapeUtils.area(contour)) < Math.PI * 13 ** 2) return;
    const fill = ShapeUtils.triangulateShape(contour, []);
    const indices = Array.from(index.array);
    for (const [a, b, c] of fill) indices.push(loop[c], loop[b], loop[a]);
    g.setIndex(indices);
    mossyBorders(mesh.material);
    g.userData.foundationClosed = true;
  });
}
