import { Body, Box, Broadphase, ConvexPolyhedron, Cylinder, ObjectCollisionMatrix, Vec3, World } from 'cannon-es';
import { Matrix4, Vector3 } from 'three';
import { EASY_LIFT_KG, MAX_LIFT_KG } from './equipment-masses.js';

const STEP = 1 / 120;
const GRAVITY = 9.81;
const UP = new Vec3(0,1,0);
const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x));
const wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
const yawOf = q => 2*Math.atan2(q.y,q.w);

// Usually just one hand or a small falling stack is active among several
// hundred static panes, benches and sleeping instruments. Visit each potential
// pair from its awake side so moving a cup costs O(colliders), not O(colliders²).
class AwakeBodyBroadphase extends Broadphase {
  collisionPairs(world, left, right) {
    for (const a of world.bodies) {
      if (a.type!==Body.DYNAMIC || a.sleepState===Body.SLEEPING) continue;
      for (const b of world.bodies) {
        if (a===b || (b.type===Body.DYNAMIC && b.sleepState!==Body.SLEEPING && b.id<a.id)) continue;
        if (this.needBroadphaseCollision(a,b)) this.doBoundingBoxBroadphase(a,b,left,right);
      }
    }
  }
}

function fixedBox(world,x,y,z,hx,hy,hz,yaw=0,group=1,mask=-1) {
  const body = new Body({mass:0, position:new Vec3(x,y,z),
    shape:new Box(new Vec3(hx,hy,hz)), collisionFilterGroup:group, collisionFilterMask:mask});
  body.quaternion.setFromAxisAngle(UP,yaw);
  world.addBody(body);
}

// Glass panes and gallery sectors are convex in plan. Exact plan outlines keep
// the balcony opening clear and avoid invisible rectangular corners on the roof.
function fixedSlab(world,points,depth) {
  const center = new Vec3();
  for (const [x,y,z] of points) {center.x+=x;center.y+=y;center.z+=z;}
  center.scale(1/points.length,center);
  center.y -= depth/2; // Center the convex body inside its two faces, including tilted roof panes.
  const top = points.map(([x,y,z]) => new Vec3(x-center.x,y-center.y,z-center.z));
  const area = top.reduce((sum,v,i) => {
    const next=top[(i+1)%top.length]; return sum+v.x*next.z-next.x*v.z;
  },0);
  if (area>0) top.reverse();
  const n=top.length, indices=top.map((_,i)=>i);
  const vertices=top.concat(top.map(v=>new Vec3(v.x,v.y-depth,v.z)));
  const faces=[indices,indices.map(i=>2*n-1-i)];
  for (let i=0;i<n;i++) {
    const j=(i+1)%n;
    faces.push([i,n+i,n+j,j]);
  }
  world.addBody(new Body({mass:0,position:center,shape:new ConvexPolyhedron({vertices,faces})}));
}

