// Educational infinite homogeneous conductor. Length is expressed in multiples
// of contact separation. No tissue constants, currents or therapeutic settings.
export const fieldContacts = Object.freeze([[-0.5, 0], [0.5, 0]]);
const softening = 0.12; // visualization regularization, not a contact radius
export function referenceValue(x, y, mode, localReturn = true) {
  const component = (cx, cy, sign) => {
    const dx = x - cx, dy = y - cy;
    const rsq = dx * dx + dy * dy + softening * softening;
    const inv = 1 / Math.sqrt(rsq), inv3 = inv ** 3;
    return [sign * inv, sign * dx * inv3, sign * dy * inv3];
  };
  const a = component(...fieldContacts[0], 1);
  const b = localReturn ? component(...fieldContacts[1], -1) : [0, 0, 0];
  return mode === 'recording' ? a[0] + b[0] : Math.hypot(a[1] + b[1], a[2] + b[2]);
}

// Registry filters describe the broad function, including optical / chemical
// modalities. These scoped cases only show a reference for actual electrode
// functions described by the hardware sheet, not the filter's broader word.
const electricalExceptions = Object.freeze({
  20: [], // optical graft writing and optical readout
  21: [], // electrically coupled architecture proposed; validated interface absent
  30: ['recording','stimulation'], // separate exposed Pt microelectrode
  73: ['recording','stimulation'], // BISC documents both (not therapeutic performance)
  77: ['recording'], // electrophysiology + electrically actuated drug release
  79: ['recording'], // electrical readout, optical writing
  81: [], // electrochemical sensing, not neural recording voltage
  107: ['recording'], // electrical recording, optical emission
  132: [], // nanodisc mechanism not a lumped electrode pair
  137: [], // fluorescence and optogenetics
  143: ['recording'], // electrical readout, optical and fluidic actuation
  146: ['recording'],
  202: [], // distributed optothermal/ferroelectric transduction without a wired pad pair
  206: ['recording'], // optical stimulation, electrical readout
  212: [], // external ultrasound
  215: [], // living axonal/optical mechanisms
  216: [],
  217: [],
  218: [],
  226: [], // Differential magnetic sensor
  229: ['recording'], // Photostimulation
  232: [], // Conductive gel under external capacitive drive
  234: [], // Optical waveguide
  237: [], // Light and fluid delivery
  243: [], // Voltammetry
  256: [], // Conductive scaffold
  263: [], // Piezoelectric cryogel
  268: [], // Optoelectronic hydrogel
  269: [], // Nanowire photoelectrode
  277: [], // Optical cochlear implant
});
export function electricalModes(data, declared, hasElectricalStimulator = false) {
  if (Object.hasOwn(electricalExceptions,data.order)) return electricalExceptions[data.order];
  if (data.modality === 'Noninvasive' && !hasElectricalStimulator) return [];
  const modes = new Set(declared);
  return ['recording','stimulation'].filter(mode=>modes.has(mode)||modes.has('bidirectional'));
}
