// 64D sensitivity study. Native artwork units are µm in reticle X/Z.
// Yang et al. (2020), doi:10.1088/1741-2552/ab581a §§2.2–2.5, Fig. 6
// https://pmc.ncbi.nlm.nih.gov/articles/PMC7227378/ . See the pin and mask
// provenance in cleanroom-64d-artwork.js. Bounds and knob increments below
// describe numerical experiments, never process capability or tool settings.
import {artwork64D as mask} from './cleanroom-64d-artwork.js';

const knobs=[
  [1,'siliconUm','Device Si','µm',16,26,1,21,'Thickness of the SOI device layer. Compare with the front trench depth.'],
  [2,'bottomNm','Base nitride','nm',100,800,25,400,'The trace and pad couple through the lower insulator to the silicon substrate.'],
  [3,'goldNm','Gold film','nm',20,200,5,100,'Gold and both 10 nm titanium films conduct in parallel.'],
  [3,'filmFactor','Film resistivity','×',1,3,.1,1,'Effective resistivity relative to bulk values. Use a witness measurement where available.'],
  [4,'biasUm','Metal edge','µm',-.35,.35,.01,0,'Lateral movement per edge. Positive widens metal toward neighbors. Negative reduces the surviving width.'],
  [4,'neckUm','Local notch','µm',0,1,.02,0,'Width lost along a short part of the selected conductor at its narrowest section.',true],
  [5,'topNm','Top nitride','nm',100,800,25,400,'The upper insulator must clear at the bond pad and recording face.'],
  [5,'pinholeUm','Pinhole radius','µm',0,2,.1,0,'A circular defect centered on a shank trace exposes metal. A large hole can also reach neighboring lines.',true],
  [6,'dxUm','Mask X','µm',-12,12,.5,0,'Offset of the site and bond windows across the shank. Inspect overlap and unintended exposed neighbors.'],
  [6,'dzUm','Mask Z','µm',-12,12,.5,0,'Offset of both windows along the long axis of the reticle.'],
  [6,'blurUm','Optical blur σ','µm',.1,2,.05,.65,'Gaussian point spread in a separable threshold image.'],
  [6,'dose','Relative dose','×',.4,1.6,.05,1,'Edge positions use a normalized half-intensity resist threshold.'],
  [7,'etchNm','Nitride clear','nm',100,900,25,400,'Ideal selective removal. A continuous residual film blocks direct access to pad and electrode.'],
  [7,'siteFilmNm','Site residue','nm',0,150,5,0,'Local opening residue covers only this electrode. The pad and wire remain independently testable.',true],
  [8,'depthUm','Trench depth','µm',15,30,.5,21,'A residual silicon web prevents release.'],
  [8,'sideUm','Edge retreat','µm',0,12,.25,.5,'Horizontal silicon retreat per side, clipped against the actual shank outline.'],
  [9,'supportPct','Supported length','%',0,100,5,95,'Unsupported distal length sets the free cantilever in the temporary carrier load test.'],
  [9,'loadUN','Tip load','µN',0,100,5,10,'Assumed transverse load at the most distal site. Check deflection independently of fracture.'],
  [10,'handlePct','Handle removal','%',90,110,1,100,'Fraction of handle thickness removed. The ideal oxide stop limits excess removal.'],
  [11,'boxPct','BOX removal','%',90,110,1,100,'The buried oxide must clear before the individual probe is free.'],
  [12,'releasePct','Carrier release','%',80,100,1,100,'Residual attachment keeps the die on the temporary support.'],
  [12,'chipUm','Left edge chip','µm',0,40,1,0,'Depth of a short edge chip at the shank root. This can interrupt multiple neighboring traces.'],
  [13,'dieUm','Die shift','µm',-60,60,5,0,'Uncompensated axial displacement at a fixed bond footprint on the PCB jig.'],
  [14,'bondPct','Bond contact','%',0,100,5,95,'Effective joining fraction within the exposed landing. Zero denotes an unmade joint.'],
  [14,'liftPct','Local bond lift','%',0,100,5,0,'Lifted fraction of the selected joint. Full lift disconnects its amplifier.',true],
  [15,'wetPct','Seal breach','%',0,100,1,0,'Fraction of the exposed bond pad assumed wetted through a breach in the seal.',true],
  [16,'plating','Plating progress','%',0,100,5,100,'Nominal full-area 1 kHz reference interpolated between published group means.'],
  [16,'missPct','Plating deficit','%',0,100,5,0,'Fraction of nominal treatment lost at one site. An isolated wire cannot deliver plating current.',true],
  [17,'cpeAlpha','CPE exponent','',.5,1,.01,.82,'Phase model under the 1 kHz anchor. Compare to a measured EIS phase when available.'],
  [17,'contactOhm','Test contact','Ω',0,10000,100,0,'Additional series resistance of one test contact. This does not change the metal sheet resistance.',true],
  [18,'cablePf','Extra cable C','pF',0,200,5,0,'Added shunt capacitance at the readout. Check the same hardware with a different load.']
].map(([stage,key,label,unit,min,max,step,nominal,note,local=false])=>({stage,key,label,unit,min,max,step,nominal,note,local}));
export function controls(){return knobs;}
const nominal=Object.fromEntries(knobs.map(k=>[k.key,k.nominal]));
const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const eps=1e-9;
const area=ring=>{
  let a=0;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++)a+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];
  return Math.abs(a)*.5;
};
// Axis-aligned Sutherland–Hodgman. Repeated boundary lines of a concave
// clipped ring cancel under signed area integration.
function clip(poly,axis,at,sign){
  const out=[];
  let a=poly[poly.length-1];
  for(const b of poly){
    const d=a[axis]-at,t=b[axis]-at;
    if((d*sign>=0)!==(t*sign>=0)){
      const u=d/(d-t);
      out.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);
    }
    if(t*sign>=0)out.push(b);
    a=b;
  }
  return out;
}
function rect(poly,x,z,w,h){
  return clip(clip(clip(clip(poly,0,x-w/2,1),0,x+w/2,-1),1,z-h/2,1),1,z+h/2,-1);
}
function box(x,z,w,h){
  return [[x-w/2,z-h/2],[x+w/2,z-h/2],[x+w/2,z+h/2],[x-w/2,z+h/2]];
}
function local(poly,x,z){return poly.map(([u,v])=>[u-x,v-z]);}

