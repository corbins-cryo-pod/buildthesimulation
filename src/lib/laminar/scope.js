import { template } from './signals.js';
import { samplesPerMs as S } from './circuit.js';
import { pigments } from './particles.js';
import { LAYERS } from './population.js';

export function recordingPanel(canvas,pop,signals,choose,contact) {
  const c=canvas.getContext('2d');
  const muted=globalThis.getComputedStyle?.(canvas).getPropertyValue('--scene-muted').trim() || '#d2c5af';
  let items=[];
  canvas.onclick=e=>{
    const item=items.find(q=>e.offsetY>=q.y&&e.offsetY<q.y+q.h);
    if(item?.probe)contact(item.probe);
    else if(item)choose(item.id);
  };
  return ({ids,id,active,ms,onset,isolate})=>{
    const dpr=Math.min(window.devicePixelRatio||1,2),w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    if(canvas.width!==Math.round(w*dpr))canvas.width=Math.round(w*dpr);
    if(canvas.height!==Math.round(h*dpr))canvas.height=Math.round(h*dpr);
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
    const start=signals.endMs()-ms, left=w<450?78:95, right=w-55, width=right-left;
    const xp=t=>left+(t-start)*width/ms;
    const text=(s,x,y,color=muted,align='left',size=11)=>{
      c.textAlign=align;c.fillStyle=color;c.font=size+'px monospace';c.fillText(s,x,y);
    };
    const stroke=(color,weight=1)=>{c.strokeStyle=color;c.lineWidth=weight;c.stroke();};
    const line=(x,y,a,b,color)=>{c.beginPath();c.moveTo(x,y);c.lineTo(a,b);stroke(color);};
    c.textBaseline='middle';
    const probes=signals.probes;
    const ph=Math.min(53,Math.max(29,(h-32*12-56)/probes.length));
    const top=20+probes.length*ph+25, row=(h-top-20)/32;
    items=[];
    text('PROBE',9,10);
    text('Extracellular · µV',left,10);
    text('HITS',w-9,10,undefined,'right');
    for(let k=0;k<=4;k++) {
      const x=left+width*k/4;
      line(x,20,x,h-20,'#aecdc91e');
      text(k===4?'now':'−'+(ms*(4-k)/4)+' ms',x,h-9,undefined,'center',10);
    }
    for (const [i,p] of probes.entries()) {
      const a=20+i*ph, mid=a+ph/2;
      items.push({probe:p,y:a,h:ph});
      const {samples,indices}=signals.read(p,ms);
      let peak=0;
      for(let j=0;j<samples.length;j++) if(Math.abs(samples[j])>peak)peak=Math.abs(samples[j]);
      const range=50*2**Math.max(0,Math.ceil(Math.log2(peak/50)));
      const y=v=>mid-Math.min(range,Math.max(-range,v))*ph/(2.16*range);
      if(active===p){c.fillStyle='#8dcaca10';c.fillRect(0,a,w,ph);}
      text('E'+p.number+' ±'+range,10,mid-6,'#bdebed','left',10);
      text(p.threshold+' µV',10,mid+7,'#d4b88c','left',10);
      text(String(indices.length),w-10,mid,'#e3c194','right',13);
      c.setLineDash([3,4]);line(left,y(p.threshold),right,y(p.threshold),'#efae6f99');c.setLineDash([]);
      // The min/max envelope retains narrow extrema at a long sweep.
      function envelope(samples,color) {
        c.beginPath();
        for(let x=0;x<width;x++) {
          const from=Math.floor(x*samples.length/width),to=Math.floor((x+1)*samples.length/width);
          let lo=Infinity, hi=-Infinity;
          for(let j=from;j<to;j++) {const v=samples[j];if(v<lo)lo=v;if(v>hi)hi=v;}
          if(lo===Infinity)continue;
          c.lineTo(left+x,y(hi));c.lineTo(left+x,y(lo));
        }
        stroke(color,1);
      }
      envelope(samples,'#9ad9db');
      if(p===active&&isolate) {
        const unit=signals.contribution(p,id,ms);
        if(unit)envelope(unit,'#ffcd75');
      }
      for (const j of indices) {
        const x=left+width*j/samples.length;
        line(x,a+ph-5,x,a+ph-1,'#ffc37a');
      }
    }
    line(0,top-24,w,top-24,'#cfddd844');
    text('SOMA',9,top-10);text('−70 to +45 mV',left,top-10);
    text('Hz',w-9,top-10,undefined,'right');
    for (let i=0;i<32;i++) {
      const cell=ids[i],l=pop.layer[cell],ink=pigments[l];
      const a=top+i*row,base=a+row*.76;
      items.push({id:cell,y:a,h:row});
      if(cell===id){c.fillStyle='#f6d28426';c.fillRect(0,a,w,row);}
      const col=cell===id?'#ffdfa2':ink;
      text(LAYERS[l].name,9,a+row*.51,col,'left',10);
      text('#'+cell,left-8,a+row*.51,col,'right',Math.min(11,row*.88));
      text(pop.rate[cell].toFixed(2),w-9,a+row*.51,col,'right',10);
      const {mv,crossing}=template(pop.subtype[cell]);
      c.save();c.beginPath();c.rect(left,a,width,row);c.clip();
      c.beginPath();c.moveTo(left,base);
      let seen=start;
      for (const t of signals.events(cell,start-8,start+ms+1)) {
        const t0=t-crossing/S;
        c.lineTo(xp(Math.max(t0,seen)),base);
        // Keep each peak visible even if its duration is below pixel resolution.
        for(let k=0;k<mv.length;k++) {
          const time=t0+k/S;
          if(time<seen)continue;
          c.lineTo(xp(time),base-(mv[k]+70)*row*.00595);
        }
        seen=t0+mv.length/S;
        c.lineTo(xp(seen),base);
      }
      c.lineTo(right,base);stroke(col,cell===id?1.5:1);
      c.restore();
    }
    if(onset>=start&&onset<=start+ms) {
      const x=xp(onset);line(x,20,x,h-20,'#ffa06b');text('S',x+3,10,'#ffa06b');
    }
  };
}
