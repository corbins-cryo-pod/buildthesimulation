// One exact derived analysis, two native responsive canvases and the same
// canvas instances bound to the two original physical source screen anchors.
export const PALETTE=Object.freeze({light:{bg:'#e9dcc4',ink:'#302b24',muted:'#615747',grid:'#b4a68d',A:'#22686b',B:'#9b542d',zero:'#6a4b25'},dark:{bg:'#25231f',ink:'#f1e1bf',muted:'#cfbd9a',grid:'#615645',A:'#89c5c3',B:'#f3bf82',zero:'#f0d398'}});
export function layoutSize(cssWidth){const width=Math.max(320,Math.min(850,Math.floor(cssWidth))),height=Math.max(220,Math.round(width*.55));return {width,height,scale:2}}
export function prepare(canvas){const css=Math.max(1,canvas.clientWidth-2),d=layoutSize(css),w=d.width*d.scale,h=d.height*d.scale;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}const ctx=canvas.getContext('2d');ctx.setTransform(d.scale,0,0,d.scale,0,0);return {ctx,...d}}
const minus=n=>String(n).replace('-', '−');
function base(ctx,w,h,style){const texts=[],marks=[];ctx.fillStyle=style.bg;ctx.fillRect(0,0,w,h);
 function text(t,x,y,opts={}){ctx.font=(opts.size??15)+'px ui-monospace, monospace';ctx.textAlign=opts.align??'left';ctx.textBaseline='alphabetic';ctx.fillStyle=opts.color??style.ink;const m=ctx.measureText(t);ctx.fillText(t,x,y);texts.push({text:t,x,y,font:ctx.font,align:ctx.textAlign,bounds:[x-m.actualBoundingBoxLeft,y-m.actualBoundingBoxAscent,x+m.actualBoundingBoxRight,y+m.actualBoundingBoxDescent]})}
 function line(x1,y1,x2,y2,color=style.grid,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
 const title=(a,b)=>{text(a,12,23,{size:17});text(b,12,44,{size:14,color:style.muted})};
 return {texts,marks,text,line,title}
}
export function drawRaster(ctx,w,h,s,model,style){
 const a=model.inspect(s),r=a.result,{texts,marks,text,line,title}=base(ctx,w,h,style);
 title('Labeled event raster','Reference sample '+a.selectedTrigger.sampleIndex+' · '+(r?'analysis r'+s.resultRevision:'not run'));
 const left=42,right=w-22,top=57,bottom=h-48,min=-5,max=7,x=n=>left+(n-min)/(max-min)*(right-left),yA=top+(bottom-top)*.29,yB=top+(bottom-top)*.71;
 for(const n of [-4,-2,0,2,4,6]){const p=x(n);line(p,top,p,bottom,n===0?style.zero:style.grid,n===0?1.6:1);text(minus(n),p,bottom+19,{align:'center',size:14})}
 for(const [k,y] of [['A',yA],['B',yB]]){line(left,y,right,y,style.grid);text(k,left-9,y+5,{align:'right',color:style[k],size:16})}
 if(r){for(const e of r.events){const px=x(e.offsetMs),py=e.channelId==='A'?yA:yB;line(px,py-12,px,py+12,style[e.channelId],3);marks.push({id:e.id,channel:e.channelId,sample:e.sampleIndex,offsetSamples:e.offsetSamples,offsetMs:e.offsetMs,x:px,y:py})}}
 else text('Press Run analysis',w/2,(top+bottom)/2+4,{align:'center',size:15});
 text('Time from trigger (ms)',w/2,h-9,{align:'center',size:15});return {width:w,height:h,revision:s.revision,analysisRevision:s.resultRevision,trigger:a.selectedTrigger.sampleIndex,texts,marks,domain:[min,max],source:'fixed supplied labels only'}
}
export function drawWaveform(ctx,w,h,s,model,style){
 const a=model.inspect(s),r=a.result,{texts,marks,text,line,title}=base(ctx,w,h,style);
 title('Mean waveforms (µV)',r?'2 complete clips/channel':'Not run · 5 samples per clip');
 text('A',w-42,23,{size:16,color:style.A});text('B',w-20,23,{size:16,color:style.B});
 const left=55,right=w-20,top=56,bottom=h-48,x=n=>left+(n+1)/2*(right-left),y=n=>top+(8-n)/78*(bottom-top);
 for(const n of [-60,-40,-20,0]){const p=y(n);line(left,p,right,p,n===0?style.zero:style.grid,n===0?1.6:1);text(minus(n),left-7,p+5,{align:'right',size:14})}
 for(const n of [-1,-.5,0,.5,1]){const p=x(n);line(p,top,p,bottom,n===0?style.zero:style.grid,n===0?1.6:1);text(minus(n),p,bottom+19,{align:'center',size:14})}
 if(r){for(const c of r.summary){const points=c.meanWaveformUV.map((v,i)=>({sample:i-2,t:r.waveformTimeMs[i],voltageUV:v,x:x(r.waveformTimeMs[i]),y:y(v)}));for(let i=1;i<points.length;i++)line(points[i-1].x,points[i-1].y,points[i].x,points[i].y,style[c.channelId],2.5);for(const p of points){ctx.fillStyle=style[c.channelId];ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill()}marks.push({channel:c.channelId,points})}}
 else text('Press Run analysis',w/2,(top+bottom)/2,{align:'center',size:15});
 text('Time from event (ms)',w/2,h-9,{align:'center',size:15});
 return {width:w,height:h,revision:s.revision,analysisRevision:s.resultRevision,trigger:a.selectedTrigger.sampleIndex,texts,marks,domains:{time:[-1,1],voltage:[-70,8]},source:'original verified complete waveform means'}
}
