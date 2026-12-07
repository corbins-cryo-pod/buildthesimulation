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
      const table={id:'table-'+index,index,row,sourceIndices:group.map(m=>m.index),polygon:top?.polygon??corners(row),collisionBoxes:top?.boxes??[],modules:[],accessory:null};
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


// December 2026 cleanroom fit-out. Coordinates are in metres in the original
// model space; the source footprints and station IDs remain immutable.
const cleanroomAngle = r => (Math.atan2(r[1],r[0])*180/Math.PI+360)%360;
export const inMicrofabSector = r => cleanroomAngle(r)>=165 && cleanroomAngle(r)<=285 && radius(r)>=4.2;
const deg = Math.PI/180;
// Wall stations face the room; the seven stations behind the bench face the outer aisle.
const floorPlacements = {
  "02-06": [
    -13.80606,
    -2.38472,
    -4.88343
  ],
  "02-05": [
    -13.02515,
    -5.13074,
    -5.08763
  ],
  "02-03": [
    -12.09527,
    -7.64631,
    -5.27613
  ],
  "03-04": [
    -10.40072,
    -9.88717,
    -5.47248
  ],
  "02-11": [
    -14.03313,
    2.24774,
    -4.55356
  ],
  "04-03": [
    -8.58213,
    -11.20468,
    -5.62956
  ],
  "02-04": [
    -6.98452,
    -12.65243,
    -5.77879
  ],
  "04-04": [
    -5.13121,
    -13.508,
    -5.92016
  ],
  "04-12": [
    -7.56734,
    0.50169,
    -1.02538
  ],
  "04-10": [
    -8.46851,
    -1.46387,
    -1.39015
  ],
  "03-06": [
    -8.5351,
    -3.48352,
    -1.72613
  ],
  "03-11": [
    -8.07134,
    -5.1047,
    -2.00451
  ],
  "04-06": [
    -3.31014,
    -14.16847,
    -6.05367
  ],
  "03-07": [
    1.80212,
    -14.46832,
    -6.4071
  ],
  "04-07": [
    -1.6124,
    -14.37485,
    -6.17148
  ],
  "04-02": [
    -5.47619,
    0.3891,
    -2.87979
  ],
  "04-09": [
    -11.21183,
    2.22257,
    -2.87979
  ],
  "03-03": [
    1.33537,
    -7.71529,
    -1.8326
  ],
  "04-05": [
    2.15616,
    -11.22479,
    -1.8326
  ],
  "02-01": [
    -8.65767,
    1.12148,
    -2.87979
  ],
  "03-01": [
    0.399,
    -5.47548,
    -1.8326
  ],
  "04-08": [
    -9.75253,
    1.06027,
    -2.87979
  ],
  "02-10": [
    1.3681,
    -9.16849,
    -1.8326
  ],
  "02-09": [
    2.27134,
    -12.48508,
    -1.8326
  ],
  "04-11": [
    -12.48847,
    2.25261,
    -2.87979
  ],
  "08-07": [
    -7.37182,
    -6.32304,
    -2.23489
  ],
  "04-01": [
    0.62442,
    -6.72106,
    -1.8326
  ],
  "03-02": [
    -6.43715,
    -7.20811,
    -2.44608
  ],
  "03-08": [
    3.29125,
    -14.31295,
    -6.50921
  ],
  "16-14": [
    -5.48426,
    -7.76089,
    -2.62847
  ],
  "03-05": [
    -10.36832,
    1.83815,
    -2.87979
  ]
};

// The independent center produces a tighter 150-degree C with inward-turning arms.
const horseshoeCenter=polar(3.6,225*deg);
const bandPoint=(origin,r,a)=>{const [x,z]=polar(r,a);return [x+origin[0],z+origin[1]];};
function horseshoeRadii(a) {
  const t=Math.abs((a-225)/75), center=4.65-.12*t*t, width=2.05-.28*t*t;
  return [center-width/2,center+width/2];
}
function radialBand(start,end,radii,id,sourceIndices,moduleCount,front,origin=[0,0]){
  const outer=[],inner=[],collisionBoxes=[],n=Math.ceil((end-start)/2);
  for(let i=0;i<=n;i++){
    const a=start+(end-start)*i/n, [lo,hi]=radii(a);
    outer.push(bandPoint(origin,hi,a*deg));inner.push(bandPoint(origin,lo,a*deg));
    if(i===n)break;
    const b=start+(end-start)*(i+1)/n, [lo2,hi2]=radii(b), half=(b-a)*deg/2, mid=(a+b)*deg/2;
    const low=Math.min(lo,lo2)*Math.cos(half), high=Math.max(hi,hi2);
    collisionBoxes.push([...bandPoint(origin,(low+high)/2,mid),high*Math.sin(half),(high-low)/2,Math.PI/2-mid,.9,0]);
  }
  // Explicit straight end faces: the plan has corners, with only the rolled
  // stainless edge profile softly radiused by tableSurface().
  const polygon=outer.concat(inner.reverse()), mid=(start+end)/2, [lo,hi]=radii(mid);
  const row=[...bandPoint(origin,(lo+hi)/2,mid*deg),1,(hi-lo)/2,Math.PI/2-mid*deg,.9,0];
  const modules=[];
  for(let i=0;i<moduleCount;i++){
    const a=start+(end-start)*(i+.5)/moduleCount, [low,high]=radii(a), r=(low+high)/2;
    const [x,z]=bandPoint(origin,r,a*deg);
    modules.push({id:id+'-bay-'+(i+1),index:1000+i,x,z,width:Math.min(1.12,(end-start)*deg*low/moduleCount*.88),depth:high-low,yaw:Math.PI/2-a*deg,front,cabinet:i%3!==1,lamp:null});
  }
  return {id,row,sourceIndices,polygon,collisionBoxes,modules,accessory:null};
}
function supported(points,polygon){
  return points.every(p=>inside(p,polygon)) && points.every((p,i)=>!polygon.some((a,j)=>crosses(p,points[(i+1)%points.length],a,polygon[(j+1)%polygon.length])));
}
function padded(row,pad){const r=[...row];r[2]+=pad;r[3]+=pad;return r;}
function stationPose(source,destination){
  const [x,z,,,a]=source,[X,Z,,,A]=destination, theta=Math.atan2(Math.sin(A-a),Math.cos(A-a));
  return [X-Math.cos(theta)*x-Math.sin(theta)*z,destination[6]-source[6],Z+Math.sin(theta)*x-Math.cos(theta)*z,theta];
}
export function relocateViewpoint(point,poses){
  const pose=poses[point.station];
  if(!pose)return point;
  const [x,,z,a]=pose,c=Math.cos(a),s=Math.sin(a);
  return {...point,x:x+c*point.x+s*point.z,z:z-s*point.x+c*point.z,yaw:point.yaw+a};
}

