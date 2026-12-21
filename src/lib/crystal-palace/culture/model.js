// Accelerated, illustrative mechanics. All fluid, load, transport and growth
// coefficients are dimensionless scene parameters, not experimental settings.
// Time here is animation time. Only the dish viewer runs the Cell Behavior engine.
export const MEDIA = Object.freeze({
  support: Object.freeze({label:'Neural support', color:0xe78789, density:1.03, viscosity:1.12, adhesion:.62, support:1}),
  matrix: Object.freeze({label:'Matrix blend', color:0xd39d4c, density:1.05, viscosity:1.87, adhesion:1, support:.56}),
  carrier: Object.freeze({label:'Carrier', color:0x78c4e4, density:1, viscosity:.9, adhesion:.08, support:0}),
});
const mediaIds = Object.keys(MEDIA);
const dishes = ['dish','control'];
const loads = ['vial','tube','balance'];
const capacities = {vial:2, tube:4, balance:2, dish:6, control:6, pipette:1, waste:28, support:8, matrix:8, carrier:8};
const vesselIds = Object.keys(capacities);
const population = 240;
const frequency = 60;
const dt = 1 / frequency;
const ok = message => ({ok:true, message});
const reject = message => ({ok:false, message});

function vessel(id) {
  const fluid = {support:0, matrix:0, carrier:0};
  const stock = mediaIds.includes(id);
  const volume = stock || id === 'vial' || id === 'balance' ? capacities[id] : 0;
  fluid[stock ? id : 'carrier'] = volume;
  return {
    fluid, volume, capacity:capacities[id], thaw:id === 'vial' ? 0 : 1,
    cells:id === 'vial' ? population : 0, pelleted:0, clumps:0, attached:0, growth:0,
    // Integrated fractional fluxes let small populations move one cell at a time.
    aggregation:0, settling:0, binding:0,
  };
}

export function createCulture() {
  return {
    version:1, remainder:0,
    vessels:Object.fromEntries(vesselIds.map(id => [id,vessel(id)])),
    rotor:{phase:'idle', running:false, speed:0, angle:0, time:0, load:[]},
  };
}

function property(v, name) {
  if (!v.volume) return 0;
  let sum = 0;
  for (const id of mediaIds) sum += v.fluid[id] * MEDIA[id][name];
  return sum / v.volume;
}

const suspended = v => v.cells - v.attached - v.pelleted;

// Summaries are new objects, independent of the live inventory.
export function summarizeVessel(v) {
  if (!v) return null;
  const {volume,capacity,thaw,cells,clumps,attached,pelleted,growth} = v;
  const fractions = {};
  let dominant = null, color = 0;
  for (const id of mediaIds) {
    fractions[id] = volume ? v.fluid[id] / volume : 0;
    if (fractions[id] > (fractions[dominant] || 0)) dominant = id;
  }
  for (const shift of [0,8,16]) {
    let channel = 0;
    for (const id of mediaIds) channel += fractions[id] * ((MEDIA[id].color >> shift) & 255);
    color |= Math.round(channel * thaw + ((0xe5f9ff >> shift) & 255) * (1-thaw)) << shift;
  }
  return {
    volume,capacity,fill:volume/capacity,color:volume ? color : 0xd8edf1,thaw,
    medium:dominant ? MEDIA[dominant].label : 'Empty', fractions,
    density:property(v,'density'), viscosity:property(v,'viscosity'),
    support:property(v,'support'), adhesion:property(v,'adhesion'),
    cells,attached,suspended:suspended(v),clumps,pelleted,pellet:cells ? pelleted/cells : 0,growth,
  };
}

export function summarize(state,id) {
  if (!vesselIds.includes(id)) return null;
  const summary = summarizeVessel(state.vessels[id]);
  summary.id = id;
  return summary;
}

