// Socket origins are model-space centre-lines at the connector mouth, in metres.
// stationPosition is in the shipped Palace station's equipmentBasis, NOT scene
// coordinates or raw node.matrixWorld. It is null on instrument/Palace variants
// that could not be registered. A mechanical BNC match is not a safe real hookup.
import { BNC_ACQUISITION_PORTS, BNC_ACQUISITION_AUDIT } from './bnc-aux-acquisition.js';
import { BNC_AUX_OPTICS_PORTS, BNC_AUX_OPTICS_AUDIT } from './bnc-aux-optics.js';
import { BNC_AUX_BENCH_PORTS, BNC_AUX_BENCH_BLOCKERS } from './bnc-aux-bench.js';
import { BNC_EXTENDED_AUDIT } from './bnc-extended-audit.js';
import { BNC_RECONSTRUCTED_OPTICS_PORTS } from './bnc-reconstructed-optics.js';
import { BNC_HEKA_ROOM_PORTS } from './bnc-heka-room.js';
import { BNC_ELECTRONICS_NEXT_AUDIT, BNC_ELECTRONICS_NEXT_UNRESOLVED } from './bnc-audit-electronics-next.js';
const source = Object.freeze({
  gamry: 'https://www.gamry.com/assets/Uploads-v2/Reference-600%2BOperators-Manual-v6.5.pdf#page=55',
  scope: 'https://www.tek.com/en/manual/465b-instruction-manual',
  mso: 'https://www.tek.com/en/sitewide-content/manuals/6/s/e/6-series-b-mso-service-manual',
  waveform: 'https://www.keysight.com/content/dam/keysight/en/doc/gate/service-manuals/9018-03714.pdf',
  lcr: 'https://www.keysight.com/zz/en/assets/9018-05655/user-manuals/9018-05655.pdf',
  preamp: 'https://www.thinksrs.com/downloads/pdfs/manuals/SR560m.pdf',
  lockin: 'https://www.thinksrs.com/downloads/pdfs/manuals/SR860m.pdf',
  multic: 'https://www.moleculardevices.com/sites/default/files/en/assets/data-sheets/dd/cns/multiclamp-700b-microelectrode-amplifier.pdf',
  digitizer: 'https://www.moleculardevices.com/sites/default/files/en/assets/user-guide/dd/cns/digidata-1550b-user-guide-5040237c.pdf',
  axopatch: 'https://www.moleculardevices.com/sites/default/files/en/assets/data-sheets/dd/cns/axon-axopatch-200b-microelectrode-amplifier.pdf',
  training: '/equipment/16-13/reference-plan.json',
});

const deviceName=Object.freeze({
  '09-01':'Gamry Reference 600+', '09-04':'Tektronix MSO64B', '09-05':'Tektronix 465B',
  '09-06':'Keysight 33622A', '09-07':'Keysight E4980A', '09-10':'SRS SR560', '09-11':'SRS SR860',
  '10-01':'MultiClamp 700B', '10-02':'Digidata 1550B', '10-03':'Axopatch 200B',
  '16-13':'Cable & connector trainer',
});

const instrument = Object.freeze({
  '09-01': ['reference-600-plus.glb', 'cell-52', null, source.gamry],
  '09-04': ['mso64b.glb', 'cell-52', [0,0,-.0530], source.mso],
  '09-05': ['465b.glb', 'cell-52', [0,0,-.06835], source.scope],
  '09-06': ['33622a.glb', 'cell-42', [-.055,0,-.048], source.waveform],
  '09-07': ['e4980a.glb', 'cell-52', [0,0,-.02835], source.lcr],
  '09-10': ['sr560.glb', 'cell-42', [0,0,-.064], source.preamp],
  '09-11': ['sr860.glb', 'cell-42', [0,.010,-.0209], source.lockin],
  '10-01': ['multiclamp.glb', 'cell-55', [-.0116,0,-.0319], source.multic],
  '10-02': ['digidata-1550b.glb', 'cell-54', [-.1305,0,-.0112], source.digitizer],
  '10-03': ['axopatch-200b.glb', 'cell-54', [.01985,0,-.1094], source.axopatch],
  '16-13': ['connector-bench.glb', 'cell-44', null, source.training],
});

