// Optics cohort: manufacturer connector identity is independent of whether
// the current Palace mesh actually offers an open mating surface. Preserve
// the sealed teaching-model variants as documentary, not cable endpoints.
const sources = Object.freeze({
  ledd: 'https://neuro.doriclenses.com/products/led-drivers',
  ldmd: 'https://www.doriclenses.com/downloads/UserManual/CLI_0003_UserManual_LDMD_CLDM.pdf#page=9',
  otpg: 'https://neuro.doriclenses.com/products/otpg',
  nc500: 'https://doriclenses.com/downloads/UserManual/UserManual_NC500_V1.0.0.pdf#page=5',
  nc500spec: 'https://doriclenses.com/downloads/UserManual/UserManual_NC500_V1.0.0.pdf#page=8',
  // Thorlabs-authored operation manual, mirror retains its labeled rear photograph.
  tCube: 'https://static6.arrow.com/aropdfconversion/4bef9890c6bbb1319b6c2d87e6d20968bda47a18/_sd.pdf#page=9',
});

const vec = (...xyz) => Object.freeze(xyz);
const describe = (deviceId, deviceName, source, roomCell, standaloneAsset, note, additionalSource = null) => Object.freeze({
  deviceId, name: deviceName, status: 'verified-bnc', source, additionalSource, roomCell, standaloneAsset, note,
});

export const BNC_AUX_OPTICS_AUDIT = Object.freeze({
  '11-01': describe('11-01', 'Doric LEDD_1', sources.ledd, 'cell-43', '/equipment/11-01/doric-ledd1.glb',
    'Single-channel driver: external modulation input and current monitor output are electrical BNCs. The LED module uses M8. Both rear circles are disk-closed in the Palace mesh; the standalone rear is molded trim with no sockets. No snap points.'),
  '11-02': describe('11-02', 'Doric LDMD-1 + CLDM', sources.ldmd, 'cell-53', '/equipment/11-02/doric-closed.glb',
    'LDMD-1 has rear modulation input and monitor output BNCs. The CLDM optical FC/APC, M8 electrical link, and interlock do not mate with them. The room driver has flat disks and the standalone driver has abstract rear details. No snap points; no laser or safety-control simulation.'),
  '11-03': describe('11-03', 'Doric OTPG_4', sources.otpg, 'cell-53', '/equipment/11-03/otpg4.glb',
    'Four numbered configurable TTL BNC paths. The Palace rings have raised, solid blind centers; standalone also intentionally caps them. Do not infer each channel direction or snap onto the blind caps.'),
  '11-04': describe('11-04', 'Doric NC500 + iLFMC4-G3', sources.nc500, 'cell-53', '/equipment/11-04/doric-nc500-static.glb',
    'NC500 front analog input, analog output, and configurable digital banks have eight BNCs each. The iLFMC4-G3 fiber fittings, HDMI-form ports, and DB25 expansion are not BNC. All 24 circles terminate in solid blind faces in the room model. No snap points.', sources.nc500spec),
  '11-07': describe('11-07', 'Thorlabs LEDD1B + M470F1', sources.tCube, 'cell-53', '/equipment/11-07/thorlabs-closed.glb',
    'Room LEDD1B has a modeled center MOD IN socket and visible inner relief. Its neighboring DC and M8 connectors, the green preattached LED plug, and the optical demonstration cables are not BNC. The standalone GLB is a separate sealed case and does not share this port registration.'),
});

const led = BNC_AUX_OPTICS_AUDIT['11-07'];
// Read directly from the detailed room station in its equipmentBasis. The
// outer lip spans z ~0.0304 m; direct rays through its central bore reach the
// recessed surface at z ~0.0229 m. The overview still carries the outer rim.
const modIn = vec(-.088, .02380, .03038);
export const BNC_AUX_OPTICS_PORTS = Object.freeze({
  '11-07': Object.freeze([Object.freeze({
    deviceId: led.deviceId, deviceName: led.name, id: 'mod-in', portId: 'mod-in',
    label: 'MOD IN · external modulation', direction: 'input', signal: 'analog', signalKinds: vec('analog'),
    connector: 'BNC', gender: 'female', position: modIn, stationPosition: modIn, normal: vec(0, 0, 1),
    modelNode: 'Station_11-07/mesh_10_2', source: led.source, stationCell: led.roomCell,
    coordinateSpace: 'palace-equipment-basis', modelPath: '/models/crystal-palace-vr/equipment-grab/cell-53.glb',
    placementConfidence: 'model-matched',
    routable: false, supportedFixture: null,
    simulation: 'Cable placement only; no LED drive, light output, or trigger-mode logic.',
    notes: 'Hardware MOD IN is mode-dependent. This Palace descriptor identifies the modulation input only and does not configure or operate hardware.',
  })]),
});