// A unit plunger stroke carries a proportional aliquot of each liquid. Clumps
// are counted as cells in clusters, a subset of the mobile population.
export function transfer(state, fromId, toId) {
  if (!vesselIds.includes(fromId) || !vesselIds.includes(toId) || fromId === toId ||
      (fromId !== 'pipette' && toId !== 'pipette')) return reject('Use the pipette between two vessels.');
  if (fromId === 'waste' || mediaIds.includes(toId)) return reject('Stocks dispense only. Waste collects only.');
  const {rotor,vessels} = state;
  const source = vessels[fromId], target = vessels[toId];
  if (rotor.load.includes(fromId) || rotor.load.includes(toId)) return reject('Wait for the rotor to stop.');
  if (source.thaw < 1 || target.thaw < 1) return reject('Sample still frozen.');
  if (!source.volume) return reject('No liquid to draw.');
  if (target.capacity === target.volume) return reject('Vessel full.');
  const mobile = suspended(source);
  const cells = Math.round(mobile / source.volume);
  const clusters = mobile ? Math.round(cells * source.clumps / mobile) : 0;
  for (const id of mediaIds) {
    const portion = source.fluid[id] / source.volume;
    source.fluid[id] -= portion;
    target.fluid[id] += portion;
  }
  source.volume--;
  target.volume++;
  source.cells -= cells;
  target.cells += cells;
  source.clumps -= clusters;
  target.clumps += Math.round(clusters * .72); // Partial dispersion in transit.
  if (!suspended(source)) source.aggregation = source.settling = source.binding = 0;
  const note = source.pelleted ? ' · Pellet remains' : source.attached ? ' · Attached cells remain' : '';
  return ok((toId === 'pipette' ? 'Drew' : 'Released') + ' 1 unit · ' + cells + ' cells' + note);
}

export function mix(state, id) {
  if (!loads.includes(id) && !dishes.includes(id)) return reject('Mix a sample vessel.');
  const v = state.vessels[id];
  if (state.rotor.load.includes(id)) return reject('Wait for the rotor to stop.');
  if (v.thaw < 1) return reject('Sample still frozen.');
  if (!v.volume) return reject('No liquid in vessel.');
  v.clumps = Math.floor(v.clumps * .2 + v.pelleted * .12);
  v.pelleted = v.aggregation = v.settling = 0;
  return ok('Mixed · ' + suspended(v) + ' suspended · ' + v.attached + ' attached');
}

export function toggleRotor(state, context = {}) {
  const {rotor,vessels} = state;
  if (rotor.running) {
    rotor.phase = 'braking';
    return ok('Rotor braking');
  }
  if (!context.lidClosed) return reject('Rotor lid open.');
  const ids = context.rotor;
  if (!Array.isArray(ids) || ids.length !== 2 || ids[0] === ids[1] || !ids.every(id => loads.includes(id)))
    return reject('Two opposing loads required.');
  const pair = ids.map(id => vessels[id]);
  if (pair.some(v => v.thaw < 1)) return reject('Sample still frozen.');
  if (pair.some(v => !v.volume)) return reject('Empty rotor load.');
  // Symmetric seats, equal tare, opposing radial moments.
  const [a,b] = pair.map(v => v.volume * property(v,'density'));
  if (Math.abs(a-b) > .025 * Math.max(a,b)) return reject('Rotor imbalance · check both loads.');
  Object.assign(rotor,{phase:'accelerating',running:true,time:0,load:[...ids]});
  return ok('Rotor accelerating');
}

function separate(v, speed) {
  const mobile = suspended(v);
  if (!mobile) return;
  // Relative sedimentation with equal-radius seats. Drift scales with angular
  // speed squared, density contrast and effective cluster radius squared.
  const drift = speed ** 2 * (1.16 - property(v,'density')) / property(v,'viscosity');
  v.settling += dt * drift * 3 * (mobile + v.clumps);
  const count = Math.min(mobile, Math.floor(v.settling));
  v.settling -= count;
  v.clumps -= Math.min(v.clumps, Math.round(2 * count * v.clumps / (mobile + v.clumps)));
  v.pelleted += count;
}

function moveRotor(state, context) {
  const r = state.rotor;
  if (!r.running) return;
  const seated = r.load.every((id,i) => context.rotor?.[i] === id);
  if (!context.lidClosed || !seated) r.phase = 'braking';
  r.time += dt;
  if (r.time >= 4.5) r.phase = 'braking';
  if (r.phase === 'accelerating') {
    r.speed = Math.min(1,r.speed + dt / 1.2);
    if (r.speed === 1) r.phase = 'spinning';
  } else if (r.phase === 'braking') {
    r.speed = Math.max(0,r.speed - dt / 1.4);
    if (!r.speed) Object.assign(r,{phase:'idle',running:false,load:[],time:0});
  }
  r.angle = (r.angle + r.speed * dt * 14) % (2*Math.PI);
  if (seated) for (const id of r.load) separate(state.vessels[id],r.speed);
}

