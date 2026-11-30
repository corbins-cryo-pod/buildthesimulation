// Semantic index for entries without verified device CAD or sufficient geometry.
// No site count, envelope, implant position, connectivity or dimension is generated.
export function makeIndexRecord(id,title,components,placement=''){
 const parts=components.map((c,i)=>['component-'+(i+1),c.label||c.name||c.title,c.role||c.detail||c.description||'Documented part of the named configuration.']).filter(p=>p[1]);
 if(!parts.length)return null;
 return {id,name:title||id,kind:'component-index',extra:true,conceptual:true,unscaled:true,
  scope:'No verified device-specific mesh in this edition. This interactive index represents the reported components with separate symbols. Their shapes, sizes, and positions are not the implant’s geometry, and their order does not assert a wiring or signal path.',
  documented:'The names and functions in the component index come from the configuration on this device sheet. See the engineering datasheet below for claim-level sources.',
  assumptions:'The symbols illustrate categories of parts only. Spacing and orientation are for reading the figure; even parts drawn next to one another are not necessarily adjacent in the assembled device.',
  placement, sources:components.flatMap(c=>c.sources||[]).filter((s,i,all)=>s.url&&all.findIndex(t=>t.url===s.url)===i).map(s=>({label:s.title||s.label||'Component reference',url:s.url})),
  parts};
}
