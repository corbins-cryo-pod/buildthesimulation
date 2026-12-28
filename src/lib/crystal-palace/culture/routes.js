import {reliabilityPaths} from '../reliability/layout.js';
import {imagingPaths} from '../imaging/layout.js';
import {interfacePaths,interfaceView} from '../interface/layout.js';
import {assemblyPaths,assemblyView} from '../assembly/layout.js';
import {nativeWedgeView} from '../assembly/wedge-native-layout.js';
import {foundryPaths,foundryView} from '../foundry/layout.js';
import {installedPlan} from '../pilot/layout.js';
import controls from '../control-viewpoints.json' with {type:'json'};
import {workingControlViewpoints} from '../table-layout.js';

// These are camera itineraries. They neither advance a sample nor run instruments.
// Keys are the permanent IDs in the palace equipment register. Repeated visits
// have unique stop IDs while referring to the same physical work surface.
export const itineraries = [
  ['culture', 'Neural culture', [
    ['07-13','Cryogenic storage'], ['07-01','Cabinet · warming block'],
    ['07-06','Centrifuge'], ['07-01','Cabinet · transfer deck'],
    ['07-02','Incubator'], ['07-03','Inverted microscope']
  ]],
  ['biology', 'Biology survey', [
    ['07-13','Cryogenic storage'], ['07-01','Biosafety cabinet'],
    ['07-02','Incubator'], ['07-03','Inverted microscope'],
    ['07-05','Live cell imager'], ['07-06','Centrifuge'],
    ['07-04','Time-lapse imager'], ['07-12','PCR instrument'],
    ['07-07','Cell counter'], ['07-09','Electroporation'],
    ['07-08','Tissue dissociator'], ['07-10','Flow cytometer'],
    ['07-14','Ultra-low freezer'], ['07-11','Plate reader'],
    ['07-15','Perfusion bioreactor']
  ]],
  ['contact', 'Contact lithography', [
    ['02-08','Coat and bake'], ['02-01','Contact mask aligner'],
    ['02-10','Resist developer'], ['03-01','E-beam evaporation'],
    ['04-06','Wet bench'], ['05-01','Stylus profilometer'],
    ['05-06','Four-point probe']
  ]],
  ['maskless', 'Maskless lithography', [
    ['03-03','Magnetron sputtering'], ['02-08','Coat and bake'],
    ['02-03','Maskless laser writer'], ['02-10','Resist developer'],
    ['04-01','Reactive ion etcher'], ['04-05','Plasma asher'],
    ['05-01','Stylus profilometer'], ['05-06','Four-point probe']
  ]],
  ['review', 'Device foundry', [
    ['01-01','Mask review'], ['05-02','Clearance review']
  ]]
];

const film = [
  ['16-11','Coupon handling'], ['03-03','Magnetron sputtering'],
  ['05-01','Stylus profilometer'], ['05-06','Four-point probe']
];
const signal = [
  ['16-13','Cable rack'], ['09-06','Waveform generator'], ['09-05','Oscilloscope']
];
export const pilotItineraries = [
  ['pilot','Phase I · Seven stations',[...film,...signal]],
  ['film','Thin film',film], ['signal','Signal bench',signal]
];

// Local +Z faces the operator. Frame the working parts rather than the
// geometric centers. The first two numbers locate the eye in plan, then the
// three coordinates of the subject are relative to the instrument base.
const framing = {
  '07-13': [-.05, 1.15, -.075, 1, .01],
  '07-01': [0, 1.38, 0, .68, .16],
  '07-06': [-.02, 1.06, -.045, .29, .02],
  '07-02': [-.06, 1.23, 0, .62, .20],
  // Leave the reader screens and their projecting sample trays in frame.
  '07-03': [0, 1, 0, .38, .18],
  '07-04': [0, 1.27, 0, .30, .18],
  '07-05': [.10, 1.04, -.20, .30, .18],
  '07-07': [0, 1.08, 0, .20, .09],
  '07-11': [0, 1.85, 0, .30, .18],
  // The freezer faces 06-06. Its reader is on the exposed right side.
  '07-14': [1.40, 0, .54, 1.28, 0],
  // Offset from detached artwork and the gaps between paired enclosures.
  '07-08': [0, .98, -.16, .17, .093],
  '07-09': [0, .89, .15, .17, .056],
  '07-12': [0, 1.55, -.027, .26, .10],
  '07-15': [-.15, 1.75, -.30, .18, .08],
  '03-01': [0, 1.13, .08, 1.10, .153],
  '05-02': [0, 2.17, .12, .50, .107],
};

