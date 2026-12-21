# Phase III · Package and test

Make a package from a finished [Phase II wafer](phase-ii.md) or try the practice wafer at the dicing saw. The drawing, printed geometry, metal thickness and faults travel with the die. Only one package is on the line at a time. For a first run, use the practice wafer and leave the registration dials at zero.

| Route | What to do |
| --- | --- |
| [Package](https://buildthesimulation.com/simulations/crystal-palace/?route=package) | Dice, attach, ball bond, pull, close the lid, sample seams, route the board, mount and probe. Stop 10 returns to the design desk. |
| [Bonds](https://buildthesimulation.com/simulations/crystal-palace/?route=bond) | Try optical placement, wedge or automatic bonding, surface activation and encapsulation. |
| [Test](https://buildthesimulation.com/simulations/crystal-palace/?route=bench) | Transfer the board to the source meter. Compare bench readings, then move it to the three-electrode cell. |

## Move between benches

In VR hold a side grip to carry a part. Release it over a lit seat. Bring a second grip up to the carried part for a handoff. Use a trigger to tap a control, or grip a dial and twist. Pull a guard open before retrieving the part. A and X advance and return. The route card above the bench has direct links between all five device routes. Select Plan or press the right stick for numbered stops and part locations. Select an instrument screen for a larger view.

On screen click a part, use **[** and **]** to travel, then click a lit seat. Click a dial or drag it. Shift-click turns it back. **M** opens the plan. **Escape** closes an overlay or returns a held part. Leaving the device routes, losing tracking or missing a drop returns the part to its last seat. A connected lead has a limited reach.

## First package

1. At **04-07** move the practice wafer from TRAINER to WAFER. Alternatively, pick up a finished A or B from the foundry and select Package while carrying it. Raise both probe tips before retrieval. Centre the marks, close the guard, cut and reopen. The die comes out on the right. The source wafer is now committed to this package.
2. Seat the empty carrier from **08-04**, then the die. Use Zero to register pin 1 and attach. On the Bonds route take the empty carrier and die to **08-05**. With one pointer, deliver the carrier first and come back for the die.
3. At **08-01** select P1 then N1 and run. Repeat for the other three matching numbers. Each terminal can receive more than one wire, so check for wiring errors. The wedge tool at **08-02** accepts manual bonds. The automatic tool at **08-03** can fill missing and broken wires without disturbing intact ones.
4. At **08-06** select a wire and run a pull test. The lowest force leaves an intact wire in place. A high force can break the selected wire. Rebond the broken path now or carry the fault through electrical testing. Optional **08-07** records activation.
5. At **08-08** place the carrier and take the lid from the right shelf. Fit it beside the carrier, close the gate and weld. Check all four sides separately with the detector at **08-09**. To practice locating a leak, set a seam fault before welding. A second weld repairs it and clears the edge results. **08-10** adds an optional perimeter coating.
6. Leave the package at the detector while routing a blank board at **08-11**, or carry it in the other hand. Close the router, cut and reopen. Seat the PCB at **08-12** and the package in the adjacent receiver. Check orientation, then mount.

## Measure and rework

Move the board to **09-03** and seat the HI and LO leads on N1 and N2. Use STORE to capture the reading and revision. Compare N3 and N4, then N1 and N4 for isolation. A broken first wire should leave the second independent path intact. A short in the original pattern or a bridged connection can change that result. Use the paired OPEN, SHORT and 1 kΩ standards to check the fixture independently of the device.

The source meter, analyzer, oscilloscope, LCR meter, network analyzer, power supply, preamplifier and lock-in share the selected pair through a virtual backplane. Plug the scope probe into CH 1 at **09-04**. Change settings locally on each instrument. A stored reading stays fixed when the live measurement changes.

Park both probes and move the board to **09-12**. Engage WE, RE and CE and lower the arm. The Device position uses the P1 working connection. RC selects an independent reference circuit. Turn the conductivity dial and compare impedance magnitude and phase at **09-01**. Raise the arm before removing the board.

For rework, take the board back to **08-12**, press LIFT and carry the package to **08-08**. UNSEAL releases the lid. Repair the wire, reseal, remount and repeat the same probe pair. The measurement history preserves earlier results.

Browser storage is local to the current browser and site. **Plan → New Run → Sure?** on a Phase III route archives the package, replaces the consumed wafer with a blank and preserves the other wafer and CAD revisions. On a Phase II route the reset clears the shared experiment, including packages.

## Model scope and verification

This is a teaching model. Geometry is enlarged for handling and cycles are accelerated. Die resistance comes from Phase II. The circuit adds loop resistance, contact terms and the actual bond connections. Pull thresholds, seam rates, instrument transfer functions and interface parameters are illustrative. Activation and coating are recorded process states. The model does not predict real manufacturing yield, seal life or device safety.

Run `node --test tests/palace-assembly-*.test.mjs tests/palace-foundry-*.test.mjs` with repository dependencies installed. The tests cover handoffs, both fabrication histories, destructive and reversible faults, circuit references, interrupted cycles, map access and ray selection. Physical headset comfort, frame timing and haptics need a hardware check.
