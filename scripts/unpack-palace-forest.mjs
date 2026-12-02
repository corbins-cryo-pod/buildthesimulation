import {createHash, randomUUID} from 'node:crypto';
import {mkdir, readFile, rename, rm, writeFile} from 'node:fs/promises';

const digest = '5a9bc0b3bd5d84328aabe3320c1624fdfaeeb5b1289a58eb2a7b54f406c8a73f';

// The repository stores seven transport-sized parts. The headset receives one GLB.
export async function unpackPalaceForest(root, publicDir) {
  const parts = [];
  for (let number = 1; number <= 7; number++) {
    const suffix = String(number).padStart(2, '0');
    const part = new URL(`payloads/crystal-palace-forest/forest-detail-part-${suffix}.bin`, root);
    parts.push(await readFile(part));
  }
  const forest = Buffer.concat(parts);
  if (createHash('sha256').update(forest).digest('hex') !== digest) {
    throw new Error('Crystal Palace forest parts do not match the released model.');
  }
  const folder = new URL('models/crystal-palace-vr/', publicDir);
  await mkdir(folder, {recursive: true});
  const temporary = new URL(`.forest-${randomUUID()}.tmp`, folder);
  try {
    await writeFile(temporary, forest);
    await rename(temporary, new URL('forest-detail.glb', folder));
  } finally {
    await rm(temporary, {force: true});
  }
}
