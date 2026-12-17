/**
 * Finger Pathway Atlas v4 — one deterministic, world-registered cell graph.
 *
 * Every coordinate and radius is in millimetres. The surface atlas uses a
 * right-sided limb (negative x); positive y is superior. Source anatomical
 * coordinates [x,y,z] map to [x,z-1250,-y-95]. Cell placements, connectivities,
 * long-range trajectories and dimensional priors below are modeled examples,
 * not registered histological reconstructions or a measured human connectome.
 * Cells retain their identities and geometry when the renderer changes LOD.
 */

export const MODEL_SOURCES = [
  { id: 'v3-anatomy', label: 'BodyParts3D anatomical scaffold and v3 route landmarks', href: '/assets/finger-pathway-atlas/v3/SOURCES.md' },
  { id: 'comparison-plates', label: 'Histology, microscopy and reconstruction comparison plates', href: '/simulations/finger-pathway-atlas/references/' },
];

const world = ([x, y, z]) => [x, z - 1250, -y - 95];
const add = (a, b) => a.map((n, i) => n + b[i]);
const lerp = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);
const copy = p => [...p];
const distance = (a, b) => Math.hypot(...a.map((n, i) => n - b[i]));
const branch = (id, role, points) => ({ id, role, points: points.map(copy) });
const nativeBranch = (id, role, points) => branch(id, role, points.map(world));
const region = (id, name, native, distanceMm, description, referencePlates) => ({ id, name, center: world(native), distance: distanceMm, description, referencePlates });

export const REGIONS = [
  region('overview', 'Complete pathway', [-130, -110, 1185], 1450, 'One world-registered representative cell graph from the right index finger and its muscle targets to left sensory and motor cortex.', []),
  region('tip', 'Fingertip endings', [-310, -186.4, 678.5], 16, 'Distinct cutaneous receptor endings remain attached to their parent primary afferents. Support morphology is synthetic and reference informed.', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]),
  region('hand', 'Hand and finger', [-280, -149, 735], 210, 'Terminal fields along the selected index finger and a separate intrinsic-muscle motor destination.', [1, 6, 12]),
  region('nerve', 'Median nerve fibers', [-263, -128, 818], 3, 'Continuous individual fibers with micrometre-scale caliber. No cut surface or cross section is part of this model.', [15, 16, 17, 18, 19, 20]),
  region('arm', 'Peripheral nerve routes', [-216, -96, 1030], 650, 'Median sensory route; separate median, radial and ulnar motor trajectories. Their geometry is landmark based.', [15, 17, 18]),
  region('drg', 'Sensory ganglion', [-24.3, -91, 1414.1], 1.4, 'One soma and one stem per primary afferent, joining its peripheral and central branches at a T-junction. There is no DRG synapse.', [21, 22, 23, 24]),
  region('spinal', 'Cervical spinal circuit', [-3, -76, 1409], 34, 'Dorsal sensory entry, pain-pathway spinal crossing, local interneurons and separate ventral motor output. Root levels are illustrative, not an exclusive index-finger dermatome map.', [25, 26]),
  region('medulla', 'Medullary relays and crossings', [-2, -82, 1497], 34, 'Touch relays in the right cuneate nucleus before crossing. The motor crossing is separate and more caudal.', [27, 28]),
  region('pons', 'Pons transit', [7, -97, 1528], 24, 'Distinct ascending sensory and descending motor axons traverse the pons. No obligatory relay is invented here.', [28]),
  region('midbrain', 'Midbrain transit', [9, -98, 1544], 22, 'Sensory fibers continue to thalamus while corticospinal axons descend through a separate route.', [28]),
  region('thalamus', 'Left VPL relay', [12, -92, 1561], 1.5, 'Separate modeled thalamic relay neurons connect ascending sensory pathways to S1. VPL is not a segmented source subnucleus.', [29, 38]),
  region('cortex', 'M1 + S1 coronal cortex', [36.5, -89, 1607.5], 34, 'Paired M1 and S1 coronal sections, six cortical layers, white matter and H01 reference neurites. Cell placements and projection assignments are modeled.', [30, 31, 32, 33, 34, 36, 37, 38, 39, 40]),
  region('nmj', 'Motor endplates', [-225, -83, 974], 2, 'Motor axons end at a modeled forearm muscle endplate. Other motor routes terminate at extensor and intrinsic hand-muscle targets.', [41, 42, 43, 44]),
  region('proprio', 'Muscle and tendon receptors', [-220, -79, 990], 5, 'Muscle spindles and Golgi tendon organs connect to their own DRG cells, conscious sensory relays and illustrative local spinal collaterals. Select a tendon-organ route to visit its more distal myotendinous target.', [45, 46, 47, 48, 49, 50]),
];

