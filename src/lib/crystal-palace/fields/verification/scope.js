import {protocol} from './protocol.js';

const {timing,stimulus}=protocol;
const onset=Math.round(timing.onsetMs/timing.sampleMs);
const last=Math.round(timing.durationMs/timing.sampleMs);
const colors=['#99f2d4','#f4c286','#c9bbff','#8ad8ff','#f6a4d6'];
const sampleUs=1000*timing.sampleMs;
const baseline=stimulus.signs.map(weight=>({weight,durationUs:stimulus.phaseUs}));
const cellNames=row=>row.cells.map((_,i)=>row.phases?(i?'Neighbor '+i:'Target'):['Target','Neighbor +X','Neighbor −X'][i]);

// Average the piecewise constant drive over each saved interval. A switching
// phase may be shorter than 25 µs or straddle a sample boundary.
export function sample(phases=baseline,k,values){
  const end=(k-onset)*sampleUs;
  if(end<=0)return 0;
  let start=0,sum=0;
  for(let i=0;i<phases.length;i++){
    const stop=start+phases[i].durationUs;
    const overlap=Math.min(stop,end)-Math.max(start,end-sampleUs);
    if(overlap>0)sum+=(overlap/sampleUs)*(values?values[i]:phases[i].weight);
    start=stop;
  }
  return sum;
}
export const potential=(cell,k,phases)=>sample(phases,k,cell.phasePotentialMv);
const fmt=x=>x==null?'—':Math.abs(x)>0&&Math.abs(x)<.001?x.toExponential(1):x.toFixed(2);

export function csv(row){
  if(!row.valid)throw Error('Resolve the trial before exporting traces.');
  const names=row.phases?row.cells.map((_,i)=>i?'neighbor_'+i:'target'):['target','positive_x','negative_x'];
  const header=['ms','applied_uA','mesh_um','step_ms','sigma_S_per_m','shift_x_um','shift_y_um','shift_z_um',
    ...names.flatMap(name=>[name+'_external_mV',name+'_soma_mV',name+'_neural_uV']),'differential_neural_uV'];
  const lines=[header.join(',')];
  for(let k=1;k<=last;k++){
    const amp=row.ampUa*sample(row.phases,k);
    lines.push([(k*timing.sampleMs).toFixed(3),amp,row.meshUm,row.dtMs,row.sigmaSm,...row.deltaUm,
      ...row.cells.flatMap(c=>[potential(c,k,row.phases),c.somaMv[k],c.neuralUv[k-1]]),row.neuralUv[k-1]].join(','));
  }
  return lines.join('\n')+'\n';
}

