import {utah,readout} from './specimens/utah.mjs';
import {inspectConnexus} from './specimens/connexus-bench.mjs';
import {connexus} from './specimens/connexus.mjs';
import {n1Bench} from './specimens/n1-bench.mjs';
import {neuralink} from './specimens/neuralink.mjs';
import {ultra,yeSurface} from './specimens/ultra.mjs';
import {showBench} from './specimens/ptnr-bench.mjs';
import {ptnrgrid,gridWindow} from './specimens/ptnrgrid.mjs';
import {panel3} from './specimens/stentrode-bench.mjs';
import {stentrode} from './specimens/stentrode.mjs';
import {neuropixels} from './specimens/neuropixels.mjs';
import {ultraPanel} from './specimens/ultra-panel.mjs';
import {coupon} from './specimens/coupon.mjs';
// One row per registration. Test fixtures never claim a device URL.
export const catalog = [
  {id:'BTSD-0004',title:'Neuropixels 1.0',create:neuropixels,device:true},
  {id:'BTSD-0001',title:'Utah Array · 1.5 mm',create:utah,device:true,field:'corner',overview:'full',readout,parameter:{key:'exposure',min:20,max:100,step:1,label:'Exposed length',units:'µm'}},
  {id:'BTSD-IMBCI-0010',title:'Connexus · 421',create:connexus,device:true,field:'edge',overview:'full',inspect:inspectConnexus},
  {id:'BTSD-0002',title:'Neuralink N1 · 2024',create:neuralink,mount:n1Bench,device:true,field:'contact',overview:'full'},
  {id:'BTSD-ACAD-0056',title:'Neuropixels Ultra',create:ultra,device:true,field:'array',overview:'probe',mode:'light',eyepiece:false,panel:ultraPanel},
  {id:'U-FIG1A',title:'Ultra · Ye Fig. 1A',create:yeSurface,device:false},
  {id:'BTSD-ACAD-0051',title:'PtNRGrid · 1,024',create:ptnrgrid,windowFor:gridWindow,showBench,device:true,field:'contact',overview:'array'},
  {id:'BTSD-0003',title:'Stentrode · 16 sites',create:stentrode,readoutPanel:panel3,device:true,field:'face',overview:'full'},
  {id:'TEST-01',title:'Test coupon',create:coupon,device:false}
];
