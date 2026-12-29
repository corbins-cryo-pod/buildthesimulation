import {D,half,outside,movePoint} from './fine-data.mjs';
const {cos,sin,PI,hypot,sqrt}=Math;
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
function builder(){
 const xyz=[],indices=[];
 const pt=p=>{xyz.push(...p);return xyz.length/3-1};
 const tri=(a,b,c)=>indices.push(a,b,c);
 const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
 function join(a,b,wrap=true){
   for(let j=0;j<a.length-(wrap?0:1);j++){const k=(j+1)%a.length;quad(a[j],a[k],b[k],b[j])}
 }
 const face=(...a)=>quad(...a.map(pt));
 function finish(reverse=false){if(reverse)indices.reverse();return {type:'mesh',xyz,indices}}
 return {pt,tri,quad,face,join,finish};
}
// Maps a square to a circular well using four fans. Other rings follow exact
// multiples of the same angle so the final rim meets the shared 160-sided disk.
function recess(g,x,z,y,size,profile,sign,transform,cap=false){
 const pos=(u,v,h)=>g.pt(transform([x+u,h,z+v]));
 const square=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>pos(size*a,size*b,y));
 const ring=([r,h])=>seq(160,k=>{const t=k*PI/80-3*PI/4;return pos(r*cos(t),r*sin(t),h)});
 let prev=ring(profile[0]);
 for(let i=0;i<4;i++){
   const a=square[i],b=square[(i+1)%4],k=40*i;
   for(let j=k;j<k+40;j++)g.tri(j<k+20?a:b,prev[(j+1)%160],prev[j]);
   g.tri(a,b,prev[k+20]);
 }
 for(const row of profile.slice(1)){
   const next=ring(row);g.join(prev,next);prev=next;
 }
 if(cap){const m=pos(0,0,profile.at(-1)[1]);for(let j=0;j<160;j++)g.tri(m,prev[j],prev[(j+1)%160])}
}
const mouth=()=>[...seq(9,i=>[D.diameter/2+D.lip*(1-sin(i*PI/16)),half+D.lip*(1-cos(i*PI/16))]),[D.diameter/2,half+D.recess+D.foil]];
// The side profile is CCW, viewed from +Z. Extrude the exact rounded slot,
// offsetting each outside corner at the axial edges to form a rolled rim.
function outline(sites,delta){
 const a=[],r=D.radius,p=D.width/2-r,c=D.corner,X=D.left,Y=outside,R=D.right;
 const line=(x,y,tag='')=>a.push([x,y,tag]);
 line(X+delta,0);line(-D.width/2-delta,0);
 for(let i=1;i<=32;i++){const t=PI/2-i*PI/64;line(-p-(r+delta)*sin(t),(r+delta)*cos(t))}
 for(const site of sites){const x=site.center[0];line(x-D.cut,half+delta,site);line(x+D.cut,half+delta)}
 line(p,half+delta);
 for(let i=1;i<=32;i++){const t=i*PI/64;line(p+(r+delta)*sin(t),i===32?0:(r+delta)*cos(t))}
 line(D.snapX-980,0,'snap');line(D.snapX+980,0);line(R-c,0);
 for(let i=1;i<=12;i++){const t=i*PI/24;line(R-c+(c-delta)*sin(t),c-delta-(c-delta)*cos(t))}
 line(R-delta,Y-c);
 for(let i=1;i<=12;i++){const t=i*PI/24;line(R-c+(c-delta)*cos(t),Y-c+(c-delta)*sin(t))}
 line(D.snapX+980,Y-delta,'top');line(D.snapX-980,Y-delta);
 line(-D.width/2,Y-delta);line(X+c,Y-delta);
 for(let i=1;i<=12;i++){const t=i*PI/24;line(X+c-(c-delta)*sin(t),Y-c+(c-delta)*cos(t))}
 return a;
}
// Ear clipping for a simple planar end. Retain collinear vertices at partitions.
function cap(g,loop,transform,z){
 const p=loop.map(([x,y])=>transform([x,y,z])),idx=p.map(g.pt),list=p.map((_,i)=>i);
 const area=(i,j,k)=>(p[j][0]-p[i][0])*(p[k][1]-p[i][1])-(p[j][1]-p[i][1])*(p[k][0]-p[i][0]);
 while(list.length>2){
   const n=list.length;
   const e=list.findIndex((j,b)=>{
     const i=list[(b+n-1)%n],k=list[(b+1)%n];
     if(area(i,j,k)<1e-6)return false;
     if(list.some(l=>l!==i&&l!==j&&l!==k&&area(i,j,l)>=-1e-6&&area(j,k,l)>=-1e-6&&area(k,i,l)>=-1e-6))return false;
     g.tri(idx[i],idx[j],idx[k]);return true;
   });
   if(e<0)throw Error('Unclosed axial profile'+JSON.stringify(list.map(i=>p[i])));list.splice(e,1);
 }
}
export function shell(sites,side,deg){
 const g=builder(),flip=builder(),front=builder(),end=D.depth/2,b=D.round;
 const trans=([x,y,z])=>movePoint([x,side*y,z],side,deg);
 const upper=([x,y,z])=>movePoint([x,y,z],1,deg);
 const base=outline(sites,0);
 // Central band, partitioned only where blind wells or the snap interrupt it.
 const rows=[...new Set([-end+b,-D.axial-D.cut,-980,-D.axial+D.cut,D.axial-D.cut,980,D.axial+D.cut,end-b])].sort((a,b)=>a-b);
 for(let i=0;i<base.length;i++){
   const [x,y,tag]=base[i],[u,v]=base[(i+1)%base.length];
   const hole=typeof tag==='object'?tag:null;
   const at=hole?hole.center[2]:0,rad=hole?D.cut:980;
   const cut=hole||side<0&&(tag==='snap'||tag==='top');
   for(let j=0;j<rows.length-1;j++){
     const a=rows[j],d=rows[j+1];
     if(cut&&a>=at-rad&&d<=at+rad)continue;
     g.face(...[[x,y,a],[u,v,a],[u,v,d],[x,y,d]].map(trans));
   }
   if(hole)recess(g,hole.center[0],at,half,D.cut,mouth(),1,trans,true);
 }
 // The socket is open at both ends. A wider distal counterbore seats the stud.
 if(side<0){
   recess(g,D.snapX,0,0,980,[[755,0],[701,24],[D.bore,72],[D.bore,1380],[D.flare,1530]],1,trans);
   recess(flip,D.snapX,0,outside,980,[[870,outside],[820,outside-24],[D.flare,outside-70],[D.flare,1530]],1,trans);
 }
 for(const sign of [-1,1]){
   let prev;
   for(let j=0;j<=10;j++){
     const a=j*PI/20,delta=b*(1-cos(a)),z=sign*(end-b+b*sin(a));
     const loop=outline(sites,delta),ids=loop.map(([x,y])=>g.pt(trans([x,y,z])));
     if(prev)sign>0?g.join(prev,ids):g.join(ids,prev);
     prev=ids;
     if(j===10)cap(sign>0?g:front,loop,upper,z);
   }
 }
 // End caps use the unmirrored contour for triangulation.
 const parts=[g.finish(),flip.finish(true),front.finish(true)];
 if(side<0)for(const [j,m] of parts.entries()){
   if(j===2)for(let k=1;k<m.xyz.length;k+=3)m.xyz[k]*=-1;
   else if(!j)for(let k=m.xyz.length-base.length*3+1;k<m.xyz.length;k+=3)m.xyz[k]*=-1;
 }
 const xyz=[],indices=[];
 for(const m of parts){const offset=xyz.length/3;xyz.push(...m.xyz);indices.push(...m.indices.map(i=>i+offset))}
 if(side<0)indices.reverse();
 return {type:'mesh',xyz,indices};
}
// Local inspection crop cut from the flat region. Its four artificial sides
// and the back of the silicone are insulating. Only the real metal top is active.
export function couponWall(){
 const g=builder(),s=D.cut,y=half,h=outside;
 const tf=([x,y,z])=>[x,z,half+D.recess-y];
 recess(g,0,0,y,s,mouth(),1,tf,true);
 const a=[[-s,-s],[s,-s],[s,s],[-s,s]];
 const ring=k=>a.map(([x,z])=>g.pt(tf([x,k,z])));
 const lo=ring(h),hi=ring(y);g.join(lo,hi);g.quad(...ring(h).reverse());
 return g.finish();
}
// Lathe around local Z. Counterclockwise rings run from bottom to top.
export function lathe(profile,n=80){
 const g=builder();let prev;
 for(const [r,z] of profile){
   const loop=seq(n,i=>g.pt([r*cos(2*PI*i/n),r*sin(2*PI*i/n),z]));
   if(prev)g.join(prev,loop);
   else {const m=g.pt([0,0,z]);for(let i=0;i<n;i++)g.tri(m,loop[(i+1)%n],loop[i])}
   prev=loop;
 }
 const m=g.pt([0,0,profile.at(-1)[1]]);
 for(let i=0;i<n;i++)g.tri(m,prev[i],prev[(i+1)%n]);
 return g.finish();
}
function sub(a,b){return a.map((x,i)=>x-b[i])}
function cross([x,y,z],[i,j,k]){return [y*k-z*j,z*i-x*k,x*j-y*i]}
function unit(v){const q=hypot(...v);return v.map(x=>x/q)}
export function sweep(points,radius,bore=0,n=12){
 const g=builder(),rings=[],inner=[];let u=[0,0,1];
 for(let i=0;i<points.length;i++){
   const p=points[i],t=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));
   const v=unit(cross(t,u));u=cross(v,t);
   const ring=r=>seq(n,j=>g.pt(p.map((x,k)=>x+r*(cos(2*PI*j/n)*u[k]+sin(2*PI*j/n)*v[k]))));
   const outer=ring(typeof radius==='function'?radius(i/(points.length-1)):radius);
   rings.push(outer);
   if(i)g.join(rings[i-1],outer);
   if(bore){inner.push(ring(bore));if(i)g.join(inner[i],inner[i-1])}
 }
 for(const i of [0,points.length-1]){
   if(bore)i?g.join(rings[i],inner[i]):g.join(inner[i],rings[i]);
   else {const m=g.pt(points[i]);for(let j=0;j<n;j++){const a=rings[i][j],b=rings[i][(j+1)%n];i?g.tri(m,a,b):g.tri(m,b,a)}}
 }
 return g.finish();
}
// Four insulated conductors branch to alternating axial positions. Each pair
// occupies its own lane. Transition into four phase-spaced helices in one tube.
export function cable(side,deg,sites){
 const line=t=>[D.left-t,side*(1130+380*(1-cos(t*.00029))),-810*(t/D.tail)**2];
 const tube=seq(63,i=>line(D.tail*i/62));
 const relief=sweep(seq(19,i=>line(1460*i/18)),u=>D.tube+10+(D.relief-D.tube-10)*(1-u)**2,D.tube,48);
 const wires=sites.map((site,j)=>{
   const [x,,z]=site.center,sz=Math.sign(z),lane=j<2?320:116,level=j<2?1250:1010;
   const start=[x,side*(half+D.recess+D.foil+D.back),z];
   const path=[start,[x,side*980,z],[x-40,side*level,z-sz*230],[x-530,side*level,z-sz*820],
    [x-920,side*level,sz*lane],[x-1270,side*level,sz*lane],[-4900,side*level,sz*lane],[-5600,side*level,sz*lane]];
   // Smooth the bends without moving the junction or shifting long straight legs.
   for(let k=0;k<3;k++)path.splice(0,path.length,path[0],...path.slice(1).flatMap((b,i)=>[.25,.75].map(t=>b.map((v,a)=>t*v+(1-t)*path[i][a]))),path.at(-1));
   const pts=path.map(p=>movePoint(p,side,deg));
   const phase=[1,-1,3,-3][j]*PI/4;
   for(let i=0;i<=182;i++){
     const t=D.tail*i/182,theta=phase+2*PI*(Math.max(0,t-150)+Math.min(150,t)**2/600)/D.turn;
     const [a,b,c]=line(t);pts.push([a,b+side*D.coil*cos(theta),c+D.coil*sin(theta)]);
   }
   return {id:site.key,points:pts,metal:sweep(pts,D.wire),coat:sweep(pts.slice(4),D.jacket,D.wire)};
 });
 return {relief,wires,tube:sweep(tube,D.tube,D.tubeInside,36)};
}
