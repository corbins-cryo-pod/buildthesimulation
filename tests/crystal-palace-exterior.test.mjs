import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Box3, Matrix4, Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createRefinedExterior, EXTERIOR_VIEWS, UMBRELLA_ANCHOR } from '../src/lib/crystal-palace/exterior-scene.js';

import { inRavineClearing } from '../src/lib/crystal-palace/exterior-clearing.js';
import { navigationFromData } from '../src/lib/crystal-palace/palace-navigation.js';
import { createApprovedPalaceLayout } from '../src/lib/crystal-palace/table-layout.js';

const root = new URL('../', import.meta.url);
const publicAsset = p => new URL('public/models/crystal-palace-vr/'+p, root);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(() => ({ name: 'exterior-test-geometry-only', loadTexture: async () => new Texture() }));

async function loadForest(detailed) {
  // Use the release inputs, not a local Astro-generated file.
  const readPart = i => readFile(new URL(
    'payloads/crystal-palace-forest/forest-detail-part-0'+i+'.bin', root));
  const bytes = detailed ? Buffer.concat(await Promise.all([1,2,3,4,5,6,7].map(readPart))) :
    await readFile(publicAsset('forest.glb'));
  return (await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength), '')).scene;
}

function landscapeSnapshot(scene) {
  const meshes = [];
  scene.traverse(o => {
    if (o.isMesh) {
      const terrainWindow = ['Canopy__sector_3','Canopy__sector_4',
        'Near_jungle_|_03_|_fronds','Near_jungle_|_04_|_fronds'].includes(o.parent?.name);
      meshes.push([o.uuid, o.visible, terrainWindow ? 'crossed tree silhouettes' : o.geometry.uuid, o.castShadow]);
    }
  });
  return meshes;
}

function canopyCardSnapshot(scene) {
  const out = new Map();
  for (const sector of ['Canopy__sector_3','Canopy__sector_4']) {
    const o=scene.getObjectByName(sector).children.find(o=>o.isMesh);
    const {geometry,material}=o;
    const positions=geometry.attributes.position;
    const worldPoints=Array.from({length:positions.count},(_,i)=>
      new Vector3().fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld));
    out.set(sector,{positions:worldPoints,
      uv:geometry.attributes.uv.array.slice(),indices:geometry.index.array.slice(), material});
  }
  return out;
}

// Sample world-space geometry rather than trusting a placement counter. A
// valid far layer must cross every compass wedge, as must the closer plants.
function occupiedSectors(root) {
  const sectors = new Set();
  const matrix = new Matrix4(), world = new Matrix4();
  const point = new Vector3();
  function add(x, z) {
    if (Math.hypot(x,z) > 15.18) {
      sectors.add((Math.floor((Math.atan2(z,x) + Math.PI/8) / (Math.PI/4)) + 8) % 8);
    }
  }
  root.traverse(o => {
    if (!o.isMesh) return;
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i,matrix);
        world.multiplyMatrices(o.matrixWorld,matrix);
        point.setFromMatrixPosition(world);
        add(point.x,point.z);
      }
    } else {
      const positions = o.geometry.attributes.position;
      for (let i = 0; i < positions.count; i += Math.max(1,Math.floor(positions.count/900))) {
        point.fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld);
        add(point.x,point.z);
      }
    }
  });
  return sectors;
}

function clipsDoorVolume(o) {
  const matrix = new Matrix4(), world = new Matrix4();
  const bounds = new Box3(), positions = o.geometry.attributes.position;
  const point = new Vector3();
  o.geometry.computeBoundingBox();
  for (let i = 0; i < o.count; i++) {
    o.getMatrixAt(i,matrix);
    world.multiplyMatrices(o.matrixWorld,matrix);
    bounds.copy(o.geometry.boundingBox).applyMatrix4(world);
    if (bounds.max.y < -.035 || bounds.min.y > 3.0) continue;
    if (bounds.min.x > 17.4 || bounds.max.x < -17.4 ||
        bounds.min.z > 17.4 || bounds.max.z < -17.4) continue;
    for (let j = 0; j < positions.count; j++) {
      point.fromBufferAttribute(positions,j).applyMatrix4(world);
      const r = Math.hypot(point.x,point.z);
      if (point.y >= -.035 && point.y <= 3 && (r < 15.18 ||
          (r < 17.40 && Math.min(Math.abs(point.x),Math.abs(point.z)) < 1.177))) return true;
    }
  }
  return false;
}

