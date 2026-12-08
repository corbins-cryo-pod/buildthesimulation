// Coordinates in metres. Standalone and Palace representations are different
// reconstructions; the respective metal lips are measured independently in the
// actual viewer GLBs. For Palace, the axes are those of equipmentBasis.
const heka='https://www.heka.com/downloads/hardware/manual/m_epc10.pdf#page=21';
const intan='https://intantech.com/files/Intan_Stim_Recording_Controller_user_guide.pdf#page=3';
const ephys='https://open-ephys.github.io/acq-board-docs/Hardware-Guide/How-it-works.html#acquisition-board-clock-output';

function record({deviceId,deviceName,id,label,direction,signal,position,stationPosition,modelNode,stationCell,
  file,source,routable,notes}) {
  return Object.freeze({
    deviceId,deviceName,id,portId:id,label,direction,signal,signalKinds:Object.freeze([signal]),
    connector:'BNC',gender:'female',position:Object.freeze(position),normal:Object.freeze([0,0,Math.sign(position[2])]),
    modelNode,source,modelPath:'/equipment/'+deviceId+'/'+file,coordinateSpace:'equipment-detail-asset',
    stationCell,stationPosition:Object.freeze(stationPosition),routable,supportedFixture:null,notes,
    simulation:routable?'Virtual notebook connection only; no Intan acquisition, timing or voltage model.':
      'Mechanical identification only; no clock, synchronization or acquisition simulation.',
  });
}

export const BNC_ACQUISITION_PORTS=Object.freeze({
  '10-09':Object.freeze([
    // OEM Fig. 1A fixes the front order. Palace cell 53 preserves named plate
    // geometry from the original room-fit model, at a different offset/scale
    // than the compact equipment-register illustration. Both low and high
    // deliveries have the same station-space mouth to sub-millimetre tolerance.
    ...[
      ['digital-in-1','Digital input 1','trigger',.075,.077],
      ['digital-in-2','Digital input 2','trigger',.097,.098],
      ['analog-in-1','Analog input 1','analog',.119,.122],
      ['analog-in-2','Analog input 2','analog',.143,.142],
    ].map(([id,label,signal,assetX,stationX])=>record({deviceId:'10-09',deviceName:'Intan RHS M4200',
      id,label,direction:'input',signal,position:[assetX,.024,.1125],stationPosition:[stationX,.02510,.04803],
      modelNode:'face_1',stationCell:'cell-53',file:'intan-rhs-m4200.glb',source:intan,routable:true,
      notes:signal==='analog'?'Auxiliary analog recording, not a headstage or stimulation command.':
        'Auxiliary digital event/trigger input, not a stimulation output or headstage connection.',
    })),
  ]),
  '10-10':Object.freeze([
    // The same clock jack has measured shell rims in both mixed assemblies.
    // Do not promote the named "Aux" meshes or the optional inert accessory.
    record({deviceId:'10-10',deviceName:'Open Ephys Acquisition Board Gen 3',
      id:'clock-out',label:'Sample clock output (rear)',direction:'output',signal:'reference',
      position:[.003,.0117,-.08605],stationPosition:[-.147,.0104,-.09981],
      modelNode:'Rear_clock_port',stationCell:'cell-54',file:'open-ephys-gen3-display.glb',source:ephys,
      routable:false,notes:'Sample-synchronization clock. Not an analog input, digital event channel or generic virtual trigger outlet.',
    }),
  ]),
});

// Audit notes can be merged without enabling a port. Match an individual jack
// in both assets before adding to the endpoint table above.
export const BNC_ACQUISITION_AUDIT=Object.freeze({
  '10-04':Object.freeze(['verified-bnc',heka,
    'EPC 10 USB Single front analog and trigger BNCs are documented. The standalone cabinet uses six groups of two generic sockets, unlike the OEM and Palace panel; rear “monitor” placeholders are also not pinned. No shared exact endpoint.']),
  '10-09':Object.freeze(['verified-bnc',intan,
    'Front Digital In 1–2 and Analog In 1–2 have independently measured standby mouth coordinates in both models. A–D are 16-wire Stim SPI. Rear output, clock and mark BNCs are documented, but the simplified standalone rear order is not faithful enough to name individual sockets.']),
  '10-10':Object.freeze(['verified-bnc',ephys,
    'Gen 3 rear Clock Out BNC is aligned for identification only. Front I/O uses other connector types; the detached accessory is an unlabeled outline, not eight proven BNC endpoints.']),
});
