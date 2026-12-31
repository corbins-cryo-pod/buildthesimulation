// Preparatory, source-derived 64D board inspection only. No instrument host,
// process reducer, saved traveler, stock, bond, physical seat, or route side effects.
import {artwork64D,source64D,channelMapping64D} from './cleanroom-64d-artwork.js';
import {pcb64D} from './cleanroom-64d-pcb-artwork.js';

const EPS=1e-8;
export const BOARD_FR4_UM=460;
const avg=xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
const bounds=(ps,k)=>[Math.min(...ps.map(p=>p[k])),Math.max(...ps.map(p=>p[k]))];
const finitePair=p=>Array.isArray(p)&&p.length===2&&Object.hasOwn(p,0)&&Object.hasOwn(p,1)&&Number.isFinite(p[0])&&Number.isFinite(p[1]);
const requirePair=p=>{if(!finitePair(p))throw new TypeError('Expected finite two-dimensional plan coordinate in µm.');return p;};
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
const ensure=(ok,message)=>{if(!ok)throw new Error(message);};

ensure(pcb64D.schema==='bts.masmanidis.64d.nominal-pcb.v1'&&pcb64D.units==='um'&&pcb64D.source.commit===source64D.upstreamCommit&&pcb64D.source.pcbSha256===source64D.pcbSha256,'PCB and die source identities disagree.');
ensure(pcb64D.landings.length===64&&pcb64D.authorMap.length===64&&pcb64D.boardSizeUm.every((x,i)=>Math.abs(x-artwork64D.boardSizeMm[i]*1000)<EPS),'Pinned nominal board/reticle dimensions disagree.');
const extentX=bounds(artwork64D.outlineUm,0),dieMid=(extentX[0]+extentX[1])/2;
const translation=freeze([-dieMid,avg(pcb64D.landings.map(p=>p.centerUm[1]))-avg(artwork64D.bondPadCentersUm.map(p=>p[1]))]);
const dieSides={L:[],R:[]};
artwork64D.bondPadCentersUm.forEach((p,i)=>dieSides[p[0]<dieMid?'L':'R'].push({channel:i+1,p}));
for(const list of Object.values(dieSides))list.sort((a,b)=>b.p[1]-a.p[1]);
ensure(dieSides.L.length===32&&dieSides.R.length===32&&dieSides.L.every((r,i)=>r.channel===i+1)&&dieSides.R.every((r,i)=>r.channel===64-i),'Unexpected die channel order.');
const landingById=new Map(pcb64D.landings.map(r=>[r.id,r]));
ensure(landingById.size===64,'Duplicate physical landing ID.');

export const sourceDry64D=freeze({
 schema:'bts.masmanidis.64d.source-dry-view.v1',sourceCommit:source64D.upstreamCommit,pcbSha256:pcb64D.source.pcbSha256,reticleSha256:source64D.reticleSha256,
 units:'um',displayFrame:'Foundry reticle plan: +display X=reticle Z; +display Z=−reticle X; mesh coordinates metres; substrate nominal top is display Y=0.',
 pcbFrame:pcb64D.coordinateFrame,dieToBoardTranslationUm:translation,
 registration:'Inferred symmetric planar registration, zero rotation/unit scale. Not measured mounted pose.',actualRegisteredPose:null,actualEndpointDeltaZUm:null,
 nominalFr4ThicknessUm:BOARD_FR4_UM,publishedSiliconDeviceLayerUm:21,actualBoardThicknessUm:null,copperFinishHeightUm:null,adhesiveThicknessUm:null,solderMaskThicknessUm:null,
 materialSource:'Yang et al. J Neural Eng 17:016036 §2.4',materialSourceUrl:'https://doi.org/10.1088/1741-2552/ab581a',nominalFr4Finish:'ENIG',
 coverage:{complete:false,sourceArtworkComplete:true,includes:['first selected board outline','all selected top and bottom copper flashes and filled polygons','all selected negative top and bottom mask openings','64 D17 top landings, exact trace regions, D11 connector lands and D12 via lands','64 T01 source drill cuts and T02 source drill'],omits:['measured copper/ENIG/soldermask thickness or physical via tenting','connector body or manufacturer pin orientation','measured fabrication/adhesive/placement','via plating','bond wires and actual mounted die']},
 scope:'Source-backed nominal plan inspection, complete selected four-layer source artwork; not a complete manufactured PCB or mounted assembly. No actual seat, process operation, connectivity, qualification, or saved workpiece mutation.',
 operationQualified:false,boardOpeningVerified:false,measuredElectricalContinuity:false,bondCreated:false,conductiveEdge:null,seatQualified:false,allowed:'dry source inspection only',
});

