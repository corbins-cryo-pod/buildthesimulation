// Share navigation labels and route IDs between the static page and the
// browser. Nested fragments can address a register entry or article heading.
export const root = '/simulations/biohybrid-innervation/';
const bridge = '/simulations/biohybrid-interface/';
const axon = '/simulations/biohybrid-axon-interface/';
const files = '/innervation/merkel/';
export const documents = {
 'bridge-methods': ['Living bridge · methods',bridge+'methods/'],
 'bridge-questions': ['Living bridge · 34 questions',bridge+'questions/'],
 'axon-methods': ['Axon resolution · methods',axon+'methods/'],
 'axon-questions': ['Axon resolution · 15 questions',axon+'questions/'],
 'modality-methods': ['Stimulation modes · methods',axon+'stage2/methods/'],
 'modality-questions': ['Stimulation modes · questions',axon+'stage2/questions/']
};
export const studies = {
 'two-wells': {
   title:'Two wells, two axons', file:'Merkel-Two-Well-Lab.html', kit:'Merkel-Research-Kit.zip',
   intro:'Compare two isolated sources with two wells that share a parent. Inspect the responses to silence, A, B and both lights together.',
   example:'One parent twice', selector:'[data-case="gate"]',
   next:'drg', nextTitle:'Follow one regenerating nerve'
 },
 drg:{
   title:'One nerve, two wells', file:'DRG-Merkel-Lab.html',kit:'DRG-Merkel-Study.zip',
   intro:'Follow branches from the dorsal root ganglion (DRG) and see how selecting ports early changes which parents arrive.',
   example:'Late invaders', selector:'[data-case="late"]',
   next:'selector', nextTitle:'Test parent identity'
 },
 selector:{
   title:'Axon selector', file:'Axon-Selector.html',kit:'Axon-Selector-Study.zip',
   intro:'Test whether two branches have the same parent. Make a prediction from the traces before revealing their identities.',
   example:'Hidden passenger', selector:'[data-ex="30045"]',
   next:'gate', nextTitle:'Inspect the growth cone gate'
 },
 gate:{
   title:'Growth cone gate',file:'Growth-Cone-Gate.html',kit:'Growth-Cone-Study.zip',
   intro:'Step through a geometric test of a gate around a trailing shaft. Compare exclusion, contact and reopening.',
   example:'Close follower',selector:'button[onclick*="early"]',
   next:'merkel', nextTitle:'Compare 128 matched layouts'
 },
 atlas:{
   title:'Merkel research atlas',file:'Merkel-Well-Atlas.html',
   intro:'Explore all 16 comparisons from the four-hour study, then look up the data behind an individual finding.',
   next:'questions',nextTitle:'Find a supporting file'
 }
};
export const frames = {
 ...Object.fromEntries(Object.entries(studies).map(([id,s])=>[id,[s.title,files+s.file]])),
 report:['90-day research report',root+'report/'],
 assays:['Stimulation component assays',axon+'stage2/workbench.html'],
 'assay-methods':['Component methods',axon+'stage2/methods.html']
};
export const groups = [
 ['growth','Innervation',[['growth','90-day viewer'],['census','Well map'],['trials','Paired trials'],['arraySettings','Run settings'],['arrayData','Losses & exports'],['evidence','Earlier studies'],['tissue','Human anatomy'],['methods','Methods'],['report','Report']]],
 ['bridge','Living bridge',[]],
 ['axon','Axon resolution',[['axon','Cells & wells'],['modalities','Stimulation modes'],['assays','Component assays'],['axon-methods','Methods'],['axon-questions','Questions']]],
 ['merkel','Merkel cells',[['merkel','Matched layouts'],['two-wells','Two wells'],['drg','DRG replay'],['selector','Axon selector'],['gate','Growth cone gate'],['atlas','Research atlas'],['questions','Study data']]],
 ['resources','Research & data',[['resources','Library'],['report','90-day report'],['questions','Study questions'],['observations','Literature'],['files','Run files']]],
 ['notebook','Run log',[]]
];
export const sections = {
 growth:['growth','arraySettings','census','arrayData','evidence','tissue','methods','plates','histology'],
 bridge:['bridge','living-bridge','recording-sources','controlled-experiments','bridge-settings','bridge-signals','bridge-growth','bridge-pathway'],
 axon:['axon','axon-design','axon-studies','axon-feasibility','axon-compare','axon-export','axon-replay','axon-causal-audit','axon-selectivity','axon-yield'],
 archive:['questions','observations','files'],
 reference:Object.keys(documents)
};
export function destination(id) {
  return Object.keys(sections).find(key=>sections[key].includes(id)) ||
    (['resources','trials','notebook','modalities','merkel',...Object.keys(frames)].includes(id)?id:'growth');
}
export function groupFor(id) {
  if (id==='trials') return 'growth';
  if (studies[id]) return 'merkel';
  if (['assays','assay-methods','modalities'].includes(id)) return 'axon';
  if (['growth','bridge','axon','merkel','notebook'].includes(destination(id))) return destination(id);
  return 'resources';
}
export function localRoute(path, hash='') {
  const base = path.endsWith('.html') || path.endsWith('/') ? path : path+'/';
  const anchor = hash.replace(/^#/,'');
  if (base===root) return anchor||'growth';
  if (base===bridge) return anchor==='growth'?'bridge-growth':anchor||'bridge';
  if (base===axon) return anchor?'axon-'+anchor:'axon';
  if (base===axon+'stage2/') return 'modalities';
  const found = Object.entries({...documents,...frames}).find(([,v])=>v[1]===base);
  return found ? found[0]+(anchor?'/'+anchor:'') : '';
}
