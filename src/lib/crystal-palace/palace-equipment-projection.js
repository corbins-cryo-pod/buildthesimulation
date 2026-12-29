/**
 * Build-only adaptation of the frozen desktop dossier. The client never imports
 * the full device register, payload manifest, source-audit notes, or media table.
 */
import {
  PALACE_EQUIPMENT_SCHEMA, externalSourceUrl, isRevisionEntry, isStationId, isZoneId,
  localMediaUrl, nonempty, notesPath, revisedPath,
} from './palace-equipment-contract.js';

import {reviewedReferenceUrl} from './palace-08-02-rights.js';

const sha = /^[0-9a-f]{64}$/;
const refFields = ['title','publisher','edition','kind','scope','credit','rights','imageOrigin'];
const mediaFields = ['title','author','credit','rights','scope'];

function copyText(item, fields) {
  return Object.fromEntries(fields.flatMap(key => nonempty(item?.[key]) ? [[key, item[key]]] : []));
}
function unique(rows, getKey) {
  const answer = new Map(), duplicates = new Set();
  for (const row of rows ?? []) {
    const key = getKey(row);
    if (typeof key !== 'string' || duplicates.has(key)) continue;
    if (answer.has(key)) { duplicates.add(key); answer.delete(key); } else answer.set(key, row);
  }
  return answer;
}
function own(table, id) {
  return table && Object.hasOwn(table,id) ? table[id] : undefined;
}
function references(id,group,items) {
  return (Array.isArray(items) ? items : []).flatMap(item => {
    if (item?.render !== 'link-only' || !nonempty(item.title)) return [];
    const url = reviewedReferenceUrl(id,group,item);
    return url ? [{...copyText(item,refFields),url}] : [];
  });
}
function approvedMedia(id, items) {
  if(id==='08-02')return [];
  const seen = new Set();
  return (Array.isArray(items) ? items : []).flatMap(item => {
    if (!mediaFields.every(key => nonempty(item?.[key]))) return [];
    const assetUrl = localMediaUrl(id,item.kind,item.assetUrl);
    const sourceUrl = externalSourceUrl(item.sourceUrl);
    const licenseUrl = externalSourceUrl(item.licenseUrl);
    if (!assetUrl || !sourceUrl || (item.licenseUrl && !licenseUrl) || seen.has(assetUrl)) return [];
    seen.add(assetUrl);
    return [{...copyText(item,mediaFields),kind:item.kind,assetUrl,sourceUrl,...(licenseUrl ? {licenseUrl} : {})}];
  });
}
function projectLinks(record, items, payload) {
  return (Array.isArray(items) ? items : []).flatMap(item => {
    const {id} = record;
    const exact = item?.kind === 'revised-project-exhibit' ? record.revised && item.href === revisedPath(id)
      : item?.kind === 'first-party-project-notes' && item.href === notesPath(id) && payload.has(id + '/operator-notes.html');
    return exact && nonempty(item.title) ? [{...copyText(item,['title','label','publisher','scope','provenanceNote']),kind:item.kind,href:item.href}] : [];
  });
}

export function projectPalaceEquipment({equipment,zones,revisions,manifest,referenceRows,media,getProject}) {
  const revisionIndex = unique(revisions,r=>r?.id);
  const payload = unique(manifest?.schema === 'bts.equipment-revisions.payload.v1' && Array.isArray(manifest.files) ? manifest.files : [],r=>r?.path);
  const zoneRows = [...unique(zones,z=>z?.id).values()].filter(z=>isZoneId(z.id)&&nonempty(z.name)).map(({id,name})=>({id,name}));
  const zoneIds = new Set(zoneRows.map(z=>z.id));
  const stationRows = [...unique(equipment,r=>r?.id).values()]
    .filter(r=>isStationId(r.id)&&zoneIds.has(r.id.slice(0,2))&&nonempty(r.name))
    .sort((a,b)=>a.id.localeCompare(b.id)).map(({id,name,model})=>({id,name,model:nonempty(model) ? model : ''}));
  const records = new Map();
  for (const station of stationRows) {
    const {id,model} = station;
    const r = revisionIndex.get(id);
    const pack = r && payload.get(id + '/' + r.entry);
    const backed = r?.status === 'ready' && isRevisionEntry(r.entry) && sha.test(r.sha256 ?? '')
      && ['virtual','documentary'].includes(r.kind) && pack?.sha256 === r.sha256
      && Number.isSafeInteger(pack.bytes) && pack.bytes > 0;
    const identity = {id,revised:!!r};
    const external = own(referenceRows,id);
    records.set(id,{
      schema:PALACE_EQUIPMENT_SCHEMA,...identity,name:station.name,model,kind:backed ? r.kind : null,
      scope:r && nonempty(r.scope) ? r.scope : '',entry:backed ? r.entry : null,
      photos:references(id,'photo',external?.photos),handbooks:references(id,'document',external?.handbooks),
      media:approvedMedia(id,own(media,id)),
      project:projectLinks(identity,getProject?.(id,model)?.sources,payload),
    });
  }
  return {catalogue:{schema:PALACE_EQUIPMENT_SCHEMA,zones:zoneRows,stations:stationRows},records};
}
