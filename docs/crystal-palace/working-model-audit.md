# Crystal Palace bench model audit

December 9, 2026. The audit covered all 199 equipment IDs in the shared lab. Chromium loaded each pinned exhibit and measured the geometry the room adapter used for its initial placement.

**97 exhibits include a detachable teaching fixture.** Across the register, the previous room adapter also drew 72 instruments at less than 95% of their authored linear size. These problems overlap on 59 benches. A gauge, poster or separate exercise table can be present even when it has no effect on scale.

## The two pictured benches

| ID | Equipment | Source of extra geometry | Previous size relative to native metres |
|---|---|---|---:|
| 04-02 | Oxford PlasmaLab 100 ICP reactive ion etcher | Freestanding height gauge with four teaching-table legs | 64.7% |
| 04-04 | Intlvac Nanoquest ion milling system | Optical-geometry witness on its own teaching bench | 60.7% |

The etcher’s recessed monitor, support and keyboard tray belong to the instrument. The ion mill’s right-hand console and keyboard also belong to the instrument. Both exhibits loaded a second GLB for the table. Fitting the combined assembly into a box allocated to the instrument reduced its height, width and depth together. A model 1 m tall at native scale would appear 0.647 m or 0.607 m tall under the respective old transforms.

## Placement and display choices

- Keep the equipment, including its own display and operator peripherals, at its authored metric scale. Align the machine to its room station using a stable resting pose. An exercise table, an optional chiller or an animated door should never set the machine’s scale.
- The detached fixture can be shown on request when a user wants the corresponding exercise. Default detail should show the machine. A single controls panel can select exercises and show simulation status. Where a physical instrument already has a live display, keep its existing screen surface and instrument-specific content.
- An approved external workstation can also carry a device readout at a separately placed bench. This would require a documented monitor assignment and clearance check. For example, the Heidelberg MLA 150 includes an authored electronics workstation and chiller, and the ficonTEC FL-300 includes a dual-monitor stand. Both assemblies already agree with the room envelope to within about 1 mm on each axis.
- Stream the resting simulation geometry for nearby benches. This separates visual detail from the cost of executing each exhibit’s timers, DOM and event handlers. A selected instrument can bind its original controls to the displayed model. Distant simplified geometry can share the same position and physical scale.

## Measurement

The old implementation used the smallest of the three ratios between the room station’s local dimensions and the full exhibit’s bounding-box dimensions. The calculation below reproduces that uniform scale using the mounted exhibit’s world matrices, registered model meshes and the station’s local box in `machines-grab.glb`. A value of 100% is one world metre per authored metre. The percentages measure geometry, independent of camera perspective. The 95% reporting threshold flags visible size changes across the whole register. Smaller deviations are included for every station with a detached fixture.

The metric cross-check compared fixture-filtered resting dimensions with the station envelopes. On 192 exhibits at least one axis agreed within 3.5%. The seven remaining exhibits had these independently identifiable authored dimensions in their machine geometry.

| ID | Checked part | Dimension in metres |
|---|---|---|
| 04-05 | Chassis | 0.540 wide |
| 07-15 | Base | 0.203 × 0.229 × 0.210 |
| 11-03 | Housing | 0.135 × 0.021 × 0.058 |
| 11-05 | Meter | 0.183 × 0.109 |
| 11-07 | Legacy chassis | 0.060 wide |
| 15-12 | Rack face | 0.4826 wide |
| 15-13 | Enclosure | 0.280 × 0.095 × 0.1983 |

The audit checks assets and runtime geometry. Manufacturer dimensional tolerances, collisions between neighboring stations and headset frame times require separate measurements.

## All benches with detached teaching geometry

