# Crystal Palace • Passive cable experiment

**Model revision** `atlas-passive-v1`

**Question** How does the peak positive membrane polarization of one synthetic cable compare with the strongest of the other 20 when the contact layout changes?

The output is a calculated voltage in a hypothetical linear system. There is no model of spikes, recruitment, propagation of action potentials, recording quality, injury or long-term tissue response. The control values are virtual experiment parameters. They carry no safety or clinical interpretation.

## Read the result

The score for a fiber is the largest positive change in membrane potential across its sampled axial positions and times, measured from rest in mV. Its trace follows the **same axial node** throughout the run. Two traces can peak in different places or at different times. The strongest other fiber is the one with the highest score after removing the selected target. An exact tie uses Atlas order. With zero drive every trace is flat and no other fiber stands out.

Changing only the target relabels the comparison. The field and all 21 traces remain unchanged. Doubling current or halving conductivity doubles every voltage in this linear model. Either change alone leaves the relative ranking unchanged. A change in geometry, return path or pulse width can affect the ranking.

The field map represents extracellular potential relative to infinity during the source step. It samples the centers of 128 × 128 cells in a 320 µm square centered on the z = 0 plane. Each map uses its own maximum absolute potential for color scaling. The time traces represent membrane polarization. The two quantities differ in both meaning and time course.

## Geometry and assumptions

Positions come from the same [section definitions](../src/lib/crystal-palace/neural-atlas-geometry.js) that draw the Atlas. Transverse dimensions are in µm, with positive y downward. The center of each drawn fiber extends along z from −1200 to +1200 µm. All cables share the same passive parameters to isolate the geometric effect. Display radii enter the overlap check only.

| Layout | Cathodic contact | Assigned return |
| --- | --- | --- |
| Surface cuff | C1 arc | R arc on the opposite flank |
| Intrafascicular | C1 segment on the ribbon | At infinity |
| Sieve | C1 arc around one opening | At infinity |
| Microchannel | C1 on the left wall | At infinity |
| Microchannel with opposing contact | C1 on the left wall | C2 on the right wall |

A second contact in the Atlas is unassigned. This experiment gives it a return role. Comparing either microchannel layout with the other changes the return path. Fiber identities across sieve or microchannel layouts express assumed routing, with no simulated regrowth.

The surface cuff rotates C1 and its return together about the section origin, keeping the fibers fixed. A positive angle turns clockwise in the drawing. The Atlas orientation is 0°, and −180° and +180° describe the same placement. Other layouts use 0°. After rotation the horizontal offset translates C1 alone along the drawing’s x axis. This sensitivity probe can move a contact away from its support.

Distance means the closest point from a fiber center to the exposed C1 stroke, accounting for its round end caps. If that distance is smaller than the drawn fiber radius, the two projected shapes overlap. For example, A13 overlaps the default intrafascicular contact. The numerical calculation stays finite in this case. Treat that layout as geometrically conflicted. A clear projection alone cannot establish feasibility.

## Field and cable calculation

Each contact lies in the plane z = 0. The model divides the contact centerline into equal intervals of at most 2 µm, then assigns equal current to each chord midpoint. Current is negative at C1 and positive at any local return. A return at infinity contributes zero potential. The field uses a homogeneous isotropic infinite conductor, with the drawn stroke radius as a regularization length.

$$
V_e(\mathbf{p}) = \frac{1000}{4\pi\sigma}
\sum_j \frac{I_j}{\sqrt{\|\mathbf{p}-\mathbf{p}_j\|^2+r_j^2}}
$$

Here current is in µA, lengths are in µm, conductivity is in S/m and the result is in mV. The smoothing bounds the near-contact potential. It is an assumed current distribution. The calculation excludes shielding, conduction boundaries at channel walls, anisotropy, electrode impedance and mutual interactions between cables.

A single rectangular source step starts at zero and ends at the chosen width. The passive cable equation for membrane change from rest, with intracellular potential change equal to the sum of membrane and extracellular changes, is

$$
\tau\,\partial_t v = -v + \lambda^2\partial_{zz}(v + V_e).
$$

The synthetic constants are τ = 0.5 ms and λ = 120 µm. Intracellular axial current vanishes at the sealed ends. Symmetry around z = 0 permits a half-cable calculation with mirrored boundary nodes. The implementation uses a centered second difference with spacing 2 µm and implicit Euler with a tridiagonal solve. There are 40 steps during the drive and 40 after release, ending at 1 ms. Sample spacing changes at release. Use the returned time array when plotting or interpolating.

