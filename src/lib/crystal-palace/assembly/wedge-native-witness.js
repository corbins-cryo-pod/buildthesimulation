// Typed dry inspection of the actual Phase III attached die. This is NOT
// a wire operation, source of synthetic strength, or change to the carrier.
import {review,solids} from '../foundry/pattern.js';

const stockFootUm=Object.freeze([150,127]); // exact current teaching ribbon contract
const nominal=[[-400,120],[400,120],[-400,-120],[400,-120]];
const finite=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const invalid=reason=>({kind:'phase-iii-dry-compatibility',stationId:'08-02',ok:false,
  parent:null,bondCreated:false,conductiveEdge:null,operationQualified:false,reason});
function pairIndex(i){return Number.isInteger(i)&&i>=0&&i<4;}
export function inspectPhaseWedge(bench,{pad,terminal,held=[]}={}){
  const p=bench?.assembly, t=p?.tools?.['08-02'];
  pad??=t?.pad;terminal??=t?.net;
  if(!p||!Number.isSafeInteger(p.rev)||!p.serial||bench.locations?.pkg!=='08-02'||
    held.includes('pkg')||!p.attached||p.sealed)
    return invalid('Seat the same open, attached Phase III carrier at 08-02.');
  const pattern=p.pattern,w=bench.wafers?.[p.source],a=p.attach;
  if(!w||w.serial!==p.wafer||w.rev!==p.drawing||JSON.stringify(w.pattern)!==JSON.stringify(pattern)||
    !pattern||!review(pattern.design).ok||!finite(pattern.dx,-160,160)||
    !finite(pattern.dy,-160,160)||!finite(pattern.bias,-7,12)||!finite(pattern.nm,1,10000)||
    !a||!['08-04','08-05'].includes(a.id)||!Number.isInteger(a.turn)||!Number.isInteger(p.cutTurn)||
    a.turn<0||a.turn>3||p.cutTurn<0||p.cutTurn>3||(a.turn+p.cutTurn)%4||
    !finite(a.x,-4,4)||!finite(a.y,-4,4))
    return invalid('The die source, lithographic geometry or attach pose is not verified. No route is qualified.');
  const square=70+pattern.bias,shapes=solids(pattern);
  // The blue 110 µm drawing guide is not a metal opening; identify the
  // actual metal pad rectangles in the same wafer solids used by the solver.
  const pads=nominal.map(([x,y],i)=>{
    const box=shapes.find(s=>s.kind==='box'&&s.x===x+pattern.dx&&s.y===y+pattern.dy&&s.w===square&&s.h===square);
    if(!box)return null;
    return {padId:'P'+(i+1),sourceCenterUm:[box.x,box.y],
      packageCenterUm:[box.x+a.x,box.y+a.y],sizeUm:[box.w,box.h],
      metalThicknessNm:pattern.nm};
  });
  if(pads.some(q=>!q))return invalid('The selected die metal rectangle could not be located.');
  const selected=pairIndex(pad)?pads[pad]:null;
  const paired=!!selected&&pairIndex(terminal);
  const impossible=paired?Math.min(...selected.sizeUm)<Math.min(...stockFootUm):null;
  return {
    kind:'phase-iii-dry-compatibility',stationId:'08-02',ok:false,
    parent:{serial:p.serial,revision:p.rev,waferSerial:p.wafer,waferRevision:p.drawing,
      source:p.source,cutTurn:p.cutTurn,attach:{...a},pattern:structuredClone(pattern)},
    selectedPad:selected?.padId??null,terminal:pairIndex(terminal)?'N'+(terminal+1):null,pads,
    footprintUm:[...stockFootUm],openingUm:selected?[...selected.sizeUm]:null,
    orientationIndependentFailure:impossible,terminalOpeningVerified:false,
    endpointHeightVerified:false,bondCreated:false,conductiveEdge:null,operationQualified:false,
    reason:!paired?'Select the actual die pad and package terminal. The four modeled die pads are shown at true scale.':impossible?'The 150 × 127 µm teaching ribbon cannot fit the modeled '+square+
      ' µm square die pad at any in-plane angle. The package terminal aperture and relative bond heights are not qualified.':'Exact pad/terminal fit and noncoplanar setup still need qualification.',
    allowed:'dry registration only'
  };
}
// Reuse the existing source-backed 64D assessment, not synthetic Phase III
// pads. Supply the actual carrier identity/selection from the traveler.
export function inspect64DWedge({serial,revision,channel,face},assess64D){
  if(typeof serial!=='string'||!serial||!Number.isSafeInteger(revision)||revision<0||
    !Number.isInteger(channel)||channel<1||channel>64||!['top','bottom'].includes(face))
    throw Error('Select the actual 64D carrier, channel and face.');
  const receipt=assess64D(channel,face);
  if(receipt.channel!==channel||receipt.face!==face||receipt.operationQualified!==false||
    receipt.allowed!=='dry registration only')throw Error('Invalid 64D dry receipt.');
  return {...receipt,stationId:'08-02',parent:{serial,revision},bondCreated:false,conductiveEdge:null};
}
