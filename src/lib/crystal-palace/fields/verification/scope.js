import {protocol} from './protocol.js';

const {timing,stimulus}=protocol;
const onset=Math.round(timing.onsetMs/timing.sampleMs);
const width=Math.round(stimulus.phaseUs/(1000*timing.sampleMs));
const end=onset+2*width, last=Math.round(timing.durationMs/timing.sampleMs);
const colors=['#99f2d4','#f4c286','#c9bbff'];
export const potential=(cell,k)=>k<=onset||k>end?0:cell.phasePotentialMv[k<=onset+width?0:1];
const fmt=x=>x==null?'—':Math.abs(x)>0&&Math.abs(x)<.001?x.toExponential(1):x.toFixed(2);

export function csv(row){
  if(!row.valid)throw Error('Resolve the trial before exporting traces.');
  const header=['ms','applied_uA','mesh_um','step_ms','sigma_S_per_m','shift_x_um','shift_y_um','shift_z_um',
    ...['target','positive_x','negative_x'].flatMap(name=>[name+'_external_mV',name+'_soma_mV',name+'_neural_uV']),'differential_neural_uV'];
  const lines=[header.join(',')];
  for(let k=1;k<=last;k++){
    const amp=k<=onset||k>end?0:k<=onset+width?-row.ampUa:row.ampUa;
    lines.push([(k*timing.sampleMs).toFixed(3),amp,row.meshUm,row.dtMs,row.sigmaSm,...row.deltaUm,
      ...row.cells.flatMap(c=>[potential(c,k),c.somaMv[k],c.neuralUv[k-1]]),row.neuralUv[k-1]].join(','));
  }
  return lines.join('\n')+'\n';
}

export function createScope(root){
  const el=key=>root.querySelector('[data-'+key+']');
  const canvas=el('plot'), ctx=canvas.getContext('2d'), slider=el('time');
  let row,coarse,post=false,left,right;
  function draw(){
    if(!row)return;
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
    const band=(h-25)/3;
    const peak=Math.max(.001,...rows.flatMap(r=>r.neuralUv.slice(Math.max(0,start-1)).map(Math.abs)))*1.1;
    const field=Math.max(1,...rows.flatMap(r=>r.cells.map(c=>Math.abs(c.phasePotentialMv[0]))))*1.1;
    const volts=rows.flatMap(r=>r.cells.flatMap(c=>c.somaMv));
    const tracks=[
      ['Extracellular at soma',-field,field,'mV',(r,j,i)=>potential(r.cells[j],i)],
      ['Soma voltage',Math.min(-90,Math.floor(Math.min(...volts)-4)),Math.max(35,Math.ceil(Math.max(...volts)+4)),'mV',(r,j,i)=>r.cells[j].somaMv[i]],
      ['Pads 2 − 12',-peak,peak,'µV',(r,j,i)=>r.neuralUv[i-1]]
    ];
    for(const [idx,[title,lo,hi,unit,value]] of tracks.entries()){
      const y0=idx*band+24,y1=(idx+1)*band-9;
      const Y=v=>y1-(v-lo)/(hi-lo)*(y1-y0);
      const tick=v=>v===0?'0':Math.abs(v)<.1?v.toFixed(3):Math.abs(v)<3?v.toFixed(1):v.toFixed(0);
      text(title,1,y0-9,'#f2ecda');
      text(fmt(value(row,0,k))+' '+unit,right,y0-9,idx===2?'#f2ecda':colors[0],'right');
      for(const v of [lo,0,hi]){
        line(left,Y(v),right,Y(v),v===0?'#4b726b':'#30504d');
        text(tick(v),left-6,Y(v)+4,'#b1c6bf','right');
      }
      for(let t=post?2:0;t<=12;t+=2){
        const x=X(t/timing.sampleMs);
        line(x,y0,x,y1,'#2c4948');
        if(idx===2)text(t===12?'12 ms':t,x,y1+21,'#b1c6bf','center');
      }
      if(!post&&row.ampUa){
        ctx.fillStyle='#ffcf8120';ctx.fillRect(X(onset),y0,X(end)-X(onset),y1-y0);
      }
      if(idx===1){
        ctx.setLineDash([3,5]);line(left,Y(-25),right,Y(-25),'#d2b275a0');ctx.setLineDash([]);
      }
      function path(r,j,color,dashed=false){
        const from=Math.max(start,idx===2?1:0);
        ctx.beginPath();ctx.strokeStyle=color;
        ctx.lineWidth=dashed?1.55:j?1.4:2;
        ctx.setLineDash(dashed?[6,4]:j===2?[3,5]:[]);
        for(let i=from;i<=last;i++){
          const y=Y(value(r,j,i));
          if(i===from)ctx.moveTo(X(i),y);
          else if(idx===0){
            ctx.lineTo(X(i-1),y);ctx.lineTo(X(i),y);
          } else ctx.lineTo(X(i),y);
        }
        ctx.stroke();ctx.setLineDash([]);
      }
      if(idx!==2){path(row,1,colors[1]);path(row,2,colors[2]);}
      path(row,0,idx===2?'#f2ecda':colors[0]);
      if(coarse&&idx>0)path(coarse,0,'#ff9c9b',true);
      line(X(k),y0,X(k),y1,'#e7dbc890');
      ctx.fillStyle='#ffcd75';ctx.beginPath();ctx.arc(X(k),Y(value(row,0,k)),3.5,0,Math.PI*2);ctx.fill();
    }
    el('clock').textContent=(k*timing.sampleMs).toFixed(3)+' ms';
    slider.setAttribute('aria-valuetext',el('clock').textContent);
    el('readout').textContent='Soma (mV)    '+row.cells.map((c,i)=>['Target','+X','−X'][i]+' '+fmt(c.somaMv[k])).join('     ');
  }
  slider.oninput=draw;
  el('zoom').onclick=()=>{
    post=!post;
    slider.min=post?end+1:1;
    slider.value=Math.max(+slider.min,+slider.value);
    el('zoom').setAttribute('aria-pressed',String(post));
    el('zoom').textContent=post?'Full pulse':'After pulse';
    draw();
  };
  function point(e){
    if(!row?.valid||!(right>left))return;
    const start=post?end+1:0;
    slider.value=Math.round(start+(last-start)*(e.clientX-canvas.getBoundingClientRect().left-left)/(right-left));
    draw();
  }
  canvas.onpointermove=e=>{if(e.pointerType==='mouse'||e.buttons)point(e);};
  canvas.onpointerdown=point;
  new ResizeObserver(draw).observe(canvas);
  return (trial,comparison)=>{
    row=trial;coarse=comparison?.valid&&trial.valid?comparison:null;
    post=false;slider.min=1;el('zoom').textContent='After pulse';el('zoom').setAttribute('aria-pressed','false');
    el('overlay').hidden=!coarse;
    slider.disabled=el('zoom').disabled=!row.valid;
    slider.value=Math.max(1,Math.round((row.cells[0].apCrossingMs??row.cells[0].firstLocalMs??.5)/timing.sampleMs));
    draw();
  };
}
