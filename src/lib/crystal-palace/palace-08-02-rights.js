// Exact 08-02 publication boundary; other register records retain their own policy.
import { externalSourceUrl } from './palace-equipment-contract.js';
export const ID08='08-02';
export const KTH='https://www.nanophys.kth.se/nanolab/bonder/bonder.html';
export const OEM='https://www.kns.com/software/';
export const PHOTO_RIGHTS='Link only. Permission to copy, cache, embed or redistribute this material was not established.';
export const MANUAL_RIGHTS='Licensed reading copy unavailable. Manufacturer access portal only; copying, embedding or redistribution is not authorized.';
export const MANUAL_TITLE='K&S 4500 Digital Series Manual Wire Bonders Operations and Maintenance Manual';
export const MANUAL_RECORD_TITLE=MANUAL_TITLE+' — manufacturer access portal';
export const EDITION='P/N 94500-000D-000-01, ver03/02';
export const PHOTO_TITLE='KTH AlbaNova installed Kulicke & Soffa 4523D photograph';
export const PHOTO_PUBLISHER='KTH Royal Institute of Technology, AlbaNova NanoFabLab';
export function reviewedReferenceUrl(id,group,row){
 if(id!==ID08)return externalSourceUrl(row?.url);
 if(group==='photo'&&row?.title===PHOTO_TITLE&&row.publisher===PHOTO_PUBLISHER&&row.imageOrigin==='facility-photograph'&&row.rights===PHOTO_RIGHTS&&row.url===KTH)return KTH;
 if(group==='document'&&row?.title===MANUAL_RECORD_TITLE&&row.publisher==='Kulicke & Soffa'&&row.edition===EDITION&&row.kind==='manufacturer-guide-resource'&&row.rights===MANUAL_RIGHTS&&row.url===OEM)return OEM;
 return null;
}
