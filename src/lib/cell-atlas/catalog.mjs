// Server only. The cortex solver intentionally retains its own registry.
import {readFileSync, readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {cellAtlasEntries} from '../cortex/cell-atlas.js';
import {measure,parseSwc} from './geometry.mjs';
import {readRetina} from './retina.mjs';

const root = 'src/data/cell-atlas/';
const data = url => JSON.parse(readFileSync('public'+url,'utf8'));
const folder = '/assets/finger-pathway-atlas/v4/';
const title = s => s[0].toUpperCase()+s.slice(1);
const roles = {dendrite:3, 'apical-dendrite':4, axon:2, neurite:0};
function load(name) {
  const files = readdirSync(root).filter(s=>s.startsWith(name+'-') && s.endsWith('.bin')).sort();
  return JSON.parse(gunzipSync(Buffer.concat(files.map(f=>readFileSync(root+f)))));
}

function cortex(extras) {
  const manifest = data(folder+'cells/manifest.json'), h01 = data(folder+'h01/reference-neurites.json');
  return cellAtlasEntries(manifest,h01).map(e=>{
    const {id,layer,asset,launch,source} = e;
    const shared = {id,layer,asset,launch,source,region:'Neocortex',species:'Human'};
    if (e.format === 'h01') {
      const t = h01.templates.find(t=>'h01:'+t.sourceId===id);
      const paths = t.paths.map(p=>({role:roles[p.role],points:p.points.map(v=>v.map(x=>x*1000))}));
      return {...shared, accession:t.sourceId, type:'Neurite component', area:'Temporal cortex',
        dataset:'H01',kind:'EM skeleton',domain:'Largest connected component · 0.7 µm source simplification',
        dois:['10.1126/science.adk4858'],...measure({paths})};
    }
    const accession = String(e.specimenId ?? id.split(':')[1]);
    const {supplement, ...extra} = extras.get(accession) || {};
    if (launch) {
      const tree = parseSwc(readFileSync('public'+asset,'utf8'));
      const type = e.dataset==='human-epilepsy' ? 'Basket interneuron' :
        e.class==='excitatory' ? 'Pyramidal / spiny neuron' : 'Aspiny interneuron';
      return {...shared,...extra,accession,kind:'Electrical model',class:e.class, dataset:e.datasetLabel,
        type,domain:e.dataset==='human-epilepsy'
          ? 'Current Allen tracing · historical fit with a 60 µm axon stub'
          : 'Source tracing · electrical fit uses a 60 µm axon stub',
        citation:e.citation,...measure(tree)};
    }
    const t = JSON.parse(gunzipSync(readFileSync('public'+asset)));
    return {...shared,...extra,accession,kind:'Reconstruction',dataset:'Allen · Finger Atlas',
      asset:source,source:extra.specimen || source, derived:asset,type:title(t.metadata.specimen.tag__dendrite_type)+' neuron',
      domain:'Finger Atlas centerlines',...measure({paths:t.paths.map(p=>({points:p.points,role:roles[p.role]}))})};
  });
}

function retina() {
  return readRetina().map(r=>{
    const type = title([r.subtype,r.type,'cell'].filter(Boolean).join(' '));
    return {id:r.id,accession:r.id,species:'Human',name:r.name,region:'Retina',type,
      dataset:'NeuroMorpho.Org · human retina',archive:r.archive,dois:r.dois,kind:'Reconstruction',
      tags:r.subtype==='Intrinsically photosensitive'?'ipRGC':undefined,domain:r.swcDomains, integrity:r.integrity,
      source:'https://neuromorpho.org/neuron_info.jsp?neuron_id='+r.id,
      asset:r.source,sha256:r.sha256,...measure(parseSwc(r.swc))};
  });
}

// Put different arbors on the opening plate. Keep different collections mixed
// as the reader pages deeper, without duplicating any specimen.
const opening = ['allen-human-571654895/1','NMO_10069','NMO_102946','NMO_10407',
  'NMO_108444','NMO_53277','NMO_101636','fly-10016',
  'NMO_130609','NMO_159699','NMO_104461','h01:2325998949',
  'NMO_147055','NMO_148691','NMO_259759','worm-aval',
  'NMO_32567','NMO_111356','NMO_84984','NMO_307495'];
function ordered(groups) {
  const all = new Map();
  for (const group of groups) for (const row of group) {
    if (all.has(row.id)) throw Error('Duplicate cell '+row.id);
    all.set(row.id,row);
  }
  const list = [];
  function take(id) {
    if (all.has(id)) { list.push(all.get(id)); all.delete(id); }
  }
  opening.forEach(take);
  for (let i=0;all.size;i++) for (const group of groups) if (group[i]) take(group[i].id);
  return list;
}

let cache;
export function atlas() {
  if (cache) return cache;
  const allen = load('allen');
  const extra = new Map(allen.filter(r=>r.supplement).map(r=>[r.accession,r]));
  const original = cortex(extra);
  const groups = [original.filter(r=>r.launch),load('nmo'),retina(),
    allen.filter(r=>!r.supplement && r.species==='Mouse'),original.filter(r=>!r.launch),
    allen.filter(r=>!r.supplement && r.species==='Human'),load('fly'),load('worm')];
  const geometry = new Map();
  const records = ordered(groups).map(({drawing,...info})=>{
    const file = Buffer.from(drawing,'base64');
    const key = createHash('sha256').update(file).digest('hex').slice(0,20);
    geometry.set(key,file);
    return {...info,key};
  });
  cache = {records,geometry};
  return cache;
}