// Native atlas landmarks. Negative x belongs to the anatomical right side.
// These polylines clear the original skin and bone surfaces, including the
// cervical foramina, elbow and wrist. They are not segmented nerves or tracts.
const MEDIAN_SENSORY = [
  [-305,-163,697],[-296,-146,724],[-279,-140,765],[-263,-128,818],
  [-243,-122,906],[-221,-105,993],[-208,-85,1061],[-184,-94,1178],
  [-169,-85,1276],[-130,-84,1319],[-88,-79,1345],[-52,-95,1392],
];
const DORSAL_ROOT = [[-21,-86,1412],[-18,-81,1413],[-13,-78,1415],[-10,-76,1416]];
const CUNEATE_TRACT = [[-4,-73,1422],[-4,-73,1437],[-4,-71,1462],[-4,-69,1479]];
const LEMNISCUS = [[-7,-76,1500],[2,-83,1506],[7,-92,1528],[9,-95,1544]];
const ANTEROLATERAL = [
  [-1,-78,1418],[1.5,-79,1419],[4,-79,1437],[4.5,-79,1462],[5,-73,1483],
  [6,-77,1497],[8,-83,1510],[10,-89,1528],[11,-91,1544],
];
const CORTICAL = [[12,-92,1561],[22,-83,1586],[36,-78,1607]];
// Pass lateral to the thalamus, then through midbrain and ventral pons.
// The crossing in the caudal medulla is distinct from the sensory crossing.
const UPPER_MOTOR = [
  [25,-94,1586],[25,-94,1562],[13,-99,1544],[7,-100,1530],
  [4,-85,1504],[2,-74,1487],[-4,-72,1481],[-5,-74,1455],[-5,-75,1422],
];
const MOTOR = {
  median: [
    [-4,-78,1409],[-10,-75,1403],[-15,-75,1401],[-25,-81,1399],[-31,-83,1397],
    [-35,-95,1395],[-83,-80,1346],[-130,-86,1320],[-169,-91,1278],[-182,-95,1176],
    [-208,-87,1060],[-221,-105,1005],[-224,-90,985],[-225,-83,974],
  ],
  radial: [
    [-4,-70,1390],[-10,-69,1389],[-15,-69,1388],[-20,-72,1386],[-33,-81,1380],
    [-78,-80,1346],[-134,-78,1318],[-189,-43,1220],[-214,-31,1133],[-232,-52,1034],
    [-250,-65,977],[-249,-72,930],[-244,-82,900],[-244,-100,845],
  ],
  // The intrinsic muscle itself is absent from the scaffold. The terminal
  // occupies soft tissue between the first two metacarpals, under the skin.
  ulnar: [
    [-4,-68,1386],[-10,-68,1387],[-15,-68,1387],[-25,-75,1381],[-70,-79,1349],
    [-132,-79,1316],[-181,-54,1215],[-203,-42,1082],[-193,-47,1051],[-199,-66,1025],
    [-239,-99,918],[-245,-123,835],[-246,-131,805],[-248,-132,790],[-274,-133,776],[-291,-127,767],
  ],
};

