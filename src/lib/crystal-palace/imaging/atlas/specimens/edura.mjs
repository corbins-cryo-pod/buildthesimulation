import {P,eis,section,evidence} from './edura-physics.mjs';
import {sweep,tube,crown,microfilm,paths,outline} from './edura-mesh.mjs';
const mat=(id,name,rgb,roughness,metal,transmission,yieldSE,evidence,youngPa=null,extra={})=>({
 id,name,optical:{rgb,roughness,metal,transmission,profile:'plain',...extra},
 sem:{yield:yieldSE},electrical:{conductivitySm:null},mechanics:{youngPa},evidence});
const materials=[
 mat('base','Sylgard 184',[.62,.74,.76],.24,.02,.83,89,'stack',P.youngPa),
 mat('cover','PDMS passivation',[.71,.8,.79],.2,.015,.81,89,'stack',P.youngPa),
 mat('Cr','Cr adhesion',[.38,.37,.34],.58,.66,0,146,'stack'),
 mat('Au','Microcracked Au',[.98,.56,.135],.34,.73,0,177,'stack'),
 mat('Pt','Pt–silicone',[.224,.215,.201],.74,.23,0,132,'face',P.compositePa),
 mat('roof','Channel PDMS',[.53,.74,.8],.18,.01,.75,89,'lumen',P.youngPa),
 mat('inner','PDMS lumen boundary',[.14,.48,.63],.32,.02,.72,89,'lumen',P.youngPa,{boundary:true}),
 mat('PE','Polyethylene capillary',[.58,.79,.83],.32,.03,.56,88,'join'),
 mat('core','Stranded steel envelope',[.55,.53,.49],.31,.8,0,170,'join'),
 mat('jacket','Cooner insulation',[.36,.255,.18],.38,.02,.18,81,'join'),
 mat('joint','H27D joint',[.31,.29,.26],.52,.35,0,118,'join'),
 mat('seal','Silicone package',[.81,.75,.65],.29,.01,.78,93,'join')];
