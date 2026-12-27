import { furnishApprovedTables } from './table-profiles.js';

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
  "02-05":[-13.46366,-3.83522,-4.9899], // outer
  "02-06":[-4.53824,-13.25513,-5.95332], // outer
  "02-03":[-9.44429,-10.75021,-5.56236], // outer
  "03-04":[-11.50572,-8.5761,-5.35292], // outer
  "04-04":[-7.42054,-12.39882,-5.74388], // outer
  "02-04":[-12.95625,-6.40338,-5.17141], // outer
  "02-11":[-14.07022,2.00249,-4.57102], // outer
  "04-03":[-1.86559,-13.7982,-6.14879], // outer
  "04-12":[-8.00841,-1.4243,-1.41895], // low
  "04-10":[-1.03236,-7.93757,-3.36238], // high
  "03-11":[-2.82617,-8.10061,-3.05084], // high
  "03-06":[-8.53193,0.25858,-1.18159], // low
  "02-01":[0.66817,-8.67165,-5.06145], // high
  "04-05":[-8.37319,-3.18436,-1.71566], // low
  "02-09":[2.22157,-13.26526,-1.8326], // side
  "04-08":[-11.53091,1.98195,-2.87979], // side
  "04-11":[2.35398,-11.20541,-1.8326], // side
  "04-07":[-10.36845,1.30295,-2.87979], // side
  "03-01":[-6.26418,-6.74172,-2.41292], // back
  "04-06":[-4.47613,-7.8701,-2.76896], // back
  "03-05":[0.4259,-4.98183,-1.8326], // side
  "04-09":[1.12206,-9.88653,-1.8326], // side
  "03-07":[-7.49246,-5.24291,-2.08654], // back
  "03-08":[-7.62536,0.07027,0.34907], // low
  "03-02":[-7.81874,-6.4885,-2.22006], // back
  "04-02":[-5.96394,-8.26851,-2.59094], // back
  "04-01":[-9.2781,-2.06655,-1.53764], // low
  "03-03":[-3.43833,-9.83753,-2.99149], // high
  "16-14":[-5.56678,0.60904,-2.87979], // side
  "02-10":[-8.82466,-4.80995,-1.93819], // back
  "08-07":[-14.53569,-1.60475,-4.82234], // outer
};

// The independent center produces a tighter 130-degree C with inward-turning arms.
const horseshoeCenter=polar(3.25,225*deg);
const bandPoint=(origin,r,a)=>{const [x,z]=polar(r,a);return [x+origin[0],z+origin[1]];};
function horseshoeRadii(a) {
  const t=Math.abs((a-225)/65), center=4.55-.12*t*t, width=1.85-.25*t*t;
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

// Calibrated contact points use the same native room coordinates as station
// geometry. Retain the old destination IDs for existing links to those benches.
export function workingControlViewpoints(views, poses, nav) {
  return views.flatMap(view=>view.surfaces.map(({part,label,eye,target})=>{
    const move=(x,z)=>relocateViewpoint({station:view.station,x,z,yaw:0},poses);
    const aim=move(target[0],target[2]), aimY=target[1]+(poses[view.station]?.[1]??0);
    let {x,z}=move(...eye);
    if(nav.floorAt(x,z,view.y)===null){
      let best;
      for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
        const nx=x+i*.15,nz=z+j*.15,d=i*i+j*j;
        if((!best||d<best.d)&&nav.floorAt(nx,nz,view.y)!==null)best={x:nx,z:nz,d};
      }
      if(best)({x,z}=best);
    }
    const range=Math.hypot(aim.x-x,aim.z-z);
    return {station:view.station,part,id:part===view.part?view.id:'control-'+view.station+'-'+part,
      label:view.label.split(' · ')[0]+' · '+label,x,y:view.y,z,
      yaw:Math.atan2(x-aim.x,z-aim.z),pitch:Math.atan2(aimY-view.y-1.62,range),
      aimHeight:aimY,aimRange:range};
  }));
}

