import {commands,keys,presets,settings,evaluate,hostDistance} from './model.js';
const $ = id => document.getElementById(id);
const pct = v => (100*v).toFixed(1)+'%';
const pp = v => (Math.abs(v)<1e-10?'0.00':(100*v).toFixed(2))+' pp';
const rows = ['Silence','A only','B only','Both'];
const initial = new URLSearchParams(location.search);
let bits = commands.includes(initial.get('request')) ? initial.get('request') : '10';
let p = settings('spill');
if(keys.every(k=>/^(100|[0-9]{1,2})$/.test(initial.get(k)))) {
  p=Object.fromEntries(keys.map(k=>[k,Number(initial.get(k))/100]));
}
let data;
const labels={hit:'Intended optical hit',spill:'Other relay activated',transfer:'Intended host fires',cross:'Opposite host fires',side:'Bystander C fires',background:'Per host, without input'};
for(const [title,names] of [['01 · Per active light spot',['hit','spill']],['02 · Per firing relay',['transfer','cross','side']],['03 · Background',['background']]]){
  const group=document.createElement('fieldset');
  group.innerHTML='<legend class="eyebrow">'+title+'</legend>';
  for(const k of names){
    const box=document.createElement('div');box.className='control';
    box.innerHTML=`<label for="${k}">${labels[k]}<output id="out-${k}" for="${k}"></output></label><input type="range" id="${k}" min="0" max="100" step="1">`;
    box.querySelector('input').oninput=e=>{p[k]=Number(e.target.value)/100;render()};
    group.append(box);
  }
  $('controls').append(group);
}

