import {KINDS,SECTIONS,DEFAULTS,ROOTS,DIGITS} from './population.mjs'
import {metrics} from './analysis.mjs'
export const names={grip:'Precision grip',edge:'Raised edge',tap:'Tap',pressure:'Pressure',flutter:'Flutter',vibration:'Vibration',stretch:'Stretch',warm:'Warmth',cool:'Cooling',move:'Move finger',rest:'Rest'}
export const controlNames={force:['Force','N',0,3,.05],depth:['Indentation','mm',0,2,.05],speed:['Scan speed','mm/s',15,180,5],slip:['Slip gain','×',0,2,.05],texture:['Texture','×',0,2,.1],x:['Across pad','radii',-1,1,.05],y:['Along pad','radii',-1,1,.05],angle:['Edge angle','°',-45,45,1],temperature:['Nerve temp.','°C',15,43,.5],freq:['Frequency','Hz',1,400,1]}
export function options(items,def){
 return Object.entries(items).map(([k,v])=>`<option value="${k}" ${String(def)===k?'selected':''}>${v}</option>`).join('')
}
export const span=(id,txt='')=>`<span id="${id}">${txt}</span>`
const nod=(id,label,title='',cl='')=>`<button id="${id}" title="${title||label}" aria-label="${title||label}" class="${cl}">${label}</button>`
const choose=(id,label,items,def='')=>`<select id="${id}" aria-label="${label}" title="${label}">${options(items,def)}</select>`
const planeOptions=()=>{
 const groups={'Wrist and forearm':{},'Palm and digits':{},'Arm and plexus':{},'Spine and ganglia':{}}
 for(let [k,name] of Object.entries(SECTIONS)){
   const idx=/^(mixed|ventral|dorsal[CT]|drg)/.test(k)?3:/^(arm|lateral|medial|posterior|upper|middle|lower)/.test(k)?2:/^(tips|digital|thenar|deep|superficial)/.test(k)?1:0
   Object.values(groups)[idx][k]=name
 }
 return Object.entries(groups).map(([k,list])=>`<optgroup label="${k}">${options(list)}</optgroup>`).join('')
}
const views={lab:'Sections',route:'3D pathways',micro:'Microscope',pop:'Population',refs:'Specimens & recordings',methods:'Methods'}
const check=(id,label)=>`<label><input id="${id}" type="checkbox" checked> ${label}</label>`
export function template(){
return `<div class="instrument">
<header class="topline">
  <h1>NERV <em>Laboratory</em></h1>
  <nav aria-label="Laboratory views" id="tabs">${Object.entries(views).map(([k,v])=>`<button data-go="${k}">${v}</button>`).join('')}</nav>
  <div class="endtools">${nod('copy','Copy link','Copy view link')}${nod('expand','⤢','Expand laboratory')}</div>
</header>
<div id="feedback" role="status" hidden></div>
<div id="trialbar" class="bar">
  <div class="group"><b class="tag">Trial</b> ${choose('scenario','Trial',names)} ${choose('digit','Contact digit',Object.fromEntries(DIGITS.slice(1).map((d,i)=>[i+1,d])),2)} ${nod('trialSettings','Adjust','Adjust the trial')}</div>
  <div class="transport">
    ${nod('resetTime','↺','Restart trial')}${nod('play','❚❚','Pause or play','solid')}${nod('prev','‹','Previous selected spike')}${nod('next','›','Next selected spike')}
    ${choose('speed','Playback speed',{'1':'1×','0.1':'0.1×','0.01':'0.01×','0.001':'0.001×'})}
    <input id="clock" min="0" max="5999.99" step=".01" value="450" type="range" aria-label="Biological time in milliseconds">
    <output id="ms" for="clock">450.00 ms</output>
  </div>
</div>
<form id="settings" class="tray" hidden>
 ${Object.entries(controlNames).map(([k,[name,unit,min,max,step]])=>`<label>${name} <output id="val${k}"></output><input type="range" data-tune="${k}" min="${min}" max="${max}" step="${step}" value="${DEFAULTS[k]??(k==='freq'?30:0)}"></label>`).join('')}
 <label>Surface ${choose('surface','Skin surface',{palmar:'Palmar',dorsal:'Dorsal'})}</label>
 <label>Shear ${choose('direction','Shear direction',{1:'Distal','-1':'Proximal'})}</label>
 ${nod('defaults','Reset')}${nod('again','New repeat')}${nod('apply','Run trial','','solid')}
</form>
<main>
<section id="lab" data-page>
 <div class="stage">
   <div class="scene">
     <canvas id="field" aria-label="Simulated right nerve cross-section. Select an axon, drag to pan, or zoom with the wheel." tabindex="0"></canvas>
     <div class="onfilm topbar"><select id="station" aria-label="Anatomical station">${planeOptions()}</select>
       <div class="group">${choose('style','Staining mode',{tissue:'Dissection',he:'H&E',osmium:'Osmium',fluor:'Fluorescence',tem:'TEM'})}${nod('controls','Section tools')}</div>
     </div>
     <div class="onfilm caption"><span id="subtitle"></span> <span id="coord"></span></div>
     <div class="onfilm tools">${nod('plus','+','Zoom in')}${nod('minus','−','Zoom out')}${nod('home','Fit','Fit section')}${nod('find','Find','Center on selected fiber')}</div>
     <div id="layer" class="popup" hidden>
       <div class="row"><b>Plane &amp; layers</b>${nod('closeLayer','×','Close tools')}</div>
       <div class="row">${choose('orientation','Orientation',{cut:'Cutaway',flat:'Transverse',long:'Longitudinal'})}
       ${choose('tool','Pointer tool',{pick:'Pick & pan',orbit:'Rotate',cells:'Pick cells',lasso:'Lasso',measure:'Measure'})}</div>
       <label>Rotation <input id="rotation" type="range" min="-180" max="180" value="0"></label>
       <label>Oblique cut <input id="tilt" type="range" min="-66" max="66" value="0"></label>
       <label>Axial offset <input id="offset" type="range" min="-2500" max="2500" value="0" step="10"></label>
       <label>Slab, µm <input id="thick" type="range" min="1" max="400" value="80"></label>
       <output id="cutDisplay"></output>
       <label>Defocus <input id="defocus" type="range" min="0" max="3.5" step=".1" value="0"></label>
       <div class="checks">${check('outer','Outer tissue')}${check('peri','Perineurium')}${check('cells','Cells')}</div>
       <div class="row">${choose('ink','Color by',{stain:'By stain',class:'By class'})}${choose('activity','Activity display',{flash:'Spike glow',voltage:'Brief pulse',off:'No activity'})}</div>
       <label>Persistence <input id="tail" type="range" min="2" max="130" value="44"></label>
       <span id="tailLabel"></span>
     </div>
     <div id="peers" class="popup peers" hidden></div>
     <div id="busy" class="busy" role="status">Preparing the hand…</div>
     <div id="legend" class="onfilm legend"></div>
   </div>
   <aside class="side">
      <div class="handbox">
       <div class="band"><b>Right hand</b><span class="tag">Modeled trial</span></div>
       <canvas id="hand" aria-label="Hand with target and contact. Select a fingertip."></canvas>
      </div>
      <div class="other">
       <div class="band"><select id="pair" aria-label="Paired section">${planeOptions()}</select>${nod('swap','⇄','Exchange sections')}</div>
       <div id="pairFrame"><canvas id="paired" aria-label="Paired nerve section" tabindex="0"></canvas><span id="pairBusy">Locating section…</span></div>
       <div class="pairStats"><span id="pairStatus"></span> ${nod('relink','Follow','Pair with the selected parent')}</div>
      </div>
   </aside>
 </div>
 <section id="comparePanel" hidden></section>
 <div class="quick">
   <span id="identity"></span>
   <div class="group">${nod('inspect','Inspect fiber')}${nod('pin','Pin as reference')}${nod('follow','Follow spike','','solid')}</div>
 </div>
 <div class="readouts">
   <button id="readPopulation" class="stat"><span>Profiles</span><strong id="nProfile"></strong></button>
   <button class="stat" data-go="pop"><span>Parents</span><strong id="nParent"></strong></button>
   <button class="stat" id="activeFilter"><span>Active · <i id="win">6 s</i></span><strong id="nActive"></strong></button>
   <button class="stat" data-go="pop"><span>Spikes</span><strong id="nEvent"></strong></button>
   <button class="stat" id="delayFocus"><span>Between cuts</span><strong id="latency"></strong></button>
   <button class="stat" data-go="micro"><span id="speedTitle">Velocity</span><strong id="cond"></strong></button>
 </div>
 <canvas id="chart" aria-label="Trial forces, selected spike trains and a sample of the active population"></canvas>
 <div class="fine"><span id="note">Each tick is a modeled spike. Click a trace label to inspect the fiber, or drag the time cursor.</span> <button id="clearMask" hidden>Clear selection</button></div>
 <div id="traceRow" class="split">
   <article><div class="band"><h2>Membrane potential</h2> ${choose('span','Window',{20:'20 ms',80:'80 ms',200:'200 ms',500:'500 ms'},80)}</div>
   <canvas id="trace" aria-label="Illustrative voltage waveform from selected firing times"></canvas>
   <div id="rateStats"></div>
   <p class="fine">An illustrative waveform at each modeled spike time. The microscope solves membrane currents separately.</p>
   </article>
   <article><div class="band"><h2>Conduction</h2>${nod('routeOpen','View in 3D')}</div>
   <canvas id="distance" aria-label="Impulse propagation along the selected pathway"></canvas>
   <div id="routeList"></div>
   </article>
 </div>
 <div id="inspector"></div>
</section>
<section id="route" data-page hidden></section>
<section id="micro" data-page hidden></section>
<section id="pop" data-page hidden></section>
<section id="refs" data-page hidden></section>
<section id="methods" data-page hidden></section>
</main>
<footer><span>Right upper limb · statistical reconstruction</span><span id="total">NERV</span></footer></div>`
}
