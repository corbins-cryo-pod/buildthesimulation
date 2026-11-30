# Device Registry: evidence and 3D plates

The registry treats a device, a material variant, a study configuration, and a chart point as different things. The original device URLs and source narratives remain the reference. The original datasheet layout, headings, and table rows remain the public view. The evidence index supports those cells and the comparison tools; it does not turn a paper or manufacturer announcement into an independent validation.

## Record format
Data live in `src/data/device-evidence/` as JSON keyed by the already-published device slug. A record selects a named configuration, not an average of a family. `claims` retain an exact value or reported range, units, source links (with locator where possible), and study/variant context. Additional components and engineering tradeoffs have separate fields.

- `reported`: the linked primary publication, vendor manual or regulatory record supports the claim. Source wording such as approximate or up to must not disappear in the note.
- `inferred`: the text gives the derivation, assumptions, and limit. The page prints literal asterisks on both sides of the value. Inferences are excluded from charts by default and may be enabled explicitly.
- `not-applicable`: the metric does not describe this hardware or mechanism. For example, a transcranial imaging transducer does not have implanted recording contacts.
- `not-reported`: the checked sources do not establish a value. No claim about proprietary values or hardware absence follows.
- No record for the metric: not yet verified by this catalogue. It is not zero and is not included in chart scaling.

Keep physical sites separate from sampled channels, enabled stimulation outputs, return electrodes, diagnostic telemetry, optical pixels, and connector pins. Missing assay details can preclude comparison even when a number is documented. `plot:false` preserves a number on the sheet without normalizing an incompatible context. A range or biaxial pitch may appear as text without a fabricated single chart point.

The Markdown formatter only resolves covered field/value table rows with directly cited values or explicit, cited derivations. Unresolved cells stay blank. It does not overwrite existing prose, manufacturer tables or nonblank values unless a precise matching old phrase is explicitly supplied. Existing source paragraphs and application links are retained. Unverified material, dimensions, chronic response, or surgical parameters must not be invented.

## Supplemental viewers and comparison tools
- **Datasheet:** the existing tables contain cell-level values and citations. There is no duplicate summary plate. `/devices/compare/` adds accessible filtered tables and bars. The JSON export is versioned by schema and uses `null` for missing values.
- **B, structure:** an on-demand 3D rendering where source evidence supports geometry, with anchored labels, camera presets, components and isolation. Distinguish licensed assets, literal envelopes, local crops, and reconstructed assemblies. For no verified geometry, name only known parts; a clearly labeled symbolic component diagram is not a physical model or anatomical registration. Keep representative anatomy separate and non-metric.
- **Electrical fields:** no standalone Plate C is shown on a device sheet. The dedicated simulations remain the place to explore electrical fields. Any future device-model overlay should start with a selected electrode and distinguish recording sensitivity from stimulation spread, with its return geometry and assumptions visible.

The supplemental viewers use charcoal/tan; the datasheets use the original site theme and typefaces. No shading, trace rendering, channel numbering or package pose overrides the source scope. Editing a batch must not change the existing licensed mesh or attribute it to a different configuration.

## Verification
1. `node scripts/audit-device-registry.mjs --rows` inventories routes, exact source table gaps, reviewed claims, and model coverage.
2. `node --test tests/device-registry-evidence.mjs` checks provenance, field math, normalized bars and inference boundaries.
3. `npm test` and `npm run build` check site regressions and regenerate downloadable model assets. Test the resulting routes in desktop and narrow mobile layouts, not just isolated geometry, and verify the production result after the single guarded main push.