for (const detailed of [false,true]) {
  test('refined exterior integrates with the released '+(detailed?'detailed':'lightweight')+' landscape', async () => {
    const forest = await loadForest(detailed);
    const before = landscapeSnapshot(forest);
    const cards = canopyCardSnapshot(forest);
    const errors = [];
    const { group, sampleHeight, sampleDryGround } = createRefinedExterior(forest, {
      detailed, report: (name, error) => errors.push(name+': '+error),
    });
    assert.deepEqual(errors, []);
    assert.equal(group.children.length, 12, 'all existing and new relief/planting layers mount');
    assert.deepEqual(landscapeSnapshot(forest), before, 'terrain, water, all source nodes and non-target geometries remain intact');
    assert.equal(group.userData.ravineWindow.length, 3, 'the basin opening moved exactly three source tree pairs');
    assert.equal(group.userData.ravineFronds.length,detailed ? 1 : 0);
    for(const {removedTriangles,remainingTriangles} of group.userData.ravineFronds) {
      assert.ok(removedTriangles > 100 && removedTriangles < .10*remainingTriangles,
        'only a small fraction of the modeled leaf blades were pruned');
    }
    for (const [sector,base] of cards) {
      const moved = new Set([...group.userData.ravineWindow,...group.userData.forestEdgeTrees].filter(x=>x.sector===sector)
        .flatMap(({start})=>Array.from({length:8},(_,i)=>i+start)));
      const now = canopyCardSnapshot(forest).get(sector);
      assert.equal(now.material,base.material);
      assert.deepEqual(now.uv,base.uv);
      assert.deepEqual(now.indices,base.indices);
      const mesh=forest.getObjectByName(sector).children.find(o=>o.isMesh);
      const colors=mesh.geometry.attributes.color;
      assert.ok(mesh.material.vertexColors && colors?.count===now.positions.length);
      for(let i=0;i<base.positions.length;i+=8) {
        const foot=now.positions[i].clone().lerp(now.positions[i+1],.5);
        assert.ok(!inRavineClearing(foot.x,foot.z),'tall tree cards are outside the terrace clearing');
        assert.ok(colors.getX(i)>colors.getZ(i));
        assert.ok(colors.getY(i+2)>colors.getY(i)*2,'the crown has a greener, brighter tint than the trunk');
        const rise=now.positions[i+2].y-foot.y;
        const originalFoot=base.positions[i].clone().lerp(base.positions[i+1],.5);
        if(moved.has(i))continue;
        assert.ok(foot.distanceTo(originalFoot)<.001,'height changes keep the trunk grounded');
        if(Math.hypot(foot.x,foot.z)>59)assert.ok(rise>(base.positions[i+2].y-originalFoot.y)*1.14);
        for(let j=0;j<8;j++)assert.ok(Math.hypot(now.positions[i+j].x-base.positions[i+j].x,
          now.positions[i+j].z-base.positions[i+j].z)<.001,'unmoved cards retain their horizontal shape');
      }
    }
    const r = 25 / Math.SQRT2;
    assert.ok(sampleHeight(-r,-r) > sampleHeight(r,r) + 8, 'the uphill view stays higher than the southeast drop');
    assert.ok(Number.isFinite(sampleDryGround(UMBRELLA_ANCHOR.x,UMBRELLA_ANCHOR.z)));
    group.updateMatrixWorld(true);
    for (const layer of group.children.slice(4,7)) {
      assert.equal(occupiedSectors(layer).size, 8, layer.name + ' reaches all eight 45-degree sectors');
    }
    assert.ok(occupiedSectors(group.children[7]).size >= 4, 'rooted wood breaks up terrain in multiple sectors');
    const vertex = new Vector3();
    let meshes = 0, faces = 0, approachClips = 0;
    group.traverse(o => {
      assert.ok(!o.isLight);
      if (!o.isMesh) return;
      assert.ok(!o.castShadow, 'decorations must not add to the sun/moon shadow pass');
      const { geometry } = o;
      assert.ok(geometry?.attributes?.position?.count > 0);
      const position = geometry.attributes.position;
      faces += (geometry.index?.count ?? position.count)/3*(o.isInstancedMesh?o.count:1);
      if (o.isInstancedMesh) {
        assert.ok(!clipsDoorVolume(o), o.name + ' stays out of door landings');
      } else {
        for (let i = 0; i < position.count; i++) {
          vertex.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);
          assert.ok(Number.isFinite(vertex.lengthSq()), 'positions are finite');
          const {x,y,z} = vertex;
          if (y < -.035 || y > 3.0) continue;
          const r = Math.hypot(x,z);
          if (r < 15.18 || (r < 17.40 && Math.min(Math.abs(x),Math.abs(z)) < 1.177)) approachClips++;
        }
      }
      meshes++;
    });
    assert.equal(approachClips, 0, 'new decorations do not enter the hall or low door landings');
    assert.ok(meshes >= 12 && meshes <= 49, 'habitats use a bounded number of batches: '+meshes);
    assert.ok(faces > 1000 && faces <= (detailed ? 270000 : 155000), 'exterior additions fit the geometry budget: '+faces);

    // Keep the real cascade legible from the existing balcony overlook.
    // Sample points on the falling water (not horizontal pools) in both GLBs.
    const layout = JSON.parse(await readFile(publicAsset('navigation.json'),'utf8'));
    const {x,y,z} = layout.landmarks.find(p=>p.id==='waterfall');
    const eye = new Vector3(x,y+1.62,z), ray = new Raycaster();
    const first = new Vector3(), b = new Vector3(), c = new Vector3(), normal = new Vector3();
    const tree = group.children.find(o=>o.userData.canopyStats);
    assert.ok(tree);
    // Coarsely cull entire meshes here. Far foliage is behind the falls and
    // should not need an expensive per-instance ray test against each sample.
    const infillMeshes = [];
    for (const layer of group.children.slice(4)) layer.traverse(o => {
      if (!o.isMesh) return;
      const bounds = new Box3().setFromObject(o);
      infillMeshes.push({o,bounds});
    });
    const rayEnd = new Vector3();
    let waterSamples=0, newOcclusions=0, infillSamples=0, infillOcclusions=0;
    forest.updateMatrixWorld(true);
    forest.traverse(o=>{
      if (!o.isMesh || !/forest water|cascade film/i.test(o.material?.name ?? '')) return;
      const p=o.geometry.attributes.position, indices=o.geometry.index;
      const read=(out,i)=>out.fromBufferAttribute(p,indices?indices.getX(i):i).applyMatrix4(o.matrixWorld);
      for (let i=0; i<(indices?.count ?? p.count)/3; i+=detailed?39:13) {
        read(first,3*i); read(b,3*i+1); read(c,3*i+2);
        const m=first.clone().add(b).add(c).multiplyScalar(1/3);
        if (m.x<=-16 || m.x>=-7 || m.z<=-26 || m.z>=-16 || m.y<=1) continue;
        normal.crossVectors(b.sub(first),c.sub(first)).normalize();
        if (Math.abs(normal.y)>=.6) continue;
        const d=m.sub(eye), distance=d.length();
        waterSamples++;
        ray.set(eye,d.normalize()); ray.far=distance-.10;
        if (ray.intersectObject(tree,true).length) newOcclusions++;
        if (waterSamples % 4 === 1) {
          infillSamples++;
          if (infillMeshes.some(({o,bounds}) =>
            ray.ray.intersectBox(bounds,rayEnd) &&
            (bounds.containsPoint(eye) || rayEnd.distanceTo(eye) <= ray.far) &&
            ray.intersectObject(o,false).length)) infillOcclusions++;
        }
      }
    });
    assert.ok(waterSamples>40,'the ray set includes actual falling water');
    assert.ok(newOcclusions<=waterSamples*.015,
      'the umbrella geometry stays outside the principal waterfall sightline');
    assert.ok(infillSamples >= 10 && infillOcclusions <= infillSamples * .08,
      `the new forest leaves the falling water readable (${infillOcclusions}/${infillSamples} sampled rays obscured)`);
  });
}

