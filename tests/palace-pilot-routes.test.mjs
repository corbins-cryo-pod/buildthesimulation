import {Matrix4,PerspectiveCamera,Vector3} from 'three';
import {pilotLayout} from '../src/lib/crystal-palace/pilot/layout.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {planAtriumGallery} from '../src/lib/crystal-palace/atrium-gallery.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import {createApprovedPalaceLayout} from '../src/lib/crystal-palace/table-layout.js';
import {createRoutes,drawRouteMap,pickMapStop,routePlan} from '../src/lib/crystal-palace/culture/routes.js';
import navigation from '../public/models/crystal-palace-vr/navigation.json' with {type:'json'};
import footprints from '../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import saved from '../src/lib/crystal-palace/approved-furniture-layout.json' with {type:'json'};
import controls from '../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};

const plan=createApprovedPalaceLayout(footprints,navigation,controls,saved);
const layout={...navigation,atriumGallery:planAtriumGallery(navigation)};
const rows=plan.revisedFootprints.stations;
const nav=navigationFromData(layout,plan.sourceFootprints,plan,rows);
const pilot=pilotLayout(plan,nav);
const mounts=pilot.revisedFootprints.stations;
const routes=createRoutes(pilot,nav);
const film=['16-11','03-03','05-01','05-06'];
const signal=['16-13','09-06','09-05'];
const stations=[...film,...signal];
const run=id=>routes.find(r=>r.id===id).stops;

function point(id,u,h,v){
  const [x,z,,,a,,base]=mounts[id];
  return new Vector3(x+Math.cos(a)*u+Math.sin(a)*v,base+h,z-Math.sin(a)*u+Math.cos(a)*v);
}

test('pilot and component routes share poses and preserve the native Palace routes',()=>{
  const original=createRoutes(plan,nav);
  assert.deepEqual(routes.slice(0,5),original);
  assert.deepEqual(run('pilot').map(s=>s.station),stations);
  assert.deepEqual(run('film').map(s=>s.station),film);
  assert.deepEqual(run('signal').map(s=>s.station),signal);
  const full=run('pilot');
  for(const [i,p] of [...run('film'),...run('signal')].entries()){
    assert.deepEqual({...p,id:full[i].id},full[i]);
  }
  assert.equal(pilotLayout(pilot,nav),pilot);
  assert.equal(pilot.pilotBlocked.size,0);
  assert.equal(mounts['03-03'],rows['03-03']);
  assert.equal(Object.keys(rows).filter(k=>rows[k]!==mounts[k]).length,6);
  assert.equal(pilot.tables,plan.tables);
  assert.equal(pilot.defaultPoses,plan.defaultPoses);
});

test('six removable workstations stay fully supported and clear of nearby equipment and lamp assemblies',()=>{
  for(const id of stations.filter(id=>id!=='03-03')){
    const [x,z,w,d,yaw,,h]=mounts[id];
    assert.equal(h,.9);
    const corners=[[-w,d],[w,d],[w,-d],[-w,-d]].map(([u,v])=>{
      const p=point(id,u,0,v);
      return [p.x,p.z];
    });
    assert.ok(plan.supportsOutline(corners),id);
    for(const [other,row] of Object.entries(mounts)){
      if(other===id||row[5]<=h)continue;
      const axisGap=a=>{
        const c=Math.cos(a),s=Math.sin(a);
        const reach=r=>r[2]*Math.abs(Math.cos(a-r[4]))+r[3]*Math.abs(Math.sin(a-r[4]));
        return Math.abs((row[0]-x)*c-(row[1]-z)*s)-reach(row)-reach(mounts[id]);
      };
      assert.ok(Math.max(axisGap(yaw),axisGap(yaw+Math.PI/2),axisGap(row[4]),axisGap(row[4]+Math.PI/2))>.019,id+' vs '+other);
    }
    for(const m of plan.tables.flatMap(t=>t.modules).filter(m=>m.lamp)){
      for(const r of [0,.12,.282]){
        const dx=m.lamp.x+m.front*r*Math.sin(m.yaw)-x;
        const dz=m.lamp.z+m.front*r*Math.cos(m.yaw)-z;
        const u=Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))-w;
        const v=Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw))-d;
        assert.ok(Math.max(u,v)>.12,id+' near '+m.id);
      }
    }
  }
});

