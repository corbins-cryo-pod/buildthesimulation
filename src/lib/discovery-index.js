import { deviceRoutes } from './device-routes.js';
import { profilesFor } from './device-manufacturing.js';
import { getCollection } from 'astro:content';
import { buildDeviceCodes } from './device-code.js';
import { compareDeviceEntries } from './device-order.js';
import { compareOrganizations, classifyOrganization } from './organization-classification.js';
import { resolveFacets } from './device-facets.js';
import { deviceModels } from './devices/catalog.js';
import { organizationDisplayName, organizationSearchNames } from './organization-names.js';
import { cleanDiscoveryTitle } from './discovery.js';
import { equipment, zones } from '../data/equipment/index.js';
import prototypesRelease from '../data/equipment-prototypes-2026-11-27.json';

// One search index per deployment, not an embedded copy in every HTML page.
// Entries inherit titles, tags and status from the existing source catalogs.
export async function buildDiscoveryIndex() {
  const [organizations, hardware, studies] = await Promise.all([
    getCollection('companies'), getCollection('designs'), getCollection('applications'),
  ]);
  const companies = organizations.filter(entry => !entry.data.draft).sort(compareOrganizations);
  const devices = hardware.filter(entry => !entry.data.draft).sort(compareDeviceEntries);
  const applications = studies.filter(entry => !entry.data.draft).sort((a,b) => a.data.order - b.data.order);
  const deviceCodes = buildDeviceCodes(organizations, hardware, studies);
  return [
    ...companies.map(entry => {
      const program = classifyOrganization(entry).primary;
      return {
        type: 'Organizations', title: organizationDisplayName(entry.slug, entry.data.title),
        href: `/companies/?org=${entry.slug}`,
        detail: [entry.data.kind, program?.code].filter(Boolean).join(' · '),
        summary: entry.data.location ?? '',
        keywords: [...(entry.data.tags ?? []), ...organizationSearchNames(entry.slug), entry.data.description ?? '', entry.data.region ?? '', program?.name ?? '', ...(program?.interfaces ?? [])],
      };
    }),
    ...devices.map(entry => {
      const facets = resolveFacets(entry.data);
      return {
        type: 'Devices', title: cleanDiscoveryTitle(entry.data.title),
        href: `/devices/${entry.slug}/`,
        detail: [entry.data.modality, entry.data.status, deviceCodes[entry.slug]].filter(Boolean).join(' · '),
        summary: entry.data.description ?? '',
        keywords: [deviceCodes[entry.slug] ?? '', entry.data.interface_class ?? '', ...(entry.data.tags ?? []), ...(facets.axis ?? []), ...(facets.form ?? []), ...(facets.function ?? []), facets.regulatory ?? ''],
      };
    }),
    ...devices.filter(entry => profilesFor(entry.slug).length).map(entry => ({
      type: 'Tools', title: cleanDiscoveryTitle(entry.data.title) + ' · Manufacturing',
      href: `/devices/${entry.slug}/#device-manufacturing`, detail: 'Device sheet',
      summary: profilesFor(entry.slug).map(profile => profile.title).join(' · '),
      keywords: ['fabrication', 'process', 'manufacturing', 'workflow'],
    })),
    ...deviceRoutes.map(({ key, label, configuration }) => ({
      type: 'Tools', title: label === configuration ? label : label + ' · ' + configuration,
      href: '/simulations/foundry/?probe=' + key, detail: 'Device Foundry',
      summary: 'Inspect the process, choose instruments or open the workbench.',
      keywords: ['fabrication', 'workbench', 'Crystal Palace', 'foundry'],
    })),
    ...applications.map(entry => ({
      type: 'Applications', title: cleanDiscoveryTitle(entry.data.title),
      href: `/applications/${entry.slug}/`,
      detail: entry.data.status ?? '', summary: entry.data.modality ?? '',
      keywords: [entry.data.description ?? '', ...(entry.data.tags ?? []), ...(entry.data.devices ?? []), ...(entry.data.orgs ?? [])],
    })),
    {
      type: 'Tools', title: 'Research Downloads', href: '/research-downloads/',
      detail: 'Methods and reproducibility',
      summary: 'Review lab methods, source code, datasets, tests and the Single-Neuron Control archive.',
      keywords: ['download', 'reproducibility', 'methods', 'evidence', 'archive', 'ZIP', 'CSV', 'software', 'GitHub'],
    },
    ...Object.values(deviceModels).map(model => ({
      type: '3D models', title: model.name, href: `/devices/${model.slug}/#instrument-plate`,
      detail: '3D reference', summary: 'Documented reconstruction',
      keywords: [model.deviceId, model.slug ?? '', ...(model.specs ?? []).flatMap(spec => spec)],
    })),
    ...(() => {
      const zoneName = Object.fromEntries(zones.map(zone => [zone.id, zone.name]));
      return equipment.map(record => ({
        type: 'Equipment', title: `${record.id} · ${record.name}`,
        href: `/simulations/equipment/${record.id}/`,
        detail: record.model ?? '', summary: record.purpose ?? '',
        keywords: [record.id, record.name ?? '', record.model ?? '', zoneName[record.id.slice(0, 2)] ?? ''],
      }));
    })(),
    ...(() => {
      const foundryLabs = [
      ['Foundry 01 · Utah Array', '/simulations/utah-array-fabrication/', 'Carry a 10 x 10 workpiece through modeled dicing, glass fill, shaping and inspection.', 'utah array silicon geometry and isolation foundry fabrication virtual'],
      ['Foundry 02 · Neuropixels 1.0', '/simulations/neuropixels-foundry/', 'Modeled lithography, deposition, polishing and etching; a blocked via changes synthetic AP and LFP recordings across bank selections.', 'neuropixels 1.0 active cmos, reference process foundry fabrication virtual'],
      ['Foundry 03 · Masmanidis 64D', '/simulations/masmanidis-64d-foundry/', 'All 64 metal paths traced from UCLA’s 2017 reticle, SOI-to-PCB flow, open and nominal signal paths through the published pin mapping.', 'masmanidis 64d passive silicon, open gds foundry fabrication virtual'],
      ['Foundry 04 · Flex-rigid ECoG', '/simulations/flex-rigid-ecog-foundry/', 'Patterning to assembly; one reference line on a 31-channel bank versus the shared-reference case.', 'flex-rigid ecog flexible surface array, 124 recording sites foundry fabrication virtual'],
      ['Foundry 05 · Self-closing nerve cuff', '/simulations/self-closing-cuff-foundry/', 'Build the modeled flexible stack, close it around an inert mandrel, compare curvature, fit and channel continuity.', 'self-closing nerve cuff soft peripheral interface, benchtop model foundry fabrication virtual'],
      ['Foundry 06 · Stentrode research prototype', '/simulations/stentrode-foundry/', 'Reconstructed eight-site scaffold; continuity and geometric seating on an inert test fixture.', 'stentrode research prototype endovascular scaffold, inert fixture foundry fabrication virtual'],
      ['Foundry 07 · TIME-4H', '/simulations/time-4h-foundry/', 'Pattern and fold a modeled flexible circuit; two independent return nets and channel continuity on a benchtop fixture.', 'time-4h folded thin film, ground topology foundry fabrication virtual'],
      ['Foundry 08 · Foundry tool fit', '/simulations/foundry/tool-fit/', 'Check size, resolution and process limits before assigning a register instrument.', 'foundry tool fit equipment compatibility, conditional gates foundry fabrication virtual'],
      ['Foundry 09 · Neuropixels family bench', '/simulations/neuropixels-family/', 'Compare documented shank, site and channel limits across variants and an ideal fault on a synthetic signal.', 'neuropixels family bench active cmos, capacity and routing foundry fabrication virtual'],
      ['Foundry 10 · PtNRGrid', '/simulations/ptnrgrid-foundry/', 'Compare array configurations and registered metal layers; which reconstructions need full-panel support or outside processing.', 'ptnrgrid large-panel thin film, pt-ag dealloying foundry fabrication virtual'],
      ['Foundry 11 · Four-mask mesh electronics', '/simulations/mesh-electronics-foundry/', 'Four separate mask layers; reconstructed conductor paths against connector placement and continuity checks.', 'four-mask mesh electronics su-8 and au, flexible routing foundry fabrication virtual'],
      ['Foundry 12 · Rolled microchannel scaffold', '/simulations/rolled-microchannels-foundry/', '84-lumen geometry versus the 59-lumen configuration; blockage and wire continuity as independent observations.', 'rolled microchannel scaffold passive microfluidics, geometry and continuity foundry fabrication virtual'],
      ['Foundry 13 · Photovoltaic retinal pixel', '/simulations/retinal-photovoltaic-foundry/', 'Published silicon pixel process and ideal photoelectric isolation; PRIMA architecture without assuming its unpublished process.', 'photovoltaic retinal pixel published silicon predecessor, device boundary foundry fabrication virtual'],
      ['Foundry 14 · Process handoff bench', '/simulations/foundry/process-handoff/', 'Why a candidate tool output does not automatically meet the next station’s conditions.', 'process handoff bench manufacturing handoffs, compatibility foundry fabrication virtual'],
      ['Foundry 15 · NeuroGrid and OECT', '/simulations/neurogrid-oect-foundry/', 'Separate the passive electrode stack from an organic-transistor route; ideal impedance and transfer checks.', 'neurogrid and oect passive electrode vs active transistor foundry fabrication virtual'],
      ['Foundry 16 · Utah and Slant geometry', '/simulations/utah-slant-compare/', 'Flat array versus measured slant envelope and modeled length gradients; dicing, isolation and continuity as separate checks.', 'utah and slant geometry bulk silicon, cut geometry foundry fabrication virtual'],
      ['Foundry 17 · Transparent graphene stacks', '/simulations/graphene-stack-compare/', 'Compare distinct published transparent graphene routes and how layer identity changes optical and electrical checks.', 'transparent graphene stacks transfer and direct-growth references foundry fabrication virtual'],
      ];
      return foundryLabs.map(([title, href, summary, keywords]) => ({type: 'Tools', title: title.replace(/^Foundry [0-9]+ · /, ''), href, detail: href.startsWith('/simulations/foundry/') ? 'Process check' : 'Earlier workshop', summary, keywords: keywords.split(' ')}));
    })(),
    ...prototypesRelease.devices.map(device => ({
      type: 'Tools', title: `Prototype ${device.id} · ${device.title}`,
      href: device.href, detail: 'Interactive 3D prototype', summary: device.summary,
      keywords: [device.id, device.title, 'prototype', '3D', 'equipment'],
    })),
    ...[
      ['Cochlear Implant Laboratory', '/simulations/cochlear-implant/', 'Explore the human cochlea from the spiral to the ribbon synapse and compare electrode placements with modeled nerve responses', 'cochlea cochlear implant hearing auditory nerve spiral ganglion array electrode fibers middle ear ossicles micro-CT organ of Corti hair cells tonotopy spike trains histology'],
      ['Cochlear Implant Processor and Active Nerve', '/simulations/cochlear-implant/processor/', 'Compare sound coding, finite-contact fields and propagated spikes in an active auditory nerve model', 'cochlear implant hearing auditory nerve Rattay CIS n-of-m vocoder electrode recruitment spike raster threshold'],
      ['Cochlear Implant Processor Methods and Validation', '/simulations/cochlear-implant/methods/', 'Equations, numerical comparisons and experiment guide for the processor and active nerve model', 'cochlear auditory nerve methods validation finite disk Greenwood Rattay pulse charge numerical convergence'],
      ['Vision Laboratory', '/simulations/retinal-implant/', 'Trace light from the eye to ganglion axons and compare implant fields and placement in the unified Retina Laboratory', 'vision pathways retina laboratory retinal epiretinal subretinal suprachoroidal implant surgery implantation electrical phosphene axon map Argus optic nerve ganglion LGN visual cortex photoreceptor mosaic physiology vision prosthesis pulse2percept charge PRIMA photovoltaic optogenetic bipolar neuron'],
      ['Retinal Implant Trials', '/simulations/retinal-implant/#rd-lab', 'Compare subretinal photovoltaic implants on video and inspect the S28 electrode field, axon responses and wafer process', 'vision laboratory retina pillar fabrication photodiode silicon gdsii masks S28 P30 electrical stimulation video'],
      ['Retinal Models and Verification', '/simulations/retinal-implant/methods/', 'Percept equations, field assumptions, independent references and sampling limits', 'retinal methods numerical verification convergence Watson Jansonius Beyeler Granley field current'],
      ['PRIMA Models and Verification', '/simulations/retinal-implant/prima/methods/', 'Published ProViSim reference, reduced circuit and half-space field assumptions, independent numerical validation', 'PRIMA methods reference validation circuit optical power ProViSim RPSim'],
      ['Biohybrid Interface Laboratory', '/simulations/biohybrid-innervation/', 'Compare graft and host growth, recordings and axon selectivity in one laboratory', 'biohybrid nerve graft innervation regeneration 90 day wells device taper growth axon neuron nerve tissue archive'],
      ['Biohybrid well map', '/simulations/biohybrid-innervation/#census', 'Find the first failed screen for a simulated well and inspect the cell in 3D', 'biohybrid day 90 cell loss bottleneck support electrode receiver 10000 10240'],
      ['Biohybrid paired trials', '/simulations/biohybrid-innervation/#trials', 'Replay day-90 designs by seed and examine the effect of link probability and cell loss', 'biohybrid paired 90 day trials design sensitivity growth survival loss'],
      ['Biohybrid axon resolution', '/simulations/biohybrid-innervation/#axon', 'Test bipolar cells, matched controls and selectivity at insulated electrode wells', 'biohybrid ganglion replacement microelectrode axon resolution B3 fiber MRG aperture'],
      ['Axon stimulation modes', '/simulations/biohybrid-innervation/#modalities', 'Compare electrical, optical, spectral and magnetic drive', 'biohybrid axon stimulation modality selectivity spectral coil opsin photostimulation controls'],
      ['Merkel cell laboratory', '/simulations/biohybrid-innervation/#merkel', 'Compare paired layouts and follow parent axons to receptor chambers', 'biohybrid merkel cells tactile sensory 128 layouts receiver command DRG growth cone gate selector optical two wells'],
      ['Merkel study data', '/simulations/biohybrid-innervation/#questions', 'Browse 273 questions and download the original four-hour study', 'biohybrid merkel data research results atlas evidence files source simulations run csv zip'],
      ['Biohybrid living bridge', '/simulations/biohybrid-innervation/#bridge', 'Active engineered axonal bridge, host–graft synapses, finite electrode contacts and calculated recordings', 'biohybrid living electrode micro-TENN neural tissue graft engineered axon bridge Hodgkin Huxley synapse stimulation recording growth'],
      ['Biohybrid Methods and Validation', '/simulations/biohybrid-interface/methods/', 'Biophysical equations, evidence register, convergence studies and independent NEURON verification', 'biohybrid methods evidence references HH cable finite contact NEURON numerical validation growth limitations'],
      ['Biohybrid Crucial Questions and Answers', '/simulations/biohybrid-interface/questions/', '34 source-backed scientific questions, causal controls, source attribution and the next model-development decisions', 'biohybrid questions answers causal audit synapses off direct activation response sweep graft host recording threshold uncertainty'],
      ['Neural Interface Laboratory', '/cortex/', 'Watch a cortical neuron fire, record with a patch or movable electrode and compare stimulation protocols.', 'cortical neural interface laboratory cortex current clamp continuous recording probe Utah membrane physics finite disk stimulation extracellular selectivity optimization verification single neuron'],
      ['Neural Interface Laboratory · Selectivity', '/cortex/?mode=selectivity', 'Optimize electrode pulses and compare evoked recordings from a target neuron and its neighbors.', 'pulse patterns passive stimulation electrode placement neural response optimizer'],
      ['Neural Interface Laboratory · Verification', '/cortex/?mode=verification', 'Test selectivity across placements and solver resolutions, then inspect the human spike prediction study.', 'neural stimulation verification laboratory human spike prediction probe placement refinement'],
      ['Neural Interface Laboratory · Cellular Electrophysiology', '/cortex/#electrophysiology', 'Current clamp, membrane-channel kinetics and passive cable spread in one laboratory', 'current clamp membrane biophysics cable explorer soma ion channel voltage step steady state kinetics electrophysiology'],
      ['Neural Interface Laboratory · Methods and validation', '/cortex/#references', 'Read methods, compare fields and verify models against reference runs', 'cortex scientific sources equations neuron validation finite contact benchmark field gallery numerical verification'],
      ['Neural Interface Laboratory · Population', '/cortex/?mode=population', 'Seeded random distance clouds, shells and grids of distinct human cells', 'cortex population laboratory randomize randomization shuffle seed distance cloud neurons stimulation'],
      ['Cortical Stimulation and Recording Laboratory', '/simulations/cortical-stimulation/', 'Cortical recruitment, evoked voltages and spontaneous neural activity', 'cortical stimulation lab cortical recording lab cortex slab depth electrodes ongoing signals'],
      ['Peripheral Nerve Regeneration Laboratory', '/simulations/nerve-regeneration/', 'Degeneration, repair, axon growth, remyelination and reproducible experiments', 'peripheral nerve regeneration Schwann myelin Wallerian conduit graft axon repair'],
      ['Nerve Regeneration Model and Evidence', '/simulations/nerve-regeneration/methods/', 'Equations, primary studies, assumptions and numerical verification', 'nerve regeneration methods evidence sources validation equations'],
      ['Peripheral nerve sandbox', '/sim/', 'Nerve cross-sections and pulses', 'peripheral nerve cuff simulation'],
      ['Neural interface designer', '/simulations/interface-designer/', 'Electrode geometry and routing', 'design electrode layout exports'],
      ['Masmanidis 64D reticle study', '/devices/masmanidis-64d/', 'Inspect each electrode, metal path and connector pin.', 'UCLA engineering reference silicon'],
      ['Equipment development', '/simulations/equipment/development/', 'Compare model revisions, prototypes and development history.', 'archive updates roadmap'],
      ['Simulation Laboratory', '/simulations/crystal-palace/', 'Operate instruments in Crystal Palace on screen or in VR.', 'VR WebXR'],
      ['Device comparison', '/devices/compare/', 'Compare specifications by interface and metric.', 'specifications compare'],
      ['3D models · Devices', '/devices/models/', 'Reference hardware geometry', 'models inspect implants'],
      ['Equipment', '/simulations/equipment/', 'Find models, manuals and photos by instrument and research zone', 'equipment register instruments laboratory zone patch clamp microscope aligner revised previews simulation laboratory library'],
      ['Simulation Laboratory shared virtual lab', '/simulations/shared-virtual-lab/', 'One virtual lab plan, three connected experiment routes', 'simulation laboratory shared lab station experiment route handoff'],
      ['Lab updates', '/simulations/equipment/updates/', 'Simulation Laboratory equipment updates and verified workflows', 'lab updates equipment workflows verified'],
      ['Device Foundry', '/simulations/foundry/', 'Virtual fabrication workflows for silicon probes, flexible arrays and peripheral cuffs', 'foundry fabrication virtual labs devices manufacturing'],
      ['Fabrication physics guide', '/simulations/foundry/#physics-guide', 'Follow a fabrication defect from the mask to the amplifier. Inspect instrument controls and readouts.', 'foundry physics guide manual instrument signal'],
      ['Manufacturing workflow atlas', '/simulations/foundry/#atlas', 'Catalog devices, fabrication configurations, register matches and outside-facility steps', 'foundry atlas manufacturing workflow process route catalog'],
      ['Interactive equipment prototypes', '/simulations/equipment/prototypes/', 'Browser-tested interactive 3D teaching prototypes from the equipment register', 'prototypes interactive 3d equipment teaching'],
    ].map(([title, href, summary, keywords]) => ({
      type: 'Tools', title, href, detail: 'Interactive tool', summary, keywords: [keywords],
    })),
  ];
}
