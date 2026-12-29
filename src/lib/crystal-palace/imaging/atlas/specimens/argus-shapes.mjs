// Local micrometres. +z faces the observation medium. Arrays contain plain data.
import {n} from '../texture.mjs';
const tau=2*Math.PI;
export function mesh(){return {type:'mesh',xyz:[],indices:[]}}
function add(g,pt){return g.xyz.push(...pt)/3-1}
function quad(g,a,b,c,d){g.indices.push(a,b,c,a,c,d)}
// The first direction travels CCW. Cross sections run inside to outside
// on the underside, outside to inside on top. Split vertices at sharp edges.
function band(g,a,b,closed=true){
  const u=a.map(p=>add(g,p)),v=b.map(p=>add(g,p));
  for(let i=0;i<u.length-!closed;i++){const j=(i+1)%u.length;quad(g,u[i],u[j],v[j],v[i])}
}
function cap(g,c,pts,reverse=false){
  const k=add(g,c),a=pts.map(p=>add(g,p));
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;g.indices.push(k,a[reverse?j:i],a[reverse?i:j]);
  }
}
function ring(N,f){return Array.from({length:N},(_,i)=>{const a=tau*i/N;return f(Math.cos(a),Math.sin(a),i)})}
export function aperture(g,x,y,halfX,halfY,sections,N=160){
  const curves=sections.map(([r,z])=>ring(N,(c,s)=>{
    const d=r||1/Math.max(Math.abs(c)/halfX,Math.abs(s)/halfY);
    return [x+d*c,y+d*s,z];
  }));
  for(let i=0;i<curves.length;i++)band(g,curves[i],curves[(i+1)%curves.length]);
  return g;
}
export function cover(x,y,D,g=mesh()){
  const {pitch:P,radius:r,recess:h,metal:t}=D;
  return aperture(g,x,y,P/2,P/2,[[r,-t],[0,-t],[0,h],[r+7,h],[r+3,h-.8],[r,h-3]]);
}
export function bay(lo,hi,D){
  const {holeX:x,holeR:r,neck:X,deck:H}=D;
  // A rectangle with an eccentric opening, including the exact four corner rays.
  const a=Array.from({length:192},(_,i)=>tau*i/192);
  for(const dx of [X-x,-D.halfX-x])for(const y of [H,-H])a.push((Math.atan2(y,dx)+tau)%tau);
  a.sort((u,v)=>u-v);
  const g=mesh(),loops=[[r,lo],[0,lo],[0,hi],[r,hi]].map(([R,z])=>a.map(t=>{
    const c=Math.cos(t),s=Math.sin(t),d=R||Math.min((c<0?X-x:-D.halfX-x)/c,H/Math.abs(s));
    return [x+d*c,s*d,z];
  }));
  loops.forEach((l,i)=>band(g,l,loops[(i+1)%4]));return g;
}
function relief(x,y){
  // Rounded, multiscale clusters. The lateral band is estimated from
  // Second Sight slide 9. Height and realization are illustrative.
  let v=0;
  for(const [s,a] of [[5.4,1.66],[2.1,.61],[.94,.30]]){
    const u=x/s+.14*n(y*.7,x*.7),w=y/s+.14*n(x*.51,y*.52);
    let d=2;
    for(let j=Math.floor(w)-1;j<=Math.floor(w)+1;j++)for(let i=Math.floor(u)-1;i<=Math.floor(u)+1;i++){
      const dx=u-i-.5-.46*n(i+7,j+77),dy=w-j-.5-.46*n(i+37,j+9);
      d=Math.min(d,dx*dx+dy*dy);
    }
    v+=a*(Math.sqrt(Math.max(.004,1-1.82*d))-.805);
  }
  return v;
}
export function contact(D,fine=false){
  const g=mesh(),r=D.radius,z=-D.metal,N=160,m=fine?3:1,K=fine?76:12;
  const circle=(radius,h)=>ring(N*m,(c,s,i)=>{
    const u=tau*((i%m)/m-.5)/N,q=radius*Math.cos(Math.PI/N)/Math.cos(u);
    return [q*c,q*s,h];
  });
  const low=circle(r,z),edge=circle(r,0);
  cap(g,[0,0,z],low,true);band(g,low,edge);
  if(fine){
    // Equal-area central sampling prevents a radial fan artifact in close SEM views.
    const W=N*m/4,L=25,row=W+1,base=g.xyz.length/3;
    const inner=[];
    for(let j=0;j<=W;j++)for(let i=0;i<=W;i++){
      const x=(i/W*2-1)*L,y=(j/W*2-1)*L;
      const k=add(g,[x,y,relief(x,y)]);
      if(i&&j)quad(g,k-row-1,k-row,k,k-1);
    }
    for(let i=0;i<W;i++)inner.push(base+i);
    for(let i=0;i<W;i++)inner.push(base+W+row*i);
    for(let i=0;i<W;i++)inner.push(base+W*row+W-i);
    for(let i=0;i<W;i++)inner.push(base+(W-i)*row);
    let last=inner;
    for(let j=1;j<=K;j++){
      const a=inner.map((k,i)=>{
        const [X,Y]=edge[(i+5*N*m/8)%(N*m)],f=j/K,x=g.xyz[3*k]*(1-f)+X*f,y=g.xyz[3*k+1]*(1-f)+Y*f;
        return add(g,[x,y,j===K?0:Math.min(1,(K-j)*.42)*relief(x,y)]);
      });
      for(let i=0;i<a.length;i++){const q=(i+1)%a.length;quad(g,last[i],a[i],a[q],last[q])}
      last=a;
    }
    return g;
  }
  const center=add(g,[0,0,fine?relief(0,0):0]);
  let prev;
  for(let k=1;k<=K;k++){
    const a=circle(r*k/K,0).map(([x,y])=>add(g,[x,y,k===K?0:
      Math.min(1,(K-k)*r/K/2)*(fine?relief(x,y):.18*n(x*.112,y*.112))]));
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      if(k===1)g.indices.push(center,a[i],a[j]);else quad(g,prev[i],a[i],a[j],prev[j]);
    }prev=a;
  }
  return g;
}
// Extrude a simple path with a rectangular cross section. At each sample
// the section is ordered (bottom right, bottom left, top left, top right)
// when looking along +x with +y on the left.
function sweep(loops){
  const g=mesh(),N=loops[0].length;
  for(let i=0;i<N;i++)band(g,loops.map(l=>l[(i+1)%N]),loops.map(l=>l[i]),false);
  for(const j of [0,loops.length-1]){
    const a=loops[j].map(p=>add(g,p));if(!j)a.reverse();
    for(let i=1;i<N-1;i++)g.indices.push(a[0],a[i],a[i+1]);
  }
  return g;
}
export function ribbon(x0,x1,half,lo,hi){
  const m=Math.ceil((x1-x0)/70);
  return sweep(Array.from({length:m+1},(_,i)=>{
    const x=x0+(x1-x0)*i/m;
    return [[x,-half,lo],[x,half,lo],[x,half,hi],[x,-half,hi]];
  }));
}
export function skirt(D){
  // Sections of the three-sided silicone perimeter. Paired polylines follow
  // Fig 1D. A clear opening remains on the left for the cable.
  const H=D.deck,X=D.halfX;
  const anchors=[
    [D.neck,-H,D.neck,-1610],[-5350,-H,-5395,-1860],[-5210,-H,-5260,-2100],
    [-4950,-H,-5050,-2250],[-4560,-H,-4640,-2350],[-3300,-H,-3310,-2550],
    [-1820,-H,-1760,-2680],[-500,-H,-390,-2730],[1160,-H,1280,-2715],
    [2160,-H,2340,-2630],[2450,-H,2730,-2560],[X,-H,3020,-2440],
    [X,-1360,3300,-2220],[X,-1110,3490,-1920],[X,-800,3600,-1500],
    [X,-390,3675,-850],[X,0,3700,0]];
  const pts=anchors.concat(anchors.slice(0,-1).reverse().map(([x,y,X,Y])=>[x,-y,X,-Y]));
  // Smooth the outer silhouette only. Preserve the rectangular inner land.
  const loops=[];
  for(let i=0;i<pts.length-1;i++){
    const p=pts[Math.max(0,i-1)],a=pts[i],b=pts[i+1],c=pts[Math.min(pts.length-1,i+2)];
    const N=Math.ceil(Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(b[2]-a[2],b[3]-a[3]))/62);
    for(let j=0;j<N+(i===pts.length-2);j++){
      const t=j/N;
      const [x,y,X,Y]=a.map((v,k)=>k<2?v+(b[k]-v)*t:
        v+(b[k]-v)*t*t*(3-2*t)+t*(1-t)*((1-t)*(b[k]-p[k])-t*(c[k]-v))/2);
      loops.push([[1,-49],[.97,-92],[.91,-116],[.78,-127],[.48,-113],[.14,-76],[0,-50],[0,6],[.13,22],[.5,39],[.77,43],[.91,33],[.977,10],[1,-20]].map(([f,z])=>[x+(X-x)*f,y+(Y-y)*f,z]));
    }
  }
  return sweep(loops);
}
// A topology example, not a lithographic mask. Nested lanes, ordered
// from the centreline out, leave a corridor around the fixation hole.
export function path(site,D){
  const [x,y]=site.center,sg=Math.sign(y),r=Math.floor(Math.abs(y)/D.pitch),i=site.index%10;
  const lane=r*10+i,offset=117+i*13,m=Math.abs(y)+offset;
  const t=32+lane*32,u=790+lane*24;
  return [[D.cut,sg*t],[D.neck,sg*t],[-4650,sg*u],[-3100,sg*u],
    [-2540,sg*m],[x-116,sg*m],[x,sg*(Math.abs(y)+offset-116)],[x,y]];
}
export function lead(points,D){
  const w=D.traceWidth/2;
  const normals=points.slice(1).map(([x,y],i)=>{
    const dx=x-points[i][0],dy=y-points[i][1],l=Math.hypot(dx,dy);return [-dy/l,dx/l];
  });
  return sweep(points.map(([x,y],i)=>{
    const a=normals[Math.max(0,i-1)],b=normals[Math.min(i,normals.length-1)],s=w/(1+a[0]*b[0]+a[1]*b[1]);
    const u=(a[0]+b[0])*s,v=(a[1]+b[1])*s,l=-D.metal-D.trace,h=-D.metal;
    return [[x-u,y-v,l],[x+u,y+v,l],[x+u,y+v,h],[x-u,y-v,h]];
  }));
}
