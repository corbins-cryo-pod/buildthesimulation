// Outdoor walking is supported by the same 3D geometry visitors see. The
// rest of the terrain stays decorative, including the steep slopes and pools.
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial } from 'three';

import { boardwalkTimber } from './boardwalk-timber.js';
import { exposed, exposedEdge, overlap } from './boardwalk-junctions.js';

const D=Math.PI/180, GRADE=.16, HALF=.89, EPS=1e-7, CELL=2.5;
const polar=(angle,r)=>({x:r*Math.cos(angle*D),z:r*Math.sin(angle*D)});
const point=(x,z,fixed=false)=>({x,z,fixed,y:fixed?0:-Infinity});
const span=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const indexKey=(i,j)=>i+65536*j;
const palette=[0x8f7b62,0x89765e,0x948068,0x82715c,0x8a7963,0x907e67].map(x=>new Color(x));
const trim=new Color(0x52463d), rail=new Color(0x625144), footing=new Color(0x625b4e);
const profile=[
  // Low, almost level at the Palace; over the rill, not through it.
  [0,19.4],[11,18.35],[21,17.72],[33,18.7],[46,18.8],[55,17.67],
  [65,18.2],[75,17.77],[90,19.0],[103,17.85],[119,19.1],[145,18.8],
  [160,17.80],[177,18.9],[195,18.22],[207,18.02],[220,18.5],[234,18.22],
  [250,18.95],[270,19.15],[290,19.7],[314,19.4],[331,17.80],
  [346,18.20],[360,19.4],
];
function radius(deg){
  for(let i=1;i<profile.length;i++)if(deg<=profile[i][0]){
    const [a,r]=profile[i-1],[b,q]=profile[i],t=(deg-a)/(b-a),aBlend=t*t*(3-2*t);
    return r+(q-r)*aBlend;
  }return profile[0][1];
}
function walkRoutes(){
  const circle=Array.from({length:180},(_,i)=>{
    const p=polar(i*2,radius(i*2));return point(p.x,p.z);
  });
  const all=[{id:'Garden circuit',nodes:circle,closed:true,half:HALF}];
  // Infill straight pieces between control points. Route joints share actual
  // node objects, so visibly meeting ramps also have exactly matching grade.
  function segment(id,controls,half=HALF){
    const nodes=[controls[0]];
    for(let j=1;j<controls.length;j++){
      const a=controls[j-1],b=controls[j],n=Math.ceil(span(a,b)/.69);
      for(let k=1;k<n;k++)nodes.push(point(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n,a.fixed&&b.fixed));
      nodes.push(b);
    }
    const route={id,nodes,closed:false,half};
    all.push(route);return route;
  }
  for(const [i,a] of [0,90,180,270].entries()){
    const start=polar(a,16.59),edge=polar(a,17.13);
    const r=segment(['East door','South door','West door','North door'][i],
      [point(start.x,start.z,true),point(edge.x,edge.z,true),circle[a/2]],.84);
    r.porch=true;
  }
  const stations=[];
  function trail(label,rootAngle,road,half){
    // Preserve each authored endpoint while rounding the interior turns. A quadratic tangent fillet avoids snapping the plank grain
    // and the user's movement direction sharply at a single corner.
    const controls=[circle[rootAngle/2],...road.map(([x,z])=>point(x,z))];
    const curve=[controls[0]];
    for(let i=1;i<controls.length-1;i++){
      const [a,b,c]=controls.slice(i-1,i+2);
      const trim=controls.length===3?Math.min(1.25,.85*span(a,b),.85*span(b,c)):
        Math.min(.92,.38*span(a,b),.38*span(b,c));
      const mix=(p,q,t)=>point(p.x+(q.x-p.x)*t,p.z+(q.z-p.z)*t);
      const left=mix(b,a,trim/span(a,b)),right=mix(b,c,trim/span(b,c));
      curve.push(left);
      for(let j=1;j<=4;j++)curve.push(mix(mix(left,b,j/4),mix(b,right,j/4),j/4));
    }
    curve.push(controls.at(-1));
    const route=segment(label,curve,half);
    route.deadEnd=true;
    return route;
  }
  // A short overlook clear of the ring, rather than two parallel strips
  // converging again at different heights below the uphill bank.
  trail('Garden · cascade terrace',258,
    [[-4.22,-20.18],[-6.70,-19.97]],.90);
  const lower=trail('Garden · lower ravine terrace',28,
    [[19.2,10.0],[21.36,10.22],[23.64,11.72],[24.85,14.08],[24.99,17.08],
     [22.98,19.58],[21.15,21.27],[19.48,24.86],[18.92,27.49],[16.2,29.49]],.95);
  // Stay on the original graded planks, but look from openings between the
  // authored trees rather than looking into foliage from either dead end.
  // These same openings render in both released forest detail tiers.
  const ravineBend={x:19.2,z:26.175};
  const bendNode=lower.nodes.reduce((best,p)=>span(p,ravineBend)<span(best,ravineBend)?p:best);
  stations.push(
    {id:'cascade-terrace',label:'Garden · cascade terrace',node:circle[118],look:[-12,-20],pitch:.329},
    {id:'ravine-garden',label:'Garden · lower ravine terrace',node:bendNode,look:[54,36],pitch:-.3185},
  );
  stations.push({id:'fern-bank',label:'Garden · fern bank',node:circle[138],look:[-2.9,-24.8],pitch:.20});
  stations.push({id:'garden-rill',label:'Garden · rill bridge',node:circle[102],look:[-23,-8]});
  stations.push({id:'glass-garden',label:'Garden · east glass walk',node:circle[174],look:[22,-8]});
  return {all,stations};
}
function corners(route){
  const {nodes,closed,half}=route;
  return nodes.map((p,i)=>{
    const a=nodes[i-1]??(closed?nodes.at(-1):p), b=nodes[i+1]??(closed?nodes[0]:p);
    const incoming=span(a,p)>EPS?{x:(p.x-a.x)/span(a,p),z:(p.z-a.z)/span(a,p)}:null;
    const outgoing=span(p,b)>EPS?{x:(b.x-p.x)/span(p,b),z:(b.z-p.z)/span(p,b)}:null;
    const s=incoming??outgoing,t=outgoing??incoming;
    const mx=-(s.z+t.z),mz=s.x+t.x,L=Math.hypot(mx,mz)||1;
    const projected=Math.min(1.30,1/Math.max(.5,(-s.z*mx+s.x*mz)/L));
    const nx=mx/L,nz=mz/L,w=half*projected;
    return {center:p,l:{x:p.x+nx*w,z:p.z+nz*w},r:{x:p.x-nx*w,z:p.z-nz*w}};
  });
}
const finite=v=>typeof v==='number'&&Number.isFinite(v);

