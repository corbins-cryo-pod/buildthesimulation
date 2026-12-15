import {score} from './score.js';
const el=id=>document.getElementById(id);
const methods=[
['Mapped electrical','Radivojevic et al. · 2016','https://pubmed.ncbi.nlm.nih.gov/27510732/','Cultured neurons can have highly excitable axonal sites. A contact near the soma may miss the most selective site.','Compare soma-nearest and mapped axonal contacts. Hold out neighboring cells when choosing the contact.','Does the apparent advantage vanish when distant axons and delayed responses count?','<path d="M40 153H475 M190 152v-18h48v18" stroke-width="6"/><path d="M184 127q30-49 61 0M165 124q50-80 100 0"/>'],
['Two-photon optical','Packer et al. · 2015','https://www.nature.com/articles/nmeth.3217','Two-photon optogenetics and simultaneous calcium imaging enabled cellular targeting in mouse cortex. This requires photosensitive cells and optical access.','Compare predicted optical footprints with measured responses. Verify spike timing electrically on a subset and include light-only controls.','Does B respond without direct illumination? Separate optical spillover from network recruitment.','<path d="M78 10L145 99L210 10Z" fill="#e3ca70" fill-opacity=".25"/><circle cx="145" cy="99" r="9" fill="#f7d48c"/>'],
['Membrane-bound gold','Carvalho-de-Souza et al. · 2015','https://doi.org/10.1016/j.neuron.2015.02.033','Gold nanoparticles attached to neurons enabled light-evoked excitation. Localization to a membrane is a different constraint from focusing light.','Compare equally illuminated labeled and unlabeled cells. Track local temperature and membrane integrity independently of spiking.','If neighboring unlabeled cells respond just as often, localization has failed the selectivity test.','<path d="M85 9L126 73M177 9L151 67"/><g fill="#ffca64"><circle cx="122" cy="77" r="5"/><circle cx="139" cy="68" r="5"/><circle cx="156" cy="70" r="5"/></g>'],
['Vertical nanowires','Robinson et al. · 2012','https://www.nature.com/articles/nnano.2011.249','Vertical nanowire arrays demonstrated intracellular electrical interfaces in cultured neurons. Stable access across many cells remains a separate question.','Compare intracellularly coupled sites with neighboring extracellular sites. Recheck coupling and cell health over time.','Count every lost interface. Does the gain persist when failures remain in the denominator?','<path d="M50 159H470M134 159v-51M146 159v-54M158 159v-50" stroke-width="5"/>'],
['Focused ultrasound','Yoo et al. · 2022','https://www.nature.com/articles/s41467-022-28040-1','Experiments with cultured cortical neurons support a mechanosensitive contribution to ultrasound excitation. They do not establish single-cell addressing.','Treat this as an exploratory comparison. Map the acoustic footprint, temperature and mechanically induced recording artifacts against sham trials.','Does recruitment follow the entire focus even when targeting one cell? Count every responsive neighbor.','<path d="M43 5Q145 50 247 5M69 32Q145 66 221 32M97 59Q145 79 193 59M115 78Q145 96 175 78"/>'],
['Electrical + thermal','Proposed combination · photothermal precedent','https://doi.org/10.1016/j.neuron.2015.02.033','Hypothesis from hybrid electro-thermal current steering. A localized thermal change might shift electrical excitability enough to separate nearby cells. The sign and size of that shift are unknown.','Compare sham, electrical only, thermal only and paired conditions. Include a spatially displaced thermal control. Track temperature, recovery and response timing.','Reject a selectivity gain if the paired condition merely increases population firing, or if the effect persists with displaced heating.','<circle cx="145" cy="98" r="46" fill="#ed8b47" fill-opacity=".3"/><path d="M30 150H480M186 150v-18h51v18" stroke-width="6"/>']
];
function select(i){
 const [name,ref,url,evidence,test,limit,shape]=methods[i];
 Array.from(el('choices').children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
 document.querySelector('svg').innerHTML='<g fill="none" stroke="#a4cec1" stroke-width="3">'+[145,377].map((x,k)=>'<g transform="translate('+x+' 99)"><path d="M-27 0L-65 -19L-83 -10M-65 -19L-73 -46M-15 -24L-40 -52L-30 -72M28 1Q47 17 80 7L104 12M80 7L88 -9"/><circle r="30" fill="#173c39"/><text x="0" y="7" fill="#fff" stroke="none" text-anchor="middle" font-size="22">'+(k?'B':'A')+'</text></g>').join('')+'<g stroke="#ffcc7a">'+shape+'</g></g>';
 el('detail').innerHTML='<p class="label">'+(i===5?'Speculative mechanism':'Published observation')+'</p><h3>'+name+'</h3><p>'+evidence+' <a href="'+url+'">'+ref+' ↗</a></p><b>Proposed comparison</b><p>'+test+'</p><p class="flag">'+limit+'</p>';
}
methods.forEach(([name],i)=>{const b=document.createElement('button');b.textContent='0'+(i+1)+'   '+name;b.onclick=()=>select(i);el('choices').append(b)});select(0);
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
 if(multi)a.onclick=()=>assemble(f,a);else{a.href=f.paths[0];if(/\.(csv|zip|drawio)$/.test(f.name))a.download=f.name}
 size.textContent=f.size<1e6?Math.ceil(f.size/1000)+' KB':(f.size/1e6).toFixed(1)+' MB';
 row.append(a,size);el('list').append(row)
 }
}
fetch('./manifest.json').then(r=>r.json()).then(files=>{el('q').oninput=el('type').onchange=()=>show(files);show(files)}).catch(()=>el('count').textContent='The index could not load. Refresh or open the manifest above.');
