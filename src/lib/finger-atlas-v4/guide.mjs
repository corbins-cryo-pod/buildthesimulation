// Navigation is a projection of the registered cell graph. Branches, crossings
// and synaptic relays have distinct meanings, even at the same location.
export const families = {
  touch: 'Touch',
  pain: 'Nociception',
  proprioception: 'Position sense',
  motor: 'Movement',
};

export const endings = {
  meissner: [
    'Meissner corpuscle',
    'FA I',
    'When an object slips, the lamellae and nerve ending deform. The afferent responds to the change and falls quiet under a steady load.',
    1,
  ],
  merkel: [
    'Merkel cell complex',
    'SA I',
    'Merkel cells and their nerve endings signal sustained indentation. Small receptive fields help resolve the edge of an object.',
    6,
  ],
  pacinian: [
    'Pacinian corpuscle',
    'FA II',
    'Rapid vibration deforms concentric layers around a deep ending. A vibrating tool can excite this fiber well beyond the contact point.',
    7,
  ],
  sa2: [
    'Skin stretch',
    'SA II',
    'SA II afferents signal skin stretch and finger posture. The question mark indicates their uncertain link to human fingertip Ruffini endings.',
    null,
  ],
  free: [
    'Free nerve ending',
    'Nociceptor',
    'This unmyelinated fiber responds to potentially damaging stimuli in the skin. Its activity alone cannot establish whether you feel pain.',
    12,
  ],
  spindle: [
    'Muscle spindle',
    'Muscle length',
    'This ending wraps around specialized fibers parallel to the working muscle. It signals muscle length and changes in length.',
    45,
  ],
  golgi: [
    'Golgi tendon organ',
    'Tension',
    'Collagen bundles transmit tension to an ending at the muscle–tendon junction. A group Ib fiber carries this signal to the spinal cord.',
    48,
  ],
  nmj: [
    'Motor endplate',
    'Muscle',
    'A motor terminal releases acetylcholine onto a muscle fiber. The postsynaptic response can initiate a muscle action potential and contraction.',
    41,
  ],
};

export function describeRoute(route, cells) {
  const motor = route.kind === 'motor',
    primary = cells.get(route.cellIds[0]);
  const tip = motor ? 'nmj' : primary.type,
    nerve = primary.nerve;
  const i = Number(primary.id.split('-')[1]);
  const segment = ['touch', 'pain'].includes(route.kind)
    ? i <= 24 || i > 52
      ? 'distal'
      : i <= 38
        ? 'middle'
        : 'proximal'
    : null;
  const target = { median: 'Deep finger flexor', radial: 'Index extensor', ulnar: 'Intrinsic hand muscle' }[
    nerve
  ];
  return {
    tip,
    segment,
    nerve,
    target,
    number: i,
    name: motor ? `${nerve[0].toUpperCase() + nerve.slice(1)} · ${target}` : endings[tip][0],
  };
}

