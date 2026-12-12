import { finishExteriorFoliage } from './exterior-leaf-material.js';
import { finishForestSoil } from './exterior-soil.js';
import { createExteriorRoots } from './exterior-roots.js';
import { createExteriorLitter } from './exterior-litter.js';
import { Group } from 'three';
import { createExteriorTerrain } from './exterior-terrain.js';
import { createExteriorCanopy } from './exterior-canopy.js';
import { createExteriorPalms } from './exterior-palms.js';
import { createExteriorHabitats } from './exterior-habitats.js';
import { createExteriorUnderstory } from './exterior-understory.js';
import { createExteriorMidstory } from './exterior-midstory.js';
import { createExteriorHorizon } from './exterior-horizon.js';
import { createExteriorFloorDetails } from './exterior-floor-details.js';
import { createExteriorEscarpment } from './exterior-escarpment.js';
import { createExteriorRavine } from './exterior-ravine.js';
import { createExteriorFernBank, createExteriorHillsideBotany } from './exterior-hillside-botany.js';
import { createExteriorReliefAccents } from './exterior-relief-accents.js';
import { shapeExteriorTreeCards } from './exterior-tree-cards.js';
import { groundLightweightNorthTrunk } from './exterior-legacy-trunk.js';
import { openExteriorRavineWindow, openExteriorTrailViews, thinExteriorRavineFronds } from './exterior-ravine-window.js';
import { createPerimeterGarden } from './exterior-perimeter-garden.js';
import { createExteriorWalk } from './exterior-walk.js';

// +X east; +Z south. This is on the rising bank beyond the glazing. Keep
// this reference independent of furniture layout, visitor pose and view tier.
export const UMBRELLA_ANCHOR = Object.freeze({ x: -16.5, z: -23 });

// Translate the approved standing-height cameras onto the existing landings.
// These are view stops, not a new route through the forest or a furniture edit.
export const EXTERIOR_VIEWS = Object.freeze([
  Object.freeze({ id: 'palm-walk', label: 'South landing · seven palms', x: .65, z: 16.75,
    y: 0, yaw: -2.01, pitch: .20 }),
  Object.freeze({ id: 'branch-garden', label: 'East landing · branch garden', x: 16.75, z: .18,
    y: 0, yaw: -.47, pitch: .16 }),
  Object.freeze({ id: 'north-ridge', label: 'North landing · umbrella ridge', x: -.42, z: -16.75,
    y: 0, yaw: 1.20, pitch: .30 }),
  Object.freeze({ id: 'west-rill', label: 'West landing · rill grove', x: -16.75, z: .30,
    y: 0, yaw: 2.03, pitch: -.12 }),
  Object.freeze({ id: 'uphill-bank', label: 'North landing · uphill bank', x: -.42, z: -16.75,
    y: 0, yaw: .52, pitch: .23 }),
  Object.freeze({ id: 'ravine-lookout', label: 'Balcony · ravine lookout', x: 8.83, z: 9.55,
    y: 9.4, yaw: -2.36, pitch: -.31 }),
]);

