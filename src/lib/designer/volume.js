// Keep plan distances in micrometres until export. Plan Y runs down the page,
// so a point (x, y, height) maps to the right-handed scene (x, height, y).
import * as T from 'three';
import { geometry, resizeContact } from './device.js';
import { contactBounds, LAYER_COLORS } from './model.js';

const substrates = {
  Polyimide: 0x8f440b,
  'Parylene-C': 0x91b6b7,
  'SU-8': 0x804727,
  PDMS: 0x84b7be,
  Silicone: 0x779ea2,
  TPU: 0x586b88,
  SEBS: 0x628477,
  LCP: 0xc38232,
  Glass: 0x95e5ec,
  Silicon: 0x3b5364,
  SiN: 0x465e7f,
  Hydrogel: 0x77d4bd,
};
const metals = {
  Au: 0xffcc68,
  Pt: 0xe6efef,
  PtIr: 0xb6c8d5,
  IrOx: 0x6e799b,
  TiN: 0xf3bb4a,
  'PEDOT:PSS': 0x697aad,
  Carbon: 0x4b5d66,
  Graphene: 0x70cdc1,
  Cu: 0xf38959,
  Al: 0xc1d1e0,
  Ti: 0xa6b5bf,
  ITO: 0x8fe1e4,
};
const gels = { PEG: 0x77ebda, Alginate: 0x80e497, GelMA: 0x9dccff, Conductive: 0xd099ee };
const lightColor = (nm) =>
  nm < 450
    ? 0xb98dff
    : nm < 495
      ? 0x42c1ff
      : nm < 570
        ? 0x55f5ac
        : nm < 590
          ? 0xffe473
          : nm < 620
            ? 0xffaa4d
            : 0xff5546;

function finish(name, color, metalness = 0, opacity = 1, glow = 0) {
  const material = new T.MeshStandardMaterial({
    color,
    metalness,
    roughness: metalness ? 0.32 : 0.52,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
    emissive: color,
    emissiveIntensity: glow,
    side: T.DoubleSide,
  });
  material.name = name;
  // A separate second pass makes clear sheets obscure the traces beneath them.
  material.forceSinglePass = true;
  return material;
}
function slab(shape, height) {
  return new T.ExtrudeGeometry(shape, {
    depth: height,
    steps: 1,
    curveSegments: 12,
    bevelEnabled: false,
  }).rotateX(-Math.PI / 2);
}
function boardShape(b, radius, origin) {
  const x = b.minX - origin.x,
    y = origin.y - b.maxY;
  const w = b.maxX - b.minX,
    h = b.maxY - b.minY;
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  const shape = new T.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  if (r) shape.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x + w, y + h - r);
  if (r) shape.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  shape.lineTo(x + r, y + h);
  if (r) shape.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + r);
  if (r) shape.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI, false);
  return shape;
}
function annulus(ratio) {
  const s = new T.Shape();
  s.absarc(0, 0, 0.5, 0, 2 * Math.PI, false);
  const hole = new T.Path();
  hole.absarc(0, 0, ratio * 0.5, 0, 2 * Math.PI, true);
  s.holes.push(hole);
  return slab(s, 1).translate(0, -0.5, 0);
}

