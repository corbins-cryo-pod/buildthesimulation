import { equipment, zones } from './index.js';
import { revisionRows } from '../equipment-revisions.js';
import { RECOVERED_DESKTOP_REFERENCE_SCHEMA, RECOVERED_LINK_ONLY_REFERENCES } from '../recovered-desktop-reference-links.js';
import { getProjectProvenance } from '../station-project-provenance.mjs';
import { PALACE_EQUIPMENT_MEDIA } from '../palace-equipment-media.js';
import revisionPayload from '../../../payloads/equipment-revised/manifest.json';
import { projectPalaceEquipment } from '../../lib/crystal-palace/palace-equipment-projection.js';

export const {catalogue,records} = projectPalaceEquipment({
  equipment,zones,revisions:revisionRows,manifest:revisionPayload,
  referenceRows:RECOVERED_DESKTOP_REFERENCE_SCHEMA === 'bts.crystal-palace.recovered-desktop-references.v1'
    ? RECOVERED_LINK_ONLY_REFERENCES : undefined,
  media:PALACE_EQUIPMENT_MEDIA,getProject:getProjectProvenance,
});
