import {points} from './point-ledger.mjs';
export const plot=Object.freeze({width:420,height:390,x0:50,y0:315,scale:25});
export const plotX=x=>plot.x0+plot.scale*x;
export const plotY=y=>plot.y0-plot.scale*y;
const NS='http://www.w3.org/2000/svg';
const make=(tag,attrs={},text)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n};
const item=(className,attrs={})=>({'class':className,...attrs});
export function drawPlot(svg,report,selected){
 const focused=document.activeElement?.closest?.("[data-point]");const focusId=focused?.parentElement===svg?focused.dataset.point:null;
 const children=[];
 children.push(make('rect',item('point-plot-paper',{x:0,y:0,width:420,height:390})));
 for(let i=0;i<=12;i+=3){
  const x=plotX(i),y=plotY(i);
  children.push(make('line',item('point-grid',{x1:x,y1:plotY(0),x2:x,y2:plotY(12)})),make('line',item('point-grid',{x1:plotX(0),y1:y,x2:plotX(12),y2:y})));
  children.push(make('text',item('point-axis',{'text-anchor':'middle',x,y:343}),i),make('text',item('point-axis',{'text-anchor':'end',x:43,y:y+6}),i));
 }
 const a=report.left,b=report.right;
 for(const [slot,g]of [['a',a],['b',b]])children.push(make('rect',item('point-gate-'+slot,{x:plotX(g.x0),y:plotY(g.y1),width:(g.x1-g.x0)*plot.scale,height:(g.y1-g.y0)*plot.scale,'aria-hidden':'true'})));
 const groups=new Map();
 for(const p of report.rows){const k=p.x+','+p.y;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p)}
 for(const g of groups.values()){
  const p=g.find(q=>q.id===selected)||g[0],klass=p.a?(p.b?'both':'a'):(p.b?'b':'neither'),active=g.some(q=>q.member);
  const group=make('g',{'data-point':p.id,'role':'button','tabindex':'0','aria-label':g.map(q=>q.id).join(' and ')+' at '+p.x+', '+p.y+'; '+p.classification});
  group.append(make('circle',item('point-marker point-'+klass+(active?' point-member':''),{cx:plotX(p.x),cy:plotY(p.y),r:6.5})));
  if(g.length>1)group.append(make('circle',item('point-coincident',{cx:plotX(p.x),cy:plotY(p.y),r:9.5})));
  if(g.some(q=>q.id===selected))group.append(make('circle',item('point-selected',{cx:plotX(p.x),cy:plotY(p.y),r:12})));
  children.push(group);
 }
 children.push(make('text',item('point-axis',{'text-anchor':'middle',x:200,y:374}),'Drawing X'),make('text',item('point-axis',{x:6,y:24}),'Y'));
 svg.replaceChildren(...children);
 if(focusId){const group=Array.from(svg.children).find(n=>n.getAttribute?.("data-point")===focusId);group?.focus?.({preventScroll:true})}
}