const vec = (...x) => Object.freeze(x);
const f='input', o='output', io='bidirectional', a='analog', t='trigger', r='reference', s='specialized';
function term(deviceId, portId, label, direction, signal, x, y, z, modelNode, options={}) {
  const [file, cell, offset, evidence] = instrument[deviceId];
  const position = vec(x,y,z), normal = vec(0,0,z<0?-1:1);
  return Object.freeze({
    deviceId, deviceName:deviceName[deviceId], id:portId, portId, label, direction, signal, signalKinds: vec(signal),
    connector:'BNC', gender:'female', position, normal, modelNode, source:evidence,
    modelPath:'/equipment/'+deviceId+'/'+file, coordinateSpace:'equipment-detail-asset',
    stationCell:cell, stationPosition:offset?vec(...position.map((p,i)=>p+offset[i])):null,
    placementConfidence:offset?'model-matched':null,
    routable:(signal===a||signal===t)&&options.fixtureOnly!==true,
    supportedFixture:options.supportedFixture??null,
    simulation:options.simulation??'Notebook connection only; no full instrument or voltage model.',
    ...(options.notes?{notes:options.notes}:{}),
  });
}
const bind=id=>(...args)=>term(id,...args);
const gamry=bind('09-01'), mso=bind('09-04'), scope=bind('09-05'), wave=bind('09-06'), lcr=bind('09-07'), pre=bind('09-10');
const lockin=bind('09-11'), clamp=bind('10-01'), digi=bind('10-02'), axo=bind('10-03'), training=bind('16-13');
const passive = supportedFixture => ({supportedFixture,simulation:'Ideal passive virtual-bench signal only; no hardware validation.'});
const doc = notes => ({notes,fixtureOnly:true});