// Specific to the temporary workstations. Other itineraries still use
// the original instrument geometry and its calibrated controls.
const workViews = {
  '16-11': [0,.73, 0,.153,.05],
  '03-03': [0,1.59, 0,1.27,.49],
  '05-01': [0,1.05, 0,.25,.08],
  '05-06': [0,.91, 0,.205,.09],
  '16-13': [0,.71, 0,.265,.08],
  '09-06': [0,.77, 0,.269,.14],
  '09-05': [0,.84, 0,.284,.20],
};

// Stop the room occlusion query just before the target's oriented box.
// Otherwise a ray to a recess would be blocked by the machine itself.
function clearApproach(nav, row, eye, aim, targetId) {
  const [x,z,w,d,a,top,base] = row;
  const c=Math.cos(a), s=Math.sin(a);
  const local=p=>[(p.x-x)*c-(p.z-z)*s,(p.x-x)*s+(p.z-z)*c,p.y];
  const start=local(eye), end=local(aim);
  const low=[-w,-d,base], high=[w,d,top];
  let enter=0;
  for(let i=0;i<3;i++){
    if(start[i]<low[i])enter=Math.max(enter,(low[i]-start[i])/(end[i]-start[i]));
    if(start[i]>high[i])enter=Math.max(enter,(high[i]-start[i])/(end[i]-start[i]));
  }
  const dx=aim.x-eye.x,dy=aim.y-eye.y,dz=aim.z-eye.z;
  const dist=Math.hypot(dx,dy,dz);
  return !nav.blocksWallControl(eye,{x:dx/dist,y:dy/dist,z:dz/dist},dist*enter-.015,targetId);
}

// Leave space for both transfer rests and the two articulated panels.
// The aisle can be clear straight ahead but have a tall case at one elbow.
function transferClear(nav,eye,yaw,targetId){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(const [x,y,z] of [[-.278,1.102,.472],[.261,1.102,.472],[-.49,1.349,.58],[.49,1.257,.58],
      [-.36,1.349,.635],[.36,1.257,.635],[-.25,1.349,.685],[.25,1.257,.685]]){
    const a=x*c-z*s,b=y-eye.y,d=-x*s-z*c,r=Math.hypot(a,b,d);
    if(nav.blocksWallControl(eye,{x:a/r,y:b/r,z:d/r},r,targetId))return false;
  }
  return true;
}

function approach(station,row,nav,working=false,view) {
  const [cx,cz,w,d,a,top,base]=row;
  const c=Math.cos(a),s=Math.sin(a);
  const at=(u,y,v)=>({x:cx+u*c+v*s, y, z:cz-u*s+v*c});
  const [eyeX,eyeZ,u,h,v]=view??(working?workViews:framing)[station]??[0, d+.75, 0, (top-base)*.66, d*.5];
  const aim=at(u,base+h,v);
  // Try the front aisle first. Some outlying survey instruments have a wall
  // in front or sit deep on curved tables, so also test oblique approaches.
  // Limit physical pilot interactions to the front forty degrees so
  // an obstruction cannot send the operator behind a shield or panel.
  const targetId=working==='installed'?station:undefined;
  const spans=working&&!targetId?[[0,0],[1,3],[4,4]]:[[0,0],[1,3],[4,7],[8,11],[12,18]];
  for(const [start,end] of spans){
    for(const gap of [0,.16,-.12,.33,.55,.8,1.15,1.55]){
      for(let i=start;i<=end;i++){
        for(const side of i===0||i===18?[1]:[1,-1]){
          const theta=i*side*Math.PI/18;
          const dx=Math.sin(theta),dz=Math.cos(theta);
          const radius=Math.min(w/Math.abs(dx),d/Math.abs(dz))+eyeZ-d+gap;
          const eye=at(eyeX+dx*radius,1.64,dz*radius);
          if(nav.floorAt(eye.x,eye.z,0)!==0||!clearApproach(nav,row,eye,aim,targetId))continue;
          if(working&&!clearApproach(nav,row,{...eye,y:1.16},aim,targetId))continue;
          const range=Math.hypot(eye.x-aim.x,eye.z-aim.z);
          if(range<.1||Math.hypot(range,eye.y-aim.y)>2.2)continue;
          const yaw=Math.atan2(eye.x-aim.x,eye.z-aim.z);
          if(targetId&&!transferClear(nav,eye,yaw,targetId))continue;
          return {x:eye.x,z:eye.z,y:0,yaw,
            pitch:Math.atan2(aim.y-eye.y,range),aimHeight:aim.y,aimRange:range};
        }
      }
    }
  }
  return null;
}

