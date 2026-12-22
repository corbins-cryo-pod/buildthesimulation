// Foundry Atlas 2026.11.28-06, restricted to the stations cited by the 15 device workspaces.
export const cards={
  "01": [
    "utah-array-fabrication",
    "Utah Array",
    5
  ],
  "02": [
    "neuropixels-foundry",
    "Neuropixels 1.0",
    20
  ],
  "03": [
    "masmanidis-64d-foundry",
    "Masmanidis 64D",
    18
  ],
  "04": [
    "flex-rigid-ecog-foundry",
    "Flex-rigid ECoG",
    16
  ],
  "05": [
    "self-closing-cuff-foundry",
    "Self-closing nerve cuff",
    11
  ],
  "06": [
    "stentrode-foundry",
    "Stentrode research prototype",
    8
  ],
  "07": [
    "time-4h-foundry",
    "TIME-4H",
    13
  ],
  "09": [
    "neuropixels-family",
    "Neuropixels family bench",
    5
  ],
  "10": [
    "ptnrgrid-foundry",
    "PtNRGrid",
    19
  ],
  "11": [
    "mesh-electronics-foundry",
    "Four-mask mesh electronics",
    10
  ],
  "12": [
    "rolled-microchannels-foundry",
    "Rolled microchannel scaffold",
    14
  ],
  "13": [
    "retinal-photovoltaic-foundry",
    "Photovoltaic retinal pixel",
    13
  ],
  "15": [
    "neurogrid-oect-foundry",
    "NeuroGrid and OECT",
    8
  ],
  "16": [
    "utah-slant-compare",
    "Utah and Slant geometry",
    6
  ],
  "17": [
    "graphene-stack-compare",
    "Transparent graphene stacks",
    12
  ]
};
export const register={
  "01-01": [
    "CAD/mask workstation · KLayout + KiCad + FreeCAD (custom workstation)",
    "Bounded teaching model",
    "Restricted GDSII and planar net checks do not establish foundry DRC, LVS or an approved PDK."
  ],
  "01-05": [
    "Neural data analysis console · SpikeInterface / NWB / Python (custom workstation)",
    "Inspection or replay only",
    "Aligns labeled events in synthetic data. It neither performs spike sorting nor acquires a device output."
  ],
  "02-01": [
    "Contact mask aligner · Karl SUSS MA6/BA6 Gen 4",
    "Bounded teaching model",
    "NIST documents 1 µm print resolution and up to 150 mm substrates for its Gen4 configuration. The virtual contact/proximity model is not a universal result for every resist, gap or chuck."
  ],
  "02-03": [
    "Maskless laser writer · Heidelberg Instruments MLA 150",
    "Bounded teaching model",
    "Mode II reference: 1 µm minimum feature and 1.2 µm line/space; do not apply the optional Mode I 0.45 µm figure to this configuration. The browser models only two writing stripes."
  ],
  "02-06": [
    "Optical projection stepper · ASML PAS5500/275D",
    "Bounded teaching model",
    "Geometric projection and overlay omit photoresist transfer, actual field aberrations and full process qualification."
  ],
  "02-07": [
    "Spin coater · Laurell WS-650Mz",
    "Bounded teaching model",
    "The AZ 1512 spin curve and illustrative spatial map are not calibrated for arbitrary polyimide, photoresist or flexible substrates."
  ],
  "02-12": [
    "Inspection microscope · Nikon ECLIPSE LV100ND LED · manual reflected brightfield",
    "Bounded teaching model",
    "A calibrated field of view on a synthetic reflected image does not resolve every defect or verify buried conductors."
  ],
  "03-01": [
    "Electron-beam evaporation · Temescal BJD 1800",
    "Inspection or replay only",
    "Demonstrates carrier fit and directional shadowing by an optical analogy only; does not compute deposited material or metal thickness."
  ],
  "03-02": [
    "Thermal evaporation · Edwards 306 Vacuum Coater",
    "Inspection or replay only",
    "The Edwards AUTO 306 example compares two fixed synthetic thickness maps. It does not run thermal deposition or calculate arbitrary flux."
  ],
  "03-03": [
    "Magnetron sputtering · Kurt J. Lesker PVD 75 RF/DC",
    "Bounded teaching model",
    "The witness-coupon solver needs an appropriate rate/profile. Target options, adhesion, stress and functional TiN or Pt properties are not implicit."
  ],
  "03-07": [
    "PECVD · Oxford Plasmalab 80 Plus PECVD cabinet / visual reference",
    "Inspection or replay only",
    "Fixed sample maps and fit do not model plasma or establish silicon nitride/oxide composition, stress or deposition temperature."
  ],
  "03-08": [
    "Parylene coating · SCS PDS 2010 Labcoter 2 · dry reference",
    "Inspection or replay only",
    "The Utah PDS 2010 reference establishes the tool family. The simulator checks normal offsets and mask geometry, not actual deposition, adhesion or pinholes."
  ],
  "03-12": [
    "Plasma surface treatment · Harrick Basic PDC-32G-2 · documentary static exterior",
    "Exhibit only",
    "A static enclosure and independent footprint cue do not predict surface composition, bonding energy or an activation process."
  ],
  "04-01": [
    "Reactive ion etcher · Oxford PlasmaPro 80 RIE",
    "Bounded teaching model",
    "The site demonstrates an empirical patterned nitride example; do not transfer etch rates or mask selectivity to parylene, metals or uncharacterized materials."
  ],
  "04-02": [
    "ICP reactive ion etcher · Oxford PlasmaLab 100 ICP",
    "Bounded teaching model",
    "The silicon ICP example admits a single published power pair or imported calibration. Outside its calibration domain, sidewalls and depth are unknown."
  ],
  "04-03": [
    "Deep silicon etcher · Oxford PlasmaPro 100 Cobra 300",
    "Bounded teaching model",
    "The site models a six-inch silicon Bosch geometry case. A Cobra 300 name alone does not identify a gas or wafer configuration; a III–V chamber is not a substitute."
  ],
  "04-06": [
    "Wet processing · Custom ReynoldsTech-style wet bench (exact model pending)",
    "Exhibit only",
    "This is a custom containment reference, not an installed chemical set or validated lift-off, release or wet etch."
  ],
  "04-07": [
    "Wafer dicing · DISCO DAD 321",
    "Inspection or replay only",
    "The grid can be inspected; the simulator does not separate a wafer, generate a physical kerf or predict chipping."
  ],
  "04-08": [
    "Wafer grinding · DISCO DAG810",
    "Inspection or replay only",
    "Reads a detached drawing. The actual thinning process, carrier support, subsurface damage and final TTV remain unmodeled."
  ],
  "04-09": [
    "Chemical mechanical polishing · G&P POLI-500 AC (closed exterior)",
    "Inspection or replay only",
    "The radial diagram is not a removal field. Material-specific pads, slurries, dishing and stop layers are not established."
  ],
  "05-01": [
    "Stylus profilometer · Bruker DektakXT manual XY with enclosure and 1 µm radius stylus",
    "Bounded teaching model",
    "Stylus geometry limits narrow or soft features; a height witness does not measure buried layers."
  ],
  "05-02": [
    "Optical profilometer · Bruker ContourGT-K (candidate)",
    "Bounded teaching model",
    "Ideal coherence scanning can flag unavailable points. A candidate ContourGT-K does not guarantee usable data on steep or transparent films."
  ],
  "05-07": [
    "Probe station · Cascade Microtech Summit 11000B-AP · manual 200 mm",
    "Bounded teaching model",
    "A virtual 200 mm manual probe station and ideal I–V do not establish contact to an actual pad or isolate a short without a test structure."
  ],
  "06-07": [
    "Pressure/flow controller · Fluigent MFCS-EZ / EX (lock selected channel)",
    "Exhibit only",
    "This is a pressure-controller reference, not a verified pump, flow measurement, casting station or benchtop flow solver."
  ],
  "08-02": [
    "Manual wedge bonder · Kulicke & Soffa 4523",
    "Bounded teaching model",
    "Footprint and ribbon clearance do not determine a valid bond recipe, wetting, fatigue or bond strength."
  ],
  "08-04": [
    "Precision flip-chip bonder · Finetech FINEPLACER lambda A7 · manual VAS and pivot arm",
    "Bounded teaching model",
    "Rigid fiducial fit and pad overlap are dry placement only. Electrical attachment and reflow must be evidenced separately."
  ],
  "08-10": [
    "Dispensing / encapsulation · Nordson EFD Ultimus V · 7012590",
    "Bounded teaching model",
    "The volumetric model can test contact keep-outs but omits curing chemistry, barrier performance and voids."
  ],
  "09-01": [
    "Potentiostat / galvanostat · Gamry Reference 600+ (legacy reference; 620 successor)",
    "Bounded teaching model",
    "The legacy Gamry 600+ supports EIS; the site simulates an ideal passive cell. No PEDOT, Pt-black, iridium oxide or other deposition line is made available by that fact."
  ],
  "09-02": [
    "Semiconductor analyzer · Keysight B1500A · B1517A HRSMU and B1520A MFCMU",
    "Bounded teaching model",
    "The B1500A station represents named HRSMU and capacitance units with passive fixtures. It does not design, build or functionally qualify ASICs."
  ],
  "09-03": [
    "Source measure unit · Keithley 2450 SourceMeter",
    "Bounded teaching model",
    "An ideal source-measure unit can flag compliance or an open on a passive model; a virtual reading is not traceable to actual hardware."
  ],
  "09-12": [
    "Electrochemical test cell · Custom three-electrode cell / saline bath",
    "Bounded teaching model",
    "A custom passive three-terminal cell and optional RC network require a separate instrument. The simulated bath is neither a plating facility nor a biological measurement."
  ],
  "10-13": [
    "High-density silicon probe · imec Neuropixels 1.0 / 2.0 (separate assets)",
    "Inspection or replay only",
    "The replay uses a pinned Neuropixels 1.0 map. Do not apply it to 2.0 banks or treat the recorded device as a CMOS manufacturing tool."
  ],
  "12-01": [
    "Stereo dissecting microscope · ZEISS SteREO Discovery V12",
    "Bounded teaching model",
    "Scale and ideal stereo disparity are useful for gross assembly inspection, not multilayer overlay or nanoscale features."
  ],
  "16-09": [
    "Hotplate / stirrer · IKA C-MAG HS 7 (candidate)",
    "Bounded teaching model",
    "An equilibrium thermal phantom is not a calibrated bake, chemical treatment or wafer-level uniformity measurement."
  ],
  "16-11": [
    "Cleanroom sample handling · Custom wafer cassette, tweezers, vacuum wand and carriers",
    "Support or custody only",
    "The example transfers a 100 mm inert wafer and rejects a 75 mm carrier; other diameters and contamination control are not implied."
  ],
  "16-13": [
    "Cable and connector library · Custom BNC, SMA, USB, triax, FFC and headstage families",
    "Bounded teaching model",
    "The example checks a passive BNC route only. SMA/triax/FFC/headstage pinout, impedance and actual compatibility require separate evidence."
  ]
};
export const phases={
  "wire150": [
    "roll-design",
    "roll-base",
    "roll-basePlasma",
    "roll-su8",
    "roll-expose",
    "roll-develop",
    "roll-lid",
    "roll-bondPlasma",
    "roll-cap",
    "roll-releaseCap",
    "roll-releaseWeb",
    "roll-roll",
    "roll-wire",
    "roll-inspect"
  ],
  "g100": [
    "roll-design",
    "roll-base",
    "roll-basePlasma",
    "roll-su8",
    "roll-expose",
    "roll-develop",
    "roll-lid",
    "roll-bondPlasma",
    "roll-cap",
    "roll-releaseCap",
    "roll-releaseWeb",
    "roll-roll",
    "roll-inspect"
  ],
  "g150": [
    "roll-design",
    "roll-base",
    "roll-basePlasma",
    "roll-su8",
    "roll-expose",
    "roll-develop",
    "roll-lid",
    "roll-bondPlasma",
    "roll-cap",
    "roll-releaseCap",
    "roll-releaseWeb",
    "roll-roll",
    "roll-inspect"
  ],
  "g50": [
    "roll-design",
    "roll-base",
    "roll-basePlasma",
    "roll-su8",
    "roll-expose",
    "roll-develop",
    "roll-lid",
    "roll-bondPlasma",
    "roll-cap",
    "roll-releaseCap",
    "roll-releaseWeb",
    "roll-roll",
    "roll-inspect"
  ],
  "open50": [
    "roll-design",
    "roll-base",
    "roll-basePlasma",
    "roll-su8",
    "roll-expose",
    "roll-develop",
    "roll-openQC"
  ],
  "counter84": [
    "roll-design",
    "roll-base",
    "roll-basePlasma",
    "roll-su8",
    "roll-expose",
    "roll-develop",
    "roll-lid",
    "roll-bondPlasma",
    "roll-cap",
    "roll-releaseCap",
    "roll-releaseWeb",
    "roll-roll",
    "roll-wire",
    "roll-inspect"
  ]
};
