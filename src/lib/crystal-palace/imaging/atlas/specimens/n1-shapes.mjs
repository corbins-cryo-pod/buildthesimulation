import {n1,widthAt,arc} from './n1-physics.mjs';
const tau=2*Math.PI,seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
// Build paired indexed strips. Creases duplicate vertices, never triangles.
function builder(){
  const xyz=[],indices=[];
  function strip(a,b,loop=false,reverse=false){
    const k=xyz.length/3;
    for(let j=0;j<a.length;j++)xyz.push(...a[j],...b[j]);
    for(let j=0;j<a.length-(loop?0:1);j++){
      const p=k+j*2,q=k+((j+1)%a.length)*2;
      const tri=[p,q,q+1,p,q+1,p+1];
      indices.push(...(reverse?tri.reverse():tri));
    }
  }
  function polygon(points,reverse=false){
    const k=xyz.length/3;for(const p of points)xyz.push(...p);
    for(let j=1;j+1<points.length;j++)indices.push(k,k+(reverse?j+1:j),k+(reverse?j:j+1));
  }
  return {strip,polygon,shape:{type:'mesh',xyz,indices}};
}
// Counterclockwise r-z profiles. Closing a radial strip seals the inner wall.
function turned(profile,segments=160){
  const angles=Array.isArray(segments)?segments:seq(segments,j=>tau*j/segments);
  const b=builder(),circle=([r,z])=>angles.map(a=>[r*Math.cos(a),r*Math.sin(a),z]);
  for(let k=0;k<profile.length;k++){
    const a=profile[k],c=profile[(k+1)%profile.length];
    if(!a[0]&&!c[0])continue;
    if(!a[0]||!c[0])b.polygon(circle(a[0]?a:c),!a[0]);
    else b.strip(circle(a),circle(c),true);
  }
  return b.shape;
}
// A closed 90 degree sector. The entire screw channel is empty, with
// conical seats on both sides. No black disks used to suggest openings.
export function flange(){
  const b=builder(),p=[],R=11300;
  function radius(t){return 12740+(n1.outer-12740)*Math.cos(2*t)**10}
  function polar(t,r){p.push([r*Math.cos(t),r*Math.sin(t)])}
  const theta=i=>i*tau/384;
  // Restrict the radial construction to the star-shaped central sector.
  for(let j=-40;j<=40;j++)polar(theta(j/4),radius(theta(j/4)));
  const nr=36;
  function ray(t,i){return R+(radius(t)-R)*i/nr}
  for(let i=nr-1;i>0;i--)polar(theta(10),ray(theta(10),i));
  for(let j=40;j>=-40;j--)polar(theta(j/4),R);
  for(let i=1;i<nr;i++)polar(theta(-10),ray(theta(-10),i));
  for(const start of [-48,10]){
    const line=(outer,z)=>seq(39,j=>{
      const t=theta(j+start),r=ray(t,outer);
      return [r*Math.cos(t),r*Math.sin(t),z];
    });
    for(let k=0;k<nr;k++){
    const ot=line(k+1,6100),ob=line(k+1,4900),it=line(k,6100),ib=line(k,4900);
    b.strip(ot,it);b.strip(ib,ob);if(k===nr-1)b.strip(ob,ot);if(!k)b.strip(it,ib);
    if(start<0)b.polygon([ib[0],ob[0],ot[0],it[0]]);
    else b.polygon([ib.at(-1),ob.at(-1),ot.at(-1),it.at(-1)],true);
  }
  }
  // Map each boundary sample radially from the bore to a circular profile.
  const loop=(r,z)=>p.map(([x,y])=>{
    const a=Math.atan2(y,x-n1.bore);
    return r?[n1.bore+r*Math.cos(a),r*Math.sin(a),z]:[x,y,z];
  });
  const top=loop(0,6100),base=loop(0,4900);
  b.strip(base.slice(0,81),top.slice(0,81));b.strip(base.slice(80+nr,161+nr),top.slice(80+nr,161+nr));
  const rings=[top,loop(1170,6100),loop(960,5990),loop(n1.hole,5590),loop(n1.hole,5030),loop(920,4900),base];
  for(let i=1;i<rings.length;i++)b.strip(rings[i-1],rings[i],true);
  return b.shape;
}
export function housing(add){
  // Match the flange ID exactly at the sleeve. Shared angle nodes prevent
  // the small polygon overlaps that a separate circular tessellation produces.
  const joinAngles=seq(4,k=>[...seq(38,j=>j),...seq(80,j=>38+j/4),...seq(38,j=>58+j)].map(j=>(k*96+j)*tau/384)).flat();
  function lathe(id,mat,profile){add(id,mat,turned(profile,id==='sleeve'?joinAngles:160))}
  lathe('lower-seal','rim',[[0,-450],[11200,-450],[11600,-365],[11800,-216],[11900,0],[11900,270],[11700,440],[0,440]]);
  lathe('barrel','body',[[10650,440],[11700,440],[12000,680],[12000,1080],[11820,1210],[11820,4360],[12000,4510],[12000,4900],[10650,4900]]);
  lathe('sleeve','rim',[[10650,4900],[11300,4900],[11300,6100],[10650,6100]]);
  lathe('raised-shoulder','glass',[[10650,6100],[12500,6100],[12330,6440],[12150,6930],[11800,7440],[11400,7790],[10900,8150],[10300,8400],[10300,7610],[10650,7610]]);
  lathe('face-ring','trim',[[n1.disc,7610],[10300,7610],[10300,8400],[10070,8550],[9120,8550],[8910,8470],[n1.disc,8260]]);
  lathe('recessed-face','window',[[0,7610],[n1.disc,7610],[n1.disc,8260],[8550,8360],[0,8360]]);
  add('mount','glass',flange(),seq(4,i=>({id:'mount-'+i,at:[0,0,0],rotation:[0,0,45+90*i]})));
  // Functional volumes follow PRIME Fig 01. Internal dimensions and finishes
  // are surrogates. No inferred netlist, screw length or coil turn count.
  lathe('signal-board','board',[[0,440],[9250,440],[9250,900],[0,900]]);
  const chip={type:'prism',height:560,xy:[[-1450,-1220],[1450,-1220],[1450,1220],[-1450,1220]]};
  add('signal-blocks','body',chip,seq(9,i=>({id:'block-'+i,at:[(i%3-1)*3720,(Math.floor(i/3)-1)*3300,900]})));
  lathe('cell','rim',[[0,1460],[8480,1460],[8720,1660],[8720,4790],[8520,4990],[0,4990]]);
  lathe('power-and-antenna','board',[[8720,1660],[9790,1660],[9790,4790],[8720,4790]]);
  lathe('cell-rim','trim',[[7870,4990],[9800,4990],[9800,5150],[7870,5150]]);
  lathe('ferrite','body',[[0,5150],[9960,5150],[9960,6300],[0,6300]]);
  lathe('coupling-coil-envelope','copper',[[3800,6300],[9680,6300],[9960,6500],[9960,7270],[9680,7610],[3800,7610]]);
  add('transition','flex',{type:'prism',height:160,xy:[[-3150,8700],[3150,8700],[3800,11750],[3520,n1.exitY],[-3520,n1.exitY],[-3800,11750]]},[{id:'transition',at:[0,0,-610]}]);
}
// Four strips for a swept rectangular cross-section, with sharp physical
// edges and smooth longitudinal normals. Points are [BL,BR,TR,TL].
function sweep(sections){
  const b=builder();
  for(let i=0;i<4;i++)b.strip(sections.map(q=>q[i]),sections.map(q=>q[(i+1)%4]),false,false);
  b.polygon(sections[0]);b.polygon(sections.at(-1),true);
  return b.shape;
}
function point(s,x,u){return [x,...arc(s,u)]}
export function terminal(low,high,annotate=false){
  // Common nodes at all nominal stations and at both ends of each tick.
  const grid=new Set(seq(181,i=>n1.start+20*i));
  for(let i=0;i<n1.count;i++){grid.add(i*n1.pitch-8);grid.add(i*n1.pitch+8)}
  return sweep([...grid].sort((a,b)=>a-b).map(s=>{
    const marked=annotate&&s>=0&&s<=3000&&s%n1.pitch===0;
    const w=widthAt(s)*(marked?.21:.5);
    return [point(s,-w,low),point(s,w,low),point(s,w,high),point(s,-w,high)];
  }));
}
// Each tick exactly fills a triangular partition of the PI cover. It changes
// only color. The face BETWEEN the two ticks is the address datum.
export function ticks(s){
  const b=builder();
  for(const sign of [-1,1]){
    function side(u){
      const p=[point(s-8,sign*widthAt(s-8)/2,u),point(s,sign*widthAt(s)/2,u),
        point(s+8,sign*widthAt(s+8)/2,u),point(s,sign*widthAt(s)*.21,u)];
      return sign===1?p:p.reverse();
    }
    const bottom=side(n1.core/2),top=side(n1.stack/2);
    // Use the cover wall diagonal on both sides of each non-planar interface.
    b.strip(top,bottom,true,true);
    for(const a of [bottom,top]){
      const q=sign===1?a.slice(3).concat(a.slice(0,3)):a;
      b.polygon(q,a===bottom);
    }
  }
  return b.shape;
}
// Independent cubic Hermite interpolation to the circular terminal. Fan
// angle varies by thread. Thickness is applied normal to the y-z tangent.
export function fan(thread){
  const i=thread-(n1.threads-1)/2,[dy,zEnd]=arc(n1.start),L=n1.originY+dy-n1.exitY;
  const m=Math.tan((n1.start-n1.s0)/n1.R)*L;
  return sweep(seq(61,k=>{
    const t=k/60,f=t*t*(3-2*t),x=i*(n1.entry+(n1.fan-n1.entry)*f),y=n1.exitY+t*L;
    const z=n1.exitZ+(zEnd-n1.exitZ)*f+m*t*t*(t-1);
    const a=Math.atan(((zEnd-n1.exitZ)*6*t*(1-t)+m*t*(3*t-2))/L),w=(n1.max+(n1.join-n1.max)*f)/2;
    const q=(v,d)=>[x+v*w,y-d*n1.stack/2*Math.sin(a),z+d*n1.stack/2*Math.cos(a)];
    return [q(-1,-1),q(1,-1),q(1,1),q(-1,1)];
  }));
}
