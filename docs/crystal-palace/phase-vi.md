# Phase VI · Durability, materials and sensory interfaces

[Start at the cyclic bend fixture](https://buildthesimulation.com/simulations/crystal-palace/?route=durability). The practice board marked FLEX is on the right. It can travel to the microscopes and the sensory benches. For an electrical retest use a routed, mounted board made from either [fabrication path](phase-ii.md) and [assembled in the Palace](phase-iii.md).

## First run in VR

Squeeze the side grip to take FLEX. Release it over the illuminated supports. Pull **LOCK** and press **RUN**. The jaws close, the mandrel moves and the board bends. This first run is a reversible demonstration. Wait for the mechanism to stop and release LOCK before removing the board.

Use the trigger to select a screen for a larger view. Use a side grip and wrist rotation to turn a dial. A short trigger tap steps a control. Hold one grip closed while selecting a route with the other hand. The bottom row of the route card connects all four Phase VI routes. A and X step forward and back. The right stick opens the numbered floor plan.

On desktop, click to carry, click a glowing socket to place, drag a dial or handle, or Shift-click to step back. Use **[** and **]** for the adjacent bench. M opens the plan and Escape closes the current view or returns a held part.

## Break a trace and find it again

**SEED enables permanent simulated wear.** Leave it off for a rehearsal. With it armed, travel, cycle count, trace dimensions and prior exposure affect whether a fault appears. Stopping a seeded run records the delivered portion. New Run on a Phase VI route replaces FLEX and clears the four Phase VI fixtures. A fabricated board keeps its wear.

1. **Baseline at 09-03.** Use Log to find your board. On the [electrical bench](https://buildthesimulation.com/simulations/crystal-palace/?route=bench&stop=2), seat it, connect HI and LO to the two terminals wired to P1 and P2 and store the reading. On a straight-through bond map these are N1 and N2. Park both leads. Optionally take a [Phase IV recording](phase-iv.md) before testing.
2. **Inspect at 12-01.** Carry the board to the [stereo microscope](https://buildthesimulation.com/simulations/crystal-palace/?route=micro). Pull LOCK. Use HOME at 5× or 10× in Pair view and press SCAN. Wait for the sweep, release the lock and take the same board back to Durability.
3. **Stress at 14-10.** Seat the board. Pull LOCK, arm SEED and press RUN. The practice board and a straight-through 200 nm reference design can open on the default seeded run. The display reports accumulated damage. A pre-existing defect, missing bond or shared terminal can prevent an isolated test. The 14-11 bath and 14-12 chamber contribute separate modeled exposure histories.
4. **Inspect again.** Release LOCK and scan the same region on the same board at 12-01. The new revision retains its serial. The uncut drawing and earlier captures are preserved.
5. **Retest at 09-03.** Repeat the same connections and store the reading. An isolated P2 break should give OPEN. Check the other trace separately. The Phase VI log distinguishes a same-pair retest from a different terminal pair or the meter reference load. A fresh recording can show the lost P2 input. An earlier recording stays frozen.
6. **Measure the change.** At the [image archive](https://buildthesimulation.com/simulations/crystal-palace/?route=archive) latch the drive and WRITE each view, using SOURCE to select the earlier frame. Unlatch and carry the drive to 01-03. Latch, select Before / after with VIEW, turn WIPE, then press MARK. The gap is estimated from the simulated detector. The displayed die resistance excludes the package leads. Unrelated boards, altered geometry, blank views and missing sections cannot supply a fracture measurement.

The **Stress and retest** log page links back to the physical benches. Select the middle of a row to visit it. The next page locates the reference parts. Navigation leaves measurements, switches and stored samples alone.

## Follow the remaining routes

| Route | In-room experiment |
| --- | --- |
| [Material response](https://buildthesimulation.com/simulations/crystal-palace/?route=materials) | Strip A starts at 14-01. Compare micro-tension, bending and dynamic tension at 14-01, 02 and 06. A parked [Phase I film witness](phase-i.md) supplies a coating reference for the next pickup. Compare gauge motion with total fixture travel. At 14-03 pick up disc B for shear, friction and indentation. Pan C at 14-07 travels between mass and heat-flow instruments. The infrared camera at 14-09 accepts all three. Compare the imager setting with the modeled surface response. |
| [Anatomical registration](https://buildthesimulation.com/simulations/crystal-palace/?route=register) | Pick up CAST-01 beside 15-01. Seat the inert cast at 15-01 or 15-02. Lock, move the stage and MARK four landmarks. Press RUN, then check the separate fifth landmark. Try D offset to see a rejected fit. VIEW switches between raw and registered coordinates. Move the cast to 15-03 for a simulated carriage track and 15-04 to replay it. At 15-05 through 15-09 compare the synthetic views. Select V insert at 15-06 to register a separately scaled copy of the [Phase V stack](phase-v.md) with any missing section retained. |
| [Vision and hearing](https://buildthesimulation.com/simulations/crystal-palace/?route=sensory) | Use the SENSE tile at 15-14, the Phase IV reference, FLEX or your mounted board. Lock, rotate the adapter with TURN, adjust the offset and GAP, then SAVE a baseline. Select a terminal, MUTE it and press A/B. Compare the retinal field, OCT section and relative waveform at 15-14, 10 and 11. Carry the part to 15-13 and 12 for the cochlear map and auditory waveform. IV input requires a matching terminal map and recording for that revision, either directly or on the Phase V drive. |

## Interpretation and recovery

This phase adds 26 interactive stations to the existing routes. Fixture travel and component size are exaggerated for hand operation. Material references use illustrative constants. Predicted wear and seeded failure are accelerated teaching examples and cannot estimate a device's service life. The phantom, trajectories and responses are synthetic. Retinal and auditory projections illustrate the effects of changing the contact map. They cannot predict a person's vision, hearing or biological response.

The eye display uses the Vision Laboratory coordinate and layer models. The cochlear display uses a derived and rescaled centerline from [OpenEar ZETA, Sieber et al.](https://doi.org/10.5281/zenodo.1473724), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Browser storage holds the experiment on the current device and origin. Reopening the site replays the committed actions. An upstream package change releases affected fixtures while preserving historical captures. Resetting Phase II clears the shared II–VI experiment. The desktop file and the public site have separate storage.

Run the focused suite with `node --test tests/palace-reliability-*.test.mjs`. Automated XR tests exercise seated and standing reach, grips and controller rays. A physical headset is still needed to evaluate frame pacing, comfort and haptic intensity.
