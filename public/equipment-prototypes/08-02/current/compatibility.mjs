// Source-artwork compatibility is separate from the dry Foundry registration.
// This is not a bond recipe, a material model or evidence of a physical bond.
import {artwork64D,channelMapping64D,source64D} from '../../../simulations/foundry/cleanroom-64d-artwork.js';
import {STOCKS} from './engine.mjs';
import {STOCK} from './device.mjs';

export function assess64D(channel,face='top'){
 const mapping=channelMapping64D(channel,face);
 if(!mapping)throw Error('Choose a physical 64D channel 1–64 and connector face.');
 const polygon=artwork64D.bondOpeningPolysUm[channel-1];
 // Source polygons are axis-aligned rectangular bond openings. Validate that
 // before treating their extents as aperture dimensions.
 const extents=[0,1].map(k=>[Math.min(...polygon.map(p=>p[k])),Math.max(...polygon.map(p=>p[k]))]);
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
  boardOpeningVerified:false,operationQualified:false,
  conclusion:impossible?'Teaching ribbon cannot fit the die opening at any in-plane orientation.':'Separate exact geometric fit check required.',
  boardNote:'The existing 64D Foundry board-side finger is illustrative; no independent exposed landing measurement is asserted.',
  allowed:'dry registration only'};
}
