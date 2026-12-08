# Bench equipment control coverage

The shared room can open the revised 3D model and operator controls at each of its 199 stations. In **Operate controls**, select a cabinet to open its working model. You can also use **Location → Instrument register**. In VR the register is under **Laboratory Menu → Locations**. A mouse ray or either tracked controller runs the exhibit’s own surface selection. The label identifies the selected part and operation. Click or pull the trigger to act. Hold and release a momentary control for its original press duration.

Each active model includes the exhibit's moving assemblies, displays, teaching fixtures and interlocks. Documentary exhibits retain their individual scopes. For example, a sealed cabinet can have a separately operated inspection fixture. The operator panel beside the station exposes the exhibit’s buttons and selectors. Closing it, opening another station or walking away releases the live model. A new session starts from the exhibit’s default state.

Twelve instruments also have 18 directly draggable room controls. **Location → Working controls** leads to these handles. Drag or use the side grip for partial travel. In **Patch BNC cables**, the 115 registered jacks across 16 instruments accept cable plugs. The table identifies these quick controls, jacks and the source exhibit for each working model.

After building the site, run `python scripts/test-room-instrument-controls.py` to render every published model and exercise its sampled controls from both controller rays. The check counts distinct hover labels. Multiple surfaces can operate the same mechanism.

