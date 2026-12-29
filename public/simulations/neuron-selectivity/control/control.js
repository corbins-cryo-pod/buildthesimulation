import {startTransfer} from './transfer.js';
import {initPilot} from './pilot-ui.js';
import {validate,size,groupScore,timingPairs} from './model.js';

const $=id=>document.getElementById(id);
const fmt=n=>String(n).padStart(3,'0');
const ids=list=>list.map(n=>'#'+n).join(', ');
function study({cultures}){
  let culture,test,score,combined,spare,mask=85,example;
  const dots=[],buttons=[];
  const switches=$('switches'),matrix=$('matrix');
  const nominal=cultures.map(c=>groupScore(c.tests.filter(t=>t.gain===100)).n);
  $('short').textContent=nominal.every(n=>n===8)?'All 256 patterns passed in A, B and C at original drive':'Largest groups at original drive · '+nominal.join(' / ');
  for(let i=0;i<8;i++){
    const button=document.createElement('button');
    button.innerHTML='<span class="toggle" aria-hidden="true"></span><span></span><span></span><span></span><span></span>';
    button.onclick=()=>choose(mask^(1<<i),i);
    switches.append(button);buttons.push(button);
  }
  for(let m=0;m<256;m++){
    const dot=document.createElement('button');
    dot.style.setProperty('--strength',String(.25+.75*size(m)/8));
    dot.onclick=()=>choose(m);
    dot.onkeydown=e=>{
      const step={ArrowDown:16,ArrowUp:-16,ArrowLeft:-1,ArrowRight:1,Home:-mask,End:255-mask}[e.key];
      if(step===undefined)return;
      e.preventDefault();
      choose(Math.max(0,Math.min(255,mask+step)));dots[mask].focus({preventScroll:true});
    };
    matrix.append(dot);dots.push(dot);
  }
  function choose(next,toggled=-1){
    const last=mask,prior=test.rows[last];
    mask=next;
    const row=test.rows[mask],hit=row[0],extras=row[1],branches=row[3],both=row[4];
    dots[last].tabIndex=-1;dots[last].setAttribute('aria-pressed','false');
    dots[mask].tabIndex=0;dots[mask].setAttribute('aria-pressed','true');
    $('request').textContent='Pattern '+fmt(mask);
    for(const [i,button] of buttons.entries()){
      const bit=1<<i,on=!!(mask&bit),ok=!!(hit&bit),extra=extras.includes(culture.ids[i]);
      button.classList.toggle('changed',!!((last^mask)&bit));
      button.setAttribute('aria-pressed',String(on));
      button.children[1].textContent='#'+culture.ids[i];
      const state=extra?'Extra':ok?'Yes':on?'Miss':'—';
      const side=ok?(both&bit?'Both':branches&bit?'One':'Quiet'):'—';
      button.children[2].textContent=state;
      button.children[2].className=extra||on&&!ok?'miss':on?'ok':'';
      button.children[3].textContent=ok?(row[7][i]/100).toFixed(2):'—';
      button.children[3].className=toggled!==-1&&ok&&(prior[0]&bit)&&row[7][i]!==prior[7][i]?'warn':'';
      button.children[4].textContent=side;
      button.children[4].className=branches&bit?(spare?'miss':'warn'):'';
      button.setAttribute('aria-label','Neuron '+culture.ids[i]+', requested '+(on?'on':'off')+', full hit '+state+', tip time in milliseconds '+button.children[3].textContent+', side branches '+side);
    }
    const missed=culture.ids.filter((c,i)=>(mask&~hit)>>i&1);
    const parts=[score.ok[mask]?'Exact':'Failed',size(hit)+' of '+size(mask)+' full hits',extras.length+' extra'+(extras.length===1?'':'s')];
    if(missed.length)parts.push('Missed '+ids(missed));
    if(extras.length)parts.push('Extra '+ids(extras));
    if(row[2].length)parts.push('No soma event in '+ids(row[2]));
    if(row[5].length)parts.push('Shaft only in '+ids(row[5]));
    if(spare&&branches)parts.push(size(branches)+' with side activity');
    $('summary').textContent=parts.join(' · ');
    $('summary').className=score.ok[mask]?'ok':'miss';
    let note='Toggle a neuron to compare two commands that differ by one request.';
    if(toggled>=0){
      const cell=culture.ids[toggled],other=culture.ids.filter((id,i)=>id!==cell&&(((hit^prior[0])>>i)&1));
      for(const id of new Set([...prior[1],...extras]))
        if(id!==cell&&prior[1].includes(id)!==extras.includes(id)&&!other.includes(id))other.push(id);
      note='Changed #'+cell+' only. '+(other.length?'Other responses changed in '+ids(other)+'.':'No other cell changed its hit or extra status.');
      const changed=culture.ids.flatMap((id,i)=>{
        const a=prior[7][i],b=row[7][i];
        return a&&b&&a!==b?['#'+id+' ('+(a/100).toFixed(2)+' → '+(b/100).toFixed(2)+' ms)']:[];
      });
      if(changed.length)note+=' Tip time changed for '+changed.join(', ')+'.';
    }
    $('diff').textContent=note;
  }
  function refresh(){
    culture=cultures[Number($('culture').value)];
    test=culture.tests.find(t=>t.gain===Number($('gain').value)&&t.mesh===$('mesh').value);
    spare=$('criterion').value==='spare';
    score=groupScore([test],spare);combined=groupScore(culture.tests,spare);
    const timing=timingPairs(test.rows);example=timing.example;
    $('tip-timing').textContent='Tip time shifted in '+timing.shifted.toLocaleString('en-US')+' of '+timing.total.toLocaleString('en-US')+' matched cell comparisons with one other switch changed. The largest shift was '+(timing.max/100).toFixed(2)+' ms. One solver step is 0.01 ms.';
    $('example').disabled=!example;
    $('exact').textContent=score.exact+' / 256';
    $('fail').disabled=score.exact===256;
    $('best').disabled=combined.n<=0;
    $('across').textContent='Culture '+culture.name+' · '+(combined.n<0?'Even silence failed.':combined.n===0?'No nonempty group passes all six conditions.':
      'Every subset of '+combined.n+' selected cells passes on both grids at all three drive levels.');
    for(const [m,dot] of dots.entries()){
      const text='Pattern '+fmt(m)+' · '+size(m)+' requested · '+(score.ok[m]?'exact':'failed');
      dot.classList.toggle('bad',!score.ok[m]);dot.tabIndex=-1;
      dot.setAttribute('aria-pressed','false');dot.setAttribute('aria-label',text);dot.title=text;
    }
    $('comparison').replaceChildren(...cultures.map(c=>{
      const tr=document.createElement('tr');
      const pairs=[95,100,105].map(gain=>['2.5','5'].map(mesh=>groupScore([c.tests.find(t=>t.mesh===mesh&&t.gain===gain)],spare).exact).join(' / '));
      const n=groupScore(c.tests,spare).n;
      [c.name,...pairs,n<0?'None':n+' of 8'].forEach((v,i)=>{
        const cell=document.createElement('td');
        cell.textContent=i===0?'Culture '+v:v;
        if(i)cell.dataset.name=['','95% drive','100% drive','105% drive','All six conditions'][i];
        tr.append(cell);
      });
      return tr;
    }));
    choose(mask);
  }
  $('example').onclick=()=>{
    const [m,i]=example;
    const next=mask===(m|(1<<i))?m:(m|(1<<i));
    choose(next^(1<<i));choose(next,i);
  };
  $('off').onclick=()=>choose(0);$('on').onclick=()=>choose(255);
  $('fail').onclick=()=>choose(score.ok.indexOf(false));
  $('best').onclick=()=>choose(combined.best[0]);
  for(const id of ['culture','mesh','gain','criterion'])$(id).onchange=refresh;
  refresh();$('lab').hidden=false;$('load').hidden=true;
}
async function start(){
  initPilot();
  try{
    const response=await fetch(new URL('./results.json', import.meta.url));
    if(!response.ok)throw Error('Replay data unavailable');
    study(validate(await response.json()));
  }catch(e){
    $('load').textContent='Replay data could not be verified. Reload to try again.';
    $('short').textContent='Results unavailable';console.error(e);
  }
}
start();
startTransfer();
