// Same input files as scripts/foundry-atlas/assemble.py. Keep these at build time.
// A profile can span several products, and one product can have several profiles.
const lanes = import.meta.glob(['../data/foundry-atlas/lanes/*.json',
  '!../data/foundry-atlas/lanes/equipment.json'], { eager: true, import: 'default' });
const order = ['documented','partial','reference','proprietary','out-of-scope'];
const byDevice = new Map();
for (const lane of Object.values(lanes)) {
  for (const profile of lane.profiles ?? lane) {
    for (const slug of profile.devices) {
      if (!byDevice.has(slug)) byDevice.set(slug, []);
      byDevice.get(slug).push(profile);
    }
  }
}
for (const list of byDevice.values()) {
  list.sort((a,b) => order.indexOf(a.evidence) - order.indexOf(b.evidence) || a.id.localeCompare(b.id));
}
export const profilesFor = slug => byDevice.get(slug) ?? [];
