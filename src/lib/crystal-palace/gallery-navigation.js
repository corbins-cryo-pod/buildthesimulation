// The same convex tread and deck outlines drive floor sampling, picking and
// the rigid bodies. Index them in plan because spiral turns overlap vertically.
export function galleryNavigation(plan) {
  const cells=new Map();
  const key=(x,z)=>Math.floor(x)+64*Math.floor(z);
  const bounds=(pts)=>[Math.min(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[0])),
    Math.min(...pts.map(p=>p[2])),Math.max(...pts.map(p=>p[2]))];
  function index(item,points,pad,type){
    const [left,right,front,back]=bounds(points);
    for(let x=Math.floor(left-pad);x<=Math.floor(right+pad);x++)for(let z=Math.floor(front-pad);z<=Math.floor(back+pad);z++){
      const k=key(x,z);
      if(!cells.has(k))cells.set(k,{slabs:[],guards:[]});
      cells.get(k)[type].push(item);
    }
  }
  for(const slab of plan.slabs)index(slab,slab.corners,0,'slabs');
  const guards=[...plan.rails.map(({a,b})=>({a,b,r:.025,h:1.04,min:Math.min(a[1],b[1])-.06})),
    ...plan.posts.map(({p,r,h})=>({a:p,b:p,r,h,min:0}))];
  for(const g of guards)index(g,[g.a,g.b],.6,'guards');
  function contains(slab,x,z){
    let pos=false,neg=false;
    const pts=slab.corners;
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length];
      const cross=(b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]);
      if(cross>1e-7)pos=true;
      if(cross< -1e-7)neg=true;
      if(pos&&neg)return false;
    }
    return true;
  }
  function nearGuard(g,x,z,y,height,radius){
    if(y+height<g.min || y>Math.max(g.a[1],g.b[1])+g.h)return false;
    const dx=g.b[0]-g.a[0],dz=g.b[2]-g.a[2];
    const t=Math.max(0,Math.min(1,((x-g.a[0])*dx+(z-g.a[2])*dz)/(dx*dx+dz*dz||1)));
    const railY=g.a[1]+t*(g.b[1]-g.a[1]);
    return y<=railY+g.h && y+height>=railY-.06 &&
      (x-g.a[0]-t*dx)**2+(z-g.a[2]-t*dz)**2<(g.r+radius)**2;
  }
  function clear(x,z,y,radius){
    const cell=cells.get(key(x,z));
    if(!cell)return true;
    if(cell.guards.some(g=>nearGuard(g,x,z,y+.005,1.77,radius)))return false;
    return !cell.slabs.some(s=>s.y>y+.015 && s.y-s.depth<y+1.78 && contains(s,x,z));
  }
  function floorAt(x,z,y){
    if(!Number.isFinite(y))return null;
    // At a shared nosing both adjacent tread polygons contain the point.
    // Take the upper surface so the lower one cannot strand a foot on the riser.
    let highest=null;
    for(const s of cells.get(key(x,z))?.slabs??[]){
      if(Math.abs(s.y-y)>.205 || (highest!==null && s.y<=highest))continue;
      if(contains(s,x,z))highest=s.y;
    }
    return highest;
  }
  function raycast(origin,dir,max){
    if(Math.abs(dir.y)<1e-8)return null;
    let nearest=null;
    // Check each unique elevation once. Multiple spiral treads and the hall
    // floor can occupy the same point in plan.
    for(const y of levels){
      const distance=(y-origin.y)/dir.y;
      if(distance<.003 || distance>=max || (nearest && distance>=nearest.distance))continue;
      const x=origin.x+distance*dir.x,z=origin.z+distance*dir.z;
      if(cells.get(key(x,z))?.slabs.some(s=>s.y===y && contains(s,x,z)))nearest={x,y,z,distance};
    }
    return nearest;
  }
  function railAt(x,y,z,r=.025){
    return cells.get(key(x,z))?.guards.some(g=>nearGuard(g,x,z,y,0,r))??false;
  }
  function hitsGuard(g,o,d,end) {
    const dx=g.b[0]-g.a[0], dz=g.b[2]-g.a[2], length=Math.hypot(dx,dz);
    const ux=length?dx/length:1, uz=length?dz/length:0;
    const x=o.x-g.a[0], z=o.z-g.a[2], along=x*ux+z*uz, velocity=d.x*ux+d.z*uz;
    const slope=length?(g.b[1]-g.a[1])/length:0;
    let near=0,far=end;
    for(const [p,v,lo,hi] of [
      [along,velocity,-g.r,length+g.r],
      [z*ux-x*uz,d.z*ux-d.x*uz,-g.r,g.r],
      [o.y-g.a[1]-along*slope,d.y-velocity*slope,-.06,g.h],
    ]){
      if(Math.abs(v)<1e-8){if(p<lo || p>hi)return false;continue;}
      const a=(lo-p)/v,b=(hi-p)/v;
      near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
      if(near>far)return false;
    }
    return true;
  }
  let serial=0;
  function blocksGuards(origin,direction,end){
    // Each grid bucket includes a .6 m guard margin. Sample within that
    // overlap, then intersect the actual sloping rail once per candidate.
    const steps=Math.max(1,Math.ceil(end*Math.hypot(direction.x,direction.z)));
    serial++;
    for(let i=0;i<=steps;i++){
      const t=end*i/steps, cell=cells.get(key(origin.x+direction.x*t,origin.z+direction.z*t));
      if(!cell)continue;
      for(const g of cell.guards){
        if(g.serial===serial)continue;
        g.serial=serial;
        if(hitsGuard(g,origin,direction,end))return true;
      }
    }
    return false;
  }
  const levels=[...new Set(plan.slabs.map(s=>s.y))];
  return {floorAt,raycast,clear,railAt,blocksGuards,atPortal:plan.atPortal};
}
