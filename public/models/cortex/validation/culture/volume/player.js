import {decode,signals,survey} from './geometry.js';
import {section,volume} from './draw.js';
const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('en-US'),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const names={plate:'Surface',narrow:'Narrow',broad:'Broad',quad:'Four shanks'};
const stages={clear:'No scar',sheath:'20 µm only',sparse:'20 µm + loss',thick:'50 µm + loss'};
const dims=[['width','Width',10,100,5],['thickness','Thickness',5,50,5],['depth','Depth',180,500,5],
            ['dx','X offset',-85,85,5],['dy','Y offset',-85,85,5],['shell','Scar',0,70,5]];
async function fieldData(read,key){
 if(!globalThis.DecompressionStream)throw Error('Browser needs DecompressionStream support for field slices.');
 const a=decode((await read(key)).data);
 const stream=new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate'));
 const grid=new Uint8Array(await new Response(stream).arrayBuffer());
 if(grid.length!==1000000)throw Error('Incorrect field volume');
 return grid;
}
export function layout(source,key,stage,edit=null){
 const base=source.models[key],u=base.states[stage];
 const g={bodies:base.bodies,width:base.width,thickness:base.thickness,depth:450,sites:base.sites,
          shell:u.shell_um,loss:['sparse','thick'].includes(stage)};
 if(edit){
  Object.assign(g,edit);
  g.bodies=base.bodies.map(([x,y])=>[x+edit.dx,y+edit.dy]);
  const per=Math.min(32/g.bodies.length,Math.floor((g.depth-50)/10));
  const first=Math.max(5,Math.min(key==='quad'?210:85,g.depth-50-10*(per-1)-5));
  g.sites=g.bodies.flatMap(([x,y])=>Array.from({length:per},(_,j)=>[x,y-g.thickness/2,first+10*j,0]));
 }
 return g;
}
export async function start(D,read){
 const cache=new Map(),xyz=decode(D.xyz,Float32Array),drop=decode(D.drop);
 const traces=Object.fromEntries(Object.entries(D.models).map(([k,v])=>[k,{ids:v.traces.ids,pos:decode(v.traces.coords,Uint16Array)}]));
 if(xyz.length!==30000||drop.length!==10000)throw Error('Invalid culture data');
 const view=$('volume').getContext('2d',{alpha:false}),cut=$('section').getContext('2d',{alpha:false});
 const m={xyz,drop,angle:-.52,pitch:.41,z:195,zoom:1,focus:-1,step:1500,showSlice:true,axons:true,preview:false,layer:'map'};
 let key='broad',stage='sheath',chosenStage='sheath',anim='',raf=0,t0=0,prev=0,version=0,edit=null;
 const rows=[];
 function draw(){volume(view,m);section(cut,m)}
 function clock(){
  $('at').textContent=(m.step/100).toFixed(2)+' ms';
  $('cutoff').value=String(m.step);
  if(m.record){
   const a=signals(m.record,m.step);
   $('response').textContent=fmt(a.full.length)+' full responses · '+fmt(a.partial.length)+' additional cells with a soma or tip crossing · '+fmt(m.record.links)+' effective connections.';
  }
 }
 function depth(z){
  m.z=clamp(Math.round(z),0,499);$('depth').value=String(m.z);$('depthValue').textContent=m.z+' µm';
  const field=m.layer==='field'&&m.field;
  $('sliceTag').textContent=field?'Vₑ · '+Math.floor(m.z/5)*5+'–'+(Math.floor(m.z/5)+1)*5+' µm':'XY  /  Z = '+m.z+' µm';
 }
 function inspect(){
  const i=m.focus;
  if(i<0)return;
  $('cell').value=String(i+1);
  const [x,y,z]=xyz.subarray(i*3,i*3+3);
  const d=m.survey.distance[i],p=m.survey.pads[i];
  const desc=['Available','Solid overlap','Assumed loss','Available in scar'][m.survey.flag[i]];
  const e=m.record?.events.find(a=>a[0]===i+1);
  let s=desc+' · ('+[x,y,z].map(a=>a.toFixed(1)).join(', ')+') µm · ';
  if(isFinite(d))s+=d.toFixed(1)+' µm to shaft · ';
  s+=p.toFixed(1)+' µm to pad';
  if(e){
   const full=e[1]>0&&e[2]>0&&e[3]>e[2],at=full?Math.max(e[1],e[3]):Math.min(...[e[1],...e.slice(3)].filter(t=>t>0));
   s+=' · '+(full?'Full':'Partial')+' at '+(at/100).toFixed(2)+' ms';
  }else if(m.record&&[0,3].includes(m.survey.flag[i]))s+=' · No soma or tip event';
  $('who').textContent=s;
 }
 async function loadField(){
  const id=++version;
  m.layer=$('layer').value;m.field=null;
  if(m.preview||m.layer!=='field'){$('progress').textContent='';depth(m.z);draw();return}
  const filename=key+'-'+m.g.shell;
  $('progress').textContent='Loading the 3D field…';
  try{
   if(!cache.has(filename))cache.set(filename,fieldData(read,filename));
   const f=await cache.get(filename);if(id!==version)return;
   m.field=f;$('progress').textContent='';
  }catch(e){
   if(id!==version)return;cache.delete(filename);
   $('layer').value='map';m.layer='map';$('progress').textContent='Field layer unavailable. The geometry view and recorded responses remain available.';
  }
  depth(m.z);draw();
 }
 function stop(){
  anim='';cancelAnimationFrame(raf);
  $('rotate').textContent='Orbit';$('sweep').textContent='Scan depth';$('play').textContent='Replay pulse';
 }
 function tick(now){
  if(!anim)return;
  if(now-prev<32){raf=requestAnimationFrame(tick);return}
  const dt=now-prev;prev=now;
  if(anim==='pulse'){
   m.step=clamp(Math.round((now-t0)/5),0,1500);clock();if(m.step===1500)stop();
  }else if(anim==='orbit')m.angle+=Math.min(100,dt)*.00039;
  else if(anim==='scan')depth(((now-t0)/20)%500);
  draw();if(anim)raf=requestAnimationFrame(tick);
 }
 function run(kind){
  const same=anim===kind;stop();if(same)return;
  t0=prev=performance.now();anim=kind;
  if(kind==='pulse'){$('play').textContent='Pause';if(m.step<1500)t0-=m.step*5}
  if(kind==='scan'){$('sweep').textContent='Stop scan';t0-=m.z*20}
  if(kind==='orbit')$('rotate').textContent='Stop orbit';
  raf=requestAnimationFrame(tick);
 }
 function metrics(){
  const {overlap,unavailable,cuff,near,available}=m.survey;
  $('metrics').replaceChildren();
  for(const [n,label,color] of [[overlap,'Soma overlaps','#ff8291'],[unavailable,'Assumed loss','#d4afff'],[available,'Available / 10,000','#edf1df'],[cuff,'Available in scar','#ffb777'],[near,'Within 50 µm of a pad','#6deacc']]){
   const d=document.createElement('div'),v=document.createElement('b'),s=document.createElement('span');
   v.style.color=color;v.textContent=fmt(n);s.textContent=label;d.append(v,s);$('metrics').append(d);
  }
  const model=D.models[key],r=m.record;
  let desc='';
  if(m.preview){
   desc='Preview · '+m.g.sites.length+' openings fit this layout. '+fmt(m.survey.rim)+' non-overlapping cell centers are within 50 µm of a shank. The scar thickness and unavailable-cell scenario are separate assumptions.';
  }else{
   if([r.soma_overlap,r.dropout,r.available,r.inside_shell,r.within_50_of_pad].some((v,i)=>v!==[overlap,unavailable,available,cuff,near][i]))throw Error('Geometry and archived replay disagree.');
   if(model.bodies.length){
    const [lo,hi]=model.shiftRange;
    desc='Across 25 lateral offsets (±40 µm), this layout overlaps '+lo+'–'+hi+' somas. At center, '+fmt(model.redirected)+' cells needed a different path around the support. ';
   }else desc='The contacts lie on top of the same 3D culture. No solid enters the tissue. ';
   if(r.coarse_full!=null)desc+='Grid check · '+r.full+' full responses at 2.5 µm and '+r.coarse_full+' at 5 µm. '+r.changed_full_ids+' cells changed classification.';
  }
  $('caption').textContent=desc;
 }
 function map(reset=false){
  m.preview=!!edit;m.field=null;m.g=layout(D,key,stage,edit);
  m.survey=survey(xyz,drop,m.g);m.traces=traces[key];m.record=m.preview?null:D.models[key].states[stage];
  m.axons=$('axons').checked&&!m.preview;
  $('custom').hidden=!m.preview;$('solved').hidden=m.preview;
  $('layer').disabled=m.preview;$('stage').disabled=key==='plate'||m.preview;
  $('edit').disabled=key==='plate';$('edit').textContent=m.preview?'Restore solved case':'Edit geometry';
  $('axons').disabled=m.preview;$('pad').disabled=m.preview;$('event').disabled=!m.record?.events.length;
  $('volumeTag').textContent=m.preview?'Geometry preview':'Drag to rotate';
  if(reset){
   m.step=1500;m.focus=-1;
   let nearest=1e6;
   for(let i=0;i<10000;i++)if([0,3].includes(m.survey.flag[i])&&m.survey.pads[i]<nearest){nearest=m.survey.pads[i];m.focus=i}
   depth(key==='plate'?0:key==='quad'?240:195);
  }
  rows.forEach(([row,a,b])=>row.classList.toggle('on',a===key&&b===stage&&!edit));
  for(const b of document.querySelectorAll('[data-layout]'))b.setAttribute('aria-pressed',String(b.dataset.layout===key));
  metrics();inspect();clock();draw();return loadField();
 }
 function select(k,s){
  stop();edit=null;key=k;stage=k==='plate'?'clear':s;
  if(key!=='plate')chosenStage=stage;
  $('stage').value=stage;
  return map(true);
 }
 for(const [k,v] of Object.entries(D.models))for(const [s,r] of Object.entries(v.states)){
  const tr=$('table').insertRow(),button=document.createElement('button');
  button.textContent=names[k]+' · '+stages[s];
  button.onclick=()=>{select(k,s);$('metrics').scrollIntoView({block:'start'})};
  tr.insertCell().append(button);
  for(const x of [r.soma_overlap,r.dropout,r.available,r.inside_shell,r.within_50_of_pad,r.full,r.soma_or_tip])tr.insertCell().textContent=fmt(x);
  rows.push([tr,k,s]);
 }
 for(const [id,label,lo,hi,step] of dims){
  const e=document.createElement('label');
  e.innerHTML=label+'<output id="'+id+'DimValue"></output><input aria-label="'+label+'" type="range" id="'+id+'Dim" min="'+lo+'" max="'+hi+'" step="'+step+'">';
  $('sliders').append(e);
  $(id+'Dim').oninput=()=>{
   edit[id]=Number($(id+'Dim').value);$(id+'DimValue').textContent=edit[id]+' µm';map();
  };
 }
 $('edit').onclick=()=>{
  stop();if(edit){select(key,stage);return}
  edit={};$('layer').value='map';
  for(const [id] of dims){
   edit[id]=m.g[id]||0;$(id+'Dim').value=String(edit[id]);$(id+'DimValue').textContent=edit[id]+' µm';
  }
  map();
 };
 for(const b of document.querySelectorAll('[data-layout]'))b.onclick=()=>select(b.dataset.layout,chosenStage);
 $('layer').onchange=loadField;$('stage').onchange=()=>select(key,$('stage').value);
 $('rotate').onclick=()=>run('orbit');$('sweep').onclick=()=>run('scan');$('play').onclick=()=>run('pulse');
 $('depth').oninput=()=>{stop();depth(Number($('depth').value));draw()};
 $('cutoff').oninput=()=>{stop();m.step=Number($('cutoff').value);clock();draw()};
 $('sliceOn').onchange=()=>{m.showSlice=$('sliceOn').checked;draw()};
 $('axons').onchange=()=>{m.axons=$('axons').checked;draw()};
 $('zoom').onclick=()=>{m.zoom=m.zoom===1?2.3:1;$('zoom').textContent=m.zoom===1?'Zoom in':'Zoom out';draw()};
 $('home').onclick=()=>{stop();m.angle=-.52;m.pitch=.41;m.zoom=1;$('zoom').textContent='Zoom in';draw()};
 $('pad').onclick=()=>{
  stop();const sequence=m.g.sites.filter(x=>x[3]).map(x=>x[2]);
  depth(sequence.find(v=>v>m.z)||sequence[0]);draw();
 };
 function follow(i){
  if(i<0||i>=10000||!Number.isInteger(i))return;
  stop();m.focus=i;depth(xyz[3*i+2]);inspect();draw();
 }
 $('cell').onchange=()=>{if($('cell').reportValidity())follow($('cell').valueAsNumber-1)};
 $('focus').onclick=()=>follow(m.focus);
 $('event').onclick=()=>{
  const ids=m.record.events.map(r=>r[0]-1);
  if(ids.length){m.step=1500;clock();follow(ids[(ids.indexOf(m.focus)+1)%ids.length])}
 };
 const v=$('volume');let last=null;
 v.onpointerdown=e=>{stop();last=e;v.setPointerCapture(e.pointerId)};
 v.onpointerup=v.onlostpointercapture=v.onpointercancel=()=>{last=null};
 v.onpointermove=e=>{
  if(!last||last.pointerId!==e.pointerId)return;
  m.angle+=(e.clientX-last.clientX)*.01;m.pitch=clamp(m.pitch-(e.clientY-last.clientY)*.008,.025,1.52);
  last=e;draw();
 };
 v.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;e.preventDefault();stop();
  m.angle+=e.key==='ArrowRight'?.12:e.key==='ArrowLeft'?-.12:0;
  m.pitch=clamp(m.pitch+(e.key==='ArrowUp'?.08:e.key==='ArrowDown'?-.08:0),.025,1.52);draw();
 };
 $('section').onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;e.preventDefault();stop();
  depth(m.z+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1));draw();
 };
 $('section').onclick=e=>{
  const b=e.target.getBoundingClientRect(),x=((e.clientX-b.left)/b.width*760-50)/1.32,y=((e.clientY-b.top)/b.height*760-50)/1.32;
  let best=18,id=-1;
  for(let i=0;i<10000;i++){
   if(Math.abs(xyz[3*i+2]-m.z)>8)continue;
   const d=Math.hypot(x-xyz[3*i],y-xyz[3*i+1]);if(d<best){id=i;best=d}
  }
  if(id>=0){m.focus=id;inspect();draw()}
 };
 $('download').onclick=()=>{
  const data=['cell_id,x_um,y_um,z_um,layout,width_um,thickness_um,depth_um,x_offset_um,y_offset_um,shell_um,loss_enabled,status,solid_distance_um,pad_distance_um,inside_sheath,soma_step,shaft_step,tip_step,side_a_step,side_b_step'];
  const s=m.survey,g=m.g;
  const e=new Map((m.record?.events||[]).map(r=>[r[0]-1,r.slice(1)]));
  for(let i=0;i<10000;i++)data.push([i+1,...Array.from(xyz.subarray(i*3,i*3+3),x=>x.toFixed(5)),key,g.width,g.thickness,g.bodies.length?g.depth:0,g.dx||0,g.dy||0,g.shell,Number(g.loss),['available','overlap','assumed_loss','available'][s.flag[i]],isFinite(s.distance[i])?s.distance[i].toFixed(5):'',s.pads[i].toFixed(5),Number(s.flag[i]===3),...(e.get(i)||Array(5).fill(m.preview||[1,2].includes(s.flag[i])?'':-1))].join(','));
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([data.join('\n')+'\n'],{type:'text/csv'}));
  link.download='implant-'+key+'-'+(m.preview?'preview':stage)+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 await Promise.all(['400 22px Mono','400 20px Lab','400 32px Title'].map(s=>document.fonts.load(s)));
 await select(key,stage);
 return {m,D,select,fieldData:async(k,h)=>fieldData(read,k+'-'+h),volume,section};
}
