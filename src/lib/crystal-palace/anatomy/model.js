import * as THREE from 'three';
import {packPlate} from './geometry.js';
import {entries} from './catalog.js';

const loaders = {
  retina: () => import('./retina.js'),
  cochlea: () => import('./cochlea.js'),
  cortex: () => import('./cortex.js'),
  nerve: () => import('./nerve.js'),
};

export async function loadPlate(entry, signal) {
  if (!entries.includes(entry)) throw new Error('Unknown anatomy plate.');
  const tissue = (await loaders[entry.key]())[entry.key];
  signal?.throwIfAborted();
  return {tissue, plate: tissue.levels[entry.level]};
}

// Fixed illustration lighting in view space keeps the false colours legible at
// night and avoids introducing lights, shadow maps or clip state into the lab.
function stain(cut) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, vertexColors: true, toneMapped: false,
    uniforms: {cut, emphasis: {value: 0}},
    vertexShader: `
      varying vec3 N, dye;
      varying float depth;
      void main(){
        N = normalMatrix * normal;
        dye = color;
        depth = position.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 N, dye;
      varying float depth;
      uniform float cut, emphasis;
      void main(){
        if (depth > cut) discard;
        vec3 n = normalize(N);
        if (n.z < 0.) n = -n;
        float diffuse = max(dot(n,vec3(-.52,.68,.51)),0.);
        float rim = pow(max(0.,1.-n.z),2.);
        float glint = pow(max(dot(n,normalize(vec3(-.34,.47,1.))),0.),24.);
        vec3 c = dye * (.29 + .85*diffuse + .13*n.z);
        c += vec3(.72,.96,1.) * (.14*rim + .18*glint);
        if(emphasis < 0.) c = mix(c,vec3(.055,.095,.091),.68)*.57;
        if(emphasis > 0.) c += vec3(.26,.15,.022) * (.23+rim);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
}

export function makeModel(plate, packed = packPlate(plate)) {
  const root = new THREE.Group(), cut = {value: 0};
  root.name = plate.title;
  const meshes = packed.map((part, index) => {
    const geometry = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'color']) {
      geometry.setAttribute(name, new THREE.BufferAttribute(part[name], 3));
    }
    geometry.setIndex(new THREE.BufferAttribute(part.index, 1));
    const mesh = new THREE.Mesh(geometry, stain(cut));
    mesh.name = plate.structures[index][0];
    root.add(mesh);
    return mesh;
  });
  const bounds = new THREE.Box3().setFromObject(root);
  let active = -1;
  function slice(fraction) {
    cut.value = fraction >= 1 ? 1e10 : THREE.MathUtils.lerp(bounds.min.z, bounds.max.z, fraction);
  }
  slice(1);
  function focus(index, isolate = false) {
    active = meshes[index] ? index : -1;
    meshes.forEach((mesh, i) => {
      mesh.visible = !isolate || active < 0 || active === i;
      mesh.material.uniforms.emphasis.value = active < 0 || isolate ? 0 : i === active ? 1 : -1;
    });
  }
  function pick(ray) {
    root.updateWorldMatrix(true, true);
    const hits = ray.intersectObjects(meshes.filter(m => m.visible), false);
    const hit = hits.find(h => root.worldToLocal(h.point).z <= cut.value);
    return hit && {index: meshes.indexOf(hit.object), point: hit.point};
  }
  const identify = ray => pick(ray)?.index ?? -1;
  function dispose() {
    root.removeFromParent();
    for (const m of meshes) { m.geometry.dispose(); m.material.dispose(); }
  }
  return {root, bounds, plate, focus, identify, pick, slice, dispose, get active() {return active;}};
}

// Meshing can take several headset frames. Only create the display objects
// on the main thread. A closed menu or changed scale cancels pending work.
export async function prepareModel(entry, signal) {
  if (!entries.includes(entry)) throw new Error('Unknown anatomy plate.');
  signal?.throwIfAborted();
  if (typeof Worker !== 'undefined') {
    let worker, cancel;
    try {
      worker = new Worker(new URL('./geometry-worker.js', import.meta.url), {type: 'module'});
      const result = await new Promise((resolve, reject) => {
        cancel = () => reject(signal.reason);
        signal?.addEventListener('abort', cancel, {once: true});
        worker.onmessage = event => resolve(event.data);
        worker.onmessageerror = reject;
        worker.onerror = event => { event.preventDefault(); reject(event); };
        worker.postMessage({key: entry.key, level: entry.level});
      });
      signal?.throwIfAborted();
      return {tissue: result.tissue, model: makeModel(result.plate, result.packed)};
    } catch (error) {
      signal?.throwIfAborted();
      console.warn('Using the local anatomy builder', error);
    } finally {
      if (cancel) signal?.removeEventListener('abort', cancel);
      worker?.terminate();
    }
  }
  const {tissue, plate} = await loadPlate(entry, signal);
  signal?.throwIfAborted();
  return {tissue, model: makeModel(plate)};
}
