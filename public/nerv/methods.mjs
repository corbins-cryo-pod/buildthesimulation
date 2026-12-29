import {counts,ROOTS,VERSION,SECTIONS} from './population.mjs'
import {num,escapeHtml as esc,idText} from './common.mjs'
import {quant} from './analysis.mjs'

const record=(n,url)=>'<a target="_blank" rel="noopener" href="'+url+'">'+n+' ↗</a>'
const pub=(id,title)=>record(title,'https://pubmed.ncbi.nlm.nih.gov/'+id+'/')
const pmc=(id,title)=>record(title,'https://pmc.ncbi.nlm.nih.gov/articles/PMC'+id+'/')
const anchor=[
 ['median','Median at wrist','42,811 ± 8,423','42,811',pmc(11652313,'Paulin · Table 14')],
 ['ulnar','Ulnar at wrist','26,610 ± 3,133','26,610',pmc(11652313,'Paulin · Table 15')],
 ['radial','Superficial radial · myelinated','6,495 (1,390–10,941)','6,495',pub(20127432,'Chentanez · 34 nerves')],
 ['palmarMedian','Cutaneous sub-branch · myelinated / bare','620 ± 220 / 2,037 ± 1,106','620 / 2,037',pub(14615254,'Light and electron microscopy')],
 ['wrist','Glabrous tactile units','≈17,000','17,000',pub(6330008,'Vallbo & Johansson')],
 ['dorsalC7','C7 dorsal root','39,653 ± 8,458','107,466',pmc(4612209,'Liu · Table 1')],
 ['ventralC7','C7 ventral root','8,467 ± 1,019','8,467',pmc(4612209,'Liu · Table 1')],
 ['drgC7','C5–T1 sensory neurons','425,409 ± 15,596','425,409',pub(22095219,'West · five cadavers')],
 ['drgC7','C7 DRG transverse size','≈4.9 mm','7.55 × 6.16 mm',pmc(11226549,'C7 MRI · Fig. 4')]
]
export function methods(el,{app,load,go}){
 const {p,s,tr,pair,perf,d}=app
 const rows=[{s,tr},...(pair?[pair]:[])].map(({s,tr})=>{
   const a=counts(p,s,tr),delays=tr.delays.slice().sort()
   return [s.key,SECTIONS[s.key],num(a.profiles),num(a.parents),num(a.active),num(a.unknown),
     num(a.uniqueEvents),a.active?num(a.uniqueEvents/6/a.active,3):'—',num(quant(delays),3)]
 })
 const table=(head,t)=>`<div class="scroller"><table><thead><tr>${head.map(h=>'<th>'+h+'</th>').join('')}</tr></thead>
 <tbody>${t.map(([k,name,...r])=>`<tr><td><button data-inspect-plane="${k}">${name}</button></td>${r.map(x=>'<td>'+x+'</td>').join('')}</tr>`).join('')}</tbody></table></div>`
 const frames=perf.frames.slice().sort((a,b)=>a-b)
 const gap=pair?.s.ids.indexOf(app.id)??-1
 const arrival=tr.delays[app.profile]
 const measured=app.st.has[app.profile]
 const sCount=tr.index[app.profile+1]-tr.index[app.profile]
 el.innerHTML=`
 <div class="row"><h2>What crosses the section?</h2><button data-go="pop">Inspect population</button></div>
 <p>Right upper limb · ${VERSION} · seed ${p.seed} · ${num(p.n)} modeled parents. This table uses the whole six-second trial at the current planes. Histograms and exports in Population use the selected interval.</p>
 ${table(['Section','Profiles','Parents','Active','Unresolved','Distinct spikes','Hz / active','Median delay, ms'],rows)}
 <p class="desc"><b>${idText(app.id)}</b> · ${esc(d.name)}. ${measured?num(sCount)+' crossings, '+num(sCount/6,2)+' spikes/s.':'Activity unresolved.'} Initiation to ${SECTIONS[s.key]} takes ${num(arrival,3)} ms. ${gap<0?'The second section is unavailable or does not contain this parent.':'The second plane is reached at '+num(pair.tr.delays[gap],3)+' ms, a separation of '+num(Math.abs(pair.tr.delays[gap]-arrival),3)+' ms.'}</p>
 <div class="split">
 <article><h3>Profiles, neurons and channels</h3>
 <p>A profile is a membrane crossing. Daughter branches have separate profile IDs and a shared parent. The same parent event can appear on multiple branches. Active means at least one crossing inside the time window. Hz per active parent is the number of distinct spikes divided by active parents and elapsed seconds. The delay statistic includes silent fibers and uses each fiber’s own origin.</p>
 <p>Population estimates signal dimensionality from repeated spike counts. It reports the squared sum of covariance eigenvalues divided by the sum of squared eigenvalues. This depends on the stimulus and time bin. Independent electrode channels, discriminable units and single-fiber selectivity require separate measurements.</p></article>
 <article><h3>How to trace a slip</h3>
 <p>Choose Precision grip and Index. Drag the time cursor to 2.65 s. FA-I afferents respond to the motion while the pinned SA-I continues to signal pressure. Follow spike slows the clock to 1/1,000. Use the arrows to step between crossings. Choose 1× to restore normal time.</p>
 <p>Click a crowded spot to resolve nearby profiles. Shift-drag to select an area or use Population to filter. Open 3D pathways to isolate a shaft or follow the same ID through the arm. The microscope opens on that fiber’s own caliber and internode spacing.</p></article></div>
 <h2>Human observations and the reference case</h2>
 ${table(['Anatomical sample','Human study','Model · seed 42, DRG','Reference'],anchor)}
 <p>Counts from histology, immunostaining, stereology and receptive-field estimates have different denominators. The reference case fixes wrist trunk counts and scales its sensory roots to a separate ganglion estimate. The C7 sensory count is 2.71 times the reported stained profile count. The simulated ganglion is too wide. The mismatch remains visible. The added 10,000 bare radial fibers, 30,700 postganglionic pathways and branch assignments are assumptions. In Population you can choose the ${pub(28833372,'upper-limb study')} scenario or a variant.</p>
 <div class="split">
 <article><h3>Structural evidence</h3>
 <p>The regional scaffold comes from the Finger Pathway Atlas. The 3D nerve paths interpolate anatomical landmarks between independently generated sections. Fascicles preserve parent identity as fibers regroup. Their interiors are synthetic. Packed diameters, Remak pockets, support cells, matrix and soma positions describe a possible specimen. The small axial block uses locally parallel trajectories. EM-like contrast illustrates the modeled compartments.</p>
 <p>Sensory traffic passes a T-junction with a side stem to the ganglion cell. Somatic motor neurons travel out through ventral roots. Sympathetic axons originate outside these roots. A probability refers to a modeled segment assignment. Histology alone cannot identify a specific tactile unit or reveal its spike train.</p>
 <p>Compare real specimens with the simulated section at independent scales. Upper-limb, cervical and transferable lower-limb examples are labeled separately. Serial section alignment measures overlap of fascicle masks, with no claim to individual traced fibers.</p>
 <button data-go="refs">View specimens and recordings</button></article>
 <article><h3>Spike generation and propagation</h3>
 <p>Contact and correction are prescribed. Recruitment depends on the stimulus, functional class, receptive field, adaptation, shared drive and seeded variability. Refractory periods constrain spike intervals. The trial runs in biological time. Display persistence extends a mark on screen. Several arrivals within one refresh retain their own times and identities in the event log.</p>
 <p>Delays use millimeters divided by meters per second, with a temperature factor and a separate central taper. The wrist waveform is an illustrative voltage template. In Microscope the cable experiment solves compartment voltage and ionic currents for a selected fiber and an altered copy. It is a separate test of excitability. Protein and transcript annotations do not imply a measured channel density.</p>
 <p>Compare against ${pub(3582527,'human grip responses')}, ${pub(1336831,'hand conduction velocities')}, ${pmc(5792194,'motor units')} and ${pmc(5514748,'TouchSim')}. The population model is original. A centered-probe comparison with TouchSim under identical displacement commands found a large difference in the 225 Hz vibration test. The two models produced 11.42 and 318.75 spikes/s per FA-II or PC unit, respectively, at 25 µm peak displacement. Treat high-frequency rates as exploratory. Raw slip records and digitized edge rasters retain separate clocks. No trial here is a simultaneous recording of the entire nerve.</p>
 <button data-go="micro">Open cable experiment</button></article></div>
 <h3>What the checks found</h3>
 <p>The separate model fitted to the human slip recordings missed the spike count by an average of 3.57 events per FA-I trial and 6.83 per SA-I trial in cross-validation. Only two units were tested. Nerve also underpredicts firing in the digitized edge scans. Across 66 examples, local cable propagation differed from the population’s assumed speed by an average absolute 15.24 m/s in myelinated fibers and 0.65 m/s in unmyelinated fibers.</p>
 <p>See the <a target="_blank" rel="noopener" href="https://github.com/corbins-cryo-pod/buildthesimulation/tree/feature/nerv-hand-laboratory/docs/nerv">methods and numerical checks</a> for the full comparison, census, assumptions and limitations.</p>
 <h3>Performance on this device</h3>
 <p class="fine">First section ${num(perf.first)} ms · both ready ${perf.paired?num(perf.paired)+' ms':'pending'} · selection dispatch ${perf.pick!=null?num(perf.pick,2)+' ms':'pending'} · ${num(frames.length)} screen intervals · median ${num(quant(frames),1)} ms · 95th percentile ${num(quant(frames,.95),1)} ms.</p>
 <small>First section is timed from instrument startup to the first draw. Selection dispatch excludes any asynchronous reload. These timings reflect this browser and its current workload. The model is for learning and engineering exploration. It has no clinical validation.</small>`
 for(let b of el.querySelectorAll('[data-inspect-plane]'))b.onclick=()=>{go('lab');if(app.key!==b.dataset.inspectPlane)load(b.dataset.inspectPlane)}
}