// One reversible inferred planar registration. These return two plan coordinates,
// never a three-dimensional contact location or an invented vertical separation.
export function dieToPcbPlanUm(p){const [x,z]=requirePair(p);return [x+translation[0],z+translation[1]];}
export function pcbToDiePlanUm(p){const [x,y]=requirePair(p);return [x-translation[0],y-translation[1]];}
export function dieToDisplayPlanUm(p){const [x,z]=requirePair(p);return [z,-x];}
export function displayToDiePlanUm(p){const [x,z]=requirePair(p);return [-z,x];}
export function pcbToDisplayPlanUm(p){return dieToDisplayPlanUm(pcbToDiePlanUm(p));}
export function displayToPcbPlanUm(p){return dieToPcbPlanUm(displayToDiePlanUm(p));}

export function nominal64DPlanPair(channel,face='top'){
 if(!Number.isInteger(channel)||channel<1||channel>64||!['top','bottom'].includes(face))return null;
 const map=channelMapping64D(channel,face),side=channel<=32?'L':'R',row=side==='L'?channel:65-channel;
 const id='PCB-'+side+String(row).padStart(2,'0'),landing=landingById.get(id),author=pcb64D.authorMap[channel-1];
 ensure(map&&landing&&author.channel===channel&&author.authorConnector[face]===map.connectorPin&&author.intanZero[face]===map.amplifierZero,'Pinned physical landing and author map disagree.');
 const die=dieToDisplayPlanUm(map.bondUm),board=pcbToDisplayPlanUm(landing.centerUm),vector=board.map((x,k)=>x-die[k]);
 return freeze({kind:'source-dry-nominal-plan-pair',channel,face,physicalLandingId:id,sourceRegion:landing.traceSourceRegion,authorConnectorChannel:map.connectorPin,intanAcquisitionZero:map.amplifierZero,manufacturerPin:null,
  sourceCommit:sourceDry64D.sourceCommit,pcbSha256:sourceDry64D.pcbSha256,reticleSha256:sourceDry64D.reticleSha256,dieReticleUm:[...map.bondUm],boardPcbUm:[...landing.centerUm],dieDisplayUm:die,boardDisplayUm:board,
  planVectorUm:vector,planSpanUm:Math.hypot(...vector),planMidpointUm:die.map((x,k)=>(x+board[k])/2),inferredPlanYawRad:Math.atan2(vector[1],vector[0]),
  dieToBoardTranslationUm:translation,actualRegisteredPose:null,actualEndpointDeltaZUm:null,operationQualified:false,boardArtworkVerified:true,boardOpeningVerified:false,measuredElectricalContinuity:false,bondCreated:false,conductiveEdge:null,seatQualified:false,allowed:'dry source inspection only'});
}

// Explicit caller-scoped source-dry receipt, not proof of physical seating
// or authority to mutate the caller's workpiece. No operation is performed.
export function inspectNominal64DPlanPair({serial,revision,channel,face='top'}={}){
 if(typeof serial!=='string'||!serial||serial.length>160||!Number.isSafeInteger(revision)||revision<0)throw Error('Choose the existing carrier identity and revision.');
 const pair=nominal64DPlanPair(channel,face);
 if(!pair)throw Error('Choose a physical 64D channel 1–64 and source connector face.');
 return freeze({...pair,parent:{serial,revision},parentIdentityVerified:false,receiptScope:'Caller-supplied carrier identity for nominal dry comparison only; no seat or state change.'});
}