function station(info, route, mark, cell) {
  const { tip, nerve, target } = info,
    motor = route.kind === 'motor',
    pain = route.kind === 'pain';
  const [title, tag, copy, plate] = endings[tip];
  switch (mark.region) {
    case 'tip':
    case 'proprio':
      return [title, tag, copy, plate];
    case 'nerve':
      return [
        'Median nerve',
        'Right wrist',
        pain
          ? 'This unmyelinated axon joins the median nerve. It conducts more slowly than the large myelinated fibers carrying fine touch.'
          : 'A digital branch joins the median nerve. Follow the same myelinated axon through the wrist and up the arm. There is no relay here.',
        pain ? 15 : 16,
      ];
    case 'drg':
      return [
        'Dorsal root ganglion',
        'Right · T-junction',
        'The cell body sits on a short side stem. The impulse passes the T-junction from the peripheral branch into the central branch of this same neuron.',
        21,
      ];
    case 'spinal':
      if (motor)
        return cell.type === 'lower-motor'
          ? [
              'Lower motor neuron',
              'Right · ventral horn',
              'The motor neuron receives spinal input. Its axon exits through a ventral root, bypassing the sensory ganglion on its way to the muscle.',
              26,
            ]
          : [
              'Spinal interneuron',
              'Right · cervical cord',
              'In this example a corticospinal axon contacts a spinal interneuron. Some human hand motor neurons also receive direct corticospinal input.',
              25,
            ];
      if (pain)
        return cell.kind === 'sensory'
          ? [
              'Dorsal horn',
              'Right · first relay',
              'In the cervical cord, the sensory axon contacts a projection neuron. This relay occurs before the signal crosses the midline.',
              26,
            ]
          : [
              'Spinal crossing',
              'Right → left',
              'The projection axon crosses the anterior white commissure. It ascends on the left in the anterolateral system.',
              25,
            ];
      return [
        'Dorsal column',
        'Right · cervical cord',
        route.kind === 'proprioception'
          ? 'One branch ascends toward the medulla. A second, local branch also contacts a spinal interneuron. Inspect it separately at this level.'
          : 'The central branch enters through a dorsal root. It runs up the right fasciculus cuneatus, on the same side as the stimulated finger.',
        25,
      ];
    case 'medulla':
      return motor
        ? [
            'Pyramidal crossing',
            'Left → right',
            'This descending axon crosses the midline in the lower medulla. It continues down the right lateral corticospinal tract toward the cervical cord.',
            28,
          ]
        : [
            'Cuneate nucleus',
            'Right → left',
            'The first neuron synapses in the right cuneate nucleus. The next axon crosses the medullary midline into the left medial lemniscus.',
            27,
          ];
    case 'midbrain':
      return [
        'Midbrain',
        'Left · transit',
        motor
          ? 'The corticospinal axon descends through a cerebral peduncle. It passes beside the thalamus on its way toward the pons.'
          : `The same projection neuron continues through the midbrain in the ${pain ? 'anterolateral pathway' : 'medial lemniscus'}. Its next synapse in this route is in the thalamus.`,
        null,
      ];
    case 'pons':
      return [
        'Pons',
        'Left · transit',
        motor
          ? 'The motor axon passes through the ventral pons toward the medulla. It has yet to cross the midline.'
          : `The ${pain ? 'anterolateral' : 'medial lemniscal'} pathway carries the signal through the pons on the left. No additional synapse is modeled here.`,
        null,
      ];
    case 'thalamus':
      return [
        'VPL thalamus',
        'Left · relay',
        'In the ventral posterolateral nucleus, the axon meets a thalamic relay cell that projects to primary somatosensory cortex.',
        29,
      ];
    case 'cortex':
      return motor
        ? [
            'Motor cortex',
            'Left · M1',
            'Follow a layer V projection neuron from the left precentral gyrus. Its axon joins the corticospinal tract controlling the right hand.',
            32,
          ]
        : [
            'Somatosensory cortex',
            'Left · S1',
            pain
              ? 'The thalamic axon reaches a cortical neuron. This is one sensory route. Other brain regions contribute to the experience of pain.'
              : 'Thalamic input reaches a layer IV neuron in the left postcentral gyrus. Cortical circuits combine signals from many afferents.',
            38,
          ];
    case 'arm':
      return [
        `${nerve[0].toUpperCase() + nerve.slice(1)} nerve`,
        'Right · motor output',
        `The axon travels in the ${nerve} nerve toward its target, the ${target.toLowerCase()}. The nerve also carries many fibers outside this example.`,
        15,
      ];
    case 'nmj':
      return [title, target, copy, 41];
    default:
      throw new Error('Unrecognized station ' + mark.region);
  }
}

export function itinerary(route, cells) {
  const info = describeRoute(route, cells);
  const local = route.landmarks.find((m) => m.cellId.endsWith('-local-interneuron'));
  const steps = route.landmarks
    .filter((m) => m !== local)
    .map((mark) => {
      const cell = cells.get(mark.cellId);
      const [title, tag, copy, plate] = station(info, route, mark, cell);
      return { ...mark, title, tag, copy, plate, sideBranch: mark.region === 'spinal' ? local : undefined };
    });
  return { ...info, steps };
}

// Cumulative distance to the T-junction on the peripheral axon. Do not
// include the DRG stem, CNS projection, transduction time or synaptic delays.
export function peripheralDistance(cell) {
  const axon = cell.branches.find((b) => b.role === 'axon');
  if (!cell.tJunction || !axon) throw new Error('Requires an afferent with a T-junction');
  let mm = 0;
  for (let i = 1; i < axon.points.length; i++) {
    const b = axon.points[i],
      a = axon.points[i - 1];
    mm += Math.hypot(...b.map((n, k) => n - a[k]));
    if (b.every((n, k) => n === cell.tJunction[k])) return mm;
  }
  throw new Error('Peripheral branch did not meet the T-junction');
}

export function conductionMs(cell, speed) {
  if (
    !['meissner', 'merkel', 'pacinian', 'sa2'].includes(cell.type) ||
    !Number.isFinite(speed) ||
    speed < 36 ||
    speed > 73
  )
    throw new RangeError('Use a skin mechanoreceptor and a speed from 36 to 73 m/s');
  return peripheralDistance(cell) / speed;
}

export function routeForRegion(model, requested, region) {
  const route = model.routes.find((r) => r.id === requested) ?? model.routes[0];
  if (['hand', 'overview', 'arm'].includes(region) || route.landmarks.some((m) => m.region === region))
    return route;
  return model.routes.find((r) => r.landmarks.some((m) => m.region === region)) ?? route;
}

export const plateFor = (step) =>
  step?.plate ? `/simulations/finger-pathway-atlas/references/#plate-${step.plate}` : null;
