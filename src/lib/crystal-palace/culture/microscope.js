// Read-only in-world display. Only the dish ledger drives growth. Looking
// away, switching dishes or changing the render rate cannot advance a dish.
const ink = '#172b2b', paper = '#f4ecd8', pale = '#a1c7bc';
const mint = '#82e4bf', amber = '#f5ba70', field = '#0b1719';
const unit = x => Math.min(1, Math.max(0, x || 0));
const growthSteps = 320;

export function fieldRequest(dish) {
  if (!dish?.attached) return null;
  const { id, adhesion, support } = dish;
  const cellCount = Math.min(dish.attached, 3);
  // The dimensionless growth index spans a bounded illustrative trajectory
  // of 320 native solver ticks. It has no mapping to wall time or culture age.
  const target = Math.round(growthSteps * unit(dish.growth));
  return { id, key: [id, cellCount, adhesion, support].join('/'),
    cellCount, adhesion: unit(adhesion), support: unit(support), target };
}

// Population overview while the field is empty or the worker is starting.
// Each point represents one model cell. Positions and cluster sizes are
// schematic. The solver view replaces this drawing after attachment.
function overview(c, d) {
  const circle = (x, y, r, color) => {
    c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fillStyle = color; c.fill();
  };
  const ring = (r, color) => {
    c.strokeStyle = color; c.lineWidth = 2;
    c.beginPath(); c.arc(340, 285, r, 0, 2 * Math.PI); c.stroke();
  };
  circle(340, 285, 188, '#102325');
  ring(193, '#61827b'); ring(183, '#375452');
  for (let i = 0; i < 60; i++) {
    const t = i * Math.PI / 30, r = i % 5 ? 179 : 170;
    c.strokeStyle = '#55736b'; c.lineWidth = i % 5 ? 1 : 3;
    c.beginPath(); c.moveTo(340 + r * Math.cos(t), 285 + r * Math.sin(t));
    c.lineTo(340 + 183 * Math.cos(t), 285 + 183 * Math.sin(t)); c.stroke();
  }
  if (!d?.cells) return;
  const groups = Math.ceil(d.clumps / 4), n = d.cells - d.clumps + groups;
  for (let i = 0; i < d.cells; i++) {
    const clustered = i < d.clumps, j = clustered ? Math.floor(i / 4) : groups + i - d.clumps;
    const a = 2.39996 * j, r = 153 * Math.sqrt((j + .5) / n);
    const x = 340 + Math.cos(a) * r + (clustered ? (i % 2 - .5) * 10 : 0);
    const y = 285 + Math.sin(a) * r + (clustered ? (Math.floor(i / 2) % 2 - .5) * 10 : 0);
    const color = clustered ? amber : i >= d.cells - d.attached ? mint : paper;
    circle(x, y, 7, color + '45'); circle(x, y, 4, color);
  }
}

function paint(c, d, frame, failed) {
  function rect(x, y, w, h, color) {
    c.fillStyle = color; c.fillRect(x, y, w, h);
  }
  function label(title, x, y, px, color = paper, width = 630, right = false) {
    c.textAlign = right ? 'right' : 'left';
    c.fillStyle = color;
    c.font = `600 ${px}px "Twentieth Century", Arial, sans-serif`;
    c.fillText(title, x, y, width);
  }
  rect(0, 0, 1024, 576, ink);
  rect(0, 0, 1024, 68, paper);
  label('CELL BEHAVIOR    /    MICROSCOPY', 25, 46, 32, ink);
  const title = !d ? 'STANDBY' : d.id === 'control' ? 'CULTURE B' : 'CULTURE A';
  label(title, 997, 46, 32, ink, 280, true);
  rect(0, 68, 680, 452, field);
  if (frame) c.drawImage(frame.image, 0, 68);
  else {
    overview(c, d);
    if (!d?.cells) label(!d ? 'Awaiting dish' : 'No cells', d ? 407 : 458, 299, 36, pale, 240, true);
  }
  rect(680, 68, 2, 452, '#55736b');
  label('TOTAL CELLS', 708, 116, 24, pale);
  label(d ? d.cells : '—', 995, 198, 85, paper, 280, true);
  for (const [i, name, value, color] of [
    [0, 'Attached', d?.attached, mint],
    [1, 'In clumps', d?.clumps, amber],
    [2, 'Growth', d?.growth, pale],
  ]) {
    const y = 263 + i * 90;
    const fraction = i === 2 ? unit(value) : unit(value / d?.cells);
    label(name, 708, y, 30, color, 170);
    label(d ? i === 2 ? Math.round(fraction * 100) + '%' : value : '—', 995, y, 33, paper, 100, true);
    rect(708, y + 17, 287, 9, '#35514e');
    rect(708, y + 17, 287 * fraction, 9, color);
  }
  rect(0, 520, 1024, 56, '#263f3d');
  const target = Math.round(growthSteps * unit(d?.growth));
  const progress = frame?.limited ? '   ·   limit' : frame?.step < target
    ? '   ·   solving ' + Math.floor(100 * frame.step / target) + '%' : '';
  const status = frame ? `Sample   /   ${frame.cells} ${frame.cells === 1 ? 'cell' : 'cells'}   ·   ${frame.tips} tips${progress}`
    : !d ? 'Simulated microscopy' : !d.cells ? 'Empty field'
    : !d.attached ? 'Suspension   /   schematic'
    : failed ? 'Dish overview   /   field unavailable' : 'Dish overview   /   solving field';
  label(status, 25, 557, 26, paper, 625);
  const mixed = Object.values(d?.fractions || {}).filter(v => v > 1e-6).length > 1;
  label(d?.volume ? d.medium + (mixed ? ' mix' : '') : '—', 996, 557, 25, pale, 295, true);
}

export function createMicroscope() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 576;
  const c = canvas.getContext('2d', { alpha: false });
  let worker, frame, key, signature, lastDish;
  let failed = false, busy = false, dirty = true, disposed = false, elapsed = 0;
  paint(c, null);

  function release() {
    frame?.image.close();
    frame = null;
  }
  function fail() {
    worker?.terminate();
    failed = dirty = true;
    release();
  }
  function request(job) {
    try {
      if (!worker) {
        worker = new Worker(new URL('./microscope-worker.js', import.meta.url), { type: 'module' });
        worker.onerror = fail;
        worker.onmessage = ({ data }) => {
          busy = false;
          if (disposed || data.key !== key) return data.image.close();
          release();
          frame = data;
          dirty = true;
        };
      }
      busy = true;
      worker.postMessage(job);
    } catch { fail(); }
  }
  function update(d, dt) {
    if (disposed) return false;
    elapsed += dt;
    if (lastDish === d?.id && elapsed < .2) return false;
    lastDish = d?.id;
    elapsed = 0;
    const job = fieldRequest(d);
    if (key !== job?.key || frame?.step > job?.target) {
      key = job?.key;
      release();
      dirty = true;
    }
    if (job && !failed && !busy && !frame?.limited && (!frame || frame.step < job.target)) request(job);
    const next = d && [d.id, d.cells, d.attached, d.clumps, Math.round(d.growth * 100),
      d.medium, d.volume > 0].join('/');
    if (!dirty && next === signature) return false;
    signature = next;
    dirty = false;
    paint(c, d, frame, failed);
    return true;
  }
  function dispose() {
    disposed = true;
    worker?.terminate();
    release();
  }
  return { canvas, update, dispose };
}
