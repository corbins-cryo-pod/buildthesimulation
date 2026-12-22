/**
 * One-axis geometric thought experiment for a traced graft cell and a model
 * host bundle. All coordinates and radii are in µm. See graft.md for limits.
 */
export function parseSWC(text) {
  const nodes = new Map()
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  let soma
  let line = 0
  for (const raw of text.split(/\r?\n/)) {
    line++
    const row = raw.split('#', 1)[0].trim()
    if (!row) continue
    const fields = row.split(/\s+/).slice(0, 7).map(Number)
    const [id, type, x, y, z, radius, parent] = fields
    if (fields.length < 7 || !fields.every(Number.isFinite) ||
        ![id, type, parent].every(Number.isInteger) ||
        nodes.has(id) || id === parent || radius < 0) {
      throw new Error('Invalid SWC record on line ' + line)
    }
    const node = {id, type, p: [x,y,z], radius, parent}
    nodes.set(id,node)
    if (type === 1 && (!soma || (soma.parent >= 0 && parent < 0))) soma = node
    for (let i=0; i<3; i++) {
      low[i] = Math.min(low[i], node.p[i])
      high[i] = Math.max(high[i], node.p[i])
    }
  }
  if (!soma) throw new Error('SWC has no type 1 soma')
  const origin = soma.p
  for (const node of nodes.values()) {
    node.p = node.p.map((v,i) => v - origin[i])
  }
  const segments = []
  for (const node of nodes.values()) {
    if (node.parent < 0) continue
    const parent = nodes.get(node.parent)
    if (!parent) throw new Error('Missing SWC parent for node ' + node.id)
    segments.push([node.type, parent.p, node.p, parent.radius, node.radius])
  }
  return {radius:soma.radius, spans:high.map((v,i) => v - low[i]), segments}
}

function randomSource(seed) {
  // Independent generators for static anatomy and sprout motion.
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let h = Math.imul(state ^ (state >>> 15), 1 | state)
    h ^= h + Math.imul(h ^ (h >>> 7), 61 | h)
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296
  }
}

function makeBundle(gap, rand) {
  const fibers = []
  const tau = 2*Math.PI
  const wave = tau*rand()
  for (const [n, r] of [[3,15], [8,38], [13,63]]) {
    const phase = tau*rand()
    for (let i=0; i<n; i++) {
      const a = phase + (i + 0.2*(rand()-0.5))*tau/n
      const radius = r + 4*(rand()-0.5)
      const y = radius*Math.cos(a), z = radius*Math.sin(a)
      const offset = tau*rand()
      const fiber = []
      for (let t=0; t<=500; t+=25) {
        const common = wave + tau*t/310, individual = offset + tau*t/180
        fiber.push([gap+t, y + 3*Math.sin(common) + 1.5*Math.cos(individual),
          z + 3*Math.cos(common) + 1.5*Math.sin(individual)])
      }
      fibers.push(fiber)
    }
  }
  return fibers
}

const clamp = x => Math.max(0,Math.min(1,x))

// Exact minimum between two finite straight segments, including endpoints,
// parallel segments and a point-like tip at the first visit.
function distance2(p,q,a,b,witness) {
  const ux=q[0]-p[0], uy=q[1]-p[1], uz=q[2]-p[2]
  const vx=b[0]-a[0], vy=b[1]-a[1], vz=b[2]-a[2]
  const wx=p[0]-a[0], wy=p[1]-a[1], wz=p[2]-a[2]
  const U=ux*ux+uy*uy+uz*uz, V=vx*vx+vy*vy+vz*vz
  const B=ux*vx+uy*vy+uz*vz, D=ux*wx+uy*wy+uz*wz, E=vx*wx+vy*wy+vz*wz
  const det=U*V-B*B
  let s=0, t=0
  if (!U) t=V ? clamp(E/V) : 0
  else if (!V) s=clamp(-D/U)
  else {
    s=det > 1e-14*U*V ? clamp((B*E-V*D)/det) : 0
    t=(B*s+E)/V
    if (t < 0) { t=0; s=clamp(-D/U) }
    if (t > 1) { t=1; s=clamp((B-D)/U) }
  }
  const x=wx+s*ux-t*vx, y=wy+s*uy-t*vy, z=wz+s*uz-t*vz
  if(witness)witness.push([p[0]+s*ux,p[1]+s*uy,p[2]+s*uz],[a[0]+t*vx,a[1]+t*vy,a[2]+t*vz])
  return x*x+y*y+z*z
}

export function graft(cell,side,gap,speed,seed=1) {
  if (side !== 'in' && side !== 'out') throw new Error('Expected "in" or "out"')
  gap=Number(gap); speed=Number(speed)
  if (!(gap>=80 && gap<=500 && speed>=2 && speed<=18)) {
    throw new RangeError('Expected gap 80–500 µm and speed 2–18 µm/day')
  }
  const outgoing = side === 'out'
  const fibers = makeBundle(gap,randomSource(seed ^ 0x52be947))
  const rand = randomSource(seed)
  const start = 1 + Math.floor(8*rand())
  const origin = fibers[Math.floor(fibers.length*rand())][0]
  let head = outgoing ? [cell.radius,0,0] : [...origin]
  const targets = []
  let end = outgoing ? gap + 500 : 0
  if (outgoing) {
    for (const fiber of fibers) {
      for (let j=1;j<fiber.length;j++) targets.push([fiber[j-1],fiber[j]])
    }
  } else {
    for (const [type,a,b] of cell.segments) {
      if (type !== 3 && type !== 4) continue
      targets.push([a,b])
      end = Math.min(end,a[0],b[0])
    }
    if (!targets.length) throw new Error('SWC has no type 3 or 4 dendrites')
  }
  const path=[], closest=Array(91).fill(null)
  const approach=Array(91).fill(null)
  let best=Infinity, nearDay=null, pair=null
  const sign=outgoing ? 1 : -1
  const skewY=(rand()-0.5)*0.12, skewZ=(rand()-0.5)*0.12
  let dy=0,dz=0
  for (let day=start; day<=90; day++) {
    const previous = head
    if (day>start && sign*(end-head[0])>0) {
      dy=0.82*dy + (rand()-0.5)*0.18
      dz=0.82*dz + (rand()-0.5)*0.18
      const y=dy+skewY, z=dz+skewZ
      const dx=Math.min(sign*(end-head[0]),speed/Math.hypot(1,y,z))
      head=[head[0]+sign*dx, head[1]+dx*y, head[2]+dx*z]
    }
    if (day===start || head!==previous) {
      for (let i=0; i<targets.length; i++) {
        const target=targets[i]
        const d2=distance2(previous,head,target[0],target[1])
        if (d2<best) {best=d2;pair=[];distance2(previous,head,target[0],target[1],pair)}
      }
    }
    path.push([day,...head])
    closest[day]=Math.sqrt(best)
    approach[day]=pair
    if (best<=64 && nearDay===null) nearDay=day
  }
  return {path,closest,nearDay,fibers,approach}
}