// All 64 rings are clockwise. Intersect adjacent parallel-displaced edges.
// Limit long miters at the wire bends to twice the lateral bias.
function miter(poly){
  const normals=poly.map(([x,z],i)=>{
    const [u,v]=poly[(i+1)%poly.length],len=Math.hypot(u-x,v-z);
    return [(z-v)/len,(u-x)/len];
  });
  return normals.map(([x,z],i)=>{
    const [u,v]=normals[(i+normals.length-1)%normals.length],a=Math.max(.5,1+x*u+z*v);
    return [(x+u)/a,(z+v)/a];
  });
}
const miters=mask.metalPolysUm.map(miter);
function shifted(i,b){
  return mask.metalPolysUm[i].map(([x,z],j)=>[x+miters[i][j][0]*b,z+miters[i][j][1]*b]);
}

// The microscope and current solver use the same etched trace boundaries.
// Return independent rings so a downstream scene cannot edit the reticle.
export function etched64(biasUm){
  return mask.metalPolysUm.map((_,i)=>shifted(i,biasUm));
}

// Integrate sheet squares through the conductor from its pad edge to
// the recording-face edge. Each source trace has exactly one interval at
// every interior z. Split at each metal or shank vertex before quadrature.
function slab(ring,z0,z1){
  const mid=(z0+z1)/2,hits=[];
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [x,z]=ring[j],[u,v]=ring[i];
    if((z>mid)===(v>mid))continue;
    const slope=(u-x)/(v-z);
    hits.push([x+(z0-z)*slope,x+(z1-z)*slope]);
  }
  if(hits.length!==2)throw Error('64D geometry needs a single interval per slice');
  return hits.sort((a,b)=>a[0]+a[1]-b[0]-b[1]);
}
const rootZ=-2365,chipEnd=-2345;
function route(poly,i){
  const z0=Math.max(...mask.bondOpeningPolysUm[i].map(p=>p[1]));
  const z1=mask.sitesUm[i][1]-mask.siteOpeningUm[1]/2;
  const z=[...new Set([...poly,...mask.outlineUm,[0,chipEnd]].map(p=>p[1]))].filter(v=>v>=z0&&v<=z1).sort((a,b)=>a-b);
  const spans=[];
  for(let j=1;j<z.length;j++){
    const start=z[j-1],end=z[j],dz=end-start;
    const [l,r]=slab(poly,start,end), [a,b]=slab(mask.outlineUm,start,end);
    const factor=Math.hypot(1,(l[1]+r[1]-l[0]-r[0])/(2*dz));
    spans.push({start,end,l,r,a,b,factor,length:factor*dz});
  }
  return spans;
}
const routes=mask.metalPolysUm.map(route);
// Parallel part of the shaft. Recover the first straight run of each
// track from the reticle, including breaks at silicon outline vertices.
const trunks=routes.map((spans,i)=>{
  const first=spans.find(s=>s.start===rootZ);
  const left=first.l[0],right=first.r[0];
  let end=rootZ;
  for(const s of spans){
    if(s.start===end&&s.l[1]===left&&s.r[1]===right)end=s.end;
  }
  return {i,left,right,end};
});
const ordered=trunks.slice().sort((a,b)=>a.left-b.left);
// Circular pinhole in the middle of the parallel section, intersected
// with each strip. The antiderivative integrates the chord at offset x.
function exposedStrip(p,track){
  const r=p.pinholeUm;
  if(!r)return 0;
  const {left,right}=trunks[(p.targets?.pinholeUm??32)-1];
  const x=(left+right)/2,lo=Math.max(-r,track.left-p.biasUm-x),hi=Math.min(r,track.right+p.biasUm-x);
  const chord=t=>t*Math.sqrt(Math.max(0,r*r-t*t))+r*r*Math.asin(t/r);
  return hi>lo?chord(hi)-chord(lo):0;
}
function coupleTraces(channels,p){
  // Approximate only facing metal sidewalls. The plate formula uses
  // the same nitride permittivity as the shunt model. No fringe fit.
  for(let j=1;j<ordered.length;j++){
    const a=ordered[j-1],b=ordered[j],u=channels[a.i],v=channels[b.i];
    const gap=b.left-a.right-2*p.biasUm;
    if(gap< -eps||u.open||v.open)continue;
    const length=Math.min(a.end,b.end)-rootZ;
    const pf=8.8541878128e-6*7.5*length*((p.goldNm+20)/1000)/Math.max(.001,gap);
    for(const [from,to] of [[u,v],[v,u]]){
      from.mutual.push({to:to.channel,pf});
      from.detail.mutualPf+=pf;
    }
  }
}
// For a ±20 µm image, skip all perimeter edges entirely outside the
// relevant axial band. A 1 µm guard exceeds the largest shifted miter.
// A discarded chain lies wholly above or below this band. The straight
// edge replacing it is clipped away on that same side.
const crops=mask.sitesUm.map(([,z])=>mask.metalPolysUm.map(poly=>{
  const indices=[];
  let prev=null;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const y=poly[j][1]-z,t=poly[i][1]-z;
    if((y>21&&t>21)||(y< -21&&t< -21))continue;
    if(j!==prev)indices.push(j);
    indices.push(i);prev=i;
  }
  return indices;
}));

