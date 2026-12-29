// Medtronic B33005. Local right handed µm, +Y towards connector, angles
// about +Y measured from +Z towards +X. No surgical orientation implied.
const rad=Math.PI/180, tau=Math.PI*2;
const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
const point=(a,y,r)=>[r*Math.sin(a*rad),y,r*Math.cos(a*rad)];
export const nominal={diameter:1360,tip:1000,length:1500,gap:500,levels:[1,3,3,1],
  seamDeg:20,originDeg:-60,corner:155,edge:7,land:22,inside:555,
  markerStart:12100,markerLength:2300,markerGap:200,markerMaxDeg:90,
  markerMinDeg:6,markerOuter:642,markerInner:587,end:17700,resolution:216};
export const evidence=[
 ['drawing','Reported','https://trajectoryguide.greydongilmore.com/static/medtronic_sensight_B33005_B33015_manual_2021.pdf#page=8','2021 manual pp. 7–10, Figs. 1–3 and Table 1. B33005 has 1.5 mm bands, 0.5 mm gaps and a 1 mm tip. Diameter 1.36 mm. Polyurethane and platinum–iridium. Lead conductor ≤100 Ω.'],
 ['reg','Reported','https://www.accessdata.fda.gov/cdrh_docs/pdf/P960009S482B.pdf#page=5','S482 p. 5 lists B33005 and B33015 under S391. No dimensional calibration.'],
 ['markers','Reported','https://filecache.mediaroom.com/mr5mr_medtronic/182844/download/dbs-sensight-directional-lead-system-sell-sheet.pdf#page=2','Page 2 shows the 1–3–3–1 arrangement and completely insulated markers.'],
 ['ct','Independent','https://pmc.ncbi.nlm.nih.gov/articles/PMC10997254/','Figures 1–2 and CT methods support paired triangular markers, 120° apart. Manual Figs. 3 and 7–8 register proximal A and distal B.'],
 ['conflict','Conflict','https://www.medtronic.com/content/dam/medtronic-wide/public/united-states/products/neurological/2025-deep-brain-stimulation-product-performance-report.pdf#page=37','Page 37 calls 0.5 mm the electrode length. Figure 1 of the implant manual assigns it to the gap. The 13.55 cm² entry describes a 33 cm lead.'],
 ['shape','Reconstructed','https://www.medtronic.com/en-us/healthcare-professionals/products/neurological/deep-brain-stimulation/dbs-therapy-leads/sensight-directional-lead.html','Compact tip illustration, lower row. Seam and rounded corners are approximate. Alloy fraction, metal depth, polymer grade, optical constants and wet area remain unknown.'],
 ['model','Assumed','https://github.com/netstim/neurodevices/blob/main/docs/OPEN-QUESTIONS.md','Marker envelope follows the archived mesh with tip correction. Layer depths, contour easing, crop, optical response and bench fixture are illustrative.']
].map(([id,status,source,note])=>({id,status,source,note,uncertainty:null}));

