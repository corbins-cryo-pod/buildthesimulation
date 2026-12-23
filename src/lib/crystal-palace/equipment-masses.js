import rows from './equipment-masses.json' with {type:'json'};
import {instrumentDefinition} from './instrument-definitions.js';

export const POUNDS_TO_KG = 0.45359237;
export const EASY_LIFT_KG = 45 * POUNDS_TO_KG;
export const MAX_LIFT_KG = 90 * POUNDS_TO_KG;

// A row describes the entire movable object. Its child controls use joint motion.
// Installation anchoring is a Palace scene choice, separate from the weight.
const masses = new Map(Object.keys(rows).map(id => {
  // Loose props share the handling model and have no instrument program.
  const row=instrumentDefinition(id)?.mass??rows[id];
  return [id, Object.freeze({
    kg: row.kg,
    basis: row.source ? 'documented' : 'estimated',
    note: row.note,
    source: row.source ?? null,
    anchored: row.anchored === true
  })];
}));

for (const pounds of [45, 90, 135]) {
  masses.set('prop-ballast-' + pounds, Object.freeze({
    kg: pounds * POUNDS_TO_KG,
    basis: 'design',
    note: 'Nominal ' + pounds + ' lb handling weight, sized for solid steel including the handholds.',
    source: null,
    anchored: false
  }));
}

export function getEquipmentMass(id) {
  return masses.get(id) ?? null;
}
