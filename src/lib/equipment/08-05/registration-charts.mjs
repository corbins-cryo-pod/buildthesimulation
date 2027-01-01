const ns='http://www.w3.org/2000/svg';
const point=([x,y])=>[160+8.5*x,144-8.5*y];
const curvePoint=(x,y)=>[38+(x+12)*10.25,211-y*162];
const coord=x=>String(Math.round(x*1e6)/1e6);
const path=points=>points.map((p,i)=>(i?'L':'M')+p.map(coord).join(' ')).join(' ');
const line=(id,a,b)=>{const e=document.createElementNS(ns,'path');e.setAttribute('class',id);e.setAttribute('d',path([a,b]));return e};
function circle(kind,x,y,r){const e=document.createElementNS(ns,'circle');for(const [k,v]of Object.entries({class:kind,cx:coord(x),cy:coord(y),r}))e.setAttribute(k,String(v));return e}
function label(x,y,text,anchor='middle'){const e=document.createElementNS(ns,'text');e.setAttribute('x',coord(x));e.setAttribute('y',coord(y));e.setAttribute('text-anchor',anchor);e.textContent=text;return e}
export function chartGeometry(s,result){
 const selected=result.source.find(p=>p.id===s.selected),a=point(selected.xy);
 return {
  source:result.source.map(p=>({id:p.id,xy:point(p.xy)})),
  target:result.target.map(p=>({id:p.id,xy:point(p.xy)})),
  links:result.target.map(p=>({id:p.id,from:a,to:point(p.xy),nearest:result.selected.nearest.includes(p.id)})),
  paired:path(result.curve.map(p=>curvePoint(p.x,p.pairedMean))),
  off:path(result.curve.map(p=>curvePoint(p.x,p.largestOffPair))),
  current:curvePoint(s.x,result.pairedMean),
  currentOff:curvePoint(s.x,result.largestOffPair)
 }
}
export function updateCharts(el,result,state){
 const plan=el('plan'),curve=el('curve');for(const e of [plan,curve])e.toggleAttribute('hidden',!result);
 if(!result){
  for(const id of ['links','source-points','receiver-points'])el(id).replaceChildren();
  for(const id of ['mean-path','off-path','current-line'])el(id).removeAttribute('d');
  for(const id of ['mean-dot','off-dot']){el(id).removeAttribute('cx');el(id).removeAttribute('cy')}
  el('chart-note').textContent='Current geometry unavailable. No chart is inferred.';return
 }
 const g=chartGeometry(state,result);
 el('links').replaceChildren(...g.links.map(q=>{const e=line(q.nearest?'reg-link reg-near':'reg-link',q.from,q.to);e.dataset.target=q.id;e.dataset.nearest=String(q.nearest);return e}));
 el('source-points').replaceChildren(...g.source.map(p=>{const a=document.createElementNS(ns,'g'),[x,y]=p.xy;const marker=circle('reg-source'+(p.id===state.selected?' reg-selected':''),x,y,6);a.dataset.id=p.id;a.append(line('reg-leader',[x,43],[x,y-7]),marker,label(x,35,'S '+p.id));return a}));
 el('receiver-points').replaceChildren(...g.target.map(p=>{const a=document.createElementNS(ns,'g'),[x,y]=p.xy;a.dataset.id=p.id;a.append(line('reg-leader',[x,y+4],[x,251]),circle('reg-target',x,y,3.5),label(x,269,'R '+p.id));return a}));
 el('mean-path').setAttribute('d',g.paired);el('off-path').setAttribute('d',g.off);
 el('current-line').setAttribute('d',path([[g.current[0],49],[g.current[0],211]]));
 for(const [id,pt]of [['mean-dot',g.current],['off-dot',g.currentOff]]){el(id).setAttribute('cx',coord(pt[0]));el(id).setAttribute('cy',coord(pt[1]))}
 el('chart-note').textContent='Pair scores are independent, unitless geometry comparisons. Not measured power or a probability distribution.'
}
