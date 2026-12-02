// All dimensions are metres. The source register is authoritative for station placement,
// height and orientation. Only neighboring stations in the same radial row may share a top.
const TAU = Math.PI * 2;
const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const radius = ([x,z]) => Math.hypot(x,z);
const angle = ([x,z]) => (Math.atan2(z,x) + TAU) % TAU;

function corners([x,z,w,d,yaw]) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v]) => [x+c*u+s*v,z-s*u+c*v]);
}

function boxDistance(x,z,[cx,cz,w,d,yaw]) {
  const c=Math.cos(yaw), s=Math.sin(yaw), dx=x-cx, dz=z-cz;
  return Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-w), Math.max(0,Math.abs(dx*s+dz*c)-d));
}

function overlaps(a,b) {
  const dx=b[0]-a[0], dz=b[1]-a[1], c=Math.abs(Math.cos(a[4]-b[4])), s=Math.abs(Math.sin(a[4]-b[4]));
  const separated=(row,w,d) => {
    const cos=Math.cos(row[4]), sin=Math.sin(row[4]);
    return Math.abs(dx*cos-dz*sin)>=row[2]+w || Math.abs(dx*sin+dz*cos)>=row[3]+d;
  };
  return !separated(a,b[2]*c+b[3]*s,b[2]*s+b[3]*c) && !separated(b,a[2]*c+a[3]*s,a[2]*s+a[3]*c);
}

function wallBox([x,z,x2,z2], setback) {
  return [(x+x2)/2,(z+z2)/2,Math.hypot(x2-x,z2-z)/2+setback,setback,Math.atan2(z-z2,x2-x)];
}

function cross([x,z],[a,b],[c,d]) { return (a-x)*(d-z)-(b-z)*(c-x); }
function crosses(a,b,c,d) {
  return cross(a,b,c)*cross(a,b,d)< -1e-12 && cross(c,d,a)*cross(c,d,b)< -1e-12;
}
function inside([x,z],polygon) {
  let hit = false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const [a,b]=polygon[i], [c,d]=polygon[j];
    const dx=c-a,dz=d-b, dot=(x-a)*dx+(z-b)*dz;
    if(Math.abs((x-a)*dz-(z-b)*dx)<1e-8 && dot>=-1e-8 && dot<=dx*dx+dz*dz+1e-8) return true;
    if((b>z)!==(d>z) && x < (c-a)*(z-b)/(d-b)+a) hit=!hit;
  }
  return hit;
}

// Returns the circumscribed collision rectangles alongside the actual faceted edge.
// Short slices keep the mismatch below a centimetre, including at the inner lip.
function sector(members, width, blockers, protectedPoints, others) {
  const start=members[0].start, end=members.at(-1).end;
  const center=members.reduce((sum,m)=>sum+m.r,0)/members.length;
  const inner=Math.min(center-width/2,...members.map(m=>m.inner));
  const outer=Math.max(center+width/2,...members.map(m=>m.outer))+.008;
  const count=Math.max(2,Math.ceil((end-start)*outer/.35)), da=(end-start)/count;
  const halfCos=Math.cos(da/2), halfSin=Math.sin(da/2);
  const polygon=[],innerEdge=[],boxes=[];
  for(let i=0;i<=count;i++){
    const a=start+da*i;
    polygon.push(polar(outer,a));innerEdge.push(polar(inner,a));
    if(i===count) break;
    const mid=a+da/2, low=inner*halfCos, high=outer*halfCos;
    const row=[...polar((low+high)/2,mid),outer*halfSin,(high-low)/2,Math.PI/2-mid,.9,0];
    if(blockers.some(b=>overlaps(row,b)) || protectedPoints.some(p=>boxDistance(p.x,p.z,row)<.28) ||
      others.some(b=>overlaps(row,b))) return null;
    boxes.push(row);
  }
  return {polygon:polygon.concat(innerEdge.reverse()),boxes};
}

function boundsFor(row,index) {
  const polygon=corners(row), a=angle(row);
  const offsets=polygon.map(p=>Math.atan2(Math.sin(angle(p)-a),Math.cos(angle(p)-a)));
  return {index,row,r:radius(row),a,start:a+Math.min(...offsets),end:a+Math.max(...offsets),
    inner:boxDistance(0,0,row),outer:Math.max(...polygon.map(radius))};
}

