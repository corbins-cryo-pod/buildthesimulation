import { equipment, zones } from '../../../../data/equipment/index.js';
import { revisionRows } from '../../../../data/equipment-revisions.js';
import { RECOVERED_DESKTOP_REFERENCE_SCHEMA, RECOVERED_LINK_ONLY_REFERENCES } from '../../../../data/recovered-desktop-reference-links.js';
import { getProjectProvenance } from '../../../../data/station-project-provenance.mjs';
import { PALACE_EQUIPMENT_MEDIA } from '../../../../data/palace-equipment-media.js';
import revisionPayload from '../../../../../payloads/equipment-revised/manifest.json';
import { projectPalaceEquipment } from '../../../../lib/crystal-palace/palace-equipment-projection.js';

export const prerender = true;

export function getStaticPaths() {
  const {catalogue,records} = projectPalaceEquipment({
    equipment,zones,revisions:revisionRows,manifest:revisionPayload,
    referenceRows:RECOVERED_DESKTOP_REFERENCE_SCHEMA === 'bts.crystal-palace.recovered-desktop-references.v1'
      ? RECOVERED_LINK_ONLY_REFERENCES : undefined,
    media:PALACE_EQUIPMENT_MEDIA,getProject:getProjectProvenance,
  });
  return [{params:{record:'_catalog'},props:{data:catalogue}},
    ...Array.from(records,([record,data])=>({params:{record},props:{data}}))];
}

export function GET({props}) {
  return new Response(JSON.stringify(props.data),{
    headers:{'Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'},
  });
}
