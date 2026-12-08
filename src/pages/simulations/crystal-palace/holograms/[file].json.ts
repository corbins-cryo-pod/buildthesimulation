import {getCollection} from 'astro:content';
import type {APIRoute} from 'astro';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {cellAtlasEntries} from '../../../../lib/cortex/cell-atlas.js';
import {getDeviceBrowseGroup} from '../../../../lib/device-browse-groups.js';
import {getPlateRecord} from '../../../../lib/registry-plate/records.js';
import {registryEvidence} from '../../../../lib/device-evidence-index';

export async function getStaticPaths() {
  const directory='/simulations/crystal-palace/holograms/';
  const json=(path:string)=>JSON.parse(readFileSync('public'+path,'utf8'));
  const atlas=json('/assets/finger-pathway-atlas/v4/cells/manifest.json');
  const h01=json('/assets/finger-pathway-atlas/v4/h01/reference-neurites.json');
  const files=[];
  const entries=[];
  for(const cell of cellAtlasEntries(atlas,h01)){
    let asset=cell.asset;
    if(cell.format!=='swc'){
      const file=cell.id.replaceAll(':','-');
      const geometry=cell.format==='h01'?h01.templates.find(t=>'h01:'+t.sourceId===cell.id):
        JSON.parse(gunzipSync(readFileSync('public'+asset)).toString());
      files.push({params:{file}, props:{body:geometry.paths.map(p=>({role:p.role, points:p.points}))}});
      asset=directory+file+'.json';
    }
    entries.push({id:'cell:'+cell.id,label:cell.label,library:'neurons',group:cell.datasetLabel,
      detail:[cell.layer,cell.cellType].filter(Boolean).join(' · '),format:cell.format==='swc'?'swc':'paths',asset});
  }
  const devices=(await getCollection('designs')).filter(d=>!d.data.draft).sort((a,b)=>a.data.order-b.data.order);
  for(const {data,slug} of devices){
    const plate=getPlateRecord(data.device_id);
    const parts=plate?undefined:(registryEvidence[slug]?.components??[]).map(c=>typeof c==='string'?c:c.name||c.title||c.label||c.component).filter(Boolean);
    entries.push({id:'device:'+data.device_id,label:data.title,library:'devices',group:getDeviceBrowseGroup(data).title,
      detail:plate?plate.name:'Component diagram',format:plate?'plate':parts?.length?'components':'record',parts});
  }
  return [...files,{params:{file:'catalog'},props:{body:entries}}];
}
export const GET:APIRoute=({props})=>new Response(JSON.stringify(props.body),{headers:{'Content-Type':'application/json'}});
