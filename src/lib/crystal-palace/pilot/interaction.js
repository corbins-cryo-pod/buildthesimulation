import {referenceXRController} from '../native-reference-xr.js';
// Shared physical interaction layer. Each station supplies its local handles,
// sockets and displays. One mechanism services mouse, hand rays and controllers.
import * as T from 'three';
import {retainRun} from '../instrument-history.js';
import {resetTransaction} from './reset-transaction.js';
import {instrumentDefinition} from '../instrument-definitions.js';
import {witnessLoad} from './film.js';
import {fabrication,coupon} from './fabrication.js';
import {metrology} from './metrology.js';
import {electronics,plug} from './electronics.js';
import {patchLead} from './harness.js';
import * as filmModel from './bench.js';

const V=T.Vector3,Q=T.Quaternion,clamp=T.MathUtils.clamp;
const worldUp=new V(0,1,0);
const tracks=[
  ['Film','pilot'],['Design','lift'],['Etch','etch'],['Package','package'],['Bonds','bond'],['Test','bench'],
  ['Record','record'],['Stage','stage'],['Pattern','print'],['Flow','flow'],['Utilities','service'],['Replay','gallery'],
  ['Microscopy','micro'],['Optics','optics'],['Volume','volume'],['Archive','archive']
];
const tests=[['Durability','durability'],['Materials','materials'],['Registration','register'],['Sensory','sensory'],['Probes','probes']];
const material=new T.MeshBasicMaterial({visible:false});
const group=(parent,name,x=0,y=0,z=0)=>{
  const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
};
function collision(parent,name,shape,x=0,y=0,z=0){
  const m=new T.Mesh(shape,material);m.name=name;m.position.set(x,y,z);
  parent.add(m);return m;
}
function panel(parent,w,h,x,y,z,rx=0,width=768,height=432){
  const c=document.createElement('canvas');c.width=width;c.height=height;
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearFilter;map.generateMipmaps=false;
  c.refresh=()=>{map.needsUpdate=true;};
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
  mesh.rotation.x=rx;mesh.position.set(x,y,z);parent.add(mesh);
  return {canvas:c,mesh};
}
function visible(node){
  for(;node;node=node.parent)if(!node.visible)return false;
  return true;
}
function resetTransform(object,parent){
  parent.add(object);object.position.set(0,0,0);object.quaternion.identity();
}

// One lead mechanism for both workbenches. A route supplies its own load
// geometry and keeps its patch state independent from the other experiments.
export function signalBench(api,layer,load,device=false){
  const rack=api.stations['16-13'];
  const electrical=electronics({...api,device}),cable=group(layer,'Patch lead');
  let flex;
  return {
    ready(items){flex=patchLead(cable,items.get('plugA').group,items.get('plugB').group);},
    update(bench,held,dt,xr,overlay){
      cable.visible=rack.visible&&!(!xr&&overlay&&held.some(filmModel.isPlug));
      if(!rack.visible)return;
      electrical(bench.signal,held,dt,load(bench,held));
      if(cable.visible)flex(dt,rack,held.some(filmModel.isPlug));
    }
  };
}
function filmInstruments(api,layer){
  const stations=api.stations;
  const fab=fabrication(api),measure=metrology(api);
  const signal=signalBench(api,layer,(s,held)=>witnessLoad(s.film,held));
  return {
    item:id=>filmModel.isPlug(id)?plug(id):coupon(id),
    ready:signal.ready,
    update(bench,held,dt,xr,overlay){
      if(stations['16-11'].visible||stations['03-03'].visible)fab(bench.film,held,dt);
      if(stations['05-01'].visible||stations['05-06'].visible)measure(bench.film,held,dt);
      signal.update(bench,held,dt,xr,overlay);
    },
    hidden:(s,id)=>id==='blank'&&s.film.locations.blank==='chamber'&&!s.film.deposition.open,
    gate:(s,id)=>id==='deposit'?'chamber':id==='scan'&&!s.film.scan.running?'stylus':id==='tips'&&!s.film.probe.down?'probe':null
  };
}
export function createPilot(context){
  return createWorkbench(context,filmModel,filmInstruments,'Phase I');
}

