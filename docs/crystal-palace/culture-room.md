# Zone 07 • Neural culture and instrument routes

Choose **Neural culture** in the Simulation Laboratory, press **A + X** together on tracked controllers, or open [/simulations/crystal-palace/?route=culture](/simulations/crystal-palace/?route=culture). The route starts at the cryogenic storage unit. Select the blue lid and take the vial marked N. A lit seat shows where the item can land. You can carry objects between stops without opening an operator panel.

## Navigation

| Control | Desktop | VR |
| --- | --- | --- |
| Carry | Click, then click a seat, or drag between seats | Hold side grip and release over a seat |
| Turn an object | Q or E | Turn your wrist |
| Operate a handle | Click or drag | Trigger or grip and pull |
| Use the pipette | Carry it and click a vessel | Grip the pipette, point, then pull the trigger |
| Advance or return | Right or left square bracket | A or X |
| Open the plan | M or Plan | Click the right thumbstick or select Plan on a machine |
| Visit a station | Select a map marker or a row | Point the trigger at a marker or row |
| Switch routes | Route ↻ | A + X or the route key below the map |
| Enlarge a readout | Click its screen | Select the screen |
| Restore a held object | Escape | Release away from a seat |

The desktop pan checks clearance along short segments and respects reduced motion. Longer or blocked segments cut to a clear standing point. Headsets jump between checked floor points, retaining tracked pitch and head offset. The map recomputes after equipment moves. A blocked destination keeps its number. Select another stop or move the obstruction.

Routes accept an optional one-based `stop` query parameter. The Quest sharing link includes both the route and the stop. Gripped objects can travel between the culture and biology routes. Leaving either for a fabrication route returns objects to their reserved seats.

| Route | Stops | Activity |
| --- | ---: | --- |
| culture | 6 | Storage, warming, centrifuge, transfer deck, incubation and microscopy |
| biology | 15 | The complete Zone 07 register, including the outlying freezer and readers |
| contact | 7 | Contact mask lithography and metrology |
| maskless | 8 | Direct laser writing and metrology |
| review | 2 | Design and clearance review |

The paths position the viewer at existing tools. Selecting a stop never processes a sample or fabricates a device automatically. The fabrication routes use the existing instrument controls and foundry features.

## Experiments

Both dishes start empty. Compare two simulated blends using the same starting population. The cabinet has four work pads, a mixer on pad 1, a warming block, two dish seats, a sample tube, three stock bottles, a waste receiver and a pipette stand. Picking up the pipette opens the accessible containers. A stroke moves one virtual unit. The pipette display reports how many cells move. Medium labels M1, M2 and M3 identify neural support, matrix blend and carrier. Point at each bottle to compare its relative density and viscosity. The right side of the freezer offers an additional stock return.

The chamber pauses its growth drive when the door opens. Select the monitor above the microscope to examine attachment, clustering and a representative neuronal field. The time-lapse accessory keeps the most recent 41 observations during a seating. The counter displays model counts, the imager plots cells, and the plate readout reports mixture fractions. Compare the readouts to the two-dish inventory.

The browser saves sample positions, media, cell populations, controls and rotor motion locally, separate from the shared equipment layout. Holding reserves the previous seat. Reloading restores the committed placement. The session clock runs while the route is active. Plan → New run requires a second selection before replacing the local experiment. Leaving a route restores standard machine housings and operator controls.

## Interpretation and implementation

This is an accelerated, illustrative simulation. The dimensionless quantities, balance tolerance, growth law and animation time cannot predict real cell recovery, sterility, viability or instrument settings.

- The shared inventory tracks 240 virtual cells and 28 liquid units. Volume and per-stock composition move together. Suspended cells travel with a draw. Attached cells and settled cells stay with the vessel. Waste remains part of the ledger.
- The two-seat rotor compares opposing liquid mass moments. Its separation model responds to the square of relative speed, density contrast, viscosity and clumping. The brake and lid lock use the same rotor state. The model abstracts rotor geometry, equal tare and flow.
- Clumping responds to local concentration. Adhesion depends on medium properties and clustering. Growth depends on attachment, support and chamber occupancy. The sloping surface in a moving vessel is a damped visual model. Snapped placement, automatic caps and returns prevent accidental loss. There is no spill, contamination or full fluid-dynamics solver.
- The microscope worker uses the existing Cell Behavior Laboratory engine and microscopy renderer. It solves a seeded representative field of up to three attached neurons. Changing medium inputs can rebuild that field. The normalized growth index maps to a bounded trajectory of up to 320 engine ticks. The solver does not infer a measured culture age or solve all 240 morphologies. The full counts come from the dish model.
- Ten stations have shared-sample interactions. The dissociator, electroporation unit, flow cytometer, PCR instrument and perfusion bioreactor retain their individual native simulations. These five do not mutate the dish ledger. An external tray or display is a simulation accessory, separate from the manufacturer's hardware.

The cabinet and incubator use the project's Thermo 1305 and VIOS 160i GLBs with movable groups. The 5810R and LS6000 use interactive cutaways based on the existing exterior studies. The 07 register, source geometry and references are in `src/data/equipment/zones/07.json` and `public/equipment/07-*/`. The pipette uses the 16-08 project study as a reference. The owner layout raises 07-01 onto a steel table and faces 07-06 into the culture aisle.

Run `node --test tests/palace-neural-culture-*.mjs` to check the model, controls, transforms, route sightlines, map picking, observation worker and end-to-end transfers. Manual headset checks should include tracked hands, both controllers, entering VR after a desktop session, seated and standing reaches and recovery after loss of tracking.
