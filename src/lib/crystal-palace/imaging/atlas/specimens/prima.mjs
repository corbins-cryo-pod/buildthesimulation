import {createPrimaGeometry} from '../../../../prima/geometry.mjs';
import {format} from '../schema.mjs';

// Plan view of the clinical chip. Endpoint indices on half-pitch rows, +Y up.
// Derived from Palanker 2020 Fig 1. The extra electrode band follows the outside
// contour of the union only. There is no duplicated strip under a junction.
const intervals=[[8,30],[5,33],[2,34],[1,35],[2,36],[1,37],[0,36],[1,37],[0,36],[1,37],[0,36],[1,37],[0,36],[1,35],[0,36],[1,35],[0,34],[1,33],[2,32],[3,31],[4,30],[7,27]];
const support=[1000,1034.1,1069.5,1098.7,1124,1145.2,1163,1173.4,1180.7,1182.8,1180.7,1173.8,1162.8,1144.6,1123.8,1098.9,1070,1035.7,1000,1035.1,1068.9,1097.2,1123.2,1145.7,1162.2,1174.8,1181.5,1182.8,1182.3,1175.6,1164.6,1149.2,1127.4,1102.1,1073.3,1040.6,1000,1040.1,1072.2,1102.1,1126.3,1146.9,1163,1175.6,1182.3,1182.8,1181.5,1173.8,1160.4,1143.4,1123.2,1098.9,1067.8,1034.5,1000,1003.9,1007.8,1008.9,1006.9,1030.4,1052.9,1070.5,1085.5,1095,1100.9,1102.2,1098.5,1091.2,1079.9,1066.6,1048.7,1025];
const PI=Math.PI,rt=Math.sqrt(3),pitch=100,rad=14,width=15,relief=.4,version='prima-planar-2.0.0';
const loop=(a,f)=>a.forEach((p,i)=>f(p,a[(i+1)%a.length],i));
const key=([x,y])=>Math.round(1e5*x)+','+Math.round(1e5*y);
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const cross=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
function area(a){let s=0;loop(a,([x,y],[u,v])=>s+=x*v-y*u);return s*.5}
function outline(){
 let a=[[-1200,-1200],[1200,-1200],[1200,1200],[-1200,1200]];
 support.forEach((h,k)=>{
  const t=k*PI/36,d=([x,y])=>x*Math.cos(t)+y*Math.sin(t)-h,b=[];
  loop(a,(p,q)=>{
   const u=d(p),v=d(q);
   if(u<=0)b.push(p);
   if((u>0)!==(v>0))b.push(p.map((x,i)=>x+(q[i]-x)*u/(u-v)));
  });a=b;
 });
 // Chaikin subdivision removes measurement stair steps at the edge.
 for(let n=0;n<2;n++){
  const b=[];loop(a,(p,q)=>{for(const t of [.25,.75])b.push(p.map((x,i)=>x*(1-t)+q[i]*t))});a=b;
 }
 return a;
}
function hex(x,y,h){
 return Array.from({length:6},(_,k)=>[x+2*h/rt*Math.cos(k*PI/3),y+2*h/rt*Math.sin(k*PI/3)]);
}
function centers(){
 const v1=createPrimaGeometry().pixels;
 const match=new Map(v1.map(p=>[key([-p.yUm,p.xUm]),p.index]));
 // Keep 371 exact coordinates after +90 degrees. Seven retired v1 positions
 // get an explicit ID migration, never an assertion of hardware addressing.
 const moved={12:285,26:266,27:304,43:228,44:322,338:339,353:367};
 const pixels=[];
 intervals.forEach(([j0,j1],i)=>{
  for(let j=j0;j<=j1;j+=2){
   const xUm=(i-10.5)*pitch*rt/2,yUm=(18.5-j)*pitch/2;
   const index=match.get(key([xUm,yUm]))??(moved[pixels.length]-1);
   const {id,xUm:oldX,yUm:oldY}=v1[index];
   pixels.push({index,id,xUm,yUm,i,j,oldX,oldY,relocated:!!moved[pixels.length],activeRadiusUm:rad,
    vertices:hex(xUm,yUm,pitch/2).map(([xUm,yUm])=>({xUm,yUm}))});
  }
 });
 return pixels.sort((a,b)=>a.index-b.index);
}
// Closed thin film. Weld cap vertices while preserving cap/wall discontinuities.
function film(height){
 const xyz=[],indices=[],memo=new Map();
 function point(p,z){
  const id=key(p)+'@'+z;
  if(!memo.has(id)){memo.set(id,xyz.length/3);xyz.push(...p,z)}
  return memo.get(id);
 }
 function cap(a,b,c){
  if(cross(a,b,c)<1e-9)throw Error('Inverted cap');
  indices.push(point(a,height),point(b,height),point(c,height),point(a,0),point(c,0),point(b,0));
 }
 function wall(a,b){
  const k=xyz.length/3;
  xyz.push(...a,0,...b,0,...b,height,...a,height);indices.push(k,k+1,k+2,k,k+2,k+3);
 }
 function band(outer,inner,exterior){
  loop(outer,(p,q,i)=>{
   const a=inner[i],b=inner[(i+1)%inner.length];
   cap(p,q,b);cap(p,b,a);if(exterior)wall(p,q);else wall(b,a);
  });
 }
 return {shape:{type:'mesh',xyz,indices},cap,wall,band};
}
function network(pixels){
 const f=film(relief),edges=new Map(),bound=new Map();
 let innerArea=0,perimeter=0;
 for(const p of pixels){
  const h=p.vertices.map(q=>[q.xUm,q.yUm]),ring=hex(p.xUm,p.yUm,(pitch-width)/2);
  f.band(h,ring,false);innerArea+=area(ring);
  loop(ring,(a,b)=>perimeter+=length(a,b));
  loop(h,(a,b,k)=>{
   const id=[key(a),key(b)].sort().join('|');
   if(!edges.has(id))edges.set(id,{id:'R'+String(edges.size+1).padStart(4,'0'),a,b,pixelIds:[],normal:[Math.cos((k+.5)*PI/3),Math.sin((k+.5)*PI/3)]});
   edges.get(id).pixelIds.push(p.id);
  });
 }
 for(const e of edges.values())if(e.pixelIds.length===1)bound.set(key(e.a),e);
 const e0=bound.values().next().value,cycle=[];
 let e=e0;
 do{cycle.push(e);e=bound.get(key(e.b));}while(e!==e0&&cycle.length<=bound.size);
 if(cycle.length!==bound.size)throw Error('Broken return boundary');
 const outer=cycle.map((q,i)=>{
  const n=cycle[(i+cycle.length-1)%cycle.length].normal,m=q.normal;
  return q.a.map((x,k)=>x+(n[k]+m[k])*width/3);
 });
 f.band(outer,cycle.map(t=>t.a),true);
 loop(outer,(a,b)=>perimeter+=length(a,b));
 return {shape:f.shape,outer,area:area(outer)-innerArea,perimeter,edges:[...edges.values()]};
}
// A symmetric, equal-area reconstruction. The two small tabs and the
// isolation seam represent masked area, not a claim about buried wiring.
function windowPath(a){
 const q=rad+2,slot=2.5;
 const arc=Array.from({length:25},(_,k)=>Math.acos(slot/q)*(1-k/12))
   .map(t=>[q*Math.cos(t),q*Math.sin(t)]);
 return [[slot,-a],[a/rt,-a],[2*a/rt,0],[a/rt,a],[slot,a],
  [slot,30],[10,30],[10,24],[slot,24],...arc.slice(0,11),[23,arc[10][1]],[23,arc[14][1]],...arc.slice(14),
  [slot,-24],[10,-24],[10,-30],[slot,-30]];
}
function windowShape(path,height=.16){
 const f=film(height),pts=path.slice();
 loop(pts,f.wall);
 while(pts.length>2){
  const n=pts.length;
  const i=pts.findIndex((b,j)=>{
   const a=pts[(j+n-1)%n],c=pts[(j+1)%n];
   return cross(a,b,c)>1e-7&&!pts.some(p=>p!==a&&p!==b&&p!==c&&
    cross(a,b,p)>=-1e-8&&cross(b,c,p)>=-1e-8&&cross(c,a,p)>=-1e-8);
  });
  if(i<0)throw Error('Window outline');
  f.cap(pts[(i+n-1)%n],pts[i],pts[(i+1)%n]);pts.splice(i,1);
 }
 return f.shape;
}
const refs=[
 ['clinical','Reported · Palanker 2020','https://web.stanford.edu/~palanker/publications/PRIMA_2020_pub.pdf#page=3','Pages 2–3 and Fig. 1. Planar die, 378 cells, two series diodes. The outline and row mask follow the plan photograph.'],
 ['pitch','Reported · Jensen 2026','https://doi.org/10.1088/1741-2552/ae6d77','Fig. 1a–c and §2. The 100 µm spacing is the nearest-neighbor pitch. SIROF covers the two electrode types. Pillars excluded.'],
 ['fit','Estimated · Fig. 1','https://web.stanford.edu/~palanker/publications/PRIMA_2020_pub.pdf#page=3','The 50 µm schematic bar suggests a 28 µm disk and a 15 µm shared band. Optical dark borders appear wider. No fab tolerances.'],
 ['windows','Transferred · pixel area','https://pmc.ncbi.nlm.nih.gov/articles/PMC9527086/','100 µm PRIMA comparison, 4,075 µm² total light-sensitive area. Split and mask shapes reconstructed.'],
 ['circuit','Bench assumptions','https://web.stanford.edu/~palanker/publications/Monopolar_simulator_2022.pdf','Chen et al. circuit model. 720 kΩ shunt and 6 mF/cm² SIROF model transferred to this bench.'],
 ['finish','Illustrative · geometry and finish','https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0230713','Fig. 2 is a separate preclinical image. Colors, optical constants, film heights, edges and interconnect footprints are estimates. No measured SEM texture.']
].map(([id,status,source,note])=>({id,status,source,note,uncertainty:null}));
function material(id,name,rgb,roughness,metal,transmission,yieldLevel,evidence){
 return {id,name,optical:{rgb,roughness,metal,transmission,profile:'plain'},sem:{yield:yieldLevel},
  mechanics:{youngPa:id==='si'?130e9:null},electrical:{conductivitySm:null},evidence};
}
export function prima(){
 const pixels=centers(),die=outline(),net=network(pixels),parts=[];
 let lo=35,hi=42;
 for(let n=0;n<42;n++){const mid=(lo+hi)/2;if(area(windowPath(mid))<4075/2)lo=mid;else hi=mid}
 const path=windowPath(hi),photo=area(path),disk=PI*rad**2;
 const materials=[
  material('si','Crystalline silicon',[.23,.27,.32],.31,.35,0,85,'clinical'),
  material('guard','Passivation • estimated',[.54,.65,.61],.34,.24,.08,124,'finish'),
  material('window','Optical window • effective stack',[.48,.83,.67],.21,.33,.05,86,'finish'),
  material('land','Masked link • illustrative',[.78,.69,.48],.34,.55,0,151,'finish'),
  material('sirof','SIROF • active and return',[.19,.215,.225],.49,.44,0,184,'pitch')
 ];
 const single=(id,z)=>[{id,at:[0,0,z]}];
 const repeated=(suffix,z,turn=0,dx=0,dy=0)=>pixels.map(p=>({id:p.id+'-'+suffix,at:[p.xUm+dx,p.yUm+dy,z],rotation:[0,0,turn],pixel:p.id}));
 function part(id,name,shape,mat,instances,mask=[]){
  parts.push({id,name,shape,faces:{all:mat},layers:[mat],instances,exposed:mask});
 }
 part('die','Cut silicon',{type:'prism',xy:die,height:29.3},'si',single('SI',-30));
 part('guard','Insulating field',{type:'prism',xy:die,height:.3},'guard',single('INS',-.7));
 part('windows','Diode windows',windowShape(path),'window',[...repeated('D1',-relief),...repeated('D2',-relief,180)]);
 // Plan-view tabs are insulated landmarks. There is no terminal on these faces.
 for(const [id,x,y,w,h] of [['west',-18.7,0,7,5],['south',0,-27,18,4],['north',5.2,27,7.2,4]]){
  part(id,'Buried link footprint '+id,{type:'prism',xy:[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],height:.095},
   'land',repeated(id,-relief,0,x,y));
 }
 part('mesh','Continuous return',net.shape,'sirof',single('GRID',-relief),['top','wall']);
 part('disk','Active disk',{type:'cylinder',radius:rad,height:relief},'sirof',repeated('A',-relief),['top','wall']);
 const sites=pixels.map(p=>({id:p.id,index:p.index,part:'disk',instance:p.id+'-A',face:'top',terminal:'A-'+p.id,center:[p.xUm,p.yUm,0],
  areaUm2:disk,wetAreaUm2:disk+2*PI*rad*relief,effectiveAreaUm2:null}));
 const terminals=sites.map(q=>({id:q.terminal,instance:q.instance,role:'drive',face:'top',channel:null,site:q.id,areaUm2:disk,wetAreaUm2:q.wetAreaUm2,effectiveAreaUm2:null}));
 terminals.push({id:'RET',role:'return',channel:null,part:'mesh',instance:'GRID',face:'top',areaUm2:net.area,wetAreaUm2:net.area+relief*net.perimeter,effectiveAreaUm2:null});
 const field=(id,label,caption,center,span,na,tilt=0,other={})=>({id,label,caption,center,span,na,roll:0,axis:0,optTilt:tilt,semTilt:tilt,...other});
 const index=179,p=pixels[index],dieArea=area(die);
 return {id:'BTSD-STUP-0004',revision:version,format,title:'PRIMA · planar',units:'um',axes:['right','up','toward retina'],origin:'Die box center at SIROF top',
  pose:{translation:[0,0,0],rotation:[0,0,0]},dimensions:{width:2000,length:2000,thickness:30},limits:[5,5500],lod:{detailBelowUm:200,coarseBelowPx:2},
  scope:'Clinical planar reconstruction · 378 photovoltaic pixels · estimated thin films',
  parts,materials,openings:[],sites,terminals,detailPart:'disk',initial:index,provenance:refs,
  geometry:{version,pixels,meshEdges:net.edges,count:378,pitchUm:pitch,activeRadiusUm:rad,returnWidthUm:width,hexRadiusUm:pitch/rt,
    activeAreaUm2:disk,returnAreaUm2:net.area,photosensitiveAreaPerDiodeUm2:photo,pixelAreaUm2:pitch*pitch*rt/2,dieAreaUm2:dieArea,
    extentUm:2000,thicknessUm:30,returnPerimeterUm:net.perimeter,reliefUm:relief,windowApothemUm:hi,windowOutline:path,edgeLoop:net.outer,
    fractions:{active:378*disk/dieArea,return:net.area/dieArea,photo:756*photo/dieArea,inactive:1-(378*disk+net.area+756*photo)/dieArea}},
  circuit:{kind:'photovoltaic',maxChannels:0,references:[],returns:['RET'],impedanceOhm:null,routing:null,
   conditions:'Independent optical drive. 378 active surfaces share one floating mesh. No wired channels. Impedance spectra unknown.',
   diodesInSeries:2,shuntOhm:720000,capacitanceFm2:60,mediumSm:.152,temperatureK:310,responsivityAW:.5,diodeIdeality:1.5,diodeSaturationNa:.001},
  fields:[
   field('full','Die','Plan view',[0,0],2240,.22,0,{fit:'square'}),
   field('corner','Corner','Cut edge',[711,-698],687,.32,0,{fit:'square'}),
   field('cluster','Seven','Local mesh',[p.xUm,p.yUm],341,.42,0,{fit:'square',follow:'site'}),
   field('disk','Disk','Active face',[p.xUm,p.yUm],65,.74,0,{fit:'square',follow:'site'}),
   field('junction','Junction','Three cells',[p.xUm+pitch/rt,p.yUm],86,.64,0,{fit:'square'}),
   field('wall','Sidewall','Silicon edge',[-978,110],149,.31,64,{roll:17,focus:-5})
  ]};
}

// The support is cut along the far edge of the retained cells' return. Cropped
// side faces are illustrative. Flux is never derived from this export.
export function cropPrima(s,chosen){
 const [x,y]=s.sites[chosen].center;
 const members=s.geometry.pixels.filter(p=>Math.hypot(p.xUm-x,p.yUm-y)<pitch+.001);
 const ids=new Set(members.map(p=>p.id)),net=network(members);
 const parts=s.parts.map(p=>{
  if(p.id==='mesh')return {...p,shape:net.shape};
  if(p.id==='die'||p.id==='guard')return {...p,shape:windowShape(net.outer,p.shape.height)};
  return {...p,instances:p.instances.filter(o=>ids.has(o.pixel))};
 });
 return {parts,center:[x,y,0],note:'Local support cut at the return contour. Artificial boundaries carry no terminals.'};
}
