// Continuous beds on both sides of the garden circuit, with deeper colonies
// out on the banks. Distances are metres from the actual graded path.
import { Color, DoubleSide, Group, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three';
import { fernBankNames, makeFernBankSpecimen } from './exterior-hillside-botany.js';
import { understoryNames, makeUnderstorySpecimen } from './exterior-understory.js';
import { habitatNames, makeHabitatSpecimen } from './exterior-habitats.js';
import { banana, cycad } from './exterior-midstory.js';
import { juvenilePalm, makePalmMaterial, PALM_SPECIMENS } from './exterior-palms.js';
import { admitsExteriorVolume } from './exterior-sightlines.js';
import { inRavineClearing } from './exterior-clearing.js';

const TAU = 2 * Math.PI, UP = new Vector3(0, 1, 0);
const random = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

function specimen(name, geometry) {
  const p = geometry.attributes.position;
  geometry.computeBoundingBox();
  let radius = 0;
  for (let i = 0; i < p.count; i++) radius = Math.max(radius, Math.hypot(p.getX(i), p.getZ(i)));
  return {name, geometry, radius, bottom:geometry.boundingBox.min.y, top:geometry.boundingBox.max.y, sites:[]};
}

function register(detailed) {
  const entries = new Map();
  function add(id, name, geometry) { entries.set(id, specimen(name, geometry)); }
  const bank = ['treeFern','ridgeCycad','elephantEar','trailingFans','redGinger'];
  bank.forEach((id, i) => add(id, fernBankNames[i], makeFernBankSpecimen(i, detailed)));
  const floor = ['pinnateFern','prayer','shingle','ginger'];
  floor.forEach((id, i) => add(id, understoryNames[i], makeUnderstorySpecimen(i, detailed)));
  const shade = ['begonia','rootFern','nest','bromeliad','orchid'];
  shade.forEach((id, i) => add(id, habitatNames[i], makeHabitatSpecimen(i, detailed)));
  add('banana', 'Banana fans', banana(detailed));
  add('cycad', 'Cycad rosettes', cycad(detailed));
  for (const palm of PALM_SPECIMENS) add(palm.id, palm.common, juvenilePalm(palm, detailed));
  return entries;
}

// Neighboring plants recur in colonies. The mix changes around bends, with
// accents of red ginger, copper begonia and glaucous palms at irregular intervals.
const colonies = [
  ['prayer','elephantEar','pinnateFern','redGinger'],
  ['shingle','bromeliad','rootFern','ginger'],
  ['begonia','treeFern','trailingFans','elephantEar'],
  ['pinnateFern','ridgeCycad','nest','prayer'],
  ['trailingFans','ginger','bromeliad','begonia'],
];
const accents = ['treeFern','redGinger','banana','elephantEar','cycad','ridgeCycad','nest'];
const rockGarden = ['bromeliad','begonia','shingle','rootFern','pinnateFern','prayer','trailingFans'];

export function createPerimeterGarden({sampleSoil, walk, detailed}) {
  const group = new Group();
  group.name = 'Palace garden | inner border, outer border and hillside drifts';
  const extras = {monstera:[], grass:[]};
  const route = walk?.group.userData.walkStats?.routes.find(r => r.id === 'Garden circuit');
  const stats = {plants:0, triangles:0, forms:{}, inner:0, outer:0, epiphytes:0};
  group.userData.perimeterGarden = stats;
  if (!route?.nodes.length || typeof sampleSoil !== 'function') return {group, extras};
  const specimens = register(detailed), occupied = new Map();
  const coord = (x,z) => Math.floor(x / 1.5) + Math.floor(z / 1.5) * 65536;
  const used = (x,z,spacing) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const bucket = occupied.get(coord(x + i * 1.5,z + j * 1.5));
      if (bucket?.some(p => Math.hypot(p.x-x,p.z-z) < (spacing + p.spacing) * .5)) return true;
    }
    return false;
  };

  // The deck's spatial index includes nearby segments and all branches.
  // Sampling the entire crown rim also protects wide blades at deck junctions.
  function clearsDeck(x,z,radius) {
    if (walk.contains(x,z,.20 + Math.min(radius,1))) return false;
    if (radius < .85) return true;
    for (let i=0;i<12;i++) {
      const a=i*TAU/12;
      if (walk.contains(x+radius*Math.cos(a),z+radius*Math.sin(a),.20)) return false;
    }
    return true;
  }

  const q = new Quaternion(), normal = new Vector3(), rotation = new Quaternion();
  const size = new Vector3(), position = new Vector3();
  function place(id, x, z, width, rise, side, rand) {
    const model = specimens.get(id);
    const radius = (model?.radius ?? (id === 'monstera' ? 1.75 : .55)) * width;
    const h = sampleSoil(x,z);
    if (!Number.isFinite(h)) return false;
    const dx=.13, hx=sampleSoil(x+dx,z), hz=sampleSoil(x,z+dx);
    if (!Number.isFinite(hx) || !Number.isFinite(hz)) return false;
    const gx=(hx-h)/dx, gz=(hz-h)/dx, slope=Math.hypot(gx,gz);
    const creeping=id==='shingle'||id==='trailingFans';
    if (slope > (creeping ? 2.7 : 1.85)) return false;
    const height=(model?.top ?? 1.4)*rise, bottom=(model?.bottom ?? 0)*rise;
    const tilt=creeping ? Math.atan(slope) : 0;
    const reach=radius+Math.max(height,-bottom)*Math.sin(tilt);
    const drop=radius*Math.sin(tilt);
    if (!clearsDeck(x,z,reach) || !admitsExteriorVolume(x,h+bottom-drop-.035,z,reach,height-bottom+2*drop+.07)) return false;
    const spacing=Math.max(.27,Math.min(1.4,radius*.94));
    if (used(x,z,spacing)) return false;

    const key=coord(x,z);
    if (!occupied.has(key)) occupied.set(key,[]);
    occupied.get(key).push({x,z,spacing});
    const yaw=rand()*TAU;
    q.setFromAxisAngle(UP,yaw);
    if (creeping) q.premultiply(rotation.setFromUnitVectors(UP,normal.set(-gx,1,-gz).normalize()));
    position.set(x,h-.013,z);
    if (model) {
      const matrix=new Matrix4().compose(position,q,size.set(width,rise,width));
      const light=.85+.31*rand(), warm=rand();
      const color=new Color().setRGB(light*(.89+.12*warm),light*(1.03+.04*warm),light*(.94+.12*(1-warm)));
      model.sites.push({matrix,color});
    } else {
      extras[id].push({x,y:h,z,scale:width});
    }
    stats[side]++;
    return true;
  }

  for (const [i, node] of route.nodes.entries()) {
    // One planting pocket every several degrees. Interpolate the real circuit
    // for each candidate, so beds follow its changing width at each compass point.
    if (i%3) continue;
    const rand=random(0x74ade8 + i*45751), neighbor=route.nodes[(i+3)%route.nodes.length];
    const mix=colonies[(Math.floor(i/8)+Math.floor(i/19))%colonies.length];
    for (const side of ['inner','outer','hillside']) {
      const inner=side==='inner', hill=side==='hillside';
      const count=inner?7:hill?5:9;
      for (let j=0;j<count;j++) {
        const wasPalm=!inner && j===0 && (hill ? i%6===0 : i%9===0);
        let id=mix[(j+Math.floor(i/3))%mix.length];
        if (wasPalm) id=PALM_SPECIMENS[(Math.floor(i/(hill?6:9))+(hill?4:0))%PALM_SPECIMENS.length].id;
        else if (!inner && j===1) id=accents[Math.floor(i/3)%accents.length];
        else if (j===2 && i%6===0) id='monstera';
        else if (j===3 && i%6===0) id='grass';
        else if (inner && j===0 && i%9===0) id=PALM_SPECIMENS[Math.floor(i/9)%7].id;
        else if (inner && j%3===0) id=rockGarden[(i/3+j)%rockGarden.length];
        for (let attempt=0;attempt<12;attempt++) {
          const t=rand(), cx=node[0]+(neighbor[0]-node[0])*t, cz=node[2]+(neighbor[2]-node[2])*t;
          const center=Math.hypot(cx,cz);
          const edge=inner?15.68+rand()*(center-1.12-15.68):
            center+(hill?4.7+rand()*8.5:1.25+rand()*4.1);
          const x=cx*edge/center,z=cz*edge/center;
          const model=specimens.get(id);
          // A wide, low crown fits the inner bed and leaves the long downhill
          // view open. On the outer bank, alternating taller clumps create depth.
          const w=inner?.36+rand()*.47:hill?1.06+rand()*.84:.77+rand()*.72;
          const targetWidth=w*(j===1&&!inner?1.29:1);
          const width=model ? Math.min(targetWidth/model.radius,2.15) : id==='monstera'?targetWidth*.66:targetWidth;
          const maxHeight=inner?1.15:inRavineClearing(x,z)?2.2:hill?4:3;
          const rise=Math.min(width*(.88+.25*rand()),maxHeight/(model?.top??1.4));
          if (place(id,x,z,width,rise,inner?'inner':'outer',rand)) break;
        }
      }
    }
  }

  // The real nursery palms also provide woody hosts around the circuit. Seat
  // orchids directly on their trunk surface, below the crown and above soil.
  const orchid=specimens.get('orchid'), hit=new Vector3();
  for (const palm of PALM_SPECIMENS) {
    const host=specimens.get(palm.id), barkPoint=host.geometry.userData.epiphyteAnchor;
    for (const [i,site] of host.sites.entries()) {
      if (i%2) continue;
      hit.fromArray(barkPoint).applyMatrix4(site.matrix);
      const s=.42+.11*(i%3);
      if (!clearsDeck(hit.x,hit.z,orchid.radius*s) || !admitsExteriorVolume(hit.x,hit.y,hit.z,orchid.radius*s,orchid.top*s)) continue;
      const m=new Matrix4().compose(hit,q.setFromAxisAngle(UP,i*2.4),size.setScalar(s));
      orchid.sites.push({matrix:m,color:site.color});
      stats.epiphytes++;
    }
  }

  const foliage=new MeshLambertMaterial({name:'Garden | folded tropical foliage',vertexColors:true,side:DoubleSide});
  const palmLeaf=makePalmMaterial();
  for (const model of specimens.values()) {
    if (!model.sites.length) { model.geometry.dispose(); continue; }
    const mat=model.geometry.attributes.palmScatter ? palmLeaf : foliage;
    const mesh=new InstancedMesh(model.geometry,mat,model.sites.length);
    mesh.name=model.name;
    for (const [i,site] of model.sites.entries()) {
      mesh.setMatrixAt(i,site.matrix);
      mesh.setColorAt(i,site.color);
    }
    mesh.receiveShadow=true;
    mesh.computeBoundingSphere();
    group.add(mesh);
    stats.forms[model.name]=mesh.count;
    stats.plants+=mesh.count;
    stats.triangles+=mesh.count*model.geometry.index.count/3;
  }
  for (const [name, plants] of Object.entries(extras)) {
    stats.forms[name]=plants.length;
    stats.plants+=plants.length;
  }
  return {group,extras};
}
