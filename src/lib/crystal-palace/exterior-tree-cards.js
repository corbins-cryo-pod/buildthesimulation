import { Color, Float32BufferAttribute, Matrix4, Uint8BufferAttribute, Vector3 } from 'three';
import { finishCrownMargins } from './exterior-crowns-leaves.js';
import { inRavineClearing } from './exterior-clearing.js';

// Linear multipliers on the baked tree illustrations. Keep variation within
// related families so adjacent stands read as foliage at headset resolution.
const crowns = [
  [0.38, 0.56, 0.43], [0.51, 0.64, 0.31], [0.34, 0.54, 0.49],
  [0.55, 0.68, 0.43], [0.44, 0.58, 0.32],
];
const bark = [[.31,.18,.105], [.27,.18,.12], [.36,.22,.12], [.25,.19,.11]];
const treated = new WeakMap();

function noise(n) {
  const h = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function shapeExteriorTreeCards(forest, sampleSoil) {
  if (treated.has(forest)) return treated.get(forest);
  const moved = [];
  forest.updateWorldMatrix(true, true);
  const foot = new Vector3(), point = new Vector3(), inverse = new Matrix4(), tint = new Color();

  const woodMaterials = new Set();
  forest.traverse(mesh => {
    if (mesh.isMesh && ['Fig bark and woody growth','Weathered banyan cortex and fluted bark'].includes(mesh.material.name)) {
      woodMaterials.add(mesh.material);
    }
    // The lightweight forest also contains unlit illustrated understory.
    // Its brightest mint fans otherwise read as luminous cutouts from the path.
    if (mesh.isMesh && mesh.material.name === 'Understory | original tree and leaf forms') {
      const g=mesh.geometry, p=g.attributes.position, colors=new Uint8Array(p.count*3);
      for (let i=0;i<p.count;i+=4) {
        point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
        const hue=noise(Math.round(point.x*11)+Math.round(point.z*23));
        for (let j=0;j<4 && i+j<p.count;j++) {
          const shade=j<2?.66:1, k=(i+j)*3;
          colors[k]=Math.round(255*(.32+.13*hue)*shade);
          colors[k+1]=Math.round(255*(.45+.12*hue)*shade);
          colors[k+2]=Math.round(255*(.31+.15*(1-hue))*shade);
        }
      }
      g.setAttribute('color',new Uint8BufferAttribute(colors,3,true));
      mesh.material.vertexColors=true;
      mesh.material.needsUpdate=true;
    }
    if (!mesh.isMesh || !/^Canopy__sector_\d+$/.test(mesh.parent?.name) ||
        mesh.material.name !== 'Canopy | original tree and leaf forms') return;
    const geometry = mesh.geometry, position = geometry.attributes.position;
    // Each shipped specimen is two crossed quads. Leave unfamiliar topology alone.
    if (position.count % 8 || !geometry.index || geometry.index.count % 6) return;
    const indices = geometry.index;
    for (let k = 0; k < indices.count; k += 6) {
      const i = indices.getX(k);
      if (i%4 || i+3>=position.count || [0,1,2,0,2,3].some((offset,j) => indices.getX(k+j) !== i+offset)) return;
    }
    const xyz = new Float32Array(position.count * 3);
    const pigment = new Uint8Array(xyz.length);
    inverse.copy(mesh.matrixWorld).invert();
    for (let i = 0; i < position.count; i += 8) {
      foot.fromBufferAttribute(position,i).add(point.fromBufferAttribute(position,i+1))
        .multiplyScalar(.5).applyMatrix4(mesh.matrixWorld);
      const seed = Math.imul(Math.round(foot.x*19),73856093) ^ Math.imul(Math.round(foot.z*19),19349663);
      const leaf = crowns[Math.floor(noise(seed)*crowns.length)];
      const wood = bark[Math.floor(noise(seed+91)*bark.length)];
      // Match the pair at the trunk. Favour one side of the upper crown,
      // combining the crossing planes into one irregular flush of foliage.
      const warmth = noise(seed ^ 0x2ad1ca);
      const flush = .89 + .28 * noise(seed ^ 0x83ef53);
      let dx=0, dy=0, dz=0;
      if (inRavineClearing(foot.x,foot.z)) {
        // Stagger the displaced trees in several rows behind the terrace.
        // Try adjacent pockets if a root would land on the stream or exposed rock.
        const angle = Math.atan2(foot.z,foot.x) + (noise(seed+3)-.5)*.19;
        const edge = 62 + 5*Math.sin(angle*6) + 12*noise(seed+7);
        for (const offset of [0,4,-3,8]) {
          const x=(edge+offset)*Math.cos(angle), z=(edge+offset)*Math.sin(angle);
          const soil=sampleSoil(x,z);
          if (!Number.isFinite(soil)) continue;
          dx=x-foot.x; dy=soil-.30-foot.y; dz=z-foot.z;
          moved.push({sector:mesh.parent.name,start:i,x,z});
          break;
        }
      }
      // Preserve close specimen/root attachments. Stretch distant crowns upward
      // about their feet, varying both stature and hue independently per tree.
      const distance = Math.min(1, Math.max(0, (Math.hypot(foot.x+dx,foot.z+dz)-32)/25));
      const height = 1 + distance*(.16+.34*noise(seed+37));
      for (let j=0; j<8; j++) {
        point.fromBufferAttribute(position,i+j);
        if (dx || dz || height!==1) {
          point.applyMatrix4(mesh.matrixWorld);
          point.set(point.x+dx, foot.y+dy+(point.y-foot.y)*height, point.z+dz).applyMatrix4(inverse);
        }
        point.toArray(xyz,(i+j)*3);
        // Per-vertex interpolation gives each card a shaded base and a greener crown.
        const channels = j%4<2 ? wood : leaf;
        tint.setRGB(...channels).multiplyScalar(1-.12*distance);
        if (j%4>=2) {
          const sun = (j%4===2 ? 1 : -1) * (j<4 ? warmth-.5 : .5-warmth);
          tint.multiplyScalar(flush + .29*sun);
          tint.r *= .92 + .19*warmth;
          tint.b *= 1.19 - .23*warmth;
        }
        const k=(i+j)*3;
        pigment[k]=Math.round(255*tint.r);
        pigment[k+1]=Math.round(255*tint.g);
        pigment[k+2]=Math.round(255*tint.b);
      }
    }
    geometry.setAttribute('position',new Float32BufferAttribute(xyz,3));
    geometry.setAttribute('color',new Uint8BufferAttribute(pigment,3,true));
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    mesh.material.vertexColors=true;
    mesh.material.needsUpdate=true;
  });
  for (const material of woodMaterials) material.color.multiply(new Color('#bb957a'));
  finishCrownMargins(forest);
  treated.set(forest,moved);
  return moved;
}
