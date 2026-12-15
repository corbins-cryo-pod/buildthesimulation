import {chapters,groups,tools,reportFor} from './story.js';
const $=id=>document.getElementById(id);
const base='https://github.com/corbins-cryo-pod/buildthesimulation/blob/main/docs/cortex/';
const titles={
 "FABRICATION": "Can the wires fit?",
 "DESIGN_SEARCH": "Electrode design search",
 "ACTIVE_CULTURE": "Active culture · 10 µm pitch and 5 × 9 µm contacts",
 "REACH": "Individual reach and unwanted axon responses",
 "AXON_PROPAGATION": "Axon propagation",
 "JOINT_TRIALS": "Joint trials",
 "TIMING": "Can timing separate the targets?",
 "NETWORK": "Do the calibrated commands still work in a connected culture?",
 "ORDER": "Which cells can we control by changing pulse order?",
 "STEERING": "Can a 10 µm grid select 1,000 neurons simultaneously?",
 "CULTURE": "Conventional electrodes in a large culture",
 "VALIDATION": "Neuron validation",
 "ARCHITECTURE": "Where should 256 contacts go?",
 "SCALING": "How many neurons can the same 32 pads control?",
 "IDEAL_ACCESS": "What if every neuron had an electrode?",
 "CONNECTED_STEERING": "Can 10,000 connected model neurons follow 40 different commands?",
 "ADDRESSABILITY": "Can eight neurons be controlled independently in 3D?",
 "VOLUME": "What changes when an electrode enters a 3D culture?",
 "EXCITABILITY": "Can the network cable reproduce human firing?",
 "SENSITIVITY": "How much of the fifth-group failure depends on the synapse model?",
 "FIELDS": "Electrode layouts and fields without implants"
};
const reports=[...new Set(Object.keys(tools).map(reportFor))];
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function article(src){
 // The repository notes use a small subset of Markdown. Escape source text, then
 // support headings, code, lists, tables and validated project / HTTPS links.
 const inline=s=>esc(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g,(_,name,url)=>{
  if(!/^https:\/\//.test(url))url=base+url.replace(/^\.\//,'');
  return '<a target="_blank" rel="noopener" href="'+url+'">'+name+'</a>';
 }).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/`([^`]+)`/g,'<code>$1</code>');
 const a=src.split('\n'),out=[];
 for(let i=0;i<a.length;i++){
  let line=a[i],h=line.match(/^(#{1,6}) (.*)/);
  if(!line.trim())continue;
  if(line.startsWith('```')){
   const code=[];while(++i<a.length&&!a[i].startsWith('```'))code.push(a[i]);
   out.push('<pre><code>'+esc(code.join('\n'))+'</code></pre>');
  }else if(h){
   let n=Math.min(5,h[1].length+1);out.push('<h'+n+'>'+inline(h[2])+'</h'+n+'>');
  }else if(line.startsWith('|')){
   const rows=[line];while(a[i+1]?.startsWith('|'))rows.push(a[++i]);
   out.push('<div class="scroll"><table>');
   rows.forEach((row,j)=>{
    if(/^\|[\s|:-]+$/.test(row))return;
    const tag=j===0?'th':'td';
    out.push('<tr>'+row.trim().replace(/^\||\|$/g,'').split('|').map(s=>'<'+tag+'>'+inline(s.trim())+'</'+tag+'>').join('')+'</tr>');
   });out.push('</table></div>');
  }else if(line.startsWith('- '))out.push('<p>• '+inline(line.slice(2))+'</p>');
  else out.push('<p>'+inline(line)+'</p>');
 }
 return out.join('');
}
export function library(pause,jump,current){
 const modal=$('overlay'),root=$('content');
 let token=0;
 function show(name,lab=false){
  token++;pause();$('dialogTitle').textContent=name;modal.classList.toggle('lab',lab);
  root.replaceChildren();if(!modal.open)modal.showModal();
  modal.scrollTop=0;$('exit').focus({preventScroll:true});
 }
 function close(){token++;modal.close();root.replaceChildren()}
 $('exit').onclick=close;
 modal.addEventListener('close',()=>{if(!modal.open){root.replaceChildren();token++}});
 function map(){
  show('Research map');
  root.innerHTML='<p class="lead">Can we choose which individual neurons fire? Follow a branch below. Each chapter pairs a result with a question the evidence leaves open.</p><div class="tree"></div>';
  for(const [j,name] of groups.entries()){
   const col=document.createElement('div');col.innerHTML='<h3>'+name+'</h3>';
   for(const [i,item] of chapters.entries())if(item.group===j){
    const div=document.createElement('div');div.className='node';
    div.innerHTML='<button class="'+(current()===i?'active':'')+'"><span class="tag">'+String(i+1).padStart(2,'0')+' &nbsp; '+item.kind+'</span><b>'+item.label+'</b><small>'+item.ask+'</small></button>';
    div.firstChild.onclick=()=>{close();jump(i)};col.append(div);
   }
   root.querySelector('.tree').append(col)
  }
 }
 function list(){
  show('Evidence & simulations');
  root.innerHTML='<p class="lead">Explore '+reports.length+' research notes and '+Object.keys(tools).length+' instruments, replays and related labs. The notes include assumptions, limitations, supporting sources and ways to reproduce the work.</p><input class="filter" type="search" placeholder="Find a study, question or instrument" aria-label="Search the evidence"><h3 class="listTitle">Investigations</h3><div class="index"></div><h3 class="listTitle">All instruments and replays</h3><div class="index"></div><p id="empty" hidden>No matches. Try “axon”, “pulse” or “array”.</p>';
  const [docs,labs]=root.querySelectorAll('.index');
  function add(k,panel,isDoc){
   const match=chapters.filter(c=>c.tools.includes(k)),c=match[0];
   const b=document.createElement('button');b.innerHTML='<span class="tag">'+(isDoc?'Read study':'Open lab')+' ↗</span><b>'+tools[k][0]+'</b><small>'+(isDoc?titles[k]:c?.label||'Related simulation')+'</small>';
   b.dataset.search=(b.innerText+' '+k+' '+match.map(d=>[d.ask,d.label,d.body].join(' ')).join(' ')).toLowerCase();
   b.onclick=()=>study(k,isDoc,Object.keys(tools));panel.append(b);
  }
  for(const k of reports)add(k,docs,true);
  for(const k in tools)add(k,labs,false);
  const filter=root.querySelector('.filter');
  filter.oninput=()=>{
   let found=0;
   for(const b of root.querySelectorAll('.index button')){b.hidden=!b.dataset.search.includes(filter.value.toLowerCase().trim());if(!b.hidden)found++}
   for(const box of [docs,labs])box.previousElementSibling.hidden=!box.querySelector('button:not([hidden])');
   $('empty').hidden=found>0;
  };
 }
 async function study(key,notes=false,choices=[key]){
  const report=reportFor(key),url=tools[key][1],fn='PALACE_'+report+'.md';
  show(notes?'Study notes':'Simulation bench',!notes);
  const here=token;
  const tabs=document.createElement('div');tabs.className='tabs';
  tabs.innerHTML='<select aria-label="Choose investigation">'+choices.map(k=>'<option value="'+k+'" '+(k===key?'selected':'')+'>'+tools[k][0]+'</option>').join('')+'</select><button aria-pressed="'+!notes+'">Run lab</button><button aria-pressed="'+notes+'">Read study</button><button>Index</button><a target="_blank" rel="noopener" href="'+(notes?base+fn:url)+'">'+(notes?'Source':'New tab')+' ↗</a>';
  tabs.querySelector('select').onchange=e=>study(e.target.value,notes,choices);
  const [run,read,index]=tabs.querySelectorAll('button');
  run.onclick=()=>study(key,false,choices);read.onclick=()=>study(key,true,choices);index.onclick=list;
  root.append(tabs);
  if(!notes){
   const frame=document.createElement('iframe');frame.src=url;frame.title=tools[key][0];frame.allowFullscreen=true;root.append(frame);return;
  }
  const body=document.createElement('div');body.className='read';body.textContent='Opening the study…';root.append(body);
  try{
   const r=await fetch('./notes/'+fn);if(!r.ok)throw Error();
   const md=await r.text();if(!md.startsWith('# '))throw Error();
   if(here===token)body.innerHTML=article(md);
  }catch{if(here===token)body.innerHTML='Could not load this note. <a href="'+base+fn+'">Open the original study</a>.'}
 }
 $('map').onclick=$('showMap').onclick=map;$('sources').onclick=list;
 return {map,list,study};
}
