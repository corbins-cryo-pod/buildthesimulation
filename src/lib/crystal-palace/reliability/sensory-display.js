import {instruments,sources,gaps,side,spine,visualSpan,identity,recipe,predict,difference,section} from './sensory-model.js';
import {retinalToVisual} from '../../retina-lab/coordinates.mjs';
import {loaded} from './sensory.js';

const bg='#091b26',panel='#133041',cream='#fff0cf',mint='#92f4d4',gold='#ffbf6c',blue='#9dcdd9',grid='#35566a',red='#fc9478';
const two=n=>n.toFixed(2),level=q=>q.reduce((a,b)=>Math.max(a,Math.abs(b)),0);
const tint=(v,diff=false)=>{
  const t=Math.max(0,Math.min(1,Math.abs(v))),u=Math.sqrt(t);
  const c=diff&&v<0?[246,91,62]:[85+147*t,216+36*t,207-26*t];
  return 'rgb('+c.map((a,i)=>Math.round(a*u+[9,27,38][i]*(1-u))).join(',')+')';
};
function tools(ctx){
  const box=(x,y,w,h,c=grid)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  function text(message,x,y,size=22,color=cream,max=240){
    ctx.font='bold '+size+'px Arial';ctx.fillStyle=color;ctx.fillText(message,x,y,max);
  }
  function trace(points,c=mint,w=2,fill=false){
    ctx.beginPath();
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i];
      if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    if(fill){ctx.fillStyle=c;ctx.closePath();ctx.fill();}
    else{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}
  }
  function dot(x,y,r,c=gold,w=2){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
    if(!w){ctx.fillStyle=c;ctx.fill();}
    else{ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke();}
  }
  return {box,text,trace,dot};
}
function selected(q){
  const c=q.channels[q.controls.channel];
  return q.points[c.site];
}
function heatmap({box,text,dot},q,live,d){
  const k=6,x=28,y=62,span=side*k;
  const px=x+span/2,py=y+span/2;
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const index=j*side+i;
    box(x+i*k,y+j*k,k,k,tint(live[index]-(d?.before[index]??0),!!d));
  }
  for(let k=-2;k<=2;k++){
    box(px+k*(span-6)/visualSpan,y,1,span,'#99cfec38');
    box(x,py+k*(span-6)/visualSpan,span,1,'#99cfec38');
  }
  const p=selected(q);
  for(const a of q.points)dot(px+a.xDeg*(span-6)/visualSpan,py-a.yDeg*(span-6)/visualSpan,
    a===p?10:5,a===p?gold:cream,a===p?3:1);
  text('Right eye',311,86,23,cream,149);
  text('5° field',311,116,22,blue,148);
  text(d?'CHANGE':'PEAK HOLD',311,167,22,cream,146);
  text(d?'− loss':two(level(live)),311,200,25,d?red:mint,142);
  text(d?'+ gain':'relative',311,229,22,d?mint:blue,149);
  text(p?'X '+two(p.xDeg)+'°':'No path',311,287,22,gold,140);
  text(p?'Y '+two(p.yDeg)+'°':'',311,316,22,gold,140);
  box(42,309,53,3,blue);text('1°',103,316,18,blue);
}
function scan({box,text,trace},q,live,d,saved){
  const a=section(q),p=selected(q),address=i=>29+3.5*i;
  const depth=(surface,t)=>175+(t-surface)*.29;
  text('B-scan   /   X '+a[0].x+' µm',25,84,22,cream,265);
  text('9 layers',316,84,21,blue,125);
  for(let j=0;j<a[0].layers.length;j++){
    const sample=(col,i,edge)=>[address(i),depth(col.surface,col.layers[j][edge])];
    const band=a.map((col,i)=>sample(col,i,'top')),base=a.map((col,i)=>sample(col,i,'bottom'));
    trace([...band,...base.slice().reverse()],a[0].layers[j].color,0,true);
    trace(band,'#d4eceb9a',.9);
    for(const [i,col] of a.entries()){
      const drift=(Math.sin(12332.1*i+570.3*j)*43758.55)%1;
      const h=col.layers[j].thickness*.29;
      box(address(i),band[i][1]+Math.abs(drift)*h,3,.7,drift<0?'#fffcd886':'#0019219c');
    }
  }
  const x=y=>address(60+y/12);
  // Registered, color-coded prediction along this slice. This distinct
  // lower strip can lose a signal while the optical layers stay intact.
  for(const [i,col] of a.entries()){
    const {xDeg,yDeg}=retinalToVisual(col.x,col.y);
    const u=Math.round((.5+xDeg/visualSpan)*(side-1)),v=Math.round((.5-yDeg/visualSpan)*(side-1));
    if(u<0||u>=side||v<0||v>=side)continue;
    const k=v*side+u;
    box(address(i)-1.75,276,4,11,tint(live[k]-(d?.before[k]??0),!!d));
  }

  // Contacts outside the section plane stay out of the synthetic scan.
  if(d&&saved){
    const prev=selected(saved);
    if(prev&&prev.x===a[0].x){
      const y=depth(saved.z0,0)-8;
      box(x(prev.y)-14,y,28,2,red);box(x(prev.y)-1,y-4,2,6,red);
    }
  }
  for(const pad of q.points)if(pad.x===a[0].x){
    const u=x(pad.y),y=depth(q.z0,0);
    box(u-10,y-4,20,5,p===pad?gold:mint);
    box(u,y+1,1,depth(pad.z,0)-y-1,p===pad?gold:mint);
  }
  text(p?'Gap   '+p.clearance.toFixed(1)+' µm':'No mapped site',27,318,22,gold,225);
  box(298,303,58,3,blue);text('200 µm',364,312,20,blue,90);
}
function spiral({box,text,dot,trace},q,live,d){
  const points=spine.displayPoints.map(([x,y,z])=>[233+51*x,163+26*z-5*y]);
  trace(points,'#4e747a',19);
  trace(points,'#183550',15);
  for(let i=1;i<points.length;i++){
    const v=live[i]-(d?.before[i]??0);
    trace([points[i-1],points[i]],tint(v,!!d),12);
  }
  const p=selected(q);
  for(const site of q.points){
    const [x,y,z]=site.point;
    dot(233+51*x,163+26*z-5*y,site===p?9:5,site===p?gold:cream,site===p?3:1.5);
  }
  text('OpenEar ZETA · CC BY 4.0',25,80,19,blue,242);
  text(p?two(p.place*100)+'%':'No path',343,83,21,gold,117);
  box(27,303,419,1);
  const scale=Math.max(1,level(live),d?level(d.before):0);
  const curve=(v,col)=>trace(Array.from(v,(a,i)=>[27+i*418/(v.length-1),302-a*46/scale]),col,2.5);
  if(d)curve(d.before,red);curve(live,mint);
  text('Base',25,329,20,blue);
  text('Atlas span',176,329,20,blue);
  text('Apex',391,329,20,blue);
}
function wave({box,text,trace},q,live,d){
  const scale=Math.max(.1,level(live),d?level(d.before):0);
  for(let i=0;i<=6;i++)box(28+i*70,101,1,194);
  for(let j=0;j<=4;j++)box(28,102+j*48,421,1,j===2?blue:grid);
  text('Frame response',28,82,22,cream,222);
  text('± '+two(scale)+' rel.',284,82,22,blue,160);
  function line(v,c,w){
    trace(Array.from(v,(a,i)=>[28+i*420/(v.length-1),198-a*94/scale]),c,w);
  }
  if(d)line(d.before,red,5);
  line(live,mint,3);
  text('0',26,324,22,blue);
  text('Frame bins',177,324,21,blue);
  text('95',423,324,22,blue,35);
}
function guides({box,text},id,m,item){
  box(18,64,733,271,panel);
  text(item?'Carrier seated':'Load a reference or PCB',38,119,34,cream,663);
  text(item?'Pull LOCK to engage the four terminals':id==='15-14'?
    'Lift SENSE from the tray and release on the turntable':'Bring SENSE from 15-14, REF, FLEX or your device',38,163,27,mint,675);
  text('01   Twist the model to index the adapter.',38,223,24,blue,664);
  text('02   SAVE a baseline. Choose N and press MUTE.',38,263,24,blue,667);
  text('03   Press A/B to compare. Release LOCK to move.',38,303,24,blue,671);
  text(m.saved?'Baseline #'+m.saved.n+'   '+m.saved.serial+'   ·   r'+m.saved.revision:'Awaiting first capture',21,372,24,cream,712);
  text('SYNTHETIC PREDICTION   /   RELATIVE UNITS',21,413,22,gold,723);
}
function sidebar({text,box},q,d,m,job){
  const {source,turn,gap,position,channel}=q.controls;
  box(473,55,282,284,panel);
  const info=instruments[q.id],input=q.signal;
  text(sources[source]+(input?'   '+input.origin+' #'+input.n:''),485,86,23,mint,148);
  text(turn*90+'°',668,86,24,blue,74);
  text(info.eye?'Y '+position*60+' µm':'Shift '+position*4.5+'%',485,119,21,cream,130);
  text('Gap '+gaps[gap]+' µm',618,119,21,cream,125);
  for(const c of q.channels){
    const active=c.n===channel,y=159+40*c.n,site= c.site==null?'—':String.fromCharCode(65+c.site);
    const color=c.status==='OK'?mint:c.status==='MUTE'?gold:red;
    if(active)box(480,y-25,268,36,'#305162');
    text('N'+(c.n+1)+'  '+site,488,y,23,active?gold:cream,67);
    text(c.clipped?'CLIP':c.status==='OK'&&c.input!=null?'CH '+(c.input+1):c.status,568,y,20,c.clipped?gold:color,90);
    text(two(c.level),683,y,21,cream,58);
    box(489,y+5,249,2,grid);box(489,y+5,Math.min(249,249*c.level),2,mint);
  }
  text(q.points.length+' sites   /   '+(q.image?'Image #'+q.image.n:'dry adapter'),486,322,21,blue,255);
  box(16,348,736,2);
  const unsupported=q.channels.some(c=>c.status==='BRIDGE');
  const message=unsupported?'Bridged nets · separate sites unavailable':source===3&&!q.signal?'Missing matching frame · change SOURCE':
    job?'Capturing '+Math.floor(100*job.progress)+'%    /    SAVE to cancel':
    d?'A #'+m.saved.n+' r'+m.saved.revision+'    B live r'+q.revision+'    /    Peak change '+d.peak.toFixed(3):
    m.saved?'A #'+m.saved.n+'   '+m.saved.serial+'  r'+m.saved.revision+'   /   MUTE then A/B to compare':
    'SAVE a baseline    /    select N, then MUTE';
  if(job)box(16,348,736*job.progress,4,mint);
  text(message,20,380,24,unsupported?red:mint,725);
  text('PREDICTION   /   RELATIVE',20,414,21,gold,304);
  text(d?info.mode==='field'?'Live minus saved':info.mode==='scan'?'Strip   /   signal change':'Coral   /   saved curve':
    info.mode==='scan'?'Strip   /   model signal':!info.eye?'Sieber et al. · OpenEar ZETA':'Synthetic retinal reference',364,414,21,blue,385);
}
export function monitor(canvas,id){
  const info=instruments[id],ctx=canvas.getContext('2d'),pen=tools(ctx);
  let stamp,previous,record;
  return (s,held)=>{
    const lab=s.lab.sensory,m=lab.stations[id],job=lab.running[id],item=loaded(s,id,held);
    const key=item&&identity(s,item);
    const signature=[s.history?.length,item,key?.serial,key?.revision,m.locked,m.turn,m.muted,
      m.channel,m.position,m.source,m.gap,m.compare,m.saved?.n,job?Math.floor(job.progress*30):-1].join('|');
    if(signature===stamp&&lab===previous)return record;
    previous=lab;stamp=signature;
    const {text,box}=pen;
    ctx.textAlign='left';ctx.textBaseline='alphabetic';
    box(0,0,768,432,bg);box(0,0,768,46,panel);
    text(id+'   /   '+info.name,14,32,28,cream,435);
    text(key?key.serial+'   ·   R'+key.revision:'EMPTY',480,32,26,blue,270);
    if(!m.locked||!item){
      guides(pen,id,m,item);record=null;
    }else{
      const q=job?.pending??recipe(s,id,item,m);
      const live=predict(q),delta=m.compare?difference(q,m.saved):null;
      ({field:heatmap,scan,spiral,wave})[info.mode](pen,q,live,delta,m.saved);
      sidebar(pen,q,delta,m,job);
      if(job)box(23+430*job.progress,57,2,276,mint);
      record=q;
    }
    canvas.refresh();
    return record;
  };
}
