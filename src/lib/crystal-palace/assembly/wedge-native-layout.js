// A metric, temporary 08-02 operating position; the owner's installed layout
// and the other Phase III teaching stations are not changed.
import {assemblyLayout,assemblyView} from './layout.js';
import {supported,overlaps} from '../foundry/layout.js';

export const NATIVE_WEDGE_ID='08-02';
export const NATIVE_WEDGE_METRIC=Object.freeze([.68,.53,.70]); // W,H,D, recovered donor GLB
const clearance=.025;
const computedPlans=new WeakSet(),certificates=new WeakSet(),registeredRowSnapshots=new WeakMap();
export const isNativeWedgeMount=mount=>certificates.has(mount)&&mount.allowed===true;
const legacyMount=[-5.53953,-6.26030,.34,.24,.71157,1.64,.9];
const shift=-.08;
const [x,z,,,yaw]=legacyMount;
export const metricWedgeRow=Object.freeze([
  x+shift*Math.sin(yaw), z+shift*Math.cos(yaw),
  NATIVE_WEDGE_METRIC[0]/2,NATIVE_WEDGE_METRIC[2]/2,yaw,.9+NATIVE_WEDGE_METRIC[1],.9
]);
const padded=row=>[row[0],row[1],row[2]+clearance,row[3]+clearance,...row.slice(4)];
function wallClear(nav,row){
  if(!nav?.blocksGrab)return false;
  const [x,z,w,d,yaw,top,base]=row,c=Math.cos(yaw),s=Math.sin(yaw);
  const points=[[-w,d],[w,d],[w,-d],[-w,-d]].map(([u,v])=>[x+u*c+v*s,z-u*s+v*c]);
  return !points.some(([x,z],i)=>points.slice(i+1).some(([u,v])=>{
    const distance=Math.hypot(u-x,v-z);
    return nav.blocksGrab({x,y:(top+base)/2,z},{x:(u-x)/distance,y:0,z:(v-z)/distance},distance);
  }));
}
// Source-derived station front points (m), not a human shoulder model.
// They cover Work_Origin, Multi Mouse, rocker, LOOP+, Semi Auto and LCD.
const frontControls=Object.freeze([[0,.164],[.217,.215],[-.265,.038],[-.204,.237],[.201,.19],[-.184,.038]]);
function stationOutline(row){
  const [x,z,w,d,a]=row,c=Math.cos(a),s=Math.sin(a);
  return [[-w,d],[w,d],[w,-d],[-w,-d]].map(([u,v])=>[x+u*c+v*s,z-u*s+v*c]);
}
function inPolygon([x,z],polygon){
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [u,v]=polygon[i],[a,b]=polygon[j],dx=a-u,dz=b-v,dot=(x-u)*dx+(z-v)*dz;
    if(Math.abs((x-u)*dz-(z-v)*dx)<1e-8&&dot>=-1e-8&&dot<=dx*dx+dz*dz+1e-8)return true;
    if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)inside=!inside;
  }
  return inside;
}
function operatorClearance(ownerPlan,nav,rows,row,controls=frontControls,requiredTable=null){
  if(typeof nav?.floorAt!=='function')return null;
  const table=ownerPlan.tables.find(t=>(requiredTable===null||t.id===requiredTable)&&stationOutline(padded(row)).every(p=>inPolygon(p,t.polygon)));
  if(!table)return null;
  const c=Math.cos(row[4]),s=Math.sin(row[4]);
  const world=(u,v)=>[row[0]+u*c+v*s,row[1]-u*s+v*c];
  const polygon=table.polygon.map(([x,z])=>[(x-row[0])*c-(z-row[1])*s,(x-row[0])*s+(z-row[1])*c]);
  function edge(u){
    const crossings=[];
    for(let i=0;i<polygon.length;i++){
      const a=polygon[i],b=polygon[(i+1)%polygon.length],du=b[0]-a[0];
      if(Math.abs(du)>1e-8&&Math.min(a[0],b[0])<=u&&u<=Math.max(a[0],b[0]))
        crossings.push(a[1]+(b[1]-a[1])*(u-a[0])/du);
    }
    return Math.max(...crossings);
  }
  const front=Math.max(...Array.from({length:91},(_,i)=>edge(-.45+i*.01)));
  if(!Number.isFinite(front))return null;
  function clear(u,v,radius){
    const [x,z]=world(u,v);
    if(nav.floorAt(x,z,0,radius)!==0)return false;
    return Object.values(rows).every(([cx,cz,w,d,a,top,floor])=>{
      if(top<=0||floor>=1.8)return true;
      const dx=x-cx,dz=z-cz,c=Math.cos(a),s=Math.sin(a);
      return Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-w),Math.max(0,Math.abs(dx*s+dz*c)-d))>radius;
    });
  }
  // Radius 18 mm covers the diagonal between 25 mm sample points.
  let aisleStart=null;
  for(let i=2;i<=30;i++){
    const v=front+i*.01;let fits=true;
    outer:for(let a=0;a<=36;a++)for(let b=0;b<=36;b++)if(!clear(-.45+a*.025,v+b*.025,.018)){
      fits=false;break outer;
    }
    if(fits){aisleStart=v;break;}
  }
  if(aisleStart===null)return null;
  const reach=[];
  for(const [u,z] of controls){
    let found=null;
    for(let v=edge(u);v<=edge(u)+1.2;v+=.005)if(clear(u,v,.23)){found=v-z;break;}
    if(found===null||found>.60)return null;
    reach.push(found);
  }
  return Object.freeze({tableId:table.id,aisleWidthM:.9,aisleDepthM:.9,aisleStartLocalM:aisleStart,
    reachHorizontalM:Object.freeze(reach),worstReachHorizontalM:Math.max(...reach),sampleSpacingM:.025,
    humanErgonomicsVerified:false});
}
// Recompute from the owner's plan. Maintain the teaching layout as a
// separate comparator and never move the installed 08-02 or another station.
export function nativeWedgePhaseLayout(ownerPlan,nav){
  if(computedPlans.has(ownerPlan))return ownerPlan;
  const teaching=assemblyLayout(ownerPlan,nav);
  const stations={...teaching.revisedFootprints.stations};
  const pilotBlocked=new Set(teaching.pilotBlocked);
  const row=[...metricWedgeRow],pad=padded(row);
  const obstruction=Object.entries(stations).find(([id,r])=>id!==NATIVE_WEDGE_ID&&overlaps(pad,r));
  const supportReason=pilotBlocked.has(NATIVE_WEDGE_ID)?'Existing teaching aisle is blocked in this layout':
    !supported(ownerPlan,pad)?'Full 680 × 700 mm footprint and 25 mm clearance do not fit the supported worktop':
    !wallClear(nav,pad)?'Full-scale fixture intersects an installed wall':
    obstruction?'Clearance intersects station '+obstruction[0]:null;
  const operator=supportReason?null:operatorClearance(ownerPlan,nav,{...stations,[NATIVE_WEDGE_ID]:row},row);
  const reason=supportReason||(!operator?'No verified 0.90 m approach and 0.60 m horizontal reach for this layout':null);
  // A blocked native visit must hide the owner's old representation; it
  // must not silently revert to the shortened fixture. The hosting caller
  // sees allowed=false and refuses the mount.
  stations[NATIVE_WEDGE_ID]=row;
  if(reason)pilotBlocked.add(NATIVE_WEDGE_ID);else pilotBlocked.delete(NATIVE_WEDGE_ID);
  const wedgeMount=Object.freeze({kind:'native-phase-iii',stationId:NATIVE_WEDGE_ID,allowed:!reason,
    reason,row:Object.freeze([...row]),clearanceM:clearance,operator});
  certificates.add(wedgeMount);
  const result={...teaching,pilotBlocked,revisedFootprints:{...teaching.revisedFootprints,stations},wedgeMount};
  computedPlans.add(result);rememberReferenceRows(result);
  return result;
}
// The installed visit is deliberately separate from the Phase III teaching
// layout. Only its actual 08-02 owner slot is operated; every other row is
// the live owner row, not a temporary insert. These horizontal centers are
// from the exact current metric donor (actual source-geometry regression).
export const INSTALLED_WEDGE_TABLE='custom:25';
export const INSTALLED_WEDGE_CONTROLS=Object.freeze([
 ['power',-.26499999,.03950001],['gesture',.20099999,.19000001],['mouseDrag',.217,.215],
 ['grossDrag',.00000001,.16388868],['rotateDrag',0,.16400001],['mode',-.2406628,.21177201],
 ['manualZ',.17699999,.21800002],['toolLifter',-.068,.04300001],
 ['focusLeft',-.063,.08200001],['focusRight',.063,.08200001],['zoomLeft',-.0615,.14100001],['zoomRight',.06154383,.14100001],
 ['ocularLeft',-.03024,.19580001],['ocularRight',.03024,.19580001],
 ['loopPlus',-.21298179,.23542909],['loopMinus',-.21509468,.25766679],['searchPlus',-.24239876,.23653616],['searchMinus',-.24477775,.25868512],
 ['tailPlus',-.18401622,.23487645],['tailMinus',-.18619296,.25668909],
 ['keyUp',-.18399158,.16766709],['keyDown',-.18401178,.21242767],['keyLeft',-.21117222,.19069444],['keyRight',-.15787166,.1896317],
 ['keyPlus',-.18404831,.18291232],['keyMinus',-.1842517,.19681842],['keyAdd',-.21329953,.14612011],
 ['keySave',-.18440536,.14569162],['keyLoad',-.15619823,.14531066],['enter',-.2427584,.16820308],['escape',-.24244412,.14568404],
 ['stitch',.233,.19000001],['origin',0,.16400001],['LCD',-.184,.04585001]
].map(Object.freeze));
const installedPlans=new WeakSet();
// Private producer-owned nominal row snapshot for the later local
// reference observer. Existing plans remain mutable for their existing
// callers: this separate read-only witness retires a changed certificate.
function referenceRows(plan){
 try{
  const data=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);return d&&Object.hasOwn(d,'value')?d.value:undefined;};
  const rows=data(data(plan,'revisedFootprints'),'stations'),ids=Reflect.ownKeys(rows);
  if(Object.getPrototypeOf(rows)!==Object.prototype||ids.length!==199||ids.some(id=>typeof id!=='string'||!/^\d\d-\d\d$/.test(id)))return null;
  const result={};
  for(const id of ids){
   const r=data(rows,id);
   if(!Array.isArray(r)||Object.getPrototypeOf(r)!==Array.prototype||r.length!==7||Reflect.ownKeys(r).length!==8)return null;
   const copy=Array.from({length:7},(_,i)=>data(r,String(i)));
   if(!copy.every(v=>typeof v==='number'&&Number.isFinite(v)))return null;
   result[id]=Object.freeze(copy);
  }
  return Object.freeze(result);
 }catch{return null;}
}
function rememberReferenceRows(plan){
 const rows=referenceRows(plan);
 if(rows)registeredRowSnapshots.set(plan,rows);
}
export function observedNativeWedgeRegisteredRows(plan,mount){
 try{
  const mountField=plan&&Object.getOwnPropertyDescriptor(plan,'wedgeMount');
  if(!plan||!(computedPlans.has(plan)||installedPlans.has(plan))||!mountField||!Object.hasOwn(mountField,'value')||mountField.value!==mount||!isNativeWedgeMount(mount))return null;
  const saved=registeredRowSnapshots.get(plan),current=referenceRows(plan);
  if(!saved||!current||Object.keys(saved).some(id=>!Object.hasOwn(current,id)||
    saved[id].some((v,i)=>!Object.is(v,current[id][i])))||saved['08-02']?.some((v,i)=>!Object.is(v,mount.row[i])))return null;
  return saved;
 }catch{return null;}
}
const fullMetric=row=>Array.isArray(row)&&row.length===7&&row.every(Number.isFinite)&&
  Math.abs(row[2]*2-NATIVE_WEDGE_METRIC[0])<1e-5&&Math.abs(row[3]*2-NATIVE_WEDGE_METRIC[2])<1e-5&&Math.abs(row[5]-row[6]-NATIVE_WEDGE_METRIC[1])<1e-5;
