// A grip reserves the previous socket. Only a released object may be exposed.
// All coordinates and image recipes refer to the as-built specimen, never CAD.
import {specimen} from './specimen.js';

export const shared={
  'img-ref':['100 µm reticle','img-refhome'],
  'img-film':['Film witness','img-filmhome'],
  'img-data':['Image cartridge','data-01-06']
};
export const specimens=['img-ref','img-film','a','b','trainer','die','pkg','board','pr-plate','rec-ref','dur-ref','rec-probe'];
export const isSpecimen=item=>specimens.includes(item);
export const imagingGroup=name=>['micro','optics','volume','archive'].includes(name);
export const stationAt=slot=>/^(img|data)-\d\d-\d\d$/.test(slot)?slot.slice(-5):null;
export const isStage=slot=>!!stationAt(slot);
export const initial=()=>({frames:[],count:0});
export function loaded(s,id,held=[]){
  return specimens.find(item=>s.locations[item]==='img-'+id&&!held.includes(item))??null;
}
export function sample(s,id,held=[]){
  const item=loaded(s,id,held);
  return item?specimen(s,item):null;
}
export const hasData=(s,id,held=[])=>s.locations['img-data']==='data-'+id&&!held.includes('img-data');
export const frames=s=>s.lab.imaging.frames;

// Frozen snapshots prevent later rework, stage motion or a new drawing from
// changing earlier observations. Store recipes rather than large raster images.
export function capture(s,id,held,options){
  const item=options.item??loaded(s,id,held);
  const spec=options.sample??(item&&specimen(s,item));
  if(!spec||!isSpecimen(item)||spec.item!==item)return {ok:false,message:'Seat a compatible specimen'};
  const v=s.lab.imaging;
  const reading=structuredClone({...options,item,sample:spec,id,version:1,n:++v.count});
  v.frames.push(reading);
  if(v.frames.length>32)v.frames.shift();
  return {ok:true,message:'Image '+reading.n+' · '+spec.serial+' · '+reading.mode,reading};
}
