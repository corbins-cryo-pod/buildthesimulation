import { createFieldSolver, drawField } from './microscope-field.js';

const advance = createFieldSolver();
const surface = new OffscreenCanvas(680, 452);

self.onmessage = ({ data }) => {
  const sim = advance(data);
  drawField(surface, sim);
  const image = surface.transferToImageBitmap();
  self.postMessage({
    key: data.key, step: sim.stepCount, limited: sim.limits.reached,
    cells: sim.cells.length, tips: sim.tips.filter(t => t.active).length, image,
  }, [image]);
};
