import { D } from '../data.js';
import { makeStream } from './model.js';

let source, revision;
self.onmessage = ({ data: m }) => {
  try {
    if (m.op === 'start') {
      revision = m.revision;
      if (m.fibers) D.fibers = m.fibers;
      source = makeStream(m.options, m.clip);
      self.postMessage({ revision, alive: source.alive });
    }
    if (revision !== m.revision) return;
    if (m.op === 'trigger') source.trigger();
    if (m.op === 'step' || m.op === 'start') {
      for (let i = 0; i < m.count; i++) {
        if (m.single && i === 7) source.trigger();
        const block = source.next();
        self.postMessage({ revision, block }, [
          block.ids.buffer,
          block.times.buffer,
          block.tags.buffer,
          ...Object.values(block.signals).map((p) => p.values.buffer),
        ]);
      }
    }
  } catch (e) {
    self.postMessage({ revision, error: String(e.message || e) });
  }
};