// World mm. For each selected index-finger site, z is the anterior ray hit
// on the full-resolution BodyParts3D FMA7163 surface, rounded to 0.01 mm.
// Store the 60 samples here so creating the graph never needs a skin download.
// Sample positions, subtype assignments and inward offsets are illustrative.
const CUTANEOUS_SURFACE = [
  // Distal pad (sensory-001 through 024)
  [-309.6,-571.5,92.44], [-310.39,-571.02,92.18], [-310.15,-572.42,92.72], [-309.14,-570.63,92.26],
  [-311.24,-571.72,92.05], [-309.06,-572.23,92.72], [-310.02,-570.06,91.97], [-311.07,-572.92,92.18],
  [-308.3,-570.92,92.44], [-311.44,-570.81,91.69], [-309.65,-573.21,92.76], [-308.95,-569.61,92],
  [-311.99,-572.53,91.73], [-308.09,-571.96,92.67], [-310.78,-569.68,91.62], [-310.86,-573.78,92.35],
  [-307.86,-569.97,92.11], [-312.34,-571.4,91.46], [-308.72,-573.27,92.85], [-309.47,-568.93,91.73],
  [-312.15,-573.53,91.68], [-307.31,-571.14,92.44], [-311.81,-569.92,91.21], [-310.09,-574.26,92.72],
  // Middle segment of the index (025 through 038)
  [-303.3,-557.5,76.86], [-304.73,-556.84,76.23], [-304.18,-558.76,79.48], [-302.58,-556.31,75.05],
  [-306.14,-557.8,78.24], [-302.3,-558.51,77.79], [-304.16,-555.53,74.6], [-305.74,-559.45,81.88],
  [-301.09,-556.7,74.67], [-306.58,-556.56,76.27], [-303.23,-559.85,81.48], [-302.35,-554.91,73.78],
  [-307.38,-558.92,80.85], [-300.61,-558.13,75.89],
  // Proximal segment of the index (039 through 052)
  [-295.3,-537,60.21], [-296.53,-535.56,59.91], [-296.55,-539.74,61.08], [-294.23,-534.42,59.35],
  [-298.23,-537.64,60.71], [-294.59,-539.19,60.54], [-295.59,-532.72,59.15], [-298.3,-541.22,61.94],
  [-292.86,-535.26,59.11], [-298.31,-534.96,59.86], [-295.92,-542.1,61.83], [-293.59,-531.38,58.33],
  [-299.79,-540.08,61.43], [-292.79,-538.37,59.67],
  // Separate free-ending sites on the distal pad (053 through 060)
  [-307.98,-568.99,91.74], [-312.95,-572.4,91.15], [-307.67,-572.76,92.73], [-310.44,-568.68,91.45],
  [-311.75,-574.43,91.93], [-306.91,-570.03,91.91], [-312.82,-570.68,90.93], [-308.97,-574.25,92.86],
];
const INWARD_MM = { free: .4, merkel: .55, meissner: .65, sa2: 1.45, pacinian: 2.25 };

const SCOPE = 'Representative connected anatomical model: 52 cutaneous tactile afferents, 8 free-ending nociceptive examples, 6 proprioceptive afferents, and 12 motor-unit examples with distinct relay cells. Every modeled cell is present in a single millimetre coordinate system. This is not a full biological cell census, measured connectome, histology/EM segmentation, or physiological simulation. Original V3 anatomical surfaces, detailed procedural cells and measured human cortical trace templates are retained. Placements, long-range trajectories, synaptic assignments and noncortical morphology remain model priors; the source plates are comparisons, not registration data. Conscious proprioceptive pathways and selected local collaterals are represented; cerebellar, autonomic, reticular and other collateral networks are outside this model.';
const CELL_NOTE = 'Modeled cell identity and atlas placement; original V3 geometry provenance is recorded separately. This is not a measured end-to-end human neuron. Terminal coordinates at target somata encode conceptual synaptic graph attachment, not measured subcellular synapse positions.';

function random(seed) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}

function makeCell(id, name, kind, type, regionId, nativeSoma, radius, axonRadius, extra = {}) {
  return { id, name, kind, type, region: regionId, soma: world(nativeSoma), somaRadiusMm: radius, axonRadiusMm: axonRadius, branches: [], sourceNote: CELL_NOTE, ...extra };
}

function packSensorySomata(radii) {
  const rng = random(408619), placed = [];
  for (const radius of radii) {
    let accepted;
    for (let attempt = 0; attempt < 12000; attempt++) {
      const p = [(rng() - .5) * .50, (rng() - .5) * .42, (rng() - .5) * .48];
      if ((p[0] / .25) ** 2 + (p[1] / .21) ** 2 + (p[2] / .24) ** 2 > 1) continue;
      if (placed.every(other => distance(p, other.p) > (radius + other.radius) * 1.12)) { accepted = p; break; }
    }
    if (!accepted) throw new Error('Sensory soma packing exhausted');
    placed.push({ p: accepted, radius });
  }
  return placed.map(({ p }) => add([-24.30,-91,1414.1], p));
}

