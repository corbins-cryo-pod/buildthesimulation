// Original finite authored stereo grid projection; no image acquisition or
// actual optics. The scene is a geometric illustration of live solver output.
const ns='http://www.w3.org/2000/svg';
const W=480,H=320,valid=x=>typeof x==='number'&&Number.isFinite(x);
export function diagramGeometry(r,side,pointer){
 if(!r||r.schema!=='bts.12-01.ideal-diagram-diagnostic.v1'||r.authoritative!==false||!['L','R'].includes(side))throw Error('Invalid original diagnostic');
 const q=r.original,k=q.frame.pixelsPerMm;if(q.frame.widthPx!==W||q.frame.heightPx!==H||!valid(k)||k<=0)throw Error('Invalid finite original diagram scale');
 const source=side==='L'?q.fiducial.left:q.fiducial.right;
 if(!valid(source.xPx)||!valid(source.yPx))throw Error('Invalid original diagnostic point');
 const lines=[];for(let i=-Math.ceil(W/2/k);i<=Math.ceil(W/2/k);i++){const x=W/2+i*k;if(x>=0&&x<=W)lines.push({x1:x,y1:0,x2:x,y2:H,axis:i===0})}
 for(let j=-Math.ceil(H/2/k);j<=Math.ceil(H/2/k);j++){const y=H/2-j*k;if(y>=0&&y<=H)lines.push({x1:0,y1:y,x2:W,y2:y,axis:j===0})}
 const visible=source.xPx>=0&&source.xPx<=W&&source.yPx>=0&&source.yPx<=H;
 if(pointer!==null&&(!Array.isArray(pointer)||pointer.length!==2||!pointer.every(Number.isSafeInteger)||pointer[0]<0||pointer[0]>W||pointer[1]<0||pointer[1]>H))throw Error('Invalid exact diagram pointer');
 return {width:W,height:H,lines,point:{x:source.xPx,y:source.yPx,visible},pointer:pointer===null?null:[...pointer],scaleBar:{x1:22,x2:22+k,y:298},side};
}
export function renderDiagram(svg,d,doc=svg.ownerDocument){
 svg.replaceChildren();svg.setAttribute('viewBox','0 0 480 320');
 const make=(tag,attrs,text)=>{const n=doc.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;svg.append(n);return n};
 make('rect',{x:0,y:0,width:480,height:320,class:'diagram-bg'});
 for(const l of d.lines)make('line',{x1:l.x1,y1:l.y1,x2:l.x2,y2:l.y2,class:l.axis?'axis':'grid'});
 if(d.point.visible){make('circle',{cx:d.point.x,cy:d.point.y,r:6,class:'fiducial'});make('circle',{cx:d.point.x,cy:d.point.y,r:12,class:'fiducial-outline'})}
 if(d.pointer){const [x,y]=d.pointer;make('line',{x1:x-8,y1:y,x2:x+8,y2:y,class:'crosshair'});make('line',{x1:x,y1:y-8,x2:x,y2:y+8,class:'crosshair'})}
 make('rect',{x:10,y:10,width:28,height:27,rx:2,class:'diagram-label-bg'});
 make('text',{x:24,y:29,'text-anchor':'middle',class:'diagram-label'},d.side);
 make('rect',{x:12,y:273,width:Math.max(112,d.scaleBar.x2+11),height:37,rx:2,class:'diagram-label-bg'});
 make('line',{x1:d.scaleBar.x1,y1:d.scaleBar.y,x2:d.scaleBar.x2,y2:d.scaleBar.y,class:'scale-bar'});
 make('text',{x:d.scaleBar.x1,y:d.scaleBar.y-9,class:'diagram-label'},'1 mm nominal*');
 if(!d.point.visible){make('rect',{x:252,y:10,width:216,height:27,rx:2,class:'diagram-label-bg'});make('text',{x:460,y:29,'text-anchor':'end',class:'diagram-label'},'Fiducial outside diagram')}
}
