// Offline import. Originals stay at their source URLs. See docs/cell-atlas.md.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,unlinkSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {measure,parseSwc} from '../../src/lib/cell-atlas/geometry.mjs';
import {modelRegistry} from '../../src/lib/cortex/model-registry.js';
import {readRetina} from '../../src/lib/cell-atlas/retina.mjs';

const dir = 'src/data/cell-atlas', root = process.argv[2];
const read = p => JSON.parse(readFileSync(p,'utf8'));
const capitalize = s => s[0].toUpperCase()+s.slice(1);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function swc(file, noSoma=false) {
  const bytes = readFileSync(root+'/'+file);
  const tree = parseSwc(bytes.toString('utf8'));
  if (noSoma) tree.soma = null;
  return {sha256:sha(bytes), ...measure(tree)};
}

function allen() {
  const originals = new Set(modelRegistry.map(m=>m.specimenId));
  const manifest = read('public/assets/finger-pathway-atlas/v4/cells/manifest.json');
  for (const t of manifest.templates) if (t.sourceRegion==='cortex') originals.add(Number(t.sourceCellId));
  const rows = read(root+'/allen/index.json').msg.filter(r=>r.nrwkf__id);
  return rows.sort((a,b)=>a.specimen__id-b.specimen__id).map(r=>{
    const id = r.specimen__id, mouse = r.donor__species==='Mus musculus';
    const one = n => n == null ? null : +n.toFixed(1);
    const fields = {
      accession:String(id), area:capitalize(r.structure__name.replaceAll('"','').split(',')[0]),
      physiology:[one(r.ef__vrest),one(r.ef__ri),one(r.ef__tau)],
      recording:r.erwkf__id ? 'https://api.brain-map.org/api/v2/well_known_file_download/'+r.erwkf__id : undefined,
      specimen:'https://celltypes.brain-map.org/experiment/electrophysiology/'+id
    };
    if (originals.has(id)) return {...fields,supplement:true};
    const spines = capitalize(r.tag__dendrite_type);
    return {...fields, id:'allen-'+id, species:mouse?'Mouse':'Human',region:'Neocortex',layer:'L'+r.structure__layer,
      type:spines+' neuron', line:r.line_name || undefined, reporter:r.cell_reporter_status || undefined,
      dataset:'Allen Cell Types Database',kind:'Reconstruction',domain:r.nr__reconstruction_type || 'Extent unspecified',
      source:fields.specimen,asset:'https://api.brain-map.org/api/v2/well_known_file_download/'+r.nrwkf__id,
      ...swc('allen/swc/'+id+'.swc')};
  });
}

function nmo() {
  const known = new Set(readRetina().map(r=>r.id));
  return read(root+'/nmo/index.json').flatMap(r=>{
    const id = 'NMO_'+String(r.neuron_id).padStart(5,'0');
    if (known.has(id)) return [];
    const region = r.neuron_id===87064 ? 'Peripheral nervous system' : capitalize(r.brain_region[0]);
    const layer = r.brain_region.find(area=>/^layer [1-6]/i.test(area));
    return [{id, accession:id, type:r.type, region, area:r.brain_region.slice(1).join(' · '),
      species:r.species==='drosophila melanogaster'?'Drosophila melanogaster':capitalize(r.species),
      layer:layer?.replace(/^layer /i,'L').replace('2-3','2/3'),name:r.neuron_name,archive:r.archive,
      dataset:'NeuroMorpho.Org',kind:'Reconstruction',tags:r.cell_type.join(' · '),
      domain:r.domain,integrity:r.physical_Integrity, planar:r.attributes.includes('2D')||undefined,
      source:'https://neuromorpho.org/neuron_info.jsp?neuron_id='+id,asset:r.swc_url,
      dois:r.reference_doi,pmids:r.reference_pmid, ...swc('nmo/swc/'+r.neuron_id+'.swc',/No Soma/i.test(r.domain))}];
  });
}

function models(name) {
  const data = read(root+'/'+name+'.json'), worm = name==='worm';
  if(data.units!=='µm') throw Error('Expected micrometers');
  if (worm) writeFileSync(dir+'/OpenWorm-LICENSE.txt',data.license);
  return data.cells.map(c=>{
    const paths = c.paths.map(points=>({points,role:0}));
    return {id:c.id,accession:worm?c.label:String(c.bodyId),
      type:worm?c.cellType:c.type, name:worm?undefined:c.instance,
      region:c.region,area:worm?undefined:c.cellType,
      tags:worm?'Virtual Worm C. elegans':[c.superclass,c.sourceClass,c.subclass,'fruit fly'].filter(Boolean).join(' · '),
      species:worm?'C. elegans':data.species, dataset:data.dataset,kind:worm?'Anatomical model':'EM skeleton',
      source:c.source, asset:c.asset, integrity:c.tracingStatus, roots:c.components,
      domain:worm?'Virtual Worm anatomy':'Native EM skeleton · 8 nm units in source SWC',
      ...measure({paths,soma:worm?c.soma:null})};
  });
}

mkdirSync(dir,{recursive:true});
const imports={nmo,allen,fly:()=>models('fly'),worm:()=>models('worm')};
for (const [name, load] of Object.entries(imports)) {
  if (process.argv[3] && name !== process.argv[3]) continue;
  const records = load();
  const data = gzipSync(JSON.stringify(records),{level:9});
  for (const path of readdirSync(dir)) if(path.startsWith(name+'-') && path.endsWith('.bin')) unlinkSync(dir+'/'+path);
  for (let start=0,part=0;start<data.length;start+=300000,part++)
    writeFileSync(dir+'/'+name+'-'+String(part).padStart(3,'0')+'.bin',data.subarray(start,start+300000));
  console.log(name,records.length,data.length,sha(data));
}
