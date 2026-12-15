import {paint} from './view.js';
import {chapters,fmt,pct,get,rotation,probability,threshold,options,gains,levels,fan,timeFor} from './model.js';
const card=(x,y,col='accent')=>'<div class="card"><b class="'+col+'">'+x+'</b><span>'+y+'</span></div>';
const table=(head,rows)=>'<table><thead><tr>'+head.map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((v,i)=>i?'<td>'+v+'</td>':'<th scope="row">'+v+'</th>').join('')+'</tr>').join('')+'</tbody></table>';
const details=(s,body)=>'<details><summary>'+s+'</summary><div class="table">'+body+'</div></details>';
const percent=(r)=>pct(r.hit,r.n,2);
const span=(s)=>'<p>'+s+'</p>';
const modes=['off','exc','inh','base','g50','mixed'];
const flow={base:'Reference',i10:'10% inhibitory',i30:'30% inhibitory',mainOnly:'Main tip only',sidesOnly:'Side tips only',dend:'All dendritic',mixed:'E dendrite, I soma',async:'Staggered',sync:'Synchronous',asyncSham:'Staggered sham',syncSham:'Synchronous sham'};
const schedules=['base','async','sync','asyncSham','syncSham'];
const cuts=[-20,-10,-5,0,5];
const facts=r=>[percent(r),fmt(r.early),fmt(r.other),fmt(r.axon),fmt(r.extra),fmt(r.extraFull)];
const labels=['Setting','Hits','Early','Other misses','Axon¹','Extras','Full extras'];
function more(rows){
 const n=rows.length*1000,F=k=>get(rows,k),R=k=>rotation(rows,k);
 const matrix=keys=>table(labels,keys.map(k=>[flow[k],...facts(F(k))]));
 const gainsTable=table(labels,gains.map((k,j)=>[levels[j]+'%',...facts(F(k))]));
 const degree=table(['Inputs','Fixed weight','Scaled weight','Fixed extras','Scaled extras'],fan.map(x=>{
    const a=F(x===100?'base':'n'+x),b=F(x===100?'base':'m'+x);
    return [x,percent(a),percent(b),fmt(a.extra),fmt(b.extra)];
 }));
 const releases=table(['Release','Hits','Early','Other misses','Extras','Full extras'],[10,30,50,100].map(p=>{
    const a=probability(rows,p);return [p+'%',percent(a),pct(a.early,a.n),pct(a.other,a.n),pct(a.extra,a.n*5),pct(a.extraFull,a.n*5)];
 }));
 const scores=table(['Soma cutoff','Reference','Off','Reference after 4.5 ms','Off after 4.5 ms'],cuts.map((z,j)=>[z+' mV',...[0,1].flatMap(p=>['base','off'].map(k=>pct(threshold(rows,k,j,p),n,2)))]));
 const masks=table(['First 0.5 ms excluded at','Reference','Off'],[['First onset only','base','off'],['Every onset, score only','baseMaskScore','offMaskScore'],['Every onset, score and release','mask','maskOff'],['None, score only','baseOpenScore','offOpenScore'],['None, score and release','open','openOff']].map(([s,a,b])=>[s,percent(F(a)),percent(F(b))]));
 const resc=table(['Setting','Hits','Regained²','Lost²','Early','Other misses','Axon¹'],modes.map(k=>{
   const z=R(k);return [options[k],fmt(z.hit),fmt(z.rescued),fmt(z.lost),fmt(z.early),fmt(z.other),fmt(z.axon)];
 }));
 const histories=table(['History','Prior soma events³','Slot 5 hits','Extras','Full extras'],schedules.map(k=>{
    const z=F(k);return [flow[k],fmt(z.prep),fmt(z.hit),fmt(z.extra),fmt(z.extraFull)];
 }));
 return details('01 / Paired outcomes across all five rotations',resc+span('Each of '+fmt(n*5)+' requested neurons takes the last position once. ² Regained and lost count changes for the same final targets relative to the reference.'))+
 details('02 / Weight, input count and release',gainsTable+span('Input count changes either keep edge weights fixed or multiply them by 100 divided by the new count. Scaling preserves the nominal total, with actual composition and firing free to change.')+degree+span('Probabilities below 100% use three matched random streams per culture. Extras use the unrequested population as the denominator.')+releases)+
 details('03 / Inhibitory fraction, terminal release and input site',matrix(['base','i10','i30','mainOnly','sidesOnly','mixed','dend'])+span('All inputs go to the soma unless indicated. Dendritic input goes to a single compartment centered 450 µm along the simplified dendrite. Mixed placement keeps inhibition at the soma and moves excitation. The terminal restrictions change total input as well as its source.'))+
 details('04 / Soma thresholds and observation windows',scores+span('The soma peak must exceed or equal the cutoff after 4 ms. The last two columns also omit the final pulse interval for that peak. The shaft, tip and early rules stay fixed.')+masks+span('Score-only changes leave synaptic transmission untouched. In the other tests, the chosen intervals also suppress release detection.'))+
 details('05 / Starting state and matched controls without pulses',histories+span('³ Number of cells with at least one soma event in the 10 ms lead-in. The two histories apply one 30 nS excitatory conductance increment to the same 500 cells per culture, either spread across the first 8 ms or together 6 ms before the train. No ongoing background noise is added. The sham omits every electrode pulse but keeps the original time labels.'))+
 span('¹ Axon is a subset of other misses with a shaft event and later tip event but no soma crossing. Extras are counted across the full command.');
}
function describePanel(D,rows,mode,key,cut){
 const N=rows.length*1000,R=k=>rotation(rows,k),F=k=>get(rows,k),B=F('base'),pair=R('base');
 const rates=(list,fn=F)=>table(['Setting','Hits','Early','Other'],list.map(([name,k])=>{const r=fn(k);return [name,percent(r),fmt(r.early),fmt(r.other)]}));
 switch(mode){
 case 0:{
  const v=D.example.vm[key];
  const time=t=>t>0?(t/100).toFixed(2)+' ms':'No crossing';
  return ['Follow one cell',card(v.peak.toFixed(2)+' mV','Peak soma through 8 ms',v.peak>=cut?'accent':'bad')+card(time(v.events[2]),'Main tip reaches 0 mV'),
   'This neuron had a shaft and tip response in the reference run. Its soma stayed below 0 mV. Change the inputs or the cutoff to see which part of the score moves.',
   table(['Input','Soma peak','Tip at 0 mV'],modes.map(k=>[options[k],D.example.vm[k].peak.toFixed(2)+' mV',time(D.example.vm[k].events[2])])),
   'We selected this example after observing the discrepancy. The line graph shows sampled voltages. The shape joins 123 modeled points projected from 3D, with enlarged diameters.'];
 }
 case 1:{
  const z=get([D.rows[0]],key);return ['One dot per requested cell',card(fmt(z.hit),'Qualified by 22 ms')+card(fmt(z.early),'Already active by onset','bad'),
   'The cube rotates for visibility. Each dot marks a soma position. Color follows events anywhere in that cell. Drag across the 4 ms onset to distinguish early responses from responses still developing.',
   rates(modes.map(k=>[options[k],k]),k=>get([D.rows[0]],k)),
   'The animation ends at 7.50 ms. Counts in the table use all 22 ms. A local voltage event can leave a cell gold without a complete response.'];
 }
 case 2:return ['Signals arrive before pulse five',card(fmt(B.eBefore/N),'Excitatory events per target')+card(fmt(B.iBefore/N),'Inhibitory events per target','amber'),
   'Before 4 ms, '+fmt(B.both)+' of '+fmt(N)+' targets received both kinds of synaptic input. The curves show the conductance remaining after earlier events have begun to decay.',
   table(['Setting','E arrivals / cell','I arrivals / cell'],['base','g50','mixed','exc','inh'].map(k=>[options[k],fmt(F(k).eBefore/N),fmt(F(k).iBefore/N)])),
   'One arrival means a modeled connection delivered conductance. A cell can receive many arrivals. These counts do not give the number of spikes it produces.'];
 case 3:return ['The same cells in last place',card(percent(pair),'Reference')+card(percent(R('g50')),'Half strength'),
   'Five cyclic rotations put each of '+fmt(pair.n)+' requested neurons last exactly once. '+fmt(R('g50').rescued)+' original misses became hits at half strength and '+fmt(R('g50').lost)+' original hits became misses.',
   rates(modes.map(k=>[options[k],k]),R),
   'Excitation and inhibition change each other’s activity. Their effects overlap, so we cannot divide the misses into two additive percentages.'];
 case 4:return ['Change only the weights',card(percent(F('g90')),'90% of reference gain')+card(percent(F('g110')),'110% of reference gain','bad'),
   'All excitatory and inhibitory increments scale together. The 90% and 110% tests were added after inspecting the wider sweep. The same cells and frozen electrode currents are used throughout.',
   table(['Gain','Hits','Extras','Full extras'],gains.map((k,j)=>[levels[j]+'%',percent(F(k)),fmt(F(k).extra),fmt(F(k).extraFull)])),
   'The red bars use all '+fmt(5*N)+' unrequested cells as their denominator. Even a schedule with high final-group coverage can recruit many bystanders.'];
 case 5:return ['Separate count from strength',card(percent(F('n50')),'50 inputs, unchanged weights')+card(percent(F('m50')),'50 inputs, doubled weights','amber'),
   'Adding connections increases the available conductance when link strengths are fixed. We repeated the comparison after scaling each weight by 100 divided by the input count.',
   table(['Inputs','Fixed','Scaled'],fan.map(x=>[x,...['n','m'].map(p=>percent(F(x===100?'base':p+x)))])),
   'This matches the nominal sum. It leaves distances, realized excitatory balance, synchrony and the number of active inputs free to vary.'];
 case 6:return ['Allow release failures',card(percent(probability(rows,50)),'50% release probability')+card(percent(B),'Every event transmits'),
   'A presynaptic terminal event gets a separate random draw on each outgoing connection. The same random numbers are paired across probabilities for corresponding events.',
   table(['Probability','Hits','Extras'],[10,30,50,100].map(p=>{const r=probability(rows,p);return [p+'%',percent(r),pct(r.extra,5*r.n)]})),
   'Three random streams explore variability within each culture. Reducing release probability also reduces expected drive. This does not establish a biological release probability.'];
 case 7:return ['Move the input away from the soma',card(percent(F('mixed')),'Excitation at dendrite')+card(percent(F('dend')),'Both at dendrite'),
   'We preserved connection partners and changed the receiving compartment. The two terminal tests instead kept somatic input and allowed release from only the indicated axon tips.',
   rates(['base','mixed','dend','mainOnly','sidesOnly'].map(k=>[flow[k],k])),
   'The dendrite is one reduced cable. Placing all excitation at a single point can strongly attenuate its influence. This tests sensitivity to placement on the simplified cable.'];
 case 8:{
   const gain=threshold(rows,'base',2)-B.hit;
   return ['Change only the score',card(fmt(gain),'Additional hits at −5 mV')+card(pct(gain,N-B.hit),'Share of reference misses reclassified','amber'),
    'We left synaptic activity unchanged, held the early and axon rules fixed, and tested the peak soma voltage after 4 ms against five cutoffs.',
    table(['Cutoff','Reference','Off'],cuts.map((v,j)=>[v+' mV',...['base','off'].map(k=>pct(threshold(rows,k,j),N,2))])),
    'The voltages are identical for every cutoff within a condition. A rescued score can reflect how close a cell came to a threshold. It does not establish successful propagation or a spike in living tissue.'];
 }
 default:return ['Start with recent activity',card(percent(F('async')),'Staggered lead-in')+card(percent(F('sync')),'Synchronous lead-in'),
  'We gave the same 500 cells in each culture a brief input before the electrode train. The timing of that input varied. The network retained its voltage, conductance and recovery history.',
  rates(schedules.map(k=>[flow[k],k])),
  'These are imposed histories. The sham runs preserve the same history and omit all electrode pulses. Ongoing irregular activity and spontaneous bursting remain untested.'];
 }
}
export function start(D){
 const el=s=>document.getElementById(s);
 let mode=0,f=1,index=-1,example='base',cut=0,raf=null;
 const sections=chapters.map((s,i)=>{
   const b=document.createElement('button');b.textContent=(i+1)+'  '+s;b.onclick=()=>{mode=i;display(true)};
   el('chapters').appendChild(b);return b;
 });
 for(const [value,label]of Object.entries(options)){
   const opt=document.createElement('option');opt.value=value;opt.textContent=label;el('case').appendChild(opt);
 }
 const all=D.rows,ref=rotation(all,'base'),half=rotation(all,'g50');
 el('intro').innerHTML='Across five pulse orders, <strong>'+percent(ref)+'</strong> of final targets qualified with the reference synapses. With the same currents and half the synaptic weight, <strong>'+percent(half)+'</strong> qualified. Explore what changed in the neurons and what changed in the scoring.';
 function draw(){
   paint(el('scene'),D,{mode,f,index,example,cut:mode===0?cut:0});
   el('progress').value=Math.round(1000*f);el('frame').textContent=mode<3?(timeFor(mode,f)/100).toFixed(2)+' ms':Math.round(f*100)+'%';
 }
 function pause(){if(raf!==null)cancelAnimationFrame(raf);raf=null;el('play').textContent=f>=1?'Replay':'Play'}
 function play(){
   if(raf!==null){pause();return}
   if(f>=1)f=0;
   let start;const beginning=f,duration=mode===0?9000:mode===1?8000:6200;
   function frame(t){
     start??=t;f=Math.min(1,beginning+(t-start)/duration);draw();
     if(f<1)raf=requestAnimationFrame(frame);else pause();
   }
   el('play').textContent='Pause';raf=requestAnimationFrame(frame);
 }
 function display(animate,preserve=false){
   if(!preserve)f=1;pause();
   sections.forEach((b,i)=>b.setAttribute('aria-pressed',String(mode===i)));
   el('clab').hidden=mode<2;el('mlab').hidden=mode>=2;el('tlab').hidden=mode!==0;
   el('fixed').textContent=mode<2?'CULTURE A   /   ORIGINAL ORDER':mode===3?'FIVE CYCLIC ORDERS':'ORIGINAL ORDER';
   const rows=mode<2?[D.rows[0]]:index<0?D.rows:[D.rows[index]];
   const [title,values,context,tab,reading]=describePanel(D,rows,mode,example,cut);
   el('title').textContent=title;el('numbers').innerHTML=values;el('context').textContent=context;
   el('smalltable').innerHTML=tab;el('reading').textContent=reading;
   el('label').textContent='VIEW '+(mode+1)+'   /   '+chapters[mode].toUpperCase();
   el('caption').textContent=['3–7.30 ms. Curves every 0.01 ms, cable colors every 0.05 ms. The displayed peak is over the recorded interval.','0–7.50 ms. Colors update at measured event times. Dot size is for visibility.','0–9 ms. Recorded every 0.5 ms.'][mode]||'Animation reveals separate computed comparisons. All conditions run through 22 ms.';
   el('scope').textContent=(mode<2?'Culture A':index<0?'All three cultures':'Culture '+'ABC'[index])+' · Original order unless stated. Counts include '+fmt(1000*rows.length)+' final targets and '+fmt(5000*rows.length)+' unrequested cells per condition.';
   el('more').innerHTML=more(rows);
   el('scene').setAttribute('aria-label',title+'. '+context+' '+reading);
   draw();if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)play();
 }
 el('progress').oninput=()=>{f=Number(el('progress').value)/1000;pause();draw()};
 el('play').onclick=play;
 el('culture').onchange=()=>{index=Number(el('culture').value);display(false)};
 el('case').onchange=()=>{example=el('case').value;display(false,true)};
 el('cut').onchange=()=>{cut=Number(el('cut').value);display(false,true)};
 el('culture').value='-1';el('case').value='base';el('cut').value='0';
 display(false);document.fonts.ready.then(()=>{if(mode===0&&f===1&&raf===null&&!matchMedia('(prefers-reduced-motion: reduce)').matches)play();else draw()});
}
