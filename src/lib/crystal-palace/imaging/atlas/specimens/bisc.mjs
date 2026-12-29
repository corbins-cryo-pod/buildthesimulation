import {B,dimensions,address,route,modes,interfaceAt1k} from './bisc-core.mjs';
const src='https://sld.cs.columbia.edu/pubs/jung_nature25.pdf#page=';
const evidence=[
 ['grid',2,'Reported','Fig. 1d–e and form factor · 12 mm silicon die, 256 × 256 TiN squares, 14 µm side. X 26.5 µm, Y 29 µm.'],
 ['stack',14,'Process values','Methods · 240 + 360 nm TiN on Ta, 2.5 µm PI2610, 10 µm parylene C. Wafer route with 20 µm rear overhang.'],
 ['split',2,'Assumption','48 µm flat display section including 23 µm silicon. Passivated thickness is below 50 µm. Nominal layer values do not close exactly.'],
 ['face',3,'Image estimate','Fig. 1d–e · field registration and perimeter bands from the image. Square inset relief, lip slope, finishes and regional colors are illustrative.'],
 ['electrical',12,'Reported','Methods · one 2 × 2 quartet per amplifier. A 16 × 16 bank reads one or four sites per pixel. Stream order here is logical.'],
 ['noise',18,'Bench','Extended Data Fig. 1 · 205 kΩ at 1 kHz. IRN over 10 Hz–4 kHz. Electrode-only noise, effective area and unrounded phase are unresolved.']
].map(([id,page,status,note])=>({id,source:src+page,status,note,uncertainty:null}));
const mat=(id,name,rgb,metal,roughness,transmission,se,evidence='face')=>({id,name,
 optical:{rgb,metal,roughness,transmission,profile:'plain'},sem:{yield:se},mechanics:{youngPa:null},electrical:{conductivitySm:null},evidence});