function evolve(v, plate, incubating) {
  const mobile = suspended(v);
  const free = mobile - v.clumps;
  const viscosity = property(v,'viscosity');
  if (mobile) {
    // Contact formation depends on available singles and local concentration.
    const encounters = .21 * free * free / (120 * v.volume * viscosity);
    v.aggregation += dt * (encounters - .085 * v.clumps);
    const change = Math.max(-v.clumps,Math.min(free,Math.trunc(v.aggregation)));
    v.aggregation -= change;
    v.clumps += change;
  }
  if (!plate) return;
  if (mobile) {
    // Matrix and confinement affect binding. A suspended cluster presents less
    // accessible surface per cell. Attached cells stay when liquid is removed.
    const rate = property(v,'adhesion') * (incubating ? .62 : .018) / Math.sqrt(viscosity);
    v.binding += dt * rate * (mobile - .72 * v.clumps);
    const count = Math.min(mobile,Math.floor(v.binding));
    v.binding -= count;
    v.attached += count;
    v.clumps = Math.min(v.clumps,mobile-count);
  }
  if (incubating && v.attached) {
    const drive = property(v,'support') * Math.sqrt(v.attached/v.cells);
    v.growth += dt * .27 * drive * (1-v.growth);
  }
}

export function stepCulture(state, dtSeconds, context = {}) {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return;
  // Fixed ticks across displays. Ignore extended time in background tabs.
  const ticks = state.remainder + Math.min(dtSeconds,60) * frequency;
  const count = Math.floor(ticks + 1e-9);
  state.remainder = Math.max(0,ticks-count);
  const {vessels} = state;
  for (let i=0; i<count; i++) {
    if (context.warming === 'vial' && !state.rotor.load.includes('vial')) {
      const next = vessels.vial.thaw + dt / 4;
      vessels.vial.thaw = next > 1-1e-9 ? 1 : next;
    }
    moveRotor(state,context);
    for (const id of vesselIds) {
      const v = vessels[id];
      if (!v.cells || !v.volume || v.thaw < 1 || id === 'waste' || state.rotor.load.includes(id)) continue;
      evolve(v,dishes.includes(id),context.incubating?.includes(id));
    }
  }
}

const between = (value,max=1) => Number.isFinite(value) && value >= 0 && value <= max;
const quantity = (value,max) => Number.isInteger(value) && between(value,max);

export function validateCulture(state) {
  if (state?.version !== 1 || !between(state.remainder) || state.remainder === 1 || !state.vessels ||
      Object.keys(state.vessels).length !== vesselIds.length) return false;
  const r = state.rotor;
  if (!r || !between(r.speed) || !between(r.angle,2*Math.PI) || !between(r.time,7) ||
      !['idle','accelerating','spinning','braking'].includes(r.phase) || r.running !== (r.phase !== 'idle') ||
      !Array.isArray(r.load) || r.load.length !== (r.running ? 2 : 0) ||
      (r.running ? r.load[0] === r.load[1] || !r.load.every(id => loads.includes(id)) : r.speed !== 0)) return false;
  let cells = 0;
  const totals = {support:0,matrix:0,carrier:0};
  for (const id of vesselIds) {
    const v = state.vessels[id];
    if (!v || v.capacity !== capacities[id] || !quantity(v.volume,v.capacity) ||
        !quantity(v.cells,population) || !quantity(v.attached,dishes.includes(id) ? v.cells : 0) ||
        !quantity(v.pelleted,loads.includes(id) ? v.cells : 0) || !quantity(v.clumps,suspended(v)) ||
        !between(v.thaw) || (id !== 'vial' && v.thaw !== 1) || !between(v.growth) ||
        !between(v.binding) || !between(v.settling) || !Number.isFinite(v.aggregation) ||
        Math.abs(v.aggregation)>1 || !v.fluid || Object.keys(v.fluid).length !== mediaIds.length) return false;
    if ((!v.volume && suspended(v)) || (v.growth && !v.attached) || (mediaIds.includes(id) && (v.cells || v.fluid[id] !== v.volume))) return false;
    let amount = 0;
    for (const key of mediaIds) {
      if (!between(v.fluid[key],v.volume+1e-8)) return false;
      amount += v.fluid[key];
      totals[key] += v.fluid[key];
    }
    if (Math.abs(amount-v.volume)>1e-8) return false;
    cells += v.cells;
  }
  return cells===population && mediaIds.every(key => Math.abs(totals[key] - (key==='carrier' ? 12 : 8))<1e-8);
}
