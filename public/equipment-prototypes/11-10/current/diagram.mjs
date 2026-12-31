// Shared authored paper topology, detached from the unbuilt instrument.
// Render one fixed diagram in native SVG and the original named display plane.
export const PAPER_SIZE=Object.freeze([660,436]);
const themes={dark:{back:"#28231e",ink:"#f2dfbb",wire:"#abd6ca",panel:"#344f4a",mark:"#e5b372"},light:{back:"#f4e9d4",ink:"#352b23",wire:"#315c59",panel:"#c6d8ca",mark:"#9c542b"}};
export function paperLayout(mode,theme="dark"){
 if(!["complete","gap"].includes(mode))throw Error("Unknown fixed paper card");const open=mode==="gap",c=themes[theme]??themes.dark,items=[];
 const text=(s,x,y,size=30,anchor="middle",color=c.ink,bold=false)=>items.push({kind:"text",s,x,y,size,anchor,color,bold});
 const path=(points,color=c.wire,width=5)=>items.push({kind:"path",points,color,width});
 const rect=(x,y,w,h,fill,stroke=c.ink,width=3)=>items.push({kind:"rect",x,y,w,h,fill,stroke,width});
 rect(0,0,660,436,c.back,c.back,0);text("DETACHED IDEAL PAPER CARD",330,43,32,"middle",c.ink,true);
 text(open?"OPEN GAP":"CONTINUOUS SERIES",330,87,32,"middle",c.mark,true);
 path([[107,267],[107,195],[146,195]]);path([[254,195],[282,195]]);path([[378,195],[406,195]]);path([[514,195],[553,195],[553,339],[107,339],[107,319]]);
 if(open){path([[282,195],[304,195]]);path([[356,195],[378,195]]);path([[304,195],[352,169]],c.mark,5)}else path([[282,195],[378,195]]);
 rect(146,175,108,40,c.panel);rect(406,175,108,40,c.panel);
 text("R1",200,205,26,"middle",c.ink,true);text("R2",460,205,26,"middle",c.ink,true);
 text("3.3 kΩ",200,151,31,"middle",c.ink,true);text("6.8 kΩ",460,151,31,"middle",c.ink,true);
 items.push({kind:"circle",x:107,y:293,r:26,color:c.ink,width:4});text("1 V",160,285,30,"start");text("normalized paper reference",160,316,28,"start",c.ink,true);
 text("NO FIXTURE CONNECTION",330,397,29,"middle",c.ink,true);
 return items
}
function svg(name,attrs={},value=null){const x=document.createElementNS("http://www.w3.org/2000/svg",name);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v);if(value!==null)x.textContent=value;return x}
export function renderPaperDiagram(el,state,theme){
 el.replaceChildren();el.setAttribute("viewBox","0 0 660 436");el.setAttribute("aria-label","Detached ideal paper circuit, normalized reference only, "+(state.mode==="gap"?"open series gap":"continuous series"));
 for(const i of paperLayout(state.mode,theme)){
  if(i.kind==="text")el.append(svg("text",{x:i.x,y:i.y,"font-size":i.size,"text-anchor":i.anchor,fill:i.color,"font-weight":i.bold?"bold":"normal"},i.s));
  else if(i.kind==="path")el.append(svg("polyline",{points:i.points.map(p=>p.join(",")).join(" "),fill:"none",stroke:i.color,"stroke-width":i.width,"stroke-linejoin":"round","stroke-linecap":"round"}));
  else if(i.kind==="rect")el.append(svg("rect",{x:i.x,y:i.y,width:i.w,height:i.h,fill:i.fill,stroke:i.stroke,"stroke-width":i.width}));
  else el.append(svg("circle",{cx:i.x,cy:i.y,r:i.r,fill:"none",stroke:i.color,"stroke-width":i.width}));
 }
}
export function renderPaperTexture(canvas,state,theme){
 const g=canvas.getContext("2d");if(!g)throw Error("Detached card texture unavailable");canvas.width=1320;canvas.height=872;g.setTransform(2,0,0,2,0,0);g.lineJoin="round";g.lineCap="round";
 if(!state){g.fillStyle=themes[theme]?.back??themes.dark.back;g.fillRect(0,0,660,436);return}
 for(const i of paperLayout(state.mode,theme)){
  if(i.kind==="text"){g.fillStyle=i.color;g.font=(i.bold?"bold ":"")+i.size+'px "BTS Century", Georgia, serif';g.textAlign=i.anchor==="middle"?"center":i.anchor;g.textBaseline="alphabetic";g.fillText(i.s,i.x,i.y)}
  else if(i.kind==="rect"){g.fillStyle=i.fill;g.fillRect(i.x,i.y,i.w,i.h);if(i.width){g.strokeStyle=i.stroke;g.lineWidth=i.width;g.strokeRect(i.x,i.y,i.w,i.h)}}
  else{g.beginPath();if(i.kind==="path"){g.moveTo(...i.points[0]);for(const p of i.points.slice(1))g.lineTo(...p)}else g.arc(i.x,i.y,i.r,0,Math.PI*2);g.strokeStyle=i.color;g.lineWidth=i.width;g.stroke()}
 }
}
