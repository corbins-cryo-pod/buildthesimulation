import {neuropixels} from './specimens/neuropixels.mjs';
import {coupon} from './specimens/coupon.mjs';
// One row per registration. Test fixtures never claim a device URL.
export const catalog = [
  {id:'BTSD-0004',title:'Neuropixels 1.0',create:neuropixels,device:true},
  {id:'TEST-01',title:'Test coupon',create:coupon,device:false}
];