// Group equivalent solids into one draw per primitive family. Reuse the
// instance matrices in the downloadable assembly.
function stamps(part, origin, sites, material, thickness, { margin = 0, taper = 0, pick = false } = {}) {
  if (!sites.length || thickness <= 0) return;
  const groups = new Map();
  for (const site of sites) {
    const ratio = taper ? site.w / taper : site.shape === 'ring' && !margin ? site.inner / site.w : 0;
    const key = taper
      ? 'tip'
      : ratio > 0
        ? 'ring'
        : ['rectangle', 'square'].includes(site.shape)
          ? 'box'
          : 'disc';
    const id = key + ratio;
    if (!groups.has(id)) groups.set(id, { key, ratio, rows: [] });
    groups.get(id).rows.push(site);
  }
  const point = new T.Vector3(),
    rot = new T.Quaternion(),
    size = new T.Vector3(),
    matrix = new T.Matrix4();
  const up = new T.Vector3(0, 1, 0);
  for (const { key, ratio, rows } of groups.values()) {
    const shape =
      key === 'box'
        ? new T.BoxGeometry()
        : key === 'ring'
          ? annulus(ratio)
          : new T.CylinderGeometry(key === 'tip' ? ratio * 0.5 : 0.5, 0.5, 1, sites.length > 500 ? 20 : 40);
    const mesh = new T.InstancedMesh(shape, material, rows.length);
    mesh.name = part.name + ' ' + key;
    // Transforming a cylinder's bounding square overstates rotated ellipses
    // and even rotated circles. Use the same analytic extents as the masks.
    mesh.boundingBox = new T.Box3();
    if (pick) mesh.siteIds = rows.map((c) => c.id);
    rows.forEach((c, i) => {
      const h = ['rectangle', 'ellipse'].includes(c.shape) ? c.h : c.w;
      point.set(c.x - origin.x, thickness / 2, c.y - origin.y);
      rot.setFromAxisAngle(up, (-(c.rotation || 0) * Math.PI) / 180);
      size.set(taper || c.w + margin * 2, thickness, taper || h + margin * 2);
      mesh.setMatrixAt(i, matrix.compose(point, rot, size));
      const rect = contactBounds({
        x: point.x,
        y: point.z,
        shape: taper ? 'circle' : c.shape,
        rotation: c.rotation || 0,
        w: Math.max(size.x, c.w),
        h: size.z,
      });
      mesh.boundingBox.expandByPoint(new T.Vector3(rect.minX, 0, rect.minY));
      mesh.boundingBox.expandByPoint(new T.Vector3(rect.maxX, thickness, rect.maxY));
    });
    if (rows.length > 200 && !taper) {
      const disk =
        key === 'box'
          ? new T.PlaneGeometry()
          : key === 'ring'
            ? new T.RingGeometry(0.5 * ratio, 0.5, 8)
            : new T.CircleGeometry(0.5, 8);
      const diameter = Math.max(...rows.map((c) => Math.max(c.w, c.h || 0))) + 2 * margin;
      mesh.full = shape;
      mesh.overview = disk.rotateX(-Math.PI / 2).translate(0, 0.5, 0);
      mesh.threshold = Math.min(3 / diameter, 0.3 / thickness);
      mesh.height = thickness;
    }
    part.add(mesh);
  }
}

// Ramer–Douglas–Peucker on the overview only. Use an explicit stack for long
// serpentine tracks. The original full-resolution mesh stays available to GLB.
function thinPath(points, tolerance) {
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const queue = [0, points.length - 1];
  while (queue.length) {
    const end = queue.pop(),
      start = queue.pop();
    const a = points[start],
      b = points[end],
      dx = b.x - a.x,
      dy = b.y - a.y;
    const den = dx * dx + dy * dy;
    let worst = tolerance * tolerance,
      split = 0;
    for (let i = start + 1; i < end; i++) {
      const x = points[i].x - a.x,
        y = points[i].y - a.y;
      const t = den ? Math.max(0, Math.min(1, (x * dx + y * dy) / den)) : 0;
      const distance = (x - dx * t) ** 2 + (y - dy * t) ** 2;
      if (distance > worst) {
        worst = distance;
        split = i;
      }
    }
    if (split) {
      keep[split] = 1;
      queue.push(start, split, split, end);
    }
  }
  return points.filter((_, i) => keep[i]);
}