export function createScope(root,signal,onTime,onPlaying){
  const el=key=>root.querySelector('[data-'+key+']');
  const canvas=el('plot'), ctx=canvas.getContext('2d'), slider=el('cursor');
  let row,coarse,post=false,left,right,end,focus=0;
  function draw(){
    if(!row||!canvas.clientWidth)return;
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);
    const start=post?end+1:0,k=+slider.value;
    left=w<500?48:60;right=w-23;
    const X=i=>left+(right-left)*(i-start)/(last-start);
    const text=(s,x,y,color='#cbdbd6',align='left')=>{
      ctx.font='12px ui-monospace, monospace';ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(s,x,y);
    };
    function line(x,y,u,v,stroke){
      ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    }
    if(!row.valid){
      text('Incomplete trial',12,40,'#ffce8b');
      text('See cell responses below.',12,64);
      el('clock').textContent='—';
      el('readout').textContent='No combined recording for this trial.';
      return;
    }
    const rows=coarse?[row,coarse]:[row];
    const band=(h-25)/4;
    const peak=Math.max(.001,...rows.flatMap(r=>[...r.neuralUv,...r.cells[r===row?focus:0].neuralUv].slice(Math.max(0,start-1)).map(Math.abs)))*1.1;
    const field=Math.max(1,...rows.flatMap(r=>r.cells.flatMap(c=>c.phasePotentialMv.map(Math.abs))))*1.1;
    const volts=rows.flatMap(r=>r.cells.flatMap(c=>c.somaMv));
    const drive=Math.max(.01,row.ampUa)*1.1;
    const tracks=[
      ['Drive',-drive,drive,'µA',(r,j,i)=>r.ampUa*sample(r.phases,i)],
      ['Extracellular at soma',-field,field,'mV',(r,j,i)=>potential(r.cells[j],i,r.phases)],
      ['Soma voltage',Math.min(-90,Math.floor(Math.min(...volts)-4)),Math.max(35,Math.ceil(Math.max(...volts)+4)),'mV',(r,j,i)=>r.cells[j].somaMv[i]],
      ['Pads '+(row.pads??[2,12]).join(' − '),-peak,peak,'µV',(r,j,i)=>j<0?r.neuralUv[i-1]:r.cells[j].neuralUv[i-1]]
    ];
    for(const [idx,[title,lo,hi,unit,value]] of tracks.entries()){
      const y0=idx*band+24,y1=(idx+1)*band-9;
      const Y=v=>y1-(v-lo)/(hi-lo)*(y1-y0);
      const tick=v=>v===0?'0':Math.abs(v)<.1?v.toFixed(3):Math.abs(v)<3?v.toFixed(1):v.toFixed(0);
      text(title,1,y0-9,'#f2ecda');
      const main=idx===3?-1:focus;
      text(fmt(value(row,main,k))+' '+unit,right,y0-9,idx===3?'#f2ecda':colors[focus],'right');
      for(const v of [lo,0,hi]){
        line(left,Y(v),right,Y(v),v===0?'#4b726b':'#30504d');
        text(tick(v),left-6,Y(v)+4,'#b1c6bf','right');
      }
      for(let t=Math.ceil(start*timing.sampleMs/2)*2;t<=12;t+=2){
        const x=X(t/timing.sampleMs);
        line(x,y0,x,y1,'#2c4948');
        if(idx===3)text(t===12?'12 ms':t,x,y1+21,'#b1c6bf','center');
      }
      if(!post&&row.ampUa){
        ctx.fillStyle='#ffcf8120';ctx.fillRect(X(onset),y0,X(end)-X(onset),y1-y0);
      }
      if(idx===2){
        ctx.setLineDash([3,5]);line(left,Y(-25),right,Y(-25),'#d2b275a0');ctx.setLineDash([]);
      }
      function path(r,j,color,dashed=false){
        const from=Math.max(start,idx===3?1:0);
        ctx.beginPath();ctx.strokeStyle=color;
        ctx.lineWidth=dashed?1.55:j===main?2:1.25;
        ctx.setLineDash(dashed?[6,4]:j>=2?[3,5]:[]);
        for(let i=from;i<=last;i++){
          const y=Y(value(r,j,i));
          if(i===from)ctx.moveTo(X(i),y);
          else if(idx<2){
            ctx.lineTo(X(i-1),y);ctx.lineTo(X(i),y);
          } else ctx.lineTo(X(i),y);
        }
        ctx.stroke();ctx.setLineDash([]);
      }
      if(idx===1||idx===2)for(let j=0;j<row.cells.length;j++){
        if(j!==focus)path(row,j,colors[j]);
      }
      if(idx===3)path(row,focus,colors[focus],true);
      path(row,main,idx===3?'#f2ecda':colors[focus]);
      if(coarse&&idx>=2)path(coarse,idx===3?-1:0,'#ff9c9b',true);
      line(X(k),y0,X(k),y1,'#e7dbc890');
      ctx.fillStyle='#ffcd75';ctx.beginPath();ctx.arc(X(k),Y(value(row,main,k)),3.5,0,Math.PI*2);ctx.fill();
    }
    el('clock').textContent=(k*timing.sampleMs).toFixed(3)+' ms';
    slider.setAttribute('aria-valuetext',el('clock').textContent);
    el('readout').textContent=cellNames(row)[focus]+' contribution (dashed) '+fmt(row.cells[focus].neuralUv[k-1])+' µV · Soma (mV)    '+cellNames(row).map((name,i)=>name+' '+fmt(row.cells[i].somaMv[k])).join('     ');
  }
  const seek=()=>{draw();onTime(+slider.value*timing.sampleMs);};
  let animation;
  function pause(){
    cancelAnimationFrame(animation);
    animation=null;
    el('play').textContent='Play';onPlaying?.(false);
  }
  signal.addEventListener('abort',pause);
  el('play').onclick=()=>{
    if(animation)return pause();
    const from=+slider.value>=last?+slider.min:+slider.value;
    const start=performance.now();
    el('play').textContent='Pause';onPlaying?.(true);
    function tick(now){
      const next=Math.min(last,from+Math.floor((now-start)/16));
      if(next!==+slider.value){slider.value=next;seek();}
      if(next===last)pause();
      else animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
  };
  slider.oninput=()=>{pause();seek();};
  el('zoom').onclick=()=>{
    pause();post=!post;
    slider.min=post?end+1:1;
    slider.value=Math.max(+slider.min,+slider.value);
    el('zoom').setAttribute('aria-pressed',String(post));
    el('zoom').textContent=post?'Full pulse':'After pulse';
    seek();
  };
  function point(e){
    if(!row?.valid||!(right>left))return;
    pause();
    const start=post?end+1:0;
    slider.value=Math.round(start+(last-start)*(e.clientX-canvas.getBoundingClientRect().left-left)/(right-left));
    seek();
  }
  canvas.onpointermove=e=>{if(e.pointerType==='mouse'||e.buttons)point(e);};
  canvas.onpointerdown=point;
  const observer=new ResizeObserver(draw);
  observer.observe(canvas);
  signal.addEventListener('abort',()=>observer.disconnect());
  function select(index){
    if(!row||!row.cells[index])return;
    focus=index;
    el('key').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    draw();
  }
  function show(trial,comparison){
    pause();
    if(!trial){row=coarse=null;return;}
    if(trial!==row)focus=0;
    row=trial;coarse=comparison?.valid&&trial.valid?comparison:null;
    post=false;slider.min=1;el('zoom').textContent='After pulse';el('zoom').setAttribute('aria-pressed','false');
    end=onset+Math.ceil((row.phases??baseline).reduce((sum,p)=>sum+p.durationUs,0)/sampleUs);
    const names=cellNames(row);
    if(coarse)names.push('Comparison');
    el('key').replaceChildren(...names.map((name,i)=>{
      const span=document.createElement(i===row.cells.length?'span':'button');
      if(i<row.cells.length)span.onclick=()=>select(i);
      span.textContent=name;
      span.style.color=i===row.cells.length?'#ff9c9b':colors[i];
      return span;
    }));
    slider.disabled=el('zoom').disabled=!row.valid;
    slider.value=Math.max(1,Math.round((row.cells[0].apCrossingMs??row.cells[0].firstLocalMs??.5)/timing.sampleMs));
    select(focus);
  }
  function setTime(t){
    if(!row?.valid)return;
    pause();
    if(post)el('zoom').click();
    slider.value=Math.max(1,Math.round(t/timing.sampleMs));
    draw();
  }
  return {show,select,setTime,seek,pause};
}
