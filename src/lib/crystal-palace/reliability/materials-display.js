// One texture serves both the instrument and its enlarged view. Reconstruct
// from the immutable acquisition recipe only when a new trace is selected.
import {tools,items,loaded,simulate,progress} from './materials.js';

const dark='#102831',paper='#f9efd3',mint='#8af5ca',amber='#ffcc7e',sky='#b2d5e8',red='#ffa78a';
const X=88,Y=130,W=326,H=172;
const pretty=n=>Math.abs(n)<1e-9?'0':String(Number(n.toPrecision(3)));
function curve(c,text,r,raw,fraction){
  const [a,b]=r.axes.slice(raw?2:0);
  const u=raw?2:0,v=raw&&r.rows[0].length===4?3:1;
  const x=r.rows.map(row=>row[u]),y=r.rows.map(row=>row[v]);
  const x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y,0),y1=Math.max(...y,0);
  const px=n=>X+W*(n-x0)/(x1-x0||1),py=n=>Y+H-H*(n-y0)/(y1-y0||1);
  c.lineWidth=2;
  for(let i=0;i<=4;i++){
    const l=X+W*i/4,t=Y+H*i/4;
    c.strokeStyle='#36535c';
    c.beginPath();c.moveTo(l,Y);c.lineTo(l,Y+H);c.moveTo(X,t);c.lineTo(X+W,t);c.stroke();
    if(!(i%2)){
      text(pretty(y1-(y1-y0)*i/4),12,t,21,sky,70);
      text(pretty(x0+(x1-x0)*i/4),l-25,323,21,sky,57);
    }
  }
  text(b,X,107,23,sky,135);
  text(a,272,107,23,sky,151);
  if(y0<0){c.fillStyle=sky;c.fillRect(X,py(0),W,1.2);}
  const last=Math.floor((x.length-1)*fraction);
  c.beginPath();
  c.moveTo(px(x[0]),py(y[0]));
  for(let i=1;i<=last;i++)c.lineTo(px(x[i]),py(y[i]));
  c.lineWidth=4;c.strokeStyle=raw?amber:mint;c.stroke();
  c.fillStyle=paper;c.beginPath();c.arc(px(x[last]),py(y[last]),6,0,Math.PI*2);c.fill();
}
const stops=[[40,21,80],[111,51,145],[203,70,89],[242,146,50],[253,244,157]];
function falseColour(q){
  const t=Math.max(0,Math.min(.9999,q))*4,i=Math.floor(t);
  return 'rgb('+stops[i].map((v,j)=>Math.round(v+(stops[i+1][j]-v)*(t-i))).join(',')+')';
}
function thermal(c,text,r,raw,fraction){
  const max=raw?Math.max(21,r.metrics.highest??20):100;
  c.fillStyle='#091f27';c.fillRect(28,103,378,210);
  for(let j=0;j<Math.floor(r.h*fraction);j++)for(let i=0;i<r.w;i++){
    const n=r.pixels[j*r.w+i];
    if(n==null)continue;
    c.fillStyle=falseColour((n-20)/(max-20));
    c.fillRect(28+i*10.5,103+j*10.5,11,11);
  }
  for(let i=0;i<100;i++){
    c.fillStyle=falseColour(i/100);c.fillRect(112+2*i,321,2,11);
  }
  text('20 °C',37,326,22,sky,70);
  text(pretty(max)+' °C',327,326,22,sky,100);
}
const description={
  '14-01':['Axial load / gauge extension','Travel = strip + frame','VIEW compares crosshead slope'],
  '14-02':['Simply supported strip','Central load / gauge travel','VIEW includes frame compliance'],
  '14-03':['Oscillating parallel plates','Stress / strain loop','VIEW replays two stress cycles'],
  '14-04':['Reciprocating disk','Force reverses with sliding','VIEW shows signed torque'],
  '14-05':['Hertz reference sites','Rigid sphere / elastic solid','VIEW adds cantilever flexure'],
  '14-06':['Dynamic film tension','Oscillatory strain / stress','VIEW replays two stress cycles'],
  '14-07':['Calibration replay','Mass less pan and drift','VIEW shows gross mass'],
  '14-08':['Calibration replay','Baseline-corrected heat flow','VIEW shows gross heat flow'],
  '14-09':['Band model / 8–14 µm','Pan C is a blackbody reference','VIEW toggles thermal contrast']
};
export function monitor(api,p,id){
  const tool=tools[id],canvas=api.screen(p,id+' · '+tool.name,0,0,.002,.312,.1755);
  const c=canvas.getContext('2d');
  const text=(value,x,y,size=24,color=paper,width=730)=>{
    c.fillStyle=color;c.font='bold '+size+'px Arial';c.fillText(value,x,y,width);
  };
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  let previous,stamp='',trace;
  return (s,held=[])=>{
    const lab=s.lab.materials,m=lab.stations[id],job=lab.running[id];
    const rec=job?.recipe??m.last,part=loaded(s,id,held);
    const phase=job?Math.floor(job.progress*tool.duration*14)/(tool.duration*14):1;
    const key=[m.locked,m.raw,m.drive,m.mode,part,lab.film?.revision,phase].join('|');
    if(rec===previous&&stamp===key)return;
    if(rec!==previous)trace=rec?simulate(rec):null;
    previous=rec;stamp=key;
    c.textAlign='left';c.textBaseline='middle';
    box(0,0,768,432,dark);box(0,0,768,50,paper);
    text(id+'   /   '+tool.name,15,26,31,dark,451);
    text(part?items[part][0]+'   ·   '+(m.locked?'LOCKED':'OPEN'):'EMPTY',494,26,25,dark,258);
    text(tool.drive+'   '+tool.levels[m.drive]+' '+tool.unit,16,72,26,amber,263);
    text(tool.dial+'   '+tool.modes[m.mode],286,72,26,amber,295);
    text(m.raw?'VIEW 2':'VIEW 1',645,72,25,sky,111);
    box(13,92,429,245,'#11232c');
    if(trace){
      if(trace.pixels)thermal(c,text,trace,m.raw,phase);
      else curve(c,text,trace,m.raw,progress(id,phase));
      const status=job?'SCANNING   '+Math.round(100*phase)+'%':trace.summary;
      text(status,459,128,35,trace.issue?red:mint,293);
      if(job){
        box(460,177,276,18,'#385861');box(460,177,276*phase,18,mint);
        text('STOP discards this run',459,243,23,paper,293);
      }else trace.lines.forEach(([k,v],i)=>{
        text(k,459,179+i*43,23,sky,110);
        text(v,578,179+i*43,24,paper,174);
      });
    }else{
      const D=description[id];
      text(D[0],32,145,29,mint,386);text(D[1],32,207,27,paper,381);text(D[2],32,271,24,sky,392);
      text('01   Seat '+items[part??tool.part][0],461,139,28,part?mint:amber,285);
      text('02   Pull grip or LOCK',461,204,28,m.locked?mint:amber,285);
      text('03   Press RUN',461,269,28,amber,285);
    }
    const film=part==='mat-strip'?lab.film:null;
    box(0,347,768,42,'#21414a');
    if(rec){
      text((job?'LIVE':'SAVED  #'+rec.number)+'    /    '+rec.serial+'    /    '+rec.drive+' '+tool.unit+
        '    /    '+tool.modes[rec.mode]+(rec.film?'    /    '+rec.film.nm+' nm':''),16,369,24,paper,733);
    }else text(film?'Film '+film.serial+'  /  R'+film.revision+'  /  '+film.nm+' nm   ·   model coating':
      id==='14-09'?'Accepts A, B or C':'Simulated reference     /     travel magnified',16,369,24,paper,730);
    text('SIM    /    '+description[id][2],16,409,23,sky,735);
    canvas.refresh();
  };
}
