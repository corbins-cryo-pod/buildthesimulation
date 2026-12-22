import { zipSync, strToU8 } from 'three/addons/libs/fflate.module.js';
import { exportNetlist } from './export.js';
import { geometry } from './device.js';
import { writeGds } from './gds.js';
import { writeDxf } from './dxf.js';
import { maskLayers, maskSvg, reticle } from './masks.js';
import { contactsCsv, snapshot } from './project.js';

function projectJson(doc, result) {
  const json = JSON.stringify(snapshot(doc, result));
  // Paths are derived. Keep even very large project files small enough to reopen.
  if (json.length > 12e6) return JSON.stringify(snapshot(doc));
  return json;
}

function manifest(doc, result, g, layers) {
  const { box, offsets } = reticle(g.bounds, doc.repeat);
  const { routed, errors, warnings } = result.checks;
  return {
    design: doc.name,
    family: doc.device.family,
    architecture: doc.device.family === 'surface' ? 'planar' : doc.device.architecture,
    units: 'µm',
    drawingBounds: box,
    copies: offsets.length,
    die: { contacts: doc.contacts.length, routed, errors, warnings },
    processLayers: layers.map(({ number, key, name, items }) => ({
      layer: number,
      datatype: 0,
      key,
      name,
      features: items.length,
    })),
    notes: [
      'Positive review geometry only. Confirm tone, bias, layer access, alignment, separation and packaging with a process-specific rule set.',
      'Coordinates run right and down in SVG. GDSII uses right and up with a 1 nm grid. Circles are sampled with 96 segments. Centre lines use round-ended PATH records.',
      'Each SVG includes registration crosses when enabled. In GDSII combine layer 90 with each desired process layer.',
      'Unresolved or conflicting paths are omitted. Sites and pads remain. Check the netlist for incomplete connections.',
      'The netlist describes one die. No vias, needle interconnects, light source wiring, control circuits or fluidic seals are synthesized.',
    ],
  };
}

export function fileFor(doc, result, kind) {
  const slug =
    doc.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'interface';
  const file = (suffix, type, body) => ({ name: slug + suffix, type, body });
  if (kind === 'json') return file('.json', 'application/json', projectJson(doc, result));
  if (kind === 'sites') return file('-contacts.csv', 'text/csv', contactsCsv(doc.contacts));
  if (!result) throw Error('Route this revision before exporting masks or a netlist.');
  if (kind === 'nets') return file('-netlist.csv', 'text/csv', exportNetlist(doc.contacts, result));
  const g = geometry(doc, result),
    layers = maskLayers(doc, result, g);
  if (kind === 'gds') return file('.gds', 'application/octet-stream', writeGds(doc, result, g, layers));
  if (kind === 'dxf') return file('.dxf', 'application/dxf', writeDxf(doc, result, g, layers));
  if (kind === 'zip') {
    const files = {
      'project.json': strToU8(projectJson(doc, result)),
      'manifest.json': strToU8(JSON.stringify(manifest(doc, result, g, layers), null, 2)),
      'contacts.csv': strToU8(contactsCsv(doc.contacts)),
      'netlist.csv': strToU8(exportNetlist(doc.contacts, result)),
      'review.svg': strToU8(maskSvg(doc, result, 'review', g, layers)),
      'interface.gds': writeGds(doc, result, g, layers),
    };
    for (const { key } of layers)
      files['layers/' + key + '.svg'] = strToU8(maskSvg(doc, result, key, g, layers));
    return file('-masks.zip', 'application/zip', zipSync(files, { level: 3 }));
  }
  return file('-' + kind + '.svg', 'image/svg+xml', maskSvg(doc, result, kind, g, layers));
}
