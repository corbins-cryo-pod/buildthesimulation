// Source-artwork compatibility is separate from the dry Foundry registration.
// This is not a bond recipe, a material model or evidence of a physical bond.
import {artwork64D,channelMapping64D,source64D} from '../../../simulations/foundry/cleanroom-64d-artwork.js';
import {STOCKS} from './engine.mjs';
import {STOCK,FEED_TOL_DEG} from './device.mjs';
import {STAGE_SETTLE_UM,MANUAL_TOUCH_SETTLE_UM} from './mechanism.mjs';
import {pcb64D} from './pcb64d-gerber-data.mjs';

const EPS=1e-8;
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
const ext=(ps,k)=>[Math.min(...ps.map(p=>p[k])),Math.max(...ps.map(p=>p[k]))];
const close=(a,b)=>Math.abs(a-b)<EPS;
const umRect=(center,size)=>center.map((c,i)=>[c-size[i]/2,c+size[i]/2]);
const dieX=ext(artwork64D.outlineUm,0);
const dieMid=(dieX[0]+dieX[1])/2;
const sides={L:[],R:[]};
artwork64D.bondPadCentersUm.forEach((p,i)=>sides[p[0]<dieMid?'L':'R'].push({channel:i+1,p}));
for(const list of Object.values(sides))list.sort((a,b)=>b.p[1]-a.p[1]);
const dieToBoardTranslation=[-dieMid,avg(pcb64D.landings.map(p=>p.centerUm[1]))-avg(artwork64D.bondPadCentersUm.map(p=>p[1]))];
const sourceAligned=pcb64D.source.commit===source64D.upstreamCommit&&pcb64D.source.pcbSha256===source64D.pcbSha256&&
 pcb64D.boardSizeUm.every((x,i)=>close(x,artwork64D.boardSizeMm[i]*1000))&&
 Object.values(sides).every(list=>list.length===32)&&
 sides.L.every(({channel},i)=>channel===i+1)&&sides.R.every(({channel},i)=>channel===64-i);
