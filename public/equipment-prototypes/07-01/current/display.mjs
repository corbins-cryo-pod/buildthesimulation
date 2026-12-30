export const PALETTE=Object.freeze({light:{bg:'#e9dcc4',ink:'#302b24',muted:'#615747',grid:'#b4a68d',teal:'#315b61',gold:'#866342',fill:'#bba375',warning:'#a84c38'},dark:{bg:'#25231f',ink:'#f1e1bf',muted:'#cfbd9a',grid:'#615645',teal:'#b6d3d0',gold:'#e0bb80',fill:'#826840',warning:'#e3a08a'}});
export function layoutSize(cssWidth,kind){const width=Math.max(280,Math.min(850,Math.floor(cssWidth))),height=kind==='timeline'?330:256;return{width,height,scale:2}}
export function prepare(canvas,kind){const d=layoutSize(Math.max(1,canvas.clientWidth-2),kind),w=d.width*d.scale,h=d.height*d.scale;canvas.style.height=d.height+'px';if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}const ctx=canvas.getContext('2d');ctx.setTransform(d.scale,0,0,d.scale,0,0);return{ctx,...d}}
function base(ctx,w,h,p){const texts=[],segments=[];ctx.fillStyle=p.bg;ctx.fillRect(0,0,w,h);
 function text(t,x,y,size=14,align='left',color=p.ink){ctx.font=size+'px ui-monospace, monospace';ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=color;const m=ctx.measureText(t);ctx.fillText(t,x,y);texts.push({text:t,x,y,font:ctx.font,align,bounds:[x-m.actualBoundingBoxLeft,y-m.actualBoundingBoxAscent,x+m.actualBoundingBoxRight,y+m.actualBoundingBoxDescent]})}
 function line(x1,y1,x2,y2,color=p.grid,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();segments.push({from:[x1,y1],to:[x2,y2],color,width})}
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 return{text,texts,line,segments,rect}
}
const tokens=['SEALED-A','SEALED-B'];
export function drawTimeline(ctx,w,h,d,p){const {text,texts,line,segments,rect}=base(ctx,w,h,p),r=d.report;
 text('Archived position replay',12,23,16);text('Elapsed time (s) · synthetic',12,45,13,'left',p.muted);
 const x0=42,x1=w-24,X=t=>x0+t/30*(x1-x0),ys=[81,148,215],bars=[];
 ['Position flag',...tokens].forEach((label,i)=>{text(label,12,ys[i]-8,14);line(x0,ys[i]+41,x1,ys[i]+41,p.grid);for(const I of r.intervals){const present=i===0?I.warning:I.presentSampleIds.includes(tokens[i-1]);if(!present)continue;const q={lane:i,start:I.startS,end:I.endS,warning:I.warning,x:X(I.startS),width:X(I.endS)-X(I.startS),y:ys[i]+8,height:27};rect(q.x,q.y,q.width,q.height,q.warning?p.warning:p.teal);bars.push(q)}});
 const top=ys[0]+4,bottom=ys[2]+41;line(X(r.state.timeS),top,X(r.state.timeS),bottom,p.ink,1.5);
 for(const t of [0,10,20,30]){line(X(t),bottom,X(t),bottom+6,p.grid);text(String(t),X(t),bottom+22,13,'center')}
 rect(12,295,11,11,p.teal);text('Present',27,305,13);rect(104,295,11,11,p.warning);text('Position flag',119,305,13);text('Cursor '+r.state.timeS+' s',12,324,13,'left',p.muted);
 return {width:w,height:h,texts,segments,bars,cursorS:r.state.timeS,scope:'Original discrete archived event intersections through selected cursor.'}
}
export function drawSummary(ctx,w,h,d,p){const {text,texts,line,segments,rect}=base(ctx,w,h,p),r=d.report;
 text('Flag duration by identity',12,23,16);text('Elapsed overlap (s) · not risk',12,45,13,'left',p.muted);
 const vals=[r.summary.warningDurationS,...tokens.map(id=>r.sampleHistory.find(s=>s.sampleId===id)?.warningDurationS??0)],x0=104,x1=w-32,bars=[];
 for(const [i,k] of ['Cabinet',...tokens].entries()){const y=68+i*42,v=vals[i],ww=v/30*(x1-x0);text(k,12,y+15,13);line(x0,y+24,x1,y+24,p.grid);rect(x0,y,ww,22,p.warning);if(v>0)text(String(v),Math.min(x1,x0+ww+4),y+16,13,'left');else text('0',x0+4,y+16,13);bars.push({id:k,value:v,x:x0,y,width:ww,height:22})}
 for(const t of [0,10,20,30]){const x=x0+t/30*(x1-x0);line(x,194,x,200,p.grid);text(String(t),x,217,13,'center')}
 text('Token total '+r.summary.sampleWarningSeconds+' token·s',12,244,14);return{width:w,height:h,texts,segments,bars,summary:r.summary,scope:'Synthetic position-flag overlap only. No contamination or sterility assessment.'}
}
