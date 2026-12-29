import {active,P,sub,dot,seq,norm,measure,spine,section} from './ci1032-geometry.mjs';
import {body,coil,exit} from './ci1032-body.mjs';
import {rotation,applyMatrix} from '../geometry.mjs';
const guide='https://assets.cochlear.com/api/public/content/D2070154_5_2025-06-13?v=0bbabf4e';
const sheet='https://assets.cochlear.com/api/public/content/FUN5453-Nucleus-Nexa-CI1032-Tech-Specs.pdf';
const evidence=(id,status,source,note)=>({id,status,source,note,uncertainty:null});
const provenance=[
 evidence('guide','Reported · pp. 66–68',guide,'22 intracochlear contacts, 14 mm straight active span, 0.6 mm nominal curled pitch and 0.15–0.16 mm² per contact. MP1 and MP2 are separate returns.'),
 evidence('drawing','Reported · pp. 1–2',sheet,'Pt–Ir array, receiver, taper, coil and lead dimensions. Three markers at 1 mm intervals. Figures are not to scale.'),
 evidence('pose','Inferred · Figs. 2–4',guide,'U-shaped leads and increasing curvature are illustrative. Close views omit distant turns to expose the inner face. The complete assembly retains every turn.'),
 evidence('fit','Area fit · p. 2',sheet,'Rounded arc windows, seat depth, foil thickness, taper interpolation and the precise winding path are estimates. Reflectance and detector levels are simulated.'),
 evidence('references','Family convention · Methods','https://www.nature.com/articles/s41598-021-84829-y','MP1 denotes the lead return and MP2 the plate. CI1032 uses a hemispherical rod tip. No channel assignment or impedance spectrum is assumed.')
];
const mat=(id,name,rgb,metal,roughness,transmission,yieldSE,evidence='guide')=>({id,name,evidence,optical:{rgb,metal,roughness,transmission,profile:'plain'},sem:{yield:yieldSE},mechanics:{youngPa:null},electrical:{conductivitySm:null}});
const materials=[
 mat('sil','Silicone elastomer',[.56,.67,.68],.03,.42,.21,83),
 mat('ptir','Pt–Ir 90/10',[.82,.79,.72],.82,.235,0,171,'drawing'),
 mat('white','White silicone',[.97,.96,.89],.015,.49,.035,107),
 mat('pt','Pt return · inferred',[.76,.73,.68],.72,.32,0,165),
 mat('ti','Titanium grade 2',[.41,.45,.48],.68,.37,0,138),
 mat('gold','Gold · coil relief',[.92,.56,.15],.81,.27,0,187,'drawing'),
 mat('cover','Cassette cover',[.72,.67,.57],.055,.41,.18,100),
 mat('sand','Covered cassette',[.56,.49,.4],.25,.4,.1,91,'pose'),
 mat('shadow','Pocket seat',[.23,.235,.215],.06,.46,.05,78,'pose')];