function conductor(spans,p,notch){
  let squares=0,length=0,min=1e6,narrow,clipped=false,cut=false,wetArea=0,totalArea=0;
  for(const {start,l,r,a,b,factor,length:len} of spans){
    const reach=start>=rootZ?p.sideUm:0;
    const chip=start>=rootZ&&start<chipEnd?p.chipUm:0;
    const width=i=>{
      const left=l[i]-p.biasUm*factor,right=r[i]+p.biasUm*factor;
      const lo=Math.max(left,a[i]+reach+chip),hi=Math.min(right,b[i]-reach);
      if(lo>left+eps||hi<right-eps)clipped=true;
      const w=(hi-lo)/factor;
      if(w<=eps&&right-left>eps)cut=true;
      return Math.max(0,w);
    };
    const u=width(0),v=width(1),w=(u+v)/2;
    length+=len;
    totalArea+=w*len;
    if(start>=rootZ)wetArea+=w*len;
    if(min>Math.min(u,v)){min=Math.min(u,v);narrow={u,v,len};}
    if(Math.min(u,v)<=eps)continue;
    // ds/w(s), exactly integrated for linear width.
    squares+=len*(Math.abs(v-u)<eps?1/w:Math.log(v/u)/(v-u));
  }
  // Local short notch replaces a short segment of a neck with a
  // uniformly narrowed cross section. No zero-width resistor is evaluated.
  const neck=Math.max(0,min-notch);
  if(notch&&neck>eps)squares+=Math.min(narrow.len,5)*(1/neck-1/min);
  return {squares,length,width:neck,open:neck<=eps,cut,clipped,wetArea,totalArea};
}

