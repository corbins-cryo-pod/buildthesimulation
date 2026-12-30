// Equal x/z nm scale; exact original runtime-derived geometry, no field solution.
export const PALETTE=Object.freeze({light:{bg:'#e9dcc4',ink:'#302b24',muted:'#615747',grid:'#b4a68d',si:'#9daba9',oxide:'#d6bd88',mask:'#866342',void:'#e9dcc4',outline:'#315b61'},dark:{bg:'#25231f',ink:'#f1e1bf',muted:'#cfbd9a',grid:'#615645',si:'#617c80',oxide:'#977f50',mask:'#b18e5e',void:'#25231f',outline:'#b6d3d0'}});
export function layoutSize(cssWidth){const width=Math.max(300,Math.min(850,Math.floor(cssWidth))),height=Math.max(330,Math.round(width*.64));return {width,height,scale:2}}
export function prepare(canvas){const d=layoutSize(Math.max(1,canvas.clientWidth-2)),w=d.width*d.scale,h=d.height*d.scale;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}const ctx=canvas.getContext('2d');ctx.setTransform(d.scale,0,0,d.scale,0,0);return {ctx,...d}}
const minus=n=>String(n===0?0:n).replace('-', '−');
function base(ctx,w,h,p){const texts=[];ctx.fillStyle=p.bg;ctx.fillRect(0,0,w,h);
 function text(t,x,y,size=15,align='left',color=p.ink){ctx.font=size+'px ui-monospace, monospace';ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=color;const m=ctx.measureText(t);ctx.fillText(t,x,y);texts.push({text:t,x,y,font:ctx.font,align,bounds:[x-m.actualBoundingBoxLeft,y-m.actualBoundingBoxAscent,x+m.actualBoundingBoxRight,y+m.actualBoundingBoxDescent]})}
 function line(x1,y1,x2,y2,color=p.grid,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
 function polygon(points,color){ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()}
 return {texts,text,line,polygon}
}
export function drawSection(ctx,w,h,s,model,p){
 const d=model.inspect(s),i=d.input,o=d.result?.output??null,{texts,text,line,polygon}=base(ctx,w,h,p);
 text('SOI cross-section',12,23,17);text(o?'Modeled profile · '+(o.partial?'partial':'in domain'):'Input stack · no profile',12,44,14,'left',p.muted);
 const left=56,right=w-18,top=64,bottom=h-50,mask=o?.remainingMaskNm??i.maskNm,half=Math.ceil((i.openingNm/2+250)/250)*250;
 const xDomain=[-half,half],zMin=-Math.ceil(i.maskNm/100)*100,zMax=Math.ceil((i.siNm+i.oxideNm)/100)*100,scale=Math.min((right-left)/(half*2),(bottom-top)/(zMax-zMin)),plotW=half*2*scale,plotH=(zMax-zMin)*scale,x0=(left+right)/2,z0=top+(bottom-top-plotH)/2-zMin*scale,X=n=>x0+n*scale,Z=n=>z0+n*scale;
 function rect(x1,z1,x2,z2,color){ctx.fillStyle=color;ctx.fillRect(X(x1),Z(z1),(x2-x1)*scale,(z2-z1)*scale)}
 rect(-half,0,half,i.siNm,p.si);rect(-half,i.siNm,half,i.siNm+i.oxideNm,p.oxide);
 if(mask>0){rect(-half,-mask,-i.openingNm/2,0,p.mask);rect(i.openingNm/2,-mask,half,0,p.mask)}
 const points=o?.profile??null;
 if(points){polygon(points.map(([x,z])=>[X(x),Z(z)]),p.void);for(let k=1;k<points.length;k++)line(X(points[k-1][0]),Z(points[k-1][1]),X(points[k][0]),Z(points[k][1]),p.outline,2)}
 for(const n of [-half,0,half]){line(X(n),Z(zMax),X(n),Z(zMax)+5,p.ink);text(minus(n),X(n),Z(zMax)+20,14,'center')}
 const zticks=[zMin,0,zMax];for(const n of zticks){line(X(-half)-5,Z(n),X(-half),Z(n),p.ink);text(minus(n),X(-half)-8,Z(n)+5,14,'right')}
 line(X(-half),Z(0),X(-i.openingNm/2),Z(0),p.outline,1);line(X(i.openingNm/2),Z(0),X(half),Z(0),p.outline,1);line(X(-half),Z(zMin),X(-half),Z(zMax),p.ink);
 text('z (nm)',w-10,44,14,'right');text('x (nm) · equal scale',w/2,h-9,15,'center');
 return {width:w,height:h,revision:s.revision,sampleRevision:s.sampleRevision,axes:{x:xDomain,z:[zMin,zMax],pxPerNm:[scale,scale],origin:[x0,z0]},profile:points,remainingMaskNm:mask,flag:d.result?.flag??null,input:d.input,texts,plot:[X(-half),Z(zMin),X(half),Z(zMax)],source:'Original model geometry only; no physical or field solution.'}
}
export function drawMonitor(ctx,w,h,s,model,p){
 const d=model.inspect(s),r=d.result,{text,texts,line}=base(ctx,w,h,p);
 text('PLASMALAB · 04-02',20,33,25);line(20,45,w-20,45,p.grid,2);
 text('DRY TEACHING VIEW',20,78,21,'left',p.muted);
 text('SOI-04-02-001 · R'+s.sampleRevision,20,111,24);
 text('Custody: '+s.custody.toUpperCase(),20,150,22);
 text('Source: '+(s.calibration==='legacy-summary'?'legacy summary':'synthetic table'),20,185,20);
 text(r?'Profile: '+r.flag:d.canPredict?'Input selected · not run':'OUT OF DOMAIN · no profile',20,223,20);
 if(r){text('Depth '+r.output.totalDepthNm.toFixed(3)+' nm',20,260,23);text('Mask '+r.output.remainingMaskNm.toFixed(3)+' nm',20,294,22)}
 else text('No specimen revision',20,267,21);
 text('No measured output / holdout',20,338,20,'left',p.muted);
 text('Click display: model only',20,385,20);
 return {width:w,height:h,texts,revision:s.revision,sampleRevision:s.sampleRevision,custody:s.custody,flag:r?.flag??null}
}
