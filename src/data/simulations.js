export const simulationIndexGroups = [
  {
    id: "stimulation-recording",
    navLabel: "Stimulation & recording",
    title: "Stimulate and record neural activity",
    entries: [
      {
        title: "Neural Interface Laboratory",
        href: "/cortex/",
        desc: "Record from a patch and an extracellular electrode, stimulate cells, optimize a pulse and test selectivity across placements and solver resolutions.",
        sections: [
          { title: "Population", href: "/cortex/?mode=population" },
          { title: "Finite disk", href: "/cortex/?field=finite-disk" },
          { title: "Passive stimulation", href: "/cortex/?mode=stim" },
          { title: "Passive recording", href: "/cortex/?mode=record" },
          { title: "Selectivity & optimization", href: "/cortex/?mode=selectivity" },
          { title: "Verification", href: "/cortex/?mode=verification" },
          { title: "Electrophysiology", href: "/cortex/#electrophysiology" },
          { title: "Methods & validation", href: "/cortex/#references" }
        ]
      },
      {
        title: "Experimental Stimulation Methods",
        href: "/simulations/neuron-selectivity/methods/",
        desc: "Compare optogenetics, nanoparticles, nanowires and biohybrid relays. Score paired trials and explore the research archive."
      },
      {
        title: "Single-Neuron Control",
        href: "/simulations/neuron-selectivity/",
        desc: "Follow 17 animated chapters from a human axon to 10,000 connected neurons. Test commands, inspect electrode layouts and review the evidence."
      },
      {
        title: "Cortical Stimulation and Recording Laboratory",
        href: "/simulations/cortical-stimulation/",
        desc: "Shape a pulse, follow cortical recruitment and inspect evoked voltages. Compare ongoing recordings with the same contact layout.",
        sections: [
          { title: "Stimulation", href: "/simulations/cortical-stimulation/?mode=stim" },
          { title: "Evoked recording", href: "/simulations/cortical-stimulation/?mode=evoked" },
          { title: "Ongoing recording", href: "/simulations/cortical-stimulation/?mode=record" }
        ]
      },
      {
        title: "Optogenetics Laboratory",
        href: "/simulations/optogenetics/",
        desc: "Vary light delivery and opsin expression to compare photocurrents and firing in reconstructed neurons."
      },
      {
        title: "Peripheral nerve cross-section",
        href: "/sim/",
        desc: "Place electrodes inside a nerve fascicle and pulse them to see which axon sites cross a visual threshold."
      }
    ]
  },
  {
    id: "neurons-populations",
    navLabel: "Neurons & populations",
    title: "Model neurons and populations",
    entries: [
      {
        title: "Cell Model Atlas",
        href: "/cells/",
        desc: "Browse measured neuron shapes and open cells with published electrical models in the Neural Interface Laboratory."
      }
    ]
  },
  {
    id: "sensory-prostheses",
    navLabel: "Vision, hearing & touch",
    title: "Simulate vision, hearing and touch",
    entries: [
      {
        title: "Tactile Nerve Laboratory",
        href: "/simulations/tactile-nerve/",
        desc: "Select a fiber in a traced median nerve, follow its response to touch and compare human single-unit recordings.",
        sections: [
          { title: "Receptor anatomy", href: "/simulations/tactile-nerve/#endings" },
          { title: "Human recordings", href: "/simulations/tactile-nerve/#human" },
          { title: "Recording channels", href: "/simulations/tactile-nerve/#channels" }
        ]
      },
      {
        title: "Vision Laboratory",
        href: "/simulations/retinal-implant/",
        desc: "Trace light through the eye and 8,701 retinal neurons. Compare implant placement, electric fields and ganglion output in the unified Retina Laboratory."
      },
      {
        title: "Retinal Implant Trials",
        href: "/simulations/retinal-implant/design/",
        desc: "Test seven photovoltaic chips on a shared video. Inspect electric fields, neural responses, masks and fabrication tradeoffs."
      },
      {
        title: "Cochlear Implant Laboratory",
        href: "/simulations/cochlear-implant/",
        desc: "Place an implant array inside the cochlea, inspect hair cells and synapses, and trace a pulse through the auditory nerve model."
      }
    ]
  },
  {
    id: "biohybrid-interfaces",
    navLabel: "Biohybrid interfaces",
    title: "Test biohybrid interfaces",
    entries: [
      {
        title: "Biohybrid Innervation Laboratory",
        href: "/simulations/biohybrid-innervation/",
        desc: "Follow graft and host axons in opposite directions over 90 days. Compare eight devices, trace a human nerve section and test reconstructed cells."
      },
      {
        title: "Biohybrid Neural Interface Laboratory",
        href: "/simulations/biohybrid-interface/",
        desc: "Send activity through a living neural bridge and isolate the contributions of host and graft cells to a simulated recording."
      },
      {
        title: "Biohybrid Axon-Resolution Laboratory",
        href: "/simulations/biohybrid-axon-interface/",
        desc: "Test whether an insulated electrode well activates its target cell and inspect recruitment in neighboring cells."
      }
    ]
  },
  {
    id: "growth-mechanics-repair",
    navLabel: "Growth, mechanics & repair",
    title: "Study tissue growth, mechanics and repair",
    entries: [
      {
        title: "Unified Neuron Laboratory",
        href: "/simulations/unified-neuron/",
        desc: "Follow one developing neuron from electrical activation and synaptic release to energy use, growth and network feedback. Compare paired cells in culture and tissue-like conditions."
      },
      {
        title: "Cell Behavior Laboratory · V3",
        href: "/simulations/neuron-growth/",
        desc: "Watch cells spread and crawl on a coverslip as neurites extend, branch and form connections."
      },
      {
        title: "Tissue Mechanics Laboratory",
        href: "/simulations/tissue-mechanics/",
        desc: "Stretch, compress or indent brain tissue and compare its deformation with experimental measurements."
      },
      {
        title: "Peripheral Nerve Regeneration Laboratory",
        href: "/simulations/nerve-regeneration/",
        desc: "Follow axons after injury and compare their paths through repair, regrowth and remyelination."
      }
    ]
  },
  {
    id: "design-fabrication",
    navLabel: "Design & fabrication",
    title: "Design and fabricate devices",
    entries: [
      {
        title: "Neural Interface Designer",
        href: "/simulations/interface-designer/",
        desc: "Design surface and penetrating arrays, optimize leads, inspect 3D layers and export mask sets."
      },
      {
        title: "Device Foundry",
        href: "/simulations/foundry/",
        desc: "Choose a device such as a Utah array or nerve cuff and follow its fabrication, assembly and inspection."
      }
    ]
  },
  {
    id: "laboratory-equipment",
    navLabel: "Lab equipment",
    title: "Operate laboratory equipment",
    entries: [
      {
        title: "Simulation Laboratory VR",
        href: "/simulations/crystal-palace/",
        desc: "Walk through the Crystal Palace on screen or in VR and inspect instruments at their stations."
      },
      {
        title: "Laboratory Equipment Register",
        href: "/simulations/equipment/",
        desc: "Find an instrument by research zone, review its specifications and open its simulator or 3D model."
      },
    ]
  }
];

// Only ranked entries appear on the homepage. Directory groups have their own reading order.
export const homeRankByHref = {
  "/cortex/": 1,
  "/simulations/cochlear-implant/": 3,
  "/simulations/equipment/": 4,
  "/simulations/neuron-selectivity/": 5,
  "/simulations/cortex-slab/": 7,
  "/simulations/retinal-implant/": 8,
  "/simulations/biohybrid-axon-interface/": 9,
  "/simulations/tissue-mechanics/": 10,
  "/simulations/interface-designer/": 11,
  "/simulations/cortical-stimulation/": 12,
  "/simulations/biohybrid-innervation/": 13,
  "/simulations/biohybrid-interface/": 14,
  "/simulations/optogenetics/": 18,
  "/cells/": 20,
  "/simulations/nerve-regeneration/": 24,
  "/simulations/unified-neuron/": 25,
  "/simulations/neuron-growth/": 26,
  "/sim/": 27,
};

export const homeSimulationLinks = simulationIndexGroups
  .flatMap(group => group.entries)
  .filter(entry => Object.hasOwn(homeRankByHref, entry.href))
  .sort((a, b) => homeRankByHref[a.href] - homeRankByHref[b.href]);
