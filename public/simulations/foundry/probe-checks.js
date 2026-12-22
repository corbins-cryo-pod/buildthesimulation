// Deliberately separate artwork-derived checks, logical topology and release claims.
import {channelMapping64D,artwork64D} from './cleanroom-64d-artwork.js';
function inside([x,y],poly){
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[i],[c,d]=poly[j];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
  }
  return hit;
}
export function registration(dx=0,dy=0,face='top'){
  return artwork64D.metalPolysUm.map((poly,i)=>{
    const m=channelMapping64D(i+1,face), [x,y]=m.siteUm,[u,v]=m.bondUm;
    return {...m,site:inside([x+dx,y+dy],poly),pad:inside([u+dx,v+dy],poly)};
  });
}
const cached={};
export function paths(line,face='top'){
  if(line.id==='03')return (cached[face]??=registration(0,0,face));
  const {id,branch,sites}=line;
  const n=id==='12'&&!sites?({g100:84,g150:59,g50:143,open50:143})[branch]:
    id==='07'?16:id==='04'?128:id==='05'?sites+1:id==='16'?96:sites;
  return Array.from({length:n},(_,i)=>{
    const channel=i+1;
    switch(id){
      case '01':case '16':{const k=id==='16'?i+1+(i>=8)+(i>=88):i;return {channel,cell:[Math.floor(k/10),k%10],type:'symbolic'};}
      case '02':case '09':return {channel,shank:id==='02'?1:Math.floor(i/1280)+1,site:id==='02'?i:i%1280,type:'physical site index'};
      case '04':return {channel,connector:1+Math.floor(i/32),position:1+i%32,net:i%32===31?'reference':i-Math.floor(i/32)+1};
      case '05':return {channel,net:i===sites?'actuator':'sense '+channel};
      case '06':return {channel,net:'disc '+channel,scaffoldReturn:false};
      case '07':return {channel,face:i<8?'A':'B',net:i%8===7?'grouped return':'active '+(1+i%8)};
      case '10':return {channel,row:Math.floor(i/(branch==='square'?32:16)),column:i%(branch==='square'?32:16)};
      case '11':return {channel,pin:sites===16?channel+8:channel,type:'populated position'};
      case '12':return {channel,type:sites?'wire':branch==='open50'?'groove':'lumen'};
      case '13':return {channel,type:'local-return pixel'};
      case '15':return {channel,type:branch==='oect'?(i?'drain':'source'):'passive site'};
      default:return {channel,type:'transparent path'};
    }
  });
}
export function evaluate(line,options={}){
  const {id,branch,sites}=line, {face='top',fault=0,bank=0}=options;
  const all=paths(line,face);
  // These selections exercise cardinality, not the manufacturer's switch matrix.
  const budget=['02','09'].includes(id)?384:all.length;
  const start=bank===1?all.length-budget:0;
  const sample=all.slice(start,start+budget);
  const affected=sample.filter(x=>x.channel===fault||x.site===false||x.pad===false);
  let detail='',basis='Logical identities only. No inferred manufacturer pinout or measured impedance.';
  switch(id){
    case '01':detail='100 symbolic labels · no fabricated leads';break;
    case '02':case '09':detail=budget+' of '+all.length+' site IDs · '+(bank?'last':'first')+' window';
      basis='Synthetic contiguous selection. Switch wiring and acquisition require the native bank model.';break;
    case '03':{
      const pins=new Set(all.map(x=>x.connectorPin)), amps=new Set(all.map(x=>x.amplifierZero));
      detail=pins.size+' pins · '+amps.size+' inputs · '+face+' face';
      basis='Each site and bond opening center is tested against its own reticle metal polygon. Pin and amplifier permutations are source-derived. No full-width enclosure or manufactured continuity follows.';
      if(pins.size!==64||amps.size!==64)throw Error('Invalid 64D mapping');
      break;
    }
    case '04':detail='4 × 31 sense · 4 shared reference paths';break;
    case '05':detail=sites+' sensing · 1 drive bus';break;
    case '06':detail='8 discs · no assumed scaffold return';break;
    case '07':detail='14 active · 2 grouped returns · 2 faces';break;
    case '10':detail=(branch==='square'?'32 × 32':'16 × 64')+' · two metal passes';break;
    case '11':detail=sites+' populated of 32 positions';break;
    case '12':detail=line.version+(branch==='open50'?' · no lid':sites?'':' · unwired');break;
    case '13':detail='7 local returns · predecessor only';break;
    case '15':detail=branch==='oect'?'Source and drain · gate external':'256 passive contact IDs';break;
    case '16':detail='96 symbolic outputs · 100 positions';break;
    case '17':detail=branch==='clear'?'4 transfers · 1 path':'Direct growth · 1 path';break;
  }
  const allBad=all.filter(x=>x.channel===fault||x.site===false||x.pad===false);
  const count=sample.length-affected.length;
  return {detail,basis,count,selected:sample.length,total:all.length,
    missing:allBad.map(x=>x.channel),inWindow:affected.map(x=>x.channel),
    ok:!allBad.length,summary:count+' / '+sample.length+' IDs'+(allBad.length?' · HOLD '+(affected.length?'':'outside window'):' · identity check')};
}
