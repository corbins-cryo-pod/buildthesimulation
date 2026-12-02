import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { createEquipmentTargets } from '../src/lib/crystal-palace/equipment-targets.js';

const v = (x,y,z) => new Vector3(x,y,z);
const definitions = { '01-01': {
  slide: { type:'slide', label:'Slide', pivot:[0,0,0], axis:[1,0,0], min:0, max:1 },
  lever: { type:'hinge', label:'Lever', pivot:[0,1,0], axis:[0,1,0], min:0, max:Math.PI },
} };
function station(id='01-01', x=0, withParts=false) {
  const tile = new Group(), node = new Group();
  Object.assign(node.userData, {equipmentId:id,equipmentLabel:id,equipmentBounds:[x-.5,-.5,-.5,x+1.4,1.2,.6]});
  tile.add(node);
  const add = (parent, x,y,z, extent) => {
    const mesh = new Mesh(new BoxGeometry(extent,extent,extent),new MeshBasicMaterial());
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  };
  add(node,x,0,0,.8);
  if (withParts) for (const [key,pos] of [['slide',[x,0,.49]],['lever',[x+1,1,0]]]) {
    const part = new Group();
    part.name = key;
    part.userData.equipmentPart = key;
    node.add(part);
    add(part,...pos,.15);
  }
  return {tile,node};
}
const verticalRay = (x,y) => new Raycaster(v(x,y,3),v(0,0,-1),0,7);
const pickStation = (targets, x, y) => targets.pick(verticalRay(x,y), {wholeStation:true});
const translated = (session,x,y,z) => new Matrix4().makeTranslation(x,y,z).multiply(session.object.matrixWorld);

test('held station survives tile replacement, two controllers move different instruments, cancellation and reset are independent',() => {
  const phases=[];
  const targets = createEquipmentTargets({definitions,onStationTransform:(id,bounds,delta,phase)=>phases.push([id,phase])});
  const a=station(), b=station('01-02',4), high=station();
  targets.register(a.tile); targets.register(b.tile);
  const hitA=pickStation(targets,0,0), hitB=pickStation(targets,4,0);
  const left=targets.begin(hitA), right=targets.begin(hitB);
  assert.equal(targets.begin(hitA),null);
  left.update(translated(left,2,0,0));
  a.tile.visible = false;
  targets.register(high.tile);
  assert.equal(high.node.matrix.elements[12],2);
  assert.equal(pickStation(targets,0,0),null);
  right.update(translated(right,1,0,0)); right.cancel();
  assert.equal(b.node.matrix.elements[12],0);
  targets.unregister(high.tile); a.tile.visible = true;
  left.release();
  assert.equal(pickStation(targets,2,0).stationId,'01-01');
  assert.equal(targets.reset('01-01'),true);
  assert.equal(pickStation(targets,0,0).stationId,'01-01');
  assert(phases.some(([id,phase])=>id==='01-02'&&phase==='cancel'));
});

test('part intersections honor fixed geometry occlusion, whole-station override and bounded sliding',() => {
  let wall=false;
  const targets=createEquipmentTargets({definitions,occluded:()=>wall});
  const {tile,node}=station('01-01',0,true);targets.register(tile);
  const ray=verticalRay(0,0);
  assert.equal(targets.pick(ray,{wholeStation:true}).id,'01-01');
  wall=true;assert.equal(targets.pick(ray),null);wall=false;
  const hit=targets.pick(ray);
  assert.equal(hit.id,'01-01/slide');
  const session=targets.begin(hit);
  const desired=translated(session,4,1,0); session.update(desired,hit.point.clone().add(v(4,1,0)));
  assert.equal(node.getObjectByName('slide').matrix.elements[12],1);
  assert.equal(node.getObjectByName('slide').matrix.elements[13],0);
  assert.ok(node.matrix.equals(new Matrix4()),'operating a slide must leave its cabinet fixed');
  session.release();
  assert.equal(targets.pick(verticalRay(1,0)).partId,'slide');
  targets.reset(hit.id);
  assert.equal(node.getObjectByName('slide').matrix.elements[12],0);
});

