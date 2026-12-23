import {galleryNavigation} from './gallery-navigation.js';

// All positions are in metres in glTF coordinates (east +X, up +Y, south +Z).
const BODY_RADIUS = 0.23;
const MAX_RADIUS = .36;
const STEP = BODY_RADIUS * 0.5;
const TAU = Math.PI * 2;
const MAX_RAY = 18;

function wallDistanceSquared(x, z, wall) {
  const [ax, az, bx, bz] = wall;
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2;
}

function boundsDistanceSquared(x, z, box) {
  const dx = x - box.cx;
  const dz = z - box.cz;
  const u = Math.max(0, Math.abs(dx * box.cos - dz * box.sin) - box.hx);
  const v = Math.max(0, Math.abs(dx * box.sin + dz * box.cos) - box.hz);
  return u * u + v * v;
}

// Rectangles use the same clockwise-on-plan yaw as the native equipment register.
function planBox([cx, cz, hx, hz, yaw, top = 2.1, bottom = 0]) {
  return { cx, cz, hx, hz, cos: Math.cos(yaw), sin: Math.sin(yaw), bottom, top };
}

function corners(box) {
  return [[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v]) => [
    box.cx + u * box.hx * box.cos + v * box.hz * box.sin,
    box.cz - u * box.hx * box.sin + v * box.hz * box.cos,
  ]);
}

function isHomePose(delta) {
  return !delta || delta.elements.every((v,i) => Math.abs(v - (i%5===0 ? 1 : 0)) < 1e-6);
}

function overlaps(a,b) {
  const dx = b.cx - a.cx, dz = b.cz - a.cz;
  const cosine = Math.abs(a.cos*b.cos + a.sin*b.sin);
  const sine = Math.abs(a.cos*b.sin - a.sin*b.cos);
  return Math.abs(dx*a.cos - dz*a.sin) < a.hx + b.hx*cosine + b.hz*sine
    && Math.abs(dx*a.sin + dz*a.cos) < a.hz + b.hx*sine + b.hz*cosine
    && Math.abs(dx*b.cos - dz*b.sin) < b.hx + a.hx*cosine + a.hz*sine
    && Math.abs(dx*b.sin + dz*b.cos) < b.hz + a.hx*sine + a.hz*cosine;
}

function wallBox([ax,az,bx,bz,top,thickness = .05], ground) {
  return planBox([(ax+bx)/2,(az+bz)/2,Math.hypot(bx-ax,bz-az)/2 + thickness,
    thickness, Math.atan2(az-bz,bx-ax),top,ground]);
}

function rayIntersectsBox(origin, dir, end, box) {
  const x = origin.x - box.cx, z = origin.z - box.cz;
  let near = 0, far = end;
  for (const [o,d,low,high] of [
    [x*box.cos-z*box.sin, dir.x*box.cos-dir.z*box.sin,-box.hx,box.hx],
    [x*box.sin+z*box.cos, dir.x*box.sin+dir.z*box.cos,-box.hz,box.hz],
    [origin.y,dir.y,box.bottom,box.top],
  ]) {
    if (Math.abs(d)<1e-9) { if (o<low || o>high) return false; continue; }
    const a=(low-o)/d, b=(high-o)/d;
    near=Math.max(near,Math.min(a,b)); far=Math.min(far,Math.max(a,b));
    if (near>far) return false;
  }
  return true;
}

function roofPlane(poly) {
  const [a,b,c] = poly;
  const u = b.map((n,i) => n-a[i]), v = c.map((n,i) => n-a[i]);
  const nx = u[1]*v[2]-u[2]*v[1], ny = u[2]*v[0]-u[0]*v[2], nz = u[0]*v[1]-u[1]*v[0];
  return { poly, nx, ny, nz, offset: nx*a[0]+ny*a[1]+nz*a[2] };
}

