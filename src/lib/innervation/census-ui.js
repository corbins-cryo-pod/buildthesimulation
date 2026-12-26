import {classify, losses} from './census.js';

const number = n => n.toLocaleString('en-US');
const rate = (count,total) => (100*count/total).toFixed(2)+'%';

function chart(s, clock, inspect) {
  const shell = document.querySelector('#census [data-side='+s.id+']');
  const {run, i:initial} = s.array;
  const root = shell.querySelector('.ic-view');
  root.replaceChildren();
  if (!run) { root.textContent = 'Calculating wells…'; return; }
  const {index,groups,degree,partner,agrees,cols} = classify(run);
  if (!agrees) {
    root.textContent = 'The well totals and recorded exclusions disagree. The map has been withheld.';
    return;
  }
  const rows=run.n/cols;
  root.innerHTML = `
    <div class="ic-matrix">
      <div class="ic-figure">
        <div class="ic-count"></div>
        <canvas tabindex="0" aria-label="${s.out?'Emitter':'Receiver'} wells on day 90. Use arrow keys to move and Enter to inspect."></canvas>
        <div class="ic-orientation">${s.out?rows+' layers × '+cols+' emitters':'160 guides × 64 receivers'}</div>
      </div>
      <div class="ic-filter"></div>
    </div>
    <div class="ic-read"><output aria-live="polite"></output><p></p></div>
    <div class="ic-tools"><button data-step="-1" aria-label="Previous matching well">Previous</button>
      <button data-step="1">Next</button><button class="ic-jump">Inspect in 3D</button></div>`;
  const get = q=>root.querySelector(q);
  const canvas = get('canvas'), ctx=canvas.getContext('2d');
  const w=s.out?8:13, h=s.out?(rows===125?6:8):5;
  canvas.width=cols*w;
  canvas.height=rows*h;
  let selected=initial, active=-1;
  const buttons = [];
  const all=Array.from({length:run.n},(_,i)=>i);
  const matches = () => active===-1 ? all : groups[active];
  const position = i => [(i%cols)*w, Math.floor(i/cols)*h];
  const color = i=>losses[index[i]][2];
  function render() {
    const a = matches();
    for (const [i,button] of buttons) button.setAttribute('aria-pressed',String(active===i));
    get('.ic-count').textContent = active===-1 ? number(run.n)+' wells' : number(a.length)+' of '+number(run.n)+' · '+rate(a.length,run.n);
    ctx.fillStyle='#122123'; ctx.fillRect(0,0,canvas.width,canvas.height);
    for (let i=0;i<index.length;i++) {
      const [x,y]=position(i);
      ctx.fillStyle=active===-1||index[i]===active ? color(i) : '#293a3d';
      ctx.fillRect(x,y,w-1,h-1);
    }
    const [cx,cy]=position(selected);
    ctx.lineWidth=2; ctx.strokeStyle='#fffef1';
    ctx.strokeRect(cx-5,cy-5,w+9,h+9);
    ctx.beginPath();
    ctx.arc(cx+w/2,cy+h/2,16,0,Math.PI*2);
    ctx.stroke();
    const id=selected+1;
    const location=s.out?'Layer '+(1+Math.floor(selected/cols))+' · column '+(1+selected%cols):
      'Guide '+(1+(selected>>6))+' · station '+(1+((selected>>1)%32))+' · side '+(1+(selected%2));
    const [,label,,note] = losses[index[selected]];
    get('output').textContent = 'Well '+number(id)+' · '+location+' · '+label;
    get('p').textContent = note + (degree[selected]===1 ? ' Host #'+(partner[selected]+1)+'.' :
      degree[selected]>1 ? ' '+degree[selected]+' mature links.' : index[selected]===0 ? ' Lost on day '+run.death[selected]+'.':'');
  }
  for (let i=-1;i<losses.length;i++) {
    if(s.out && i===6) continue;
    const count = i===-1 ? run.n : groups[i].length;
    const button = document.createElement('button');
    button.disabled = !count;
    const label=i===-1?'All wells':losses[i][1];
    button.innerHTML = '<i></i><span>'+label+'</span><b>'+number(count)+'</b>';
    button.querySelector('i').style.background = i===-1?'transparent':losses[i][2];
    button.title = (i===-1?'All starting wells':losses[i][3])+' '+rate(count,run.n);
    button.onclick=()=>{
      active=active===i?-1:i;
      if (active!==-1 && index[selected]!==active) selected=matches()[0];
      render();
    };
    get('.ic-filter').append(button);
    buttons.push([i,button]);
  }
  for(const b of root.querySelectorAll('[data-step]')) b.onclick=()=>{
    const a=matches();
    selected=a[(a.indexOf(selected)+a.length+Number(b.dataset.step))%a.length];
    render();
  };
  function pick(i) {
    if(i<0||i>=run.n) return;
    if(active!==-1&&index[i]!==active) active=-1;
    selected=i; render();
  }
  const jump=()=> {
    clock.seek(90);
    inspect(s,selected,index[selected]>=3?'contact':'well');
    s.panel.scrollIntoView({block:'start'});
  };
  canvas.addEventListener('click',e=>{
    const r=canvas.getBoundingClientRect();
    const x=Math.min(cols-1,Math.floor((e.clientX-r.left)*cols/r.width));
    const y=Math.min(rows-1,Math.floor((e.clientY-r.top)*rows/r.height));
    pick(y*cols+x);
  });
  canvas.onkeydown=e=>{
    const offset={ArrowUp:-cols,ArrowDown:cols,ArrowLeft:-1,ArrowRight:1}[e.key];
    if (offset) { e.preventDefault();pick(selected+offset); }
    if (e.key==='Enter') {e.preventDefault();jump();}
  };
  get('.ic-jump').onclick=jump;
  render();
  return i=>pick(i);
}

export function updateCensus(s,items,clock,inspect) {
  if(!document.getElementById('census')) return;
  s.array.locate=chart(s,clock,inspect);
  if (!items.every(t=>t.array.run)) return;
  const [a,b] = items.map(t=>t.array.run);
  const desc = r => r.key+' · '+number(r.series[90].isolated)+' / '+number(r.n);
  const opt = a.opt;
  const design=opt.compact?'Compact':opt.taper?'Tall taper':'Original';
  const settings = {...opt, emitter:a.key, receiver:b.key};
  window.dispatchEvent(new CustomEvent('biohybrid:result',{detail:{
    id:'growth',title:design+' · day 90',
    metrics:[{label:'Emitter passes',value:desc(a)},{label:'Receiver passes',value:desc(b)},
      {label:'Assumed conversion',value:Math.round(100*opt.conversion)+'%'}],
    note:'Seed '+opt.seed+' · '+(opt.centered?'centered':'offset')+' pad. Each count uses all starting wells. These are modeled screening outcomes.',
    settings
  }}));
}
