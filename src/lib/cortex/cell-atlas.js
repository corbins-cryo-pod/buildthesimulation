import {modelRegistry} from './model-registry.js';

export function cellAtlasEntries(manifest, h01) {
  const entries = modelRegistry.map(m => ({...m, kind:'Electrical model', format:'swc',
    asset:`/models/cortex/${m.dataset}/${m.specimenId}.swc`, launch:`/cortex/?cell=${encodeURIComponent(m.id)}`}));
  const registered = new Set(modelRegistry.map(m => String(m.specimenId)));
  for (const t of manifest.templates) {
    if (t.sourceRegion!=='cortex' || registered.has(String(t.sourceCellId))) continue;
    const s=t.metadata.specimen;
    entries.push({id:t.key,label:`Allen specimen ${t.sourceCellId}`,kind:'Morphology only',format:'paths',
      class:s.tag__dendrite_type==='spiny'?'excitatory':'unknown',datasetLabel:'Allen · Finger Atlas',
      layer:`L${s.structure__layer}`,cellType:`${s.tag__dendrite_type} reconstruction`,region:'Human '+s.structure__name.replaceAll('"',''),
      source:t.metadata.source,scope:'Measured tracing, no matched active fit here. Atlas display surfaces and optional spines are not measured EM membranes.',asset:t.url});
  }
  for (const t of h01.templates) entries.push({id:`h01:${t.sourceId}`,label:`H01 component ${t.sourceId}`,
    kind:'Morphology only',format:'h01',class:'unknown',datasetLabel:'H01 · proofread EM skeletons',layer:`L${t.layer}`,
    cellType:'Connected neurite component',region:t.sourceRegion,source:h01.sourceUrl,
    scope:'Largest connected component; incomplete cell, no fitted membrane dynamics. Preview uses the retained simplified skeleton. Temporal cortex, not measured M1/S1.',
    asset:'/assets/finger-pathway-atlas/v4/h01/reference-neurites.json'});
  return entries;
}
