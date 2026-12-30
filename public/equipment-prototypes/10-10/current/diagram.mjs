// Finite original counter replay. No interpolation, recording, or acquired data.
const NS="http://www.w3.org/2000/svg";
export function counterLayout(r,width){
 if(!r||r.samples.length!==16||!Number.isFinite(width)||width<220)return null;
 const W=Math.floor(width),H=280,L=28,R=24,cell=(W-L-R)/16,x=i=>L+(i+.5)*cell;
 const bands=[{id:"A",top:44,bottom:104,min:0,max:15},{id:"B",top:145,bottom:205,min:100,max:115}];
 const y=(v,b)=>b.bottom-(v-b.min)/(b.max-b.min)*(b.bottom-b.top);
 const traces=bands.map((b,k)=>{const segments=[];let segment=[];for(const [i,s] of r.samples.entries()){if(s.valuesMv===null){if(segment.length)segments.push(segment);segment=[]}else segment.push({counter:s.counter,x:x(i),y:y(s.valuesMv[k],b),value:s.valuesMv[k]})}if(segment.length)segments.push(segment);return {...b,segments}});
 const gaps=r.gaps.map(g=>({start:g.counterStart,end:g.counterEnd,x:L+(g.counterStart-r.clock.firstCounter)*cell,width:g.missingSampleCount*cell}));
 const marker=r.markers.map(m=>({counter:m.counter,x:x(m.zeroBasedSample)}));
 return {W,H,L,R,cell,traces,gaps,marker,ticks:(W<300?[0,8,15]:[0,4,8,12,15]).map(i=>({counter:r.clock.firstCounter+i,x:x(i)}))}
}
export function renderCounterDiagram(svg,r,width){
 svg.replaceChildren();const l=counterLayout(r,width);if(!l)return false;svg.setAttribute("viewBox","0 0 "+l.W+" "+l.H);svg.setAttribute("height",String(l.H));svg.setAttribute("aria-label","Synthetic ordered A and B millivolt ramps, missing samples remain absent and marker retains its original counter.");
 const add=(tag,attrs,text)=>{const o=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))o.setAttribute(k,String(v));if(text!==undefined)o.textContent=text;svg.append(o);return o};
 const text=(x,y,s,cls="plot-text",anchor="start")=>add("text",{x,y,class:cls,"text-anchor":anchor},s);
 text(8,18,"Original counter replay","plot-title");text(8,38,"A · 0–15 mV");text(8,139,"B · 100–115 mV");
 for(const t of l.traces){
  for(const g of l.gaps)add("rect",{class:"gap-zone",x:g.x,y:t.top,width:g.width,height:t.bottom-t.top});
  for(const f of [0,.5,1])add("line",{class:"plot-grid",x1:l.L,x2:l.W-l.R,y1:t.top+f*(t.bottom-t.top),y2:t.top+f*(t.bottom-t.top)});
  for(const m of l.marker)add("line",{class:"marker-line",x1:m.x,x2:m.x,y1:t.top,y2:t.bottom});
  for(const seg of t.segments){add("polyline",{class:"channel-"+t.id,points:seg.map(v=>v.x+","+v.y).join(" ")});for(const v of seg)add("circle",{class:"dot-"+t.id,cx:v.x,cy:v.y,r:2.4})}
 }
 add("line",{class:"plot-axis",x1:l.L,x2:l.W-l.R,y1:211,y2:211});
 for(const v of l.ticks)text(v.x,231,String(v.counter),"plot-tick","middle");
 text(l.W/2,251,"Original sample counter","plot-text","middle");text(l.W/2,270,"Marker 1010 · 0.010 s","plot-text","middle");
 return true
}
