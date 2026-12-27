// Registry comparison uses curated claims only; never parse numbers out of prose.
export const metrics = Object.freeze({
  physicalSites: { label: 'Physical contact sites', unit: 'sites', definition: 'Electrode sites in the named assembly, not pixel counts, return pads or simultaneous channels. Some architectures group several physical surfaces into one site; see notes.' },
  recordingChannels: { label: 'Simultaneous recording channels', unit: 'channels', definition: 'Concurrently acquired channels in the stated configuration.' },
  stimulationContacts: { label: 'Electrical stimulation contacts', unit: 'contacts', definition: 'Physical outputs in the named assembly; not independently programmable outputs unless explicitly stated.' },
  independentStimulationChannels: { label: 'Independent stimulation channels', unit: 'channels', definition: 'Independently controlled electrical outputs in the cited configuration. Selectable electrode pairs and optical emitters are excluded. Concurrent operation depends on the controller.' },
  stimulationDrivers: { label: 'Stimulation current sources', unit: 'sources', definition: 'Independent hardware current sources or drive units. A channel can use multiple sources, and switching can route a source to different contacts.' },
  sitePitchUm: { label: 'Contact pitch', unit: 'µm', definition: 'Reported center-to-center pitch, with axis and region identified when relevant.' },
  contactDiameterUm: { label: 'Circular contact diameter', unit: 'µm', definition: 'Exposed circular contact diameter; rectangular sites are not converted to circular diameters.' },
  shankLengthMm: { label: 'Shank length', unit: 'mm', definition: 'Named penetrating shank, excluding cable and package. Length is not insertion depth.' },
  recordingSampleRateHz: { label: 'Recording sample rate', unit: 'Hz', definition: 'Rate for the specified band or acquisition mode; not stimulation frequency.' },
  contactImpedanceKOhm: { label: 'Contact impedance', unit: 'kΩ', definition: 'Only comparable at matching frequency, preparation and measurement conditions.' },
});
export const evidenceStatus = Object.freeze({
  reported: 'Source reported',
  inferred: 'Inferred',
  'not-applicable': 'Not applicable',
  'not-reported': 'Not established',
});
const available = new Set(['reported', 'inferred']);
export function valueLabel(claim) {
  if (!claim) return 'Not yet verified';
  if (!available.has(claim.status)) return evidenceStatus[claim.status] ?? 'Not yet verified';
  const str = [claim.value, claim.unit].filter(value => value !== undefined && value !== '').join(' ');
  return claim.status === 'inferred' ? '*' + str + '*' : str;
}
export function metricClaim(device, key) {
  const matches = (device?.claims ?? []).filter(claim => claim.field === key);
  return matches.find(claim => claim.status === 'reported') ?? matches[0] ?? null;
}
export function plotValue(claim, metricKey) {
  const metric = metrics[metricKey];
  if (!metric || !available.has(claim?.status) || claim.plot === false || typeof claim.value !== 'number' || !Number.isFinite(claim.value) || claim.value <= 0) return null;
  const aliases = {physicalSites: ['site','electrode','electrodes','contacts','recording sites','microelectrodes','wire termini','pads','physical sites'], recordingChannels: ['channel','recording channel','recording channels'], stimulationContacts: ['sites','site','contact','electrode','electrodes','stimulation contact','stimulation contacts']};
  if ((claim.unit ?? '') !== metric.unit && !(aliases[metricKey]?.includes(claim.unit) || (!claim.unit && ['physicalSites','recordingChannels','stimulationContacts'].includes(metricKey)))) return null;
  if (!claim.sources?.length || (claim.status === 'inferred' && !claim.note)) return null;
  if (['sitePitchUm','recordingSampleRateHz','contactImpedanceKOhm'].includes(metricKey) && !claim.note) return null;
  return claim.value;
}
const normalLabel = label => label.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const tableAliases = {
  'electrode count':'physicalSites',
  'physical contact sites':'physicalSites',
  'simultaneous recording channels':'recordingChannels',
  'pitch':'sitePitchUm',
  'electrode pitch':'sitePitchUm',
  'contact pitch':'sitePitchUm',
  'sampling rate':'recordingSampleRateHz',
  'impedance (with measurement frequency)':'contactImpedanceKOhm',
  'circular contact diameter':'contactDiameterUm',
};
export function tableClaim(record, label, heading = '') {
  const row = normalLabel(label);
  const claims = (record?.claims ?? []).filter(claim => normalLabel(claim.field) === row && (!claim.section || normalLabel(claim.section) === normalLabel(heading)));
  if (claims.length === 1) return claims[0];
  if (claims.length > 1) return null; // ambiguous; never pick between variant-specific rows
  const metric = tableAliases[row];
  const comparison = metric ? metricClaim(record, metric) : null;
  if (comparison && (comparison.status !== 'reported' || comparison.sources?.length)) return {...comparison, replaces:undefined};
  return null;
}
export function aggregateEvidence(modules) {
  const index = {};
  for (const [name, batch] of Object.entries(modules)) {
    for (const [slug, device] of Object.entries(batch.default ?? batch)) {
      if (Object.hasOwn(index, slug)) throw new Error('Duplicate device evidence in ' + name + ': ' + slug);
      index[slug] = device;
    }
  }
  return index;
}
