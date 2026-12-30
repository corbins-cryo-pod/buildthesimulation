// Archived source data only. Continuous piecewise-linear reconstruction; occupancy bands are half-open.
const NS="http://www.w3.org/2000/svg";
const make=(tag,attrs={},content=null)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(content!==null)n.textContent=content;return n};
const label=(x,y,t,cl="tick",anchor="start")=>make("text",{x,y,class:cl,"text-anchor":anchor},t);
export const readable=v=>Number.isFinite(v)?String(+v.toFixed(3)):"—";
export function archiveChart(svg,d){
 svg.replaceChildren(label(22,29,"Digitized chamber signal","heading"),label(618,29,d?d.kind==="tc"?"vol % CO₂":"°C":"—","heading","end"));
 if(!d){svg.append(label(320,190,"No recovered archive selection","heading","middle"));return}
 const k=d.kind==="tc"?"co2_pct":"temp_C",trace=d.traceAnalysis.chamber,vals=trace.map(r=>r[k]),lo=Math.min(...vals),hi=Math.max(...vals),span=hi-lo||1,ymin=Math.floor((lo-span*.08)*10)/10,ymax=Math.ceil((hi+span*.08)*10)/10;
 const L=94,R=610,T=52,B=263,X=t=>L+(R-L)*t/1800,Y=v=>B-(B-T)*(v-ymin)/(ymax-ymin);
 for(let i=0;i<=4;i++){const v=ymin+(ymax-ymin)*i/4,y=Y(v);svg.append(make("line",{x1:L,y1:y,x2:R,y2:y,class:"guide"}),label(L-10,y+5,readable(v),"tick","end"))}
 for(const ev of d.traceAnalysis.events)svg.append(make("rect",{x:X(ev.start_s),y:T,width:X(ev.end_s)-X(ev.start_s),height:B-T,class:"inferred"}));
 svg.append(make("line",{x1:L,y1:B,x2:R,y2:B,class:"axis"}),make("line",{x1:L,y1:T,x2:L,y2:B,class:"axis"}),make("polyline",{points:trace.map(r=>X(r.time_s)+","+Y(r[k])).join(" "),class:"trace","data-source":d.traceAnalysis.provenance.sourceFile}));
 for(const t of [0,300,600,900,1200,1500,1800])svg.append(label(X(t),B+26,String(t),"tick","middle"));
 svg.append(label(350,313,"Independent archive clock (s)","tick","middle"),label(17,342,"VIOS-A","tick"),label(17,373,"VIOS-B","tick"));
 d.traceAnalysis.samples.forEach((s,i)=>svg.append(make("rect",{x:X(s.enter_s),y:325+i*31,width:X(s.leave_s)-X(s.enter_s),height:21,class:i?"band-b":"band-a","data-sample":s.sampleId,"data-interval":"["+s.enter_s+","+s.leave_s+")"})));
 svg.append(make("line",{x1:X(d.cursorS),y1:T,x2:X(d.cursorS),y2:378,class:"cursor"}),make("circle",{cx:X(d.cursorS),cy:Y(d.reading[k]),r:5,class:"marker"}),label(320,408,"Shaded vertical band: inferred switch interval","tick","middle"));
}
