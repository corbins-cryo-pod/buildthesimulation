# Which cells can we control by changing pulse order?

**Simulation Laboratory · 06 P · 14 December 2026**

Open Connected network → Rotate the groups. The nine views let you replay the experiments together or inspect each synthetic culture. The data package includes individual event times and schedules. All findings below are simulations starting from rest. No living preparation or fabricated device was tested.

## The design decision

**Carry the 128-site ribbon forward as a test platform. Put nearby contacts in different time slots.** With the same current templates, 32 selected cells per culture and four pulses, the distance-based assignment recovered 22 target hits and removed 31 unintended cells compared with simultaneous drive. All three cultures improved on both counts. Among those 96 requests, 92 qualified. Ten other cells still showed events, including two full responses. No complete 32-cell pattern was correct with this schedule.

The main test of scale gave a warning. Even hypothetical access to every individual cell left the last group vulnerable to preceding activity. At the shortest spacing tested, 97.07% of targets qualified while 99.31% of unrequested cells also crossed the event threshold. Optimizing target count alone would reward a nearly indiscriminate response.

The three starting networks supply three independent geometries for these comparisons. Replaying the same neurons or shuffling schedules does not supply new biological replicates. The study establishes neither a maximum for electrodes nor statistical independence.

## E6 · Does timing help a routed array?

Four double-sided 25 × 5 µm polymer ribbons carry 5 × 7 µm contact openings. The 128-site configuration has 16 sites per face at 20 µm pitch. The 64-site design has eight at 40 µm. The geometry, 2.5 µm finite-volume solution, grounded boundary return, 20 µm half-conductivity sheath and selected targets follow the [fabrication study](PALACE_FABRICATION.md). The supports overlap 113, 120 and 131 somas in cultures A, B and C. Those cells were excluded, and other processes were rerouted in the earlier model. This is a fixed geometric approximation to insertion and encapsulation.

All three schedules within each row of the table use identical targets, contact ownership and amplitudes. Each entry gives **hits / unintended cells / full unintended responses**, summed over three cultures. Simultaneous drive uses a single onset. Round robin uses the pre-existing list index modulo four. The distance rule favors separation between contacts active at the same time. Both four-group schedules use 1 ms intervals. The 16- and 32-target lists were selected from individually isolatable cells. Lists can differ by hardware configuration.

| Sites | Targets per culture | Together | Round robin | Distance rule | Exact runs with distance rule |
|---:|---:|---:|---:|---:|---:|
| 64 | 16 | 44 / 3 / 3 | 45 / 6 / 1 | 47 / 4 / 0 | 0 of 3 |
| 128 | 16 | 44 / 3 / 3 | 45 / 7 / 3 | 48 / 4 / 0 | 0 of 3 |
| 128 | 32 | 70 / 41 / 36 | 77 / 36 / 25 | 92 / 10 / 2 | 0 of 3 |

The smaller tests show the tradeoff. With 128 sites, all 48 selected targets responded across the three 16-target commands. Four extras still occurred, one more than with simultaneous drive. At 32 targets, eight of the ten extras lacked a soma event. A soma-only assessment would understate the remaining problem.

### Would any four-group split work?

For each culture and load we generated 4,096 balanced assignments, then chose the one minimizing the sum of 1 / (1 + d²) over pairs of targets sharing an onset. Here d is the closest distance in µm between the two targets’ assigned contact sets. The choice used geometry alone. Individual templates and their prior calibration were frozen. The comparison leaves joint reoptimization of currents and timings open.

After seeing the main result we added 12 balanced random schedules from a new random stream per culture at 128 sites and 32 targets. Entries below give **hits / unintended cells** per 32-target command.

| Culture | Together | Round robin | Random mean | Distance rule | Random ranges, hits / unintended |
|---|---:|---:|---:|---:|---:|
| A | 24 / 20 | 29 / 13 | 29.67 / 6.83 | 31 / 5 | 28–31 / 3–10 |
| B | 23 / 16 | 24 / 17 | 29.50 / 6.83 | 31 / 3 | 27–32 / 3–14 |
| C | 23 / 5 | 24 / 6 | 27.83 / 3.50 | 30 / 2 | 25–32 / 1–7 |
| Mean | 23.33 / 13.67 | 25.67 / 12.00 | 29.00 / 5.72 | 30.67 / 3.33 | 25–32 / 1–14 |

The distance rule matched or improved both outcomes against 29 of 36 shuffles. Four shuffles matched or improved both relative to the rule, including one tie. In culture C one shuffle reached all 32 cells with two extras. None of the 36 shuffles was exact. The advantage over ordinary random grouping is smaller than the advantage over simultaneous drive. The original list order makes round robin a particularly weak comparison here.