// Extrude a strip along each path. Shared indexed vertices keep a dense
// multilayer layout small. The mitre limit prevents spikes at reversals.
export function strips(paths, origin, height, margin = 0, flat = false) {
  const count = paths.reduce((sum, p) => sum + p.points.length, 0);
  const arc = paths.length > 500 ? 6 : 12;
  const size = flat ? 6 * count : 24 * (count + paths.length * (arc - 1));
  const positions = new Float32Array(size);
  const normals = new Float32Array(size);
  const indices = new Uint32Array(size);
  let v = 0,
    f = 0;
  const vertex = (x, y, z, nx, ny, nz) => {
    positions[v] = x;
    normals[v++] = nx;
    positions[v] = y;
    normals[v++] = ny;
    positions[v] = z;
    normals[v++] = nz;
  };
  const quad = (a, b, c, d) => {
    indices[f++] = a;
    indices[f++] = b;
    indices[f++] = d;
    indices[f++] = b;
    indices[f++] = c;
    indices[f++] = d;
  };
  // Semicircular end caps match the 2D strokes, including open channel ports.
  // The top, bottom and outer rim need separate normals at the same vertex.
  const cap = (a, b, radius) => {
    const x = (positions[a * 3] + positions[b * 3]) / 2;
    const z = (positions[a * 3 + 2] + positions[b * 3 + 2]) / 2;
    const k = Math.min(a, b);
    let prevTop = a,
      prevBottom = a + 2,
      prevSide = k + (a < b ? 4 : 6);
    const lastSide = k + (a < b ? 6 : 4);
    const theta = Math.atan2(normals[prevSide * 3 + 2], normals[prevSide * 3]);
    for (let j = 1; j <= arc; j++) {
      const end = j === arc,
        top = end ? b : v / 3;
      const bottom = end ? b + 2 : top + 1,
        side = end ? lastSide : top + 2;
      if (!end) {
        const nx = Math.cos(theta + (Math.PI * j) / arc),
          nz = Math.sin(theta + (Math.PI * j) / arc);
        const px = x + radius * nx,
          pz = z + radius * nz;
        vertex(px, height, pz, 0, 1, 0);
        vertex(px, 0, pz, 0, -1, 0);
        vertex(px, height, pz, nx, 0, nz);
        vertex(px, 0, pz, nx, 0, nz);
      }
      if (j > 1) {
        indices[f++] = a;
        indices[f++] = top;
        indices[f++] = prevTop;
        indices[f++] = a + 2;
        indices[f++] = prevBottom;
        indices[f++] = bottom;
      }
      quad(prevSide, side, side + 1, prevSide + 1);
      prevTop = top;
      prevBottom = bottom;
      prevSide = side;
    }
  };
  for (const { points, width } of paths) {
    const start = v / 3,
      half = width / 2 + margin;
    let oldX, oldZ;
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        q = points[i + 1];
      const len = q ? Math.hypot(q.x - p.x, q.y - p.y) : 0;
      if (q && len < 1e-7) continue;
      const nx = q ? (p.y - q.y) / len : oldX,
        nz = q ? (q.x - p.x) / len : oldZ;
      if (nx === undefined) break;
      let ax = nx + (oldX ?? nx),
        az = nz + (oldZ ?? nz);
      const mag = Math.hypot(ax, az);
      if (mag < 1e-6) {
        ax = nx;
        az = nz;
      } else {
        ax /= mag;
        az /= mag;
      }
      const scale = half / Math.max(0.4, nx * ax + nz * az);
      const x = p.x - origin.x,
        z = p.y - origin.y;
      const lx = x + ax * scale,
        lz = z + az * scale,
        rx = x - ax * scale,
        rz = z - az * scale;
      const k = v / 3;
      vertex(lx, height, lz, 0, 1, 0);
      vertex(rx, height, rz, 0, 1, 0);
      oldX = nx;
      oldZ = nz;
      if (flat) {
        if (k > start) quad(k - 2, k, k + 1, k - 1);
        continue;
      }
      vertex(lx, 0, lz, 0, -1, 0);
      vertex(rx, 0, rz, 0, -1, 0);
      vertex(lx, height, lz, ax, 0, az);
      vertex(lx, 0, lz, ax, 0, az);
      vertex(rx, height, rz, -ax, 0, -az);
      vertex(rx, 0, rz, -ax, 0, -az);
      if (k > start) {
        quad(k - 8, k, k + 1, k - 7);
        quad(k - 5, k + 3, k + 2, k - 6);
        quad(k - 4, k - 3, k + 5, k + 4);
        quad(k - 2, k + 6, k + 7, k - 1);
      }
    }
    if (flat) continue;
    const end = v / 3 - 8;
    if (end > start) {
      cap(start, start + 1, half);
      cap(end + 1, end, half);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(positions.subarray(0, v), 3));
  g.setAttribute('normal', new T.BufferAttribute(normals.subarray(0, v), 3));
  g.setIndex(new T.BufferAttribute(indices.subarray(0, f), 1));
  return g;
}

