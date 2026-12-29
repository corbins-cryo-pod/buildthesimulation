import {argusBench} from './specimens/argus-bench.mjs';
import {argus} from './specimens/argus.mjs';
import {leadBench} from './specimens/sensight-panel.mjs';
import {sensight} from './specimens/sensight.mjs';
import {biscPanel} from './specimens/bisc-panel.mjs';
import {bisc} from './specimens/bisc.mjs';
import {ci1032,ciWindow,ciPreset} from './specimens/ci1032.mjs';
import {ciPanel} from './specimens/ci1032-bench.mjs';
import {fineBench} from './specimens/fine-bench.mjs';
import {fine,fineView,finePreset,fineDetail,fineReadout} from './specimens/fine.mjs';
import {life} from './specimens/life.mjs';
import {lifePanel} from './specimens/life-panel.mjs';
import {neurogrid,neurogridDetail} from './specimens/neurogrid.mjs';
import {openPrima} from './specimens/prima-panel.mjs';
import {tracePrima} from './specimens/prima-bench.mjs';
import {prima,cropPrima} from './specimens/prima.mjs';
import {veithPanel} from './specimens/veith-bench.mjs';
import {veith} from './specimens/veith.mjs';
import {attachEdura} from './specimens/edura-panel.mjs';
import {edura} from './specimens/edura.mjs';
import {ngReadout} from './specimens/ng-bench.mjs';
import {time4h} from './specimens/time4h.mjs';
import {inspectTime} from './specimens/time4h-panel.mjs';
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
// primary: this instrument owns the device page, GLBs, site map and preview.
// atlasPreview: reuse the same stage on pages with a separate, linked inspector.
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
  {id:'BTSD-0006',title:'TIME-4H',create:time4h,atlasPreview:true,device:true,field:'edge',overview:'film',mode:'light',eyepiece:false,panel:inspectTime},
  {id:'BTSD-FDA-0016',title:'Argus II',create:argus,install:argusBench,device:true,primary:true,field:'landing',overview:'full'},
  {id:'BTSD-FDA-0002',title:'SenSight B33005',create:sensight,device:true,primary:true,field:'seam',overview:'full',accessory:leadBench},
  {id:'BTSD-ACAD-0050',title:'BISC · 256 × 256',create:bisc,device:true,primary:true,field:'array',overview:'full',owned:true,mountArray:biscPanel},
  {id:'BTSD-FDA-0012',title:'CI1032 · Slim Modiolar',create:ci1032,device:true,primary:true,field:'pair',siteField:'site',overview:'full',view:ciWindow,preset:ciPreset,bench:ciPanel,mode:'light',eyepiece:false},
  {id:'BTSD-PNI-0005',title:'FINE · 2013',create:fine,device:true,primary:true,field:'contact',overview:'full',view:fineView,preset:finePreset,detail:fineDetail,measure:fineReadout,cuffBench:fineBench,minNA:.03,eyepiece:false,tiltLimit:85},
  {id:'BTSD-PNI-0004',title:'LIFE · DIME 2015',create:life,device:true,primary:true,field:'contact',overview:'full',start:'first',eyepiece:false,mountWire:lifePanel},
  {id:'BTSD-ACAD-0003',title:'NeuroGrid · 256',create:neurogrid,detail:neurogridDetail,analysis:ngReadout,mode:'light',eyepiece:false,device:true,primary:true,field:'four',overview:'full'},
  {id:'BTSD-STUP-0004',title:'PRIMA · planar',create:prima,crop:cropPrima,inspectPixel:openPrima,trace:tracePrima,device:true,primary:true,field:'cluster',overview:'full',mode:'light',eyepiece:false},
  {id:'BTSD-PNI-0009-01',title:'Veith · mixed sieve',create:veith,device:true,primary:true,field:'pore',overview:'full',mountSieve:veithPanel},
  {id:'BTSD-ACAD-0007',title:'e-dura · 2015',create:edura,device:true,primary:true,field:'contact',overview:'full',attach:attachEdura,start:'both',eyepiece:false},
  {id:'TEST-01',title:'Test coupon',create:coupon,device:false}
];
