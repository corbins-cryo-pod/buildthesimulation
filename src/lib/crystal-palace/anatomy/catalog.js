// Keep meshes and the cochlear reference dataset out of the room's initial bundle.
export const tissues = [
  ['retina', 'Retina', 'Retinal layers', 'Rod photoreceptor', 'Outer segment discs'],
  ['cochlea', 'Cochlea', 'Cochlear spiral', 'Organ of Corti', 'Ribbon synapse'],
  ['cortex', 'Cortex', 'Neocortical layers', 'Spiny dendrite', 'Spine synapse'],
  ['nerve', 'Nerve', 'Nerve trunk', 'Node of Ranvier', 'Myelin lamellae']
];
export const levels = ['section', 'cell', 'ultra'];
export const levelNames = ['Tissue', 'Cellular', 'Ultrastructure'];

export const entries = tissues.flatMap(([key, name, ...titles]) => titles.map((title, level) => ({
  id: 'anatomy-' + key + '-' + levels[level], format: 'anatomy', key, name, title, level,
  label: name + ' · ' + title
})));

export function anatomyFromURL(search) {
  const params = new URLSearchParams(search);
  return entries.find(e => e.key === params.get('anatomy') && levels[e.level] === (params.get('level') || 'section'));
}

export function anatomySearch(entry) {
  return '?' + new URLSearchParams({anatomy: entry.key, level: levels[entry.level]});
}

export function lengthLabel(um) {
  const [factor, unit] = um >= 1000 ? [.001, 'mm'] : um >= 1 ? [1, 'µm'] : [1000, 'nm'];
  return Number((um * factor).toPrecision(3)) + ' ' + unit;
}

// A scale bar of 1, 2 or 5 times a power of ten, never wider than maxPx.
export function scaleBar(umPerPx, maxPx) {
  const max = umPerPx * maxPx;
  const base = 10 ** Math.floor(Math.log10(max));
  const um = (max >= 5 * base ? 5 : max >= 2 * base ? 2 : 1) * base;
  return {label: lengthLabel(um), width: um / umPerPx};
}