**Wiring implication.** The 32-target schedules used 53, 51 and 51 distinct contacts in A, B and C. The distance rule reduced peak simultaneous demand to 15, 14 and 14 sites respectively. The largest simultaneous count on a single face was 7, 4 and 6. Fixed per-face switching limits could rule out some schedules. The design still needs a route to each site. The 0.5 µA per-site simulation cap gives no evidence of electrode safety, compliance, charge transfer, yield or mechanical durability.

## D6 · Does the failure follow a particular group?

The next tests use hypothetical local sources beside each axon initial segment. **These are different devices and different denominators.** Five fixed groups of 1,000 targets per cube receive the previously corrected [timing study](PALACE_TIMING.md) currents. All 5,000 requests count, including three zero-current fits across the three cultures. Each rotation moves every group one position earlier, wrapping around the end. Each of 15,000 distinct requested neurons appears exactly once in each position. The initial order and four new rotations were compared with and without synaptic transmission.

| Position | Onset | Connected hits | Connected early | Other misses | Hits with transmission off |
|---:|---:|---:|---:|---:|---:|
| 1 | 0 ms | 14,883 | 0 | 117 | 14,866 |
| 2 | 1 ms | 14,714 | 153 | 133 | 14,714 |
| 3 | 2 ms | 14,541 | 308 | 151 | 14,559 |
| 4 | 3 ms | 14,219 | 534 | 247 | 14,404 |
| 5 | 4 ms | 5,144 | 4,380 | 5,476 | 14,247 |

Across the 15 culture-by-group comparisons, every group qualified only 313–367 times per 1,000 in last position with the network connected, compared with 940–959 with transmission disabled. Exactly 8,987 cells qualified at all four earlier positions and then missed in the fifth. With transmission off that number fell to 157. Among 9,785 first-to-last losses, 4,360 were early and 5,425 missed the full-response criterion without an early event. Only 46 cells gained a hit from first to last.

**What the axon did.** All 15,000 last-position targets had some detected event with transmission enabled. Counting full responses regardless of timing restored only 8,413, versus 14,863 with transmission off. An exploratory review of compartment times found that 5,076 of the 5,476 non-early misses (92.70%) crossed the main shaft threshold and later the tip threshold without a soma crossing. With transmission off the analogous count was 65 of 134. This is an observed combination of thresholds. It cannot identify spike origin, synaptic release or the direction of propagation with certainty.

### Moving the fifth pulse alone

We held the first four onsets at 0, 1, 2 and 3 ms in the original order. The event-time comparison checks agreement through 3.50 ms. This experiment uses one original group of 1,000 per culture in the final position, hence 3,000 final requests. The five rotations above cover 15,000.

| Last onset | Final hits / 3,000 | Early | Other miss | All hits / 15,000 | Unintended / 15,000 | Full unintended |
|---:|---:|---:|---:|---:|---:|---:|
| 3.5 ms | 2,335 | 331 | 334 | 13,997 | 14,136 | 4,904 |
| 4 ms | 1,021 | 864 | 1,115 | 12,697 | 13,989 | 4,358 |
| 5 ms | 8 | 2,187 | 805 | 11,683 | 13,905 | 4,085 |

Advancing the last pulse by 0.5 ms recovered 1,314 final hits and cost 14 fourth-group hits, for a net gain of 1,300. It also added 147 unintended cells and 546 full unintended responses. Increasing the delay to 5 ms left just eight final hits. Recovery at longer intervals remains untested.

### Changing every interval

| Uniform spacing | Target hits / 15,000 | Last hits / 3,000 | Unintended / 15,000 | Full unintended |
|---:|---:|---:|---:|---:|
| 0.5 ms | 14,561 | 2,846 | 14,896 | 6,462 |
| 1 ms | 12,697 | 1,021 | 13,989 | 4,358 |
| 1.5 ms | 9,647 | 2 | 12,165 | 2,553 |

At 0.5 ms the increase in full unintended responses over 1 ms was 2,104, larger than the 1,864 additional qualifying hits. At all three spacings, many extras were local or incomplete events. The table separates those from the stricter full count.

## C6 · What happens if one source is removed?

Five cells per culture were sampled without using their event outcomes. We drew one zero-based rank from each of the five sequences j + 20k below 1,000, with j from 0 to 4. The same sampled IDs appear at each load and in both network conditions. Each replay zeroed just one source and its two returns while preserving its requested status. We tracked its response and changes in other cells separately.

| Requests per culture | Synapses | Original hits / 15 | Any event after removal | Full after removal | Other cells changed score in |
|---:|---|---:|---:|---:|---:|
| 1,000 | On | 15 | 0 | 0 | 5 of 15 |
| 1,000 | Off | 15 | 0 | 0 | 2 of 15 |
| 5,000 | On | 12 | 15 | 3 | 12 of 15 |
| 5,000 | Off | 15 | 0 | 0 | 4 of 15 |

