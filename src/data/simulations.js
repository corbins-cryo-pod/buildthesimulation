export const simulationGroups = [
  {
    "title": "Design & Microfabrication",
    "entries": [
      {
        "href": "/simulations/interface-designer/",
        "title": "Neural Interface Designer",
        "desc": "Create micrometer-scale electrode layouts with circle, square and ring contacts, array patterns, automatic lead routing and physical-scale exports."
      },
    ]
  },
  {
    "title": "Neural Interface Laboratories",
    "entries": [
      {"href":"/simulations/biohybrid-axon-interface/stage2/","title":"Biohybrid Modalities & Selectivity · Stage 2","desc":"Compare finite electrodes, closed microcoils and two-to-four opsin families across a complete cell cohort. Inspect propagation, matched controls, spectral crosstalk, recordings and numerical validation."},
      {"href":"/simulations/biohybrid-axon-interface/","title":"Biohybrid Axon-Resolution Laboratory","desc":"Explore explicit bipolar cells and insulating electrode wells in an anisotropic conductor; inspect original identities, matched controls, recruitment and retained numerical evidence."},
      {"href":"/simulations/retinal-implant/","title":"Retina Laboratory","desc":"Place electrical, PRIMA photovoltaic and optogenetic devices in one retinal model. Inspect fields, neural response, published percept baselines and matched experiments."},
      {"href":"/simulations/cochlear-implant/","title":"Cochlear Implant Laboratory","desc":"Follow sound through frequency bands, interleaved pulses, finite electrode fields and a 65-compartment auditory nerve model. Compare geometry, coding strategies, recruitment and acoustic vocoders."},
      {"href":"/simulations/optogenetics/","title":"Optogenetics Laboratory","desc":"Explore light delivery, ChR2 kinetics and reconstructed human-neuron responses. Compare expression patterns, photocurrents, pulse trains and response maps."},
      {
        "href": "/simulations/biohybrid-interface/",
        "title": "Biohybrid Neural Interface Laboratory",
        "desc": "Calculate an engineered living neural bridge: active branched cells, axonal propagation, host–graft synapses and finite-contact recordings. Run matched causal controls, separate graft and host signal sources, and compare controlled parameter studies, seven experiments and exploratory growth."
      },
      {
        "href": "/cortex/interface/",
        "title": "Neural Interface Laboratory",
        "desc": "A single pointed test shank with eight finite surface contacts and twelve active human neurons. Follow voltage across every cell, stimulate selected pads, and inspect ideal recordings and somatic spike rasters."
      },
      {
        "href": "/cortex/",
        "title": "Cortex Laboratory",
        "desc": "The original single-cell laboratory: stimulate a reconstructed human neuron, run sustained patch-clamp experiments, and replay membrane voltage across its morphology."
      },
      {
        "href": "/simulations/cortical-stimulation/",
        "title": "Cortical Stimulation Laboratory",
        "desc": "Shape finite electrodes, steer current through cortical tissue, and follow active neuron responses. Compare materials, pulse waveforms, membrane traces and recruitment at realistic cellular scale."
      },
      {
        "href": "/simulations/cortex-slab/",
        "title": "Cortical Recording Laboratory",
        "desc": "Explore a volume of neurons in 3D. Place up to six contacts in the neural population, compare a depth probe or array, inspect synthetic recordings and export raw traces."
      }
    ]
  },
  {
    "title": "Cell Models & Electrophysiology",
    "entries": [
      {"href":"/simulations/neuron-growth/","title":"Cell Behavior Laboratory · V3","desc":"The detailed coverslip engine: soft-cell spreading and crawling, pulsatile neurite growth, branching, lesions and simplified electrical networks. Original V3 appearance and renderer retained."},
      {
        "href": "/cortex/population/",
        "title": "Cortex Population Laboratory",
        "desc": "Place distinct human neuron models in seeded random distance clouds, shells or grids. Shuffle angles, apply shared electrode stimulation, and inspect population voltage replay and recordings."
      },
      {
        "href": "/simulations/cellular-electrophysiology/",
        "title": "Cellular Electrophysiology Laboratory",
        "desc": "Three linked scales of electrical behavior in one workspace: current-clamp responses, membrane-channel kinetics and passive cable spread. Each explorer retains its original controls, plots and model references."
      },
      {
        "href": "/cells/",
        "title": "Cell Model Atlas",
        "desc": "Browse published human neuron fits and measured Allen and H01 morphology references. Open individual electrical models in the Cortex Laboratory."
      },
      {
        "href": "/simulations/tissue-mechanics/",
        "title": "Tissue Mechanics Laboratory",
        "desc": "Pull, compress, shear and indent a three-dimensional tissue sample, or deform a native-position crop of measured H01 human-cortex neurites. Compare published material fits and experimental curves with explicit accuracy limits."
      }
    ]
  },
  {
    "title": "Anatomy & Pathways",
    "entries": [
      {
        "href": "/simulations/nerve-regeneration/",
        "title": "Peripheral Nerve Regeneration Laboratory",
        "desc": "Follow seeded parent axons through degeneration, repair, distal growth and remyelination. Inspect anatomical trajectories, compare assumptions, run ensembles and consult the primary-source evidence."
      },
      {
        "href": "/sim/",
        "title": "Peripheral nerve cross-section",
        "desc": "Original sandbox with electrodes, pulse visualization, zoom/pan, and experiment export/import."
      }
    ]
  },
  {
    title: "Laboratory Equipment",
    entries: [{href: "/simulations/equipment/", title: "Laboratory Equipment Register", desc: "Browse instruments by research zone, with original records, simulators and revised 3D previews together."}]
  },
  {
    title: "Measured Recordings",
    entries: [{href: "/recordings/", title: "Neural Interface Recording Library", desc: "Inspect measured Neuropixels, Utah-array, WIMAGINE, peripheral nerve, RPNI and retinal data. Select channels, zoom through real samples and follow source events; published observations remain distinct from simulation predictions."}]
  }
];

