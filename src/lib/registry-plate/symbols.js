// Semantic index for entries without verified device CAD or sufficient geometry.
// No site count, envelope, implant position, connectivity or dimension is generated.
export function makeIndexRecord(id,title,components,placement=''){
 const parts=components.map((c,i)=>['component-'+(i+1),c.label||c.name||c.title,c.role||c.detail||c.description||'Documented part of the named configuration.']).filter(p=>p[1]);
 if(!parts.length)return null;
 return {id,name:title||id,kind:'component-index',extra:true,conceptual:true,unscaled:true,
  scope:'No verified device-specific mesh. Symbols identify components without representing dimensions, placement or wiring.',
  documented:'The datasheet below gives the sources for component names and functions.',
  assumptions:'Symbols are arranged for readability. Adjacent symbols may represent parts in different locations.',
  placement, sources:components.flatMap(c=>c.sources||[]).filter((s,i,all)=>s.url&&all.findIndex(t=>t.url===s.url)===i).map(s=>({label:s.title||s.label||'Component reference',url:s.url})),
  parts};
}
