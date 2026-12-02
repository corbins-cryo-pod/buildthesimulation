export const PALACE_EQUIPMENT_SCHEMA = 'bts.simulation-laboratory.equipment.v1';
export const PALACE_EQUIPMENT_JSON = '/simulations/crystal-palace/equipment/';
export const EQUIPMENT_REGISTER = '/simulations/equipment/';

export const isStationId = id => typeof id === 'string' && /^[0-9]{2}-[0-9]{2}$/.test(id);
export const isZoneId = id => typeof id === 'string' && /^[0-9]{2}$/.test(id);
export const recordPath = id => isStationId(id) ? EQUIPMENT_REGISTER + id + '/' : null;
export const revisedPath = id => isStationId(id) ? recordPath(id) + 'revised/' : null;
export const notesPath = id => isStationId(id) ? '/equipment-revised/' + id + '/operator-notes.html' : null;
export const isRevisionEntry = entry => typeof entry === 'string' && entry.length <= 240 && /\.html?$/.test(entry)
  && entry.split('/').every(part => /^[a-z\d_-][a-z\d_.-]*$/i.test(part) && !part.endsWith('.'));
export const sourcePath = (id, entry) => isStationId(id) && isRevisionEntry(entry) ? '/equipment-revised/' + id + '/' + entry : null;

export function externalSourceUrl(input) {
  if (typeof input !== 'string' || input.length > 3000 || !/^https:\/\//i.test(input)) return null;
  try {
    const url = new URL(input);
    if (!url.hostname || url.protocol !== 'https:' || url.username || url.password) return null;
    return url.href;
  } catch { return null; }
}

export function localMediaUrl(id, kind, input) {
  if (!isStationId(id) || typeof input !== 'string' || input.length > 180) return null;
  const prefix = '/equipment-reference/crystal-palace/' + id + '-';
  if (!input.startsWith(prefix)) return null;
  const name = input.slice(prefix.length);
  if (kind === 'photo' && /^[a-z0-9][a-z0-9-]*\.(?:webp|png|jpe?g|avif)$/.test(name)) return input;
  if (kind === 'pdf' && /^[a-z0-9][a-z0-9-]*\.pdf$/.test(name)) return input;
  return null;
}

export const nonempty = value => typeof value === 'string' && !!value.trim();
