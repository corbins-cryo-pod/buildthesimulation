// Second-pass connector audit. A named native mouth and a matching room
// geometry are distinct from a supported passive-bench signal model. No
// descriptor in this supplemental documentation cohort drives a simulation.
const gamry='https://www.gamry.com/assets/Uploads-v2/Reference-600%2BOperators-Manual-v6.5.pdf#page=55';
const keysight='https://helpfiles.keysight.com/csg/NA520xA/Rear_Panel/XRtour.htm';
const am='https://www.a-msystems.com/pub/manuals/2100manual.pdf#page=5';
const tdt='https://www.tdt.com/files/manuals/hardware/RZ6.pdf#page=10';
const training='/equipment/16-13/reference-plan.json';
const vector=(...v)=>Object.freeze(v);
const align=([cell,offset])=>Object.freeze({cell,offset:vector(...offset)});
export const BNC_AUX_REGISTRATIONS=Object.freeze({
  '09-01':align(['cell-52',[-.086,0,-.09825]]),
  '09-08':align(['cell-42',[0,0,-.0792]]),
});
const documentary='Modeled connector location only. No passive-bench signal path or validation of a real hookup.';

function build(deviceId,deviceName,file,source,rows) {
  const {cell,offset}=BNC_AUX_REGISTRATIONS[deviceId];
  return Object.freeze(rows.map(([id,label,direction,signal,x,y,z,modelNode,notes])=>{
    const position=vector(x,y,z);
    return Object.freeze({
      deviceId,deviceName,id,portId:id,label,direction,signal,signalKinds:vector(signal),
      connector:'BNC',gender:'female',position,normal:vector(0,0,-1),modelNode,source,
      modelPath:'/equipment/'+deviceId+'/'+file,coordinateSpace:'equipment-detail-asset',
      stationCell:cell,stationPosition:vector(...position.map((p,i)=>p+offset[i])),
      detailOnly:true,routable:false,supportedFixture:null,simulation:documentary,notes,
    });
  }));
}

export const BNC_AUX_BENCH_PORTS=Object.freeze({
  // Source authenticates the five labels; geometry anchors are measured in
  // the stand-alone GLB followed by the rigid shift registered to cell-52.
  '09-01':build('09-01','Gamry Reference 600+','reference-600-plus.glb',gamry,[
    ['i-monitor','Current monitor output','output','analog',.027,.101,-.1375,'rear_io','Monitor scaling is instrument-specific.'],
    ['e-monitor','Potential monitor output','output','analog',.027,.080,-.1375,'rear_io','Monitor scaling is instrument-specific.'],
    ['aux-in','Auxiliary input','input','specialized',.001,.109,-.1375,'rear_io','Documented auxiliary path; no simulated mode binding.'],
    ['sig-gen-out','Signal generator monitor output','output','analog',.001,.089,-.1375,'rear_io','No cross-instrument signal model implemented.'],
    ['ext-sig-in','External signal input','input','specialized',.001,.067,-.1375,'rear_io','Potentiostat excitation/control input, not a scope channel.'],
  ]),
  // PNA-X two-port 201 reconstruction. The family rear tour establishes
  // function; coordinates below register against rendered in-game sockets
  // and are not a metrologically located OEM rear panel.
  '09-08':build('09-08','Keysight PNA-X N5247B (option 201)','n5247b.glb',keysight,[
    ['ref-in','10 MHz reference input','input','reference',.172,.244,-.3055,'REF_10MHz_IN_socket','Rear reference path, not a 1.85 mm front RF test port.'],
    ['ref-out','10 MHz reference output','output','reference',.172,.228,-.3055,'REF_10MHz_OUT_socket','Rear reference path, not a RF test stimulus.'],
    ['meas-trig-in','Measurement trigger input','input','trigger',-.158,.050,-.3055,'TRIG_IN_socket','Main measurement trigger, not an unlabeled AUX connector.'],
    ['meas-trig-ready','Measurement trigger ready output','output','trigger',-.136,.050,-.3055,'TRIG_OUT_socket','Corresponds to the reconstruction’s TRIG OUT label; the manufacturer’s rear tour calls this MEAS TRIG RDY.'],
    ['bias-in-1','Bias input 1','input','specialized',.096,.050,-.3055,'BIAS1_socket','Separate dedicated DC path; not a generic bench signal port.'],
    ['bias-in-2','Bias input 2','input','specialized',.119,.050,-.3055,'BIAS2_socket','Separate dedicated DC path; not a generic bench signal port.'],
  ]),
});

const hold=(deviceId,reference,functions,reason,stationCell)=>Object.freeze({
  deviceId,reference,functions:Object.freeze(functions),reason,stationCell,position:null,stationPosition:null,
});
export const BNC_AUX_BENCH_BLOCKERS=Object.freeze({
  '10-15':hold('10-15',am,['External trigger input','Gate input'],
    'The Model 2100 documentation identifies these BNCs on the START section. The selected scene cabinet has only generic exterior shapes; its round/square tokens are an independent fictional exercise and not instrument jacks. No justified mapping from name to geometry.','cell-43'),
  '15-12':hold('15-12',tdt,['IN-A','IN-B','OUT-A','OUT-B'],
    'The vendor documents front analog BNCs. The matched room case and stand-alone RZ6-A-P1 expose unlabeled closed rings, not named usable terminals. The companion RA4PA uses a separate optical path; neither its outer case nor the detached trace reader is a BNC endpoint.','cell-44'),
  '16-13':hold('16-13',training,['PANEL-BNC-OUT-01','PANEL-BNC-IN-01'],
    'The stand-alone synthetic trainer has named terminals; the installed variant has fixed plug/lead meshes baked together. A free jack cannot be located reliably and mounted without intersecting that existing geometry. Keep the training action in the existing solo simulator until a matching separable room panel is introduced.','cell-44'),
});
