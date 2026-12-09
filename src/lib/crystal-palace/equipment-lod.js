// Each tile contains the same Blender stations in both representations. The overview
// stays visible during transfer and decoding, including after a failed request.
const ENTER_METRES = 8;
const LEAVE_METRES = 9.5;
const ACTIVE_TRIANGLE_BUDGET = 540000;
const CACHE_TRIANGLE_BUDGET = 1100000;
const RETRY_MS = 30000;

function distanceToTile(tile, eye) {
  const [x0, y0, z0, x1, y1, z1] = tile.bounds;
  return Math.hypot(
    Math.max(x0 - eye.x, 0, eye.x - x1),
    Math.max(y0 - eye.y, 0, eye.y - y1),
    Math.max(z0 - eye.z, 0, eye.z - z1),
  );
}

export function createEquipmentLOD({ overview, base, loader, signal, disposeModel, targets, prepareModel, invalidateShadows, placedStations = {} }) {
  const requests = new AbortController();
  const tiles = [];
  const stats = { active: 0, cached: 0, triangles: 0 };
  overview.userData.equipmentDetail = stats;
  overview.traverse(node => {
    const { equipmentCell, equipmentBounds, detailTriangles } = node.userData;
    if (equipmentCell) {
      const bounds=Array.isArray(equipmentBounds)?[...equipmentBounds]:[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
      node.traverse(child=>{const r=placedStations[child.userData.equipmentId];if(!r)return;const [x,z,w,d,a,top,bottom]=r,ex=Math.abs(Math.cos(a))*w+Math.abs(Math.sin(a))*d,ez=Math.abs(Math.sin(a))*w+Math.abs(Math.cos(a))*d;bounds[0]=Math.min(bounds[0],x-ex);bounds[1]=Math.min(bounds[1],bottom);bounds[2]=Math.min(bounds[2],z-ez);bounds[3]=Math.max(bounds[3],x+ex);bounds[4]=Math.max(bounds[4],top);bounds[5]=Math.max(bounds[5],z+ez);});
      tiles.push({ code: equipmentCell, bounds, triangles: detailTriangles, low: node, high: null, wanted: false, lastUse: 0, retry: 0 });
    }
  });
  let enabled = true;
  let stopped = false, fetching = false, lastEye = null, lastCheck = -Infinity;
  let queue = [];

  function release(tile) {
    targets.unregister(tile.high);
    tile.high.removeFromParent();
    disposeModel(tile.high);
    tile.high = null;
    tile.low.visible = true;
  }

  function showAvailable() {
    let cachedTriangles = 0;
    const idle = [];
    stats.active = stats.cached = stats.triangles = 0;
    for (const tile of tiles) {
      if (!tile.high) continue;
      if (tile.low.visible === tile.wanted) invalidateShadows?.();
      tile.high.visible = tile.wanted;
      tile.low.visible = !tile.wanted;
      cachedTriangles += tile.triangles;
      stats.cached++;
      if (tile.wanted) {
        tile.lastUse = performance.now();
        stats.active++;
        stats.triangles += tile.triangles;
      } else idle.push(tile);
    }
    idle.sort((a,b) => a.lastUse - b.lastUse);
    for (const tile of idle) {
      if (cachedTriangles <= CACHE_TRIANGLE_BUDGET && stats.cached <= 9) break;
      release(tile);
      stats.cached--;
      cachedTriangles -= tile.triangles;
    }
  }

  async function next() {
    if (stopped || !enabled || fetching) return;
    const tile = queue.find(item => !item.high && item.retry <= performance.now());
    if (!tile) return;
    fetching = true;
    try {
      const url = new URL(`equipment-grab/${tile.code}.glb`, base);
      const assetVersion = { 'cell-33':'atrium1', 'cell-34':'atrium1', 'cell-43':'atrium1',
        'cell-44':'atrium1', 'cell-41':'controls3', 'cell-42':'controls2' }[tile.code];
      if (assetVersion) url.searchParams.set('v', assetVersion);
      const response = await fetch(url, { signal: requests.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = await response.arrayBuffer();
      if (stopped || !tile.wanted) return;
      const { scene } = await loader.parseAsync(bytes, new URL('.', url).href);
      if (stopped) { disposeModel(scene); return; }
      scene.name = `Equipment detail ${tile.code}`;
      prepareModel?.(scene);
      tile.high = scene;
      overview.add(scene);
      targets.register(scene);
      showAvailable();
    } catch (error) {
      if (!stopped) {
        tile.retry = performance.now() + RETRY_MS;
        console.warn(`Palace equipment detail ${tile.code}`, error);
      }
    } finally {
      fetching = false;
      if (!stopped) void next();
    }
  }

  function update(point) {
    if (stopped || !enabled || !point) return;
    const eye = { x: point.x, y: point.y + 1.5, z: point.z };
    const now = performance.now();
    if (lastEye && now - lastCheck < 1000 && Math.hypot(
      eye.x - lastEye.x, eye.y - lastEye.y, eye.z - lastEye.z) < .35) return;
    lastEye = eye;
    lastCheck = now;
    const candidates = [];
    for (const tile of tiles) {
      const distance = distanceToTile(tile, eye);
      if (distance <= (tile.wanted ? LEAVE_METRES : ENTER_METRES)) {
        // Resolve overlapping boxes by their centers and keep a small switching margin.
        const b = tile.bounds;
        const centre = Math.hypot(eye.x - (b[0]+b[3])*.5, eye.z - (b[2]+b[5])*.5);
        candidates.push({ tile, rank: distance + centre * .08 - (tile.wanted ? .4 : 0) });
      }
      tile.wanted = false;
    }
    candidates.sort((a,b) => a.rank - b.rank);
    queue = [];
    let triangles = 0;
    for (const {tile} of candidates) {
      if (queue.length >= 5) break;
      if (queue.length && triangles + tile.triangles > ACTIVE_TRIANGLE_BUDGET) continue;
      triangles += tile.triangles;
      tile.wanted = true;
      queue.push(tile);
    }
    showAvailable();
    void next();
  }

  function dispose() {
    if (stopped) return;
    stopped = true;
    requests.abort();
    signal?.removeEventListener('abort', dispose);
    for (const tile of tiles) if (tile.high) release(tile);
    stats.active = stats.cached = stats.triangles = 0;
    delete overview.userData.equipmentDetail;
  }
  signal?.addEventListener('abort', dispose, { once: true });
  if (signal?.aborted) dispose();
  return { update, dispose, stats, setEnabled(value){if(enabled===!!value)return;enabled=!!value;lastEye=null;lastCheck=-Infinity;if(!enabled){queue=[];for(const tile of tiles)tile.wanted=false;showAvailable();}} };
}
