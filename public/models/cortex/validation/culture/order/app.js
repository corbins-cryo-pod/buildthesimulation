import {shuffled,series,methods,methodsText,loads,stages,count,num,pct,byPosition,aggregate,omitted,ribbons} from './model.js';
import {paint} from './view.js';

const table=(head,rows)=>'<table><thead><tr>'+head.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((v,i)=>i?'<td>'+v+'</td>':'<th scope="row">'+v+'</th>').join('')+'</tr>').join('')+'</tbody></table>';
const odd=(v,den)=>num(v)+' / '+num(den);
const card=(val,title,cls='accent')=>'<div class="card"><b class="'+cls+'">'+val+'</b><span>'+title+'</span></div>';
const section=(heading,body)=>'<details><summary>'+heading+'</summary><div class="table">'+body+'</div></details>';
const lastKeys=['last350','on0','last500'],times=['3.5 ms','4 ms','5 ms'];
const firstFive=[0,1,2,3,4];

function comparisons(rows){
 const den=5000*rows.length,slotN=1000*rows.length;
 const pair=(mode,key)=>count(rows.map(c=>c.pairs[mode]),key);
 const panels=[];
 for(const mode of ['on','off']){
   const off=mode==='off',v=j=>byPosition(rows,mode,j);
   panels.push([
    off?'What changes without synapses?':'Does failure follow the group?',
    card(pct(v(0),den,2),'First position')+card(pct(v(4),den,2),'Fifth position',off?'accent':'bad'),
    'Every target occupies each position exactly once. '+num(pair(mode,'firstFourOnly'))+' qualified in all four earlier positions and then missed in the fifth. '+(off?'The fields and pulse order are identical to the connected runs.':'The blue outlines trace one cyclic order. Each row keeps the same '+num(slotN)+' cells.'),
    table(['Onset','Hits','Early','Other miss'],firstFive.map(i=>[i+' ms',num(v(i)),num(byPosition(rows,mode,i,'early')),num(byPosition(rows,mode,i,'otherMiss'))])),
    off?'The large penalty depends on modeled transmission. Turning it off removes both excitatory and inhibitory input. These runs cannot identify the specific pathway.':'Among '+num(pair(mode,'lost'))+' cells that passed first and missed last, '+num(pair(mode,'earlyAmongLoss'))+' had early events and '+num(pair(mode,'incompleteAmongLoss'))+' failed the full response without an early event. The timing rule explains only part of the loss.'
   ]);
 }
 const gaps=series.map(k=>aggregate(rows,k)),last=lastKeys.map(k=>aggregate(rows,k));
 panels.push(['What does speed cost?',
   card(pct(gaps[0].hits,den,2),'Target hits at 0.5 ms')+card(pct(gaps[0].extra,den,2),'Unrequested cells with events','bad'),
   'Return to the original order. Keep the waveform and fitted currents fixed, then change the interval between all five groups. Each column counts distinct cells within the same command.',
   table(['Gap','Hits','Extras','Full extras'],gaps.map((r,i)=>[([0.5,1,1.5][i])+' ms',...['hits','extra','extraFull'].map(k=>num(r[k]))])),
   'Halving the 1 ms interval recovered '+num(gaps[0].hits-gaps[1].hits)+' hits and added '+num(gaps[0].extraFull-gaps[1].extraFull)+' full responses outside the request. A high hit rate can coexist with very poor selectivity.'
 ]);
 panels.push(['Can the last group be rescued?',
   card(pct(last[0].slots[4].hits,slotN,2),'Last group at 3.5 ms')+card(pct(last[2].slots[4].hits,slotN,2),'Last group at 5 ms','bad'),
   'Keep the first four onsets fixed at 0, 1, 2 and 3 ms. Recorded first-event times agree through 3.50 ms. Only the start of the final pulse moves.',
   table(['Last onset','Hits','Early','Other miss'],last.map((r,i)=>[times[i],...['hits','early','otherMiss'].map(k=>num(r.slots[4][k]))])),
   'Moving the last pulse from 4 to 3.5 ms gained '+num(last[0].slots[4].hits-last[1].slots[4].hits)+' fifth-group hits. Across the full command, extra cells changed from '+num(last[1].extra)+' to '+num(last[0].extra)+'. Earlier responses can also change after the last pulse.'
 ]);
 const mute=[1000,5000].map(n=>omitted(rows,n));
 panels.push(['Did each cell need its source?',
  mute.map((v,i)=>card(odd(v.silent,v.original),'Original hits now quiet at '+(i?'5,000':'1,000')+' requests',i?'bad':'accent')).join(''),
  'We switched off one source and its two returns per replay. All other currents and requests stayed fixed. The same five sampled cells per culture appear at each load. A cell can lose its hit and still register a local event.',
  table(['Requests','Tested','Hits before','Still a hit¹'],mute.map((z,i)=>[i?'5,000':'1,000',z.total,z.original,z.retained])),
  '¹ Among original hits only. The two loads also differ in group size, group membership, timing and calibration. A single omission can show dependence in this setting. It cannot prove independence across other patterns.'
 ]);
 const set=methods.map(m=>ribbons(rows,128,32,m));
 panels.push(['Does timing help routed arrays?',
   card(odd(set[0].hits,set[0].n),'Hits together · 128 sites')+card(odd(set[2].hits,set[2].n),'Hits spread out · 128 sites'),
   'Each culture contributes 32 selected cells. We replayed the original currents together, in four groups by list order, and in four groups chosen to keep simultaneously active contacts far apart. Groups start 1 ms apart.',
   table(['Schedule','Hits','Extras','Exact runs'],set.map((r,j)=>[methodsText[j],r.hits,r.extra,odd(r.exact,r.total)])),
   'An exact run requires every target to qualify and zero extras. Only individually reachable cells were eligible. Compare the same schedule with 12 balanced random groupings per culture under Random groups.'
 ]);
 const countMiss=(m,i,key)=>byPosition(rows,m,i,key);
 const axon=(mode,i)=>countMiss(mode,i,'axonOnly');
 panels.push(['What did the soma miss?',
  card(odd(axon('on',4),countMiss('on',4,'otherMiss')),'Final non-early misses with shaft and tip events but no soma crossing'),
  card(pct(axon('on',4),countMiss('on',4,'otherMiss'),2),'Share of final non-early misses','amber'),
  'We revisited the individual event times. The table counts targets without an early event whose main shaft crossed −20 mV and whose tip later reached 0 mV, while the soma never reached 0 mV in the scoring window.',
  table(['Onset','Connected','Transmission off'],firstFive.map(i=>[i+' ms',num(axon('on',i)),num(axon('off',i))])),
  'This finding is exploratory. The order of threshold crossings alone cannot identify where activity started, prove transmission to another cell or establish what a recording instrument would detect.'
 ]);
 const c=rows[0],letter='ABC'[[386721,410317,527119].indexOf(c.seed)],r=c.ribbons.find(x=>x.n===32&&x.method==='apart');
 const contacts=i=>r.pads.flatMap((a,j)=>r.slot[j]===i?a:[]);
 const peak=i=>Math.max(...Array.from({length:8},(_,j)=>contacts(i).filter(k=>Math.floor(k/32)===j).length));
 panels.push(['How many sites must fire at once?',
   card(num(r.pads.flat().length),'Distinct sites used in culture '+letter)+card(num(Math.max(...[0,1,2,3].map(i=>contacts(i).length))),'Peak active sites per pulse'),
   'Each color shows one of four groups. One target may use several contacts. Solid marks are active at the displayed onset. '+(rows.length>1?'The pooled view shows culture A as an example. Choose B or C to see its layout.':'This is the spread-out schedule for culture '+letter+'.'),
   table(['Onset','Contacts','Peak per face','Hits / 8'],[0,1,2,3].map(i=>[i+' ms',contacts(i).length,peak(i),odd(r.hitsByID.reduce((v,b,j)=>v+(r.slot[j]===i?b:0),0),8)])),
   'Fewer contacts active together can lower simultaneous driver demand. The modeled array still needs a route to every site. Charging, interface polarization and switching errors remain untested.'
 ]);
 let detail=section('01   /   Follow the same cells from first to last',
   table(['Paired outcome','Connected','Transmission off'],[['Passed all five','always'],['First pass, last miss','lost'],['First miss, last pass','gained'],['Passed first four, missed last','firstFourOnly'],['First full, last incomplete¹','fullLost']].map(([label,key])=>[label,...['on','off'].map(m=>num(pair(m,key)))]))+'<p>Overlapping categories among '+num(den)+' targets. ¹ Ignores early events when testing for a full response.</p>');
 detail+=section('02   /   Count full responses and unrequested events',
   table(['Schedule','Hits','Full targets','Extras','Full extras','No soma¹'],[...gaps,...last.filter((_,j)=>j!==1)].map((x,j)=>[['0.5 ms gap','1 ms gap','1.5 ms gap','Last at 3.5 ms','Last at 5 ms'][j],...[x.hits,x.full,x.extra,x.extraFull,x.hidden].map(num)]))+'<p>Each row contains '+num(den)+' requested and '+num(den)+' unrequested cells. ¹ Extras that a soma-only detector would miss.</p>');
 detail+=section('03   /   Inspect each omitted source',
   table(['Synapses','Load','Hits before','Any after¹','Full after¹','Hit after¹'],[true,false].flatMap(t=>[1000,5000].map(n=>{
    const z=omitted(rows,n,t);return [t?'On':'Off',num(n),odd(z.original,z.total),count(z.a,'offAny'),count(z.a,'offFull'),count(z.a,'offHit')];
   })))+'<p>¹ Counts across all sampled cells after removing each source. Below are the connected runs.</p>'+
   '<p>Each row mutes a single target in one background. Changes count other requested cells switching hit status and unrequested cells gaining or losing any event. The IDs are local to each culture.</p>'+table(['Culture / ID','Load','Slot','Before','After','Other hits lost / gained','Extras lost / gained'],rows.flatMap(c=>c.single.map(z=>['ABC'[[386721,410317,527119].indexOf(c.seed)]+' / '+z.id,num(z.load),z.slot,z.onHit?'Hit':'Miss',z.offHit?'Hit':z.offAny?'Event only':'Quiet',odd(z.lost,z.gained),odd(z.extraLost,z.extraGained)]))));
 detail+=section('04   /   Compare all polymer ribbon schedules',
   '<p>Load is per culture. Schedules within each design share identical target IDs and currents. Sets can differ across designs.</p>'+table(['Sites','Load','Schedule','Hits / requests','Extras','Full extras','Exact runs'],loads.flatMap(([b,n])=>methods.map((method,i)=>{
    const q=ribbons(rows,b,n,method);return [b,n,methodsText[i],odd(q.hits,q.n),q.extra,q.extraFull,odd(q.exact,q.total)];
   }))));
 const byCulture=rows.map(c=>[c,'ABC'[[386721,410317,527119].indexOf(c.seed)]]);
 const stats=shuffled(rows);
 if(stats.n)panels.push(['Is the grouping rule useful?',
  card(stats.hits.toFixed(2),'Mean hits per random schedule')+card((set[2].hits/rows.length).toFixed(2),'Mean hits when spread out'),
  'These exploratory controls randomly partition the same contacts by target into four equal groups. The lower right of the chart favors high coverage with few unintended responses. A perfect run is at 32 hits and zero extras.',
  table(['Schedule','Hits','Extras','Full extras'],[['Together',set[0]],['Round robin',set[1]],['Random',stats],['Spread out',set[2]]].map(([label,q])=>[label,...['hits','extra','extraFull'].map(k=>(q===stats?stats[k==='extraFull'?'full':k]:q[k]/rows.length).toFixed(2))])),
  'These are means per 32-target command. We ran 12 shuffles in each culture after seeing the first comparison. A new list of targets and a new culture would provide a stronger test than additional shuffles of the same cells.'
 ]);
 if(stats.n)detail+=section('05   /   Test the spacing rule against random groups',
   '<p>After the first ribbon tests, we added twelve balanced random schedules per culture. All use the same 32 targets, currents, group sizes and onset times. Random columns are means per command followed by the observed range.</p>'+
   table(['Culture','Spread hits','Random hits','Spread extras','Random extras'],byCulture.map(([c,code])=>{
    const q=shuffled([c]),r=ribbons([c],128,32,'apart');return [code,r.hits,q.hits.toFixed(2)+' ('+q.hitRange.join('–')+')',r.extra,q.extra.toFixed(2)+' ('+q.extraRange.join('–')+')'];
   }))+'<p>'+stats.exact+' of '+stats.n+' random runs were exact. Repeated schedules share the same cultures and selected cells. This comparison is exploratory.</p>');
 return {panels,detail};
}
export function start(data){
 const el=id=>document.getElementById(id);
 let rows=data,mode=0,f=1,letter='Pooled',view,raf=null;
 const buttons=stages.map((s,i)=>{
   const b=document.createElement('button');b.textContent=(i+1)+'  '+s;
   b.onclick=()=>{mode=i;show();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play()};
   el('chapters').appendChild(b);return b;
 });
 function draw(){
   paint(el('scene'),rows,{mode,f,letter:mode===7&&rows.length===3?'Culture A':letter});
   el('frame').textContent=mode===2?(Math.round(220*f**1.65)/10).toFixed(1)+' ms':mode<=1?(1+Math.min(4,Math.floor(f*5)))+' / 5':Math.round(f*100)+'%';
   el('progress').value=Math.round(f*1000);
 }
 function pause(){
   if(raf!==null)cancelAnimationFrame(raf);
   raf=null;el('play').textContent=f>=1?'Replay':'Play';
 }
 function play(){
   if(raf!==null){pause();return}
   if(f>=1)f=0;
   const initial=f;let t0;
   function next(time){
     t0??=time;f=Math.min(1,initial+(time-t0)/[6100,6100,8500,5200,5900,5200,5700,8000,7500][mode]);draw();
     if(f<1)raf=requestAnimationFrame(next);else pause();
   }
   el('play').textContent='Pause';raf=requestAnimationFrame(next);
 }
 function show(){
   f=1;pause();
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
   el('label').textContent=letter.toUpperCase()+'   /   '+stages[mode].toUpperCase();
   const [title,values,context,table,reading]=view.panels[mode];
   el('title').textContent=title;el('numbers').innerHTML=values;el('context').textContent=context;
   el('smalltable').innerHTML=table;el('reading').textContent=reading;
   el('scene').setAttribute('aria-label',title+' '+context+' '+reading);draw();
 }
 function select(){
   const i=Number(el('culture').value);
   rows=i>=0?[data[i]]:data;letter=i>=0?'Culture '+'ABC'[i]:'Pooled';
   view=comparisons(rows);el('more').innerHTML=view.detail;show();
 }
 el('play').onclick=play;el('culture').onchange=select;
 el('progress').oninput=()=>{f=Number(el('progress').value)/1000;pause();draw()};
 el('culture').value='-1';select();document.fonts.ready.then(draw);
}