export const BNC_PORT_CATALOG=Object.freeze({
  '09-01':Object.freeze([
    gamry('i-monitor','Current monitor output',o,a,.027,.101,-.1375,'rear_io',doc('Monitor scaling is instrument-specific.')),
    gamry('e-monitor','Potential monitor output',o,a,.027,.080,-.1375,'rear_io',doc('Monitor scaling is instrument-specific.')),
    gamry('aux-in','Auxiliary input',f,s,.001,.109,-.1375,'rear_io',doc('Escalate from documentation to runtime only after defining the selected input mode.')),
    gamry('sig-gen-out','Signal generator monitor output',o,a,.001,.089,-.1375,'rear_io',doc('No cross-instrument signal model implemented.')),
    gamry('ext-sig-in','External signal input',f,s,.001,.067,-.1375,'rear_io',doc('Potentiostat excitation/control input, not a scope channel.')),
  ]),
  '09-04':Object.freeze([
    mso('aux-out','Auxiliary output',o,t,.083,.151,-.0995,'AUX_OUT'),
    mso('ext-ref-in','External reference input',f,r,.042,.151,-.0995,'REF_IN'),
  ]),
  '09-05':Object.freeze([
    scope('ch1','CH 1 input',f,a,-.126,.085,.2157,'in_ch1',passive('scope-input')),
    scope('ch2','CH 2 input',f,a,-.126,.032,.2157,'in_ch2',passive('scope-input')),
    scope('ext-a','A external trigger',f,t,.136,.033,.2157,'ext_a',passive('scope-trigger')),
    scope('ext-b','B external trigger',f,t,.136,.103,.2157,'ext_b'),
    scope('out-a','A gate output',o,t,.049,.123,-.2127,'rear_gate_a'),
    scope('out-b','B gate output',o,t,.049,.102,-.2127,'rear_gate_b'),
    scope('ch1-out','CH 1 vertical signal output',o,a,.049,.080,-.2127,'rear_ch1_out'),
    scope('ext-z','External Z-axis input',f,s,.049,.058,-.2127,'rear_z',doc('Intensity modulation is not a measurement input.')),
  ]),
  '09-06':Object.freeze([
    wave('out-1','CH 1 waveform output',o,a,.069,.018,.14945,'port_ch1',passive('generator-output')),
    wave('out-2','CH 2 waveform output',o,a,.097,.018,.14945,'port_ch2',passive('generator-output')),
    wave('sync','Sync / marker output',o,t,.040,.018,.14945,'port_sync',passive('generator-sync')),
    wave('ext-trigger','External trigger / gate',io,t,.071,.032,-.14945,'rear_ext_trigger',
      {notes:'Rear jack can be set to input or output; neither operation is automatically inferred.'}),
    wave('mod-in','External modulation input',f,a,.091,.032,-.14945,'rear_mod_in',doc('A signal here changes modulation only; it is not an acquisition channel.')),
    wave('ref-in','External reference input',f,r,.091,.074,-.14945,'rear_ref_in'),
    wave('ref-out','Reference output',o,r,.071,.074,-.14945,'rear_ref_out'),
  ]),
  '09-07':Object.freeze([
    lcr('lcur','L CUR · low current',f,s,.083,.027,.193,'port_lcur',doc('Four-terminal-pair sensing fixture only.')),
    lcr('lpot','L POT · low potential',f,s,.107,.027,.193,'port_lpot',doc('Four-terminal-pair sensing fixture only.')),
    lcr('hpot','H POT · high potential',f,s,.131,.027,.193,'port_hpot',doc('Four-terminal-pair sensing fixture only.')),
    lcr('hcur','H CUR · high current',o,s,.155,.027,.193,'port_hcur',doc('Four-terminal-pair stimulus fixture only.')),
    lcr('ext-trigger','External trigger input',f,t,-.145,.073,-.193,'rear_ext_trigger'),
  ]),
  '09-10':Object.freeze([
    pre('input-a','A voltage input',f,a,-.076,.024,.1884,'input_a',passive('preamp-input')),
    pre('input-b','B voltage input',f,a,-.026,.024,.1884,'input_b',passive('preamp-input')),
    pre('out-600','600 Ω voltage output',o,a,.014,.024,.1884,'output_600',passive('preamp-output')),
    pre('out-50','50 Ω voltage output',o,a,.044,.024,.1884,'output_50',passive('preamp-output')),
    pre('blank','TTL blanking input',f,t,-.079,.047,-.1864,'rear_blanking',doc('Suppresses preamp signal; not a capture trigger.')),
  ]),
  '09-11':Object.freeze([
    lockin('a','A voltage input',f,a,-.19364,.01893,.22745,'Front_A_socket'),
    lockin('b','B voltage input',f,a,-.16844,.01893,.22745,'Front_B_socket'),
    lockin('current-in','Current input',f,s,-.14281,.01893,.22745,'Front_I_socket',doc('Current frontend, not general voltage input.')),
    lockin('ch1','Channel 1 output',o,a,-.11047,.01893,.22745,'Front_CH1_socket'),
    lockin('ch2','Channel 2 output',o,a,.07561,.01893,.22745,'Front_CH2_socket'),
    lockin('ref-in','External reference input',f,r,.15121,.01893,.22745,'Front_REF_IN_socket'),
    lockin('sine-p','Sine output +',o,a,.19742,.03785,.22745,'Front_SINE_P_socket'),
    lockin('sine-n','Sine output −',o,a,.19742,.01893,.22745,'Front_SINE_N_socket'),
    lockin('trigger-in','Buffer capture trigger input',f,t,-.18241,.07652,-.22745,'Back_trigger_socket'),
    lockin('time-in','10 MHz timebase input',f,r,-.13042,.02103,-.22745,'Back_time_in_socket'),
    lockin('time-out','10 MHz timebase output',o,r,-.15686,.02103,-.22745,'Back_time_out_socket'),
    ...['X','Y','MON'].map((label,i)=>lockin('rear-'+label.toLowerCase(),label+' output',o,a,
      [.02115,-.00485,-.03040][i],.10426,-.22745,'Back_'+label+'_socket')),
    ...Array.from({length:4},(_,i)=>lockin('aux-in-'+(i+1),'Aux input '+(i+1),f,a,
      [-.06741,-.09297,-.11852,-.14408][i],.07607,-.22745,'Back_auxin'+(i+1)+'_socket')),
    ...Array.from({length:4},(_,i)=>lockin('aux-out-'+(i+1),'Aux output '+(i+1),o,a,
      [.04626,.02115,-.00485,-.03040][i],.07607,-.22745,'Back_auxout'+(i+1)+'_socket')),
  ]),
  '10-01':Object.freeze([1,2].flatMap((ch,i)=>[
    clamp('command-'+ch,'CH '+ch+' command input',f,s,[-.089,.080][i],.045,.1644,
      'CH'+ch+'_COMMAND_BNC_insulator',doc('Mode-dependent clamp command scaling; no generic cable drive.')),
    clamp('primary-'+ch,'CH '+ch+' primary recording output',o,a,[-.019,.150][i],.045,.1644,
      'CH'+ch+'_PRIMARY_BNC_insulator',passive('clamp-recording')),
    clamp('secondary-'+ch,'CH '+ch+' secondary recording output',o,a,[.007,.176][i],.045,.1644,
      'CH'+ch+'_SECONDARY_BNC_insulator'),
  ])),
  '10-02':Object.freeze([
    ...[['ai','Analog input',f,a,.116],['ao','Analog output',o,a,.013],['do','Digital output',o,t,-.090]]
      .flatMap(([id,label,direction,kind,x])=>Array.from({length:8},(_,i)=>
        digi(id+i,label+' '+i,direction,kind,x+.0207*(i%4),i<4?.072:.045,.166,id.toUpperCase()+i,
          id==='ai'?passive('digitizer-input'):{}))),
    digi('tag','TAG input',f,t,-.128,.071,.166,'TAG'),
    digi('start','START input',f,t,-.128,.044,.166,'START'),
    digi('scope','SCOPE output',o,t,-.155,.044,.166,'SCOPE'),
    ...Array.from({length:4},(_,i)=>digi('telegraph-'+i,'Telegraph input '+i,f,s,.157-i*.023,.052,-.1815,'telegraph_'+i,
      doc('Analog amplifier settings identification, not an acquisition channel.'))),
  ]),
  '10-03':Object.freeze([
    axo('scaled-front','Scaled output (front)',o,a,.147,.069,.1706,'bnc_inside.001',passive('clamp-recording')),
    axo('scaled-rear','Scaled output (rear)',o,a,.045,.042,-.17035,'rear_SCALED'),
    axo('current-out','Current output (rear)',o,a,-.029,.042,-.17035,'rear_I'),
    axo('command-front','Front switched command input',f,s,.184,.069,.1706,'bnc_inside.002',
      doc('Mode-dependent clamp command scaling; no generic cable drive.')),
  ]),
  '16-13':Object.freeze([
    training('PANEL-BNC-OUT-01','Training panel · source',o,a,-.066,.067,.0343,'source_jack',passive('training-source')),
    training('PANEL-BNC-IN-01','Training panel · receiver',f,a,.066,.067,.0343,'sink_bnc',passive('training-input')),
  ]),
  ...BNC_ACQUISITION_PORTS,
  ...BNC_AUX_OPTICS_PORTS,
  ...BNC_AUX_BENCH_PORTS,
  ...BNC_RECONSTRUCTED_OPTICS_PORTS,
  ...BNC_HEKA_ROOM_PORTS,
});