export function createRevisedPalaceLayout(footprints,navigation,protectedPoints=[]){
  const old=createTableLayout(footprints,navigation,protectedPoints);
  const indices=footprints.benches.flatMap((r,i)=>inMicrofabSector(r)?[i]:[]);
  const affected=new Set(indices);
  const retained=old.tables.filter(t=>!t.sourceIndices.some(i=>affected.has(i)));
  // Never remove a mixed-sector table or silently omit a newly registered tool.
  if(old.tables.some(t=>t.sourceIndices.some(i=>affected.has(i))&&t.sourceIndices.some(i=>!affected.has(i))))throw Error('Mixed-sector cleanroom bench');
  const horseshoe=radialBand(150,300,horseshoeRadii,'microfab-horseshoe',indices,10,-1,horseshoeCenter);
  const workstation=radialBand(204,246,()=>[4.34,5.17],'microfab-atrium-desk',[],3,1);
  const stationRows=Object.entries(footprints.stations).filter(([,r])=>inMicrofabSector(r));
  const placedStations={...footprints.stations}, defaultPoses={}, placed=[];
  const floor=stationRows.filter(([,r])=>r[6]<.89);
  for(const [id,r] of floor){
    const p=floorPlacements[id];if(!p)throw Error('Unplanned cleanroom floor station '+id);
    const row=[p[0],p[1],r[2],r[3],p[2],r[5],r[6]];
    placedStations[id]=row;defaultPoses[id]=stationPose(r,row);
  }
  // Pack the existing benchtop instruments onto two usable sides of the broad
  // horseshoe, retaining their true dimensions and base heights.
  const bench=stationRows.filter(([,r])=>r[6]>=.89).sort((a,b)=>b[1][2]*b[1][3]-a[1][2]*a[1][3]||a[0].localeCompare(b[0]));
  for(const [id,r] of bench){
    let selected=null;
    for(const face of [-1,1]){
      for(let a=154;a<=296;a+=.5){
        const [lo,hi]=horseshoeRadii(a),d=r[3],rr=face===-1?lo+d+.12:hi-d-.12;
        const row=[...bandPoint(horseshoeCenter,rr,a*deg),r[2],d,(face===-1?-Math.PI/2:Math.PI/2)-a*deg,r[5],r[6]];
        if(supported(corners(padded(row,.065)),horseshoe.polygon)&&!placed.some(p=>overlaps(padded(row,.065),p))){
          selected=row;break;
        }
      }
      if(selected)break;
    }
    if(!selected)throw Error('No supported horseshoe position for '+id);
    placed.push(selected);placedStations[id]=selected;defaultPoses[id]=stationPose(r,selected);
  }
  // Keep lamp bases away from the real instruments and reserve the inner
  // working edge for people; each lamp has the existing articulated joints.
  for(const [t,radii,start,end,origin] of [[horseshoe,horseshoeRadii,150,300,horseshoeCenter],[workstation,()=>[4.34,5.17],204,246,[0,0]]]){
    for(let i=0;i<t.modules.length;i++){
      if(t===horseshoe&&i%2===1)continue;
      const m=t.modules[i],a=start+(end-start)*(i+.5)/t.modules.length,[lo,hi]=radii(a);
      const candidates=[(lo+hi)/2,lo+.22,hi-.22].flatMap(r=>[-1.5,0,1.5].map(d=>bandPoint(origin,r,(a+d)*deg)));
      const lamp=candidates.find(([x,z])=>supported(corners([x,z,.12,.12,0]),t.polygon)&&placed.every(p=>boxDistance(x,z,p)>.25));
      if(lamp)m.lamp={x:lamp[0],z:lamp[1]};
    }
  }
  const tables=[...retained,horseshoe,workstation],extensions=tables.flatMap(t=>t.collisionBoxes??[]);
  const sourceFootprints={...footprints,benches:footprints.benches.filter((_,i)=>!affected.has(i))};
  const revisedFootprints={...sourceFootprints,stations:placedStations};
  return {tables,extensions,sourceFootprints,revisedFootprints,defaultPoses,
    supportsOutline(points){return tables.some(t=>supported(points,t.polygon));},
    audit:{sectorStations:stationRows.length,floorStations:floor.length,benchtopStations:bench.length,oldBenches:indices.length,
      totalStations:Object.keys(placedStations).length}};
}
