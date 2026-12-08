// Cabinet and top families derived from the approved *placements*, not edits
// to the owner's Studio export. Cuts are inward only, backed off when tools
// or lamps need the original edge. Shape dimensions are world metres.
import { navigationFromData } from './palace-navigation.js';

const families={
  'table-57':{name:'Instrument bridge',style:'bridge',cut:'clipped',amount:.096},
  'table-37':{name:'Bow-front drafting run',style:'scribe',cut:'taper',amount:.17},
  'table-48':{name:'Wall crescent',style:'rail',cut:'round',amount:.105},
  'microfab-atrium-desk':{name:'Light console',style:'bridge',cut:'round',amount:.055},
  'custom:7':{name:'Cleanroom fabrication crescent',style:'cabinet',cut:'crescent',amount:.29},
  'custom:12':{name:'Straight instrument bridge',style:'bridge',cut:'clipped',amount:.22},
  'custom:13':{name:'Rounded inspection cart',style:'pedestal',cut:'round',amount:.26},
  'custom:14':{name:'Soft-corner technician desk',style:'scribe',cut:'round',amount:.22},
  'custom:18':{name:'Wide swept assembly island',style:'cabinet',cut:'taper',amount:.44},
  'custom:23':{name:'Shallow stainless ribbon',style:'rail',cut:'clipped',amount:.28},
  'custom:25':{name:'Long octagonal sorting bench',style:'trestle',cut:'clipped',amount:.45},
  'custom:29':{name:'Rounded double-sided island',style:'pedestal',cut:'round',amount:.50},
  'custom:31':{name:'Saddle worktable',style:'scribe',cut:'crescent',amount:.42},
  'custom:33':{name:'Asymmetric return run',style:'rail',cut:'asymmetric',amount:.38},
};
const EPS=1e-7;
const turn=(x,z,a)=>[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)];
const local=(x,z,row)=>turn(x-row[0],z-row[1],-row[4]);
const world=(u,v,row)=>{const [x,z]=turn(u,v,row[4]);return [x+row[0],z+row[1]];};
const dot=([x,z],u,v)=>x*u+z*v;
const minmax=(p,k)=>[Math.min(...p.map(q=>q[k])),Math.max(...p.map(q=>q[k]))];
const area=polygon=>Math.abs(polygon.reduce((n,a,i)=>{
  const b=polygon[(i+1)%polygon.length];
  return n+a[0]*b[1]-a[1]*b[0];
},0))/2;
function polygonClip(poly,u,v,cap){
  const out=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],d0=dot(a,u,v)-cap,d1=dot(b,u,v)-cap;
    if(d0<=EPS)out.push(a);
    if((d0< -EPS&&d1>EPS)||(d0>EPS&&d1< -EPS)){
      const t=d0/(d0-d1);
      out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
  }
  return out;
}
function clipBox(poly,x0,z0,x1,z1){
  for(const [u,v,cap] of [[1,0,x1],[-1,0,-x0],[0,1,z1],[0,-1,-z0]]){
    poly=polygonClip(poly,u,v,cap);
    if(!poly.length)break;
  }
  return poly;
}
const topForm={
  clipped:[[1,.66,1],[1,-.66,1],[-1,.66,1],[-1,-.66,1]],
  round:[...[1,-1].flatMap(x=>[1,-1].flatMap(z=>[
    [.91*x,.40*z,.62],[.71*x,.71*z,.94],[.37*x,.93*z,.44],
  ]))],
  taper:[[1,.37,.62],[-1,.37,.62],[.71,-.71,1.25],[-.71,-.71,1.25]],
  crescent:[[.81,.59,.35],[-.81,.59,.35],[.66,-.75,1.15],[-.66,-.75,.79]],
  asymmetric:[[1,.18,.72],[.76,-.64,1.23],[-.93,.37,.30],[-.63,-.77,.83]],
};
function reshape(source,family,factor) {
  let poly=source;
  for(const [u,v,amt] of topForm[family.cut]){
    const cap=Math.max(...source.map(p=>dot(p,u,v)))-family.amount*factor*amt;
    poly=polygonClip(poly,u,v,cap);
  }
  // Avoid near-coincident vertices hurting the rolled stainless edge miter.
  return poly.filter((p,i)=>{const q=poly[(i+1)%poly.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>.003;});
}
// Repack only cut table boxes. Each output rectangle is strictly within its
// original collision box: no new obstruction can appear in an old aisle.
function contractBoxes(table,polygon){
  return table.collisionBoxes.flatMap(row=>{
    const poly=polygon.map(([x,z])=>local(x,z,row)),[,,hx,hz]=row;
    const overlap=clipBox(poly,-hx,-hz,hx,hz);
    if(overlap.length<3)return [];
    const original=clipBox(table.polygon.map(([x,z])=>local(x,z,row)),-hx,-hz,hx,hz);
    const removed=area(original)-area(overlap);
    // Compare the top against the old top, not against the bounding box:
    // curved runs already had a sliver of fit padding. Only a substantial
    // cut merits extra navigation/physics proxies.
    if(removed<Math.max(.045,area(original)*.075))return [row];
    const k=hx>=hz?0:1,[a,b]=minmax(overlap,k);
    const spans=Math.max(1,Math.min(10,Math.ceil((b-a)/.38)));
    const boxes=[];
    for(let i=0;i<spans;i++){
      const lo=a+i*(b-a)/spans,hi=a+(i+1)*(b-a)/spans;
      const segment=k===0?clipBox(overlap,lo,-hz,hi,hz):clipBox(overlap,-hx,lo,hx,hi);
      if(segment.length<3)continue;
      const [x0,x1]=minmax(segment,0),[z0,z1]=minmax(segment,1);
      if(x1-x0<.006||z1-z0<.006)continue;
      boxes.push([...world((x0+x1)/2,(z0+z1)/2,row),(x1-x0)/2,(z1-z0)/2,row[4],row[5],row[6]]);
    }
    return boxes;
  });
}
// Reach to the actual rolled edges at the middle and both ends of a bay.
// Shared by model and approach audit so the handle is placed where checked.
export function tableBayDepth(table,m,yaw=m.yaw+(m.front===-1?Math.PI:0)){
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  let front=Infinity,back=Infinity;
  for(const u of [-.44,0,.44]){
    const x=m.x+u*m.width*cos,z=m.z-u*m.width*sin;
    let pos=Infinity,neg=Infinity;
    for(let i=0;i<table.polygon.length;i++){
      const [ax,az]=table.polygon[i],[bx,bz]=table.polygon[(i+1)%table.polygon.length];
      const dx=bx-ax,dz=bz-az,den=sin*dz-cos*dx;
      if(Math.abs(den)<1e-8)continue;
      const along=((ax-x)*cos-(az-z)*sin)/den;
      if(along<0||along>1)continue;
      const t=((ax-x)*dz-(az-z)*dx)/den;
      if(t>=0)pos=Math.min(pos,t);else neg=Math.min(neg,-t);
    }
    front=Math.min(front,pos);back=Math.min(back,neg);
  }
  if(!Number.isFinite(front+back))return {offset:0,depth:m.depth,valid:false};
  return {offset:(front-back)/2,depth:front+back,valid:true};
}
function boxDepth(row,x,z,margin=0){
  const [u,v]=local(x,z,row);
  return Math.hypot(Math.max(0,Math.abs(u)-row[2]-margin),Math.max(0,Math.abs(v)-row[3]-margin));
}
function formatCandidate(table,polygon,profile,supported,protectedOutlines){
  if(polygon.length<4||area(polygon)<area(table.polygon)*.83)return null;
  if(!protectedOutlines.every(outline=>supported(outline,polygon)))return null;
  if(!table.modules.every(m=>{
    const current=tableBayDepth(table,m),next=tableBayDepth({polygon},m);
    return next.valid&&next.depth>=Math.min(current.depth*.79,.58);
  }))return null;
  return {...table,polygon,profile,collisionBoxes:contractBoxes(table,polygon)};
}

export function furnishApprovedTables(tables,footprints,stationRows,navigation,supported,outlineOf){
  const known=Object.values(stationRows);
  const shaped=tables.map(table=>{
    const family=families[table.id];if(!family||table.auxiliary)return table;
    const source=table.polygon.map(([x,z])=>local(x,z,table.row));
    const protectedOutlines=known.filter(r=>Math.abs(r[6]-.9)<.03)
      .map(r=>outlineOf(r)).filter(outline=>supported(outline,table.polygon));
    for(const m of table.modules)if(m.lamp){
      const outline=outlineOf([m.lamp.x,m.lamp.z,.078,.078,0]);
      if(supported(outline,table.polygon))protectedOutlines.push(outline);
    }
    for(const fit of [1,.72,.45,.24]){
      const polygon=reshape(source,family,fit).map(([x,z])=>world(x,z,table.row));
      const fitted=formatCandidate(table,polygon,{...family,trim:family.amount*fit},supported,protectedOutlines);
      if(fitted)return fitted;
    }
    return {...table,profile:{...family,trim:0}};
  });
  const extensions=shaped.flatMap(t=>t.collisionBoxes);
  const nav=navigationFromData(navigation,footprints,{extensions},stationRows);
  const lowEquipment=known.filter(r=>r[6]<.84&&r[5]>.13);
  return shaped.map(table=>{
    if(!table.profile)return table;
    const neighbors=shaped.filter(other=>other!==table).flatMap(other=>other.collisionBoxes);
    return {...table,modules:table.modules.map(m=>{
      const yaw=m.yaw+(m.front===-1?Math.PI:0),{offset,depth}=tableBayDepth(table,m,yaw);
      const axis=[Math.sin(yaw),Math.cos(yaw)],side=[Math.cos(yaw),-Math.sin(yaw)];
      const access={};
      for(const sign of [1,-1]){
        // When a drawer can't face the real walkable aisle, do not install it
        // into the adjacent machine or the cleanroom glazing.
        function point(u,d){return [m.x+side[0]*u+axis[0]*(offset+sign*d),m.z+side[1]*u+axis[1]*(offset+sign*d)];}
        const edge=depth*.5;
        const face=point(0,edge-.052);
        const reach=[.40,.52,.67,.82,.96].find(extra=>{
          const q=point(0,edge+extra),dx=face[0]-q[0],dz=face[1]-q[1];
          const d=Math.hypot(dx,dz);
          return nav.floorAt(q[0],q[1],0)!==null&&!nav.blocksGrab({x:q[0],y:.62,z:q[1]},{x:dx/d,y:0,z:dz/d},d);
        });
        if(reach===undefined)continue;
        let travel=0;
        for(let d=.12;d<=Math.min(.39,reach-.17)+.001;d+=.03){
          const clear=[-.28,0,.28].every(u=>{
            const [x,z]=point(m.width*u,edge+d);
            return neighbors.every(r=>boxDepth(r,x,z)>.035)&&lowEquipment.every(r=>boxDepth(r,x,z)>.055);
          });
          if(!clear)break;
          travel=d;
        }
        if(travel>.11)access[sign===1?'front':'rear']=travel;
      }
      return {...m,storageAccess:access};
    })};
  });
}
