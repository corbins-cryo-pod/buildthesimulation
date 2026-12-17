/* Implant plate for Vision Laboratory. Plain browser script; no external UI toolkit.
 * The numerical model lives in ../fields/fields.js and runs in worker.js.
 * All diagram coordinates are in µm and are transformed isotropically. */
;(function(root){
'use strict';
const DIR = document.currentScript && document.currentScript.src || document.baseURI;
const MODES = {
  argus:{name:'Argus II',aside:'Epiretinal',title:'A contact above the retina',
    deck:'The electrode faces the nerve fiber layer. A pulse spreads through the vitreous, across ganglion cells and along axons passing beneath the disk.'},
  prima:{name:'PRIMA',aside:'Subretinal',title:'A photovoltaic pixel beneath the retina',
    deck:'A near-infrared flash drives current from a pixel to its nearby return. Surviving bipolar cells are the intended relay where rods and cones have been lost.'},
  supra:{name:'Suprachoroidal',aside:'Outside the choroid',title:'A wider disk, farther from the cells',
    deck:'The electrode lies between choroid and sclera. Current passes through the choroid and a resistive outer boundary before reaching the inner retinal layers.'},
  opto:{name:'Optogenetics',aside:'Light-sensitive cells',title:'Light opens membrane channels',
    deck:'An amber image drives light-sensitive proteins in the selected population. The current enters cells through their membranes. No electrode supplies a field here.'},
  hybrid:{name:'Combined',aside:'Experimental pairing',title:'An electrical pulse during a flash',
    deck:'This hypothetical combination pairs an epiretinal disk with an eight-millisecond amber flash. The passive model adds the two voltage contributions.'}
};
const names={onB:'ON midget bipolar',offB:'OFF midget bipolar',rodB:'Rod bipolar',onG:'ON midget ganglion',offG:'OFF midget ganglion',onP:'ON parasol',offP:'OFF parasol',horizontal:'Horizontal cell',aii:'AII amacrine',onA:'ON amacrine',offA:'OFF amacrine'};
const GANG=new Set(['onG','offG','onP','offP']), BIP=new Set(['onB','offB','rodB']);
const PLATES=['onB','offB','rodB','onG','offG','onP','offP'];
const plateTitles={onB:'ON midget',offB:'OFF midget',rodB:'Rod',onG:'ON midget',offG:'OFF midget',onP:'ON parasol',offP:'OFF parasol'};
const VMAXZ=162.1, TAU=2*Math.PI;
const hasDV=c=>GANG.has(c.type)||BIP.has(c.type);
const clip=(x,a,b)=>Math.min(b,Math.max(x,a)), num=Number.isFinite;
const warm='#ffcc7c', ice='#80defe', mint='#8ce6cf', fog='#aac6cb', white='#f5f4e7', bg='#081820';
const fixed=(x,n=2)=>num(x)?x.toFixed(n).replace(/^-/,'−'):'—';
function val(x,unit='',k=3) {
  if(!num(x)) return '—';
  const a=Math.abs(x);
  let body=a===0?'0':(a<.001||a>=1e4)?x.toExponential(k-1):String(Number(x.toPrecision(k)));
  return body.replace(/^-/,'−')+(unit?' '+unit:'');
}
const btn=(key,label,cl='')=>'<button type="button" data-act="'+key+'" class="'+cl+'">'+label+'</button>';
const options=(pairs,v)=>pairs.map(([k,n])=>'<option value="'+k+'"'+(v===k?' selected':'')+'>'+n+'</option>').join('');
const row=(label,key)=>'<div data-pair="'+key+'"><dt>'+label+'</dt><dd data-k="'+key+'">—</dd></div>';
const range=(o,key,name,min,max,step,unit='')=>'<label><span>'+name+' <output data-output="'+key+'">'+val(o[key],unit,4)+'</output></span><input aria-label="'+name+'" type="range" data-option="'+key+'" data-unit="'+unit+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+o[key]+'"></label>';
const choice=(o,key,name,pairs)=>'<label><span>'+name+'</span><select data-option="'+key+'" aria-label="'+name+'">'+options(pairs,o[key])+'</select></label>';
const cab=(on,key,label)=>on?btn(key,label,'vf-link'):'';
function pixelDiagram(){
  // Equivalent circuit of a fully illuminated reference pixel. Show the
  // nominal solution because image mode scales its waveform after solving.
  return `<details class="vf-circuit" data-k="circuit" hidden>
    <summary>Inside the photovoltaic pixel</summary>
    <div class="vf-circuit-row">
      <svg viewBox="0 0 440 246" role="img" aria-label="An 880 nanometer current source, shunt resistor and diode clamp in parallel with the two electrode capacitances and tissue resistance in series.">
        <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
          <path d="M35 98V32H351V64 M351 180V212H35V144 M121 32V85 M121 159V212 M222 32V83 M222 162V212"/>
          <circle cx="35" cy="121" r="23" stroke="#ffcc7c"/>
          <path d="M35 135V108 M28 118L35 107L42 118 M11 70L24 83 M17 83H24V76 M23 60L36 73 M29 73H36V66" stroke="#ffcc7c"/>
          <path d="M121 85L111 91L131 103L111 115L131 127L111 139L131 151L121 159"/>
          <path d="M222 83V86 M222 113V131 M222 158V162 M203 113H241 M203 158H241 M204 86H240L222 113Z M204 131H240L222 158Z" fill="#122e39"/>
          <path d="M329 64H373 M329 72H373 M351 72V90 M351 154V172 M329 172H373 M329 180H373"/>
          <path d="M351 90L341 95L361 106L341 117L361 128L341 139L361 150L351 154" stroke="#8ce6cf"/>
        </g>
        <g fill="currentColor"><circle cx="121" cy="32" r="3.4"/><circle cx="121" cy="212" r="3.4"/><circle cx="222" cy="32" r="3.4"/><circle cx="222" cy="212" r="3.4"/></g>
        <g data-k="circuitArrow"><path d="M304 32L287 26V38Z"/></g>
        <g fill="currentColor" font-size="15">
          <text x="8" y="20" fill="#ffcc7c">880 nm</text><text x="99" y="20">+</text><text x="99" y="236">−</text>
          <text x="12" y="173" fill="#ffcc7c">Iₚ</text>
          <text x="144" y="126">Rₛ</text><text x="248" y="126">Clamp</text>
          <text x="384" y="72">Cₐ</text><text x="380" y="126" fill="#8ce6cf">Rₑ</text><text x="384" y="180">Cᵣ</text>
          <text x="292" y="20" fill="#8ce6cf">Tissue</text>
        </g>
      </svg>
      <dl class="vf-fieldnames">
        ${row('Photo source Iₚ','circuitI')}${row('Pixel voltage','circuitV')}${row('Tissue current','circuitT')}
        ${row('Shunt current','circuitS')}${row('Clamp current','circuitD')}${row('Electrode charge','circuitQ')}
      </dl>
    </div>
    <p data-k="circuitSpecs"></p>
    <p>This diagram follows a reference pixel at full drive, even when an image covers only part of it. The model scales that pulse for each site. Current from the disk through tissue to the return ring is positive. The electrode capacitances store charge, then discharge through the shunt when the flash ends.</p>
  </details>`;
}
function template(cfg) {
  return `<div class="vf-mode" role="group" aria-label="Stimulation model">
      ${Object.entries(MODES).map(([k,m])=>btn('dev-'+k,m.name+'<span>'+m.aside+'</span>')).join('')}
    </div>
    <div class="vf-head"><div><h3 data-k="heading"></h3><p data-k="deck"></p></div>
    <div class="vf-row">${cab(cfg.onSurgery,'placement','Implantation')}${cab(cfg.onMethods,'methods','Model notes')}</div></div>
    <div data-k="inputs" class="vf-inputs"></div>
    <div data-k="fine" class="vf-fine" hidden><div data-k="sliders" class="vf-sliders"></div><p data-k="fineCaption"></p></div>
    <div data-k="photo" class="vf-photo" hidden><figure><canvas width="270" height="160" data-k="source" aria-label="Luminance sampled in the implant plane"></canvas><figcaption>+x → &nbsp; +y ↑</figcaption></figure><p data-k="sourceNote"></p>${btn('sample','Sample frame')}</div>
    <div class="vf-error" role="alert" data-k="error" hidden></div><div class="vf-error" role="status" data-k="cableError" hidden></div>
    <div class="vf-plate">
       <div class="vf-tools vf-row">
         <select aria-label="Displayed field" data-k="quantity"></select>
         <label><input data-k="anatomy" type="checkbox" checked> Tissue</label>
         <label><input data-k="vectors" type="checkbox" checked> Vectors</label>
         <span data-k="status" class="vf-live" role="status"></span>
         ${cfg.onInspect?btn('tissue','3D tissue','vf-tissue'):''}
         ${cfg.onPulse?btn('pulse','Send pulse'):''}
       </div>
       <div class="vf-area" data-k="area" aria-busy="true">
         <div class="vf-graphs">
           <figure class="vf-xz">
             <figcaption><span>Retinal section</span><output data-k="cutAt"></output></figcaption>
             <div class="vf-surface" data-k="crossBox">
                <canvas data-k="cross" aria-label="Field cross section. Select a soma here or enter its cell ID below."></canvas>
             </div>
             <div class="vf-tip" data-k="fieldTip"></div>
           </figure>
           <figure class="vf-xy">
             <figcaption><span data-k="planTitle">Surface view</span>${btn('array','Contact layout')}</figcaption>
             <div class="vf-surface"><canvas data-k="plan" tabindex="0" aria-label="Move stimulation center. Arrow keys move 1 micrometer. Hold Shift for 10."></canvas></div>
             <div class="vf-tip" data-k="planTip"></div>
           </figure>
         </div>
         <div class="vf-key">
           <span data-k="legend"></span><div class="vf-ramp"><span data-k="lo"></span><i data-k="ramp"></i><span data-k="hi"></span></div>
           <span data-k="legendNote"></span><span class="vf-mark" data-k="mark"></span>
         </div>
         <div class="vf-warmer" data-k="wait"><span>Calculating the field…</span></div>
       </div>
       <div class="vf-playbar">
         ${btn('play','▷ Play')}
         <output data-k="time"></output>
         <input type="range" data-k="scrub" aria-label="Elapsed pulse time in milliseconds" min="0" max="30" step="any" value="0">
         ${btn('peak','First phase')}<span data-k="phase"></span>
       </div>
       <div class="vf-contacts" data-k="contacts" hidden>
         <div class="vf-row">
           <select data-k="site" aria-label="Local contact"></select>
           <span data-k="siteCoords"></span>
           ${btn('siteCSV','Save contacts')}
         </div>
         <dl class="vf-sitevals">
            ${row('Drive fraction','siteGain')}${row('Disk current','siteAmps')}${row('Charge so far','siteQ')}${row('First phase','siteQ1')}
         </dl>
         <p data-k="siteNote"></p>
         ${pixelDiagram()}
       </div>
    </div>
    <p class="vf-small" data-k="guide"></p>
    <dl class="vf-cardline">
       ${row('<span data-k="driveLabel">Center contact</span>','drive')}
       ${row('<span data-k="fieldLabel">Field at soma</span>','somaE')}
       ${row('<span data-k="potLabel">Potential at soma</span>','somaV')}
       ${row('<span data-k="proxyLabel">Passive voltage</span>','dv')}
    </dl>
    <div class="vf-probe">
       <div>
          <div class="vf-sub vf-row"><h4>One pulse</h4>${btn('zoom','Zoom in time','vf-link')}</div>
          <div class="vf-tracebox"><canvas data-k="trace" aria-label="Drive waveform and passive voltage over elapsed time. The slider above controls the cursor."></canvas></div>
          <div class="vf-steps" data-k="steps"></div>
          <p class="vf-small" data-k="traceNote"></p>
          <div class="vf-row" style="margin-top:12px">${cab(true,'cellsCSV','Save cell table')}${cab(true,'traceCSV','Save trace')}${cab(true,'gridCSV','Save field grid')}</div>
       </div>
       <div>
          <div class="vf-sub vf-row"><h4 data-k="cellHeading">Cell probe</h4><form class="vf-row" data-k="find"><input type="number" min="0" max="${cfg.graph.cells.length-1}" required data-k="id" aria-label="Inner retinal cell ID"><button>Find</button></form></div>
          <div class="vf-row"><span data-k="cellName"></span>${cab(cfg.onInspect,'inspect','Open cell in 3D')}</div>
          <p class="vf-micro" data-k="coords"></p>
          <div class="vf-error" role="status" data-k="probeError" hidden></div>
          <dl class="vf-fieldnames">${row('Soma field, x · y · z (V/m)','xyz')}${row('Axon curvature term (µV/µm²)','af')}${row('Current through opsins','photoA')}${row('Electrical contribution','elec')}${row('Light-gated contribution','lightV')}${row('Largest |ΔV|, signed','extreme')}${row('Center charge since onset','charge')}</dl>
          <div class="vf-steps">${btn('center','Center on cell')}${btn('onB','Bipolar #5232')}${btn('onG','Ganglion #5233')}${btn('strongest','Largest |ΔV| now')}</div>
          <p class="vf-small" data-k="cellNote"></p>
       </div>
    </div>
    <details class="vf-axon" data-k="population">
      <summary>3,166 cells in one pulse</summary>
      <p class="vf-small">These maps separate the seven cell classes with a passive voltage model. Each dot marks a soma viewed from above. Colors show the change at the bipolar output sites or the ganglion soma. The maps share one scale and clock. Select any dot to move the cell probe.</p>
      <div class="vf-maps">
        <div class="vf-mapkey">
          <div>Passive ΔV</div>
          <div class="vf-signed" data-k="mapsRamp"></div>
          <div class="vf-ends"><span data-k="mapsNeg"></span> <span>0</span> <span data-k="mapsPos"></span></div>
          <div class="vf-unit">mV · square root scale</div>
          <div class="vf-mini">+x → &nbsp; +y ↑</div>
          <div class="vf-mini">310 × 236 µm</div>
        </div>
        ${PLATES.map(k=>'<figure><figcaption><span>'+plateTitles[k]+'</span><span>'+ (BIP.has(k)?'Bipolar':'Ganglion')+' · <span data-k="count-'+k+'"></span></span></figcaption><canvas aria-label="Map of '+names[k]+' cells" data-k="map-'+k+'"></canvas>'+btn('top-'+k,'','vf-pulsepick')+'</figure>').join('')}
      </div>
      <div class="vf-row vf-axbar">
        ${btn('mapsPlay','▷ Play')}
        <input data-k="mapsScrub" aria-label="Pulse time for the seven populations in milliseconds" type="range" min="0" max="30" step="any" value="0">
        <output data-k="mapsTime"></output>
      </div>
      <div class="vf-row vf-axpick"><p class="vf-spotread" data-k="mapProbe"></p>
        ${btn('toSection','See in section','vf-link')}${cab(cfg.onInspect,'mapInspect','Open cell in 3D')}
      </div>
      <p>Each map lists the largest absolute voltage in that class at this instant, with its sign. Select a value to probe that cell. Blue indicates hyperpolarization and gold indicates depolarization. Fixed-size markers can overlap. The white circle follows the probe. The dashed line marks the tissue section.</p>
    </details>
    <details class="vf-axon" data-k="axon" hidden>
      <summary><span data-k="axTitle">Along the axon</span></summary>
      <p class="vf-small" data-k="axRelated"></p>
      <div class="vf-axon-figs">
        <div><canvas data-k="axMap" aria-label="Local axon trajectory highlighted against 1,448 projected fibers"></canvas></div>
        <div><canvas data-k="axPlot" aria-label="Potential and second difference with distance along a ganglion axon. Tap to select a measurement."></canvas></div>
      </div>
      <div class="vf-row vf-axbar">
        <output data-k="arcLabel"></output>
        <input data-k="arc" aria-label="Position along the fiber in steps of 12 micrometers" type="range" min="0" max="1" step="1" value="0">
        <output data-k="axClock"></output>
      </div>
      <div class="vf-steps">
        ${btn('bend','Largest curvature term')}${btn('goAxon','Probe this ganglion cell')}${btn('axonCSV','Save axon CSV')}
      </div>
      <p class="vf-spotread" data-k="axValues"></p>
      <p>These samples follow the three-dimensional centerline at 12 µm intervals from the soma. The second difference measures how the external potential changes along that path. Sharp bends can affect it. The strongest value does not establish where a spike begins. The view above projects the local retinal axons, some of which overlap.</p>
    </details>
    <section class="vf-compare">
       <div class="vf-sub vf-row"><h4>Five interfaces, one cell</h4>${btn('compare','Compare all')}</div>
       <p data-k="compareNote" class="vf-small"></p>
       <div class="vf-lenses" data-k="lenses" hidden></div>
       <p data-k="comparisonFoot" class="vf-small" hidden></p>
    </section>
    <div class="vf-notes">
       <details>
         <summary>Reading the field</summary>
         <p>The retina in this experiment ends at the outer edge of the inner nuclear layer. Photoreceptors have been removed to represent advanced loss. The surviving circuit retains its original soma positions. Degeneration, remodeling and scarring vary between eyes.</p>
         <p>Depth increases from the vitreous toward the choroid. NFL denotes the nerve fiber layer, GCL the ganglion cell layer, IPL the inner plexiform layer, INL the inner nuclear layer and RPE the retinal pigment epithelium. The section projects processes in a 10 µm slab. The marked cell and its arbor are projected in full even when outside the slab.</p>
         <p>The color map shows the field magnitude or external potential in a plane. Arrows follow the in-plane electric field, with visible length set for readability. The gold cross marks the center. Gold contacts carry anodic current, blue contacts carry cathodic current and gray contacts are idle. Contact thickness in the section is schematic.</p>
         <p>The cell view shows signed estimates of passive voltage. Positive values mean depolarization. The bipolar estimate averages the output sites and the ganglion estimate refers to its soma. Peak values come from discrete samples. Color scales use square roots to separate small values and stay fixed throughout one pulse. Values past either limit share its end color.</p>
         <p>A large external potential need not polarize a cell. The spatial change along the cell matters. The axon term measures a signed longitudinal second difference along a modeled local axon, reported at the strongest sampled location. Its magnitude alone cannot establish firing.</p>
         <p data-k="cableNote"></p><p data-k="layerNote"></p>
         ${cab(cfg.onMethods,'methods','Full solver and assumptions')}
       </details>
       <details>
         <summary>Devices and evidence</summary>
         <p>These are illustrative single-pulse calculations. The simulated patch samples a small part of each array. The response model cannot predict a patient’s percept or establish safe stimulation settings.</p>
         <ul>
           <li><a target="_blank" rel="noopener" href="https://www.accessdata.fda.gov/cdrh_docs/pdf11/H110002B.pdf">FDA device description</a>. The Argus II array carries 60 platinum electrodes. Here a disk and nearby sites use a distant return.</li>
           <li><a target="_blank" rel="noopener" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8792035/">PRIMA clinical study</a> and <a target="_blank" rel="noopener" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC13273364/">photovoltaic model</a>. The 100 µm pixels convert pulsed 880 nm light. The numerical return is a circular approximation of the local perimeter.</li>
           <li><a target="_blank" rel="noopener" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12235112/">Suprachoroidal study</a>. The device had 44 stimulating contacts of 1 mm diameter. The model uses a remote return in place of the two physical return disks.</li>
           <li><a target="_blank" rel="noopener" href="https://www.nature.com/articles/s41591-021-01351-4">Sahel and colleagues</a> describe a ganglion-cell optogenetic case. The bipolar target and combined electrical and optical scenario here are exploratory.</li>
         </ul>
       </details>
    </div>`;
}
const rampMulti=['#081820','#14344a','#195c70','#24878c','#56bca9','#abdb9c','#f6dc86','#ffb657','#fff6e1'];
const rampHot=['#081820','#362542','#81405b','#bc6650','#e9994d','#ffd484','#fff6e1'];
const rampSigned=['#b4f6ff','#5bc6e9','#2076a4','#123448','#081820','#4d2b2b','#b25034','#fe9d46','#fff1b8'];
const ramps={E:rampMulti,mv:rampSigned,dv:rampSigned,light:rampHot};
const toTriplet=c=>[1,3,5].map(j=>parseInt(c.slice(j,j+2),16));
const table={};
for(const [key,lut] of Object.entries(ramps)) {
  const pts=lut.map(toTriplet);
  const values=[];
  for(let i=0;i<513;i++) {
    const x=i/512*(pts.length-1),j=Math.min(Math.floor(x),pts.length-2);
    const rgb=pts[j].map((v,k)=>Math.round(v+(pts[j+1][k]-v)*(x-j)));
    values.push({...rgb,css:'rgb('+rgb.join(',')+')'});
  }
  table[key]=values;
}
const signed=q=>q==='mv'||q==='dv';
function colorValue(q,x,m){
  let v=m>0?clip(x/m,-1,1):0;
  return Math.round(signed(q)?256+256*Math.sign(v)*Math.sqrt(Math.abs(v)):512*Math.sqrt(Math.max(0,v)));
}
function heatmap(tab,q,scale,limit) {
  if(!tab.bitmap) {
    tab.bitmap=document.createElement('canvas');
    tab.bitmap.width=tab.nx;tab.bitmap.height=tab.ny;
    tab.ctx=tab.bitmap.getContext('2d');
    tab.pixels=tab.ctx.createImageData(tab.nx,tab.ny);
  }
  if(tab.lastKey===q&&tab.lastScale===scale&&tab.lastLimit===limit) return tab.bitmap;
  const d=tab.pixels.data,b=tab[q]||tab.data,palette=table[q];
  for(let i=0,j=0;i<b.length;i++,j+=4){
    const v=b[i]*scale;
    if(!num(v)){d[j+3]=0;continue;}
    const rgb=palette[colorValue(q,v,limit)];
    d[j]=rgb[0];d[j+1]=rgb[1];d[j+2]=rgb[2];d[j+3]=255;
  }
  tab.ctx.putImageData(tab.pixels,0,0);
  tab.lastKey=q;tab.lastScale=scale;tab.lastLimit=limit;
  return tab.bitmap;
}
function measure(tab,key,retinaOnly=false) {
  let m=0; const a=tab[key]||tab.data;
  for(let j=0;j<tab.ny;j++){
    const y=tab.y0+(tab.y1-tab.y0)*j/(tab.ny-1);
    if(retinaOnly&&(y<0||y>VMAXZ))continue;
    for(let i=j*tab.nx;i<(j+1)*tab.nx;i++) if(Math.abs(a[i])>m)m=Math.abs(a[i]);
  }
  return m;
}
function sampleGrid(g,a,x,y) {
  if(x<g.x0||y<g.y0||x>g.x1||y>g.y1||!a)return NaN;
  const fx=(x-g.x0)/(g.x1-g.x0)*(g.nx-1),fy=(y-g.y0)/(g.y1-g.y0)*(g.ny-1);
  const i=clip(Math.floor(fx),0,g.nx-2),j=clip(Math.floor(fy),0,g.ny-2);
  const k=j*g.nx+i,h=fx-i,v=fy-j;
  return ((1-h)*a[k]+h*a[k+1])*(1-v)+((1-h)*a[k+g.nx]+h*a[k+g.nx+1])*v;
}
function surface(canvas){
  const b=canvas.getBoundingClientRect(),w=Math.max(1,b.width),h=Math.max(1,b.height),dpr=clip(devicePixelRatio||1,1,2.5);
  const W=Math.round(w*dpr),H=Math.round(h*dpr);
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
  const g=canvas.getContext('2d');
  g.setTransform(W/w,0,0,H/h,0,0); g.clearRect(0,0,w,h);
  return {g,w,h,dpr};
}
function frameTransform(rect,w,h,left,right,top,bottom,flip=false){
  const {x0,x1,y0,y1}=rect;
  const r=Math.max(.01,Math.min((w-left-right)/(x1-x0),(h-top-bottom)/(y1-y0)));
  const W=(x1-x0)*r,H=(y1-y0)*r,L=left+(w-left-right-W)/2,T=top+(h-top-bottom-H)/2;
  return {x0,x1,y0,y1,flip,W,H,L,T,r,X:x=>L+(x-x0)*r,Y:y=>T+(flip?y1-y:y-y0)*r,
          xi:x=>x0+(x-L)/r,yi:y=>flip?y1-(y-T)/r:y0+(y-T)/r};
}
const text=(g,s,x,y,c=fog,size=12,align='left')=>{
  g.fillStyle=c;g.font=size+'px '+(g.monofont||'monospace');g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y);
};
function line(g,x,y,x2,y2,col,width=1) {
  g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
}
function oval(g,x,y,rx,ry,fill,stroke=null,width=1){
  if(rx<0||ry<0)return;
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);
  if(fill){g.fillStyle=fill;g.fill();}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}
}
function clipRect(g,tr) {
  g.save();g.beginPath();g.rect(tr.L,tr.T,tr.W,tr.H);g.clip();
}
function raster(g,tr,tab,q,scale,m) {
  const b=heatmap(tab,q,scale,m);
  const dx=tr.W/(tab.nx-1),dy=tr.H/(tab.ny-1);
  g.save();
  g.translate(tr.L-dx*.5,tr.T+(tr.flip?tr.H+dy*.5:-dy*.5));
  if(tr.flip)g.scale(1,-1);
  g.imageSmoothingEnabled=true;g.drawImage(b,0,0,tr.W+dx,tr.H+dy);
  g.restore();
}
function scaleBar(g,tr,margin=13){
  const k=[1,2,5,10,20,25,50,100,200,500,1000,2000].filter(s=>s*tr.r<=Math.max(63,tr.W*.23)).pop()||1;
  const x=tr.L+tr.W-k*tr.r,y=tr.T+tr.H+margin;
  line(g,x,y,x+k*tr.r,y,white,2);line(g,x,y-2.5,x,y+2.5,white);line(g,x+k*tr.r,y-2.5,x+k*tr.r,y+2.5,white);
  text(g,k+' µm',x-6,y,fog,11,'right');
}
function pointIn(canvas,e) {
  const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];
}
function download(name,rows){
  const href=URL.createObjectURL(new Blob([rows.join('\n')+'\n'],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=href;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(href),60000);
}
// Integrate unit E projected onto the selected display plane. The color field
// still uses all three physical components. Curves never cross unsolved space.
function flow(tab,tr) {
  const size=15, nx=Math.ceil(tr.W/size)+1,ny=Math.ceil(tr.H/size)+1,seen=new Uint16Array(nx*ny);
  const key=(x,y)=>Math.floor((x-tr.L)/size)+Math.floor((y-tr.T)/size)*nx;
  const b=tr.flip?tab.ey:tab.ez;
  function v(x,y) {
    const X=tr.xi(x), Y=tr.yi(y);
    const x1=sampleGrid(tab,tab.ex,X,Y),y1=sampleGrid(tab,b,X,Y)*(tr.flip?-1:1);
    const n=Math.hypot(x1,y1);
    if(!(n>.00001))return null;
    return [x1/n,y1/n];
  }
  const paths=new Path2D(), arrows=[];let job=0;
  for(let cy=tr.T+16;cy<tr.T+tr.H;cy+=31) for(let cx=tr.L+15;cx<tr.L+tr.W;cx+=31){
    if(seen[key(cx,cy)])continue;
    job++;
    const pair=[];
    for(const sign of [-1,1]){
      const line=[];let x=cx,y=cy,last=null;
      for(let step=0;step<200;step++){
        if(x<tr.L||x>=tr.L+tr.W||y<tr.T||y>=tr.T+tr.H)break;
        const k=key(x,y);
        if(seen[k]&&seen[k]!==job)break;
        const a=v(x,y); if(!a)break;
        const d=v(x+sign*1.7*a[0],y+sign*1.7*a[1])||a;
        if(last&&last[0]*d[0]+last[1]*d[1]<-.4)break;
        seen[k]=job;line.push([x,y]);last=d;
        x+=d[0]*sign*3.4; y+=d[1]*sign*3.4;
      }
      pair.push(line);
    }
    const L=pair[0].reverse().concat(pair[1].slice(1));
    if(L.length<4)continue;
    paths.moveTo(...L[0]);
    for(let j=1;j<L.length;j++) paths.lineTo(...L[j]);
    for(let j=Math.min(6,Math.ceil((L.length-1)*.52));j<L.length-1;j+=16){
      const a=L[j],b=L[j+1];
      arrows.push([a[0],a[1],Math.atan2(b[1]-a[1],b[0]-a[0])]);
    }
  }
  return {paths,arrows};
}
function vectors(g,v,scale) {
  if(!scale)return;
  g.save();g.strokeStyle='#05101758';g.lineWidth=2;g.stroke(v.paths);
  g.strokeStyle='#fbf8da94';g.lineWidth=.8;g.stroke(v.paths);
  const arrows=new Path2D();
  for(const [x,y,a] of v.arrows) {
    const p=Math.cos(a)*Math.sign(scale),q=Math.sin(a)*Math.sign(scale);
    arrows.moveTo(x-3*p+2.3*q,y-3*q-2.3*p);
    arrows.lineTo(x+3.6*p,y+3.6*q);
    arrows.lineTo(x-3*p-2.3*q,y-3*q+2.3*p);
  }
  g.lineCap='round';g.lineJoin='round';g.strokeStyle='#0a1619c4';g.lineWidth=2.8;g.stroke(arrows);
  g.strokeStyle='#ffffe3ee';g.lineWidth=1.35;g.stroke(arrows);g.restore();
}
// The packed geometry is shared with the 3D viewer. Slice the actual segment
// endpoints in y. Cell centers and their ellipsoid radii come from graph.json.
function anatomy(raw,starts,cells,axons,base,tr,sectionY,w,h,dpr) {
  const c=document.createElement('canvas'); c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
  const g=c.getContext('2d');g.setTransform(c.width/w,0,0,c.height/h,0,0);
  const soma=[],bins=[.45,.8,1.25,2.2,3.4].map(width=>({width,path:new Path2D()}));
  const near=sectionY-5,far=sectionY+5;
  const part=(x,y,z,u,v,t,a)=>{
    if((y<near&&v<near)||(y>far&&v>far))return;
    if(y!==v&&(y<near||v<near||y>far||v>far)) {
      const left=(near-y)/(v-y),right=(far-y)/(v-y);
      const f=clip(Math.min(left,right),0,1),j=clip(Math.max(left,right),0,1);
      const dx=u-x,dz=t-z;u=x+dx*j;t=z+dz*j;x+=dx*f;z+=dz*f;
    }
    const d=a*tr.r*2,k=d<.6?0:d<1?1:d<1.7?2:d<2.8?3:4;
    const p=bins[k].path;p.moveTo(tr.X(x),tr.Y(z));p.lineTo(tr.X(u),tr.Y(t));
  };
  for(const cell of cells){
    const id=cell.id; if(!base.valid[id])continue;
    const delta=Math.max(0,Math.abs(cell.y-sectionY)-5);
    if(delta<cell.ry){
      const scale=tr.r*Math.sqrt(1-delta*delta/(cell.ry*cell.ry));
      soma.push({id,x:tr.X(cell.x),y:tr.Y(cell.z),rx:Math.max(.7,cell.rx*scale),ry:Math.max(.7,cell.rz*scale)});
    }
    if(raw&&starts) {
      for(let j=starts[id],stop=starts[id+1];j<stop;j+=10) {
        if(raw[j+1]>=32)continue;
        const y=raw[j+3]*.01-240,v=raw[j+7]*.01-240;
        if((y<near&&v<near)||(y>far&&v>far))continue;
        part(raw[j+2]*.01-152,y,raw[j+4]*.01-42,raw[j+6]*.01-152,v,raw[j+8]*.01-42,(raw[j+5]+raw[j+9])*.0005);
      }
    } else if(axons&&axons[id]){
      const P=axons[id].points;
      for(let j=1;j<P.length;j++){
        const [x,y,z,r]=P[j-1],[u,v,t]=P[j];part(x,y,z,u,v,t,r);
      }
    }
  }
  g.save(); g.beginPath();g.rect(tr.L,tr.Y(0),tr.W,VMAXZ*tr.r);g.clip();
  g.lineJoin='round';g.lineCap='round';
  for(const {width,path} of bins) {
    g.lineWidth=width+1;g.strokeStyle='#0318233d';g.stroke(path);
    g.lineWidth=width;g.strokeStyle='#cfefec8c';g.stroke(path);
  }
  for(const p of soma){
    oval(g,p.x,p.y,p.rx,p.ry,'#0b2333a1','#ecf9f6a3',.75);
    if(p.rx>3)oval(g,p.x-p.rx*.16,p.y-p.ry*.07,p.rx*.56,p.ry*.56,'#cff5fa55');
  }
  g.restore();
  return {image:c,soma};
}
function projectedCell(g,c,tr,raw,starts,axons,overlay) {
  const x=tr.X(c.x),y=tr.Y(tr.flip?c.y:c.z);
  if(overlay) {
    const path=new Path2D();
    if(raw&&starts) {
      const outer=Math.round((VMAXZ+42)*100);
      for(let j=starts[c.id];j<starts[c.id+1];j+=10) {
        if(raw[j+1]>=32)continue;
        const za=raw[j+4],zb=raw[j+8];
        if(za>outer&&zb>outer)continue;
        let xa=raw[j+2],xb=raw[j+6],ya=tr.flip?raw[j+3]:za,yb=tr.flip?raw[j+7]:zb;
        // Truncate the selected neurites at the same outer boundary as the
        // cable calculation, including in the top-down projection.
        if(za>outer||zb>outer){
          const f=(outer-za)/(zb-za);
          const xx=xa+f*(xb-xa),yy=ya+f*(yb-ya);
          if(za>outer){xa=xx;ya=yy;}else{xb=xx;yb=yy;}
        }
        const bias=tr.flip?240:42;
        path.moveTo(tr.X(xa*.01-152),tr.Y(ya*.01-bias));
        path.lineTo(tr.X(xb*.01-152),tr.Y(yb*.01-bias));
      }
    }else if(axons&&axons[c.id]){
      path.moveTo(x,y);for(const [a,b,d] of axons[c.id].points)path.lineTo(tr.X(a),tr.Y(tr.flip?b:d));
    }
    g.lineCap='round';g.strokeStyle='#031721cf';g.lineWidth=3;g.stroke(path);
    g.strokeStyle='#ffefbe';g.lineWidth=1.25;g.stroke(path);
  }
  const radius=Math.max(5,tr.r*Math.max(c.rx,tr.flip?c.ry:c.rz)+2);
  oval(g,x,y,radius,radius,null,'#071923',4.2);
  oval(g,x,y,radius,radius,null,white,1.7);
  oval(g,x,y,1.3,1.3,white);
  const label='#'+c.id, width=label.length*7+10;
  const px=clip(x+radius+6+width>tr.L+tr.W?x-radius-width-7:x+radius+7,tr.L,tr.L+tr.W-width);
  const py=clip(y-radius-14,tr.T+10,tr.T+tr.H-10);
  g.fillStyle='#071923d9';g.fillRect(px,py-9,width,18);
  text(g,label,px+5,py,white,11.5);
}
function cutElectrodes(g,m,u,tr) {
  if(!m.contacts.length)return;
  const z=tr.Y(m.z),s=m.z<0?-1:1;
  const h=clip(6*tr.r,3,9);
  g.fillStyle='#56748166';g.fillRect(tr.L,s===1?z:z-h,tr.W,h);
  function draw(x1,x2,amp) {
    if(x2<x1)return;
    const x=tr.X(x1),w=(x2-x1)*tr.r;
    const fill=amp>0?warm:amp<0?ice:'#92aab1';
    g.fillStyle=fill;g.fillRect(x,s>0?z:z-h,Math.max(.8,w),h);
    line(g,x,z,tr.X(x2),z,white,.95);
    if(w>16&&amp)text(g,amp>0?'+':'−',x+w/2,z+s*(h+7),fill,12,'center');
  }
  for(const p of m.contacts){
    const dy=Math.abs(p.y-m.options.y),r=a=>Math.sqrt(Math.max(0,a*a-dy*dy));
    const amp=p.current*u.wave.scale;
    if(dy<p.r)draw(p.x-r(p.r),p.x+r(p.r),amp);
    if(p.outer&&dy<p.outer) {
      draw(p.x-r(p.outer),p.x-r(p.inner),-amp);
      draw(p.x+r(p.inner),p.x+r(p.outer),-amp);
    }
  }
}
function planeElectrodes(g,m,u,tr,detail) {
  const a=m.options;
  if(m.contacts.length)for(const p of m.contacts) {
    const x=tr.X(p.x),y=tr.Y(p.y),r=tr.r*p.r,amp=p.current*u.wave.scale;
    const fg=amp>0?warm:amp<0?ice:'#93abb483',ret=amp>0?ice:amp<0?warm:'#93abb483';
    const q=amp?Math.min(1,Math.abs(p.gain||0)):0;
    g.save();
    g.globalAlpha=detail?.15+.48*q:.04+.12*q;
    oval(g,x,y,r,r,fg);
    g.globalAlpha=1;g.setLineDash(detail?[]:[4,3]);
    oval(g,x,y,r,r,null,fg,detail?1.5:1);
    if(p.outer) {
      const dr=(p.inner+p.outer)*.5*tr.r;
      oval(g,x,y,dr,dr,null,ret,detail?Math.max(1,(p.outer-p.inner)*tr.r):1);
    }
    if(detail&&r>=8&&amp)text(g,amp>0?'+':'−',x,y,white,13,'center');
    g.restore();
  }
  if(a.mode==='opto'||a.mode==='hybrid') {
    g.save();g.setLineDash([4,4]);
    if(a.pattern!=='image')oval(g,tr.X(a.x),tr.Y(a.y),a.spot*tr.r,a.spot*tr.r,null,warm,1.5);
    else{g.strokeStyle=warm;g.strokeRect(tr.X(175),tr.Y(80),270*tr.r,160*tr.r);}
    g.restore();
  }
}
function layerCaptions(g,tr,m){
  const labels=[];
  for(const layer of m.layers) {
    const a=Math.max(layer.z0,tr.y0),b=Math.min(layer.z1,tr.y1);
    if(!(b>a))continue;
    const y=tr.Y(a),short={'RPE / BrM':'RPE','Vitreous':'Vitr.','Debris':'Gap','Choroid':'Chor.'}[layer.name]||layer.name;
    const cy=tr.Y((a+b)*.5);
    if((b-a)*tr.r>9||['GCL','NFL','IPL','INL'].includes(layer.name))labels.push([short,cy]);
    if(y>tr.T+.3){
      g.setLineDash([4,4]);line(g,tr.L,y,tr.L+tr.W,y,'#d4eeed60',.8);g.setLineDash([]);
    }
  }
  let low=tr.T-9;
  for(const pair of labels) {
    const [name,y]=pair,k=Math.max(y,low+14);
    text(g,name,tr.L-14,k,['NFL','GCL','IPL','INL'].includes(name)?white:fog,11,'right');
    line(g,tr.L-10,k,tr.L-1,y,'#6f969e',.85);low=k;
  }
}
function tracePlot(canvas,trace,t,meta,c,zoom,font) {
  const {w,h,g}=surface(canvas);g.monofont=font;
  const isO=meta.options.mode==='opto',hyb=meta.options.mode==='hybrid';
  const laneHeight=(h-34)*.5;
  const limit=zoom?Math.min(meta.duration,2.8*meta.options.width):meta.duration;
  const left=13,right=w-15;
  const X=u=>left+(right-left)*u/limit;
  const marks=trace.points.filter(p=>p.t<=limit);
  const extra=trace.points[marks.length];if(extra)marks.push(extra);
  g.fillStyle=bg;g.fillRect(0,0,w,h);
  for(let j=0;j<2;j++){
    const top=j*laneHeight+8,main=j?'dv':isO?'irradiance':'current';
    const unit=j?'mV':isO?'mW/mm²':'µA';
    let bound=0;
    const split=hyb&&j;
    for(const mark of marks) bound=Math.max(bound,Math.abs(mark[main]||0),split?Math.max(Math.abs(mark.electric),Math.abs(mark.optical)):0);
    if(!j&&hyb)g.fillStyle='#ffcb761c';
    const y0=top+22,y1=top+laneHeight-9,span=y1-y0;
    const Y=u=>y0+(isO&&!j?1:.5)*span*(1-u/(bound||1));
    g.fillStyle='#122c37';g.fillRect(left,y0,right-left,span);
    const lit=hyb?meta.photoPeak:meta.options.width;
    g.fillStyle=hyb||isO||meta.options.mode==='prima'?'#ffce7f20':'#80defe18';
    g.fillRect(left,y0,X(Math.min(limit,lit))-left,span);
    line(g,left,Y(0),right,Y(0),'#7190969c',.7);
    const title=j?(BIP.has(c.type)?'Terminal ΔV':GANG.has(c.type)?'Soma ΔV':'No passive model'):isO?'Amber light':'Center current';
    const col=j?mint:isO?warm:ice;
    text(g,title,left,top+10,col,12);
    text(g,(isO&&!j?'':'±')+val(bound,unit),right,top+10,white,11.3,'right');
    g.save();g.beginPath();g.rect(left,y0-3,right-left,span+6);g.clip();
    function plot(key,color,width) {
      g.beginPath();g.lineWidth=width;g.strokeStyle=color;
      for(const p of marks)g.lineTo(X(p.t),Y(p[key]||0));
      g.stroke();
    }
    if(split){plot('electric',ice,1.1);plot('optical',warm,1.1);}
    if(!j||hasDV(c))plot(main,col,1.9);
    if(t<=limit)line(g,X(t),y0,X(t),y1,white,1.2);
    g.restore();
  }
  const ticks=w<380?2:4;
  for(let i=0;i<=ticks;i++){
    const v=limit*i/ticks;
    text(g,val(v,i===ticks?'ms':''),X(v),h-14,fog,11,i===0?'left':i===ticks?'right':'center');
  }
  return x=>clip((x-left)/(right-left),0,1)*limit;
}

function mount(host,cfg={}) {
  if(!host || !cfg.graph?.cells) throw new Error('ImplantPanel requires a mount point and the retinal graph.');
  const el=document.createElement('div');el.className='vif';el.innerHTML=template(cfg);
  host.replaceChildren(el);
  const cells=cfg.graph.cells,axons=cfg.axons;
  const ui=Object.fromEntries([...el.querySelectorAll('[data-k]')].map(n=>[n.dataset.k,n]));
  const action=k=>el.querySelector('[data-act="'+k+'"]');
  const put=(k,s)=>{s=String(s);if(ui[k].textContent!==s)ui[k].textContent=s;};
  const pair=(k,visible,value)=>{ui[k].parentNode.hidden=!visible; if(visible)put(k,value);};
  const props=getComputedStyle(el),mono=props.getPropertyValue('--mono').trim()||'monospace';
  let raw,starts,worker,resizeWatcher,seq=0,pickN=0,frameN=0,compareN=0;
  let data=null,meta=null,state=null,drawCache={},extrema={},trSection,trPlan,traceTime;
  let mode=Object.hasOwn(MODES,cfg.mode)?cfg.mode:'prima', init=false,dead=false,busy=true;
  let id=Number.isInteger(cfg.id)&&names[cells[cfg.id]?.type]?cfg.id:mode==='prima'?5232:5233;
  let pendingID=id,defaults,local={},shared={x:310,y:0,sigma:1,profile:'layered',pattern:'single'};
  let q=mode==='opto'?'light':'E',pathway='all',mapArray=false,zoom=true,site=0;
  let arcOpen=false,arcIndex=0,axonPick;
  const populations={};
  let mapsOpen=false;
  let sample=cfg.sample,source=null,compare=false,compareQueue=[],staleCompare=true,rerun=false;
  let play=false,raf=0,redraw=0,drag=null,lastTime=null,seek=null,needFrame=false;
  let timer,delayed=0,solving=false,picking=false,pulseBusy=false;
  const endpoint=(url,fallback)=>url?new URL(url,document.baseURI).href:new URL(fallback,DIR).href;
  const optionsNow=(device=mode)=>({...local[device],...shared,mode:device});
  const eventCtl=new AbortController(),on=(node,name,fn)=>node.addEventListener(name,fn,{signal:eventCtl.signal});
  const setErr=(msg,key='error')=>{ui[key].hidden=!msg; put(key,msg||'');};
  function configure() {
    const o=optionsNow(),d=MODES[mode],isP=mode==='prima',isS=mode==='supra',isO=mode==='opto',isH=mode==='hybrid',hasLight=isO||isH;
    for(const k of Object.keys(MODES))action('dev-'+k).setAttribute('aria-pressed',String(k===mode));
    put('heading',d.title);put('deck',d.deck);
    if(!init)return;
    const pairs=[['single',isO?'One spot':'One site'],['cluster',isO?'Three spots':'Neighboring sites']];
    if(typeof sample==='function'||cfg.onSample)pairs.push(['image','Image frame']);
    const sliders=[];
    if(!isP&&!isO)sliders.push(range(o,'current','Current',0,isS?300:100,1,'µA'));
    if(isP||hasLight)sliders.push(range(o,'irradiance',isP?'Near-infrared':'Amber light',0,isP?4:1,isP?.05:.01,'mW/mm²'));
    if(!isO)sliders.push(range(o,'gap',isS?'Choroid':isP?'Debris gap':'Fluid gap',isS?100:5,isS?500:isP?100:250,isS?5:1,'µm'));
    sliders.push(range(o,'width',isO||isP?'Flash':'Phase width',isO||isP?1:.05,isO?20:isP?10:2,isO||isP?.1:.05,'ms'));
    ui.inputs.style.setProperty('--vf-controls',sliders.length);
    ui.inputs.innerHTML=choice(o,'pattern','Drive',pairs)+sliders.join('')+'<div class="vf-row">'+btn('fine',ui.fine.hidden?'Fine controls +':'Hide controls −')+btn('reset','Reset','vf-link')+'</div>';
    action('fine').setAttribute('aria-expanded',String(!ui.fine.hidden));
    const detail=[range(o,'x','Center x',175,445,1,'µm'),range(o,'y','Center y',-80,80,1,'µm')];
    if(!isO)detail.push(choice(o,'profile','Conductivity',[['layered','Layered A'],['literature','Layered B'],['uniform','Uniform inner retina']]),range(o,'sigma','Tissue conductivity',.5,2,.05,'×'));
    if(hasLight) {
      detail.push(choice(o,'target','Light-sensitive cells',[['rgc','Ganglion cells'],['bipolar','Bipolar cells']]),range(o,'expression','Opsin conductance',0,1,.01,'×'));
      if(o.pattern!=='image')detail.push(range(o,'spot','1/e² beam radius',10,120,1,'µm'));
    }
    if(cfg.onPulse)detail.push(choice({pathway},'pathway','Send pulse to',[['all','Both populations'],['direct','Ganglion cells only'],['network','Bipolar cells only']]));
    ui.sliders.innerHTML=detail.join('');
    put('fineCaption',(isH?'The amber flash lasts 8 ms. ':'')+
        (hasLight?'Selective expression and the optical profile are model assumptions. ':'')+
        (cfg.onPulse?'“Send pulse” applies the modeled voltage to the chosen populations only, with all synaptic links retained. These options leave the field and passive traces here unchanged.':''));
    const quantities=isO?[['light','Light intensity']]:[['E','Electric field'],['mv','Potential']];
    if(isH)quantities.push(['light','Light intensity']);
    quantities.push(['dv','Cell voltage']);
    if(!quantities.some(z=>z[0]===q))q=quantities[0][0];
    ui.quantity.innerHTML=options(quantities,q);
    ui.photo.hidden=o.pattern!=='image';
    ui.vectors.parentNode.hidden=q==='dv'||q==='light';
    action('array').hidden=isO;
    if(isO)mapArray=false;
    action('array').textContent=mapArray?'Local plane':'Contact layout';
    action('peak').textContent=isO?'Flash end':isP?'Flash start':'First phase';
    action('zoom').textContent=zoom?'Full duration':'Early interval';
    if(action('pulse'))action('pulse').title='Apply the filtered pulse to '+({all:'both populations',direct:'ganglion somata only',network:'bipolar terminals only'})[pathway]+' in the neural simulation.';
    if(!ui.photo.hidden) put('sourceNote',isP?'The 270 × 160 µm image covers only a few pixels. Each collecting ring scales the same reference waveform by its share of the light. This approximation omits brightness-dependent changes in pulse shape.':
        isO?'The fixed luminance frame supplies the optical pattern in a 270 × 160 µm window. The beam center no longer controls the image.':
        isH?'The same projected frame drives the disk average and the spatial amber pattern. Sample again when the source changes.':
        'Each disk samples the mean luminance within its overlap with this 270 × 160 µm window. One large contact can pool most of the frame.');
  }
  function snapshot() {
    if(!meta||!state)return null;
    return {mode:meta.options.mode,params:{...meta.options},time:state.t,frame:state.frame,contacts:meta.contacts,
            cellId:state.id,playing:play,duration:meta.duration,peak:meta.peak,wave:state.wave,cell:state.cell,
            layers:meta.layers,z:meta.z,pitch:meta.pitch,valid:data.base.valid,photoPeak:meta.photoPeak,phaseCharge:meta.phaseCharge,model:meta.model};
  }
  function send(cmd,fields={}){worker.postMessage({cmd,seq,id,...fields});}
  function updateControlState(){
    const flag=busy||picking||!data;
    for(const k of ['play','peak','cellsCSV','traceCSV','gridCSV','inspect','tissue','strongest','center','compare','pulse','mapsPlay','mapInspect','toSection','goAxon','axonCSV','bend','siteCSV','array']) {
      const btn=action(k);if(btn)btn.disabled=flag||k==='pulse'&&pulseBusy;
    }
    ui.mapsScrub.disabled=ui.scrub.disabled=flag;
    ui.site.disabled=flag;
    ui.contacts.hidden=busy||!mapArray;
    ui.population.setAttribute('aria-busy',String(flag));
    ui.area.setAttribute('aria-busy',String(busy));
    ui.wait.hidden=!busy;
  }
  function readSource(fromTrial=false){
    if(fromTrial&&cfg.onSample){
      const frozen=cfg.onSample();
      if(typeof frozen==='function')sample=frozen;
    }
    if(typeof sample!=='function')return false;
    const s=new Float32Array(270*160),g=ui.source.getContext('2d'),pic=g.createImageData(270,160);
    for(let y=0;y<160;y++)for(let x=0;x<270;x++){
      const amp=Number(sample(175+x+.5,y-80+.5));
      const i=y*270+x,j=((159-y)*270+x)*4;
      s[i]=num(amp)?clip(amp,0,1):0;
      const v=Math.round(255*Math.pow(s[i],1/2.2));
      pic.data[j]=v;pic.data[j+1]=v;pic.data[j+2]=v;pic.data[j+3]=255;
    }
    source=s;g.putImageData(pic,0,0);
    return true;
  }
  function postSolve() {
    if(dead||!init)return;
    if(solving) {rerun=true;return;}
    if(shared.pattern==='image'&&!source&&!readSource()){
      shared.pattern='single'; configure();
    }
    rerun=false;solving=true;
    send('solve',{id:pendingID,opts:optionsNow(),raster:shared.pattern==='image'?source:null});
  }
  function solve(wait=0) {
    if(!init||dead)return;
    pause();busy=true;picking=false;pulseBusy=false;
    needFrame=false;seek=null;pickN++;frameN++;seq++;
    if(action('pulse'))action('pulse').textContent='Send pulse';
    if(solving)rerun=true;
    resetCompare();setErr('');updateControlState();put('status','Solving…');
    clearTimeout(timer);
    if(wait)timer=setTimeout(postSolve,wait);else postSolve();
  }
  function setGeometry(geometry){
    raw=geometry||null;
    if(raw) {
      starts=new Int32Array(cells.length+1);
      for(let i=0;i<raw.length;i+=10)starts[raw[i]+1]+=10;
      for(let j=1;j<starts.length;j++)starts[j]+=starts[j-1];
    }else starts=null;
    redrawSoon();
  }
  function setImage(fn,refresh=false) {
    const first=typeof sample!=='function';
    sample=fn;
    if(first&&init)configure();
    if(refresh&&init&&shared.pattern==='image'&&readSource())solve();
  }
  function useImage(fn=sample) {
    if(dead||typeof fn!=='function')return false;
    sample=fn;
    readSource();
    shared.pattern='image';
    if(init){configure();solve();}
    return true;
  }
  function updateScale() {
    extrema={dv:data.vmax};
    for(const k of ['mv','E','light'])extrema[k]=Math.max(measure(data.section,k,true),measure(data.plane,k));
    for(const k of ['mv','E','light']){
      if(!extrema[k])extrema[k]=measure(data.section,k);
    }
  }
  function respond({data:d}) {
    if(dead)return;
    if(d.cmd==='init'){
      init=true;defaults=d.modes;setErr(d.fallback,'cableError');
      local=Object.fromEntries(Object.keys(MODES).map(k=>[k,{...defaults[k]}]));
      configure();solve();return;
    }
    if(d.cmd==='solve'||d.for==='solve') {
      solving=false;
      if(rerun){clearTimeout(timer);postSolve();return;}
    }
    if(d.seq!=null&&d.seq!==seq)return;
    if(d.cmd==='error'){
      if(d.for==='init'){workerError(d);return;}
      if(d.for==='pulse'){pulseBusy=false;action('pulse').textContent='Send pulse';}
      if(d.for==='solve'||d.for==='pick') {busy=false;picking=false;ui.area.setAttribute('aria-busy','false');}
      if(d.for==='frame'){needFrame=false;pause();}
      updateControlState();setErr('Calculation unavailable. '+d.message);put('status','Check inputs');return;
    }
    if(d.cmd==='solve') {
      busy=false;data=d;meta=d.meta;state=d.state;id=state.id;drawCache={};
      if(pendingID!==id) {focus(pendingID);return;}
      renderSolution();return;
    }
    if(d.cmd==='pick') {
      if(d.request!==pickN)return;
      state=d.state;id=state.id;data.trace=d.trace;data.profile=d.profile;data.plane=d.plane;data.state=d.state;
      picking=false;drawCache.plan=null;renderSolution();return;
    }
    if(d.cmd==='frame'){
      if(d.request!==frameN||d.state.id!==id)return;
      needFrame=false;state=d.state;data.state=state;
      if(zoom&&state.t>meta.options.width*2.8){zoom=false;action('zoom').textContent='Early interval';}
      renderFrame();
      if(seek!=null){const t=seek;seek=null;setTime(t);}
      return;
    }
    if(d.cmd==='compare') {
      if(compare&&d.request===compareN&&d.comparison.id===id) {
        drawCompare(d.comparison);
        nextComparison();
      }
      return;
    }
    if(d.cmd==='pulse') {
      pulseBusy=false;
      action('pulse').textContent='Send pulse';updateControlState();
      d.pulse.pathway=pathway;
      cfg.onPulse?.(d.pulse,mode);return;
    }
    if(d.cmd==='data')exportCells(d);
  }
  function select(k) {
    if(dead||!Object.hasOwn(MODES,k))return;
    mode=k;mapArray=false;site=0;zoom=mode!=='opto';q=mode==='opto'?'light':'E';
    configure();solve();
  }
  function focus(i) {
    i=Number(i);
    if(!Number.isInteger(i)||!names[cells[i]?.type]||(data&&!data.base.valid[i])){
      setErr('Choose an inner retinal neuron. For example, enter 5232 or 5233.','probeError');
      return false;
    }
    setErr('','probeError');pendingID=i;
    if(!init||busy)return true;
    if(id===i&&!picking){cfg.onUpdate?.(snapshot());return true;}
    pause();picking=true;needFrame=false;seek=null;frameN++;
    put('status','Selecting cell…');resetCompare();
    updateControlState();
    send('pick',{id:i,t:state.t,request:++pickN});return true;
  }
  function setTime(t){
    if(dead||busy||picking||!state)return;
    t=clip(t,0,meta.duration);
    if(needFrame){seek=t;return;}
    needFrame=true;
    send('frame',{t,request:++frameN});
  }
  function pause() {
    play=false;cancelAnimationFrame(raf);raf=0;lastTime=null;
    action('mapsPlay').textContent=action('play').textContent='▷ Play';
  }
  function playback() {
    if(play){pause();return;}
    if(!meta||busy||picking)return;
    play=true;action('mapsPlay').textContent=action('play').textContent='Ⅱ Pause';
    // Expand short pulses while preserving a linear physical time axis.
    const h=Math.min(meta.duration,.05+2.45*meta.options.width),a=meta.duration;
    const f=t=>t<h?.53*t/h:.53+.47*(t-h)/(a-h);
    const inv=u=>u<.53?u*h/.53:h+(u-.53)*(a-h)/.47;
    let offset=state.t>=meta.duration-.001?0:f(state.t),start=performance.now();
    function step(now){
      if(!play||dead)return;
      if(lastTime==null||now-lastTime>42) {
        lastTime=now;const elapsed=offset+(now-start)/6500;
        setTime(inv(clip(elapsed,0,1)));
        if(elapsed>=1){pause();return;}
      }
      raf=requestAnimationFrame(step);
    }
    raf=requestAnimationFrame(step);
  }
  function renderSolution(){
    put('status',meta.options.mode==='opto'?'Optical drive':meta.active+' active '+(meta.active===1?'site':'sites'));
    ui.mapsScrub.max=ui.scrub.max=meta.duration;
    updateScale();updateControlState();updateLegend();
    put('mapsNeg',val(-extrema.dv));put('mapsPos',val(extrema.dv));
    const {options:o}=meta;
    put('cutAt','y = '+val(o.y,'µm',4));
    put('cellHeading','Cell #'+id);
    ui.id.value=id;put('cellName',names[cells[id].type]);
    const c=cells[id],opt=mode==='opto',hyb=mode==='hybrid',pv=mode==='prima',isB=BIP.has(c.type);
    put('coords','Soma at ('+[c.x,c.y,c.z].map(v=>fixed(v,1)).join(', ')+') µm');
    put('driveLabel',opt?'Projector input':'Center contact');
    put('fieldLabel',opt?'Intensity at soma':'Field at soma');
    put('potLabel',opt?'Opsin current':'External potential');
    put('proxyLabel',isB?'Passive ΔV · terminal':hasDV(c)?'Passive ΔV · soma':'Passive voltage');
    const th=meta.layers.filter(l=>l.name!=='Vitreous').map(l=>l.name+' '+val(l.sigma)).join(', ');
    put('layerNote','Conductivity in S/m for this configuration, from the inner retina outward — '+th+'.');
    ui.steps.innerHTML=btn('start','Onset')+btn('end',opt||pv?'Flash end':'Phase end')+
      (opt?'':btn('return',pv?'Discharge':'Return phase'))+(hyb?btn('flash','Flash end'):'')+
      (hasDV(c)?btn('extreme','Largest |ΔV|'):'')+btn('late','Recovery');
    let tip=opt?'A two-state gate converts local amber intensity to a current.':pv?
      'The pixel charges during the near-infrared flash, then discharges through the modeled shunt.':
      'The second phase reverses the current. The displayed extracellular field changes with the drive.';
    if(pv&&meta.circuit?.tau)tip+=' Pixel time constant '+val(meta.circuit.tau,'ms')+'.';
    if(hyb)tip+=' The lower trace separates electrical (blue) and light-gated (gold) responses from their sum (mint).';
    if(!opt)tip+=' First-phase charge at the center is '+val(meta.phaseCharge,'nC')+'.';
    put('traceNote',tip+' Tap either trace to read a time point. Playback expands the first phases. The time axis stays linear.');
    const targeted=(o.target==='rgc'?GANG:BIP).has(c.type);
    const origin=opt||hyb?targeted?'The selected cell expresses light-sensitive channels in this scenario. ':'Only '+(o.target==='rgc'?'ganglion':'bipolar')+' cells express light-sensitive channels here. Try '+(o.target==='rgc'?'ganglion #5233':'bipolar #5232')+' or change the target in Fine controls. ':'';
    put('cellNote',origin+(!hasDV(c)?'This cell has a field sample and no passive voltage model.':opt?'The cell response uses a single passive membrane.':isB?
        'The electrical estimate represents the mean voltage at the bipolar output sites.':
        'The cell estimate refers to its soma. Axon bends also affect how the field varies along a fiber.'));
    put('cableNote',meta.model==='passive-cable'?'The electrical response uses a reduced passive cable calculation for 3,166 retinal trees. A sum of 16 time components approximates their transients. Light-gated current drives a separate passive membrane.':'The electrical response uses a two-compartment fallback. Light-gated current drives a separate passive membrane.');

    configureSites();updateProfile();determineHeights();renderFrame();refreshCompare();
  }
  function configureSites(){
    const p=meta.contacts[0],detail=mapArray&&!!p;
    ui.contacts.hidden=!detail;
    ui.plan.classList.toggle('vf-in-layout',detail);
    ui.plan.setAttribute('aria-label',detail?'Choose a local contact by tapping it or using the arrow keys.':
        'Move stimulation center. Arrow keys move 1 micrometer. Hold Shift for 10.');
    put('guide','Tap a soma in the section to inspect it. '+
        (detail?'Select a contact in the layout. Choose Local plane to move the source.':
          mode==='opto'&&meta.options.pattern==='image'?'The projected image stays fixed.':'Drag the surface view to reposition the source.')+
        ' A single slowed pulse tests the retina after photoreceptor loss. ΔV estimates passive polarization. Firing thresholds remain unknown.');
    if(!detail)return;
    site=clip(site,0,meta.contacts.length-1);
    ui.site.innerHTML=options(meta.contacts.map((p,i)=>[i,'Site '+(i+1)+(i===0?' · center':'')]),site);
    const r=meta.circuit;
    ui.circuit.hidden=mode!=='prima'||!r||!num(state.wave.unitCurrent);
    put('siteNote','Local geometry only. Disk diameter '+val(2*p.r,'µm')+' with '+val(meta.pitch,'µm')+' spacing. '+
       (p.outer?'Each return ring spans radii '+val(p.inner)+' to '+val(p.outer,'µm')+' and carries the opposite current.':
         'The model places a shared return at a distance.')+' Site numbers label this local view.');
    if(!ui.circuit.hidden)put('circuitSpecs','Active and return capacitances Cₐ and Cᵣ are '+val(r.Ca)+' and '+val(r.Cr,'nF')+
      '. Tissue resistance Rₑ is '+val(r.Re,'kΩ')+', shunt Rₛ is '+val(r.Rs,'kΩ')+' and the time constant is '+val(r.tau,'ms')+
      '. The idealized diode pair limits voltage at '+val(r.clamp,'mV')+'.');
  }
  function updateSite(index=site){
    if(!mapArray||!meta?.contacts.length||busy)return;
    site=clip(index,0,meta.contacts.length-1);
    ui.site.value=site;
    const p=meta.contacts[site],w=state.wave;
    put('siteCoords','('+[p.x,p.y,p.z].map(u=>fixed(u,1)).join(', ')+') µm');
    put('siteGain',val(p.gain*100)+'%');
    put('siteAmps',val(p.current*w.scale,'µA'));
    put('siteQ',val(w.unitCharge*p.gain,'nC'));
    put('siteQ1',val(meta.phaseReference*p.gain,'nC'));
    if(ui.circuit.hidden)return;
    const r=meta.circuit;
    const v=1000*w.unitCharge/r.C+w.unitCurrent*r.Re,i=r.Ip*w.lightScale;
    const clampCurrent=Math.max(0,i-v/r.Rs-w.unitCurrent);
    put('circuitI',val(i,'µA'));put('circuitV',val(v,'mV'));
    put('circuitT',val(w.unitCurrent,'µA'));put('circuitS',val(v/r.Rs,'µA'));
    put('circuitD',val(clampCurrent<1e-10?0:clampCurrent,'µA'));
    put('circuitQ',val(w.unitCharge,'nC'));
    ui.circuitArrow.setAttribute('transform',w.unitCurrent<0?'rotate(180 295.5 32)':'');
    ui.circuitArrow.setAttribute('fill',w.unitCurrent<0?ice:w.unitCurrent>0?warm:'none');
  }
  function updateLegend(){
    const m=extrema[q];
    put('legend',({E:'|E| · V/m',mv:'External φ · mV',light:'Light · mW/mm²',dv:'Passive ΔV · mV'})[q]);
    ui.ramp.style.background='linear-gradient(90deg,'+ramps[q].join(',')+')';
    put('lo',signed(q)?val(-m):'0');put('hi',(m>0?'≥':'')+val(m));
    put('legendNote',q==='dv'?'Soma locations · signed √ scale':'Retinal maximum · √ scale');
    put('mark','○  #'+id+' · '+names[cells[id].type]);
    ui.vectors.parentNode.hidden=q==='dv'||q==='light';
    if(q==='dv')ui.anatomy.checked=true;
  }
  function renderFrame() {
    if(!data||busy||dead)return;
    const c=cells[id],p=state.cell,s=state.wave,t=state.t,o=meta.options;
    const opt=mode==='opto',hyb=mode==='hybrid',pv=mode==='prima',passive=hasDV(c);
    put('drive',opt?val(s.irradiance,'mW/mm²'):val(s.current,'µA'));
    put('somaE',opt?val(p.light,'mW/mm²'):val(p.E,'V/m'));
    put('somaV',opt?val(p.photo,'pA'):val(p.mv,'mV'));
    put('dv',passive?val(p.dv,'mV'):'—');
    pair('xyz',!opt,[p.ex,p.ey,p.ez].map(z=>val(z)).join(' · '));
    pair('af',!opt&&GANG.has(c.type)&&!!axons?.[id],val(p.af));
    pair('photoA',hyb&&passive,val(p.photo,'pA'));
    pair('elec',passive&&!opt,val(p.electric,'mV'));
    pair('lightV',passive&&(opt||hyb),val(p.optical,'mV'));
    pair('extreme',passive,val(data.trace.top,'mV')+' at '+val(data.trace.tTop,'ms'));
    pair('charge',!opt,val(s.charge,'nC'));
    ui.scrub.value=t;put('time',fixed(t,2)+' ms');
    put('phase',opt?t<=o.width?'Amber flash':'Recovery':pv?t<=o.width?'Infrared flash':'Discharge':
        t<=o.width?'Cathodic':t<=2*o.width?'Anodic':hyb&&t<=meta.photoPeak?'Amber flash':'Recovery');
    draw();cfg.onUpdate?.(snapshot());
  }
  function determineHeights() {
    if(!data||!ui.crossBox.clientWidth)return;
    const box=ui.crossBox.clientWidth,tab=data.section;
    const height=clip((box-65)*(tab.y1-tab.y0)/(tab.x1-tab.x0)+47,200,610);
    ui.crossBox.style.minHeight=Math.round(height)+'px';
  }
  function redrawSoon() {
    drawCache={};
    if(dead||redraw)return;
    redraw=requestAnimationFrame(()=>{redraw=0;determineHeights();draw();});
  }
  function factor(k) {
    return k==='light'?state.wave.lightScale:k==='mv'?state.wave.scale:Math.abs(state.wave.scale);
  }
  function drawSection(){
    const can=ui.cross,{w,h,g,dpr}=surface(can),tab=data.section;
    if(w<40||h<40)return;
    g.monofont=mono;
    const tr=trSection=frameTransform(tab,w,h,52,12,14,30),key=w+'/'+h+'/'+dpr;
    if(!drawCache.section||drawCache.section.key!==key) {
      drawCache.section={key,tissue:anatomy(raw,starts,cells,axons,data.base,tr,tab.at,w,h,dpr),v:null};
    }
    const {tissue}=drawCache.section;
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    clipRect(g,tr);
    if(q!=='dv')raster(g,tr,tab,q,factor(q),extrema[q]);
    else {
      g.fillStyle='#0c222b';g.fillRect(tr.L,tr.Y(0),tr.W,tr.r*VMAXZ);
    }
    if(ui.anatomy.checked){
      g.globalAlpha=q==='dv'?.8:.72;
      g.drawImage(tissue.image,0,0,w,h);g.globalAlpha=1;
    }
    if(q==='dv')for(const p of tissue.soma) {
      if(!hasDV(cells[p.id]))continue;
      oval(g,p.x,p.y,p.rx,p.ry,table.dv[colorValue('dv',state.frame[p.id],extrema.dv)].css,'#d7f0ee82',.6);
    }
    if((q==='E'||q==='mv')&&ui.vectors.checked){
      drawCache.section.v ||= flow(tab,tr);
      vectors(g,drawCache.section.v,state.wave.scale);
    }
    cutElectrodes(g,meta,state,tr);
    projectedCell(g,cells[id],tr,raw,starts,axons,ui.anatomy.checked);
    g.restore();
    layerCaptions(g,tr,meta);
    g.strokeStyle='#7699a0';g.lineWidth=.7;g.strokeRect(tr.L,tr.T,tr.W,tr.H);
    scaleBar(g,tr,15);
    text(g,'+x →',tr.L,tr.T+tr.H+15,fog,11);
    text(g,'z ↓',tr.L-14,tr.T+tr.H+15,fog,11,'right');
    if(drawCache.hover)spotHint(...drawCache.hover);else defaultFieldNote();
  }
  function defaultFieldNote() {
    if(!meta)return;
    const c=cells[id],off=Math.abs(c.y-meta.options.y)>5+c.ry;
    const tag=off?'#'+id+' off plane · projected':(raw?'10 µm slab':'Somas and local axons');
    const detail=mode==='opto'?'595 nm':meta.contacts.length?'Ø '+val(meta.contacts[0].r*2,'µm',4):'';
    put('fieldTip',tag+'  /  '+detail+'  /  '+(mode==='opto'?'light':'z '+val(meta.z,'µm',4)));
  }
  function arrayFrame(){
    const a=meta.contacts;
    const r=a[0]?.outer||a[0]?.r||0;
    const x0=Math.min(...a.map(p=>p.x-r),175),x1=Math.max(...a.map(p=>p.x+r),445);
    const y0=Math.min(...a.map(p=>p.y-r),-80),y1=Math.max(...a.map(p=>p.y+r),80);
    return {x0:x0-10,x1:x1+10,y0:y0-10,y1:y1+10};
  }
  function drawPlan() {
    const can=ui.plan,{w,h,g}=surface(can),tab=data.plane;
    if(w<40||h<40)return;
    g.monofont=mono;
    const detail=mapArray&&meta.contacts.length>0;
    const bound=detail?arrayFrame():tab;
    const tr=trPlan=frameTransform(bound,w,h,14,14,21,28,true);
    put('planTitle',detail?'Array detail':'At z = '+val(tab.at,'µm',4));
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    clipRect(g,tr);
    if(detail){
      g.fillStyle='#112b35';g.fillRect(tr.L,tr.T,tr.W,tr.H);
      if(source&&shared.pattern==='image'){
        g.globalAlpha=.65;
        g.drawImage(ui.source,tr.X(175),tr.Y(80),270*tr.r,160*tr.r);
        g.globalAlpha=1;
      }
      g.strokeStyle='#a2ead4';g.lineWidth=1.25;g.strokeRect(tr.X(175),tr.Y(80),270*tr.r,160*tr.r);
    } else {
      if(q!=='dv')raster(g,tr,tab,q,factor(q),extrema[q]);
      else {g.fillStyle='#0f252f';g.fillRect(tr.L,tr.T,tr.W,tr.H);}
      if(ui.anatomy.checked||q==='dv'){
        const key=w+'/'+h+'/'+tab.at;
        if(drawCache.plan?.key!==key)drawCache.plan={key,somas:cells.filter(c=>data.base.valid[c.id]&&Math.abs(c.z-tab.at)<=5)};
        for(const c of drawCache.plan.somas){
          const color=q==='dv'&&hasDV(c)?table.dv[colorValue('dv',state.frame[c.id],extrema.dv)].css:'#0a202862';
          oval(g,tr.X(c.x),tr.Y(c.y),Math.max(.75,c.rx*tr.r),Math.max(.75,c.ry*tr.r),color,'#e1f3f49e',.6);
        }
      }
      g.save();g.setLineDash([4,3]);
      line(g,tr.L,tr.Y(meta.options.y),tr.L+tr.W,tr.Y(meta.options.y),white,.9);
      g.restore();
    }
    planeElectrodes(g,meta,state,tr,detail);
    if(detail){
      const c=meta.contacts[site];
      const r=(c.outer||c.r)*tr.r+2.5;
      oval(g,tr.X(c.x),tr.Y(c.y),r,r,null,bg,3.5);
      oval(g,tr.X(c.x),tr.Y(c.y),r,r,null,white,1.45);
      updateSite();
    }
    if(!detail)projectedCell(g,cells[id],tr,raw,starts,axons,ui.anatomy.checked);
    const xx=tr.X(drag?.x??meta.options.x),yy=tr.Y(drag?.y??meta.options.y);
    if(!detail||drag){
      line(g,xx-8,yy,xx+8,yy,'#071923',3);line(g,xx,yy-8,xx,yy+8,'#071923',3);
      line(g,xx-8,yy,xx+8,yy,warm,1.5);line(g,xx,yy-8,xx,yy+8,warm,1.5);
    }
    if(drag) {
      oval(g,xx,yy,(meta.contacts[0]?.r||meta.options.spot)*tr.r,(meta.contacts[0]?.r||meta.options.spot)*tr.r,null,warm,1.4);
    }
    g.restore();g.strokeStyle='#7699a0';g.lineWidth=.7;g.strokeRect(tr.L,tr.T,tr.W,tr.H);
    text(g,'+y ↑',tr.L,tr.T-11,fog,11);
    if(detail)text(g,'Image window in mint',tr.L+tr.W,tr.T-11,mint,10.5,'right');
    else text(g,'Dashed line = section',tr.L+tr.W,tr.T-11,fog,10.5,'right');
    text(g,'+x →',tr.L,tr.T+tr.H+15,fog,11);scaleBar(g,tr,15);
    const sourceNote=drag||meta.options;
    put('planTip',detail?'Site '+(site+1)+' of '+meta.contacts.length+' · '+val(meta.contacts[site].current*state.wave.scale,'µA'):
       'Center ('+fixed(sourceNote.x,0)+', '+fixed(sourceNote.y,0)+') µm'+(mode==='opto'?'':' · '+meta.active+' driven'));
  }
  // Direct sampling along the selected 3D centerline. Neither screen distance
  // nor rank in the cut is a surrogate for arc length.
  function updateProfile(){
    const a=data.profile;
    ui.axon.hidden=!a;
    if(!a)return;
    arcIndex=a.index;ui.arc.max=a.points.length-1;ui.arc.value=arcIndex;
    const aux=a.gid!==id;
    put('axTitle','Along axon #'+a.gid);
    put('axRelated',(aux?'This output receives a direct input from bipolar #'+id+'. ':'')+
        'The modeled fiber travels '+val(a.length,'µm',4)+' to the local retinal cut. Follow the white ring to inspect the surrounding field.');
    action('goAxon').hidden=!aux;
    ui.axon.open=arcOpen;
  }
  function drawAxon() {
    if(!data?.profile||!ui.axon.open||!ui.axMap.clientWidth||busy)return;
    const a=data.profile,p=a.points[arcIndex],k=state.wave.scale,path=axons[a.gid].points;
    const left=surface(ui.axMap),b=surface(ui.axPlot);
    const XZ=frameTransform({x0:-140,x1:490,y0:-119,y1:119},left.w,left.h,12,12,30,34,true);
    const g=left.g;g.monofont=mono;
    g.fillStyle=bg;g.fillRect(0,0,left.w,left.h);
    const key=''+left.w+','+left.h+','+left.dpr;
    if(!drawCache.ax||drawCache.ax.key!==key) {
      const shadow=document.createElement('canvas');
      shadow.width=ui.axMap.width;shadow.height=ui.axMap.height;
      const r=shadow.getContext('2d');
      r.scale(shadow.width/left.w,shadow.height/left.h);
      r.fillStyle='#0c2530';r.fillRect(XZ.L,XZ.T,XZ.W,XZ.H);
      r.strokeStyle='#6fa2ae4a';r.lineWidth=.45;
      for(const entry of Object.values(axons)){
        r.beginPath();for(const v of entry.points)r.lineTo(XZ.X(v[0]),XZ.Y(v[1]));r.stroke();
      }
      drawCache.ax={key,shadow};
    }
    g.drawImage(drawCache.ax.shadow,0,0,left.w,left.h);
    clipRect(g,XZ);
    planeElectrodes(g,meta,state,XZ,false);
    line(g,XZ.X(-132),XZ.T,XZ.X(-132),XZ.T+XZ.H,mint,1.4);
    g.beginPath();g.lineJoin='round';
    for(const v of path)g.lineTo(XZ.X(v[0]),XZ.Y(v[1]));
    g.strokeStyle='#02131b';g.lineWidth=5;g.stroke();
    g.strokeStyle=warm;g.lineWidth=2;g.stroke();
    oval(g,XZ.X(path[0][0]),XZ.Y(path[0][1]),4,4,warm,bg);
    oval(g,XZ.X(p.x),XZ.Y(p.y),7,7,'#09213091',white,2);
    g.restore();
    text(g,'Retinal cut',XZ.L,15,mint,11);
    text(g,'Soma #'+a.gid,XZ.L+XZ.W,15,warm,11,'right');
    text(g,'+x →',XZ.L,XZ.T+XZ.H+16,fog,11);scaleBar(g,XZ,16);
    const rx=12,ry=10,plot=b.g;plot.monofont=mono;
    const lane=(b.h-38)*.5,W=b.w-rx*2,x=u=>rx+u*W/a.length;
    plot.fillStyle=bg;plot.fillRect(0,0,b.w,b.h);
    for(const [j,q] of ['mv','af'].entries()) {
      const color=j?warm:ice;
      const y=ry+j*lane;
      const peak=Math.max(...a.points.map(z=>Math.abs(z[q]||0)));
      const mid=y+16+(lane-22)*.5,factor=(lane-22)*.5/(peak||1);
      text(plot,j?'d²φ / ds²':'Potential φ',rx,y+5,color,11);
      text(plot,'±'+val(peak,j?'µV/µm²':'mV'),rx+W,y+5,white,11,'right');
      plot.fillStyle='#102b37';plot.fillRect(rx,y+16,W,lane-22);
      line(plot,rx,mid,rx+W,mid,'#688187a0');
      plot.beginPath();
      for(const v of a.points)if(num(v[q]))plot.lineTo(x(v.s),mid-v[q]*k*factor);
      plot.strokeStyle=color;plot.lineWidth=1.8;plot.stroke();
      line(plot,x(p.s),y+14,x(p.s),y+lane-4,white);
      if(num(p[q]))oval(plot,x(p.s),mid-p[q]*k*factor,3.5,3.5,white,bg);
    }
    text(plot,'0',rx,b.h-13,fog,11);
    text(plot,'Arc length',rx+W/2,b.h-13,fog,11,'center');
    text(plot,val(a.length,'µm',4),rx+W,b.h-13,fog,11,'right');
    axonPick=x0=>clip(Math.round((x0-rx)*a.length/(W*a.step)),0,a.points.length-1);
    const value=num(p.af)?val(p.af*k,'µV/µm²'):'no centered difference';
    put('arcLabel',val(p.s,'µm',4)+' from soma');
    put('axValues','Sample ('+[p.x,p.y,p.z].map(z=>fixed(z,1)).join(', ')+') µm  ·  φ '+val(p.mv*k,'mV')+'  ·  |E| '+val(p.E*Math.abs(k),'V/m')+'  ·  d²φ/ds² '+value);
    put('axClock','t = '+fixed(state.t,2)+' ms');
  }
  function exportAxon(){
    const a=data.profile,k=state.wave.scale;
    exportRows('axon-'+a.gid,['axon_id','s_um','x_um','y_um','z_um','t_ms','external_mV','E_V_per_m','axon_d2phi_uV_per_um2'],
      a.points.map(p=>[a.gid,p.s,p.x,p.y,p.z,state.t,p.mv*k,p.E*Math.abs(k),num(p.af)?p.af*k:'']));
  }
  function draw(){
    if(dead||!data||busy||el.clientWidth===0)return;
    drawSection();drawPlan();drawAxon();drawPopulations();
    traceTime=tracePlot(ui.trace,data.trace,state.t,meta,cells[id],zoom,mono);
  }
  // All plates use physical soma coordinates. Independent scaling would hide
  // the difference between populations in the same pulse.
  function drawPopulations(){
    if(!mapsOpen||!data||busy||dead||!el.clientWidth)return;
    const {x,y,mode,pattern}=meta.options,m=extrema.dv;
    const bounds={x0:145,x1:455,y0:-118,y1:118};
    for(const k of PLATES){
      const p=populations[k], {g,w,h}=surface(p.canvas);
      if(w<20||h<20)continue;
      const tr=p.tr=frameTransform(bounds,w,h,0,0,0,0,true);
      g.fillStyle=bg;g.fillRect(0,0,w,h);
      g.save();g.setLineDash([4,4]);line(g,tr.L,tr.Y(y),tr.L+tr.W,tr.Y(y),'#b6e6ed9e',.8);g.restore();
      const r=clip((k.endsWith('P')?4.9:3.4)*tr.r,1,9);
      let top=null,best=0;
      for(const c of p.cells) {
        const v=state.frame[c.id];
        if(Math.abs(v)>Math.abs(best)){top=c.id;best=v;}
        const col=table.dv[colorValue('dv',v,m)].css;
        oval(g,tr.X(c.x),tr.Y(c.y),r,r,col,'#9fc6d782',.55);
      }
      if(mode!=='opto'||pattern!=='image') {
        const a=tr.X(x),b=tr.Y(y);
        line(g,a-4,b,a+4,b,warm,1.1);line(g,a,b-4,a,b+4,warm,1.1);
      }
      const c=cells[id];
      if(c.type===k) {
        const a=tr.X(c.x),b=tr.Y(c.y),rr=r+3.5;
        oval(g,a,b,rr,rr,null,bg,3.5);oval(g,a,b,rr,rr,null,white,1.5);
      }
      p.top=top;
      p.button.disabled=top==null||picking;
      const label=top==null?'0 mV':'#'+top+' · '+val(best,'mV');
      if(p.button.textContent!==label)p.button.textContent=label;
    }
    ui.mapsScrub.value=state.t;
    put('mapsTime',fixed(state.t,2)+' ms');
    put('mapProbe','#'+id+' · '+names[cells[id].type]+' · '+(hasDV(cells[id])?'ΔV '+val(state.cell.dv,'mV'):'Field only'));
  }
  function probeHover(e) {
    if(!data||busy||!trSection)return;
    const [mx,my]=pointIn(ui.cross,e);spotHint(trSection.xi(mx),trSection.yi(my));
  }
  function spotHint(x,z) {
    const t=data.section;
    if(x<t.x0||x>t.x1||z<t.y0||z>t.y1) {drawCache.hover=false;defaultFieldNote();return;}
    const e0=sampleGrid(t,t.E,x,z)*factor('E'),v=sampleGrid(t,t.mv,x,z)*factor('mv');
    const portion=(q==='light'?val(sampleGrid(t,t.light,x,z)*factor('light'),'mW/mm²'):
        val(e0,'V/m')+' · '+val(v,'mV'));
    drawCache.hover=[x,z];
    put('fieldTip','x '+fixed(x,0)+'  z '+fixed(z,0)+' µm  /  '+portion);
  }
  function probeClick(e) {
    if(!data||busy||!trSection)return;
    const [mx,my]=pointIn(ui.cross,e);
    let candidate=null,d2=Infinity;
    for(const p of drawCache.section.tissue.soma){
      const d=((mx-p.x)**2+(my-p.y)**2);
      if(d<d2&&d<=Math.max(28,p.rx*1.8)**2){candidate=p.id;d2=d;}
    }
    if(candidate!=null)focus(candidate);
    else {put('fieldTip','Tap a soma or enter an inner retinal ID below.');drawCache.hover=null;}
  }
  function moveCenter(x,y,wait=0) {
    const pos={x:clip(Math.round(x),175,445),y:clip(Math.round(y),-80,80)};
    Object.assign(shared,pos);
    for(const [k,v] of Object.entries(pos)) {
      const input=ui.sliders.querySelector('[data-option="'+k+'"]');
      if(input){input.value=v;el.querySelector('[data-output="'+k+'"]').textContent=v+' µm';}
    }
    solve(wait);
  }
  function position(e) {
    const [a,b]=pointIn(ui.plan,e);
    return {x:clip(Math.round(trPlan.xi(a)),175,445),y:clip(Math.round(trPlan.yi(b)),-80,80)};
  }
  function preset(key) {
    if(!meta||busy)return;
    const o=meta.options;
    const t={start:0,peak:mode==='opto'?meta.photoPeak:meta.peak,end:o.width,
      return:o.width*(mode==='prima'?1.005:1.45),flash:meta.photoPeak,
      extreme:data.trace.tTop,late:meta.duration*.85}[key];
    if(t!=null){pause();if(t>2.8*o.width&&zoom){zoom=false;action('zoom').textContent='Early interval';}setTime(t);}
  }
  function resetCompare() {
    staleCompare=true;compareN++;compareQueue=[];
    clearTimeout(delayed);
    if(compare) {
      ui.lenses.hidden=true;ui.comparisonFoot.hidden=true;
      put('compareNote','Updating the comparison…');
    }
  }
  function refreshCompare() {
    action('compare').textContent=compare?'Hide comparison':'Compare all';
    if(!compare) {
      ui.lenses.hidden=true;ui.comparisonFoot.hidden=true;
      put('compareNote','Keep cell #'+id+' and the same stimulus center. Compare the electric field or light intensity and the largest passive voltage at this cell.');
      return;
    }
    if(!staleCompare||busy||picking)return;
    staleCompare=false;
    put('compareNote','Cell #'+id+' · '+names[cells[id].type]+'. Each map spans x = 140–480 µm and depth 0–162 µm. The ring marks the projected soma. Select a map to open that model.');
    ui.lenses.hidden=false;
    ui.lenses.innerHTML=Object.entries(MODES).map(([k,m])=>'<button type="button" data-act="compare-'+k+'" aria-pressed="'+(k===mode)+'"><span class="vf-cname">'+m.name+'<span class="vf-current">'+(k===mode?'●':'')+'</span></span><canvas width="303" height="147" aria-label="'+m.name+' section"></canvas><span class="vf-creads">Calculating…</span></button>').join('');
    ui.comparisonFoot.hidden=false;
    put('comparisonFoot','Each thumbnail uses its own maximum at the first phase. Maps show |E|, except for the optical case, which shows light intensity. Drive, gap and timing come from each model’s controls. The conditions have no common dose or safety calibration.');
    compareQueue=[mode,...Object.keys(MODES).filter(k=>k!==mode)];
    nextComparison();
  }
  function nextComparison() {
    if(!compare||busy||picking||dead||!compareQueue.length)return;
    const k=compareQueue.shift();
    delayed=setTimeout(()=>send('compare',{request:compareN,opts:optionsNow(k),raster:shared.pattern==='image'?source:null}),35);
  }
  function drawCompare(r) {
    const item=action('compare-'+r.options.mode),canvas=item.querySelector('canvas'),g=canvas.getContext('2d');
    const isOpt=r.options.mode==='opto',k=isOpt?'light':'E',unit=isOpt?'mW/mm²':'V/m';
    const m=measure(r.map,k);
    g.drawImage(heatmap(r.map,k,1,m),0,0,canvas.width,canvas.height);
    for(const z of [11.1,67.8,103])line(g,0,z/VMAXZ*147,303,z/VMAXZ*147,'#c2deda66',1);
    const c=cells[id];
    const x=(c.x-140)*303/340,y=c.z*147/VMAXZ;
    oval(g,x,y,5,5,null,bg,5);oval(g,x,y,5,5,null,white,2);
    const loud=(label,v)=>'<span>'+label+'<b>'+v+'</b></span>';
    item.querySelector('.vf-creads').innerHTML=loud('Map maximum',val(m,unit))+
        loud(isOpt?'Light at soma':'|E| at soma',val(isOpt?r.light:r.E,unit))+
        loud('Peak ΔV, signed',hasDV(c)?val(r.top,'mV'):'—');
  }
  function exportRows(kind,headers,rows,t=state.t) {
    const o=meta.options,params=Object.keys(o);
    const csv=[[...headers,...params.map(k=>'source_'+k)].join(',')];
    const values=params.map(k=>o[k]);
    for(const row of rows)csv.push([...row.map(u=>typeof u==='number'&&!num(u)?'':u),...values].join(','));
    download('Retina-'+mode+'-'+kind+'-'+id+'-'+t.toFixed(4)+'ms.csv',csv);
  }
  function exportCells(d) {
    const b=data.base,r=[],sw=d.wave.scale;
    for(const c of cells) {
      const i=c.id;
      if(!b.valid[i])continue;
      r.push([i,c.type,c.x,c.y,c.z,d.t,b.mv[i]*sw,b.E[i]*Math.abs(sw),b.ex[i]*sw,b.ey[i]*sw,b.ez[i]*sw,b.light[i]*d.wave.lightScale,
         GANG.has(c.type)&&axons?b.af[i]*sw:'',hasDV(c)?d.frame[i]:'',hasDV(c)?d.photo[i]:'']);
    }
    exportRows('cells',['id','type','x_um','y_um','z_um','t_ms','external_mV','E_V_per_m','Ex_V_per_m','Ey_V_per_m','Ez_V_per_m','light_mW_per_mm2','axon_d2phi_uV_per_um2','passive_dV_mV','photo_pA'],r,d.t);
  }
  function exportTrace() {
    const valid=hasDV(cells[id]);
    exportRows('pulse',['id','t_ms','center_uA','projector_mW_per_mm2','external_mV','E_V_per_m','passive_dV_mV','electrical_mV','optical_mV','photo_pA'],
      data.trace.points.map(p=>[id,p.t,p.current,p.irradiance,p.mv,p.E,...(valid?[p.dv,p.electric,p.optical,p.photo]:['','','',''])]));
  }
  function exportGrid() {
    const t=data.section,rows=[],s=state.wave.scale;
    for(let j=0;j<t.ny;j++)for(let i=0;i<t.nx;i++){
      const k=j*t.nx+i;
      rows.push([t.x0+i*(t.x1-t.x0)/(t.nx-1),t.at,t.y0+j*(t.y1-t.y0)/(t.ny-1),state.t,
        t.mv[k]*s,t.E[k]*Math.abs(s),t.ex[k]*s,t.ey[k]*s,t.ez[k]*s,t.light[k]*state.wave.lightScale]);
    }
    exportRows('section',['x_um','y_um','z_um','t_ms','external_mV','E_V_per_m','Ex_V_per_m','Ey_V_per_m','Ez_V_per_m','light_mW_per_mm2'],rows);
  }
  function exportSites(){
    const w=state.wave;
    exportRows('contacts',['site','x_um','y_um','z_um','radius_um','return_inner_um','return_outer_um','gain','t_ms','current_uA','charge_nC','first_phase_nC'],
        meta.contacts.map((p,i)=>[i+1,p.x,p.y,p.z,p.r,p.inner||'',p.outer||'',p.gain,state.t,p.current*w.scale,w.unitCharge*p.gain,meta.phaseReference*p.gain]));
  }
  function change(o) {
    const k=o.dataset.option;if(!k||!init)return;
    const v=o.type==='range'?+o.value:o.value;
    if(k==='pathway'){pathway=v;configure();return;}
    if(Object.hasOwn(shared,k)) shared[k]=v;
    else local[mode][k]=v;
    if(k==='pattern'&&v==='image')readSource(true);
    if(o.type==='range') {
      el.querySelector('[data-output="'+k+'"]').textContent=val(v,o.dataset.unit,4);
      solve(160);
    } else {configure();solve();}
  }
  function inputAction(k) {
    if(!k||dead)return;
    if(!data&&!k.startsWith('dev-')&&!['placement','methods','sample','fine','reset'].includes(k))return;
    if(k.startsWith('dev-')){select(k.slice(4));return;}
    if(k.startsWith('compare-')){select(k.slice(8));el.scrollIntoView({block:'start'});return;}
    if(k.startsWith('top-')){
      const best=populations[k.slice(4)]?.top;
      if(best!=null&&!busy&&!picking)focus(best);
      return;
    }
    switch(k) {
      case 'placement':pause();cfg.onSurgery?.(mode);break;
      case 'methods':pause();cfg.onMethods?.();break;
      case 'tissue':case 'inspect':case 'mapInspect':
        pause();cfg.onInspect?.(k==='tissue'?null:id,snapshot());break;
      case 'toSection':
        ui.area.scrollIntoView({block:'center'});break;
      case 'fine':
        ui.fine.hidden=!ui.fine.hidden;
        action(k).setAttribute('aria-expanded',String(!ui.fine.hidden));action(k).textContent=ui.fine.hidden?'Fine controls +':'Hide controls −';break;
      case 'sample':
        if(readSource(true))solve();break;
      case 'reset':
        local[mode]={...defaults[mode]};shared={x:310,y:0,pattern:'single',profile:'layered',sigma:1};pathway='all';
        mapArray=false;site=0;zoom=mode!=='opto';q=mode==='opto'?'light':'E';
        pendingID=mode==='prima'?5232:5233;
        ui.anatomy.checked=ui.vectors.checked=true;
        configure();solve();break;
      case 'array':
        mapArray=!mapArray;action(k).textContent=mapArray?'Local plane':'Contact layout';configureSites();drawPlan();break;
      case 'mapsPlay':case 'play':if(play)pause();else playback();break;
      case 'zoom':
        zoom=!zoom;action(k).textContent=zoom?'Full duration':'Early interval';draw();break;
      case 'center':moveCenter(cells[id].x,cells[id].y);break;
      case 'onB':focus(5232);break;
      case 'onG':focus(5233);break;
      case 'strongest': {
        let best=0,i=id;
        for(let j=0;j<state.frame.length;j++){
          const p=Math.abs(state.frame[j]);
          if(p>best){best=p;i=j;}
        }
        if(best>0)focus(i);else setErr('No passive voltage at this time. Advance the pulse.','probeError');
        break;
      }
      case 'bend':
        if(data.profile){arcIndex=data.profile.index;ui.arc.value=arcIndex;drawAxon();}
        break;
      case 'goAxon':if(data.profile)focus(data.profile.gid);break;
      case 'axonCSV':if(data.profile)exportAxon();break;
      case 'compare':compare=!compare;resetCompare();refreshCompare();break;
      case 'pulse':
        if(!busy&&!picking&&!pulseBusy){
          pause();pulseBusy=true;action(k).textContent='Packing pulse…';updateControlState();send('pulse');
        }
        break;
      case 'cellsCSV':pause();send('data',{t:state.t});break;
      case 'traceCSV':exportTrace();break;
      case 'gridCSV':exportGrid();break;
      case 'siteCSV':exportSites();break;
      default:preset(k);break;
    }
  }
  on(el,'input',e=>{if(e.target.type==='range'&&e.target.dataset.option)change(e.target);});
  on(el,'change',e=>{if(e.target.type!=='range'&&e.target.dataset.option)change(e.target);});
  on(el,'click',e=>{
    const b=e.target.closest('[data-act]');if(b&&!b.disabled)inputAction(b.dataset.act);
  });
  ui.mapsRamp.style.background='linear-gradient(90deg,'+rampSigned.join(',')+')';
  for(const k of PLATES){
    const panel=populations[k]={cells:cells.filter(c=>c.type===k),canvas:ui['map-'+k],button:action('top-'+k)};
    put('count-'+k,panel.cells.length);
    panel.button.title='Probe the largest absolute change in this class';
    on(panel.canvas,'click',e=>{
      if(busy||!panel.tr)return;
      const [mx,my]=pointIn(panel.canvas,e);
      let distance=Infinity,nearest;
      for(const c of panel.cells) {
        const d=(mx-panel.tr.X(c.x))**2+(my-panel.tr.Y(c.y))**2;
        if(d<distance){distance=d;nearest=c;}
      }
      if(nearest&&distance<Math.max(13,panel.tr.r*14)**2)focus(nearest.id);
    });
  }
  on(ui.population,'toggle',()=>{mapsOpen=ui.population.open;if(mapsOpen)drawPopulations();});
  on(ui.mapsScrub,'input',e=>{pause();setTime(+e.target.value);});
  on(ui.axon,'toggle',()=>{arcOpen=ui.axon.open;if(arcOpen)drawAxon();});
  on(ui.arc,'input',()=>{arcIndex=+ui.arc.value;drawAxon();});
  on(ui.axPlot,'click',e=>{
    if(!busy&&data.profile&&axonPick){
      arcIndex=axonPick(pointIn(ui.axPlot,e)[0]);ui.arc.value=arcIndex;drawAxon();
    }
  });
  on(ui.find,'submit',e=>{e.preventDefault();focus(ui.id.value);});
  on(ui.scrub,'input',e=>{pause();setTime(+e.target.value);});
  on(ui.anatomy,'change',draw);
  on(ui.vectors,'change',draw);
  on(ui.quantity,'change',e=>{q=e.target.value;if(!busy){updateLegend();draw();}});
  on(ui.site,'change',e=>{updateSite(+e.target.value);drawPlan();});
  on(ui.cross,'pointermove',probeHover);
  on(ui.cross,'pointerleave',()=>{drawCache.hover=false;defaultFieldNote();});
  on(ui.cross,'click',probeClick);
  on(ui.plan,'pointerdown',e=>{
    if(!data||busy||!trPlan||e.button!==0)return;
    if(mapArray)return;
    pause();ui.plan.setPointerCapture(e.pointerId);drag=position(e);drawPlan();
  });
  on(ui.plan,'pointermove',e=>{if(drag){drag=position(e);drawPlan();}});
  on(ui.plan,'pointerup',e=>{
    if(!drag)return;
    const p=position(e);drag=null;moveCenter(p.x,p.y);
  });
  on(ui.plan,'pointercancel',()=>{drag=null;if(!busy)drawPlan();});
  on(ui.plan,'click',e=>{
    if(!mapArray||busy||!trPlan)return;
    const [x,y]=pointIn(ui.plan,e);
    let closest=site,min=Infinity;
    meta.contacts.forEach((p,i)=>{
      const d=(trPlan.X(p.x)-x)**2+(trPlan.Y(p.y)-y)**2;
      if(d<min){closest=i;min=d;}
    });
    updateSite(closest);drawPlan();
  });
  on(ui.plan,'keydown',e=>{
    const d={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!d||!init)return;
    if(mapArray&&data){e.preventDefault();if(!busy){updateSite(site+d[0]-d[1]);drawPlan();}return;}
    e.preventDefault();const k=e.shiftKey?10:1;moveCenter(shared.x+d[0]*k,shared.y+d[1]*k,120);
  });
  function chartClick(e){if(!busy&&traceTime){pause();setTime(traceTime(pointIn(ui.trace,e)[0]));}}
  on(ui.trace,'pointerdown',e=>{if(e.button!==0)return;ui.trace.setPointerCapture(e.pointerId);chartClick(e);});
  on(ui.trace,'pointermove',e=>{if(ui.trace.hasPointerCapture(e.pointerId))chartClick(e);});
  on(document,'visibilitychange',()=>{if(document.hidden)pause();});
  configure();updateControlState();setGeometry(cfg.geometry);
  if(typeof ResizeObserver!=='undefined'){
    resizeWatcher=new ResizeObserver(redrawSoon);resizeWatcher.observe(el);
  }else on(window,'resize',redrawSoon);
  function workerError(e) {
    if(dead)return;
    pause();busy=true;updateControlState();
    ui.area.setAttribute('aria-busy','false');ui.wait.hidden=true;put('status','Unavailable');
    setErr('The field solver could not load. '+(e.message||'Please check the worker and model addresses.'));
  }
  try{
    worker=new Worker(endpoint(cfg.workerURL,'worker.js'));
    worker.onmessage=respond;worker.onerror=workerError;
    send('init',{graph:cfg.graph,axons,fieldURL:endpoint(cfg.fieldURL,'../fields/fields.js'),
      engineURL:endpoint(cfg.engineURL,'../phys/engine.js'),tableURL:cfg.tableURL?endpoint(cfg.tableURL):null});
  } catch(e){workerError(e);}
  function destroy() {
    dead=true;pause();clearTimeout(timer);clearTimeout(delayed);cancelAnimationFrame(redraw);
    resizeWatcher?.disconnect();eventCtl.abort();
    worker?.terminate();el.remove();
  }
  return {select,focus,setImage,useImage,setGeometry,resize:redrawSoon,destroy,pause,snapshot,
    setTime(ms){if(Number.isFinite(ms)){pause();setTime(ms);}},
    play(){if(!play)playback();},
    isPlaying(){return play;}
  };
}
root.ImplantPanel={mount};
})(window);
