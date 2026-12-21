# Phase II · Device foundry

Design a two-channel electrode test device, issue one drawing to two fabrication paths, and carry each finished wafer to the same optical and electrical benches. A and B are distinct physical carriers. The blue REF stays available as an untouched control.

## Enter the laboratory

Select **Phase II · Device foundry** on the Palace page. In VR use **Laboratory Menu → Modes → Phase II** and choose Contact mask or Maskless. The two route links are `/simulations/crystal-palace/?route=lift` and `/simulations/crystal-palace/?route=etch`. Both open at the same design desk. A link can also include a stop, for example `?route=lift&stop=8` for the probe station. Travel changes the view and leaves the experiment in place.

| Action | Tracked controllers | Desktop |
| --- | --- | --- |
| Pick up a wafer, glass mask or plug | Hold side grip, then release at a lit seat | Click to carry and click a seat, or drag and drop |
| Hand off a part | Bring the other controller up to the part and grip it | Use a nest or cable rest |
| Set a control | Grip and twist a knob, pull a lever, or use a trigger tap | Drag or click. Shift-click to reverse a dial |
| Move to the next or preceding stop | A or X, or select Next or Back on the route card | ] or [ |
| Find a part or jump to a station | Press the right stick or select Plan | M or Plan |
| Inspect a display | Select to enlarge. Select the image again to close | Click a display or zoom with the wheel |
| Change processes | Press A Lift or B Etch at the desk | Click the same keys |

Both controllers work independently. You can carry the plate while your other hand operates the coater. When tracking is lost, a held part returns to its last committed seat. The plan footer lists wafer and mask locations. If a station is obstructed after an equipment move, the plan retains its number and flags it with ×.

## First pair

At **01-01**, adjust width, pitch, bend, contact offset and pad shape. **Review** checks the electrode gap and field bounds. **Issue** writes a physical mask and sends its revision to the direct writer. A new edit clears the approval. The History dial recalls reviewed designs. Bring the plate back from the aligner to the printer before issuing a different mask.

Start in **Matched** mode with fault **None**. Leave both film thickness dials at 200 nm. A carrier takes its drawing, fault selection and comparison mode at its first process seat. Later edits leave it unchanged.

| Contact mask · A | Maskless · B |
| --- | --- |
| 1. Issue the design. Grip A and the mask in opposite hands. | 1. Return to the desk and press B Etch. Reuse the issued revision and lift B. |
| 2. Coat and bake A on the shuttle. | 2. Deposit a continuous film by virtual sputtering. |
| 3. Seat the glass mask in the left frame and the wafer on the chuck. Align the marks and expose. | 3. Coat and bake B on the same shuttle. |
| 4. Develop openings in the resist. | 4. Register the writer and expose the saved drawing directly. |
| 5. Deposit metal onto the openings and resist. | 5. Develop the resist islands that protect the desired features. |
| 6. Lift off the resist and overlying metal. | 6. Etch exposed metal. |
| 7. Inspect. | 7. Strip the remaining resist. |
| 8. Probe. | 8. Inspect. |
| 9. Return A to its labeled nest and read the left display. | 9. Probe. |
| 10–12. Optional cable, generator and scope check. | 10. Return B to its nest and compare the two displays. |
| Next returns to the desk. | 11–13. Optional cable, generator and scope check. |

On desktop, deliver the mask first via Plan → stop 3, then return to stop 1 for A. Keep the mask in the frame for the exposure. For each process, seat the wafer, close the physical cover, wait for travel to stop, and press the run or exposure key. After completion, reopen and carry the wafer onward. Abort cancels an unfinished model cycle and rolls back to the last committed layer. This is a simulation convenience.

## Inspect, probe and compare

1. **Optical inspection, 05-02.** Set the wafer under the objective. Use the stage to inspect each registration mark. Toggle the nominal mask overlay, adjust focus and press Measure. The optical detector estimates signed displacement from four fiducials and line width from cross sections. A visible shift need not break continuity.
2. **Probe station, 05-07.** Set the wafer on the chuck. Lower HI and LO onto P1 and P2. Wait for probe movement to stop, then press Sweep. Lift one arm before changing its pad. Measure P3–P4 for the second trace and P1–P4 for isolation. The trace display is live, while the comparison monitor holds the last recorded sweep. Raise both arms to recover the wafer.
3. **Scope check.** Carry a finished wafer from the desk to the last stop using Plan. Seat it in the P1–P2 insert below the scope. Go to the cable rack. Take one plug in each hand, connect OUT 1 at the generator and CH 1 at the scope, and enable the source. Set a smaller V/div for the loaded trace. Lifting the wafer removes its load. Disconnecting a cable end breaks the signal path.

The insert uses the same device geometry as the probe station. The Phase II cable and source settings have their own save so that returning to Phase I leaves its earlier experiment intact.

### Repeatable checks

| Case | Expected behavior |
| --- | --- |
| Default drawing, 20 µm width, matched 200 nm film | Both routes give about 16.89 Ω on P1–P2. The default 2 V peak-to-peak source drops to about 0.505 V peak-to-peak with the device across CH 1. |
| Increase width to 22 µm, then select Shift before loading B | Without compensating at the writer, B measures +18 µm in X and −12 µm in Y. Both upper traces remain connected and measure about 15.37 Ω. Use Align before writing to cancel the shift in a fresh run. |
| Open | P1–P2 is interrupted. P3–P4 remains connected. |
| Short | Check P1–P4. A bridge conducts across channels. A same-channel reading alone cannot establish isolation. |
| REF | The control gives an open pair. Processing tools reject it. |
| Process mode | A gains 2 µm and B loses 2 µm of nominal width. These are illustrative biases. Differences describe the combined route. |

Press **Reblank** twice within four seconds with the appropriate wafer back in its nest to archive its measurements and load a new serial number. **Plan → New Run → Sure?** resets both drawings and specimens, including their local archive. Saves use browser-local storage under `palace.foundry.1`. Successful commands and completed layers replay on load. A running cycle resumes from its stored progress. A standalone copy and an online site use different storage origins. The standalone Save data button exports the run as JSON.

## Model limits and release checks

The editor controls a two-net test design with four lands. The drawn field measures 1.2 × 0.72 mm and appears at 50× on the 100 mm carriers. The circuit model discretizes the patterned sheet into 2 µm columns with approximately 4 µm rows, reduces conductances and leaves unconnected pads floating. The material model uses a fixed resistivity of 10⁻⁷ Ω·m. Sheet resistance is a model input derived from thickness. The two-probe sweep has a virtual 10 mA limit. Optical sampling uses a 1 µm pitch. No measurement requires completion of the other detector.

This is a parametric test vehicle with synthetic layer changes, translation-only registration, accelerated cycles and idealized contacts. It does not import GDS layouts or predict actual exposure dose, chemical kinetics, sidewalls, defects, adhesion, yield or high-frequency parasitics. Equipment housings and operator controls are adaptations for the Palace. The results are unsuitable for actual process settings or calibration.

Run the automated foundry checks from the repository root with `node --test tests/palace-foundry-*.test.mjs`. The tests include both controller heights, transfers, line of sight, geometry, interrupted cycles, blank and defect cases, save recovery and both routes through the signal bench. The browser WebXR checks use simulated head and controller poses. They omit GPU frame submission during automated interaction sequences.

Physical Quest 3 checks remain open. Compare seated and standing reach, the mask frame and probe tips in both eyes, detent feedback, recovery after controller occlusion, comfort on station changes and sustained frame timing during stage and cable movement. Verify headset-native and PC-rendered sessions separately.
