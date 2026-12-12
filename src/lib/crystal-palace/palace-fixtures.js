// Coordinates are in metres in the installed Palace. The pendants meet a radial
// dome rib 5° off the centre of a bay. The gallery rose bears on its centre joist.
export const fixtures = [
  { name: 'Dome pendants', radius: 8.4, mount: 19.44, drop: 6.48, size: 1, count: 9, start: -5, step: 40, power: 39, range: 24 },
  { name: 'Gallery lanterns', radius: 12.24, mount: 9.30, drop: .78, size: .56, count: 12, start: 0, step: 30, power: 20, range: 13 },
  // Opal strips are part of the Blender clerestory. Each bay contributes its
  // own neutral source to the field and the nearest-light specular pass.
  { name: 'Clerestory strips', radius: 11.94, mount: 4.88, drop: 0, size: 1, count: 12, start: 170, step: 10, power: 11, range: 9, task: true },
];
