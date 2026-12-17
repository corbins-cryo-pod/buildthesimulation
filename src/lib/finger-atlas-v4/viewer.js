import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createAtlasModel } from './model.mjs';
import { createTubeBatch, segmentsFromPaths } from './tubes.mjs';
import { placeCorticalRouteCells } from './cortical-model.mjs';
import { createCorticalSections } from './cortical-sections.mjs';
import { morphologyPaths, createCellDetail } from './morphology.mjs';
import { computeDetailFocus } from './focus.mjs';
import {
  loadPreservedCell,
  createPreservedCellDetail,
  preservedCellPaths,
  preservedAnchorInfo,
  PRESERVED_CELL_MANIFEST,
} from './preserved-morphology.mjs';
import { createAnatomyLOD, fetchAtlasJSON } from './anatomy-lod.mjs';
import {
  getPreservedCellRegistration,
  registeredCellBranches,
  registerPreservedModel,
} from './preserved-registration.mjs';

const limit = T.MathUtils.clamp;
const $ = (id) => document.getElementById(id);
const v = (p) => new T.Vector3(...p);
const colors = { sensory: 0x297575, motor: 0xb36335, relay: 0x50638b, interneuron: 0x806084 };
const budgets = {
  light: { cells: 4, triangles: 300000, pixelRatio: 1 },
  balanced: { cells: 8, triangles: 650000, pixelRatio: 1.5 },
  high: { cells: 14, triangles: 1200000, pixelRatio: 2 },
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let registered;
export function registeredModel() {
  return (registered ??= placeCorticalRouteCells(
    registerPreservedModel(createAtlasModel(), PRESERVED_CELL_MANIFEST),
  ));
}
export function exportAtlas(viewer) {
  const model = registeredModel();
  const cells = model.cells.map((cell) => ({
    ...cell,
    branches: registeredCellBranches(cell, getPreservedCellRegistration(cell, PRESERVED_CELL_MANIFEST)),
    loadedLocalArbors: (viewer?.pathMap.get(cell.id) || []).filter((path) => path.anchor),
    preservedSources: Object.fromEntries(
      (cell.terminal ? ['soma', 'terminal'] : ['soma']).map((anchor) => [
        anchor,
        preservedAnchorInfo(cell, anchor),
      ]),
    ),
  }));
  const exported = {
    ...model,
    cells,
    corticalSections: viewer?.corticalSections.export() ?? null,
    sourceTemplates: PRESERVED_CELL_MANIFEST,
    localGeometryNote:
      'Source registrations and manifest are included. Local centerlines reflect visited specimens. Open the 3D viewer before export for the additional cortical sample. Full mesh data lives at the linked source URLs.',
    displayNote:
      'Positions in mm. Placements, routes and synaptic contacts are modeled. Display widening leaves all stored diameters intact.',
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(exported)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Finger_Pathway_Atlas_v4_cell_map.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function dispose(group) {
  const geometries = new Set(),
    materials = new Set();
  group.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) materials.add(m);
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  group.removeFromParent();
}
function fail(error) {
  console.error(error);
  $('load-state').hidden = true;
  $('fatal-error').hidden = false;
  $('error-message').textContent = error instanceof Error ? error.message : String(error);
}

export function createViewer({ message, jumpRegion, onPick, onInspect }) {
  const model = registeredModel(),
    byId = new Map(model.cells.map((c) => [c.id, c]));
  const state = {
    route: null,
    cell: null,
    stop: 0,
    region: 'overview',
    highlight: true,
    isolate: false,
    quality: 'balanced',
    skin: true,
    envelopes: true,
    labels: true,
    myelin: true,
    supports: true,
  };
  const regions = model.regions,
    stage = $('stage'),
    canvas = $('viewport');
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    logarithmicDepthBuffer: true,
  });
  globalThis.BTSViewer?.attach(renderer);
  renderer.setPixelRatio(Math.min(devicePixelRatio, budgets.balanced.pixelRatio));
  renderer.setClearColor(0x302f2d);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.00001, 8000),
    controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.13;
  controls.minDistance = 0.018;
  controls.maxDistance = 4500;
  controls.screenSpacePanning = true;
  controls.zoomSpeed = 0.85;
  const hemisphere = new T.HemisphereLight(0xd2eaf0, 0x182334, 2.0);
  scene.add(hemisphere);
  for (const [position, color, intensity] of [
    [[450, 700, 900], 0xe2f5ff, 2.3],
    [[-500, 50, -400], 0x84b7ce, 1.6],
    [[0, -500, 200], 0xffd3ad, 0.6],
  ]) {
    const light = new T.DirectionalLight(color, intensity);
    light.position.copy(v(position));
    scene.add(light);
  }
  const scaffoldGroup = new T.Group(),
    envelopeGroup = new T.Group(),
    globalGroup = new T.Group(),
    highlightGroup = new T.Group(),
    detailGroup = new T.Group(),
    fiberGroup = new T.Group();
  scene.add(scaffoldGroup, envelopeGroup, globalGroup, highlightGroup, detailGroup, fiberGroup);
  const pathMap = new Map(),
    sampleMap = new Map(),
    batches = new Set(),
    detailCache = new Map(),
    sourceLines = new Map(),
    detailFailures = new Map();
  const sourceLineGroup = new T.Group();
  scene.add(sourceLineGroup);
  const anatomyLOD = createAnatomyLOD({
    group: scaffoldGroup,
    camera,
    controls,
    state,
    requestDraw,
    reportError: (error) =>
      console.warn('Original anatomical surface unavailable; overview retained.', error),
  });
  let focusRequest = 0,
    suspended = false;
  let raf = 0,
    dirty = true,
    tween = null,
    hidden = false,
    frameMs = 0,
    detailPending = false,
    lastDetailKey = '',
    currentDetails = [],
    contextLost = false;
  let buildTime = performance.now(),
    lastPointer = null,
    lastFiberKey = '',
    scaffoldLoaded = false,
    lastMove = 0,
    settleTimer;
  function requestDraw() {
    dirty = true;
    if (!raf && !hidden && !contextLost && !suspended) raf = requestAnimationFrame(draw);
  }
  window.addEventListener('bts:viewer-theme', requestDraw);
  controls.addEventListener('change', () => {
    lastMove = performance.now();
    clearTimeout(settleTimer);
    settleTimer = setTimeout(requestDraw, 150);
    requestDraw();
  });
  controls.addEventListener('start', () => {
    tween = null;
    focusRequest++;
  });
  controls.addEventListener('end', () => {
    lastDetailKey = '';
    requestDraw();
  });
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    contextLost = true;
    fail(new Error('The graphics context was lost. Close other graphics-heavy tabs, then try again.'));
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    if (hidden && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (!hidden) requestDraw();
  });
  const corticalSections = createCorticalSections({
    renderer,
    canvas,
    stage,
    requestDraw,
    onExit: () => jumpRegion('overview'),
    onOriginal: () => onInspect(state.cell.id),
  });
  for (const cell of model.cells) {
    // Keep the registered long-range axons at overview scale. Original V3 local
    // arbors are loaded with their source meshes, never replaced with new trees.
    const branches = registeredCellBranches(
      cell,
      getPreservedCellRegistration(cell, PRESERVED_CELL_MANIFEST),
    );
    const unsupported = (cell.terminal ? ['soma', 'terminal'] : ['soma']).filter(
      (anchor) => !preservedAnchorInfo(cell, anchor),
    );
    const local = unsupported.length
        ? morphologyPaths(cell).filter((path) => unsupported.includes(path.anchor || 'soma'))
        : [],
      all = [...branches, ...local];
    pathMap.set(cell.id, all);
    const sampledBranches = branches.map((branch) => ({ ...branch, controls: branch.points.map(v) }));
    sampleMap.set(cell.id, sampledBranches);
    batches.add(cell.kind);
  }
  for (const kind of batches.keys()) {
    const segments = model.cells
      .filter((c) => c.kind === kind)
      .flatMap((c) => segmentsFromPaths(pathMap.get(c.id), c));
    const mesh = createTubeBatch(segments, { color: colors[kind] || colors.sensory, opacity: 0.65 });
    mesh.name = kind;
    globalGroup.add(mesh);
  }
  buildTime = performance.now() - buildTime;
  function createEnvelope(points, radius, color, opacity) {
    const curve = new T.CatmullRomCurve3(points.map(v));
    const geometry = new T.TubeGeometry(curve, Math.max(32, points.length * 8), radius, 12, false);
    const mesh = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({
        color,
        transparent: true,
        opacity,
        roughness: 0.7,
        depthWrite: false,
        side: T.FrontSide,
      }),
    );
    envelopeGroup.add(mesh);
    return mesh;
  }
  // Illustrative cervical tube aligned to the spinal canal. Show only the
  // root and ganglion of the selected side at this level.
  createEnvelope(
    [
      [0, 130, -33],
      [0, 136, -30],
      [0, 140, -28],
      [0, 150, -24],
      [0, 159, -21],
      [0, 168, -20],
      [0, 188, -19],
      [0, 212, -21],
      [0, 227, -25],
    ],
    4.6,
    0x8faabd,
    0.2,
  );
  createEnvelope(
    [
      [-4, 172, -22],
      [-10, 166, -19],
      [-13, 165, -17],
      [-18, 163, -14],
      [-21, 162, -9],
      [-24, 164, -4],
    ],
    0.48,
    0xb5b198,
    0.2,
  );
  const capsule = new T.Mesh(
    new T.SphereGeometry(1, 24, 16),
    new T.MeshStandardMaterial({
      color: 0x86a8b4,
      transparent: true,
      opacity: 0.15,
      roughness: 0.8,
      depthWrite: false,
    }),
  );
  capsule.position.set(-24, 164, -4);
  capsule.scale.set(2.5, 3, 2);
  envelopeGroup.add(capsule);

  function refreshHighlight() {
    [...highlightGroup.children].forEach(dispose);
    globalGroup.visible = !state.isolate;
    for (const lines of globalGroup.children) lines.material.opacity = state.highlight ? 0.17 : 0.58;
    if (state.route && (state.highlight || state.isolate)) {
      const segments = state.route.cellIds.flatMap((id) =>
        segmentsFromPaths(
          pathMap.get(id).filter((p) => !p.anchor),
          byId.get(id),
        ),
      );
      const dark = document.documentElement.dataset.theme === 'dark';
      const active = createTubeBatch(segments, { color: dark ? 0xffc878 : 0x932b13 });
      active.material.toneMapped = false;
      active.material.emissive.copy(active.material.color).multiplyScalar(0.24);
      active.renderOrder = 4;
      highlightGroup.add(active);
    }
    lastDetailKey = '';
    lastFiberKey = '';
    requestDraw();
  }
  window.addEventListener('bts:viewer-theme', refreshHighlight);
  function activeIds() {
    return state.isolate && state.route ? new Set(state.route.cellIds) : null;
  }
  function anchorKey(cell, anchor) {
    return `${cell.id}:${anchor}`;
  }
  function anchorBounds(cell, anchor) {
    const key = anchorKey(cell, anchor),
      cached = detailCache.get(key);
    if (cached) return cached.bounds;
    const info = preservedAnchorInfo(cell, anchor);
    if (info) return new T.Box3(v(info.boundsWorldMm[0]), v(info.boundsWorldMm[1]));
    const point = v(anchor === 'terminal' ? cell.terminal : cell.soma),
      radius = anchor === 'terminal' ? 0.7 : 0.25;
    return new T.Box3(point.clone().addScalar(-radius), point.clone().addScalar(radius));
  }
  function wantedDetails() {
    const distance = camera.position.distanceTo(controls.target) * Math.min(1, Math.max(0.48, camera.aspect));
    if (distance > 40) return [];
    const ids = activeIds(),
      candidates = [],
      frustum = new T.Frustum().setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
    for (const cell of model.cells) {
      if (ids && !ids.has(cell.id)) continue;
      for (const anchor of cell.terminal ? ['soma', 'terminal'] : ['soma']) {
        const bounds = anchorBounds(cell, anchor),
          d = bounds.distanceToPoint(controls.target),
          radius = bounds.getSize(new T.Vector3()).length() / 2;
        if (
          (d > Math.max(0.25, distance * 0.8) || !frustum.intersectsBox(bounds)) &&
          !(cell === state.cell && bounds.containsPoint(controls.target))
        )
          continue;
        if (radius / Math.max(0.001, distance) < 0.012 && distance > 3) continue;
        const info = preservedAnchorInfo(cell, anchor),
          key = anchorKey(cell, anchor);
        if (performance.now() - (detailFailures.get(key) || -Infinity) < 30000) continue;
        candidates.push({
          cell,
          anchor,
          key,
          bounds,
          triangles: info?.triangles || 24000,
          d: cell.id === state.cell?.id && d < distance * 0.5 ? -1 : d,
        });
      }
    }
    candidates.sort((a, b) => a.d - b.d);
    const wanted = [];
    let triangles = 0;
    for (const candidate of candidates) {
      if (wanted.length >= budgets[state.quality].cells) break;
      if (wanted.length && triangles + candidate.triangles > budgets[state.quality].triangles) continue;
      wanted.push(candidate);
      triangles += candidate.triangles;
    }
    return wanted;
  }
  function createAnchorDetail(cell, anchor) {
    if (preservedAnchorInfo(cell, anchor))
      return createPreservedCellDetail(cell, {
        anchors: [anchor],
        includeModeledFineDetail: state.quality === 'high',
      });
    const group = createCellDetail(cell, { quality: state.quality === 'light' ? 'low' : 'high' });
    for (const child of [...group.children]) if (child.userData.anchor !== anchor) dispose(child);
    return group;
  }
  function addSourceLines(cell, anchor) {
    const key = anchorKey(cell, anchor);
    if (sourceLines.has(key) || !preservedAnchorInfo(cell, anchor)) return;
    const paths = preservedCellPaths(cell, { anchors: [anchor] });
    const retained = (pathMap.get(cell.id) || []).filter((path) => path.anchor !== anchor);
    pathMap.set(cell.id, [...retained, ...paths]);
    if (!paths.some((path) => path.points.length > 1)) return;
    const tubes = createTubeBatch(segmentsFromPaths(paths, cell), { color: colors[cell.kind], opacity: 0.6 });
    tubes.userData.cellId = cell.id;
    tubes.userData.anchor = anchor;
    sourceLineGroup.add(tubes);
    sourceLines.set(key, tubes);
    requestDraw();
  }
  async function ensureDetail(cell, anchor) {
    const key = anchorKey(cell, anchor);
    if (detailCache.has(key)) return detailCache.get(key);
    if (preservedAnchorInfo(cell, anchor)) await loadPreservedCell(cell, { anchors: [anchor] });
    // An explicit inspection and the idle loader can await the same asset.
    if (detailCache.has(key)) return detailCache.get(key);
    const group = createAnchorDetail(cell, anchor);
    group.userData.cellId = cell.id;
    group.visible = false;
    let triangles = 0;
    group.traverse((o) => {
      if (o.isMesh) triangles += (o.geometry.index?.count || o.geometry.attributes.position.count) / 3;
    });
    const entry = { group, triangles, bounds: new T.Box3().setFromObject(group), used: performance.now() };
    group.traverse((o) => {
      if (o.isMesh && ['support', 'skin'].includes(o.userData.layer)) o.visible = state.supports;
    });
    detailGroup.add(group);
    detailCache.set(key, entry);
    addSourceLines(cell, anchor);
    return entry;
  }
  function refreshDetails() {
    const wanted = wantedDetails(),
      key = wanted.map((c) => c.key).join('|') + state.quality;
    const wantedSet = new Set(wanted.map((item) => item.key));
    currentDetails = [...wantedSet].filter((id) => detailCache.has(id));
    for (const [id, entry] of detailCache) {
      entry.group.visible = wantedSet.has(id);
      if (entry.group.visible) entry.used = performance.now();
    }
    // A thin display trace keeps subpixel dendrites connected in the selected
    // cortical specimen. It follows the registered source centerlines.
    const dark = document.documentElement.dataset.theme === 'dark';
    for (const [id, lines] of sourceLines) {
      const selected = lines.userData.cellId === state.cell?.id;
      const activeArbor = selected && state.cell.region === 'cortex' && wantedSet.has(id);
      lines.visible =
        activeArbor ||
        (!wantedSet.has(id) &&
          (!state.isolate || state.route?.cellIds.includes(lines.userData.cellId)) &&
          camera.position.distanceTo(controls.target) < 40);
      lines.material.color.setHex(
        activeArbor ? (dark ? 0x9bddcd : 0x125953) : colors[byId.get(lines.userData.cellId).kind],
      );
      lines.material.opacity = activeArbor ? 0.94 : 0.55;
      lines.material.toneMapped = false;
    }
    let cachedTriangles = [...detailCache.values()].reduce((sum, entry) => sum + entry.triangles, 0);
    while (detailCache.size > 24 || cachedTriangles > 1800000) {
      const old = [...detailCache.entries()]
        .filter(([id]) => !wantedSet.has(id))
        .sort((a, b) => a[1].used - b[1].used)[0];
      if (!old) break;
      dispose(old[1].group);
      cachedTriangles -= old[1].triangles;
      detailCache.delete(old[0]);
      const lines = sourceLines.get(old[0]);
      if (lines) {
        dispose(lines);
        sourceLines.delete(old[0]);
      }
    }
    if (key === lastDetailKey) return;
    lastDetailKey = key;
    const missing = wanted.find((item) => !detailCache.has(item.key));
    if (!missing || detailPending || tween) return;
    detailPending = true;
    const run = async () => {
      try {
        if (!hidden && !contextLost && !suspended && wantedDetails().some((item) => item.key === missing.key))
          await ensureDetail(missing.cell, missing.anchor);
      } catch (error) {
        detailFailures.set(missing.key, performance.now());
        console.error('V3 cell detail could not load', error);
        message(
          'The original cell detail could not load. Its pathway remains available; retry Inspect cell.',
        );
      } finally {
        detailPending = false;
        lastDetailKey = '';
        requestDraw();
      }
    };
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 180 });
    else setTimeout(run, 0);
  }
  function closestOnSegment(point, a, b) {
    const delta = b.clone().sub(a),
      den = delta.lengthSq(),
      t = den ? T.MathUtils.clamp(point.clone().sub(a).dot(delta) / den, 0, 1) : 0;
    return a.clone().addScaledVector(delta, t);
  }
  function refreshFibers() {
    const distance = camera.position.distanceTo(controls.target),
      key = [
        state.quality,
        state.isolate,
        state.myelin,
        state.route?.id,
        ...controls.target.toArray().map((x) => x.toFixed(2)),
        distance.toFixed(2),
      ].join('|');
    if (key === lastFiberKey) return;
    lastFiberKey = key;
    [...fiberGroup.children].forEach(dispose);
    if (distance > 3) return;
    const allowed = activeIds(),
      candidates = [];
    for (const cell of model.cells) {
      if (allowed && !allowed.has(cell.id)) continue;
      for (const branch of sampleMap.get(cell.id) || []) {
        let best = null,
          dist = Infinity;
        for (let i = 1; i < branch.controls.length; i++) {
          const p = closestOnSegment(controls.target, branch.controls[i - 1], branch.controls[i]),
            d = p.distanceToSquared(controls.target);
          if (d < dist) {
            best = { p, i };
            dist = d;
          }
        }
        if (best && dist < Math.max(0.08, distance * 0.6) ** 2) candidates.push({ cell, branch, best, dist });
      }
    }
    candidates.sort((a, b) => a.dist - b.dist);
    const max = state.quality === 'high' ? 36 : state.quality === 'light' ? 10 : 24;
    for (const { cell, branch, best } of candidates.slice(0, max)) {
      const range = Math.max(0.07, Math.min(1, distance * 0.7)),
        samples = branch.controls;
      let start = best.i - 1,
        end = best.i;
      while (start > 0 && samples[start].distanceTo(best.p) < range) start--;
      while (end < samples.length - 1 && samples[end].distanceTo(best.p) < range) end++;
      const selected = [...samples.slice(start, end + 1)];
      if (selected.length < 2) continue;
      // Trim long segment endpoints to the local viewing neighborhood.
      const a = selected[0],
        b = selected.at(-1);
      if (a.distanceTo(best.p) > range)
        selected[0] = best.p.clone().add(a.clone().sub(best.p).setLength(range));
      if (b.distanceTo(best.p) > range)
        selected[selected.length - 1] = best.p.clone().add(b.clone().sub(best.p).setLength(range));
      const origin = best.p.clone(),
        local = selected.map((p) => p.clone().sub(origin)),
        curve = new T.CatmullRomCurve3(local),
        length = curve.getLength(),
        radius = Math.max(0.00025, cell.axonRadiusMm || 0.002);
      const group = new T.Group();
      group.position.copy(origin);
      group.userData.cellId = cell.id;
      if (
        state.myelin &&
        cell.myelinated !== false &&
        branch.role !== 'stem' &&
        cell.type !== 'free' &&
        radius > 0.0006
      ) {
        const internode = Math.min(0.35, Math.max(0.045, radius * 90)),
          count = Math.min(32, Math.ceil(length / internode)),
          mat = new T.MeshStandardMaterial({
            color: 0xb8b6a1,
            transparent: true,
            opacity: 0.45,
            roughness: 0.7,
            depthWrite: false,
          });
        const sheaths = [];
        for (let j = 0; j < count; j++) {
          const t0 = j / count + 0.003,
            t1 = (j + 1) / count - 0.003;
          if (t1 <= t0) continue;
          const pts = Array.from({ length: 7 }, (_, k) => curve.getPoint(t0 + ((t1 - t0) * k) / 6));
          sheaths.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 8, radius / 0.66, 8, false));
        }
        if (sheaths.length) {
          const merged = mergeGeometries(sheaths);
          sheaths.forEach((g) => g.dispose());
          group.add(new T.Mesh(merged, mat));
        } else mat.dispose();
      }
      fiberGroup.add(group);
    }
  }
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h || suspended) return;
    const current = renderer.getSize(new T.Vector2());
    if (current.x !== w || current.y !== h) renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    requestDraw();
  }
  new ResizeObserver(resize).observe(stage);
  function frame(point, distance, animate = true) {
    const target = v(point);
    const d = distance / Math.min(1, Math.max(0.46, camera.aspect));
    const position = target.clone().add(new T.Vector3(0.18, 0.1, 1).normalize().multiplyScalar(d));
    // A millimetre-scale camera flying through the entire torso is hard to
    // follow. Animate local adjustments, and cut directly between distant sites.
    if (
      animate &&
      !reducedMotion &&
      controls.target.distanceTo(target) < distance * 1.3 &&
      camera.position.distanceTo(position) < d * 3
    ) {
      tween = {
        start: performance.now(),
        from: camera.position.clone(),
        to: position,
        targetFrom: controls.target.clone(),
        targetTo: target,
      };
    } else {
      tween = null;
      camera.position.copy(position);
      controls.target.copy(target);
      controls.update();
    }
    lastDetailKey = '';
    lastFiberKey = '';
    requestDraw();
  }
  function goRegion(id, { point, distance, animate = true } = {}) {
    focusRequest++;
    const paired = id === 'cortex' && !distance;
    corticalSections.setActive(paired);
    controls.enabled = !paired;
    const region = regions.find((r) => r.id === id) || regions[0];
    state.region = region.id;
    if (paired) {
      tween = null;
      requestDraw();
      return;
    }
    const location = point || region.center;
    // Tall overview and arm views are height-limited even on a portrait screen.
    if (!distance && id === 'overview') {
      frame([-128, -103, 12], 1810 * Math.min(1, Math.max(0.56, camera.aspect)), animate);
    } else if (!distance && id === 'arm') {
      frame([-182, -112, 0], 1060 * Math.min(1, Math.max(0.52, camera.aspect)), animate);
    } else {
      const presets = {
        hand: 383,
        tip: 34,
        nerve: 1.6,
        drg: 2.1,
        medulla: 53,
        spinal: 57,
        thalamus: 1.85,
        proprio: 6,
        nmj: 5,
      };
      frame(location, distance || presets[id] || region.distance, animate);
    }
  }
  function select(route, cell, stop) {
    suspended = false;
    resize();
    const next = model.routes.find((r) => r.id === route);
    if (!next) throw new Error('Unknown atlas route');
    focusRequest++;
    const changed = state.route !== next;
    state.route = next;
    state.cell = byId.get(cell);
    state.stop = stop;
    if (changed) refreshHighlight();
    lastDetailKey = '';
    lastFiberKey = '';
    requestDraw();
  }
  function landmark(step) {
    return (
      state.route.landmarks.find((m) => m.cellId === step.cellId && m.region === step.region)?.point ||
      step.point
    );
  }
  async function inspectCell(ending = false, animate = true) {
    if (!state.cell) return;
    const cell = state.cell,
      anchor = ending && cell.terminal ? 'terminal' : 'soma';
    // First frame the correct neighborhood in case the high-resolution
    // download is slow. Do not let a delayed response take back the camera.
    const point = anchor === 'terminal' ? cell.terminal : cell.soma;
    const area =
      anchor === 'soma'
        ? cell.region
        : cell.kind === 'motor'
          ? 'nmj'
          : ['spindle', 'golgi'].includes(cell.type)
            ? 'proprio'
            : 'tip';
    goRegion(area, { point, distance: anchor === 'soma' ? 1 : 1.7, animate: false });
    const token = ++focusRequest;
    detailFailures.delete(anchorKey(cell, anchor));
    $('load-text').textContent = 'Opening cell detail…';
    $('load-state').hidden = false;
    try {
      const entry = await ensureDetail(cell, anchor);
      if (token !== focusRequest || state.cell !== cell || suspended) return;
      const focus = computeDetailFocus(cell, entry.group, {
        ending,
        organ: true,
        fov: camera.fov,
        padding: 1.22,
      });
      goRegion(focus.region, { point: focus.center, distance: focus.distance, animate });
    } catch (error) {
      if (token === focusRequest) {
        console.warn(error);
        message('Detail unavailable. Select Inspect again to retry.');
      }
    } finally {
      $('load-state').hidden = true;
      lastDetailKey = '';
      requestDraw();
    }
  }
  const labels = [];
  const svg = 'http://www.w3.org/2000/svg',
    leaders = document.createElementNS(svg, 'svg');
  leaders.setAttribute('aria-hidden', 'true');
  $('region-labels').append(leaders);
  const names = {
    tip: 'Index finger',
    nerve: 'Median nerve',
    drg: 'Ganglion',
    spinal: 'Cervical cord',
    medulla: 'Medulla',
    thalamus: 'VPL',
    cortex: 'M1 / S1',
    nmj: 'Motor endplate',
    proprio: 'Muscle receptors',
  };
  for (const region of regions.filter((r) => names[r.id])) {
    const b = document.createElement('button');
    b.className = 'region-label';
    b.textContent = names[region.id];
    b.hidden = true;
    b.onclick = () => jumpRegion(region.id);
    const line = document.createElementNS(svg, 'line'),
      dot = document.createElementNS(svg, 'circle');
    dot.setAttribute('r', '2.5');
    leaders.append(line, dot);
    $('region-labels').appendChild(b);
    labels.push({ region, element: b, line, dot });
  }
  function updateLabels() {
    const w = stage.clientWidth,
      h = stage.clientHeight,
      d = camera.position.distanceTo(controls.target),
      occupied = [];
    for (const { region, element, line, dot } of labels) {
      const mark = state.route?.landmarks.find((m) => m.region === region.id);
      const p = v(mark?.point || region.center).project(camera);
      const tx = (p.x * 0.5 + 0.5) * w,
        ty = (-p.y * 0.5 + 0.5) * h;
      const x = limit(tx + (tx > w * 0.5 ? -1 : 1) * Math.min(126, w * 0.26), 68, w - 68),
        y = limit(ty, 18, h - 20);
      let show =
        state.labels &&
        !!mark &&
        d > 45 &&
        p.z < 1 &&
        p.z > -1 &&
        tx > 0 &&
        tx < w &&
        ty >= 0 &&
        ty < h &&
        region.id !== state.region;
      if (show && occupied.some((q) => Math.abs(q[0] - x) < 125 && Math.abs(q[1] - y) < 34)) show = false;
      element.hidden = !show;
      line.style.display = dot.style.display = show ? '' : 'none';
      if (show) {
        element.style.left = x + 'px';
        element.style.top = y + 'px';
        occupied.push([x, y]);
        line.setAttribute('x1', tx);
        line.setAttribute('y1', ty);
        line.setAttribute('x2', x);
        line.setAttribute('y2', y);
        dot.setAttribute('cx', tx);
        dot.setAttribute('cy', ty);
      }
    }
  }
  function updateStats() {
    const d = camera.position.distanceTo(controls.target),
      mmPerPixel = (2 * d * Math.tan(T.MathUtils.degToRad(camera.fov / 2))) / stage.clientHeight,
      ideal = mmPerPixel * 75,
      power = 10 ** Math.floor(Math.log10(ideal)),
      fraction = ideal / power,
      scale = (fraction >= 5 ? 5 : fraction >= 2 ? 2 : 1) * power;
    $('scale-bar').querySelector('i').style.width = scale / mmPerPixel + 'px';
    $('scale-bar').querySelector('span').textContent =
      scale >= 1 ? `${Number(scale.toPrecision(2))} mm` : `${Number((scale * 1000).toPrecision(2))} µm`;
    $('scene-stats').textContent =
      `${model.cells.length} cells · ${model.routes.length} complete modeled routes · ${currentDetails.length} detailed · ${Math.round(renderer.info.render.triangles / 1000)}k triangles`;
  }
  function draw(now) {
    raf = 0;
    if (hidden || contextLost || suspended) return;
    const start = performance.now();
    if (tween) {
      const t = Math.min(1, (now - tween.start) / 650),
        e = t * t * (3 - 2 * t);
      camera.position.lerpVectors(tween.from, tween.to, e);
      controls.target.lerpVectors(tween.targetFrom, tween.targetTo, e);
      if (t >= 1) tween = null;
      else requestDraw();
    }
    if (corticalSections.state.active) {
      if (dirty) {
        renderer.setClearColor(globalThis.BTSViewer?.color() ?? 0x302f2d);
        renderer.clear();
        corticalSections.render();
        dirty = false;
        frameMs = performance.now() - start;
      }
      return;
    }
    controls.update();
    camera.updateMatrixWorld();
    if (!tween && performance.now() - lastMove > 125) {
      refreshDetails();
      refreshFibers();
      anatomyLOD.update();
    }
    if (dirty) {
      const floor =
        ((camera.position.distanceTo(controls.target) * 2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2))) /
          stage.clientHeight) *
        0.65;
      for (const g of [globalGroup, highlightGroup, sourceLineGroup])
        g.traverse((o) => o.userData.setMinimumRadius?.(g === highlightGroup ? floor * 2.35 : floor));
      renderer.render(scene, camera);
      updateLabels();
      updateStats();
      dirty = false;
      frameMs = performance.now() - start;
    }
  }
  async function loadScaffold() {
    $('load-text').textContent = 'Opening intact anatomy…';
    try {
      const data = await fetchAtlasJSON('/assets/finger-pathway-atlas/v4/scaffold.json');
      for (const record of data.meshes)
        if (record.category !== 'cortex' || ['FMA72662', 'FMA72666'].includes(record.id))
          anatomyLOD.add(record);
      scaffoldLoaded = true;
      $('load-state').hidden = true;
      requestDraw();
    } catch (error) {
      console.error(error);
      $('load-state').hidden = true;
      message(
        'Anatomical surfaces could not load. Individual cell pathways are still available. Reload to retry.',
      );
    }
  }
  for (const key of ['isolate', 'highlight'])
    $(key).onchange = (e) => {
      state[key] = e.target.checked;
      if (key === 'isolate' && state.isolate) state.highlight = $('highlight').checked = true;
      if (key === 'highlight' && !state.highlight) state.isolate = $('isolate').checked = false;
      refreshHighlight();
    };
  for (const name of ['skin', 'envelopes', 'labels', 'myelin', 'supports'])
    $(name).onchange = (e) => {
      state[name] = e.target.checked;
      detailGroup.traverse((o) => {
        if (o.isMesh && ['support', 'skin'].includes(o.userData.layer)) o.visible = state.supports;
      });
      for (const mesh of scaffoldGroup.children)
        mesh.visible = mesh.userData.category === 'skin' ? state.skin : state.envelopes;
      envelopeGroup.visible = state.envelopes;
      lastFiberKey = '';
      requestDraw();
    };
  $('quality').onchange = (e) => {
    state.quality = e.target.value;
    renderer.setPixelRatio(Math.min(devicePixelRatio, budgets[state.quality].pixelRatio));
    for (const { group } of detailCache.values()) dispose(group);
    detailCache.clear();
    for (const lines of sourceLines.values()) dispose(lines);
    sourceLines.clear();
    lastDetailKey = '';
    lastFiberKey = '';
    resize();
  };
  function suspend() {
    suspended = true;
    focusRequest++;
    tween = null;
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    clearTimeout(settleTimer);
  }
  function zoom(factor) {
    if (corticalSections.state.active) {
      const input = $('cortex-zoom');
      input.value = Number(input.value) + Math.log10(factor);
      input.dispatchEvent(new Event('input'));
    } else {
      tween = null;
      focusRequest++;
      const delta = camera.position.clone().sub(controls.target);
      camera.position
        .copy(controls.target)
        .add(delta.setLength(limit(delta.length() / factor, controls.minDistance, controls.maxDistance)));
      controls.update();
      requestDraw();
    }
  }
  const raycaster = new T.Raycaster(),
    pointer = new T.Vector2();
  canvas.addEventListener('pointerdown', (e) => {
    lastPointer = [e.clientX, e.clientY];
  });
  canvas.addEventListener('pointerup', (e) => {
    if (corticalSections.state.active) return;
    if (
      !lastPointer ||
      Math.hypot(e.clientX - lastPointer[0], e.clientY - lastPointer[1]) > 4 ||
      e.button !== 0
    )
      return;
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    );
    raycaster.setFromCamera(pointer, camera);
    raycaster.params.Line.threshold = Math.max(0.002, camera.position.distanceTo(controls.target) * 0.0015);
    const surfaces = [
      ...detailGroup.children.filter((g) => g.visible),
      ...fiberGroup.children.filter((g) => g.visible),
      ...sourceLineGroup.children.filter((g) => g.visible),
    ];
    const detailHit = raycaster.intersectObjects(surfaces, true)[0],
      lineHit =
        !detailHit &&
        raycaster.intersectObjects(
          globalGroup.visible ? globalGroup.children : highlightGroup.children,
          false,
        )[0],
      hit = detailHit || lineHit;
    if (!hit) return;
    let owner = hit.object;
    while (owner && !owner.userData.cellId && !owner.userData.owners) owner = owner.parent;
    const id =
        owner?.userData.cellId || owner?.userData.owners?.[hit.instanceId ?? Math.floor(hit.index / 2)],
      route = model.routes.find((r) => r.cellIds.includes(id));
    if (route) onPick(route, id);
  });
  resize();
  loadScaffold();
  return {
    corticalSections,
    model,
    state,
    scene,
    camera,
    renderer,
    controls,
    goRegion,
    select,
    landmark,
    inspectCell,
    byId,
    pathMap,
    zoom,
    suspend,
    get diagnostics() {
      return {
        version: 4,
        registeredCells: model.cells.length,
        routes: model.routes.length,
        buildMs: buildTime,
        lastFrameMs: frameMs,
        detailCache: detailCache.size,
        visibleDetails: currentDetails.length,
        scaffoldLoaded,
        anatomy: anatomyLOD.diagnostics,
        restoredAnchors: detailCache.size,
        triangles: renderer.info.render.triangles,
        drawCalls: renderer.info.render.calls,
        units: 'mm',
        clippingPlanes: renderer.clippingPlanes.length,
      };
    },
  };
}
