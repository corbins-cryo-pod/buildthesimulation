// Bounded second pass for the 12 previously unresolved equipment IDs in
// Palace zones 09–11. Only documentary classifications: these rows never
// create mating sockets or signal paths.
const other = (source, note) => Object.freeze({status:'verified-other',source,note});
const blocker = (source, note) => Object.freeze({source,note});

export const BNC_ELECTRONICS_NEXT_AUDIT = Object.freeze({
  '10-06': other('https://www.sutter.com/hubfs/WEB%20-%20Manuals/P-1000_OpMan.pdf#page=36',
    'The Sutter P-1000 manual rear cabinet view identifies the fused AC power inlet. The puller cabinet is not the electrophysiology headstage that ultimately uses its pipettes; no patch jack is established.'),
  '10-07': other('https://www.sutter.com/hubfs/WEB%20-%20Manuals/MP-285A_RefMan.pdf#page=113',
    'The MP-285 controller computer connection is rear 9-pin D-sub RS-232. The USB option in the same manual applies to MP-285A only, not the modeled MP-285. The manipulator cable is a separate connection.'),
  '10-08': other('https://www.sutter.com/hubfs/WEB%20-%20Manuals/BV-10_OpMan.pdf#page=10',
    'The modeled BV-10-D is the motor base and stereo microscope, not a BV-10-C or BV-10-E. The BVM-CE meter is absent from the D package; the manual’s BNC active lead mates to that separate meter, not the beveler motor base.'),
  '10-16': other('https://www.leicabiosystems.com/sites/default/files/media_product-download/2022-12/Leica_VT1200S_IFU_1v8L_en.pdf#page=43',
    'The Leica VT1200 S left-side diagram identifies separate dedicated foot switch, VibroCheck and control panel sockets. Its instructions identify the VibroCheck cable as USB. No standard BNC signal jack is established by these sockets.'),
  '11-06': other('https://www.thorlabs.com/CatalogPages/Obsolete/2025/SDPM7590.pdf#page=7',
    'The dry mount model names a Thorlabs SDPM7590 frame and B7590A breadboard; the circular grid is tapped M6 mechanical mounting holes. The separately motorized frame is not represented as a measurement or trigger source, and mounted instruments keep their own connector records.'),
  '11-09': other('https://www.coherent.com/content/dam/coherent/site/en/service/monaco/monaco-ir-operators-1297688.pdf#page=87',
    'For the Monaco 1035-80-60 research example, the manufacturer identifies HD-BNC Amphenol 034-1030 on the modulation, sync and gate interfaces. HD-BNC is not the standard BNC plug modeled here. The specified adapter is separate; no laser control or output behavior is enabled.'),
});

export const BNC_ELECTRONICS_NEXT_UNRESOLVED = Object.freeze({
  '09-12': blocker('public/equipment/09-12/build-model.py',
    'Custom three-electrode electrochemical cell and saline bath, not the 09-01 Gamry instrument panel. An exact exposed vessel-to-lead connector or accessory part number is not specified; the upstream instrument’s BNCs cannot be inherited.'),
  '10-05': blocker('https://www.scientifica.uk.com/products/scientifica-linlab-2',
    'SliceScope Pro 1000 includes motion hardware; legacy 1U racks are documented with USB host communication, and earlier configurations with RS-232. The scene’s exact rack variant and any other exposed I/O are unestablished. Do not use the attached amplifier’s connector type for the microscope.'),
  '10-11': blocker('https://www.mxwbio.com/resources/maxone-digital-inputextension-board-instructions',
    'MaxWell identifies separate DigiPins synchronization accessory for MaxOne, not a standard BNC on the native device. The reconstructed face labels do not establish connector geometry. An exact native panel diagram and DigiPins revision are missing.'),
  '10-12': blocker('https://www.mxwbio.com/resources/maxtwo-guide',
    'The MaxTwo guide landing page and logical GPIO API do not expose the physical panel in the sources available to this audit. Six-well plate compatibility does not identify the rear connector or accessory variant.'),
  '10-14': blocker('public/equipment/10-14/model.py',
    'Custom organ-bath rig with recording and stimulation cuffs; not a named OEM station. The original dry geometry shows its specimen and cuff path but does not certify an exposed BNC, feedthrough, or headstage connector.'),
  '11-10': blocker('public/equipment/11-10/model.py',
    'Custom microLED array test fixture with no selected connector or controller build revision. Neither the optical coupling shown in the fixture nor an external generator establishes a native BNC.'),
});