test('seated and standing camera poses give clear sightlines to physical grips, loading seats and readouts',()=>{
  // Coordinates in each station's working frame. Include the leading edge
  // of the open sputter door and the upper corners of the auxiliary displays.
  const features={
    '16-11':[[-.09,.059,.106],[.09,.059,.106],[.182,.337,-.067],[-.25,.043,.072]],
    '03-03':[[-.28,1.18,.52],[.302,1.15,.5],[.5,1.54,.5],[-.525,1.22,.92]],
    '05-01':[[.2165,.217,.113],[-.47,.08,.27],[-.5,.41,-.053],[.2165,.735,.194]],
    '05-06':[[-.2225,.162,.100],[.32,.077,.25],[.35,.37,-.118],[-.2225,.58,-.14]],
    '16-13':[[-.07,.228,.089],[.07,.228,.089],[.12,.55,.08]],
    '09-06':[[.069,.20,.154],[-.17,.23,.15],[.16,.57,.08]],
    '09-05':[[-.126,.265,.217],[.15,.28,.216],[-.16,.57,.08]]
  };
  const camera=new PerspectiveCamera(66,4/3,.035,200);
  for(const p of run('pilot')){
    const id=p.station;
    assert.equal(nav.floorAt(p.x,p.z,p.y,.3),0,id);
    // Walk from the overview toward the physical loading point. A user
    // should be able to get within 55 cm in plan without clipping.
    const seat=point(id,...features[id][0]);
    const close=nav.move(p,seat.x-p.x,seat.z-p.z);
    assert.ok(Math.hypot(close.x-seat.x,close.z-seat.z)<.55,id);
    for(const h of [1.16,1.64]){
      camera.position.set(p.x,h,p.z);
      camera.lookAt(p.x-Math.sin(p.yaw)*p.aimRange,p.aimHeight,p.z-Math.cos(p.yaw)*p.aimRange);
      camera.updateMatrixWorld();
      for(const local of features[id]){
        const target=point(id,...local), ray=target.clone().sub(camera.position);
        const distance=ray.length(), q=target.project(camera);
        assert.ok(Math.max(...q.toArray().map(Math.abs))<1,id+' at '+h+' height, NDC '+q.toArray());
        assert.ok(distance<2.2,id);
        assert.equal(nav.blocksGrab(camera.position,ray.normalize(),distance),false,id);
      }
    }
  }
});

test('short patch path allows lateral walking between the three front panels',()=>{
  const [rack,source,scope]=run('signal');
  for(const p of [source,scope]){
    assert.ok(Math.hypot(rack.x-p.x,rack.z-p.z)<.5);
    const destination=nav.move(rack,p.x-rack.x,p.z-rack.z);
    assert.ok(Math.hypot(p.x-destination.x,p.z-destination.z)<.001);
    assert.ok(Math.abs(p.yaw-rack.yaw)<1e-6);
  }
});

test('map resolves clustered signal markers and every corresponding row independently',()=>{
  const labels=[];
  const ctx=new Proxy({fillText:(s,x,y)=>labels.push({s,x,y})},{get:(o,k)=>o[k]??(()=>{})});
  const canvas={getContext:()=>ctx};
  for(const route of routes.slice(5)){
    labels.length=0;
    const view={plan:pilot,layout,route,index:0,feet:route.stops[0]};
    assert.ok(drawRouteMap(canvas,view));
    assert.ok(!drawRouteMap(canvas,view));
    for(const [i,p] of route.stops.entries()){
      const hit=v=>pickMapStop(canvas,{x:v.x/canvas.width,y:1-v.y/canvas.height});
      assert.equal(hit(labels.find(l=>l.s===String(i+1)&&l.x<580)),i);
      assert.equal(hit(labels.find(l=>l.s===p.station)),i);
    }
  }
});

test('a moved obstruction blocks the whole connected patch circuit without displacing machine locations',()=>{
  const [x,z]=mounts['16-13'];
  const [cx,cz]=plan.sourceFootprints.stations['16-08'];
  const move=new Matrix4().makeTranslation(x-cx,0,z-cz);
  const occupied=routePlan(plan,new Map([['16-08',move]]));
  const unavailable=pilotLayout(occupied,nav);
  const blocked=createRoutes(unavailable,nav).find(r=>r.id==='pilot');
  assert.deepEqual(blocked.stops.map(p=>p.station),stations);
  for(const p of blocked.stops){
    if(!signal.includes(p.station)){assert.ok(!p.blocked);continue;}
    assert.ok(unavailable.pilotBlocked.has(p.station));
    assert.equal(unavailable.revisedFootprints.stations[p.station],rows[p.station]);
    assert.ok(p.blocked&&p.x===undefined);
  }
  assert.equal(pilotLayout(plan,nav).pilotBlocked.size,0);
});