function fitGrades(all,ground,water){
  const edges=[], pieces=[];
  for(const route of all){
    route.strips=corners(route);
    for(const {center,l,r} of route.strips){
      if(center.fixed)continue;
      for(const q of [center,l,r]){
        const g=ground(q.x,q.z),w=water(q.x,q.z);
        if(!finite(g))return false;
        center.y=Math.max(center.y,g+.095,finite(w)?w+.22:-Infinity);
      }
    }
    for(let i=0;i<(route.closed?route.nodes.length:route.nodes.length-1);i++){
      const a=route.nodes[i],b=route.nodes[(i+1)%route.nodes.length],d=span(a,b);
      if(d>EPS){
        const aStrip=route.strips[i],bStrip=route.strips[(i+1)%route.nodes.length];
        const poly=[aStrip.l,bStrip.l,bStrip.r,aStrip.r];
        const xs=poly.map(p=>p.x),zs=poly.map(p=>p.z);
        const piece={route,a,b,poly,prior:[],other:[],minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};
        for(const q of pieces){
          if(q.route===route||piece.minX>=q.maxX||q.minX>=piece.maxX||piece.minZ>=q.maxZ||q.minZ>=piece.maxZ||!overlap(poly,q.poly))continue;
          piece.prior.push(q.poly);piece.other.push(q.poly);q.other.push(poly);
          // Both corridors share one level landing at the crossing. Grade the
          // approaches *up to* the landing instead of leaving a vertical lip.
          edges.push([a,q.a,0],[b,q.a,0],[q.b,q.a,0]);
        }
        (route.pieces??=[]).push(piece);pieces.push(piece);
        const end=route.nodes.at(-1);
        const dock=route.porch&&span(a,end)<=1.40&&span(b,end)<=1.40;
        const trailDock=route.deadEnd&&span(a,route.nodes[0])<=1.40&&span(b,route.nodes[0])<=1.40;
        edges.push([a,b,dock||trailDock?0:d*GRADE]);
      }
    }
  }
  // A minimal grade-constrained upper envelope over the connected deck. The
  // four unchanged landings are fixed at 0; if incompatible, fail closed.
  for(let pass=0;pass<=edges.length;pass++){
    let changed=false;
    for(const [a,b,limit] of edges)for(const [p,q] of [[a,b],[b,a]])if(q.y-limit>p.y+EPS){
      if(p.fixed){
        if(q.y-limit>.034)return false;
      } else {p.y=q.y-limit;changed=true;}
    }
    if(!changed)return true;
  }
  return false;
}

