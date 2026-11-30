// Preserve source prose and citations. Only touch two-column specification rows.
import { basename } from 'node:path';
import { registryEvidenceData } from './registry-evidence-data.mjs';
import { tableClaim, valueLabel } from './device-evidence.mjs';
const t = value => ({ type: 'text', value });
const text = node => node.value ?? node.children?.map(text).join('') ?? '';
const key = value => value.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
export function reviseDeviceTables(tree, record) {
  let heading = '';
  for (const node of tree.children) {
    if (node.type === 'heading') heading = text(node);
    if (node.type !== 'table' || node.children[0]?.children.length !== 2) continue;
    const columns = node.children[0].children.map(text).map(key);
    if (!/^(field|property|specification|parameter|metric)$/.test(columns[0]) || !/^(value|value and source scope|reported value|reported value and source scope|evidence|specification|detail|value \/ evidence|value or scope)$/.test(columns[1])) continue;
    for (const row of node.children.slice(1)) {
      const [property, value] = row.children;
      if (!property || !value) continue;
      const claim = tableClaim(record, text(property), heading);
      if (text(value).trim() && !claim?.replaces) continue;
      if (claim?.replaces && key(text(value)) !== key(claim.replaces)) continue;
      if (!claim || !['reported', 'inferred'].includes(claim.status) || !claim.sources?.length || claim.value == null || String(claim.value).trim() === '' || (claim.status === 'inferred' && !claim.note)) continue;
      value.children = [t(valueLabel(claim)), ...(claim.note ? [t(' · ' + claim.note)] : [])];
      claim.sources.forEach((source, i) => {
        const title = source.locator ? source.title + ' (' + source.locator + ')' : source.title;
        value.children.push(t(i === 0 ? ' · ' : ', '), {
          type: 'link', url: source.url, title, children: [t(claim.sources.length === 1 ? 'Source' : 'Source ' + (i + 1))],
          data: { hProperties: { 'aria-label': title } },
        });
      });
    }
  }
}
export default function remarkDeviceSheets() {
  return (tree, file) => {
    const filePath = file.path ?? file.history?.[0];
    if (typeof filePath !== 'string' || !/[/\\]content[/\\]designs[/\\][^/\\]+\.md$/.test(filePath)) return;
    reviseDeviceTables(tree, registryEvidenceData[basename(filePath, '.md')]);
  };
}
