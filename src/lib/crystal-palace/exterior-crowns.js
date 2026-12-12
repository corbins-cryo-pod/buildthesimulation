import { Vector3 } from 'three';
import { admitsExteriorVolume } from './exterior-sightlines.js';

// The detailed forest has already replaced its closest pairs of tree cards
// with solid wood. Find actual, inward-facing bark on that wood, irrespective
// of the ordering of the source trees or their quantized local coordinates.
export function crownAnchors(forest, sampleGround) {
  const hosts = [];
  if (!forest?.isObject3D || typeof sampleGround !== 'function') return hosts;
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), center = new Vector3();
  const normal = new Vector3();
  const sectors = Array.from({length: 8}, () => []);
  forest.updateWorldMatrix(true, true);
  forest.traverseVisible(mesh => {
    if (!mesh.isMesh || mesh.isInstancedMesh || !mesh.material?.visible ||
        mesh.material.name !== 'Weathered banyan cortex and fluted bark') return;
    const {index, attributes: {position}} = mesh.geometry;
    if (!position || !index) return;
    const read = (p, i) => p.fromBufferAttribute(position, index.getX(i)).applyMatrix4(mesh.matrixWorld);
    // Bound the survey cost independently of the resolution of the bark.
    const stride = 3 * Math.max(1, Math.ceil(index.count / (3 * 3000)));
    for (let i = 0; i + 2 < index.count; i += stride) {
      read(a, i); read(b, i+1); read(c, i+2);
      center.copy(a).add(b).add(c).multiplyScalar(1/3);
      const { x, y, z } = center, r = Math.hypot(x, z);
      if (r < 20.8 || r > 35 || y < 6.8 || y > 19.8) continue;
      normal.crossVectors(b.sub(a), c.sub(a));
      const area = normal.length();
      // Avoid thin aerial roots and the undersides of branches.
      if (area < .042 || normal.y < -.25 * area) continue;
      const facing = -(x * normal.x + z * normal.z) / (r * area);
      if (facing < .36) continue;
      const sector = Math.floor((Math.atan2(z, x) / Math.PI + 1) * 4) % 8;
      const rank = facing + Math.min(.75, Math.sqrt(area)) - .037 * (r - 21) - .055 * Math.abs(10 - y);
      sectors[sector].push({ p:center.clone(), rank, sector, yaw:Math.atan2(normal.z, normal.x) });
    }
  });
  for (const candidates of sectors) {
    let count = 0;
    for (const host of candidates.sort((a,b) => b.rank - a.rank)) {
      const {x,y,z} = host.p;
      if (hosts.some(other => other.p.distanceToSquared(host.p) < 3.6 ** 2)) continue;
      if (!admitsExteriorVolume(x, y - 3.5, z, 4.1, 6.5)) continue;
      const soil = sampleGround(x, z);
      if (!Number.isFinite(soil) || y < soil + 4.4) continue;
      hosts.push(host);
      if (++count === 4) break;
    }
  }
  return hosts;
}
