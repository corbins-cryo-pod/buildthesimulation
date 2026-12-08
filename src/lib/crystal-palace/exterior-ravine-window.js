import { Matrix4, Vector3 } from 'three';

// World X east, Z south. These are existing crossed tree silhouettes, not
// new plants or a camera-dependent fade. Move three whole pairs to shoulders
// so the near treetops do not fill the view of the downhill valley.
const groves = [
  { sector: 'Canopy__sector_4', from: [22.25,12.66], to: [27.9,7.4] },
  { sector: 'Canopy__sector_3', from: [18.91,20.22], to: [13.8,31.8] },
  { sector: 'Canopy__sector_4', from: [30.45,28.81], to: [46.4,19.0] },
];
const state = new WeakMap();
const detailedState = new WeakMap();
const trailState = new WeakMap();
const trailGroves = [
  { sector:'Understory__sector_7',start:3272,from:[-9.88,-18.86],to:[-18.4,-22.7] },
  { sector:'Understory__sector_7',start:3280,from:[-9.58,-18.69],to:[-5.2,-28.2] },
  { sector:'Canopy__sector_3',start:240,from:[18.05,29.44],to:[12.8,35.0] },
];

function findPair(mesh, x, z, start) {
  const p = mesh.geometry.getAttribute('position');
  const corners = Array.from({length:8}, () => new Vector3());
  const center = new Vector3();
  const a = new Vector3(), b = new Vector3();
  for (let i = 0; i+7 < p.count; i+=8) {
    if (start!=null&&i!==start)continue;
    center.set(0,0,0);
    for (let j = 0; j<8; j++) {
      corners[j].fromBufferAttribute(p,i+j).applyMatrix4(mesh.matrixWorld);
      center.addScaledVector(corners[j],1/8);
    }
    if (Math.hypot(center.x-x,center.z-z)>.12) continue;
    // Both quads must really be a crossed tree sharing substantially the same
    // horizontal centre. Fail closed if a future asset changes batching.
    a.copy(corners[0]).add(corners[1]).multiplyScalar(.5);
    b.copy(corners[4]).add(corners[5]).multiplyScalar(.5);
    if (Math.hypot(a.x-b.x,a.z-b.z)>1.5) return null;
    return { start:i, center:center.clone() };
  }
  return null;
}

export function openExteriorRavineWindow(forest, sampleDryGround) {
  if (!forest || typeof sampleDryGround !== 'function') return [];
  if (state.has(forest)) return state.get(forest);
  const result=shiftPairs(forest,groves,sampleDryGround);
  state.set(forest,result);
  return result;
}

export function openExteriorTrailViews(forest, sampleDryGround, walk) {
  if (!forest || typeof sampleDryGround !== 'function' || !walk?.locations?.length) return [];
  if (trailState.has(forest)) return trailState.get(forest);
  const selected=trailGroves.filter(p=>!walk.contains(...p.to,2.1));
  const result=shiftPairs(forest,selected,sampleDryGround);
  trailState.set(forest,result);
  return result;
}

function shiftPairs(forest, pairs, sampleDryGround) {
  forest.updateWorldMatrix(true,true);
  const completed = [];
  const edits = new Map();
  for (const {sector,from,to,start} of pairs) {
    const node = forest.getObjectByName(sector);
    const mesh = node?.children.find(o => o.isMesh && o.material?.isMeshBasicMaterial &&
      (o.material?.name === 'Canopy | original tree and leaf forms' ||
       o.material?.name === 'Understory | original tree and leaf forms'));
    if (!mesh || !mesh.geometry.index) continue;
    const pair = findPair(mesh,...from,start);
    if (!pair) continue;
    const before = sampleDryGround(pair.center.x,pair.center.z);
    const after = sampleDryGround(...to);
    if (!Number.isFinite(before) || !Number.isFinite(after)) continue;
    const delta = new Vector3(to[0]-pair.center.x,after-before,to[1]-pair.center.z);
    if (!edits.has(mesh)) edits.set(mesh,[]);
    edits.get(mesh).push({start:pair.start,delta});
    completed.push({sector,start:pair.start,from:pair.center.toArray(),to:[to[0],after,to[1]]});
  }
  for (const [mesh,changes] of edits) {
    // Keep material, depth, UV, indices, normals, culling policy and the
    // untouched birds-eye forest topology. Only isolated vertices move.
    const old = mesh.geometry;
    const geo = old.clone();
    const p = geo.getAttribute('position');
    const inverse = new Matrix4().copy(mesh.matrixWorld).invert();
    const point = new Vector3();
    for (const {start,delta} of changes) for (let i=start;i<start+8;i++) {
      point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).add(delta).applyMatrix4(inverse);
      p.setXYZ(i,point.x,point.y,point.z);
    }
    p.needsUpdate = true;
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    mesh.geometry = geo;
    // Original geometries emitted for these sectors are unique. Do not
    // dispose an unexpectedly shared geometry in a future source asset.
    let shared = false;
    forest.traverse(o => { if(o !== mesh && o.geometry === old) shared = true; });
    if (!shared) old.dispose();
  }
  return completed;
}