// A saved station transform maps its *native* pose into palace space. Applying
// it to an already installed pose would rotate the bench twice. Preserve the
// exact approved rows for unchanged instruments, including equivalent yaws
// across a full turn. Never mutate the original layout or the source register.
export function routePlan(plan,moved){
  let next=plan;
  for(const [id,delta] of moved){
    const src=plan.sourceFootprints.stations[id],m=delta?.elements;
    if(!src||!m||!plan.revisedFootprints.stations[id])continue;
    const angle=Math.atan2(m[8],m[0]);
    const pose=[m[12],m[13],m[14],angle];
    if(!pose.every(Number.isFinite))continue;
    const home=plan.defaultPoses[id]??[0,0,0,0];
    const da=angle-home[3];
    if(Math.hypot(m[12]-home[0],m[13]-home[1],m[14]-home[2])<1e-5&&
      Math.abs(Math.atan2(Math.sin(da),Math.cos(da)))<1e-6)continue;
    if(next===plan){
      next={...plan,defaultPoses:{...plan.defaultPoses},
        revisedFootprints:{...plan.revisedFootprints,stations:{...plan.revisedFootprints.stations}}};
    }
    const [x,z,w,d,a,top,base]=src,c=Math.cos(angle),s=Math.sin(angle);
    next.defaultPoses[id]=pose;
    next.revisedFootprints.stations[id]=[x*c+z*s+m[12],z*c-x*s+m[14],w,d,a+angle,top+m[13],base+m[13]];
  }
  return next;
}

export function createRoutes(plan,nav,foundryPlan,assemblyPlan,interfacePlan,imagingPlan,reliabilityPlan) {
  const installed=installedPlan(plan);
  const rows=(installed??plan).revisedFootprints.stations;
  // Reuse calibrated joint targets for the aligners, hood, lids and probe.
  const calibrated=workingControlViewpoints(controls,plan.defaultPoses,nav);
  const cache=new Map();
  const routes=itineraries.map(([id,label,register])=>{
    const stops=[];
    register.forEach(([station,name],i)=>{
      if(!rows[station])return;
      if(!cache.has(station)){
        const joint=calibrated.find(p=>{
          if(p.station!==station||nav.floorAt(p.x,p.z,0)!==0)return false;
          const eye={x:p.x,y:1.64,z:p.z};
          const aim={x:p.x-Math.sin(p.yaw)*p.aimRange,y:p.aimHeight,z:p.z-Math.cos(p.yaw)*p.aimRange};
          return Math.hypot(p.aimRange,aim.y-eye.y)<=2.2&&clearApproach(nav,rows[station],eye,aim);
        });
        cache.set(station,joint??approach(station,rows[station],nav));
      }
      const view=cache.get(station);
      stops.push({...(view??{blocked:true}),station,id:id+'-'+(i+1),label:name});
    });
    return {id,label,stops};
  }).filter(r=>r.stops.length);
  if(installed)addWorkRoutes(routes,plan,nav,pilotItineraries);
  if(foundryPlan)addWorkRoutes(routes,foundryPlan,nav,foundryPaths,foundryView);
  if(assemblyPlan){
    // The assembly scene uses these exact temporary rows, including every
    // nonmember owner row. An owner box of a relocated insert would
    // otherwise falsely occlude a different instrument's actual controls.
    const approachNav=nav.forStationRows?.(assemblyPlan.revisedFootprints.stations)??nav;
    addWorkRoutes(routes,assemblyPlan,approachNav,assemblyPaths,
      assemblyPlan.wedgeMount?.kind==='native-phase-iii'?nativeWedgeView:assemblyView);
  }
  for(const [getPlan,paths] of [[interfacePlan,interfacePaths],[imagingPlan,imagingPaths],[reliabilityPlan,reliabilityPaths]]){
    if(getPlan)for(const path of paths){
      addWorkRoutes(routes,getPlan(path[0]),nav,[path],interfaceView);
    }
  }
  return routes;
}

