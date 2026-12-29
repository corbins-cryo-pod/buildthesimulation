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
        desc: "Inspect six layers of rat whisker cortex, follow 32 soma traces and record a finite-disk pulse. Test the target and two neighbors with an active human cell model.",
        sections: [
          { title: "Disk field", href: "/simulations/cortical-stimulation/?mode=stim" },
          { title: "Short sweep", href: "/simulations/cortical-stimulation/?mode=evoked" },
          { title: "Ongoing recording", href: "/simulations/cortical-stimulation/?mode=record" }
        ]
      },
      {
        title: "Optogenetics Laboratory",
        href: "/simulations/optogenetics/",
        desc: "Vary light delivery and opsin expression to compare photocurrents and firing in reconstructed neurons."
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
        title: "Vision Laboratory",
        href: "/simulations/retinal-implant/",
        desc: "Trace light through the eye and 8,701 retinal neurons. Compare implant placement, then test seven photovoltaic chips on the same video."
      },
      {
        title: "Cochlear Implant Laboratory",
        href: "/simulations/cochlear-implant/",
        desc: "Place an implant array inside the cochlea, inspect hair cells and synapses, and trace a pulse through the auditory nerve model."
      },
      {
        title: "Nerve Laboratory",
        href: "/simulations/nerve/",
        desc: "Follow a slipping object from the fingertips through the wrist to the spinal roots. Inspect individual fibers and compare their activity with human recordings."
      }
    ]
  },
  {
    id: "biohybrid-interfaces",
    navLabel: "Biohybrid interfaces",
    title: "Test biohybrid interfaces",
    entries: [
      {
        title: "Biohybrid Interface Laboratory",
        href: "/simulations/biohybrid-innervation/",
        desc: "Compare 90-day innervation, living neural bridges, axon-selective stimulation and Merkel cell control. Trace a question to the original run files."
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
        desc: "Build a device in the workbench or Crystal Palace, compare manufacturing routes and look up equipment."
      }
    ]
  },
  {
    id: "laboratory-equipment",
    navLabel: "Lab equipment",
    title: "Operate laboratory equipment",
    entries: [
      {
        title: "Simulation Laboratory · Crystal Palace",
        href: "/simulations/crystal-palace/",
        desc: "Walk through the Crystal Palace on screen or in VR and inspect instruments at their stations."
      },
      {
        title: "Equipment and instrument simulators",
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
  "/simulations/foundry/": 4,
  "/simulations/neuron-selectivity/": 5,
  "/simulations/cortex-slab/": 7,
  "/simulations/retinal-implant/": 8,
  "/simulations/biohybrid-innervation/": 9,
  "/simulations/tissue-mechanics/": 10,
  "/simulations/interface-designer/": 11,
  "/simulations/cortical-stimulation/": 12,
  "/simulations/optogenetics/": 18,
  "/cells/": 20,
  "/simulations/nerve-regeneration/": 24,
  "/simulations/unified-neuron/": 25,
  "/simulations/neuron-growth/": 26,
};

export const homeSimulationLinks = simulationIndexGroups
  .flatMap(group => group.entries)
  .filter(entry => Object.hasOwn(homeRankByHref, entry.href))
  .sort((a, b) => homeRankByHref[a.href] - homeRankByHref[b.href]);
