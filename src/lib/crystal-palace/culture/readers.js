// Accessory trays and live readouts for the six reference housings.
// The original instrument meshes and controls stay in their native frames.
import * as T from 'three';
import { hardware, joint } from './fixtures-geometry.js';
import { createMicroscope } from './microscope.js';
import { MEDIA } from './model.js';
import { names } from './bench.js';

// Bounds measured from the room's 07 working-model assets. Dimensions in metres.
// station, seat, face depth, seat height, screen height, screen width, title
export const readerMounts = [
  ['07-03', 'scope',     .282, .160, .650, .51, 'Microscope'],
  ['07-04', 'timeLapse', .203, .130, .500, .43, 'Time lapse'],
  ['07-05', 'imager',    .289, .130, .500, .43, 'Population image'],
  ['07-07', 'counter',   .110, .110, .432, .33, 'Cell counter'],
  ['07-11', 'reader',    .303, .130, .500, .39, 'Plate reader'],
  ['07-14', 'cold',      .580, 1.02, 1.47, .46, 'Media return'],
];

function mount(h, root, spec, canvas) {
  const [station, id, face, y, elevation, width, title] = spec;
  const { box, disc, ring, slot, steel, dark, green, bezel } = h;
  const cold = id === 'cold', counter = id === 'counter';
  // The freezer front faces a neighboring machine. Use the exposed right wall.
  const frame = cold ? joint(root, 'Side rack') : root;
  if (cold) frame.rotation.y = Math.PI / 2;
  const z = face + .096, r = counter ? .035 : cold ? .055 : .075;
  const tray = cold ? .340 : .238;

  box(frame, steel, 0, y - .023, z, tray, .032, .197, .008);
  box(frame, dark, 0, y - .008, z, tray - .012, .006, .183, .003);
  disc(frame, steel, 0, y - .003, z, r, .006);
  ring(frame, green, 0, y, z, r, .004);
  if (counter) h.turn(frame, steel, 0, y, z, [[.033,0],[.031,.025],[.027,.025],[.027,0]]);
  for (const sign of [-1, 1]) {
    const x = sign * (tray / 2 - .018);
    box(frame, dark, x, y - .049, face + .035, .019, .024, .157);
    if (cold) {
      box(frame, steel, x, y - .058, face - .018, .032, .085, .074, .005);
      box(frame, steel, x, y + .038, z, .011, .086, .182, .004);
      box(frame, green, x * .55, y + .009, z, .009, .029, .155, .003);
    } else {
      box(frame, steel, x, (y-.04)/2, z, .021, y-.04, .025, .004);
      box(frame, dark, x, .006, z, .033, .012, .078, .004);
    }
  }
  slot(frame, id, title + (counter ? ' · tube' : cold ? ' · stock' : ' · dish'), 0, y, z);

  const screenZ = cold ? .618 : .10;
  const tilt = cold ? -.10 : id === 'scope' ? -.14 : -.26;
  const armX = id === 'scope' ? .185 : 0;
  const armZ = cold ? .564 : id === 'scope' ? screenZ - .055 : -face - .019;
  const base = cold ? y - .046 : 0;
  box(frame, steel, armX, (base + elevation)/2, armZ, .032, elevation - base, .034, .004);
  if (!cold) box(frame, dark, armX, .009, armZ, .089, .018, .08, .005);
  const jointZ = screenZ - .050;
  if (jointZ > armZ) box(frame, steel, armX, elevation, (armZ+jointZ)/2, .03, .031, jointZ-armZ, .004);
  box(frame, dark, armX, elevation, jointZ, .072, .066, .063, .008);
  bezel(frame, 0, elevation, screenZ, width, tilt);

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
  const mesh = new T.Mesh(new T.PlaneGeometry(width, width * 9 / 16),
    new T.MeshBasicMaterial({ map, toneMapped: false }));
  mesh.name = station + ' · ' + title;
  mesh.rotation.x = tilt;
  mesh.position.set(0, elevation, screenZ);
  frame.add(mesh);
  return { id, mesh, canvas };
}

const ink='#172b2b', paper='#f4ecd8', mint='#82e4bf', amber='#f5ba70', quiet='#a1c7bc';
const pct = v => Math.round(v * 100) + '%';
const ratio = (value,total) => total ? value/total : 0;
const titles = {
  timeLapse: 'Attachment and clumping over time',
  imager: 'One point per simulated cell',
  counter: 'Mobile, clumped and pelleted cells',
  reader: 'Medium composition by volume',
  cold: 'Stock remaining and fluid properties',
};