// A separate vertex array per face patch preserves the interface normals.
// A ring reuses vertex 0 at closure. Tangent and radial grids correspond
// across each polymer-metal boundary, including the corners.
function mesh(){
  const xyz=[],indices=[];
  const vertex=p=>{xyz.push(...p);return xyz.length/3-1};
  function grid(rows,closed=false,reverse=false){
    const n=rows[0].length-1,idx=rows.map(row=>(closed?row.slice(0,-1):row).map(vertex));
    for(let j=1;j<idx.length;j++)for(let i=0;i<n;i++){
      const h=closed?(i+1)%n:i+1;
      const a=idx[j-1][i],b=idx[j-1][h],c=idx[j][h],d=idx[j][i];
      if(reverse)indices.push(a,c,b,a,d,c);else indices.push(a,b,c,a,c,d);
    }
  }
  function cap(ring,upper){
    const c=vertex([0,ring[0][1],0]),row=ring.slice(0,-1).map(vertex);
    row.forEach((a,i)=>{const b=row[(i+1)%row.length];indices.push(c,upper?a:b,upper?b:a)});
  }
  return {grid,cap,record:{type:'mesh',xyz,indices}};
}
function tube(outer,inner,closed=true){
  const g=mesh();
  g.grid(outer,closed);
  // Only this first range of triangles can carry flux. Wall, back, and
  // transverse cut faces are excluded even in an isolated detail export.
  g.record.outerCount=g.record.indices.length;
  g.grid(inner,closed,true);
  g.grid([inner[0],outer[0]],closed);
  g.grid([outer.at(-1),inner.at(-1)],closed);
  if(!closed){
    g.grid(outer.map((row,i)=>[inner[i][0],row[0]]),false,false);
    g.grid(outer.map((row,i)=>[inner[i].at(-1),row.at(-1)]),false,true);
  }
  return g.record;
}
function body(rows,tip=false){
  const g=mesh();g.grid(rows,true);
  if(tip){
    const ring=rows[0],base=ring.slice(0,-1);
    const pole=g.record.xyz.length/3;g.record.xyz.push(0,0,0);
    for(let i=0;i<base.length;i++)g.record.indices.push(pole,(i+1)%base.length,i);
  }else g.cap(rows[0],false);
  g.cap(rows.at(-1),true);
  return g.record;
}
const material=(id,name,rgb,metal,roughness,transmission,yieldLevel,evidence='drawing')=>({
 id,name,evidence,optical:{rgb,roughness,metal,transmission,profile:'plain',...(id==='sleeve'?{coverOpacity:.29}:{})},sem:{yield:yieldLevel},
 mechanics:{youngPa:null},electrical:{conductivitySm:null}});