function batch(){
  const p=[],c=[],uv=[],idx=[];
  function vertex(q,color,map){
    const i=p.length/3;p.push(q.x,q.y,q.z);c.push(color.r,color.g,color.b);
    uv.push(...(map?map(q):[0,0]));return i;
  }
  function quad(a,b,d,e,color){
    const i=vertex(a,color);vertex(b,color);vertex(d,color);vertex(e,color);
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  function polygon(poly,color,map){
    if(poly.length<3)return;
    const i=vertex(poly[0],color,map);
    for(let k=1;k<poly.length;k++)vertex(poly[k],color,map);
    for(let k=1;k<poly.length-1;k++)idx.push(i,i+k,i+k+1);
  }
  function finish(){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('color',new Float32BufferAttribute(c,3));
    g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }
  return {quad,polygon,finish};
}

const at=(p,y)=>({x:p.x,y,z:p.z});
const lerp=(p,q,t)=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t,z:p.z+(q.z-p.z)*t});
function beam(B,a,b,w,h,color){
  const d=span(a,b),nx=d>EPS?-(b.z-a.z)*w/(2*d):w/2,nz=d>EPS?(b.x-a.x)*w/(2*d):0;
  const p=(q,s,t)=>({x:q.x+s*nx,y:q.y+t*h/2,z:q.z+s*nz});
  B.quad(p(a,-1,1),p(a,1,1),p(b,1,1),p(b,-1,1),color);
  B.quad(p(a,1,1),p(a,1,-1),p(b,1,-1),p(b,1,1),color);
  B.quad(p(a,-1,-1),p(a,-1,1),p(b,-1,1),p(b,-1,-1),color);
  B.quad(p(a,-1,1),p(a,-1,-1),p(a,1,-1),p(a,1,1),color);
  B.quad(p(b,-1,-1),p(b,-1,1),p(b,1,1),p(b,1,-1),color);
}
function column(B,p,y0,y1,width,color){
  if(y1-y0<.09)return;
  const u=width/2;
  // Use a full square section, not face planes aligned with the camera.
  beam(B,{x:p.x,y:(y0+y1)/2,z:p.z-u},{x:p.x,y:(y0+y1)/2,z:p.z+u},width,y1-y0,color);
}

