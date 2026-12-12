// Export indexed geometry and instance transforms for bake_palace_irradiance.py.
// The GLB uses EXT_meshopt_compression. Decode it with the lab's own loader.
import { readFileSync } from 'node:fs';
import { Texture, Matrix4, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { planAtriumGallery, galleryBay } from '../src/lib/crystal-palace/atrium-gallery.js';
import { installAtriumGallery } from '../src/lib/crystal-palace/atrium-gallery-model.js';
import { fixtures } from '../src/lib/crystal-palace/palace-fixtures.js';

const base = new URL('../public/models/crystal-palace-vr/', import.meta.url);
const bytes = readFileSync(new URL('palace-detail.glb', base));
const layout = JSON.parse(readFileSync(new URL('navigation.json', base)));
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(() => ({ name: 'geometry-only', loadTexture: async () => new Texture() }));
const {scene} = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
installAtriumGallery(scene, planAtriumGallery(layout), galleryBay, layout.balconyY);
scene.updateMatrixWorld(true);

const objects = [];
scene.traverse(mesh => {
  if (!mesh.isMesh) return;
  // The Far set is also used for real-time shadow casting. One copy per bay.
  const name = mesh.material.name || mesh.name;
  if (mesh.material.transparent || /glass/i.test(name) || (mesh.isInstancedMesh && /^Near/.test(name))) return;
  const position = mesh.geometry.attributes.position;
  const point = new Vector3(), instance = new Matrix4();
  const vertices = Array.from({ length: position.count }, (_, i) => point.fromBufferAttribute(position, i).toArray());
  const indices = mesh.geometry.index ? Array.from(mesh.geometry.index.array) : vertices.map((_, i) => i);
  const matrices = [];
  if (mesh.isInstancedMesh) {
    for (let i = 0; i < mesh.count; ++i) {
      mesh.getMatrixAt(i, instance);
      matrices.push(instance.premultiply(mesh.matrixWorld).toArray());
    }
  } else matrices.push(mesh.matrixWorld.toArray());
  objects.push({ name, vertices, indices, matrices });
});
process.stdout.write(JSON.stringify({ objects, fixtures }));
