const NS='http://www.w3.org/2000/svg';
const e=(tag,a={},text=null)=>{const o=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))o.setAttribute(k,String(v));if(text!==null)o.textContent=text;return o};
const rect=(x,y,width,height,fill,attrs={})=>e('rect',{x,y,width,height,fill,...attrs});
const tx=(x,y,v,a={})=>{const o=e('text',{x,y,...a},v);if(a['font-size'])o.style.fontSize=a['font-size']+'px';return o};
const line=(x1,y1,x2,y2,a={})=>e('line',{x1,y1,x2,y2,...a});
const pct=x=>x===null?'unknown':(100*x).toFixed(1)+'%';
export function renderGraphic(canvas,r,dark){
 const g=canvas.getContext('2d'),px=x=>64+12*x,py=y=>45+12*y;if(!g)throw Error('Original graphic canvas unavailable.');
 const paper=dark?'#252420':'#f0e9d9',panel=dark?'#302e29':'#e7dfcf',ink=dark?'#f3e9d2':'#252522',mark=dark?'#d5ad73':'#805327',grid=dark?'#655d50':'#c9bda8';
 g.fillStyle=paper;g.fillRect(0,0,608,400);g.font='28px S3 Gothic, sans-serif';g.fillStyle=ink;g.fillText('Original printed graphic',64,32);
 for(let y=0;y<r.graphic.height;y++)for(let x=0;x<r.graphic.width;x++){g.fillStyle=r.graphic.ink[y*r.graphic.width+x]?mark:panel;g.fillRect(px(x),py(y),12,12);g.strokeStyle=grid;g.lineWidth=.45;g.strokeRect(px(x),py(y),12,12)}
 const a=r.original,[x,y,d,b]=a.regionBoundsPx;g.strokeStyle=ink;g.lineWidth=3;g.setLineDash(a.maskStatus==='present'?[]:[9,5]);g.strokeRect(px(x),py(y),12*(d-x),12*(b-y));g.setLineDash([]);
 g.fillStyle=ink;g.fillText('Region '+a.region+(a.maskStatus==='absent'?' · mask absent':''),64,357);g.fillRect(64,375,48,3);g.fillText('1 mm / 4 px',122,389);g.fillText('Origin at upper left',341,389);
}
export function renderWells(svg,r){
 const c=r.current,narrow=svg.clientWidth>0&&svg.clientWidth<430;svg.setAttribute('viewBox',narrow?'0 0 320 1000':'0 0 640 510');svg.replaceChildren();
 for(let i=0;i<c.wells.length;i++){
  const w=c.wells[i],x=narrow?15:23+((i%2)*311),y=20+(narrow?i:Math.floor(i/2))*244;
  svg.append(rect(x,y,290,230,'var(--paper)',{stroke:w.selected?'var(--accent)':'var(--rule)','stroke-width':w.selected?4:2}),tx(x+12,y+31,w.well+(w.selected?' · selected':'')));
  for(let k=0;k<64;k++){const a=x+16+(k%8)*20,b=y+43+Math.floor(k/8)*20;
   svg.append(rect(a,b,19,19,w.mask?.[k]===1?'var(--accent)':'var(--panel)',{stroke:'var(--rule)','stroke-width':.65}));
   if(!w.known)svg.append(line(a+3,b+3,a+16,b+16,{stroke:'var(--rule)','stroke-width':1.2}))
  }
  svg.append(tx(x+184,y+75,w.known?'known':'absent',{'font-size':21}),tx(x+184,y+112,w.known?String(w.marked)+'/64':'—/64',{'font-size':21}),tx(x+184,y+148,w.known?pct(w.fraction):'unknown',{'font-size':20}));
 }
}
export function renderSeries(svg,r){
 const narrow=svg.clientWidth>0&&svg.clientWidth<430,left=narrow?72:95,dx=narrow?36:80,right=left+6*dx;svg.setAttribute('viewBox',narrow?'0 0 320 396':'0 0 640 396');svg.replaceChildren();const xs=t=>left+t*dx,ys=v=>340-v*250;
 for(const n of [0,.25,.5,.75,1])svg.append(line(left,ys(n),right,ys(n),{class:'gridline'}),tx(left-12,ys(n)+8,Math.round(n*100)+'%',{'text-anchor':'end','font-size':20}));
 for(const a of r.series){const x=xs(a.frame);svg.append(line(x,90,x,340,{class:'gridline'}),tx(x,371,a.frame,{'text-anchor':'middle','font-size':20}));svg.append(line(x,ys(a.lower),x,ys(a.upper),{stroke:'var(--accent)','stroke-width':6,'stroke-opacity':.55}),line(x-7,ys(a.lower),x+7,ys(a.lower),{stroke:'var(--accent)','stroke-width':2}),line(x-7,ys(a.upper),x+7,ys(a.upper),{stroke:'var(--accent)','stroke-width':2}));}
 for(let i=1;i<r.series.length;i++){const a=r.series[i-1],b=r.series[i];svg.append(line(xs(a.frame),ys(a.coverage),xs(b.frame),ys(b.coverage),{stroke:'var(--ink)','stroke-width':3,'stroke-dasharray':'8 5'}));if(a.occupied!==null&&b.occupied!==null)svg.append(line(xs(a.frame),ys(a.occupied),xs(b.frame),ys(b.occupied),{stroke:'var(--accent)','stroke-width':3}))}
 for(const a of r.series){svg.append(e('rect',{x:xs(a.frame)-5,y:ys(a.coverage)-5,width:10,height:10,fill:'var(--ink)'}));if(a.occupied!==null)svg.append(e('circle',{cx:xs(a.frame),cy:ys(a.occupied),r:6,fill:'var(--accent)'}))}
 svg.append(line(xs(r.current.frame),80,xs(r.current.frame),349,{stroke:'var(--ink)','stroke-width':2}));if(narrow){svg.append(tx(160,32,'Authored frame index',{'text-anchor':'middle','font-size':21}),tx(160,56,'Not elapsed time',{'text-anchor':'middle','font-size':20}))}else svg.append(tx(335,51,'Authored frame index; not elapsed time',{'text-anchor':'middle','font-size':21}));
}
export function renderPlates({projection,network,trace},r,dark){renderGraphic(projection,r,dark);renderWells(network,r);renderSeries(trace,r)}