const materials=[
 mat('Si','Crystalline silicon',[.21,.25,.32],.28,.27,0,79,'stack'),
 mat('BE','CMOS back end',[.57,.51,.43],.57,.31,0,127,'split'),
 mat('C','Parylene C',[.66,.61,.49],.04,.24,.52,100,'stack'),
 mat('TiN','Titanium nitride',[.78,.71,.54],.67,.39,0,157,'stack'),
 mat('PI','Polyimide over field',[.37,.245,.245],.09,.31,.10,116),
 mat('pass','Polyimide over margin',[.84,.80,.68],.06,.27,.17,116),
 mat('lane','Polyimide over perimeter metal',[.51,.355,.196],.50,.34,.06,116),
 mat('rf','Polyimide over radio',[.82,.486,.398],.19,.3,.07,116),
 mat('logic','Polyimide over logic',[.31,.265,.285],.16,.39,.1,116),
 mat('ref','Reference region · unresolved stack',[.395,.24,.27],.2,.48,0,124),
 mat('rail','Polyimide over interconnect',[.63,.49,.44],.27,.32,.12,116)
];
function rect(x,y,z,u=0,v=0){return [[-x,-y],[x,-y],[x,y],[-x,y]].map(([a,b])=>[a+u,b+v,z])}
function oct(a,c,z){return [[-a+c,-a],[a-c,-a],[a,-a+c],[a,a-c],[a-c,a],[-a+c,a],[-a,a-c],[-a,-a+c]].map(q=>[...q,z])}
function builder(){
 const xyz=[],indices=[];
 function quad(a,b,c,d){
  const pts=[a,b,c,d].filter((v,i,q)=>v.some((x,j)=>x!==q[(i+1)%4][j]));
  const k=xyz.length/3;
  if(pts.length>=3){xyz.push(...pts.flat());indices.push(k,k+1,k+2);if(pts.length===4)indices.push(k,k+2,k+3)}
 }
 function join(a,b,rev=false){
  for(let i=0;i<a.length;i++){const j=(i+1)%a.length;
   if(rev)quad(a[j],a[i],b[i],b[j]);else quad(a[i],a[j],b[j],b[i]);
  }
 }
 return {quad,join,shape:{type:'mesh',xyz,indices}};
}
// Geometry is a closed solid. Only its upward surface participates in sensing.
// The little dark square in Fig 1e is represented as a shallow TiN indentation.
// Its depth and phase within the 2 × 2 repeat are assumptions.
function contact(d,k){
 const {quad,join,shape}=builder(),a=d.size/2,x=(k%2?1:-1)*d.offset,y=(k<2?1:-1)*d.offset;
 const base=rect(a,a,-d.tin),face=rect(a,a,0),edge=rect(d.inset/2,d.inset/2,0,x,y),
 floor=rect(d.insetFloor/2,d.insetFloor/2,-d.insetDepth,x,y);
 join(face,edge);join(edge,floor);quad(...floor);
 shape.topEnd=shape.indices.length;join(base,face);shape.wallEnd=shape.indices.length;quad(...base.reverse());
 return shape;
}
function eased(a,z,r){
 return rect(a-r,a-r,z).flatMap(([x,y],k)=>Array.from({length:5},(_,i)=>{
  const theta=Math.PI*(1+k/2+i/8);
  return [x+r*Math.cos(theta),y+r*Math.sin(theta),z];
 }));
}
function surround(d,coarse=false){
 const {join,shape}=builder(),a=d.size/2,b=d.columnPitch/2,c=d.rowPitch/2,t=d.top,z=-d.tin;
 const outer=rect(b,c,t),bottom=rect(b,c,z),hole=rect(a,a,z),seat=rect(a,a,0);
 if(coarse)join(outer,rect(a,a,t));
 else{
  const crest=eased(a+d.bevel+d.lip,t,d.corner),neck=eased(a+d.bevel,t-.16,d.corner-.25);
  const edge=eased(a+.10,.24,.32);
  join(outer.flatMap(v=>Array(5).fill(v)),crest);join(crest,neck);join(neck,edge);join(edge,eased(a,0,0));
  join(hole,seat,true);join(bottom,outer);join(bottom,hole,true);
 }
 return shape;
}
function perimeter(a,b,z,t){
 const {join,shape}=builder();
 const cut=r=>Math.min(195,(6000-r)*.78,(r-5190)*.9);
 const o=h=>oct(a,cut(a),h),i=h=>oct(b,cut(b),h);
 join(o(t),i(t));join(o(z),o(t));join(i(z),i(t),true);join(o(z),i(z),true);return shape;
}
function prism(w,h,depth){return {type:'prism',height:depth,xy:rect(w/2,h/2,0).map(a=>a.slice(0,2))}}
function part(id,name,registry,material,shape,at=[0,0,0]){
 return {id,name,registry,faces:{all:material},layers:[material],shape,instances:[{id,at}],exposed:[]};
}
// Tile the die with non-overlapping, flush material regions. They describe
// appearance through the encapsulant. No functional wiring inferred.
function plate(d){
 const z=-d.tin,t=d.top,W=d.width,H=d.length,p=[];
 const block=(id,name,key,m,w,h,base,thick)=>part(id,name,key,m,prism(w,h,thick),[0,0,base]);
 const supports=[block('back','Parylene C','back','C',d.coatedWidth,d.coatedWidth,t-d.thickness,d.back),
  block('die','Silicon','die','Si',W,H,t-d.thickness+d.back,d.silicon),
  block('metal','Integrated back end','metal','BE',W,H,z-d.backend,d.backend)];
 const detailBase=supports.map(o=>({...o,shape:prism(d.columnPitch,d.rowPitch,o.shape.height)}));
 const l=d.x-d.columnPitch*128,r=d.x+d.columnPitch*128,b=d.y-d.rowPitch*128,u=d.y+d.rowPitch*128;
 const add=(id,key,m,x0,x1,y0,y1)=>p.push(part(id,id,key,m,prism(x1-x0,y1-y0,d.pi),[(x0+x1)/2,(y0+y1)/2,z]));
 const W1=5190;
 // Square end loops with collinear edge splits avoid any corner seams.
 const radii=[6000,5965,5875,5805,5715,5645,5555,5485,5395,5325,5235,5190];
 for(let k=0;k<radii.length-1;k++){
  const a=radii[k],bb=radii[k+1];
  p.push(part('edge-'+k,'Perimeter band '+k,k%2?'power':'surface',k%2?'lane':'pass',perimeter(a,bb,z,t)));
 }
 const L=-W1,R=W1;
 add('west','surface','pass',L,l,L,R);add('north','surface','rail',l,r,u,R);
 add('south','surface','pass',l,r,L,-4990);
 add('reference','reference','ref',l,r,-4990,-4330);
 add('bus-top','controller','rail',l,r,b-290,b);
 add('bus-bottom','controller','rail',l,r,-4330,-4080);
 for(let i=0;i<3;i++){
  const y=-4080+i*335;
  add('afe-'+i,'controller','logic',l,325,y,y+282);
  add('afe-gap-'+i,'controller','rail',l,325,y+282,y+335);
 }
 add('bus-end','controller','logic',l,325,-3075,b-290);
 add('afe-terminal','controller','pass',325,1350,-4080,b-290);
 add('afe-tail','controller','logic',1350,r,-4080,b-290);
 add('column','controller','rail',r,2120,L,R);
 add('digital','controller','logic',2120,2730,L,R);
 add('power-pad','power','lane',4220,R,L,-2390);
 add('power-base','power','logic',2730,4220,L,-4090);
 for(let j=0;j<6;j++){
  const y=-4090+280*j;
  add('supply-'+j,'power','lane',2730,4220,y,y+182);
  add('supply-gap-'+j,'power','logic',2730,4220,y+182,y+280);
 }
 add('supply-end','power','rail',2730,4220,-2410,-2390);
 add('radio-south','telemetry','pass',2730,R,-2390,-2280);
 add('radio-north','telemetry','pass',2730,R,4770,R);
 // Planar slot visible in Fig 1d. Silhouette recovered only to image resolution.
 const boxes=[[3950,4410,2520,3530],[4410,4560,2950,3090],[4560,4830,-1300,3800],[3090,3950,2950,3090]];
 const cuts=(i,a,b)=>[...new Set([a,b,...boxes.flatMap(v=>v.slice(i,i+2))])].sort((a,b)=>a-b);
 const xs=cuts(0,2730,R),ys=cuts(2,-2280,4770);
 for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
   const X=xs[i-1],Y=ys[j-1],slot=boxes.some(([a,b,c,e])=>X>=a&&X<b&&Y>=c&&Y<e);
   add('rf-'+i+'-'+j,'telemetry',slot?'pass':'rf',X,xs[i],Y,ys[j]);
 }
 return {supports,detailBase,p};
}
export function bisc(visualOnly=false){
 const d=dimensions(),{supports,detailBase,p}=plate(d);
 const lip=part('lip','Patterned PI2610','surface','PI',surround(d));
 const sites=[],terminals=[],pads=[];
 lip.continuous=true;lip.instances=[];lip.batch=true;lip.coarseShape=surround(d,true);lip.pitch=d.columnPitch;
 for(let k=0;k<4;k++){
  const w=part('working-'+k,'TiN quadrant '+(k+1),'contacts','TiN',contact(d,k));
  w.exposed=['top'];w.instances=[];w.batch=true;w.pitch=d.columnPitch;
  w.coarseShape={type:'mesh',xyz:rect(d.size/2,d.size/2,0).flat(),indices:[0,1,2,0,2,3]};pads.push(w);
 }
 if(visualOnly==='raster'){
  // Worker-only arithmetic progression derived from the authoritative addresses.
  // No geometry, ID table or circuit is copied per view.
  for(const [k,part] of [lip,...pads].entries()){
   const factor=k?2:1,first=k?[0,1,256,257][k-1]:0;
   part.lattice={first,origin:address(first).center,nx:d.columns/factor,ny:d.rows/factor,
    dx:d.columnPitch*factor,dy:-d.rowPitch*factor,stride:factor,rowStride:d.columns*factor};
  }
 }else for(let i=0;i<d.rows*d.columns;i++){
  const {id,slot,terminal,center,amp}=address(i),pad=pads[slot];
  pad.instances.push({id,at:center,siteIndex:i});lip.instances.push({id:'P'+id.slice(1),at:center});
  if(visualOnly)continue;
  sites.push({id,index:i,part:pad.id,instance:id,terminal,center,face:'top',areaUm2:d.size**2,wetAreaUm2:null});
  terminals.push({id:terminal,instance:id,role:'dual',channel:null,amp,slot});
 }
 // The published reference strip lacks resolved individual mask coordinates.
 // Circuit endpoints tied to this region are logical, with no exposed site mask.
 terminals.push({id:'COL',instance:'reference',role:'reference',channel:null,logical:true},
   {id:'CE',instance:'die',role:'reference',channel:null,logical:true},
   {id:'RETURN',instance:'die',role:'return',channel:null,logical:true});
 const field=(id,label,caption,span,center,tilt,extra={})=>({id,label,caption,span,center,semTilt:tilt,optTilt:0,
   roll:0,axis:0,na:.74,fit:'square',...extra});
 const f=address(0).center.slice(0,2);
 return {format:'bts.atlas/1',id:d.id,revision:d.revision,title:'BISC · 256 × 256',
  scope:'Wafer-scale edge · flat reconstruction · 48 µm nominal, below 50 µm reported',
  units:'um',origin:'Center of silicon outline at TiN plateau',axes:['right','up','outward'],
  pose:{translation:[0,0,0],rotation:[0,0,0]},dimensions:d,limits:[2,54000],initial:d.initial,
  parts:[...supports,...p,lip,...pads],materials,sites,terminals,
  overview:part('averaged','Unresolved field','surface','PI',prism(d.columnPitch*d.columns,d.rowPitch*d.rows,d.pi),[d.x,d.y,-d.tin]),
  detailPart:'working-0',
  detailContext:{surround:'lip',base:detailBase},openings:[],
  patternedOpenings:{part:'lip',floor:pads.map(a=>a.id),shape:'stepped square',through:false},
  lod:{detailBelowUm:480,coarseBelowPx:9},provenance:evidence,
  circuit:{kind:'bidirectional',maxChannels:1024,references:['CE','COL'],returns:['RETURN'],impedanceOhm:d.impedanceOhm,
   eisHz:d.eisHz,phaseDeg:interfaceAt1k().phaseDeg,modes,bandHz:[10,4000],
   conditions:'In vitro recording. CE ground or column reference. Example dense central banks in logical order. Return position and exact wiring unknown.',
   routing:visualOnly?null:[256,1024].map(mode=>route({mode}).map(a=>[sites[a.index].terminal,a.channel]))},
  fields:[field('array','Tile','26.5 × 29 µm',105,[d.x,d.y],0,{follow:'site',fit:'grain'}),
   field('full','Full die','12 mm',13400,[0,0],0),field('edge','Chip edge','20 µm skirt',204,[-6000,0],46,{axis:0,roll:0}),
   field('corner','Corner','E00001',166,f,15),field('contact','Contact','14 µm',23,[0,0],26,{follow:'site'}),
   field('lip','PI lip','2.5 µm film',6.8,[0,0],41,{follow:'site',axis:90,shift:7.4})]
 };
}