function intersectsRoof(origin,rx,ry,rz,dist,roof) {
  const {nx,ny,nz,offset,poly} = roof;
  const div = nx*rx+ny*ry+nz*rz;
  if (Math.abs(div)<1e-8) return false;
  const t = (offset - nx*origin.x-ny*origin.y-nz*origin.z) / div;
  if (t<=0 || t>=dist) return false;
  const x=origin.x+t*rx, z=origin.z+t*rz;
  // The native roof panes are convex. Permit either winding orientation.
  let positive=false,negative=false;
  for (let i=0; i<poly.length; i++) {
    const a=poly[i], b=poly[(i+1)%poly.length];
    const side=(b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]);
    // Adjacent panes are separated by a 24 mm glazing bar. Include its half-width.
    const bar = .024 * Math.hypot(b[0]-a[0], b[2]-a[2]);
    if (side>bar) positive=true;
    if (side< -bar) negative=true;
    if (positive && negative) return false;
  }
  return true;
}

export function navigationFromData(layout, footprints, tables, placedStations = {}) {
  const { groundRadius, balconyY, balconyInner, balconyOuter, walls, landmarks, roofPanels = [] } = layout;
  const groundY = layout.groundY ?? 0;
  const nearestFloor = y => Math.abs(y - groundY) <= Math.abs(y - balconyY) ? groundY : balconyY;
  const sector = TAU / 36;
  let exteriorWalk = null;
  // Installed only after the forest GLB and its matching physical deck are
  // ready. Before then, all original indoor and doorway rules are unchanged.
  function setExteriorWalk(walk) {
    exteriorWalk = walk && [walk.floorAt,walk.raycast,walk.occludes].every(fn => typeof fn === 'function') ? walk : null;
  }
  const gallery = layout.atriumGallery && galleryNavigation(layout.atriumGallery);
  const roof = roofPanels.map(roofPlane);
  const cellSize = 2.4;
  const cells = new Map();
  const key = (x,z) => x + 64*z;
  const originalBenches = Array.isArray(footprints) ? footprints : footprints.benches;
  const benches = [...originalBenches, ...(tables?.extensions ?? [])].map(planBox);
  const stations = new Map(Object.entries(footprints.stations ?? {}).map(([id,row]) =>
    [id, { home: planBox(row), current: null, reserved: null }]));
  const wallBoxes = [...walls, ...(layout.upperWalls ?? [])].map(wall => wallBox(wall, wall[6] ?? groundY));
  const entries = [...(footprints.doorways ?? [])];
  for (const side of [-groundRadius,groundRadius]) {
    entries.push([-layout.doorHalfWidth,side,layout.doorHalfWidth,side],
      [side,-layout.doorHalfWidth,side,layout.doorHalfWidth]);
  }
  const doorways = entries.map(([x0,z0,x1,z1]) => wallBox([x0,z0,x1,z1,2.3,BODY_RADIUS],groundY));
  function indexBox(box) {
    const {cx, cz, cos, sin, hx, hz} = box;
    const ex = Math.abs(cos) * hx + Math.abs(sin) * hz + MAX_RADIUS;
    const ez = Math.abs(sin) * hx + Math.abs(cos) * hz + MAX_RADIUS;
    box.cells = [];
    for (let i = Math.floor((cx-ex)/cellSize); i <= Math.floor((cx+ex)/cellSize); i++) {
      for (let j = Math.floor((cz-ez)/cellSize); j <= Math.floor((cz+ez)/cellSize); j++) {
        const k = key(i,j);
        if (!cells.has(k)) cells.set(k,new Set());
        cells.get(k).add(box);
        box.cells.push(k);
      }
    }
  }
  function unindexBox(box) {
    if (!box) return;
    for (const k of box.cells) {
      const group = cells.get(k);
      group.delete(box);
      if (!group.size) cells.delete(k);
    }
  }
  for (const bench of benches) indexBox(bench);
  for (const [id,record] of stations) {
    record.current = placedStations[id] ? planBox(placedStations[id]) : record.home;
    indexBox(record.current);
  }
  const noBoxes = [];
  const nearby = (x,z) => cells.get(key(Math.floor(x/cellSize),Math.floor(z/cellSize))) ?? noBoxes;
  function apothem(x,z) {
    const angle = Math.atan2(z,x) - (layout.facetNormal ?? 0);
    return Math.hypot(x,z) * Math.cos(angle - sector * Math.round(angle/sector));
  }
  function onLanding(x,z,cushion) {
    const along = Math.max(Math.abs(x), Math.abs(z));
    const across = Math.min(Math.abs(x), Math.abs(z));
    // The open outer leaves project from the jambs. Use the narrow center of
    // each doorway until the visitor is beyond the tips of both leaves.
    const halfWidth = along < groundRadius + 1.1 ? layout.doorHalfWidth : layout.padHalfWidth;
    return along >= groundRadius - .50 && along <= layout.padOuter - cushion && across <= halfWidth - cushion;
  }
  function onDeck(x,z) {
    const r = apothem(x,z);
    return r >= balconyInner && r <= balconyOuter;
  }
  function clearAt(x,z,y,cushion = BODY_RADIUS) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(y)) return false;
    const r = apothem(x,z);
    if (gallery && !gallery.clear(x,z,y,cushion)) return false;
    if (gallery?.floorAt(x,z,y) !== y) {
      if (y === balconyY) {
        const innerMargin=gallery?.atPortal(x,z,cushion) ? 0 : cushion;
        if (r < balconyInner + innerMargin || r > balconyOuter - cushion) return false;
      } else {
        if (y !== groundY || (r > groundRadius - cushion && !onLanding(x,z,cushion))) return false;
        for (const w of walls) if (wallDistanceSquared(x,z,w) < (cushion + (w[5] ?? .05)) ** 2) return false;
      }
    }
    for (const box of nearby(x,z)) {
      if (box.top > y + .001 && box.bottom < y + 1.8 && boundsDistanceSquared(x,z,box) <= cushion*cushion) return false;
    }
    return true;
  }
  function move(current,dx,dz,cushion=BODY_RADIUS) {
    const {x:x0,z:z0} = current;
    if (![x0,z0,dx,dz,current.y].every(Number.isFinite)) return {...spawn};
    let x = x0, z = z0, y = exteriorWalk || gallery
      ? floorAt(x0,z0,current.y,cushion) ?? current.y : nearestFloor(current.y);
    const steps = Math.ceil(Math.hypot(dx,dz) / STEP);
    if (steps > 1024 || !steps) return {x,y,z};
    const sx = dx/steps, sz = dz/steps;
    for (let k = 0; k < steps; k++) {
      function advance(nextX,nextZ){
        if(nextX===x&&nextZ===z)return false;
        const nextY=floorAt(nextX,nextZ,y,cushion);
        // Project analog/head movement onto the deck without letting a
        // diagonal step snap to a disconnected terrace above or below.
        const heightLimit = gallery && (gallery.floorAt(nextX,nextZ,nextY) != null || gallery.floorAt(x,z,y) != null)
          ? .205 : .085+Math.hypot(nextX-x,nextZ-z)*.22;
        if(nextY===null || Math.abs(nextY-y)>heightLimit)return false;
        x=nextX;y=nextY;z=nextZ;return true;
      }
      if(advance(x+sx,z+sz))continue;
      if(exteriorWalk?.slideAlongEdge&&apothem(x,z)>groundRadius+.50&&!onLanding(x,z,0)){
        const slide=exteriorWalk.slideAlongEdge(x,z,y,sx,sz,cushion);
        if(slide&&advance(slide.x,slide.z))continue;
        // Settle up to (never beyond) a closed edge rather than stopping a
        // whole input sample early. Never use axis-biased sliding outdoors.
        for(const f of [.5,.25,.125])if(advance(x+sx*f,z+sz*f))break;
        break;
      }
      if(!advance(x+sx,z)&&!advance(x,z+sz))break;
    }
    return {x,y,z};
  }
  function occluded(x,y,z,allowOutdoors=false) {
    const a = apothem(x,z);
    if (a > groundRadius && !onLanding(x,z,0) &&
        (!allowOutdoors || exteriorWalk?.occludes(x,y,z))) return true;
    if (gallery?.railAt(x,y,z)) return true;
    if (y >= balconyY && y <= balconyY + 1.05 && Math.abs(a-balconyInner) < .11 && !gallery?.atPortal(x,z,0)) return true;
    for (const w of walls) {
      if (y >= groundY && y <= w[4] && wallDistanceSquared(x,z,w) < ((w[5] ?? .05)+.035) ** 2) return true;
    }
    for (const b of nearby(x,z)) {
      if (y >= b.bottom && y < b.top && boundsDistanceSquared(x,z,b) <= .0001) return true;
    }
    return false;
  }
  function touchesSupport({x,y,z},radius) {
    const nearBox = box => {
      const dy=Math.max(0,box.bottom-y,y-box.top);
      return boundsDistanceSquared(x,z,box)+dy*dy <= radius*radius;
    };
    const outdoor=exteriorWalk?.floorAt(x,z,y,0);
    if ((Math.abs(y-groundY)<=radius&&(!exteriorWalk||apothem(x,z)<=groundRadius||onLanding(x,z,0))) ||
        (Number.isFinite(outdoor)&&Math.abs(y-outdoor)<=radius) ||
        (onDeck(x,z)&&Math.abs(y-balconyY)<=radius)) return true;
    if (gallery?.railAt(x,y,z,radius) || Math.abs((gallery?.floorAt(x,z,y) ?? Infinity)-y)<=radius) return true;
    if (wallBoxes.some(nearBox)) return true;
    const facade=Math.abs(apothem(x,z)-groundRadius);
    if (facade<=radius && y>=groundY && !onLanding(x,z,0)) return true;
    for (const box of nearby(x,z)) if (nearBox(box)) return true;
    return false;
  }
  function raycastLanding(origin,direction) {
    if (![origin?.x,origin?.y,origin?.z,direction?.x,direction?.y,direction?.z].every(Number.isFinite)) return null;
    const length = Math.hypot(direction.x,direction.y,direction.z);
    if (length < .0001 || direction.y >= -.0001) return null;
    const rx = direction.x/length, ry = direction.y/length, rz = direction.z/length;
    if(exteriorWalk || gallery){
      const ray={x:rx,y:ry,z:rz};
      const candidates=[];
      for(const y of [balconyY,groundY]){
        const distance=(y-origin.y)/ry;
        if(distance<.015||distance>MAX_RAY)continue;
        const x=origin.x+distance*rx,z=origin.z+distance*rz;
        if(clearAt(x,z,y))candidates.push({x,y,z,distance});
      }
      const indoor=gallery?.raycast(origin,ray,MAX_RAY);
      if(indoor && clearAt(indoor.x,indoor.z,indoor.y))candidates.push(indoor);
      const outside=exteriorWalk?.raycast(origin,ray,MAX_RAY,BODY_RADIUS);
      if(outside&&apothem(outside.x,outside.z)>groundRadius+.5)candidates.push(outside);
      candidates.sort((a,b)=>a.distance-b.distance);
      for(const {x,y,z,distance} of candidates){
        // Neither the old balcony floor nor the greenhouse glazing becomes
        // permeable just because rays can now resolve targets outdoors.
        if (blocksGrab(origin,ray,distance)) return null;
        const n=Math.ceil(distance/.075);
        for(let j=1;j<n;j++){
          const h=distance*j/n;
          if(occluded(origin.x+rx*h,origin.y+ry*h,origin.z+rz*h,true))return null;
        }
        return {x,y,z};
      }
      return null;
    }
    for (const y of [balconyY,groundY]) {
      const distance = (y-origin.y) / ry;
      if (distance < .015 || distance > MAX_RAY) continue;
      const x = origin.x + distance*rx, z = origin.z + distance*rz;
      if (y === balconyY && !onDeck(x,z)) continue;
      if (!clearAt(x,z,y)) return null;
      if (origin.y > layout.roofY - .12 && roof.some(p=>intersectsRoof(origin,rx,ry,rz,distance,p))) return null;
      const n = Math.ceil(distance/.06);
      for (let j=1; j<n; j++) {
        const h = distance*j/n;
        if (occluded(origin.x+rx*h,origin.y+ry*h,origin.z+rz*h)) return null;
      }
      return {x,y,z};
    }
    return null;
  }
  function teleport(current,x,z,preferredY=current.y) {
    const y = floorAt(x,z,preferredY);
    if (y===null) return null;
    // Use the body position again on release. The actual controller ray is tested separately.
    const origin={x:current.x,y:current.y+1.5,z:current.z};
    const hit=raycastLanding(origin,{x:x-origin.x,y:y-origin.y,z:z-origin.z});
    return hit && (!(exteriorWalk || gallery) || Math.hypot(hit.x-x,hit.z-z)<.13 && Math.abs(hit.y-y)<.13) ? hit : null;
  }
  function floorAt(x,z,preferredY=groundY,cushion=BODY_RADIUS) {
    const added = gallery?.floorAt(x,z,preferredY);
    if (added != null && clearAt(x,z,added,cushion)) return added;
    const floor = nearestFloor(preferredY);
    if(clearAt(x,z,floor,cushion))return floor;
    if(!exteriorWalk||!Number.isFinite(preferredY)||apothem(x,z)<=groundRadius+.50)return null;
    const result=exteriorWalk.floorAt(x,z,preferredY,cushion);
    return Number.isFinite(result)?result:null;
  }
  // A hit on an instrument behind a cleanroom pane must not select it, even
  // though transparent window geometry is deliberately excluded from equipment picking.
  function blocksGrab(origin, direction, distance) {
    if (!Number.isFinite(distance)) return true;
    const end = distance - .003;
    if (end <= 0) return false;
    if (gallery && (gallery.raycast(origin,direction,end) || gallery.blocksGuards(origin,direction,end))) return true;
    if (wallBoxes.some(wall => rayIntersectsBox(origin,direction,end,wall))) return true;
    const dy = direction.y * end;
    if (Math.max(origin.y,origin.y+dy) >= layout.roofY-.12 &&
        Math.min(origin.y,origin.y+dy) <= (layout.roofYMax ?? layout.roofY)+.12 &&
        roof.some(p => intersectsRoof(origin,direction.x,direction.y,direction.z,end,p))) return true;
    if (Math.abs(direction.y) > 1e-8) {
      const t = (balconyY-origin.y)/direction.y;
      if (t>0 && t<end && onDeck(origin.x+t*direction.x,origin.z+t*direction.z)) return true;
    }
    // The convex lower facade is solid except for its four open doorways. A
    // segment with both endpoints inside cannot cross any exterior window.
    const tx=origin.x+direction.x*end, tz=origin.z+direction.z*end;
    if (apothem(origin.x,origin.z) > groundRadius || apothem(tx,tz) > groundRadius) {
      for (let i=0;i<36;i++) {
        const a=(layout.facetNormal ?? 0)+i*sector, nx=Math.cos(a), nz=Math.sin(a);
        const dot=direction.x*nx+direction.z*nz;
        if (Math.abs(dot)<1e-8) continue;
        const t=(groundRadius-origin.x*nx-origin.z*nz)/dot;
        if (t<=0 || t>=end) continue;
        const x=origin.x+t*direction.x, z=origin.z+t*direction.z;
        if (Math.abs(z*nx-x*nz) > groundRadius*Math.tan(sector/2)+.002) continue;
        const y=origin.y+t*direction.y;
        if (y<groundY || y>3 || !onLanding(x,z,0)) return true;
      }
    }
    return false;
  }

  function blocksWallControl(origin, direction, distance, targetId) {
    if (blocksGrab(origin, direction, distance)) return true;
    if (benches.some(box => rayIntersectsBox(origin, direction, distance, box))) return true;
    // In the installed layout the 06-07 meter sits inside empty space
    // in the broad 13-03 envelope. This one sightline is checked against
    // the actual meshes in probe-clearance. Never exempt a moved pair.
    const approved=(id,x,z,yaw)=>{
      const b=stations.get(id)?.current;
      return b&&Math.hypot(b.cx-x,b.cz-z,b.cos-Math.cos(yaw),b.sin-Math.sin(yaw))<1e-5;
    };
    const open=targetId==='06-07'&&approved('06-07',-10.1774,3.1543,1.87134)&&approved('13-03',-10.8485,3.5855,.27677);
    for (const station of stations.values()) {
      if(open&&station===stations.get('13-03'))continue;
      if (station.current && rayIntersectsBox(origin, direction, distance, station.current)) return true;
    }
    return false;
  }

  function transformedStation(home,m) {
    const x=home.cx, y=(home.bottom+home.top)/2, z=home.cz;
    const dx=m[0]*x+m[4]*y+m[8]*z+m[12];
    const dy=m[1]*x+m[5]*y+m[9]*z+m[13];
    const dz=m[2]*x+m[6]*y+m[10]*z+m[14];
    // Project the station's own horizontal X axis to retain its authored yaw.
    const ux=m[0]*home.cos-m[8]*home.sin, uz=m[2]*home.cos-m[10]*home.sin;
    const yaw=Math.hypot(ux,uz) > 1e-7 ? Math.atan2(-uz,ux) : Math.atan2(home.sin,home.cos);
    const halfHeight=(home.top-home.bottom)/2;
    return planBox([dx,dz,home.hx,home.hz,yaw,dy+halfHeight,dy-halfHeight]);
  }
  function setStationPose(id, nativeBounds, delta, phase) {
    const record=stations.get(id);
    if (!record || phase==='update') return;
    unindexBox(record.current);
    if (phase==='begin') {
      record.reserved = record.current;
      record.current = null;
      return;
    }
    record.reserved = null;
    record.current = isHomePose(delta) ? record.home : transformedStation(record.home,delta.elements);
    indexBox(record.current);
  }

  // The hand can rotate freely during inspection. On release the instrument
  // stands on its original base, snapped to the floor, mezzanine or a worktop.
  function constrainStationPlacement(id, nativeBounds, delta, feet) {
    const record=stations.get(id);
    if (!record) return false;
    const home=record.home, proposed=transformedStation(home,delta.elements);
    // Releasing a freshly picked station without moving it preserves its exact
    // authored pose, including legacy placements close to a door jamb.
    if (record.reserved === home && isHomePose(delta)) {
      return delta;
    }
    const {cx,cz}=proposed;
    if (![cx,cz,proposed.bottom].every(Number.isFinite)) return false;
    const outline=corners(proposed);
    let bottom=nearestFloor(proposed.bottom);
    if (bottom===balconyY) {
      if (outline.some(([x,z]) => !onDeck(x,z))) return false;
    } else {
      if (outline.some(([x,z]) => apothem(x,z)>groundRadius-.06)) return false;
      if (doorways.some(door => overlaps(proposed,door))) return false;
      if (tables && tables.supportsOutline(outline)) {
        bottom = .9; // every approved work surface is 0.9 m high
      } else {
        for (const bench of benches) {
          if (!overlaps(proposed,bench)) continue;
          if (tables || outline.some(([x,z]) => boundsDistanceSquared(x,z,bench)>.015**2)) return false;
          bottom=bench.top;
        }
      }
    }
    const top=bottom+home.top-home.bottom;
    if (wallBoxes.some(wall => top > wall.bottom && bottom < wall.top && overlaps(proposed,wall))) return false;
    if (feet && feet.y+1.8>bottom && feet.y<top &&
        boundsDistanceSquared(feet.x,feet.z,proposed)<BODY_RADIUS**2) return false;
    if (landmarks.some(p => p.y+1.8>bottom && p.y<top &&
        boundsDistanceSquared(p.x,p.z,proposed)<BODY_RADIUS**2)) return false;
    for (const [otherId,other] of stations) {
      const box=other.current ?? other.reserved;
      if (id!==otherId && box && box.bottom<top-.002 && box.top>bottom+.002 && overlaps(proposed,box)) return false;
    }
    const yaw=Math.atan2(proposed.sin,proposed.cos)-Math.atan2(home.sin,home.cos);
    const pose=delta.clone().makeRotationY(yaw), m=pose.elements;
    m[12]=cx-m[0]*home.cx-m[8]*home.cz;
    m[13]=bottom-home.bottom;
    m[14]=cz-m[2]*home.cx-m[10]*home.cz;
    return pose;
  }
  const valid = landmarks.filter(p=>clearAt(p.x,p.z,p.y ?? groundY));
  const spawn = valid.find(p=>p.id==='hall') ?? valid[0];
  if (!spawn) throw new Error('The palace has no walkable entry point.');
  return { spawn, landmarks:valid, move, teleport, floorAt, touchesSupport, raycastLanding, blocksGrab, blocksWallControl, setStationPose, constrainStationPlacement, setExteriorWalk };
}

export async function loadNavigationData(assetBase) {
  const base = String(assetBase || '/assets/crystal-palace-vr').replace(/\/?$/, '/');
  const [layout,footprints] = await Promise.all(['navigation.json','equipment-footprints.json'].map(async file => {
    const response = await fetch(base+file+'?v=atrium1');
    if (!response.ok) throw new Error('Unable to load palace navigation ('+response.status+').');
    return response.json();
  }));
  return {layout,footprints};
}

export async function createNavigation(assetBase, extraFootprints = {}) {
  const {layout,footprints} = await loadNavigationData(assetBase);
  const roomFootprints = {...footprints, stations:{...footprints.stations, ...extraFootprints}};
  return {...navigationFromData(layout, roomFootprints), layout, footprints:roomFootprints};
}