function transverselyProjectedFoot(stock,angleDeg){
 const theta=angleDeg*Math.PI/180;
 return Math.abs(stock.footLengthUm*Math.sin(theta))+Math.abs(stock.footWidthUm*Math.cos(theta));
}
function nominalBoardWitness(mapping,footprintUm){
 // Keep physical landing IDs separate from author channel numbering. This is a
 // symmetric no-rotation, unit-scale layout hypothesis, not an assembly pose.
 if(!sourceAligned)throw Error('Pinned 64D reticle/PCB source identities or registration conventions differ.');
 const {channel,face}=mapping,side=channel<=32?'L':'R';
 const i=sides[side].findIndex(c=>c.channel===channel);
 const entry=pcb64D.landings.find(x=>x.side===side&&x.row===i+1);
 const author=pcb64D.authorMap[channel-1];
 if(!entry||author.channel!==channel||author.authorConnector[face]!==mapping.connectorPin||
   author.intanZero[face]!==mapping.amplifierZero||entry.connectorRow!==32-i)
  throw Error('Exact 64D source map no longer agrees with the PCB design.');
 const copper=pcb64D.fingerAperture.sizeUm;
 const padRect=umRect(entry.centerUm,copper);
 const maskRect=umRect(pcb64D.maskOpening.centerUm,pcb64D.maskOpening.sizeUm);
 const fullyExposed=padRect.every(([lo,hi],k)=>lo>=maskRect[k][0]-EPS&&hi<=maskRect[k][1]+EPS);
 if(!fullyExposed)throw Error('Source PCB copper is not in its pinned mask opening.');
 const projectedDie=mapping.bondUm.map((x,k)=>x+dieToBoardTranslation[k]);
 const planVector=entry.centerUm.map((x,k)=>x-projectedDie[k]);
 const planSpan=Math.hypot(...planVector);
 const yaw=Math.atan2(Math.abs(planVector[1]),Math.abs(planVector[0]))*180/Math.PI;
 const wire=STOCKS['wire-25'],widthAtFeedTol=transverselyProjectedFoot(wire,FEED_TOL_DEG);
 const centeredClearance=(copper[1]-wire.footWidthUm)/2;
 const allowableAtFeedTol=(copper[1]-widthAtFeedTol)/2;
 const widthWithRegistration=transverselyProjectedFoot(wire,FEED_TOL_DEG+yaw);
 const allowanceWithRegistration=(copper[1]-widthWithRegistration)/2;
 const centerToleranceUm=copper.map(w=>Math.min(20,w/4));
 return {
  // Legacy boardOpeningVerified stays false: nominal artwork is not a
  // metrology result from a manufactured, mounted workpiece. The installed
  // Foundry mesh remains illustrative until it is explicitly migrated.
  boardArtworkVerified:true,
  boardNominal:{
   evidence:'design-source Gerber; first panel outline; no fabricated metrology',
   frame:pcb64D.coordinateFrame,landingId:entry.id,side,row:entry.row,sourcePanelCenterMm:entry.sourcePanelCenterMm,
   centerUm:entry.centerUm,copperSizeUm:copper,copperRectUm:padRect,copperAperture:pcb64D.fingerAperture.id,
   maskOpening:{...pcb64D.maskOpening,rectUm:maskRect,fullyExposed},
   connectorNumbering:{convention:'author PCB connector/headstage channel; not verified manufacturer pin orientation',authorNumber:mapping.connectorPin,intanZero:mapping.amplifierZero,manufacturerPin:null},
   nominalTrace:{sourceRegion:entry.traceSourceRegion,polygonUm:entry.tracePolygonUm,
    connectorRow:entry.connectorRow,connectorCenterUm:entry.connectorCenterUm,
    connectorSizeUm:pcb64D.connectorAperture.sizeUm,connectorAperture:pcb64D.connectorAperture.id,
    viaCenterUm:entry.viaCenterUm,viaSizeUm:pcb64D.viaAperture.sizeUm,viaAperture:pcb64D.viaAperture.id,
    drillCenterUm:entry.drillCenterUm,drillDiameterUm:pcb64D.viaAperture.drillDiameterUm,drillOffsetUm:entry.drillOffsetUm,
    bottomMatchesTop:true,bottomMatchScope:"D11 connector and D12 via-land coordinates match both faces; not whole trace polygons",platingMeasured:false,measuredContinuity:false},
   boardSizeUm:pcb64D.boardSizeUm,chosenBoardBoundaryWitness:pcb64D.chosenBoardBoundaryWitness,source:pcb64D.source},
  boardRibbonOrientationIndependentFailure:Math.min(...copper)<Math.min(...footprintUm)-EPS,
  registrationHypothesis:{
   status:'inferred symmetric planar registration; source relative geometry only',
   dieToBoardTranslationUm:[...dieToBoardTranslation],rotationDeg:0,scale:1,
   projectedDieCenterUm:projectedDie,planVectorUm:planVector,planSpanUm:planSpan,
   dieWidestBaseUm:dieX[1]-dieX[0],
   boardInnerCopperEdgeUm:Math.abs(entry.centerUm[0])-copper[0]/2,
   centeredDieToCopperGapUm:Math.abs(entry.centerUm[0])-copper[0]/2-(dieX[1]-dieX[0])/2,
   actualRegisteredPose:null,actualEndpointDeltaZUm:null,
   heightEvidence:{publishedSiliconDeviceLayerUm:21,publishedPcbFr4ThicknessUm:460,finish:'ENIG',dieAttachedWithEpoxy:true,
    actualCopperFinishHeightUm:null,actualAdhesiveThicknessUm:null,
    note:'The central mask-open strip has no top copper. Pad plane difference/sign depends on copper/finish height versus silicon, thin films and epoxy; FR4 or silicon thickness alone is not delta-Z.',
    source:'https://doi.org/10.1088/1741-2552/ab581a',sourceSection:'§§2.2,2.4'},
  },
  roundWireComparator:{
   status:'inert geometric comparator only, stock not enabled or qualified',
   assumedStockId:wire.id,assumedImprintUm:[wire.footLengthUm,wire.footWidthUm],nominalWireDiameterUm:wire.widthUm,
   alignmentDeg:0,centeredTransverseClearancePerSideUm:centeredClearance,
   feedToleranceDeg:FEED_TOL_DEG,projectedTransverseWidthAtToleranceUm:widthAtFeedTol,
   centeredClearanceAtFeedTolerancePerSideUm:allowableAtFeedTol,
   registrationHypothesisAxisAngleDeg:yaw,centeredClearanceWithRegistrationAndFeedTolerancePerSideUm:allowanceWithRegistration,
   currentCouponCenterToleranceUm:centerToleranceUm,currentCouponStageSettleToleranceUm:STAGE_SETTLE_UM,
   currentManualStageResidualToleranceUm:MANUAL_TOUCH_SETTLE_UM,
   currentCouponToleranceQualifies:false,
   oemAlternative:{
    status:'source-listed alternative tool, not the installed ribbon wedge or evidence of the actual 64D tool',
    manufacturerPart:'K&S 27795-1003-010',deweylPart:'TKSVD-1/16-750-45-CG-2025-M-A8D',
    sourceFootWidthUm:101.6,sourceFootWidthToleranceUm:5.08,sourceBondLengthUm:63.5,sourceHoleUm:50.8,
    wireNominalMil:1,wireMetal:'Au',feed:'vertical',holeAngleDeg:45,
    // The tool's physical width is not the assumed imprint width.
    toolVolumeClearanceQualified:false,imprintMeasured:false,
    sourceManual:'https://clara.nz/docs/hardware/Kulicke%20%26%20Soffa/4500-manual-2002-03.pdf#page=77',
    sourceToolCatalog:'https://www.deweyl.com/assets/pdfs/market_materials/print/Deweyl-Catalog-2019.pdf#page=55'},
   note:'Current generic alignment and rendered stage tolerances cannot guarantee this narrow nominal footprint margin. Actual wire deformation, tool volume and prior-wire clearance, nonplanar mounting and process calibration are unknown. The existing 15 µm coupon margin is vertical loop clearance, not a lateral pad allowance.'}
 };
}