// All physical routes share grip ownership, near contact, wrist detents,
// cancellation, per-eye placement, visibility and pointer arbitration.
export function createWorkbench({root,nav,ambience,cover,view,command,tell,pointerRay,inspection,rack,archiveRun=retainRun,nativeWedge=null},model,build,label){
  const {pilotKey,stationIds,names,isPlug,isJack,createBench,restore,stateFor,home,lift,place,tick,operate,hint}=model;
  let bench,active=false,plan,elapsed=0,closed=false,failed=false;
  // Avoid overwriting a newer serial or action from another tab. Preserve
  // the old save formats so any route can be resumed across this upgrade.
  let previous=null,rackRevision=0;
  // Keep the station index across reloads, including stops that have no event
  // of their own. A record-only visit can still be part of a run's provenance.
  const visited=new Set();
  if(!inspection)try{
    previous=localStorage.getItem(pilotKey)??null;
    const raw=JSON.parse(previous);
    bench=restore(raw);
    if(bench){
      rackRevision=raw.rackRevision;
      if(Array.isArray(raw.visited))for(const id of raw.visited)if(stationIds.includes(id))visited.add(id);
    }
  }catch{}
  bench??=createBench();
  function snapshotRaw(state=bench,stations=visited,revision=rackRevision){
    return JSON.stringify({...(model.storageSnapshot?.(state)??state),...(rack?{rackRevision:revision}:{}),visited:[...stations]});
  }
  function save(){
    if(inspection||resetGate.pending||referenceOpen())return false;
    elapsed=0;
    try{
      if((localStorage.getItem(pilotKey)??null)!==previous){
        if(!failed)tell('Another tab changed this experiment · keeping this run in memory');
        failed=true;return false;
      }
      const staged=rack&&active?rack.stage(bench):null;
      const raw=snapshotRaw(bench,visited,staged?.revision??rackRevision);
      if(raw!==previous)localStorage.setItem(pilotKey,raw);
      if(staged)rackRevision=staged.commit();
      previous=raw;failed=false;return true;
    }
    catch{if(!failed)tell('This experiment is temporary · browser storage unavailable');failed=true;return false;}
  }
  const layer=group(root,label+' · hands-on instruments');
  const stations=Object.fromEntries(stationIds.map(id=>[id,group(layer,label+' · '+id)]));
  for(const [id,node] of Object.entries(stations)){
    const definition=instrumentDefinition(id);
    if(definition)node.userData.instrumentId=definition.id;
  }
  const targets=[],slots=new Map(),items=new Map(),holds=new Map(),controls=new Map(),blocked=new Set();
  const busy=()=>Array.from(holds.values(),o=>o.id);
  const nativeActive=()=>!!nativeWedge&&plan?.wedgeMount?.kind==='native-phase-iii';
  const referenceOpen=()=>!!(nativeActive()&&nativeWedge.referenceOpen);
  const referenceAllowed=epoch=>!nativeActive()||nativeWedge.referenceInputAllowed(epoch);
  const nativeKey=key=>key==='mouse'?key:key?.userData?.nativeWedgeOwner??key;
  const occupied=key=>blocked.has(key)||controls.has(key)||holds.has(key)||!!(nativeActive()&&nativeWedge.occupied(nativeKey(key)));
  const nativeOccluders=()=>Object.entries(stations).filter(([id,node])=>id!=='08-02'&&node.visible).map(([,node])=>node);
  const collider=(p,label,x,y,z,w,h,d)=>collision(p,label,new T.BoxGeometry(w,h,d),x,y,z);
  const glow=new T.MeshBasicMaterial({color:0x76ffcd,transparent:true,opacity:.85,toneMapped:false,depthWrite:false});
  const keyed=new T.MeshBasicMaterial({color:0xffbc47,toneMapped:false});
  function slot(parent,id,label,x,y,z){
    const anchor=group(parent,'Seat · '+id,x,y,z),jack=isJack(id);
    const mesh=collision(anchor,'Socket · '+id,new T.CylinderGeometry(jack?.015:.061,jack?.015:.061,jack?.03:.048,24),0,jack?0:.014,jack?.013:0);
    if(jack)mesh.rotation.x=Math.PI/2;
    const ring=new T.Mesh(new T.RingGeometry(jack?.012:.052,jack?.015:.058,40),glow);
    ring.position.set(0,jack?0:.007,jack?.019:0);
    if(!jack)ring.rotation.x=-Math.PI/2;
    ring.visible=false;anchor.add(ring);
    const entry={kind:'slot',id,label,anchor,mesh,ring};
    slots.set(id,entry);targets.push(entry);return anchor;
  }
  // Alternate grip on the real holder for the conserved teaching carrier.
  // Its 50× mesh is not displayed while the metric dry witness is seated.
  function itemProxy(parent,id,label,x,y,z,w,h,d,when){
    const mesh=collider(parent,'Metric transfer grip · '+id,x,y,z,w,h,d);
    targets.push({kind:'item',nativePickup:true,id,label,mesh,when});return mesh;
  }
  function control(parent,id,label,x,y,z,w,h,d,mode='button'){
    const mesh=collider(parent,'Control · '+id,x,y,z,w,h,d);
    targets.push({kind:'control',id,label,mesh,mode});return mesh;
  }
  function screen(parent,label,x,y,z,w,h,rx=0){
    const {mesh,canvas}=panel(parent,w,h,x,y,z,rx);
    mesh.name=label;targets.push({kind:'screen',label,mesh});return canvas;
  }
  // A scoped station can be unmounted between visits. Unregister only
  // its own ray targets so no hidden controls or textures accumulate.
  function unmount(parent){
    for(let i=targets.length-1;i>=0;i--){
      let node=targets[i].mesh;
      while(node&&node!==parent)node=node.parent;
      if(node)targets.splice(i,1);
    }
  }
  const api={stations,slot,control,screen,unmount,itemProxy,inspection,cancelled:()=>closed,
    travel(id){for(const o of controls.values())if(o.id===id)return o.travel;return null;}};
  const instruments=build(api,layer);
  const stored=group(layer,'Parts on inactive routes');
  stored.visible=false;
  function returnToSeat(id){
    const o=items.get(id).group;
    o.visible=!instruments.consumed?.(bench,id)&&!instruments.hideSeated?.(bench,id);
    resetTransform(o,slots.get(home(bench,id))?.anchor??stored);
  }
  function register(){
    for(const [id,label] of Object.entries(names)){
      if(items.has(id))continue;
      const jack=isPlug(id),item=instruments.item(id);
      if(!item)continue;
      const mesh=collision(item.group,'Grip · '+id,item.gripShape??new T.CylinderGeometry(jack?.014:.054,jack?.014:.054,jack?.058:.035,24),0,jack?0:.008,jack?.026:0);
      if(jack)mesh.rotation.x=Math.PI/2;
      const entry={...item,kind:'item',id,label,mesh};
      items.set(id,entry);targets.push(entry);returnToSeat(id);
    }
    instruments.ready?.(items);
  }
  register();
  const markers=Array.from({length:2},()=>{
    const mark=new T.Mesh(new T.SphereGeometry(.005,12,8),keyed);
    mark.visible=false;layer.add(mark);return mark;
  });
  // A physical route card gives hand-tracking users the same shortcuts as
  // controller buttons. Anchor it at the landing, never to head rotation.
  let routeKey;
  const card=panel(layer,.53,.19,0,0,0,0,1024,368);
  card.mesh.name='Pilot route card';
  // A fourth strip keeps the original three rows and their aim points intact.
  const strip=panel(card.mesh,.53,.034,0,-.112,0,0,1024,66);
  strip.mesh.name='Reliability route card';
  targets.push({kind:'card',label:'Phase VI',mesh:strip.mesh});
  targets.push({kind:'card',label:'Route card',mesh:card.mesh});
  let reframe=true,lastCard='',landingYaw=0,station,mouseRay=null,pending=null,cardPlacementEpoch=null,cardDrawnEpoch=null;
  const placementOffer=()=>active&&nativeActive()&&routeKey==='bond'&&station==='08-02'&&!resetGate.pending;
  const newCardEpoch=()=>{cardPlacementEpoch=Symbol('08-02 route-card placement');cardDrawnEpoch=null;};
  // A placement card is not a physical instrument claim. Blocked/retired
  // owner visits can still request an explicit new clearance calculation.
  function nativeXRPlacementClaim(epoch){
    if(!referenceAllowed(epoch))return null;
    return placementOffer()&&view().xr&&visible(card.mesh)&&!reframe&&cardPlacementEpoch!==null&&cardDrawnEpoch===cardPlacementEpoch?cardPlacementEpoch:null;
  }
  function placementRegion(t){
    if(t?.kind!=='card'||t.mesh!==card.mesh||!t.uv)return false;
    const y=(1-t.uv.y)*card.canvas.height;
    return t.uv.x>=.67&&y>=66&&y<108;
  }
  function placementHit(t){return !!nativeXRPlacementClaim()&&placementRegion(t);}
  // The discrete target itself carries the exact card epoch even when the
  // adapter's primary token is an unchanged physical station claim.
  const placementAction=()=>({type:'wedgePlacement',surface:cardPlacementEpoch,control:plan.installedWedgeOnly?'installed-owner':'temporary'});
  function drawCard(label,text){
    const choice=placementOffer(),mode=choice?(plan.installedWedgeOnly?'installed-owner':'temporary'):'';
    const k=routeKey+'|'+label+'|'+text+'|'+mode;
    // The current actual draw/reframe owns admission. An identical cached
    // texture is already painted with the same label and mode, but only
    // this current frame may bind that texture to its new placement epoch.
    const bindDraw=()=>{cardDrawnEpoch=choice&&!reframe&&visible(card.mesh)?cardPlacementEpoch:null;};
    if(k===lastCard){bindDraw();return;}lastCard=k;
    const c=card.canvas.getContext('2d');
    c.fillStyle='#142d2d';c.fillRect(0,0,1024,168);
    c.fillStyle='#fff5df';c.font='bold 37px Georgia';c.fillText(label,20,43,668);
    c.fillStyle='#ffcc82';c.font='bold 29px Arial';c.fillText('SAVE ↓',698,42);c.fillText('LOG  >',875,42);
    c.fillStyle='#9ff0d2';c.font='600 32px Arial';c.fillText(text,20,87,choice?648:984);
    if(choice){
      // Reuse only the right side of the existing caption row. Save/log,
      // navigation, track strip and the original card geometry stay put.
      c.fillStyle='#f3dfb4';c.fillRect(686.08,66,337.92,42);
      c.fillStyle='#242421';c.font='bold 27px Arial';
      c.fillText(plan.installedWedgeOnly?'Use temporary visit':'Use installed owner',700,94,310);
    }
    ['‹  BACK','PLAN','NEXT  ›'].forEach((s,i)=>{
      c.fillStyle=i===2?'#ffcc82':'#fff4db';c.fillRect(i*342,108,338,60);
      c.fillStyle='#112b2b';c.font='bold 30px Arial';c.fillText(s,100+i*342,149);
    });
    tracks.forEach(([text,id],i)=>{
      const w=1024/(i<12?6:4),x=w*(i%6),y=172+66*Math.floor(i/6);
      c.fillStyle=routeKey===id?'#95e0c8':'#324845';c.fillRect(x,y,w-4,62);
      c.fillStyle=routeKey===id?'#112b2b':'#fffae6';c.font='bold 31px Arial';
      c.textAlign='center';c.fillText(text,x+w/2,y+42,w-10);c.textAlign='left';
    });
    const row=strip.canvas.getContext('2d');
    row.textAlign='center';row.font='bold 31px Arial';
    tests.forEach(([text,id],i)=>{
      const width=1024/tests.length;
      row.fillStyle=routeKey===id?'#95e0c8':'#324845';row.fillRect(i*width,2,width-4,62);
      row.fillStyle=routeKey===id?'#112b2b':'#fffae6';row.fillText(text,i*width+width/2,44,width-12);
    });
    strip.canvas.refresh();card.canvas.refresh();bindDraw();
  }
  const pads=new Map();
  function pulse(key,strength=.27){
    try{pads.get(key)?.hapticActuators?.[0]?.pulse?.(strength,24)?.catch?.(()=>{});}catch{}
  }
  const audioPoint=new V();
  function sound(kind,part){
    if(!ambience?.mechanism||!part)return;
    const {eye,direction}=view();
    part.getWorldPosition(audioPoint).sub(eye);
    const range=audioPoint.length();
    if(range>2.5)return;
    const pan=(direction.x*audioPoint.z-direction.z*audioPoint.x)/Math.max(.35,Math.hypot(audioPoint.x,audioPoint.z));
    ambience.mechanism(kind,pan,1/Math.max(1,range*range));
  }
  function feedback(key,result){
    tell(result.message,1.25);pulse(key,result.ok?.26:.48);
    if(result.ok)save();
  }
  const scratch=new V(),delta=new V(),rot=new Q(),origin=new V(),hits=[],nearPoint=new V(),axis=new V();
  function pick(key,ray,drop=false,epoch){
    if(!referenceAllowed(epoch))return null;
    if(!ray)return null;
    const hand=holds.get(key),vr=key!=='mouse';
    let best=null,bestScore=Infinity;
    const from=ray.ray.origin,dir=ray.ray.direction;
    if(hand&&vr){ray.ray.at(hand.depth,nearPoint);if(!isPlug(hand.id))nearPoint.y-=.035;}
    for(const target of targets){
      const {mesh,id,kind}=target;
      if(!visible(mesh)||target.when&&!target.when(bench,busy()))continue;
      if(drop&&kind!=='slot')continue;
      if(kind==='slot'&&(!hand||isPlug(hand.id)!==isJack(id)))continue;
      if(kind==='item'&&(hand||busy().includes(id)))continue;
      if(kind==='item'&&instruments.hidden?.(bench,id))continue;
      mesh.updateWorldMatrix(true,false);
      origin.setFromMatrixPosition(mesh.matrixWorld);
      if(origin.distanceToSquared(from)>5.76)continue;
      hits.length=0;mesh.raycast(ray,hits);
      let hit=hits[0],score=hit?.distance??Infinity;
      if(vr&&kind!=='card'&&kind!=='screen'){
        // Prefer the actual tip over the ray for an arm's-length insertion.
        const contact=hand&&kind==='slot'?nearPoint:from;
        const error=origin.distanceTo(contact);
        const range=kind==='control'?.025:(isJack(id)||isPlug(id))?.032:.068;
        if(error<range){
          score=error-.2;
          hit={distance:origin.distanceTo(from),point:origin.clone()};
        }
      }
      if(!hit||score>=bestScore||hit.distance>2.3)continue;
      if(kind!=='card'&&nav.blocksGrab(from,dir,hit.distance))continue;
      bestScore=score;best={...target,point:hit.point,distance:hit.distance,uv:hit.uv};
    }
    if(nativeActive()){
      if(!drop&&!hand){
        const native=nativeWedge.pick(ray,nativeOccluders(),epoch);
        if(native&&(!best||native.distance<best.distance))return native;
      }
      if(best&&nativeWedge.occludes(ray,best.distance))return null;
    }
    if(best&&!hand&&instruments.occluded?.(ray,best.distance))return null;
    return best;
  }
  function seating(id,t,commit,epoch){
    if(nativeActive()&&id==='pkg'&&t.id==='08-02'){
      const result=nativeWedge.canSeatCarrier(epoch);
      if(!result.ok)return result;
    }
    if(t.anchor.userData.busy)return {ok:false,message:'Wait for the mechanism to stop'};
    return place(bench,id,t.id,busy(),commit);
  }
  function follow(key,ray,t){
    const hand=holds.get(key);if(!hand)return;
    const {id,depth}=hand,o=items.get(id).group,vr=key!=='mouse';
    ray.ray.at(depth,o.position);
    if(vr){
      key.getWorldQuaternion(o.quaternion);
      if(!isPlug(id))o.position.y-=.035;
    }else{
      o.quaternion.setFromAxisAngle(worldUp,view().yaw+hand.yaw);
      o.position.y+=isPlug(id)?.024:.046;
      o.position.x-=ray.ray.direction.z*.045;o.position.z+=ray.ray.direction.x*.045;
    }
    // Keep a tangible clearance at the jack or over the nest until release.
    const latch=t?.kind==='slot'&&seating(id,t,false).ok&&(!vr||o.position.distanceTo(t.point)<.14);
    if(latch){
      t.anchor.localToWorld(o.position.set(0,isPlug(id)?0:.023,isPlug(id)?.019:0));
      t.anchor.getWorldQuaternion(o.quaternion);
      if(!hand.latched)pulse(key,.13);
    }
    hand.latched=latch;
  }
  function activate(key,t,value){
    if(resetGate.pending)return;
    if(instruments.travel?.(t.id)){command(t.id);return;}
    const gate=instruments.gate(bench,t.id);
    if(gate&&slots.get(gate).anchor.userData.busy){tell('Wait for the mechanism to stop');return;}
    const result=operate(bench,t.id,value,busy());
    if(result.ok)sound(t.mode==='dial'?'detent':t.mode==='lever'?'latch':'key',t.mesh);
    feedback(key,result);
  }
  function turn(key,ray){
    if(resetGate.pending)return;
    const data=controls.get(key);if(!data||!ray)return;
    const {distance,start,pose,mode}=data;
    if(key==='mouse')ray.ray.at(distance,scratch);else scratch.copy(ray.ray.origin);
    delta.subVectors(scratch,start);
    if(mode==='lever'){
      delta.applyQuaternion(data.frame);
      data.travel=clamp((delta.y+delta.z)/.126,-1,1);
      if(data.max<.4&&Math.abs(data.travel)>=.4)pulse(key,.16);
      data.max=Math.max(data.max,Math.abs(data.travel));return;
    }
    let amount;
    if(key==='mouse'){
      delta.applyQuaternion(data.frame);
      amount=(delta.x+delta.y)/.037;
    }else{
      key.getWorldQuaternion(rot);rot.multiply(pose);
      const twist=-2*Math.atan2(rot.x*data.axis.x+rot.y*data.axis.y+rot.z*data.axis.z,rot.w);
      amount=Math.atan2(Math.sin(twist),Math.cos(twist))/.29;
    }
    const ticks=clamp(Math.trunc(amount-data.steps),-5,5);
    if(ticks){
      data.steps+=ticks;data.turned=true;
      for(let i=0;i<Math.abs(ticks);i++)activate(key,data,Math.sign(ticks));
    }
  }
  function release(key,ray,lost=false,epoch){
    if(!lost&&!referenceAllowed(epoch))return true;
    if(resetGate.pending&&!lost)return true;
    if(nativeActive()&&nativeWedge.occupied(nativeKey(key))){
      // XR side-grip release must not release a held trigger. The separate
      // selectend dispatcher below handles native controller select.
      if(lost||key==='mouse')nativeWedge.release(nativeKey(key),lost,epoch);
      blocked.delete(key);return true;
    }
    blocked.delete(key);
    const gesture=controls.get(key);
    if(gesture){
      if(!lost)turn(key,ray);
      controls.delete(key);
      if(!lost&&!gesture.turned&&(gesture.max<.08||Math.abs(gesture.travel)>=.4))activate(key,gesture,gesture.step);
      return true;
    }
    const grip=holds.get(key);
    if(!grip)return false;
    const t=lost?null:pick(key,ray,true,epoch);
    holds.delete(key);
    const result=t?seating(grip.id,t,true,epoch):{ok:false,message:names[grip.id]+' returned to its seat'};
    returnToSeat(grip.id);feedback(key,result);
    if(result.ok)sound('seat',t.mesh);
    return true;
  }
  function press(key,ray,grip=false,step=1,epoch){
    if(!referenceAllowed(epoch))return true;
    if(resetGate.pending)return true;
    if(controls.has(key))return true;
    // Two-handed transfer only at the carried object itself. A remote ray
    // crossing another controller cannot take ownership or duplicate a part.
    if(grip&&key!=='mouse'&&!holds.has(key)&&ray){
      for(const [other,h] of holds){
        if(other==='mouse')continue;
        const part=items.get(h.id).group;
        part.getWorldPosition(origin);
        if(origin.distanceTo(ray.ray.origin)>(isPlug(h.id)?.04:.061))continue;
        holds.delete(other);blocked.delete(other);
        holds.set(key,h);blocked.add(key);
        pulse(key);pulse(other,.12);tell(names[h.id]+' transferred',.65);
        return true;
      }
    }
    const t=pick(key,ray,false,epoch);
    if(!t)return holds.has(key);
    if(t.kind==='card'&&grip&&holds.has(key))return true;
    const {id,kind,mesh}=t;
    if(nativeActive()&&nativeWedge.occupied(nativeKey(key))&&kind!=='native-control'&&kind!=='card'){tell('Cancel the unfinished wedge input before changing objects.');return true;}
    if(grip&&key!=='mouse')blocked.add(key);
    if(kind==='card'){
      // The new caption target must pass the raw XR source/success and
      // current-claim gate. Do not allow generic slot events or grips to
      // trigger the placement command after a rejected or stale select.
      if(placementOffer()&&view().xr&&placementRegion(t)){tell('Use the validated XR trigger or pinch to choose the metric placement.');return true;}
      const y=(1-t.uv.y)*card.canvas.height;
      if(mesh===strip.mesh)command(tests[Math.min(tests.length-1,Math.floor(t.uv.x*tests.length))][1],epoch);
      else if(y>=302)command(tracks[12+Math.min(3,Math.floor(t.uv.x*4))][1],epoch);
      else if(y>170)command(tracks[(y>=236?6:0)+Math.min(5,Math.floor(t.uv.x*6))][1],epoch);
      else if(t.uv.x>.83&&y<66)command('log',epoch);
      else if(t.uv.x>.67&&y<66)command('runExport',epoch);
      else command(y<108?'map':['back','map','next'][Math.min(2,Math.floor(t.uv.x*3))],epoch);
      return true;
    }
    if(kind==='native-control'){
      if(key!=='mouse'&&key?.userData?.nativeWedgeManaged){tell('Use the validated XR trigger or pinch to operate the metric 4523D.');return true;}
      if(grip&&key!=='mouse'){tell('Use trigger or pinch to operate the metric 4523D.');return true;}
      return nativeWedge.press(nativeKey(key),ray,nativeOccluders(),epoch);
    }
    if(kind==='screen'){command(mesh.material.map,epoch);return true;}
    if(kind==='slot')return release(key,ray,false,epoch);
    if(kind==='control'){
      if(holds.has(key)&&key!=='mouse'&&grip)return true;
      if((key==='mouse'||grip)&&t.mode!=='button'){
        if([...controls.values()].some(v=>v.id===id))return true;
        const start=(key==='mouse'?t.point:ray.ray.origin).clone();
        const pose=new Q();if(key!=='mouse')key.getWorldQuaternion(pose).invert();
        controls.set(key,{...t,start,step,pose,frame:mesh.parent.getWorldQuaternion(new Q()).invert(),steps:0,travel:0,max:0,turned:false,
          axis:axis.copy(ray.ray.direction).negate().clone()});
      }else activate(key,t,step);
      return true;
    }
    if(key!=='mouse'&&!grip){tell('Hold the side grip or pinch to carry '+t.label);return true;}
    if(t.nativePickup&&nativeActive()){
      const access=nativeWedge.canLiftCarrier(epoch);
      if(!access.ok){tell(access.message);return true;}
    }
    const allowed=lift(bench,id,busy());
    if(!allowed.ok){tell(allowed.message);return true;}
    if(slots.get(home(bench,id)).anchor.userData.busy){tell('Wait for the mechanism to stop');return true;}
    const depth=key==='mouse'?clamp(t.distance,.24,.62):isPlug(id)?.068:.167;
    holds.set(key,{id,depth,yaw:0});
    sound('release',mesh);
    layer.attach(items.get(id).group);
    if(t.nativePickup)items.get(id).group.visible=true;
    follow(key,ray,null);pulse(key);tell(names[id]+' in hand',.65);return true;
  }
  function pointer(type,e,ray,epoch){
    if(!referenceAllowed(epoch))return true;
    if(resetGate.pending&&type!=='cancel')return true;
    mouseRay??=new T.Raycaster();
    mouseRay.ray.copy(ray.ray);
    if(type==='cancel'){pending=null;return release('mouse',null,true,epoch);}
    if(type==='move'){
      if(pending&&Math.hypot(e.clientX-pending.x,e.clientY-pending.y)>6)pending.drag=true;
      if(controls.has('mouse'))turn('mouse',ray);
      if(nativeActive()&&nativeWedge.occupied('mouse'))nativeWedge.move('mouse',ray,epoch);
      return !!pending;
    }
    if(type==='up'){
      if(!pending||pending.id!==e.pointerId)return false;
      if(controls.has('mouse')||pending.drag||nativeActive()&&nativeWedge.occupied('mouse'))release('mouse',ray,false,epoch);
      pending=null;return true;
    }
    const before=holds.has('mouse');
    if(!press('mouse',ray,false,e.shiftKey?-1:1,epoch))return false;
    if(!before&&occupied('mouse'))pending={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false};
    return true;
  }
  function cancel(){
    if(referenceOpen())nativeWedge.externalReferenceDeactivate();
    if(nativeActive())nativeWedge.cancel(null,{external:true});
    for(const k of holds.keys())release(k,null,true);
    blocked.clear();controls.clear();pending=null;
  }
  function mount(mapped,travel=false){
    // A remote obstruction must not dislodge a part held by either hand on
    // entry to another work aisle. A changed physical layout cancels gestures.
    if(plan&&!travel&&mapped.pilotBlocked.size)cancel();
    plan=mapped;newCardEpoch();
    if(nativeWedge&&!nativeActive())nativeWedge.leave();
    for(const [id,g] of Object.entries(stations)){
      if(id==='08-02'&&nativeWedge?.protectsForeignReferenceOwner?.())continue;
      if(instruments.enabled&&!instruments.enabled(id)){cover(id,false);g.visible=false;continue;}
      const row=plan.revisedFootprints.stations[id];
      if(!row){cover(id,false);g.visible=false;continue;}
      const [x,z,,,angle,,y]=row;
      g.position.set(x,y,z);g.rotation.y=angle;
      if(id==='08-02'&&nativeActive())continue;
      cover(id,!plan.pilotBlocked.has(id));
    }
    if(nativeActive())nativeWedge.configure(plan.wedgeMount,{bench:()=>bench,held:busy});
  }
  function visit(stop,mapped,route,epoch){
    if(!referenceAllowed(epoch)||resetGate.pending)return false;
    if(nativeActive())nativeWedge.cancel(null,{epoch});
    routeKey=route?.id;
    if(route&&instruments.travel?.(route.id))bench.route=route.id;
    const previous=bench.history?.length;
    if(!active&&rack&&!inspection){
      rackRevision=rack.enter(pilotKey,bench,rackRevision,model.connectSignal);
      for(const [id] of items)if(isPlug(id))returnToSeat(id);
    }
    if(instruments.visit?.(bench,stop,mapped))register();
    if(previous!==bench.history?.length)save();
    if(!active||mapped!==plan||instruments.remount)mount(mapped,true);
    active=layer.visible=true;
    controls.clear();pending=null;
    station=stop.station;visited.add(station);landingYaw=stop.yaw;reframe=true;newCardEpoch();
    if(nativeActive())nativeWedge.setOperational(station==='08-02'&&!plan.pilotBlocked.has('08-02'));
    for(const [k,h] of holds)if(isPlug(h.id)){
      const from=instruments.tether?.(h.id)??'16-13';
      const short=from!=='16-13'&&from!=='09-03'&&from!=='09-04';
      if(short?station!==from:(!station.startsWith('09-')&&station!=='16-13'))release(k,null,true);
    }
  }
  function end(){
    resetGate.invalidate();
    if(!active)return;
    showingHousing=false;
    cancel();save();active=layer.visible=false;cardPlacementEpoch=cardDrawnEpoch=null;
    if(nativeActive())nativeWedge.leave();
    for(const id of stationIds)if(id!=='08-02'||!nativeWedge?.protectsForeignReferenceOwner?.())cover(id,false);
    pads.clear();mouseRay=null;
  }
  // A reset is a two-stage operation: the original is immutable while
  // IndexedDB commits, then the replacement's normal save must succeed before
  // the actual workpiece changes. An external exit cancels installation, not
  // retention; a completed archive from a failed replacement can be reused.
  const currentRaw=()=>snapshotRaw(bench,visited,rack&&active?rack.stage(bench).revision:rackRevision);
  const resetGate=resetTransaction({
    capture(){
      if(inspection||closed||!active)throw Error('No active experiment');
      cancel(); // return grips without applying a control or seating an item
      const original=bench,raw=currentRaw();
      return {original,raw,previous,route:bench.route,routeKey,stations:[...visited]};
    },
    async archive(frozen){
      try{await archiveRun(frozen.raw,frozen.routeKey,frozen.stations);}
      catch(error){throw Error('Previous run could not be archived',{cause:error});}
    },
    commit(frozen){
      if(closed||!active||bench!==frozen.original||currentRaw()!==frozen.raw)
        throw Error('Active experiment changed during archiving');
      // Preserve the existing optimistic cross-tab check. localStorage does
      // not offer a true cross-tab compare-and-swap; do not overwrite a
      // detected newer save or publish an unsaved shared rack.
      if(previous!==frozen.previous||(localStorage.getItem(pilotKey)??null)!==frozen.previous)
        throw Error('Another tab changed this experiment');
      // Phase III–VI reset methods deliberately mutate their input. Only
      // operate on a detached live-state copy; retain runtime caches/state
      // not represented in some compact replay storage snapshots.
      const fresh=instruments.reset?.(structuredClone(bench))??createBench();
      if(frozen.route)fresh.route=frozen.route;
      const staged=rack&&active?rack.stage(fresh):null;
      const raw=snapshotRaw(fresh,[],staged?.revision??rackRevision);
      if((localStorage.getItem(pilotKey)??null)!==frozen.previous)
        throw Error('Another tab changed this experiment');
      try{localStorage.setItem(pilotKey,raw);}
      catch(error){throw Error('The replacement could not be saved',{cause:error});}
      if(staged)rackRevision=staged.commit();
      bench=fresh;previous=raw;visited.clear();failed=false;elapsed=0;
      try{for(const id of items.keys())returnToSeat(id);}
      catch(error){console.warn('New run saved; view may require re-entry',error);}
      return true;
    },
    onFailure(error){
      tell(error.message+' · current run retained. Save run JSON or retry.',8);
    }
  });
  function reset(epoch){
    if(!referenceAllowed(epoch))return Promise.resolve(false);
    if(inspection||closed||!active)return Promise.resolve(false);
    if(!resetGate.pending)tell('Archiving previous run · please wait',4);
    return resetGate.run();
  }
  const handRay=new T.Raycaster();
  function cast(key){
    key.updateWorldMatrix(true,false);
    handRay.ray.origin.setFromMatrixPosition(key.matrixWorld);
    handRay.ray.direction.set(0,0,-1).transformDirection(key.matrixWorld);return handRay;
  }
  // Resolve controls from the real station subtree. Do not dispatch a command
  // left over from a different route, a closed cover or a removed attachment.
  let showingHousing=false;
  function stationPanel(task,showHousing,epoch){
    const id=station,route=routeKey,root=stations[id];
    const current=()=>referenceAllowed(epoch)&&!resetGate.pending&&active&&station===id&&routeKey===route&&root&&!plan.pilotBlocked.has(id);
    function member(target){
      let node=target.mesh;
      while(node&&node!==root){
        if(!node.visible)return false;
        node=node.parent;
      }
      return node===root;
    }
    function read(){
      if(!current())return null;
      if(id==='08-02'&&nativeActive())return nativeWedge.panel(task,epoch);
      const controls=[],screens=[],seen=new Set();
      for(const target of targets){
        if(target.kind==='control'&&!seen.has(target.id)&&member(target)){
          const key=target.id;
          seen.add(key);
          controls.push({key,label:target.label,dial:target.mode==='dial',run(dir){
            if(!current()||!member(target)||!targets.includes(target)||holds.size||occupied('mouse'))return;
            activate('panel',target,dir===-1?-1:1);
          }});
        }else if(target.kind==='screen'&&member(target)){
          screens.push({label:target.label,canvas:target.mesh.material.map.image});
        }
      }
      return {id,task,controls,screens};
    }
    return {read,view(on){
      if(!referenceAllowed(epoch))return false;
      if(id==='08-02'&&nativeActive()){
        tell(plan.installedWedgeOnly?'This is the installed owner instrument. Its physical controls are already in the scene.':'Use the explicitly temporary supported metric station; installed owner visit is separate.');
        return false;
      }
      if(on&&(!current()||holds.size||controls.size))return false;
      if(!on&&(!showingHousing||id!==station||route!==routeKey))return false;
      if(!showHousing(id,on))return false;
      showingHousing=on;
      return true;
    }};
  }
  function update(dt,visibleNow,controllers,overlay,label,msg,mapped){
    if(referenceOpen()){
      if(visibleNow&&!overlay&&plan===mapped&&!resetGate.pending&&active&&station==='08-02'&&!plan.pilotBlocked.has('08-02')){
        nativeWedge.referenceFrameSafety();return nativeWedge.notice;
      }
      nativeWedge.externalReferenceDeactivate();
      if(referenceOpen())return nativeWedge.notice;
    }
    if(plan!==mapped)mount(mapped);
    if(nativeActive())nativeWedge.setOperational(visibleNow&&!overlay&&!resetGate.pending&&station==='08-02'&&!plan.pilotBlocked.has('08-02'));
    layer.visible=visibleNow;
    for(const m of markers)m.visible=false;
    if(resetGate.pending){
      const text='Archiving previous run · please wait';
      if(visibleNow&&card.mesh.visible)drawCard(label,text);
      return text;
    }
    if(!visibleNow){if(holds.size||controls.size||blocked.size)cancel();reframe=true;cardPlacementEpoch=cardDrawnEpoch=null;return '';}
    const {eye,xr}=view();
    let hover=null;
    for(const [id,g] of Object.entries(stations))
      g.visible=(!instruments.enabled||instruments.enabled(id))&&!plan.pilotBlocked.has(id)&&
        ((showingHousing&&station===id)||g.position.distanceToSquared(eye)<(g.visible?28:23));
    // A cable never stretches across the Palace, even on teleport.
    for(const [k,h] of holds)if(isPlug(h.id)){
      const rack=stations[instruments.tether?.(h.id)??'16-13'];
      if(!rack.visible||eye.distanceToSquared(rack.position)>5.76)release(k,null,true);
    }
    const cardWasVisible=card.mesh.visible;
    card.mesh.visible=!!xr&&!overlay;
    if(cardWasVisible!==card.mesh.visible)newCardEpoch();
    if(!xr)reframe=true;
    if(card.mesh.visible&&(reframe||eye.distanceToSquared(card.mesh.position)>2.25)){
      const yaw=reframe?landingYaw:Math.atan2(-view().direction.x,-view().direction.z);
      card.mesh.position.set(eye.x-.74*Math.sin(yaw),Math.max(1.61,eye.y+.24),eye.z-.74*Math.cos(yaw));
      card.mesh.lookAt(eye);reframe=false;newCardEpoch();
    }
    const track=(k,ray,line,index)=>{
      const target=overlay?null:pick(k,ray);
      if(!overlay){turn(k,ray);if(nativeActive()&&nativeWedge.occupied(nativeKey(k))&&!k?.userData?.nativeWedgeManaged)nativeWedge.move(nativeKey(k),ray);}
      follow(k,ray,target);
      if(!target)return;
      const m=markers[index];
      if(m){
        m.visible=true;m.position.copy(target.point);
        m.scale.setScalar(clamp(target.distance,.42,1.4));
      }
      if(line){line.visible=true;line.scale.z=target.distance;line.material.color.setHex(0xffcc82);}
      hover=target;
    };
    if(xr){
      const validNativeRay=({controller:k,aiming,source,handSpace})=>!!(k.visible&&!aiming&&source&&
        (!source.hand||handSpace?.visible&&handSpace.joints?.wrist?.visible&&handSpace.joints?.['index-finger-tip']?.visible));
      if(nativeActive())nativeWedge.cancelUntracked(new Set(controllers.filter(validNativeRay).map(item=>nativeKey(item.controller))));
      controllers.forEach((item,i)=>{
        const {controller:k,line,aiming,source}=item;
        // The native pressure loop advances only after actual tracking and
        // ownership checks. Loss of the current ray/wrist/tip cancels before
        // the next possible progressive contact, not after committing one.
        if(nativeActive()&&nativeWedge.occupied(nativeKey(k))&&!validNativeRay(item)){
          release(k,null,true);pads.delete(k);return;
        }
        if(!k.visible){if(occupied(k))release(k,null,true);pads.delete(k);return;}
        if(source?.gamepad)pads.set(k,source.gamepad);
        if(!aiming)track(k,cast(k),line,i);
      });
    }else if(mouseRay){
      // Keep the mouse reservation but clear the line of sight to the map.
      // XR users can move their own hands out of the way.
      const carried=holds.get('mouse');
      if(carried)items.get(carried.id).group.visible=!overlay;
      track('mouse',pointerRay?.()??mouseRay,null,0);
    }
    // Move demands or cancel lost owners first, then advance the exact
    // mechanism. A backed-off pressure on this frame cannot later contact.
    if(nativeActive())nativeWedge.refresh();
    const held=busy();
    const count=bench.history?.length;
    tick(bench,dt,held);
    if(count!==bench.history?.length){
      save();
      for(let i=count;i<bench.history.length;i++)sound('complete',stations[bench.history[i].id]);
    }
    if((elapsed+=dt)>2.5)save();
    for(const t of slots.values())t.ring.visible=held.length>0&&visible(t.anchor)&&held.some(id=>isPlug(id)===isJack(t.id)&&seating(id,t,false).ok);
    for(const [id,o] of items){
      const carrying=held.includes(id);
      if(!carrying){
        const seat=slots.get(home(bench,id))?.anchor;
        if(seat&&o.group.parent!==seat)returnToSeat(id);
        o.group.visible=!instruments.consumed?.(bench,id)&&!instruments.hideSeated?.(bench,id);
      }
      if(carrying||visible(o.group))o.update(stateFor(bench,id),carrying,dt);
    }
    instruments.update(bench,held,dt,xr,overlay);
    if(showingHousing)stations[station].visible=false;
    const prefix=held.map(id=>names[id]).join(' + ');
    // Reuse the existing routed card/strip for the exact native operator
    // message (including geometric optical obstruction). Do not repeat the
    // obsolete teaching-bonder hint at the metric working station.
    const nativeNotice=nativeActive()&&station==='08-02'?nativeWedge.notice:null;
    const text=msg||[prefix,hover?.label,nativeNotice||hint(bench,station,held)].filter(Boolean).join(' · ');
    if(card.mesh.visible)drawCard(label,text);
    return text;
  }
  // A catalogue request builds the same resting workbench without opening a
  // session or exposing its operating methods. Keep the real target labels.
  if(inspection){
    const {id,route}=inspection;
    const positions=Object.fromEntries(stationIds.map(key=>[key,[0,0,0,0,0,1,0]]));
    const preview={pilotBlocked:new Set(),revisedFootprints:{stations:positions}};
    visit({station:id,yaw:0},preview,{id:route});
    if(inspection.index){
      // Resolve each hit mesh to its actual parent station before registering
      // the next route. Indexing needs no display refresh or simulation tick.
      const owner=new Map(Object.entries(stations).map(([key,node])=>[node,key]));
      const index=new Map();
      for(const {mesh,kind,label,id:key} of targets){
        let node=mesh;
        while(node&&!owner.has(node))node=node.parent;
        if(!node)continue;
        const station=owner.get(node);
        if(!index.has(station))index.set(station,[]);
        index.get(station).push([kind,label,key]);
      }
      closed=true;
      return index;
    }
    update(0,true,[],false,'','',preview);
    const part=stations[id],members=new Set();
    part.traverse(node=>members.add(node));
    const entries=targets.filter(t=>members.has(t.mesh)).map(({mesh,kind,label,id})=>({mesh,kind,label,id}));
    return {part,entries,dispose(){closed=true;}};
  }
  function referenceParkedContext(){
    return nativeActive()&&active&&routeKey==='bond'&&station==='08-02'&&!resetGate.pending&&
      !plan.pilotBlocked.has('08-02')&&!holds.size&&!controls.size&&!blocked.size&&pending===null;
  }
  function observeReferenceParked(expectedToken){
      if(!referenceParkedContext())
        return Object.freeze({kind:'08-02-parked-reference-observation',valid:false,reason:'current-pilot-reference-unavailable',inputAuthority:false,operationQualified:false});
      return nativeWedge.observeReferenceParked(expectedToken);
    }
  return {visit,update,end,save,cancel,reset,pointer,press,release,occupied,
    nativeRelease(key,lost=false,epoch){return referenceAllowed(epoch)&&nativeActive()&&nativeWedge.release(nativeKey(key),lost,epoch);},
    nativeInputHeld(key){return nativeActive()&&nativeWedge.inputHeld(nativeKey(key));},
    cancelNative(key=null){return nativeActive()&&nativeWedge.cancel(nativeKey(key),{external:true});},
    observeReferenceParked,
    beginReferenceModal(expectedToken,scene,benchRoot,epoch){
      if(!referenceAllowed(epoch)||!observeReferenceParked(expectedToken).valid)return null;
      return nativeWedge.beginReferenceModal(expectedToken,{T,scene,bench:benchRoot,routeCard:card.mesh,registeredPlan:plan},epoch);
    },
    // Dormant source-specific virtual-reader semantics fixture only.
    beginVirtualReferenceModal(expectedToken,scene,benchRoot,epoch){
      if(!referenceAllowed(epoch)||!observeReferenceParked(expectedToken).valid)return null;
      return nativeWedge.beginVirtualReferenceModal(expectedToken,{T,scene,bench:benchRoot,routeCard:card.mesh,registeredPlan:plan},epoch);
    },
    cancelVirtualReferenceDesktopPair(){nativeWedge?.cancelVirtualReferenceDesktopPair();},
    virtualReferenceDesktopEdge(expectedToken,scene,benchRoot,canvas,camera,event,phase,panel,epoch,lightingOwner){
      if(!referenceAllowed(epoch)||!observeReferenceParked(expectedToken).valid){nativeWedge?.cancelVirtualReferenceDesktopPair();return null;}
      return nativeWedge.virtualReferenceDesktopEdge(expectedToken,{T,scene,bench:benchRoot,routeCard:card.mesh,registeredPlan:plan,knownRoots:nativeOccluders(),lightingOwner,canvas,camera,event,phase,panel},epoch);
    },
    cancelVirtualReferenceXRPair(scope){nativeWedge?.cancelVirtualReferenceXRPair(scope);},
    armVirtualReferenceXRNameplateDraw(expectedToken,scene,benchRoot,canvas,camera,scope,renderer,frame,frameId,epoch){
      if(!referenceAllowed(epoch)||!observeReferenceParked(expectedToken).valid)return null;
      return nativeWedge.armVirtualReferenceXRNameplateDraw(expectedToken,{T,scene,canvas,camera,scope,renderer,frame,frameId},epoch);
    },
    virtualReferenceXREdge(expectedToken,scene,benchRoot,canvas,camera,scope,sample,panel,epoch,lightingOwner){
      if(!referenceAllowed(epoch)||!observeReferenceParked(expectedToken).valid){nativeWedge?.cancelVirtualReferenceXRPair(scope);return null;}
      return nativeWedge.virtualReferenceXREdge(expectedToken,{T,scene,bench:benchRoot,routeCard:card.mesh,registeredPlan:plan,knownRoots:nativeOccluders(),lightingOwner,canvas,camera,scope,sample,panel},epoch);
    },
    virtualReferenceXRFreshPower(expectedToken,scene,canvas,scope,sample,epoch){
      if(!referenceAllowed(epoch)||!observeReferenceParked(expectedToken).valid)return false;
      const controller=referenceXRController(sample,{scope,scene,canvas,owner:expectedToken});
      if(!controller)return false;
      const ray=new T.Raycaster(new T.Vector3().fromArray(sample.origin),new T.Vector3().fromArray(sample.direction),.035,2.3);ray.layers.mask=sample.layerMask;
      const hit=pick(controller,ray,false,epoch);
      if(hit?.kind!=='native-control'||hit.action?.type!=='power'){nativeWedge.cancelVirtualReferenceXRPair(scope);return false;}
      return nativeWedge.virtualReferenceXRFreshPower(expectedToken,{scope,sample,scene,canvas,occluders:nativeOccluders()},epoch);
    },
    observeVirtualReferenceModal:(expectedToken,modalToken)=>nativeActive()?nativeWedge.observeVirtualReferenceModal(expectedToken,modalToken):null,
    endVirtualReferenceModal:(expectedToken,modalToken)=>nativeActive()?nativeWedge.endVirtualReferenceModal(expectedToken,modalToken):null,
    beginReferencePresentationFixture(scene,benchRoot,presenter){
      if(!referenceAllowed(undefined)||!referenceParkedContext())return null;
      return nativeWedge.beginReferencePresentationFixture({T,scene,bench:benchRoot,routeCard:card.mesh,registeredPlan:plan},presenter);
    },
    observeReferenceModal:(expectedToken,modalToken)=>nativeActive()?nativeWedge.observeReferenceModal(expectedToken,modalToken):null,
    endReferenceModal:(expectedToken,modalToken)=>nativeActive()?nativeWedge.endReferenceModal(expectedToken,modalToken):null,
    referenceFrameSafety:()=>nativeActive()&&nativeWedge.referenceFrameSafety(),
    referenceInputAllowed:referenceAllowed,
    get referenceOpen(){return referenceOpen();},
    nativeXREligible(){return referenceAllowed()&&nativeActive()&&active&&station==='08-02'&&!resetGate.pending&&!plan.pilotBlocked.has('08-02')&&nativeWedge.xrClaim(true)!==null;},
    nativeXRClaim(){return referenceAllowed()&&nativeActive()?nativeWedge.xrClaim():null;},
    // Explicit desktop evidence-only fresh physical rocker admission.
    virtualReferenceFreshPower(expectedOwner,ray,epoch){
      if(!referenceAllowed(epoch)||!nativeActive()||nativeWedge.xrClaim(true,epoch)!==expectedOwner)return false;
      const h=pick('mouse',ray,false,epoch);
      return h?.kind==='native-control'&&h.action?.type==='power'&&nativeWedge.xrClaim(true,epoch)===expectedOwner;
    },
    nativeXRPlacementClaim,
    nativeXRTarget(controller,ray){
      if(!referenceAllowed())return null;
      const hit=nativeActive()&&pick(controller,ray);
      if(placementHit(hit))return placementAction();
      // A card-only claim may never turn a native machine control into an
      // admitted target. The real metric rig must still own this claim.
      return hit?.kind==='native-control'&&nativeWedge.xrClaim(true)!==null?hit.action:null;
    },
    nativeXRPress(owner,controller,ray,admitted,allowPlacement){
      if(!referenceAllowed())return false;
      const hit=nativeActive()&&pick(controller,ray);
      if(admitted?.target?.type==='wedgePlacement'){
        // This second pick must resolve the same *originally admitted*
        // card epoch and mode, not merely whichever card is present now.
        // An old card input may never become a native machine action.
        const original=admitted.target,claim=()=>nativeWedge.xrClaim()??nativeXRPlacementClaim();
        if(!Object.isFrozen(admitted)||!Object.isFrozen(original)||!placementHit(hit)||
          nativeXRPlacementClaim()!==original.surface||placementAction().control!==original.control||claim()!==admitted.claim)return false;
        const frame=card.mesh.matrixWorld.clone();
        // Recheck the original raw session/source/frame and real route and
        // graphics after hit resolution. Direct calls without that permit
        // never dispatch placement, even with a valid controller token.
        if(typeof allowPlacement!=='function'||!allowPlacement(admitted))return false;
        card.mesh.updateWorldMatrix(true,false);
        if(nativeXRPlacementClaim()!==original.surface||placementAction().control!==original.control||
          claim()!==admitted.claim||!frame.equals(card.mesh.matrixWorld)||
          typeof owner!=='symbol'||!controller?.visible||!controller.userData?.nativeWedgeManaged||controller.userData.nativeWedgeOwner!==owner)return false;
        command('wedgePlacement');return true;
      }
      if(placementHit(hit))return false; // no implicit card admission
      return hit?.kind==='native-control'&&nativeWedge.xrClaim(true)!==null&&nativeWedge.press(owner,ray,nativeOccluders());
    },
    nativeXRMove(owner,ray){return referenceAllowed()&&nativeActive()&&nativeWedge.move(owner,ray);},
    nativeXRRelease(owner,lost=false){return referenceAllowed()&&nativeActive()&&nativeWedge.release(owner,lost);},
    nativeXRCancel(owner=null){return referenceAllowed()&&nativeActive()&&nativeWedge.cancel(owner);},
    nativeXROccupied(owner){return nativeActive()&&nativeWedge.occupied(owner);},
    nativeXRPrompt(){return !!(referenceAllowed()&&nativeActive()&&nativeWedge.report()?.program?.screen?.dialog);},
    invalidateNativeWedgePlacement(){return nativeActive()&&nativeWedge.invalidateInstalledPlacement();},
    nativeWedgeReport(){return nativeActive()?nativeWedge.report():null;},
    nativeWedgeExportFile(kind='custody',epoch){return referenceAllowed(epoch)&&nativeActive()?nativeWedge.exportFile(kind,epoch):null;},
    nativeWedgeMode(mode,epoch){return referenceAllowed(epoch)&&nativeActive()?nativeWedge.switchMode(mode,epoch):{ok:false,message:'Metric route not active.'};},
    nativeWedgeAudit(camera){return referenceOpen()?null:nativeActive()?nativeWedge.projected(camera,nativeOccluders(),ray=>pick('mouse',ray)):null;},
    cancelReset:()=>resetGate.invalidate(),recoverySnapshot:()=>currentRaw(),
    stationPanel,inventory:()=>model.inventory?.(bench,busy()),
    experiment:()=>bench,
    scopeAction({scope,op,dir}){
      if(!referenceAllowed()||resetGate.pending||!active||routeKey!=='micro'||!stations[scope]?.visible)return;
      const id='micro:'+scope+':'+op;
      const result=operate(bench,id,dir,busy());
      if(result.ok)sound('detent',stations[scope]);
      feedback('screen',result);
    },
    get active(){return active;},get resetting(){return resetGate.pending;},get holding(){return !!(holds.size||controls.size||nativeActive()&&nativeWedge.holding);},
    get carrying(){return holds.size>0;},
    rotate(angle,epoch){if(!referenceAllowed(epoch)||resetGate.pending)return true;const h=holds.get('mouse');if(h)h.yaw+=angle;return !!h;},
    dispose(){closed=true;resetGate.invalidate();end();}};
}