// One explicit installed owner bookmark; no alteration to existing
// assembly stop coordinates or the temporary/legacy route plans.
export function installedWedgeStop(plan,nav,stop){
  const mount=plan?.wedgeMount,row=mount?.row;
  const view=mount?.placementMode==='installed-owner'&&mount.allowed?
    approach('08-02',row,nav,true,nativeWedgeView('08-02',row)):null;
  return {...stop,...(view??{}),blocked:!view,installedOwner:true,
    reason:mount?.reason||(!view?'Installed 08-02 operator viewpoint is blocked.':null)};
}
// Map-only destination witnesses. The painted equipment background always
// remains the currently active real workplan; selecting another itinerary
// stop may explicitly change to the separate temporary teaching workplan.
export function installedBondMap(route,temporary,owner){
  return {...route,installedOwnerMap:true,stops:route.stops.map(stop=>{
    const row=stop.station==='08-02'?owner?.wedgeMount?.row:temporary.revisedFootprints.stations[stop.station];
    return {...stop,mapCenter:!stop.blocked&&Array.isArray(row)?row.slice(0,2):null};
  })};
}
function addWorkRoutes(routes,plan,nav,paths,frame){
  const views=new Map();
  const work=plan.revisedFootprints.stations;
  for(const [id,label,register] of paths){
    const stops=register.map(([station,name],i)=>{
      if(!views.has(station)){
        const available=work[station]&&!plan.pilotBlocked.has(station);
        views.set(station,available?approach(station,work[station],nav,true,frame?.(station,work[station])):null);
      }
      return {...(views.get(station)??{blocked:true}),station,id:id+'-'+(i+1),label:name};
    });
    if(register.every(([key])=>work[key]))routes.push({id,label,stops});
  }
}

const maps=new WeakMap();
const ink='#172f32', green='#006b64', orange='#bf4026', paper='#f5f1df';
const mapX=22, mapY=82, mapW=552, mapH=422;
const pad=n=>String(n).padStart(2,'0');

// Keep the map north-up in the palace's metre coordinates. The legend and
// the markers share the same hit records, including both visits to the hood.
function project(plan,route){
  const rows=plan.revisedFootprints.stations;
  const centers=route.stops.map(stop=>route.installedOwnerMap?stop.mapCenter:rows[stop.station]);
  const present=centers.filter(Boolean);
  const points=present.concat(route.stops.filter(p=>!p.blocked).map(({x,z})=>[x,z]));
  const x=points.map(p=>p[0]), z=points.map(p=>p[1]);
  const x0=Math.min(...x), x1=Math.max(...x), z0=Math.min(...z), z1=Math.max(...z);
  const scale=Math.min((mapW-128)/(x1-x0),(mapH-110)/(z1-z0),110);
  const xy=([x,z])=>[mapX+mapW/2+(x-(x0+x1)/2)*scale,mapY+mapH/2+(z-(z0+z1)/2)*scale];
  // Leave clearance around every landing for the moving operator dot.
  // A distant pair of instruments can compress a stop onto its landing.
  const landings=points.slice(present.length).map(xy);
  const markers=[];
  // Spread closely spaced labels and add leader lines back to the equipment.
  for(const [i,row] of centers.entries()){
    if(!row){markers.push({i,unavailable:true});continue;}
    const [x,y]=xy(row);
    let best,fallback;
    for(let r=0;r<=112;r+=8){
      for(let k=0;k<16;k++){
        const a=k*Math.PI/8, u=x+r*Math.cos(a),v=y+r*Math.sin(a);
        if(u<mapX+22||u>mapX+mapW-22||v<mapY+22||v>mapY+mapH-22)continue;
        if(markers.some(m=>!m.unavailable&&Math.hypot(u-m.u,v-m.v)<42))continue;
        fallback??={i,x,y,u,v};
        if(landings.some(([fx,fy])=>Math.hypot(u-fx,v-fy)<29))continue;
        best={i,x,y,u,v};
        break;
      }
      if(best)break;
    }
    markers.push(best??fallback??{i,x,y,u:x,v:y});
  }
  return {plan,route,markers,scale,xy};
}

