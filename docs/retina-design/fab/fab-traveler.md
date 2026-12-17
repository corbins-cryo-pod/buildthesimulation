# Retinal photovoltaic arrays · process development traveler

[Open the fabrication bench](https://buildthesimulation.com/simulations/retinal-implant/design/#fab) · [Inspect the device geometry](https://buildthesimulation.com/simulations/retinal-implant/design/#device) · [Compare simulations](https://buildthesimulation.com/simulations/retinal-implant/design/#rank)

**Status — engineering proposal.** This document describes a test-wafer experiment for a passive subretinal array. Published work supports individual modules. The combination of isolated local returns, insulated pillars, shunt routing, temporary plating connections and a floating rear reflector needs development. No wafer was run, no coating or yield was measured, and no human-use settings were established in this study.

The first useful deliverable would be a small, probeable set of pixels. Before scaling to an array, show that (1) the return electrodes stay independent, (2) current leaves mainly through the defined face, (3) the annulus still collects the predicted light, and (4) each frame begins at the predicted electrical state. A conducting trench, exposed shaft or residual plating bus can change the circuit behind the simulated voltage map.

## 1 · What the prototype must preserve

A 2 × 2 mm die has a 30 µm silicon device layer. One vertical-junction photodiode per hexagonal tile drives an anodic center and its own concentric return. Each shunt lies in parallel with the diode. No control wire, backside return, shared mesh or implanted battery appears in this design. A separate optical projector addresses the cells. A cable may bring out individual nodes on **test witnesses** only.

The lower reference plane is the wet return surface, called zero height. The active face lies at zero or 35 µm. The simulated separation to the outer edge of the inner nuclear layer is measured from the return plane. At the reference 47 µm spacing the nominal raised face leaves 12 µm, while 37 µm leaves 2 µm. A protrusion or tilted die can exhaust this smaller margin. Reaching the target plane invalidates the assumed volume conductor.

Dimensions below describe the intended finished geometry. Radius and width are different columns. Shunt squares use an assumed final sheet resistance of 300 kΩ/□ and ignore contacts and corners.

| Variant | Sites | Pitch µm | Active Ø µm | Return radii µm | Height µm | Open radial width µm | Light area µm² per site | Shunt kΩ | Equivalent squares |
|---|---:|---:|---:|---|---:|---:|---:|---:|---:|
| F100 | 389 | 100 | 28 | 45–49 | 0 | 29 | 5,375.27 | 720 | 2.40 |
| F40 | 2,465 | 40 | 14 | 17–19 | 0 | 8 | 603.19 | 900 | 3.00 |
| P60 | 1,067 | 60 | 20 | 27–29 | 35 | 15 | 1,743.58 | 500 | 1.67 |
| P40 | 2,465 | 40 | 14 | 17–19 | 35 | 8 | 603.19 | 900 | 3.00 |
| P30 | 4,437 | 30 | 11 | 12–14 | 35 | 4.5 | 247.40 | 1,800 | 6.00 |
| P20 | 10,301 | 20 | 8 | 7–9 | 35 | 1 | 34.56 | 3,900 | 13.00 |
| S28 | 5,121 | 28 | 10 | 10–12 | 35 | 3 | 141.37 | 2,755 | 9.18 |

F100 is a geometric control. Its photodiode count, shunt, isolated returns and placement differ from clinical PRIMA. F40 and P40 form a matched test for the effect of elevation. The smaller P20 adds sites but leaves only a 1 µm wide modeled collecting band. S28 brings its ring farther in from the trench and keeps a 3 µm collecting band. Its dimensions and electrical targets come from this computational study.

Use the two radii in the return column as the inner and outer edges of the return, denoted rᵢ and rₒ. For active radius r, the nominal optical pupil spans radii r + 1 and rᵢ − 1 in µm. Its area is π[(rᵢ − 1)² − (r + 1)²]. The model treats each 1 µm guard as optically inactive. The real guard, shunt, oxide stack and metal routes need a scanned responsivity map. Light generated elsewhere in the tile can also reach the junction.

## 2 · Freeze the circuit before making masks

| Required connection | On the released die | Check on a witness |
|---|---|---|
| Central p⁺ node | Positive illuminated terminal to the active face | Kelvin p⁺ contact, diode polarity, center-to-electrode continuity |
| Local n⁺ node | N-type side and buried collection region of that tile to its annular return | Kelvin n⁺ contact, neighbor isolation, separate return probe |
| Amorphous silicon shunt | Center to its own ring only | Unshunted diode, isolated resistor, contacted shunt and complete pixel |
| Front and rear barriers | Block current through all unintended surfaces | Dry isolation, wet leakage, phase-resolved impedance, cross sections |
| Temporary plating path | Removed or isolated on every finished pixel | Compare interpixel resistance before and after removal |
| Rear reflector | Electrically floating, recessed from all edges and protected | Probe a dedicated mirror witness. Check leakage and stray capacitance to each node |

**Key conflict with the published process.** Huang et al. describe a vertical junction whose trench fill can conduct. An array with a shared return can take advantage of that. This study assigns a distinct negative terminal to each diode. The proposed flow adds a continuous insulating liner, breaks the buried n⁺ plane at the bottom of every trench and isolates all mouth residues after polishing. Evidence for the new trench, capacitance and passivation must come from fresh coupons.

### Drawing semantics

The GDS package represents intended material footprints and measurement targets. Final mask polarity, field bias, alignment marks, depth-dependent taper, process layers and resist tone require a foundry rule deck. The drawings alone cannot produce functioning photovoltaic pixels.

| Layer / datatype | Meaning | Action before committing masks |
|---|---|---|
| 1/0 | Hexagonal trench top, 1.70 µm | Union shared edges. Check vertex clearing, oxide liner and bottom width |
| 2/0, 3/0 | Active disk and local SIROF ring | Set electrical pad enclosures, lift-off and edge corrections |
| 4/0 | Pillar mold | Resolve resist taper, seed access, coating offset and minimum bottom opening |
| 5/0 | Rear release guide around die | Place a rear-alignment target. Confirm kerf, corner stress and edge seal |
| 6/0, 7/0, 8/0 | Tip, ring and flat active reveals | These match the wetted footprints. Design larger buried lands and smaller electrical vias separately |
| 40/0–45/0 | Registration, isolation and resistor witnesses | Add probe-pad connectivity after process selection |
| 50/0–54/0 | S28 shunt witness only | Bridge strip, separate buried terminal lands and two levels of openings. Independent process validation required |
| 90/0–93/0 and 99/0 | Boundaries, optical pupil, tile and annotations | Exclude from physical exposures |

Still to draw and verify are junction and contact masks, shunt routes, resistor terminals, vias, metal landings, dielectric openings, seed cutback, protection and carrier features, edge passivation and rear metal. Run mask-rule checks, extraction and circuit comparison with separate named nets per pixel. Test the layout against the mask shop's minimum widths, gaps and alignment convention. Obtain foundry sign-off before a fabrication run.

## 3 · Traveler for a proposed engineering lot

Use the **Inspection CSV** in the fabrication chapter to export a blank record for the selected variant and the calculator inputs. Record lot, wafer, die, wafer position, process revision, equipment, recipe identifier, before/after metrology, uncertainty, operator, disposition and raw-data path. The CSV holds calculations in a separate section, with measured-result cells empty.

The base flow follows the vertical-junction and shunt work of Huang and Shin. Butt et al. provide evidence for 3D electrode processing on prototypes. The fabrication drawings enlarge thin layers and project contact details onto a pixel diameter. Exact via and shunt routing remains open. The steps below are integration decisions. They require local equipment calibration and approved cleanroom procedures. Use the reported temperatures and film thicknesses for comparison. Process windows for this die remain unverified.

### A · Silicon and carrier collection

1. **Receive and map the wafer.** Specify p-type silicon on insulator with an n⁺ region adjacent to the buried oxide prepared before bonding. Target 30 µm device silicon and 0.50 µm buried oxide. Verify thickness uniformity, crystal and dopant specification, particles, flatness, edge exclusion and alignment marks. Include handle-wafer distortion and backside registration in the mask plan. Reject gross bow, bond voids or missing buried-layer traceability.

2. **Form the isolation trenches.** Pattern a hard oxide mask for deep reactive ion etching through the device layer. Aim for 1.70 µm at the top and approximately 1.20 µm at the bottom, as demonstrated on related devices [1]. The nominal depth-to-opening ratio is 17.65. Clear the buried doped layer to the oxide without punching through it. Record etched widths at the top, middle and base, taper, scallops, oxide-stop damage and footing. Section both straight spans and vertices. A retained silicon stringer connects neighbors.

3. **Create vertical junctions.** Diffuse phosphorus into the exposed walls while protecting the front face. Remove residual diffusion glass without compromising the buried oxide. Verify junction continuity to the buried n⁺ region, dose uniformity and oxide-floor integrity with cross sections, dopant profiling and diode witnesses. Use the observed device curves to update the dark current and ideality assumptions.

4. **Electrically isolate the fill.** Propose a conformal insulating liner before low-pressure chemical vapor deposition of polysilicon. The residual bottom opening is approximately the etched width minus twice the deposited liner thickness for a purely deposited conformal film. Thermal growth consumes some substrate, so use measured profiles for that case. Fill, planarize and remove all conducting residue at the mouths. Check for keyholes, stress, wafer curvature, polishing recess and neighbor leakage. Add a second dielectric-filled process split if the liner cannot survive polishing. A shared conductive path invalidates the simulated circuit.

### B · Contacts, shunt and optical films

5. **Define ohmic regions and finish high-temperature processing.** Use separate oxide openings and dopant steps to define the n⁺ return near the wall and p⁺ center. Keep lateral diffusion away from the opposite contact. Activate these regions before introducing the thermally sensitive shunt. Form the lower optical oxide. Record contact resistivity on Kelvin structures after metal and verify sign and shunt-free diode behavior.

6. **Pattern a thin-film shunt.** Start with the low-hydrogen doped amorphous silicon route reported in [2]. Their development used low-pressure deposition around 550 °C, then a contact anneal near 450 °C and plasma-deposited carbide around 350 °C. Qualify resistivity after the full thermal budget. Aim at 300 kΩ/□ after processing. Check for crystallization, plasma damage, contact barriers, humidity dependence and photoconductivity. The first-order design is R = R□ L/W + Rcontacts. A 1 µm wide ideal S28 strip would require 9.18 µm effective length without contact losses. Its 5 µm radial electrode gap means some length must pass below insulated metal or fold around the circumference. The separate strip witness tests one candidate path. P20 would require 13 squares in an even smaller tile. A photodiode-only witness separates leakage from resistor current.

7. **Open contacts and form titanium/platinum interconnect.** Contact the two ends of the resistor and the corresponding doped regions through separate vias. Keep the p and n networks separate apart from the diode and shunt. Verify Kelvin chains, optical registration, line width, metal adhesion and diode response before release. Include open and intentionally connected witness pairs to detect instrument leakage.

8. **Protect and reveal.** A candidate optical stack uses 50 nm SiO₂ and 230 nm amorphous SiC from [2] over clear silicon. Optimize again for the new substrate, shunt and rear reflector. Measure angular reflectance, wet-film thickness and step coverage. The film under an electrode needs a contact window to a larger metal land. Keep the intended wetted contact separate from the via geometry. Thin SiC defects tend to concentrate at surface features [5]. Include thicker barrier splits and measure both light collection and leakage. A single thin-film thickness offers no guarantee of long-term protection.

### C · Contacts with the surrounding medium

9. **Form the ring.** Define the independent annular return through a patterned adhesion film and sputtered iridium oxide film, abbreviated SIROF. Fabricate the central face in the same module for F100 and F40. Use wafer-scale deposition and lift-off witnesses, current transients, impedance spectra and optical microscopy to establish effective surface area. Record wet impedance at the actual pulse timescale. Flat variants now proceed to rear processing in step 15.

10. **Supply temporary plating current.** For the raised variants, cover the annuli and optical windows with a sacrificial protection layer. Open only the center lands. A proposed Ti/Au seed connects those lands to a wafer contact during plating. Use continuous test lines, protected areas and removable buses on dummy dies first. The cited gold-pillar work [3] demonstrates electroplating on connected structures. Removing this temporary path after plating preserves independent returns. A conducting path through the completed diode requires a different process and fresh qualification.

11. **Define the mold and plate the columns.** Pattern thick resist with openings wider at the top if needed for reliable clearing. Check the base after development and cleaning. Plate gold using a segregated post-silicon process. The **finished target is a 35 µm difference between the top of the ring and the top of the cap**. Subtract the measured pad, seed, cap and ring height offsets from the plating endpoint. Use a pattern-density matrix and dedicated witness bumps to map height, diameter, side angle and voids. Stop for edge mushrooming or tilted pillars.

12. **Coat the tips.** Remove the plating mold. Use a planarizing mask and controlled tip reveal. A prototype precedent used 40 nm titanium and 436 nm SIROF [3]. Recalibrate both layers and masking for this process. Verify cap adhesion and inspect wrap below the rim by sectioning sacrificial pillars. A skirt moves current below the intended source plane.

13. **Reduce shaft current.** Protect the return and optical surfaces. Evaluate a masked titanium dioxide coating on the gold while the temporary conductive path exists. Preliminary work [4] reports much smaller areal capacitance for the oxide than for platinum. The gold foot, cap junction and rough sidewalls need separate inspection. Use matching planar-tip, open-shaft and protected-shaft coupons. Compare responses at matched diameter and height. Treat any bare gold, unsealed seam or inconsistent side current as a process failure.

14. **Remove the bus and close the foot.** Remove sacrificial field metal and strip the temporary film under protection of completed surfaces. Develop a separate base-seal split, then verify that no part of the conductor or retained seed is exposed at the foot. A selective removal compatible with SIROF and the oxide side film remains an open integration problem. Sample dry resistances between adjacent rings and neighboring center electrodes before and after removal. Retest under immersion with the expected ionic path included in the measurement model.

### D · Release and bench packaging

15. **Thin from the rear.** Protect the front relief and support it on a temporary carrier. The cushion must clear the tallest measured cap. Keep load off the pillars. Remove the bulk handle mechanically and finish on the buried oxide with a selective silicon etch. Check bow, cracks, oxide loss and support-film residue. Verify that protecting the front has not peeled the coatings.

16. **Define the back and perimeter.** Pattern a floating Ti/Pt rear reflector behind the retained oxide. A 0.20 µm stack is a starting assumption adapted from [1,2]. A continuous reflector can still couple neighboring pixels capacitively. Keep metal away from the die edge and evaluate segmented and mirror-free witnesses. Align a rear release pattern on the carrier, clear streets and seal the rear and sides using a compatible low-temperature dielectric process before final debond and cleaning. Confirm edge continuity at the front/back overlap. Alternative ordering may be required to avoid bridge films across the release cuts. Record die outline, thickness, edge condition, warpage, mirror leakage and particles.

**16b · Assemble a removable bench mount.** Register the die to three optical fiducials in a nonconductive fixture. Grip a verified exclusion area only. Leave the light path, central electrode region and edges available for inspection. Check tilt with a surface map in the measurement frame. Keep mounting materials outside the test aperture. Record ionic contamination, background leakage and clamping distortion. Test the fixture without a device. A laboratory mount establishes no implant package qualification.

### E · Optical projector, power accounting and electrical measurements

17. **Register the projected video.** Use an enclosed optical bench with a calibrated 880 nm source, homogenizer, micromirror display, aperture, relay optics, beam sampler and monitor photodiode. Use a mechanical shutter independent of software, a blank output on missing synchronization and a hardware inhibit on stale frames. Leave protective interlocks and source handling to qualified optics personnel. This is a proposed test fixture for inorganic samples.

   - Record native frame timing, linearized image values, exposure, resampling, crop, angle, magnification and the projector-to-chip transform. Capture the pattern through the final window and fluid. Estimate geometric distortion and blur from slanted edges, subpixel spots, gratings, and the display black level. Retain those calibration images.
   - The simulation flashes for 9.8 ms every 40 ms. The nominal 25 Hz reference therefore has 24.5% duty. At 2 mW/mm² peak on a uniform 4 mm² square, incident full-field power is 8 mW during a flash and 1.96 mW time-averaged, or 78.4 µJ per frame. This bound applies to the illuminated square. Distinguish it from absorbed heat, source output, retinal dose and power deposited outside the die. Map spatial nonuniformity, overshoot and the worst stuck-on mode independently.
   - Verify the actual pulse envelope at the target. A micromirror using binary subframes can deliver the same average energy with a different current waveform. The ideal comparison assumes spatial intensity is held within each flash. Measure the real temporal sequence, repeat the diode integration with it and confirm inter-frame discharge.
   - Keep source-to-camera registration separate from the measured electrical image. An external encoder should buffer calibrated frames and log the exact projector states, timestamps, watchdog events and monitor trace. Compare all variants using the same optics, input normalization, waveform and transform.

18. **Map the field in a controlled bath.** Use a precision translation stage, temperature-compensated conductivity measurement, high-input-impedance differential amplifier, a scanning microprobe and a fixed reference in the bath. Inspect the probe aperture before and after. Record bandwidth, input capacitance, phase delay, digitizer range and coordinate uncertainty. Measure blank-bath pickup and photoelectric artifacts with no die present. Do not load the pixel through its temporary test connections.

   - Reference height to the local return plane. Survey die bow and highest protrusion first. Plan a clearance that includes probe size and stage uncertainty. A sampling point at 20 µm above the device surface works over a flat disk but could collide with a 35 µm pillar. Restrict scans to accessible fluid.
   - Map isolated sites, dark neighbors, simultaneous pairs and central and peripheral patches. Include exposed controls, shielded controls, a single forward pulse, a train to periodic state, alternating dark/bright frames and held-out movies. Include the complete recovery phase. Integrate current and record residual charge before the next frame.
   - First fit the measured fluid conductivity, actual container, return location and probe averaging in a bath calculation. A finite reference probe measures a potential difference. Subtract the predicted potential at that same reference position. Correct for response bandwidth and spatial averaging before assessing residuals. Compare measured current separately from the spatial kernel. Measurements in a uniform bath cannot establish transfer through a layered retina.
   - Predeclare independent specimens and held-out scan patterns. Report signed residual maps, peak timing error, charge error, normalized RMS voltage error, predicted and measured contrast and neighboring response ratios. Fit on a subset of wafers. Keep the remainder untouched until the model is frozen. Refit an effective coating capacitance only when excitation and recovery measurements both support it.

19. **Challenge durability and drift.** Before cycling, obtain a baseline for each die. Include dry retained references, dark immersion, illuminated operation and deliberately defective power-limited coupons. Track electrolyte temperature, pH, conductivity, reference condition, total frames, open-circuit voltage, electrode polarization, adhesion, leakage, reflectance and particles. Include thermal mapping in a separate illuminated fixture with blocked-pixel and no-die controls. Use direct thermometry and a heat-transfer model to distinguish electrical loss, light absorption and fixture heat.

   Use paired pre/post comparisons, destructive sectioning of representative failures, and an inspection log linking every result to a die position. A change in failure mechanism invalidates simple temperature-accelerated lifetime extrapolation. Barrier continuity over rough regions is a particular concern [5]. Stop the powered study on unstable leakage, coating damage, polarity reversal, loss of independent returns or unexplained heating. A complete implant program would separately require chemical characterization, biological evaluation, sterilization compatibility, sterile packaging, optical and electrical safety, lifetime and regulatory assessment. These are unresolved workstreams.

## 4 · Coupon plan and critical dimensions

| Test article | What to measure | What it can falsify |
|---|---|---|
| X/Y verniers | X and Y registration across the wafer after each critical level | A global overlay budget can conceal local distortion. A 50 nm nominal vernier increment does not establish measurement accuracy |
| Comb witnesses | Trench tops of 1.3, 1.5, 1.7, 1.9 and 2.1 µm. Section and measure inter-net leakage | Isolation can fail through the floor, liner or surface residue. The narrowest slot may close during refill |
| Sheet witness | Two-terminal meander and independent Kelvin/van der Pauw structures | Contact and corner resistance prevent direct extraction from an uncorrected meander |
| 19-site arrays | Center and perimeter height, cap overhang, tilt, aperture, adhesion and wet leakage | A single post can pass when array-density effects fail |
| S28 strip witness | Isolated lower lands and 1 µm bridge, via enclosure, I–V, optical loss and corrected resistance | This route may shade the pupil, leave too little terminal area or change the discharge constant |
| Extra split lots | Liner versus alternative dielectric fill, unshunted pixels, exposed and insulated test shafts, floating and segmented reflectors | Extrapolation from one stack or a common-return implementation |

The S28 strip is an isolated drawing. At 300 kΩ/□ a 9.183 × 1.000 µm clear span gives 2,754.9 kΩ before contact corrections. Film extends 1.25 µm under each end. The 0.60 µm square lower and upper openings exercise a candidate landing stack. The route projects onto about 2.12% of the nominal annulus. This is a geometric area loss if the strip is completely opaque under normal illumination. Optical loss depends on actual film transmission and field angle. Keep the electrode above the strip insulated except at the intended via. The full die does not yet contain this interconnect.

### Five independent checks in the fabrication panel

**1. Return overlap.** The distance from the outer ring edge to the top of the nearest isolation trench is m = p/2 − rₒ − 1.70/2. Use center shift δ and independent edge uncertainty b. At δ = 0.25 µm and b = 0.10 µm, m − δ − b is −0.20 µm for the six initial designs and +0.80 µm for S28. This flags overhang onto a filled trench. A physical short depends on the landing and dielectric. Rigid movement of a common mask leaves neighboring ring spacing unchanged. A conservative outward growth b on both edges leaves p − 2(rₒ + b) between rings.

**2. Window enclosure.** For sensitivity the panel tests a hypothetical 1 µm via centered under the ring. Minimum radial margin is (rₒ − rᵢ − 1)/2 − δ − b, using inward land-edge error. S28 retains 0.15 µm in this calculation. The smaller 0.60 µm openings on the S28 strip witness test a distinct layout. These scenarios combine signs independently and provide no wafer-yield estimate.

**3. Side current.** The model treats the shaft as perfectly insulating and uses a specific face capacitance of 6 mF/cm². The panel also tests 25 µF/cm² for TiO₂ and 240 µF/cm² for platinum from a preprint [4]. For a terminal radius r, shaft height h and SIROF skirt u, the geometric capacitance ratio is

Cwall / Ctip = 2 [u + (h − u) cwall / ctip] / r.

This assumes equal voltage across the films and uniform cylindrical coverage. Spatially distributed current and nonlinear electrochemistry require a new field solution. A 10% warning is an engineering prompt for that test. It has no clinical interpretation.

**4. Oblique projection.** At beam angle θ in the fluid relative to the die normal, a column projects a shadow equal to its circular cross section swept by h tan θ. A perfect, opaque 35 µm shaft begins clipping a 1 µm guard at approximately 1.64°. Compute the intersection with the nominal annulus and subtract the blocked fraction from the available photocurrent source. The mode excludes diffraction, refraction before the fluid, oblique-angle reflection, scatter, adjacent posts and film shadowing. The displayed 0–10° range avoids adjacent-post intersection for these dimensions. A real objective has a cone of rays. Integrate its measured pupil distribution before adjusting any transfer prediction.

| Design | Aspect ratio h / Ø | Tip nF | Wall / tip with TiO₂ | With Pt | TiO₂ plus 1 µm SIROF skirt | Annulus blocked at 5° |
|---|---:|---:|---:|---:|---:|---:|
| F100 | 0 | 36.95 | 0% | 0% | — | 0% |
| F40 | 0 | 9.24 | 0% | 0% | — | 0% |
| P60 | 1.75 | 18.85 | 2.92% | 28.00% | 22.83% | 1.98% |
| P40 | 2.50 | 9.24 | 4.17% | 40.00% | 32.62% | 4.07% |
| P30 | 3.18 | 5.70 | 5.30% | 50.91% | 41.52% | 7.90% |
| P20 | 4.38 | 3.02 | 7.29% | 70.00% | 57.08% | 25.04% |
| S28 | 3.50 | 4.71 | 5.83% | 56.00% | 45.67% | 12.62% |

A process concern for S28 is obtaining the desired distribution of current after coating. A 1 µm wrap would raise the wall-to-tip capacitance estimate from 5.83% to 45.67%. A separate 5° optical projection would reduce the estimated photocurrent source from 144.2 nA to 126.0 nA at the reference peak before the circuit loads it. The panel deliberately keeps these effects separate from the nominal video. Repeating the complete field and circuit analysis with measured geometries would be the next test.

**5. Residual bow and first contact.** A released die can approach a flat target at its edge while its center still has room. The [chip view](../geometry.md) resolves rigid relative tilt by site and azimuth. This test uses the same axial convention, takes the worst azimuth and adds a hypothetical quadratic height error. It can represent a residual height map measured after removing a best-fit plane. Let D be the center spacing, h the finished post height including the common fabrication error, R the largest site-center radius plus the active radius, and B the additional height toward the target at R. At radial position ρ the bow contribution is B(ρ/R)². The illustrated 0–10 µm range tests sensitivity only.

With uphill slope tan α toward the extreme tip, the minimum axial clearance is

**g = D − h − B − R tan α.**

The angle solving g = 0 is arctan[(D − h − B) / R] for positive initial clearance. The calculator assigns zero remaining tilt allowance if the parallel surfaces already intersect. This geometric test treats all columns as parallel and excludes local surface rotation, stress, irregular post heights and deformation of the target. Contact signals a failure of the assumed geometry. It does not predict injury or an allowable operating range. The nominal comparisons below set B to zero.

| Design | Extreme radius R, µm | First contact at D = 37 µm | First contact at D = 47 µm | Minimum gap for 0.50° tilt and D = 47 µm |
|---|---:|---:|---:|---:|
| P60 | 1,249.84 | 0.092° | 0.550° | 1.09 µm |
| P40 | 1,294.48 | 0.089° | 0.531° | 0.70 µm |
| P30 | 1,295.50 | 0.088° | 0.531° | 0.69 µm |
| P20 | 1,330.05 | 0.086° | 0.517° | 0.39 µm |
| S28 | 1,309.93 | 0.087° | 0.525° | 0.57 µm |

These geometric stress cases use the nominal 35 µm height. For S28, a 0.50° rotation consumes 11.43 µm of the 12 µm nominal gap. Adding 1 µm bow toward the target gives −0.43 µm clearance and invalidates the assumed spacing. The ideal lattice calculation and an independent scan of the nanometer-rounded site CSVs agreed on R to within 0.001 µm. For a real fixture, fit the relative planes from measured coordinates, preserve the height residuals of individual posts and map the local clearance with its measurement uncertainty. If any interval includes zero, the parallel-layer field model needs revision before comparison.

### Distributed side-current challenge

[Simulation results](sidewall.csv) · [Reproduction script](sidewall.py)

The geometric ratios above indicate how much surface participates electrically. They do not specify current flow. A separate simulation puts a linear blocking capacitor at each contact node of the axisymmetric finite element mesh. The center and shaft share a metal potential. The annular return is the second equipotential. Solution potential varies along both contacts. The solid occupies r below the specified radius and z below the tip, with the same six conductivity regions as the conductor study. The photodiode and shunt supply the current dynamically. The test uses one initially discharged pixel and omits neighboring posts.

This example uses S28, a 47 µm base gap, the finer mesh and the first 9.8 ms flash at 2 mW/mm². The voltage column averages the on-axis extracellular potential at z = 47 µm minus the potential at z = 117 µm during illumination. It is a field-exposure measure. All charge columns integrate the active pole during illumination. The wall fraction divides wall charge by total active charge. That denominator differs from the ideal wall-to-tip capacitance ratio.

| Wall | SIROF skirt µm | Beam | Total nC | Tip nC | Wall fraction | Mean drop mV |
|---|---:|---:|---:|---:|---:|---:|
| Insulating | 0 | 0° | 0.7412 | 0.7412 | 0.00% | 6.433 |
| TiO₂ | 0 | 0° | 0.7581 | 0.7115 | 6.15% | 6.243 |
| Pt | 0 | 0° | 0.8585 | 0.5229 | 39.10% | 5.020 |
| TiO₂ | 1 | 0° | 0.8272 | 0.5549 | 32.92% | 6.319 |
| TiO₂ | 0 | 5° | 0.6626 | 0.6219 | 6.15% | 5.456 |
| TiO₂ | 1 | 5° | 0.7229 | 0.4849 | 32.92% | 5.522 |

With platinum on the side, total forward charge rose by 15.8% while the target voltage fell by 22.0% relative to the insulated shaft. With a 1 µm SIROF skirt over the upper wall, a large share of current still leaves the post near the tip. Its effect differs from current spread down the entire shaft. The 5° rows attenuate uniform light by the computed shadow. They do not simulate the optical transfer of a full movie.

**Numerical checks.** For S28 test four spacings, six coating and illumination cases, and two mesh densities. Each other pillar design adds six tests at the reference gap, giving 72 solves. On the paired S28 grids the largest relative change in mean drop was 0.127%. The largest absolute change in wall fraction was 0.013 percentage points. The code checks voltage uniformity along each individual metal pole, conservation of charge across active and return surfaces through light and recovery, and agreement of the insulated reference with the distributed contact calculation when its CSV is present. These are numerical checks. The assumed capacitances, neglected Faradaic pathways and local tissue conductivities still require measurements.

**Reproduction.** In a checkout with the design study dependencies installed, run the Python module from the directory containing the spec, conductor, pixel and fab subdirectories. The script writes the 72 simulated results to sidewall.csv. For each design the browser panel uses only the 47 µm cases on the finest available mesh. The nominal replay remains unchanged.

```sh
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python -m fab.sidewall
```

To independently check the shadow calculation, let L = h tan θ. At a circular boundary of radius q ≥ r, the part of the swept shadow outside that circle is zero for L ≤ q − r. Otherwise let u = max[0, (q² − r² − L²)/(2L)], y = √(r² − u²), and F(q,y) = [y√(q²−y²) + q² asin(y/q)]/2. The area is 2[Ly + F(r,y) − F(q,y)]. Subtract the area beyond the outer optical edge from the area beyond the inner edge. Divide by pupil area. The browser integrates the same geometry numerically. Across 1,717 angle and height checks from 0° to 10° the largest observed absolute difference was below 0.00000018 in fraction blocked.

## 5 · Evidence needed before choosing a fabrication run

### Paired wafer experiment

Compare **S28 and P30** in the same runs. The [grating score across three spacings](../results/comparison.csv) gives S28 a lead of only 0.00479. In the [held-out movie comparison](../results/paired.csv) at 47 µm, P30 led S28 by 0.08649 on average. At 37 µm, S28 led P30 by 0.00859. These are different tests of the simulations. Neither compares manufactured devices. An experiment should be able to distinguish a real design difference from wafer position, angular response and assembly alignment.

| Phase | Paired comparison | What would change the choice |
|---|---|---|
| Isolated dry witnesses | S28 and P30 with separately accessible terminals, open and short controls, and the S28 strip | Evidence of bridging, incorrect polarity, excess dark current, or a shunt distribution incompatible with frame recovery |
| Wet material coupons | Nominal TiO₂ wall, Pt wall and intentionally varied cap reveal on matched post geometries | Measured charge and target drop move in different directions, or shaft transfer depends on pixel pitch |
| Small functional patches | S28 and P30 with matched central, adjacent and full-field patterns. F40 and P40 test post elevation at fixed pitch. P20 stresses the narrow pupil | Pair ordering changes with neighboring pixels, source eccentricity, beam angle or relative plane tilt |
| Full engineering dies | Paired placements under one calibrated projection, randomized replay order and alignment repeats | Optical and field variation across the die overturn the center-patch comparison or disagree with retained cases |

Place neighboring paired structures at wafer center, middle and edge. Alternate pair orientation and randomize which design comes first to separate spatial gradients from design. Use independent fabrication lots for process variation, separate wafers within each lot, multiple die pairs per wafer and repeated probe placements within each die. A coating change applied to an entire wafer is a wafer-level split. Pixels from a single die share a processing history. Estimate variance components in a pilot before choosing the number of independent lots for a confirmation run. Reserve some whole dies and whole movie clips until model fitting is complete.

Measure the optical collection map and dark and pulsed terminal response first. Fit the fixture's homogeneous conductivity and probe transfer on calibration structures. At matched input compare predicted and measured phase charge, charge remaining at the next flash and time-resolved potential differences at registered positions. Repeat from normal illumination to a 5° angle in fluid with the **same incident intensity at the sample plane**. Repeat with an independent alignment. A saline bench cannot directly measure the score in a layered retina. Use the observed parameters and their covariance to rerun the layered model.

For each paired difference, separate repeat placement uncertainty from the shared calibration error. In a locally linear model with parameter vector x and covariance Σ, propagate the difference s(S28) − s(P30) using variance JΣJᵀ, where J is the gradient of that difference with respect to x. For overlap, shadow onset or other nonsmooth boundaries, resample joint parameter vectors and repeat the full calculation. Retain failed structures and report their fraction separately. Resample independent lots and paired die positions, respecting the level of any coating split. Report clip-to-clip changes separately from manufacturing variability.

### Decision criteria

- Freeze the error budget and record instrument uncertainty before screening designs. Report wafer, die and within-die variation separately. Include failures and missing measurements in the denominator.
- Accept an electrically independent-pixel approximation only after measured current between nominally isolated nodes and field-map residuals are small relative to the predeclared allowable error in the comparison. If their uncertainty could change the ordering, report an unresolved comparison.
- Use the registered 3D geometry, optical map and fitted circuit to recompute held-out movie results. Compare a model including shaft current and any measured rear coupling. Keep raw data, calibration files and excluded trials alongside the analysis.
- A successful bench prototype can support a claim about manufactured geometry and electrical field fidelity. It cannot by itself establish retinal recruitment, visual acuity, chronic safety or patient benefit.

## Primary process references

1. [Huang et al., 2021. Vertical-junction photodiodes for smaller pixels in retinal prostheses. Journal of Neural Engineering 18, 036015.](https://doi.org/10.1088/1741-2552/abe6b8) Vertical collection, buried layer, sidewall doping, trench dimensions, contacts, anti-reflection stack and photoresponsivity.
2. [Shin et al., 2025. Amorphous silicon resistors enable smaller pixels in photovoltaic retinal prosthesis. Journal of Neural Engineering 22, 056017.](https://doi.org/10.1088/1741-2552/ae0522) Resistor material, thermal sequence, target sheet resistance, film stack and pulsed saline measurements. The design values here are simulation targets. Their reported measured values should not be attached to these seven variants.
3. [Butt et al., 2024. Three-dimensional electro-neural interfaces electroplated on subretinal prostheses. Journal of Neural Engineering 21, 016030.](https://doi.org/10.1088/1741-2552/ad2a37) Gold structures, thick-resist molds, tip coating and thinning on prototype wafers.
4. [Shautsova et al., 2026. Electrodeposited Biocompatible Coatings for 3D Electrodes on Retinal Prostheses. bioRxiv preprint.](https://doi.org/10.64898/2026.09.06.749620) Preliminary sidewall-coating evidence. The capacitances serve as sensitivity inputs.
5. [Lei et al., 2016. SiC protective coating for photovoltaic retinal prosthesis. Journal of Neural Engineering 13, 046016.](https://doi.org/10.1088/1741-2560/13/4/046016) Barrier stability, coating thickness and topography-related failure modes.
6. [Wang et al., 2022. Electronic photoreceptors enable prosthetic visual acuity matching the natural resolution in rats. Nature Communications 13, 6627.](https://doi.org/10.1038/s41467-022-34353-y) Pattern projection precedent. The present optical comparison uses a different array and an unvalidated circuit-to-vision mapping.
