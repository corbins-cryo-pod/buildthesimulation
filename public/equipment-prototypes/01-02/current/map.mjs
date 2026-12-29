import {analytic,centerRow} from "./state.mjs";
export const MAP_SIZE=Object.freeze([1000,570]);
const PALETTE=Object.freeze({dark:{bg:"#24211d",ink:"#f0d9ad",muted:"#a99a80",grid:"#625a4a",paper:"#302b24",curve:"#a7c1bb",analytic:"#f0c98c",lo:"#39595f",hi:"#d4ab64",equal:"#7e968c",good:"#bac99e",warn:"#e99b7e"},light:{bg:"#f0e6ce",ink:"#3b3123",muted:"#695d48",grid:"#b9ab91",paper:"#e4d7ba",curve:"#335d62",analytic:"#785421",lo:"#45636d",hi:"#b2863e",equal:"#718c84",good:"#47634c",warn:"#9e402b"}});
export const fmt=(x,d=5)=>Number.isFinite(x)?String(Number(x.toPrecision(d))):"Unknown";
const exp=x=>Number.isFinite(x)?x.toExponential(2):"Unknown";
const rgb=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));
function blend(a,b,v){const A=rgb(a),B=rgb(b);return "rgb("+A.map((n,i)=>Math.round(n+(B[i]-n)*v)).join(",")+")"}
export function plotGeometry(s,r){
 if(!s||!r)return null;const c=s.config,q=analytic(c),values=centerRow(r);if(!values.length)return null;
 const min=Math.min(c.leftV,c.rightV),max=Math.max(c.leftV,c.rightV),constant=min===max,lo=constant?min-1:min,hi=constant?max+1:max;
 return {xMm:[0,c.lengthMm],potentialV:[lo,hi],boundaryV:[c.leftV,c.rightV],constant,analytic:q,points:values.map(p=>({xMm:p.xM*1000,potentialV:p.potentialV,exactV:c.leftV+(c.rightV-c.leftV)*p.xM/q.lengthM})),field:{nx:r.mesh.nx,ny:r.mesh.ny,points:r.points.map(p=>({xMm:p.xM*1000,yMm:p.yM*1000,potentialV:p.potentialV})),min,max},currentA:r.total.currentA}
}
function type(ctx,p,small=false,compact=false){ctx.textBaseline="middle";ctx.font=(small?"normal ":"bold ")+(compact?(small?32:37):(small?27:34))+ (small?'px "BTS Century", Georgia, serif':'px "BTS Gothic", Arial, sans-serif');ctx.fillStyle=p.ink}
function txt(ctx,p,t,x,y,max,align="left",color=p.ink,small=false,compact=false){type(ctx,p,small,compact);ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(t,x,y,max)}
function line(ctx,x0,y0,x1,y1,c,w=2){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke()}
function setup(canvas,theme){if(canvas.width!==MAP_SIZE[0]||canvas.height!==MAP_SIZE[1]){canvas.width=MAP_SIZE[0];canvas.height=MAP_SIZE[1]}const ctx=canvas.getContext("2d"),p=PALETTE[theme]||PALETTE.dark;ctx.fillStyle=p.bg;ctx.fillRect(0,0,...MAP_SIZE);return {ctx,p}}
function unavailable(ctx,p,kind,compact){txt(ctx,p,kind,32,35,930,"left",p.ink,false,compact);txt(ctx,p,"CURRENT SAVED STATE UNAVAILABLE",500,250,900,"center",p.warn,false,compact);txt(ctx,p,"No recovered geometry or numerical report",500,309,900,"center",p.muted,true,compact)}
export function drawPotential(canvas,s,r,theme="dark",compact=false){
 const {ctx,p}=setup(canvas,theme);if(!s){unavailable(ctx,p,"POTENTIAL / UNIFORM SLAB",compact);return}
 const c=s.config,g=plotGeometry(s,r);txt(ctx,p,"POTENTIAL / MID-ROW",32,35,680,"left",p.ink,false,compact);txt(ctx,p,"V (volts)",968,35,230,"right",p.ink,true,compact);
 txt(ctx,p,"Config R"+s.configRevision+"  ·  "+c.nx+" X subdivisions",32,79,936,"left",p.muted,true,compact);
 const x0=135,x1=940,y0=131,y1=423;ctx.fillStyle=p.paper;ctx.fillRect(x0,y0,x1-x0,y1-y0);
 if(!g){txt(ctx,p,"Solve current configuration",536,270,710,"center",p.muted,false,compact);txt(ctx,p,"No current computed field",536,323,710,"center",p.muted,true,compact)}
 else {
  const [lo,hi]=g.potentialV,X=x=>x0+(x1-x0)*x/c.lengthMm,Y=v=>y1-(y1-y0)*(v-lo)/(hi-lo);
  for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4,y=Y(v);line(ctx,x0,y,x1,y,p.grid,1.5);txt(ctx,p,fmt(v),x0-14,y,110,"right",p.muted,true,compact)}
  for(let i=0;i<=4;i++){const x=X(c.lengthMm*i/4);line(ctx,x,y0,x,y1,p.grid,1)}
  ctx.save();ctx.beginPath();ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();
  ctx.setLineDash([14,8]);line(ctx,X(0),Y(c.leftV),X(c.lengthMm),Y(c.rightV),p.analytic,7);ctx.setLineDash([]);
  ctx.strokeStyle=p.curve;ctx.lineWidth=4;ctx.beginPath();g.points.forEach((v,i)=>{const x=X(v.xMm),y=Y(v.potentialV);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.stroke();
  ctx.fillStyle=p.curve;for(const v of g.points){ctx.beginPath();ctx.arc(X(v.xMm),Y(v.potentialV),4,0,2*Math.PI);ctx.fill()}ctx.restore();
  txt(ctx,p,"0",x0,448,100,"left",p.ink,true,compact);txt(ctx,p,fmt(c.lengthMm)+" mm",x1,448,170,"right",p.ink,true,compact);
 }
 line(ctx,34,489,85,489,p.curve,5);txt(ctx,p,"Computed mid-row",96,489,420,"left",p.ink,true,compact);ctx.setLineDash([10,5]);line(ctx,515,489,566,489,p.analytic,4);ctx.setLineDash([]);txt(ctx,p,"Analytic line",579,489,385,"left",p.ink,true,compact);
 txt(ctx,p,g?"I (+X): "+fmt(r.total.currentA*1000)+" mA  ·  center "+fmt(r.total.centerV)+" V":"No solved report  ·  input geometry only",32,537,936,"left",g?p.good:p.muted,false,compact)
}
export function drawBoundary(canvas,s,r,theme="dark",compact=false){
 const {ctx,p}=setup(canvas,theme);if(!s){unavailable(ctx,p,"BOUNDARY / FIELD",compact);return}
 const c=s.config,g=plotGeometry(s,r),q=analytic(c);txt(ctx,p,"BOUNDARY / FIELD",32,35,750,"left",p.ink,false,compact);txt(ctx,p,"+X →",968,35,160,"right",p.ink,false,compact);
 txt(ctx,p,"Left "+fmt(c.leftV)+" V",32,83,430,"left",p.ink,true,compact);txt(ctx,p,"Right "+fmt(c.rightV)+" V",968,83,430,"right",p.ink,true,compact);
 const x0=132,x1=868,y0=143,y1=370,w=x1-x0,h=y1-y0;
 ctx.fillStyle=p.paper;ctx.fillRect(x0,y0,w,h);
 if(g){
  const {nx,ny,min,max,points}=g.field;
  for(let j=0;j<ny;j++)for(let i=0;i<=nx;i++){
   const v=points[j*(nx+1)+i],u=max===min?.5:Math.max(0,Math.min(1,(v.potentialV-min)/(max-min))),a=Math.max(0,(i-.5)/nx),b=Math.min(1,(i+.5)/nx),y=y1-h*(j+1)/ny;
   ctx.fillStyle=max===min?p.equal:blend(p.lo,p.hi,u);ctx.fillRect(x0+w*a,y,w*(b-a)+.6,h/ny+.6);
  }
  for(let i=0;i<=nx;i++){const x=x0+w*i/nx;line(ctx,x,y0,x,y1,p.grid,1)}
  for(let i=0;i<=ny;i++){const y=y0+h*i/ny;line(ctx,x0,y,x1,y,p.grid,1)}
 }
 ctx.fillStyle=p.analytic;ctx.fillRect(x0-13,y0-3,12,h+6);ctx.fillRect(x1+1,y0-3,12,h+6);
 ctx.setLineDash([10,6]);line(ctx,x0,y0,x1,y0,p.ink,3);line(ctx,x0,y1,x1,y1,p.ink,3);ctx.setLineDash([]);
 txt(ctx,p,"Insulated sides · section axes independently scaled",500,119,942,"center",p.muted,true,compact);
 txt(ctx,p,"0",x0,y1+23,100,"left",p.ink,true,compact);txt(ctx,p,fmt(c.lengthMm)+" mm",x1,y1+23,200,"right",p.ink,true,compact);txt(ctx,p,"Y height "+fmt(c.heightMm)+" mm",500,y1+23,330,"center",p.ink,true,compact);
 if(g){const y=419;for(let i=0;i<100;i++){ctx.fillStyle=g.constant?p.equal:blend(p.lo,p.hi,i/99);ctx.fillRect(380+i*2.4,y-9,2.6,18)}txt(ctx,p,fmt(g.field.min)+" V",364,y,240,"right",p.ink,true,compact);txt(ctx,p,fmt(g.field.max)+" V",636,y,240,"left",p.ink,true,compact);
 txt(ctx,p,r.mesh.nx+" × "+r.mesh.ny+" grid  ·  "+fmt(r.mesh.uniformDepthM*1000)+" mm uniform depth",32,467,936,"left",p.ink,true,compact);
 txt(ctx,p,"E exact "+fmt(q.electricXVm)+" V/m  ·  J exact "+fmt(q.currentDensityAm2)+" A/m²",32,532,936,"left",p.good,false,compact)
 }else {txt(ctx,p,"No computed field",500,258,680,"center",p.muted,false,compact);txt(ctx,p,"Boundary input preview only; no solved mesh",32,459,936,"left",p.muted,true,compact);txt(ctx,p,"Solve to show potential and numerical mesh",32,532,936,"left",p.muted,true,compact)}
}
export function studyRows(r){return r?.study.map(q=>[q.nx+" × "+q.ny,exp(q.currentErrorA),exp(q.maxPotentialErrorV),exp(q.relativeResidual),String(q.iterations)])??[]}