| ID | Room label | Previous linear scale |
|---|---|---:|
| 03-05 | Atomic layer deposition | 48.2% |
| 03-06 | Plasma-enhanced ALD | 75.2% |
| 03-07 | PECVD | 100.0% |
| 03-08 | Parylene coating | 51.0% |
| 03-09 | Polymer cure / anneal furnace | 48.9% |
| 03-10 | High-temperature box furnace | 52.9% |
| 03-11 | Rapid thermal processing | 110.8% |
| 03-12 | Plasma surface treatment | 54.9% |
| 04-01 | Reactive ion etcher | 44.9% |
| 04-02 | ICP reactive ion etcher | 64.7% |
| 04-03 | Deep silicon etcher | 68.3% |
| 04-04 | Ion milling | 60.7% |
| 04-05 | Plasma asher | 43.7% |
| 04-06 | Wet processing | 69.8% |
| 04-07 | Wafer dicing | 86.4% |
| 04-08 | Wafer grinding | 42.1% |
| 04-09 | Chemical mechanical polishing | 64.7% |
| 04-10 | Picosecond micromachining (candidate) | 100.0% |
| 04-11 | Micro milling | 62.9% |
| 04-12 | Wafer bonding | 76.2% |
| 06-01 | Two-photon polymerization | 97.9% |
| 06-02 | Extrusion bioprinter | 38.9% |
| 06-03 | Light-based bioprinter | 34.2% |
| 06-04 | High-resolution resin printer | 33.8% |
| 06-05 | Aligned fiber electrospinner | 46.7% |
| 06-06 | Wire electrospinning | 61.4% |
| 06-07 | Pressure/flow controller | 27.5% |
| 06-08 | Modular pressure controller | 18.2% |
| 06-09 | Syringe pump | 45.4% |
| 06-10 | Soft-lithography casting station | 100.0% |
| 06-11 | Convection curing oven | 43.7% |
| 06-12 | Microindentation | 68.8% |
| 07-01 | Biosafety cabinet | 99.9% |
| 07-02 | CO2 / tri-gas incubator | 66.2% |
| 07-03 | Routine inverted microscope | 79.9% |
| 07-04 | Time-lapse live cell imager | 100.0% |
| 07-05 | Live cell imager | 100.0% |
| 07-06 | Refrigerated centrifuge | 62.2% |
| 07-07 | Cell counter | 53.3% |
| 07-08 | Tissue dissociator | 100.0% |
| 07-09 | Electroporation | 100.0% |
| 07-10 | Flow cytometer / sorter | 100.0% |
| 07-11 | Plate reader | 49.2% |
| 07-12 | PCR instrument | 100.0% |
| 07-13 | Cryogenic cell storage | 100.0% |
| 07-14 | Ultra-low freezer | 61.6% |
| 07-15 | Perfusion bioreactor | 100.0% |
| 08-07 | Plasma activation | 72.7% |
| 08-08 | Hermetic package welding | 88.6% |
| 08-10 | Dispensing / encapsulation | 55.9% |
| 08-12 | Rework and soldering | 101.8% |
| 10-06 | Micropipette puller | 98.4% |
| 10-08 | Microelectrode beveler | 63.3% |
| 10-14 | Peripheral nerve recording bath | 94.4% |
| 10-15 | Isolated pulse stimulator | 100.0% |
| 10-16 | Vibrating tissue slicer | 100.0% |
| 11-01 | Optical LED driver | 98.3% |
| 11-02 | Laser diode module | 100.0% |
| 11-03 | Optogenetics pulse generator | 71.1% |
| 11-04 | Fiber photometry console | 100.0% |
| 11-05 | Fiber power meter | 36.8% |
| 11-07 | Fiber LED excitation | 66.8% |
| 11-08 | High-speed fluorescence camera | 34.6% |
| 11-09 | Holographic stimulation optics | 100.0% |
| 11-10 | MicroLED optoelectrode station | 100.0% |
| 12-11 | Laser microdissection | 76.3% |
| 13-01 | Field-emission SEM | 49.3% |
| 13-02 | FIB-SEM | 89.7% |
| 13-03 | Plasma FIB-SEM | 100.0% |
| 13-04 | Serial block-face SEM | 100.0% |
| 13-05 | TEM | 100.0% |
| 13-06 | Cryo-TEM | 100.0% |
| 13-07 | Ultramicrotome | 100.0% |
| 13-08 | High-pressure freezer | 100.0% |
| 13-09 | Freeze substitution unit | 100.0% |
| 13-10 | High vacuum coater | 44.8% |
| 13-11 | Critical-point dryer | 100.0% |
| 13-12 | Glow discharge cleaner | 100.0% |
| 13-13 | Cryostat | 100.0% |
| 13-14 | Rotary microtome | 55.0% |
| 13-15 | Micro-CT | 100.0% |
| 15-02 | Surgical stereo microscope | 86.3% |
| 15-05 | Preclinical MRI | 69.3% |
| 15-06 | Micro-CT scanner | 59.8% |
| 15-07 | High-frequency ultrasound | 98.4% |
| 15-08 | Functional ultrasound | 42.4% |
| 15-09 | Optical bioluminescence imager | 100.0% |
| 15-12 | Auditory electrophysiology | 90.1% |
| 15-13 | Cochlear implant research interface | 100.0% |
| 15-14 | Retinal prosthesis bench | 100.0% |
| 16-05 | Autoclave | 50.5% |
| 16-06 | Precision balance | 66.9% |
| 16-07 | Water bath | 44.1% |
| 16-08 | Liquid handling | 36.1% |
| 16-09 | Hotplate / stirrer | 40.0% |
| 16-10 | Ultrasonic cleaner | 37.8% |
| 16-14 | Vacuum/gas service props | 67.2% |

## Additional benches previously drawn below 95% of native size

These 13 stations had no identified auxiliary teaching exhibit of the same kind. Their native assembly and allocated room envelope differ enough that the old fit also shrank the equipment. A scale discrepancy alone does not establish which peripheral caused the difference.

| ID | Room label | Previous linear scale |
|---|---|---:|
| 05-04 | Spectroscopic ellipsometer | 81.6% |
| 09-05 | Analog aesthetic oscilloscope | 83.4% |
| 09-06 | Waveform generator | 76.6% |
| 10-01 | Whole-cell patch amplifier | 93.3% |
| 10-02 | Digitizer | 93.9% |
| 10-03 | Single-channel amplifier | 75.1% |
| 10-04 | Patch clamp alternate | 91.3% |
| 10-09 | Multichannel stim/record | 66.5% |
| 10-11 | High-density CMOS MEA | 92.1% |
| 10-13 | High-density silicon probe | 86.5% |
| 14-11 | Accelerated soak bench | 86.6% |
| 16-03 | Precision laboratory bench | 89.4% |
| 16-04 | Ultrapure water system | 94.2% |
