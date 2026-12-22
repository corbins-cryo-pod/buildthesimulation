// Scope of the public Foundry benches. Acceptance describes proposed regression
// checks for a virtual traveler. Physical process qualification is out of scope.
// Sources: cleanroom-{silicon,flex,peripheral,retinal,data}.js and the embedded
// atlas-data, equipment-data and handoff-data records at /simulations/foundry/.
// sites counts sensing locations in a fixed reference design. Null means a
// variable population, a non-electrode witness or a comparison of unlike devices.
export const gaps = {
  'utah-array-fabrication': {
    sites: 100,
    supports: 'The 10 × 10 array keeps site identities through virtual dicing, glass filling, shaping and symbolic routing.',
    missing: 'Saw 04-07 shows a grid. Neither a physical kerf nor vacuum glass reflow, tip exposure or a verified pin map follows from that grid.',
    improve: 'Carry cut depth and kerf into a filled cross-section. Add a glass-fill witness, a tip-window mask and a separately sourced contact map.',
    acceptance: 'Leave one silicon web and one covered tip. Flag the first as an isolation risk and the second as lost access, with both site IDs intact.'
  },
  'neuropixels-foundry': {
    sites: 960,
    supports: 'The 1.0 model links a site defect to bank selection and synthetic AP and LFP traces across 384 acquisition channels.',
    missing: 'The incoming CMOS wafer, six-level interconnect, 200 mm stress data and release tooling remain external. Recorder 10-13 cannot supply them.',
    improve: 'Import a versioned CMOS wafer record, via and pad map, film-stress data and release result. Check the wafer diameter at every tool.',
    acceptance: 'Block one via, switch banks and verify that the loss follows its physical site. Reject a 200 mm transfer to a 150 mm fixture.'
  },
  'masmanidis-64d-foundry': {
    sites: 64,
    supports: 'The UCLA reticle links 64 traces to board pins. The native witness tracks window clearance, trace loss and carrier release.',
    missing: 'The 21 µm SOI release lacks calibrated sidewall and residue data. Board attachment and bond strength have no measured acceptance record.',
    improve: 'Transfer the release witness with the field ID. Add board placement, bond inspection and pin-by-pin electrical records to that same field.',
    acceptance: 'Reject mounting while the die is held. After release, distinguish a CH32 break from a covered site and verify all 64 pin identities.'
  },
  'flex-rigid-ecog-foundry': {
    sites: 124,
    supports: 'The lab separates Type B polymer pads and Type C rigid islands, then traces 124 sensing paths and four wires to one reference.',
    missing: 'Selective gold plating, supported silicon breakthrough, oxide clearance and joined connector strength lack qualified local models.',
    improve: 'Model the pad support, plating and release stack by branch. Link each connector joint to its three parallel paths and reference bank.',
    acceptance: 'Keep Type B free of the Type C taper. Open one reference wire and compare the affected 31-channel bank with the shared-reference case.'
  },
  'self-closing-cuff-foundry': {
    sites: null,
    supports: 'The three-site cuff and 28-site comparison separate sensing paths, drive continuity and free curvature on an inert mandrel.',
    missing: 'The passive cell at 09-01 cannot establish polymer growth. Curvature alone gives no closure force, response time or cycle life.',
    improve: 'Add film-specific bend and recovery curves, force measurements on a fixture and independent histories for drive and sensing faults.',
    acceptance: 'Break the drive bus with the sensing paths intact, then open one sensing line. Verify distinct motion and continuity outcomes.'
  },
  'stentrode-foundry': {
    sites: 8,
    supports: 'The research model receives a supplied nitinol scaffold, maps eight platinum discs and checks seating and dry continuity.',
    missing: 'Scaffold forming and heat setting, micro-resistance welding and the UV-cure fixture are external. The later commercial design is separate.',
    improve: 'Add a sourced scaffold record, joint-level resistance and attachment checks, then track frame clearance through the mandrel sweep.',
    acceptance: 'Detect a disc-to-frame short, a swapped lead and a poorly seated disc separately. Preserve the identities of all eight sites.'
  },
  'time-4h-foundry': {
    sites: 14,
    supports: 'Seven active sites per face and two grouped returns form a folded 16-net interface with a dry map and passive loop test.',
    missing: 'The screen-printed ceramic and microflex interconnect lack a local joining model. Fold strain and contact impedance remain estimates.',
    improve: 'Bind each flex pad to its ceramic path and cable pin. Track fold strain and window access independently from conductor continuity.',
    acceptance: 'Check the 16 × 16 map. Block one return and switch to the other. Each group of 109 return apertures must still count as one net.'
  },
  'neuropixels-family': {
    sites: null,
    supports: 'This comparison checks revision-specific shank, site and readout budgets and illustrates faults on synthetic signals.',
    missing: 'Capacity alone cannot prove switch connectivity. Production masks, routing tables and release fixtures differ across revisions.',
    improve: 'Load revision-specific switch maps, channel constraints and package records. Keep revisions without those records in comparison mode.',
    acceptance: 'Reject an invalid bank selection even when its total fits. Check the four independent Quad Base groups separately from NXT capacity.'
  },
  'ptnrgrid-foundry': {
    sites: null,
    supports: 'The model follows two registered metal passes, exposed sites, connector mapping and a synthetic impedance check.',
    missing: 'The 177.8 mm square carrier needs a verified mount. The standard 150 mm square write area, Pt–Ag co-sputtering and selective dealloying require separate checks.',
    improve: 'Check chuck fit, patterned extent and overlay independently. Label reduced coupons and require external alloy and dealloy records for the full stack.',
    acceptance: 'Reject a full-panel claim based on a smaller coupon. Distinguish a dry open, a blocked vent and a covered contact on the same map.'
  },
  'mesh-electronics-foundry': {
    sites: null,
    supports: 'Four reconstructed masks define a mesh with 16 or 32 populated positions, connector alignment and a dry continuity graph.',
    missing: 'Original mask artwork is incomplete. The register lacks a verified model for released-mesh distortion, contact seating and joining yield.',
    improve: 'Retain mask registration through release. Carry a deformed pad map to the connector and record pin resistance separately from wet impedance.',
    acceptance: 'Offset one pin and cover one site. Resolve the two failures independently and exclude unpopulated positions from the open count.'
  },
  'rolled-microchannels-foundry': {
    sites: null,
    supports: 'The lab distinguishes an open strip, unwired rolls and the 59-lumen article with eight wires. The wired 84-lumen case is hypothetical.',
    missing: 'The original masks and as-built lumen map are unavailable. The teaching model lacks measured cap-seal integrity and winding deformation.',
    improve: 'Record cap status, winding geometry and lumen-to-wire identity per specimen. Add independent leak, blockage and continuity witnesses.',
    acceptance: 'Stop the open strip before capping. Skip wiring on unwired rolls. A blocked lumen must not create a wire break or an extra channel.'
  },
  'retinal-photovoltaic-foundry': {
    sites: null,
    supports: 'The public eight-mask research pixel shows trench isolation, local return geometry, release and an ideal photoelectric comparison.',
    missing: 'SOI supply, oxidation, doping, LPCVD polysilicon, XeF₂ reopening and spray resist require external records. PRIMA fabrication is undisclosed.',
    improve: 'Track trench fill and reopening by mask, verify the released gap and connect a calibrated light-input model to each isolated pixel.',
    acceptance: 'Compare light and dark fixtures, a bridged trench and an open return. Keep the research process separate from the PRIMA comparison.'
  },
  'neurogrid-oect-foundry': {
    sites: null,
    supports: 'The passive 256-site grid and the single OECT witness have distinct layer stacks, terminals and electrical fixtures.',
    missing: 'Exact masks and package maps are unavailable. A passive impedance fixture cannot characterize transistor transfer or gate leakage.',
    improve: 'Carry branch-specific terminal maps to the bench. Add measured passive spectra and separate gate, drain and leakage records for the OECT.',
    acceptance: 'Reject a transistor measurement on a passive site. Distinguish a blocked contact, a broken drain lead and gate leakage.'
  },
  'utah-slant-compare': {
    sites: 100,
    supports: 'The section view compares uniform and graded lengths, neighbor isolation and a symbolic graph with 96 outputs and four parked corners.',
    missing: 'The slant envelope lacks a site-resolved measured height map. Saw geometry, glass filling and root isolation are schematic.',
    improve: 'Import tip heights with a shared datum. Carry both cut faces and the glass boundary into a separately testable continuity graph.',
    acceptance: 'Evaluate all 180 neighbor boundaries. Separate a residual web from a rear-plane breach and introduce a short only with an explicit conductive path.'
  },
  'graphene-stack-compare': {
    sites: null,
    supports: 'The CLEAR transfer stack and the Delft direct-growth stack use separate one-path coupons, substrates and electrical checks.',
    missing: 'Donor film transfer, Mo-compatible growth and wavelength-calibrated transmission lack verified local models. Layer count cannot predict optical loss.',
    improve: 'Track film provenance, defects and substrate state. Attach wavelength-specific transmission and sheet-resistance measurements to each coupon.',
    acceptance: 'Release the CLEAR film and retain Delft fused silica. Detect a broken conductor independently of the optical transmission result.'
  }
};

export const crossChecks = [
  {
    label: '08 · Foundry tool fit',
    supports: 'The bench compares 199 equipment records across 75 operation types, including size, resolution and process constraints.',
    missing: 'A matching register ID alone gives no installed chuck, material compatibility, calibration domain or proven process result.',
    improve: 'Check the actual carrier and patterned region separately. Record a mismatch as blocked and a missing specification as unknown.'
  },
  {
    label: '14 · Process handoff',
    supports: 'The bench tests 18 example records across five profiles for identity, units, coverage, placement and other transfer conditions.',
    missing: 'The examples cover selected transfers. A downstream tool still needs a specimen-specific output with evidence for its own input requirements.',
    improve: 'Carry the specimen ID, revision, units, measured region and evidence through every transfer. Reject renamed operations and incompatible units.'
  }
];