const empty=Object.freeze([]);
export function getBncPorts(deviceId){ return Object.hasOwn(BNC_PORT_CATALOG,deviceId)?BNC_PORT_CATALOG[deviceId]:empty; }

// The first pass has one status for every register ID. "Unresolved" means the
// register-level model and documentation scan did not establish the exposed
// connector, not that the instrument is known to lack BNCs. For live sockets
// use stationPosition and routable, never infer a jack from this audit alone.
const zoneSizes=[7,12,12,12,12,12,15,12,12,16,10,11,15,12,14,15];
const registerIds=zoneSizes.flatMap((n,i)=>Array.from({length:n},(_,j)=>
  String(i+1).padStart(2,'0')+'-'+String(j+1).padStart(2,'0')));

const reviewed = {
  '09-01': ['verified-bnc',source.gamry,'Five rear analog monitor and signal-control jacks are BNC. The front cell cable is D-sub and never a BNC endpoint.'],
  '09-02': ['verified-other','https://go.keysight.com/us/en/assets/9018-01850/user-manuals/9018-01850.pdf',
    'The B1517A SMU path uses guarded triax. B1520A is a specialized four-terminal-pair path with documented fixture-side BNC; the native onboard mapping for that module is not asserted.'],
  '09-03': ['verified-other','https://www.tek.com/en/datasheet/smu-2400-graphical-sourcemeter/model-2450-touchscreen-source-measure-unit-smu-instrument',
    'Front banana, rear triax for measurement; D-sub digital I/O. BNC adapter accessories are not native ports.'],
  '09-04': ['verified-bnc',source.mso,
    'Rear Aux Out and Ext Ref In are BNC. Rear AFG Out is configuration-dependent; omitted. TekVPI probe interfaces are not mapped as generic BNC endpoints in this fixture.'],
  '09-05': ['verified-bnc',source.scope,'Standard 465B, not a DM44-equipped revision. CH1/2 and external trigger are inputs. Rear trigger gate and monitor jacks are distinct.'],
  '09-06': ['verified-bnc',source.waveform,'Standard two-channel 33622A. CH1, CH2 and Sync are outputs. Rear Ext Trig is mode-dependent signal direction.'],
  '09-07': ['verified-bnc',source.lcr,'Four-terminal-pair fixture is not a generic waveform signal path. Rear external trigger is a separate BNC.'],
  '09-08': ['verified-bnc','https://helpfiles.keysight.com/csg/NA520xA/Rear_Panel/XRtour.htm',
    'Rear reference, trigger and bias BNCs are distinct. The option 201 front RF test ports are ruggedized 1.85 mm, not BNC or SMA.'],
  '09-09': ['verified-other','https://www.keysight.com/us/en/product/E36313A/triple-output-power-supply-6v-10a-25v-2a-160w.html',
    'Triple supply output binding posts, not BNC. Rear interface configuration is not reproduced as generic trigger hardware.'],
  '09-10': ['verified-bnc',source.preamp,'A/B input; 50/600 Ω voltage outputs. Rear TTL blanking is a distinct function. Color-coded power/ground posts are not BNC endpoints.'],
  '09-11': ['verified-bnc',source.lockin,'Voltage inputs, analog outputs, timebase and buffer trigger are distinct. No generic low-voltage mapping for current input or reference clock.'],
  '10-01': ['verified-bnc',source.multic,'Primary and secondary voltage monitor outputs, separate from mode-dependent command inputs and headstage connections.'],
  '10-02': ['verified-bnc',source.digitizer,'Eight AI, eight AO, eight digital outputs, control jacks and rear amplifier telegraph inputs. Analog acquisition and rear telegraph do not mean the same signal path.'],
  '10-03': ['verified-bnc',source.axopatch,'Hardware front/rear scaled outputs and command inputs. Only the modeled/verified subset is indexed.'],
  '10-04': ['verified-bnc','https://www.heka.com/downloads/hardware/manual/m_epc10.pdf#page=21',
    'HEKA EPC 10 USB, not an alternate manufacturer. Official analog BNC I/O; schematic reconstruction uses merged/grouped sockets. Do not use approximate coordinate labels as exact cable targets.'],
  '10-09': ['verified-bnc','https://intantech.com/files/Intan_Stim_Recording_Controller_user_guide.pdf#page=3',
    'Intan RHS M4200 auxiliary analog/digital inputs and outputs use BNC; A–D headstage connectors are 16-wire Stim SPI, not BNC. Do not route BNC into probe channels. Asset variants not registered.'],
  '10-10': ['verified-bnc','https://open-ephys.github.io/acq-board-docs/Hardware-Guide/How-it-works.html',
    'Gen 3 onboard clock BNC is not a recording input. Analog/digital BNC lives on the optional external I/O board; on the main box those interfaces are audio/HDMI-style or USB according to function.'],
  '10-13': ['verified-other','https://www.neuropixels.org/neuropixels-2-0',
    'Probe and headstage connections are not BNC. Optional acquisition-system auxiliary ports must be audited by controller variant, not inferred from the probe asset.'],
  '10-15': ['verified-bnc','https://www.a-msystems.com/pub/manuals/2100manual.pdf',
    'Trigger/gate BNC on the Model 2100 is separate from isolated patient-side stimulus connectors. De-energized documentary scene model only.'],
  '11-01': ['verified-bnc','https://neuro.doriclenses.com/products/led-drivers',
    'Programmable driver family has per-channel modulation BNC, not optical fiber endpoints. Exact panel revision attachment not mapped.'],
  '11-02': ['verified-bnc','https://neuro.doriclenses.com/collections/light-sources/products/laser-diode-module-drivers',
    'BNC modulation/monitor jacks are on the associated LDMD driver. The capped CLDM optical port is not BNC. Display model only.'],
  '11-03': ['verified-bnc','https://www.doriclenses.com/downloads/UserManual/UserManual_OTPG_V1.2.2.pdf',
    'OTPG channel direction is software-configurable. The matching four-channel device is not yet enabled as a live patch source.'],
  '11-04': ['verified-bnc','https://doriclenses.com/downloads/UserManual/UserManual_NC500_V1.0.0.pdf#page=5',
    'NC500 digital I/O and analog I/O are distinct BNC groups; the HDMI-style headstage and DB25 expansion are not BNC. Miniature cabinet position matching is pending.'],
  '11-05': ['verified-other','https://www.thorlabs.us/catalogpages/Obsolete/2025/PM100D.pdf#page=4',
    'The analog monitor is SMA female, not BNC. The optical sensor socket is D-sub. Neither is mapped here.'],
  '11-07': ['verified-bnc','https://static6.arrow.com/aropdfconversion/4bef9890c6bbb1319b6c2d87e6d20968bda47a18/_sd.pdf#page=9',
    'Thorlabs authored LEDD1B manual identifies modulation input BNC; the fiber and LED connector are not general coax. Cabinet remains a closed exterior model.'],
  '11-08': ['verified-other','https://www.hamamatsu.com/jp/ja/product/cameras/cmos-cameras/C13440-20CU.html',
    'Exact ORCA-Flash4.0 V3, C13440-20CU: trigger SMA and Camera Link. Adapter cable is not evidence of an instrument BNC.'],
  '15-12': ['verified-bnc','https://www.tdt.com/docs/hardware/rz6-multi-i-o-processor/',
    'RZ6 OUT-A and OUT-B are analog BNC; optional PP24 digital breakout is a separate device. Medusa optical/digital links do not mate with BNC.'],
  '16-13': ['virtual',source.training,
    'Original synthetic test panel: single BNC source and receiver. Separate SMA, USB and FFC connectors must never accept this lead. Only the standalone panel has exact attachment coordinates.'],
};