// Three.js intersections use lower-left UVs while the printed chart uses
// top-left pixel coordinates. Empty parchment is inert.
export function pickMapStop(canvas,uv){
  const map=maps.get(canvas);
  if(!map||!uv)return -1;
  const x=uv.x*1024, y=(1-uv.y)*576;
  return map.markers.find(m=>(!m.unavailable&&Math.hypot(m.u-x,m.v-y)<=21)||
    (x>=592&&x<=1002&&y>=m.top&&y<m.bottom))?.i??-1;
}

export function drawRouteMap(canvas,{plan,route,index,feet,layout,inventory}){
  if(!route?.stops.length)return false;
  let map=maps.get(canvas);
  if(map?.plan!==plan||map.route!==route){
    map=project(plan,route);
    maps.set(canvas,map);
    canvas.width=1024;canvas.height=576;
  }
  const {scale,xy,markers}=map;
  const [fx,fy]=feet?xy([feet.x,feet.z]):[-1,-1];
  const here=fx>=mapX&&fx<=mapX+mapW&&fy>=mapY&&fy<=mapY+mapH;
  const stamp=[index,here?Math.round(fx/2):'-',here?Math.round(fy/2):'-',inventory].join('/');
  if(map.stamp===stamp&&map.layout===layout)return false;
  map.stamp=stamp;
  map.layout=layout;
  const c=canvas.getContext('2d');
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const text=(str,x,y,font,color=ink,align='left',width=1000)=>{
    c.font=font;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y,width);
  };
  const line=(points,color,width=1.5,fill=null)=>{
    c.beginPath();for(const p of points)c.lineTo(...p);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  };
  const dot=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();};
  const mono='bold 19px monospace';
  c.save();
  rect(0,0,1024,576,paper);
  rect(0,0,1024,67,ink);
  text(route.label,23,36,'bold 41px Georgia, serif',paper);
  if(route.installedOwnerMap)text('Stop 4 installed; other stops temporary',594,36,'bold 15px monospace','#a9d8c7','left',318);
  else text('GROUND FLOOR',594,36,mono,'#a9d8c7');
  text('STOP '+pad(index+1)+' / '+pad(route.stops.length),1001,36,mono,paper,'right');
  c.save();
  c.beginPath();c.rect(mapX,mapY,mapW,mapH);c.clip();
  rect(mapX,mapY,mapW,mapH,'#e8e5d4');
  const [ox,oy]=xy([0,0]);
  for(let x=ox%scale;x<mapX+mapW;x+=scale)rect(x,mapY,1,mapH,'#d9d8ca');
  for(let y=oy%scale;y<mapY+mapH;y+=scale)rect(mapX,y,mapW,1,'#d9d8ca');
  if(layout){
    for(const [x,z,X,Z] of layout.walls)line([xy([x,z]),xy([X,Z])],'#82918c',3);
    const radius=layout.groundRadius/Math.cos(Math.PI/36);
    line(Array.from({length:37},(_,i)=>{
      const a=(i+.5)*Math.PI/18+(layout.facetNormal??0);
      return xy([radius*Math.cos(a),radius*Math.sin(a)]);
    }),'#82918c',4);
  }
  for(const table of plan.tables)line(table.polygon.map(xy),'#9eaba0',1.5,'#d4d8c8');
  const selected=new Set(route.stops.map(p=>p.station));
  for(const [station,row] of Object.entries(plan.revisedFootprints.stations)){
    if(!Array.isArray(row)||row.length<5||!row.slice(0,5).every(Number.isFinite))continue;
    const [x,z,w,d,a]=row;
    const [u,v]=xy([x,z]), on=selected.has(station);
    c.save();c.translate(u,v);c.rotate(-a);
    rect(-w*scale,-d*scale,2*w*scale,2*d*scale,on?'#7db6a4':'#aebcb2');
    if(on)rect(-w*scale,d*scale-3,2*w*scale,3,green);
    c.restore();
  }
  // Dashes connect the order of views, not a physical walking path.
  c.setLineDash([7,6]);
  line(markers.filter(m=>!m.unavailable).map(m=>[m.x,m.y]),green,2.7);
  c.setLineDash([]);
  for(const m of markers)if(!m.unavailable&&(m.u!==m.x||m.v!==m.y))line([[m.x,m.y],[m.u,m.v]],ink,2);
  for(const m of markers){
    if(m.unavailable)continue;
    dot(m.u,m.v,19,paper);
    dot(m.u,m.v,16,m.i===index?orange:ink);
    text(String(m.i+1),m.u,m.v+1,'bold 20px Arial, sans-serif',paper,'center');
  }
  if(here){dot(fx,fy,9,ink);dot(fx,fy,6.5,paper);dot(fx,fy,4,orange);}
  c.restore();
  c.strokeStyle='#81948a';c.lineWidth=1.5;c.strokeRect(mapX,mapY,mapW,mapH);
  const step=Math.min(69,428/markers.length);
  const top=mapY+(mapH-markers.length*step)/2;
  for(const m of markers){
    const active=m.i===index, stop=route.stops[m.i];
    m.top=top+step*m.i;m.bottom=m.top+step;
    const y=m.top+step/2;
    if(active)rect(592,m.top,410,step,green);
    else rect(592,m.bottom-1,410,1,'#b5beb0');
    text(pad(m.i+1),604,y+1,mono,active?paper:green);
    text(stop.label,644,y+1,'bold '+(step<32?20:24)+'px Arial, sans-serif',active?paper:ink,'left',274);
    text(stop.blocked?'×':stop.station,992,y+1,mono,active?paper:stop.blocked?orange:ink,'right');
  }
  rect(22,518,980,2,ink);
  line([[35,534],[28,555],[35,550],[42,555],[35,534]],ink,1,ink);
  text('N',52,547,mono);
  const meters=scale>70?1:scale>32?2:4;
  const end=92+meters*scale;
  line([[92,540],[92,551],[end,551],[end,540]],ink,3);
  text(meters+' m',end+11,547,mono);
  dot(343,546,9,ink);dot(343,546,6.5,paper);dot(343,546,4,orange);
  text(here?'You are here':'Outside map',362,547,mono);
  text(inventory||'Select a numbered stop',1001,547,inventory?mono:'italic 24px Georgia, serif',ink,'right',478);
  c.restore();
  return true;
}

