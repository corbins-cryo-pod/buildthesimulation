// Exact fixed-view SVG mapping for the fictional coupon. Exported for independent source tests.
export const planPoint=([x,y])=>[160+x*.029,132-y*.029];
export const profilePoint=(t,z)=>[40+t*244,212-z*.30];
const path=(rows,mapper)=>rows.map((p,i)=>{const q=mapper(p,i);return (i?'L':'M')+q.map(v=>String(+v.toFixed(6))).join(' ')}).join(' ');
export function chartGeometry(result){
 const plan=result.wires.map(w=>({id:w.id,eligible:w.eligible,overlap:w.overlap,d:path(w.path,p=>planPoint(p))}));
 const pads=result.pads.map(p=>({id:p.id,xy:planPoint(p.position)}));
 const a=planPoint(result.fixture.min),b=planPoint(result.fixture.max);
 const r=result.radius,ex=planPoint([result.fixture.min[0]-r,result.fixture.max[1]+r]),ey=planPoint([result.fixture.max[0]+r,result.fixture.min[1]-r]);
 const fixture=[a[0],b[1],b[0]-a[0],a[1]-b[1]],expanded=[ex[0],ex[1],ey[0]-ex[0],ey[1]-ex[1]];
 const w=result.selected,profile=path(w.path,(p,i)=>profilePoint(i/(w.path.length-1),p[2]));
 let band=null;
 if(w.interval){const [lo,hi]=w.interval,[x,y]=profilePoint(lo,result.fixture.max[2]+r),[X,Y]=profilePoint(hi,result.fixture.min[2]-r);band=[x,y,X-x,Y-y]}
 return {plan,pads,fixture,expanded,profile,band};
}
const ns='http://www.w3.org/2000/svg';
function setRect(e,v){for(const [i,k]of ['x','y','width','height'].entries())e.setAttribute(k,String(v[i]))}
export function updateCharts(el,result,state){
 const plan=el('plan'),profile=el('profile'),show=!!result;
 for(const e of [plan,profile])e.toggleAttribute('hidden',!show);
 if(!show){el('chart-note').textContent='No verified plan to display.';return}
 const g=chartGeometry(result);
 setRect(el('plan-fixture'),g.fixture);setRect(el('plan-expanded'),g.expanded);
 for(const row of g.plan){const p=el('plan-'+row.id);p.setAttribute('d',row.d);p.dataset.pathStatus=row.overlap?'overlap':'clear';p.dataset.selected=String(row.id===state.selected)}
 el('plan-pads').replaceChildren(...g.pads.map(row=>{const a=document.createElementNS(ns,'g'),q=document.createElementNS(ns,'circle'),t=document.createElementNS(ns,'text');q.setAttribute('cx',row.xy[0]);q.setAttribute('cy',row.xy[1]);q.setAttribute('r','4');q.setAttribute('class','loop-pad');t.setAttribute('x',row.xy[0]+(row.id.startsWith('D')?-8:8));t.setAttribute('y',row.xy[1]<48?row.xy[1]+16:row.xy[1]-7);t.setAttribute('text-anchor',row.id.startsWith('D')?'end':'start');t.textContent=row.id;a.append(q,t);return a}));
 el('profile-path').setAttribute('d',g.profile);el('profile-path').dataset.pathStatus=result.selected.overlap?'overlap':'clear';
 const band=el('profile-band');band.style.display=g.band?'':'none';if(g.band)setRect(band,g.band);
 el('profile-title').textContent=state.selected+' · virtual section';
 el('chart-note').textContent='Geometric plan only. Solid rectangle: fictional tab; dashed: radius-expanded keep-out. Section band exists only over the horizontal slab intersection.';
}
