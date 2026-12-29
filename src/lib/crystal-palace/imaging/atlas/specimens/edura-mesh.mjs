// All coordinates are in µm. Counterclockwise outlines as seen from +z.
// Use separate boundary vertices on hard edges and shared normals on the domes.
import {P} from './edura-physics.mjs';
const TAU=2*Math.PI;
const mesh=()=>({type:'mesh',xyz:[],indices:[]});
function quad(m,a,b,c,d){
 const k=m.xyz.length/3;
 m.xyz.push(...a,...b,...c,...d);m.indices.push(k,k+1,k+2,k,k+2,k+3);
}
function wall(m,a,b,lo,hi){
 quad(m,[...a,lo],[...b,lo],[...b,hi],[...a,hi]);
}
// [y,left,right] stations with linear interpolation at the boundaries.
export function sweep(rows,h){
 const m=mesh();
 for(let i=1;i<rows.length;i++){
  const [y,l,r]=rows[i-1],[Y,L,R]=rows[i];
  const a=[l,y],b=[r,y],c=[R,Y],d=[L,Y];
  quad(m,[...a,h],[...b,h],[...c,h],[...d,h]);
  quad(m,[...d,0],[...c,0],[...b,0],[...a,0]);
  wall(m,b,c,0,h);wall(m,d,a,0,h);
  if(i===1)wall(m,a,b,0,h);
  if(i===rows.length-1)wall(m,c,d,0,h);
 }
 return m;
}
export function tube(r,R,h,N=80){
 const m=mesh(),pt=(i,t)=>[t*Math.cos(TAU*(i%N)/N),t*Math.sin(TAU*(i%N)/N)];
 for(let i=0;i<N;i++){
  const a=pt(i,R),b=pt(i+1,R),c=pt(i+1,r),d=pt(i,r);
  quad(m,[...a,h],[...b,h],[...c,h],[...d,h]);
  quad(m,[...a,0],[...d,0],[...c,0],[...b,0]);
  wall(m,a,b,0,h);wall(m,c,d,0,h);
 }
 return m;
}
function rand(a,b){
 let x=Math.imul(a,2654435761)^Math.imul(b,1597334677);
 x=Math.imul(x^(x>>>16),2246822519);x=Math.imul(x^(x>>>13),3266489917);
 return ((x^(x>>>16))>>>0)/4294967296;
}
// Seeded particle texture in a material frame. No grain is assigned conductivity.
function powder(x,y){
 const cell=.69;
 let h=0;
 for(let i=Math.floor(x/cell)-1;i<=Math.floor(x/cell)+1;i++)
 for(let j=Math.floor(y/cell)-1;j<=Math.floor(y/cell)+1;j++){
  const r=(P.powder[0]+(P.powder[1]-P.powder[0])*rand(i+93,j+37))/2;
  const u=x-cell*(i+rand(i,j)),v=y-cell*(j+rand(i+1,j-3));
  h=Math.max(h,.76*Math.sqrt(Math.max(0,r*r-u*u-v*v))+.07*rand(i-8,j+1));
 }
 return h;
}
export function crown(fine=true){
 const m=mesh(),N=160,R=P.diameter/2;
 const ring=i=>[(i%N)*TAU/N],radii=[];
 if(fine)for(let i=1;i<=117;i++)radii.push(i*.05);
 radii.push(7,10,18,30,45,60,78,96,110,120,128,135,139,142,144,146,148,149,149.7,150);
 const top=P.pass+P.raise;
 m.xyz.push(0,0,top+(fine?powder(0,0):0));
 for(const [j,r] of radii.entries()){
  const k=m.xyz.length/3;
  for(let i=0;i<N;i++){
   const a=ring(i)[0],x=r*Math.cos(a),y=r*Math.sin(a);
   const h=top-5*(r/R)**2-9*(r/R)**18;
   const relief=fine&&r<7?powder(x,y)*Math.min(1,7-r):0;
   m.xyz.push(x,y,h+relief);
   const b=k+i,c=k+(i+1)%N;
   if(!j)m.indices.push(0,b,c);
   else m.indices.push(b-N,b,c,c,c-N,b-N);
  }
 }
 m.exposedIndexCount=m.indices.length; // Only this contiguous cap participates in the electrical mask.
 const k=m.xyz.length/3-N,base=k+N;
 m.xyz.push(0,0,0);
 for(let i=0;i<N;i++)m.xyz.push(...m.xyz.slice((k+i)*3,(k+i)*3+2),0);
 for(let i=0;i<N;i++){
  const j=(i+1)%N;
  m.indices.push(base,base+1+j,base+1+i);
  const a=m.xyz.slice(3*(k+i),3*(k+i)+3),b=m.xyz.slice(3*(k+j),3*(k+j)+3);
  quad(m,[a[0],a[1],0],[b[0],b[1],0],b,a);
 }
 return m;
}
// Representative partial-depth fissures. The residual metal web stays connected.
// Topography is confined to a small band of each track, never the overcoat.
export function microfilm(){
 const m=mesh(),half=P.track/2,H=P.Au,N=80;
 const u=[-half,...Array.from({length:N+1},(_,i)=>-4+i/10),half];
 const v=u.slice(1,-1),W=u.length;
 function height(x,y){
  if(Math.abs(x)>=4||Math.abs(y)>=4)return H;
  let a=100,b=100;
  const X=x+.072*Math.sin(6*y)+.04*Math.cos(10*x),Y=y+.08*Math.cos(7*x);
  for(let i=Math.floor(X)-1;i<=Math.floor(X)+1;i++)for(let j=Math.floor(Y)-1;j<=Math.floor(Y)+1;j++){
   const d=Math.hypot(X-i-rand(i,j),Y-j-rand(i+7,j+2));
   if(d<a){b=a;a=d}else b=Math.min(d,b);
  }
  return H*(1-.88*Math.exp(-(((b-a)/.095)**2))*(.46+.54*rand(Math.floor(x),Math.floor(y))));
 }
 for(let j=0;j<v.length;j++)for(let i=0;i<W;i++){
  const k=i+W*j;
  m.xyz.push(u[i],v[j],height(u[i],v[j]));
  if(i&&j)m.indices.push(k-W-1,k-W,k,k-W-1,k,k-1);
 }
 const loop=[];
 for(let i=0;i<W-1;i++)loop.push([u[i],-4]);
 for(const y of v.slice(0,-1))loop.push([half,y]);
 for(const x of u.slice(1).reverse())loop.push([x,4]);
 for(const y of v.slice(1).reverse())loop.push([-half,y]);
 const base=m.xyz.length/3;m.xyz.push(0,0,0);
 for(const p of loop)m.xyz.push(...p,0);
 loop.forEach((a,i)=>{const j=(i+1)%loop.length;wall(m,a,loop[j],0,H);m.indices.push(base,base+j+1,base+i+1)});
 return m;
}
export function outline(y){
 const d=P.length/2;
 if(y<=-d+260)return P.width/2-260+Math.sqrt(Math.max(0,260**2-(y+d-260)**2));
 if(y<=d)return P.width/2;
 if(y<=16400)return P.width/2+3550*(y-d)/3900;
 return y<18200?5050:5050-.7*(y-18200);
}
export function paths(){
 const a=P.row,x=P.pitch;
 // Terminal order on the flared tab is an explicit routing hypothesis.
 const e=[[-x,-a,-1290,-1210,-3860],[0,-a,-1030,-925,-2820],
 [-x,a,-780,-620,-1740],[0,a,-245,-290,-700],[0,0,422,324,920],
 [x,a,x,700,2240],[x,-a,1250,1120,3650]];
 return e.map(([X,Y,lane,bus,pad],index)=>{
  const start=Y+P.land,rows=[[Y-P.land,45]];
  for(let i=-10;i<=10;i++){
   let y=i*16;rows.push([Y+y,Math.max(P.track/2,Math.sqrt(P.land**2-y*y))]);
  }
  rows.push([start,P.track/2]);
  const points=[[X,start],[lane,Y+1350],[lane,7450],[bus,8550],[bus,12500],[pad,16400],[pad,18200]];
  const center=[[X,Y],[X,start]];
  for(let k=1;k<points.length;k++){
   const [x0,y0]=points[k-1],[x1,y1]=points[k],N=x0===x1?1:18;
   for(let i=1;i<=N;i++){
    const t=i/N,xx=x0+(x1-x0)*t*t*(3-2*t),yy=y0+(y1-y0)*t;
    center.push([xx,yy]);rows.push([yy,yy===18200?265:P.track/2]);
   }
  }
  rows.splice(-1,0,[16680,265]);
  const stations=rows.map(([y,w])=>{
   const k=center.findIndex(p=>p[1]>=y);
   let cx=X;
   if(k>0){const [x0,y0]=center[k-1],[x1,y1]=center[k];cx=x0+(x1-x0)*(y-y0)/(y1-y0)}
   return [y,cx-w,cx+w];
  });
  let lengthUm=0;
  for(let j=1;j<center.length;j++){
   const [u,v]=center[j-1],[x,y]=center[j];
   lengthUm+=Math.hypot(x-u,Math.min(17100,y)-v);
  }
  return {index,X,Y,pad,bus,stations,center,lengthUm};
 });
}
