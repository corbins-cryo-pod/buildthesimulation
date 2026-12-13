import {population} from './model.js';
import {spacedPopulation} from './spacing.js';
import {mountMap} from './map.js';

const $=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('en-US');
const list=['distant','local','steered'];
const names=['Distant return','Local returns','Joint steering'];
const pools={original:'All cells',spaced:'Spaced somas · all cells',selected:'Previously isolated',reference:'Original comparison'};
const labels=['Quiet','Unintended hit','Missed target','Target hit','Other warning'];
const abc='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const decode=txt=>{
  const a=[];let v=-1,place=1;
  for(const c of txt){
    const n=abc.indexOf(c);
    if(n<0)throw Error('Malformed index');
    v+=place*(n&31);
    if(n<32){a.push(++v);place=1;}else place*=32;
  }
  if(place!==1)throw Error('Incomplete index');
  return a;
};
const range=values=>{
  const lo=Math.min(...values),hi=Math.max(...values);
  return lo===hi?fmt(lo):fmt(lo)+'–'+fmt(hi);
};
const table=(columns,rows,here=-1)=>'<table><thead><tr>'+columns.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map((r,i)=>'<tr'+(i===here?' class="here"':'')+'>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const metric=(label,v)=>'<div><b>'+fmt(v)+'</b>'+label+'</div>';
function outcomes(run,mode){
  const rr=run.tests[mode],s=new Uint8Array(10000);
  for(const [txt,code] of [[run.targets,3],[rr.misses,2],[rr.extras,1],[rr.warnings,4]])for(const i of decode(txt))s[i]=code;
  return s;
}
function start([data,electrodes]){
  const original=population(),packed=spacedPopulation();
  let run,mode='steered',status,focus=-1,cells;
  const physical={};
  for(const name of list){
    const [positions,weights]=electrodes[name],arr=new Float32Array(385*210);
    decode(positions).forEach((k,i)=>arr[k]=(abc.indexOf(weights[i*2])*64+abc.indexOf(weights[i*2+1])-2048)/1000);
    physical[name]=arr;
  }
  function describe(i){
    focus=i;
    if(i<0){$('detail').textContent='Select a cell to zoom in, then switch methods to compare the same location.';return;}
    const c=cells[i];
    $('detail').textContent='Cell '+fmt(i+1)+' · '+labels[status[i]]+' · AIS ('+c.x.toFixed(1)+', '+c.y.toFixed(1)+') µm · Height '+c.z.toFixed(1)+' µm';
  }
  const map=mountMap($('map'),describe);
  function change(){
    run=data.runs.find(r=>r.seed===Number($('run').value));
    const result=run.tests[mode],nom=result.scores.nominal;
    cells=run.cohort==='spaced'?packed:original;
    status=outcomes(run,mode);
    document.querySelectorAll('[data-method]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.method===mode)));
    $('stats').innerHTML=metric('Hits of 1,000',nom[0])+metric('Missed targets',1000-nom[0])+metric('Unintended hits',nom[1]);
    $('legend').innerHTML=labels.map((label,i)=>'<span>'+(status.includes(i)?label:'')+'</span>').join('');
    $('method').textContent=({
      distant:'Apply each previously calibrated command together against a distant return.',
      local:'Recalibrate each target with opposite currents on up to four contacts, '+data.radius+' µm away. Sum the commands.',
      steered:'Adjust the local currents together to recover misses and suppress unintended responses. The selected pattern used '+result.step+' rounds of adjustment.'
    })[mode];
    $('gain').innerHTML=table(['Method','Hits','Extra'],list.map((m,i)=>{
      const score=run.tests[m].scores.nominal;
      return [names[i],fmt(score[0]),fmt(score[1])];
    }),list.indexOf(mode));
    $('sites').textContent=fmt(result.sites)+' contacts carry current. '+fmt(nom[2])+' off-target warnings include '+fmt(nom[1])+' full responses. '+fmt(nom[4])+' unrequested cells met the axon criterion.';
    $('drift').innerHTML=mode==='distant'?'<p>The distant reference used nominal drive only. Choose either local method to see the gain test.</p>':
      table(['Drive','Hits','Extra'],['low','nominal','high'].map((k,i)=>[['95%','100%','105%'][i],fmt(result.scores[k][0]),fmt(result.scores[k][1])]),1);
    $('placement').textContent=run.shift&&mode==='steered'?'A 1 µm shift along X with unchanged commands yielded '+fmt(run.shift[0])+' hits and '+fmt(run.shift[1])+' unintended hits.':'The gain test keeps the chosen contacts and relative weights fixed.';
    $('cue').textContent=run.seed===8131?'Zoom in to see contact weights rounded to 1 nA. Cream is cathodic in phase one and violet is anodic. Brighter contacts carry more current.':'The zoom view shows the array grid. Choose “All cells · Pattern 1” to see signed contact weights.';
    $('miss').disabled=!status.includes(2);$('extra').disabled=!status.includes(1);
    map({cells,status,cols:385,rows:210,w:5,h:9,pitch:10,ox:5,oy:5,
      selected:new Int32Array(10000).fill(-1),contrast:true,currents:run.seed===8131?physical[mode]:null});
    describe(focus);
  }
  $('run').innerHTML=Object.keys(pools).map(key=>'<optgroup label="'+pools[key]+'">'+
    data.runs.filter(r=>r.cohort===key).map((r,i)=>'<option value="'+r.seed+'">'+pools[key]+' · Pattern '+(i+1)+'</option>').join('')+'</optgroup>').join('');
  $('run').value='8131';
  $('run').onchange=()=>{map.reset();change();};
  document.querySelectorAll('[data-method]').forEach(b=>b.onclick=()=>{mode=b.dataset.method;change();});
  function next(code){
    for(let j=1;j<=status.length;j++){
      const i=(focus+j)%status.length;
      if(status[i]===code){map.inspect(i);break;}
    }
  }
  $('miss').onclick=()=>next(2);$('extra').onclick=()=>next(1);$('reset').onclick=map.reset;
  for(const [id,number] of [['targetCase',5157],['rivalCase',6913]])$(id).onclick=()=>{
    $('run').value='8131';mode='steered';change();map.inspect(number-1);
    $('map').scrollIntoView({block:'center'});
  };
  $('export').onclick=()=>{
    const lines=['cohort,pattern_seed,cell_id,x_um,y_um,z_um,requested,distant_return,local_returns,joint_steering'];
    const states=list.map(m=>outcomes(run,m));
    cells.forEach((c,i)=>lines.push([run.cohort,run.seed,i+1,c.x,c.y,c.z,Number([2,3].includes(status[i])),...states.map(a=>labels[a[i]])].join(',')));
    const url=URL.createObjectURL(new Blob([lines.join('\n')+'\n'],{type:'text/csv'}));
    const a=document.createElement('a');a.href=url;a.download='pattern-'+run.seed+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const summary=[];
  for(const group of ['selected','original','spaced']){
    const subset=data.runs.filter(r=>r.cohort===group);
    const scores=(m,j)=>range(subset.map(r=>r.tests[m].scores.nominal[j]));
    summary.push([pools[group],scores('distant',1),scores('local',1),scores('steered',1),scores('steered',0)]);
  }
  $('ranges').innerHTML=table(['Target pool','Distant extras','Local extras','Steered extras','Steered hits'],summary);
  const fresh=data.runs.filter(r=>r.cohort!=='reference');
  const pass=fresh.filter(r=>{const a=r.tests.steered.scores.nominal;return a[0]===1000&&a[1]<10;});
  const exact=pass.filter(r=>r.tests.steered.scores.nominal[2]===0);
  $('outcome').textContent='Across 12 new patterns, '+pass.length+' reached all 1,000 targets with fewer than ten unintended full responses. '+exact.length+' reached every target without any off-target warning. The four earlier comparison patterns are excluded from these counts.';
  $('radii').innerHTML=table(['Return distance','Pattern 1 hits / extras','Pattern 2 hits / extras','Misses + warnings'],[20,40,60].map(r=>{
    const a=data.development.filter(v=>v[1]===r);
    return [r+' µm',...a.map(v=>fmt(v[2])+' / '+fmt(v[3])),a.reduce((s,v)=>s+1000-v[2]+v[4],0)];
  }),[20,40,60].indexOf(data.radius));
  change();
}
async function load(name){
  if($(name))return JSON.parse($(name).textContent);
  const response=await fetch('/models/cortex/validation/culture/'+name+'.json');
  if(!response.ok)throw Error('Data not available');
  return response.json();
}
Promise.all(['steering','steering-sites'].map(load)).then(start).catch(error=>{
  console.error(error);$('stats').textContent='Unable to read the recorded steering tests. Reload to retry.';
});
