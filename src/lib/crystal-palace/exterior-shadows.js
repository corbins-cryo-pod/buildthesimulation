import {
  BufferGeometry, DoubleSide, Group, InstancedMesh, Int16BufferAttribute,
  Matrix4, MeshBasicMaterial, Vector3
} from 'three';

// The sun and moon both use the same cached orthographic shadow map. Capture
// the full planting once, before the camera starts compacting visible instances.
// Nothing here has to move or be re-uploaded when the viewer turns around.
export function createExteriorShadows(forest, garden) {
  const group = new Group();
  group.name = 'Garden | filtered canopy shadows';
  const positions = [], indices = [];
  const stats = group.userData.shadows = { leaves:0, palmBatches:0, midstoryTrees:0 };
  const point = new Vector3(), world = new Matrix4();
  let extent = 1;
  function vertex(position, index) {
    point.fromBufferAttribute(position,index).applyMatrix4(world);
    extent = Math.max(extent,Math.abs(point.x),Math.abs(point.y),Math.abs(point.z));
    positions.push(point.x,point.y,point.z);
  }

  // crownCorner identifies intact pairs of triangles, excluding the other
  // surfaces in these mixed batches. Thin the canopy by whole leaves. The
  // source canopy cards already cast the diffuse masses of distant crowns.
  forest?.updateWorldMatrix(true,true);
  forest?.traverseVisible(mesh => {
    if (!mesh.isMesh || mesh.castShadow || mesh.isInstancedMesh || !mesh.material.visible) return;
    const {position, crownCorner} = mesh.geometry.attributes;
    const source = mesh.geometry.index?.array;
    if (!crownCorner || !source) return;
    world.copy(mesh.matrixWorld);
    for (let i=0; i+5<source.length; i+=3) {
      const a = source[i];
      if (crownCorner.getX(a)!==1 || source[i+3]!==a) continue;
      // A stable sample independent of load order, frame and eye.
      const sample = (Math.imul(i+1,0x9e3779b1)>>>0)/4294967296;
      if (sample>=.27) { i+=3; continue; }
      point.fromBufferAttribute(position,a).applyMatrix4(world);
      const r = Math.hypot(point.x,point.z);
      const fraction = .09 + .18 * Math.min(1,Math.max(0,(29-r)/12));
      if (point.y>=3 && r<36 && sample<fraction) {
        const base = positions.length/3;
        for (const j of [i,i+1,i+2,i+5]) vertex(position,source[j]);
        indices.push(base,base+1,base+2,base,base+2,base+3);
        stats.leaves++;
      }
      i+=3;
    }
  });

  // Keep the actual slits in each mature palm frond and the branching of
  // nearby understory trees. Copy only indexed positions, never UVs or colour.
  garden?.updateWorldMatrix(true,true);
  garden?.traverseVisible(mesh => {
    if (!mesh.isMesh || mesh.castShadow || !mesh.geometry.index || !mesh.material.visible) return;
    const {position, palmScatter} = mesh.geometry.attributes;
    const palm = palmScatter && !mesh.isInstancedMesh;
    const tree = mesh.isInstancedMesh && mesh.parent?.userData.midstorySites;
    if (!palm && !tree) return;
    for (let i=0; i<(tree ? mesh.count : 1); i++) {
      if (tree) {
        mesh.getMatrixAt(i,world);
        world.premultiply(mesh.matrixWorld);
        point.setFromMatrixPosition(world);
        if (Math.hypot(point.x,point.z)>33) continue;
      } else world.copy(mesh.matrixWorld);
      const start = positions.length/3;
      for (let j=0; j<position.count; j++) vertex(position,j);
      for (const index of mesh.geometry.index.array) indices.push(start+index);
      stats[tree ? 'midstoryTrees' : 'palmBatches']++;
    }
  });

  if (!indices.length) return group;
  // Signed normalized positions retain ~1 mm precision within the grove.
  const scale = 32767 / extent;
  for (let i=0; i<positions.length; i++) positions[i] = Math.round(positions[i]*scale);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',new Int16BufferAttribute(positions,3,true));
  geometry.setIndex(indices);
  const material = new MeshBasicMaterial({colorWrite:false, depthWrite:false, shadowSide:DoubleSide});
  // Match the palace's shadow-only batches. A zero instance count submits
  // no colour draw, including during reflection captures and stereo rendering.
  const proxy = new InstancedMesh(geometry,material,1);
  proxy.name = 'Shadow • garden silhouettes';
  proxy.scale.setScalar(extent);
  proxy.castShadow = true;
  proxy.computeBoundingSphere();
  proxy.count = 0;
  proxy.onBeforeShadow = () => { proxy.count = 1; };
  proxy.onAfterShadow = () => { proxy.count = 0; };
  group.add(proxy);
  return group;
}
