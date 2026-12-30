// Nominal scientific plots derived only from the unchanged ideal electronic solver result.
export const dims=Object.freeze({width:700,height:300,left:96,right:680,top:40,bottom:237});
const frame=width=>{const w=Math.max(220,Math.min(700,Math.floor(width||700)));return w<420?{width:w,height:270,left:63,right:w-15,top:38,bottom:208}:w===700?dims:{width:w,height:300,left:78,right:w-20,top:40,bottom:237}};
const significant=v=>v===0?'0':Number(v.toPrecision(4)).toString();
const range=values=>{const lo=Math.min(...values),hi=Math.max(...values);return lo===hi?(lo===0?[-1,1]:[Math.min(0,lo*1.1),Math.max(0,hi*1.1)]):[lo,hi]};
export function plotSpec(result,width=700){
 const box=frame(width);
 if(!result)return null;
 const eis=result.configuration.mode==='eis',rows=result.points.map(p=>p.overload?null:eis?[p.reOhm,-p.imOhm]:[p.driveV,p.currentA*1e6]);
 const good=rows.filter(Boolean);
 if(good.some(p=>!p.every(Number.isFinite)))throw Error('Nonfinite nominal plot data');
 const labels=eis?{title:'Nyquist · ideal passive circuit',x:"Z′ (Ω)",y:"−Z″ (Ω)"}:{title:'Ideal capacitor · triangular field',x:'Nominal voltage (V)',y:'Nominal current (µA)'};
 if(!good.length)return {labels,rows,empty:true,frame:box};
 const [x0,x1]=range([0,...good.map(p=>p[0])]),[y0,y1]=range([0,...good.map(p=>p[1])]);
 const map=p=>[box.left+(p[0]-x0)/(x1-x0)*(box.right-box.left),box.bottom-(p[1]-y0)/(y1-y0)*(box.bottom-box.top)];
 const count=box.width<420?3:5,ticks=([lo,hi])=>Array.from({length:count},(_,i)=>lo+(hi-lo)*i/(count-1));
 return {labels,rows,frame:box,empty:false,domain:{x:[x0,x1],y:[y0,y1]},xTicks:ticks([x0,x1]),yTicks:ticks([y0,y1]),points:rows.map(p=>p&&map(p)),map};
}
export function paintPlot(svg,result){
 const d=plotSpec(result,svg.getBoundingClientRect().width);svg.replaceChildren();if(!d)return;
 svg.setAttribute('viewBox','0 0 '+d.frame.width+' '+d.frame.height);
 const ns='http://www.w3.org/2000/svg';
 const add=(tag,attrs={},txt)=>{const e=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(txt!==undefined)e.textContent=txt;svg.append(e);return e};
 add('title',{},d.labels.title);add('desc',{},'Predicted ideal electronic behavior. No measured instrument data.');
 if(d.empty){add('text',{x:d.frame.width/2,y:d.frame.height/2,'text-anchor':'middle',class:'pc-chart-label'},'All virtual points withheld');return}
 const {left,right,top,bottom,height}=d.frame;
 for(const v of d.yTicks){const y=d.map([d.domain.x[0],v])[1];add('line',{x1:left,y1:y,x2:right,y2:y,class:'pc-gridline'});add('text',{x:left-8,y:y+4,'text-anchor':'end',class:'pc-tick'},significant(v))}
 for(const v of d.xTicks){const x=d.map([v,d.domain.y[0]])[0];add('line',{x1:x,y1:top,x2:x,y2:bottom,class:'pc-gridline'});add('text',{x,y:bottom+18,'text-anchor':'middle',class:'pc-tick'},significant(v))}
 add('path',{d:'M'+left+' '+top+' V'+bottom+' H'+right,class:'pc-axis',fill:'none'});
 add('text',{x:right,y:22,'text-anchor':'end',class:'pc-chart-label'},d.labels.y);
 add('text',{x:(left+right)/2,y:height-16,'text-anchor':'middle',class:'pc-chart-label'},d.labels.x);
 let path='',pen=false;
 for(const p of d.points){if(!p){pen=false;continue}path+=(pen?' L':'M')+p[0]+' '+p[1];pen=true}
 if(path)add('path',{d:path,class:'pc-trace',fill:'none','stroke-linejoin':'round','stroke-linecap':'round'});
 const good=d.points.filter(Boolean);if(good.length===1)add('circle',{cx:good[0][0],cy:good[0][1],r:3,class:'pc-point'});
}