export function assess64D(channel,face='top'){
 const mapping=channelMapping64D(channel,face);
 if(!mapping)throw Error('Choose a physical 64D channel 1–64 and connector face.');
 const polygon=artwork64D.bondOpeningPolysUm[channel-1];
 // Source polygons are axis-aligned rectangular bond openings. Validate that
 // before treating their extents as aperture dimensions.
 const extents=[0,1].map(k=>ext(polygon,k));
 const rectangle=polygon.length===4&&new Set(polygon.map(p=>p.join(','))).size===4&&
  polygon.every(p=>[0,1].every(k=>extents[k].includes(p[k])));
 if(!rectangle)throw Error('64D bond opening is no longer the verified rectangle.');
 const openingUm=extents.map(([lo,hi])=>hi-lo);
 const {footLengthUm,footWidthUm}=STOCKS[STOCK],footprintUm=[footLengthUm,footWidthUm];
 // Every projection of a rotated rectangle onto either axis is at least its
 // shorter side, since |sinθ|+|cosθ|≥1. This is an orientation-independent
 // necessary condition; a pass would still need exact endpoint/board checks.
 const impossible=Math.min(...openingUm)<Math.min(...footprintUm)-1e-9;
 return {kind:'dry-compatibility',channel,face,connectorPin:mapping.connectorPin,amplifierZero:mapping.amplifierZero,
  bondRecord:mapping.bondRecord,openingUm,footprintUm,source:source64D.sourceURL,
  sourceCommit:source64D.upstreamCommit,orientationIndependentFailure:impossible,
  boardOpeningVerified:false,operationQualified:false,measuredElectricalContinuity:false,bondCreated:false,conductiveEdge:null,
  conclusion:impossible?'Teaching ribbon cannot fit the die opening at any in-plane orientation.':'Separate exact geometric fit check required.',
  boardNote:'The nominal PCB copper and mask are now verified against the pinned source Gerber design. The installed Foundry board-side mesh is still illustrative; no as-built landing or mounted height measurement is asserted.',
  allowed:'dry registration only',
  ...nominalBoardWitness(mapping,footprintUm)};
}

