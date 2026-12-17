const docs='https://github.com/corbins-cryo-pod/buildthesimulation/tree/main/docs/retina-design'
export function audit(){
 const el=document.getElementById('rd-audit')
 el.innerHTML=`<p class="rd-deck">These seven chips are numerical prototypes. The design question is how much spatial information reaches the inner retina for a given optical input and spacing. No chip in this study has been fabricated or tested in an eye.</p>
 <div class="rd-cols">
  <div><h3>Physical precedent</h3><p>Human studies establish a precedent for camera-driven subretinal photovoltaics in geographic atrophy. PRIMA has 378 pixels. F100 is a separate 389-site, single-diode control with isolated rings. None of the simulated controls reproduces a clinical system.</p></div>
  <div><h3>Where the map ends</h3><p>The two-millimeter voltage map is a physical surrogate. An unknown neural threshold, degeneration, eye motion and correlated activity can change how much information survives. Axon counts from a small synthetic patch cannot determine perception or whole-eye acuity.</p></div>
  <div><h3>What could fail</h3><p>Thin tissue could meet a pillar before its neighbors. The local optical aperture narrows under oblique illumination. Edge leakage, interface impedance, return coupling and metal sidewalls could undo the gain. No clinical or surgical settings follow from this comparison.</p></div>
 </div>
 <details class="rd-fold" open><summary>How the calculations were challenged</summary>
 <div class="rd-table-wrap"><table class="rd-table"><thead><tr><th>Independent check</th><th>Result</th><th>Scope</th></tr></thead><tbody>
 <tr><td><a href="${docs}/conductor">Field meshes</a></td><td>Under 0.24% RMS discrepancy</td><td>Vertical drop vs triangular elements</td></tr>
 <tr><td><a href="${docs}/pixel">Circuit vs ngspice</a></td><td>84 operating cases</td><td>One pair, pulse and recovery</td></tr>
 <tr><td><a href="https://github.com/corbins-cryo-pod/buildthesimulation/blob/main/docs/retina-design/results/field-video-check.csv">Fast map vs direct sum</a></td><td>Under 1.6% relative RMS</td><td>96 probes per case, 28 cases</td></tr>
 <tr><td><a href="${docs}/conductor">3D periodic array</a></td><td>S28 0.5603 vs P30 0.5570</td><td>Gratings with neighboring shafts and coupled loads</td></tr>
 <tr><td><a href="${docs}/pixel">All pixels electrically coupled</a></td><td>S28 score 0.227 → 0.212</td><td>75 frames, approaching fish</td></tr>
 <tr><td><a href="${docs}/pixel">Framewise energy accounting</a></td><td>675 frames, nine camera trials</td><td>Optical budget, circuit and tissue loss</td></tr>
 <tr><td><a href="${docs}/neural">Local active channels</a></td><td>1,448 model axons</td><td>Pulse, pattern and motion controls</td></tr>
 <tr><td><a href="${docs}/layout">Independent layout readback</a></td><td>26,245 sites</td><td>GDSII geometry and layer checks</td></tr>
 </tbody></table></div>
 <p>Agreement between numerical methods checks the implementation. It does not validate material constants or biology. Published measurements, invented device parameters, tolerances, units and reproduction commands are separated in the <a href="${docs}">technical record</a>.</p></details>
 <details class="rd-fold"><summary>Bench tests that would change the design decision</summary>
 <ol><li>Compare S28, P30 and P40 test structures under microscopy. Reject geometry that shorts, loses its aperture or produces unexpected tip height. Confirm darkness leakage, shunt and contact impedance distributions.</li>
 <li>Measure loaded transient currents and extracellular fields with normal and angled projection. Repeat at fixed distances with identical optical input. Check the predicted reversal under a 5° incident ray and the projected benefit of insulating the pillar.</li>
 <li>Compare measured heating, charge recovery, drift, mechanical clearance and ageing against a documented risk analysis. Use independent optical and electrochemical safety assessments before considering any biological use.</li>
 <li>Before interpreting a voltage pattern as vision, test whether a decoder generalizes to held-out recordings, motion, disease states and variable eye position. A larger spike count by itself is ambiguous.</li></ol></details>
 <details class="rd-fold"><summary>Selected evidence and source media</summary>
 <ol class="rd-sources">
  <li><a href="https://doi.org/10.1056/NEJMoa2501396">Holz et al., 2026</a>. The human PRIMA study reports both acuity outcomes and serious adverse events.</li>
  <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9684097/">Long-term macular thickness study</a>. Implant placement and the separation from surviving cells.</li>
  <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC13273364/">Maximizing photovoltaic fidelity, 2026</a>. Pillars, pixel-size tradeoffs and bipolar-cell voltage surrogates. This study uses different circuits, electrode returns and scoring.</li>
  <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC13596176/">Electrodeposited coatings</a>. Gold pillar sidewalls, platinum and titanium dioxide. See the <a href="${docs}/fab">process assumptions</a>.</li>
  <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8704424/">Iridium oxide electrode measurements</a>. Charge capacity depends on the actual electrode and waveform.</li>
  <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4722897/">Lorach et al., 2016</a>. A more complete thermal model and animal measurements. The estimate here uses only a homogeneous heat-spreading calculation.</li>
  <li><a href="https://github.com/corbins-cryo-pod/buildthesimulation/blob/main/public/assets/vision-lab/v1/stimuli/CREDITS.md">Photographs and short films</a>. Full attribution, licenses and source links for all 50 inputs.</li>
 </ol></details>`
}