const flat=(x0,x1,y0,y1,height)=>({type:'prism',height,xy:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]});
const xy=(y)=>[y,-outline(y),outline(y)];
const cs=(idx)=>'E'+(idx+1);
const ts=(idx)=>'T'+(idx+1);
const lo=-P.length/2,hi=-P.pass,metal=hi-P.Cr-P.Au,top=18200;
const ys=Array.from({length:13},(_,i)=>lo+260*(1-Math.cos(i*Math.PI/24))).concat(12500,16400,top,18500);
// Fill the 40 nm nonmetallized regions with silicone. Every gap shares
// its boundary stations with the two adjacent Cr/Au strips.
function infill(paths,append){
 const bounds=[...new Set(ys.concat(paths.map(p=>p.stations[0][0])))].sort((a,b)=>a-b);
 function point(path,y,side){
  if(!path)return outline(y)*(side===2?-1:1);
  const q=path.stations,i=q.findIndex(v=>v[0]>=y);
  if(i<1)return q[Math.max(i,0)][side];
  const a=q[i-1],b=q[i];return a[side]+(b[side]-a[side])*(y-a[0])/(b[0]-a[0]);
 }
 let n=0;
 for(let i=1;i<bounds.length;i++){
  const a=bounds[i-1],b=bounds[i];
  const active=paths.filter(p=>p.stations[0][0]<=a&&b<=top);
  for(let j=0;j<=active.length;j++){
   const l=active[j-1],r=active[j];
   const knots=[a,b,...[l,r].flatMap(p=>p?p.stations.map(v=>v[0]).filter(y=>y>a&&y<b):[])];
   const rows=[...new Set(knots)].sort((a,b)=>a-b).map(y=>[y,point(l,y,2),point(r,y,1)]);
   if(rows.some(([y,x,z])=>z<=x))throw Error('Route crossing '+JSON.stringify(rows));
   append('bond-'+n++,'carrier','base',sweep(rows,P.Cr+P.Au),[0,0,metal]);
  }
 }
}
export function edura(){
 const parts=[],openings=[],sites=[],terminals=[],routes=paths();
 const make=(id,group,m,shape,at=[0,0,0],options={})=>{
  const part={id,name:id,group,layers:[m],faces:{all:m},exposed:[],shape,
   instances:[{at,id}],...options};parts.push(part);return part;
 };
 make('backing','carrier','base',sweep(ys.map(xy),P.base),[0,0,metal-P.base]);
 infill(routes,make);
 const gap=225,pass=(id,rows)=>make(id,'skin','cover',sweep(rows,P.pass),[0,0,hi]);
 let cursor=lo,j=0;
 for(const y of [-P.row,0,P.row]){
  const end=y-gap,band=routes.filter(r=>r.Y===y).sort((a,b)=>a.X-b.X);
  pass('cap-'+j++,[cursor,...ys.filter(v=>v>cursor&&v<end),end].map(xy));
  let left=-P.width/2;
  for(const {X,index} of band){
   const id='window-'+cs(index);
   make('web-'+cs(index),'skin','cover',flat(left,X-gap,y-gap,y+gap,P.pass),[0,0,hi]);
   make(id,'skin','cover',{type:'aperture',width:2*gap,length:2*gap,radius:P.diameter/2,height:P.pass},[X,y,hi]);
   openings.push({part:id,through:false,floor:'Au-'+cs(index)});
   left=X+gap;
  }
  make('web-end-'+j,'skin','cover',flat(left,P.width/2,y-gap,y+gap,P.pass),[0,0,hi]);
  cursor=y+gap;
 }
 pass('fan-cover',[cursor,12500,16400,16680].map(xy));
 // Passivation over the connector tab with openings only at the lands.
 let edge=-outline(16680);
 for(const {pad,index} of routes){
  make('land-web-'+index,'skin','cover',flat(edge,pad-265,16680,top,P.pass),[0,0,hi]);
  edge=pad+265;
 }
 make('land-end','skin','cover',flat(edge,outline(top),16680,top,P.pass),[0,0,hi]);
 pass('tab-end',[top,18500].map(xy));
 const bumps=[],film=[],face=crown();
 for(const {X,Y,index,pad,bus,stations,lengthUm} of routes){
  const id=cs(index),terminal=ts(index),instance='Pt-'+id;
  const row=y=>[y,bus-P.track/2,bus+P.track/2];
  make('Cr-'+id,'traces','Cr',sweep(stations,P.Cr),[0,0,metal]);
  make('Au-'+id,'traces','Au',sweep([...stations.filter(t=>t[0]<9996),row(9996)],P.Au),[0,0,hi-P.Au]);
  make('Au-tab-'+id,'traces','Au',sweep([row(10004),...stations.filter(t=>t[0]>10004)],P.Au),[0,0,hi-P.Au]);
  film.push({id:'fissure-'+id,at:[bus,10000,hi-P.Au]});
  bumps.push({id:instance,at:[X,Y,hi]});
  sites.push({id,index,instance,terminal,part:'composite',face:'top',activeMask:{firstIndex:0,count:face.exposedIndexCount},center:[X,Y,face.xyz[2]+hi],
   areaUm2:Math.PI*(P.diameter/2)**2,wetAreaUm2:null,effectiveAreaUm2:null});
  terminals.push({id:terminal,instance,role:'dual',channel:null,channelAssignment:'External mapping unknown',
   padUm:[pad,17100,hi],lengthUm,via:['Au-'+id,'fissure-'+id,'Au-tab-'+id,'joint-'+id,'wire-'+id]});
  const ax={instances:[{id:'wire-'+id,at:[pad,17100,165],rotation:[-90,0,0]}]};
  make('wire-'+id,'connector','core',{type:'cylinder',radius:70,height:4900},null,ax);
  make('ins-'+id,'connector','jacket',tube(70,P.wireOD/2,4010,160),null,
    {instances:[{id:'ins-'+id,at:[pad,17990,165],rotation:[-90,0,0]}]});
  // Conformal paste cradle. Sweep x along half a circle and extrude along -Y.
  const seat=[[-205,hi,76],...Array.from({length:81},(_,k)=>{
    const t=k*Math.PI/80;return [-70*Math.cos(t),hi,165-70*Math.sin(t)]}),[205,hi,76]];
  make('joint-'+id,'connector','joint',sweep(seat,880),null,
    {instances:[{id:'joint-'+id,at:[pad,17100,0],rotation:[0,-90,-90]}]});
 }
 make('composite','contacts','Pt',face,null,{instances:bumps,exposed:['top'],coarseShape:crown(false)});
 make('gold-grain','traces','Au',microfilm(),null,{instances:film,coarseShape:flat(-P.track/2,P.track/2,-4,4,P.Au)});
 const outlet=P.row+P.portOffset,w=P.lumen/2,lip=P.extra-P.gap,iy=P.inlet,b=iy+250;
 // Roof and side walls are distinct solids. The fluid region has no triangles.
 for(const sign of [-1,1]){
  const side=sign<0?'L':'R';
  make('wall-'+side,'fluid','roof',flat(sign<0?-285:w,sign<0?-w:285,outlet,b,P.gap));
 }
 make('ceiling','fluid','roof',flat(-285,285,outlet,iy-285,lip),[0,0,P.gap],
   {windowWidth:P.lumen,faces:{all:'roof',bottom:'inner'}});
 make('inlet-seat','fluid','roof',{type:'aperture',radius:45,width:570,length:570,height:lip},[0,iy,P.gap]);
 openings.push({part:'inlet-seat',through:true});
 make('stop','fluid','roof',flat(-w,w,iy+80,b,P.gap));
 make('barb-support','fluid','roof',flat(-285,285,b,iy+285,P.gap));
 make('PE-stub','fluid','PE',tube(P.capID/2,P.capOD/2,1720),[0,iy,P.extra]);
 make('silicone-collar','fluid','seal',tube(P.capOD/2,265,218),[0,iy,P.extra]);
 // Opposed package shells leave the lumen and the PE inlet unobstructed.
 for(const [tag,l,r] of [['L',-4600,-335],['R',335,4600]]){
  const half=(r-l)/2,x=(l+r)/2;
  make('lid-'+tag,'connector','seal',sweep([[16300,-half+200,half-200],[16500,-half,half],[18200,-half,half],[18400,-half+200,half-200]],380),[x,0,510]);
  for(const [k,X] of [l+48,r-48].entries())
    make('shell-'+tag+k,'connector','seal',flat(-45,45,16500,18200,510),[X,0,0]);
  make('shell-nose-'+tag,'connector','seal',flat(l+210,r-210,16300,16498,510));
 }
 const field=(id,label,caption,center,span,na,tilt,focus,opt={})=>({id,label,caption,center,span,na,semTilt:tilt,optTilt:tilt,axis:0,roll:0,focus,...opt});
 return {hasWindow:true,format:'bts.atlas/1',id:'BTSD-ACAD-0007',title:'e-dura · 2015',revision:'Minev-spinal.1.0',
 scope:'Spinal 3–1–3 · relaxed exports · cropped connector',initial:4,axes:['transverse','toward caudal connector','outward from contact face'],
 origin:'Center of E5 at the encapsulant plane',units:'um',pose:{translation:[0,0,0],rotation:[0,0,0]},
 dimensions:{width:P.width,length:P.length,thickness:P.base+P.pass,localThickness:P.base+P.pass+P.extra,diameter:P.diameter},
 limits:[2,66000],parts,sites,terminals,materials,openings,provenance:evidence(),detailPart:'composite',
 lod:{detailBelowUm:60,coarseBelowPx:12},parameters:P,routes,fluid:{id:'F1',terminal:null,outletUm:[0,outlet,P.gap/2],inletUm:[0,iy,80],
 crossSectionUm:[P.lumen,P.gap],conductivitySm:null,fill:'Open geometry. Blue-tinted inner PDMS indicates an interface in light.'},
 circuit:{kind:'bidirectional',maxChannels:7,impedanceOhm:5200,frequencyHz:1000,sdOhm:800,n:28,prototypeSpectrum:eis,
 conditions:'Room-temperature PBS pH 7.4, 7 mV at open circuit, SCE reference, Pt counter. Group mean at 1 kHz. Independent connections, pinout unknown.',
 references:[],returns:[],routing:null},
 fields:[
 field('contact','Contact','Pt / PDMS',[0,0],476,.37,0,18,{follow:'site',fit:'square',roll:-16}),
 field('full','Strip','3–1–3',[0,4750],38500,.15,0,0,{fit:'long',roll:-90}),
 field('group','Triad','Caudal',[0,P.row],2380,.22,0,8,{roll:-6}),
 field('grain','Particles','Inferred',[0,0],7.6,.9,0,18.15,{follow:'site',fit:'grain'}),
 field('trace','Buried Au','−20 µm',[-290,10350],418,.55,0,-20,{roll:14}),
 field('section','Au section','Stripped',[-290,10000],5.8,.92,0,-20,{hideGroups:['skin','fluid'],fit:'grain'}),
 field('outlet','Outlet','F1',[0,outlet],835,.24,42,39,{axis:90}),
 field('roof','Channel','Focus Z',[0,9300],760,.62,0,P.extra,{focusRangeUm:55,roll:-15}),
 field('end','Section','100 × 50',[0,outlet],875,.2,90,0,{axis:90,excludeBefore:outlet,excludeAfter:outlet+500})
 ],bench:'edura'};
}