export function buildVolume(doc, result) {
  const { contacts, device: d, routing: r } = doc;
  const { board, shanks, lights, guides, channels, gel, ribbons: ribbon, pads } = geometry(doc, result);
  const needles = d.family === 'penetrating' && d.architecture === 'needles';
  const origin = { x: (board.minX + board.maxX) / 2, y: (board.minY + board.maxY) / 2 };
  const routes = result?.routes ?? [];
  const connected = routes.filter((t) => t.status !== 'unrouted' && t.points.length >= 2);
  const routeById = new Map(routes.map((t) => [t.contactId, t]));
  const layerOf = new Map(routes.map((t) => [t.contactId, t.layer]));
  // An unavailable locked layer must not silently become a different metal
  // layer in the assembly. Match the positive metal masks in this case.
  const plane = (c) => layerOf.get(c.id) || c.layer || 1;
  const step = d.metalThickness + d.cover,
    surface = step * r.layers;
  const cap = needles ? surface + d.length : surface;
  const root = new T.Group(),
    sites = new Map(),
    pickable = [],
    connectors = [];
  root.name = doc.name;
  const add = (name, kind, base, level, layer = 0) => {
    const part = new T.Group();
    part.name = name;
    part.kind = kind;
    part.level = level;
    part.base = base;
    part.layer = layer;
    part.position.y = base;
    root.add(part);
    return part;
  };
  const paths = (part, list, height, material, margin = 0) => {
    const valid = list.filter((p) =>
      p.points.some((q) => Math.hypot(q.x - p.points[0].x, q.y - p.points[0].y) > 1e-7)
    );
    if (!valid.length || height <= 0) return;
    const mesh = new T.Mesh(strips(valid, origin, height, margin), material);
    if (mesh.geometry.attributes.position.count > 24000) {
      const limit = Math.max(...valid.map((p) => p.width + 2 * margin));
      const thin = valid.map((p) => ({ width: p.width, points: thinPath(p.points, 0.35 * limit) }));
      mesh.full = mesh.geometry;
      mesh.overview = strips(thin, origin, height, margin, true);
      mesh.threshold = Math.min(0.6 / limit, 0.3 / height);
      mesh.height = height;
      mesh.full.computeBoundingBox();
      mesh.overview.boundingBox = mesh.full.boundingBox.clone();
    }
    part.add(mesh);
  };
  const bodyColor = substrates[r.dielectric] ?? 0x697681;
  const body = finish(
    r.dielectric,
    bodyColor,
    r.dielectric === 'Silicon' ? 0.45 : 0.08,
    r.dielectric === 'Glass' ? 0.28 : ['Hydrogel', 'PDMS', 'Parylene-C'].includes(r.dielectric) ? 0.48 : 1
  );
  body.roughness = r.dielectric === 'Silicon' ? 0.38 : 0.4;
  const frame = add('Substrate · ' + r.dielectric, 'Substrate', -r.substrateThickness, 0);
  frame.shadow = true;
  const forms = [];
  if (ribbon) {
    paths(frame, connected, r.substrateThickness, body, r.insulationMargin);
    stamps(
      frame,
      origin,
      contacts.map((c) => (c.shape === 'ring' ? { ...c, shape: 'circle' } : c)),
      body,
      r.substrateThickness,
      { margin: r.substrateMargin }
    );
    stamps(
      frame,
      origin,
      pads.map((p) => ({ ...p, shape: 'rectangle' })),
      body,
      r.substrateThickness,
      { margin: r.insulationMargin }
    );
  } else {
    forms.push(boardShape(board, shanks.length ? 0 : r.substrateRadius, origin));
    for (const { points } of shanks)
      forms.push(new T.Shape(points.map((p) => new T.Vector2(p.x - origin.x, origin.y - p.y))));
    frame.add(new T.Mesh(slab(forms, r.substrateThickness), body));
    // An engraved outline remains legible when the substrate is only a few µm thick.
    const outline = new T.LineSegments(
      new T.EdgesGeometry(frame.children[0].geometry, 28),
      new T.LineBasicMaterial({ color: 0xf8e4b4, transparent: true, opacity: 0.6, depthWrite: false })
    );
    outline.annotation = true;
    frame.add(outline);
  }
  const wire = finish(r.material, metals[r.material] ?? 0xf8c86c, 0.33, 1, 0.2);
  const conflict = finish('Routing conflict', 0xff5366, 0.15, 1, 0.25);
  const electrode = finish(d.finish, metals[d.finish] ?? 0xeaedf2, 0.35, 1, 0.25);
  electrode.polygonOffset = true;
  electrode.polygonOffsetFactor = -1;
  electrode.polygonOffsetUnits = -1;
  const cover = new T.MeshBasicMaterial({
    name: 'Insulation',
    color: 0x9fd9e2,
    transparent: true,
    opacity: 0.034,
    depthWrite: false,
  });
  // Dielectric sheets indicate spacing only. No vias or insulation cutouts are inferred.
  const coverShape = d.cover && !ribbon ? new T.Mesh(slab(forms, d.cover), cover) : null;
  for (let layer = 1; layer <= r.layers; layer++) {
    const z = (layer - 1) * step;
    const sitesHere = contacts.filter((c) => plane(c) === layer);
    const metal = add('M' + layer + ' · ' + r.material, 'Traces', z, layer, layer);
    const lines = connected.filter((t) => t.layer === layer);
    paths(
      metal,
      lines.filter((t) => t.status !== 'conflict'),
      d.metalThickness,
      wire
    );
    paths(
      metal,
      lines.filter((t) => t.status === 'conflict'),
      d.metalThickness,
      conflict
    );
    const padsHere = pads.filter((p) => (p.layer || layerOf.get(p.contactId) || 1) === layer);
    stamps(
      metal,
      origin,
      padsHere.map((p) => ({ ...p, shape: 'rectangle', id: p.contactId })),
      wire,
      d.metalThickness,
      { pick: true }
    );
    if (needles || d.apertureInset) stamps(metal, origin, sitesHere, wire, d.metalThickness);
    const top = add(
      'Sites M' + layer + ' · ' + d.finish,
      'Contacts',
      needles ? cap : z,
      needles ? r.layers + 2 : layer,
      layer
    );
    const exposed = d.apertureInset
      ? sitesHere.map((c) => resizeContact(c, -d.apertureInset)).filter(Boolean)
      : sitesHere;
    if (needles && d.apertureInset) stamps(top, origin, sitesHere, wire, d.metalThickness, { pick: true });
    stamps(top, origin, exposed, electrode, d.metalThickness, { pick: true });
    const tint = finish('M' + layer, LAYER_COLORS[layer - 1], 0.12, 1, 0.28);
    for (const part of [metal, top]) {
      for (const o of part.children) {
        if (o.material === conflict) o.annotation = true;
        else {
          o.finish = o.material;
          o.tint = tint;
        }
      }
    }
    sitesHere.forEach((c) =>
      sites.set(c.id, {
        contact: c,
        part: top,
        layer,
        metal,
        route: routeById.get(c.id),
        x: c.x - origin.x,
        y: c.y - origin.y,
        height: top.base + d.metalThickness,
      })
    );
    if (coverShape) {
      const film = add('Insulator ' + layer, 'Substrate', z + d.metalThickness, layer + 0.5, layer);
      film.add(coverShape.clone());
      film.renderOrder = layer;
    }
    if (needles && sitesHere.length) {
      const tip = Math.min(d.tipLength, d.length);
      const stem = add('Needles M' + layer, 'Contacts', surface, r.layers + 1, layer);
      const taper = add('Taper M' + layer, 'Contacts', cap - tip, r.layers + 1, layer);
      stem.shadow = taper.shadow = true;
      stamps(
        stem,
        origin,
        sitesHere.map((c) => ({ ...c, shape: 'circle', w: d.shankWidth })),
        body,
        d.length - tip,
        { pick: true }
      );
      stamps(taper, origin, sitesHere, body, tip, { taper: d.shankWidth, pick: true });
    }
  }
  const upper = r.layers + (needles ? 3 : 1);
  if (lights.length || guides.length) {
    const light = finish(
      d.optical + ' · ' + d.wavelength + ' nm',
      lightColor(d.wavelength),
      0.08,
      d.optical === 'window' ? 0.64 : 1,
      0.75
    );
    const optics = add('Optical mask · ' + d.optical, 'Lights', surface, upper);
    paths(optics, guides, d.metalThickness, light);
    stamps(optics, origin, lights, light, d.metalThickness);
  }
  if (channels.length) {
    const fluid = add('Channel volume · ' + d.fluid, 'Channels', surface, upper + 0.5);
    paths(fluid, channels, d.channelDepth, finish('Channel lumen', 0x3acfe5, 0.06, 0.65, 0.16));
    fluid.renderOrder = r.layers + 2;
  }
  if (gel.length) {
    const coat = add(
      'Hydrogel · ' + d.gel,
      'Gel',
      needles && d.gelPattern === 'islands' ? cap + d.metalThickness : surface,
      upper + 1
    );
    stamps(coat, origin, gel, finish(d.gel, gels[d.gel] ?? 0x7eead6, 0, 0.26, 0.1), d.gelThickness);
    coat.renderOrder = r.layers + 3;
  }
  root.traverse((o) => {
    if (o.siteIds) (o.parent.kind === 'Traces' ? connectors : pickable).push(o);
    // No image textures are used. Avoid allocating and exporting unused UVs.
    if (o.geometry?.attributes.uv) o.geometry.deleteAttribute('uv');
  });
  const bounds = new T.Box3().setFromObject(root);
  if (bounds.isEmpty()) bounds.set(new T.Vector3(-500, 0, -500), new T.Vector3(500, 0, 500));
  const span = bounds.getSize(new T.Vector3()).length();
  return { root, origin, sites, pickable, connectors, bounds, span, layers: r.layers };
}

