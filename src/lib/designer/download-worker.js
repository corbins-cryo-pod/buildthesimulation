import { fileFor } from './download.js';

self.onmessage = ({ data }) => {
  try {
    const file = fileFor(data.doc, data.result, data.kind);
    self.postMessage(file, file.body instanceof Uint8Array ? [file.body.buffer] : []);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
