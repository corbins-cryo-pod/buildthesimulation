export const fields = ['species','region','type','dataset','kind','layer','class','line'];
export const examples = [
  ['Purkinje dendrites',['NMO_307495','NMO_10069']],
  ['Cortical interneurons',['NMO_107156','NMO_130609','NMO_104461','NMO_61417']],
  ['Retinal cells',['NMO_159699','NMO_53277','NMO_53287','NMO_87059']],
  ['Motor neurons',['NMO_108444','NMO_128419','NMO_117024']]
];
export const pageSize = 20;
const fold = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const index = new WeakMap();
export function searchable(r) {
  if(!index.has(r)) index.set(r,fold([r.id,r.accession,r.name,r.species,r.type,r.area,r.region,r.line,r.reporter,
    r.layer,r.layer?.replace(/^L/,'Layer '),r.kind,r.archive,r.dataset,r.class,r.tags,r.domain,r.citation,r.dois?.join(' '),r.planar?'2D':'',
    r.type.includes('motoneuron')?'motor neuron':'',r.species==='Human'?'Homo sapiens':r.species==='Mouse'?'Mus musculus':''].join(' ')));
  return index.get(r);
}
export function search(records,filters) {
  const words=fold(filters.q||'').split(' ').filter(Boolean);
  const hits=records.filter(r=>fields.every(key=>!filters[key] || filters[key]===r[key]) &&
    words.every(word=>searchable(r).includes(word)));
  switch(filters.sort){
    case 'extent':hits.sort((a,b)=>Math.max(...b.size)-Math.max(...a.size));break;
    case 'length':hits.sort((a,b)=>b.length-a.length);break;
    case 'branches':hits.sort((a,b)=>(b.branches??-1)-(a.branches??-1));break;
    case 'type':hits.sort((a,b)=>a.type.localeCompare(b.type,'en'));break;
  }
  return hits;
}

export function csv(records) {
  const cols=['id','accession','type','species','region','area','layer','kind','dataset','archive','name','class','line',
    'reporter','tags','domain','integrity','planar','x_um','y_um','z_um','length_um','branches','tips','nodes','roots',
    'rest_mV','resistance_MOhm','tau_ms','dois','pmids','citation','source','asset','specimen','recording','launch','sha256'];
  const escape=v=>{
    const s=Array.isArray(v)?v.join(' | '):String(v??'');
    const safe=typeof v==='string' && /^[=+@-]/.test(s)?"'"+s:s;
    return '"'+safe.replaceAll('"','""')+'"';
  };
  return [cols.join(','),...records.map(r=>{
    const [x_um,y_um,z_um]=r.size,[rest_mV,resistance_MOhm,tau_ms]=r.physiology||[];
    const row={...r,x_um,y_um,z_um,length_um:r.length,rest_mV,resistance_MOhm,tau_ms};
    return cols.map(k=>escape(row[k])).join(',');
  })].join('\r\n');
}
