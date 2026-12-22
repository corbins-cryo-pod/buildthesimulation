import { routeDesign } from './routing.js';
import { checkDesign } from './checks.js';
import { optimizeRouting } from './optimizer.js';

self.onmessage = ({ data }) => {
  const { job, contacts, routing, geometry } = data;
  const update = (progress) => self.postMessage({ job, progress });
  try {
    if (data.optimize) {
      self.postMessage({ job, ...optimizeRouting(contacts, routing, update, geometry) });
    } else {
      const result = routeDesign(contacts, routing, update, geometry);
      const checks = checkDesign(contacts, routing, result, geometry);
      self.postMessage({ job, result, checks });
    }
  } catch (error) {
    self.postMessage({ job, error: error.message });
  }
};
