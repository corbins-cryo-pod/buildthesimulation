# Neuron validation in the Simulation Laboratory

## What to try

- Open **Neuron validation** from the laboratory toolbar, the Laboratory Menu or the operator panel on the active MultiClamp 10-01 bench. The direct route is `/simulations/crystal-palace/validation/`. It works without WebGL. The dialog deep link is `/simulations/crystal-palace/?experiment=validation`.
- In **Recorded cell**, inspect sweep 15. The orange recorded trace fires once, while the reconstructed branched model misses this event. Switch to sweep 58 to see equal event counts with different timings. Toggle traces, drag the time cursor or rotate the morphology. **Project cell in atrium** adds a manipulable copy of the selected cell's reference morphology. It is a static reconstruction even when comparing a soma-only simulation.
- **Current clamp** accepts a rectangular stimulus on any of the 16 published human cortical models from the existing registry. Change the time step or compartment length and run again to check the event count. A worker runs each solve and can be cancelled. One comparison can be saved locally. Export the actual traces as CSV, the result with settings as JSON or the ideal simulated voltage in volts for the Digidata 10-02 waveform importer. This path bypasses the headstage. The amplifier's separate passive test circuit is unchanged.
- **Array test** starts with a computed four-command reference. The Device foundry now opens the existing four-contact simulator at `/simulations/microfabrication/`. Release a design at step 10 and select **Test on neurons**. In the workstation run **Test four commands**. Saved or downloaded microfabrication-1 recipes can also be loaded explicitly. Array test accepts only this four-contact model. Other foundry routes and the cuff experiment have separate formats.
- **Joint trials** accepts simultaneous observations on desktop or mobile. Download the synthetic illustration or supply a CSV. No trial data are sent to a server. Exported trial summaries contain condition names and aggregate counts.
- **[Axon propagation](PALACE_AXON_PROPAGATION.md)** replays or recomputes the four commands on three traced axons and adds a separate soma control. The screen includes probe timing, uncertain events, tip counts and matched height controls.
- In XR the first three experiments and Axon propagation use a controller panel with a subset of controls, including the saved fabrication handoff, solver and projector. Use desktop for files, numeric entry, trial statistics and exports. Returning to a workstation in this tab retains the session. Local saves require storage on the same browser and origin.

## Recorded benchmark

