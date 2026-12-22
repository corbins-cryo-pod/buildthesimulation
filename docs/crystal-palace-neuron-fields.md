# Crystal Palace · Neural Stimulation and Selectivity Laboratory

Open **Simulations → Neural Stimulation and Selectivity Laboratory**, **Simulation Laboratory → Neural stimulation and selectivity**, the Anatomy atlas link or a participating device's model section. The route is `/simulations/crystal-palace/fields/`. The default experiment pairs human cortical specimen 571654895 with a Neuropixels 1.0 shank. All device drives are hypothetical. Using a recording contact as a current source here makes no claim about support for stimulation on the physical device.

## Try a spatial comparison

1. Pick a branch or the soma. Choose a contact by name or click its face. The reference electrode is also the return in stimulation mode. **Distant** places that electrode at infinity.
2. Drag the probe to move it in the camera plane. Release to solve. Drag the background to orbit, right-drag to pan and pinch or scroll to zoom. Hold Shift while dragging on a large substrate to orbit. Use the position controls for exact offsets.
3. **Contact** frames the chosen pair. **Align to target** translates the contact to the target's X and Y coordinates and restores a nominal Z offset. **Neuron** and **Assembly** change only the camera.
4. Under **Display**, compare extracellular potential, field magnitude and membrane polarization. Move the trace cursor across the two phases. **Peak** returns to the sample with the largest absolute primary reading, retaining its sign.
5. Set **Neighbor at +X** to 100 µm. Compare the primary trace with an identical translated cell at the corresponding compartment. These are independent trials. They have no synapses or electrical coupling to each other. The electrode and coordinate system stay fixed.
6. Switch to **Recording** with the same geometry. Compare a local reference with a distant reference. Export the traces or copy the address to reproduce the experiment. Peak selection uses frame −1. The URL omits camera position.
7. **Project in lab** transfers the configuration to a common cropped volume. In **Holograms → Field controls**, shift the device in 10 µm steps, change modes or change the display. The control station shows the primary reading. Grips move and magnify the entire window without changing the physical distances. **Neural stimulation and selectivity** above the room returns the selected settings to the desk.

## Compare passive and active responses

Select **Selectivity** with any fitted human cortical neuron. The same target, contact pair, probe pose, conductivity, aim, slice and nominal pulse width carry over. The passive neighbor is a translated copy on +X. Active trials can place one, two or four neighbors at a chosen radius and angle and can use a different reconstruction. Choose **Load example** to inspect the saved five-pattern comparison, or open [the active example](/simulations/crystal-palace/fields/?mode=selectivity). The old `/simulations/crystal-palace/selectivity/` URL transfers its query and fragment to the unified page.

- **Stimulation** uses the selected return with a negative first phase. **Selectivity** also offers split, steered, switching and slow-recharge designs and reversed polarity. Use the selected return and negative lead sign for a matched comparison. Passive drive is limited to 20 µA and active drive to 0.01–100 µA. A value outside the other mode's range stays saved when switching modes. Editing the displayed drive changes the nominal value.
- **Test pulse** computes a zero-current control and an active trial. **Compare all 5**, **Find window**, **Shift ±5 µm** and **Check both time steps** vary the stated parameter. Inspect a row and its phases to see the actual currents, field and traces. The controls retain the nominal setup. Export the results as JSON before changing the experiment.
- Switching away stops a running study and retains completed rows. Changing the physical setup or pulse clears those results. Camera, layer, slice and recording-only changes preserve the active record. The address saves the setup. Reloading it does not restore live results.
- Active trials use fitted channels and a synthetic proximal axon. A somatic action potential alone does not establish propagation. The retinal, auditory and peripheral nerve examples support passive stimulation and recording only.

## Geometry

Device solids and contacts come from the existing [dimensioned catalog](../src/lib/devices/catalog.js) and [mesh builder](../src/lib/devices/geometry.js). Supported geometries are Neuropixels 1.0, Neuropixels Ultra, NeuroGrid, BISC, TIME-4H, FINE and the UCSD graphene grid. Some represent only the published recording window. Site IDs identify reconstructed physical pads. No electrical channel mapping is assumed. A single matrix converts mm to µm, places a fixed anchor and rotates the device rigidly. The renderer retains the catalog's 0.01 µm display lift. Solver coordinates remain on the nominal faces.

