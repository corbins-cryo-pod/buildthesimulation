import { AXIS, FUNCTION, resolveFacets } from './device-facets.js';
import { metricClaim, metrics, plotValue } from './device-evidence.mjs';
import { hasPlate } from './registry-plate/records.js';
import { organizationDisplayName } from './organization-names.js';
import assignments from '../data/device-organizations.json' with { type: 'json' };

const interfaces = {
  intracortical: 'Intracortical', ecog: 'ECoG', seeg: 'sEEG', endovascular: 'Endovascular',
  pni: 'Peripheral nerve', dbs: 'DBS', scs: 'SCS', cochlear: 'Cochlear', retinal: 'Retinal',
  brainstem: 'Auditory brainstem', sensing: 'Sensing', other: 'Other',
};
const stages = { human: 'Human evidence', preclinical: 'Preclinical', research: 'Research', theoretical: 'Theoretical' };
const labels = (keys, list) => keys.map(key => list.find(([id]) => id === key)?.[1] ?? key);

// The reticle has its own static route and no designs Markdown entry. Its
// channel map describes a passive probe, not an acquisition system.
const layout = {
  title: 'UCLA Masmanidis Lab · 2017 silicon microprobe layouts and 64D mapping files',
  url: 'https://github.com/sotmasman/Silicon-microprobes/tree/4bb0c3a7a4114be53866ccf2aaddf6b134ccc897',
};
const paper = { title: 'Yang et al. (2020) · Fig. 3A', url: 'https://doi.org/10.1088/1741-2552/ab581a' };
const reference = {
  slug: 'masmanidis-64d',
  data: { title: 'Masmanidis 64D', developer: 'UCLA Masmanidis Lab', interface_class: 'intracortical',
    status: 'research', axis: ['cortex'], function: ['recording'], tags: ['silicon probe', 'reticle'] },
  evidence: {
    configuration: 'UCLA 2017 reticle, 64D recording layout. The site coordinates match the short-shank design.',
    claims: [
      { field: 'physicalSites', status: 'reported', value: 64, unit: 'sites', sources: [layout, paper],
        note: 'One passive silicon probe. Each site maps to a separate connector pin.' },
      { field: 'contactEdgeUm', status: 'reported', value: 10, unit: 'µm', sources: [layout],
        note: 'Square opening on the recording mask.' },
      { field: 'sitePitchUm', status: 'reported', value: '20 × 25', unit: 'µm', sources: [paper, layout],
        note: 'Staggered pattern with 20 µm between columns and 25 µm between successive rows. Spacing changes at the tip.' },
    ],
  },
};

// Both the rendered table and JSON endpoint use this exact inventory.
export function comparisonDevices(designs, companies, registry) {
  // Detect a partial Astro content cache before it can silently omit a
  // whole group of published sheets from both views of the registry.
  const loaded = new Set(designs.map(entry => entry.slug));
  const absent = Object.keys(registry).filter(slug => !loaded.has(slug));
  if (absent.length) throw new Error('Missing device sheets in designs collection: ' + absent.join(', '));
  const entries = designs.filter(entry => !entry.data.draft);
  if (!loaded.has(reference.slug)) entries.push(reference);
  const developers = new Map(companies.map(({slug, data}) => [slug, organizationDisplayName(slug, data.title)]));
  return entries.map(({slug, data, evidence}) => {
    const record = registry[slug] ?? evidence;
    const facets = resolveFacets(data);
    const org = assignments[slug];
    return {
      slug, title: data.title, url: `/devices/${slug}/`, status: data.status,
      deviceId: data.device_id ?? null, interfaceClass: data.interface_class,
      interfaceLabel: interfaces[data.interface_class] ?? data.interface_class,
      developer: data.developer ?? org?.developer?.name ?? developers.get(org?.primaryOrganization) ?? '',
      stage: stages[data.status] ?? data.status, targets: labels(facets.axis, AXIS),
      functions: labels(facets.function, FUNCTION), tags: data.tags ?? [],
      configuration: record?.configuration ?? null, interactiveModel: !!data.device_id && hasPlate(data.device_id),
      metrics: Object.fromEntries(Object.keys(metrics).map(key => {
        const claim = metricClaim(record, key);
        return [key, claim ? {...claim, plottedValue: plotValue(claim, key)} : null];
      })),
      components: record?.components ?? [], claims: record?.claims ?? [],
    };
  }).sort((a,b) => a.slug.localeCompare(b.slug, 'en', {numeric:true}));
}