The [Allen Cell Types Database](https://celltypes.brain-map.org/experiment/electrophysiology/571654895) is the source of the biological traces. For specimen 571654895, the [NWB download](https://api.brain-map.org/api/v2/well_known_file_download/618228920) has SHA-256 `6f03d3f64902cc538dfe4885d3e08c040bbe6aa88604ab1f235a68526faed479`. See [active model](ACTIVE_MODEL.md) and [cell library](CELL_LIBRARY.md) for the model sources and license terms.

The extraction checks the specimen, units, sample clock and stimulus shape. It keeps only the main step with 20 ms before and 47 ms after each short stimulus, or 100 ms on each side of a long stimulus. It excludes the preliminary check pulse. Recorded voltages are in mV rounded to four decimal places. Long sweeps use every fifth original 50 kHz sample without filtering. The adjusted view applies the fitted −14 mV junction offset to the recorded voltage. The as-recorded view omits it. This selection changes measured event timing and voltage error. Neither view shifts model voltages. The bias current from each acquisition is added as a constant in the model.

Start the model at −80 mV and condition it for 100 ms at holding current and 34 °C. The default integration step is 5 µs, with a nominal 40 µm maximum compartment length. The JavaScript and native NEURON implementations share morphology and fitted parameters. The isolated soma keeps the soma area and channel densities, removing the dendritic and axonal loads without refitting. It is a sensitivity comparison. Only one cell has matching recordings in this workstation. Training overlap is unknown.

| Sweep | Step (pA) | Width (ms) | Recorded events | NEURON | Web | Isolated soma | Masked RMS (mV) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 15 | 1050 | 3 | 1 | 0 | 0 | 1 | 8.29 |
| 14 | 1000 | 3 | 0 | 0 | 0 | 1 | 3.62 |
| 12 | 1200 | 3 | 1 | 0 | 0 | 1 | 6.33 |
| 68 | −30 | 1000 | 0 | 0 | 0 | 0 | 2.90 |
| 41 | 100 | 1000 | 0 | 0 | 0 | 12 | 9.17 |
| 51 | 120 | 1000 | 3 | 3 | 3 | 25 | 9.59 |
| 54 | 120 | 1000 | 2 | 3 | 3 | 24 | 9.23 |
| 58 | 160 | 1000 | 12 | 12 | 12 | 43 | 10.22 |

These eight selected sweeps describe one cell. No inference about a population is warranted. The observed count matches 5/8 for the branched model, including three silent sweeps. For sweep 58, latency is 87.65 ms measured and 63.88 ms modeled. On sweep 15 the event mismatch persists with 2.5 µs and 20 µm, separately and together.

An event is a sampled somatic upward crossing of −25 mV from onset through 10 ms after offset, interpolated with a 2 ms refractory interval. Rate and the last/first interspike interval ratio use only events during the step. The baseline uses the previous 20 ms. The apparent resistance and first 63% crossing use the late response to long negative steps without spikes. Biological RMS excludes 2 ms before through 5 ms after detected crossings in either trace. The full-window numerical RMS uses every retained sample. Maximum web vs native RMS is under 0.0001 mV at saved precision.

## Two different questions

**Addressability.** The recipe is checked and rasterized again with the existing 2 µm process model. The test rejects blocked release, opens, shorts, covered sites and exposed routes. Trace resistance is reported separately. Current is uniform across exposed squares. A homogeneous infinite 0.3 S/m conductor, distant return and superposition supply extracellular potentials along the cells. Each soma lies over its assigned contact in XY. Each morphology is translated in Z to the specified minimum arbor gap. The three reconstructions are uncoupled and can overlap. The fit uses a synthetic 60 µm axon stub. No network, passing axons, electrochemistry, anisotropy, tissue boundaries, compliance or safety model is included.

A, B and C use specimens 571654895, 601927090 and 508378649 over E02, E03 and E04. Starting each command from the same conditioned state, E02 and E03 are off or active. The reference uses 20 µA per active contact, 10 µm gap and a 200 µs negative phase, 100 µs gap and 200 µs positive phase at 1 ms. The 15 ms window reports the first local crossing independently. A positive somatic outcome requires an upward −25 mV crossing, a nonnegative peak within 3 ms and recovery below −40 mV. An incomplete event is marked with a question mark.

Requested ABC patterns 000, 100, 010 and 110 produce 000, 010, 010 and 010 in this model at both 5 and 2.5 µs. The pair is not independently addressable under these settings. This screen cannot establish propagation, biological selectivity, or an operating setting for physical hardware.

**Conditional association.** Use one CSV row per simultaneous observation, with unique trial IDs within a fixed stimulus and state. Header `condition,trial,A,B,C`, example `fixed01,1,1,0,0`. Use binary responses and simple IDs. The importer accepts up to 5 MB, 100 conditions and 100,000 rows. For each group, display every ABC count and Δ = P(AB) − P(A)P(B). With independent identically distributed repeats within a group, the three probabilities each have Hoeffding radius sqrt(log(6/0.05)/(2n)). Combine their clipped endpoints monotonically for a conservative per-condition 95% interval. No across-group correction is made. A range spanning zero is inconclusive. A quiet cell is compatible with Δ = 0. Establishing useful independent control also requires reliable individual commands, checks for unwanted responses and an a priori tolerance on residual dependence.

## Reproduce

From the repository root with Node 24, run the following. The committed windows and replays suffice for the page, build and tests.

```sh
npm ci
node --test tests/palace-validation.mjs
npm run dev
```

To regenerate all fixtures, use Python 3.12, h5py 3.16.0, NumPy 2.3.5, NEURON 9.0.1 and a C/C++ compiler. Compile the original mechanisms outside the repository. The native step uses the existing SWC and Allen fit. The native reference never reads a JavaScript solution.

```sh
mkdir -p ../native
curl -fL https://api.brain-map.org/api/v2/well_known_file_download/618228920 -o ../618228920.nwb
root="$PWD"
(cd ../native && CC=gcc CXX=g++ nrnivmodl "$root/scripts/cortex-active-mechanisms")
export CORTEX_ACTIVE_MECHANISM_LIBRARY="$PWD/../native/x86_64/libnrnmech.so"
python scripts/palace-validation-native.py ../618228920.nwb
node scripts/palace-validation-replay.mjs
node scripts/palace-validation-array.mjs
node --test tests/palace-validation.mjs
```

The first two generation scripts also accept sweep numbers after their required arguments. Mechanism library paths vary with platform. The public page loads only the requested sweep and its replay. Larger live simulations take longer and depend on available CPU time.
