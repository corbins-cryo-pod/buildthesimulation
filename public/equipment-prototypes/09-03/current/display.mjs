export const PALETTE=Object.freeze({light:{bg:'#e9dcc4',ink:'#302b24',muted:'#615747',grid:'#b4a68d',teal:'#315b61',gold:'#866342',fill:'#bba375',warning:'#a84c38'},dark:{bg:'#25231f',ink:'#f1e1bf',muted:'#cfbd9a',grid:'#615645',teal:'#b6d3d0',gold:'#e0bb80',fill:'#826840',warning:'#e3a08a'}});
export function layoutSize(cssWidth,kind){const width=Math.max(280,Math.min(850,Math.floor(cssWidth))),height=kind==='timeline'?330:256;return{width,height,scale:2}}
export function prepare(canvas,kind){const d=layoutSize(Math.max(1,canvas.clientWidth-2),kind),w=d.width*d.scale,h=d.height*d.scale;canvas.style.height=d.height+'px';if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}const ctx=canvas.getContext('2d');ctx.setTransform(d.scale,0,0,d.scale,0,0);return{ctx,...d}}
function base(ctx,w,h,p){const texts=[],segments=[];ctx.fillStyle=p.bg;ctx.fillRect(0,0,w,h);
 function text(t,x,y,size=14,align='left',color=p.ink){ctx.font=size+'px ui-monospace, monospace';ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=color;const m=ctx.measureText(t);ctx.fillText(t,x,y);texts.push({text:t,x,y,font:ctx.font,align,bounds:[x-m.actualBoundingBoxLeft,y-m.actualBoundingBoxAscent,x+m.actualBoundingBoxRight,y+m.actualBoundingBoxDescent]})}
 function line(x1,y1,x2,y2,color=p.grid,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();segments.push({from:[x1,y1],to:[x2,y2],color,width})}
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 return{text,texts,line,segments,rect}
}
const fmt=v=>Object.is(v,-0)||v===0?'0':Number(v.toPrecision(7)).toString();
const signed=[-1,-.5,0,.5,1];
function dot(ctx,x,y,r,color,stroke=null){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();if(stroke){ctx.lineWidth=1.5;ctx.strokeStyle=stroke;ctx.stroke()}}
export function drawTimeline(ctx,w,h,d,p){const {text,texts,line,segments,rect}=base(ctx,w,h,p);
 text('Ideal I–V archive',12,23,16);text('Synthetic · common signed axes',12,45,14,'left',p.muted);
 if(d.refused){text('Fixed example refused',12,100,16);text('No numerical points.',12,127,14);return {width:w,height:h,texts,segments,points:[],selected:null,domain:null,refused:true,scope:'Fixed original refusal. No data fabricated.'}}
 const x0=58,x1=w-25,y0=70,y1=256,X=v=>x0+(v+1)/2*(x1-x0),Y=v=>y1-(v+1)/2*(y1-y0),points=d.originalDiagnostic.points.map(q=>({k:q.k,dutV:q.dutV,currentA:q.currentA,compliance:q.compliance,x:X(q.dutV),y:Y(q.currentA*1000)}));
 text('Current (mA)',12,65,14,'left',p.muted);
 for(const t of signed){const x=X(t),y=Y(t);line(x,y0,x,y1,t===0?p.ink:p.grid,t===0?1.4:1);line(x0,y,x1,y,t===0?p.ink:p.grid,t===0?1.4:1);text(fmt(t),x,y1+19,14,'center');if(t!==1)text(fmt(t),x0-7,y+4,14,'right')}
 text('1',x0-7,y0+10,14,'right');text('Voltage (V)',w-20,295,14,'right',p.muted);
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];line(a.x,a.y,b.x,b.y,p.teal,2)}
 for(const x of points)dot(ctx,x.x,x.y,3,x.compliance?p.warning:p.teal);
 const selected=points[d.point];dot(ctx,selected.x,selected.y,6,p.gold,p.ink);
 rect(12,287,11,11,p.warning);text('Limit flag',27,298,14);text('Point '+d.point+' / 10 · selected ring',12,321,14,'left',p.muted);
 return {width:w,height:h,texts,segments,points,selected,domain:{voltageV:[-1,1],currentmA:[-1,1]},refused:false,scope:'Original fixed ideal mathematical I–V rows only; measured=false. Common graph axes, repeated coincident samples preserved.'}
}
export function drawSummary(ctx,w,h,d,p){const {text,texts,line,segments,rect}=base(ctx,w,h,p);
 text('Model voltage comparison',12,23,16);text('Synthetic · signed V',12,45,14,'left',p.muted);
 if(d.refused){text('No numerical reading',12,98,16);text('Original fixed refusal.',12,125,14);return {width:w,height:h,texts,segments,bars:[],refused:true,domain:null}}
 const point=d.p,bars=[],x0=82,x1=w-63,X=v=>x0+(v+1)/2*(x1-x0),zero=X(0);
 for(const [i,[id,value]] of [['DUT',point.dutV],['Terminal',point.terminalV],['Sensed',point.sensedV]].entries()){const y=64+i*43,x=Math.min(zero,X(value)),ww=Math.abs(X(value)-zero);text(id,10,y+15,14);line(x0,y+25,x1,y+25,p.grid);line(zero,y,zero,y+25,p.ink,1);if(ww>0)rect(x,y,ww,22,id==='Sensed'?p.gold:p.teal);text(fmt(value),w-10,y+16,14,'right');bars.push({id,value,x,y,width:ww,height:22,zero})}
 for(const t of [-1,0,1]){const x=X(t);line(x,193,x,199,p.grid);text(fmt(t),x,219,14,'center')}
 text('Ideal current: '+fmt(point.currentA*1000)+' mA',12,244,14);return {width:w,height:h,texts,segments,bars,domain:[-1,1],refused:false,point:d.point,currentA:point.currentA,compliance:point.compliance,scope:'Original ideal output fields compared mathematically; no physical circuit or measurement.'}
}
