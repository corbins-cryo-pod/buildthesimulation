// Nominal plan, independently of actual mesh clearance. X to right, Y away.
export function renderDryDiagram(svg,s){
 const ns="http://www.w3.org/2000/svg",make=(n,a,t)=>{const o=document.createElementNS(ns,n);for(const [k,v] of Object.entries(a))o.setAttribute(k,String(v));if(t!==undefined)o.textContent=t;return o};
 svg.setAttribute("viewBox","0 0 320 300");svg.setAttribute("aria-label","Nominal dry rectangle plan in millimetres, not actual clearance");
 const X=160,Y=138,k=1.3,p=s.parameters,c="#af7d35";
 const children=[make("rect",{x:0,y:0,width:320,height:300,fill:"var(--plot)"}),make("rect",{x:X-42.5*k,y:Y-60*k,width:85*k,height:120*k,fill:"none",stroke:"var(--ink)","stroke-width":2}),make("text",{x:160,y:20,"text-anchor":"middle",fill:"var(--ink)","font-size":14},"Nominal 85 × 120 mm seat"),make("text",{x:316,y:139,"text-anchor":"end",fill:"var(--ink)","font-size":14},"+X →"),make("text",{x:12,y:139,fill:"var(--ink)","font-size":14},"+Y ↑")];
 if(s.visible){const x=X+p.xMm*k,y=Y-p.yMm*k;children.push(make("rect",{x:x-32.5*k,y:y-40*k,width:65*k,height:80*k,fill:c,"fill-opacity":.8,stroke:"var(--ink)","stroke-width":1.5}),make("text",{x:160,y:280,"text-anchor":"middle",fill:"var(--ink)","font-size":14},"65 × 80 mm inert drawing block"))}
 else children.push(make("text",{x:160,y:280,"text-anchor":"middle",fill:"var(--ink)","font-size":14},"Display hidden; no specimen inferred"));
 svg.replaceChildren(...children);return true
}
