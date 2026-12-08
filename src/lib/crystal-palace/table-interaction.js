import { Box3, MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

const isTable = id => typeof id === 'string' && id.startsWith('prop-table-');
const touchTolerance = .001;

function applyJoint(joint, value) {
  joint.value = MathUtils.clamp(value,joint.min,joint.max);
  const object = joint.object;
  if (joint.type === 'slide') {
    object.position.copy(joint.homePosition).addScaledVector(joint.parentAxis,joint.value);
  } else {
    object.quaternion.copy(joint.homeRotation).multiply(new Quaternion().setFromAxisAngle(joint.localAxis,joint.value));
  }
  object.updateWorldMatrix(true,true);
}

function refreshBounds(station) {
  station.bounds.makeEmpty();
  const meshBox = new Box3();
  for (const joint of station.joints) {
    for (const mesh of joint.meshes) {
      mesh.updateWorldMatrix(true,false);
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      station.bounds.union(meshBox.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld));
    }
  }
}

export function createTableInteraction({equipment,tableOccluded,onCommit,onPartTransform}) {
  const joints = new Map(), stations = new Map(), staticMeshes = [];
  const active = new Map();
  const probe = new Vector3(), hits = [];
  let saved = {};

  function attachTables(model) {
    for (const action of [...active.values()]) action.cancel();
    joints.clear();
    stations.clear();
    staticMeshes.length = 0;
    const byNode = new Map();
    for (const control of model.controls) {
      const object = control.object, key = control.stationId+'/'+control.partId;
      const localAxis = new Vector3().fromArray(control.axis).normalize();
      const joint = {...control,key,localAxis,parentAxis:localAxis.clone().applyQuaternion(object.quaternion),
        homePosition:object.position.clone(),homeRotation:object.quaternion.clone(),value:0,meshes:[]};
      joints.set(key,joint);
      byNode.set(object,joint);
      if (!stations.has(control.stationId)) stations.set(control.stationId,{bounds:new Box3(),joints:[]});
      stations.get(control.stationId).joints.push(joint);
    }
    for (const joint of joints.values()) {
      // An articulated lamp has nested joints. Each mesh belongs to its nearest pivot.
      function collect(node) {
        if (node !== joint.object && byNode.has(node)) return;
        if (node.isMesh) joint.meshes.push(node);
        node.children.forEach(collect);
      }
      collect(joint.object);
    }
    for (const object of model.occluders) {
      object.updateWorldMatrix(true,false);
      staticMeshes.push({object,bounds:new Box3().setFromObject(object)});
    }
    applySaved();
  }

  function applySaved() {
    for (const joint of joints.values()) {
      const v=saved[joint.stationId]?.parts?.[joint.partId];
      applyJoint(joint,Number.isFinite(v) ? v : 0);
    }
    for (const station of stations.values()) refreshBounds(station);
    if (joints.size) onPartTransform?.();
  }

  function remember(joint) {
    const parts={...saved[joint.stationId]?.parts};
    if ((parts[joint.partId] ?? 0) === joint.value) return;
    if (joint.value === 0) delete parts[joint.partId];
    else parts[joint.partId]=joint.value;
    if (Object.keys(parts).length) saved[joint.stationId]={parts};
    else delete saved[joint.stationId];
    onCommit?.();
  }

  function reachable(box,raycaster,limit) {
    if (box.isEmpty()) return false;
    if (box.containsPoint(raycaster.ray.origin)) return true;
    return raycaster.ray.intersectBox(box,probe) !== null && probe.distanceToSquared(raycaster.ray.origin) <= limit*limit;
  }
  function intersect(mesh,raycaster) {
    hits.length=0;
    if (mesh.visible && mesh.layers.test(raycaster.layers)) mesh.raycast(raycaster,hits);
    return hits;
  }
  function pick(raycaster,options={}) {
    const equipmentHit=equipment.pick(raycaster,options);
    let best=equipmentHit;
    if(options.instrumentHit&&(!best||options.instrumentHit.distance<best.distance))best=options.instrumentHit;
    for (const station of stations.values()) {
      if (!reachable(station.bounds,raycaster,best?.distance ?? raycaster.far)) continue;
      for (const joint of station.joints) for (const mesh of joint.meshes) {
        for (const hit of intersect(mesh,raycaster)) {
          if (best && hit.distance >= best.distance) continue;
          best={id:joint.key,stationId:joint.stationId,partId:joint.partId,label:joint.label,
            jointType:joint.type,point:hit.point,distance:hit.distance,bounds:station.bounds,wholeStation:false};
        }
      }
    }
    if (!best) return null;
    if (best !== equipmentHit) {
      if (tableOccluded?.(raycaster.ray.origin,raycaster.ray.direction,best.distance,best.stationId)) return null;
      if (!equipmentHit && !options.wholeStation && !options.stationOffer) {
        // In operate mode stationary cabinet bodies are intentionally absent from equipment.pick.
        // Ask for the actual visible body only when it could hide a table control.
        const cabinet=equipment.pick(raycaster,{wholeStation:true,preview:false});
        if (cabinet && cabinet.distance < best.distance-touchTolerance) return null;
      }
    }
    for (const {object,bounds} of staticMeshes) {
      if (!reachable(bounds,raycaster,best.distance)) continue;
      if (intersect(object,raycaster).some(hit=>hit.distance < best.distance-touchTolerance)) return null;
    }
    return best;
  }

  // A workstation can sit beneath a bench or in a real cutout. Its navigation
  // footprint is solid for walking; a sightline uses the actual furniture.
  function blocksInstrument(ray,id) {
    if(tableOccluded?.(ray.ray.origin,ray.ray.direction,ray.far))return true;
    if(equipment.pick(ray,{wholeStation:true,ignoreStation:id}))return true;
    for(const {object,bounds} of staticMeshes)
      if(reachable(bounds,ray,ray.far)&&intersect(object,ray).length)return true;
    for(const station of stations.values())if(reachable(station.bounds,ray,ray.far))
      for(const joint of station.joints)for(const mesh of joint.meshes)
        if(intersect(mesh,ray).length)return true;
    return false;
  }

  function begin(hit) {
    if (!isTable(hit?.stationId)) return equipment.begin(hit);
    const joint=joints.get(hit.id);
    if (!joint || active.has(joint.stationId)) return null;
    const {object,stationId}=joint, station=stations.get(stationId);
    object.updateWorldMatrix(true,false);
    const pivot=object.getWorldPosition(new Vector3()), orientation=object.getWorldQuaternion(new Quaternion());
    // Both supported input paths supply a world-space contact point. A wrist twist
    // also works when the visitor picks the hinge axis and has no usable lever arm.
    const axis=joint.localAxis.clone().applyQuaternion(orientation).normalize();
    const first=hit.point.clone(), radial=first.clone().sub(pivot).projectOnPlane(axis);
    const localContact=object.worldToLocal(first.clone());
    const start=joint.value, point=new Vector3(), lever=new Vector3(), cross=new Vector3();
    const rotation=new Quaternion(), inverseOrientation=orientation.clone().invert(), rotationMatrix=new Matrix4();
    let turn=0, previous=0, ended=false;

    function update(matrix,contact) {
      if (ended || !matrix.elements.every(Number.isFinite)) return;
      if (contact) point.copy(contact);
      else point.copy(localContact).applyMatrix4(matrix);
      if (!point.toArray().every(Number.isFinite)) return;
      let value;
      if (joint.type==='slide') value=start+point.sub(first).dot(axis);
      else {
        lever.copy(point).sub(pivot).projectOnPlane(axis);
        let angle;
        if (radial.lengthSq()>.0001 && lever.lengthSq()>.0001) {
          angle=Math.atan2(cross.crossVectors(radial,lever).dot(axis),radial.dot(lever));
        } else {
          rotation.setFromRotationMatrix(rotationMatrix.extractRotation(matrix)).multiply(inverseOrientation);
          angle=2*Math.atan2(rotation.x*axis.x+rotation.y*axis.y+rotation.z*axis.z,rotation.w);
        }
        turn+=Math.atan2(Math.sin(angle-previous),Math.cos(angle-previous));
        previous=angle;value=start+turn;
      }
      if (joint.value === MathUtils.clamp(value,joint.min,joint.max)) return;
      applyJoint(joint,value);refreshBounds(station);onPartTransform?.();
    }
    function finish(cancelled) {
      if (ended) return false;
      ended=true;active.delete(stationId);
      if (cancelled) {
        applyJoint(joint,start);refreshBounds(station);onPartTransform?.();
      } else remember(joint);
      return !cancelled;
    }
    function toggle() {
      if (ended) return;
      applyJoint(joint,start < (joint.min+joint.max)/2 ? joint.max : joint.min);
      refreshBounds(station);onPartTransform?.();
    }
    const action={object,update,toggle,release:()=>finish(false),cancel:()=>finish(true)};
    active.set(stationId,action);
    return action;
  }

  function reset(id) {
    if (!isTable(id)) return equipment.reset(id);
    const joint=joints.get(id);
    if (!joint || active.has(joint.stationId)) return false;
    applyJoint(joint,0);refreshBounds(stations.get(joint.stationId));remember(joint);onPartTransform?.();
    return true;
  }
  function restore(objects) {
    for (const action of [...active.values()]) action.cancel();
    const equipmentState={};saved={};
    for (const [id,entry] of Object.entries(objects ?? {})) {
      if (isTable(id)) saved[id]=structuredClone(entry);
      else equipmentState[id]=entry;
    }
    equipment.restore(equipmentState);applySaved();
  }
  function dispose() {
    for (const action of [...active.values()]) action.cancel();
    stations.clear();joints.clear();staticMeshes.length=0;
    equipment.dispose();
  }
  return {...equipment,attachTables,pick,blocksInstrument,begin,reset,restore,dispose,
    snapshot:()=>({...equipment.snapshot(),...structuredClone(saved)})};
}