| Equipment | Instrument | Quick room controls | Patchable jacks | Working model source |
| --- | --- | --- | ---: | --- |
| 01-01 | CAD/mask workstation | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/01-01/revised/) |
| 01-02 | Multiphysics workstation | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/01-02/revised/) |
| 01-03 | GPU visualization node | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/01-03/revised/) |
| 01-04 | Connectomics console | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/01-04/revised/) |
| 01-05 | Neural data analysis console | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/01-05/revised/) |
| 01-06 | Data infrastructure | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/01-06/revised/) |
| 01-07 | Engineering drafting table | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/01-07/revised/) |
| 02-01 | Contact mask aligner | Mask holder, Transport drawer | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/02-01/revised/) |
| 02-02 | Manual mask aligner | Mask holder, Contact lever, Separation lever, Transport drawer | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/02-02/revised/) |
| 02-03 | Maskless laser writer | Loading window | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/02-03/revised/) |
| 02-04 | Photomask pattern generator | Inspection window | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/02-04/revised/) |
| 02-05 | Electron-beam lithography | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/02-05/revised/) |
| 02-06 | Optical projection stepper | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/02-06/revised/) |
| 02-07 | Spin coater | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/02-07/revised/) |
| 02-08 | Coat/bake system | Spin module lid, Bake module lid | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/02-08/revised/) |
| 02-09 | Vapor prime oven | Chamber door | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/02-09/revised/) |
| 02-10 | Automated resist developer | Loading door | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/02-10/revised/) |
| 02-11 | Automated coater | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/02-11/revised/) |
| 02-12 | Inspection microscope | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/02-12/revised/) |
| 03-01 | Electron-beam evaporation | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/03-01/revised/) |
| 03-02 | Thermal evaporation | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/03-02/revised/) |
| 03-03 | Magnetron sputtering | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/03-03/revised/) |
| 03-04 | Sputter system | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/03-04/revised/) |
| 03-05 | Atomic layer deposition | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/03-05/revised/) |
| 03-06 | Plasma-enhanced ALD | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/03-06/revised/) |
| 03-07 | PECVD | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/03-07/revised/) |
| 03-08 | Parylene coating | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/03-08/revised/) |
| 03-09 | Polymer cure / anneal furnace | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/03-09/revised/) |
| 03-10 | High-temperature box furnace | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/03-10/revised/) |
| 03-11 | Rapid thermal processing | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/03-11/revised/) |
| 03-12 | Plasma surface treatment | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/03-12/revised/) |
| 04-01 | Reactive ion etcher | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/04-01/revised/) |
| 04-02 | ICP reactive ion etcher | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/04-02/revised/) |
| 04-03 | Deep silicon etcher | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/04-03/revised/) |
| 04-04 | Ion milling | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/04-04/revised/) |
| 04-05 | Plasma asher | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/04-05/revised/) |
| 04-06 | Wet processing | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/04-06/revised/) |
| 04-07 | Wafer dicing | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/04-07/revised/) |
| 04-08 | Wafer grinding | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/04-08/revised/) |
| 04-09 | Chemical mechanical polishing | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/04-09/revised/) |
| 04-10 | Picosecond micromachining (candidate) | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/04-10/revised/) |
| 04-11 | Micro milling | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/04-11/revised/) |
| 04-12 | Wafer bonding | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/04-12/revised/) |
| 05-01 | Stylus profilometer | Instrument hood, Stylus tower | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/05-01/revised/) |
| 05-02 | Optical profilometer | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/05-02/revised/) |
| 05-03 | Atomic force microscope | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/05-03/revised/) |
| 05-04 | Spectroscopic ellipsometer | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/05-04/revised/) |
| 05-05 | Reflectometer | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/05-05/revised/) |
| 05-06 | Four-point probe | Probe shield | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/05-06/revised/) |
| 05-07 | Probe station | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/05-07/revised/) |
| 05-08 | Contact angle goniometer | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/05-08/revised/) |
| 05-09 | X-ray photoelectron spectrometer | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/05-09/revised/) |
| 05-10 | Raman microscope | Sample cover | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/05-10/revised/) |
| 05-11 | FTIR spectrometer | Sample lid | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/05-11/revised/) |
| 05-12 | X-ray diffractometer | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/05-12/revised/) |
| 06-01 | Two-photon polymerization | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/06-01/revised/) |
| 06-02 | Extrusion bioprinter | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/06-02/revised/) |
| 06-03 | Light-based bioprinter | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/06-03/revised/) |
| 06-04 | High-resolution resin printer | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/06-04/revised/) |
| 06-05 | Aligned fiber electrospinner | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/06-05/revised/) |
| 06-06 | Wire electrospinning | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/06-06/revised/) |
| 06-07 | Pressure/flow controller | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/06-07/revised/) |
| 06-08 | Modular pressure controller | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/06-08/revised/) |
| 06-09 | Syringe pump | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/06-09/revised/) |
| 06-10 | Soft-lithography casting station | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/06-10/revised/) |
| 06-11 | Convection curing oven | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/06-11/revised/) |
| 06-12 | Microindentation | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/06-12/revised/) |
| 07-01 | Biosafety cabinet | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-01/revised/) |
| 07-02 | CO2 / tri-gas incubator | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-02/revised/) |
| 07-03 | Routine inverted microscope | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-03/revised/) |
| 07-04 | Time-lapse live cell imager | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-04/revised/) |
| 07-05 | Live cell imager | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-05/revised/) |
| 07-06 | Refrigerated centrifuge | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-06/revised/) |
| 07-07 | Cell counter | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-07/revised/) |
| 07-08 | Tissue dissociator | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-08/revised/) |
| 07-09 | Electroporation | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-09/revised/) |
| 07-10 | Flow cytometer / sorter | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-10/revised/) |
| 07-11 | Plate reader | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-11/revised/) |
| 07-12 | PCR instrument | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-12/revised/) |
| 07-13 | Cryogenic cell storage | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-13/revised/) |
| 07-14 | Ultra-low freezer | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-14/revised/) |
| 07-15 | Perfusion bioreactor | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/07-15/revised/) |
| 08-01 | Manual ball bonder | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/08-01/revised/) |
| 08-02 | Manual wedge bonder | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/08-02/revised/) |
| 08-03 | Automatic wire bonder | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/08-03/revised/) |
| 08-04 | Precision flip-chip bonder | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/08-04/revised/) |
| 08-05 | Optoelectronic die bonder | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/08-05/revised/) |
| 08-06 | Bond pull / shear tester | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/08-06/revised/) |
| 08-07 | Plasma activation | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/08-07/revised/) |
| 08-08 | Hermetic package welding | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/08-08/revised/) |
| 08-09 | Helium leak detector | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/08-09/revised/) |
| 08-10 | Dispensing / encapsulation | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/08-10/revised/) |
| 08-11 | PCB prototype fabrication | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/08-11/revised/) |
| 08-12 | Rework and soldering | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/08-12/revised/) |
| 09-01 | Potentiostat / galvanostat | — | 5 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/09-01/revised/) |
| 09-02 | Semiconductor analyzer | Fixture probe | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/09-02/revised/) |
| 09-03 | Source measure unit | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/09-03/revised/) |
| 09-04 | Digital oscilloscope | — | 2 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/09-04/revised/) |
| 09-05 | Analog aesthetic oscilloscope | — | 8 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/09-05/revised/) |
| 09-06 | Waveform generator | — | 7 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/09-06/revised/) |
| 09-07 | Precision LCR meter | — | 5 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/09-07/revised/) |
| 09-08 | RF network analyzer | — | 6 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/09-08/revised/) |
| 09-09 | Precision power supply | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/09-09/revised/) |
| 09-10 | Low-noise preamplifier | — | 5 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/09-10/revised/) |
| 09-11 | Lock-in amplifier | — | 22 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/09-11/revised/) |
| 09-12 | Electrochemical test cell | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/09-12/revised/) |
| 10-01 | Whole-cell patch amplifier | — | 6 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/10-01/revised/) |
| 10-02 | Digitizer | — | 31 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/10-02/revised/) |
| 10-03 | Single-channel amplifier | — | 4 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/10-03/revised/) |
| 10-04 | Patch clamp alternate | — | 4 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/10-04/revised/) |
| 10-05 | Upright slice microscope | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/10-05/revised/) |
| 10-06 | Micropipette puller | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/10-06/revised/) |
| 10-07 | Motorized micromanipulator | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/10-07/revised/) |
| 10-08 | Microelectrode beveler | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/10-08/revised/) |
| 10-09 | Multichannel stim/record | — | 4 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/10-09/revised/) |
| 10-10 | Open acquisition system | — | 1 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/10-10/revised/) |
| 10-11 | High-density CMOS MEA | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/10-11/revised/) |
| 10-12 | Multiwell HD-MEA | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/10-12/revised/) |
| 10-13 | High-density silicon probe | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/10-13/revised/) |
| 10-14 | Peripheral nerve recording bath | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/10-14/revised/) |
| 10-15 | Isolated pulse stimulator | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/10-15/revised/) |
| 10-16 | Vibrating tissue slicer | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/10-16/revised/) |
| 11-01 | Optical LED driver | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/11-01/revised/) |
| 11-02 | Laser diode module | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/11-02/revised/) |
| 11-03 | Optogenetics pulse generator | — | 4 | [Documentary model](https://buildthesimulation.com/simulations/equipment/11-03/revised/) |
| 11-04 | Fiber photometry console | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/11-04/revised/) |
| 11-05 | Fiber power meter | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/11-05/revised/) |
| 11-06 | Optical breadboard and mounts | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/11-06/revised/) |
| 11-07 | Fiber LED excitation | — | 1 | [Documentary model](https://buildthesimulation.com/simulations/equipment/11-07/revised/) |
| 11-08 | High-speed fluorescence camera | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/11-08/revised/) |
| 11-09 | Holographic stimulation optics | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/11-09/revised/) |
| 11-10 | MicroLED optoelectrode station | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/11-10/revised/) |
| 12-01 | Stereo dissecting microscope | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/12-01/revised/) |
| 12-02 | Inverted research microscope | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/12-02/revised/) |
| 12-03 | Laser scanning confocal | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/12-03/revised/) |
| 12-04 | STED super-resolution | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/12-04/revised/) |
| 12-05 | Spinning-disk confocal | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/12-05/revised/) |
| 12-06 | Two-photon microscope | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/12-06/revised/) |
| 12-07 | Light-sheet microscope | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/12-07/revised/) |
| 12-08 | Lattice light-sheet | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/12-08/revised/) |
| 12-09 | Structured illumination | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/12-09/revised/) |
| 12-10 | Automated slide scanner | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/12-10/revised/) |
| 12-11 | Laser microdissection | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/12-11/revised/) |
| 13-01 | Field-emission SEM | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-01/revised/) |
| 13-02 | FIB-SEM | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-02/revised/) |
| 13-03 | Plasma FIB-SEM | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-03/revised/) |
| 13-04 | Serial block-face SEM | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-04/revised/) |
| 13-05 | TEM | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-05/revised/) |
| 13-06 | Cryo-TEM | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-06/revised/) |
| 13-07 | Ultramicrotome | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-07/revised/) |
| 13-08 | High-pressure freezer | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-08/revised/) |
| 13-09 | Freeze substitution unit | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-09/revised/) |
| 13-10 | High vacuum coater | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-10/revised/) |
| 13-11 | Critical-point dryer | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-11/revised/) |
| 13-12 | Glow discharge cleaner | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-12/revised/) |
| 13-13 | Cryostat | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-13/revised/) |
| 13-14 | Rotary microtome | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-14/revised/) |
| 13-15 | Micro-CT | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/13-15/revised/) |
| 14-01 | Universal micro-tester | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/14-01/revised/) |
| 14-02 | Universal test frame | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/14-02/revised/) |
| 14-03 | Rheometer | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/14-03/revised/) |
| 14-04 | Rheometer / tribometer | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/14-04/revised/) |
| 14-05 | Nanoindentation system | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/14-05/revised/) |
| 14-06 | Dynamic mechanical analyzer | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/14-06/revised/) |
| 14-07 | Thermogravimetric analyzer | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/14-07/revised/) |
| 14-08 | Differential scanning calorimeter | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/14-08/revised/) |
| 14-09 | Infrared thermal camera | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/14-09/revised/) |
| 14-10 | Cyclic bend / fatigue fixture | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/14-10/revised/) |
| 14-11 | Accelerated soak bench | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/14-11/revised/) |
| 14-12 | Environmental chamber | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/14-12/revised/) |
| 15-01 | Stereotaxic frame | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-01/revised/) |
| 15-02 | Surgical stereo microscope | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-02/revised/) |
| 15-03 | Gait analysis | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-03/revised/) |
| 15-04 | Behavior tracking | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-04/revised/) |
| 15-05 | Preclinical MRI | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-05/revised/) |
| 15-06 | Micro-CT scanner | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-06/revised/) |
| 15-07 | High-frequency ultrasound | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-07/revised/) |
| 15-08 | Functional ultrasound | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-08/revised/) |
| 15-09 | Optical bioluminescence imager | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-09/revised/) |
| 15-10 | Retinal OCT | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-10/revised/) |
| 15-11 | Retinal electrophysiology | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-11/revised/) |
| 15-12 | Auditory electrophysiology | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-12/revised/) |
| 15-13 | Cochlear implant research interface | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-13/revised/) |
| 15-14 | Retinal prosthesis bench | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/15-14/revised/) |
| 16-01 | Vibration-isolation table | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/16-01/revised/) |
| 16-02 | Shielded enclosure | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/16-02/revised/) |
| 16-03 | Precision laboratory bench | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/16-03/revised/) |
| 16-04 | Ultrapure water system | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/16-04/revised/) |
| 16-05 | Autoclave | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/16-05/revised/) |
| 16-06 | Precision balance | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/16-06/revised/) |
| 16-07 | Water bath | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/16-07/revised/) |
| 16-08 | Liquid handling | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/16-08/revised/) |
| 16-09 | Hotplate / stirrer | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/16-09/revised/) |
| 16-10 | Ultrasonic cleaner | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/16-10/revised/) |
| 16-11 | Cleanroom sample handling | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/16-11/revised/) |
| 16-12 | General lab sample ware | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/16-12/revised/) |
| 16-13 | Cable and connector library | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/16-13/revised/) |
| 16-14 | Vacuum/gas service props | — | 0 | [Documentary model](https://buildthesimulation.com/simulations/equipment/16-14/revised/) |
| 16-15 | Storage, safety & lighting | — | 0 | [Virtual instrument](https://buildthesimulation.com/simulations/equipment/16-15/revised/) |
