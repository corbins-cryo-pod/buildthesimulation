import { unzipSync, strFromU8 } from 'three/addons/libs/fflate.module.js';
import { importCsv, restoreProject } from './project.js';

// Only decompress the editable source. Never treat the mask artwork or
// previously calculated traces as instructions for the current drawing.
export function projectFromArchive(bytes) {
  let entries = 0;
  let length;
  const files = unzipSync(bytes, {
    filter({ name, size, originalSize }) {
      if (++entries > 256) throw Error('Choose a mask set with at most 256 entries.');
      if (name !== 'project.json') return false;
      if (length !== undefined) throw Error('Multiple copies of project.json in this ZIP.');
      if (!Number.isSafeInteger(originalSize) || originalSize < 1 || originalSize > 64e6 || size > 64e6)
        throw Error('Choose a ZIP with a project smaller than 64 MB.');
      length = originalSize;
      return true;
    },
  });
  const data = files['project.json'];
  if (!data) throw Error('Choose a mask ZIP containing project.json at its top level.');
  if (data.length !== length) throw Error('The project in this ZIP is incomplete.');
  return restoreProject(JSON.parse(strFromU8(data).replace(/^\uFEFF/, '')));
}

export async function importDesign(file) {
  const zip = /\.zip$/i.test(file.name);
  if (file.size > (zip ? 128e6 : 64e6))
    throw Error('Choose a project under 64 MB or a mask ZIP under 128 MB.');
  if (zip) return projectFromArchive(new Uint8Array(await file.arrayBuffer()));
  const csv = /\.csv$/i.test(file.name);
  if (csv && file.size > 4e6) throw Error('Choose a contacts CSV under 4 MB.');
  const raw = (await file.text()).replace(/^\uFEFF/, '');
  if (csv)
    return {
      name: file.name.slice(0, -4).slice(0, 100),
      contacts: importCsv(raw),
      manual: true,
      presetId: '',
    };
  return restoreProject(JSON.parse(raw));
}
