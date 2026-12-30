// Native vector chart geometry. No measured fluid, pressure, flow or equipment output.
const N="http://www.w3.org/2000/svg",make=(n,a={},text=null)=>{const o=document.createElementNS(N,n);for(const [k,v] of Object.entries(a))o.setAttribute(k,String(v));if(text!==null)o.textContent=text;return o};
const text=(x,y,t,cls="",anchor="start")=>make("text",{x,y,class:cls,"text-anchor":anchor},t);
export const readable=v=>Number.isFinite(v)?Number(v.toFixed(4)).toString():"—";
export const tickVolume=v=>Number(v.toFixed(1)).toString();
export function cardChart(svg,c){
 svg.replaceChildren(text(30,38,"Immutable original rectangle","heading"),text(610,38,"mm","tick","end"));
 if(!c){svg.append(text(320,185,"No recovered selection","heading","middle"));return}
 const k=10.2,cx=320,cy=176,rect=(w,h,cls)=>make("rect",{x:cx-w*k/2,y:cy-h*k/2,width:w*k,height:h*k,class:cls});
 svg.append(rect(c.openingMm[0],c.openingMm[1],"guide"),rect(c.sectionMm[0],c.sectionMm[1],c.status==="interference"?"card-rect card-interference":"card-rect"),text(320,305,c.sectionMm.join(" × ")+" mm · "+c.status,"heading","middle"),text(320,335,"Dashed nominal: 28 × 17 mm","tick","middle"));
}
export function geometryChart(svg,g){
 svg.replaceChildren(text(28,38,"Ideal geometric volume","heading"),text(612,38,"mm³","tick","end"));
 if(!g){svg.append(text(320,184,"No recovered geometry","heading","middle"));return}
 const L=116,R=600,T=72,B=286,total=g.initial.mm3,px=x=>L+(R-L)*x/g.lengthUm,py=v=>B-(B-T)*v/total;
 for(const f of [0,.5,1]){const y=py(total*f);svg.append(make("line",{x1:L,y1:y,x2:R,y2:y,class:"guide"}),text(L-9,y+7,tickVolume(total*f),"tick","end"))}
 svg.append(make("line",{x1:L,y1:T,x2:L,y2:B,class:"axis"}),make("line",{x1:L,y1:B,x2:R,y2:B,class:"axis"}));
 for(const u of [0,g.lengthUm/2,g.lengthUm])svg.append(text(px(u),B+28,readable(u/1000),"tick","middle"));
 svg.append(text(358,345,"Virtual displacement (mm)","tick","middle"),make("line",{x1:L,y1:B,x2:R,y2:T,class:"swept"}),make("line",{x1:L,y1:T,x2:R,y2:B,class:"remaining"}),make("line",{x1:px(g.travelUm),y1:T,x2:px(g.travelUm),y2:B,class:"guide"}));
 for(const [id,v] of [["swept",g.swept.mm3],["remaining",g.remaining.mm3]])svg.append(make("circle",{id:"volume-"+id,cx:px(g.travelUm),cy:py(v),r:6,class:"marker"}));
}