// Stable unequal offsets preserve fiber identity without independently jittering
// every control point. The small offsets describe a modeled fascicular sample.
function offsetFor(index, count, scale = .18) {
  const angle = index * 2.399963229728653, rho = Math.sqrt((index + .5) / count) * scale;
  return [Math.cos(angle) * rho, Math.sin(angle) * rho, Math.sin(angle * .73) * scale * .32];
}
function offsetPath(points, offset) { return points.map(p => add(p, offset)); }
function localSoma(center, index, count, spread = .20) { return add(center, offsetFor(index, count, spread)); }
function landmark(regionId, cell, nativePoint, label) { return { region: regionId, cellId: cell.id, point: world(nativePoint), label }; }
function somaLandmark(regionId, cell, label) { return { region: regionId, cellId: cell.id, point: copy(cell.soma), label }; }
function synapse(from, to) { return { from: from.id, to: to.id, at: copy(to.soma), kind: 'synapse' }; }

function midline(points) {
  const i = points.findIndex((p, j) => j && p[0] * points[j - 1][0] < 0);
  if (i < 1) throw new Error('Expected a midline crossing');
  const a = points[i - 1], b = points[i];
  return lerp(a, b, -a[0] / (b[0] - a[0]));
}

/** Create a fresh deterministic model; renderer caches must not mutate it. */
export function createAtlasModel() {
  const cells = [], routes = [], rng = random(731);
  const types = Array.from({ length: 52 }, (_, i) => i < 22 ? 'meissner' : i < 39 ? 'merkel' : i < 45 ? 'pacinian' : 'sa2');
  // Spread receptor types across the finger while preserving exact counts.
  for (let i = types.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
  const primaryTypes = [...types, ...Array(8).fill('free'), 'spindle','spindle','spindle','spindle','golgi','golgi'];
  const radii = primaryTypes.map((type, i) => type === 'free' ? .012 + (i % 4) * .0012 : .020 + (i % 7) * .0018);
  const somata = packSensorySomata(radii);
  const labels = { meissner: 'Meissner-associated FA-I', merkel: 'Merkel-associated SA-I', pacinian: 'Pacinian-associated FA-II', sa2: 'SA-II afferent (end organ unresolved)', free: 'Free-ending nociceptive example', spindle: 'Muscle-spindle afferent', golgi: 'Golgi tendon-organ afferent' };

  for (let i = 0; i < primaryTypes.length; i++) {
    const type = primaryTypes[i], pain = type === 'free', proprio = type === 'spindle' || type === 'golgi';
    const kind = pain ? 'pain' : proprio ? 'proprioception' : 'touch';
    const num = String(i + 1).padStart(3, '0'), id = `sensory-${num}`;
    const offset = offsetFor(i, primaryTypes.length), median = offsetPath(MEDIAN_SENSORY, offset);
    const tJunction = add([-24,-91,1414], offset.map(n => n * .5));
    const root = offsetPath(DORSAL_ROOT, offset), column = offsetPath(CUNEATE_TRACT, offset);
    const axonRadius = pain ? .00035 + (i % 4) * .00005 : proprio ? .004 + (i % 3) * .0004 : .0028 + (i % 7) * .00028;
    let terminal, peripheral;
    if (proprio) {
      const n = i - 60;
      // Targets follow local source-mesh neighborhoods: FDP muscle belly for
      // spindles, distal FDP taper for tendon organs. Exact organ positions are
      // modeled; source anatomy does not segment spindles or tendon organs.
      terminal = add(type === 'spindle' ? [-220,-79,990] : [-242,-115,860], [(n % 3 - 1) * .55, (n % 2 - .5) * .8, n * .45]);
      peripheral = [terminal, add(terminal, [.35, 1.2, 1.2]), ...median.slice(type === 'spindle' ? 5 : 4), tJunction];
    } else {
      const [x, y, z] = CUTANEOUS_SURFACE[i];
      terminal = [x, -95 - z + INWARD_MM[type], y + 1250];
      // Enter the pad before turning proximally. A proximal terminal joins
      // above the middle phalanx instead of doubling back along the finger.
      const middle = i >= 24 && i < 38, proximal = i >= 38 && i < 52;
      const inlet = add(terminal, [0, 2, middle ? -1.7 : -.55]);
      peripheral = [terminal, inlet, ...median.slice(proximal ? 1 : 0), tJunction];
    }
    const primary = makeCell(id, `${labels[type]} ${i + 1}`, 'sensory', type, 'drg', somata[i], radii[i], axonRadius, {
      terminal: world(terminal), receptorType: type, routeId: `route-${id}`, tJunction: world(tJunction),
      sensoryClass: type === 'spindle' ? (i < 62 ? 'Ia spindle primary ending example' : 'II spindle secondary ending example') : type === 'golgi' ? 'Ib tendon-organ example' : pain ? 'C-fiber nociceptive example' : 'A-beta tactile example',
      myelinated: !pain, diameterPrior: pain ? 'Small unmyelinated C-fiber example; free endings also include other fiber classes outside this sample.' : 'Illustrative class-range prior; not an individual measured fiber.',
    });
    const route = { id: `route-${id}`, name: `${labels[type]} ${i + 1}`, kind, cellIds: [], connections: [], landmarks: [] };
    const appendCell = cell => { cells.push(cell); route.cellIds.push(cell.id); };
    appendCell(primary);
    primary.branches.push(nativeBranch(`${id}-stem`, 'stem', [somata[i], lerp(somata[i], tJunction, .52), tJunction]));

    let relay, relayNative, central;
    if (pain) {
      relayNative = localSoma([-3,-72,1418], i - 52, 8, .14);
      relay = makeCell(`${id}-dorsal`, `Dorsal-horn projection neuron ${i - 51}`, 'relay', 'dorsal-projection', 'spinal', relayNative, .011 + (i % 3) * .001, .0007);
      central = [...root, relayNative];
    } else {
      relayNative = localSoma([-5,-72,1497], i, 66, .24);
      relay = makeCell(`${id}-cuneate`, `Right cuneate relay ${i + 1}`, 'relay', 'cuneate', 'medulla', relayNative, .014 + (i % 4) * .0012, .0014);
      central = [...root, ...column, relayNative];
    }
    primary.branches.unshift(nativeBranch(`${id}-axon`, 'axon', [...peripheral, ...central]));
    appendCell(relay);
    route.connections.push(synapse(primary, relay));

    const vplNative = localSoma([12,-92,1561], i, 66, .28);
    const vpl = makeCell(`${id}-vpl`, `Left VPL relay ${i + 1}`, 'relay', 'vpl', 'thalamus', vplNative, .011 + (i % 5) * .0008, .0011);
    const relayPath = [relayNative, ...offsetPath(pain ? ANTEROLATERAL : LEMNISCUS, offset), vplNative];
    relay.branches.push(nativeBranch(`${relay.id}-axon`, 'axon', relayPath));
    appendCell(vpl);
    route.connections.push(synapse(relay, vpl));

    const s1Native = localSoma([36,-78,1607], i, 66, .40);
    const s1 = makeCell(`${id}-s1`, `Left S1 cortical receiver ${i + 1}`, 'relay', 's1', 'cortex', s1Native, .010 + (i % 3) * .001, .00065, { simplified: false, geometrySource: 'preserved-v3' });
    vpl.branches.push(nativeBranch(`${vpl.id}-axon`, 'axon', [vplNative, add(CORTICAL[1], offset), s1Native]));
    s1.branches.push(nativeBranch(`${s1.id}-local`, 'axon', [s1Native, add(s1Native, [.035,-.045,-.055]), add(s1Native, [.09,-.02,-.12])]));
    appendCell(s1);
    route.connections.push(synapse(vpl, s1));

    route.landmarks.push(
      landmark(proprio ? 'proprio' : 'tip', primary, terminal, proprio ? 'Muscle/tendon sensory terminal' : 'Cutaneous sensory terminal'),
      ...(!proprio ? [landmark('nerve', primary, median[3], 'Continuous median sensory fiber')] : []),
      somaLandmark('drg', primary, 'DRG soma and stem (no synapse)'),
      landmark('spinal', primary, pain ? relayNative : column[0], pain ? 'Dorsal-horn relay' : 'Ipsilateral dorsal column'),
      pain ? landmark('spinal', relay, midline(relayPath), 'Spinal projection neuron / spinal crossing')
           : somaLandmark('medulla', relay, 'Cuneate relay / medullary crossing'),
      landmark('pons', relay, relayPath.at(-3), 'Ascending axon through pons'),
      landmark('midbrain', relay, relayPath.at(-2), 'Ascending axon through midbrain'),
      somaLandmark('thalamus', vpl, 'Separate left VPL relay'),
      somaLandmark('cortex', s1, 'Separate left S1 receiver'),
    );

    if (proprio) {
      const localNative = localSoma([-3,-73.5,1418], i - 60, 6, .18);
      const local = makeCell(`${id}-local-interneuron`, `Proprioceptive spinal interneuron ${i - 59}`, 'interneuron', 'spinal-interneuron', 'spinal', localNative, .009, .0007);
      // A collateral branches from an existing central-axon control point.
      // This is a selected local branch, not a complete monosynaptic reflex arc.
      primary.branches.push(nativeBranch(`${id}-spinal-collateral`, 'collateral', [column[0], add([-4,-73,1420], offset), localNative]));
      local.branches.push(nativeBranch(`${local.id}-axon`, 'axon', [localNative, add(localNative, [.07,-.04,-.09]), add(localNative, [.13,-.06,-.20])]));
      appendCell(local);
      route.connections.push(synapse(primary, local));
      route.landmarks.push(somaLandmark('spinal', local, 'Selected local proprioceptive collateral'));
    }
    routes.push(route);
  }

  for (let i = 0; i < 12; i++) {
    const nerve = i < 4 ? 'median' : i < 8 ? 'radial' : 'ulnar', n = i % 4;
    const id = `motor-${String(i + 1).padStart(3, '0')}`, offset = offsetFor(n, 4, .15);
    const tract = offsetPath(MOTOR[nerve], offset), lmnNative = tract[0];
    // All twelve corticospinal axons share this tract. Reusing the per-nerve
    // ordinal here would overlay three different axons along the entire trunk.
    const descending = offsetPath(UPPER_MOTOR, offsetFor(i, 12, .15));
    const localNative = add(lmnNative, [1.5, 3.5, 0]);
    const m1Native = localSoma([37,-100,1608], i, 12, .33);
    const m1 = makeCell(`${id}-m1`, `Left M1 upper motor neuron ${i + 1}`, 'motor', 'm1', 'cortex', m1Native, .015 + (i % 4) * .002, .0022, { simplified: false, geometrySource: 'preserved-v3', nerve, routeId: `route-${id}` });
    const local = makeCell(`${id}-interneuron`, `Right spinal motor interneuron ${i + 1}`, 'interneuron', 'spinal-interneuron', 'spinal', localNative, .010 + n * .0007, .0008, { nerve });
    const lmn = makeCell(`${id}-lower`, `Lower motor neuron ${i + 1} (${nerve})`, 'motor', 'lower-motor', 'spinal', lmnNative, .024 + n * .003, .004 + n * .0007, { nerve, terminal: world(tract.at(-1)), receptorType: 'nmj', myelinated: true });
    m1.branches.push(nativeBranch(`${m1.id}-axon`, 'axon', [m1Native, ...descending, localNative]));
    local.branches.push(nativeBranch(`${local.id}-axon`, 'axon', [localNative, add(lerp(localNative, lmnNative, .55), [0, 0, .35]), lmnNative]));
    lmn.branches.push(nativeBranch(`${lmn.id}-axon`, 'axon', tract));
    cells.push(m1, local, lmn);
    routes.push({
      id: `route-${id}`, name: `${nerve[0].toUpperCase() + nerve.slice(1)} motor unit ${n + 1}`, kind: 'motor',
      cellIds: [m1.id, local.id, lmn.id], connections: [synapse(m1, local), synapse(local, lmn)],
      landmarks: [
        somaLandmark('cortex', m1, 'Left M1 upper motor neuron'),
        landmark('midbrain', m1, descending[2], 'Descending corticospinal axon'),
        landmark('pons', m1, descending[3], 'Ventral pontine transit'),
        landmark('medulla', m1, midline(descending), 'Caudal pyramidal decussation'),
        somaLandmark('spinal', local, 'Distinct spinal interneuron'),
        somaLandmark('spinal', lmn, 'Ventral-horn lower motor neuron'),
        landmark('arm', lmn, tract.find(p => p[2] < 1200), `${nerve} motor axon / ventral-root output`),
        landmark('nmj', lmn, tract.at(-1), nerve === 'ulnar' ? 'Intrinsic hand-muscle endplate' : 'Forearm muscle endplate'),
      ],
    });
  }

  return {
    version: 4, units: 'mm', cells, routes, regions: REGIONS, scope: SCOPE, sources: MODEL_SOURCES,
    coordinateSystem: { units: 'mm', rightSide: 'negative x', superior: 'positive y', sourceTransform: '[x, z-1250, -y-95]' },
    statistics: { primarySensoryCells: 66, tactileAfferents: 52, nociceptiveExamples: 8, proprioceptiveAfferents: 6, motorUnits: 12, cells: cells.length, routes: routes.length },
  };
}