function buildRoom(world,layout,footprints) {
  const floor = layout.groundY ?? 0, radius = layout.groundRadius, outer = layout.padOuter ?? radius+2;
  fixedBox(world,0,floor-.4,0,outer+.4,.4,outer+.4);
  const segment=Math.PI/36;
  const door=layout.doorHalfWidth ?? .68, pad=layout.padHalfWidth ?? door+.5;
  function facade(angle,from,to,bottom,top) {
    const a=(from+to)/2, nx=Math.cos(angle), nz=Math.sin(angle);
    fixedBox(world,nx*radius-a*nz,(bottom+top)/2,nz*radius+a*nx,
      (to-from)/2,(top-bottom)/2,.055,Math.PI/2-angle);
  }
  for (let i=0;i<36;i++) {
    const a=(layout.facetNormal ?? 0)+i*2*segment;
    const half=radius*Math.tan(segment);
    if (i%9===0) {
      facade(a,-half,-door,floor,17);facade(a,door,half,floor,17);
      facade(a,-door,door,2.5,17);
      const nx=Math.cos(a),nz=Math.sin(a),mid=(radius+outer)/2;
      // The four door pads are the outer walkable limits of the simulation.
      for (const side of [-pad,pad]) {
        fixedBox(world,nx*mid-nz*side,2,nz*mid+nx*side,(outer-radius)/2,2,.025,-a);
      }
      fixedBox(world,nx*(outer+.025),2,nz*(outer+.025),pad,2,.025,Math.PI/2-a);
    } else facade(a,-half,half,floor,17);
    const corners=[];
    for (const [r,t] of [[layout.balconyInner,-1],[layout.balconyOuter,-1],[layout.balconyOuter,1],[layout.balconyInner,1]]) {
      const rr=r/Math.cos(segment);
      corners.push([rr*Math.cos(a+t*segment),layout.balconyY,rr*Math.sin(a+t*segment)]);
    }
    fixedSlab(world,corners,.16);
  }
  for (const [ax,az,bx,bz,top,thickness=.025,bottom=floor] of [...(layout.walls ?? []), ...(layout.upperWalls ?? [])]) {
    fixedBox(world,(ax+bx)/2,(bottom+top)/2,(az+bz)/2,Math.hypot(bx-ax,bz-az)/2,
      (top-bottom)/2,Math.max(.025,thickness),Math.atan2(az-bz,bx-ax));
  }
  if (layout.atriumGallery) {
    for (const {corners,depth} of layout.atriumGallery.slabs) fixedSlab(world,corners,depth);
    for (const {p:[x,y,z],r,h} of layout.atriumGallery.posts) fixedBox(world,x,y+h/2,z,r,h/2,r);
    for (const {a,b} of layout.atriumGallery.rails) {
      const dx=b[0]-a[0], dz=b[2]-a[2];
      fixedBox(world,(a[0]+b[0])/2,(a[1]+b[1])/2+.52,(a[2]+b[2])/2,Math.hypot(dx,dz)/2,.50,.021,Math.atan2(-dz,dx));
    }
  }
  for (const pane of layout.roofPanels ?? []) fixedSlab(world,pane,.05);
  for (const [x,z,hx,hz,yaw,top,bottom=0] of footprints.benches ?? []) {
    const bench=new Body({mass:0,position:new Vec3(x,top,z)});
    bench.quaternion.setFromAxisAngle(UP,yaw);
    const slab=Math.min(.085,top-bottom);
    bench.addShape(new Box(new Vec3(hx,slab/2,hz)),new Vec3(0,-slab/2,0));
    const leg=(top-bottom-slab)/2;
    if (leg>0) for (const sx of [-1,1]) for (const sz of [-1,1]) {
      const h=Math.min(.027,hx/3,hz/3);
      bench.addShape(new Box(new Vec3(h,leg,h)),new Vec3(sx*(hx-h),-slab-leg,sz*(hz-h)));
    }
    world.addBody(bench);
  }
  // Preserve the entrance lane for heavy cabinets, even when layout editing.
  // This group is invisible to portable items and other static colliders.
  for (const [ax,az,bx,bz] of footprints.doorways ?? []) {
    fixedBox(world,(ax+bx)/2,1.15,(az+bz)/2,Math.hypot(bx-ax,bz-az)/2+.15,
      1.15,.23,Math.atan2(az-bz,bx-ax),4,2);
  }
  for (const side of [-radius,radius]) {
    fixedBox(world,side,1.2,0,.27,1.2,door,0,4,2);
    fixedBox(world,0,1.2,side,door,1.2,.27,0,4,2);
  }
}

function handling(kg) {
  const heavy=kg>MAX_LIFT_KG+1e-9;
  if (heavy) return {heavy,speed:clamp(.68*Math.sqrt(MAX_LIFT_KG/kg),.055,.68),gain:3.2};
  const effort=clamp((kg-EASY_LIFT_KG)/(MAX_LIFT_KG-EASY_LIFT_KG),0,1);
  return {heavy,speed:3.3-2.7*effort,gain:17-12*effort};
}

