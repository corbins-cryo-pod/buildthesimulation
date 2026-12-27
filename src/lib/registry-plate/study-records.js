// Model scopes are intentionally separate from the engineering evidence tables.
// Importing this index on directory pages must never import Three.js.
const labels = {
  lattice: ["Open structure","Shows the repeating support or spacing pattern between neighboring elements."],
  cells: ["Cell bodies","The clusters mark the origin of living projections."],
  axons: ["Axon tracts","Long processes carry activity away from cell bodies."],
  contacts: ["Electrode surfaces","These faces couple electrical activity to tissue. Their display order is independent of the channel map."],
  film: ["Carrier","The sheet supports the patterned structures at the interface."],
  led: ["Light sources","Solid-state emitters provide local illumination."],
  routes: ["Conductor paths","Illustrative paths show the direction of routing. Individual electrical connections are omitted."],
  shank: ["Probe body","The elongated structure positions the interface at depth."],
  tail: ["Flexible tail","The carrier continues beyond the contact field toward the connector."],
  terminal: ["Connection pads","The proximal pads connect to the rest of the system."],
  base: ["Support","The supporting structure sets the relative positions of the attached elements."],
  fibers: ["Filaments","The fine elements extend along the device. The paths are shown in a display pose."],
  fluid: ["Fluid interface","A separate path permits local delivery."],
  sensor: ["Sensing element","The transducer picks up the local signal."],
  chip: ["Integrated circuit","The block locates the electronics. Internal circuit details are omitted."],
  bonds: ["Interconnections","Conductive joints provide a transition between parts."],
  lumen: ["Hollow shaft","The central opening remains clear through the shaft."],
  laminate: ["Magnetoelectric film","The layers convert an alternating magnetic field into an electrical signal."],
  frame: ["Support structure","The support holds the active material in position."],
  shaft: ["Lead body","The carrier separates conductive surfaces from the surrounding tissue."],
  optical: ["Optical path","This region carries light through the assembly."],
  cuff: ["Nerve cuff","The support positions the contacts around the nerve."],
  case: ["Enclosure","This outline locates the implanted assembly. Seals and internal components are simplified."],
  receiver: ["Receiver","This component couples the implant to its power source."],
  magnet: ["Magnet","The magnetic component couples the applied field to the transducer."],
  coil: ["Coupling coil","The loop represents wireless coupling. Turns and winding details are illustrative."],
  extensions: ["Lead segments","The conductors connect separated components. Paths are shortened for display."],
  matrix: ["Supporting matrix","The translucent volume marks the scaffold or tract boundary."],
  stent: ["Vascular support","The open center allows flow through the vessel."],
  texture: ["Fiber surface","The outer lines illustrate the material orientation."],
  working: ["Working electrode","The electrochemical measurement takes place at this surface."],
  reference: ["Reference element","The reference provides a comparison signal."],
  counter: ["Return electrode","This surface completes the electrical path."],
  stripes: ["Active bands","The bands show the material width and the gap to the next band."],
  scalp: ["Scalp","Soft tissue separates the external transducer from the skull."],
  bone: ["Skull","The acoustic signal must cross this layer."],
  external: ["External component","This part stays outside the body."],
  acoustic: ["Acoustic face","The transducer surface couples ultrasound through the skin."],
  skinPads: ["Skin contact","This surface rests against the skin."],
  islands: ["Contact islands","Each raised site rests on its own support within the web."],
  ends: ["Wire ends","Both ends belong to the same conductive path."],
  header: ["Lead header","The lead connections enter the generator here."],
  ports: ["Lead sockets","These positions show how the leads meet the header."],
  coating: ["Outer layer","A surrounding layer changes the mechanical or optical properties of the device."],
  gel: ["Hydrogel","The active material forms a continuous region."],
  pads: ["Foil pads","The patterned metal extends beneath the silicone around each opening."],
  output: ["Light output","Light leaves the optical structure at this surface."],
  reservoir: ["Reservoir","The removable chamber holds the material for delivery."],
  valve: ["Check valve","The valve restricts flow to the intended direction."],
  piezo: ["Piezoelectric element","Mechanical deformation produces an electrical response."],
  matching: ["Matching layer","The layer couples incident acoustic energy into the receiver."],
  actuator: ["Gas actuator","Pressure from the electrochemical reaction moves the piston."],
  piston: ["Piston","The moving element advances the electrode along the shaft."],
  micro: ["Microcontacts","Small sites share a lead with the larger bands."],
  clamp: ["Fixed support","The support holds one end of the cantilever."],
  beam: ["Cantilever","The beam flexes under magnetic loading."],
  bands: ["Circumferential electrodes","These bands extend around the lumen."],
  first: ["First helix","One conductive path winds along the receiver."],
  second: ["Second helix","The second helix remains electrically isolated from the first."],
  arms: ["Flexible shoulders","The shoulders carry the paddles away from the central receiver."],
  paddles: ["Stimulation paddles","Each paddle supports two stimulation pads."],
  pickups: ["Power pickups","The distant pads collect a potential difference across the intervening tissue."],
  pixels: ["Photosensitive cells","The sites convert incident light to a local electrical response."],
  algae: ["Spirulina","The helices represent the photosynthetic component of the gel."],
  absorber: ["Light-absorbing region","This layer participates in conversion of incident light."],
  field: ["Cortical target","The disk indicates the destination of the stimulation commands. The array shape is unknown."],
  signal: ["Wireless path","The rings denote communication between the external encoder and implanted array."],
  aux: ["Reference and counter","Two shafts serve functions separate from the sixteen stimulation tips."],
  battery: ["Chest battery","The implanted battery supplies the processor through a subcutaneous connection."],
  mic: ["Microphone","The pickup senses sound beneath the skin."],
  returns: ["Annular return electrodes","A 15 µm carbon ring surrounds each large pixel and provides a local return path."],
};
const specific = {
  "225": {
    "contacts": [
      "Raised contacts",
      "The 64 sites meet the cortical surface without penetrating it."
    ]
  },
  "226": {
    "sensor": [
      "Sensing unit",
      "Twelve tunnel junctions near the probe tip sense the local magnetic field."
    ],
    "reference": [
      "Reference unit",
      "A second set of twelve junctions provides a reference 5 mm away."
    ]
  },
  "229": {
    "contacts": [
      "Recording sites",
      "The recording electrodes sit alongside a separate row of light sources."
    ]
  },
  "232": {
    "matrix": [
      "Conducting network",
      "Illustrative paths show a continuous conducting volume."
    ]
  },
  "233": {
    "contacts": [
      "Exposed windows",
      "Silicone openings reveal a smaller area than the foil pad underneath."
    ]
  },
  "239": {
    "lattice": [
      "Spacing guide",
      "Construction lines mark the honeycomb geometry. They do not represent conductors."
    ]
  },
  "245": {
    "contacts": [
      "Ring and segment contacts",
      "The two central levels have three sectors each. The outer levels have one band each."
    ]
  },
  "246": {
    "contacts": [
      "Three contacts",
      "Two bipolar measurements share their reference."
    ]
  },
  "251": {
    "frame": [
      "Envelope",
      "The transparent outline gives the reported transducer dimensions."
    ]
  },
  "252": {
    "contacts": [
      "Selective pairs",
      "Each pair covers a different sector of the nerve when the cuff is closed."
    ]
  },
  "254": {
    "case": [
      "Implant body",
      "The helical electrodes wrap the cylinder."
    ]
  },
  "259": {
    "contacts": [
      "Stimulation pair",
      "The centers of these two smaller pads are 1.4 mm apart."
    ]
  },
  "265": {
    "contacts": [
      "Bare wire tips",
      "The terminal 500 µm of each wire is exposed."
    ]
  },
  "267": {
    "contacts": [
      "Liquid-metal pillars",
      "Raised interfaces couple the phototransistors to the retina."
    ]
  },
  "268": {
    "gel": [
      "Conducting gel",
      "The implanted gel cross-links in the subretinal space."
    ]
  },
  "270": {
    "external": [
      "External camera and encoder",
      "The processor converts an image into stimulation commands."
    ],
    "optical": [
      "Camera lens",
      "The lens is part of the external image capture system."
    ]
  },
  "279": {
    "case": [
      "Stimulator",
      "The titanium enclosure also serves as a reference."
    ]
  }
};
const entries = [
  {
    id: "BTSD-IMBCI-00SCBH-02", study: 21, name: "Science neuronal-embedded electronic biohybrid interface (architecture concept)",
    view: "Living electrode concept", unscaled: true, flat: false,
    documented: "Neurons integrate with an electronic support.",
    assumptions: "The open lattice, branching paths, cell count and positions illustrate the concept. No synapse count is implied.",
    keys: "lattice cells axons",
    sources: [{"label": "Science Corporation · Biohybrid architecture", "url": "https://science.xyz/technologies/biohybrid/"}, {"label": "Device reference", "url": "https://science.xyz/news/biohybrid-neural-interfaces/"}]
  },
  {
    id: "BTSD-ACAD-0002", study: 23, name: "Syringe-injectable mesh electronics",
    view: "Syringe mesh, brain sample 4", unscaled: false, flat: true,
    documented: "2 mm width, 20 µm ribbons, 333 × 250 µm cells and 16 sites.",
    assumptions: "Flat orthogonal layout with a cropped length. Ribbon angles and contact coordinates are estimates.",
    keys: "lattice contacts",
    sources: [{"label": "Liu et al. · Nature Nanotechnology", "url": "https://www.nature.com/articles/nnano.2015.115"}]
  },
  {
    id: "BTSD-ACAD-0009", study: 30, name: "Injectable micro-LED optoelectronics (wireless optogenetics)",
    view: "Deep optoelectronic probe", unscaled: true, flat: true,
    documented: "50 × 50 × 6.45 µm emitters and one 20 × 20 µm platinum site.",
    assumptions: "Emitter spacing, carrier and trace paths are illustrative. Additional sensing layers are omitted.",
    keys: "film led routes contacts",
    sources: [{"label": "Kim et al. · Science", "url": "https://doi.org/10.1126/science.1232437"}, {"label": "Device reference", "url": "https://www.science.org/doi/10.1126/science.1232437"}]
  },
  {
    id: "BTSD-ACAD-0013", study: 34, name: "Dobelle cortical visual prosthesis",
    view: "Dobelle contact neighborhood", unscaled: false, flat: true,
    documented: "1 mm contacts on 3 mm centers.",
    assumptions: "A small rectangular crop illustrates the spacing. Array boundary, count and backing thickness are unknown.",
    keys: "film routes contacts",
    sources: [{"label": "Dobelle (2000), full text in University of Pisa archive", "url": "https://www.centropiaggio.unipi.it/sites/default/files/course/material/papers_visual_prostheses.pdf"}]
  },
  {
    id: "BTSD-ACAD-0014", study: 35, name: "Wise Silicon Microprobe",
    view: "Wise single recording tip", unscaled: false, flat: true,
    documented: "A gold projection extends about 50 µm beyond the silicon support. The site is 3 µm across.",
    assumptions: "Only the distal segment is shown. The oxide window and silicon contour are simplified.",
    keys: "shank routes contacts",
    sources: [{"label": "Wise, Angell & Starr · IEEE Transactions on Biomedical Engineering (1970)", "url": "https://escholarship.org/content/qt5374x0rj/qt5374x0rj.pdf"}, {"label": "Device reference", "url": "https://escholarship.org/uc/item/5374x0rj"}]
  },
  {
    id: "BTSD-ACAD-0021", study: 42, name: "Precision Layer 7 Cortical Interface",
    view: "Layer 7 research grid", unscaled: false, flat: true,
    documented: "The 1,024-site version has 400 µm pitch and 50 µm recording sites.",
    assumptions: "The 32 × 32 layout shows recording pitch. The larger stimulation sites, routing and clinical packaging are omitted.",
    keys: "film routes contacts",
    sources: [{"label": "FDA K242618 · Layer 7-T 510(k) summary", "url": "https://www.accessdata.fda.gov/cdrh_docs/pdf24/K242618.pdf"}, {"label": "Device reference", "url": "https://www.precisionneuro.io/articles/company-news/precision-neuroscience-receives-fda-clearance-for-high-resolution-cortical-electrode-array"}]
  },
  {
    id: "BTSD-ACAD-0024", study: 45, name: "Beinao-1 (CIBR, NeuCyber)",
    view: "Beinao-1 matrix detail", unscaled: true, flat: true,
    documented: "The report describes an electrode matrix and 128 channels.",
    assumptions: "An illustrative patch shows the matrix principle. No physical site count, pad size or channel map is available.",
    keys: "film tail routes terminal contacts",
    sources: [{"label": "CIBR · original Beinao-1 clinical engineering report (Chinese)", "url": "https://cibr.ac.cn/detail/researchAchievementpaper/502920626c2840769036d322c8aefab4"}, {"label": "Device reference", "url": "https://en.cibr.ac.cn/detail/cibrNewsnews/c0370bcc7cb94c4a8c980f38f9bf16c0"}]
  },
  {
    id: "BTSD-ACAD-0043", study: 64, name: "NeuroRoots (independent flexible electrode tendrils)",
    view: "NeuroRoots fan", unscaled: true, flat: true,
    documented: "32 independent roots, 7 µm wide, carry 10 µm contacts.",
    assumptions: "Round lines stand in for flat roots. The spread is a display pose before insertion.",
    keys: "base fibers contacts",
    sources: [{"label": "Ferro et al. · AIP Advances, full text", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11309783/"}, {"label": "Device reference", "url": "https://pubmed.ncbi.nlm.nih.gov/39130131/"}]
  },
  {
    id: "BTSD-ACAD-0045", study: 66, name: "Sewn Polymer Electrode Array",
    view: "Sewn thread array", unscaled: true, flat: true,
    documented: "64 fabricated threads, 16 µm wide, each with one recording site.",
    assumptions: "Paths are spread out for inspection. The model makes no claim about successful insertions.",
    keys: "base fibers contacts",
    sources: [{"label": "Hanson et al. · sewn threads (2019 preprint)", "url": "https://doi.org/10.1101/578542"}, {"label": "Device reference", "url": "https://www.biorxiv.org/content/10.1101/578542v1.full"}]
  },
  {
    id: "BTSD-ACAD-0046", study: 67, name: "Modular polymer probe system (UCSF and Lawrence Livermore)",
    view: "Four-shank polymer probe", unscaled: true, flat: true,
    documented: "16 sites per shank, 20 µm disks and 14 µm film. The nearest centers are 40 µm apart.",
    assumptions: "Short sections show the dual rows. The shank width and base are approximations. Stiffeners are omitted.",
    keys: "base shank routes contacts",
    sources: [{"label": "Chung et al. · Neuron (2019)", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6326834/"}, {"label": "Device reference", "url": "https://www.cell.com/neuron/fulltext/S0896-6273(18)30993-0"}]
  },
  {
    id: "BTSD-ACAD-0052", study: 76, name: "PtNRGrid Recording and Display System",
    view: "Single-color recording and display stack", unscaled: true, flat: true,
    documented: "1,024 recording contacts and 1,024 emitters in the single-color design.",
    assumptions: "The lights sit over the contacts for clarity. Pixel offsets, optical layers and the connector are omitted.",
    keys: "film routes contacts led",
    sources: [{"label": "Tchoe et al. · Science Translational Medicine, full text", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11093107/"}]
  },
  {
    id: "BTSD-ACAD-0053", study: 77, name: "CMU Multimodal Neurochemical Probe",
    view: "Rat barrel cortex probe", unscaled: false, flat: true,
    documented: "10 × 0.35 × 0.02 mm shank. Sixteen 33 µm square sites at 50 µm pitch and two 40 × 400 µm release windows.",
    assumptions: "Window offsets and routing are approximate. The external delivery system is omitted.",
    keys: "shank contacts fluid routes",
    sources: [{"label": "Flexible neural probe with chemical release · Microsystems & Nanoengineering (2024)", "url": "https://doi.org/10.1038/s41378-024-00685-6"}, {"label": "Device reference", "url": "https://www.nature.com/articles/s41378-024-00685-6"}]
  },
  {
    id: "BTSD-ACAD-0055", study: 81, name: "NeuroString stretchable neurochemical sensor (Stanford)",
    view: "NeuroString brain configuration", unscaled: true, flat: false,
    documented: "The three-channel brain sensor uses stretchable conductors.",
    assumptions: "The loose waves and exposed ends illustrate flexibility. The intestinal device has a different layout.",
    keys: "fibers sensor",
    sources: [{"label": "Li et al. · Nature (2022)", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9210986/"}, {"label": "Device reference", "url": "https://www.nature.com/articles/s41586-022-04615-2"}]
  },
  {
    id: "BTSD-ACAD-0059", study: 90, name: "Flex2Chip flexible-array CMOS interface",
    view: "Acute mouse Flex2Chip array", unscaled: true, flat: true,
    documented: "The acute array has 504 sites with 20 µm contacts.",
    assumptions: "The 28 × 18 arrangement and connector are illustrative. The 720-site slice experiment is separate.",
    keys: "film tail routes terminal contacts chip bonds",
    sources: [{"label": "Zhao et al. · Science Advances (2023)", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10246892/"}, {"label": "Device reference", "url": "https://www.science.org/doi/10.1126/sciadv.adf9524"}]
  },
  {
    id: "BTSD-ACAD-0060", study: 92, name: "Ultra-Flexible Tentacle Electrodes (UFTE)",
    view: "Four tentacle bundles", unscaled: true, flat: true,
    documented: "Four groups of 64 recording contacts. The square sites measure 13 µm on each side.",
    assumptions: "Fibers are drawn apart and their thickness is exaggerated. The template and insertion loops are omitted.",
    keys: "base fibers contacts",
    sources: [{"label": "Yaşar et al. · Nature Communications (2024)", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11156863/"}, {"label": "Device reference", "url": "https://www.nature.com/articles/s41467-024-49226-9"}]
  },
  {
    id: "BTSD-ACAD-0061", study: 94, name: "Argo microwire-CMOS recording system",
    view: "Argo rat bundle", unscaled: false, flat: false,
    documented: "1,300 wires in a 10 mm field. Wire diameter 18 µm, nominal pitch 200 µm and length 1 mm.",
    assumptions: "Hexagonal packing is an estimate. The lower disks stand for the support, without a CMOS pixel map.",
    keys: "base fibers contacts",
    sources: [{"label": "Argo · Journal of Neural Engineering (2021)", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8607496/"}]
  },
  {
    id: "BTSD-ACAD-0062", study: 96, name: "Stanford microwire-CMOS bundles, 2020",
    view: "Stanford mouse bundle", unscaled: true, flat: false,
    documented: "251-wire example, 15 µm wires and 100 µm spacing.",
    assumptions: "Hexagonal packing, free length and support shape are illustrative. The retina configuration differs.",
    keys: "base fibers contacts",
    sources: [{"label": "Obaid et al. · Science Advances (2020)", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7083623/"}, {"label": "Device reference", "url": "https://www.science.org/doi/10.1126/sciadv.aay2789"}]
  },
  {
    id: "BTSD-ACAD-0063", study: 98, name: "StimNET ultraflexible stimulation thread",
    view: "StimNET contact row", unscaled: false, flat: true,
    documented: "32 stimulation sites, each 24 µm across, at 60 µm pitch on a 1 µm film.",
    assumptions: "A straight row gives a 1.86 mm span, slightly longer than the published 1.8 mm functional length. The outline allows for that difference.",
    keys: "shank contacts",
    sources: [{"label": "Lycke et al. · chronic intracortical microstimulation", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10592461/"}]
  },
  {
    id: "BTSD-ACAD-0064", study: 100, name: "µSEEG flexible stylet-guided depth electrode",
    view: "Short 64-site µSEEG ribbon", unscaled: false, flat: true,
    documented: "A single face carries 64 contacts, each 20 µm across at 60 µm pitch.",
    assumptions: "The ribbon is laid flat. Width, thickness and margins are estimates for the short configuration. The stylet is absent.",
    keys: "base shank routes contacts",
    sources: [{"label": "Flexible µSEEG · Nature Communications (2024)", "url": "https://www.nature.com/articles/s41467-023-43727-9"}]
  },
  {
    id: "BTSD-ACAD-0065", study: 102, name: "Neurotassel elastocapillary filament arrays",
    view: "Neurotassel, 16 sites", unscaled: true, flat: true,
    documented: "The smallest illustrated configuration has 16 sites of 10 µm diameter.",
    assumptions: "An open fan exposes the wire ends. The wet bundle and its precise curvature are omitted.",
    keys: "base fibers contacts",
    sources: [{"label": "Elastocapillary Neurotassels · Science Advances (2019)", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC6436924/"}, {"label": "Device reference", "url": "https://www.science.org/doi/10.1126/sciadv.aav2842"}]
  },
  {
    id: "BTSD-ACAD-0069", study: 109, name: "CHIME glass-gold microwire CMOS interface, 2020",
    view: "CHIME wire ends", unscaled: true, flat: false,
    documented: "The glass and gold wires have average spacing near 100 µm.",
    assumptions: "An idealized fragment illustrates the bundle. There is no one-to-one correspondence with CMOS pixels.",
    keys: "base fibers contacts",
    sources: [{"label": "Kollo et al. · Frontiers in Neuroscience (2020)", "url": "https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2020.00834/full"}]
  },
  {
    id: "BTSD-ACAD-0074", study: 120, name: "Endocisternal Magnetoelectric Interface",
    view: "Endocisternal catheter section", unscaled: true, flat: false,
    documented: "The preprint reports a 0.6 mm catheter with two channels.",
    assumptions: "The internal paths and bore are schematic. Receiver and tissue placement are outside the view.",
    keys: "lumen routes",
    sources: [{"label": "Endocisternal interfaces • final primary study", "url": "https://www.nature.com/articles/s41551-024-01281-9"}]
  },
  {
    id: "BTSD-ACAD-0076", study: 124, name: "PUF-addressed ME multisite stimulator, 2021-2022",
    view: "Addressable magnetoelectric receiver", unscaled: false, flat: true,
    documented: "2 × 3 × 0.2 mm transducer and 1 × 0.8 mm ASIC in the reported configuration.",
    assumptions: "The layer order, chip height and bond pads are estimates. Electrode leads are omitted.",
    keys: "laminate frame chip bonds",
    sources: [{"label": "PUF-addressable ME nodes • primary JSSC article", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9581110/"}]
  },
  {
    id: "BTSD-ACAD-0077", study: 126, name: "MagNI current-controlled ME implant, 2020",
    view: "MagNI transducer", unscaled: false, flat: true,
    documented: "4 × 2 × 0.12 mm transducer, 1.5 mm² chip and 1 mm² contact faces.",
    assumptions: "Contact locations, package separation and die aspect ratio are illustrative.",
    keys: "laminate frame chip bonds contacts",
    sources: [{"label": "MagNI • IEEE primary article", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC8712272/"}]
  },
  {
    id: "BTSD-ACAD-0082", study: 137, name: "SCOPe subdural CMOS optical probe",
    view: "SCOPe optical die", unscaled: false, flat: true,
    documented: "6.4 × 7.8 × 0.15 mm die and 24 pairs of blue and red LEDs.",
    assumptions: "The sensor area is continuous in this view. Emitter positions and dimensions are approximate. Individual detectors are omitted.",
    keys: "chip sensor led",
    sources: [{"label": "SCOPe · Nature Electronics (2024)", "url": "https://www.nature.com/articles/s41928-024-01209-w"}]
  },
  {
    id: "BTSD-ACAD-0084", study: 143, name: "MIT thermally drawn multimodal polymer fiber, 2015",
    view: "Thermally drawn fiber, design I", unscaled: true, flat: false,
    documented: "A light guide and two conductive polyethylene regions share the cross section.",
    assumptions: "The section illustrates adjacency only. No universal diameter or fluid port layout is assumed.",
    keys: "shaft optical contacts",
    sources: [{"label": "Canales et al. · Nature Biotechnology (2015)", "url": "https://www.nature.com/articles/nbt.3093"}]
  },
  {
    id: "BTSD-ACAD-0085", study: 144, name: "MIT thermally drawn tin multielectrode fiber, 2015",
    view: "Tin fiber section", unscaled: false, flat: false,
    documented: "Seven tin wires of about 5 µm in an 85 µm fiber.",
    assumptions: "The circular arrangement and cut length illustrate a cross section. The nine-electrode lumen variant is separate.",
    keys: "shaft contacts",
    sources: [{"label": "Canales et al. · multielectrode metal fibers", "url": "https://www.nature.com/articles/nbt.3093/figures/3"}, {"label": "Device reference", "url": "https://www.nature.com/articles/nbt.3093"}]
  },
  {
    id: "BTSD-ACAD-0086", study: 146, name: "MIT graphite-polymer multifunctional fiber, 2017",
    view: "Graphite composite fiber", unscaled: false, flat: false,
    documented: "The experimental fiber has six electrode regions and a diameter near 200 µm.",
    assumptions: "The core, sector spacing and electrode contours are simplified. Fluid channels are omitted.",
    keys: "shaft optical contacts",
    sources: [{"label": "Park et al. · Nature Neuroscience (2017)", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC5374019/"}, {"label": "Device reference", "url": "https://www.nature.com/articles/nn.4510"}]
  },
  {
    id: "BTSD-FDA-0010", study: 159, name: "SetPoint vagus nerve stimulation for rheumatoid arthritis",
    view: "Leadless cervical assembly", unscaled: true, flat: false,
    documented: "A positioning pod holds the integrated vagus stimulator at the cervical nerve.",
    assumptions: "The pod opening, case and tissue coupling surfaces are schematic. Pad numbers and locations are unknown.",
    keys: "cuff contacts routes case",
    sources: [{"label": "RESET-RA • initial device and clinical safety report", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10935935/"}, {"label": "Device reference", "url": "https://www.accessdata.fda.gov/cdrh_docs/pdf24/P240039B.pdf"}]
  },
  {
    id: "BTSD-FDA-0011", study: 160, name: "Axonics sacral neuromodulation",
    view: "Axonics lead tip", unscaled: false, flat: false,
    documented: "Four cylindrical contacts, 3 mm long, on a 1.3 mm lead.",
    assumptions: "The model treats the listed 3 mm spacing as a clear gap. Tines, full lead and generator are omitted.",
    keys: "shaft contacts",
    sources: [{"label": "FDA • Axonics urinary SNM", "url": "https://www.accessdata.fda.gov/cdrh_docs/pdf18/P180046B.pdf"}, {"label": "Device reference", "url": "https://www.accessdata.fda.gov/cdrh_docs/pdf19/P190006b.pdf"}]
  },
  {
    id: "BTSD-FDA-0015", study: 164, name: "SPR SPRINT percutaneous PNS",
    view: "SPRINT fine wire", unscaled: true, flat: false,
    documented: "A percutaneous fine wire carries the local stimulation site.",
    assumptions: "The helical wire, exposed length and end profile illustrate a single lead. The surface return is outside this view.",
    keys: "fibers contacts",
    sources: [{"label": "FDA • SPRINT 510(k) K223306", "url": "https://www.accessdata.fda.gov/cdrh_docs/pdf22/K223306.pdf"}]
  },
  {
    id: "BTSD-FDA-0023", study: 172, name: "Nalu neurostimulation system PNS",
    view: "Nalu distal lead", unscaled: false, flat: false,
    documented: "Eight 3 mm contacts on a 1.3 mm lead. The 4 mm gaps give 7 mm pitch and a 52 mm active span.",
    assumptions: "Insulation past the end contacts is shortened. Extension and generator geometry are omitted.",
    keys: "shaft contacts",
    sources: [{"label": "FDA • Nalu 510(k) K183579", "url": "https://www.accessdata.fda.gov/cdrh_docs/pdf18/K183579.pdf"}]
  },
  {
    id: "BTSD-FDA-0024", study: 173, name: "Bioness StimRouter PNS",
    view: "StimRouter lead segments", unscaled: true, flat: false,
    documented: "Three stimulation contacts at 2 mm pitch and a separate 12 mm receiving electrode.",
    assumptions: "The connection between the two ends is shortened. Diameter and contact length are estimates.",
    keys: "shaft contacts receiver",
    sources: [{"label": "FDA • StimRouter K211965", "url": "https://www.accessdata.fda.gov/cdrh_docs/pdf21/K211965.pdf"}]
  },
  {
    id: "BTSD-STUP-0001", study: 174, name: "Axoft Fleuron ultrasoft neural probe",
    view: "Fleuron rat probe detail", unscaled: false, flat: true,
    documented: "Six columns of 32 µm square sites. The rat work describes a 40 µm grid variant.",
    assumptions: "The crop shows nine rows. It does not reconstruct the full 128-channel field or the human configuration.",
    keys: "film routes contacts",
    sources: [{"label": "Axoft et al. · Fleuron technical report (preprint)", "url": "https://www.medrxiv.org/content/10.1101/2025.04.24.25326126v3.full.pdf"}, {"label": "Device reference", "url": "https://clinicaltrials.gov/study/NCT06673264"}]
  },
  {
    id: "BTSD-STUP-0002", study: 175, name: "Motif DOT magnetoelectric brain stimulator",
    view: "Research DOT package", unscaled: false, flat: false,
    documented: "The 2024 research device has a 9 × 9 × 11 mm package and two opposing 1.5 mm disks.",
    assumptions: "This view uses the published prototype. Internal placement is approximate. Production XCS dimensions remain unknown.",
    keys: "case laminate contacts magnet",
    sources: [{"label": "2024 DOT research assembly", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11014439/"}, {"label": "RESONATE • clinical trial of the Motif XCS System", "url": "https://clinicaltrials.gov/study/NCT07594483"}]
  },
  {
    id: "BTSD-STUP-0005", study: 178, name: "StairMed WRS ultra-flexible wireless BCI",
    view: "uFINE research shanks", unscaled: true, flat: true,
    documented: "The research arrays have 64 sites per shank, typically 65 µm apart, with 1 mm between shanks.",
    assumptions: "Three shanks illustrate repetition. Shank outlines are estimated. The geometry applies only to the research array.",
    keys: "base shank routes contacts",
    sources: [{"label": "StairMed investigators · human uFINE intraoperative arrays", "url": "https://www.nature.com/articles/s41467-026-71443-7"}, {"label": "Device reference", "url": "https://clinicaltrials.gov/study/NCT06829212"}]
  },
  {
    id: "BTSD-STUP-0006", study: 179, name: "NeuroXess 256-channel flexible ECoG BCI",
    view: "NeuroXess surface field", unscaled: false, flat: true,
    documented: "256 contacts, each 1.3 mm in diameter, at 3 mm pitch.",
    assumptions: "A square 16 × 16 display preserves count and spacing. Edge profile and contact coordinates are estimates.",
    keys: "film tail routes terminal contacts",
    sources: [{"label": "NeuroXess investigators · Mandarin decoding study", "url": "https://doi.org/10.1126/sciadv.adz9968"}, {"label": "Device reference", "url": "https://en.neuroxess.com/news/major-breakthrough/"}]
  },
  {
    id: "BTSD-STUP-0007", study: 180, name: "NeuroXess Triple-F fully implanted subdural BCI",
    view: "Triple-F cortical interface", unscaled: true, flat: true,
    documented: "A flexible subdural array works with implanted electronics and wireless charging.",
    assumptions: "The model groups the charging link and array for viewing. It omits the chest battery. Site count and packaging are illustrative.",
    keys: "film tail routes terminal contacts case coil",
    sources: [{"label": "NeuroXess · clinical platform specifications", "url": "https://en.neuroxess.com/clinical-medicine/"}, {"label": "Device reference", "url": "https://clinicaltrials.gov/study/NCT07720882"}]
  },
  {
    id: "BTSD-STUP-0008", study: 181, name: "StairMed WRS02 256-channel wireless BCI",
    view: "WRS02 electrode fan", unscaled: true, flat: true,
    documented: "The wireless system has 256 reported channels.",
    assumptions: "Thread count, sites per thread and case profile are illustrative. The physical contact map is undisclosed.",
    keys: "base fibers contacts case",
    sources: [{"label": "CEBSIT · WRS01 report and WRS02 upgrade", "url": "https://www.ion.ac.cn/xwen/mtsm/2019n/202512/t20251219_8030522.html"}, {"label": "Device reference", "url": "https://www.stairmed.com/"}]
  },
  {
    id: "BTSD-STUP-0009", study: 182, name: "Shenfu Jianxing brain-spine interface (Fudan)",
    view: "Brain–spine pair and paddle", unscaled: true, flat: true,
    documented: "Two depth electrodes provide input for stimulation through a lumbosacral paddle.",
    assumptions: "The leads and paddle are arranged together for comparison. Connecting paths, pads and relative sizes are schematic.",
    keys: "film routes contacts shank extensions",
    sources: [{"label": "Fudan Shanghai Medical College · original clinical team report", "url": "https://shmc.fudan.edu.cn/news/2025/0305/c1893a144340/page.htm"}, {"label": "Device reference", "url": "https://www.chictr.org.cn/showprojEN.html?proj=256806"}]
  },
  {
    id: "BTSD-STUP-0010", study: 183, name: "Mindtrix cortical visual reconstruction system",
    view: "Mindtrix cortical sheet", unscaled: true, flat: true,
    documented: "The ECOG-RS product supports recording and stimulation.",
    assumptions: "The patch illustrates the cortical surface only. The pad pattern does not specify the product or patient contact count.",
    keys: "film tail routes terminal contacts",
    sources: [{"label": "Mindtrix, technology and products", "url": "https://www.mindtrix.cn/technology"}]
  },
  {
    id: "BTSD-STUP-0011", study: 184, name: "Zhiran 128-channel flexible BCI (LEAP trial)",
    view: "Zhiran flexible depth interface", unscaled: true, flat: true,
    documented: "The LEAP system uses flexible intracortical electrodes and has 128 reported channels.",
    assumptions: "The number of shanks, pad layout and relative dimensions are illustrative.",
    keys: "base shank routes contacts",
    sources: [{"label": "Song Qi · acquisition system, presentation report (Chinese)", "url": "https://kjj.gz.gov.cn/xydt/content/post_10582974.html"}, {"label": "Device reference", "url": "https://www.bjtth.cn/Html/News/Articles/214568.html"}]
  },
  {
    id: "BTSD-ACAD-0088", study: 186, name: "SIMIT mosquito-mouthpart bionic neural probe (128-channel flexible array)",
    view: "Mosquito-inspired probe", unscaled: false, flat: true,
    documented: "Four 5 mm shanks, about 105 µm wide and 2.5 µm thick, each carry 32 sites.",
    assumptions: "The spacing, pad sizes and base are estimates. Guide tubes are omitted.",
    keys: "base shank routes contacts",
    sources: [{"label": "A mosquito mouthpart-like bionic neural probe (2023)", "url": "https://doi.org/10.1038/s41378-023-00565-5"}, {"label": "Device reference", "url": "https://www.nature.com/articles/s41378-023-00565-5"}]
  },
  {
    id: "BTSD-ACAD-0089", study: 187, name: "SIMIT silk-enabled intraventricular interface (IVI)",
    view: "Unfolded silk scaffold", unscaled: true, flat: true,
    documented: "The 14 µm polyimide array opens on a silk scaffold. The study tested 16 sites per device.",
    assumptions: "The support and pad layout illustrate the released state. Silk dissolution and deployed curvature are omitted.",
    keys: "film tail routes terminal contacts matrix",
    sources: [{"label": "Silk-enabled conformal intraventricular interfaces, Nature Communications (2025)", "url": "https://doi.org/10.1038/s41467-025-64397-9"}, {"label": "Device reference", "url": "https://www.nature.com/articles/s41467-025-64397-9"}]
  },
  {
    id: "BTSD-ACAD-0091", study: 189, name: "Nankai / Rongyuan interventional (stent-electrode) BCI",
    view: "Endovascular carrier", unscaled: true, flat: false,
    documented: "A stent supports recording electrodes inside a vessel.",
    assumptions: "The zigzag structure is a schematic of expansion. No contact count is assigned to the clinical case.",
    keys: "stent contacts",
    sources: [{"label": "Nankai University · human interventional BCI report", "url": "https://en.nankai.edu.cn/2025/0911/c23047a577316/page.htm"}, {"label": "Device reference", "url": "https://en.nankai.edu.cn/2025/0911/c22796a577326/page.htm"}]
  },
  {
    id: "BTSD-ACAD-0093", study: 191, name: "SIAT NeuroWorm movable fibre electrode",
    view: "NeuroWorm fiber", unscaled: true, flat: false,
    documented: "The 196 µm fiber carries 60 sites along its length.",
    assumptions: "The helical distribution, exposed sectors and section length are estimates.",
    keys: "shaft contacts",
    sources: [{"label": "A movable long-term implantable soft microfibre, Nature (2025)", "url": "https://doi.org/10.1038/s41586-025-09344-w"}, {"label": "Device reference", "url": "https://www.siat.ac.cn/siatxww/kyjz/202509/t20250918_7969644.html"}]
  },
  {
    id: "BTSD-ACAD-0095", study: 193, name: "Tsinghua SIGS all-organic CHIP hydrogel ECoG array",
    view: "Organic surface array", unscaled: true, flat: true,
    documented: "128 sites share a 9 µm film.",
    assumptions: "A 16 × 8 grid gives the reported order of areal density. Site coordinates and routing are illustrative.",
    keys: "film tail routes terminal contacts",
    sources: [{"label": "Zhu et al., PNAS (2026)", "url": "https://doi.org/10.1073/pnas.2532840123"}, {"label": "Device reference", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13142910/"}]
  },
  {
    id: "BTSD-ACAD-0096", study: 194, name: "SIAT liquid-crystal MXene/PEDOT:PSS fibre electrode",
    view: "Liquid-crystal MXene fiber", unscaled: false, flat: false,
    documented: "The nominal MPP fiber diameter is 30 µm.",
    assumptions: "The surface texture illustrates alignment. Section length and striation spacing are arbitrary.",
    keys: "fibers texture",
    sources: [{"label": "High-performance MXene/PEDOT-PSS microscale fiber electrodes (2025)", "url": "https://doi.org/10.1002/adfm.202424236"}, {"label": "Device reference", "url": "https://bcbdi.siat.ac.cn/siat/2025-04/01/article_2025040107071517469.html"}]
  },
  {
    id: "BTSD-ACAD-0097", study: 195, name: "CIBR umbrella-type stretchable electrode array (USEs probe)",
    view: "Umbrella array, dense variant", unscaled: true, flat: true,
    documented: "Eight 70 µm filaments carry 240 sites. The specified interval is 30 µm.",
    assumptions: "A radial display uses equal groups. It cannot simultaneously reproduce the reported 750 µm span and 30 µm interval in one straight row.",
    keys: "base lattice contacts",
    sources: [{"label": "Bai et al., Nature Communications (2026)", "url": "https://doi.org/10.1038/s41467-026-77145-4"}, {"label": "Device reference", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13620120/"}]
  },
  {
    id: "BTSD-ACAD-0098", study: 196, name: "AIR-CAS MultiTransm dual-mode MEA (dopamine plus electrophysiology)",
    view: "MultiTransm paired shanks", unscaled: false, flat: true,
    documented: "Two 5.7 mm shanks, 350 and 200 µm wide, are 1.65 mm apart. The dopamine site is 180 µm across.",
    assumptions: "The contact crop illustrates a concentric reference and 20 µm recording sites. Actual site counts and counter shape are not inferred.",
    keys: "shank working reference counter contacts base",
    sources: [{"label": "Jia et al., Research (2025)", "url": "https://doi.org/10.34133/research.0944"}, {"label": "Device reference", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12509213/"}]
  },
  {
    id: "BTSD-ACAD-0101", study: 199, name: "CIBR kirigami microelectrode array (ki-MEA) for primate brain",
    view: "Kirigami macaque array", unscaled: true, flat: true,
    documented: "The macaque variant has 256 recording sites.",
    assumptions: "Open slots illustrate separated strips. Cut placement and the 16 × 16 layout are schematic.",
    keys: "film contacts base",
    sources: [{"label": "Fang et al., Nature Electronics (2026)", "url": "https://doi.org/10.1038/s41928-025-01560-6"}, {"label": "Device reference", "url": "https://cibr.ac.cn/detail/researchAchievementpaper/1fbe986ad2f942dd8b7adccd5a05ffde"}]
  },
  {
    id: "BTSD-ACAD-0102", study: 200, name: "SIAT laser-induced graphene multimodal physiological-electrophysiological electrodes",
    view: "IntE-LIG implant detail", unscaled: true, flat: true,
    documented: "Laser-written graphene forms the neural interface.",
    assumptions: "A short patterned strip represents the implanted design. The wearable sensor is excluded. Pad count is illustrative.",
    keys: "film routes contacts",
    sources: [{"label": "Laser-induced graphene bioelectronics, Advanced Functional Materials (2026)", "url": "https://doi.org/10.1002/adfm.202531604"}, {"label": "Device reference", "url": "https://www.shibs.cn/news/detail-488"}]
  },
  {
    id: "BTSD-ACAD-0103", study: 201, name: "Semi CAS silicon microneedle array with local de-insulation",
    view: "Silicon needle array", unscaled: true, flat: false,
    documented: "16 sites. The example batch had approximately 50 µm of tip exposure.",
    assumptions: "The square layout, taper, pitch and shank length are estimates.",
    keys: "base shank contacts",
    sources: [{"label": "A local de-insulation method and its application, Microsystems & Nanoengineering (2025)", "url": "https://doi.org/10.1038/s41378-025-00922-6"}, {"label": "Device reference", "url": "https://www.nature.com/articles/s41378-025-00922-6"}]
  },
  {
    id: "BTSD-ACAD-0104", study: 202, name: "SIAT ferroelectric bioelectronic interface (FBI) for vagus nerve",
    view: "Ferroelectric stripe detail", unscaled: false, flat: true,
    documented: "Stripes are 0.5 mm wide with 0.5 mm clear gaps.",
    assumptions: "A four-stripe crop shows the spacing only. The carrier length and thickness are estimated.",
    keys: "film stripes",
    sources: [{"label": "Zhu et al. · ferroelectric vagus interface (2026)", "url": "https://doi.org/10.1002/adma.73023"}]
  },
  {
    id: "BTSD-ACAD-0106", study: 204, name: "SINANO neuron-scale all-hydrogel fibre electrode array",
    view: "Hydrogel filament array", unscaled: true, flat: true,
    documented: "The 16-site array uses soft conducting fibers in a tunable diameter range.",
    assumptions: "A 15 µm example is drawn open. Paths and end surfaces illustrate individual fibers.",
    keys: "base fibers contacts",
    sources: [{"label": "Wang et al., Matter (2026)", "url": "https://doi.org/10.1016/j.matt.2026.102798"}, {"label": "Device reference", "url": "https://sinano.cas.cn/news/kyjz/202604/t20260429_8194590.html"}]
  },
  {
    id: "BTSD-ACAD-0107", study: 205, name: "SJTU implantable nanoscale neural probe (INNP) for in vivo intracellular recording",
    view: "Nanoscale sensor tip", unscaled: true, flat: false,
    documented: "The probe tip is about 100 nm across. The shortest exposed region is about 40 nm.",
    assumptions: "The cutaway magnifies the tip only. Internal fill, taper and insulation profile are estimates.",
    keys: "shaft sensor contacts",
    sources: [{"label": "Research group or institution: project description", "url": "https://news.sjtu.edu.cn/jdzh/20260209/219729.html"}]
  },
  {
    id: "BTSD-ACAD-0108", study: 206, name: "SJTU opto-electrophysiology nanotube probe with total-internal-reflection layer",
    view: "Optical nanofiber tip", unscaled: true, flat: false,
    documented: "The optical channel runs inside an iridium oxide electrical interface.",
    assumptions: "The cutaway shows concentric paths. All proportions are schematic.",
    keys: "shaft optical contacts",
    sources: [{"label": "Xu et al., ACS Nano (2024)", "url": "https://doi.org/10.1021/acsnano.4c07379"}, {"label": "Device reference", "url": "https://news.sjtu.edu.cn/jdzh/20240909/201670.html"}]
  },
  {
    id: "BTSD-ACAD-0109", study: 207, name: "Fudan MRI-compatible PEDOT:PSS fiber electrode (MFE)",
    view: "MRI-compatible PEDOT fibers", unscaled: true, flat: true,
    documented: "Four recording paths use conducting fibers about 15 µm across.",
    assumptions: "The fibers are spread apart. End shape, insulation and support are simplified.",
    keys: "base fibers contacts",
    sources: [{"label": "Li et al., National Science Review (2026)", "url": "https://doi.org/10.1093/nsr/nwag325"}, {"label": "Device reference", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13358296/"}]
  },
  {
    id: "BTSD-ACAD-0110", study: 209, name: "TU Delft transfer-free multilayer graphene MEA (DBI2 TS4)",
    view: "Delft graphene grid", unscaled: false, flat: true,
    documented: "60 sites on an 8 × 8 grid. This variant uses 10 µm sites and 100 µm pitch.",
    assumptions: "The four corner positions are left open. The backing outline and traces are illustrative.",
    keys: "film routes contacts",
    sources: [{"label": "Transparent transfer-free ultrasmall multilayer graphene microelectrodes (2026)", "url": "https://doi.org/10.1002/advs.202517524"}, {"label": "Device reference", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13067786/"}]
  },
  {
    id: "BTSD-IMBCI-0011", study: 210, name: "CorTec Brain Interchange closed-loop BCI system",
    view: "Brain Interchange mat", unscaled: true, flat: true,
    documented: "Contact mats sit at the cortex and the electronics lie under the scalp.",
    assumptions: "The single 32-pad mat illustrates the system capacity. Actual mat allocation, controller shape and lead lengths vary.",
    keys: "film tail routes terminal contacts case",
    sources: [{"label": "CorTec · Brain Interchange product specification", "url": "https://www.braininitiative.nih.gov/sites/default/files/documents/2019-10_cortec_product_information_braininterchange_508c.pdf"}, {"label": "Device reference", "url": "https://brain-interchange.com/"}]
  },
  {
    id: "BTSD-IMBCI-0012", study: 211, name: "ABILITY Neurotech fully implantable communication BCI",
    view: "ABILITY four-array layout", unscaled: true, flat: true,
    documented: "Four surface arrays feed the wireless recording system.",
    assumptions: "The four arrays are shown in a square for comparison. Their pads, dimensions and surgical positions are schematic.",
    keys: "film routes contacts",
    sources: [{"label": "ABILITY Neurotech · Utrecht clinical study", "url": "https://abilityneuro.com/clinical-trial/"}, {"label": "Device reference", "url": "https://abilityneuro.com/"}]
  },
  {
    id: "BTSD-ACAD-0111", study: 212, name: "Bridge Neurotech non-invasive fUSI BCI system",
    view: "External ultrasound concept", unscaled: true, flat: false,
    documented: "Acoustic interrogation passes through the scalp and skull. There is no implant.",
    assumptions: "The transducer, acoustic elements and tissue layers illustrate the path. Neither the transducer layout nor tissue geometry is known.",
    keys: "scalp bone external acoustic",
    sources: [{"label": "Bridge Neurotech technical approach", "url": "https://www.bridgeneurotech.com/approach"}, {"label": "Device reference", "url": "https://www.bridgeneurotech.com/"}]
  },
  {
    id: "BTSD-ACAD-0113", study: 215, name: "UPenn engineered axonal tract living electrodes",
    view: "Engineered axon tract", unscaled: true, flat: false,
    documented: "A cell population extends axons along an engineered pathway.",
    assumptions: "The translucent envelope marks the tract volume. Cell count and branching are illustrative.",
    keys: "matrix axons cells",
    sources: [{"label": "Adewole et al. · optically controlled living electrodes (2021)", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC10670819/"}, {"label": "Device reference", "url": "https://pubmed.ncbi.nlm.nih.gov/34045935/"}]
  },
  {
    id: "BTSD-ACAD-0114", study: 216, name: "UPenn micro-TENN living neural network constructs",
    view: "Rat micro-TENN", unscaled: true, flat: false,
    documented: "The rat corticothalamic example used a 4 mm construct.",
    assumptions: "Two cell clusters illustrate a bidirectional architecture. The diameter and number of axons are schematic.",
    keys: "matrix axons cells",
    sources: [{"label": "Struzyna et al. · reconstruction with micro-TENNs (2015)", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4652241/"}]
  },
  {
    id: "BTSD-ACAD-0115", study: 217, name: "Innervace tissue-engineered nigrostriatal pathway",
    view: "Dopaminergic pathway", unscaled: true, flat: false,
    documented: "A population of dopamine-producing cells supplies a long projection.",
    assumptions: "A tract envelope frames the axons. Cell density, fiber spread and length are illustrative.",
    keys: "matrix axons cells",
    sources: [{"label": "Axonal tract reconstruction with a TE-NSP in rats (2022)", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9692781/"}, {"label": "Device reference", "url": "https://pci.upenn.edu/innervace-launches-with-40m-to-repair-the-brain/"}]
  },
  {
    id: "BTSD-ACAD-0116", study: 218, name: "Axonova Medical tissue-engineered nerve graft",
    view: "Peripheral nerve graft", unscaled: true, flat: false,
    documented: "The study describes repair across a 50 mm gap using aligned axon tracts.",
    assumptions: "The model uses the gap as a visual reference. It represents a single bundle with simplified cell clusters.",
    keys: "matrix axons cells",
    sources: [{"label": "Smith et al. · axon-facilitated repair of 5-cm defects in pigs (2022)", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9635828/"}, {"label": "Device reference", "url": "https://axonovamed.com/"}]
  },
  {
    id: "BTSD-FDA-0025", study: 219, name: "ONWARD ARC-EX transcutaneous spinal stimulation",
    view: "External cervical stimulation", unscaled: true, flat: true,
    documented: "ARC-EX delivers stimulation through skin electrodes. There is no implanted component.",
    assumptions: "A pair of example skin pads illustrates the external interface. Pad count, outline and placement are schematic.",
    keys: "external skinPads extensions",
    sources: [{"label": "FDA • ARC-EX De Novo review", "url": "https://www.accessdata.fda.gov/cdrh_docs/reviews/DEN240014.pdf"}, {"label": "Device reference", "url": "https://www.onwd.com/therapy/arc-ex/"}]
  },
  {
    id: "BTSD-ATLAS-0222", study: 222, name: "FUTRUE 512-electrode μECoG array",
    view: "FUTRUE cortical sheet", unscaled: true, flat: true,
    documented: "The nonpenetrating sheet carries 512 surface electrodes.",
    assumptions: "A 32 × 16 grid preserves the total. The aspect ratio, pitch, tail and traces are illustrative.",
    keys: "film tail routes terminal contacts",
    sources: [{"label": "Developer announcement", "url": "https://www.presseportal.de/en/pm/179988/6247193"}]
  },
  {
    id: "BTSD-ATLAS-0223", study: 223, name: "Coherence Neuro CIPHER",
    view: "CIPHER film detail", unscaled: true, flat: true,
    documented: "The flexible film records and stimulates the exposed cortex.",
    assumptions: "A small patch shows the tissue-facing side. Contact count, grid shape and package dimensions are undisclosed.",
    keys: "film tail routes terminal contacts",
    sources: [{"label": "CIPHER study announcement", "url": "https://www.coherenceneuro.com/article/coherence-neuro-has-started-its-first-clinical-study"}]
  },
  {
    id: "BTSD-ATLAS-0224", study: 224, name: "Carbon Cybernetics Array",
    view: "Carbon Cybernetics recording array", unscaled: false, flat: false,
    documented: "Sixteen fibers project 1–2 mm from diamond. The exposed ends span 40–200 µm in the paper.",
    assumptions: "A square layout with 120 µm exposures illustrates the variable lengths. The pitch from the larger prototypes is excluded.",
    keys: "base bonds fibers contacts",
    sources: [{"label": "Preprint and figures", "url": "https://www.biorxiv.org/content/10.64898/2026.01.06.696090v1.full"}]
  },
  {
    id: "BTSD-ATLAS-0225", study: 225, name: "Conformal bumped ECoG web",
    view: "Bumped ECoG web", unscaled: false, flat: true,
    documented: "64 raised sites, 0.9 mm in diameter at 3 mm spacing. The study used 32 acquisition channels.",
    assumptions: "Bump height, island boundaries and the serpentine curves are approximate. The connector is omitted.",
    keys: "islands contacts lattice",
    sources: [{"label": "Microsystems & Nanoengineering", "url": "https://www.nature.com/articles/s41378-026-01180-w"}]
  },
  {
    id: "BTSD-ATLAS-0226", study: 226, name: "Differential TMR magnetrode",
    view: "Differential TMR probe", unscaled: false, flat: true,
    documented: "The long baseline separates two insulated sensor units by 5 mm. Each has twelve 15 × 45 µm junctions on 200 µm silicon.",
    assumptions: "The internal arrangement, bridge wiring and shank outline are schematic.",
    keys: "shank sensor routes reference",
    sources: [{"label": "Full paper", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13545272/"}]
  },
  {
    id: "BTSD-ATLAS-0227", study: 227, name: "FLOATES passive microwire",
    view: "FLOATES conductor", unscaled: false, flat: false,
    documented: "The mouse motor experiment used a 4.5 mm conical wire with one continuous conduction path.",
    assumptions: "Color separates the ends of the same wire. Diameters and taper are estimated.",
    keys: "shaft ends",
    sources: [{"label": "Brain Stimulation", "url": "https://doi.org/10.1016/j.brs.2026.103096"}]
  },
  {
    id: "BTSD-ATLAS-0228", study: 228, name: "Transverse sinus stimulation array",
    view: "Transverse sinus stent, flat", unscaled: false, flat: true,
    documented: "12 × 24 mm before deployment. Five 950 µm platinum disks face the vessel wall.",
    assumptions: "Pad coordinates, routing and film thickness are illustrative. The in-vessel curvature is omitted.",
    keys: "film contacts routes",
    sources: [{"label": "Journal of Neural Engineering", "url": "https://iopscience.iop.org/article/10.1088/1741-2552/ae998c"}]
  },
  {
    id: "BTSD-ATLAS-0229", study: 229, name: "Meijo microLED–ECoG sheet",
    view: "Meijo optical and recording strip", unscaled: true, flat: true,
    documented: "32 recording contacts and 16 microLEDs share an approximately 25 µm sheet.",
    assumptions: "The drawing groups emitters between two contact rows. Spacing, pad dimensions and emitter packages are approximate.",
    keys: "film routes contacts led",
    sources: [{"label": "Applied Physics Express", "url": "https://doi.org/10.35848/1882-0786/ae5ebe"}]
  },
  {
    id: "BTSD-ATLAS-0230", study: 230, name: "PINS G108R and L305 directional lead",
    view: "PINS G108R generator", unscaled: false, flat: true,
    documented: "The generator measures 48 × 47.2 × 7.6 mm.",
    assumptions: "The enclosure contour and header are approximate. The eight-contact L305 lead is outside the model.",
    keys: "case header ports",
    sources: [{"label": "PINS · approval announcement", "url": "https://www.pinsmedical.com/nd.jsp?id=264"}]
  },
  {
    id: "BTSD-ATLAS-0231", study: 231, name: "EPFL hydrogel-coated depth probe",
    view: "Hydrogel-coated depth probe", unscaled: false, flat: true,
    documented: "A 10 mm × 170 µm × 10 µm shank carries 32 sites of 15 µm and a 5,000 µm² reference. Hydrated coating adds 15–20 µm on each side.",
    assumptions: "Single-row example with 20 µm coating. The row spacing and reference outline are illustrative.",
    keys: "base shank routes contacts coating reference",
    sources: [{"label": "ACS Applied Bio Materials", "url": "https://doi.org/10.1021/acsabm.6c00412"}]
  },
  {
    id: "BTSD-ATLAS-0232", study: 232, name: "Injectable conductive hydrogel for DBS",
    view: "Injectable conductor", unscaled: true, flat: false,
    documented: "The rat study used 2.5 µL of precursor. The gel couples continuously to tissue.",
    assumptions: "An ellipsoid illustrates a deposit after injection. The network, final shape and spread in tissue are unknown.",
    keys: "gel matrix",
    sources: [{"label": "Nature Communications", "url": "https://www.nature.com/articles/s41467-026-69226-1"}]
  },
  {
    id: "BTSD-ATLAS-0233", study: 233, name: "Laser-patterned platinum foil ECoG array",
    view: "Laser-cut foil grid", unscaled: false, flat: true,
    documented: "Sixteen 300 µm pads at 1.2 mm pitch. The 20 µm foil lies behind openings averaging 233 µm.",
    assumptions: "The grid, silicone thickness and trace bends are schematic. Circular windows show the mean opening.",
    keys: "film routes pads contacts",
    sources: [{"label": "npj Flexible Electronics", "url": "https://www.nature.com/articles/s41528-026-00681-y"}]
  },
  {
    id: "BTSD-ATLAS-0234", study: 234, name: "Ghent soft optical waveguide",
    view: "Multimode guide cross section", unscaled: false, flat: true,
    documented: "180 × 120 µm probe with a 60 × 40 µm optical core.",
    assumptions: "The segment is shortened to expose the exit face. Corner rounding and core centering are estimates.",
    keys: "coating optical output",
    sources: [{"label": "Advanced Healthcare Materials", "url": "https://doi.org/10.1002/adhm.72017"}]
  },
  {
    id: "BTSD-ATLAS-0235", study: 235, name: "DIXI MICRODEEP PIXEL depth electrodes",
    view: "D08-15PIX depth lead", unscaled: true, flat: false,
    documented: "Fifteen 1 mm contacts on a 0.8 mm diameter lead.",
    assumptions: "Gaps and terminal shape are illustrative. The mixed-length D08-18PIX is a separate design.",
    keys: "shaft contacts",
    sources: [{"label": "Manufacturer dimensions", "url": "https://diximedical.com/en-us/solutions/microdeep-pixel"}]
  },
  {
    id: "BTSD-ATLAS-0236", study: 236, name: "Purdue neuroendoscopic DBS catheter",
    view: "Endoscope-compatible catheter", unscaled: false, flat: false,
    documented: "2.5 mm catheter with a 1.3 mm lumen. A spiral trace section serves the tested bipolar pair.",
    assumptions: "The film is thickened for visibility. Winding pitch and electrode shape are approximate. Kirigami cuts are omitted.",
    keys: "lumen film routes contacts",
    sources: [{"label": "Biomedical Microdevices", "url": "https://link.springer.com/article/10.1007/s10544-026-00804-2"}]
  },
  {
    id: "BTSD-ATLAS-0237", study: 237, name: "RAPIDO optofluidic implant",
    view: "RAPIDO optofluidic probes", unscaled: false, flat: true,
    documented: "Bilateral probes with 30 µm square fluid channels, 100 µm polyimide and 270 × 220 × 50 µm emitters.",
    assumptions: "One light source and outlet per side illustrate delivery. Reservoirs, valves and probe spacing are schematic.",
    keys: "shank fluid led routes reservoir valve",
    sources: [{"label": "Science Advances", "url": "https://doi.org/10.1126/sciadv.aee8648"}]
  },
  {
    id: "BTSD-ATLAS-0238", study: 238, name: "Thermoformed helical neural probe",
    view: "Thermoformed recording spring", unscaled: true, flat: false,
    documented: "A patterned polyimide strip takes a helix after forming.",
    assumptions: "A rounded helix represents the strip path. Pitch, contact count, cross section and routing are schematic.",
    keys: "film routes contacts",
    sources: [{"label": "Biosensors and Bioelectronics", "url": "https://www.sciencedirect.com/science/article/pii/S0956566326006196"}]
  },
  {
    id: "BTSD-ATLAS-0239", study: 239, name: "Transparent Smart Dura",
    view: "Transparent Smart Dura detail", unscaled: false, flat: true,
    documented: "The dense variant has 750 µm pitch. The active field spans 20 mm over 200 µm PDMS.",
    assumptions: "A central honeycomb fragment shows example 40 µm contacts. The lattice is a guide to spacing. Actual routing and the 192-channel map are omitted.",
    keys: "film contacts routes lattice",
    sources: [{"label": "Transparent revision", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13639829/"}]
  },
  {
    id: "BTSD-ATLAS-0240", study: 240, name: "UIBS intracranial stimulator",
    view: "UIBS receiver stack", unscaled: true, flat: true,
    documented: "An acoustic matching layer and piezoelectric receiver feed a rectifier.",
    assumptions: "Component shapes, bond pads, proportions and stack order illustrate energy conversion only.",
    keys: "frame piezo matching chip bonds",
    sources: [{"label": "IEEE article", "url": "https://doi.org/10.1109/TBME.2026.3692815"}]
  },
  {
    id: "BTSD-ATLAS-0241", study: 241, name: "Ultrasound-powered extendable DBS probe",
    view: "Extendable ultrasound probe", unscaled: true, flat: false,
    documented: "An electrochemical actuator advances a microelectrode. Measured travel reached 2.7 mm.",
    assumptions: "The cutaway shows one illustrative piston position. Stroke, transducer count and package dimensions are unscaled.",
    keys: "lumen actuator piston shank piezo",
    sources: [{"label": "Nano Energy", "url": "https://www.sciencedirect.com/science/article/abs/pii/S2211285526009158"}]
  },
  {
    id: "BTSD-ATLAS-0242", study: 242, name: "WE-DBS ultrasonic stimulation stent",
    view: "WE-DBS stent segment", unscaled: true, flat: false,
    documented: "A flexible endovascular carrier combines ultrasound reception and stimulation.",
    assumptions: "Strut shape, receiver position and contact area are conceptual. No vessel diameter is inferred.",
    keys: "stent piezo contacts",
    sources: [{"label": "Advanced Materials Technologies", "url": "https://advanced.onlinelibrary.wiley.com/doi/10.1002/admt.202502462"}]
  },
  {
    id: "BTSD-ATLAS-0243", study: 243, name: "Wireless neurochemical and field potential readout",
    view: "Voltammetry configuration", unscaled: true, flat: true,
    documented: "The voltammetry setup uses three electrodes with a configurable potentiostat.",
    assumptions: "The working, reference and counter sites are separated for clarity. Relative areas, connector and circuitry are illustrative.",
    keys: "film working routes reference counter chip bonds",
    sources: [{"label": "IEEE paper · indexed abstract", "url": "https://pubmed.ncbi.nlm.nih.gov/42970649/"}]
  },
  {
    id: "BTSD-ATLAS-0244", study: 244, name: "Beinao-2 NeuCyber Array",
    view: "Beinao-2 microwire groups", unscaled: true, flat: true,
    documented: "Flexible microwires record from macaque cortex.",
    assumptions: "Two small fans illustrate separate paths. Wire and contact counts, bundle size and spread are schematic.",
    keys: "base fibers contacts",
    sources: [{"label": "CIBR · original design", "url": "https://cibr.ac.cn/detail/cibrNewsnews/ff140b62476942e9bfa1c6642a65e983"}]
  },
  {
    id: "BTSD-ATLAS-0245", study: 245, name: "Rishena CNS sensing DBS system",
    view: "Rishena directional lead", unscaled: true, flat: false,
    documented: "One eight-contact lead has four levels in a 1–3–3–1 arrangement.",
    assumptions: "The two central levels each show three sectors. Dimensions, angular gaps and lead length are estimates.",
    keys: "shaft contacts",
    sources: [{"label": "Rishena · 2025 announcement", "url": "https://www.rishena.com/portal/article/index/id/127.html"}]
  },
  {
    id: "BTSD-ATLAS-0246", study: 246, name: "UNEEG EpiSight SubQ",
    view: "EpiSight shared-reference lead", unscaled: false, flat: false,
    documented: "Three 1.10 mm diameter contacts are 10 mm long. Two recording pairs share one contact.",
    assumptions: "The reported 20 mm spacing is drawn as a gap. The full 103 mm lead and receiver are omitted.",
    keys: "shaft contacts",
    sources: [{"label": "FDA · comparison table", "url": "https://www.accessdata.fda.gov/cdrh_docs/pdf25/K253607.pdf#page=6"}]
  },
  {
    id: "BTSD-ATLAS-0247", study: 247, name: "BCIFlex macro–micro SEEG electrode",
    view: "BCIFlex hybrid depth lead", unscaled: true, flat: false,
    documented: "The maximum configuration has 32 microcontacts alongside larger electrodes.",
    assumptions: "Four bands and eight small sites per level illustrate two sampling scales. Macrocontact count and layout are unknown.",
    keys: "shaft contacts micro",
    sources: [{"label": "Manufacturer catalog", "url": "https://www.bciflex.com/Product"}]
  },
  {
    id: "BTSD-ATLAS-0248", study: 248, name: "Epiminder Minder subgaleal EEG",
    view: "Minder subgaleal lead", unscaled: true, flat: true,
    documented: "Four cylindrical platinum contacts form two recording pairs. The regulatory comparison lists 0.6 mm diameter.",
    assumptions: "A folded display shortens the 253 mm array. Contact lengths and routing are illustrative.",
    keys: "shaft contacts",
    sources: [{"label": "FDA · unchanged hardware", "url": "https://www.accessdata.fda.gov/cdrh_docs/pdf26/K262318.pdf#page=5"}]
  },
  {
    id: "BTSD-ATLAS-0249", study: 249, name: "Neurosoft SOFT ECoG epilepsy grid",
    view: "SOFT ECoG section", unscaled: true, flat: true,
    documented: "The stretchable sheet can follow the walls of a resection cavity.",
    assumptions: "An illustrative bend shows a small portion of the sheet. Pad count, thickness and curvature are unknown.",
    keys: "film contacts",
    sources: [{"label": "First two human cases", "url": "https://www.neurosoft-bio.com/onlinepr/20250227-64electrodes"}]
  },
  {
    id: "BTSD-ATLAS-0250", study: 250, name: "Newronika αDBS",
    view: "AlphaDBS generator with extensions", unscaled: true, flat: true,
    documented: "The original implanted generator accepts two lead extensions with up to eight contacts apiece.",
    assumptions: "The generator profile and short extensions are illustrative. Lead contact geometry depends on the configuration.",
    keys: "case header ports extensions",
    sources: [{"label": "Earlier clinical design", "url": "https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2021.763235/full"}]
  },
  {
    id: "BTSD-ATLAS-0251", study: 251, name: "Barium titanate cantilever stimulator",
    view: "Barium titanate cantilever", unscaled: false, flat: true,
    documented: "A 3 × 10 × 5 mm transducer uses a magnetic load to flex the piezoelectric beam.",
    assumptions: "The translucent box marks the reported envelope. Clamp, mass, layer thickness and clearance are estimates.",
    keys: "frame clamp beam piezo magnet",
    sources: [{"label": "Advanced Science", "url": "https://doi.org/10.1002/advs.75833"}]
  },
  {
    id: "BTSD-ATLAS-0252", study: 252, name: "UCL wireless selective vagus stimulator",
    view: "Selective vagus cuff, unrolled", unscaled: false, flat: true,
    documented: "Fourteen pairs of 3 × 0.35 mm contacts and two 9.18 × 0.5 mm bands give 30 physical sites.",
    assumptions: "Row separation, edge margins and substrate thickness are estimates. The receiver board is omitted.",
    keys: "cuff bands contacts",
    sources: [{"label": "First preprint", "url": "https://www.biorxiv.org/content/10.64898/2026.04.10.717669v1"}]
  },
  {
    id: "BTSD-ATLAS-0253", study: 253, name: "Cambridge pudendal nerve cuff",
    view: "Pudendal cuff", unscaled: true, flat: false,
    documented: "32 physical contacts wrap the nerve in multiple rows.",
    assumptions: "Four rows of eight show the count. Nerve size, row assignment, pad angles and cuff opening are illustrative.",
    keys: "cuff contacts routes",
    sources: [{"label": "Science", "url": "https://doi.org/10.1126/science.aee0655"}]
  },
  {
    id: "BTSD-ATLAS-0254", study: 254, name: "SEED injectable nerve stimulator",
    view: "SEED double helix", unscaled: false, flat: false,
    documented: "A 9 mm cylindrical body, 1.4 mm across, carries two isolated helical electrodes.",
    assumptions: "The turn count, gap, end margins and receiver are illustrative. The electrode paths are drawn in different colors.",
    keys: "case receiver first second",
    sources: [{"label": "Science Advances", "url": "https://doi.org/10.1126/sciadv.aeg1437"}]
  },
  {
    id: "BTSD-ATLAS-0255", study: 255, name: "VNI endovascular carotid stimulator",
    view: "Carotid receiver", unscaled: false, flat: false,
    documented: "Three offset piezoceramic elements share a 7 µm film with two 1.5 mm bands spaced 3.7 mm center to center.",
    assumptions: "Diameter, receiver sectors and control chip placement are illustrative. The storage capacitor is omitted.",
    keys: "stent bands piezo chip bonds",
    sources: [{"label": "Preprint", "url": "https://www.biorxiv.org/content/10.64898/2026.06.07.730604v1"}]
  },
  {
    id: "BTSD-ATLAS-0256", study: 256, name: "Magnesium–PLLA nerve repair scaffold",
    view: "Mg–PLLA nerve bridge", unscaled: true, flat: false,
    documented: "The conductive scaffold combines a printed support with electrospun fibers.",
    assumptions: "An open conduit illustrates the two structural scales. The helical paths represent fiber coverage. The wireless circuit is omitted.",
    keys: "matrix frame fibers",
    sources: [{"label": "Advanced Healthcare Materials", "url": "https://doi.org/10.1002/adhm.71935"}]
  },
  {
    id: "BTSD-ATLAS-0257", study: 257, name: "Nyxoah Genio 2.1 · model 2954",
    view: "Genio 2.1 saddle", unscaled: true, flat: false,
    documented: "The receiver connects through flexible shoulders to two paddles with two platinum pads each.",
    assumptions: "The bent pose, turn count, support and pad sizes are illustrative. The model does not reproduce the anatomical fit.",
    keys: "coil frame arms paddles contacts",
    sources: [{"label": "FDA PMA", "url": "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpma/pma.cfm?id=P240024"}]
  },
  {
    id: "BTSD-ATLAS-0258", study: 258, name: "OpenNerve submillimeter Parylene cuff",
    view: "OpenNerve cuff detail", unscaled: true, flat: false,
    documented: "A shaped Parylene film carries platinum interfaces for peripheral nerves 0.5–1.0 mm across.",
    assumptions: "The drawn cuff is a size example. Pad count, lead attachment and opening angle are schematic.",
    keys: "cuff contacts routes tail terminal",
    sources: [{"label": "OpenNerve component", "url": "https://opennerve.org/components/parylene-cuff/"}]
  },
  {
    id: "BTSD-ATLAS-0259", study: 259, name: "TINY tissue-coupled nerve stimulator",
    view: "TINY receiver strip", unscaled: false, flat: true,
    documented: "20 × 1 × 0.1 mm substrate. Power pickups measure 900 µm square. The 600 µm square stimulation sites lie 1.4 mm apart.",
    assumptions: "The drawing centers the stimulation pair and places the pickups near the ends. Rectifier and encapsulation are omitted.",
    keys: "film pickups contacts routes",
    sources: [{"label": "Advanced Science", "url": "https://doi.org/10.1002/advs.76915"}]
  },
  {
    id: "BTSD-ATLAS-0260", study: 260, name: "LivaNova aura6000",
    view: "aura6000 cuff", unscaled: false, flat: false,
    documented: "Six sites around a 3 mm nominal bore have approximately 50° angular spacing.",
    assumptions: "The pad arc, wall thickness, length and slit width are estimates. The lead and generator are omitted.",
    keys: "cuff contacts routes",
    sources: [{"label": "FDA safety and effectiveness", "url": "https://www.accessdata.fda.gov/cdrh_docs/pdf25/P250013B.pdf"}]
  },
  {
    id: "BTSD-ATLAS-0261", study: 261, name: "Fudan adhesive spinal electrode",
    view: "Adhesive spinal tip", unscaled: false, flat: true,
    documented: "5.5 mm from base pads to tip, 4 mm maximum base width and 150 µm total thickness. Both disks are 200 µm across.",
    assumptions: "The T-shaped outline, pad separation and routing are schematic. The adhesive is represented with the base.",
    keys: "film contacts terminal routes",
    sources: [{"label": "Materials Today Bio", "url": "https://doi.org/10.1016/j.mtbio.2026.103018"}]
  },
  {
    id: "BTSD-ATLAS-0262", study: 262, name: "Modular Bionic Interface with HD64",
    view: "HD64 active paddle", unscaled: true, flat: true,
    documented: "The paddle has 60 physical contacts and a multiplexer. The implanted controller is separate.",
    assumptions: "An 8 × 8 field with open corners illustrates the count. Grid, switch package and tail are schematic.",
    keys: "film tail routes terminal contacts chip bonds",
    sources: [{"label": "Prototype methods", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13160039/"}]
  },
  {
    id: "BTSD-ATLAS-0263", study: 263, name: "Piezo Gel vertebral implant",
    view: "Piezo Gel material detail", unscaled: true, flat: false,
    documented: "A porous cryogel supports piezoelectric peptide assemblies.",
    assumptions: "An open scaffold illustrates porosity. Rows of projections stand for the assemblies. Pore shapes and sizes are schematic.",
    keys: "matrix piezo",
    sources: [{"label": "Science Advances", "url": "https://doi.org/10.1126/sciadv.aeg0515"}]
  },
  {
    id: "BTSD-ATLAS-0265", study: 265, name: "Alberta wireless microwire ISMS",
    view: "Alberta bilateral microwires", unscaled: false, flat: false,
    documented: "Seven wires per side at 6 mm spacing. Lengths decrease from 5 to 3.8 mm. Wires are 50 µm across with 4 µm insulation and 500 µm exposed tips.",
    assumptions: "Lateral separation and extension paths are estimates. Generator and full extension lengths are omitted.",
    keys: "fibers contacts extensions",
    sources: [{"label": "Scientific Reports", "url": "https://www.nature.com/articles/s41598-026-42212-9"}]
  },
  {
    id: "BTSD-ATLAS-0266", study: 266, name: "VCS-NI variable-compliance spinal interface",
    view: "VCS-NI transverse recording strip", unscaled: true, flat: true,
    documented: "Liquid metal connects compliant platinum–PDMS pads. A soluble layer temporarily stiffens the film.",
    assumptions: "A short transverse patch illustrates the layers. Contact count and routing are schematic. The stimulation variant differs.",
    keys: "film coating contacts routes",
    sources: [{"label": "npj Flexible Electronics", "url": "https://www.nature.com/articles/s41528-026-00557-1"}]
  },
  {
    id: "BTSD-ATLAS-0267", study: 267, name: "Near-infrared epiretinal array",
    view: "Near-infrared pixel matrix", unscaled: true, flat: true,
    documented: "The mouse device has 6 × 6 phototransistors with 60 µm high, 20 µm diameter protrusions.",
    assumptions: "The reported 500 µm pitch conflicts with the stated width. This example uses that pitch without assigning an overall scale. Filter thickness is enlarged.",
    keys: "optical base pixels contacts",
    sources: [{"label": "Paper", "url": "https://www.nature.com/articles/s41928-026-01601-8"}]
  },
  {
    id: "BTSD-ATLAS-0268", study: 268, name: "PEDOT–Spirulina subretinal hydrogel",
    view: "Photosynthetic retinal gel", unscaled: true, flat: true,
    documented: "Spirulina and PEDOT form a continuous subretinal layer.",
    assumptions: "Helices illustrate the embedded organisms. The layer outline, cell density and relative sizes are schematic.",
    keys: "gel algae",
    sources: [{"label": "PubMed record", "url": "https://pubmed.ncbi.nlm.nih.gov/42753577/"}]
  },
  {
    id: "BTSD-ATLAS-0269", study: 269, name: "ZnO–AgBiS₂ photovoltaic retinal interface",
    view: "Sensitized nanowire film", unscaled: true, flat: false,
    documented: "A zinc oxide nanowire film with silver bismuth sulfide forms the photoactive surface. Ruthenium oxide provides a return.",
    assumptions: "The magnified section separates the return and absorber. Nanowire spacing and coating shape are illustrative.",
    keys: "base counter fibers absorber",
    sources: [{"label": "Science Advances", "url": "https://doi.org/10.1126/sciadv.aea7001"}]
  },
  {
    id: "BTSD-ATLAS-0270", study: 270, name: "CAS-Envision cortical visual prosthesis",
    view: "CAS-Envision signal path", unscaled: true, flat: false,
    documented: "An external camera and encoder send patterns wirelessly to a cortical array.",
    assumptions: "The disk marks the cortical target and the rings denote communication. No physical array layout, penetration depth or contact count is known.",
    keys: "field external optical signal",
    sources: [{"label": "Product architecture", "url": "https://www.cas-envision.com/products/220/"}]
  },
  {
    id: "BTSD-ATLAS-0272", study: 272, name: "ICVP wireless floating microelectrode arrays",
    view: "Single WFMA module", unscaled: false, flat: false,
    documented: "One 5 mm module has 18 shafts. Sixteen stimulate. The remaining two are the reference and counter.",
    assumptions: "The 3 × 6 arrangement, selected auxiliary positions, heights and coil turns are estimates. The clinical module layout is omitted.",
    keys: "base coil chip bonds shank aux contacts",
    sources: [{"label": "WFMA module study", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9393423/"}, {"label": "Third case", "url": "https://www.iit.edu/news/third-successful-implantation-wireless-visual-prosthesis-brain-implant-advances-frontier-artificial"}]
  },
  {
    id: "BTSD-ATLAS-0273", study: 273, name: "Pyrolytic-carbon photovoltaic retinal arrays",
    view: "Carbon pillar array", unscaled: false, flat: false,
    documented: "The 65-pixel version uses 200 µm cells at 250 µm pitch. Each central pillar has its own annular return.",
    assumptions: "The model uses the nominal 26 µm height from the fabrication measurements. The pig experiment describes 35 µm pillars. The array outline and row lengths are estimates.",
    keys: "base pixels returns contacts",
    sources: [{"label": "2025 preprint", "url": "https://doi.org/10.21203/rs.3.rs-7829870/v1"}]
  },
  {
    id: "BTSD-ATLAS-0274", study: 274, name: "Nanochap V-BCI cortical implant",
    view: "Nanochap visual cortex system", unscaled: true, flat: true,
    documented: "An implanted module drives a nonpenetrating sheet over the visual cortex.",
    assumptions: "The contact field, receiver position and enclosure are schematic. The communication link has no published layout here.",
    keys: "film tail routes terminal contacts case coil",
    sources: [{"label": "Nanochap specification", "url": "https://nanochap.com/product/2.html"}]
  },
  {
    id: "BTSD-ATLAS-0275", study: 275, name: "Envoy Acclaim cochlear implant",
    view: "Acclaim initial configuration", unscaled: true, flat: true,
    documented: "The initial lateral-wall array had 16 electrodes. A middle-ear sensor feeds the processor, which connects to a chest battery.",
    assumptions: "A display spiral exposes the contacts. Lead paths, coil radius and spacing between body regions are schematic.",
    keys: "shaft contacts extensions case sensor battery",
    sources: [{"label": "Surgical study", "url": "https://www.mdpi.com/2077-0383/12/18/5875"}]
  },
  {
    id: "BTSD-ATLAS-0277", study: 277, name: "ChReef optical cochlear implant",
    view: "ChReef optical strip", unscaled: false, flat: true,
    documented: "The experiments compared five and ten green emitters with 300 or 400 µm spacing.",
    assumptions: "Ten 220 × 270 µm emitters are shown at 300 µm pitch. The carrier is straightened. The thickness and metal tracks are estimates.",
    keys: "film routes led output",
    sources: [{"label": "Journal paper", "url": "https://doi.org/10.1038/s44321-026-00541-2"}]
  },
  {
    id: "BTSD-ATLAS-0278", study: 278, name: "Cochlear TICI · third generation",
    view: "Third-generation Cochlear TICI", unscaled: true, flat: true,
    documented: "A subcutaneous microphone feeds an implanted sound processor and cochlear electrode array.",
    assumptions: "The curve represents the carrier only. The contact count is unknown. Package sizes, coil turns and positions are illustrative.",
    keys: "shaft extensions case mic coil",
    sources: [{"label": "Cochlear trial update", "url": "https://www.cochlear.com/us/en/corporate/media-center/media-releases/2026/cochlear-reaches-more-than-1-million-hours-of-patient-experience-across-its-fully-implantable-hearing-technology-research-programme"}]
  },
  {
    id: "BTSD-ATLAS-0279", study: 279, name: "MED-EL TICI UNICO · Mi2000",
    view: "UNICO implant envelopes", unscaled: false, flat: true,
    documented: "The stimulator measures 27.5 × 32.2 × 6.7 mm, microphone 19.6 × 26.1 × 5.5 mm and coil 29 × 3.3 mm.",
    assumptions: "The three parts are laid side by side. Contours and coil turns are estimates. Connecting leads and FLEX variants are omitted.",
    keys: "case mic coil",
    sources: [{"label": "Technical specifications", "url": "https://www.medel.com/hearing-solutions/tici/"}]
  }
];
export const studies = Object.fromEntries(entries.map(({id,keys,view,...entry})=>{
  const {study,unscaled,documented}=entry;
  const parts=keys.split(' ').map(key=>[key,...(specific[study]?.[key] ?? labels[key])]);
  const external=study===212 || study===219;
  const scope=view+' · '+(unscaled?'unscaled diagram':'reference geometry')+'. '+documented;
  return [id,{kind:'study',...entry,scope,external,parts}];
}));