test('hinge survives wrist passing 180 degrees and follows station rotation',() => {
  const targets=createEquipmentTargets({definitions});
  const {tile,node}=station('01-01',0,true);targets.register(tile);
  const stationHit=targets.pick(verticalRay(0,0),{wholeStation:true});
  const whole=targets.begin(stationHit);
  // Rotate about the authored world origin with the pivot matrix as input.
  whole.update(new Matrix4().makeRotationY(Math.PI/2).multiply(whole.object.matrixWorld));whole.release();
  const start=v(1,1,0).applyMatrix4(node.matrix);
  const partSession=targets.begin({stationId:'01-01',partId:'lever',point:start});
  for(const angle of [60,120,178,184]){
    const next=v(1,0,0).applyAxisAngle(v(0,1,0),angle*Math.PI/180).add(v(0,1,0)).applyMatrix4(node.matrix);
    partSession.update(partSession.object.matrixWorld,next);
  }
  const tip=v(1,1,0).applyMatrix4(node.getObjectByName('lever').matrix);
  assert(tip.distanceTo(v(-1,1,0))<1e-6);
  partSession.release();targets.dispose();
});

test('placement may settle a station or restore its previous pose when release is rejected',() => {
  let allowed=true;
  const targets=createEquipmentTargets({definitions,constrainRelease:()=>allowed?new Matrix4().makeTranslation(2,0,0):false});
  const {tile,node}=station();targets.register(tile);
  const hold=targets.begin(pickStation(targets,0,0));hold.update(translated(hold,2,3,0));hold.release();
  assert.equal(node.matrix.elements[13],0);assert.equal(node.matrix.elements[12],2);
  allowed=false;
  const again=targets.begin(pickStation(targets,2,0));again.update(translated(again,3,2,0));again.release();
  assert.equal(node.matrix.elements[12],2);
});

test('a body hit cannot initiate a station grab without an explicit move selection', () => {
  const targets = createEquipmentTargets({definitions});
  const {tile} = station('01-01', 0, true);
  targets.register(tile);
  const ray = verticalRay(.25,0);
  assert.equal(targets.pick(ray), null);
  assert.equal(targets.pick(ray, {preview:true}), null);
  assert.equal(targets.begin({stationId:'01-01', partId:null, point:v(.25,0,.4)}), null);
  const move = targets.begin(targets.pick(ray, {wholeStation:true}));
  assert.ok(move);
  move.cancel();
  targets.dispose();
});

test('the nearest fixed casing blocks a grip on the same instrument or on one behind it', () => {
  const targets = createEquipmentTargets({definitions});
  const instrument = station('01-01', 0, true);
  const handle = instrument.node.getObjectByName('slide');
  handle.position.z = -.98;
  targets.register(instrument.tile);
  const front = verticalRay(0,0);
  const back = new Raycaster(v(0,0,-3),v(0,0,1),0,7);
  assert.equal(targets.pick(back).partId, 'slide');
  for (const preview of [false, true]) assert.equal(targets.pick(front, {preview}), null);

  const other = station('01-02');
  other.tile.position.z = -1.5;
  // Equipment bounds are supplied in room coordinates, including the tile transform.
  other.node.userData.equipmentBounds = [-.5,-.5,-2,.5,.5,-1];
  targets.register(other.tile);
  for (const preview of [false, true]) assert.equal(targets.pick(back, {preview}), null);
  assert.equal(targets.pick(back, {wholeStation:true}).stationId, '01-02');
  targets.dispose();
});

test('the hover label and grip press use the same visible casing to occlude a control when detail levels differ', () => {
  const targets = createEquipmentTargets({definitions});
  const rear = station('01-01', 0, true);
  const overview = station('01-02');
  const detailed = station('01-02');
  overview.tile.userData.equipmentCell = 'test-cell';
  for (const variant of [overview, detailed]) {
    variant.tile.position.z = 1.5;
    variant.node.userData.equipmentBounds = [-.5,-.5,1,1.2,.5,2];
    targets.register(variant.tile);
  }
  targets.register(rear.tile);
  overview.tile.visible = false;
  const ray = verticalRay(0,0);
  overview.node.children[0].position.x = .6;
  for (const preview of [false,true]) assert.equal(targets.pick(ray,{preview}), null);

  detailed.node.children[0].position.x = .6;
  overview.node.children[0].position.x = 0;
  for (const preview of [false,true]) assert.equal(targets.pick(ray,{preview})?.id, '01-01/slide');
  targets.dispose();
});
