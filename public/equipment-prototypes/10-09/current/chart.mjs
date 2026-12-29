// Passive fixed source presentation only. The canonical record never stores
// numerical waveform arrays, and alignment shifts labels, not sample positions.
const tick=(i,relative)=>i*.5-(relative?20:0);
export function graphPlan(w,h,relative){
 const compact=w<300,left=50,right=19,top=compact?82:62,bottom=h-60;
 return {left,right,top,bottom,width:w,height:h,x:i=>left+i/120*(w-left-right),y:v=>bottom-(v+.020)/.040*(bottom-top),tick:i=>tick(i,relative)}
}
export function drawChart(ctx,canvas,w,h,style,relative,event,baseline,count=121){
 const {left,top,bottom,x:X,y:Y,tick:time}=graphPlan(w,h,relative),ink=style.ink;
 ctx.save();ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.textAlign='left';ctx.textBaseline='alphabetic';
 ctx.fillStyle=style.bg;ctx.fillRect(0,0,w,h);ctx.fillStyle=ink;ctx.font='700 15px Century, sans-serif';ctx.fillText('Stored synthetic voltage',10,19);ctx.fillText('No hardware or live signal',10,39);
 ctx.save();ctx.textAlign='right';ctx.fillText('Voltage (mV)',w-10,w<300?59:39);ctx.restore();
 ctx.strokeStyle=style.grid;ctx.lineWidth=1;ctx.font='700 17px Century,sans-serif';
 for(const v of [-.020,-.010,0,.010,.020]){ctx.beginPath();ctx.moveTo(X(0),Y(v));ctx.lineTo(X(120),Y(v));ctx.stroke();ctx.fillStyle=ink;ctx.save();ctx.textAlign='right';ctx.fillText(String(Math.round(v*1000)),left-8,Y(v)+5);ctx.restore()}
 for(const i of [0,40,80,120]){ctx.beginPath();ctx.moveTo(X(i),top);ctx.lineTo(X(i),bottom);ctx.stroke();ctx.fillStyle=ink;ctx.save();ctx.textAlign='center';ctx.fillText(String(time(i)),X(i),bottom+20);ctx.restore()}
 ctx.font='700 15px Century,sans-serif';ctx.save();ctx.textAlign='center';ctx.fillText(relative?'Time relative to A-01 (ms)':'Native time (ms)',w/2,h-9);ctx.restore();
 const n=Math.max(1,Math.min(121,Math.floor(count)));
 function wave(q,color,dash){const vs=q.channels[0].samples;ctx.save();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(X(0),Y(vs[0]));for(let i=1;i<n;i++){ctx.lineTo(X(i),Y(vs[i-1]));ctx.lineTo(X(i),Y(vs[i]))}ctx.stroke();ctx.restore()}
 if(event.channels[0].id!=='A-01')wave(baseline,style.teal,[5,4]);
 wave(event,style.gold,[]);
 if(n>event.playback.markerIndex){const i=event.playback.markerIndex;ctx.save();ctx.strokeStyle=style.muted;ctx.lineWidth=1.5;ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(X(i),top);ctx.lineTo(X(i),bottom);ctx.stroke();ctx.restore();
  ctx.fillStyle=style.gold;ctx.beginPath();ctx.arc(X(i),Y(event.channels[0].samples[i]),3.5,0,Math.PI*2);ctx.fill()}
 ctx.restore()
}
