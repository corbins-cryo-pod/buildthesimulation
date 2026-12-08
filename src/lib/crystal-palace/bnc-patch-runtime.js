import { Matrix4, Vector3 } from 'three';
import { BNC_PORT_CATALOG } from './bnc-port-catalog.js';
import { createBncPatchState } from './bnc-patch-state.js';
import { createBncPatchVisuals } from './bnc-patch-visuals.js';

const PORTS = Object.freeze(Object.values(BNC_PORT_CATALOG).flat().filter(p=>p.stationPosition));
const STORAGE = 'crystal-palace:virtual-bnc:v1';
const key = p=>p.deviceId+'/'+p.portId;
const ref = p=>({deviceId:p.deviceId,portId:p.portId});
const terminus = (cable,i)=>cable+'@'+i;
const moveNormal = new Vector3(0,.04,1).normalize();

export function createBncPatchRuntime({parent,targets,announce,persist,detailed=true,onChange=()=>{},occluded=()=>false}) {
  const state = createBncPatchState(PORTS,{maxCables:64});
  const visual = createBncPatchVisuals({parent});
  const physical = new Map(), shownPorts = new Set(), shownEnds = new Set(), shownLeads = new Set();
  const pose = new Matrix4(), basis = new Matrix4(), floating = new Vector3(), facing = new Vector3();
  const cards = new Map(PORTS.map(p=>[key(p),p]));
  let enabled=false, roomVisible=true, held=null, last=-Infinity, lastCables=state.snapshot().cables;
  try { const stored=persist?.getItem(STORAGE);if(stored)state.importJSON(stored); } catch {}

  function commit() {
    last=-Infinity;
    lastCables=state.snapshot().cables;
    if (held && !lastCables.some(c=>c.id===held.id && !c.ends[held.index].port))held=null;
    try { persist?.setItem(STORAGE,state.exportJSON()); } catch {}
    onChange();
  }
  commit();

  function resolve(p) {
    if(p.detailOnly&&!detailed)return null;
    const station=targets.portFrame(p.deviceId,!!p.detailOnly);
    if (!station || !Array.isArray(station.userData.equipmentBasis)) return null;
    if (p.requiredReconstruction && station.userData.bncReconstruction!==p.requiredReconstruction) return null;
    station.updateWorldMatrix(true,false);
    basis.fromArray(station.userData.equipmentBasis);
    pose.multiplyMatrices(station.matrixWorld,basis);
    return {position:new Vector3().fromArray(p.stationPosition).applyMatrix4(pose),
      normal:new Vector3().fromArray(p.normal).transformDirection(pose),label:p.label};
  }
  function freePose(end,connected,peer) {
    if (end.position) return {position:new Vector3().fromArray(end.position),normal:moveNormal};
    if (!connected) return null;
    const position=connected.position.clone().addScaledVector(connected.normal,.27);
    position.x+=(peer===0 ? -.09 : .09);position.y=Math.max(.055,position.y-.19);
    return {position,normal:connected.normal};
  }
  function keepOnly(existing,wanted,remove) {
    for (const id of existing) if(!wanted.has(id))remove(id);
    existing.clear();for (const id of wanted)existing.add(id);
  }
  function update(time,eye,handRay) {
    visual.group.visible=roomVisible;
    if (!roomVisible || ((!enabled && !lastCables.length) && !shownPorts.size && !shownLeads.size))return;
    if (held && handRay) {
      floating.copy(handRay.ray.direction).multiplyScalar(.37).add(handRay.ray.origin);
      facing.copy(handRay.ray.direction).negate();
    }
    if (time-last<(held ? 16 : 63) && !handRay) return;
    last=time;
    const activePorts=new Set(lastCables.flatMap(c=>c.ends.filter(e=>e.port).map(e=>key(e.port))));
    physical.clear();
    const near=[];
    for (const p of PORTS) {
      const id=key(p);
      if (!enabled&&!activePorts.has(id))continue;
      const resolved=resolve(p);if(!resolved)continue;
      physical.set(id,resolved);
      const distance=eye?resolved.position.distanceTo(eye):0;
      if(distance<4.25 || activePorts.has(id))near.push({id,resolved});
    }
    const portsWanted=new Set();
    if(enabled)for(const {id,resolved} of near){
      visual.setPort(id,{...resolved,showLabel:false,status:activePorts.has(id)?'occupied':'idle'});
      portsWanted.add(id);
    }
    keepOnly(shownPorts,portsWanted,visual.removePort);

    const endsWanted=new Set(),leadsWanted=new Set();
    for (const cable of lastCables) {
      const fixed=cable.ends.map(e=>e.port ? physical.get(key(e.port))??null : null);
      const ends=cable.ends.map((e,i)=>e.port?fixed[i]:
        held?.id===cable.id&&held.index===i?{position:floating,normal:facing.lengthSq()>.9?facing:moveNormal}:freePose(e,fixed[1-i],i));
      if(!ends[0]||!ends[1] || (eye&&ends.every(e=>e.position.distanceTo(eye)>15)))continue;
      const desc=state.describeCable(cable.id);
      for(let i=0;i<2;i++) {
        const id=terminus(cable.id,i);
        visual.setEnd(id,{...ends[i],label:cable.ends[i].port?'Unplug BNC':'Free BNC plug'});
        if(held?.id===cable.id&&held.index===i)visual.setEndStatus(id,'selected');
        else visual.setEndStatus(id,cable.ends[i].port?'connected':'free');
        endsWanted.add(id);
      }
      const sameEndArea=ends[0].position.distanceTo(ends[1].position)<1.15 && ends.every(e=>e.position.y>.94);
      const status=desc.signal.status==='active'?'connected':['conflict','incompatible'].includes(desc.signal.status)?'error':'idle';
      visual.setLead(cable.id,{a:terminus(cable.id,0),b:terminus(cable.id,1),tableY:sameEndArea ? .91 : .04,status});
      leadsWanted.add(cable.id);
    }
    keepOnly(shownEnds,endsWanted,visual.removeEnd);
    keepOnly(shownLeads,leadsWanted,visual.removeLead);
  }

  function aim(ray,eye,time) {
    if(!enabled||!held)return;
    update(time,eye,ray);
  }
  function hover(ray) {
    if(!enabled || !roomVisible)return null;
    const hit=visual.hitTest(ray,{ports:true,ends:!held});
    if(!hit || occluded(ray.ray.origin,ray.ray.direction,hit.distance))return null;
    const action=hit.kind==='end'?'Pick up plug':held?'Connect plug':'Start cable';
    return {...hit,caption:hit.label+'\n'+action+' · Click or trigger'};
  }
  function pick(ray,{allowDrop=false,eye,time=performance.now()}={}) {
    if(!enabled||!roomVisible)return false;
    update(time,eye,held?ray:undefined);
    // Active free ends look for the actual jack, not the held plug's own mesh.
    const hit=hover(ray);
    if(!hit){
      if(!held||!allowDrop)return false;
      state.setFreeEnd(held.id,held.index,floating.toArray());held=null;commit();
      announce('Free BNC end set down. Select it to reconnect.');return true;
    }
    if(hit.kind==='port'){
      const descriptor=cards.get(hit.id);if(!descriptor)return false;
      const p=ref(descriptor);
      const result=held ? state.attachEnd(held.id,held.index,p) :
        state.startCable(p,hit.point.clone().addScaledVector(ray.ray.direction,-.25).toArray());
      if(result.ok){
        if(held){held=null;announce('BNC seated at '+descriptor.label+'. Physical patch and signal state are separate.');}
        else {
          held={id:result.id,index:1};floating.copy(hit.point);facing.copy(ray.ray.direction).negate();
          announce('BNC seated at '+descriptor.label+'. Aim the free plug at another BNC jack.');
        }
        commit();
      } else announce(result.message);
      return true;
    }
    if(hit.kind==='end'){
      const [id,i]=hit.id.split('@'),index=Number(i);
      const outcome=state.detachEnd(id,index,hit.point.toArray());
      if(outcome.ok){held={id,index};floating.copy(hit.point);facing.copy(ray.ray.direction).negate();commit();announce('BNC plug in hand. Aim at an open BNC jack.');}
      else announce(outcome.message);
      return true;
    }
    return false;
  }
  function setEnabled(value) {
    enabled=!!value;
    if(!enabled&&held){
      state.setFreeEnd(held.id,held.index,floating.toArray());held=null;commit();
    }
    last=-Infinity;
  }
  return {state,ports:PORTS.filter(p=>detailed||!p.detailOnly),update,aim,pick,hover,commit,setEnabled,isHolding:()=>!!held,
    isPortRendered:p=>!!resolve(p),
    setRoomVisible(value){roomVisible=!!value;visual.group.visible=roomVisible;},
    dispose(){visual.dispose();physical.clear();}};
}
