# Crystal Palace BNC inventory

This is a virtual instrument register and model-coordinate audit. A bayonet
connector mating in the Palace does not establish safe or useful real-world
electrical compatibility. The notebook must distinguish a matching connector,
a supported virtual waveform/trigger, and real instrument behavior. These are
three different claims.

## Register coverage

All **199** station records have a connector audit entry, separating sources,
known hardware and unknowns. **26** documented models have at least one BNC
interface, **23** expose a documented other connector for the audited function,
**149** remain unresolved, and **1** is an original virtual training panel.
Unresolved is not a negative hardware claim. A complementary BNC interface
can exist elsewhere on the same cabinet. The full current ledger and totals
live in `src/lib/crystal-palace/bnc-port-catalog.js`.

- **108 standalone geometry anchors:** where the separate device GLB has enough
  shape and source evidence, the inventory can identify an actual modeled
  mouth, not just its serial/name.
- **115 detailed Palace endpoints across 16 devices:** calibrated against the
  actual `equipment-grab/cell-*.glb` children. Some have no simulation behavior.
  Eleven directly registered rear connectors and eight reconstructed front
  connectors (Doric and HEKA) require Detailed geometry.
- The **passive patch** uses the 33622A source, 465B oscilloscope, and SR560
  preamplifier. The closest connector vertices for this cohort were less than
  1.9 mm from the detailed mapped mouth and less than 6 mm for the test ports
  in the shared low-detail overview. Other low-detail meshes may omit individual
  rings, even where the point is present in the late-loaded full detail model.
- The Gamry and N5247B rear jacks are aligned to Detailed mode for placement.
  The Thorlabs LEDD1B also has one room-only MOD IN mouth. The separate
  connector teaching panel has no accepted live-jack alignment in the Palace.

## Evidence to preserve

- [Tektronix 465B instruction manual](https://www.tek.com/en/manual/465b-instruction-manual):
  front CH1 and CH2 inputs, separate external trigger inputs, rear gates and
  monitor. Don't substitute the DM44 layout. [Tektronix 6 Series B service
  manual](https://www.tek.com/en/sitewide-content/manuals/6/s/e/6-series-b-mso-service-manual)
  identifies rear BNCs; the TekVPI channel centers are not indexed as generic
  passive sockets here, and optional generated output is omitted.
- [Keysight Trueform user's guide](https://www.keysight.com/content/dam/keysight/en/doc/gate/service-manuals/9018-03714.pdf):
  the 33622A’s rear external trigger can be configured as input or output.
  Sync marker output is not an acquisition channel. The [Keysight E4980A
  user's guide](https://www.keysight.com/zz/en/assets/9018-05655/user-manuals/9018-05655.pdf)
  keeps the four-terminal-pair inputs/drives separate from an external trigger.
  The 1.85 mm [N5247B front test ports](https://www.keysight.com/br/pt/assets/7018-05185/configuration-guides/5992-1465.pdf?cc=US&lc=eng)
  are not BNCs; its [rear trigger and reference
  BNCs](https://helpfiles.keysight.com/csg/NA520xA/Rear_Panel/XRtour.htm) are real.
- [SRS SR560 manual](https://www.thinksrs.com/downloads/pdfs/manuals/SR560m.pdf):
  A/B floating inputs, distinct 50 Ω and 600 Ω output jacks, and blanking rather
  than trigger-based scope acquisition. The [SR860
  manual](https://www.thinksrs.com/downloads/pdfs/manuals/SR860m.pdf) likewise
  distinguishes measurement, current, digital trigger and reference families.
- [Digidata 1550B guide](https://www.moleculardevices.com/sites/default/files/en/assets/user-guide/dd/cns/digidata-1550b-user-guide-5040237c.pdf)
  separates acquisition AI from hardware telegraphs and digital outputs.
  MultiClamp primary/secondary outputs are voltage monitor paths, not bare
  electrical access to the modeled cell. A modeled jack alone does not
  transfer the existing dedicated instrument simulation into the Palace.
- The [RHS M4200 guide](https://intantech.com/files/Intan_Stim_Recording_Controller_user_guide.pdf)
  shows real BNC auxiliaries and distinct Stim SPI headstage connectors. The
  [Gen 3 Acquisition Board specification](https://open-ephys.github.io/acq-board-docs/Hardware-Guide/How-it-works.html)
  shows the clock output separately from dedicated external I/O board endpoints.
- The [PM100D manufacturer catalog](https://www.thorlabs.us/catalogpages/Obsolete/2025/PM100D.pdf#page=4)
  identifies SMA analog output. The [ORCA Flash4.0 V3 exact specification](https://www.hamamatsu.com/jp/ja/product/cameras/cmos-cameras/C13440-20CU.html)
  also identifies trigger SMA. Do not enable nearby coaxes from a silhouette or
  an adapter photo.

## Coordinates and tests

`position` is the connector mouth center in the standalone GLB, +Y up. For
a mounted Palace instrument use `stationPosition` in station
`equipmentBasis` (then the station’s live transform). The normal is the outward
plug axis. A connector documented but absent, moved in an unregistered variant,
or non-BNC cannot become a target by guessing at a rendered instrument face.

`node --test tests/bnc-port-catalog.mjs` checks completeness against the 16
zones; traces per-port identity, role and signal class; and reads actual
standalone and room meshes to verify connector proximity. Circuit-level load and termination behavior, RF performance, complete
electronics simulation, and physical hardware verification are outside the
scope of this inventory.

## Using the Palace patch bay

Choose **Patch BNC cables** under **Interaction** (desktop) or **Interaction
modes** (VR). Select an open jack to seat one plug and pick up the free end.
Aim at another open jack and select again to seat it. Select a plug to
unpatch it. For closely packed controls, the desktop **BNC patch panel**
offers the same mapped jacks with readable instrument names and directions,
plus a virtual Keysight-to-Tektronix test patch. The panel shows the sampled
receiver waveform, and active CH1/CH2 demo signals can appear on the
modeled Tektronix 465B screen. The canvas and panel share
the same cable state, saved locally on the browser/headset.

Mechanical mating, compatible signal type, and an active simulated signal
are separate. The example drives a generic virtual test waveform, not a
verified transfer function or a real instrument. Matching connectors and
directions here are not clinical or bench hookup instructions. Unknown or
not-yet-aligned jacks do not become clickable.
