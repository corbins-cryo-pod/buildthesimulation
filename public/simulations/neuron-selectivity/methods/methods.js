import {score} from './score.js';
const el=id=>document.getElementById(id);
const methods=[
 {
  name:'Optogenetics', selector:'Light pattern', title:'Can a spot of light select one cell body?',
  paper:'Shemesh et al. · 2017', doi:'10.1038/s41593-017-0018-8',
  evidence:'In mouse brain slices, two-photon holography and a light-sensitive protein concentrated at the cell body enabled precise single-cell stimulation. Illuminating several neighbors together sometimes triggered an unintended spike.',
  test:'Hold the light targets fixed. Compare each cell alone with both together and monitor a third, untargeted cell. Check spike timing with an independent recording.',
  failure:'Does the third cell fire only when both spots are on?',
  links:[['Compare direct light and a relay','./relay/'],['Open the Optogenetics Laboratory','/simulations/optogenetics/']],
  single:'Aim the patterned light at cell X. The neighboring cell also carries the light-sensitive protein. Check whether scattered light or the network recruits it.',
  both:'Use both spots together. Two individually selective spots may still drive an extra cell when combined.'
 },
 {
  name:'Nanoparticles', selector:'Particle placement', title:'Can two cells share a field but respond separately?',
  paper:'Kim et al. · 2025', doi:'10.1038/s41565-024-01798-9',
  evidence:'Magnetoelectric nanodiscs convert a changing magnetic input into local electrical polarization. Researchers observed depolarization in neurons bearing the discs. The study leaves open how to choose between two cells carrying identical particles.',
  test:'Start with two cells carrying the same discs. Compare them with an unlabeled neighbor and a field-off control. Test whether either cell can be selected alone without moving or replacing the particles.',
  failure:'If switching the request leaves the physical input unchanged, what could tell the two cells apart?',
  single:'Request X only. Both cells carry identical discs in one shared field. Switch the request to the other cell and notice that the field stays the same. This design lacks a separate input for each cell.',
  both:'The shared field reaches both sets of discs. Even if both cells respond, the two single-cell commands still need separate tests.'
 },
 {
  name:'Nanowires', selector:'Contact position', title:'Does each contact keep access to the same neuron?',
  paper:'Robinson et al. · 2012', doi:'10.1038/nnano.2011.249',
  evidence:'Vertical nanowire arrays enabled intracellular stimulation and recording in cultured neurons. Separate electrical channels let the experimenter choose a pad. The cell coupled to each pad must be verified independently.',
  test:'Identify the same two cells across sessions. Track the response to each pad alone and both together. Retain failed contacts in the counts and report any change in cell identity.',
  failure:'Can the same pad still select A after the interface has drifted?',
  single:'Activate only the pad beneath X. Check which cell responds and whether a nearby process also touches the pad.',
  both:'Drive both pads. Compare firing with each pad alone to detect interactions or lost contact.'
 },
 {
  name:'Biohybrid', selector:'Living connection', title:'Can a light-controlled relay deliver a spike to one host cell?',
  paper:'Adewole et al. · 2021', doi:'10.1126/sciadv.aay5347',
  evidence:'In culture, illuminating one group of neurons produced time-locked calcium signals in a second group connected by engineered axons. This showed transmission between groups. Single-cell specificity remains open.',
  test:'Compare direct optical targeting with optical stimulation of two proposed living relays. Record the relay and host responses separately. Repeat the four commands over time to detect changes in connectivity.',
  failure:'If the correct relay fires, does its output reach the wrong host cell as well?',
  links:[['Test optical relay selectivity','./relay/?hit=100&spill=0&transfer=100&cross=20&side=0&background=0'],['Explore the living bridge','/simulations/biohybrid-interface/'],['Explore axon selectivity','/simulations/biohybrid-axon-interface/']],
  single:'Illuminate relay X. The dashed branch represents a possible connection to the other host neuron. An accurately selected relay can still activate both host cells.',
  both:'Illuminate both relays. Check whether each host neuron receives its intended signal and whether the same connections persist over time.'
 }
];
const commands=[['00','Silence'],['10','A only'],['01','B only'],['11','Both']];
let selected=0,request='10';
const gold='#ffd180',idle='#709a92',sea='#b3d7c9';
const positions=[136,364];
function text(x,y,word,size=16,color=sea){
 return `<text x="${x}" y="${y}" fill="${color}" text-anchor="middle" font-family="monospace" font-size="${size}">${word}</text>`;
}
function neuron(x,id){
 return `<g transform="translate(${x} 150)" stroke="${sea}" fill="none" stroke-width="2.5" stroke-linecap="round">
 <path d="M-27 -13Q-51 -15 -64 -39L-91 -46M-64 -39L-58 -60M-53 -24L-78 -17M-30 9L-66 14L-84 5M-66 14L-80 31
 M24 -22L49 -47L46 -63M49 -47L69 -51M31 6Q52 21 67 15T95 17M67 15L83 0M23 22L52 42L68 38M52 42L52 52"/>
 <path d="M-32 0C-35 -27 -13 -36 5 -33S36 -18 33 2S19 34 -4 33S-34 20 -32 0Z" fill="#20544c"/>
 <circle r="20" stroke-width="1" stroke="#618e82"/></g>${text(x,157,id,22,'#fff')}`;
}
function actuator(x,i,kind,active){
 const color=active?gold:idle;
 const input=text(x,25,['FOCUS','', 'PAD','RELAY'][kind]+' '+('AB'[i]),16,color);
 const beam=y=>`<path d="M${x-39} 37H${x+39}L${x} ${y}Z" stroke="${color}" fill="${color}" fill-opacity="${active ? .21 : 0}"/>`;
 switch(kind){
  case 0:return input+beam(122)+`<circle cx="${x}" cy="122" r="11" stroke="${color}" stroke-width="2" fill="${color}" fill-opacity="${active ? .65 : 0}"/>`;
  case 1:return Array.from({length:9},(_,k)=>{
    const a=2*Math.PI*k/9;
    return `<ellipse cx="${x+40*Math.cos(a)}" cy="${150+40*Math.sin(a)}" rx="6" ry="3.5" fill="${color}" stroke="#183c39"/>`;
  }).join('');
  case 2:return `<g stroke="${color}" stroke-width="4"><path d="M${x-45} 213h90M${x-15} 213v-37M${x} 213v-38M${x+15} 213v-37"/></g>`+text(x,240,'PAD '+'AB'[i],16,color);
  case 3:return input+beam(62)+`<g stroke="${color}" stroke-width="2.5" fill="none">
   <circle cx="${x}" cy="66" r="12" fill="#173c39"/><path d="M${x-25} 52l14 10M${x+25} 52l-14 10M${x} 78v26m-8 6l8 -6 8 6"/>
   <path d="M${x} 87 Q250 ${i?148:34} ${positions[1-i]+(i?22:-22)} 113" stroke-dasharray="4 6" opacity=".8"/></g>`;
 }
}
function renderPath(){
 const shared=selected===1,any=request!=='00',color=any?gold:idle;
 const field=shared?text(250,24,'SHARED MAGNETIC FIELD',16,color)+[0,1,2].map(n=>
  `<path d="M54 ${49+n*12}h392l-10 -5m10 5l-10 5" stroke="${color}" stroke-width="2" fill="none"/>`).join(''):'';
 const m=methods[selected];
 const note=!any?'Leave the input off. Measure spontaneous spikes in both cells and their neighbors over the same observation window.':
  request==='11'?m.both:m.single.replace('X',request==='10'?'A':'B');
 el('diagram').innerHTML=field+positions.map((x,i)=>neuron(x,'AB'[i])).join('')+
  positions.map((x,i)=>actuator(x,i,selected,shared?any:request[i]==='1')).join('')+
  (selected===2?'':text(250,239,['TWO-PHOTON TARGETING','MAGNETOELECTRIC NANODISCS','','PROPOSED RELAYS TO HOST CELLS'][selected],15));
 el('diagram').setAttribute('aria-label',m.name+'. '+note);
 el('pathNote').textContent=note;
 Array.from(el('requests').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(commands[i][0]===request)));
}
function select(i){
 selected=i;
 const m=methods[i];
 Array.from(el('choices').children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
 el('detail').innerHTML=`<p class="label">Published observation</p><h3>${m.title}</h3>
 <p>${m.evidence}</p><p class="source"><a href="https://doi.org/${m.doi}">${m.paper} ↗</a></p>
 <p class="label">Proposed comparison</p><p>${m.test}</p>
 <p class="flag"><b>Key question</b>${m.failure}</p>
 <div class="tools">${(m.links||[]).map(([label,url])=>'<a href="'+url+'">'+label+' →</a>').join('')}</div>`;
 renderPath();
}
methods.forEach((m,i)=>{
 const b=document.createElement('button');
 b.innerHTML='<small>0'+(i+1)+' / '+m.selector+'</small>'+m.name;
 b.onclick=()=>select(i);
 el('choices').append(b);
});
commands.forEach(([bits,name])=>{
 const b=document.createElement('button');
 b.textContent=name;
 b.onclick=()=>{request=bits;renderPath()};
 el('requests').append(b);
});
select(0);
const example=['command,A,B,extra','00,0,0,0','10,1,0,0','01,0,1,0','11,1,1,0','00,0,0,0','10,1,1,0','01,0,1,1','11,0,0,0'].join('\n');
function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
function clearResults(){el('scores').replaceChildren();el('readout').textContent='';el('export').disabled=true;el('status').textContent='Analyze to refresh results'}
function analyze(){
 clearResults();
 try{
 const csv=el('raw').value.trim(),rows=score(csv);
 el('status').textContent=csv===example?'Illustrative data · 8 invented trials':'Entered data · local calculation';
 el('scores').innerHTML=rows.map(r=>'<tr>'+r.map((v,i)=>'<td>'+(i<2?v:v===null?'—':(100*v).toFixed(1)+(i===6?' pp':'%'))+'</td>').join('')+'</tr>').join('');
 el('readout').textContent=rows.some(r=>!r[1])?'Missing command. Include all four requests before comparing.':'Lowest exact rate: '+(100*Math.min(...rows.map(r=>r[5]))).toFixed(1)+'%. Check individual rows for misses and cross-talk.';
 el('export').disabled=false;el('export').onclick=()=>save(new Blob([['command,n,pA,pB,pExtra,pExact,jointExcess',...rows.map(r=>r.join(','))].join('\n')],{type:'text/csv'}),csv===example?'illustrative-summary.csv':'trial-summary.csv');
 }catch(e){el('status').textContent=e.message}
}
el('raw').oninput=clearResults;el('calc').onclick=analyze;el('reset').onclick=()=>{el('raw').value=example;analyze()};el('reset').click();
const kind=name=>/html$/.test(name)?'Studies':/pdf$/.test(name)?'Reports':/\.(mp4|gif|png)$/.test(name)?'Media':'Data';
async function assemble(file,button){
 button.disabled=true;
 try{
 const parts=[];
 for(const path of file.paths){
 button.textContent='Loading '+file.name+' · '+(parts.length+1)+' / '+file.paths.length;
 const r=await fetch(path);
 if(!r.ok)throw Error('Unavailable part');
 parts.push(await r.arrayBuffer());
 }
 const blob=new Blob(parts,{type:file.name.endsWith('.mp4')?'video/mp4':'application/zip'});
 if(blob.size!==file.size)throw Error('Size mismatch');
 const hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
 if(Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')!==file.sha256)throw Error('Integrity check failed');
 save(blob,file.name);button.textContent='Verified · save again · '+file.name;
 }catch(e){button.textContent='Retry '+file.name+' · '+e.message}finally{button.disabled=false}
}
function show(files){
 const query=el('q').value.trim().toLowerCase(),category=el('type').value;
 const found=files.filter(f=>(category==='All files'||kind(f.name)===category)&&f.name.toLowerCase().includes(query));
 el('count').textContent=found.length+' of '+files.length+' files. Large downloads are assembled and verified in this browser.';
 el('list').replaceChildren();
 for(const f of found){
 const row=document.createElement('div'),size=document.createElement('small'),multi=f.paths.length>1,a=document.createElement(multi?'button':'a');
 row.className='item';a.textContent=(multi?'↓ ':'')+f.name;
 if(multi)a.onclick=()=>assemble(f,a);else{a.href=f.paths[0];if(a.href.endsWith(".html.txt")||/\.(csv|zip|drawio)$/.test(f.name))a.download=f.name}
 size.textContent=f.size<1e6?Math.ceil(f.size/1000)+' KB':(f.size/1e6).toFixed(1)+' MB';
 row.append(a,size);el('list').append(row)
 }
}
fetch('./manifest.json').then(r=>r.json()).then(files=>{el('q').oninput=el('type').onchange=()=>show(files);show(files)}).catch(()=>el('count').textContent='The index could not load. Refresh or open the manifest above.');