## Following a specimen through Foundry

Open **Nerve experiment → Foundry** at the desk or **Specimens → Foundry** in the headset. Create a specimen or choose one from the tray. The desktop **Open in Device foundry** link opens the same notebook at `/simulations/foundry/specimen/`. Use the same browser profile and site origin. A separate reference workflow has its own demonstration design.

| Review | What is saved | When to repeat |
| --- | --- | --- |
| 01-01 · Mask console | The drawing placement, source path length and width. The first review freezes the contact layout. | When the cuff angle or C1 shift changes. A change in design or return configuration after fabrication starts a new specimen. |
| 05-02 · Clearance | The nearest fiber and signed projected gap, reconstructed from the saved placement. | After a new mask review. Only a clear placement completes this inspection. An overlap stays in the history. |

For an in-room entry, choose **Visit** and select **Review** on the instrument's operator panel. Confirm the review there. The panel must still be active for that instrument and the same specimen and placement must be selected. A desk or Foundry page entry records its own origin. A visit alone never records a check. None of these actions inserts a fixture, replays an equipment action or connects a BNC cable.

The drawing represents the synthetic section at z = 0. C1 length is the sum of its centerline segments. Width is twice its drawn radius. The minimum gap subtracts each fiber's drawn radius from its distance to the C1 surface. Negative values mark projected overlap. This review does not measure instrument output, check every fabrication constraint or certify the geometry. The eight-character drawing key is a visual aid. The model version, design, return configuration, angle and shift determine the placement. The two half turns are equivalent. The short key now hashes the normalized placement fields and model revision directly. Earlier versions included floating-point path samples and could produce different keys on different browsers. When checking a previously exported drawing, match the full specimen ID and placement fields. Existing notebook entries load without migration. Electrical settings and target selection leave geometry unchanged.

The original **Fabricate** and **Inspect** controls remain available for exploratory runs, including diagnostic overlaps. The specimen stage records the original milestone. The Foundry status describes the current placement. Each run remembers how many checks existed when saved. Later reviews cannot retroactively certify earlier runs.

### Export and restore

**Drawing SVG** saves the current section with the specimen ID, model revision, scale and placement. **Specimen JSON** includes only the selected specimen, its review history and its own runs and notes. Open **Notebook → Import notebook** to bring that file to another browser. The complete notebook export is still available. Both files use version 1. Older notebooks load with no implied station reviews. Imports validate the event order and regenerate geometry and model results. Recorded origins and dates are user-supplied history, without authentication.

The local notebook holds up to 64 checks per specimen, 96 specimens and 384 runs within 1 MiB. If a warning says the copy is in memory, export it before leaving. Browser Back restores a changed, readable notebook without replacing a local fallback copy.

## Numerical checks

Run `node --test tests/research-model.mjs` from the repository root. The tests check geometric correspondence to the Atlas, exact zero input, linear scaling, symmetry, far-field cancellation, a closed-form line integral and an independent discrete cosine-mode solution of the sealed cable.

At the default test settings of 1 µA, 200 µs, 0.3 S/m and zero offset, the strongest other fiber for A09 is A10 at both orientations below. Turning the cuff 30° counterclockwise reverses their peak ranking. The margin is the target peak minus the strongest other peak.

| Cuff angle | A09 peak (mV) | A10 peak (mV) | Margin (mV) |
| ---: | ---: | ---: | ---: |
| 0° | 1.786 | 3.215 | −1.429 |
| −30° | 2.852 | 1.856 | +0.996 |

At −30° the finer calculation preserves the ranking and changes both listed peaks by less than 1%. At the default orientation, halving spatial, time and contact quadrature steps together changes each of 105 sampled peaks across the five layouts by less than 3% relative to the finer run. These numerical regression checks apply to the specified inputs. Other configurations require their own checks. The implementation exposes `simulateRefined(setup)` for that comparison.

## Background

- [Passive cable formulation and sealed-end boundary conditions](https://pmc.ncbi.nlm.nih.gov/articles/PMC4869512/) in *Neuronal coupling by endogenous electric fields*.
- [Homogeneous conductor and line source approximation](https://pmc.ncbi.nlm.nih.gov/articles/PMC12101670/) in *BlueRecording*.

These references provide the mathematical background. The geometry, regularization, cable constants and comparison metric are specific assumptions of this experiment.
