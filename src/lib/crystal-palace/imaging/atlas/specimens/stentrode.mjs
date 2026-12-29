// Kacker 2025 • BTSD-0003 / r4. Local right-handed µm: registry XYZ = atlas ZXY.
// All undocumented shapes and circuit choices below are illustrative.
const {PI,sin,cos,hypot}=Math;
const deg=180/PI;
export const dimensions3=Object.freeze({
  diameter:8000,length:40000,count:16,disk:500,rows:10,columns:8,
  width:80,thickness:40,neck:4000,lead:12000,leadRadius:250,
  mountRadius:375,mountBore:293,base:20,diskThickness:50,
  core:10,jacket:18,leadBore:195
});
const D=dimensions3,R=D.diameter/2,H=D.length/D.rows,L=PI/D.columns;
const sequence=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]);
const mul=(a,s)=>a.map(x=>x*s), unit=a=>mul(a,1/hypot(...a));
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const cyl=(angle,y,r)=>[sin(angle)*r,y,cos(angle)*r];
const angle=(row,col)=>(2*col+(row%2))*L;
const node=(row,col)=>'N'+row+'-'+((col+8)%8);
const smooth=t=>t*t*(3-2*t);
const rr=y=>y<D.neck?236+(R-236)*smooth(Math.max(0,y/D.neck)):R;
export function locations3(){
 return sequence(D.count,i=>{
  const pair=i>>1,row=pair+2,col=(pair>>1)*2+i%2,a=angle(row,col);
  return {id:'site-'+i,index:i,instance:'disk-'+i,part:'platinum',face:'top',terminal:'T'+String(i+1).padStart(2,'0'),
    row,col,node:node(row,col),azimuthDeg:a*deg,normal:cyl(a,0,1),
    center:cyl(a,H*row,R+D.base+D.diskThickness),areaUm2:PI*(D.disk/2)**2,wetAreaUm2:null,effectiveAreaUm2:null};
 });
}
// Polygonal sweep. Face bands are independent for crisp edges on the rolled strip.
function sweep(points,outline,hole=0,wire=false,range=null){
 const xyz=[],indices=[],N=outline.length,frames=[];
 for(let i=0;i<points.length;i++){
  const p=points[i],t=unit(sub(points[Math.min(points.length-1,i+1)],points[Math.max(0,i-1)]));
  const u=wire?unit(cross([p[2],0,-p[0]],t)):unit(cross(t,[p[0],0,p[2]])),v=cross(t,u);
  frames.push(outline.map(([a,b])=>add(p,add(mul(u,a),mul(v,b)))));
 }
 // Split only after framing, so the detail boundary uses identical cross sections.
 if(range){
  frames.splice(range[1]+1);frames.splice(0,range[0]);
  points=points.slice(range[0],range[1]+1);
 }
 function band(rings,flipped){
  if(wire){
   const b=xyz.length/3;
   for(let i=0;i<rings.length;i++){
    for(let j=0;j<N;j++){
     xyz.push(...rings[i][j]);
     const k=b+i*N+j,l=b+i*N+(j+1)%N;
     if(i)indices.push(...(flipped?[k-N,k,l-N,k,l,l-N]:[k-N,l-N,k,k,l-N,l]));
    }
   }
   return;
  }
  for(let j=0;j<N;j++){
   const k=(j+1)%N;
   rings.forEach((ring,i)=>{
    const x=xyz.length/3;
    xyz.push(...ring[flipped?k:j],...ring[flipped?j:k]);
    if(i)indices.push(x-2,x-1,x,x,x-1,x+1);
   });
  }
 }
 band(frames,false);
 const inner=hole?frames.map((ring,i)=>ring.map(p=>add(points[i],mul(sub(p,points[i]),hole)))):null;
 if(inner)band(inner,true);
 for(const e of [0,points.length-1]){
  const base=xyz.length/3;
  for(const p of frames[e])xyz.push(...p);
  if(inner)for(const p of inner[e])xyz.push(...p);
  const faces=[];
  if(inner)for(let j=0;j<N;j++){
   const x=base+j,y=base+(j+1)%N;
   faces.push(x,y,y+N,x,y+N,x+N);
  }else for(let i=1;i<N-1;i++)faces.push(base,base+i,base+i+1);
  indices.push(...(e?faces:faces.reverse()));
 }
 return {type:'mesh',xyz,indices};
}
function ring(profile,n=96){
 const xyz=[],indices=[];
 profile.forEach(([r,z],i)=>{
  const [s,h]=profile[(i+1)%profile.length],b=xyz.length/3;
  for(let k=0;k<n;k++){
   const a=k*2*PI/n,x=cos(a),y=sin(a);
   xyz.push(x*r,y*r,z,x*s,y*s,h);
   const u=b+2*k,v=b+2*((k+1)%n);
   indices.push(u,v,v+1,u,v+1,u+1);
  }
 });
 return {type:'mesh',xyz,indices};
}
const circle=(r,n=12)=>sequence(n,j=>[r*cos(j*2*PI/n),r*sin(j*2*PI/n)]);
const w=D.width/2,h=D.thickness/2;
const strip=[[-w+6,-h],[w-6,-h],[w,-h+6],[w,h-6],[w-6,h],[-w+6,h],[-w,h-6],[-w,-h+6]];
function path(i,a,sign,y,trimA,trimB){
 const t=(y-H*i)/H;
 const spread=sign*(L*(t-.62*sin(2*PI*t)/(2*PI))+(trimA*(1-t)**7-trimB*t**7)/rr(y));
 return cyl(a+spread,y,rr(y));
}
const paper='https://pmc.ncbi.nlm.nih.gov/articles/PMC11956166/';
export const cited3=[
 {id:'ka',source:paper,status:'Reported',note:'Kacker et al. §2.2, Fig. 1a. 16 platinum disks, Ø500 µm, about 3 mm spacing, 8 × 40 mm self-expanding nitinol scaffold. No individual deployed dimensions.',uncertainty:null},
 {id:'z',source:paper,status:'Reported',note:'§§2.2–2.3 and Tables 1–2. One common reference, 2 kHz sampling, impedance at 100 Hz and 10 nA. P1 used 12 channels and P2 used 8. Phase and spatial map unknown.',uncertainty:null},
 {id:'photo',source:'https://synchron.com/research',status:'Visual guide',note:'The hardware revision in the photographs is uncertain. Mount shape, finish and wire paths are illustrative.',uncertainty:null},
 {id:'size',source:'https://cdn.sanity.io/images/e828r2sn/production/5cfebc7a8c391f90bfffba4ffd35cc02d654c82a-2400x1600.jpg',status:'Image estimate',note:'An oblique view suggests a carrier roughly 1.5 times as wide as its disk. The 750 µm outer diameter assumes a 500 µm disk. Revision unknown.',uncertainty:null},
 {id:'geometry',source:'https://github.com/corbins-cryo-pod/buildthesimulation/blob/8a9b130c6aa51914ef54037f74a316015ccd165a/src/lib/devices/catalog.js',status:'Reconstruction',note:'Ten intervals, eight nodes per ring, 80 × 40 µm struts, 50 µm disk thickness, lead stub and angular map follow the earlier reconstruction. Ring seats, isolation and breakout are hypotheses.',uncertainty:null},
 {id:'lab',source:'BTSD-0003 bench',status:'Illustration',note:'Prescribed field and ideal recording inputs. No charge delivery or prediction of clinical performance. Detail GLB terminates at adjoining cells. The tube view includes a 12 mm cable excerpt.',uncertainty:null}
];
export const impedance3={source:paper,locator:'Tables 1–2',testHz:100,currentNA:10,units:'kΩ',phaseDeg:null,
 columns:['mean','SD'],index:'published analysis channel, no positional assignment',
 P1:{sessions:8,reference:[38,1.3],channels:[[104,10.2],[19,.5],[24,1],[29,.9],[31,1.2],[34,1.6],[8,13.4],[42,.6],[41,1.6],[25,.3],[41,1.7],[68,8.5]]},
 P2:{sessions:11,reference:[42,1.9],channels:[[36,.7],[28,.7],[29,2.6],[21,.4],[3,.2],[28,.8],[32,.6],[54,.9]]}};
