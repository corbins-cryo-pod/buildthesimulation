// All positions are in metres in glTF coordinates (east +X, up +Y, south +Z).
const BODY_RADIUS = 0.23;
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

export function navigationFromData(layout, footprints) {
  const { groundRadius, balconyY, balconyInner, balconyOuter, walls, landmarks, roofPanels = [] } = layout;
  const groundY = layout.groundY ?? 0;
  const nearestFloor = y => Math.abs(y - groundY) <= Math.abs(y - balconyY) ? groundY : balconyY;
  const sector = TAU / 36;
  const roof = roofPanels.map(roofPlane);
  const cellSize = 2.4;
  const cells = new Map();
  const key = (x,z) => x + 64*z;
  for (const [cx, cz, hx, hz, yaw, top = 2.1] of footprints) {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const box = { cx, cz, hx, hz, cos, sin, top };
    const ex = Math.abs(cos) * hx + Math.abs(sin) * hz + BODY_RADIUS;
    const ez = Math.abs(sin) * hx + Math.abs(cos) * hz + BODY_RADIUS;
    for (let i = Math.floor((cx-ex)/cellSize); i <= Math.floor((cx+ex)/cellSize); i++) {
      for (let j = Math.floor((cz-ez)/cellSize); j <= Math.floor((cz+ez)/cellSize); j++) {
        const k = key(i,j);
        if (!cells.has(k)) cells.set(k,[]);
        cells.get(k).push(box);
      }
    }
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
    if (y === balconyY) return r >= balconyInner + cushion && r <= balconyOuter - cushion;
    if (y !== groundY || (r > groundRadius - cushion && !onLanding(x,z,cushion))) return false;
    for (const w of walls) if (wallDistanceSquared(x,z,w) < (cushion + (w[5] ?? .05)) ** 2) return false;
    for (const box of nearby(x,z)) if (boundsDistanceSquared(x,z,box) <= cushion * cushion) return false;
    return true;
  }
  function move(current,dx,dz) {
    const {x:x0,z:z0} = current;
    const y = nearestFloor(current.y);
    if (![x0,z0,dx,dz,current.y].every(Number.isFinite)) return {...spawn};
    let x = x0, z = z0;
    const steps = Math.ceil(Math.hypot(dx,dz) / STEP);
    if (steps > 1024 || !steps) return {x,y,z};
    const sx = dx/steps, sz = dz/steps;
    for (let k = 0; k < steps; k++) {
      if (clearAt(x+sx,z+sz,y)) { x += sx; z += sz; }
      else if (clearAt(x+sx,z,y)) x += sx;
      else if (clearAt(x,z+sz,y)) z += sz;
      else break;
    }
    return {x,y,z};
  }
  function occluded(x,y,z) {
    const a = apothem(x,z);
    if (a > groundRadius && !onLanding(x,z,0)) return true;
    if (y >= balconyY && y <= balconyY + 1.05 && Math.abs(a-balconyInner) < .11) return true;
    for (const w of walls) {
      if (y >= groundY && y <= w[4] && wallDistanceSquared(x,z,w) < ((w[5] ?? .05)+.035) ** 2) return true;
    }
    if (y >= groundY && nearby(x,z).some(b => y < b.top && boundsDistanceSquared(x,z,b) <= .0001)) return true;
    return false;
  }
  function raycastLanding(origin,direction) {
    if (![origin?.x,origin?.y,origin?.z,direction?.x,direction?.y,direction?.z].every(Number.isFinite)) return null;
    const length = Math.hypot(direction.x,direction.y,direction.z);
    if (length < .0001 || direction.y >= -.0001) return null;
    const rx = direction.x/length, ry = direction.y/length, rz = direction.z/length;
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
    const y = nearestFloor(preferredY);
    if (!clearAt(x,z,y)) return null;
    // Use the body position again on release. The actual controller ray is tested separately.
    const origin={x:current.x,y:current.y+1.5,z:current.z};
    return raycastLanding(origin,{x:x-origin.x,y:y-origin.y,z:z-origin.z});
  }
  function floorAt(x,z,preferredY=groundY) {
    const floor = nearestFloor(preferredY);
    return clearAt(x,z,floor) ? floor : null;
  }
  const valid = landmarks.filter(p=>clearAt(p.x,p.z,nearestFloor(p.y)));
  const spawn = valid.find(p=>p.id==='hall') ?? valid[0];
  if (!spawn) throw new Error('The palace has no walkable entry point.');
  return { spawn, landmarks:valid, move, teleport, floorAt, raycastLanding };
}

export async function createNavigation(assetBase) {
  const base = String(assetBase || '/assets/crystal-palace-vr').replace(/\/?$/, '/');
  const [layout,footprints] = await Promise.all(['navigation.json','obstacles.json'].map(async file => {
    const response = await fetch(base+file);
    if (!response.ok) throw new Error('Unable to load palace navigation ('+response.status+').');
    return response.json();
  }));
  return navigationFromData(layout,footprints);
}
