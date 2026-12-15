import {template,evaluate} from './pilot.js';
const $=id=>document.getElementById(id);
const verdicts={within:'Within pilot limits',miss:'Outside pilot limits',uncertain:'Inconclusive'};
function download(name,data,type){
  const url=URL.createObjectURL(new Blob([data],{type}));
  const link=document.createElement('a');link.href=url;link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function show(result){
  const band=([a,b],pp=false)=>[(Math.floor(a*10000)/100).toFixed(2),(Math.ceil(b*10000)/100).toFixed(2)].join(' to ')+(pp?' pp':'%');
  const names={none:'Neither',A:'A',B:'B',AB:'Both'};
  $('outcome').textContent=verdicts[result.verdict];
  $('outcome').className=result.verdict;
  const put=(id,rows)=>{
    $(id).replaceChildren(...rows.map(row=>{
      const tr=document.createElement('tr');
      for(const v of row){const td=document.createElement('td');td.textContent=v;tr.append(td)}
      return tr;
    }));
  };
  put('checks',result.report.results.map(r=>[names[r.command],band(r.correct.band),band(r.c.band),band(r.band,true),r.unresolved,verdicts[r.status]]));
  put('changes',result.contrasts.map(c=>[names[c.from]+' → '+names[c.to],c.read,band(c.band,true),verdicts[c.status]]));
  $('report').hidden=false;
  $('save').onclick=()=>download('PAIR_01-analysis.json',JSON.stringify(result,null,2),'application/json');
}
export function initPilot(){
  let seq=0;
  $('schedule').onclick=()=>download('PAIR_01.csv',template,'text/csv');
  $('upload').addEventListener('change',async function(){
    const f=this.files[0],ticket=++seq;
    $('report').hidden=true;$('save').onclick=null;$('outcome').className='';
    $('outcome').textContent='Awaiting simultaneous observations';
    if(!f)return;
    try{
      if(f.size>5000000)throw Error('The file exceeds 5 MB.');
      const raw=await f.text();
      if(ticket===seq)show(evaluate(raw));
    }catch(e){if(ticket===seq)$('outcome').textContent=e.message}
    this.value='';
  });
}