export function stentrode(){
 const parts=[],sites=locations3(),byNode=new Map(sites.map(s=>[s.node,s])),edges=[],routes=[];
 const mat=(id,name,rgb,metal,roughness,yieldSE,transmission=0,evidence='geometry')=>({id,name,evidence,
  optical:{rgb,metal,roughness,transmission,profile:'plain'},sem:{yield:yieldSE},mechanics:{youngPa:null},electrical:{conductivitySm:null}});
 const materials=[mat('ni','Nitinol',[.38,.46,.56],.79,.28,126,0,'ka'),mat('pt','Platinum',[.91,.87,.77],.72,.37,183,0,'ka'),
 mat('seat','Dielectric seat',[.22,.20,.18],.06,.44,85),mat('ins','Insulated trace',[.56,.26,.125],.09,.38,104,.09),
 mat('core','Lead conductor',[.74,.65,.49],.63,.32,155),mat('sheath','Cable sleeve',[.47,.5,.48],.04,.51,99,.19)];
 function part(id,name,material,group,shape,instances,exposed=[]){
  parts.push({id,name,registryPart:group,layers:[material],faces:{all:material},shape,instances,exposed});
 }
 function atSites(name,dz){return sites.map(s=>({id:name+'-'+s.index,rotation:[0,s.azimuthDeg,0],at:cyl(s.azimuthDeg/deg,s.row*H,R+dz),detailFor:[s.index]}))}
 part('platinum','Disk','pt','contacts',{type:'cylinder',radius:D.disk/2,height:D.diskThickness},atSites('disk',D.base),['top']);
 // Non-overlapping radial stack. A stepped dielectric separates platinum from the frame.
 const b=D.mountBore,m=D.mountRadius,d=D.disk/2;
 part('collar','Annular carrier','ni','collars',ring([[b,-35],[m-13,-35],[m,-22],[m,27],[m-11,38],[b+6,38],[b,32]],160),atSites('mount',0));
 part('gasket','Insulating bezel','seat','collars',ring([[d,-28],[b,-28],[b,40],[b-10,51],[d+5,51],[d,46]],160),atSites('rim',0));
 part('floor','Perforated seat','seat','collars',ring([[D.jacket,-28],[d,-28],[d,D.base],[D.jacket,D.base]],160),atSites('floor',0));
 const crossing=[],crowns=[];
 for(let row=1;row<=D.rows;row++)for(let c=0;c<8;c++){
  const id=node(row,c);if(byNode.has(id))continue;
  const end=row===D.rows;
  (end?crowns:crossing).push({id,at:cyl(angle(row,c),H*row-(end?110:0),R-23),rotation:[0,angle(row,c)*deg,0]});
 }
 // Rounded end turns and integral pads. Overlap only at joins of the same frame.
 const pad=(rx,ry)=>({type:'prism',xy:circle(1,32).map(([x,y])=>[x*rx,y*ry]),height:46});
 part('nodes','Integral crossover','ni','scaffold',pad(102,132),crossing);
 part('ends','Distal turn','ni','scaffold',pad(104,110),crowns);
 const grouped=new Map();
 for(let i=0;i<D.rows;i++)for(let c=0;c<D.columns;c++)for(const sign of [-1,1]){
  const a=angle(i,c),next=c+(i%2?1:0)+(sign-1)/2,A=node(i,c),B=node(i+1,next);
  const sa=byNode.get(A),sb=byNode.get(B),id='S'+i+'-'+c+(sign>0?'R':'L');
  const type=[i,sign,!!sa,!!sb].join('_');
  const start=i===0?0:sa?194:75,end=sb?194:i===9?125:75;
  if(!grouped.has(type)){
   const points=sequence(33,j=>path(i,0,sign,H*i+start+(H-start-end)*j/32,sa?305:i?30:0,sb?305:30));
   grouped.set(type,{shape:sweep(points,strip),instances:[]});
  }
  grouped.get(type).instances.push({id,at:[0,0,0],rotation:[0,a*deg,0],detailFor:[sa?.index,sb?.index].filter(Number.isInteger)});
  edges.push({id,from:A,to:B});
 }
 for(const [key,g] of grouped)part('strip_'+key,'Scaffold ribbon','ni','scaffold',g.shape,g.instances);
 const cable=(id,name,profile)=>part(id,name,'sheath','lead',ring(profile),[{id,at:[0,0,0],rotation:[-90,0,0]}]);
 cable('lead','Lead stub',[[D.leadBore,-D.lead],[D.leadRadius,-D.lead],[D.leadRadius,-800],[D.leadBore,-800]]);
 cable('boot','Transition sleeve',[[195,-800],[250,-800],[295,-680],[295,-95],[272,0],[195,0]]);
 // Continuous annulus connects every pair of roots at the transition.
 part('hub','Throat','ni','scaffold',ring([[207,0],[266,0],[266,82],[207,82]]),[{id:'hub',at:[0,0,0],rotation:[-90,0,0]}]);
 for(const s of sites){
  const {row,col,index:i}=s,layer=row%2,inset=layer?155:78;
  const pts=[cyl(angle(0,col),-D.lead,236-inset)];
  for(let k=0;k<row;k++){


   for(let j=0;j<=31;j++){
    const v=j/32,y=(k+v)*H;
    const t=v-.62*sin(2*PI*v)/(2*PI);
    const amount=(byNode.has(node(k,col))?305*(1-v)**7:0)-(byNode.has(node(k+1,col))?305*v**7:0);
    const a=angle(k,col)+(k%2?-L:L)*t+(k%2?-1:1)*(amount/rr(y))*Math.min(1,j/4,(32-j)/4);
    pts.push(cyl(a,y,rr(y)-inset));
   }
  }
  const a=angle(row,col),y=row*H;
  // Bend to a straight insulated pin below the perforated floor.
  const bend=inset-42;
  for(let j=0;j<=12;j++){
   const u=j*PI/24;
   pts.push(cyl(a,y-bend*(1-sin(u)),R-inset+bend*(1-cos(u))));
  }
  pts.push(cyl(a,y,R+D.base));
  const cut=pts.length-28,route={terminal:s.terminal,site:s.id,pointsUm:pts,segments:[]};
  for(const [tag,range] of [['run',[0,cut]],['tap',[cut,pts.length-1]]]){
   const ids=[];
   for(const [what,r,hole] of [['core',D.core,0],['ins',D.jacket,D.core/D.jacket]]){
    const id=what+'-'+tag+'-'+i;ids.push(id);
    if(i%2){
     const proto=parts.find(p=>p.id===what+'-'+tag+'-'+(i-1));
     proto.instances.push({id,at:[0,0,0],rotation:[0,360/D.columns,0],detailFor:tag==='tap'?[i]:[]});
     continue;
    }
    part(id,what==='core'?'Conductor':'Insulation',what,'lead',sweep(pts,circle(r),hole,true,range),
      [{id,at:[0,0,0],detailFor:tag==='tap'?[i]:[]}]);
   }
   route.segments.push(ids);
  }
  routes.push(route);
 }
 const terminals=sites.map((s,i)=>({id:s.terminal,instance:s.instance,role:i===15?'reference':'sense',channel:null,
  physicalAddress:null,route:routes[i].segments,leadEndUm:routes[i].pointsUm[0],assumed:true}));
 const field=(id,label,caption,center,span,tilt,roll,extra={})=>({id,label,caption,center,span,axis:0,na:.15,semTilt:tilt,optTilt:tilt,roll,...extra});
 return {format:'bts.atlas/1',id:'BTSD-0003',revision:'Kacker 2025 · reconstruction 4',title:'Stentrode · 16 sites',
  scope:'Nominal 8 × 40 mm scaffold with illustrative mounts and lead excerpt',units:'um',axes:['registry +Y','distal / registry +Z','registry +X'],
  origin:'Proximal scaffold axis',pose:{rotation:[0,0,0],translation:[0,0,0]},dimensions:{width:8140,length:D.length+D.lead,thickness:8140},
  limits:[80,105000],lod:{detailBelowUm:2400,coarseBelowPx:4},materials,parts,sites,terminals,provenance:cited3,initial:8,openings:[],
  orbit360:true,detailNeighborhood:true,detailPart:'platinum',startMode:'both',parameters:D,edges,routes,
  circuit:{kind:'recording',maxChannels:15,references:['T16'],returns:[],routing:null,conditions:'Open-circuit recording. T16 is an illustrative reference. No clinical pin assignments.',impedanceOhm:null,measurements:impedance3},
  fields:[field('full','Tube','52 mm',[0,14000],57000,9,90,{fit:'long'}),
    field('crossing','Crossing','Cell',[0,0],4700,12,64,{follow:'site',radial:true,fit:'square'}),
    field('face','Disk face','Ø 500 µm',[0,0],1510,21,64,{follow:'site',radial:true,fit:'square'}),
    field('back','Underside','Seat',[0,0],1360,151,64,{follow:'site',radial:true,fit:'square'}),
    field('lead','Lead','Throat',[0,1590],9400,22,90,{fit:'square'})]};
}