export function installedOwnerWedgeLayout(ownerPlan,nav,{settling=[],viewBlocked=false}={}){
  if(installedPlans.has(ownerPlan))return ownerPlan;
  const stations={...ownerPlan?.revisedFootprints?.stations},row=stations[NATIVE_WEDGE_ID],pilotBlocked=new Set();
  let reason=null,operator=null;
  if(settling.length)reason='Installed 08-02 awaits settled owner equipment: '+settling.slice().sort().join(', ')+'.';
  else if(!ownerPlan||computedPlans.has(ownerPlan)||ownerPlan.wedgeMount||!fullMetric(row)||typeof ownerPlan.supportsOutline!=='function'||!Array.isArray(ownerPlan.tables))
    reason='Installed 08-02 owner row is unavailable or not a full metric donor. No temporary fallback.';
  else {
    const pad=padded(row),table=ownerPlan.tables.find(t=>t.id===INSTALLED_WEDGE_TABLE);
    if(!table||!stationOutline(pad).every(p=>inPolygon(p,table.polygon))||
      !supported(ownerPlan,pad)||Math.abs(row[6]-table.row[5])>1e-5)
      reason='Installed 08-02 full metric footprint and clearance do not fit its approved custom:25 worktop.';
    else if(!wallClear(nav,pad))reason='Installed 08-02 full metric fixture intersects an installed wall.';
    else {
      const obstruction=Object.entries(stations).find(([id,r])=>id!==NATIVE_WEDGE_ID&&overlaps(pad,r));
      if(obstruction)reason='Installed 08-02 clearance intersects owner station '+obstruction[0]+'.';
      else{
        operator=operatorClearance(ownerPlan,nav,stations,row,INSTALLED_WEDGE_CONTROLS.map(([,x,z])=>[x,z]),INSTALLED_WEDGE_TABLE);
        if(!operator)reason='No verified installed 0.90 m approach and 0.60 m horizontal reach to the source controls.';
      }
    }
  }
  if(!reason&&viewBlocked)reason='Installed 08-02 operator viewpoint is blocked.';
  if(reason)pilotBlocked.add(NATIVE_WEDGE_ID);
  const mount=Object.freeze({kind:'native-phase-iii',placementMode:'installed-owner',stationId:NATIVE_WEDGE_ID,
    allowed:!reason,reason,row:fullMetric(row)?Object.freeze([...row]):null,clearanceM:clearance,operator});
  certificates.add(mount);
  // Do not invent a missing owner row or suppress any nonmember equipment.
  const result={...ownerPlan,pilotBlocked,revisedFootprints:{...ownerPlan?.revisedFootprints,stations},wedgeMount:mount,
    installedWedgeOnly:true};
  installedPlans.add(result);rememberReferenceRows(result);return result;
}
export function nativeWedgeView(id,row){
  return id===NATIVE_WEDGE_ID?[0,row[3]+.73,0,.22,.164]:assemblyView(id,row);
}