test('the new exterior viewpoints use clear original pads and balcony in the furnished release', async () => {
  const get = async path => JSON.parse(await readFile(new URL(path, root)));
  const [layout, footprints, controls, ownerLayout] = await Promise.all([
    'public/models/crystal-palace-vr/navigation.json',
    'public/models/crystal-palace-vr/equipment-footprints.json',
    'src/lib/crystal-palace/control-viewpoints.json',
    'src/lib/crystal-palace/approved-furniture-layout.json',
  ].map(get));
  const plan = createApprovedPalaceLayout(footprints, layout, controls, ownerLayout);
  const nav = navigationFromData(layout, plan.sourceFootprints, plan, plan.revisedFootprints.stations);
  const original = new Set(nav.landmarks.map(p=>p.id));
  for (const view of EXTERIOR_VIEWS) {
    assert.ok(!original.has(view.id), 'view id is distinct from the existing laboratory locations');
    assert.equal(nav.floorAt(view.x,view.z,view.y), view.y);
    const r = Math.hypot(view.x,view.z);
    if (view.y === layout.balconyY) {
      assert.ok(r > layout.balconyInner && r < layout.balconyOuter);
      assert.ok(view.pitch < 0, 'the new ravine lookout looks down rather than through the canopy');
    } else {
      assert.ok(Math.min(Math.abs(view.x),Math.abs(view.z)) < layout.padHalfWidth);
      assert.ok(r > layout.groundRadius);
    }
  }
});

test('new garden deck routes retain a terrain floor but reject procedural plant roots', async ()=>{
  const forest=await loadForest(false);
  const {group,walk,sampleHeight,samplePlantableGround}=createRefinedExterior(forest,{detailed:false,walking:true});
  assert.ok(walk.locations.length>=4);
  assert.deepEqual(group.userData.gardenViewOpenings.map(x=>x.start).sort((a,b)=>a-b),[240,3272,3280]);
  for(const p of walk.locations) {
    assert.ok(walk.contains(p.x,p.z));
    assert.ok(Number.isFinite(sampleHeight(p.x,p.z)));
    assert.equal(samplePlantableGround(p.x,p.z),null);
  }
});
