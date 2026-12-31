// SVG documentary and normalized graph plates. All numeric geometry derives from the exact report.
const NS='http://www.w3.org/2000/svg',good=Number.isFinite;
function svg(doc,tag,attrs={},content=null){
 const e=doc.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs)){if(typeof v==='number'&&!good(v))throw Error('Nonfinite plate coordinate');e.setAttribute(k,String(v))}
 if(content!==null)e.textContent=String(content);return e
}
const F=n=>Number(n.toPrecision(4)).toString(),P=n=>Number(n.toFixed(3)).toFixed(3);
const line=(x1,y1,x2,y2,extra={})=>({x1,y1,x2,y2,...extra});
const luminance=c=>c.map(x=>{const n=x/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4}).reduce((a,b,i)=>a+b*[.2126,.7152,.0722][i],0);
export function cellColor(v,dark){
 if(!Number.isFinite(v)||v<0||v>1)throw Error('Invalid normalized cell');
 const lo=dark?[51,47,41]:[239,230,211],hi=dark?[220,177,102]:[142,85,34],c=lo.map((x,i)=>Math.round(x+(hi[i]-x)*v)),l=luminance(c);
 return {bg:'rgb('+c.join(',')+')',fg:(l+.05)/.05>=1.05/(l+.05)?'#000':'#fff'}
}
export function renderPlates({projection,network,trace},r,dark){
 const doc=projection.ownerDocument;for(const e of [projection,network,trace])e.replaceChildren();
 const add=(parent,tag,attrs,content=null)=>parent.appendChild(svg(doc,tag,attrs,content));
 const text=(parent,x,y,content,attrs={})=>add(parent,'text',{x,y,...attrs},content);
 const mark=(parent,x,y,w,h,attrs={})=>add(parent,'rect',{x,y,width:w,height:h,...attrs});
 const stroke=(parent,x,y,X,Y,attrs={})=>add(parent,'line',line(x,y,X,Y,attrs));
 // Absolute common plate scale: source card 40x30 occupies 180x135 drawing units in both fixed views.
 const cardCenters=[162,478];
 r.original.cards.forEach((c,i)=>{
  const x=cardCenters[i],w=c.displaySizeMm[0]*4.5,h=c.displaySizeMm[1]*4.5,y=176;
  text(projection,x,48,i?'Far card':'Near card',{'text-anchor':'middle'});
  mark(projection,x-w/2,y-h/2,w,h,{class:'card-shape'});
  stroke(projection,x-w/2,270,x+w/2,270,{class:'measure'});
  stroke(projection,x-w/2,258,x-w/2,282,{class:'measure'});
  stroke(projection,x+w/2,258,x+w/2,282,{class:'measure'});
  text(projection,x,313,F(c.displaySizeMm[0])+' × '+F(c.displaySizeMm[1])+' mm',{'text-anchor':'middle'});
 });
 // Identical six abstract zone nodes plus one specimen node, not spatial oven geometry.
 for(const [i,m]of r.thermal.comparison.entries()){
  const y0=20+i*235;const vals=m.current.values;const names=['A','B','C','D','E','F','S'];
  text(network,15,y0+30,m.mode==='weak'?'Weak exchange':'Strong exchange',{class:'plate-head'});
  const pos=[[104,84],[244,84],[384,84],[104,160],[244,160],[384,160],[536,160]].map(([x,y])=>[x,y+y0]);
  const top=m.topology;
  for(const q of top.links){const [a,b]=[pos[q.a],pos[q.b]];stroke(network,a[0],a[1],b[0],b[1],{class:q.a===5&&q.b===6?'specimen-link':'exchange-link','stroke-width':q.g===1/16?3:6})}
  for(const q of top.reservoirLinks){const [x,y]=pos[q.i];stroke(network,12,y,x,y,{class:'reservoir-link','stroke-width':5});add(network,'path',{d:'M 38 '+(y-8)+' L 50 '+y+' L 38 '+(y+8),class:'reservoir-arrow'})}
  vals.forEach((v,j)=>{
   const[x,y]=pos[j],color=cellColor(v,dark);mark(network,x-49,y-32,98,64,{fill:color.bg,stroke:'var(--rule)','stroke-width':2,rx:2});
   text(network,x,y-4,names[j],{'text-anchor':'middle',fill:color.fg,class:'cell-label'});text(network,x,y+24,P(v),{'text-anchor':'middle',fill:color.fg,class:'cell-label'});
  });
 }
 // Fixed normalized axes even if the shown record ends at step zero; four independent model traces.
 const x=n=>78+n*16.6,y=v=>286-v*246;
 for(const tick of [0,.5,1]){
  stroke(trace,x(0),y(tick),x(32),y(tick),{class:'gridline'});
  text(trace,66,y(tick)+9,tick.toFixed(1),{'text-anchor':'end'});
 }
 for(const tick of [0,8,16,24,32]){
  stroke(trace,x(tick),y(0),x(tick),y(1),{class:'gridline'});
  text(trace,x(tick),325,tick,{'text-anchor':'middle'});
 }
 stroke(trace,x(0),y(0),x(32),y(0),{class:'axis'});
 stroke(trace,x(0),y(0),x(0),y(1),{class:'axis'});
 for(const m of r.thermal.comparison)for(const [key,kind]of [['zoneMean','mean'],['specimen','specimen']]){
  const d=m.trace.map((q,i)=>(i?'L ':'M ')+x(q.step)+' '+y(q[key])).join(' ');
  add(trace,'path',{d,class:'series-'+m.mode+' '+kind,fill:'none', 'stroke-width':kind==='mean'?4:6,'stroke-dasharray':kind==='mean'?'10 7':'none'});
  add(trace,'circle',{cx:x(m.current.step),cy:y(m.current[key]),r:5,class:'point-'+m.mode});
 }
 stroke(trace,x(r.thermal.step),y(0),x(r.thermal.step),y(1),{class:'cursor','stroke-dasharray':'3 5'});
}
