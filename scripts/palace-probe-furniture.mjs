// Static reference arrangement used only for offline reflections. Include the
// installed table modules and original instrument silhouettes at the saved poses.
import { readFileSync, writeFileSync } from 'node:fs';
import { Group, Mesh, Texture, Float32BufferAttribute } from 'three';
import { PLYExporter } from 'three/addons/exporters/PLYExporter.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createTableModel } from '../src/lib/crystal-palace/table-model.js';
import { createApprovedPalaceLayout } from '../src/lib/crystal-palace/table-layout.js';
import { createEquipmentTargets } from '../src/lib/crystal-palace/equipment-targets.js';
import { hideLegacyBenchMeshes } from '../src/lib/crystal-palace/legacy-bench-removal.js';

const base = new URL('../public/models/crystal-palace-vr/', import.meta.url);
const sources = new URL('../src/lib/crystal-palace/', import.meta.url);
const read = (name, root = base) => JSON.parse(readFileSync(new URL(name, root)));
const plan = createApprovedPalaceLayout(read('equipment-footprints.json'), read('navigation.json'),
  read('control-viewpoints.json', sources), read('approved-furniture-layout.json', sources));
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(() => ({ name:'geometry-only', loadTexture:async () => new Texture() }));
const bytes = readFileSync(new URL('machines-grab.glb', base));
const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
hideLegacyBenchMeshes(scene);
const targets = createEquipmentTargets();
targets.setDefaultPoses(plan.defaultPoses);
targets.register(scene);
scene.add(createTableModel(plan).group);
scene.updateMatrixWorld(true);

// PLY has no instancing or material slots. Flatten visible instances and
// transfer the table finishes to vertex colours before handing them to Cycles.
const result = new Group();
scene.traverseVisible(mesh => {
  if (!mesh.isMesh || !mesh.material.visible || mesh.material.transparent) return;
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
const ply = new PLYExporter().parse(result, null, {
  binary:true, littleEndian:true, excludeAttributes:['normal', 'uv'],
});
writeFileSync(process.argv[2], new Uint8Array(ply));
