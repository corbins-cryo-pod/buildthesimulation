const geometryLabels = {
  "planar-probe": "Penetrating probe",
  "cylindrical-lead": "Implanted lead contact window",
  "nerve-cuff": "Peripheral nerve cuff",
  "flat-cuff": "Peripheral nerve cuff",
  "exposed-wire": "Intrafascicular wire",
  "carbon-row": "Intracortical fiber row",
  "chip-envelope": "Wireless chip package envelope",
  stentrode: "Endovascular stent array",
  connexus: "Cortical microwire module",
  neuralink: "Flexible thread implant",
  utah: "Penetrating array",
  ultra: 'CMOS recording probe',
  neuropixels: "CMOS recording shank",
};

// A flat rendering crop can belong to an intracortical or intrafascicular device.
export function geometryLabel(model) {
  if (model?.kind !== 'surface-grid') return geometryLabels[model?.kind];
  if (model.id.startsWith('neuropixels-')) return 'Intracortical recording window';
  if (model.deviceId === 'BTSD-0006') return 'Intrafascicular contact window';
  return 'Surface contact patch';
}
