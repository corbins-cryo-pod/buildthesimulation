// Exact ideal interval geometry only. A responsive native SVG authored diagram,
// not a physical contact or clearance illustration.
const NS="http://www.w3.org/2000/svg";
export function intervalLayout(g,width){
 if(!Number.isFinite(width)||width<220||!g)return null;const W=width,L=28,R=18,y0=46,w=W-L-R;
 const x=v=>L+(v+90)/180*w,rect=([a,b])=>({x:x(a),width:x(b)-x(a)});
 const span=g.rodIntervalMm,bands=g.bandIntervalsMm,intersection=bands.map(([a,b])=>[Math.max(a,span[0]),Math.max(Math.max(a,span[0]),Math.min(b,span[1]))]);
 return {width:W,height:205,L,R,ticks:[-80,-40,0,40,80].map(v=>({value:v,x:x(v)})),rod:rect(span),bands:bands.map(rect),overlap:intersection.map(rect),axis:[x(-90),x(90)],unit:"mm",y0}
}
export function renderIntervalDiagram(svg,g,width){const l=intervalLayout(g,width);svg.replaceChildren();if(!l)return false;svg.setAttribute("viewBox","0 0 "+l.width+" "+l.height);svg.setAttribute("height",String(l.height));svg.setAttribute("aria-label","Fictional dry rod and gauge band intervals in millimetres, not physical contact.");
 const add=(tag,attrs,text)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;svg.append(e);return e};
 add("text",{x:8,y:17,class:"diagram-title"},"Dry interval geometry");add("text",{x:l.width-8,y:17,"text-anchor":"end",class:"diagram-text"},"mm");
 for(const t of l.ticks){add("line",{x1:t.x,y1:30,x2:t.x,y2:173,class:"diagram-grid"});add("text",{x:t.x,y:191,"text-anchor":"middle",class:"diagram-text",style:"font-weight:700"},String(t.value).replace("-","−"))}
 add("text",{x:8,y:39,class:"diagram-text"},"Solid drawing");add("rect",{...l.rod,y:49,height:22,class:g.fits?"diagram-rod":"diagram-rod-fail"});
 add("text",{x:8,y:89,class:"diagram-text"},"Fictional bands");for(const r of l.bands)add("rect",{...r,y:96,height:26,class:"diagram-band"});
 add("text",{x:8,y:138,class:"diagram-text"},"Interval overlap");for(const r of l.overlap)if(r.width>0)add("rect",{...r,y:145,height:23,class:"diagram-overlap"});
 add("line",{x1:l.axis[0],y1:173,x2:l.axis[1],y2:173,class:"diagram-axis"});return true
}