export function sensight(options={}){
 const p={...nominal,...options},R=p.diameter/2,N=p.resolution,B=p.inside,L=p.length,G=p.gap;
 if(!(p.seamDeg>=8&&p.seamDeg<=40&&N%36===0&&p.corner>p.land&&p.corner<310&&p.edge>=0&&p.edge<20))throw Error('Outside reconstruction range');
 const width=120-p.seamDeg,first=p.originDeg-width/2,step=L+G,top=p.tip+3*step+L;
 const parts=[],sites=[],terminals=[],fields=[];
 const circle=(y,r=R,start=first)=>seq(N,t=>point(start+t*360,y,r));
 const add=(id,name,shape,mat,atY=0,rotation=0,active=false)=>{
   const o={id:'B33005-'+id,at:[0,atY,0],rotation:[0,rotation,0]};
   const part={id,name,shape,instances:[o],layers:[mat],faces:{all:mat},exposed:active?['top']:[]};
   parts.push(part);return part;
 };
 const pu='pu',rim=R-p.edge;
 const endHeight=(h)=>Math.min(h,L-h);
 const inset=h=>{const d=Math.max(0,p.corner-endHeight(h));return (p.corner-Math.sqrt(Math.max(0,p.corner**2-d**2)))/R/rad};
 const smooth=(s)=>Math.max(0,1-s/p.land)**2;
 const roundY=seq(10,t=>p.corner*(1-Math.cos(t*Math.PI/2)));
 const ys=[...roundY,L/2,...roundY.map(d=>L-d).reverse()];
 const np=N/3,ns=2*Math.round(np*width/240),ng=np-ns;
 // At the inner polymer interface keep a regular circle. At the exterior
 // each insulating sector exactly fills the negative of two rounded pads.
 const arc=(seam,h,offset=0)=>{
   const d=inset(h),w=seam?p.seamDeg+2*d:width-2*d;
   const a=offset+(seam?60:0)-w/2;
   return seq(seam?ng:ns,t=>{
     const margin=Math.min(t,1-t)*w*rad*R;
     const drop=Math.max(smooth(endHeight(h)),smooth(margin));
     return point(a+t*w,h,R-p.edge*drop);
   });
 };
 const innerArc=(seam,h)=>seq(seam?ng:ns,t=>point(-width/2+(seam?120*(ns+ng*t)/np:120*ns*t/np),h,B));
 const join=rows=>rows.flatMap((row,i)=>i?row.slice(1):row);
 const edgeRing=(y,level)=>level===0||level===3?circle(y,rim):join([0,1,2].flatMap(j=>
   [false,true].map(seam=>arc(seam,0,p.originDeg+120*j).map(([x,_,z])=>[x,y,z]))));
 const nose=seq(20,t=>{const a=(t*20+1)/21*Math.PI/2;return circle(R*(1-Math.cos(a)),R*Math.sin(a))});
 add('tip','Distal nose',body([...nose,circle(p.tip-32),circle(p.tip-11,R-1.5),edgeRing(p.tip,0)],true),pu);
 add('core','Unresolved interior envelope',body([circle(p.tip,B),circle(top,B)]),'core');
 const ry=[0,2,6,12,p.land,L/2,L-p.land,L-12,L-6,L-2,L];
 for(const [level,n] of p.levels.entries()){
   const y=p.tip+level*step;
   for(let j=0;j<n;j++){
     const ring=n===1,deg=ring?0:p.originDeg+120*j;
     const id=String(level)+(ring?'':'abc'[j]);
     const shape=parts.find(q=>q.id===(ring?"E0":"E1a"))?.shape??(ring?tube(ry.map(h=>circle(h,R-p.edge*smooth(endHeight(h)))),ry.map(h=>circle(h,B))):
       tube(ys.map(h=>arc(false,h)),ys.map(h=>innerArc(false,h)),false));
     const part=add('E'+id,(ring?'Annulus ':'Segment ')+id,shape,'ptir',y,deg,true);
     const instance=part.instances[0].id,terminal='T'+id;
     sites.push({id,index:sites.length,part:part.id,instance,terminal,face:'top',level,deg,
       center:point(deg,y+L/2,R),mask:{firstIndex:0,indexCount:shape.outerCount},
       areaUm2:ring?p.diameter*L:null,projection:'front silhouette at radial midpoint',wetAreaUm2:null,effectiveAreaUm2:null});
     terminals.push({id:terminal,instance,role:'dual',channel:null,connectorPin:null});
     if(!ring)add('S'+id,'Insulating seam after '+id,parts.find(q=>q.id==='S1a')?.shape??tube(ys.map(h=>arc(true,h)),ys.map(h=>innerArc(true,h)),false),pu,y,deg);
   }
   if(level<3){
     const a=y+L,b=a+G,rows=[edgeRing(a,level),circle(a+34),circle(b-34),edgeRing(b,level+1)];
     add('G'+level,'Axial spacer '+level+'–'+(level+1),tube(rows,rows.map(row=>circle(row[0][1],B))),pu);
   }
 }
 // Paired taper inserts sit under a continuous jacket. Their interval and
 // radial section are reconstructions, independent of the electrode count.
 const m=p.markerStart,h=p.markerLength,k=m+h+p.markerGap,b=k+h,U=p.markerOuter,V=p.markerInner;
 add('neck','Proximal shoulder',body([edgeRing(top,3),circle(top+32),circle(m)]),pu);

 for(const [label,y,deg,flip] of [['B',m,p.originDeg+120,false],['A',k,p.originDeg,true]]){
   const supports=[],covers=[];
   // Non-crossing angular ranges on a tapered, wrapped landmark.
   const contour=(other,r)=>seq(12,f=>{
     const t=flip?f:1-f,w=p.markerMinDeg+(p.markerMaxDeg-p.markerMinDeg)*t;
     return seq(other?N*3/4:N/4,q=>point(other?w/2+q*(360-w):w*(q-.5),f*h,r));
   });
   for(const [r,dest] of [[V,supports],[U,covers]]){
     const left=contour(false,r),right=contour(true,r);
     left.forEach((row,i)=>{
       const angles=join([row,right[i]]).slice(0,-1).map(([x,v,z])=>[Math.atan2(x,z)/rad+deg,y+v]);
       const shift=0;
       const loop=[...angles.slice(shift),...angles.slice(0,shift)];
       dest.push([...loop,loop[0]].map(([a,Y])=>point(a,Y,r)));
     });
   }
   add('mark'+label,'Insulated marker '+label,tube(contour(false,U),contour(false,V),false),'landmark',y,deg);
   add('resin'+label,'Marker bed '+label,tube(contour(true,U),contour(true,V),false),'core',y,deg);
   add('back'+label,'Marker support '+label,body(supports),'core');
   const shell=covers.map(row=>circle(row[0][1],R,deg-p.markerMaxDeg/2));
   add('jacket'+label,'Insulating marker jacket '+label,tube(shell,covers),'sleeve');
 }
 add('bridge','Intermarker polymer',body([circle(m+h,R),circle(k,R)]),pu);
 add('crop','Proximal crop',body([circle(b),circle(p.end)]),pu);
 const field=(id,label,caption,y,span,roll=0,extra={})=>fields.push({id,label,caption,center:[0,y],span,na:.16,roll,axis:0,optTilt:0,semTilt:0,focus:R,...extra});
 field('seam','Seam','1a · 1b',p.tip+step+L*.77,1240,-18,{fit:'square'});
 field('tip','Four levels','7.5 mm',top/2,9540,90,{fit:'long'});
 field('ring','Ring edge','0',p.tip+L,2170,64,{fit:'square'});
 field('level','Segments','1',p.tip+step+L/2,2170,0,{fit:'square'});
 field('gap','Axial gap','0.5 mm',p.tip+step+L+G/2,1360,72,{fit:'square'});
 field('contact','Site','0–7',0,2020,0,{follow:'site',fit:'square'});
 field('full','Markers','A · B',p.end/2,19500,90,{fit:'long'});
 return {defaultMode:'both',format:'bts.atlas/1',id:'BTSD-FDA-0002',revision:'B33005-r3',title:'SenSight B33005',units:'um',
  scope:'Straight distal crop through both insulated markers. Segment outlines and edge profiles reconstructed',
  origin:'Centerline at nose apex',axes:['transverse right','proximal','seam 1a/1b outward'],pose:{translation:[0,0,0],rotation:[0,0,0]},
  dimensions:{length:p.end,width:p.diameter,thickness:p.diameter,contactSpan:top-p.tip},parameters:p,limits:[45,38000],
  lod:{detailBelowUm:2400,coarseBelowPx:1,policy:'Same vertices at every scale'},axialStage:true,initial:1,
  materials:[material('ptir','Platinum–iridium',[.81,.805,.765],.88,.24,0,154),
   material(pu,'Polyurethane',[.325,.393,.417],.035,.32,.045,80),
   material('core','Interior surrogate',[.22,.238,.23],0,.51,0,71,'model'),
   material('landmark','Marker • unspecified alloy',[.77,.70,.54],.65,.36,0,134,'model'),
   material('sleeve','Polyurethane • marker cover',[.38,.46,.47],.02,.28,.72,80,'model')],
  parts,sites,terminals,fields,openings:[],detailPart:'E1a',detailBySite:true,provenance:evidence,
  assembly:'https://buildthesimulation.com/models/dbs-leads/medtronic-sensight-b33005.glb',
  circuit:{kind:'bidirectional',maxChannels:8,capacityMeaning:'Geometric terminal bound only',conditions:'Eight dual-use terminals. No pinout, assigned channels or interface spectrum. External return in the ideal bath only.',routing:null,returns:[],references:[],impedanceOhm:null,conductorMaximumOhm:100}};
}