export function createPalacePhysics({layout,footprints,defaultPoses={},onPose=()=>{}}) {
  const world=new World({gravity:new Vec3(0,-GRAVITY,0),allowSleep:true});
  world.broadphase=new AwakeBodyBroadphase();
  world.collisionMatrix=new ObjectCollisionMatrix();
  world.collisionMatrixPrevious=new ObjectCollisionMatrix();
  world.solver.iterations=14;
  // Cannon 0.20 limits friction impulses directly in the Gauss-Seidel
  // solver. Convert the per-second normal force to a per-step impulse.
  // Each upright box has four coplanar corner contacts sharing that load.
  world.frictionGravity=new Vec3(0,-GRAVITY*STEP/4,0);
  world.defaultContactMaterial.friction=.38;
  world.defaultContactMaterial.restitution=0;
  world.defaultContactMaterial.contactEquationStiffness=2e8;
  buildRoom(world,layout,footprints);
  const records=new Map();
  const target=new Vector3(), delta=new Matrix4();
  let accumulator=0;
  // Navigation handles the visitor walking around stations. This upright body
  // handles the reverse case of a cabinet being pulled back into the visitor.
  const player=new Body({mass:0,shape:new Cylinder(.23,.23,1.65,12),
    position:new Vec3(0,-10,0),collisionFilterGroup:4,collisionFilterMask:2});
  world.addBody(player);
  function setPlayerPosition(feet) {
    const y=feet.y+.825;
    if (player.position.x===feet.x && player.position.y===y && player.position.z===feet.z) return;
    player.position.set(feet.x,y,feet.z);
    player.aabbNeedsUpdate=true;
    world.broadphase.dirty=true;
  }

  function register(id,native,kg,anchored=false) {
    if (records.has(id)) return false;
    if (!Number.isFinite(kg) || kg<=0) throw new TypeError('Invalid equipment mass for '+id);
    const [x0,y0,z0,x1,y1,z1]=native;
    const f=footprints.stations?.[id] ?? [(x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,0,y1,y0];
    const [x,z,hx,hz,yaw,top,bottom]=f;
    const home=new Vector3(x,(top+bottom)/2,z);
    const grip=handling(kg);
    const body=new Body({mass:anchored?0:kg, position:new Vec3(home.x,home.y,home.z),
      shape:new Box(new Vec3(Math.max(.008,hx),Math.max(.008,(top-bottom)/2),Math.max(.008,hz))),
      collisionFilterGroup:grip.heavy?2:1, collisionFilterMask:grip.heavy?-1:3,
      sleepSpeedLimit:.045,sleepTimeLimit:.4,linearDamping:.08,angularDamping:.5});
    body.quaternion.setFromAxisAngle(UP,yaw);
    // Cabinet and prop poses in the shared lab store yaw. Keep roll and pitch
    // upright through contacts while retaining angular inertia around the vertical.
    body.invInertia.x=body.invInertia.z=0;
    body.angularFactor.set(0,1,0);
    body.updateInertiaWorld(true);
    world.addBody(body);
    body.sleep();
    records.set(id,{id,body,home,yaw,grip,anchored,hold:null,active:false,ceiling:home.y});
    return true;
  }

  function emit(r,settled) {
    const theta=wrap(yawOf(r.body.quaternion)-r.yaw);
    delta.makeRotationY(theta);
    target.copy(r.home).applyMatrix4(delta);
    delta.setPosition(r.body.position.x-target.x,r.body.position.y-target.y,r.body.position.z-target.z);
    onPose(r.id,delta,settled);
  }

  // Cannon can leave a sleeping box suspended when its support is taken away
  // slowly. Wake touching layers above the old footprint, including a whole stack.
  function wakeStack(r) {
    r.body.updateAABB();
    const below=r.body.aabb;
    for (const e of records.values()) {
      if (e===r || e.anchored || e.body.sleepState!==Body.SLEEPING) continue;
      const b=e.body;
      if (b.aabbNeedsUpdate) b.updateAABB();
      const top=b.aabb;
      if (Math.abs(top.lowerBound.y-below.upperBound.y)>.025 ||
          top.lowerBound.x>=below.upperBound.x-.002 || top.upperBound.x<=below.lowerBound.x+.002 ||
          top.lowerBound.z>=below.upperBound.z-.002 || top.upperBound.z<=below.lowerBound.z+.002) continue;
      b.wakeUp();e.active=true;wakeStack(e);
    }
  }

  function setPose(id,m) {
    const r=records.get(id);
    if (!r) return;
    target.copy(r.home).applyMatrix4(m);
    const theta=r.yaw+Math.atan2(m.elements[8],m.elements[0]);
    if (r.body.position.distanceSquared(target)>1e-10 || Math.abs(wrap(yawOf(r.body.quaternion)-theta))>1e-5) wakeStack(r);
    r.body.position.set(target.x,target.y,target.z);
    r.body.quaternion.setFromAxisAngle(UP,theta);
    r.body.aabbNeedsUpdate=true;
    world.broadphase.dirty=true;
    r.hold=null;r.active=false;r.dirty=false;r.ceiling=target.y;
    r.body.allowSleep=true;
    r.body.force.setZero();r.body.torque.setZero();
    r.body.previousPosition.copy(r.body.position);r.body.interpolatedPosition.copy(r.body.position);
    r.body.previousQuaternion.copy(r.body.quaternion);r.body.interpolatedQuaternion.copy(r.body.quaternion);
    r.body.sleep();
  }

  function begin(id) {
    const r=records.get(id);
    if (!r || r.anchored || r.hold) return false;
    const b=r.body;
    r.hold={position:b.position.clone(),yaw:yawOf(b.quaternion),start:b.position.clone(),
      rotation:b.quaternion.clone(),velocity:b.velocity.clone(),spin:b.angularVelocity.clone(),wasActive:r.active};
    r.ceiling=b.position.y;
    b.wakeUp();b.allowSleep=false;r.active=true;
    wakeStack(r);
    return true;
  }
  function move(id,m) {
    const r=records.get(id);
    if (!r?.hold) return;
    target.copy(r.home).applyMatrix4(m);
    const yaw=r.yaw+Math.atan2(m.elements[8],m.elements[0]);
    if (r.hold.position.distanceSquared(target)>1e-6 || Math.abs(wrap(yaw-r.hold.yaw))>.005) wakeStack(r);
    r.hold.position.set(target.x,target.y,target.z);
    r.hold.yaw=yaw;
  }
  function release(id) {
    const r=records.get(id);
    if (!r?.hold) return;
    r.hold=null;r.body.allowSleep=true;r.body.wakeUp();
  }
  function cancel(id) {
    const r=records.get(id), h=r?.hold;
    if (!h) return;
    const b=r.body;
    wakeStack(r);
    b.position.copy(h.start);b.quaternion.copy(h.rotation);b.aabbNeedsUpdate=true;
    b.allowSleep=true;r.hold=null;r.active=h.wasActive;r.ceiling=h.start.y;
    if (r.active) {b.wakeUp();b.velocity.copy(h.velocity);b.angularVelocity.copy(h.spin);}
    else b.sleep();
    world.broadphase.dirty=true;
    emit(r,false);
  }

  function steer(r) {
    const {body:b,hold:h,grip}=r;
    const dx=h.position.x-b.position.x, dz=h.position.z-b.position.z;
    const dy=grip.heavy?0:h.position.y-b.position.y;
    const factor=Math.min(grip.gain,grip.speed/Math.max(1e-8,Math.hypot(dx,dy,dz)));
    const accel=grip.heavy?6:15;
    // A grounded hand must overcome Coulomb friction even at the low speed
    // cap of a large cabinet. Velocity feedback still tapers the push to rest.
    const response=grip.heavy?Math.max(20,accel/grip.speed):grip.gain;
    const change=(error,v)=>clamp((error*factor-v)*response,-accel,accel);
    b.force.x+=b.mass*change(dx,b.velocity.x);
    b.force.z+=b.mass*change(dz,b.velocity.z);
    if (!grip.heavy) b.force.y+=b.mass*(GRAVITY+change(dy,b.velocity.y));
    const turn=clamp(wrap(h.yaw-yawOf(b.quaternion))*grip.gain,-grip.speed,grip.speed);
    b.angularVelocity.y+=(turn-b.angularVelocity.y)*(1-Math.exp(-grip.gain*STEP));
  }

  function step() {
    let awake=false;
    for (const r of records.values()) {
      if (r.hold) steer(r);
      if (r.active || r.body.sleepState!==Body.SLEEPING && !r.anchored) awake=true;
    }
    if (!awake) return;
    world.step(STEP);
    for (const r of records.values()) {
      if (r.anchored) continue;
      const b=r.body;
      if (b.sleepState!==Body.SLEEPING) r.active=true;
      if (!r.active) continue;
      if (r.grip.heavy && b.position.y>r.ceiling+.001) {
        b.position.y=r.ceiling+.001;b.velocity.y=Math.min(0,b.velocity.y);b.aabbNeedsUpdate=true;
      }
      if (b.position.y<(layout.groundY??0)-2 || Math.hypot(b.position.x,b.position.z)>(layout.padOuter??layout.groundRadius+2)+2) {
        const [x,y,z,a]=defaultPoses[r.id]??[0,0,0,0];setPose(r.id,new Matrix4().makeRotationY(a).setPosition(x,y,z));emit(r,true);continue;
      }
      r.dirty=true;
      if (b.sleepState===Body.SLEEPING) {r.active=false;r.ceiling=b.position.y;}
    }
  }
  function update(dt) {
    // Use the same fixed time step at desktop and headset refresh rates, with
    // bounded catch-up after recentering or a browser tab interruption.
    if (!Number.isFinite(dt) || dt<=0) return;
    accumulator+=Math.min(dt,.1);
    while(accumulator+1e-10>=STEP) {step();accumulator-=STEP;}
    for (const r of records.values()) {
      if (r.dirty) {r.dirty=false;emit(r,!r.active);}
    }
  }
  function dispose() {
    for (const b of [...world.bodies]) world.removeBody(b);
    records.clear();
  }
  return {register,setPose,setPlayerPosition,begin,move,release,cancel,update,dispose};
}