// Retain the released survey and watercourses. A few static silhouettes are
// adjusted in place, while new relief and habitats use its real substrate.
export function createRefinedExterior(forest, { detailed, walking=false, report = () => {} }) {
  const detail = detailed ? 'detailed' : 'lightweight';
  const root = new Group();
  root.name = 'Crystal Palace | refined exterior habitats';
  const terrain = createExteriorTerrain(forest, { detailed });
  root.add(terrain.group);
  const sampleHeight = terrain.sampleGround;
  const sampleDryGround = (x, z) => {
    const ground = sampleHeight(x, z);
    if (!Number.isFinite(ground)) return null;
    const water = terrain.sampleWater(x, z);
    return Number.isFinite(water) && water >= ground - .04 ? null : ground;
  };
  let walk;
  if(walking)try {
    walk=createExteriorWalk({sampleGround:sampleHeight,sampleWater:terrain.sampleWater});
  } catch(error){report('garden paths',error);}
  const samplePlantableGround = (x, z) => {
    if(walk?.contains(x,z,.42))return null;
    const height = sampleDryGround(x, z);
    if (!Number.isFinite(height)) return null;
    const rock = terrain.sampleRock(x, z);
    return Number.isFinite(rock) && rock > height + .09 ? null : height;
  };
  let escarpment;
  try {
    escarpment = createExteriorEscarpment({ forest, sampleGround: sampleDryGround, detailed });
  } catch (error) { report('uphill escarpment',error); }
  const sampleHillsideSoil = (x,z) => {
    if(walk?.contains(x,z,.42))return null;
    const ground = samplePlantableGround(x,z);
    const relief = escarpment?.userData.sampleRelief?.(x,z);
    const loam = escarpment?.userData.sampleLoam?.(x,z);
    const soil = Number.isFinite(loam) ? Math.max(loam,ground ?? -Infinity) : ground;
    if (Number.isFinite(relief) && (!Number.isFinite(soil) || relief > soil+.10)) return null;
    return soil;
  };
  let perimeterGarden;
  for (const [name, make] of [
    ['umbrella tree', () => createExteriorCanopy({
      sampleHeight: sampleDryGround, anchor: UMBRELLA_ANCHOR, detail,
    })],
    ['seven palms', () => createExteriorPalms({ sampleGround: sampleDryGround, detailed })],
    ['ground and branch habitats', () => createExteriorHabitats({
      sampleHeight, sampleGround: samplePlantableGround, sampleWater: terrain.sampleWater,
      forest, detail, heroAnchor: UMBRELLA_ANCHOR,
    })],
    ['low understory', () => createExteriorUnderstory({ samplePlantableGround: sampleHillsideSoil, detailed })],
    ['middle forest', () => createExteriorMidstory({ forest, sampleGround: samplePlantableGround, detailed })],
    ['far forest', () => createExteriorHorizon({ sampleGround: samplePlantableGround, detailed })],
    ['forest floor detail', () => createExteriorFloorDetails({ sampleGround: samplePlantableGround, detailed })],
    ['uphill escarpment', () => escarpment],
    ['buttress roots', () => walk ? createExteriorRoots({
      forest, sampleGround: sampleHillsideSoil, sampleWater: terrain.sampleWater, walk, detailed,
    }) : null],
    ['fallen leaves', () => createExteriorLitter({ sampleGround: samplePlantableGround, walk, detailed })],
    ['downhill ravine', () => createExteriorRavine({ sampleGround: samplePlantableGround, detailed })],
    ['hillside plants', () => createExteriorHillsideBotany({ samplePlantableGround: sampleHillsideSoil, detailed })],
    ['fern bank', () => walk ? createExteriorFernBank({sampleSoil:sampleHillsideSoil,walk,detailed}) : null],
    ['perimeter garden', () => {
      if (!walk) return null;
      perimeterGarden=createPerimeterGarden({sampleSoil:sampleHillsideSoil,walk,detailed});
      return perimeterGarden.group;
    }],
    ['far ravine relief', () => createExteriorReliefAccents({ sampleGround: samplePlantableGround, detailed })],
  ]) {
    try {
      const layer = make();
      if (layer?.isObject3D) root.add(layer);
    } catch (error) {
      // One decoration failing should not remove the other habitat layers or
      // interfere with startup, locomotion, or access to equipment.
      report(name, error);
    }
  }

  root.traverse(object => {
    // The visible batches compact against the visitor. A separate, static
    // silhouette batch supplies their shadows even when they leave the view.
    if (object.isMesh) object.castShadow = false;
  });
  try {
    root.userData.ravineWindow = openExteriorRavineWindow(forest,sampleDryGround);
    root.userData.ravineFronds = detailed ? thinExteriorRavineFronds(forest) : [];
    if(walk)root.userData.gardenViewOpenings=openExteriorTrailViews(forest,sampleDryGround,walk);
  } catch (error) { report('ravine window',error); }
  try {
    root.userData.forestEdgeTrees = shapeExteriorTreeCards(forest,samplePlantableGround);
  } catch (error) { report('forest edge',error); }
  try {
    root.userData.groundedNorthCard = groundLightweightNorthTrunk(forest,{detailed,sampleGround:sampleHeight});
  } catch (error) { report('grounded north silhouette',error); }
  if (detailed) {
    try { finishExteriorFoliage(root, forest); }
    catch (error) { report('leaf surfaces', error); }
    try { finishForestSoil(forest, root); }
    catch (error) { report('forest soil', error); }
  }
  return { group: root, sampleHeight, sampleDryGround, samplePlantableGround,
    sampleWater:terrain.sampleWater, walk, perimeterPlanting:perimeterGarden?.extras };
}