// The portable fixture needs a clear operator edge and a reachable tray in
// both postures. Narrow cases stay in place and use the inspection desk.
export function probeRoute(plan,nav,line,native=false){
  const views=new Map();
  function get(id){
    if(views.has(id))return views.get(id);
    const row=plan.revisedFootprints.stations[id];
    if(!row||plan.pilotBlocked.has(id))return null;
    if(native){
      // The route follows installed equipment, including compact benchtop
      // instruments. No teaching bench has to fit inside this footprint.
      const d=row[3],y=Math.min(row[5]-.006,Math.max(1.03,Math.min(1.31,row[6]+(row[5]-row[6])*.59)));
      const p=approach(id,row,nav,'installed',[0,d+.83,0,y-row[6],d*.55])??
        approach(id,row,nav,'installed',[0,d+.83,0,row[5]-row[6]+.11,0]);
      // Frame the hands and the device together, including the near
      // foreground when a long table pushes the landing farther back.
      const visit=p&&{...p,station:id,native:true,aimRange:.96,aimHeight:1.15};
      views.set(id,visit);
      return visit;
    }
    if(row[2]<.355)return null;
    const d=row[3],p=approach(id,row,nav,true,[0,d+.72,0,1.145-row[6],d-.154]);
    const view=p&&Math.abs(Math.sin(p.yaw-row[4]))<.27&&p.aimRange>.74&&p.aimRange<1.15?{...p,station:id}:null;
    views.set(id,view);return view;
  }
  const stops=line.steps.map((x,i)=>{
    const visit=native?get(x.station):get(x.station)??get(x.kind==='test'?'05-07':'05-02')??get('01-01');
    return {...(visit??{station:native?x.station:'01-01',blocked:true}),relay:visit?.station!==x.station,
      label:x.title,id:'probes-'+(i+1)};
  });
  return {id:'probes',label:'Probe '+line.key,stops};
}