function paint(canvas, spec, d, history) {
  const [station, id,,,,, title] = spec;
  const c = canvas.getContext('2d');
  const rect = (x,y,w,h,color) => { c.fillStyle=color; c.fillRect(x,y,w,h); };
  function label(value,x,y,size,color=paper,limit=475,align='left') {
    c.fillStyle=color; c.textAlign=align; c.textBaseline='middle';
    c.font=`600 ${size}px "Twentieth Century", Arial, sans-serif`;
    c.fillText(value,x,y,limit);
  }
  const row = (i,name,value,color=paper) => {
    const y = 81 + i*60;
    label(name,18,y,25,color,272);
    label(value,492,y,35,color,190,'right');
    if (i < 2) rect(18,y+29,476,1,'#49645f');
  };
  rect(0,0,512,288,ink);
  rect(0,0,512,45,paper);
  label(title.toUpperCase(),16,24,26,ink,315);
  label(d ? names[d.id] : station,496,24,22,ink,154,'right');
  rect(0,245,512,43,'#263f3d');
  label(id==='timeLapse' && d ? 'Dish fraction    /    last 41 samples' : titles[id],18,268,21,quiet);
  if (!d) {
    const target = id==='counter' ? 'a tube or vial' : id==='cold' ? 'a media bottle' : 'a culture dish';
    label('Place ' + target,256,122,35,mint,476,'center');
    label('on the green ring',256,168,28,paper,476,'center');
  } else if (id === 'counter') {
    row(0,'Mobile cells',d.suspended,mint);
    row(1,'Of those, in clumps',d.clumps,amber);
    row(2,'Pelleted cells',d.pelleted);
  } else if (id === 'cold') {
    row(0,'Remaining',d.volume + ' / ' + d.capacity,mint);
    row(1,'Relative density',d.volume ? d.density.toFixed(2) : '—');
    row(2,'Relative viscosity',d.volume ? d.viscosity.toFixed(2) : '—');
  } else if (id === 'reader') {
    Object.entries(MEDIA).forEach(([key, medium],i) => {
      const y = 78 + 61*i;
      const fraction = d.fractions[key];
      label(medium.label,18,y,26);
      label(d.volume ? pct(fraction) : '—',492,y,27,paper,100,'right');
      rect(18,y+17,474,9,'#3e5858');
      rect(18,y+17,474*fraction,9,'#'+medium.color.toString(16).padStart(6,'0'));
    });
  } else if (id === 'imager') {
    // Category grid, not inferred cell coordinates or a synthetic microscope.
    const bins = [['Attached',d.attached,mint],['Clumped',d.clumps,amber],['Free',d.suspended-d.clumps,paper]];
    let index=0;
    bins.forEach(([name,count,color],i) => {
      label(name,15,79+60*i,23,color,120);
      label(count,186,79+60*i,25,color,58,'right');
      for (let j=0;j<count;j++,index++) {
        c.fillStyle=color;
        c.beginPath(); c.arc(214 + (index%20)*14.4,66 + Math.floor(index/20)*14.4,5.25,0,2*Math.PI); c.fill();
      }
    });
  } else {
    // A rolling, uniformly sampled history from this seating only.
    label('Attached ' + d.attached,18,72,23,mint,229);
    label('Clumped ' + d.clumps,492,72,23,amber,229,'right');
    for (let i=0;i<3;i++) {
      label((100 - 50*i) + '%',69,109+56*i,17,quiet,57,'right');
      rect(78,108+56*i,408,1,'#47635e');
    }
    for (const [key,color] of [['attached',mint],['clumps',amber]]) {
      c.beginPath(); c.lineWidth=3; c.strokeStyle=color;
      let x, y;
      history.forEach((point,i) => {
        x = 81 + i*10; y = 221 - 112*ratio(point[key],point.cells);
        c.lineTo(x,y);
      });
      c.stroke(); c.fillStyle=color;
      c.beginPath(); c.arc(x,y,5,0,Math.PI*2); c.fill();
    }
  }
}

export function createReaders({ stations, slots }) {
  const h = hardware(), scope = createMicroscope(), screens = [];
  for (const spec of readerMounts) {
    const [station,id,,,,,title] = spec;
    const root = stations[station] ??= joint(null, station + ' · ' + title);
    const canvas = id==='scope' ? scope.canvas : document.createElement('canvas');
    if (canvas !== scope.canvas) {
      canvas.width=512; canvas.height=288;
      paint(canvas,spec,null,[]);
    }
    screens.push(mount(h,root,spec,canvas));
  }
  h.flush();
  slots.push(...h.slots);
  const position = new T.Vector3(), stamps = new Map(), history = [];
  let elapsed = 0, period = 0, previous;
  function update(lookup, dtSeconds, eye) {
    elapsed += dtSeconds;
    if (elapsed < .2) return;
    const dt = elapsed;
    elapsed = 0;
    for (const [index, {id,mesh,canvas}] of screens.entries()) {
      const near = !eye || mesh.getWorldPosition(position).distanceToSquared(eye) < 16;
      if (!near && id !== 'timeLapse') continue;
      const d = lookup(id);
      if (id === 'scope') {
        if (scope.update(d,dt)) mesh.material.map.needsUpdate=true;
        continue;
      }
      let sampled = false;
      if (id === 'timeLapse') {
        if (previous !== d?.id) { history.length=0; previous=d?.id; period=0; }
        period += dt;
        if (d && (!history.length || period >= 1)) {
          if (history.length === 41) history.shift();
          history.push({ cells:d.cells, attached:d.attached, clumps:d.clumps });
          sampled = true;
          period = 0;
        }
      }
      if (!near) continue;
      const stamp = d ? [d.id,d.volume,d.cells,d.clumps,d.attached,d.pelleted,d.color].join('/') : '';
      if (!sampled && (stamps.get(id) || '') === stamp) continue;
      paint(canvas,readerMounts[index],d,history);
      mesh.material.map.needsUpdate=true;
      stamps.set(id,stamp);
    }
  }
  return { screens, update, dispose: () => scope.dispose() };
}
