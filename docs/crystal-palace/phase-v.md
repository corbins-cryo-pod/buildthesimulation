# Phase V · Device imaging

[Start at the stereo microscope](https://buildthesimulation.com/simulations/crystal-palace/?route=micro). A reference reticle is waiting on the right. When you have a board, use **Log → Find a specimen** to locate it. Select the middle of its row to visit the bench where you left it.

## First measurement

1. **Seat the reticle at 12-01.** Hold the side grip to lift REF, release it over the lit stage, then pull LOCK. Turn the dials by twisting your wrist or step them with the trigger.
2. **Check the spacing.** At 5× in coarse mode, press MARK, move X by one detent and press MARK again. The distance should be 100 µm. FINE gives 1 µm XY and 0.2 µm focus steps.
3. **Inspect a feature.** Select the display to enlarge it. Aim at a detail and select it to center the stage. Turn LENS through 5×, 10×, 20×, 40× and 80×. Refocus with Z. Pair gives each eye a separate view in the enlarged stereo display in VR.
4. **Capture.** Press SCAN and let the sweep finish. Pressing it during the sweep cancels the image. Open LOCK, return the reticle to its tray, then repeat with a finished device.

Use **A** for next, **X** for previous and the right stick for Plan. Select a route on the physical card with your free hand. Keep the carrying grip closed during travel. The edges of the log turn pages. Its last two pages take you to stored objects and recent captures.

On desktop, click a part and then its seat. Drag a dial or handle, or Shift-click for a reverse step. Use **[** and **]** to travel, **M** for Plan and Escape to close a view or put a held object back.

## Bring a device from an earlier phase

| Source | What to bring |
| --- | --- |
| [I · Film](phase-i.md) | The parked witness at 12-02 takes its thickness from C–01 on entry. The original coupon stays at the film bench. |
| [II · Foundry](phase-ii.md) | Use a finished lift-off or etched wafer. The image follows its drawing, fabricated widths and modeled faults. |
| [III · Packaging](phase-iii.md) | Bring the practice wafer, cut die, attached package or mounted board. Park both meter leads at 09-03 or raise the test arm at 09-12 before lifting a board. |
| [IV · Recording](phase-iv.md) | Release the array dock clamp before lifting the board or reference tile. A completed pattern plate also fits. Record a signal before imaging to compare it with a matching device revision. |

## Follow the same feature

- **[Light microscopy](https://buildthesimulation.com/simulations/crystal-palace/?route=micro) · 11 stops.** Move between scopes with the same specimen to carry the marked coordinates across objectives. Compare stereo relief and inverted contrast, confocal aperture, simulated depletion, spinning disk gate and two-photon response. Rotate the light sheet, compare lattice attenuation, omit one structured illumination phase, scan tiles or measure a marked region with the digital mask.
- **[Optical bench](https://buildthesimulation.com/simulations/crystal-palace/?route=optics) · 10 stops.** Clamp the part at 11-06. Move the lens, half filter or opaque stop into the path. Adjust alignment and focus. Compare the drivers, pulse source and fibre coupling. Store a meter reading at 11-05 and select the link at 12-02. Try photometry, grating, camera capture at 11-08 and the array display.
- **[Volume imaging](https://buildthesimulation.com/simulations/crystal-palace/?route=volume) · 16 stops.** Inspect the surface at 13-01. Carry the same part to 13-02 and select the microscope position. Try GAP to omit section 10 of 17. Scan, then go to 01-04. Grip and turn the volume, move the XYZ cursor and compare the three orthogonal sections. SAVE the selected plane. A missing section stays unknown. Compare the other electron and section views with micro-CT at 13-15, where projection count changes the reconstruction.
- **[Image archive](https://buildthesimulation.com/simulations/crystal-palace/?route=archive) · 3 stops.** Latch the cartridge at 01-06, choose a frame with SOURCE and press WRITE. Wait for completion. Repeat for another frame, unlatch and carry the cartridge to 01-03. Latch again and compare views. A registered wipe requires compatible, overlapping fields on the same revision. At 01-02 try SOLVE for a cross-section and the P1–P2 die resistance, which excludes test leads. TRACE shows a matching Phase IV recording linked when the image was written.

## What persists

The browser retains the latest 32 captures and up to 64 writes on the cartridge. Each stores the specimen geometry and imaging settings for replay. A later repair leaves the earlier image unchanged. Plan → New Run on an imaging route clears the four imaging benches, captures and cartridge. Earlier devices stay in place. A Phase II reset starts the shared experiment over.

These are simulated detector images of virtual parts. Signal intensity is relative. Magnification, blur, stereo depth, optical transfer, plating, transparent package views and section geometry are teaching approximations. Electron and preparation exhibits use reversible digital replicas. The model neither consumes a real specimen nor predicts manufacturer performance. Physical headset timing, comfort and haptic feedback still require a hardware check.

Run the focused tests with `node --test tests/palace-imaging-*.test.mjs`.