const ink='#f3f1d8',mint='#8de1c0',gold='#ffd17d',dim='#729d93',rust='#ffa081';
const line=(d,c,w=2,extra='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
function label(x,y,t,c=ink,size=17,align='middle'){
  return `<text x="${x}" y="${y}" font-family="monospace" font-size="${size}" fill="${c}" text-anchor="${align}">${t}</text>`;
}
function cell(x,y,id,q,host){
  const color=host?mint:gold;
  return `<g transform="translate(${x} ${y})">
   ${line('M-16 -13L-33 -27L-47 -23M-33 -27L-37 -40M-20 6L-42 16L-50 11M-42 16L-45 27M-5 -19L4 -35L-1 -42M19 -7L31 -20L43 -18M31 -20L33 -31M19 9L36 18L45 10M36 18L42 29M6 21L11 32L23 37',dim,1.6)}
   <path d="M-23 -3Q-17 -24 -3 -22Q20 -21 23 -3Q26 16 8 21Q-11 26 -20 12Z" fill="#103934" stroke="${dim}" stroke-width="1.6"/>
   <circle r="18" fill="${color}" fill-opacity="${q*.24}" stroke="${color}" stroke-width="3" pathLength="100" stroke-dasharray="${100*q} 100" transform="rotate(-90)"/>
   ${label(0,6,id,ink,17)}
   </g>`;
}
function connection(x1,y1,x2,y2,q,source,color,dashed=false){
  if(!q)return '';
  const curve=`M${x1} ${y1} C${x1+85} ${y1} ${x2-85} ${y2} ${x2} ${y2}`;
  return '<g opacity="'+(.22+.76*Math.sqrt(source))+'">'+line(curve,color,1.4+q*3.2,dashed?'stroke-dasharray="6 6"':'')+
    `<circle cx="${x2}" cy="${y2}" r="4" fill="${color}"/></g>`;
}
function draw(row){
  let s=label(45,23,'LIGHT',gold,15)+label(176,23,'RELAYS',gold,15)+label(483,23,'HOST CELLS',mint,15);
  const ys=[84,224],hs=[71,157,243];
  for(let i=0;i<2;i++){
    const y=ys[i],on=bits[i]==='1',q=row.optical[i];
    s+=label(29,y+6,i?'B':'A',on?gold:dim,19);
    s+=line(`M49 ${y-20}v40`,on?gold:dim,5);
    if(on&&p.hit)s+=`<path d="M55 ${y-20}v40L148 ${y}Z" fill="${gold}" fill-opacity="${.1+.35*p.hit}"/>`+line(`M55 ${y}H148`,gold,1.6);
    if(on&&p.spill)s+=line(`M55 ${y}L150 ${ys[1-i]}`,gold,1.5+3*p.spill,'stroke-dasharray="4 5"');
    s+=connection(199,y,431,hs[2*i],p.transfer,q,mint);
    s+=connection(199,y,431,hs[2-2*i],p.cross,q,rust,true);
    s+=connection(199,y,431,hs[1],p.side,q,rust,true);
    s+=cell(176,y,i?'B':'A',q,false)+label(176,y+56,pct(q),gold,17);
  }
  [row.a,row.c,row.b].forEach((q,i)=>{
    s+=cell(460,hs[i],['A','C','B'][i],q,true)+label(555,hs[i]+6,pct(q),i===1?rust:mint,18);
  });
  if(!p.transfer&&!p.cross&&!p.side)s+=label(314,158,'NO LINKS',rust,16);
  $('circuit').innerHTML=s;
  $('circuit').setAttribute('aria-label',rows[commands.indexOf(bits)]+'. Relays A and B: '+row.optical.map(pct).join(', ')+'. Hosts A, B and C: '+[row.a,row.b,row.c].map(pct).join(', '));
}
function inspect(command){
  bits=command;
  document.querySelectorAll('#command button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.bits===bits)));
  document.querySelectorAll('#results tr').forEach((tr,i)=>{
    tr.classList.toggle('active',commands[i]===bits);
    tr.querySelector('button').setAttribute('aria-pressed',String(commands[i]===bits));
  });
  const row=data[commands.indexOf(bits)];
  draw(row);
  for(const k of ['relayExact','hostExact','directExact'])$(k).textContent=pct(row[k]);
  const loss=row.stages.relayOnlyCorrect, recovered=row.stages.hostOnlyCorrect;
  $('interpret').textContent=bits==='00'?'No light is on. Background activity alone can break silence in A, B or C.':
    'The relays match the request but the host pattern fails in '+pct(loss)+' of all trials. In '+pct(recovered)+', the host pattern is correct despite a relay error.';
  $('parts').innerHTML=['Both correct','Only relays correct','Only hosts correct','Both wrong'].map((name,i)=>'<div>'+name+'<strong>'+pct(Object.values(row.stages)[i])+'</strong></div>').join('');
  $('message').textContent='';
}
function render(){
  for(const k of keys){
    $(k).value=Math.round(100*p[k]);
    $('out-'+k).textContent=$(k).value+'%';
  }
  $('preset').value=Object.keys(presets).find(id=>keys.every((k,i)=>p[k]===presets[id][i]))||'custom';
  data=evaluate(p);
  $('results').innerHTML=data.map((r,i)=>`<tr><td><button>${rows[i]}</button></td><td>${pct(r.relayExact)}</td><td>${pct(r.hostExact)}</td><td>${pct(r.directExact)}</td><td>${pct(r.c)}</td><td>${pp(r.delta)}</td></tr>`).join('');
  document.querySelectorAll('#results button').forEach((b,i)=>b.onclick=()=>{
    inspect(commands[i]);$('command').querySelector('[aria-pressed=true]').focus({preventScroll:true});
    document.querySelector('.paper').scrollIntoView({block:'center'});
  });
  const min=Math.min(...data.map(r=>r.hostExact));
  const lowest=rows.filter((_,i)=>Math.abs(data[i].hostExact-min)<1e-10);
  $('worst').textContent='Lowest exact host probability: '+pct(min)+' ('+(lowest.length===4?'all four requests':lowest.join(', '))+').';
  inspect(bits);
}
function loadPreset(id){p=settings(id);render()}
$('preset').onchange=e=>loadPreset(e.target.value);
$('reset').onclick=()=>{bits='10';loadPreset('spill')};
document.querySelectorAll('#command button').forEach(b=>b.onclick=()=>inspect(b.dataset.bits));
document.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>{
  bits='10';loadPreset(b.dataset.load);$('preset').focus({preventScroll:true});
  document.querySelector('.work').scrollIntoView({block:'start'});
});

function matched(){
  const left=evaluate(settings('spill')),right=evaluate(settings('cross'));
  const gap=Math.max(...left.map((r,i)=>hostDistance(r,right[i])));
  [left,right].forEach((all,i)=>{
    const r=all[1];
    $(i?'crossMatch':'optMatch').textContent='Correct relays '+pct(r.relayExact)+' · Exact host '+pct(r.hostExact);
  });
  $('proof').textContent='Across all four requests, the maximum total variation distance between the two host distributions is '+pct(gap)+'. The two models assign identical probabilities to all eight host patterns for each request.';
}
function link(){
  const url=new URL(location.href);url.search='';url.hash='';
  for(const k of keys)url.searchParams.set(k,Math.round(100*p[k]));
  url.searchParams.set('request',bits);return url.href;
}
$('share').onclick=async()=>{
  const url=link();
  try{await navigator.clipboard.writeText(url);$('message').textContent='Link copied.'}
  catch{const field=document.createElement('input');field.setAttribute('aria-label','Experiment link');field.value=url;field.readOnly=true;$('message').replaceChildren(field);field.select()}
};
function download(name,content,type){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
$('json').onclick=()=>download('optical-relay-model.json',JSON.stringify({
  model:'Optical relay v1 · illustrative probabilities, no experimental observations',url:link(),
  order:'command and relay = AB, host = ABC. One means active. delta is in probability units.',
  settings:p,results:data
},null,2),'application/json');
$('csv').onclick=()=>{
  const names=['relayExact','hostExact','directExact','a','b','c','delta'];
  const head=['model','request','command_A','command_B',...keys,...names,...Object.keys(data[0].stages)];
  const values=data.map((r,i)=>['illustrative-v1',rows[i],...r.command,...keys.map(k=>p[k]),...names.map(k=>r[k]),...Object.values(r.stages)]);
  download('optical-relay-probabilities.csv',[head,...values].map(row=>row.join(',')).join('\r\n'),'text/csv');
};
matched();
render();

import {comparisons,csv as matchedCSV} from './matched.js';
const precise=v=>(100*v).toFixed(2)+'%';
$('comparisons').innerHTML=comparisons.map(({name,left,right,distances})=>
  `<tr><td>${name}</td><td>${precise(left[1].hostExact)}</td><td>${precise(right[1].hostExact)}</td><td>${precise(distances[1])}</td><td>${precise(distances[3])}</td></tr>`
).join('');
$('caseCSV').onclick=()=>download('Relay-Matched-Cases.csv',matchedCSV(),'text/csv');