function segmentDistance(x,z,a,b){
  const dx=b.x-a.x,dz=b.z-a.z;
  const t=Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
}
function queryGrid(){
  const cells=new Map(),pieces=[],triangles=[];
  const low=r=>Math.floor(r/CELL);
  function put(piece){
    pieces.push(piece);
    const loX=low(Math.min(piece.a.center.x,piece.b.center.x)-2.10),hiX=low(Math.max(piece.a.center.x,piece.b.center.x)+2.10),
          loZ=low(Math.min(piece.a.center.z,piece.b.center.z)-2.10),hiZ=low(Math.max(piece.a.center.z,piece.b.center.z)+2.10);
    for(let i=loX;i<=hiX;i++)for(let j=loZ;j<=hiZ;j++){
      const key=indexKey(i,j);
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(piece);
    }
    triangles.push(...piece.triangles);
  }
  const local=(x,z)=>cells.get(indexKey(low(x),low(z)))??[];
  return {put,local,pieces,triangles};
}
function trig(a,b,c){
  const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,det=ux*vz-uz*vx;
  const yax=b.y-a.y,ybx=c.y-a.y;
  return {
    // Use barycentric X/Z to interrogate the actual rendered deck, with no
    // independent heightfield approximation at turns or switchbacks.
    at(x,z){
      const dx=x-a.x,dz=z-a.z,u=(dx*vz-vx*dz)/det,v=(ux*dz-dx*uz)/det;
      return u>=-EPS&&v>=-EPS&&u+v<=1+EPS?a.y+yax*u+ybx*v:null;
    },
    ray(origin,direction,limit){
      const dx=origin.x-a.x,dz=origin.z-a.z;
      const U=(dx*vz-vx*dz)/det,V=(ux*dz-dx*uz)/det;
      const DU=(direction.x*vz-vx*direction.z)/det,DV=(ux*direction.z-direction.x*uz)/det;
      const divisor=direction.y-yax*DU-ybx*DV;
      if(Math.abs(divisor)<EPS)return null;
      const t=(a.y+yax*U+ybx*V-origin.y)/divisor;
      if(t<.015||t>limit)return null;
      const u=U+t*DU,v=V+t*DV;
      return Number.isFinite(t)&&u>=-EPS&&v>=-EPS&&u+v<=1+EPS?t:null;
    },
  };
}
function joinPoints(all){
  const hits=new Map();
  for(const route of all)for(const p of route.nodes)hits.set(p,(hits.get(p)??0)+1);
  return new Set([...hits.keys()].filter(p=>hits.get(p)>1));
}