// Distance between disjoint 2-D segments is attained by at least one
// endpoint. Index by Z before comparing candidates in the offset range.
function dist(x,z,e){
  const t=clamp(((x-e.x)*e.dx+(z-e.z)*e.dz)/e.d2);
  return Math.hypot(x-e.x-t*e.dx,z-e.z-t*e.dz);
}
let edges;
function neighbors(){
  if(edges)return edges;
  const segments=[];
  mask.metalPolysUm.forEach((poly,i)=>poly.forEach(([x,z],j)=>{
    const [u,v]=poly[(j+1)%poly.length],dx=u-x,dz=v-z,d2=dx*dx+dz*dz;
    if(d2)segments.push({i,x,z,u,v,dx,dz,d2,left:Math.min(x,u),right:Math.max(x,u),top:Math.max(z,v),bottom:Math.min(z,v)});
  }));
  segments.sort((a,b)=>a.bottom-b.bottom);
  const gaps=new Map();
  for(let i=0;i<segments.length;i++){
    const a=segments[i];
    for(let j=i+1;j<segments.length;j++){
      const b=segments[j];
      if(b.bottom>a.top+.71)break;
      if(a.i===b.i||a.right+.71<b.left||b.right+.71<a.left)continue;
      const gap=Math.min(dist(a.x,a.z,b),dist(a.u,a.v,b),dist(b.x,b.z,a),dist(b.u,b.v,a));
      if(gap>.71)continue;
      const from=Math.min(a.i,b.i),to=Math.max(a.i,b.i),key=from*64+to;
      if(gap<(gaps.get(key)?.gap??Infinity))gaps.set(key,{from,to,gap});
    }
  }
  return edges=Array.from(gaps.values()).sort((a,b)=>a.gap-b.gap);
}

// Gaussian edge exposure for a finite square window. Along each axis the
// blurred rectangle integrates to a difference of normal CDFs. Use the
// half-intensity intercept of the center line for the rectangular CD proxy.
function cdf(x){
  const u=Math.abs(x),t=1/(1+.2316419*u);
  const q=Math.exp(-.5*u*u)*.3989422804014327*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
  return x<0?q:1-q;
}
function printedCD(w,h,p){
  const image=(x,s)=>cdf((s/2-x)/p.blurUm)-cdf((-s/2-x)/p.blurUm);
  const k=p.dose*image(0,h);
  if(k*image(0,w)<.5)return 0;
  let a=0,b=w/2+5*p.blurUm;
  for(let j=0;j<26;j++){
    const m=(a+b)*.5;
    if(k*image(m,w)>.5)a=m;else b=m;
  }
  return Math.round((a+b)*1e5)/1e5;
}
const span=(poly,i)=>Math.max(...poly.map(v=>v[i]))-Math.min(...poly.map(v=>v[i]));
const padSizes=mask.bondOpeningPolysUm.map(poly=>[span(poly,0),span(poly,1)]);
function optics(p){
  const cd=printedCD(...mask.siteOpeningUm,p);
  const [w,h]=padSizes[0];
  return {cd,padW:printedCD(w,h,p),padH:printedCD(h,w,p),clear:p.etchNm>=p.topNm};
}

