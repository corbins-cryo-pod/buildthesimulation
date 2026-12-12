// Fixed scenery only. Never bake a movable bench, task lamp or instrument
// into the reflection atlas. Run from bake_palace_probes.py.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Group, Mesh, Scene, Texture, Float32BufferAttribute } from 'three';
import { PLYExporter } from 'three/addons/exporters/PLYExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createPalaceLamps } from '../src/lib/crystal-palace/palace-lamps.js';
import { indexExteriorSurfaces } from '../src/lib/crystal-palace/exterior-terrain.js';
import { createExteriorCanopy } from '../src/lib/crystal-palace/exterior-canopy.js';
import { createExteriorPalms } from '../src/lib/crystal-palace/exterior-palms.js';
import { createExteriorMidstory } from '../src/lib/crystal-palace/exterior-midstory.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(() => ({ name:'geometry-only', loadTexture:async () => new Texture() }));
const bytes = readFileSync(new URL('../public/models/crystal-palace-vr/forest-detail.glb', import.meta.url));
const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
const { sampleGround, sampleWater } = indexExteriorSurfaces(scene);
const soil = (x, z) => {
  const y = sampleGround(x, z), water = sampleWater(x, z);
  return Number.isFinite(water) && water >= y - .04 ? null : y;
};
scene.add(createExteriorCanopy({ sampleHeight:soil }), createExteriorPalms({ sampleGround:soil, detailed:true }),
  createExteriorMidstory({ forest:scene, sampleGround:soil, detailed:true }));

// PLY has no instancing. Preserve each transform and transfer the vertex
// pigments. The horizon is added separately, so omit all alpha cards.
function exportBatch(root, name, include) {
  const result = new Group();
  root.updateMatrixWorld(true);
  root.traverseVisible(mesh => {
    if (!mesh.isMesh || !include(mesh)) return;
    const geo = mesh.geometry.attributes.color ? mesh.geometry : mesh.geometry.clone();
    if (!geo.attributes.color) {
      const rgb = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < rgb.length; i += 3) mesh.material.color.toArray(rgb, i);
      geo.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    }
    for (let i = 0; i < (mesh.count ?? 1); i++) {
      const copy = new Mesh(geo, mesh.material);
      if (mesh.isInstancedMesh) mesh.getMatrixAt(i, copy.matrixWorld);
      copy.matrixWorld.premultiply(mesh.matrixWorld);
      result.add(copy);
    }
  });
  if (!result.children.length) throw new Error('Missing projection geometry for ' + name);
  const ply = new PLYExporter().parse(result, null, {
    binary:true, littleEndian:true, excludeAttributes:['normal', 'uv'],
  });
  writeFileSync(join(process.argv[2], name + '.ply'), new Uint8Array(ply));
}

exportBatch(scene, 'forest', mesh => mesh.geometry.attributes.color && !mesh.material.transparent && !mesh.material.alphaTest);
const hall = new Scene();
createPalaceLamps(hall);
exportBatch(hall, 'fittings', mesh => !mesh.material.emissive.getHex());
exportBatch(hall, 'opal', mesh => mesh.material.emissive.getHex());
