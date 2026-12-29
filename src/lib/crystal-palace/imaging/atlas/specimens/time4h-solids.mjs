// Closed geometry for the loop, round wires and insulating sleeves.
// A path is swept using a transported normal to prevent twists at inflections.
const add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]);
const sub=(a,b)=>add(a,b,-1);
const unit=a=>a.map(x=>x/Math.hypot(...a));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const tau=Math.PI*2;
export function frames(points){
  let b;
  return points.map((p,i)=>{
    const t=unit(sub(points[Math.min(points.length-1,i+1)],points[Math.max(i-1,0)]));
    b??=Math.abs(t[2])<.9?[0,0,1]:[0,1,0];
    const n=unit(cross(b,t));const up=b=cross(t,n);
    return (a,d)=>add(add(p,n,a),up,d);
  });
}
function sweep(rings,inside=null){
  const xyz=[],indices=[],n=rings[0].length,l=rings.length;
  function quad(a,b,c,d){indices.push(a,b,c,a,c,d)}
  function skin(rows,rev){
    const base=xyz.length/3;
    for(const row of rows)for(const v of row)xyz.push(...v);
    for(let k=0;k<l-1;k++)for(let j=0;j<n;j++){
      const a=base+k*n+j,b=base+k*n+(j+1)%n;
      if(rev)quad(b,a,a+n,b+n);else quad(a,b,b+n,a+n);
    }
  }
  skin(rings,false);if(inside)skin(inside,true);
  for(const i of [0,l-1]){
    const start=xyz.length/3;
    for(const row of inside?[rings[i],inside[i]]:[rings[i]])for(const v of (i?row:row.slice().reverse()))xyz.push(...v);
    if(inside)for(let j=0;j<n;j++){
      const a=start+j,b=start+(j+1)%n;quad(a,b,b+n,a+n);
    }else for(let j=1;j<n-1;j++)indices.push(start,start+j,start+j+1);
  }
  return {type:'mesh',xyz,indices};
}
export function tube(path,radius,n=10,bore=0){
  const f=frames(path);
  const ring=r=>f.map((at,i)=>Array.from({length:n},(_,j)=>{
    const a=tau*j/n,v=typeof r==='number'?r:r[i];
    return at(v*Math.cos(a),v*Math.sin(a));
  }));
  return sweep(ring(radius),bore?ring(bore):null);
}
export function loopMesh(p,h){
  // tangent = (0,cos(t),-sin(t)), transverse frame (X, -radial).
  const rows=Array.from({length:97},(_,j)=>{
    const t=Math.PI*j/96,a=p.strip/2,b=h/2;
    return [[-a,b],[a,b],[a,-b],[-a,-b]].map(([x,r])=>[x,(p.foldRadius+r)*Math.sin(t),(p.foldRadius+r)*Math.cos(t)]);
  });
  return sweep(rows);
}
export function cableAxis(p){
  // Preserve the projected chord of Fig. 2a. Solve a depth bow for 100 mm.
  const sample=(a,i)=>[53300*i,15500*i*i,a*(1-Math.cos(tau*i))];
  const rows=amp=>Array.from({length:289},(_,k)=>sample(amp,k/288));
  const length=path=>path.slice(1).reduce((s,q,i)=>s+Math.hypot(...sub(q,path[i])),0);
  let lo=0,hi=40000;
  for(let k=0;k<45;k++){const mid=(lo+hi)/2;if(length(rows(mid))>p.cable)hi=mid;else lo=mid}
  const path=rows((lo+hi)/2);
  const arc=[0];
  for(let i=1;i<path.length;i++)arc.push(arc[i-1]+Math.hypot(...sub(path[i],path[i-1])));
  return {path,arc,length:arc.at(-1)};
}
export function harness(p,part,place,total){
  const {path,arc}=cableAxis(p),f=frames(path);
  const start=[37000,0,0];
  function item(id,mat,shape,at,group='lead',rotation=[0,0,0]){
    part(id,mat,shape,group);place(id,id+'-01',at,rotation);
  }
  item('hose','silicone',tube(path,p.tubeRadius,20,p.windRadius+p.jacketRadius+15),start);
  for(let j=0;j<p.wireCount;j++){
    const line=f.map((at,i)=>{
      const t=tau*(j/p.wireCount+p.windTurns*arc[i]/p.cable);
      return at(p.windRadius*Math.cos(t),p.windRadius*Math.sin(t));
    });
    item('wire-'+(j+1),'alloy',tube(line,p.wireRadius,6),start);
    item('jacket-'+(j+1),'pei',tube(line,p.jacketRadius,6,p.wireRadius),start);
  }
  // Ceramic broadens outside the metalled ribbon. Boot and terminal bodies
  // are envelopes. No assumed wire-to-pin assignment is made here.
  item('transition','ceramic',{type:'prism',height:2*p.foldRadius-total,
    xy:[[0,-1120],[3000,-1920],[12900,-1920],[14700,-1040],[14700,1040],[12900,1920],[3000,1920],[0,1120]]},
    [16100,0,-p.foldRadius+total/2],'joint');
  item('relief','boot',tube([[0,0,0],[1550,0,0],[3000,0,0],[4100,0,0],[6200,0,0]],[1470,1520,1200,1210,p.tubeRadius],24),[30800,0,0],'joint');
  const cx=96800,cy=15500;
  function disc(id,mat,r,h,x,y,z){item(id,mat,{type:'cylinder',radius:r,height:h},[cx+x,cy+y,z],'plug')}
  disc('mount','boot',6500,2700,0,0,-1350);
  for(const [i,ang] of [-.99,.34].entries()){
    // Annular mounting lugs tangent to the scalloped edge.
    const d=6500+2020;
    item('lug-'+i,'boot',tube([[0,0,0],[0,0,2200]],2020,48,880),[cx+d*Math.cos(ang),cy+d*Math.sin(ang),-1350],'plug');
    const u=[Math.cos(ang),Math.sin(ang)];
    const tab=[[5900,-1250],[7550,-1250],[7550,1250],[5900,1250]].map(([a,b])=>[a*u[0]-b*u[1],a*u[1]+b*u[0]]);
    item('lug-bond-'+i,'boot',{type:'prism',height:500,xy:tab},[cx,cy,-1850],'plug');
  }
  disc('bezel','alloy',p.connector/2,1100,-1180,0,1350);
  disc('insert','ivory',2080,360,-1180,0,2450);
  // 3–3–4–3–3 contacts. Visible ends only.
  let socket=0;
  for(let row=0;row<5;row++){
    const count=row===2?4:3;
    for(let j=0;j<count;j++){
      const x=-1180+(j-(count-1)/2)*770,y=(row-2)*650;
      item('socket-'+(++socket),'alloy',tube([[0,0,0],[0,0,260]],235,24,150),[cx+x,cy+y,2810],'plug');
      disc('contact-pin-'+socket,'pin',150,125,x,y,2810);
    }
  }
  // A single continuous loop from the needle eye, through the PI bend and back.
  const y=p.run,z=p.foldRadius-total/2-p.threadD/2;
  const points=[[13700,14200,0],[11000,14400,0],[5400,13000,0],[2000,y,z],[300,y,z],[-300,y,z],[-1400,y+650,0],[-1400,y+2000,0],[2400,16100,0],[8100,15500,0],[13700,14350,0]];
  const curve=[];
  for(let i=0;i<points.length-1;i++)for(let j=0;j<10;j++){
    const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(i+2,points.length-1)],t=j/10;
    curve.push(b.map((v,k)=>.5*(2*v+(-a[k]+c[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t*t+(-a[k]+3*v-3*c[k]+d[k])*t*t*t)));
  }
  curve.push(points.at(-1));
  // Keep the sling tangent to, and completely inside, the return bend.
  for(const v of curve)if(Math.abs(v[0])<280&&v[1]<y+200){v[1]=y;v[2]=z}
  item('sling','suture',tube(curve,p.threadD/2,10),[0,0,0],'needle');
  const needle=Array.from({length:49},(_,j)=>[j*235,-3700*Math.sin(j/48*1.42),0]);
  item('needle','steel',tube(needle,needle.map((_,j)=>Math.min(145,2+(48-j)*12)),16),[13650,14275,0],'needle');
}
