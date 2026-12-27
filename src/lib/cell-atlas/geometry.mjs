// All measurements precede display reduction. SWC unit is µm.
// Path codes: 0 unassigned, 1 soma, 2 axon, 3 dendrite, 4 apical.
export function parseSwc(text) {
  const nodes = new Map(), roots = [], somaNodes = [];
  for (const line of text.split(/\r?\n/)) {
    const row = line.trim();
    if (!row || row.startsWith('#')) continue;
    const values = row.split(/\s+/).slice(0, 7).map(Number);
    const [id, code, x, y, z, , parent] = values;
    if (values.length < 7 || !values.every(Number.isFinite) || nodes.has(id)) {
      throw Error('Malformed SWC node ' + id);
    }
    const node = {id, role: [1,2,3,4].includes(code) ? code : 0, xyz: [x,y,z], parent, children: []};
    if (code === 1) somaNodes.push(node);
    nodes.set(id, node);
  }
  let branches = 0, tips = 0;
  for (const node of nodes.values()) {
    if (node.parent === -1) roots.push(node);
    else {
      const parent = nodes.get(node.parent);
      if (!parent) throw Error('Missing SWC parent ' + node.parent);
      parent.children.push(node);
    }
  }
  const paths = [], stack = [...roots];
  let seen = roots.length;
  while (stack.length) {
    const start = stack.pop();
    if (start.role !== 1 && start.children.length > 1) branches++;
    if (start.role !== 1 && !start.children.length) tips++;
    for (let node of start.children) {
      const role = node.role, points = [start.xyz];
      while (true) {
        points.push(node.xyz);
        seen++;
        if (node.children.length !== 1 || node.children[0].role !== role) break;
        node = node.children[0];
      }
      paths.push({role, points});
      stack.push(node);
    }
  }
  if (seen !== nodes.size || !paths.length) throw Error('Cyclic or empty SWC');
  const soma = somaNodes.length ? [0,1,2].map(i =>
    somaNodes.reduce((a, n) => a + n.xyz[i], 0) / somaNodes.length) : null;
  return {paths, soma, branches, tips, nodes: seen, roots: roots.length};
}

const squared = (a, b) => (a[0]-b[0])**2 + (a[1]-b[1])**2 + (a[2]-b[2])**2;
function nearest(p, a, b) {
  const x = b[0]-a[0], y = b[1]-a[1], z = b[2]-a[2];
  const t = Math.max(0, Math.min(1, ((p[0]-a[0])*x + (p[1]-a[1])*y + (p[2]-a[2])*z) / (x*x+y*y+z*z || 1)));
  return (p[0]-a[0]-t*x)**2 + (p[1]-a[1]-t*y)**2 + (p[2]-a[2]-t*z)**2;
}

// Split at the nearest point to count even a chord with both ends outside.
// Each half counts its outer endpoint only, excluding tangencies.
export function sholl(paths, center) {
  let max = 0;
  for (const {role,points} of paths) if (role !== 1) {
    for (const p of points) max = Math.max(max, squared(p, center));
  }
  if (!max) return null;
  const step = Math.ceil(Math.sqrt(max) / 32 * 10) / 10;
  const bins = Array.from({length: 32}, () => 0);
  for (const {role,points} of paths) if (role !== 1) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i-1], b = points[i];
      const r0 = Math.sqrt(nearest(center, a, b));
      for (const p of [a,b]) {
        const last = Math.min(32, Math.floor(Math.sqrt(squared(center,p)) / step));
        for (let k = Math.floor(r0/step); k < last; k++) bins[k]++;
      }
    }
  }
  return {step, bins};
}

// Iterative Douglas–Peucker, applied to each chain independently so that
// branches, endpoints and changes of compartment survive at all zoom levels.
function simplify(points, tolerance) {
  if (points.length <= 2) return points;
  const keep = new Uint8Array(points.length), stack = [0, points.length-1];
  keep[0] = keep[points.length-1] = 1;
  while (stack.length) {
    const end = stack.pop(), start = stack.pop();
    let best = tolerance*tolerance, split;
    for (let j = start+1; j < end; j++) {
      const d = nearest(points[j], points[start], points[end]);
      if (d > best) { best = d; split = j; }
    }
    if (split !== undefined) {
      keep[split] = 1;
      stack.push(start, split, split, end);
    }
  }
  return points.filter((_,i) => keep[i]);
}

export function measure({paths, soma, ...topology}) {
  const lo = [Infinity,Infinity,Infinity], hi = lo.map(v => -v);
  let length = 0;
  for (const {points,role} of paths) {
    if (!Number.isInteger(role) || role<0 || role>4 || points.length<2) throw Error('Invalid chain');
    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], point[k]);
        hi[k] = Math.max(hi[k], point[k]);
      }
      if (i && role !== 1) length += Math.sqrt(squared(points[i-1],point));
    }
  }
  const size = hi.map((x,i) => x-lo[i]), span = Math.max(...size);
  if (!Number.isFinite(span) || !span || !(length>0)) throw Error('Empty or invalid geometry');
  const xyz = p => p.map((x,i) => Math.round((x-lo[i])/span*65535));
  const words = [];
  for (const {points,role} of paths) {
    const reduced = simplify(points, Math.min(0.5,span*0.00065));
    if (reduced.length > 65535) throw Error('Oversized chain');
    words.push(role,reduced.length);
    for (const p of reduced) words.push(...xyz(p));
  }
  const bytes = Buffer.alloc(words.length*2);
  words.forEach((n,i) => bytes.writeUInt16LE(n,i*2));
  return { ...topology, size: size.map(x=>+x.toFixed(4)), length: +length.toFixed(2),
    soma: soma ? xyz(soma) : undefined, sholl: soma && topology.nodes ? sholl(paths,soma) : undefined,
    drawing: bytes.toString('base64') };
}
