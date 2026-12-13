import {population} from './model.js';
import {spacedPopulation} from './spacing.js';
import {mountMap} from './map.js';

const $=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('en-US');
const alphabet='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const code=c=>alphabet.indexOf(c);
const statuses=['No hit','Shared','Single level only','Three levels'];
const simultaneous=['Quiet','Off-target warning','Target missed criterion','Target passed'];
const n=10000;
const grid={pitch:10,w:5,h:9,cols:385,rows:210,ox:5,oy:5};
const spread=arr=>Math.min(...arr)===Math.max(...arr)?fmt(arr[0]):fmt(Math.min(...arr))+'–'+fmt(Math.max(...arr));

function decode(cells,s){
  if(s.length!==3*n)throw Error('Incomplete culture');
  const status=[],first=[],selected=[],drives=[];
  cells.forEach((c,i)=>{
    const a=code(s[i*3]),b=code(s[i*3+1]),step=code(s[i*3+2]);
    status.push(a%4);first.push((a>>2)%4);
    selected.push((Math.floor(c.y/10)+Math.floor(b/7)-3)*385+Math.floor(c.x/10)+b%7-3);
    drives.push(.025*step/(a%4===3?.9:1));
  });
  return {cells,status,first,selected,drives};
}
function unpack(txt){
  return Array.from({length:n},(_,i)=>{
    const b=code(txt[Math.floor(i/3)]);
    return i===n-1?b&3:(b>>(4-2*(i%3)))&3;
  });
}
function waveform(data){
  const key=$('load').value, series=data.waves[key];
  const X=t=>40+286*t/3,Y=v=>14+(90-v)*146/190;
  let svg='<svg viewBox="0 0 345 195" role="img" aria-label="Membrane voltage at the soma and axon tip over three milliseconds">';
  svg+='<rect x="40" y="14" width="'+(X(.5)-40)+'" height="146" fill="#eee4d3"/>';
  for(const j of [-75,-25,0,50]){
    svg+='<path d="M40 '+Y(j)+'h286" stroke="'+(j?'#d2d8ce':'#798680')+'"/><text x="34" y="'+(Y(j)+4)+'" font-size="10" text-anchor="end">'+j+'</text>';
  }
  for(let j=0;j<=3;j++)svg+='<text x="'+X(j)+'" y="178" text-anchor="middle" font-size="11">'+j+(j===3?' ms':'')+'</text>';
  for(let i=0;i<2;i++){
    const path=series.map((p,j)=>(j?'L':'M')+X(.01+j*.02).toFixed(1)+' '+Y(p[i]).toFixed(1)).join('');
    svg+='<path d="'+path+'" stroke="'+(i?'#a54d25':'#135c52')+'" fill="none" stroke-width="2"/>';
  }
  $('trace').innerHTML=svg+'<text x="12" y="18" font-size="10">mV</text></svg>';
  const max=i=>Math.max(...series.slice(25).map(p=>p[i])).toFixed(1);
  $('shape').textContent='Cell 2,232 · Sampled peaks after the pulse were '+max(0)+' mV at the soma and '+max(1)+' mV at the tip. '+(max(0)<0?'Only the tip crossed 0 mV after the pulse.':'Both crossed 0 mV after the pulse.');
}
function start(data){
  if(data.version!==1)throw Error('Version mismatch');
  const primary=decode(population(),data.primary),spaced=decode(spacedPopulation(),data.spaced);
  let mode='primary',view,labels;
  const map=mountMap($('map'),describe);
  function describe(i){
    let s='Select a dot to inspect the cell. Select again to zoom out.';
    if(i>=0){
      const c=view.cells[i],site=view.selected[i];
      s='Cell '+fmt(i+1)+' · '+labels[view.status[i]]+' · AIS ('+c.x.toFixed(1)+', '+c.y.toFixed(1)+') µm · Height '+c.z.toFixed(1)+' µm';
      if(site>=0)s+=' · Site '+fmt(site+1)+' · '+view.drives[i].toFixed(3)+' µA modeled';
    }
    $('detail').textContent=s;
  }
  const metric=(label,value)=>'<div><b>'+fmt(value)+'</b>'+label+'</div>';
  function update(){
    const joint=mode==='joint',first=mode==='first',packed=mode==='spaced';
    const pattern=data.patterns.find(p=>p.n===Number($('pattern').value));
    const base=packed?spaced:primary;
    const status=joint?unpack(pattern.mask):first?base.first:base.status;
    let selected=base.selected;
    if(first)selected=selected.map(()=>-1);
    if(joint)selected=selected.map((k,i)=>status[i]>=2?k:-1);
    view={...grid,...base,status,selected};
    labels=joint?simultaneous:statuses;
    const cnt=[0,0,0,0];for(const v of status)cnt[v]++;
    $('choose').hidden=!joint;
    $('meta').textContent=joint?'Draw 01 · all cells scored':packed?'16 µm somas · no soma overlap':'Original sheet · 30 µm equivalent somas';
    $('stats').innerHTML=joint?metric('Requested',pattern.n)+metric('Target hits',cnt[3])+metric('Other full hits',pattern.runs[0][1])
      :metric('Reached',n-cnt[0])+metric('Isolated once',cnt[2]+cnt[3])+metric('All three levels',cnt[3]);
    $('legend').innerHTML=labels.map((label,i)=>'<span>'+(cnt[i]?label+' · '+fmt(cnt[i]):'')+'</span>').join('');
    $('reading').textContent=joint?'Orange includes any off-target warning. A full hit requires both soma and axon criteria. Counting the axon signal alone, '+fmt(pattern.distal[0])+' requested and '+fmt(pattern.distal[1])+' unrequested cells responded in this draw.':
      first?'The first contact was ranked by position along the AIS. Its amplitude was tuned. Switch to calibrated contacts to see what additional contact choices recovered.':
      'Each dot is one neuron. '+fmt(cnt[2])+' had a selective command at one level only. '+fmt(cnt[1])+' shared activation with a neighbor on every qualifying contact tested.';
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    map.reset();map(view);describe(-1);
  }
  $('pattern').innerHTML=data.patterns.map(p=>'<option value="'+p.n+'">'+fmt(p.n)+' targets</option>').join('');
  $('load').innerHTML=Object.keys(data.waves).map(k=>'<option value="'+k+'">'+fmt(+k)+' command'+(k==='1'?'':'s')+'</option>').join('');
  $('pattern').value='1000';
  $('load').onchange=()=>waveform(data);
  $('pattern').onchange=()=>{
    if(data.waves[$('pattern').value]){$('load').value=$('pattern').value;waveform(data);}
    update();
  };
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
    mode=b.dataset.mode;
    if(mode==='joint')$('pattern').onchange();
    else{$('load').value='1';waveform(data);update();}
  });
  $('table').innerHTML='<table><thead><tr><th>Requested</th><th>Patterns</th><th>Target hits</th><th>Other full hits</th><th>Other warnings incl. hits</th></tr></thead><tbody>'+
    data.patterns.map(p=>'<tr><td>'+fmt(p.n)+'</td><td>'+p.runs.length+'</td>'+[0,1,2].map(i=>'<td>'+spread(p.runs.map(r=>r[i]))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  $('download').onclick=()=>{
    const key=mode==='joint'?'joint-'+$('pattern').value:mode;
    const lines=['mode,cell,ais_x_um,ais_y_um,z_um,result,site_one_based,modeled_current_uA'];
    view.cells.forEach((c,i)=>{
      const site=view.selected[i];
      lines.push([key,i+1,c.x,c.y,c.z,labels[view.status[i]],site<0?'':site+1,site<0?'':view.drives[i]].join(','));
    });
    const url=URL.createObjectURL(new Blob([lines.join('\n')+'\n'],{type:'text/csv'}));
    const a=document.createElement('a');a.href=url;a.download='active-'+key+'.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  waveform(data);update();
}
async function load(){
  const inline=$('recorded');
  if(inline)return JSON.parse(inline.textContent);
  const r=await fetch('/models/cortex/validation/culture/active.json');
  if(!r.ok)throw Error('Unavailable dataset');
  return r.json();
}
load().then(start).catch(()=>{$('meta').textContent='Unable to load the recorded study. Reload this page to retry.';});