export const BNC_CONNECTOR_AUDIT=Object.freeze(Object.fromEntries(registerIds.map(id=>{
  const optical=BNC_AUX_OPTICS_AUDIT[id];
  const external=BNC_ELECTRONICS_NEXT_AUDIT[id]??BNC_EXTENDED_AUDIT[id];
  const unresolved=BNC_ELECTRONICS_NEXT_UNRESOLVED[id];
  const [status,source,note]=(optical?[optical.status,optical.source,optical.note]:null)||
    BNC_ACQUISITION_AUDIT[id]||reviewed[id]||(external?[external.status,external.source,external.note]:null)||['unresolved',null,
    unresolved?.note??'Register and model screened; exact exposed BNC port not established.'];
  const ports=getBncPorts(id);
  const blocked=BNC_AUX_BENCH_BLOCKERS[id];
  const mappedNote=ports.length&&BNC_AUX_BENCH_PORTS[id]?
    ' Rear sockets are registered in Detailed mode for placement only; no virtual instrument signal model.' : '';
  const resolvedNote=id==='11-03'&&ports.length
    ? 'Four individually numbered TTL BNC connectors reconstructed from the OEM panel on the Detailed asset; no Lightweight markers or configurable signal behavior.'
    : id==='10-04'&&ports.length
    ? 'Four OEM-identified monitor and trigger jacks reconstructed on the Detailed room panel for placement only. The different standalone diagram and Lightweight mesh are not patch targets.'
    : blocked?.reason??(note+mappedNote);
  return [id,Object.freeze({deviceId:id,name:deviceName[id]??optical?.name??ports[0]?.deviceName??null,status,source,
    note:resolvedNote,
    mappedPorts:ports.length,stationPorts:ports.filter(p=>p.stationPosition).length})];
})));

export const getBncAudit=deviceId=>Object.hasOwn(BNC_CONNECTOR_AUDIT,deviceId)?BNC_CONNECTOR_AUDIT[deviceId]:null;
const audited=Object.values(BNC_CONNECTOR_AUDIT);
const ports=Object.values(BNC_PORT_CATALOG).flat();
export const BNC_AUDIT_COUNTS=Object.freeze({
  total:audited.length,
  verified:audited.filter(r=>r.status==='verified-bnc').length,
  other:audited.filter(r=>r.status==='verified-other').length,
  unknown:audited.filter(r=>r.status==='unresolved').length,
  virtual:audited.filter(r=>r.status==='virtual').length,
  stationsWithPositions:audited.filter(r=>r.stationPorts).length,
  portsWithPositions:ports.filter(p=>p.stationPosition).length,
  detailedOnlyPorts:ports.filter(p=>p.stationPosition&&p.detailOnly).length,
  routedCandidatePorts:ports.filter(p=>p.stationPosition&&p.routable).length,
  knownConnectorCoordinates:ports.length,
});
