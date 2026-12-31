import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pcb64D} from '../public/equipment-prototypes/08-02/current/pcb64d-gerber-data.mjs';
import {assess64D} from '../public/equipment-prototypes/08-02/current/compatibility.mjs';
import {artwork64D,channelMapping64D,source64D} from '../public/simulations/foundry/cleanroom-64d-artwork.js';
import {STOCK,FEED_TOL_DEG} from '../public/equipment-prototypes/08-02/current/device.mjs';
import {STOCKS} from '../public/equipment-prototypes/08-02/current/engine.mjs';
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,[a,b]);
const source=name=>readFileSync(new URL('../docs/equipment-development/08-02-source/'+name,import.meta.url));
const span=(size,center)=>center.map((c,k)=>[c-size[k]/2,c+size[k]/2]);
const hash=(name,b)=>createHash(name).update(b).digest('hex');
const gitHash=b=>hash('sha1',Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]));
test('exact MIT source archives and generated nominal 64D PCB provenance are pinned, not inferred masks',()=>{
 const pcb=source('masmanidis-64ch-pcb.zip'),maps=source('masmanidis-electrode-maps.zip'),lic=source('MASMANIDIS-LICENSE.txt');
 assert.equal(pcb.length,824116);assert.equal(maps.length,94193);
 assert.equal(hash('sha256',pcb),'1c84020f2a96d9f899408ec499ba0124fa1215fe980ef4a6ef41212a6c4cd33f');
 assert.equal(gitHash(pcb),'9eeb5ea9ea5452a422ff715c1d0249e939a5dc68');
 assert.equal(hash('sha256',maps),'169ed58fc2859f4061dff158cd9b42da2acad9d0f5282e399d9e6c1ba45bb918');
 assert.equal(gitHash(maps),'66d6882441b41f6bee07de06916628fb3b24d608');
 assert.equal(hash('sha256',lic),'992965c9726422b130d7a58e7894dcfaef5f7e2aafc5141fc5512c6c3c64ee41');
 assert.equal(pcb64D.source.commit,source64D.upstreamCommit);
 assert.equal(pcb64D.source.pcbSha256,source64D.pcbSha256);
 assert.equal(pcb64D.source.electrodeMapsSha256,hash('sha256',maps));
 assert.equal(Object.keys(pcb64D.source.members).length,7);
 assert.equal(pcb64D.source.members['top_copper.gbr'].crc32,'a04b5c6b');
 assert.deepEqual(Object.fromEntries(Object.entries(pcb64D.source.members).map(([k,v])=>[k,v.crc32])),{'board_outline.gbr':'bc5da75c','bottom_copper.gbr':'8035edfc','bottom_solder_mask.gbr':'795d4974','drill.drl':'b238e329','readme.txt':'02225381','top_copper.gbr':'a04b5c6b','top_solder_mask.gbr':'0fc04c6c'});
 assert.deepEqual(pcb64D.boardSizeUm,[9380.4,20000.002]);assert.equal(pcb64D.panelOutlineCount,396);
 assert.deepEqual(pcb64D.panelOutlineSizeVariantsUm,[{sizeUm:[9380.4,20000.002],count:374},{sizeUm:[9380.4,20000.003],count:22}]);
 assert.equal(pcb64D.fingerAperture.id,'D17');assert.deepEqual(pcb64D.fingerAperture.sizeUm,[203.2,50.8]);
 assert.equal(pcb64D.maskOpening.id,'D18');assert.deepEqual(pcb64D.maskOpening.sizeUm,[1797,3770.229]);
 assert.match(pcb64D.maskOpening.polarity,/negative.*exposed/);
 assert.deepEqual(pcb64D.maskOpening.allFingerEdgeMarginsUm,{left:200,right:200,bottom:265.0295,top:304.7995});
 assert.deepEqual(pcb64D.chosenBoardBoundaryWitness,{
  "top_copper.gbr":{selectedFlashes:194,selectedRegions:64,selectedFlashOverhang:0,externalFlashOverlap:0,externalRegionBoundsOverlap:0},
  "bottom_copper.gbr":{selectedFlashes:130,selectedRegions:2,selectedFlashOverhang:0,externalFlashOverlap:0,externalRegionBoundsOverlap:0},
  "top_solder_mask.gbr":{selectedFlashes:67,selectedRegions:0,selectedFlashOverhang:0,externalFlashOverlap:0,externalRegionBoundsOverlap:0},
  "bottom_solder_mask.gbr":{selectedFlashes:66,selectedRegions:0,selectedFlashOverhang:0,externalFlashOverlap:0,externalRegionBoundsOverlap:0}});
 assert.equal(pcb64D.maskOpening.centralCopperFreeHalfWidthUm,495.3);assert.equal(pcb64D.maskOpening.nearestTraceHalfWidthUm,698.5);
 assert.ok(Object.isFrozen(pcb64D.landings[0].tracePolygonUm[0]));
});
test('64 physical landings and unique source trace/terminal/via/registered drill pairs, exact copper versus mask',()=>{
 const data=pcb64D.landings;assert.equal(data.length,64);
 for(const fn of [p=>p.id,p=>p.sourcePanelCenterMm.join(','),p=>p.traceSourceRegion,p=>p.connectorCenterUm.join(','),p=>p.viaCenterUm.join(','),p=>p.drillCenterUm.join(',')])assert.equal(new Set(data.map(fn)).size,64);
 const m=span(pcb64D.maskOpening.sizeUm,pcb64D.maskOpening.centerUm);
 for(const p of data){
  const l=p.side==='L';assert.equal(p.id,'PCB-'+p.side+String(p.row).padStart(2,'0'));
  near(p.centerUm[0],l?-596.9:596.9);near(p.centerUm[1],-330.2-(p.row-1)*101.6);
  p.sourcePanelCenterMm.forEach((x,k)=>near((x-pcb64D.panelOriginMm[k])*1000,p.centerUm[k]));
  assert.equal(p.connectorRow,33-p.row);near(p.connectorCenterUm[0],l?-855:855);near(p.connectorCenterUm[1],-6125.089-(p.connectorRow-1)*400);
  near(p.viaCenterUm[0],l?-372.6:372.6);near(p.viaCenterUm[1],p.connectorCenterUm[1]);
  assert.ok(p.drillOffsetUm<1.748);near(p.drillOffsetUm,Math.hypot(...p.drillCenterUm.map((x,k)=>x-p.viaCenterUm[k])),1e-8);
  assert.deepEqual(p.tracePolygonUm[0],p.tracePolygonUm.at(-1));
  const r=span(pcb64D.fingerAperture.sizeUm,p.centerUm);
  assert.ok(r.every(([a,b],k)=>a>=m[k][0]&&b<=m[k][1]));
 }
 assert.deepEqual(pcb64D.connectorAperture,{id:'D11',sizeUm:[660,220],bottomMatchesTop:true});
 assert.deepEqual(pcb64D.viaAperture,{id:'D12',sizeUm:[304.8,304.8],bottomMatchesTop:true,drillTool:'T01',drillDiameterUm:152.4,platingMeasured:false});
 assert.equal(pcb64D.otherDrill.tool,'T02');assert.equal(pcb64D.otherDrill.diameterUm,203.2);
});
test('both 64D faces preserve all prior identity/ribbon refusal and report exact nominal PCB routes, no bond or measured continuity',()=>{
 for(let ch=1;ch<=64;ch++){
  const old=channelMapping64D(ch,'top'),t=assess64D(ch,'top'),b=assess64D(ch,'bottom');
  assert.deepEqual(t.boardNominal.centerUm,b.boardNominal.centerUm);
  assert.equal(t.boardNominal.landingId,b.boardNominal.landingId);
  assert.equal(t.boardNominal.side,ch<=32?'L':'R');
  assert.equal(t.boardNominal.row,ch<=32?ch:65-ch);
  assert.equal(t.bondRecord,old.bondRecord);
  for(const r of [t,b]){
   const map=channelMapping64D(ch,r.face);
   assert.equal(r.sourceCommit,source64D.upstreamCommit);
   assert.equal(r.connectorPin,map.connectorPin);assert.equal(r.amplifierZero,map.amplifierZero);
   assert.equal(r.boardNominal.connectorNumbering.authorNumber,map.connectorPin);
   assert.equal(r.boardNominal.connectorNumbering.intanZero,map.amplifierZero);
   assert.equal(r.boardNominal.connectorNumbering.manufacturerPin,null);
   assert.equal(r.boardOpeningVerified,false);assert.equal(r.boardArtworkVerified,true);
   assert.deepEqual(r.boardNominal.copperSizeUm,[203.2,50.8]);assert.equal(r.boardNominal.maskOpening.fullyExposed,true);
   assert.equal(r.boardNominal.nominalTrace.bottomMatchesTop,true);assert.match(r.boardNominal.nominalTrace.bottomMatchScope,/D11 connector and D12 via-land coordinates.*not whole trace polygons/);assert.equal(r.boardNominal.nominalTrace.platingMeasured,false);
   assert.equal(r.boardNominal.nominalTrace.measuredContinuity,false);
   assert.deepEqual(r.footprintUm,[150,127]);assert.equal(r.orientationIndependentFailure,true);assert.equal(r.boardRibbonOrientationIndependentFailure,true);
   assert.equal(r.operationQualified,false);assert.equal(r.measuredElectricalContinuity,false);
   assert.equal(r.bondCreated,false);assert.equal(r.conductiveEdge,null);assert.equal(r.allowed,'dry registration only');
   assert.match(r.conclusion,/cannot fit/);assert.match(r.boardNote,/illustrative/);
   assert.equal(r.registrationHypothesis.actualRegisteredPose,null);assert.equal(r.registrationHypothesis.actualEndpointDeltaZUm,null);
   assert.equal(r.registrationHypothesis.heightEvidence.actualCopperFinishHeightUm,null);
   assert.equal(r.registrationHypothesis.heightEvidence.actualAdhesiveThicknessUm,null);
   near(Math.abs(r.registrationHypothesis.planVectorUm[0]),344.7525);
   assert.ok(Math.abs(r.registrationHypothesis.planVectorUm[1])<=.062000001);
   assert.ok(r.registrationHypothesis.planSpanUm>=344.7525-1e-8&&r.registrationHypothesis.planSpanUm<344.75251);
   near(r.registrationHypothesis.dieWidestBaseUm,713.635);near(r.registrationHypothesis.centeredDieToCopperGapUm,138.4825);
  }
  assert.equal(t.connectorPin,65-ch);assert.equal(b.connectorPin,ch);
 }
 assert.equal(assess64D(1,'top').amplifierZero,32);assert.equal(assess64D(1,'bottom').amplifierZero,31);
 assert.equal(assess64D(64,'top').amplifierZero,31);assert.equal(assess64D(64,'bottom').amplifierZero,32);
 assert.throws(()=>assess64D(65));assert.throws(()=>assess64D(1,'forward'));
});
test('round-wire comparator keeps model imprint separate from exact source tool width, insufficient current tolerances, no stock enablement',()=>{
 assert.equal(STOCK,'ribbon-25x127');
 const r=assess64D(1,'top'),w=r.roundWireComparator;
 assert.equal(w.assumedStockId,'wire-25');assert.deepEqual(w.assumedImprintUm,[STOCKS['wire-25'].footLengthUm,STOCKS['wire-25'].footWidthUm]);
 near(w.centeredTransverseClearancePerSideUm,7.9);
 assert.equal(w.feedToleranceDeg,FEED_TOL_DEG);near(w.projectedTransverseWidthAtToleranceUm,43.705633968359216);
 near(w.centeredClearanceAtFeedTolerancePerSideUm,3.5471830158203908);
 near(w.centeredClearanceWithRegistrationAndFeedTolerancePerSideUm,3.5418334810544607);
 assert.ok(w.currentCouponStageSettleToleranceUm>w.centeredTransverseClearancePerSideUm);
 assert.ok(w.currentCouponCenterToleranceUm[1]>w.centeredClearanceAtFeedTolerancePerSideUm);
 assert.equal(w.currentManualStageResidualToleranceUm,3);
 assert.equal(w.currentCouponToleranceQualifies,false);
 assert.equal(w.oemAlternative.manufacturerPart,'K&S 27795-1003-010');
 near(w.oemAlternative.sourceFootWidthUm,101.6);
 assert.ok(w.oemAlternative.sourceFootWidthUm>r.boardNominal.copperSizeUm[1]);
 assert.equal(w.oemAlternative.toolVolumeClearanceQualified,false);assert.equal(w.oemAlternative.imprintMeasured,false);
 assert.match(w.note,/vertical loop clearance, not a lateral/);
 assert.equal(r.registrationHypothesis.heightEvidence.publishedSiliconDeviceLayerUm,21);
 assert.equal(r.registrationHypothesis.heightEvidence.publishedPcbFr4ThicknessUm,460);
});