export function createExteriorWalk({sampleGround,sampleWater=()=>null}={}){
  const group=new Group();
  group.name='Garden circuit | walkable Palace boardwalk and trails';
  const nullWalk={group,locations:[],contains:()=>false,floorAt:()=>null,raycast:()=>null,occludes:()=>false};
  if(typeof sampleGround!=='function')return nullWalk;
  const {all,stations}=walkRoutes();
  if(!fitGrades(all,sampleGround,sampleWater))return nullWalk;
  const b=batch(), grid=queryGrid(), joins=[...joinPoints(all)];
  const nearJunction=(p)=>joins.some(q=>span(p,q)<1.35);
  let j=0;
  for(const route of all){
    const {strips,closed}=route;
    const length=closed?strips.length:strips.length-1;
    let postRun=1.4,pileRun=2;
    for(let i=0;i<length;i++){
      const a=strips[i],s=strips[(i+1)%strips.length];
      const run=span(a.center,s.center);
      const addPost=postRun>=1.20,addPile=pileRun>=1.85;
      postRun=(addPost?0:postRun)+run;pileRun=(addPile?0:pileRun)+run;
      const L=at(a.l,a.center.y),R=at(a.r,a.center.y),T=at(s.l,s.center.y),S=at(s.r,s.center.y);
      const piece=route.pieces[i],mask=piece.prior;
      const triangles=[];
      for(const poly of exposed([L,T,S,R],mask))
        for(let j=1;j<poly.length-1;j++)triangles.push(trig(poly[0],poly[j],poly[j+1]));
      const boundary=[[L,T],[R,S]].flatMap(([u,v])=>exposedEdge(u,v,piece.other));
      // A terrace's end cap is a boundary too, not the infinite extension
      // of the centerline. Door thresholds lead into the Palace instead.
      if(route.deadEnd&&i===length-1)boundary.push([T,S]);
      grid.put({a,b:s,triangles,boundary,half:route.half});
      const plank=(poly,color,map)=>{for(const fragment of exposed(poly,mask))b.polygon(fragment,color,map);};
      const n=Math.max(1,Math.ceil(span(a.center,s.center)/.28));
      for(let m=0;m<n;m++){
        const t=m/n,f=(m+.980)/n;
        const left=lerp(L,T,t),right=lerp(R,S,t),width=span(left,right);
        const ux=(right.x-left.x)/width,uz=(right.z-left.z)/width;
        const seed=(Math.imul(++j,0x45d9f3b)^(j>>>7))>>>0;
        const map=q=>[(q.x-left.x)*ux*.9+(q.z-left.z)*uz*.9+(seed%236)/256,
          ((q.z-left.z)*ux-(q.x-left.x)*uz)*2.1+((seed>>>8)%194)/64];
        // A very thin groove between individual planks. Valid floor spans the
        // hairline; the visible subdeck covers it with actual dark wood.
        plank([left,lerp(L,T,f),lerp(R,S,f),right],palette[(seed>>>12)%palette.length],map);
      }
      plank([at(L,L.y-.027),at(T,T.y-.027),at(S,S.y-.027),at(R,R.y-.027)],trim);
      for(const [p,q] of boundary){
        if(route.deadEnd&&i===length-1&&p===T&&q===S)continue;
        b.quad(p,q,at(q,q.y-.13),at(p,p.y-.13),trim);
        if(route.porch||nearJunction(p)||nearJunction(q))continue;
        const landP=sampleGround(p.x,p.z),landQ=sampleGround(q.x,q.z);
        const w=sampleWater(p.x,p.z);
        const guarded=p.y-landP>.53||q.y-landQ>.53||(finite(w)&&w>landP);
        if(guarded){
          const top=.93;
          beam(b,at(p,p.y+top),at(q,q.y+top),.078,.09,rail);
          if(addPost)column(b,p,p.y-.06,p.y+top,.087,rail);
        }
      }
      if(!route.porch&&addPile&&!piece.prior.length){
        for(const p of [lerp(L,R,.15),lerp(L,R,.85)]) {
          const land=sampleGround(p.x,p.z);
          if(finite(land))column(b,p,land-.07,p.y-.035,.145,footing);
        }
      }
      if(route.deadEnd && i===length-1){
        beam(b,at(T,T.y+.93),at(S,S.y+.93),.10,.105,rail);
        for(const p of [T,S])column(b,p,p.y-.07,p.y+.93,.12,rail);
      }
    }
  }
  const geometry=b.finish();
  const material=new MeshLambertMaterial({name:'Garden decking | oiled warm hardwood',vertexColors:true,map:boardwalkTimber(),side:DoubleSide});
  const mesh=new Mesh(geometry,material);
  mesh.name='Garden promenade, threshold ramps and the cascade/valley decks';
  mesh.castShadow=false;mesh.receiveShadow=false;group.add(mesh);

  function contains(x,z,extra=0){
    if(![x,z,extra].every(finite))return false;
    return grid.local(x,z).some(q=>segmentDistance(x,z,q.a.center,q.b.center)<=q.half+extra);
  }
  // For a body, not just a point: sample both edges / junction geometry.
  // This leaves its center within the trail with no invisible fall hazard.
  function heightAt(x,z,y){
    let best=null,d=Infinity;
    for(const piece of grid.local(x,z))for(const t of piece.triangles){
      const h=t.at(x,z);
      if(h===null)continue;
      const diff=Math.abs(y-h);
      if(diff<d){best=h;d=diff;}
    }
    return best;
  }
  function floorAt(x,z,y=0,cushion=.23){
    if(![x,z,y,cushion].every(finite)||cushion<0)return null;
    const best=heightAt(x,z,y);
    if(best===null)return null;
    // Door pads already form the approach's remaining inner section.
    if(!cushion||(Math.hypot(x,z)<17.10&&Math.min(Math.abs(x),Math.abs(z))<.85))return best;
    // Distance to the outside of the actual union is rotation-invariant.
    // Four compass samples would admit narrower clearances at diagonal rails.
    for(const piece of grid.local(x,z))for(const [a,b] of piece.boundary){
      if(segmentDistance(x,z,a,b)<cushion-EPS)return null;
    }
    return best;
  }
  function slideAlongEdge(x,z,y,dx,dz,cushion){
    // The desired footfall has already missed. Extend only its component
    // parallel to a nearby real edge, never the world X or Z axis. Test the
    // same body clearance as ordinary walking and XR teleport on every try.
    let best=null,score=0;
    const stride=Math.hypot(dx,dz);
    for(const piece of grid.local(x,z))for(const [a,b] of piece.boundary){
      if(segmentDistance(x,z,a,b)>cushion+stride+.045)continue;
      const len=span(a,b);
      if(len<.001)continue;
      const ux=(b.x-a.x)/len,uz=(b.z-a.z)/len,d=dx*ux+dz*uz;
      if(Math.abs(d)<stride*.065)continue; // pushing into a rail doesn't induce drift
      for(const fraction of [1,.5]){
        const advance=d*d*fraction;
        if(advance<=score)continue;
        const X=x+d*ux*fraction,Z=z+d*uz*fraction,h=floorAt(X,Z,y,cushion);
        if(h!==null&&Math.abs(h-y)<=.085+stride*.22){score=advance;best={x:X,z:Z};break;}
      }
    }
    return best;
  }
  function raycast(origin,direction,maxRange=18,cushion=.23){
    let best=null;
    for(const tri of grid.triangles){
      const t=tri.ray(origin,direction,best?.distance??maxRange);
      if(t===null)continue;
      const x=origin.x+t*direction.x,z=origin.z+t*direction.z,y=origin.y+t*direction.y;
      const h=floorAt(x,z,y,cushion);
      if(h===null||Math.abs(y-h)>.025)continue;
      best={x,y:h,z,distance:t};
    }
    return best;
  }
  function occludes(x,y,z){
    const height=sampleGround(x,z);
    if(finite(height)&&y<height-.08)return true;
    // Also stop long shallow rays that could land through an intervening deck.
    const deck=heightAt(x,z,y);
    return deck!==null&&y<deck-.08;
  }
  const locations=stations.flatMap(({id,label,node,look,pitch=-.15})=>{
    const y=floorAt(node.x,node.z,node.y);
    return y===null?[]:[{id,label,x:node.x,y,z:node.z,
      yaw:Math.atan2(node.x-look[0],node.z-look[1]),pitch}];
  });
  group.userData.walkStats={length:all.reduce((sum,route)=>sum+route.nodes.reduce((s,b,i)=>s+(i?span(route.nodes[i-1],b):0),route.closed?span(route.nodes.at(-1),route.nodes[0]):0),0),
    triangles:geometry.index.count/3,grade:GRADE,
    routes:all.map(r=>({id:r.id,closed:r.closed,deadEnd:!!r.deadEnd,nodes:r.nodes.map(p=>[p.x,p.y,p.z])}))};
  return {group,locations,contains,floorAt,raycast,occludes,slideAlongEdge};
}