const field=(id,label,caption,span,roll,tilt,na,index)=>({id,label,caption,span,roll,axis:0,optTilt:tilt,semTilt:tilt,na,center:[0,0],index});
export function ci1032(bend=1){
 const {sites,carrier,pads,ringAngles}=active(bend);
 const {parts,returns}=body(ringAngles);
 const terminals=sites.map(s=>({id:s.terminal,instance:s.instance,part:s.id,site:s.id,center:s.center,role:'dual',channel:null,wetIndices:s.wetIndices,wetAreaUm2:s.wetAreaUm2})).concat(returns);
 const all=[carrier,...pads,...parts];
 const bounds=seq(3,i=>[Infinity,-Infinity]);
 for(const p of all)p.shape.xyz.forEach((x,j)=>{let b=bounds[j%3];b[0]=Math.min(b[0],x);b[1]=Math.max(b[1],x)});
 const [width,length,thickness]=bounds.map(([x,y])=>y-x);
 return {id:P.device,format:'bts.atlas/1',title:'CI1032 · Slim Modiolar',revision:P.version+(bend?' · curl':' · straight'),bend,units:'um',
   scope:'Sheath removed · 22 contacts and two returns · illustrative lead pose',axes:['+X inward at E01','+Y apical at E01','+Z skin side'],origin:'E01 neutral axis',pose:{rotation:[0,0,0],translation:[0,0,0]},
   limits:[30,360000],lod:{detailBelowUm:4200,coarseBelowPx:.5},materials,parts:all,openings:[],dimensions:{width,length,thickness},bounds,sites,terminals,
   exportTransmission:true,detailPart:'carrier',detailSet:['carrier',...sites.map(s=>s.id)],initial:20,provenance,parameters:{...P,coilMm:coil,exitMm:exit},
   circuit:{kind:'stimulation',maxChannels:50,conditions:'Ideal biphasic bench drive. The passive medium excludes interface, wire and electronics impedances.',references:[],returns:['MP1','MP2'],routing:null,impedanceOhm:null},
   fields:[field('pair','Apical pair','21 / 22',1410,68,8,.16,20),field('taper','Taper','E16–22',5170,72,18,.15,18),
    field('basal','Basal pair','01 / 02',1490,68,8,.16,0),field('site','Contact','Pt–Ir',830,59,12,.19),
    field('seam','Seam','edge',330,39,23,.27),field('edge','Profile','oblique',785,74,71,.17),
    field('tip','Curl','22 sites',6730,4,17,.15),field('full','Implant','full',96000,85,0,.15)]};
}
// Rigid inspection frame, with its origin at an actual exposed face. The
// complete specimen retains world coordinates. No change in curvature or scale.
const windows=new WeakMap();
export function ciWindow(s,f,i){
 if(f==='full'||f==='tip')return s;
 if(!windows.has(s))windows.set(s,new Map());
 const cache=windows.get(s),key=f+'-'+i;
 if(cache.has(key))return cache.get(key);
 const site=s.sites[i],pair=f==='pair'||f==='basal',other=s.sites[i===21?20:i+1];
 const a=pair?(site.theta+other.theta)/2:site.theta,sign=Math.sin(a)>=0?1:-1;
 const rot=[-90*sign,-Math.asin(Math.cos(a))*180/Math.PI,90*sign];
 let target=pair?site.center.map((q,j)=>(q+other.center[j])/2):site.center;
 if(f==='seam'){
   const g=s.parts[i+1].shape;
   const k=g.indices[site.wetIndices[1]-1];
   target=g.xyz.slice(3*k,3*k+3);
 }
 const translation=applyMatrix(rotation(rot),target).map(x=>-x);
 const n=f==='taper'?4:3,low=Math.max(0,i-n),high=Math.min(21,i+n);
 const c=s.parts[0],ranges=c.windows;
 const shape={...c.shape,indices:c.shape.indices.slice(ranges[low][0],high===21?c.shape.indices.length-3*c.endCount:ranges[high][1])};
 const ids=new Map(),xyz=[];
 shape.indices=shape.indices.map(k=>{
   if(!ids.has(k)){ids.set(k,xyz.length/3);xyz.push(...shape.xyz.slice(3*k,3*k+3))}
   return ids.get(k);
 });
 shape.xyz=xyz;
 const parts=[{...c,shape},...s.parts.slice(1+low,2+high)];
 if(low===0)parts.push(...s.parts.filter(p=>p.id==='jacket-4'||p.id==='depth-1'));
 const view={...s,pose:{translation,rotation:rot},parts,visibleIndices:[low,high]};
 if(cache.size>5)cache.clear();
 cache.set(key,view);return view;
}
export function ciPreset(s,f,i,aspect,eye){
 const a=Math.max(.25,aspect),pair=['pair','basal'].includes(f.id);
 let span=f.span,roll=f.roll,cx=0,cy=f.id==='pair'?72:0;
 if(f.id==='full'){cx=-17700;cy=9730;roll=a<1?180:90;span=94800*Math.max(a<1?.54:1,a<1?a:.545*a)}
 else if(f.id==='tip'){cx=2360;cy=850;span*=Math.max(1,.88*a)}
 else if(eye)span*=Math.max(1,a)*1.08;
 else if(pair||f.id==='taper'){roll=a<.88?28:f.roll;span*=Math.max(1,.55*a)}
 else span*=Math.max(1,.85*a);
 return {cx,cy,span,roll,axis:0,tilt:f.optTilt,na:f.na,focus:0,eye,gain:1,detector:1,site:i,field:f.id};
}