// Additional directory entries do not reorder or expand the homepage grid.
export const simulationIndexGroups = [
  {
    ...simulationGroups[0],
    entries: [
      ...simulationGroups[0].entries,
      {href: "/simulations/crystal-palace/", title: "Simulation Laboratory VR", desc: "Walk the laboratory floor and balcony of the jungle conservatory in a headset or on screen."},
      {href: "/simulations/foundry/", title: "Foundry", desc: "Follow neural devices through fabrication, assembly and inspection in the 3D cleanroom. Explore the workflow atlas and individual device labs."},
      {href: "/simulations/verified-workflows/", title: "Workflows", desc: "Follow connected virtual instruments from one station to the next and inspect what the receiving tool actually checks."},
    ],
  },
  ...simulationGroups.slice(1),
];

export const simulationLinks = simulationGroups.flatMap(group => group.entries);

// Homepage priority order: the most polished simulations first, weakest last
// (the two-column home grid fills row-wise, so the last entry lands bottom
// right). Adjust ranks here to reorder the home page only; the grouped
// /simulations/ page keeps its own order.
export const homeRankByHref = {
  "/cortex/": 1,
  "/cortex/interface/": 2,
  "/simulations/cochlear-implant/": 3,
  "/simulations/equipment/": 4,
  "/simulations/cortex-slab/": 7,
  "/simulations/retinal-implant/": 8,
  "/simulations/biohybrid-axon-interface/": 9,
  "/simulations/tissue-mechanics/": 10,
  "/simulations/interface-designer/": 11,
  "/simulations/cortical-stimulation/": 12,
  "/cortex/population/": 13,
  "/simulations/biohybrid-interface/": 14,
  "/simulations/biohybrid-axon-interface/stage2/": 16,
  "/recordings/": 17,
  "/simulations/optogenetics/": 18,
  "/simulations/cellular-electrophysiology/": 19,
  "/cells/": 20,
  "/simulations/nerve-regeneration/": 24,
  "/simulations/neuron-growth/": 26,
  "/sim/": 27,
};

export const homeSimulationLinks = [...simulationLinks].sort(
  (a, b) => (homeRankByHref[a.href] ?? 999) - (homeRankByHref[b.href] ?? 999)
);
