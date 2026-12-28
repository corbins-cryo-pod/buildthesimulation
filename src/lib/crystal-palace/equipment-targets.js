import { Box3, MathUtils, Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import {stationIds,instrumentDefinition} from './instrument-definitions.js';
const jointDefinitions=Object.fromEntries(stationIds.map(id=>[id,instrumentDefinition(id).joints]));
import { getEquipmentMass } from './equipment-masses.js';

const IDENTITY = new Matrix4();
// Private registration observations are nonauthority and never call a
// station transform, pick, update, physics, or state writer.
const targetOwners=new WeakMap(),targetOverviewStatusOwners=new WeakMap();
export function observeOriginalOverviewStatus(owner,root,stationNode,mesh){
 try{return targetOverviewStatusOwners.get(owner)?.(root,stationNode,mesh)??null;}catch{return null;}
}
export function observeOriginalOverviewBinding(owner,root,stationNode,mesh,id){
  try{return targetOwners.get(owner)?.(root,stationNode,mesh,id)??null;}catch{return null;}
}

function aroundPivot(pivot, rotation) {
  const offset = new Vector3().copy(pivot).applyMatrix4(rotation).negate().add(pivot);
  return rotation.setPosition(offset);
}

// The GLBs store meters in the original room frame. Each tier can have different
// quantization transforms below its named nodes. Preserve the authored matrices
// when applying a shared world-space displacement to any version of a node.
function captureNode(node) {
  const parentInverse = node.parent ? node.parent.matrixWorld.clone().invert() : new Matrix4();
  return { node, parentInverse, originalWorld: node.matrixWorld.clone() };
}

function applyDisplacement(binding, displacement) {
  const { node, parentInverse, originalWorld } = binding;
  node.matrixAutoUpdate = false;
  node.matrix.multiplyMatrices(parentInverse, displacement).multiply(originalWorld);
  node.matrixWorldNeedsUpdate = true;
}

function visible(node) {
  for (let current = node; current; current = current.parent) {
    if (!current.visible) return false;
  }
  return true;
}

function createStation(node) {
  const data = node.userData;
  const native = data.equipmentBounds;
  if (!Array.isArray(native) || native.length !== 6 || !native.every(Number.isFinite)) return null;
  const home = new Box3(new Vector3().fromArray(native), new Vector3().fromArray(native, 3));
  return {
    loose: data.looseProp === true, id: data.equipmentId, label: data.equipmentLabel || data.equipmentId, native,
    mass: getEquipmentMass(data.equipmentId), physical: false, heldPivot: null,
    home, center: home.getCenter(new Vector3()), bounds: home.clone(), delta: new Matrix4(), overview: null,
    parts: new Map(), representations: new Set(), holds: new Set(),
  };
}

function createPart(def) {
  const pivot = new Vector3().fromArray(def.pivot), axis = new Vector3().fromArray(def.axis).normalize();
  return { def, pivot, axis, value: 0, delta: new Matrix4(), home: new Box3(), bounds: new Box3() };
}

function updateBounds(station) {
  station.bounds.copy(station.home).applyMatrix4(station.delta);
  for (const part of station.parts.values()) {
    part.bounds.copy(part.home).applyMatrix4(part.delta).applyMatrix4(station.delta);
    station.bounds.union(part.bounds);
  }
}

function applyStation(station) {
  for (const rep of station.representations) applyDisplacement(rep.binding, station.delta);
  updateBounds(station);
}

function applyPart(station, id, value) {
  const p = station.parts.get(id);
  p.value = MathUtils.clamp(value, p.def.min, p.def.max);
  if (p.def.type === 'slide') p.delta.makeTranslation(p.axis.clone().multiplyScalar(p.value));
  else aroundPivot(p.pivot, p.delta.makeRotationAxis(p.axis, p.value));
  for (const rep of station.representations) {
    for (const binding of rep.parts.get(id) ?? []) applyDisplacement(binding, p.delta);
  }
  updateBounds(station);
}

function setPivot(object, matrix) {
  object.matrix.copy(matrix);
  matrix.decompose(object.position, object.quaternion, object.scale);
  object.updateMatrixWorld(true);
}

function partValue(part, startValue, first, current, orientationDelta) {
  if (part.def.type === 'slide') return startValue + current.clone().sub(first).dot(part.axis);
  const a = first.clone().sub(part.pivot).projectOnPlane(part.axis);
  const b = current.clone().sub(part.pivot).projectOnPlane(part.axis);
  if (a.lengthSq() > .0004 && b.lengthSq() > .0004) {
    return startValue + Math.atan2(new Vector3().crossVectors(a, b).dot(part.axis), a.dot(b));
  }
  // A grip on the hinge pin has no usable lever arm. Use the twist of the
  // controller around the authored axis when the visitor turns their wrist.
  const v = new Vector3(orientationDelta.x, orientationDelta.y, orientationDelta.z);
  const twist = 2 * Math.atan2(v.dot(part.axis), orientationDelta.w);
  return startValue + Math.atan2(Math.sin(twist), Math.cos(twist));
}

export function createEquipmentTargets({ definitions = jointDefinitions, onStationTransform, onPartTransform,
  constrainRelease, occluded, onCommit, sourceNominalQA=false } = {}) {
  const covered=new Set(), layerMasks=new WeakMap();
  const stations = new Map(), registrations = new Map(), sessions = new Set();
  const intersection = new Vector3();
  const homeMatrix = new Matrix4();
  const physicalPose = new Matrix4();
  let physics = null;
  const changed = (station, phase) => onStationTransform?.(station.id, station.native, station.delta, phase);
  function movePart(station, id, value) {
    const part = station.parts.get(id);
    if (part.value === MathUtils.clamp(value, part.def.min, part.def.max)) return;
    applyPart(station, id, value);
    onPartTransform?.();
  }

  // Keep committed changes independent of which overview/detail cells are loaded.
  // A grip in progress never leaks into an otherwise unrelated snapshot.
  let saved = {}, defaultPoses = {};
  const homePose = station => defaultPoses[station.id] ?? [0,0,0,0];
  function homeDelta(station){const [x,y,z,a]=homePose(station);return new Matrix4().makeRotationY(a).setPosition(x,y,z);}
  function setDefaultPoses(poses){defaultPoses=structuredClone(poses??{});for(const station of stations.values())restoreStation(station);}
  function restoreStation(station) {
    const entry = saved[station.id];
    const [x,y,z,yaw] = entry?.pose ?? homePose(station);
    station.delta.makeRotationY(yaw).setPosition(x,y,z);
    if (station.physical) physics.setPose(station.id,station.delta);
    applyStation(station);
    for (const key of station.parts.keys()) movePart(station,key,entry?.parts?.[key] ?? 0);
    changed(station, 'restore');
  }
  function remember(station, partId, resetAll = false) {
    const before = saved[station.id] ?? {};
    const next = structuredClone(before);
    if (resetAll) {
      delete next.pose; delete next.parts;
    } else if (partId) {
      const parts = next.parts ?? {};
      const value = station.parts.get(partId).value;
      if (value) parts[partId] = value;
      else delete parts[partId];
      if (Object.keys(parts).length) next.parts = parts;
      else delete next.parts;
    } else {
      const m = station.delta.elements;
      if (station.delta.equals(homeDelta(station))) delete next.pose;
      else next.pose = [m[12],m[13],m[14],Math.atan2(m[8],m[0])];
    }
    if (JSON.stringify(before) === JSON.stringify(next)) return false;
    if (Object.keys(next).length) saved[station.id] = next;
    else delete saved[station.id];
    return true;
  }
  function restore(data) {
    for (const session of [...sessions]) session.cancel();
    saved = structuredClone(data ?? {});
    for (const station of stations.values()) restoreStation(station);
  }

  function registerBody(station) {
    if (!physics || !station.mass) return;
    physics.register(station.id, station.native, station.mass.kg, station.mass.anchored);
    station.physical = true;
    if (!station.delta.equals(IDENTITY)) physics.setPose(station.id, station.delta);
  }

  function setPhysics(engine) {
    if (engine === physics) return;
    for (const session of [...sessions]) session.cancel();
    physics = engine;
    for (const station of stations.values()) {
      station.physical = false;
      registerBody(station);
    }
  }

  // Both visible LODs, navigation and the hand marker follow the solved pose.
  // Only a resting, released object becomes a persistent placement.
  function applyPhysicsPose(id, delta, settled) {
    const station = stations.get(id);
    if (!station?.physical) return;
    station.delta.copy(delta);
    applyStation(station);
    if (station.heldPivot) {
      physicalPose.multiplyMatrices(delta, homeMatrix.makeTranslation(station.center));
      setPivot(station.heldPivot, physicalPose);
    }
    changed(station, settled ? 'release' : 'physics');
    if (settled && !station.holds.has(null) && remember(station,null)) onCommit?.();
  }

  function coverRep(rep,cover) {
    for(const {mesh} of rep.meshes) {
      if(cover&&!layerMasks.has(mesh)){layerMasks.set(mesh,mesh.layers.mask);mesh.layers.mask=0;}
      if(!cover&&layerMasks.has(mesh)){mesh.layers.mask=layerMasks.get(mesh);layerMasks.delete(mesh);}
    }
  }
  function coverInstrument(id,cover) {
    if(cover)covered.add(id);else covered.delete(id);
    for(const rep of stations.get(id)?.representations??[])coverRep(rep,cover);
  }

  function register(group) {
    if (!group || registrations.has(group)) return;
    group.updateWorldMatrix(true, true);
    const registered = [];
    group.traverse(node => {
      const id = node.userData.equipmentId;
      if (!id) return;
      const station = stations.get(id) ?? createStation(node);
      if (!station) return;
      if (!stations.has(id)) {
        stations.set(id, station);
        if (saved[id] || defaultPoses[id]) restoreStation(station);
        registerBody(station);
      }
      const rep = { binding: captureNode(node), meshes: [], parts: new Map() };
      for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.userData.equipmentCell) { station.overview = rep; break; }
        if (parent === group) break;
      }
      function visit(child, partId) {
        const key = child.userData.equipmentPart;
        const def = key && definitions[id]?.[key];
        if (def) {
          partId = key;
          if (!station.parts.has(key)) {
            station.parts.set(key, createPart(def));
            applyPart(station,key,saved[id]?.parts?.[key] ?? 0);
          }
          if (!rep.parts.has(key)) rep.parts.set(key, []);
          rep.parts.get(key).push(captureNode(child));
        }
        if (child.isMesh) {
          if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
          if (partId) {
            station.parts.get(partId).home.union(child.geometry.boundingBox.clone().applyMatrix4(child.matrixWorld));
          }
          rep.meshes.push({ mesh: child, partId });
        }
        for (const sub of child.children) visit(sub, partId);
      }
      visit(node, null);
      station.representations.add(rep);
      if(covered.has(id))coverRep(rep,true);
      // Capture all authored matrices before restoring any current visitor edits.
      applyDisplacement(rep.binding, station.delta);
      for (const [key, bindings] of rep.parts) {
        for (const binding of bindings) applyDisplacement(binding, station.parts.get(key).delta);
      }
      updateBounds(station);
      registered.push({ station, rep });
    });
    registrations.set(group, registered);
  }

  function unregister(group) {
    for (const { station, rep } of registrations.get(group) ?? []) {
      coverRep(rep,false);
      station.representations.delete(rep);
      if (station.overview === rep) station.overview = null;
    }
    registrations.delete(group);
  }

  function pick(raycaster, { wholeStation = false, preview = false, stationOffer = false, ignoreStation } = {}) {
    const { ray, near, far } = raycaster;
    const candidates = [];
    for (const station of stations.values()) {
      if (station.id===ignoreStation || !ray.intersectBox(station.bounds, intersection)) continue;
      const distance = station.bounds.containsPoint(ray.origin) ? 0 : ray.origin.distanceTo(intersection);
      if (distance <= far) candidates.push({ station, distance });
    }
    // A ray missing every moving part cannot operate anything. When it might
    // hit a control, still test the visible cabinets in front of it for occlusion.
    if (!wholeStation && !stationOffer && !candidates.some(({station}) =>
      station.loose || Array.from(station.parts.values()).some(part => ray.intersectsBox(part.bounds)))) return null;
    candidates.sort((a,b) => a.distance - b.distance);
    const hits = [];
    let best = null;
    for (const { station, distance } of candidates) {
      if (best && distance > best.distance) break;
      const displayed = Array.from(station.representations).find(rep => visible(rep.binding.node));
      if (!displayed) continue;
      // Hand cursors only identify the whole tool for nonarticulated equipment.
      // Test the smaller, registered copy for that preview. The actual grab and
      // all hover checks on instruments with moving controls use the visible mesh.
      const rep = wholeStation && preview && !station.parts.size && station.overview ? station.overview : displayed;
      rep.binding.node.updateWorldMatrix(true, true);
      for (const { mesh, partId } of rep.meshes) {
        if ((rep === displayed && !visible(mesh)) || !mesh.layers.test(raycaster.layers)) continue;
        hits.length = 0;
        mesh.raycast(raycaster, hits);
        for (const h of hits) {
          if (h.distance < near || h.distance > far || (best && best.distance <= h.distance)) continue;
          const part = wholeStation ? null : station.parts.get(partId);
          best = { id: part ? station.id + '/' + partId : station.id, stationId: station.id,
            partId: part ? partId : null, wholeStation: wholeStation || station.loose, jointType: part?.def.type, label: part ? station.label + ' · ' + part.def.label : station.label,
            mass: !part && station.physical ? station.mass : null,
            point: h.point.clone(), distance: h.distance, bounds: part?.bounds ?? station.bounds };
        }
      }
    }
    if (!wholeStation && !stationOffer && !best?.partId && !best?.wholeStation) return null;
    if (best && occluded?.(ray.origin, ray.direction, best.distance, best.stationId)) return null;
    return best;
  }

  function begin(hit) {
    const station = stations.get(hit?.stationId);
    if (!station) return null;
    const partId = hit.partId ?? null;
    const part = station.parts.get(partId);
    if (!partId && hit.wholeStation !== true) return null;
    if ((partId && !part) || station.holds.has(null) || station.holds.has(partId) ||
        (!part && station.holds.size)) return null;
    const physical = !part && station.physical;
    if (physical && !physics.begin(station.id)) return null;
    station.holds.add(partId);
    const object = new Object3D();
    object.matrixAutoUpdate = false;
    const startDelta = station.delta.clone();
    const inverseStation = startDelta.clone().invert();
    const startPoint = hit.point.clone().applyMatrix4(inverseStation);
    const pivot = part?.pivot ?? station.center;
    const fromPivot = new Matrix4().makeTranslation(pivot.clone().negate());
    const startValue = part?.value ?? 0;
    const pose = () => station.delta.clone().multiply(part?.delta ?? IDENTITY).multiply(homeMatrix.makeTranslation(pivot));
    setPivot(object, pose());
    if (physical) station.heldPivot = object;
    const startRotation = new Quaternion().setFromRotationMatrix(object.matrixWorld);
    const stationRotation = new Quaternion().setFromRotationMatrix(startDelta);
    const localHit = hit.point.clone().applyMatrix4(object.matrixWorld.clone().invert());
    let ended = false, lastRawAngle = 0, totalAngle = 0;

    const toggle = part && (() => {
      if (ended) return;
      const {min,max}=part.def;
      movePart(station,partId,startValue < (min+max)/2 ? max : min);
      setPivot(object,pose());
    });
    const session = { object, update, toggle, release: () => finish(false), cancel: () => finish(true) };
    sessions.add(session);
    if (!part) changed(station, 'begin');
    return session;

    function update(worldMatrix, worldGrabPoint) {
      if (ended || !worldMatrix.elements.every(Number.isFinite)) return;
      if (part) {
        const point = worldGrabPoint ?? localHit.clone().applyMatrix4(worldMatrix);
        const current = point.clone().applyMatrix4(inverseStation);
        const q = new Quaternion().setFromRotationMatrix(worldMatrix).multiply(startRotation.clone().invert());
        q.premultiply(stationRotation.clone().invert()).multiply(stationRotation);
        let value = partValue(part, startValue, startPoint, current, q);
        if (part.def.type === 'hinge') {
          // Unwrap the hand angle before applying the physical travel stops.
          // This keeps a 180-degree lever open when a wrist passes through 181.
          const raw = value - startValue, step = raw - lastRawAngle;
          totalAngle += Math.atan2(Math.sin(step), Math.cos(step));
          lastRawAngle = raw;
          value = startValue + totalAngle;
        }
        movePart(station, partId, value);
      } else if (physical) {
        physics.move(station.id,physicalPose.multiplyMatrices(worldMatrix,fromPivot));
      } else {
        station.delta.copy(worldMatrix).multiply(fromPivot);
        applyStation(station);
        changed(station, 'update');
      }
      setPivot(object, pose());
    }

    function finish(cancelled) {
      if (ended) return false;
      ended = true;
      let accepted = !cancelled;
      sessions.delete(session);
      station.holds.delete(partId);
      if (part) {
        if (cancelled) movePart(station, partId, startValue);
      } else if (physical) {
        station.heldPivot = null;
        if (cancelled) {
          station.delta.copy(startDelta);
          physics.cancel(station.id);
          applyStation(station);
          changed(station,'cancel');
        } else {
          physics.release(station.id);
        }
      } else {
        const result = cancelled ? false : constrainRelease?.(station.id, station.native, station.delta);
        if (result === false) { station.delta.copy(startDelta); accepted = false; }
        else if (result?.isMatrix4) station.delta.copy(result);
        applyStation(station);
        changed(station, result === false ? 'cancel' : 'release');
      }
      setPivot(object, pose());
      if (!physical && accepted && remember(station,partId)) onCommit?.();
      return accepted;
    }
  }

  function reset(id) {
    const [stationId, partId] = id?.split('/') ?? [];
    const entries = stationId ? [stations.get(stationId)].filter(Boolean) : stations.values();
    let restored = false, edited = false;
    for (const station of entries) {
      if (station.holds.size) continue;
      if (partId) {
        if (!station.parts.has(partId)) continue;
        movePart(station, partId, 0);
      } else {
        for (const key of station.parts.keys()) movePart(station, key, 0);
        station.delta.copy(homeDelta(station));
        if (station.physical) physics.setPose(station.id,station.delta);
        applyStation(station);
        changed(station, 'reset');
      }
      edited = remember(station,partId,!partId) || edited;
      restored = true;
    }
    if (edited) onCommit?.();
    return restored;
  }

  function dispose() {
    for (const session of sessions) session.cancel();
    registrations.clear();
    stations.clear();
  }
  function visitMoved(visit) {
    for (const station of stations.values()) {
      if (!station.delta.equals(IDENTITY)) visit(station.id,station.native,station.delta);
    }
  }
  function portFrame(id,detailOnly=false) {
    const station=stations.get(id);
    if (!station) return null;
    for (const rep of station.representations) {
      if (detailOnly && rep===station.overview) continue;
      const {binding:{node}}=rep;
      if (visible(node) && Array.isArray(node.userData.equipmentBasis)) return node;
    }
    return null;
  }
  const owner={ coverInstrument, register, unregister, pick, begin, reset, restore, visitMoved, portFrame, setPhysics, setDefaultPoses, applyPhysicsPose,
    snapshot: () => structuredClone(saved), dispose };
  targetOwners.set(owner,(root,stationNode,mesh,id)=>{
    if(id!=='08-01'||covered.has(id))return null;
    const station=stations.get(id),rep=station?.overview;
    if(!rep||station.representations.size!==1||station.parts.size!==0||station.holds.size!==0||
       !registrations.get(root)?.some(r=>r.station===station&&r.rep===rep)||
       rep.binding.node!==stationNode||rep.meshes.length!==1||rep.meshes[0].mesh!==mesh||rep.meshes[0].partId!==null||
       layerMasks.has(mesh))return null;
    const {parentInverse,originalWorld}=rep.binding;
    return Object.freeze({expectedLocal:Object.freeze(new Matrix4().multiplyMatrices(parentInverse,station.delta).multiply(originalWorld).toArray()),
      originalWorld:Object.freeze(originalWorld.toArray()),singleOriginalRepresentation:true});
  });
  if(sourceNominalQA)targetOverviewStatusOwners.set(owner,(root,stationNode,mesh)=>{
    const station=stations.get('08-01'),rep=station?.overview;
    if(!rep||!registrations.get(root)?.some(r=>r.station===station&&r.rep===rep)||
       rep.binding.node!==stationNode||rep.meshes.length!==1||rep.meshes[0].mesh!==mesh)return null;
    return Object.freeze({covered:covered.has('08-01')||layerMasks.has(mesh),representations:station.representations.size,
      held:station.holds.size!==0,articulated:station.parts.size!==0,registeredDelta:Object.freeze(station.delta.toArray()),homeDelta:Object.freeze(homeDelta(station).toArray()),originalWorld:Object.freeze(rep.binding.originalWorld.toArray()),
      expectedLocal:Object.freeze(new Matrix4().multiplyMatrices(rep.binding.parentInverse,station.delta).multiply(rep.binding.originalWorld).toArray())});
  });
  return owner;
}
