# Crystal Palace · Phase I

Carry one virtual coupon from its rack to two independent measurements. Then plug it into the scope fixture and watch the signal change as you lift or replace it. Both hands, the desktop pointer and all three routes use the same experiment.

## Getting to the bench

In a build containing Phase I, choose **Phase I · Film & signals** on the Palace page or under **Modes** on the VR laboratory menu. The full route opens at `/simulations/crystal-palace/?route=pilot`. Use `?route=film` for the first four stops, `?route=signal` for the last three or `?route=pilot&stop=7` to return to the scope.

| Gesture | Tracked controllers | Desktop |
| --- | --- | --- |
| Carry and place | Hold side grip, move to a lit ring and release. Each hand can hold a separate part. | Click a part, then its seat. Drag and release also works. Q and E rotate a carried part. |
| Set a control | Grip and twist a knob, pull a handle, or tap with the trigger. | Click to step, Shift-click to reverse a dial, or drag. |
| Inspect | Select a monitor to enlarge it. Select the enlarged image to close. | Click the monitor or use the wheel to zoom. |
| Change stops | A advances, X returns. The card also has Back and Next. | Use the arrows or the [ and ] keys. |
| Jump to a stop | Press the right stick or select Plan on the route card. | Open Plan or press M. |
| Change route | Press A and X together, or use the Plan footer. | Use Route in the toolbar or Plan footer. |

Keep holding the coupon while moving between stops. A dropped part outside a valid seat or a lost controller returns the part to its last seat. The cable stays on the electronics bench. Use **New Run** and then **Sure?** within four seconds on the plan to clear this experiment. This leaves the Zone 07 run intact. Esc closes a desktop overlay, returns a held part or exits an idle route.

## A first run

| Stop | Action | What to look for |
| --- | --- | --- |
| 1 · 16-11 · Handling | Take **C–01** from nest B with the attached virtual tweezers. Leave **REF** in A. | A blank 100 mm carrier leaves the rack. The smaller recess cannot accept it. |
| 2 · 03-03 · Deposition | Seat it on the open tray, close the door with the handle, set the duration dial one detent to **20 s** and press **Run**. Wait for completion, open and recover it. | The model clock runs at 5×. The shutter and rotating carrier move. The synthetic film gains 200 nm in about four seconds of simulation playback. |
| 3 · 05-01 · Stylus | Set the coupon on the stage, select **EDGE** and press **SCAN**. Let the sweep finish. | The stylus crosses the step. Expect 200 nm. Repeat on **BARE** or **FILM** for a flat trace. Reverse the scan to change the crossing direction. |
| 4 · 05-06 · Four-point probe | Transfer to the probe and lower the tips. Reverse polarity, lift one contact and restore it. Raise the tips before moving on. | The initial reading is 0.500 Ω/□. Voltage changes sign on reversal. The sense contact opens the reading. Leave the coupon here while patching. |
| 5 · 16-13 · Lead rack | In VR take one end in each hand. On desktop take A first, seat it at stop 6, then come back for B. | The lead hangs between its ends. The rings show valid analog jacks and parking posts. |
| 6 · 09-06 · Generator | Insert one end into **OUT 1** and enable output. Keep the default 1 kHz, 2 V peak-to-peak sine. | The generator is active. The scope still needs a complete path. |
| 7 · 09-05 · Scope | Insert the other end into **CH 1**. Keep the high-impedance input selected. Use Plan to return to stop 4, carry C–01 back to 7 and seat it in **FILM** below the scope. | The trace drops from about 2.00 to 0.182 V peak-to-peak. Set 0.05 V/div for a closer look. Lifting the coupon restores the unloaded signal. |

For a control, put C–01 away, take the 100 nm REF from stop 1 and repeat the measurements. Expect 1 Ω/□ and about 0.333 V peak-to-peak at the same settings. The reference is protected against deposition. Try unplugging either end, changing the termination, changing the trigger level beyond the signal range or using the external trigger socket. Check the status readouts as well as the trace.

## What the model represents

Each coupon carries its thickness, a fixed resistivity, geometry, revision and measured history. A stylus samples the surface along its path. The four-point model evaluates the voltage between two inner contacts on an ideal uniform sheet. The fixture below the scope reads the geometry and material directly, so it also works if you skip metrology.

The default resistivity is 10⁻⁷ Ω·m. At 200 nm, sheet resistance is 0.5 Ω/□. The separate 20 mm × 2 mm strip spans ten squares, giving 5 Ω. The strip sits in parallel with the scope input. A 50 Ω source with 2 V peak-to-peak open circuit drives this equivalent load. With the default 1 MΩ input, the amplitude is approximately 2 × 5 / (50 + 5) V peak-to-peak.

These are educational models. The accelerated coating cycle commits on completion and abort rolls back the cycle. The model omits vacuum dynamics, real material variation, finite boundary corrections, contact resistance, cable propagation and instrument bandwidth. The strip fixture, teaching displays and some enlarged controls are virtual additions. The two metrology shells use the existing DektakXT and ResMap 178 assets. The other stations use modeled assemblies. Do not use simulated settings or readings for equipment operation or calibration.

## Saving, layout and checks

The browser saves committed locations, controls, the two coupon records and up to 96 film events locally under `palace.pilot.1`. Storage is specific to the browser and origin. The standalone edition can export the current state as JSON. A standalone file and the hosted Palace have separate saves. Instruments temporarily occupy work surfaces while the route is active. Leaving restores the standard Palace equipment. A moved obstruction may block a stop.

Run the automated Phase I checks from the project root with `node --test tests/palace-pilot-*.mjs`. The scene tests exercise the actual ray targets and transfers at simulated eye heights of 1.16 m and 1.62 m. Browser WebXR emulation checks event handling. Physical Quest 3 testing remains open.

- Test both seated and standing on a secure WebXR origin. Check reach, apparent scale and label legibility in each eye.
- Hold the coupon through all four film stops. Try closing the door on a reserved carrier and trying to lift a coupon with the tips down.
- Hold both plugs at once. Check alignment, haptics, wrist rotation, tracking loss and reacquisition. Use the map mid-carry.
- Compare the unloaded, REF and C–01 signals. Confirm a reload preserves the circuit and that exiting restores the normal room.
- Measure frame timing and memory during transitions, repeated scans, cable movement, and entry and exit from XR. Compare standalone Quest and PC-rendered sessions separately.