// Cache an aperture neighborhood in local units for each electrode.
// Clipping a long trace only once per bias keeps dial updates affordable.
let field,zeroField;
function layout(bias){
  if(!bias&&zeroField)return zeroField;
  if(field?.bias===bias)return field;
  const rings=routes.map((_,i)=>shifted(i,bias));
  const pads=rings.map((ring,i)=>local(ring,...mask.bondPadCentersUm[i]));
  const sites=mask.sitesUm.map(([x,z],id)=>{
    const nearby=[];
    let metal;
    for(let i=0;i<rings.length;i++){
      const indices=crops[id][i];
      if(!indices.length)continue;
      const clipped=rect(indices.map(j=>rings[i][j]),x,z,40,40);
      if(i===id)metal=local(clipped,x,z);
      else if(area(clipped)>eps)nearby.push({channel:i+1,polygon:local(clipped,x,z)});
    }
    return {metal,neighbors:nearby};
  });
  if(!bias)return zeroField={bias,pads,sites};
  return field={bias,pads,sites};
}
function aperture(p,i,cd,clear){
  const {metal,neighbors}=layout(p.biasUm).sites[i];
  if(!cd||(i+1===(p.targets?.siteFilmNm??32)&&p.siteFilmNm>0))clear=false;
  const overlap=cd>0?rect(metal,p.dxUm,p.dzUm,cd,cd):[];
  return {metal,neighbors,aperture:box(p.dxUm,p.dzUm,cd,cd),overlap,clear,areaUm2:clear?area(overlap):0};
}
export function contact64(parameters,channel){
  const p={...nominal,...parameters};
  const {cd,clear}=optics(p);
  return aperture(p,channel-1,cd,clear);
}
function landing(p,i,opt){
  // Fixed rectangular bond footprint in the board frame; retain only
  // common area of that footprint, exposed pad window and underlying pad.
  if(!opt.clear||opt.padH===0||opt.padW===0)return {padFraction:0,padUm2:0};
  const opening=rect(layout(p.biasUm).pads[i],p.dxUm,p.dzUm,opt.padW,opt.padH);
  const contact=area(rect(opening,0,-p.dieUm,40,30));
  return {padFraction:clamp(contact/1200),padUm2:area(opening)};
}