// Detailed mode also includes modeled fronds distinct from the shared tree
// cards. Selectively open the lower crown in a finite southeast pocket. Whole
// disconnected leaf blades are removed, never sliced or made transparent.
export function thinExteriorRavineFronds(forest) {
  if (detailedState.has(forest)) return detailedState.get(forest);
  const stats = [];
  const point = new Vector3();
  const h = 1/Math.sqrt(2);
  forest.updateWorldMatrix(true,true);
  for (const sector of ['Near_jungle_|_03_|_fronds','Near_jungle_|_04_|_fronds']) {
    const mesh = forest.getObjectByName(sector)?.children.find(o => o.isMesh &&
      o.material?.name === 'Authored botanical pigments and ground litter');
    if (!mesh) continue;
    const geo = mesh.geometry, p = geo.attributes.position, index = geo.index;
    if (!index || geo.groups.length > 1 || index.count % 3) continue;
    const roots = new Uint32Array(p.count), sizes = new Uint32Array(p.count);
    for (let i=0;i<p.count;i++) { roots[i]=i; sizes[i]=1; }
    function root(i) {
      while(roots[i]!==i){ roots[i]=roots[roots[i]];i=roots[i]; }
      return i;
    }
    function join(i,j) {
      i=root(i);j=root(j);
      if(i!==j) { if(sizes[i]<sizes[j]) [i,j]=[j,i]; roots[j]=i; sizes[i]+=sizes[j]; }
    }
    for (let i=0;i<index.count;i+=3) {
      const a=index.getX(i);
      join(a,index.getX(i+1));join(a,index.getX(i+2));
    }
    const enclosed = new Uint32Array(p.count);
    for (let i=0;i<p.count;i++) {
      point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
      const x=point.x-8.83,z=point.z-9.55,d=(x+z)*h,l=(x-z)*h;
      if (d<8 || d>23 || point.y<1.5 || point.y>10) continue;
      const width=2.0+.16*d, height=1.27+.10*d;
      const y=point.y-(11.02-.322*d);
      if ((l/width)**2+(y/height)**2<1) enclosed[root(i)]++;
    }
    const keep = [];
    let removedTriangles = 0;
    for (let i=0;i<index.count;i+=3) {
      const a=index.getX(i),r=root(a);
      if (sizes[r]<=90 && enclosed[r]>=sizes[r]*.64) removedTriangles++;
      else keep.push(a,index.getX(i+1),index.getX(i+2));
    }
    if (removedTriangles < 24 || removedTriangles > .10*index.count/3) continue;
    const replacement = geo.clone();
    replacement.setIndex(keep);
    if (geo.groups.length) { replacement.clearGroups();replacement.addGroup(0,keep.length,geo.groups[0].materialIndex); }
    mesh.geometry = replacement;
    let shared = false;
    forest.traverse(o => { if(o !== mesh && o.geometry === geo) shared = true; });
    if (!shared) geo.dispose();
    stats.push({sector,removedTriangles,remainingTriangles:keep.length/3});
  }
  detailedState.set(forest,stats);
  return stats;
}
