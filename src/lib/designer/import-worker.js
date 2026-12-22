import { importDesign } from './import.js';

self.onmessage = async ({ data: file }) => {
  try {
    self.postMessage({ design: await importDesign(file) });
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
