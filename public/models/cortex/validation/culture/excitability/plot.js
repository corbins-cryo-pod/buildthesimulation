// One time axis for the recorded and simulated membrane voltages.
export const names={recording:'Human cell',original:'Original cable',delay:'Fitted cable',adapt:'Adaptation only',native:'Allen replay'};
const grid='#294751',muted='#a5c0c6',ink='#f7f2e5',dark='#0a1b22';
const color={recording:'#80efd2',original:'#ff9982',native:'#bfa9ff',adapt:'#99ceff',delay:'#ffd082'};
export function windowFor(row, mode) {
  const brief=row.duration===3;
  if(mode==='full')return [-row.start,row.duration+row.tail];
  if(mode==='spike'){
    const t=row.scores.recording.events[0]??(brief?3:100);
    return [Math.max(-row.start,t-3),Math.min(t+5,row.duration+row.tail)];
  }
  return brief?[-1,13]:[-20,1020];
}
export function unroll(row,archive,curves) {
  if(archive.sweep!==row.sweep||archive.specimen!==row.specimen||archive.offset!==row.offset)throw Error('Sweep mismatch');
  const out={recording:archive.raw.map(v=>v+row.offset),native:archive.native};
  for(const k of ['original','adapt','delay'])out[k]=curves[k].map(v=>v*.01);
  for(const v of Object.values(out))if(v.length!==Math.round((row.start+row.duration+row.tail)/row.sampleMs)+1 || !v.every(Number.isFinite))throw Error('Incomplete voltage series');
  return out;
}
export function plot(ctx,W,H,row,traces,model,t,mode='step',movie=false) {
  const small=W<610, L=small?39:62,R=W-(small?14:35),upper=small?46:51;
  const height=(H-upper-38)/3,[from,to]=windowFor(row,mode),dt=row.sampleMs;
  const id=t=>Math.min(traces.recording.length-1,Math.max(0,Math.round((row.start+t)/dt)));
  const x=v=>L+(R-L)*(v-from)/(to-from);
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const text=(v,x,y,size,c=ink,align='left',font='Mono')=>{
    ctx.fillStyle=c;ctx.textAlign=align;ctx.font=size+'px '+font+', monospace';ctx.fillText(v,x,y);
  };
  const line=(x,y,X,Y,c,w=1)=>{
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();
  };
  rect(0,0,W,H,dark);
  const a=x(Math.max(0,from)),b=x(Math.min(row.duration,to));
  const micro=small?11:movie?16:13, body=small?15:movie?22:18;
  text('mV',L-9,upper-16,micro,muted,'right');
  line(L,upper-14,R,upper-14,grid,1.5);
  if(a<b)rect(a,upper-19,b-a,6,'#8fbdce');
  text((row.amp>0?'+':'')+row.amp+' pA  ×  '+row.duration+' ms',L,19,micro,'#bde4ed');
  text(t.toFixed(row.duration===3||mode==='spike'?2:1)+' ms',R,19,micro,ink,'right');
  let ticks=[];
  const step=(to-from)/(small?4:7);
  const gap=[.2,.5,1,2,3,5,10,15,20,25,50,100,150,200,250,300,500].find(n=>n>=step)||500;
  for(let val=Math.ceil(from/gap)*gap;val<=to+.0001;val+=gap)ticks.push(val);
  for(let j=0;j<3;j++){
    const key=['recording','original',model][j], s=row.scores[key],c=color[key];
    const y0=upper+j*height+body+10,y1=upper+(j+1)*height-10;
    const y=v=>y1-(v+100)*(y1-y0)/150;
    const ev=s.events, n=ev.filter(q=>q<=t).length;
    text(names[key],L,y0-9,body,c,'left','Lab');
    const str=(ev.length?n+' of '+ev.length+(ev.length===1?' spike':' spikes'):'0 spikes')+((movie||small)?'':'   '+traces[key][id(t)].toFixed(1)+' mV');
    text(str,R,y0-9,micro,c,'right');
    rect(L,y0,R-L,y1-y0,'#0d242c');
    if(a<b)rect(a,y0,b-a,y1-y0,'#112e37');
    for(let k of ticks)line(x(k),y0,x(k),y1,grid);
    for(const v of [0,-80]){
      line(L,y(v),R,y(v),grid);text(v.toString(),L-7,y(v)+4,micro,muted,'right');
    }
    ctx.save();
    ctx.beginPath();ctx.rect(L,y0,R-L,y1-y0);ctx.clip();
    ctx.beginPath();ctx.lineJoin='round';
    const v=traces[key];
    for(let i=id(from);i<=id(to);i++){
      const px=x(i*dt-row.start),py=y(v[i]);if(i===id(from))ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.strokeStyle=c;ctx.globalAlpha=.26;ctx.lineWidth=small?1.15:movie?2.7:1.85;ctx.stroke();
    ctx.globalAlpha=1;ctx.save(); // Keep future samples visible as a faint reference.
    ctx.beginPath();ctx.rect(L,y0,x(t)-L,y1-y0);ctx.clip();
    ctx.beginPath();
    for(let i=id(from);i<=id(t);i++){
      const px=x(i*dt-row.start),py=y(v[i]);if(i===id(from))ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.stroke();ctx.restore();
    for(const u of ev)if(u>=from&&u<=to)rect(x(u)-2,y0,4,6,u<=t?c:'#52717b');
    line(x(t),y0,x(t),y1,'#d8f1f1',1.1);
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(x(t),y(v[id(t)]),small?3.2:5,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  for(let v of ticks)text(String(+v.toFixed(1)),x(v),H-22,micro,muted,'center');
  text('Time from current onset (ms)',(L+R)/2,H-4,micro,muted,'center');
}
