// Only connect a device to a specific tested configuration. Several atlas
// profiles are shared between products with different or proprietary designs.
const pairs = [
  ['01-utah-microelectrode-array','Utah Array',[
    ['01','Utah Array'], ['16-flat','Uniform needle geometry']]],
  ['05-utah-slanted-electrode-array-usea','Utah Slanted Electrode Array',[
    ['16-slant','Graded needle geometry']]],
  ['04-neuropixels-probe','Neuropixels 1.0',[['02','Neuropixels 1.0']]],
  ['masmanidis-64d','Masmanidis 64D',[['03','Masmanidis 64D']]],
  ['03-stentrode-synchron','Stentrode',[['06','Research prototype · eight sites']]],
  ['06-time-transverse-intrafascicular-multichannel-electrode','TIME',[['07','TIME-4H']]],
  ['88-neuropixels-20-alpha-probe','Neuropixels 2.0 alpha',[['09-np2m','Four-shank reference']]],
  ['74-ptnrgrid-platinum-nanorod-surface-arrays','PtNRGrid',[
    ['10-square','32 × 32 sites'],['10-narrow','16 × 64 sites']]],
  ['23-syringe-injectable-mesh-electronics','Mesh electronics',[
    ['11-32','Passive mesh · 32 sites'],['11-16','Passive mesh · 16 populated sites']]],
  ['18-microchannel-regenerative-scaffold-srinivasan-2015','Rolled microchannels',[
    ['12-wire150','59 lumens · 8 wires'],['12-g100','84 lumens'],['12-g150','59 lumens'],
    ['12-g50','143 lumens'],['12-open50','143 open grooves'],['12-counter84','84 lumens with 8 wires · hypothetical']]],
  ['177-science-prima-subretinal-photovoltaic-implant','PRIMA · predecessor study',[
    ['13-140','Predecessor pixel · 140 µm'],['13-70','Predecessor pixel · 70 µm'],['13-280','Predecessor pixel · 280 µm']]],
  ['24-neurogrid-pedot-pss-surface-array','NeuroGrid',[['15-passive','Passive NeuroGrid']]],
  ['68-clear-transparent-graphene-microecog','CLEAR',[['17-clear','Transferred graphene']]],
  ['209-tu-delft-transfer-free-multilayer-graphene-mea','Delft graphene MEA',[['17-delft','Direct growth']]],
];

export const deviceRoutes = pairs.flatMap(([slug,label,options]) =>
  options.map(([key,configuration]) => ({slug,label,key,configuration})));
