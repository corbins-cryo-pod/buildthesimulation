export const PALETTE=Object.freeze({light:{bg:'#e9dcc4',ink:'#302b24',muted:'#615747',grid:'#b4a68d',teal:'#315b61',gold:'#866342',fill:'#bba375'},dark:{bg:'#25231f',ink:'#f1e1bf',muted:'#cfbd9a',grid:'#615645',teal:'#b6d3d0',gold:'#e0bb80',fill:'#826840'}});
export function layoutSize(cssWidth,kind){const width=Math.max(300,Math.min(850,Math.floor(cssWidth))),height=kind==='orientation'?460:246;return{width,height,scale:2}}
export function prepare(canvas,kind){const d=layoutSize(Math.max(1,canvas.clientWidth-2),kind),w=d.width*d.scale,h=d.height*d.scale;canvas.style.height=d.height+'px';if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}const ctx=canvas.getContext('2d');ctx.setTransform(d.scale,0,0,d.scale,0,0);return{ctx,...d}}
function base(ctx,w,h,p){const texts=[],segments=[];ctx.fillStyle=p.bg;ctx.fillRect(0,0,w,h);
 function text(t,x,y,size=14,align='left',color=p.ink){ctx.font=size+'px ui-monospace, monospace';ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=color;const m=ctx.measureText(t);ctx.fillText(t,x,y);texts.push({text:t,x,y,font:ctx.font,align,bounds:[x-m.actualBoundingBoxLeft,y-m.actualBoundingBoxAscent,x+m.actualBoundingBoxRight,y+m.actualBoundingBoxDescent]})}
 function line(x1,y1,x2,y2,color=p.grid,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();segments.push({from:[x1,y1],to:[x2,y2],color,width})}
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 return{text,texts,line,segments,rect}
}
export function drawRectangle(ctx,w,h,r,p){const {text,texts,line,segments,rect}=base(ctx,w,h,p);text('Detached rectangle',12,22,17);text('Equal area · fictional grid units',12,43,13,'left',p.muted);
 const scale=Math.min((w-70)/20,6),x=w/2,y=122;ctx.strokeStyle=p.grid;ctx.lineWidth=1;ctx.setLineDash([4,4]);ctx.strokeRect(x-5*scale,y-5*scale,10*scale,10*scale);ctx.setLineDash([]);rect(x-r.width*scale/2,y-r.height*scale/2,r.width*scale,r.height*scale,p.fill);ctx.strokeStyle=p.gold;ctx.lineWidth=2;ctx.strokeRect(x-r.width*scale/2,y-r.height*scale/2,r.width*scale,r.height*scale);
 line(x-r.width*scale/2,y+r.height*scale/2+13,x+r.width*scale/2,y+r.height*scale/2+13,p.ink);text(r.width+' units',x,y+r.height*scale/2+28,13,'center');text('Area '+r.area+'  ·  Perimeter '+r.perimeter,12,217,15);return{width:w,height:h,texts,segments,reference:[10,10],selected:[r.width,r.height],area:r.area,perimeter:r.perimeter,revision:r.revision,scope:'Original independent rectangle.'}
}
export function drawOrientation(ctx,w,h,r,p){const {text,texts,line,segments,rect}=base(ctx,w,h,p);text('Synthetic planar axes',12,23,17);text(r.distribution+'  ·  '+r.count+' centerlines',12,45,14,'left',p.muted);text('Order '+r.axialOrder.toFixed(2),w-12,71,16,'right',p.ink);
 const plot=Math.min(w-64,188),cx=w/2,cy=172,scale=plot/56;const X=x=>cx+x*scale,Y=y=>cy-y*scale;
 ctx.strokeStyle=p.grid;ctx.lineWidth=1;ctx.strokeRect(cx-plot/2,cy-plot/2,plot,plot);line(X(-28),Y(0),X(28),Y(0),p.grid);line(X(0),Y(-28),X(0),Y(28),p.grid);
 const paths=[];for(const f of r.lines){const a=[X(f.from[0]),Y(f.from[1])],b=[X(f.to[0]),Y(f.to[1])];line(...a,...b,p.teal,2);paths.push({id:f.id,from:f.from,to:f.to,pxFrom:a,pxTo:b})}
 text('Frame '+r.frameDegrees+'° · fictional units',cx,cy+plot/2+18,13,'center',p.muted);
 const top=cy+plot/2+45,bottom=h-52,left=30,right=w-20,bw=(right-left)/4,max=16;line(left,top,left,bottom,p.grid);line(left,bottom,right,bottom,p.grid);const bars=[];
 r.bins.forEach((n,i)=>{const bx=left+i*bw+bw*.18,by=bottom-(bottom-top)*n/max,ww=bw*.64;rect(bx,by,ww,bottom-by,p.fill);text(String(n),bx+ww/2,Math.max(top-4,by-5),13,'center');text(['0°','~53°','90°','~143°'][i],bx+ww/2,bottom+17,13,'center');bars.push({bin:i,count:n,x:bx,y:by,width:ww,height:bottom-by})});
 text('Axial directions (mod 180°)',w/2,h-10,13,'center',p.muted);return{width:w,height:h,texts,segments,paths,bars,order:r.axialOrder,C:r.CNumerator,S:r.SNumerator,denominator:r.denominator,frame:r.frameDegrees,distribution:r.distribution,scope:'Finite synthetic axes only; not material, fiber production, or measured histogram.'}
}