export function createTableLayout(footprints,navigation,protectedPoints=[]) {
  const benches=footprints.benches, stations=Object.entries(footprints.stations);
  const obstacles=[
    ...stations.filter(([,r])=>r[6]<.89).map(([,r])=>r),
    ...navigation.walls.map(w=>wallBox(w,(w[5]??.05)+.035)),
    ...footprints.doorways.map(w=>wallBox(w,.38)),
    // Retain four continuous cross-aisles to the entrance leaves.
    [0,0,navigation.groundRadius,.72,0],[0,0,.72,navigation.groundRadius,0],
  ];
  const stops=[...navigation.landmarks,...protectedPoints].filter(p=>Math.abs(p.y??0)<.2);
  const bands=[];
  for (const m of benches.map(boundsFor).sort((a,b)=>a.r-b.r)){
    let band=bands.at(-1);
    if(!band || m.r-band.at(-1).r>.28) bands.push(band=[]);
    band.push(m);
  }
  const tables=[],extensions=[];
  function attempt(members) {
    const own=new Set(members.map(m=>m.index));
    const r=members[0].r;
    // Reserve a cross-row passage beside neighboring originals and previously
    // expanded tops. In tight areas the fallback retains the authored desk.
    const neighbors=[...benches.filter((_,i)=>!own.has(i)),...extensions].map(box=>{
      if(Math.abs(radius(box)-r)<.5) return box;
      return [box[0],box[1],box[2],box[3]+.8,box[4]];
    });
    for(const width of [1.8,1.5,1.18,.94,.8,.65]){
      const top=sector(members,width,obstacles,stops,neighbors);
      if(top) return top;
    }
    return null;
  }
  for(const band of bands){
    band.sort((a,b)=>a.a-b.a);
    for(let i=0;i<band.length;){
      const group=[band[i++]];
      let top=attempt(group);
      while(i<band.length){
        const next=band[i],last=group.at(-1);
        // An original opening wide enough to walk through stays open.
        if((next.start-last.end)*next.r>.57 || next.a-last.a>Math.PI/4) break;
        const expanded=attempt([...group,next]);
        if(!expanded) break;
        group.push(next);top=expanded;i++;
      }
      const representative=group[0], {index,row}=representative;
      const table={id:'table-'+index,index,row,sourceIndices:group.map(m=>m.index),polygon:top?.polygon??corners(row),modules:[],accessory:null};
      if(top) extensions.push(...top.boxes);
      for(const m of group){
        const [x,z,w,d,yaw]=m.row;
        const id='bench-'+m.index;
        const front=x*Math.sin(yaw)+z*Math.cos(yaw)>0?-1:1;
        const station=stations.find(([,r])=>Math.abs(r[6]-.9)<.015 && Math.hypot(r[0]-x,r[1]-z)<.02);
        table.modules.push({id,index:m.index,x,z,width:2*w,depth:2*d,yaw,front,stationId:station?.[0],lamp:null});
      }
      // A compact accessory sits in open space between tools on longer runs.
      if(group.length>=2){
        let best=.54;
        for(const box of top.boxes){
          const [cx,cz,,d,yaw]=box;
          for(const side of [-1,0,1]){
            const offset=side*Math.max(0,d-.12);
            const x=cx+offset*Math.sin(yaw), z=cz+offset*Math.cos(yaw);
            const clearance=Math.min(...stations.map(([,r])=>boxDistance(x,z,r)));
            if(clearance>best){
              table.accessory={x,z};
              best=clearance;
            }
          }
        }
        if(table.accessory){
          const {x,z}=table.accessory;
          const module=table.modules.reduce((best,m)=>Math.hypot(x-m.x,z-m.z)<Math.hypot(x-best.x,z-best.z)?m:best);
          module.lamp=table.accessory;
        }
      }
      tables.push(table);
    }
  }
  return {tables,extensions,supportsOutline(points){
    return tables.some(t=>points.every(p=>inside(p,t.polygon)) &&
      points.every((p,i)=>{
        const q=points[(i+1)%points.length];
        return !t.polygon.some((a,j)=>crosses(p,q,a,t.polygon[(j+1)%t.polygon.length]));
      }));
  }};
}
