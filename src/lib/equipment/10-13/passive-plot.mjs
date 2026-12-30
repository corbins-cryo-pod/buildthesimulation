// Original immutable synthetic trace only. Values are not resampled or fitted.
export function plotSpec(result,width=700){
 if(!result)return null;
 const w=Math.max(220,Math.min(700,Math.floor(width||700))),height=w<420?270:300,left=72,right=w-29,top=40,bottom=height-66;
 const t=result.trace.timeS,v=result.trace.voltageV.map(x=>x*1e6);
 if(t.length!==1001||v.length!==t.length||!v.every(Number.isFinite)||!t.every((x,i)=>x===i*.001))throw Error('Invalid fixed source trace');
 const low=Math.min(0,...v),high=Math.max(0,...v),lo=low===high?-1:low,hi=low===high?1:high;
 const tx=x=>left+x*(right-left),ty=y=>bottom-(y-lo)/(hi-lo)*(bottom-top);
 return {width:w,height,left,right,top,bottom,xTicks:[0,.5,1],yTicks:[lo,(lo+hi)/2,hi],points:t.map((x,i)=>({x:tx(x),y:ty(v[i]),timeS:x,voltageV:result.trace.voltageV[i]})),tx,ty};
}
const fmt=x=>x===0?'0':Number(x.toPrecision(4)).toString();
export function paintPlot(svg,result){
 const p=plotSpec(result,svg.getBoundingClientRect().width);svg.replaceChildren();if(!p)return;svg.setAttribute('viewBox','0 0 '+p.width+' '+p.height);
 const add=(tag,attrs={},txt)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));if(txt!==undefined)e.textContent=txt;svg.append(e);return e};
 add('title',{},'Original fixed synthetic depth-gradient and common-tone trace');add('desc',{},'Synthetic voltage in microvolts versus time in seconds. Not biological or measured data.');
 for(const y of p.yTicks){const Y=p.ty(y);add('line',{x1:p.left,x2:p.right,y1:Y,y2:Y,class:'nc-gridline'});add('text',{x:p.left-8,y:Y+5,'text-anchor':'end',class:'nc-tick'},fmt(y))}
 for(const x of p.xTicks){const X=p.tx(x);add('line',{x1:X,x2:X,y1:p.top,y2:p.bottom,class:'nc-gridline'});add('text',{x:X,y:p.bottom+24,'text-anchor':'middle',class:'nc-tick'},fmt(x))}
 add('path',{d:'M'+p.left+' '+p.top+' V'+p.bottom+' H'+p.right,class:'nc-axis',fill:'none'});
 add('text',{x:p.right,y:17,'text-anchor':'end',class:'nc-chart-label'},'Synthetic µV');
 add('text',{x:(p.left+p.right)/2,y:p.height-12,'text-anchor':'middle',class:'nc-chart-label'},'Synthetic time (s)');
 add('path',{d:p.points.map((x,i)=>(i?'L':'M')+x.x+' '+x.y).join(' '),class:'nc-trace',fill:'none','stroke-linejoin':'round','stroke-linecap':'round'});
}
