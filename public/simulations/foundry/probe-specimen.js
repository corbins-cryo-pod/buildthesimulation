// One specimen, derived from the current serial's committed operations. A
// pending trim belongs to the scope forecast only. Never put an unmade film
// on the microscope slide or copy a second mutable device into a save.
import {forecast,validWear} from './physics.js';
import {terminal,electrical,dryConductor} from './physics-ac.js';
import {artwork64D} from './cleanroom-64d-artwork.js';
import {etched64} from './physics-64d.js';
import {paths} from './probe-checks.js';
import {utahReference} from './cleanroom-utah-3d.js';
import {cuffSite,timeSite,scaffoldSite} from './cleanroom-device-profiles-3d.js';
import {meshSite,gridSpec,wangCoupon} from './probe-solids.js';

const finite=x=>Number.isFinite(x)?x:null;
const area=d=>Math.PI*d*d/4;
const copy=vertices=>vertices.map(v=>v.slice());

// Each row is [added at, material or component, removed at]. The route's
// own documented stack defines identity and the solver supplies actual trims.
// The names refer to the synthetic workpiece, including external handoffs.
function stack(line,p,c){
  const n=line.branch;
  switch(line.id){
    case '01':return [[0,'Silicon'],[2,'Glass rear fill']];
    case '16':return [[0,'Silicon'],[3,'Glass rear fill']];
    case '02':return [[1,'SOI silicon'],[4,'Isolation oxide'],[8,'CMOS aluminium interconnects'],
      [9,'Stress balance film'],[12,'TiN · '+c.detail.tinNm+' nm'],[13,'Contact protection'],[18,'Flex headstage']];
    case '03':return [[1,'Silicon · '+p.siliconUm+' µm'],[1,'Buried oxide',11],[1,'Handle silicon',10],
      [2,'Lower SiNₓ · '+p.bottomNm+' nm'],[3,'Lower Ti · 10 nm'],[3,'Au · '+p.goldNm+' nm'],
      [3,'Upper Ti · 10 nm'],[5,'Upper SiNₓ · '+p.topNm+' nm'],[6,'Opening mask',7],
      [9,'Temporary support',12],[13,'PCB'],[14,'Bond wires'],[15,'Encapsulant'],
      ...(p.plating>0?[[16,'Au interface treatment · '+p.plating+'%']]:[])];
    case '04':return [[1,'Silicon',12],[12,'Retained silicon island'],[3,'Lower PI · '+p.base+' µm'],
      [4,n==='rigid'?'Oxide landing':'PI landing'],[5,'Ti · 20 nm'],[5,'Au · '+p.au+' nm'],
      ...(p.plate?[[6,'Local Au · '+p.plate+' µm']]:[]),[8,'Upper PI · '+p.top+' µm'],
      [13,'Four connectors'],[14,'Protected connector bases']];
    case '05':return [[2,'Silicon carrier',7],[2,'Parylene C · '+p.base+' µm'],[3,'Ti · 10 nm'],
      [3,'Au · '+p.gold+' nm'],[4,'Upper parylene C'],[5,'Sacrificial parylene',6],
      [6,'PEDOT:PSS sites'],[8,'FFC and anisotropic conductive film'],[9,'PPy(DBS) actuator']];
    case '06':return [[1,'Nitinol scaffold'],[2,'Platinum discs'],[3,'Insulated Pt/W wires']];
    case '07':return [[2,'Silicon carrier',8],[3,'Lower polyimide'],[4,'SiC'],[4,'Pt · '+p.pt+' nm'],
      [5,'Upper polyimide'],[7,'Iridium oxide'],[10,'Ceramic interconnect'],[11,'MP35N cable'],[12,'Strain relief']];
    case '09':return []; // Digital comparison, no fabricated material
    case '10':return [[1,'Glass carrier',14],[2,'Micro-90',14],[3,'Parylene C · '+p.base+' µm'],
      [5,'Cr/Au pass A · 10/'+p.a+' nm'],[7,'Cr/Au pass B · 10/'+p.b+' nm'],
      [9,'Pt–Ag alloy',15],[9,'Ti contact cap',13],[10,'Upper parylene C · '+p.top+' µm'],
      [11,'Ti hard mask',13],[15,p.porosity===100?'Pt-rich nanorods':'Partially dealloyed Pt–Ag'],
      [16,'Silver epoxy and extender PCB']];
    case '11':return [[1,'Silicon carrier',7],[2,'Sacrificial Ni',7],[3,'SU-8 · '+p.base+' µm'],
      [4,'Cr/Au · '+p.au+' nm Au'],[5,'Cr/Pt sites'],[6,'Upper SU-8']];
    case '12':return [[2,'Glass support',11],[2,'PDMS floor'],[4,'SU-8 · '+p.height+' µm'],
      ...(n==='open50'?[]:[[7,'PAA and cap support',10],[7,'PDMS roof']]),
      ...(line.sites?[[13,'Insulated 304 stainless steel wires']]:[])];
    case '13':return [[1,'Silicon · '+p.silicon+' µm'],[1,'Buried oxide and handle',13],[2,'Oxide mask',8],
      [4,'Oxide liner · '+p.liner+' nm'],[4,'Polysilicon isolation fill'],[6,'n⁺ region'],[7,'p⁺ region'],
      [8,'Optical oxide · '+p.arcOxide+' nm'],[9,'Ti/Pt'],[10,'SiNₓ · '+p.nitride+' nm'],[12,'Iridium oxide']];
    case '15':return [[1,'Temporary support',6],[2,'Parylene C · '+p.base+' µm'],...(n==='oect'?
      [[3,'Ti/Au terminals'],[4,'PEDOT:PSS · '+p.polymer+' nm'],[5,'Upper parylene C']]:
      [[3,'Ti/Pt/Au · 10/150/'+p.au+' nm'],[4,'Upper parylene C'],[5,'PEDOT:PSS sites']])];
    case '17':return n==='clear'?[[1,'Silicon carrier',10],[2,'Parylene C · 15 µm'],[3,'Cr/Au · 10/'+p.au+' nm'],
      ...[1,2,3,4].map(i=>[3+i,'Graphene transfer '+i]),[8,'Sacrificial oxide',11],[9,'Upper parylene C · 10 µm']]:
      [[1,'Fused silica'],[2,'Mo · '+p.mo+' nm',11],[2,'Ti marker',3],[4,'Multilayer graphene'],
       [5,'Ti/Al cap',10],[6,'Outside Ti/Au'],[6,'Ti clamp film',10],[7,'Parylene C'],[11,'Mo under covered leads'],[12,'PCB']];
    default:return [];
  }
}
function geometry(line,n,p,c,full){
  const x=line.steps[Math.max(0,n-1)],next=line.steps[n],feature=x.surfaceFeatures||{};
  const shape=(n?x.outgoingShape:null)||next?.workpieceShape||x.workpieceShape||
    ({'05':'cuff','06':'scaffold','07':'flex','12':'channel strip','13':'die'}[line.id]??'unknown');
  const g={shape,sizeMm:finite(next?.sizeMm??(shape===x.workpieceShape?x.sizeMm:null)),widthUm:null,thicknessNm:null};
  if(line.id==='03'){
    if(n>=1)g.siliconUm=p.siliconUm;
    if(n>=2)g.bottomNm=p.bottomNm;
    if(n>=3)g.thicknessNm=p.goldNm;
    if(n>=4)g.widthUm=Math.max(0,c.detail.widthUm);
    if(n>=5)g.topNm=p.topNm;
    if(n>=6)g.offsetUm=[p.dxUm,p.dzUm];
    if(n>=7){g.siteFilmNm=p.siteFilmNm;g.siteFilmId=p.targets.siteFilmNm;}
    if(n>=8)g.sideUm=p.sideUm;
    if(full){
      const a=artwork64D;
      if(n>=4)g.metalPolysUm=etched64(p.biasUm);
      if(n>=6)Object.assign(g,{siteOpeningUm:[c.detail.printedUm,c.detail.printedUm],
        bondOpeningPolysUm:a.bondOpeningPolysUm.map(copy),bondPadCentersUm:copy(a.bondPadCentersUm)});
      if(n>=8)g.outlineUm=copy(a.outlineUm);
      if(n>=13)g.boardSizeMm=a.boardSizeMm.slice();
    }
  }else if(line.id==='02'){
    if(n>=12)g.thicknessNm=c.detail.tinNm;
    if(n>=14&&full)g.outlineUm=copy(feature.outlineUm);
    if(n>=15)g.siliconUm=c.detail.thicknessUm;
  }else{
    const film={
      '04':[5,p.au,c.detail.widthUm],'05':[3,p.gold,p.width],'07':[4,p.pt,10],
      '10':[5,p.a+(n>=7?p.b:0),c.detail.widthUm],'11':[4,p.au,Math.max(0,3.2-2*p.bias)],
      '15':[3,line.branch==='passive'?150+p.au:null,c.detail.widthUm]
    }[line.id];
    if(film&&n>=film[0]){g.thicknessNm=finite(film[1]);g.widthUm=finite(film[2]);}
  }
  if(line.id==='12'){
    // Keep the two surface records distinct. Preparation alone cannot
    // change groove depth, close a lumen or promise an adhesive strength.
    g.floorPrepared=n>=3;
    g.capPrepared=line.branch!=='open50'&&n>=8;
    g.laminated=g.capPrepared&&n>=9;
    if(n>=4)g.wallHeightUm=p.height;
    if(n>=6)g.clearHeightUm=c.detail.heightUm;
  }
  if(line.id==='05'||line.id==='07')g.frame='Flat layout before bending';
  if(line.id==='06')g.frame='Developed surface of nominal 3 mm scaffold';
  return g;
}