Cortical cells use all sixteen existing human reconstructions with the 10 µm discretization and fitted axial conductances, including zero-area junctions and short synthetic axon stubs. Morphology paths and diameters determine the visible branches. A line through each path preserves subpixel visibility. The retina case comes from the seeded parasol generator, the auditory case uses the 65-compartment Rattay chain, and the peripheral axon repeats the Atlas nodal constriction in a synthetic straight cable. These are independent examples for each tissue. Opening a tissue from the Anatomy atlas selects a compatible cell without treating the illustrations as registered reconstructions. See the linked provenance and licenses in the viewer.

The intersection test checks piecewise centerlines against substrate boxes expanded by the larger endpoint radius. It is deliberately conservative at tapered tips and rounded cuff corners. A warning leaves the math available for inspection. The simulation does not model deformation, insertion, intercellular collisions or displaced tissue.

## Passive electrical model

For a contact sample and a compartment separated by displacement **r** in µm, the transfer coefficient in µV/nA (equivalently mV/µA) is

$$G(\mathbf r)=\frac{1000}{4\pi\sigma\sqrt{|\mathbf r|^2+a^2+b^2}}.$$

Here σ is in S/m, a is the compartment radius and b is half the equivalent disk radius of one sampling tile. We use equal weights at 8 × 8 midpoint samples on square pads and 64 equal-area sunflower samples on disks, with 256 samples on the 500 µm FINE disks. The difference of the two contact averages gives the transfer vector H. A distant reference contributes zero. The extracellular field is the analytic negative gradient of the corresponding potential. In these units 1 µV/µm equals 1 V/m. A point field readout uses zero receiver radius. It can differ from a finite receiver average.

The [backward Euler tree solver](../src/lib/cortex/passive-cable.js) computes membrane changes from rest. Axial currents depend on differences of intracellular potential, the sum of membrane and extracellular potential. Specific capacitance is 1 µF/cm² and membrane resistance is 10 kΩ cm². Insulated compartments scale both capacitance and leak conductance by 0.01. The procedural retinal and peripheral segments use 100 Ω cm axial resistivity. The auditory chain retains its own axial conductances. These passive parameters are assumptions for comparison. No active channels are advanced.

- **Stimulation** sets extracellular potential to H times the applied current. Each phase has the selected width with no interphase gap. The first phase is negative. The trace shows ΔVm at a fixed compartment.
- **Recording** drives an inward membrane current with shape u exp(1 − u) for u ≥ 0, where u measures time since onset in units of 0.2 ms. The outward current vector sums capacitive and leak currents and subtracts the inward drive once. Its sum over the sealed tree vanishes to roundoff. The contact trace is its dot product with H.
- **Sampling** uses 300 steps of 0.01 ms after an initial zero sample. Drive starts at 0.2 ms. Each subsequent sample represents the preceding interval. The map shows the primary trial alone. Arrow lengths are normalized, including weak fields. Colors use nonlinear compression and rescale per frame. Compare absolute values in the readouts or exported columns.
- **CSV** gives time, drive, primary membrane change, extracellular target potential or recording, optional independent neighbor response, and the three field components and magnitude. Field values refer to the target center in stimulation and pad center in recording. Remaining columns describe placement and configuration.

This is a homogeneous, isotropic, unbounded, quasistatic approximation. Softening, finite sampling and compartment-center sources can dominate near contacts, especially on long internodes. The model excludes device shielding, impedance, anisotropy, noise, tissue boundaries and nonlinear responses. A large passive voltage can lie outside the regime where linearization is meaningful. These examples provide no prediction of spike initiation, clinical selectivity or safe operating parameters.

Background reading includes [Lindén et al. on extracellular forward modeling](https://doi.org/10.3389/fninf.2013.00041) and [Joucla and Yvert on stimulation modeling](https://pubmed.ncbi.nlm.nih.gov/22036892/). The smoothing, synthetic input, placement and display choices here are specific to this experiment.

Run `node --test tests/palace-neuron-fields.mjs tests/palace-unified-lab.mjs tests/palace-selectivity-*.mjs` to check units, the electric field gradient, transforms for every pad, passive cable conservation, charge balance, reciprocity, voltage scaling, saved settings and room projection. These tests check implementation consistency. They do not establish experimental validation.
