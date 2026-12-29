import {VOLUME} from './identity.mjs';
export const PRIMARY=Object.freeze({width:800,height:452}),SIDE=Object.freeze({width:800,height:500});
export const SLICE_FRAME=Object.freeze({left:174,top:56,width:432,height:324});
export function cellAtPixel(model,s,x,y){
 const f=SLICE_FRAME;if(!Number.isFinite(x)||!Number.isFinite(y)||x<f.left||x>=f.left+f.width||y<f.top||y>=f.top+f.height)return null;
 const [nx,ny]=VOLUME.shape.map(n=>n/(2**s.level)),d=model.inspect(s).shown;
 const ix=Math.floor((x-f.left)*nx/f.width),iy=ny-1-Math.floor((y-f.top)*ny/f.height);
 const point=[...model.worldCell(s.level,[ix,iy,d.indexVox[2]])];point[2]=s.cursor[2];return point
}
export function worldToPixel(world){const f=SLICE_FRAME;return [f.left+(world[0]-VOLUME.originNm[0])/(VOLUME.shape[0]*VOLUME.pitchNm[0])*f.width,f.top+f.height-(world[1]-VOLUME.originNm[1])/(VOLUME.shape[1]*VOLUME.pitchNm[1])*f.height]}
function label(ctx,s,x,y,{size=24,align='left',color='#f2dfb9',face='ui-monospace, monospace'}={}){ctx.font=size+'px '+face;ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(s,x,y)}
export const PALETTE=Object.freeze({
 dark:Object.freeze({bg:'#22201d',ink:'#f3e2bd',muted:'#cfbb98',grid:'#665f50',seam:'#eeb66e',cursor:'#fff3d5',trace:'#ffcf75',seg17:'#719a99',seg52:'#c28a67',blank:'#77736c'}),
 light:Object.freeze({bg:'#e9dcc4',ink:'#302b24',muted:'#615747',grid:'#a49a87',seam:'#9d541e',cursor:'#201b14',trace:'#7b3918',seg17:'#427777',seg52:'#a55f45',blank:'#beb5a5'})
});
export function drawSlice(g,s,model,style){
 const {left,top,width,height}=SLICE_FRAME,nx=16/(2**s.level),ny=12/(2**s.level),dx=width/nx,dy=height/ny,d=model.inspect(s),vz=d.shown.indexVox[2];
 g.save();g.clearRect(0,0,PRIMARY.width,PRIMARY.height);g.fillStyle=style.bg;g.fillRect(0,0,PRIMARY.width,PRIMARY.height);
 label(g,'XY · '+(s.level?'2× coarse':'Native')+' · Z '+vz,20,32,{size:27,color:style.ink});
 const colors={0:style.blank,17:style.seg17,52:style.seg52};
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const p=model.cell(s.level,[i,j,vz]),x=left+i*dx,y=top+(ny-1-j)*dy;g.fillStyle=colors[p.segmentId]??style.blank;g.globalAlpha=.43+p.intensity/255*.57;g.fillRect(x,y,dx+.1,dy+.1);g.globalAlpha=1}
 g.strokeStyle=style.grid;g.lineWidth=1.2;g.beginPath();
 for(let i=0;i<=nx;i++){g.moveTo(left+i*dx,top);g.lineTo(left+i*dx,top+height)}
 for(let i=0;i<=ny;i++){g.moveTo(left,top+i*dy);g.lineTo(left+width,top+i*dy)}g.stroke();
 g.strokeStyle=style.seam;g.lineWidth=2.5;g.setLineDash([7,5]);g.beginPath();g.moveTo(left+width/2,top);g.lineTo(left+width/2,top+height);g.stroke();g.setLineDash([]);
 label(g,'LEFT',left-13,top+62,{size:24,align:'right',color:style.muted});label(g,'RIGHT',left+width+13,top+22,{size:24,color:style.muted});
 label(g,'Y ↑',left-15,top+height/2,{size:25,align:'right',color:style.ink});label(g,'X →',left+width+13,top+height/2,{size:25,color:style.ink});
 label(g,'−200',left-15,top+height,{size:22,align:'right',color:style.ink});label(g,'−104',left-15,top+18,{size:22,align:'right',color:style.ink});
 label(g,'1000',left,top+height+29,{size:23,color:style.ink});label(g,'1064',left+width/2,top+height+29,{size:23,align:'center',color:style.seam});label(g,'1128',left+width,top+height+29,{size:23,align:'right',color:style.ink});
 const active=s.nodes.filter(n=>Math.floor((n.worldNm[2]-VOLUME.originNm[2])/(VOLUME.pitchNm[2]*2**s.level))===vz);
 g.save();g.beginPath();g.rect(left,top,width,height);g.clip();g.strokeStyle=style.trace;g.fillStyle=style.trace;g.lineWidth=3;
 for(const n of active){const [x,y]=worldToPixel(n.worldNm),prev=active.find(p=>p.id===n.prevNodeId);if(prev){g.beginPath();g.moveTo(...worldToPixel(prev.worldNm));g.lineTo(x,y);g.stroke()}g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill()}
 const [x,y]=worldToPixel(s.cursor);g.strokeStyle=style.cursor;g.lineWidth=3;g.beginPath();g.arc(x,y,10,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(x-15,y);g.lineTo(x-8,y);g.moveTo(x+8,y);g.lineTo(x+15,y);g.stroke();g.restore();
 label(g,'nm · dashed = tile seam',20,441,{size:25,color:style.muted});g.restore();
 return {frame:SLICE_FRAME,level:s.level,shape:[nx,ny],zIndex:vz,selectedPixel:worldToPixel(s.cursor),activeNodes:active.map(n=>n.id),sourceLabel:d.shown.segmentId}
}
export function drawProvenance(g,s,model,style){
 const d=model.inspect(s),p=d.shown,n=d.native,c=d.coarse,seg=p.segmentId;
 g.save();g.clearRect(0,0,SIDE.width,SIDE.height);g.fillStyle=style.bg;g.fillRect(0,0,SIDE.width,SIDE.height);
 label(g,'SYNTHETIC PROVENANCE',24,42,{size:31,color:style.ink});
 const rows=[['Volume',VOLUME.id+' / '+VOLUME.revision],['World XYZ',s.cursor.join(', ')+' nm'],['Shown label / tile',String(seg)+' / '+p.tileId],['Native index',n.indexVox.join(', ')+' · '+n.segmentId],['Coarse index',c.indexVox.join(', ')+' · '+c.segmentId],['Annotation','r'+s.annotationRevision+' · '+s.nodes.length+' nodes'],['Session','r'+s.revision+(s.hold?' · HELD':'')]];
 for(const [i,[k,v]] of rows.entries()){let y=94+i*49;label(g,k,24,y,{size:24,color:style.muted});label(g,v,776,y,{size:24,align:'right',color:style.ink})}
 g.strokeStyle=style.grid;g.beginPath();g.moveTo(24,432);g.lineTo(776,432);g.stroke();label(g,d.scaleAgreement?'Native/coarse label agree':'Native/coarse label DIFFER',24,473,{size:29,color:d.scaleAgreement?style.ink:style.seam});g.restore();
 return {rows,scaleAgreement:d.scaleAgreement,shownLabel:seg}
}