// Positions are in the layout frame in µm. Retain null when the design only
// supplies a net identity. In particular, do not invent a pin grid for leads.
function layout(line,path,c){
  const d=c.detail,i=c.channel-1;
  switch(line.id){
    case '01':case '16':{
      const {pitchUm,columns,rows}=utahReference;
      return [(path.cell[1]-(columns-1)/2)*pitchUm,(path.cell[0]-(rows-1)/2)*pitchUm,d.crownAreaUm2];
    }
    case '02':return [...line.steps.at(-1).surfaceFeatures.sitesUm[i],144*c.area];
    case '03':return [...path.siteUm,d.exposedUm2];
    case '04':return [d.xUm,d.yUm,d.diameterUm?area(d.diameterUm)*c.area:null];
    case '05':{
      if(i>=line.sites)return []; // Actuator bus
      const {x,z}=cuffSite(i,line.sites);
      return [1000*x,1000*z,area(32)*c.area];
    }
    case '06':{
      const {angle,z}=scaffoldSite(i);
      return [1500*angle,1000*z,d.areaMm2*1e6];
    }
    case '07':{
      if(i%8===7)return [null,null,d.accessUm2]; // Distributed common return
      const {x,z}=timeSite(i<8?0:1,i%8);
      return [1000*x,1000*z,d.accessUm2];
    }
    case '10':{
      const pitch=gridSpec(line.branch)[3]*1000;
      return [path.row*pitch,path.column*pitch,area(30)*c.area];
    }
    case '11':{
      const {x,tip}=meshSite(i,line.sites);
      return [x,tip,area(20)*c.area];
    }
    case '13':{
      const {pixels,activeDiameterUm}=wangCoupon(Number(line.branch));
      return [pixels[i].x,pixels[i].y,area(activeDiameterUm)];
    }
    case '15':return [d.xUm,d.yUm,d.activeUm2];
    case '17':return [0,0,area(d.diameterUm)*c.area];
    default:return [];
  }
}
function contact(line,model,path,c){
  const [xUm,yUm,areaUm2]=layout(line,path,c);
  const ac=terminal(model.net,c.channel),kind=line.id==='07'&&c.channel%8===0?'reference':c.kind||'electrode';
  const {widthUm,thicknessNm}=geometry(line,line.total,model.p,c,false);
  const measurable=dryConductor(c);
  return {id:c.channel,widthUm,thicknessNm,xUm:finite(xUm),yUm:finite(yUm),areaUm2:finite(areaUm2),kind,
    seriesOhm:!measurable||c.open?null:finite(c.seriesOhm),impedanceOhm:finite(ac?.impedanceOhm),
    phaseDeg:finite(ac?.phaseDeg),open:!!c.open,flags:c.flags.slice(),exposure:finite(c.area),
    gain:finite(ac?.gain),connectorPin:path.connectorPin??null,amplifierZero:path.amplifierZero??null};
}
function data(line,s,n,wear,channel=s.physics.channel){
  const rec=s.history[n-1],physics=rec?.fabrication||{values:{},targets:{}};
  const model=forecast(line,{physics:{...physics,wear},face:s.face,bank:s.bank});
  const c=model.channels[channel-1];
  const layers=stack(line,model.p,c).filter(([at])=>at<=line.total);
  const materials=layers.filter(([at,,remove])=>at<=n&&!(remove<=n)).map(l=>l[1]);
  return {model,c,materials,layers};
}
// Derive each log entry from its own immutable filing. These are projections
// through the remaining design, not measurements of unmade contacts. Wear
// belongs to later use, so it is deliberately excluded from this timeline.
export function processEvidence(line,s,ordinal=s.history.length){
  if(!Number.isInteger(ordinal)||ordinal<1||ordinal>s.history.length)return null;
  const rec=s.history[ordinal-1],channel=rec.channel??s.physics.channel;
  const {model,c,materials,layers}=data(line,{...s,face:rec.face,bank:rec.bank},ordinal,null,channel);
  const address=paths(line,rec.face)[channel-1];
  return {serial:s.serial,ordinal,materials,
    added:layers.filter(([at])=>at===ordinal).map(l=>l[1]),
    removed:layers.filter(([,,end])=>end===ordinal).map(l=>l[1]),
    geometry:geometry(line,ordinal,model.p,c,false),
    origin:rec.instrument?.kind??rec.mode,
    basis:!rec.fabrication?'Legacy defaults':ordinal<line.total?'Endpoint projection from filed layers':'As fabricated before wear',
    forecast:{...contact(line,model,address,c),flagged:model.alerts,bridges:model.net.edges.length,hz:1000}};
}

