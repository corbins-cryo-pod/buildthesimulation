// Original ideal ADC output only; no interpolation or invented samples here.
const frame=width=>{const w=Math.max(220,Math.min(700,Math.floor(width||700)));return {width:w,height:w<420?270:300,left:74,right:w-28,top:39,bottom:w<420?205:235}};
const fmt=x=>x===0?'0':Number(x.toPrecision(4)).toString();
export function plotSpec(result,width=700){
 if(!result)return null;
 const b=frame(width),values=result.channels.flatMap(c=>c.samples),n=result.channels[0].samples.length;
 if(!values.length||!values.every(Number.isFinite)||!Number.isFinite(result.dtS)||result.dtS<=0||result.channels.some(c=>c.samples.length!==n))throw Error('Invalid nominal ADC display');
 const lo=Math.min(0,...values),hi=Math.max(0,...values),y0=lo===hi?-1:lo,y1=lo===hi?1:hi;
 const duration=(n-1)*result.dtS*1000,tx=i=>b.left+(n===1?0:i/(n-1))*(b.right-b.left),ty=v=>b.bottom-(v-y0)/(y1-y0)*(b.bottom-b.top);
 const xTicks=duration===0?[0]:[0,duration/2,duration],yTicks=[y0,(y0+y1)/2,y1];
 return {frame:b,duration,y0,y1,xTicks,yTicks,channels:result.channels.map(c=>({id:c.id,terminal:c.terminal,points:c.samples.map((v,i)=>({x:tx(i),y:ty(v),volts:v,over:c.overload[i]}))})),tx,ty};
}
export function paintPlot(svg,result){
 const d=plotSpec(result,svg.getBoundingClientRect().width);svg.replaceChildren();if(!d)return;const b=d.frame;
 svg.setAttribute('viewBox','0 0 '+b.width+' '+b.height);
 const ns='http://www.w3.org/2000/svg',add=(tag,attr={},txt)=>{const e=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attr))e.setAttribute(k,String(v));if(txt!==undefined)e.textContent=txt;svg.append(e);return e};
 add('title',{},'Ideal ADC input-referred voltage against elapsed milliseconds');add('desc',{},'Original ideal ADC codes converted to nominal volts. Hollow marks flag overload. No measured data.');
 for(const v of d.yTicks){const y=d.ty(v);add('line',{x1:b.left,y1:y,x2:b.right,y2:y,class:'pc-gridline'});add('text',{x:b.left-9,y:y+4,'text-anchor':'end',class:'pc-tick'},fmt(v))}
 for(const v of d.xTicks){const x=d.duration===0?b.left:b.left+v/d.duration*(b.right-b.left);add('line',{x1:x,y1:b.top,x2:x,y2:b.bottom,class:'pc-gridline'});add('text',{x,y:b.bottom+25,'text-anchor':'middle',class:'pc-tick'},fmt(v))}
 add('path',{d:'M'+b.left+' '+b.top+' V'+b.bottom+' H'+b.right,class:'pc-axis',fill:'none'});
 add('text',{x:b.right,y:16,'text-anchor':'end',class:'pc-chart-label'},'Input-referred V');
 add('text',{x:(b.left+b.right)/2,y:b.height-13,'text-anchor':'middle',class:'pc-chart-label'},'Elapsed time (ms)');
 d.channels.forEach((c,i)=>{
  add('path',{d:c.points.map((p,j)=>(j?'L':'M')+p.x+' '+p.y).join(' '),class:'pc-trace pc-trace-'+i,fill:'none','stroke-linejoin':'round','stroke-linecap':'round'});
  for(const p of c.points)if(p.over)add('rect',{x:p.x-2,y:p.y-2,width:4,height:4,class:'pc-overload',fill:'none'});
 });
}
