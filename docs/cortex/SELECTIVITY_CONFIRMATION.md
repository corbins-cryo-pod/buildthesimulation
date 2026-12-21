# Prospective test of extracellular selectivity

**Current status — blocked.** The [plan](../../public/simulations/neuron-selectivity/verification/phase-2/confirmation-plan.json) contains no paired measurements, verified acquisition sites, accepted sample sizes, error thresholds or expert approval. It cannot authorize outcome access. The [three-cell study](SELECTIVITY_VERIFICATION.md) tests numerical consistency. The separate intracellular development experiment tests somatic excitability. Neither supplies independently measured responses to the modeled extracellular command.

## Before collecting outcomes

1. Resolve the numerical discrepancies on the same model. Freeze the cell model, parameters, code and numerical verification record in a versioned bundle. Enter its SHA-256 as `modelSha256`. Require a documented passing numerical screen.
2. Have a custodian reconcile preparations, donors and acquisition sites across all prior exposures, future fitting, exploratory work and confirmation. The template seeds the exposure inventory with all 16 prior Allen specimens and nine preselected development specimens from [the split](../../scripts/selectivity-phase2/split.json). Their 21 distinct donor identifiers protect against reusing a different specimen from the same donor. Count a preselected development specimen as unavailable even if its data extraction fails. The four unopened intracellular reserves remain separate. Their source alone cannot establish an independent acquisition site.
3. Reserve complete donors and sites before fitting. The `exposed`, `fit`, `explore` and `confirm` lists each require records with a unique preparation key and consistently assigned donor and site aliases. Repeated preparations from a donor or site stay in one partition. Use one common alias registry across studies. A database label does not identify the recording facility. Keep reidentification keys, personal information and all confidential data out of the public repository.
4. With a neurophysiologist, set a minimum number of donors and sites, minimum pairs per preparation, the four maximum error rates and maximum target timing error. Predefine the recording preparation, known positions and tolerances, paired commands, artifact handling, label quality, blinded adjudication, sample-size rationale and uncertainty analysis. Specify how the measured waveform identifies a qualifying somatic AP in each independently observed cell. Freeze this protocol, the split and the scoring implementation together as `protocolSha256`. The five-millisecond scale used for exploratory intracellular fitting supplies no acceptance limit here.
5. Record the split before fitting and freeze all predictions after fitting. Obtain review of the exact resulting digest **before anyone opens confirmation outcomes**. Log all milestones independently in strict order. Use UTC timestamps to whole seconds, such as `2026-12-01T16:00:00Z`. A changed model, detection rule, position, prediction, cohort or decision limit requires renewed review. After unblinding, tuning requires a fresh independent test.

## Data contract

The [implementation](../../src/lib/crystal-palace/fields/verification/confirmation.js) accepts plain JSON. Aliases use up to 64 lowercase letters, digits or hyphens, starting with a letter or digit. SHA-256 values use 64 lowercase hexadecimal digits. All times are measured in ms from the common trial clock, in the closed interval [0, 12]. Score the first qualifying event per cell. A verified absence is `null`. Artifact, lost tracking, ambiguous onset and incomplete observation are unresolved. Never convert those states into silence.

| Item | Required information |
| --- | --- |
| `design.pairs[]` | One `preparation` from confirmation, ordered `cells` for target and two distinct neighbors, and one each of `active` and `sham`. Use the same three cells for both commands. |
| `active`, `sham` | A globally unique trial `id`, `commandSha256` binding the physical geometry and waveform, and three `predictedMs` values in cell order. Use a zero-drive counterpart for the sham with a separate command hash and three predicted absences. |
| `review` | Set to null until approval. The review record requires `role` equal to `neurophysiologist`, an opaque `reference` to external documentation, `approvedUtc` and the exact design `digest`. |
| Access packet | The approved `digest`, the custodian’s `firstAccessUtc` and `observations`. Each trial record repeats `id`, `preparation`, ordered `cells` and `commandSha256`. Include `recordSha256` identifying a unique independent trial record, `qcPassed` and three measured `firstMs` values. |

Call `await inspectConfirmation(plan)` **with metadata alone**. A complete design yields a digest even while review is pending. It covers the schema and full design, serialized as compact UTF-8 JSON with object keys sorted recursively and array order preserved. Submit that digest for external review. The checker requires a matching review record before `ready` can become true. The approval record itself sits outside the design digest. Keep a separately timestamped copy of the registered split, frozen design, evidence of approval, command files and first access log.

Only after independent authorization, call `await scoreConfirmation(plan, packet)`. The scorer checks the snapshot, review and access chronology before consulting observations. That ordering cannot prevent a caller from downloading data early. A local check cannot authenticate approvals, timestamps, donor aliases, site identities, hashes of external files or measurement quality. The custodian must verify those independently.

## Reading the score

| Endpoint | Numerator or error | Denominator |
| --- | --- | --- |
| Pattern error | Predicted and observed AP presence disagree in any of the three cells | Scheduled active trials |
| Missed target | No measured target AP on a command requesting the target | Scheduled active trials |
| Bystander response | At least one observed neighbor AP, even if both respond | Scheduled active trials |
| Sham response | Any observed AP in the three cells | Scheduled shams |
| Timing | Maximum absolute difference between the first predicted and measured target event | Report `timed` paired target events on active trials |

A model can correctly predict a failed command. The separate `targetPrediction` and `bystanderPrediction` confusion counts use each resolved active target once and each of its two observed neighbors once. False positives count predicted APs in observed silent cells. False negatives count observed APs missing from the predictions. Report all four counts for each role.

Counts retain every planned trial. Raw event counts include resolved observations only. The `worstCase` rates charge each unresolved trial as adverse in every applicable endpoint. These are missing-data bounds. They carry no statistical coverage guarantee. A duplicate trial or record, invalid pairing, missing or unresolved observation, unexpected row or absence of any matched target latency blocks agreement. No time shift or imputation is permitted. The per-preparation counts support clustered analyses. Before drawing a conclusion, report uncertainty at the independent sampling level from the approved protocol, including failures and attrition.

The `within-limits` result only compares descriptive values with the supplied inclusive limits. It cannot establish axonal propagation, repeated independent control, generalizability, safety or clinical efficacy. Run the synthetic regression tests with `node --test tests/palace-confirmation.mjs`.
