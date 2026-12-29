import { gzipSync, gunzipSync } from 'node:zlib';
import { reportPath, showConnectedWorkflows, showEquipmentReport } from '../../data/equipment/publication.mjs';

// The downloadable atlas embeds its own links and instructions. Keep the
// historical snapshot intact and filter the copy embedded by Astro.
export function publishedSnapshot(source) {
  if (showEquipmentReport && showConnectedWorkflows) return source;
  const db = JSON.parse(gunzipSync(Buffer.from(source, 'base64')));
  if (!showEquipmentReport) {
    for (const page of db.pages) {
      if (!page.url.startsWith('/simulations/equipment/')) continue;
      page.assets = page.assets.filter(([, url]) => url.split('#')[0] !== 'https://buildthesimulation.com' + reportPath);
      page.steps = page.steps
        .filter(step => !step.startsWith('Use the equipment reference on page '))
        .map(step => step.replace(' or the PDF for page references', ''));
      page.features = page.features.map(text => text.replace(/ · Reference page \d+$/, ''));
      page.toc = page.toc.filter(([label]) => label !== 'Nine first-build dossiers');
    }
  }
  if (!showConnectedWorkflows) {
    const workflows = '/simulations/verified-workflows/';
    delete db.aliases[workflows];
    db.pages = db.pages.filter(page => !page.url.startsWith(workflows));
    const updates = db.pages.find(page => page.url === '/simulations/equipment/updates/');
    if (updates) {
      updates.aliases = (updates.aliases ?? []).filter(url => url !== workflows);
      updates.summary = 'Find instrument previews in the equipment directory.';
      updates.steps = ['Open More filters and choose a scope under Latest lab preview.'];
      updates.features = ['Instrument previews and the four-station Blender overlay.'];
      updates.tips = ['Find the Blender overlay under Research Downloads.'];
      updates.toc = updates.toc.filter(([, id]) => id !== 'workflow-heading');
      updates.keywords = 'equipment previews';
    }

    // The map stores links as indices into pages, including in offline copies.
    const ids = new Map(db.pages.map((page, index) => [page.id, index]));
    db.related = db.related
      .filter(([a, b]) => ids.has(a) && ids.has(b) && a !== updates?.id && b !== updates?.id)
      .map(([a, b, reason]) => [ids.get(a), ids.get(b), reason]);
    for (const page of db.pages) {
      page.id = ids.get(page.id);
      page.links = page.links.filter(([id]) => ids.has(id)).map(([id, ...rest]) => [ids.get(id), ...rest]);
    }
  }
  return gzipSync(JSON.stringify(db)).toString('base64');
}
