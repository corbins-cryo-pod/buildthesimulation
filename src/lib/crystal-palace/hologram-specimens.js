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

const releaseGeometry=new WeakMap();
const anatomyModels=new WeakMap();

export function projectedAnatomy(root) {
  return anatomyModels.get(root);
}

export function disposeHologramContent(content, fallback) {
  anatomyModels.delete(content);
  const dispose=releaseGeometry.get(content);
  if(dispose){releaseGeometry.delete(content);dispose();}
  else fallback(content);
}

function tracePaths(paths) {
  const positions=[],colors=[];
  const axon=new THREE.Color(0xc29964), dendrite=new THREE.Color(0x62e7e2);
  for(const {points,role} of paths){
    const tint=role==='axon'?axon:dendrite;
    for(let i=1;i<points.length;i++){
      for(const [x,y,z] of [points[i-1],points[i]]){
        positions.push(x,-y,-z);colors.push(tint.r,tint.g,tint.b);
      }
    }
  }
  if(!positions.length)throw Error('Empty tracing');
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({vertexColors:true,toneMapped:false}));
}

function partLabel(name) {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#182721';ctx.fillRect(0,0,512,128);ctx.fillStyle='#fff0cc';
  ctx.font='30px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const lines=[''];
  for(const word of name.split(/\s+/)){
    const last=lines.length-1, next=(lines[last]+' '+word).trim();
    if(lines[last] && ctx.measureText(next).width>485)lines.push(word);else lines[last]=next;
  }
  const row=Math.min(34,112/lines.length);
  lines.forEach((line,i)=>ctx.fillText(line,256,64+(i-(lines.length-1)/2)*row,490));
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(3.45,.86),new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));
}

export async function loadHologramSpecimen(id,signal,entry) {
  if(entry?.format==='fields'){
    const {projectFields}=await import('./fields/projection.js');
    signal?.throwIfAborted();
    const root=await projectFields(entry.query,signal);
    releaseGeometry.set(root,root.userData.fields.dispose);
    return root;
  }
  if(entry?.format==='anatomy'){
    const {prepareModel}=await import('./anatomy/model.js');
    const {model}=await prepareModel(entry,signal);
    anatomyModels.set(model.root,model);
    releaseGeometry.set(model.root,model.dispose);
    return model.root;
  }
  if(entry?.format==='plate'){
    const [{getPlateRecord},{loadPlateGeometry}]=await Promise.all([
      import('../registry-plate/records.js'),import('../registry-plate/geometry.js')]);
    signal?.throwIfAborted();
    const model=await loadPlateGeometry(getPlateRecord(id.slice(7)));
    releaseGeometry.set(model.root,model.dispose);
    return model.root;
  }
  if(entry?.format==='components'){
    const {makeSymbolIndex}=await import('../registry-plate/symbol-meshes.js');
    signal?.throwIfAborted();
    const parts=entry.parts.map((name,i)=>['component-'+i,name,'']);
    const diagram=makeSymbolIndex(THREE,{parts});
    diagram.children.forEach((part,i)=>{
      const label=partLabel(entry.parts[i]);label.userData.hologramLabel=true;label.position.set(0,-1.18,.28);part.add(label);
    });
    return diagram;
  }
  const paths = {
    neuron:'/models/cortex/allen571654895/571654895.swc',
    shank:'/models/neuropixels-engineering/models/neuropixels-shank.glb',
    contact:'/models/neuropixels-engineering/models/neuropixels-electrode-detail.glb'
  };
  const path=entry?.asset??paths[id];
  if(!path)throw Error('No geometry available');
  const response = await fetch(path, {signal});
  if (!response.ok) throw Error('Could not load specimen.');
  if (id === 'neuron' || entry?.format==='swc') return traceNeuron(await response.text());
  if (entry?.format==='paths') return tracePaths(await response.json());
  const {scene} = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '');
  if (id === 'shank') instanceSites(scene);
  return scene;
}
