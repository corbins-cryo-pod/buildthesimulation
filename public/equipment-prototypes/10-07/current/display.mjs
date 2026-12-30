export const PALETTE=Object.freeze({light:Object.freeze({bg:'#e8dcc4',ink:'#332b20',grid:'#b3a181',axis:'#6c5a43',requested:'#8e7052',applied:'#33616a',datum:'#786342',sample:'#395c64',mark:'#b2684d'}),dark:Object.freeze({bg:'#2a2722',ink:'#ead9b8',grid:'#635846',axis:'#c0aa85',requested:'#ae926d',applied:'#8cb9bc',datum:'#c1a77a',sample:'#95c2c4',mark:'#e6a17e'})});
export function prepare(canvas){const rect=canvas.getBoundingClientRect(),width=Math.max(1,Math.floor(rect.width-2)),height=330,ratio=Math.min(2,Math.max(1,globalThis.devicePixelRatio||1));canvas.width=Math.ceil(width*ratio);canvas.height=Math.ceil(height*ratio);const ctx=canvas.getContext('2d');ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);return {ctx,width,height}}
const fmt=v=>Number.isFinite(v)?String(Object.is(v,-0)?0:v):'—';
function base(ctx,w,h,p,title,sub){ctx.fillStyle=p.bg;ctx.fillRect(0,0,w,h);ctx.strokeStyle=p.grid;ctx.lineWidth=1;const textRows=[];
 const write=(text,x,y,font='14px ui-monospace, monospace',align='left')=>{ctx.font=font;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=p.ink;const m=ctx.measureText(text);ctx.fillText(text,x,y);textRows.push({text,font,x,y,align,bounds:[x-m.actualBoundingBoxLeft,y-m.actualBoundingBoxAscent,x+m.actualBoundingBoxRight,y+m.actualBoundingBoxDescent]})};
 write(title,12,23,'16px ui-monospace, monospace');write(sub,12,46);return {textRows,write}}
function drawBars(ctx,w,h,d,p,spec){
 const a=base(ctx,w,h,p,spec.title,spec.subtitle),{write,textRows}=a;const result=d.originalDiagnostic;
 if(!result){write('Neutral original geometry',12,91);write('No archived transform selected.',12,116);return {width:w,height:h,textRows,kind:spec.kind,neutral:true,series:[],physical:false}}
 const first=spec.first(result),second=spec.second(result),left=46,right=w-69,top=84,bottom=244,span=spec.span,center=(left+right)/2,X=x=>center+x*(right-left)/(2*span);
 // Fixed common signed scale within each comparison; never auto-fit a case.
 ctx.strokeStyle=p.grid;for(const tick of spec.ticks){const x=X(tick);ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();write(fmt(tick),x,bottom+20,'14px ui-monospace, monospace','center')}
 ctx.strokeStyle=p.axis;ctx.beginPath();ctx.moveTo(center,top);ctx.lineTo(center,bottom);ctx.stroke();
 const series=[];
 for(let i=0;i<3;i++){
  const y=98+i*48;write(['X','Y','Z'][i],14,y+8);
  for(const [j,v,color,name] of [[0,first[i],spec.colors[0],spec.names[0]],[1,second[i],spec.colors[1],spec.names[1]]]){
   const yy=y+j*16,x=X(v),x0=Math.min(x,center),width=Math.abs(x-center);ctx.fillStyle=color;if(width)ctx.fillRect(x0,yy,width,11);else ctx.fillRect(center-1,yy,2,11);write(fmt(v),w-12,yy+11,'14px ui-monospace, monospace','right');series.push({axis:['X','Y','Z'][i],name,value:v,rect:[x0,yy,width,11]})
  }
 }
 ctx.fillStyle=spec.colors[0];ctx.fillRect(12,279,11,11);write(spec.names[0],29,290);ctx.fillStyle=spec.colors[1];ctx.fillRect(12,300,11,11);write(spec.names[1],29,311);
 return {width:w,height:h,textRows,kind:spec.kind,neutral:false,domain:[-span,span],series,physical:false,sourceRevision:result.revision}
}
export function drawTimeline(ctx,w,h,d,p){return drawBars(ctx,w,h,d,p,{kind:'local-coordinate',title:'Local archive (mm)',subtitle:'Synthetic · request vs applied',span:40,ticks:[-40,-20,0,20,40],first:r=>r.local.requestedStageMm,second:r=>r.local.appliedStageMm,names:['Original request','Original applied'],colors:[p.requested,p.applied]})}
export function drawSummary(ctx,w,h,d,p){return drawBars(ctx,w,h,d,p,{kind:'sample-coordinate',title:'Sample frame (mm)',subtitle:'Synthetic · stationary datum',span:16,ticks:[-16,-8,0,8,16],first:r=>r.sample.datumMm,second:r=>r.sample.tipSampleMm,names:['Original datum','Abstract mark'],colors:[p.datum,p.sample]})}