export function arrangeVolume(model, options, spread, planes = false) {
  const gap = (spread * model.span) / (100 * (model.layers + 4));
  for (const part of model.root.children) {
    part.position.y = part.base + part.level * gap;
    for (const o of part.children) if (o.tint) o.material = planes ? o.tint : o.finish;
    part.visible =
      options['show' + part.kind] !== false &&
      (!part.layer || !Number(options.layer) || part.layer === Number(options.layer));
  }
  model.root.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(model.root);
  return bounds.isEmpty() ? model.bounds.clone() : bounds;
}

// A subpixel film needs no side walls in a distant view. Re-enable every
// solid when the sample grows, when cutting the stack or when looking edge on.
export function setDetail(model, pixelsPerMicrometre, cutHeight = null) {
  model.root.traverse((o) => {
    if (!o.overview) return;
    const y = o.parent.position.y;
    const intersected = cutHeight !== null && cutHeight >= y && cutHeight <= y + o.height;
    o.geometry = !intersected && pixelsPerMicrometre < o.threshold ? o.overview : o.full;
  });
}

export function physicalAssembly(model) {
  // Never export the display-only exploded offsets, annotation lines or a
  // partial layer selection. GLB coordinates are in metres, even for thin films.
  const out = new T.Group(),
    matrix = new T.Matrix4();
  out.name = model.root.name;
  out.scale.setScalar(1e-6);
  out.userData = {
    description:
      'Concept geometry with schematic coatings, optical masks and channel volumes. No vias or process-specific cutouts. Unrouted and conflicting tracks omitted.',
    origin_um: model.origin,
    axes: 'X = plan X, Y = height, Z = plan Y',
  };
  for (const part of model.root.children) {
    if (!part.children.length) continue;
    const copy = new T.Group();
    copy.name = part.name;
    copy.position.y = part.base;
    copy.userData = { kind: part.kind, baseHeight_um: part.base };
    if (part.layer) copy.userData.metalPlane = part.layer;
    // Ordinary nodes share the same shape and material. This preserves site
    // labels and works in importers without EXT_mesh_gpu_instancing.
    for (const o of part.children) {
      if (o.annotation) continue;
      for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
        const node = new T.Mesh(o.full ?? o.geometry, o.finish || o.material);
        if (o.isInstancedMesh) {
          o.getMatrixAt(i, matrix);
          matrix.decompose(node.position, node.quaternion, node.scale);
          const id = o.siteIds?.[i];
          if (id) node.userData.contactId = id;
          if (id && part.kind === 'Traces') node.name = 'P-' + id;
          else if (id && part.shadow) node.name = part.name + ' · ' + id;
          else node.name = id || o.name + ' ' + (i + 1);
        }
        copy.add(node);
      }
    }
    out.add(copy);
  }
  return out;
}

export function releaseVolume(model) {
  const materials = new Set(),
    geometries = new Set();
  model.root.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry);
    if (o.overview) {
      geometries.add(o.full);
      geometries.add(o.overview);
    }
    if (o.material) materials.add(o.material);
    if (o.tint) {
      materials.add(o.tint);
      materials.add(o.finish);
    }
    if (o.isInstancedMesh) o.dispose();
  });
  materials.forEach((m) => m.dispose());
  geometries.forEach((g) => g.dispose());
}
