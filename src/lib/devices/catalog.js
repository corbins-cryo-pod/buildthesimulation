import {loadSpecimen} from '../crystal-palace/imaging/atlas/loader.mjs';
import {dimensions as uea,grid as utahSites} from '../crystal-palace/imaging/atlas/specimens/utah-physics.mjs';
import {cmSites,cmDimensions as cm} from '../crystal-palace/imaging/atlas/specimens/connexus.mjs';
import {n1,address} from '../crystal-palace/imaging/atlas/specimens/n1-physics.mjs';
import {dim as gridDims,positions as gridPositions,gridId} from '../crystal-palace/imaging/atlas/specimens/ptnrgrid.mjs';
import {dimensions3,locations3} from '../crystal-palace/imaging/atlas/specimens/stentrode.mjs';
import { probeDeviceModels } from './models-probes.js';
import { leadDeviceModels } from './models-leads.js';
import { surfaceDeviceModels } from './models-surface.js';
import { peripheralDeviceModels } from './models-peripheral.js';
import { implantedKinds, getImplantContacts } from './implant-contacts.js';
// Versioned geometry definitions. All dimensions and site coordinates are mm.
// Keep electrical channel selection separate from physical contact locations.
const utahSource = { label: 'Blackrock — Utah Array specifications and photographs', url: 'https://blackrockneurotech.com/products/utah-array/' };
const slantSource = { label: 'Blackrock — Slant Array specifications and side view', url: 'https://blackrockneurotech.com/products/slant-array/' };
export const deviceModels = {
  ...peripheralDeviceModels,
  ...surfaceDeviceModels,
  ...leadDeviceModels,
  ...probeDeviceModels,
  'BTSD-ACAD-0068': {
    id: 'neuropixels-opto-electrical-window', revision: 2, deviceId: 'BTSD-ACAD-0068', kind: 'surface-grid',
    appearance: { substrate: 'silicon', contact: 'titanium-nitride' },
    name: 'Neuropixels Opto · electrical recording window', slug: '107-neuropixels-opto-photonic-prototype',
    physicalSites: 960, simultaneousChannels: 384, rows: 480, columns: 2,
    rowPitch: 0.02, columnPitch: 0.048, pitch: 0.02, siteSize: 0.012,
    thickness: 0.033, width: 0.07, length: 9.6,
    specs: [['Modeled crop', 'Two columns of 480 electrical contacts; optics omitted'], ['Physical sites / simultaneous channels', '960 / 384; no channel map'], ['Contact size', '12 × 12 µm TiN'], ['Along-row / between-column pitch', '20 µm / 48 µm'], ['Crop envelope / thickness', '70 µm × 9.6 mm / 33 µm'], ['Not modeled', 'Tip, base, emitters, waveguides, fibers, layers and thermal effects']],
    notes: 'Electrical contact window only, not the complete optical probe. The 2026 paper defines 960 TiN contacts in two columns of 480, at 20 µm along-shank pitch and 48 µm between columns. All contacts are 12 × 12 µm. The 70 µm width and 33 µm total shank thickness are reported; the 9.6 mm length is a recording-window crop with half-row-pitch margins, not the 10 mm full shank. Contact-face extents are 60 µm × 9.592 mm. Positions use a centered local crop coordinate system, not coordinates relative to the unknown tip origin. The 14 blue and 14 red optical emitters, photonic waveguides, tip, base, cables, internal layers and coating texture are omitted. Neutral silicon and porous-TiN finishes distinguish the recording face; colors and roughness are illustrative. Geometric site IDs are not acquisition channel IDs. The 384 selectable channels are separate from 960 available sites. No optical fields, electrical fields, tissue response or thermal prediction is implemented.',
    sources: [{ label: 'Lakunina et al. (2026), Results, Figure 1 and fabrication methods', url: 'https://www.nature.com/articles/s41592-026-03076-z' }, { label: 'Published Supplementary Table 2, prototype dimensions', url: 'https://media.springernature.com/original/springer-static/esm/art%3A10.1038%2Fs41592-026-03076-z/MediaObjects/41592_2026_3076_MOESM1_ESM.pdf' }], references: [],
  },
  'BTSD-ACAD-0056': {
    id: 'neuropixels-ultra-np1110', atlasSpecimen:true, revision: 3, deviceId: 'BTSD-ACAD-0056', kind: 'ultra',
    appearance: { substrate: 'silicon', contact: 'titanium-nitride' },
    name: 'Neuropixels Ultra · NP1110 HD', slug: '83-neuropixels-ultra-high-density-probe',
    physicalSites:6144, simultaneousChannels:384, rows:768, columns:8,
    pitch:.006, siteSize:.005, thickness:.024, width:.070, length:10,
    modeledScope:'NP1110 shank, capped carrier and flex',
    specs: [['Sites / simultaneous channels','6,144 / 384'],['Recording field','768 rows × 8 columns'],['Site size / pitch','5 × 5 µm / 6 µm'],['Shank','10 mm × 70 µm × 24 µm']],
    notes:'The model shows the tip reference and all recording locations. The first-row offset, TiN relief, package details and straight flex pose are reconstructed. Site IDs are physical locations. Use the microscope to inspect bank routing.',
    sources: [{label:'imec NP1110 specifications',url:'https://www.neuropixels.org/_files/ugd/328966_5e6cfe79dad24d74b3f9a7ca97561f56.pdf'}, { label: 'Ye et al. (2025), NP Ultra geometry and dense configuration', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12981004/' }],
    references: [{ label: 'Published Neuropixels Ultra SEM and contact layout', url: 'https://cdn.ncbi.nlm.nih.gov/pmc/blobs/25e0/12981004/6f02148b34e4/nihms-2127598-f0001.jpg' }],
  },

  'BTSD-ACAD-0051': {
    id: 'ptnrgrid-1024-recording-patch', atlasSpecimen:true, revision: 3, deviceId: gridId, kind: 'surface-grid', atlasGrid:true,
    appearance: { substrate: 'parylene', contact: 'platinum-nanorod' },
    name: 'PtNRGrid · Figure 1C', slug:'74-ptnrgrid-platinum-nanorod-surface-arrays',
    modeledScope: '32 × 32 sensing field, flex and reconstructed extender. Select Contact detail to inspect a single well.',
    physicalSites:gridDims.n**2,simultaneousChannels:1024,rows:gridDims.n,columns:gridDims.n,
    pitch:gridDims.pitch/1000,siteSize:gridDims.diameter/1000,siteShape:'circle',siteDepth:gridDims.depth/1000,
    thickness:(gridDims.lower+gridDims.upper)/1000,width:32,length:32,
    specs:[['Sensing field','32 × 32 mm'],['Opening / recess','30 µm / about 2 µm'],['Pitch / center span','1 mm / 31 mm'],['Polymer / local lead stack','6.6 µm / 7.12 µm'],['Perfusion','0.5 mm through holes']],
    notes:'The two Cr/Au passes run beneath the upper parylene. A flat reconstruction follows Fig. 1C and Fig. S5. The flex ends at the bond region. The LGA pattern is illustrative and has no assigned pin map.',
    fidelity:{documented:['1,024 recording sites, 30 µm across','500 µm passive holes','100 mm flex and 150 mm extender annotations'],
      reconstructed:['Hole positions, fan, lead paths and board perimeter','Corner marks, bond pads and LGA field'],
      omitted:['Exact lithographic masks and socket routing','Acquisition electronics, rod-by-rod topology and implanted pose']},
    sources: [{ label: 'Tchoe et al. (2022), fabrication and Figure 1C', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9650779/' }],
    references: [{ label: 'Published PtNRGrid layouts, Figure 1', url: 'https://cdn.ncbi.nlm.nih.gov/pmc/blobs/2cf8/9650779/8e2a080ff0ff/nihms-1843201-f0001.jpg' }],
  },
  'BTSD-ACAD-0044': {
    id: 'active-microecog-196-recording-patch', revision: 2, deviceId: 'BTSD-ACAD-0044', kind: 'surface-grid',
    appearance: { substrate: 'polyimide', contact: 'platinum' },
    name: 'Active micro-ECoG · 196-site recording patch', slug: '65-active-microecog-auditory-cortex-array',
    physicalSites: 196, simultaneousChannels: null, rows: 14, columns: 14,
    pitch: 0.25, siteSize: 0.2, thickness: 0.025, width: 3.5, length: 3.5,
    specs: [['Physical sites / interface wires', '196 / 29; active multiplexing'], ['Layout', '14 × 14 sites, 250 µm center pitch'], ['Site size', '200 × 200 µm'], ['Recording-area envelope', 'Approximately 3.5 × 3.5 mm'], ['Multilayer thickness', 'Approximately 25 µm'], ['Omitted hardware', 'Switching layers, full film outline and cable']],
    notes: 'Flat recording-patch reference for the 2014 auditory-cortex array. Site count, matrix, pitch, size and multilayer thickness come from the paper. The 3.5 mm square uses the reported approximate recording-area envelope as a crop, not a recovered full film outline. Platinum contact faces are shown as surfaces without adding thickness above the published multilayer total. Switching electronics, interconnects, flexible cable and curved cortical placement are omitted. Electrical channel timing and tissue response are not modeled.',
    sources: [{ label: 'Escabí et al. (2014), electrode fabrication and Figure 1', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4137255/' }], references: [],
  },
  'BTSD-ACAD-0004': {
    id: 'neurograin-packaged-envelope', revision: 2, deviceId: 'BTSD-ACAD-0004', kind: 'chip-envelope',
    appearance: { substrate: 'silicon', surface: 'gold', contact: 'platinum' },
    name: 'Neurograin · packaged chip envelope', slug: '25-neurograins-wireless-microimplant-network',
    physicalSites: 0, simultaneousChannels: null, width: 0.65, length: 0.65, thickness: 0.25,
    specs: [['Modeled structure', 'One packaged chiplet; no electrode geometry'], ['Packaged dimensions', '650 × 650 × 250 µm, Figure 1'], ['Bare stimulating ASIC', '500 × 500 µm, Figure 2; thickness not given'], ['Not modeled', 'Contact pads, coil, microwire, hub and network placement']],
    notes: 'A dimensioned package envelope, not a complete electrode model. Figure 1 gives 650 × 650 × 250 µm chiplets; Figure 2 gives a 500 × 500 µm stimulating ASIC. These are different reported structures, not interchangeable sizes. The cuboid preserves only the packaged dimensions; its gold-toned top and dark sides follow the Figure 1 package photograph without inventing a circuit pattern. Contact pad geometry, internal coil, surface topography, optional stimulation microwire and hub are omitted. Zero exported sites means no site coordinates have been reconstructed, not that the device has no electrodes.',
    sources: [{ label: 'Lee et al. (2021), packaged chiplets in Figure 1', url: 'https://www.nature.com/articles/s41928-021-00631-8/figures/1' }, { label: 'Lee et al. (2021), stimulating ASIC in Figure 2', url: 'https://www.nature.com/articles/s41928-021-00631-8/figures/2' }], references: [],
  },
  'BTSD-ACAD-0005': {
    id: 'carbon-fiber-eight-fiber-row', revision: 2, deviceId: 'BTSD-ACAD-0005', kind: 'carbon-row',
    appearance: { substrate: 'carbon', contact: 'pedot' },
    name: 'Carbon fiber · eight-fiber row', slug: '26-carbon-fiber-electrode-arrays-michigan',
    physicalSites: 8, simultaneousChannels: null, pitch: 0.1537, diameter: 0.0084, coreDiameter: 0.0068, length: 4.5,
    specs: [['Modeled structure', 'One eight-fiber row, not the full dual-sided board'], ['Coated / bare diameter', '8.4 / 6.8 µm'], ['Pitch', '153.7 ± 1 µm measured; 152.4 µm board design'], ['Fiber length', '4.5 mm nominal within reported 4-5 mm range'], ['Tip interface', 'Cut carbon face; PEDOT:pTS thickness unknown'], ['Not modeled', 'PCB, second row, PEG and silicon supports']],
    notes: 'One straight eight-fiber row at the measured mean pitch. The paper describes eight board traces per side, a 6.8 µm carbon core and 800 nm radial parylene-C coating, yielding an 8.4 µm outer diameter. Length is a nominal 4.5 mm within the 4-5 mm chronic-array range, not a measured individual probe. The dark carbon core and transparent parylene sleeve retain their measured diameters. Flat cut tips are shown at the core diameter; PEDOT:pTS topography and electrochemical area are unknown. Board geometry, opposite row spacing, PEG insertion coating, silicon supports, wire connections and implanted pose are omitted. Contact area is exported as unknown.',
    sources: [{ label: 'Patel et al. (2015), fabrication and chronic-array methods', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4789140/' }], references: [],
  },
  'BTSD-ACAD-0003': {
    id: 'neurogrid-256-recording-patch', revision: 2, deviceId: 'BTSD-ACAD-0003', kind: 'surface-grid',
    appearance: { substrate: 'parylene', contact: 'pedot' },
    name: 'NeuroGrid · 256-site recording patch', slug: '24-neurogrid-pedot-pss-surface-array',
    physicalSites: 256, simultaneousChannels: null, rows: 16, columns: 16,
    pitch: 0.03, siteSize: 0.01, thickness: 0.004, width: 0.48, length: 0.48,
    specs: [['Physical electrodes', '256-site version in Figure 1'], ['Site size', '10 × 10 µm'], ['Inter-electrode spacing', '30 µm, modeled as center pitch'], ['Film thickness', '4 µm'], ['Reconstructed patch', '16 × 16 sites; 480 × 480 µm cropped film'], ['Not modeled', 'Interconnects, bonding pads and full film outline']],
    notes: 'Recording patch only, laid flat. Published site size, spacing and film thickness are preserved. The 16 × 16 layout is reconstructed from the 256-site figure, not a recovered fabrication mask. The 480 µm square film boundary is a crop with a half-pitch margin, not the device outline. Interconnects, bonding pads, connector and curved cortical pose are omitted. Contact layer thickness and electrical channel map are unknown. No electrical or tissue-response model is supplied.',
    sources: [{ label: 'Khodagholy et al. (2015), Figure 1 and NeuroGrid design', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4308485/' }],
    references: [{ label: 'Published NeuroGrid photograph and 256-site micrograph', url: 'https://cdn.ncbi.nlm.nih.gov/pmc/blobs/c8a2/4308485/03ccdbc32c21/nihms-645113-f0001.jpg' }],
  },
  'BTSD-IMBCI-0010': {
    id: 'connexus-421-cortical-reference', atlasSpecimen:true, revision: 3, deviceId: 'BTSD-IMBCI-0010', kind: 'connexus',
    appearance: { substrate: 'neutral-metal', contact: 'platinum-iridium' },
    name: 'Paradromics Connexus · 421-site reference', slug: '09-paradromics-connexus-acute-first-in-human',
    physicalSites: cm.sites, simultaneousChannels: null, acquiredInputsSONIC: 421,
    diameter: cm.diameter/1000, bodyThickness: cm.bodyDepth/1000, ceramicDiameter: cm.faceRadius/500,
    pitch: cm.pitch/1000, length: cm.length/1000, shaftDiameter: cm.wireDiameter/1000, tipLength: cm.tipSpan/1000,
    latticeRadiusSquared: cm.maskR2,
    modeledScope: 'Circular module with a cropped lead and 421 insulated microwires',
    fidelity: {documented:['10 mm titanium alloy case, 7 mm array, 300 µm pitch','Pt–Ir electrodes with Parylene C and bare ends'],
      reconstructed:['Grid crop, seal profile, housing depth, jacket thickness, tip exposure and lead pose'],
      omitted:['Internal bonds, routing, electronics and complete lead']},
    specs: [['Physical electrodes','421 Pt–Ir wires'],['Pitch / insertion depth','300 µm / 1.5 mm'],['Case / array','10 mm / 7 mm'],['Electrode diameter','40 µm nominal, coating convention unknown'],['SONIC recording','421 case-referenced inputs at 5.2 kHz per channel'],['Exposed area / routing','Unknown']],
    notes: 'SONIC describes the circular module. The 23-row crop, 2.3 mm casing depth, terminal taper and short bent lead are reconstructions. Site IDs identify physical locations. Sampling skew, exposed areas and channel routing remain unknown.',
    sources: [
      { label: 'Perkins et al. · SONIC, methods §§6.3 and 6.7', url:'https://www.biorxiv.org/content/10.1101/2025.09.30.679683v1.full.pdf#page=13' },
      { label: 'Paradromics — Connexus: 421 electrodes and 1.5 mm depth', url: 'https://paradromics.com/connexus/' },
      { label: 'Paradromics (2026) — 300 µm electrode spacing', url: 'https://paradromics.com/blog/paradromics-sfn-part-2/' },
      { label: 'Paradromics (2024) — circular, approximately 1 cm cortical module', url: 'https://paradromics.com/blog/neurotech-that-lasts/' },
      { label: 'Paradromics technical slides (2023), slide 71 — older package and <40 µm PtIr wires', url: 'https://www.bis.gov/media/documents/brain-computer-interface-export-controls-bci-day-1-.pdf' },
    ],
    references: [{ label: 'Paradromics — circular cortical module photograph (2024)', url: 'https://paradromics.com/wp-content/uploads/2024/05/Cortical-Module-Close-Up_Paradromics_2-copy.jpg' }],
  },
  'BTSD-0002': {
    id: 'neuralink-n1-64x16-2024-reference', atlasSpecimen:true, revision: 3, deviceId: 'BTSD-0002', kind: 'neuralink',
    appearance: { substrate: 'neutral-polymer', contact: 'neutral-metal' },
    name: 'Neuralink N1 · 64 × 16 · 2024 reference', slug: '02-neuralink-n1',
    physicalSites:n1.threads*n1.count, simultaneousChannels:n1.threads*n1.count,
    threadCount:n1.threads, sitesPerThread:n1.count, sitePitch:n1.pitch/1000,
    threadMinWidth:n1.min/1000, threadMaxWidth:n1.max/1000, threadThickness:n1.stack/1000,
    diameter:n1.diameter/1000, bodyThickness:n1.height/1000,
    fanPitch:n1.fan/1000, entryPitch:n1.entry/1000, threadStartY:n1.exitY/1000,
    contactStartY:(n1.originY-n1.s0+n1.start)/1000, threadEndY:(n1.originY-n1.s0+n1.end)/1000,
    firstSiteOffset:-n1.start/1000,
    specs:[['Positions','64 × 16 · 1,024'],['Pitch','200 µm on the neutral line'],['Thread','16–84 µm wide · 4.4 µm through a trace'],['Housing','Nominal 24 × 9 mm barrel'],['Paired ticks','Location only · area unknown'],['Pose','Illustrative · 2024 PRIME']],
    modeledScope:'2024 PRIME · four mounting holes, housing and 64 flexible ribbons',
    fidelity:{documented:['64 × 16 sites','200 µm pitch','2 / 0.4 / 2 µm film'],reconstructed:['Bends, taper, outer profiles, seat diameters and internal volumes'],omitted:['Contact masks, loops, trace routing and channel assignments']},
    notes:'The paired marks identify recording locations. Exposed area, loop geometry and channel mapping remain unknown. The fan, bends and package details are illustrative. Dimensions along the unfolded thread use its neutral line. The 128 × 8 GB-PRIME layout is separate.',
    sources: [
      { label: 'Neuralink — PRIME Study Progress Update (April 2024): 64 threads, 1,024 electrodes', url: 'https://neuralink.com/updates/prime-study-progress-update/' },
      { label: 'DJ Seo, Neuralink engineering interview (2024), 02:03–02:15 — pitch, thread stack and enclosure', url: 'https://lexfridman.com/elon-musk-and-neuralink-team-transcript/' },
      { label: 'ClinicalTrials.gov NCT06429735 — PRIME: N1 described as skull-mounted, wireless, rechargeable', url: 'https://clinicaltrials.gov/study/NCT06429735' },
      { label: 'UCLH (2025) — separately described 128 × 8 trial configuration', url: 'https://www.uclh.nhs.uk/news/uclh-evaluate-safety-and-functionality-neuralinks-brain-computer-interface-bci-technology' },
    ],
    references: [{ label: 'Neuralink — N1 exploded view from the 2024 PRIME update', url: 'https://cdn.buttercms.com/HsyAIkHURhOFMwmjO16q' }],
  },
  'BTSD-0003': {
    id: 'stentrode-16-500um-reference', atlasSpecimen:true, revision: 4, deviceId: 'BTSD-0003', kind: 'stentrode',
    appearance: { substrate: 'nitinol', contact: 'platinum' },
    name: 'Synchron Stentrode · 16-contact reference', slug: '03-stentrode-synchron',
    modeledScope:'16 recording disks, open scaffold, insulated conductors and a partial lead in the nominal expanded pose.',
    physicalSites: dimensions3.count, simultaneousChannels: dimensions3.count-1,
    length:dimensions3.length/1000, diameter:dimensions3.diameter/1000, electrodeDiameter:dimensions3.disk/1000,
    latticeRows: dimensions3.rows, latticeColumns: dimensions3.columns, neckLength: dimensions3.neck/1000,
    strutWidth: dimensions3.width/1000, strutThickness: dimensions3.thickness/1000,
    contactThickness: dimensions3.diskThickness/1000, contactMountDiameter: dimensions3.mountRadius/500, firstContactRow: 2,
    leadLength: dimensions3.lead/1000, leadDiameter: dimensions3.leadRadius/500,
    specs: [['Contacts','16 platinum disks · 500 µm diameter'],['Nominal scaffold','8 × 40 mm · nitinol'],['Reported spacing','About 3 mm'],['Recording','One on-array reference · P1 used 12 channels and P2 used 8'],['Reconstruction 4','Open cells, annular seats and insulated paths']],
    fidelity:{documented:['16 platinum electrodes on a nitinol scaffold'],reconstructed:['Angular layout, section, seats, lead paths and free pose'],omitted:['Full cable, receiver and delivery system']},
    notes:'Kacker et al. (2025). The contact pairs in this reconstruction span 3.12 mm by chord. The angular map, layer thicknesses, transition, insulating seats and lead paths are illustrative. Actual deployment and terminal assignments are unknown. The 12 mm cable excerpt ends at a section plane.',
    sources: [
      { label: 'Kacker et al. (2025) — device dimensions, section 2.2 and Figure 1', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11956166/' },
      { label: 'University of Melbourne — full paper PDF', url: 'https://minerva-access.unimelb.edu.au/server/api/core/bitstreams/57a1e343-1a2d-4651-9380-1957524f0a05/content' },
      { label: 'SWITCH study (2023) — separately reported contact area', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9857731/' },
      { label: 'Schone et al. (2025 preprint) — separately reported 300 µm contacts', url: 'https://www.medrxiv.org/content/10.1101/2025.09.19.25335875v1.full' },
    ],
    references: [{ label: 'Synchron — electrode close-up and research library', url: 'https://synchron.com/research' }, { label: 'Synchron — contact mount and curved strut photograph', url: 'https://cdn.sanity.io/images/e828r2sn/production/5cfebc7a8c391f90bfffba4ffd35cc02d654c82a-2400x1600.jpg' }],
  },
  'BTSD-0001': {
    // Existing Cortex experiments pin contact revision 1. Appearance refinement
    // leaves their exact apex coordinates and unknown contact areas unchanged.
    id: 'utah-10x10-1p5', atlasSpecimen:true, revision: 1, visualRevision: 3, deviceId: 'BTSD-0001', kind: 'utah',
    appearance: { substrate: 'silicon', contact: 'neutral-metal' },
    name: 'Utah Array · 10 × 10 · 1.5 mm',
    slug: '01-utah-microelectrode-array',
    physicalSites: uea.rows*uea.columns, simultaneousChannels: 96, channelScope: "Separate NeuroPort example only", connectedLeads: 0,
    rows: uea.rows, columns: uea.columns, pitch: uea.pitch/1000, baseWidth: uea.width/1000, baseThickness: uea.base/1000,
    minLength:uea.height/1000,maxLength:uea.height/1000,shaftRadius:uea.profile[0][1]/1000,tipLength:uea.exposure/1000,
    specs: [['Physical shanks','100 (10 × 10)'],['Connected leads','0 on this die · separate NeuroPort example 96'],['Pitch','400 µm'],['Substrate','4 × 4 × 0.2 mm'],['Length','1.5 mm'],['Pt exposure','50 µm research example']],
    modeledScope:'Unwired research die with 100 Pt sites. Select Site analysis in the microscope to vary exposure.',
    fidelity:{documented:['400 µm pitch, 1.5 mm shanks, 4 mm square substrate, 0.2 mm thick'],reconstructed:['Taper from Fig. 1A, circular cross sections, estimated glass relief, 50 µm mask from a published Pt process'],omitted:['Package, bundle and connector. No pin map or individual lot measurements.']},
    notes:'This Pt example combines a scaled SEM contour with a published research coating and rear pad stack. Area estimates are in the atlas model. Legacy Cortex coordinates and null measured areas are preserved.',
    sources: [utahSource,{label:'Fernández et al. · Fig. 1A',url:'https://doi.org/10.3389/fneng.2014.00024'},{label:'Research Pt control · Fig. 14',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4721275/'}],
    references: [{ label: 'Manufacturer Utah tissue-facing tips', url: 'https://blackrockneurotech.com/wp-content/uploads/Array-tip-e1691617824598.jpg' }, { label: 'Manufacturer 10 × 10 array backside photograph', url: 'https://blackrockneurotech.com/wp-content/uploads/Array-edges-e1691617416409.jpg' }],
  },
  'BTSD-0005': {
    id: 'usea-10x10-0p5-1p5', revision: 1, visualRevision: 2, deviceId: 'BTSD-0005', kind: 'utah',
    appearance: { substrate: 'silicon', contact: 'neutral-metal' },
    name: 'Utah Slanted Array · 0.5–1.5 mm',
    slug: '05-utah-slanted-electrode-array-usea',
    physicalSites: 100, simultaneousChannels: null,
    rows: 10, columns: 10, pitch: 0.4, baseWidth: 4, baseThickness: 0.2,
    minLength: 0.5, maxLength: 1.5, shaftRadius: 0.04, tipLength: 0.08,
    specs: [['Physical shanks', '100 (10 × 10)'], ['Pitch', '400 µm center to center'], ['Length gradient', '0.5–1.5 mm, linear by column'], ['Substrate', '4 × 4 × 0.2 mm (family assumption)'], ['Wired channels', 'Configuration-dependent; not assigned']],
    notes: 'Uses the manufacturer’s 0.5–1.5 mm feature description; its specification table separately lists custom 0.75–1.5 mm lengths. The exact ten-column progression is an idealization. Substrate dimensions follow the Utah family; maximum shaft radius, smoothly tapering profile with basal flare, and the highlighted tip region are illustrative. The profile follows the source silhouette, not a measured fabrication profile. Leads and connector are omitted.',
    sources: [slantSource, utahSource],
    references: [{ label: 'Manufacturer slanted-array side-view rendering', url: 'https://blackrockneurotech.com/wp-content/uploads/2023/04/1-Slant_Array_Electrode_Longevity_Array.png' }],
  },
  'BTSD-0004': {
    id: 'neuropixels-1p0-shank', revision: 2, deviceId: 'BTSD-0004', kind: 'neuropixels',
    appearance: { substrate: 'silicon', contact: 'titanium-nitride' },
    name: 'Neuropixels 1.0 · recording shank',
    slug: '04-neuropixels-probe',
    physicalSites: 960, simultaneousChannels: 384,
    length: 10, width: 0.07, thickness: 0.024, tipLength: 0.175,
    siteSize: 0.012, rowPitch: 0.02, columnPitch: 0.016, firstSiteFromTip: 0.2,
    specs: [['Physical sites / simultaneous channels', '960 / 384'], ['Shank', '10 mm × 70 µm × 24 µm'], ['Contact size', '12 × 12 µm (144 µm²)'], ['Layout', '4 staggered columns, 2 sites per row'], ['Pitch', '20 µm between rows; 16 µm between column positions']],
    notes: 'Neuropixels 1.0 only; research recording probe. True-scale shank and sites. The 175 µm in-plane tip taper follows the manufacturer datasheet; the 200 µm tip-to-first-row offset is approximate. Silicon and porous TiN have distinct neutral finishes; colors and roughness are visual approximations. All 960 sites are shown; the selectable 384-channel mapping is not modeled. External base electronics, flex cable and headstage are omitted. Use Tip detail to see contacts at true scale.',
    sources: [
      { label: 'Neuropixels 1.0 datasheet — 175 µm tip length and shank dimensions', url: 'https://www.neuropixels.org/_files/ugd/832f20_4a14406ba1204e60ae8534b09e201b49.pdf' },
      { label: 'Neuropixels — 1.0 probe specifications and gallery', url: 'https://www.neuropixels.org/probe1-0' },
      { label: 'Steinmetz et al. (2021) — NP 1.0 / 2.0 geometry comparison', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8244810/' },
      { label: 'Allen Institute — contact geometry', url: 'https://allenswdb.github.io/background/neuropixels-description.html' },
    ],
    references: [{ label: 'Neuropixels Central — 1.0 product photograph', url: 'https://www.neuropixelscentral.org/neuropixels1' }],
  },
};

export function getDeviceModel(deviceId) { return deviceModels[deviceId] ?? null; }

// A presentation pose, never a patient-specific implantation trajectory.
export function getNeuralinkThread(model, thread) {
  const index = thread - (model.threadCount - 1) / 2;
  return { entryX: index * model.entryPitch, exitX: index * model.fanPitch };
}

// Right-handed local coordinates: substrate/tip plane is XY; insertion is +Z.
// Utah origin: center of substrate tissue-facing surface. NP origin: shank base.
import {positions as timePositions, terminalTable} from '../crystal-palace/imaging/atlas/specimens/time4h-data.mjs';
function timeContacts(role){
  return timePositions().filter(a=>a.role===role).map(a=>({id:a.id,terminal:a.terminal,role,normal:a.normal,channel:null,
    positionMm:a.center.map(x=>x/1000),contactAreaMm2:a.areaUm2/1e6,positionMeaning:'SIROF opening centre, folded pose'}));
}
export function getContactGeometry(model) {
  if(model.kind==='time4h')return timeContacts('drive');
  if(model.kind==='ultra')return loadSpecimen(model.deviceId).sites.map(t=>({
    id:t.id,terminal:t.terminal,instance:t.instance,positionMm:t.center.map(v=>v*.001),normal:[0,0,1],
    channel:null,contactAreaMm2:t.areaUm2*1e-6,positionMeaning:'TiN center at the groove floor'
  }));
  if(model.atlasGrid)return gridPositions().map(a=>({id:a.id,positionMm:a.center.map(x=>x*.001),normal:[0,0,1],channel:null,terminal:a.terminal,contactAreaMm2:a.areaUm2*1e-6,positionMeaning:'PtNR floor center, relative to the lip'}));
  if (implantedKinds.has(model.kind)) return getImplantContacts(model);
  const sites = [];
  if (model.kind === 'chip-envelope') {
    // No contact geometry has been recovered from the package dimensions.
  } else if (model.kind === 'carbon-row') {
    for (let i = 0; i < model.physicalSites; i++) sites.push({ id: `site-${i}`, positionMm: [(i - (model.physicalSites - 1) / 2) * model.pitch, 0, model.length], normal: [0, 0, 1], channel: null, contactAreaMm2: null, positionMeaning: 'nominal cut tip center; coating geometry unknown' });
  } else if (model.kind === 'surface-grid') {
    for (let row = 0; row < model.rows; row++) for (let col = 0; col < model.columns; col++) {
      sites.push({ id: `r${row}-c${col}`, positionMm: [(col - (model.columns - 1) / 2) * (model.columnPitch ?? model.pitch), (row - (model.rows - 1) / 2) * (model.rowPitch ?? model.pitch), model.siteDepth ? -model.siteDepth : 0], normal: [0, 0, 1], channel: null, contactAreaMm2: model.contactAreaKnown === false ? null : model.siteShape === 'circle' ? Math.PI * (model.siteSize / 2) ** 2 : model.siteSize ** 2, positionMeaning: 'contact center in reconstructed recording crop; depth relative to substrate face' });
    }
  } else if (model.deviceId === 'BTSD-0001') {
    for (const a of utahSites()) sites.push({id:a.id,positionMm:a.center.map(x=>x/1000),channel:null,contactAreaMm2:null,positionMeaning:'shank apex; exposed-region centroid unknown'});
  } else if (model.kind === 'utah') {
    for (let row = 0; row < model.rows; row++) {
      for (let col = 0; col < model.columns; col++) {
        sites.push({ id: `r${row}-c${col}`, positionMm: [
          (col - (model.columns - 1) / 2) * model.pitch,
          (row - (model.rows - 1) / 2) * model.pitch,
          model.minLength + (model.maxLength - model.minLength) * col / (model.columns - 1),
        ], channel: null, contactAreaMm2: null, positionMeaning: 'shank apex; exposed-region centroid unknown' });
      }
    }
  } else if (model.kind === 'neuropixels') {
    for (let row = 0; row < model.physicalSites / 2; row++) {
      for (let side = 0; side < 2; side++) {
        const col = side * 2 + row % 2;
        sites.push({ id: `site-${row * 2 + side}`, positionMm: [
          (col - 1.5) * model.columnPitch, -model.thickness / 2,
          model.length - model.firstSiteFromTip - row * model.rowPitch,
        ], channel: null, contactAreaMm2: model.siteSize ** 2, positionMeaning: 'contact center' });
      }
    }
  } else if (model.kind === 'connexus') {
    for(const t of cmSites())sites.push({id:t.id,instance:t.instance,terminal:t.terminal,latticeIndex:t.latticeIndex,
      positionMm:t.center.map(x=>x/1000),channel:null,contactAreaMm2:null,positionMeaning:t.positionMeaning});
  } else if (model.kind === 'neuralink') {
    for(let i=0;i<model.physicalSites;i++){
      const a=address(Math.floor(i/n1.count),i%n1.count);
      sites.push({id:a.id,threadIndex:a.thread,contactIndex:a.contact,positionMm:a.center.map(v=>v/1000),
        neutralMm:a.neutralUm.map(v=>v/1000),sMm:a.sUm/1000,terminal:a.terminal,
        normal:a.normal,channel:null,contactAreaMm2:null,wetAreaMm2:null,effectiveAreaMm2:null,
        positionMeaning:'Location on outer film of illustrated bend. Exposed mask unknown.'});
    }
  } else if (model.kind === 'stentrode') {
    for(const s of locations3()){
      const permute=([x,y,z])=>[z,x,y];
      sites.push({id:s.id,positionMm:permute(s.center).map(v=>v*.001),normal:permute(s.normal),channel:null,
        terminal:s.terminal,instance:s.instance,contactAreaMm2:s.areaUm2*1e-6,
        areaMeaning:'Projected circular face. Wetted and electrochemically effective areas unknown.',
        positionMeaning:'Reconstructed face center. T16 is the illustrative common reference.'});
    }
  } else throw new Error(`Unsupported model kind: ${model.kind}`);
  return sites;
}

export function exportGeometry(model) {
  if(model.kind==='time4h')return {schemaVersion:1,units:'mm',model,origin:'Ribbon elbow, mid-gap',coordinateSystem:'X lead, Y strip, Z toward L',
    sites:getContactGeometry(model),returns:timeContacts('return'),terminals:terminalTable(timePositions()),
    simulationNote:'Logical channel labels only. Ground apertures share one return per face. No cross-tie assumed.'};

  if(model.kind==='ultra'||model.atlasGrid){
    const spec=loadSpecimen(model.deviceId);
    return {schemaVersion:1,units:'mm',coordinateSystem:'right-handed; '+spec.axes.join(', '),
      origin:spec.origin,model,sites:getContactGeometry(model),simulationNote:spec.circuit.conditions};
  }
  if (implantedKinds.has(model.kind)) return { schemaVersion: 1, units: 'mm', coordinateSystem: 'right-handed; longitudinal axis +Z, angle zero +X toward +Y; no implanted pose inferred', origin: model.kind === 'planar-probe' ? 'center of shank base; insertion +Z, contact face -Y' : 'cross-section center at the start of modeled axial crop (Z=0); complete cable and tip outside crop omitted where stated', model, sites: getContactGeometry(model), simulationNote: 'Geometric reference only. Contact surfaces have distributed normals. No acquisition map or validated electrical or tissue model is supplied.' };
  return { schemaVersion: 1, units: 'mm', coordinateSystem: model.kind === 'surface-grid' ? 'right-handed; recording crop rows +Y, columns +X, face normal +Z; not a shank insertion axis, tip-relative origin or implanted pose' : model.kind === 'stentrode' ? 'right-handed; scaffold longitudinal axis +Z; radial outward normals' : model.kind === 'neuralink' ? 'right-handed; display fan extends +Y; film normals follow bend; not an implanted pose' : 'right-handed; insertion +Z; see origin',
    ...(model.kind==='stentrode'?{glbToMillimetres:{scale:1000,axes:['z','x','y']}}:{}),
    origin: model.kind === 'chip-envelope' ? 'center of package; no implant pose or electrode coordinates' : model.kind === 'carbon-row' ? 'center of row at fiber roots; straight fibers extend +Z' : model.kind === 'surface-grid' ? 'center of flat recording crop; substrate occupies negative Z; anatomy and tip origin not inferred' : model.kind === 'stentrode' ? 'center of proximal scaffold end; scaffold Z=0 to length; illustrative lead extends into negative Z' : ['utah', 'connexus'].includes(model.kind) ? 'center of tissue-facing substrate surface' : model.kind === 'neuralink' ? 'housing axis, Z=0 at the film surface at s=1.6 mm' : 'center of shank base',
    model, sites: getContactGeometry(model),
    simulationNote: 'Geometric reference only. Assign channels, transform to tissue coordinates and supply a validated electrical model before simulation. Null area/channel values are unknown, not zero.' };
    }
