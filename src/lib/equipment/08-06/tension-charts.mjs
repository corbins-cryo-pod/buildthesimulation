const ns='http://www.w3.org/2000/svg';
const point=([x,y])=>[160+22*x,220-28*y];
const curvePoint=(x,y)=>[48+x*120,232-y*58];
const coord=x=>String(Math.round(x*1e6)/1e6);
const path=points=>points.map((p,i)=>(i?'L':'M')+p.map(coord).join(' ')).join(' ');
const element=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));return e};
const line=(kind,a,b)=>element('path',{class:kind,d:path([a,b])});
const circle=(kind,p,r)=>element('circle',{class:kind,cx:coord(p[0]),cy:coord(p[1]),r});
const text=(p,t)=>{const e=element('text',{x:coord(p[0]),y:coord(p[1]),'text-anchor':'middle'});e.textContent=t;return e};
export function chartGeometry(s,result){
 const reference=point(result.reference),node=point(result.node),reaction=result.reaction,tip=[node[0]+reaction[0]*14,node[1]-reaction[1]*14];
 const v=[tip[0]-node[0],tip[1]-node[1]],length=Math.hypot(...v);
 const arrow=length>1e-10?path([node,tip])+' '+path([[tip[0]-v[0]*7/length+v[1]*4/length,tip[1]-v[1]*7/length-v[0]*4/length],tip,[tip[0]-v[0]*7/length-v[1]*4/length,tip[1]-v[1]*7/length+v[0]*4/length]]):null;
 return {reference,node,legs:result.legs.map(l=>({id:l.id,anchor:point(l.anchor),reference,current:node,loaded:l.extension>0})),reactionArrow:arrow,
  energy:path(result.curve.map(p=>curvePoint(p.displacement,p.energy))),resistance:path(result.curve.map(p=>curvePoint(p.displacement,p.axisResistance))),
  current:curvePoint(result.displacement,result.energy),currentResistance:curvePoint(result.displacement,result.axisResistance)}
}
export function updateCharts(el,result,state){
 const plan=el('plan'),curve=el('curve');for(const e of [plan,curve])e.toggleAttribute('hidden',!result);
 if(!result){
  el('plan-geometry').replaceChildren();
  for(const id of ['energy-path','resistance-path','current-line'])el(id).removeAttribute('d');
  for(const id of ['energy-dot','resistance-dot']){el(id).removeAttribute('cx');el(id).removeAttribute('cy')}
  el('chart-note').textContent='Current fictional geometry unavailable. No chart is inferred.';return
 }
 const g=chartGeometry(state,result),rows=[];
 for(const l of g.legs){const e=line('ten-reference',l.anchor,l.reference);e.dataset.anchor=l.id;rows.push(e)}
 for(const l of g.legs){const e=line(l.loaded?'ten-leg ten-loaded':'ten-leg ten-rest',l.anchor,l.current);e.dataset.anchor=l.id;rows.push(e)}
 rows.push(circle('ten-reference-circle',g.reference,10));
 for(const l of g.legs){rows.push(circle('ten-anchor',l.anchor,7));rows.push(text([l.anchor[0],l.anchor[1]+26],l.id))}
 if(g.reactionArrow)rows.push(element('path',{class:'ten-reaction',d:g.reactionArrow}));
 rows.push(circle('ten-node',g.node,7));rows.push(text([g.node[0],g.node[1]-17],'NODE'));
 el('plan-geometry').replaceChildren(...rows);
 el('energy-path').setAttribute('d',g.energy);el('resistance-path').setAttribute('d',g.resistance);
 el('current-line').setAttribute('d',path([[g.current[0],58],[g.current[0],232]]));
 for(const [id,pt]of [['energy-dot',g.current],['resistance-dot',g.currentResistance]]){el(id).setAttribute('cx',coord(pt[0]));el(id).setAttribute('cy',coord(pt[1]))}
 el('chart-note').textContent='Dimensionless idealized energy and restoring reaction. No measured force, failure threshold, or cartridge calibration.'
}
