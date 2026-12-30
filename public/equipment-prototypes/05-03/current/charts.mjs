// Native input/apparent maps, same numerical scale, known edge exclusion and
// true +X columns / +Y rows. No image interpolation or measurement claim.
import {cursorXY} from "./state.mjs";
const NS="http://www.w3.org/2000/svg",mk=(name,a={},content=null)=>{const el=document.createElementNS(NS,name);for(const [k,v] of Object.entries(a))el.setAttribute(k,String(v));if(content!==null)el.textContent=content;return el};
export function range(sample,r){if(!sample)return null;let lo=Infinity,hi=-Infinity;for(const m of [sample.heightsNm,...(r?[r.apparentHeightsNm]:[])])for(const row of m)for(const v of row){lo=Math.min(lo,v);hi=Math.max(hi,v)}return [lo,hi]}
export function rgbFor(v,lo,hi,valid=true){const a=hi>lo?Math.max(0,Math.min(1,(v-lo)/(hi-lo))):0,fac=valid?1:.43;return [Math.round((57+171*a)*fac),Math.round((91+87*a)*fac),Math.round((112+5*a)*fac),255]}
export function pixels(grid,range,mask=null){const n=grid.length,data=new Uint8ClampedArray(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const valid=!mask||(x>=mask.first&&x<=mask.last&&y>=mask.first&&y<=mask.last);data.set(rgbFor(grid[y][x],...range,valid),((n-1-y)*n+x)*4)}return data}
function canvasMap(canvas,grid,scale,mask,cursor){
 const x=canvas.getContext("2d"),w=canvas.width,h=canvas.height;const col=getComputedStyle(document.documentElement);x.fillStyle=col.getPropertyValue("--plot");x.fillRect(0,0,w,h);if(!grid){x.fillStyle=col.getPropertyValue("--ink");x.font="bold 22px Arial";x.textAlign="center";x.fillText("No current surface",w/2,h/2);return}
 const n=grid.length,temp=document.createElement("canvas");temp.width=temp.height=n;const y=temp.getContext("2d"),a=y.createImageData(n,n);a.data.set(pixels(grid,scale,mask));y.putImageData(a,0,0);x.imageSmoothingEnabled=false;x.drawImage(temp,0,0,w,h);if(cursor){x.strokeStyle="#ffffff";x.lineWidth=3;x.strokeRect(cursor.x*w/n,(n-1-cursor.y)*h/n,Math.max(4,w/n),Math.max(4,h/n));x.strokeStyle="#34291c";x.lineWidth=1;x.strokeRect(cursor.x*w/n+1,(n-1-cursor.y)*h/n+1,Math.max(2,w/n-2),Math.max(2,h/n-2))}
}
export function maps(a,b,sample,r,i){const z=range(sample,r),p=r?cursorXY(r,i):null;canvasMap(a,sample?.heightsNm,z,null,p);canvasMap(b,r?.apparentHeightsNm,z,r?.validIndex,p);return z}
const text=(x,y,v,cls="",anchor="start")=>mk("text",{x,y,class:cls,"text-anchor":anchor},v);
const num=v=>Math.abs(v)>=1e5||Math.abs(v)>0&&Math.abs(v)<.001?v.toExponential(2):String(+v.toPrecision(5));
export function profile(svg,r,i){svg.replaceChildren();svg.append(text(15,26,"Paired current line","titleline"),text(465,26,"z (nm)","small","end"));
 if(!r){svg.append(text(240,170,"No current ideal acquisition","label","middle"));return}
 const at=cursorXY(r,i),n=r.coordinatesNm.length,a=r.inputHeightsNm[at.y],b=r.apparentHeightsNm[at.y],left=105,right=457,top=58,bottom=252;
 let lo=Math.min(...a,...b),hi=Math.max(...a,...b);if(hi===lo){const pad=Math.max(.5,Math.abs(lo)*.02);lo-=pad;hi+=pad}const X=j=>left+(right-left)*j/(n-1),Z=v=>bottom-(bottom-top)*(v-lo)/(hi-lo);
 svg.append(mk("rect",{x:left,y:top,width:right-left,height:bottom-top,fill:"none",stroke:"var(--line)"}));
 for(let k=0;k<=4;k++){const v=lo+(hi-lo)*k/4,y=Z(v);svg.append(mk("line",{x1:left,y1:y,x2:right,y2:y,class:"axis"}),text(left-8,y+6,num(v),"small","end"))}
 for(const [j,anchor] of [[0,"start"],[Math.floor((n-1)/2),"middle"],[n-1,"end"]])svg.append(text(X(j),276,num(r.coordinatesNm[j]),"small",anchor));
 const fx=X(r.validIndex.first),lx=X(r.validIndex.last);if(fx>left)svg.append(mk("rect",{x:left,y:top,width:fx-left,height:bottom-top,fill:"var(--line)",opacity:.24}));if(lx<right)svg.append(mk("rect",{x:lx,y:top,width:right-lx,height:bottom-top,fill:"var(--line)",opacity:.24}));
 for(const [row,col] of [[a,"var(--sense)"],[b,"var(--accent)"]])svg.append(mk("polyline",{points:row.map((v,j)=>X(j)+","+Z(v)).join(" "),fill:"none",stroke:col,"stroke-width":3}));
 svg.append(mk("line",{x1:X(at.x),x2:X(at.x),y1:top,y2:bottom,class:"guide"}),mk("circle",{cx:X(at.x),cy:Z(b[at.x]),r:4,fill:"var(--accent)",stroke:"var(--ink)"}),text((left+right)/2,302,"x (nm)","small","middle"),text(15,328,"y = "+num(r.coordinatesNm[at.y])+" nm","small"),text(465,328,"+X →","small","end"));
}

