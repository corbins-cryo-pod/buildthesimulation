// Source-backed documentary deltas for equipment outside the original
// electronics/optics bench cohort. These records specify hardware for the
// stated configuration; they never allocate or enable a room socket.
const row=(status,source,note)=>Object.freeze({status,source,note});
const bnc=(source,note)=>row('verified-bnc',source,note);
const other=(source,note)=>row('verified-other',source,note);

export const BNC_EXTENDED_AUDIT=Object.freeze({
  '01-03': other('https://psref.lenovo.com/Product/ThinkStation_P7?tab=spec',
    'ThinkStation P7 chassis uses USB, RJ45 and audio for its relevant exposed I/O; the selected NVIDIA RTX 6000 Ada outputs DisplayPort, not coax. An optional add-in measurement card is a separate variant.'),
  '03-12': other('https://harrickplasma.com/wp-content/uploads/2025/06/PDC-32G-2-UserManual-2025-v3.pdf#page=12',
    'On the basic Harrick PDC-32G-2, the prominent round rear connection is the vacuum outlet. Rear electrical inlets are the AC instrument supply and pump power; the optional PDC-VCG-2 is a separate instrument. The front RF power control does not imply an external RF jack.'),
  '05-03': bnc('https://www.nanophys.kth.se/nanolab/afm/icon/bruker-help/Content/NanoScopeV%20Controller%20Guide/Operation/AuxiliarySignalPaths.htm',
    'The modeled Dimension Icon includes a legacy NanoScope V controller. Its manufacturer help names BNC General I/O outputs and analog signal inputs on the controller. This does not mean the microscope head or a current-generation NanoScope 6 has the same panel. Documentary only.'),
  '05-07': bnc('https://www.scu.edu/media/school-of-engineering/photos/cns/Cascade-11861-6-Manual.pdf#page=27',
    'The 11000B-AP includes the MicroChamber, whose rear hardware safety interlock is BNC. This is documentary only, never a notebook patch jack. The type of chuck-bias or measurement connector varies by configuration and is not inferred from a different thermal model.'),
  '05-08': other('https://www.kruss-scientific.com/en/products-services/products/dsa100b/specifications',
    'The exact DSA100B Basic with CF04 uses USB 3.0 for camera data. A legacy DSA100 guide shows BNC video only for the older CF3200/CF3201 cameras; it does not apply to the selected CF04.'),
  '05-10': other('https://www.dartmouth.edu/emlab/docs/horiba_scientific_labram_hr_evolution_raman_spectrometer_manual.pdf#page=33',
    'The base HORIBA LabRAM HR Evolution diagram, without options, identifies instrument-to-host USB and a separate main supply. It does not establish a BNC jack on this 532 nm schematic. Third-party detector and timing options remain separate.'),
  '06-08': other('https://www.fluigent.com/research/instruments/pressure-flow-controllers/lineup-series/',
    'Flow EZ is the pressure module. External instrument TTL belongs to separately configured LINK / LINK COM electronics, not to the exposed pressure or flow-sensor connections of the modeled Flow EZ module.'),
  '06-12': other('https://www.cellscale.com/downloads2/MicroTester%20User%20ManualG2.pdf#page=63',
    'The MicroTester G2 OEM wiring guide distinguishes computer USB, separate stage/controller cabling and load-cell/sensor interfaces. Those documented paths are not held out as BNC measurement jacks.'),
  '08-09': other('https://www.artisantg.com/info/Pfeiffer_Vacuum_Balzers_HLT_160_Manual_2021322125736.pdf#page=31',
    'Balzers HLT 160 Appendix A identifies the native RS-232-C computer link as a 25-pin D-sub. The instrument also has a separate recorder function whose connector is not assumed. The vacuum leak test flange is not a coax jack.'),
  '12-02': other('https://www.nisoftware.net/NikonSaleApplication/Help/Docs-D/eng_d/reference.devices.html',
    'The modeled Nikon Eclipse Ti2-E is the stand. Nikon describes trigger expansion through the Ti2 controller I/O connections and extension or breakout hardware; a BNC on an adapter is not a stand port.'),
  '14-03': other('https://www.manualslib.com/manual/2216230/Ta-Dhr-Series.html?page=14',
    'The first-generation TA Discovery HR-2 is not an HR20. TA labels the rear event hookup as a 4-pin event cable, distinct from the D-type signal link to its controller. Do not snap to the round EVENT fitting as BNC.'),
  '14-05': bnc('https://www.manualslib.com/manual/1640842/Optics11-Piuma-Nanoindenter.html?page=9',
    'The Optics11 Piuma manual identifies a BNC link between the OP1550 interferometer front Output and the separate controller rear Input. The optical Sensor port is not BNC. Other DDS/piezo links vary by generation; no Palace endpoint is registered.'),
  '14-09': other('https://www.flir.com/products/e95/',
    'The selected FLIR E95 handheld camera uses USB Type-C for the documented computer/video path, with a separate HDMI adapter; there is no basis here for treating that path as a native BNC video jack.'),
  '15-04': other('https://noldus.com/shared/resources/book/mynoldus-knowledge-base/chapter/ethovision-xt/page/connecting-an-optogenetics-laser-to-be-controlled-by-ethovision-xt',
    'EthoVision XT is software. Noldus documents the separate I/O box’s RJ45 end and a cable or opto-isolator to the other instrument’s BNC trigger. The software station does not get a fictitious BNC jack.'),
  '15-07': bnc('https://www.cpu.edu.cn/_upload/article/files/bc/19/7c0b27b4411a8b5d606ee7896715/868c7659-7890-41aa-9f0b-69ffc7c9b01e.pdf#page=48',
    'FUJIFILM VisualSonics 51224-03 Rev. 1.4 documents the rear Trig In and Trig Out BNC hookups on the exact Vevo 3100 LAZR-X legacy console. The adjacent multipin Physio Data point is separate. The Palace mesh explicitly omits this rear panel, so no endpoint is enabled.'),
  '15-08': bnc('https://iconeus.com/products/software-suite/',
    'Iconeus explicitly documents multiple BNC synchronization ports on every Iconeus One, for aligning acquisitions to events and other data streams. The closed lower-cart reconstruction has no registered panel; count and individual direction are not asserted.'),
});
