// One representative field per dish. The whole population and liquid ledger
// stay in the bench model. Only this worker loads the Cell Behavior solver.
import { createSimulation, stepSimulation } from '../../cell-growth/engine.js';
import { drawMicroscopy } from '../../cell-growth/microscopy-render.js';

export function createFieldSolver() {
  const fields = new Map();
  return ({ id, key, cellCount, adhesion, support, target }) => {
    let field = fields.get(id);
    if (field?.key !== key || field.sim.stepCount > target) {
      // Use a matched seed so comparisons between dishes do not change the
      // starting layout. Media drive membrane supply and substrate adhesion.
      const sim = createSimulation({
        mode: 'culture', source: 'immature', seed: 714, cellCount,
        adhesion, membraneSupply: support, density: 2.5, motility: .25,
        branching: 1.3, maxTipsPerCell: 9, maxSegments: 1500,
      });
      field = { key, sim };
      fields.set(id, field);
    }
    const { sim } = field;
    // Bound each job and preserve the engine's own integration step. This
    // lets a new dish interrupt catch-up without a queue of stale frames.
    const steps = Math.min(8, target - sim.stepCount);
    if (steps > 0) stepSimulation(sim, steps * sim.config.dtHours);
    return sim;
  };
}

export function drawField(canvas, sim) {
  const { width, height } = canvas;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  function include([x, , z]) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  for (const cell of sim.cells) include(cell.position);
  for (const shaft of sim.segments) if (shaft.alive) include(shaft.end);
  const scale = Math.min(5.5, (width - 40) / (x1 - x0 + 32), (height - 75) / (z1 - z0 + 32));
  const project = ([x, , z]) => ({
    x: width * .5 + (x - (x0 + x1) * .5) * scale,
    y: (height - 36) * .5 + (z - (z0 + z1) * .5) * scale,
  });
  drawMicroscopy(canvas.getContext('2d'), sim,
    { inspectionMode: 'fluorescence', thickness: 1 }, project, scale, width, height);
}
