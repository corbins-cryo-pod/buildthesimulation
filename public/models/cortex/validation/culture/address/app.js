import {classify,targets,trial,verify} from './model.js';
import {scene} from './render.js';
import {decode,survey} from '../volume/geometry.js';
const $=id=>document.getElementById(id),letter=i=>String.fromCharCode(i+65),fmt=a=>a.join(', ')||'none';
export function environment(D,C){
 const xyz=decode(C.xyz,Float32Array),drop=decode(C.drop),v=C.models.narrow;
 const flags=survey(xyz,drop,{width:v.width,thickness:v.thickness,depth:450,bodies:v.bodies,sites:v.sites,shell:20,loss:true}).flag;
 const P=decode(D.traces,Uint16Array),paths=new Map(D.traceIds.map((id,i)=>[id,P.subarray(i*369,(i+1)*369)]));
 return {D,xyz,flags,paths};
}
export function start(D,C){
 verify(D);
 const env=environment(D,C),S=D.summary,ctx=$('plot').getContext('2d',{alpha:false});
 let m=24,tune=false,angle=-.28,step=1500,r=trial(D,m),mode='',handle=0,stamp=0,from=0,example=0,before=0,after=0;
 const switches=[],squares=[],examples=[[8,false],[16,false],[24,false],[24,true],[48,true],[S.best[0],false],[255,false]];
 function draw(){scene(ctx,env,r,angle,step)}
 function stop(){
   cancelAnimationFrame(handle);mode='';$('play').textContent='Replay';$('orbit').textContent='Orbit';$('cycle').textContent='Play examples';
 }
 function paint(){
   $('time').value=(step/100).toFixed(2)+' ms';$('clock').value=String(step);draw();
 }
 function tick(now){
   if(!mode)return;
   const age=now-stamp;
   if(mode==='orbit')angle=from+age*.00036;
   else if(mode==='examples'){
     if(age>=3400){
       example=(example+1)%examples.length;stamp=now;
       select(...examples[example],true);
     }
     step=Math.min(1500,Math.floor((now-stamp)/1.65));
   }else {
     step=Math.min(1500,from+Math.round(age/3));
     if(step===1500)stop();
   }
   paint();if(mode)handle=requestAnimationFrame(tick);
 }
 function run(action){
   const pause=mode===action;stop();if(pause)return;
   stamp=performance.now();mode=action;
   if(action==='orbit'){from=angle;$('orbit').textContent='Stop orbit'}
   if(action==='play'){from=step===1500?0:step;$('play').textContent='Pause'}
   if(action==='examples'){example=0;select(...examples[0],true);$('cycle').textContent='Stop examples'}
   handle=requestAnimationFrame(tick);
 }
 function select(code,revised=false,auto=false,condition='original'){
   if(!auto)stop();
   squares[m]?.removeAttribute('aria-current');m=code;tune=revised&&targets(D,m).length===2;
   r=trial(D,m,tune);step=auto?0:1500;
   const isSub=condition!=='original';
   if(isSub){
    const recorded=D.subset[condition][code];
    r={...r,...recorded,v:recorded.weights||r.v,shell:condition==='subcoarse'?20:50};
   }
   const q=classify(r);
   $('code').textContent='COMMAND '+String(m).padStart(3,'0');
   $('tune').disabled=r.ask.length!==2||isSub;$('tune').checked=tune;
   $('note').textContent=tune?(r.changed?'This pair uses revised weights. The original command failed.':'The pair search kept these weights.'):'Fixed single-cell settings. Select any two to compare the pair search.';
   if(isSub)$('note').textContent=$('condition').selectedOptions[0].textContent+'. Changing a cell switch returns to the original 20 µm test.';
   switches.forEach((b,i)=>{
     const request=!!(m>>i&1);
     b.setAttribute('aria-pressed',String(request));b.lastChild.textContent=request?'ON':'OFF';
   });
   if(!isSub)squares[m].setAttribute('aria-current','true');
   const result=$('status');result.replaceChildren();
   const label=document.createElement('b');label.className=q.exact?'good':'bad';
   label.textContent=q.exact?'Exact at 15 ms':'Mismatch at 15 ms';
   const p=document.createElement('p');p.textContent=q.exact?
     r.ask.length+' requested · '+q.full.length+' full · no extras':'Missed '+fmt(q.missed)+' · Extra '+fmt(q.extra);
   const detail=document.createElement('small');detail.textContent=r.tx.toLocaleString('en-US')+' SYNAPTIC TRANSMISSIONS';
   result.append(label,p,detail);paint();
 }
 for(const [n,title] of [[S.groups[1].exact+' / 8','Exact isolated requests'],[S.held.exact+' / 247','Exact new combinations'],[S.after+' / 28','Exact pairs after tuning'],[S.size+' cells','Largest exact subset']]){
   const div=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');
   b.textContent=n;s.textContent=title;div.append(b,s);$('metrics').append(div);
 }
 for(const [i,id] of D.ids.entries()){
   const b=document.createElement('button');const em=document.createElement('em');
   b.append(letter(i)+'  '+id,em);b.setAttribute('aria-label','Request cell '+id);
   b.onclick=()=>select(m^(1<<i));$('switches').append(b);switches.push(b);
 }
 const reveal=(i,t=false)=>{select(i,t);$('plot').scrollIntoView({block:'center'})};
 for(let i=0;i<256;i++){
   const b=document.createElement('button'),t=trial(D,i),s=classify(t);
   b.className=s.exact?'pass':'fail';
   b.title=i+' · '+fmt(t.ask)+' · '+(s.exact?'exact':'missed '+fmt(s.missed)+' / extra '+fmt(s.extra));
   b.setAttribute('aria-label',b.title);b.tabIndex=i? -1:0;
   b.onkeydown=e=>{
     const d={ArrowUp:-16,ArrowDown:16,ArrowLeft:-1,ArrowRight:1}[e.key];
     if(d&&squares[i+d]){e.preventDefault();b.tabIndex=-1;squares[i+d].tabIndex=0;squares[i+d].focus()}
   };
   b.onclick=()=>reveal(i);$('board').append(b);squares.push(b);
 }
 $('subset').textContent='Largest exact subset · '+fmt(targets(D,S.best[0]))+'. Every one of its '+(1<<S.size)+' switch combinations was exact with other requests off. We identified this group after testing. With the same fixed settings, '+S.subset.subcoarse+' of 32 commands passed on the 5 µm grid and '+S.subset.subthick+' passed with a 50 µm sheath.';
 function updateSubset(){
   const key=$('condition').value;let passed=0;
   $('subgrid').replaceChildren();
   for(const id of Object.keys(D.subset.adapt)){
    const code=Number(id),ask=targets(D,code);
    const record=key==='original'?D.results[code]:D.subset[key][id];
    const ok=classify({...record,ask}).exact;
    if(ok)passed++;
    const b=document.createElement('button');
    b.title=code+' · '+fmt(ask)+' · '+(ok?'exact':'error');b.setAttribute('aria-label',b.title);
    b.className=ok?'pass':'fail';b.onclick=()=>{select(code,false,false,key);$('plot').scrollIntoView({block:'center'})};
    $('subgrid').append(b);
   }
   $('subsetResult').textContent=passed+' / 32 exact with this condition.';
 }
 $('condition').onchange=updateSubset;updateSubset();
 const matrix=$('matrix');
 function caption(t){const s=document.createElement('span');s.textContent=t;matrix.append(s)}
 function contrast(i,j){
   const bit=1<<i,id=D.ids[j],on=n=>classify(trial(D,n)).full.includes(id);
   let found=false;
   for(let k=0;k<256;k++)if(!(k&bit)&&((on(k)!==on(k|bit))||!S.toggle[i][j])){
     before=k;after=k|bit;found=true;break;
   }
   $('influence').textContent='Toggling '+letter(i)+' changed '+letter(j)+' in '+S.toggle[i][j]+' of 128 comparisons. Compare commands '+before+' and '+after+'.';
   $('before').disabled=$('after').disabled=!found;
 }
 caption('↓ →');D.ids.forEach((id,i)=>caption(letter(i)));
 let highest=-1,pick=[0,1];
 S.toggle.forEach((row,i)=>{
    caption(letter(i));row.forEach((n,j)=>{
     const b=document.createElement('button');b.textContent=n;
     b.style.background=i===j?'#196653':'rgba(223,98,88,'+(.07+.83*Math.min(1,n/35))+')';
     b.title='Switch '+letter(i)+' → cell '+letter(j);
     b.setAttribute('aria-label',b.title+' · '+n+' flips');b.onclick=()=>contrast(i,j);matrix.append(b);
     if(i!==j&&n>highest){highest=n;pick=[i,j]}
    });
 });
 contrast(...pick);
 $('before').onclick=()=>reveal(before);$('after').onclick=()=>reveal(after);
 $('entropy').textContent='Across 256 equally weighted requests, the eight full-response flags produced '+S.distinct+' distinct outputs. Their joint entropy was '+S.entropy.toFixed(2)+' bits out of 8. Total correlation was '+S.dependence.toFixed(3)+' bits. These statistics describe this command set only and ignore responses outside the eight cells.';
 for(const [a,b,c] of [
  ['Nearest pad',S.controls.nearest,'One pad at fixed amplitude'],
  ['Calibrated',S.groups[1].exact,'20 µm sheath with local loss'],
  ['No sheath',S.controls.bare,'Bulk conductivity, same cells'],
  ['Thicker sheath',S.controls.thick,'50 µm, same cells'],
  ['No local loss',S.controls.noloss,'Restore 123 cells and their connections'],
  ['Coarser grid',S.controls.coarse,'5 µm spacing instead of 2.5 µm']]){
   const tr=$('controls').insertRow();[a,b+' / 8',c].forEach(x=>tr.insertCell().textContent=x);
 }
 $('refit').textContent='After a fresh search, '+S.fit0.matched.length+' of the original eight cells passed without a sheath and '+S.fit50.matched.length+' passed with a 50 µm sheath. Each search used the same range of model currents. Recalibration can recover some of the cells lost by transferring fixed settings.';
 $('comparison').textContent='Separate screen · The 70 × 20 µm shank produced '+D.broad.filter(b=>classify({...b,ask:[b.cell]}).exact).length+' verified single-cell responses from '+D.broad.length+' candidates. Different cells and paths limit comparisons. In the narrow layout, '+S.after+' pairs passed at 2.5 µm and '+S.coarsePairs+' passed at 5 µm with the same pair settings.';
 $('tune').onchange=()=>select(m,$('tune').checked);
 $('off').onclick=()=>select(0);$('all').onclick=()=>select(255);$('best').onclick=()=>select(S.best[0]);
 $('spill').onclick=()=>select(48,true);$('recovery').onclick=()=>select(24,true);
 $('play').onclick=()=>run('play');$('cycle').onclick=()=>run('examples');$('orbit').onclick=()=>run('orbit');
 $('clock').oninput=()=>{stop();step=Number($('clock').value);paint()};
 $('home').onclick=()=>{stop();angle=-.28;step=1500;paint()};
 const plot=$('plot');let drag=null;
 plot.onpointerdown=e=>{stop();drag=e.clientX;plot.setPointerCapture(e.pointerId)};
 plot.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.012;drag=e.clientX;draw()}};
 plot.onpointerup=plot.onpointercancel=plot.onlostpointercapture=()=>{drag=null};
 plot.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){stop();angle+=e.key==='ArrowLeft'?-.1:.1;draw();e.preventDefault()}};
 $('download').onclick=()=>{
   const fields=['command,requested,full,missed,extra,exact,transmissions'];
   D.results.forEach((_,i)=>{
    const rr=trial(D,i),q=classify(rr);
    fields.push([i,...[rr.ask,q.full,q.missed,q.extra].map(x=>x.join(' ')),Number(q.exact),rr.tx].join(','));
   });
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([fields.join('\n')+'\n'],{type:'text/csv'}));
   a.download='Frozen-Commands.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
 };
 $('loading').hidden=true;$('ready').hidden=false;select(24);
 document.fonts.ready.then(draw);return {env,select};
}
