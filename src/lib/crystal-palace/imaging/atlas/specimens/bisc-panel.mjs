import {B,bench,pulse,stiffness,interfaceAt1k} from './bisc-core.mjs';
// Presentation only. The instrument owns the selected index and every image.
export function biscPanel(spec,centerSite){
 const host=document.createElement('div');
 host.id='bisc-panel';
 host.innerHTML=`<style>
 #bisc-panel{color:var(--ink);background:var(--paper);border-top:1px solid var(--ink)}
 #bisc-panel .trace{display:flex;gap:17px;align-items:center;padding:7px 18px}
 #bisc-panel .title{font:19px var(--serif);letter-spacing:-.035em}
 #bisc-panel .small{margin-top:4px;text-transform:none;letter-spacing:0}
 #bisc-panel .locator{width:50px;height:50px;flex:none;position:relative;border:1px solid var(--ink);background:var(--ghost)}
 #bisc-panel .locator i{position:absolute;background:var(--line)}
 #bisc-panel .locator b{position:absolute;border:1px solid var(--paper);background:var(--action);width:8px;height:8px;border-radius:50%;transform:translate(-50%,-50%)}
 #bisc-panel .trace button{border:1px solid var(--action);color:var(--action);margin-left:auto}
 #bisc-panel select{background:var(--paper);color:var(--ink);font:13px var(--mono);padding:6px;border:1px solid var(--line)}
 #bisc-panel dialog{width:min(745px,96vw);max-width:96vw}
 #bisc-panel h3{font:21px var(--serif);margin:18px 0 8px}
 #bisc-panel table{width:100%;border-collapse:collapse;text-align:right;font:13px var(--mono)}
 #bisc-panel td,#bisc-panel th{padding:6px;border-bottom:1px solid var(--line)}
 #bisc-panel td:first-child,#bisc-panel th:first-child{text-align:left}
 #bisc-panel tr[data-current=true]{background:var(--ghost);color:var(--action)}
 #bisc-panel .inputs{display:flex;flex-wrap:wrap;gap:10px;margin-top:15px}
 #bisc-panel label{font:12px Arial;display:grid;gap:4px}
 #bisc-panel dialog p{margin-top:9px;font-size:14px}
 #bisc-panel dialog button[data-id]{font:13px var(--mono);text-decoration:underline;padding:0;min-height:18px}
 #bisc-panel strong{color:var(--action)}
 @media(max-width:960px){#bisc-panel .more{display:none}}
 @media(max-width:600px){#bisc-panel .trace{gap:8px;padding:5px 10px}#bisc-panel .locator{width:38px;height:38px}#bisc-panel .title{font-size:15px}#bisc-panel .small{font-size:10px}#bisc-panel .trace button{font-size:12px;padding:3px 7px}#bisc-panel td,#bisc-panel th{font-size:10px;padding:5px 2px}#bisc-panel dialog{padding:14px}}
 </style>
 <div class="trace"><div class="locator" title="Site on the recording face"><i></i><b></b></div>
 <div><div class="title" id="b-point"></div><div class="small" id="b-position"></div></div>
 <div class="more"><div class="title" id="b-route"></div><div class="small">26.5 µm across · 29 µm down</div></div>
 <div class="more"><div class="title" id="b-rate"></div><div class="small" id="b-irn"></div></div>
 <button id="b-open">Pixel &amp; circuit</button></div>
 <dialog id="b-bench"><div class="row"><h2 id="b-heading">Pixel readout</h2><button id="b-close" aria-label="Close readout">×</button></div>
 <div class="inputs">
 <label>Acquisition<select id="b-mode"><option value="1024">1,024 · dynamic</option><option value="256">256 · static</option></select></label>
 <label>Reference<select id="b-ref"><option value="CE">Global counter</option><option value="COL">Column</option></select></label>
 <label>Skip X<select id="b-X"></select></label><label>Skip Y<select id="b-Y"></select></label>
 <label>Static site<select id="b-slot"><option value="0">NW</option><option value="1">NE</option><option value="2">SW</option><option value="3">SE</option></select></label></div>
 <p id="b-pick"></p>
 <h3>Four contacts share one amplifier</h3>
 <table><thead><tr><th>Site</th><th>Pin</th><th>X · µm</th><th>Y · µm</th><th>Stream</th></tr></thead><tbody id="b-tile"></tbody></table>
 <p id="b-acq"></p><p>Each 14 µm square projects to 196 µm². The bench impedance magnitude of 205 kΩ at 1 kHz gives <strong id="b-c"></strong> under an ideal capacitor assumption. Wetted and electrochemically active areas remain unknown.</p>
 <h3>Charge balance · ideal current command</h3>
 <div class="inputs"><label>Current · µA<select id="b-amp"><option>10</option><option>20</option><option>50</option></select></label>
 <label>Positive · µs<select id="b-pos"><option>50</option><option>100</option><option>150</option></select></label>
 <label>Negative · µs<select id="b-neg"><option>50</option><option>100</option><option>150</option></select></label></div>
 <p id="b-pulse"></p>
 <h3>Silicon plate · sensitivity</h3>
 <label>Silicon thickness · µm<input id="b-thick" type="range" min="18" max="24.9" step=".1" value="23"></label>
 <p id="b-mech"></p><p>Only the calculation changes. The mesh stays at 48 µm total. The paper reports about 130 µN·m for the finished laminate. See Sources for methods.</p>
 </dialog>`;
 document.querySelector('footer').before(host);
 const get=k=>host.querySelector('#b-'+k),write=(k,v)=>get(k).textContent=v,num=k=>+get(k).value;
 const d=spec.dimensions,loc=host.querySelector('.locator');
 Object.assign(loc.querySelector('i').style,{left:100*d.left/d.width+'%',top:100*d.north/d.length+'%',width:100*d.w/d.width+'%',height:100*d.h/d.length+'%'});
 for(const k of ['X','Y'])for(let i=0;i<=7;i++)get(k).add(new Option(i,i));
 get('open').onclick=()=>get('bench').showModal();get('close').onclick=()=>get('bench').close();
 write('c',interfaceAt1k().idealCapNF.toFixed(3)+' nF');
 let index=-1;
 function refresh(){
  const b=bench(index,num('mode'),num('X'),num('Y'),get('ref').value,num('slot')),a=b.a,
   {mode,row,col,reference,gapX,gapY}=b.selection,m=b.m,[x,y]=a.center;
  get('slot').disabled=mode!==256;
  Object.assign(loc.querySelector('b').style,{left:(50+100*x/d.width)+'%',top:(50-100*y/d.length)+'%'});
  write('point',a.id+' · R'+(a.r+1)+' C'+(a.c+1));
  write('position',x+' / '+y+' µm · Z 0');
  const selected=b.tile[a.slot].channel;
  write('route','Pixel '+a.amp+' · '+(selected===null?'unselected':'stream '+(selected+1)));
  write('rate',mode.toLocaleString('en-US')+' ch · '+m.rate/1000+' kS/s each');
  write('irn',m.rms+' ± '+m.sd+' µV RMS · 10 Hz–4 kHz');
  write('heading','Pixel '+a.amp+' · '+a.id);
  write('pick','A 16 × 16 bank starts at pixel row '+(row+1)+', column '+(col+1)+'. The steps are '+((1+gapX)*2*d.columnPitch)+' × '+((1+gapY)*2*d.rowPitch)+' µm. Reference is '+(reference==='CE'?'the grounded counterelectrode.':'the selected column reference.')+' Stream numbers follow logical order, starting at 1.');
  get('tile').replaceChildren();
  for(const t of b.tile){
   const tr=get('tile').insertRow();tr.dataset.current=t.index===index;
   const btn=document.createElement('button');btn.dataset.id=t.id;btn.textContent=t.id;btn.onclick=()=>centerSite(t.index);
   tr.insertCell().append(btn);
   for(const v of [t.terminal,t.center[0],t.center[1],t.channel===null?'—':t.channel+1])tr.insertCell().textContent=v;
  }
  write('acq',m.rate/1000+' kS/s per channel · Nyquist '+b.nyquistHz+' Hz. Input-referred noise '+m.rms+' ± '+m.sd+' µV RMS over 10 Hz–4 kHz (mean ± SD, n = '+m.n+'). The 10-bit sample payload is '+b.payloadMbps+' Mbit/s before framing. The radio carries '+B.rateUp+' up and '+B.rateDown+' down in Mbit/s.');
  const q=pulse(num('amp'),num('pos'),num('neg'));
  write('pulse','One 2 × 2 macroelectrode, total charge +'+q.positivePC+' / '+q.negativePC+' pC. Net before grounding '+q.netBeforeGroundPC+' pC. The return carries '+q.returnPC+' pC. Residual after 100 µs of grounding is unknown. This example assumes perfect current delivery and excludes compliance and electrode dynamics.');
  write('mech',num('thick').toFixed(1)+' µm gives '+stiffness(num('thick')).toFixed(1)+' µN·m for a free silicon plate under pure bending, assuming E = 130 GPa and ν = 0.28. Rigidity scales with thickness cubed.');
 }
 host.oninput=refresh;
 return {update(i){if(i===index)return;index=i;get('slot').value=String(spec.terminals[i].slot);refresh()},remove(){host.remove()}};
}
