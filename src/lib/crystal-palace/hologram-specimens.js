import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export const hologramSubjects = {
  room: ['Room & avatar', 'Live avatar in the Crystal Palace cutaway'],
  neuron: ['Cortical neuron', 'Allen Institute · human specimen 571654895'],
  shank: ['Neuropixels 1.0 shank', 'Silicon probe and its recording sites'],
  contact: ['Neuropixels contact', 'Single TiN site with illustrative surface relief']
};

function traceNeuron(text) {
  const nodes = new Map(), group = new THREE.Group();
  for (const line of text.split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [id, type, x, y, z, radius, parent] = line.trim().split(/\s+/).map(Number);
    if (![id, type, x, y, z, radius, parent].every(Number.isFinite)) continue;
    nodes.set(id, {type, point:new THREE.Vector3(x, -y, -z), radius, parent});
  }
  const vertices = [], colors = [];
  const palette = [0xa5e7de, 0xffca71, 0xc29964, 0x62e7e2, 0x9df9cb].map(c => new THREE.Color(c));
  for (const node of nodes.values()) {
    if (node.type === 1) {
      const soma = new THREE.Mesh(new THREE.SphereGeometry(node.radius, 16, 12), new THREE.MeshBasicMaterial({color:palette[1]}));
      soma.position.copy(node.point);
      group.add(soma);
    }
    const parent = nodes.get(node.parent);
    if (!parent) continue;
    vertices.push(...parent.point, ...node.point);
    const tint = palette[node.type] ?? palette[0];
    colors.push(tint.r, tint.g, tint.b, tint.r, tint.g, tint.b);
  }
  if (!vertices.length) throw Error('Neuron tracing has no connected branches.');
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  group.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({vertexColors:true, toneMapped:false})));
  return group;
}

// The shank GLB shares a contact mesh across 960 leaf nodes. Preserve every
// site's authored transform and submit that geometry to the headset in one draw.
function instanceSites(root) {
  const sets = new Map();
  root.updateMatrixWorld(true);
  root.traverse(node => {
    if (!node.isMesh || node.children.length) return;
    const list = sets.get(node.geometry) ?? [];
    list.push(node);
    sets.set(node.geometry, list);
  });
  const inverse = root.matrixWorld.clone().invert(), pose = new THREE.Matrix4();
  for (const nodes of sets.values()) {
    if (nodes.length < 16 || nodes.some(n => n.material !== nodes[0].material)) continue;
    const mesh = new THREE.InstancedMesh(nodes[0].geometry, nodes[0].material, nodes.length);
    nodes.forEach((node, i) => {
      mesh.setMatrixAt(i, pose.multiplyMatrices(inverse, node.matrixWorld));
      node.removeFromParent();
    });
    root.add(mesh);
  }
}

export async function loadHologramSpecimen(id, signal) {
  const paths = {
    neuron:'/models/cortex/allen571654895/571654895.swc',
    shank:'/models/neuropixels-engineering/models/neuropixels-shank.glb',
    contact:'/models/neuropixels-engineering/models/neuropixels-electrode-detail.glb'
  };
  const response = await fetch(paths[id], {signal});
  if (!response.ok) throw Error('Could not load specimen.');
  if (id === 'neuron') return traceNeuron(await response.text());
  const {scene} = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '');
  if (id === 'shank') instanceSites(scene);
  return scene;
}