The three full responses after removal also passed the timing rule and were originally hits. The other nine original hits lost qualification but still had events. At the low load every sampled target went quiet, yet five removals changed the event status of at least one unrequested cell. The change column counts switches in another target’s hit status or an unrequested cell’s any-event status. It omits timing-only changes. The load comparison changes group size, membership, pulse count and calibration together. This small sample cannot establish a population rate.

## Model boundaries and next test

- Each 500 µm cube starts with 10,000 synthetic 123-compartment neurons and one million directed connections. The ribbon model retains 977,634, 976,055 and 973,810 connections after exclusions. The ideal source model leaves the cube intact and assumes the 3.5 µm virtual placement from the [access study](PALACE_IDEAL_ACCESS.md). No physical support occupies that space.
- Each command runs continuously from rest for 22 ms at 0.01 ms steps. A hit requires 0 mV at the soma, −20 mV at the main shaft and a later 0 mV event at the main tip, without a detected 0 mV event anywhere in that cell at or before the assigned onset. An extra is an unrequested cell reaching 0 mV in any compartment. A full extra additionally meets the soma, shaft and tip test. Exact means all requested hits and zero extras. A hit by itself cannot assign causality.
- The detector and release rule omit the initial 0.5 ms and include later stimulus intervals. This asymmetry can affect transient counts. The common endpoint leaves different observation windows after each onset. Cyclic rotations preserve much of the predecessor order. Turning off transmission removes both excitation and inhibition. The effect depends on modeled network history, but its biophysical mechanism remains unresolved.
- **Next decisive comparison.** Freeze the geometry rule and compare it against balanced random schedules and joint current optimization on new target lists and whole held-out cultures at matched latency and driver limits. Include both arbitrary and individually reachable target lists. Count unreachable cells against coverage. Track complete commands, axon-only events and every unintended response. In parallel, repeat the position controls with equal detection windows, separate excitatory and inhibitory effects, and vary starting activity.
- For statistical independence, randomize individual inputs over repeated backgrounds, estimate effects on every monitored output and bound residual dependence conditional on command and state. Name error tolerances before evaluating held-out trials. Physical electrical and biological validation remains separate.

## Reproduction

There were 159 new network simulations. The breakdown was 24 additional rotations, 6 uniform-spacing changes, 6 last-onset changes, 60 single-source omissions, 27 array replays and 36 random array schedules. We reused 12 corresponding 22 ms baseline runs and compared nine simultaneous ribbon runs against earlier 15 ms records. The nine reference comparisons do not increase the replication count.

Start with the working directories generated by the [access](PALACE_IDEAL_ACCESS.md), [timing](PALACE_TIMING.md) and [fabrication](PALACE_FABRICATION.md) studies. Preserve the fabrication field bases, challenge plans, tissue geometry and status files. Use the same toolchain and a fresh output directory. The solver resumes existing event files by name.

```bash
J=scripts/active-culture/order
bash "$J/run.sh" /tmp/access /tmp/timing-run /tmp/film-study /tmp/order-run
python "$J/report.py" /tmp/timing-run /tmp/film-study /tmp/order-run Order-Data.zip
python "$J/offline.py" Order-Lab.html
node "$J/movie.cjs" . Order
node --test tests/palace-*culture.mjs
```

The offline builder optionally accepts Timing-Lab.html as a second argument to embed earlier studies. Movie rendering requires Node, @napi-rs/canvas, Python fontTools and FFmpeg. Open the study from the network or timing page at the /network/order/ route.

The data package supports independent reanalysis without rerunning the solver. It does not include the upstream finite-volume bases. The five summary tables are commands.csv, positions.csv, paired-neurons.csv, source-omissions.csv and ribbons.csv. The latter includes all 36 random schedules. The file results.json carries the same outcomes with target IDs, membership, contact indices, paired counts and event histograms.

- Seed folders 386721, 410317 and 527119 correspond to A, B and C. Their base subdirectories contain prior inputs and reference events. The new schedule lists use integer 0.01 ms ticks. Single-source schedules retain the original request and replace the selected amplitude with zero. The last350 and last500 schedules include empty time slots. Use positions.csv for the actual onset in ms.
- Raw event tables use one-based neuron IDs and zero-based time slots. The omission summary uses one-based slots. The body, shaft and tip columns use −1 for absent events. First, branch and distal use zero. Silent nontargets are omitted. The ribbon contact map uses zero-based indices into the 256-site master layout. The raw geometry is documented in the fabrication study.
- The verifier checks target identity, membership, current equality, missing-source identity, raw event summaries, absence of detected events in excluded cells, and agreement with the earlier ribbon records up to 15 ms. The cache reuses a field only within a single tissue when every nonzero source ID and amplitude agrees in order.
