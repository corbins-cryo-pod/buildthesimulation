// Detached symbolic token allocation charts; no measured or physical quantities.
const ns='http://www.w3.org/2000/svg';
const e=(tag,attrs,text=null)=>{const n=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==null)n.textContent=text;return n};
export function chartGeometry(result){
 const cells=result.cells.map(c=>({x:29+c.i*22,y:46+c.j*22,w:20,h:20,kind:c.masked?'masked':c.units>0?'filled':c.selected?'planned':'empty',units:c.units}));
 const scale=192/276;return {cells,bars:[{label:'Budget',v:result.proposed,x:65,w:result.proposed*scale,y:64,kind:'budget'},{label:'Assigned',v:result.assigned,x:65,w:result.assigned*scale,y:132,kind:'assigned'},{label:'Remaining',v:result.unassigned,x:65,w:result.unassigned*scale,y:200,kind:'remaining'}]};
}
export function updateCharts(el,result,state){
 for(const id of ['plan','curve'])el(id).toggleAttribute('hidden',!result);
 const plan=el('plan-geometry'),curve=el('curve-geometry');plan.replaceChildren();curve.replaceChildren();
 if(!result){el('chart-note').textContent='No verified current fictional map.';return}
 const q=chartGeometry(result);
 for(const c of q.cells){plan.append(e('rect',{x:c.x,y:c.y,width:c.w,height:c.h,class:'cell-'+c.kind}));if(c.kind==='masked'||c.units>0)plan.append(e('text',{x:c.x+c.w/2,y:c.y+14,'text-anchor':'middle',class:'cell-value'},c.kind==='masked'?'X':c.units))}
 for(const b of q.bars){
  curve.append(e('rect',{x:b.x,y:b.y,width:b.w,height:20,class:'alloc-'+b.kind}));
  curve.append(e('text',{x:Math.min(291,b.x+b.w+7),y:b.y+15,'text-anchor':b.x+b.w+7>291?'end':'start'},b.v))
 }
 el('chart-note').textContent=state.applied?'Allocated '+result.assigned+' fictional tokens; all four masked cells remain open.':'Preview only; no tokens assigned. The complete budget remains in the tray.';
}
