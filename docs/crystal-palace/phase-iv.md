# Phase IV · Neural recording and physical test fixtures

Start at the [array dock](https://buildthesimulation.com/simulations/crystal-palace/?route=record). A dry reference tile is ready beside the dock. To use your own device, bring a mounted board from [Phase III](phase-iii.md). Both routes from [Phase II](phase-ii.md) work. A [Phase I](phase-i.md) deposited coupon supplies a separate thickness reference for the precision bench.

## Record a signal entirely in VR

1. **Dock · 10-11**. Hold the side grip on the reference tile and release over the lit carrier seat. Alternatively, park both test leads at 09-03, lift the finished board and carry it to the dock. If you left the board on the source meter, visit stop 9, immediately beside the dock. If you left it at the test cell, raise the arm at 09-12 on the Test route first.
2. **Register the field**. Select a synthetic source and turn the carrier a quarter turn at a time. Close the clamp. The source stays in the instrument frame as the carrier turns. Start with direct coupling. The optional tip input depends on the precision stage.
3. **Patch · 10-09**. Grip each lead and put N1 into CH 1, N2 into CH 2 and so on. You can exchange channels. Removing a plug interrupts its input. Two hands can work independently. The cables stay at the rack during travel.
4. **Capture · 10-10**. Set gain, check the traces and record with the cartridge in its slot. The recording freezes the channel map, source, orientation, revision and traces. Gain can clip the frame. A disconnected input has no trace.
5. **Analyze · 01-05**. Carry the cartridge to the reader. Select a channel, set the threshold and analyze. Compare the crossing count, peak and RMS. To record a new frame, return the same cartridge to 10-10. The log retains summaries of earlier readings.
6. **Try a control**. Record the same source with the tile turned or swap two leads. Compare the results with one lead disconnected. For a board, remove and repair a failed bond in Phase III, return to the same contact pair and repeat. A previous recording stays frozen until another capture.

## Travel and handling

Use **A** for next, **X** for previous and the right stick for the numbered plan. The physical route card also supports trigger selections. Keep a grip closed to travel with an object. A second grip near the carried part takes it from the first hand. A missed release or tracking loss returns it to its reserved seat. Pull handles, twist a gripped dial or tap it with the trigger. Select a display to enlarge it.

On a desktop, click to pick up, click a lit seat to place, drag to turn or pull, and Shift-click to step a dial back. Use **[** and **]** between stations and **M** for the plan. Escape closes an overlay or returns a held part.

**Log** opens a snapshot of the experiment. Turn pages using the book edges or Prev and Next, select the middle to close, or use Plan to jump to a station. The log covers the film witness, both wafers, wiring, stored bench readings, cartridge traces, shared fixtures, the Zone 07 inventory and recent measurements.

| Route | Physical experiment |
| --- | --- |
| [Record](https://buildthesimulation.com/simulations/crystal-palace/?route=record) | Try the signal path above. Other stations compare a six-field reference, a catalog shank with indexed contact positions, a dry fit gauge and a de-energized pulse legend. |
| [Stage](https://buildthesimulation.com/simulations/crystal-palace/?route=stage) | Level the isolation bench and close and ground the shield. Section the inert target plate. Form and bevel the stylus cartridge. Seat the plate at the microscope, lock it and dock the tip at the XYZ head. Try coarse and fine motion. Couple one amplifier at a time to the digitizer. Compare the reference and probe signals. |
| [Pattern](https://buildthesimulation.com/simulations/crystal-palace/?route=print) | Issue a plate at 06-10, select one of six pattern tools, seat the plate, close the guard and run. Try the optional finish at 06-11. Return to 06-10 to inspect. Deliberately skip one feature and link the inspection result to the recording dock. A misregistered or unresolved plate cannot be linked. |
| [Flow](https://buildthesimulation.com/simulations/crystal-palace/?route=flow) | Attach both lines to the dry reference channel. Compare local drive with the regulated source, interrupt a line and store the response. Try indexed piston travel and a separate spring witness at 06-12. |
| [Utilities](https://buildthesimulation.com/simulations/crystal-palace/?route=service) | Take the tray from the archive to the balance. Tare it and place the 10 g standard in CHECK. Disconnect the service jumper at 16-14 and compare affected fixtures with independent tools. Try the tray gauge, credit card, rotary witness and cage comparator. |
| [Replay](https://buildthesimulation.com/simulations/crystal-palace/?route=gallery) | Carry tapes A and B to any of seven demonstration readers. Latch, play, turn the read head and bookmark frames for comparison. The blank cassette tests rejection. These are labeled, prerecorded synthetic examples. They do not create measurements or change the Zone 07 inventory. |

The six itineraries have 49 stops. They reuse the source meter and add 47 working stations. Bench inserts share work surfaces between routes. The current route selects which equipment is mounted. Previously visited fixtures retain their state.

## Interpretation and persistence

The reference tile has four independent sites. A foundry device has two patterned traces with four terminals. The recording model follows the as-built pads and bonds, including breaks, swapped contacts and bridges. Four connected leads on this board do not provide four independent electrodes.

The source is a deterministic synthetic waveform with modeled distance attenuation, interference, input noise, gain and clipping. Each frame contains 256 samples spanning 25.6 ms. Threshold counts use negative crossings with an eight-sample exclusion interval. The model is for comparing virtual fixtures. It does not establish neural selectivity, hardware calibration or biological performance. Pattern, stage and flow references use simplified geometry and model units.

Successful actions are saved in this browser. An interrupted cycle resumes from its last saved travel. Changing routes preserves the experiment. **Plan → New Run → Sure?** on a Phase IV route resets the six Phase IV fixtures and their current cartridge. It preserves Phase I, both wafers and the package. Phase III archives its package independently. A Phase II reset clears the shared device experiment across II–IV.

To run the focused regression suite with repository dependencies installed, use `node --test tests/palace-interface-*.mjs tests/palace-assembly-*.mjs tests/palace-foundry-*.mjs tests/palace-pilot-*.mjs`. Simulated controller tests cover seated and standing views. Headset timing, comfort and tactile feedback still need a physical hardware check.
