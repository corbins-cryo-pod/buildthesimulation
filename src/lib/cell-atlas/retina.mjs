// Server-only. The Vision Laboratory already ships the original NeuroMorpho.Org
// files. Read its measured human reference set, separate from its simulated patch.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';

export function readRetina(publicDir = 'public') {
  const dir = join(publicDir, 'assets/vision-lab/v1/data');
  const { tracings } = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
  const compressed = Buffer.concat(Array.from({ length: tracings.chunks }, (_, i) =>
    readFileSync(join(dir, `${tracings.file}-${i}.bin`))));
  if (compressed.length !== tracings.bytes) throw new Error('Incomplete retinal tracing archive');
  const { index, files } = JSON.parse(gunzipSync(compressed).toString('utf8'));
  return Object.values(index).map(record => {
    const swc = Buffer.from(files[record.id], 'base64');
    if (createHash('sha256').update(swc).digest('hex') !== record.sha256) {
      throw new Error(`SWC checksum mismatch for ${record.id}`);
    }
    return { ...record, swc: swc.toString('utf8') };
  });
}
