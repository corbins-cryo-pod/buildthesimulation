// All construction lengths are mm. Finalize once to atlas µm. +Y follows E01,
// +X faces the modiolar side there, +Z looks toward the skin-side observer.
const {PI,sin,cos,sqrt,hypot,abs,min,max}=Math;
export const P={version:'CI1032.1.0',device:'BTSD-FDA-0012',count:22,active:14,tip:14.4,diameters:[[.475,.5],[.35,.4]],
 curledPitch:.6,targetArea:.155,areaRange:[.15,.16],k:[.35,.84],exponent:1.55,arc:.452,corner:.024,foil:.014,recess:.004,
 case:[24,23,3.9],coil:[31,3.9],overall:50.5,lead:98,mp1:60,mp1Diameter:.6,markers:[16.4,17.4,18.4],alignment:2.1,
 leadRadius:13,drop:22.5,returnRadius:9,exitPitch:1.95,shaftRadius:.59,returnShaft:.395,rodLength:4.6};
const pitch=P.active/(P.count-1);
export const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
export const sub=(a,b)=>a.map((x,i)=>x-b[i]);
export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
export const norm=a=>hypot(...a);
export const um=a=>a.map(x=>Math.round(x*1e8)/1e5);
export const section=s=>P.diameters[0].map((x,i)=>(x+(P.diameters[1][i]-x)*max(0,min(1,s/P.active)))/2);
export function spine(s,bend=1){
 const t=max(0,s),k=P.k[0],dk=P.k[1]-k,phi=u=>bend*u*(k+dk*(u/P.active)**P.exponent/(P.exponent+1));
 const a=phi(t),c=cos(a),d=sin(a);
 let x=0,y=min(s,0);
 // Composite Simpson, at least 64 intervals over one turn.
 for(let i=0;i<=64&&t>0;i++){
   const h=phi(t*i/64),w=t/192*(i===0||i===64?1:i%2?4:2);
   x+=sin(h)*w;y+=cos(h)*w;
 }
 return {a,C:[x,y,0],N:[c,-d,0],T:[d,c,0],k:s<0?0:bend*(k+dk*(t/P.active)**P.exponent)};
}
export function mesh(){
 const xyz=[],indices=[],lookup=new Map();
 function pt(q){
   const v=um(q),key=v.join(',');
   if(lookup.has(key))return lookup.get(key);
   const i=xyz.length/3;xyz.push(...v);lookup.set(key,i);return i;
 }
 const tri=(a,b,c,reverse=false)=>{if(a!==b&&b!==c&&a!==c)indices.push(a,reverse?c:b,reverse?b:c)};
 const quad=(a,b,c,d,r)=>{tri(a,b,c,r);tri(a,c,d,r)};
 function bridge(A,B,r=false,closed=true){
  for(let i=0;i<A.length-(closed?0:1);i++){let j=(i+1)%A.length;quad(A[i],A[j],B[j],B[i],r)}
 }
 function fan(A,p,r=false){for(let i=0;i<A.length;i++)tri(p,A[i],A[(i+1)%A.length],r)}
 return {pt,tri,quad,fan,bridge,xyz,indices,shape:{type:'mesh',xyz,indices}};
}
export function point(g,id){return g.xyz.slice(3*id,3*id+3).map(v=>v/1000)}
export function face(g,i){
 const [a,b,c]=g.indices.slice(i,i+3).map(j=>point(g,j));
 const n=cross(sub(b,a),sub(c,a));
 return {area:norm(n)/2,center:a.map((x,j)=>(x+b[j]+c[j])/3),n};
}
export function measure(g,stop=g.indices.length,N=[0,0,1],start=0){
 let area=0,projected=0;
 for(let i=start;i<stop;i+=3){let f=face(g,i);area+=f.area;projected+=dot(f.n,N)/2}
 return {area,projected};
}
export function solidPart(id,name,mat,group,g,mask=null){
 return {id,name,group,shape:g.shape,instances:[{id:'CI1032-'+id,at:[0,0,0]}],layers:[mat],faces:{all:mat},exposed:mask?['top']:[],wetIndices:mask};
}
// Rounded plate in (angle, arc station). The pad's inner surface is also the
// socket floor. Each face mask ends at the mould seam, before the buried wall.
export function active(bend=1,first=0,last=21,density=1){
 const shell=mesh(),pads=[],sites=[],segments=[],cache=new Map();
 const B=32*density,H=12*density,W=32*density;
 function coord(s,q,h=0,r=1){
   if(!cache.has(s))cache.set(s,spine(s,bend));
   const {C,N}=cache.get(s),[a,b]=section(s),x=(b*r+h)*cos(q);
   return [C[0]+x*N[0],C[1]+x*N[1],-(a*r+h)*sin(q)];
 }
 const line=(i,n)=>2*i/n-1;
 const soft=(i,n)=>.2*line(i,n)-.8*cos(i*PI/n);
 // A fixed seam at ±1.6 rad allows successive cells to share the same rings.
 const outer=1.6;
 const angles=seq(B,i=>outer*line(i,B)).concat(seq(W,i=>outer+(2*PI-2*outer)*i/W));
 const ring=(s,r=1)=>angles.map(q=>shell.pt(coord(s,q,0,r)));
 const lo=(first-.5)*pitch,hi=last===21?P.active+.232:(last+.5)*pitch;
 for(let i=first;i<=last;i++){
   const s=i*pitch,{C,N,T,k,a:theta}=spine(s,bend),[a,b]=section(s),id='E'+String(i+1).padStart(2,'0');
   let u=P.arc/(2*a);
   for(let j=0;j<4;j++){
     let arc=0;
     for(let k=0;k<96;k++){let q=u*(k+.5)/96;arc+=hypot((a-P.recess)*cos(q),(b-P.recess)*sin(q))*u/96}
     u*=P.arc/(2*arc);
   }
   function build(L,finish){
     const g=mesh(),A=u*a,D=L/2,corner=P.corner;
     function xy(x,y,w,d,r){
       let X=x*w,Y=y*d;
       const m=max(0,abs(X)-w+r),n=max(0,abs(Y)-d+r);
       if(m*n>0){const v=1-max(m,n)/hypot(m,n);X-=Math.sign(x)*m*v;Y-=Math.sign(y)*n*v}
       return [X,Y];
     }
     const edges=seq(B,i=>[soft(i,B),-1]).concat(seq(H,j=>[1,soft(j,H)]),seq(B,i=>[-soft(i,B),1]),seq(H,j=>[-1,-soft(j,H)]));
     const rim=(obj,w,d,r,h)=>edges.map(([x,y])=>{const [X,Y]=xy(x,y,w,d,r);return obj.pt(coord(s+Y,X/a,h))});
     const grid=(obj,inset,z,rev)=>{
       let prev;
       for(let j=0;j<=H;j++){
         const row=seq(B+1,i=>{const [x,y]=xy(soft(i,B),soft(j,H),A-inset,D-inset,corner-inset);return obj.pt(coord(s+y,x/a,z))});
         if(j)obj.bridge(prev,row,rev,false);prev=row;
       }
     };
     grid(g,.006,-P.recess,false);
     const lip=rim(g,A-.006,D-.006,corner-.006,-P.recess),
       bevel=rim(g,A-.002,D-.002,corner-.002,-P.recess-.0008),
       edge=rim(g,A,D,corner,-P.recess-.003);
     g.bridge(lip,bevel,true);g.bridge(bevel,edge,true);
     const top=g.indices.length,{area,projected}=measure(g,top,N);
     if(!finish)return area;
     const base=-P.recess-P.foil,low=rim(g,A,D,corner,base);
     g.bridge(edge,low,true);grid(g,0,base,true);
     const from=shell.indices.length;
     grid(shell,0,base,false);
     let prev=rim(shell,A,D,corner,base);
     for(const [d,h] of [[0,-P.recess-.003],[.003,-.002],[.008,-.0003],[.016,0]]){
       const next=rim(shell,A+d,D+d,corner+d,h);shell.bridge(prev,next,true);prev=next;
     }
     for(let m=1;m<=5*density;m++){
       const f=m/(5*density),next=edges.map(([x,y],j)=>{
         const l=j%(B+H),pm=j<B+H?1:-1;
         const xx=pm*(l<B?line(l,B):1),yy=pm*(l<B?-1:line(l-B,H));
         const [X,Y]=xy(x,y,A+.016,D+.016,corner+.016);
         return shell.pt(coord(s+(1-f)*Y+f*yy*(i===21&&yy>0?.232:pitch/2),(1-f)*X/a+f*xx*outer));
       });
       shell.bridge(prev,next,true);prev=next;
     }
     // Back side, no conductors on the exposed surface.
     for(let j=0;j<=H;j++){
       let row=seq(W+1,l=>shell.pt(coord(s+line(j,H)*(i===21&&j>H/2?.232:pitch/2),outer+(2*PI-2*outer)*l/W)));
       if(j)shell.bridge(prev,row,false,false);prev=row;
     }
     segments.push([from,shell.indices.length]);
     const part=solidPart(id,'Pt–Ir '+id,'ptir','contacts',g,[0,top]);
     pads.push(part);
     sites.push({id,index:i,part:id,instance:part.instances[0].id,terminal:'T-'+id,face:'top',center:um(coord(s,0,-P.recess)),axisUm:um(C),normal:N,tangent:T,theta,sMm:s,kPerMm:k,
       sectionMm:[a*2,b*2],wrapDeg:2*u*180/PI,windowStationMm:L,areaUm2:projected*1e6,wetAreaUm2:area*1e6,effectiveAreaUm2:null,wetIndices:[0,top]});
   }
   let L=.345/(1-b*k*sin(u)/u);
   for(let j=0;j<3;j++)L*=P.targetArea/build(L,false);
   build(L,true);
 }
 const tail=shell.indices.length;
 let prev=ring(hi);
 if(last===21){
   // Distal ellipsoidal nose. Transition starts immediately after the last land.
   for(let i=1;i<=12;i++){
     const p=i*PI/24,next=ring(hi+(P.tip-hi)*sin(p),cos(p));shell.bridge(prev,next);prev=next;
   }
 }else shell.fan(prev,shell.pt(spine(hi,bend).C));
 // For U × T = N the ring runs counterclockwise about +T. Close both cut planes.
 shell.fan(ring(lo),shell.pt(spine(lo,bend).C),true);
 const carrier=solidPart('carrier','Tapered carrier','sil','carrier',shell);
 carrier.windows=segments;carrier.tail=tail;carrier.endCount=angles.length;
 return {carrier,pads,sites,ringAngles:angles};
}
