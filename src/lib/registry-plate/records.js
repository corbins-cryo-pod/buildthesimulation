// Model index, not a field-solver parameter table. A crop is never a complete implant.
import {studies} from './study-records.js';
import {records as atlas} from './atlas-2026.js';
import {records as seriesA} from './implant-a.js';
import {records as seriesE} from './implant-e.js';
import {records as seriesB} from './implant-b.js';
import {records as seriesC} from './implant-c.js';
import {records as sensory} from './sensory.js';
import {special} from './special.js';
import {record as bisc} from './bisc.js';
import { getDeviceModel } from '../devices/catalog.js';

const primary = (label, url) => ({label,url});
const extras = {
 [bisc.id]:bisc,...studies,...atlas,...special,...sensory,...seriesC,...seriesA,...seriesE,...seriesB,
  'BTSD-STUP-0004': {
    kind:'prima', name:'PRIMA · photovoltaic implant', scope:'378-pixel subretinal implant; optical projector and retina are outside the model.',
    documented:'2 × 2 mm silicon implant, 30 µm thick. The 378 photovoltaic pixels are nominally 100 µm across.',
    assumptions:'Outer cell selection, 15 µm active radius and 4 µm return width follow the site’s PRIMA laboratory reconstruction, not a manufacturer mask. Surface lifts are graphical.',
    placement:'The chip lies under the retina, in the area of atrophy. The active face points toward the surviving inner retina.',
    sources:[primary('Palanker et al. · implant dimensions and subretinal placement','https://pubmed.ncbi.nlm.nih.gov/32249038/'),primary('Palanker et al. · clinical implant and optical system','https://www.nature.com/articles/s41467-022-28125-x')],
    parts:[['die','Silicon die','The implanted photovoltaic substrate.'],['pixels','Active pixel electrodes','Central faces transfer the locally generated current to tissue.'],['returns','Shared return mesh','The inter-pixel return network closes the local electrical path.']],
  },
  'BTSD-FDA-0016': {
    kind:'argus',name:'Argus II · epiretinal contact field',scope:'Flat 6 × 10 contact-field reference; not a reconstruction of the full flexible carrier, tack, cable, coil or glasses.',
    documented:'60 platinum gray stimulating electrodes in six rows of ten. This reference shows the 200 µm disk version; different publications give other diameters.',
    assumptions:'The 200 µm disk and 525 µm center pitch are paired in the published devices of subjects 2–4. The backing is a bounded display crop, not the implant outline; thickness and zero curvature are illustrative.',
    placement:'The electrode-bearing surface faces the inner retina from the vitreous side. The clinical array was tacked over the macula; patient-specific curvature and gap are not shown.',
    sources:[primary('Humayun and colleagues · 60 electrodes, six by ten, 200 µm platinum gray','https://jamanetwork.com/journals/jamaophthalmology/fullarticle/1375731'),primary('Beyeler et al. · Methods, subjects 2–4, paired 200 µm diameter and 525 µm spacing','https://pmc.ncbi.nlm.nih.gov/articles/PMC6591412/'),primary('FDA · approved system and surgical configuration','https://www.accessdata.fda.gov/cdrh_docs/pdf11/H110002B.pdf')],
    parts:[['carrier','Carrier crop','Displays relative contact positions; not the outline of the flexible implant.'],['contacts','Stimulating contacts','Sixty disks; retinal stimulation is not equivalent to sixty independent spots of vision.']],
  },
  'BTSD-ACAD-0001': {
    kind:'dust',name:'Neural Dust · 2016 recording mote',scope:'Illustrated differential recording assembly; no external ultrasonic interrogator, encapsulant contour, or wirebond reconstruction.',
    documented:'Reported assembly about 0.8 × 3 × 1 mm; 50 µm polyimide board, 0.75 mm piezocrystal, 0.5 × 0.45 mm transistor die and two 0.2 mm square pads, separated by 1.8 mm.',
    assumptions:'Local component positions, transistor height, pad-to-pad registration and exposed board outline are a reconstruction. The pads are placed on the tissue-facing side, not a claim about exact routing.',
    placement:'In the rat demonstrations, motes interfaced with peripheral nerve or muscle; the external transducer interrogated the implant acoustically.',
    sources:[primary('Seo et al. · fabricated sensor, recording and acoustic backscatter','https://doi.org/10.1016/j.neuron.2016.06.034'),primary('Berkeley · photographs and experimental overview','https://news.berkeley.edu/2016/08/03/sprinkling-of-neural-dust-opens-door-to-electroceuticals/')],
    parts:[['board','Flexible board','Polyimide supports the components and conductive traces.'],['piezo','Piezoelectric crystal','Converts ultrasound into electrical energy and couples load-dependent echoes back out.'],['fet','Transistor die','The electrode potential changes transistor conductance and the load seen by the piezocrystal.'],['pads','Differential electrode pair','Two exposed pads pick up a local voltage difference; this is one differential channel.']],
  },
  'BTSD-PNI-0009-03': {
    kind:'microchannel',name:'Regenerative scaffold · three-channel construction detail',scope:'Three adjacent channels of the unrolled scaffold. Count is cropped for inspection; this is not the full rolled implant.',
    documented:'2015 study geometry: 3 mm long channels, nominal 100 × 100 µm lumen in the selected configuration, 20 µm SU-8 walls and a 40 µm PDMS base.',
    assumptions:'The open cross-sectional presentation omits the enclosing adjacent turn, recording wires and remaining scaffold. No unreported contact positions, intraneural trajectories or channel occupancy are assigned.',
    placement:'Rat peripheral nerve model: regenerating axons grow along channels in the scaffold, not through a plane of solid substrate.',
    sources:[primary('Srinivasan et al. · Biomaterials paper, Fig. 1 and fabrication section','https://bpb-us-e1.wpmucdn.com/sites.gatech.edu/dist/6/32/files/2015/04/1-s2.0-S0142961214012046-main.pdf'),primary('Publisher · study and regenerative electrode scope','https://doi.org/10.1016/j.biomaterials.2014.11.035')],
    parts:[['base','PDMS base','Flexible base that supports the microfabricated walls.'],['walls','SU-8 channel walls','Separate adjacent longitudinal paths in this open detail; the inter-wall space is the lumen.']],
  },
  'BTSD-ACAD-0073': {
    kind:'dot',name:'DOT · 2024 epidural research implant',scope:'Glass package, end cap contacts, magnetoelectric film and bias magnet. Does not represent a later commercial configuration.',
    documented:'Published package 9 × 9 × 11 mm; contacts 1.5 mm in diameter on the two caps; ME film 7.5 × 3 mm; bias magnet 1 × 2 × 3.5 mm.',
    assumptions:'Internal placement, corner radius, glass thickness, cap thickness and surface colors are illustrative. Two films represent the documented ME laminate pair; conductor routing, PEEK cover, return mesh and driver electronics are not meshed.',
    placement:'Epidural placement above intact dura. The chronic configuration included hardware outside the envelope shown here.',
    sources:[primary('Woods et al. · 2024 DOT assembly, clinical and animal configurations','https://pmc.ncbi.nlm.nih.gov/articles/PMC11014439/'),primary('Article DOI and supplement access','https://doi.org/10.1126/sciadv.adn0858')],
    parts:[['shell','Glass housing','Insulating package around the implanted receiver.'],['caps','End caps','Glass caps carry a tissue-facing interface and opposite return.'],['contacts','Cap electrodes','Ti/Pt/Ti/IrOx contacts on opposite ends.'],['film','ME laminate','Converts the alternating magnetic excitation to electrical energy.'],['magnet','Bias magnet','Sets a static magnetic operating point for the laminate.']],
  },
};
// The Parkinson’s viewer couples its own mesh to a time-dependent cell and territory view.
const dedicated = {
  'BTSD-ACAD-0022': {
    id:'BTSD-ACAD-0022', kind:'blindsight', name:'Neuralink Blindsight', unscaled:true,
    scope:'Unscaled views of the cortical fold, flexible thread layers and S2 chip outputs.',
    sources:[primary('Neuralink visual prosthesis program','https://neuralink.com/trials/visual-prosthesis/')],
    poster:'/images/devices/btsd-blindsight.webp',
  },
  'BTSD-IMBCI-00SCBH-03': {
    id:'BTSD-IMBCI-00SCBH-03', kind:'biohybrid-mesh', name:'Science biohybrid implant for Parkinson’s disease',
    scope:'Rotatable 0.5 mm mesh segment, graft neuron and proposed putamen territories. Includes a dopamine timing experiment and GLB export.',
    sources:[primary('Science Corporation','https://science.xyz/news/biohybrid-parkinsons/'),primary('WIRED · dimensions','https://www.wired.com/story/science-corp-living-brain-implant/')],
    poster:'/models/registry-plates/BTSD-IMBCI-00SCBH-03.webp',
  },
};
export const dedicatedPoster = id => dedicated[id]?.poster ?? (hasPlate(id) ? `/models/registry-plates/${id}.webp` : null);
export const extraPlateRecords = extras;
export const hasPlate = id => Boolean(dedicated[id] || extras[id] || getDeviceModel(id) || id === 'BTSD-ACAD-0015');
export function getPlateRecord(id) {
  if (dedicated[id]) return dedicated[id];
  if (extras[id]) {const entry=extras[id];return {id,...entry,extra:true,parts:entry.parts.map(([k,n,d])=>[k,n.startsWith('*')||n.endsWith('*')?'*'+n.replace(/^\*+|\*+$/g,'')+'*':n,d])};}
  const np2 = id === 'BTSD-ACAD-0015';
  const m = getDeviceModel(np2 ? 'BTSD-ACAD-0058' : id); if (!m) return null;
  const np1 = id === 'BTSD-0004';
  return {id, kind:np1 ? 'npx-assembly' : m.kind,modelId:m.deviceId, name:np1?'Neuropixels 1.0 · full reference assembly':np2?'Neuropixels 2.0 · NP2013 four-shank reference':m.name,
    scope:np1?'Implanted shank plus reconstructed base, cable and connector. Reported shank dimensions and 960 sites are distinguished from reconstructed package details.':np2?'Production NP2013 four-shank implant geometry. The measured shank dimensions and 5,120-site lattice are shared with the four-shank reference; no alpha base, flex, electronics or channel map is copied.':(m.modeledScope||m.notes),
    documented:np1?'10 mm × 70 × 24 µm shank (length × width × thickness); 960 sites, 384 simultaneous channels; 45 connector contacts.':(m.fidelity?.documented || []).join('; '),
    assumptions:np1?'Routing, component position, local outlines and cable bend are reconstructions. Geometric site indices are not the acquisition map.':(m.fidelity?.reconstructed||[]).join('; '),
    omitted:(m.fidelity?.omitted||[]).join('; '),sources:np2?[primary('imec · Neuropixels 2.0 NP2013 configuration','https://www.neuropixels.org/probe2-0'),...m.sources]:np1?[...m.sources,primary('Engineering package · reference dimensions, assumptions and primary sources','/models/neuropixels-engineering/specification.json')]:m.sources,
    license:m.licensedModel||null,glb:np1?'/models/neuropixels-engineering/models/neuropixels-reference-assembly.glb':m.licensedGlb,
    parts:id==='BTSD-0001'?[
      ['base','Silicon islands','One square of silicon per needle.'],
      ['glass','Glass grid','Insulating kerfs separate the conducting islands.'],
      ['pads','Backside pads','Pt / TiW / Pt pads are dry and unwired.'],
      ['shanks','Silicon cores','The etched flare meets the substrate beneath the insulation.'],
      ['sheath','Parylene C','The sleeve stops 50 µm short of the apex.'],
      ['contacts','Platinum tips','Only the outward platinum faces enter the wetted area.']
    ]:m.atlasGrid?[
      ['body','Parylene C','Section through the flexible carrier and lip.'],
      ['contacts','PtNR beds','Only the 1,024 circular top faces sense voltage.'],
      ['perfusion','Perfusion holes','500 µm through openings. Placement is reconstructed.'],
      ['routes','Buried metal','Two Cr/Au passes. Routes terminate at the bond region.'],
      ['marks','Registration','Corner and midpoint marks from Fig. S5.'],
      ['flex','Flexible tail','Assumed flat pose with a tapered transition.'],
      ['pcb','Extender','Rounded board envelope. Internal copper is unknown.'],
      ['lands','Bond and socket lands','Illustrative silver epoxy joints and output land field.']
    ]:partsFor(np1?'npx-assembly':m.kind,!!m.licensedGlb)
  };
}
function partsFor(k,licensed) {
  if(k==="time4h")return [['film','Folded polyimide','The U-shaped film folds at the sling.'],['active','Active sites','L1–L7 and R1–R7, 375 µm apart across faces.'],['ground','Split returns','Each row group has 109 connected apertures.'],['metal','Buried conductors','Reconstructed Pt tracks, pads, adhesion and Ir.'],['joint','Transition','MFI and interconnecting ceramic.'],['lead','Cable','16 insulated MP35N wires with silicone protection.'],['plug','NCP-16-DD','Mount and terminal arrangement are illustrative.'],['needle','Sling and needle','Illustrative threading pose.']];
  if (licensed) return [['insulator','Lead insulation','Insulating segments grouped by the source mesh names.'],['contacts','Conductive surfaces','The Lead-DBS asset groups conductive geometry; mesh count does not establish the number of electrical channels.']];
  return ({
   'npx-assembly':[['shank','Silicon shank','Surface-coated silicon carries the recording sites into tissue.'],['contacts','Recording sites','960 TiN site faces; 384 simultaneous readout channels.'],['base','Probe base and cap','Proximal package carries the electronics.'],['flex','Polyimide flex','Flex cable connects the rigid base to the external connector.'],['routes','Trace artwork','Illustrative routing, not a conductor netlist.'],['terminal','Terminal contacts','Flex termination mates with the external connector.'],['electronics','Package components','Reconstructed electronic packages; not a verified board layout.']],
   utah:[['base','Silicon base','Shared substrate establishes the shank grid.'],['shanks','Tapered shanks','Shafts position the tips at depth. Taper profiles are reconstructions.'],['contacts','Electrode tips','Exposed tip surfaces, not a known per-site acquisition mapping.']],
   neuralink:[['housing','Enclosure','Rigid implant package, shown in an unfurled display pose.'],['tab','Thread transition','Illustrative strain-relief transition.'],['threads','Flexible threads','Threads mechanically separate the contact rows from the enclosure.'],['contacts','Position marks','Paired ticks locate each site. The exposed shape and area are unknown.']],
   connexus:[['lead','Integrated lead','External relief and a cropped lead in an illustrative pose.'],['housing','Module body','Enclosure behind the electrode face.'],['face','Face and rim','Tissue-facing support and photo-informed rim.'],['wires','Microwire shafts','Penetrating wires; circular lattice is a reconstruction.'],['contacts','Microwire tips','The apex shows the contact position, not a measured exposed area.']],
   stentrode:[['scaffold','Stent scaffold','Expanding framework supports the electrode array inside the vessel.'],['collars','Contact mounts','Photo-informed supports between electrodes and struts.'],['lead','Lead stub','Illustrates the lead connection, not the whole cable.'],['contacts','Outward electrodes','Contact faces point outwards from the scaffold toward the vessel wall.']],
   'carbon-row':[['cores','Carbon fibers','Core surfaces of the parallel fiber row.'],['sleeves','Insulating sleeves','Coating surrounds each core and leaves a cut face.'],['contacts','Cut faces','Exposed ends at the distal recording surface.']],
   'chip-envelope':[['body','Package envelope','External envelope only; no internal die, electrode locations or antenna are inferred.']],
   'surface-grid':[['body','Contact carrier','This is the modeled contact-bearing film or chip crop, not necessarily its complete outline.'],['contacts','Contact faces','Modeled physical sites; count does not establish independent channels.']],
   'nerve-cuff':[['body','Cuff wall','Cylindrical carrier wraps around the nerve.'],['contacts','Lumen-facing contacts','Contacts face the nerve from the cuff wall.']],
   'flat-cuff':[['body','Flattening cuff','The lumen constrains the nerve cross section.'],['contacts','Lumen-facing contacts','Electrical interfaces along the inner cuff surface.']],
   'exposed-wire':[['body','Insulating jacket','Insulation bounds the exposed recording window.'],['contacts','Exposed conductor','The opening, not the entire wire, is electrically exposed.']],
   'cylindrical-lead':[['body','Lead body','Insulated support along the selected lead window.'],['contacts','Contact bands','Conductive surfaces along the lead; cable and generator are outside this crop.']],
   'planar-probe':[['body','Implanted shanks','Silicon structures bearing the recording sites.'],['contacts','Contact faces','Geometric electrode sites, not a channel bank selection.']],
  })[k] || [['body','Structure','Modeled device structure.'],['contacts','Contact surfaces','Modeled tissue interface.']];
}
