import {survey,decode,signals} from '../volume/geometry.js';
import {volume} from '../volume/draw.js';
import {chosen,trial,total,source,common,lookup,pairTest} from './model.js';
export function start(D,C){
 const el=id=>document.getElementById(id),put=(id,v)=>{el(id).textContent=v};
 const format=n=>n.toLocaleString('en-US'),decimal=x=>Number(x.toFixed(5));
 const names={plate:'Surface row',narrow:'Narrow shank',broad:'Broad shank',quad:'Four shanks'};
 const xyz=decode(C.xyz,Float32Array),drop=decode(C.drop),cache={};
 const view=el('view'),ctx=view.getContext('2d'),matrix=el('matrix');
 const m={xyz,angle:-.55,pitch:.34,zoom:1,showSlice:false,axons:false,preview:false,step:1500,focus:-1};
 let layout='quad',n=32,mode='spaced',cap=false,metric='best',index=0,transfer=0;
 let playing=false,cycle=false,spin=false,last=0,elapsed=0,raf=0,pointer=null;
 let data,current,mask,failures;
 const config=()=>lookup(D.models[layout],mode,n);
 const rule=()=>cap?'capped':'best';
 const quad=D.models.quad.configs.spaced32,groups=quad.best.masks;
 function draw(){
  volume(ctx,m);
  const signalsNow=signals(current,m.step);
  put('run',signalsNow.full.length+' full · '+signalsNow.partial.length+' partial · '+current.ids.length+' requested · drag to rotate');
  el('clock').value=m.step;put('time',(m.step*.01).toFixed(2)+' ms');
 }
 function halt(){playing=cycle=false;put('play','Replay');put('tour','Cycle patterns')}
 function update(){if(!raf)raf=requestAnimationFrame(frame)}
 function frame(ts){
  raf=0;
  const dt=last?Math.min(120,ts-last):0;last=ts;
  if(spin)m.angle+=dt/3700;
  if(playing){
   elapsed+=dt;
   if(cycle&&elapsed>=2200)show((mask+1)%data.records.length,true);
   m.step=Math.min(1500,Math.round(elapsed/(cycle?1:3)));
   if(!cycle&&m.step===1500)halt();
  }
  draw();if(playing||spin)update();
 }
 function show(v,touring=false){
  if(!touring)halt();
  mask=v;current=m.record=trial(data,v);elapsed=0;m.step=touring?0:1500;
  m.focus=current.extra.length?current.extra[0]-1:-1;
  m.g.sites=m.g.sites.map(([x,y,z],i)=>[x,y,z,Number(Math.abs(current.w[i])>1e-9)]);
  Array.from(el('targets').children).forEach((b,i)=>b.setAttribute('aria-pressed',!!(v>>i&1)));
  Array.from(el('board').children).forEach((b,i)=>b.setAttribute('aria-pressed',v===i));
  put('asked',current.ids.length+' requested');
  const response=el('result');response.className=current.exact?'':'bad';
  response.innerHTML=(current.exact?'<b>Exact at 15 ms.</b> '+(v?current.full.length+' full responses. No extras.':'No soma or terminal responses.'):'<b>Interference at 15 ms.</b> Missed '+(current.missed.join(', ')||'none')+'. Extra '+(current.extra.join(', ')||'none')+'.')+' '+format(current.tx)+' synaptic deliveries.';
  const drive=el('strip');drive.replaceChildren();
  current.w.forEach((x,i)=>{
   const bar=document.createElement('span'),value=document.createElement('i');
   bar.title='Pad '+(i+1)+' · '+decimal(x)+' model µA';
   if(i&&i%8===0)bar.className='sep';
   value.style.cssText='bottom:'+(50+Math.min(x,0)*100)+'%;height:'+Math.abs(x)*100+'%;background:'+(x>0?'#72f0ca':'#ffac82');
   bar.append(value);drive.append(bar);
  });
  put('cost','Σ |I|  '+decimal(total(current.w))+' model µA');
  put('key','Pattern '+(v+1)+' of '+data.records.length+' · mint = exact · pink × = extra or missed');
  draw();
 }
 function openCase(name,fail=false,scroll=false){
  let k='quad',note;
  el('case').value=name;el('pairTools').hidden=name!=='before'&&name!=='after';
  if(name==='before'||name==='after'){
   data=pairTest(D,name==='after');
   note=name==='before'?'Each cell worked alone. With both requested, cell 7514 also responded.':'Only the pattern for cell 1765 has reversed polarity. All four commands now pass with the same current magnitudes.';
  }else if(name==='selected'){
   const c=config(),selection=c[rule()].masks[index];
   k=layout;data=source(D.models[k],c,selection);
   note=names[k]+' with '+n+' drivers. '+(cap?'The sum of absolute currents stays within 2 model µA. ':'')+(selection?'Group '+(index+1)+' of '+c[rule()].masks.length+'.':'Only silence passed this search.');
  }else if(name==='transfer'){
   data=source(D.models.quad,quad,groups[transfer],{...D.groups,links:D.tests.restore.links});
   note='Original group '+(transfer+1)+' after restoring 467 nearby cells. The original calibration stayed fixed.';
  }else{
   data=D.tests[name];
   note={
    refit:'Recalibration kept the first six targets and added 873. Fourteen pads are used across these 128 patterns.',
    back:'Reapply the original exclusions while keeping all seven recalibrated settings fixed.',
    mesh:'Only the field grid changes from the restored seven-cell run. Ten commands recruit cell 7514 in addition to the requested cells.',
    original:'The first six-cell group in the initial comparison. The network excludes 129 overlapping somas and 467 additional nearby cells.',
    restore:'Restore nearby cells without changing the original six settings. Cell 4191 responds on seven unrequested occasions.',
    coarse:'The original six-cell group with the original exclusions and a coarser field grid.'
   }[name];
  }
  const g=C.models[k],ref=g.states[data.stage],key=k+'/'+data.stage;
  m.g={...g,depth:450,loss:data.stage==='sparse',shell:ref.shell_um};
  m.survey=cache[key]??(cache[key]=survey(xyz,drop,m.g));
  if(m.survey.available!==ref.available||data.links!==ref.links)throw Error('Geometry does not match network');
  put('title',names[k]+' · '+data.grid+' µm grid');put('scenario',note);
  put('tissue',format(ref.available)+' available neurons and '+format(ref.links)+' directed connections. '+(ref.soma_overlap?ref.soma_overlap+' somas overlap a support. ':'No somas overlap a support. ')+(ref.dropout?'The local loss assumption excludes '+ref.dropout+' more.':'No additional cells are excluded.'));
  const targets=el('targets'),board=el('board');targets.replaceChildren();board.replaceChildren();
  data.bank.forEach((r,j)=>{
   const b=document.createElement('button');b.textContent=r.cell;b.onclick=()=>show(mask^(1<<j));targets.append(b);
  });
  failures=[];
  board.className=data.records.length<64?'small':'';
  data.records.forEach(([ok],j)=>{
   const b=document.createElement('button');
   const ids=chosen(data,j).map(a=>a.cell);
   b.title='Pattern '+(j+1)+' · '+(ids.join(', ')||'silence')+' · '+(ok?'exact':'interference');
   b.setAttribute('aria-label',b.title);
   if(!ok){failures.push(j);b.className='wrong';b.textContent='×'}
   b.onclick=()=>show(j);board.append(b);
  });
  put('count',(data.records.length-failures.length)+' / '+data.records.length+' exact');
  el('fail').disabled=!failures.length;
  for(const id of ['tour','off','all'])el(id).disabled=!data.bank.length;
  Array.from(el('compare').children).forEach((b,i)=>b.setAttribute('aria-pressed',name==='transfer'&&i===transfer));
  show(fail&&failures.length?failures[0]:data.records.length-1);
  if(scroll)el('replay').scrollIntoView({block:'start'});
 }
 function summary(){
  const c=config(),g=c[rule()],item=C.models[layout],d=D.models[layout],other=lookup(d,mode,n===32?16:32);
  const matches=common(c,other,cap);
  el('stats').replaceChildren();
  for(const [value,label]of [[g.size,'switchable cells'],[c.singles.length,'isolated cells'],[10000-item.states[d.stage].available,'excluded cells']]){
   const div=document.createElement('div');div.innerHTML='<b>'+value+'</b><small>'+label+'</small>';el('stats').append(div);
  }
  index=0;
  el('group').replaceChildren(...g.masks.map((v,i)=>new Option('Group '+(i+1)+' of '+g.masks.length,i)));
  el('group').hidden=g.masks.length<2;
  put('matched','At '+Math.min(n,other.n)+' and 32 drivers, '+names[layout].toLowerCase()+' had '+c.singles.filter(i=>other.singles.includes(i)).length+' isolated cells in common. '+(matches.length?'A largest group passing in both calibrations contained '+matches.join(', ')+'.':'No common group passed.'));
  put('ids',c.singles.join(', ')||'No isolated responses were found.');
  if(el('case').value==='selected')openCase('selected');
 }
 function table(){
  const value=c=>metric==='dimension'?c.dimension:metric==='single'?c.singles.length:c[rule()].size;
  const peak=Math.max(...Object.values(D.models).flatMap(d=>Object.values(d.configs).map(value)));
  matrix.replaceChildren();
  for(const [key,title]of Object.entries(names)){
   const d=D.models[key],row=matrix.insertRow(),excl=10000-C.models[key].states[d.stage].available;
   row.insertCell().innerHTML=title+'<small>'+excl+' excluded</small>';
   for(const j of [4,8,16,32]){
    const x=value(lookup(d,mode,j)),f=metric==='dimension'?x.toFixed(2):x;
    const b=document.createElement('button');
    b.innerHTML='<i style="width:'+100*x/peak+'%"></i><span>'+f+'</span>';
    b.setAttribute('aria-label',title+', '+j+' drivers, '+f);
    b.setAttribute('aria-pressed',layout===key&&n===j);
    b.onclick=()=>{n=j;layout=key;table();matrix.querySelector('[aria-pressed=true]').focus({preventScroll:true})};
    row.insertCell().append(b);
   }
  }
  const what=metric==='dimension'?'Field dimension is the participation ratio of centered, normalized voltage maps at '+format(D.common)+' common soma positions. It describes spatial similarity, without setting a ceiling on group size.':metric==='single'?'Isolated cells responded alone in a connected network. These counts do not require combinations.':'Group size requires success on every pattern, including silence.';
  put('hint',what+' '+(mode==='shared'?'Each driver splits its current equally among neighboring pads. The two wirings coincide at 32.':'Each driver controls one evenly spaced pad.'));
  summary();
 }
 el('firstPair').onclick=()=>openCase('before',false,true);
 el('before').onclick=()=>openCase('before',false,true);
 el('after').onclick=()=>openCase('after',false,true);
 el('case').onchange=e=>openCase(e.target.value);
 el('seven').onclick=el('again').onclick=()=>openCase('refit',false,true);
 el('miss').onclick=el('coarse').onclick=()=>openCase('mesh',true,true);
 el('goto').onclick=()=>el('search').scrollIntoView({block:'start'});
 el('inspect').onclick=()=>openCase('selected',false,true);
 el('measure').onchange=e=>{metric=e.target.value;table()};
 el('wiring').onchange=e=>{mode=e.target.value;table()};
 el('cap').onchange=e=>{cap=e.target.checked;table()};
 el('group').onchange=e=>{index=+e.target.value;if(el('case').value==='selected')openCase('selected')};
 el('all').onclick=()=>show(data.records.length-1);el('off').onclick=()=>show(0);
 el('fail').onclick=()=>show(failures.find(v=>v>mask)??failures[0]);
 el('clock').oninput=e=>{halt();m.step=+e.target.value;draw()};
 el('play').onclick=()=>{
  if(playing){halt();return}
  playing=true;last=0;elapsed=m.step===1500?0:m.step*3;put('play','Pause');update();
 };
 el('tour').onclick=()=>{
  if(cycle){halt();return}
  show(0,true);playing=cycle=true;last=0;put('tour','Stop cycle');put('play','Pause');update();
 };
 el('rotate').onclick=()=>{spin=!spin;put('rotate',spin?'Stop':'Rotate');update()};
 el('home').onclick=()=>{spin=false;put('rotate','Rotate');m.angle=-.55;m.pitch=.34;draw()};
 view.onpointerdown=e=>{pointer=[e.clientX,e.clientY,m.angle,m.pitch];view.setPointerCapture(e.pointerId)};
 view.onpointermove=e=>{if(pointer){m.angle=pointer[2]+(e.clientX-pointer[0])*.008;m.pitch=Math.max(.05,Math.min(1.42,pointer[3]+(e.clientY-pointer[1])*.006));update()}};
 view.onlostpointercapture=()=>{pointer=null};
 for(const [i,g]of groups.entries()){
  const b=document.createElement('button');
  b.innerHTML='<small>Group '+(i+1)+'</small>'+D.groups.exact[g]+' / 64';
  b.onclick=()=>{transfer=i;openCase('transfer',true,true)};
  el('compare').append(b);
 }
 el('download').onclick=()=>{
  const rows=['layout,wiring,drivers,isolated,largest_group,largest_at_2uA,field_dimension,selected_ids'];
  for(const [key,d] of Object.entries({...D.models,refit:D.refit}))for(const c of Object.values(d.configs))
   rows.push([key,c.mode,c.n,c.singles.length,c.best.size,c.capped.size,c.dimension,chosen(c,c.best.masks[0]).map(r=>r.cell).join(' ')].join(','));
  const link=document.createElement('a'),url=URL.createObjectURL(new Blob([rows.join('\n')+'\n'],{type:'text/csv'}));
  link.href=url;link.download='Channel-Scaling.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 put('methods','Each layout has 32 pads measuring 5 × 9 µm at 10 µm pitch. The primary study used '+format(Object.values(D.models).reduce((v,d)=>v+d.records.length,0))+' distinct layout and input pairs. A 48-cell calibration screen proposed candidates. The final tests used the entire available network with 123 compartments per neuron.');
 el('ready').hidden=false;el('loading').hidden=true;table();openCase('refit');document.fonts.ready.then(draw);
 return true;
}
