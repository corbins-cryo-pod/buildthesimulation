# Local nerve volume

Open **3D pathways → Local nerve** with a profile selected in Sections. The inspector extrudes the loaded synthetic cut. Its purpose is to identify which individual shafts and cells meet a plane, and to show how a recorded simulation event propagates through that local volume. No tissue was segmented from microscopy.

## Operating the view

* **Fascicle** opens the selected fascicle. **Whole cut** keeps every profile across all fascicles. **Near fiber** selects centers within 65 µm. **Isolate** retains one myelinated shaft or all unmyelinated shafts sharing its Remak cell.
* Drag to orbit. Shift-drag to pan. Scroll over a point to zoom about it. Arrow keys rotate, Shift with arrow keys pans, plus and minus zoom, and zero fits the block.
* Click an axon, enter its N identifier, or advance through profiles. Selection passes the section row to the shared inspector, preserving daughter identity when a parent appears more than once. **Filter** restricts axons to the loaded selection and leaves the surrounding support structures visible.
* **Cell** probes ellipsoids and support tubes through the axons, returning the first cell on the ray. Group occupancy and a parent link appear where available. Shared cells carry the first parent's ID.
* **End face** shows the block ending on the oblique reference plane. **Slab** retains a finite thickness on both sides, measured along the nerve axis. **Longitudinal** isolates a strip parallel to the selected shaft. Adjust the offset and width to reveal inner chords.
* **Find node** centers the closest seeded node on a myelinated shaft. The longitudinal isolate uses the cable model’s 1 µm nodal gap, 3 µm flanking necks and nodal diameter of the smaller of the axon diameter or 33% of the outer diameter. These are stepwise model domains. The wide views retain continuous shafts.
* **Apply to transverse sections** passes the axial location, angle and thickness to the section viewer. Longitudinal strips have no equivalent transverse control. Ganglion offsets are relative to the loaded slab and are converted back to ganglion coordinates on transfer.
* **Follow one spike** locally loops one arrival from the loaded simulation over three real seconds. The trial continues on its own clock. Step through arrivals on that shaft or choose **Rejoin trial**.

## Geometry and timing

Coordinates use micrometers. World x follows the section, y flips the display coordinate, and positive z runs proximally. Fibers have the stored outer radius and axon radius. The oblique cut uses z = depth + x tan(angle). The longitudinal strip clips cylinders by two parallel x planes. Each clipping plane has its own chord face. Instancing changes tessellation from 6 to 64 radial divisions by view size. Every retained row has its own geometric instance. Ray picking intersects the analytic circular cylinder and all cut half-spaces, so edge hits can differ slightly from the facets at low detail.

Local speed is the parent's baseline velocity with trial temperature scaling and the model's central root taper. The sign follows the section engine's afferent, efferent and daughter conventions. For an arrival at time t₀ and coordinate z₀ the moving marker follows z = z₀ + v(t − t₀). A display frame can easily exceed transit time. The projected orange afterglow follows the trial's persistence, limited to 2–130 ms. The standalone default is 22 ms. Events are counted once in the simulation arrays regardless of afterglow. Hidden shafts can display crossings through overlying tissue. The overlay is a time marker. It neither estimates membrane voltage nor adds events between samples.

The specimen assumes parallel local shafts and constant diameters over the displayed length. The block length changes with the selected extent. The event overlay and shaft ends stop at the modeled source and terminus. A notice counts any paths truncated by this constraint. The fascicle wall follows the population's 64-sample contour. Peripheral whole cuts add a thin, translucent epineurial envelope on the section's modeled ellipse. Optical ripples on the sheaths are decorative. Support cell positions in the cross-section follow the generated records. Most have illustrative axial coordinates. Only somata already supplied by the loaded ganglion slice appear. Moving the local plane cannot recover additional somata until transfer reloads that slice. The section's shared identifiers are suitable for tracing across stations. The intermediate tissue path is inferred.

## Implementation checks

The module accepts the Three.js namespace from the host, with no remote dependencies. Static geometry is cached between view changes. The transparent overlay uses the trial's millisecond bucket index. A Canvas 2D projection remains available when WebGL 2 is missing or lost. This fallback has approximate depth sorting and lighting, with the same analytic picking and event timing.

Run the independent geometry checks from the source directory.

```sh
node --test tests/nerv-volume.mjs
```

The checks cover finite cylinders, oblique intersections from both ends, longitudinal chords, projected ray inversion through pan and rotation, rotated support cells, median profile identities, filters and shared Remak occupancy, and nodal phase after an oblique cut in both conduction directions. A terminal-plane test also checks origin clipping and daughter signs. Chromium validation also exercised Three.js r182 rendering, isolated replay, picking, plane transfer, mobile dimensions, the software fallback and the integrated laboratory selection callback.