export function specimen(line,s){
  const n=s.history.length,finished=n===line.total,wear=s.physics.wear;
  const {model,c,materials}=data(line,s,n,wear),map=paths(line,s.face);
  const contacts=finished?model.channels.map((row,i)=>contact(line,model,map[i],row)):[];
  const defects=new Set();
  for(const row of contacts){
    for(const flag of row.flags)defects.add(flag);
    if(row.open)defects.add('Open path');
  }
  return {serial:s.serial,key:line.key,label:line.label,channel:c.channel,revision:wear?.revision??0,
    completed:n,finished,face:s.face,bank:s.bank,hz:1000,materials,defects:[...defects].slice(0,32),
    geometry:geometry(line,n,model.p,c,true),contacts,
    wear:{serial:s.serial,key:line.key,revision:wear?.revision??0,contacts:wear?.contacts.map(t=>({...t}))??[]}};
}

// Merge a cumulative lab wear report once, without changing historical trials,
// restoring a broken connection or applying another serial's returned carrier.
export function applyWear(line,s,wear){
  if(s.history.length!==line.total||s.physics.down||s.running||s.preview||!validWear(line,s.serial,wear))return false;
  const prior=s.physics.wear;
  if(wear.revision<=(prior?.revision??0))return false;
  const byId=new Map(ownRows(wear).map(x=>[x.id,x]));
  for(const old of prior?.contacts??[]){
    const next=byId.get(old.id);
    if(!next||next.addedOhm<old.addedOhm||(old.open&&!next.open))return false;
  }
  const {channels}=forecast(line,s);
  if([...byId].some(([i])=>!electrical(channels[i-1])))return false;
  s.physics.wear={serial:s.serial,key:line.key,revision:wear.revision,contacts:[...byId.values()].sort((a,b)=>a.id-b.id)};
  return true;
}
function ownRows(wear){
  return wear.contacts.map(({id,addedOhm,open})=>({id,addedOhm,open}));
}
