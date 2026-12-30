import {thermal} from "./state.mjs";
const NS="http://www.w3.org/2000/svg";
const node=(root,tag,attrs,text)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;root.append(e);return e};
const txt=(s,x,y,t,c="small",align="start")=>node(s,"text",{x,y,class:c,"text-anchor":align},t);
export function gaugePlot(s,fit,selected){s.replaceChildren();txt(s,20,33,"Centered dry cross-section","titleline");txt(s,578,33,"mm","small","end");if(!selected){txt(s,300,175,"No recovered carrier","titleline","middle");return}
 const x=300,y=184,R=113,scale=R/11,{widthMm:w,heightMm:h}=selected;
 node(s,"circle",{cx:x,cy:y,r:R,class:"fit-circle"});node(s,"path",{d:`M${x-R-15} ${y}H${x+R+15} M${x} ${y-R-15}V${y+R+15}`,class:"guide"});
 node(s,"rect",{x:x-w*scale/2,y:y-h*scale/2,width:w*scale,height:h*scale,class:"fit-shape"});
 node(s,"path",{d:`M${x-w*scale/2} ${y+h*scale/2}L${x+w*scale/2} ${y-h*scale/2}`,class:"line"});
 txt(s,20,320,"Mock Ø22");txt(s,578,320,w+" × "+h,"small","end");txt(s,300,352,fit?fit.result.outcome.toUpperCase():"Not checked","titleline","middle")
}
export function traceGeometry(c){const r=thermal(c),maxT=Math.max(1,r.durationMs),maxD=Math.max(1000,c.stimulusMilliC);return {report:r,x:p=>82+496*p/maxT,y:v=>264-192*v/maxD,maxT,maxD}}
export function thermalPlot(s,c,report){s.replaceChildren();txt(s,20,33,"Hypothetical ΔT","titleline");txt(s,578,33,"°C","small","end");if(!c){txt(s,300,165,"No recovered teaching trace","titleline","middle");return}
 const q=traceGeometry(c),{x,y,maxT,maxD}=q;
 for(let i=0;i<=4;i++){const v=maxD*i/4,py=y(v);node(s,"line",{x1:82,x2:578,y1:py,y2:py,class:"axis"});txt(s,72,py+7,(v/1000).toFixed(2),"small","end")}
 if(q.report.durationMs===0){node(s,"circle",{cx:x(0),cy:y(0),r:5,class:"start"});txt(s,330,161,"Zero duration · no exposure","small","middle");txt(s,82,292,"0","small","middle")}
 else{for(let i=0;i<=4;i++){const v=maxT*i/4,px=x(v);node(s,"line",{x1:px,x2:px,y1:264,y2:270,class:"axis"});txt(s,px,i===4?293:293,(v/1000).toFixed(2),"small",i===0?"start":i===4?"end":"middle")}
 node(s,"polyline",{points:q.report.trace.map(p=>x(p.ms)+","+y(p.milliC)).join(" "),class:"line"});for(const p of q.report.trace)node(s,"circle",{cx:x(p.ms),cy:y(p.milliC),r:4,class:"start"})}
 txt(s,330,325,"Time (s)","small","middle");txt(s,20,354,report?"Current arithmetic replay":"Applied teaching input · not replayed","small")
}