// Elastic witness with the local width of the released shank, a transverse
// point force at z=1050 µm and a contiguous clamp starting at its base.
// For µm, µN and MPa, EI has units µN·µm². E is an orientation assumption.
function support(p){
  const tip=1050,base=rootZ+(tip-rootZ)*p.supportPct/100;
  const dz=(tip-base)/96;
  let deflection=0,stress=0;
  if(dz>0)for(let i=0;i<96;i++){
    const z=base+(i+.5)*dz;
    const [l,r]=slab(mask.outlineUm,z,z);
    const width=r[0]-l[0]-2*p.sideUm;
    const I=width*p.siliconUm**3/12;
    deflection+=p.loadUN*(tip-z)**2*dz/(160000*I);
    stress=Math.max(stress,p.loadUN*(tip-z)*p.siliconUm/(2*I));
  }
  return {deflection,stress};
}
function holdsFor(p){
  const out=[];
  function need(condition,stage,message){if(condition)out.push({stage,message});}
  need(p.depthUm<p.siliconUm,8,'Silicon web remains · deepen the front trench');
  need(!p.supportPct,9,'Temporary support missing · seat the carrier');
  need(p.handlePct<100,10,'Handle silicon remains above the oxide stop');
  need(p.boxPct<100,11,'Buried oxide still joins the device layer');
  need(p.releasePct<100,12,'Carrier still attached · complete release');
  return out;
}
const nominalSite=mask.siteOpeningUm[0]*mask.siteOpeningUm[1];
const sources=[
  'UCLA 2017 short-shaft field inferred from 64 sites. Yang et al., 2020, doi:10.1088/1741-2552/ab581a §§2.2–2.5 and Fig. 6.',
  'Series resistance integrates projected conductor squares from pad to site. Bulk 20 °C Au 24.4 and Ti 420 nΩ·m are lower-order references. Film multiplier is uncalibrated.',
  'Gaussian print model uses a rectangular threshold contour and ideal selective dielectric etching. Bond footprint 40 × 30 µm, contact resistance 0.2 Ω at full area and 5 µm notch length are illustrative.',
  'Absolute misalignment is shared across the die. Shank clipping uses nominal X/Z side sections. Pinhole, pad and misplaced window areas give parallel constant phase admittances. Their leakOhm is the 1 kHz magnitude.',
  'Mutual capacitance uses facing Au/Ti sidewalls of adjacent continuous traces on the straight shank in nitride. A zero gap is resolved at 1 nm. Fringing, fanout and disconnected stubs are omitted.',
  'Ideal grounded substrate, wet upper shank and SiNx relative permittivity 7.5. Missing dielectric access gives a wet block, independent of the buried metal.',
  'Plating uses a log interpolation of 4.8 to 0.2 MΩ at 1 kHz from 128 pooled sites in saline. No 64D-specific fit, measured kinetics or individual yield is available.',
  'Published pre/post RMS in saline over 300 Hz–7 kHz was 4.5 ± 0.4 and 3.5 ± 0.6 µV. Reference residual is predicted minus pooled mean. The assumed CPE phase sets dissipation and cannot be determined from a single impedance magnitude.',
  'A positive overlap at reticle edges makes a bridge with an assumed 1 µm contact length. The support witness uses 160 GPa silicon in small-deflection bending and gives no fracture criterion.'
];
// Bulk resistivity anchors: https://faculty.ksu.edu.sa/sites/default/files/table.pdf
// SiNx εr assumption: https://teaching.eng.cam.ac.uk/system/files/P2B2005QM006.pdf
export function simulate(line,parameters,paths){
  const p={...nominal,...parameters};
  const opt=optics(p),hold=holdsFor(p),beam=support(p);
  const local=(key,i)=>i+1===(p.targets?.[key]??32)?p[key]:0;
  const sheetOhm=p.filmFactor/(p.goldNm/24.4+20/420);
  const residueNm=Math.max(0,p.topNm-p.etchNm);
  const neighborsWet=new Float64Array(64);
  const windows=routes.map((_,i)=>{
    const a=aperture(p,i,opt.cd,opt.clear);
    if(a.clear&&opt.cd>0)for(const n of a.neighbors){
      const extra=area(rect(n.polygon,p.dxUm,p.dzUm,opt.cd,opt.cd));
      if(extra>1e-6)neighborsWet[n.channel-1]+=extra;
    }
    return a.areaUm2;
  });
  const channels=paths.map(({channel},i)=>{
    const flags=[],w=conductor(routes[i],p,local('neckUm',i));
    const {padFraction,padUm2}=landing(p,i,opt);
    const joined=padFraction*p.bondPct/100*(1-local('liftPct',i)/100);
    const open=w.open||joined<=eps;
    const traceOhm=w.open?0:w.squares*sheetOhm;
    const bondOhm=joined>eps?.2/joined:0;
    const seriesOhm=traceOhm+bondOhm+local('contactOhm',i);
    const area=clamp(windows[i]/nominalSite);
    const plating=(open||!area)?0:p.plating/100*(1-local('missPct',i)/100);
    const z1k=4.8e6*Math.pow(1/24,plating);
    // Additional exposed lead beyond the nominal pickup area admits an
    // unwanted signal, like a neighboring aperture crossing this trace.
    const excess=Math.max(0,windows[i]-nominalSite);
    const hole=exposedStrip(p,trunks[i]);
    const access=neighborsWet[i]+excess+hole;
    const padWet=local('wetPct',i)/100*padUm2;
    const shunt=access/(z1k*nominalSite)+padWet/(4.8e6*nominalSite);
    // C[pF] = ε0[F/m] εr × 10^9 × A[µm²] / d[nm].
    const lowerArea=w.totalArea+nominalSite+padSizes[i][0]*padSizes[i][1];
    const upperArea=Math.max(0,w.wetArea+nominalSite*(1-area)-access);
    // A lifted bond disconnects the die capacitance, leaks and bridges
    // from this terminal. The fixture cable remains on the amplifier side.
    const diePf=.0088541878128*7.5*(lowerArea/p.bottomNm+upperArea/p.topNm);
    const parasiticPf=(joined>eps?diePf:0)+p.cablePf;
    if(w.open)flags.push(w.cut?'Edge severed':'Trace open');
    else if(w.clipped)flags.push('Sidewall clips trace');
    else if(local('neckUm',i))flags.push('Local neck loss');
    if(residueNm||local('siteFilmNm',i))flags.push('Nitride residue');
    if(!padFraction)flags.push('Pad covered');
    else if(!joined)flags.push('Lifted bond');
    else if(padFraction<.99999||local('liftPct',i))flags.push('Bond overlap lost');
    if(!area)flags.push('Site covered');
    else if(area<.99999)flags.push('Window reduced');
    if(excess>eps)flags.push('Excess wet area');
    if(neighborsWet[i])flags.push('Stray window access');
    if(hole>eps)flags.push('Passivation pinhole');
    if(padWet)flags.push('Seal leak');
    if(plating<1&&area&&!open)flags.push('Low plating');
    if(local('contactOhm',i))flags.push('Test contact');
    return {channel,seriesOhm,area,z1k,alpha:p.cpeAlpha,parasiticPf,open,flags,bridges:[],mutual:[],
      ...(shunt>0&&joined>eps?{leakOhm:1/shunt,leakAlpha:p.cpeAlpha}:{}),
      detail:{widthUm:w.width,sheetOhm,exposedUm2:windows[i],lengthUm:w.length,traceOhm,bondOhm,
        pinholeUm2:hole,mutualPf:0,
        padFraction,padUm2,joinedFraction:joined,residueNm:residueNm+local('siteFilmNm',i),metalAreaUm2:lowerArea,unwantedUm2:access+padWet,
        platingPct:100*plating,printedUm:opt.cd,stressMPa:beam.stress,deflectionUm:beam.deflection}};
  });
  coupleTraces(channels,p);
  let bridgeCount=0;
  const gaps=neighbors();
  for(const {from,to,gap} of gaps){
    const overlap=2*p.biasUm-gap;
    if(overlap<=eps)break;
    bridgeCount++;
    const disconnected=channels[from].detail.joinedFraction<=eps||channels[to].detail.joinedFraction<=eps;
    const ohm=sheetOhm/overlap;
    for(const [i,j] of [[from,to],[to,from]]){
      const c=channels[i];
      if(!c.flags.includes('Metal bridge'))c.flags.push('Metal bridge');
      if(disconnected)continue;
      c.bridges.push({to:j+1,ohm});
      if(!c.bridgeTo){c.bridgeTo=j+1;c.bridgeOhm=ohm;}
    }
  }
  // Compare only the two full-area endpoints. Never infer the phase or
  // amplifier floor from the noise value being used to check the model.
  for(const c of channels){
    const plated=c.detail.platingPct===100;
    if(c.open||c.area!==1||c.leakOhm||c.bridges.length||(!plated&&c.detail.platingPct!==0))continue;
    c.noiseReference={stage:plated?'plated':'unplated',meanUv:plated?3.5:4.5,sdUv:plated?.6:.4,phaseDeg:-90*c.alpha};
  }
  const good=channels.filter(c=>!c.open).map(c=>c.seriesOhm);
  const R=good.length?Math.round(Math.min(...good))+'–'+Math.round(Math.max(...good))+' Ω':'All paths open';
  return {channels,holds:hold,metrics:[
    ['Trace + joint',R],
    ['Metal gap',(gaps[0].gap-2*p.biasUm).toFixed(3)+' µm'],
    ['Dry opens',String(64-good.length)],
    ['Bridged pairs',String(bridgeCount)],
    ['Print width',opt.cd.toFixed(2)+' µm'],
    ['Film left',residueNm+' nm'],
    ['Support flex',beam.deflection.toFixed(3)+' µm'],
    ['Bending stress',beam.stress.toFixed(2)+' MPa']
  ],assumptions:[...sources]};
}
