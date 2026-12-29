// Shared technical raster geometry for the native drawing panel and the
// original CRT. Design units are independent from physical console metres.
export const MAP=Object.freeze({width:1002,height:609,x0:72,x1:930,y0:118,y1:457});
const fmt=v=>Number.isFinite(v)?String(Number(v.toPrecision(7))):"Unknown";
export function mapGeometry(layout){
 const [x0,y0,x1,y1]=layout.outline,dx=x1-x0,dy=y1-y0,spanX=MAP.x1-MAP.x0,spanY=MAP.y1-MAP.y0,k=Math.min(spanX/dx,spanY/dy),cx=(MAP.x0+MAP.x1)/2,cy=(MAP.y0+MAP.y1)/2,midX=(x0+x1)/2,midY=(y0+y1)/2;
 const X=x=>cx+(x-midX)*k,Y=y=>cy-(y-midY)*k,project=q=>[X(q[0]),Y(q[3]),(q[2]-q[0])*k,(q[3]-q[1])*k],limit=Math.max(1,spanX/(4*k)),pow=10**Math.floor(Math.log10(limit)),barDbu=Math.max(1,Math.floor(pow*(limit>=5*pow?5:limit>=2*pow?2:1)));
 return {pixelsPerDbu:k,outline:project(layout.outline),pads:layout.pads.map(q=>({...q,rect:project(q.bounds),center:[X((q.bounds[0]+q.bounds[2])/2),Y((q.bounds[1]+q.bounds[3])/2)]})),traces:layout.traces.map(q=>({...q,rect:project(q.bounds)})),barDbu,barPixels:barDbu*k,barUm:barDbu*layout.dbuUm,origin:[X(0),Y(0)],xDomain:[x0,x1],yDomain:[y0,y1]}
}
const palettes={
 dark:{bg:"#25231e",plot:"#2e2a24",ink:"#f0dfbe",muted:"#c3b28e",line:"#806f52",grid:"#494237",pad:"#d9b576",trace:"#a9b9b1",open:"#efa58d",good:"#c4d4ad"},
 light:{bg:"#eee5d3",plot:"#e4d8bf",ink:"#3d3023",muted:"#6d5c43",line:"#8c7454",grid:"#c9bba0",pad:"#98703a",trace:"#637f82",open:"#8e3220",good:"#4c6544"}
};
function text(c,t,x,y,{size=24,color,align="left",weight="normal",family="BTS Gothic",maxWidth}={}){c.fillStyle=color;c.font=weight+" "+size+"px "+family+", Arial";c.textAlign=align;c.textBaseline="middle";if(maxWidth)c.fillText(t,x,y,maxWidth);else c.fillText(t,x,y)}
export function drawMap(canvas,s,result,theme="dark",compact=false){
 const c=canvas.getContext("2d"),p=palettes[theme]||palettes.dark,W=MAP.width,H=MAP.height;canvas.width=W;canvas.height=H;c.fillStyle=p.bg;c.fillRect(0,0,W,H);
 const title=(v,x,y,size=compact?36:26)=>text(c,v,x,y,{size,color:p.ink,weight:"bold",maxWidth:W-60});
 if(!s){title("NO RECOVERED LAYOUT",36,52);text(c,"Current design state unavailable",36,112,{size:compact?34:24,color:p.muted});return null}
 const layout=s.layout,g=mapGeometry(layout),bar=g.barDbu,k=g.pixelsPerDbu;title("PLAN / "+layout.sampleId,36,36);
 text(c,"Design R"+layout.revision+"  ·  "+fmt(layout.dbuUm)+" µm / DBU",36,80,{size:compact?34:25,color:p.muted,maxWidth:W-72});
 c.fillStyle=p.plot;c.fillRect(MAP.x0,MAP.y0,MAP.x1-MAP.x0,MAP.y1-MAP.y0);c.save();c.beginPath();c.rect(MAP.x0,MAP.y0,MAP.x1-MAP.x0,MAP.y1-MAP.y0);c.clip();
 const step=Math.max(1,bar);c.strokeStyle=p.grid;c.lineWidth=1.5;const [ox,oy]=g.origin;for(let x=ox-Math.ceil((ox-MAP.x0)/(step*k))*step*k;x<MAP.x1;x+=step*k){c.beginPath();c.moveTo(x,MAP.y0);c.lineTo(x,MAP.y1);c.stroke();if(step*k<4)break}for(let y=oy-Math.ceil((oy-MAP.y0)/(step*k))*step*k;y<MAP.y1;y+=step*k){c.beginPath();c.moveTo(MAP.x0,y);c.lineTo(MAP.x1,y);c.stroke();if(step*k<4)break}
 if(s.layer.outline){c.strokeStyle=p.line;c.lineWidth=2.5;c.strokeRect(...g.outline)}
 for(const [kind,list,color] of [["traces",g.traces,p.trace],["pads",g.pads,p.pad]])if(s.layer[kind])for(const q of list){c.fillStyle=color;c.fillRect(...q.rect);c.strokeStyle=p.ink;c.lineWidth=.9;c.strokeRect(...q.rect)}
 if(s.layer.pads)for(const q of g.pads){const [x,y,w,h]=q.rect,size=compact?36:27;if(w>size*1.3&&h>size*1.15)text(c,q.id,x+w/2,y+h/2,{size,color:theme==="light"?"#fff2d9":"#29241c",align:"center",weight:"bold",maxWidth:w-6})}
 c.restore();c.strokeStyle=p.line;c.lineWidth=2;c.strokeRect(MAP.x0,MAP.y0,MAP.x1-MAP.x0,MAP.y1-MAP.y0);
 const length=g.barPixels,bx=MAP.x0,by=485;c.strokeStyle=p.ink;c.lineWidth=3;c.beginPath();c.moveTo(bx,by);c.lineTo(bx+length,by);for(const x of [bx,bx+length]){c.moveTo(x,by-7);c.lineTo(x,by+7)}c.stroke();
 text(c,fmt(bar)+" DBU / "+fmt(g.barUm)+" µm",MAP.x0,518,{size:compact?34:26,color:p.ink,maxWidth:MAP.x1-MAP.x0});
 const labels=[result?("CHECK / "+(result.connected?"CONNECTED":"SEPARATED")+(result.findings.length?" · "+result.findings.map(v=>v.split(":")[0]).join(", "):"")):"CHECK / NOT RUN",result?fmt(result.spacingUm)+" µm spacing":"Two contacts · one plane"];
 text(c,labels[0],36,567,{size:compact?34:26,color:result?.findings.length?p.open:p.good,weight:"bold",maxWidth:490});
 text(c,labels[1],W-36,567,{size:compact?34:24,color:p.muted,align:"right",maxWidth:420});
 return g
}