export function createRevisedPalaceLayout(footprints,navigation,protectedPoints=[]){
  const old=createTableLayout(footprints,navigation,protectedPoints);
  const indices=footprints.benches.flatMap((r,i)=>inMicrofabSector(r)?[i]:[]);
  const affected=new Set(indices);
  const retained=old.tables.filter(t=>!t.sourceIndices.some(i=>affected.has(i)));
  // Never remove a mixed-sector table or silently omit a newly registered tool.
  if(old.tables.some(t=>t.sourceIndices.some(i=>affected.has(i))&&t.sourceIndices.some(i=>!affected.has(i))))throw Error('Mixed-sector cleanroom bench');
  const horseshoe=radialBand(160,290,horseshoeRadii,'microfab-horseshoe',indices,10,-1,horseshoeCenter);
  const workstation=radialBand(204,246,()=>[4.34,5.17],'microfab-atrium-desk',[],3,1);
  const stationRows=Object.entries(footprints.stations).filter(([,r])=>inMicrofabSector(r));
  const placedStations={...footprints.stations}, defaultPoses={}, placed=[];
  const floor=stationRows.filter(([,r])=>r[6]<.89);
  for(const [id,r] of floor){
    const p=floorPlacements[id];if(!p)throw Error('Unplanned cleanroom floor station '+id);
    const row=[p[0],p[1],r[2],r[3],p[2],r[5],r[6]];
    placedStations[id]=row;defaultPoses[id]=stationPose(r,row);
  }
  // Two deliberately separate rows: the ten larger/taller instruments
  // sit at the outer lip, with nine smaller instruments at the inner lip.
  // Both rows present their controls toward the inner working aisle.
  const instrumentSize=r=>r[2]*r[3]+.15*(r[5]-r[6]);
  const bench=stationRows.filter(([,r])=>r[6]>=.89).sort((a,b)=>instrumentSize(b[1])-instrumentSize(a[1])||a[0].localeCompare(b[0]));
  for(let i=0;i<bench.length;i++){
    const [id,r]=bench[i],face=i<10?1:-1;
    let selected=null;
    for(let a=164;a<=286;a+=.5){
      const [lo,hi]=horseshoeRadii(a),d=r[3],rr=face===-1?lo+d+.12:hi-d-.12;
      const row=[...bandPoint(horseshoeCenter,rr,a*deg),r[2],d,-Math.PI/2-a*deg,r[5],r[6]];
      if(supported(corners(padded(row,.065)),horseshoe.polygon)&&!placed.some(p=>overlaps(padded(row,.085),p))){
        selected=row;break;
      }
    }
    if(!selected)throw Error('No supported horseshoe row position for '+id);
    placed.push(selected);placedStations[id]=selected;defaultPoses[id]=stationPose(r,selected);
  }
  // Keep lamp bases away from the real instruments and reserve the inner
  // working edge for people; each lamp has the existing articulated joints.
  for(const [t,radii,start,end,origin] of [[horseshoe,horseshoeRadii,160,290,horseshoeCenter],[workstation,()=>[4.34,5.17],204,246,[0,0]]]){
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


// Older exports may include the removed desk under its original ID or as copies.
export function withoutRetiredWorkstation(layout) {
  if (!Array.isArray(layout?.tables)) return layout;
  return {...layout, tables:layout.tables.filter(row=>row?.source!=='atrium-workstation')};
}

// Permanently install the owner's exported Studio arrangement. The authored
// source register remains unchanged so equipment GLBs and their joints retain
// their original coordinate system. The exported yaw is a delta, not a
// world-space heading.
export function createApprovedPalaceLayout(footprints,navigation,protectedPoints,exported){
  const old=createRevisedPalaceLayout(footprints,navigation,protectedPoints);
  const round=n=>Math.round(n*10000)/10000;
  const signature=old.tables.map(t=>t.id+':'+t.modules.map(m=>m.stationId).filter(Boolean).join(',')+':'+round(t.row[0])+':'+round(t.row[1])).join('|');
  if(exported?.kind!=='crystal-palace-furniture-layout'||exported.version!==2||exported.register!==signature)throw Error('Owner layout register mismatch');
  const sourceFootprints={...footprints,benches:[],stations:{}},revisedFootprints={...sourceFootprints,stations:{}},defaultPoses={};
  const {tables:rows}=withoutRetiredWorkstation(exported);
  const devices=rows.filter(r=>r.kind==='device'),tables=[],seen=new Set();
  for(const r of devices){
    const src=footprints.stations[r.source];
    if(!src||seen.has(r.source))throw Error('Unknown or duplicate equipment '+r.source);
    seen.add(r.source);
    const row=[r.x,r.z,src[2],src[3],src[4]+r.yaw,r.y+src[5]-src[6],r.y];
    sourceFootprints.stations[r.source]=src;
    revisedFootprints.stations[r.source]=row;
    defaultPoses[r.source]=stationPose(src,row);
  }
  if(Object.keys(footprints.stations).some(id=>!id.startsWith('prop-')&&!seen.has(id)))throw Error('Owner layout omits a registered instrument');
  const tr=(p,r,cx=0,cz=0)=>[r.x+(p[0]-cx)*Math.cos(r.yaw)+(p[1]-cz)*Math.sin(r.yaw),r.z-(p[0]-cx)*Math.sin(r.yaw)+(p[1]-cz)*Math.cos(r.yaw)];
  const rowTr=(b,r,cx=0,cz=0)=>[...tr(b,r,cx,cz),b[2],b[3],b[4]+r.yaw,b[5],b[6]??0];
  const instrumentRows=Object.values(revisedFootprints.stations);
  const clearLamp=(x,z)=>instrumentRows.every(s=>s[5]<.88||boxDistance(x,z,s)>.19);
  for(const r of rows.filter(r=>r.kind!=='device')){
    if(r.kind==='table'){
      const t=old.tables.find(t=>t.id===r.id);
      if(!t)throw Error('Unknown retained table '+r.id);
      const [cx,cz]=t.row;
      const collisionBoxes=(t.collisionBoxes?.length?t.collisionBoxes:t.sourceIndices.map(i=>footprints.benches[i])).map(b=>rowTr(b,r,cx,cz));
      const modules=t.modules.map(m=>{
        const [x,z]=tr([m.x,m.z],r,cx,cz);
        const lamp=m.lamp?tr([m.lamp.x,m.lamp.z],r,cx,cz):null;
        return {...m,x,z,yaw:m.yaw+r.yaw,lamp:lamp&&clearLamp(...lamp)?{x:lamp[0],z:lamp[1]}:null};
      });
      tables.push({...t,row:rowTr(t.row,r,cx,cz),polygon:t.polygon.map(p=>tr(p,r,cx,cz)),collisionBoxes,modules});
      continue;
    }
    if(r.kind!=='custom'||!r.spec)throw Error('Invalid owner table '+r.id);
    const s=r.spec,{width,depth,radius,arc,height}=s;
    if(!['straight','curved'].includes(s.shape)||![width,depth,radius,arc,height].every(Number.isFinite)||height!==.9)throw Error('Invalid permanent table dimensions');
    const id=r.id.replace(':','-'),modules=[],boxes=[],polygon=[];
    if(s.shape==='straight'){
      polygon.push([-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]);
      boxes.push([0,0,width/2,depth/2,0,height,0]);
      const count=Math.max(1,Math.ceil(width/1.18)),bay=width/count;
      for(let i=0;i<count;i++)modules.push({id:id+'-bay-'+(i+1),index:2000+i,x:-width/2+(i+.5)*bay,z:0,width:bay*.9,depth,yaw:0,front:1,cabinet:i%3!==1,lamp:null});
    }else{
      const a=arc*Math.PI/360,n=Math.max(12,Math.ceil(arc/3)),lo=radius-depth/2,hi=radius+depth/2,outer=[],inner=[];
      for(let i=0;i<=n;i++){
        const t=-a+2*a*i/n;outer.push([hi*Math.sin(t),radius-hi*Math.cos(t)]);inner.push([lo*Math.sin(t),radius-lo*Math.cos(t)]);
        if(i===n)break;
        const u=t+a/n,half=a/n,rr=(lo+hi)/2*Math.cos(half);
        boxes.push([rr*Math.sin(u),radius-rr*Math.cos(u),hi*Math.sin(half),depth/2+.007,-u,height,0]);
      }
      polygon.push(...outer,...inner.reverse());
      const count=Math.max(2,Math.ceil(radius*2*a/1.18));
      for(let i=0;i<count;i++){
        const u=-a+(i+.5)*2*a/count;
        modules.push({id:id+'-bay-'+(i+1),index:2000+i,x:radius*Math.sin(u),z:radius-radius*Math.cos(u),width:Math.min(1.1,lo*2*a/count*.88),depth,yaw:-u,front:1,cabinet:i%3!==1,lamp:null});
      }
    }
    const worldPolygon=polygon.map(p=>tr(p,r));
    const worldModules=modules.map(m=>{const [x,z]=tr([m.x,m.z],r);return {...m,x,z,yaw:m.yaw+r.yaw};});
    // Find a free lamp base on each alternate bay without touching an instrument.
    // Fall back to any clear point on the same table if a bay is occupied.
    const lampPoints=[];
    for(let i=0;i<worldModules.length;i++){
      const m=worldModules[i];
      if(i%2&&worldModules.length>1)continue;
      for(const v of [-.35,-.15,.15,.35,0]){
        const x=m.x+Math.sin(m.yaw)*v*depth,z=m.z+Math.cos(m.yaw)*v*depth;
        if(supported(corners([x,z,.09,.09,0]),worldPolygon)&&clearLamp(x,z)&&lampPoints.every(p=>Math.hypot(x-p[0],z-p[1])>.65)){m.lamp={x,z};lampPoints.push([x,z]);break;}
      }
    }
    if(!lampPoints.length){
      outer:for(const m of worldModules)for(let u=-.35;u<=.35;u+=.1)for(let v=-.4;v<=.4;v+=.1){
        const x=m.x+Math.cos(m.yaw)*u+Math.sin(m.yaw)*v*depth,z=m.z-Math.sin(m.yaw)*u+Math.cos(m.yaw)*v*depth;
        if(supported(corners([x,z,.09,.09,0]),worldPolygon)&&clearLamp(x,z)){m.lamp={x,z};break outer;}
      }
    }
    tables.push({id:r.id,row:[r.x,r.z,width/2,depth/2,r.yaw,height,0],sourceIndices:[],polygon:worldPolygon,collisionBoxes:boxes.map(b=>rowTr(b,r)),modules:worldModules,accessory:null});
  }
  // Two small instruments and the raised culture cabinet have dedicated steel tables.
  // 06-07 overlaps the footprint of 13-03; do not insert a stand into that machine.
  const worktableCount=tables.length;
  for(const id of ['06-08','11-08','07-01']){
    const r=revisedFootprints.stations[id], [x,z,w,d,yaw]=r;
    const hx=Math.max(.12,w+.025),hz=Math.max(.12,d+.025);
    const row=[x,z,hx,hz,yaw,.9,0];
    tables.push({id:'support-'+id,row,sourceIndices:[],polygon:corners(row),collisionBoxes:[row],
      modules:[{id:'support-'+id,index:3000,x,z,width:hx*1.7,depth:hz*2,yaw,front:1,supportOnly:true,lamp:null}],accessory:null,auxiliary:true});
  }
  const fitted=furnishApprovedTables(tables,sourceFootprints,revisedFootprints.stations,navigation,supported,corners);
  const extensions=fitted.flatMap(t=>t.collisionBoxes);
  return {tables:fitted,extensions,sourceFootprints,revisedFootprints,defaultPoses,
    supportsOutline(points){return fitted.some(t=>supported(points,t.polygon));},
    audit:{totalStations:seen.size,tables:worktableCount,supportStands:tables.length-worktableCount,permanentCustomTables:rows.filter(r=>r.kind==='custom').length,lamps:tables.reduce((n,t)=>n+t.modules.filter(m=>m.lamp).length,0)}};
}
