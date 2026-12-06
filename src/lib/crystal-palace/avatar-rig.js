import * as THREE from 'three';

const up = new THREE.Vector3(0, 1, 0);
const halfTurn = new THREE.Quaternion().setFromAxisAngle(up, Math.PI);
const v = () => new THREE.Vector3();
const q = () => new THREE.Quaternion();
const boneName = name => name.toLowerCase().replace(/^mixamorig[:_]?/, '').replace(/[^a-z0-9]/g, '');

// Keep the full mesh for inspection and omit head-weighted triangles inside the wearer's camera.
function wearableIndex(mesh, head) {
  const geometry = mesh.geometry, joints = geometry.attributes.skinIndex, weights = geometry.attributes.skinWeight;
  if (!joints || !weights) return null;
  const hiddenBones = new Set();
  head.traverse(bone => hiddenBones.add(mesh.skeleton.bones.indexOf(bone)));
  const hidden = new Uint8Array(joints.count);
  for (let i = 0; i < joints.count; i++) {
    let weight = 0;
    for (let channel = 0; channel < 4; channel++) {
      if (hiddenBones.has(joints.getComponent(i, channel))) weight += weights.getComponent(i, channel);
    }
    hidden[i] = weight > .30;
  }
  const source = geometry.index, count = source?.count ?? joints.count, indices = [];
  for (let i = 0; i < count; i += 3) {
    const a = source ? source.getX(i) : i, b = source ? source.getX(i + 1) : i + 1, c = source ? source.getX(i + 2) : i + 2;
    if (!(hidden[a] || hidden[b] || hidden[c])) indices.push(a, b, c);
  }
  if (indices.length === count) return null;
  const cut = geometry.clone();
  cut.setIndex(indices);
  return cut;
}

function trackedArm(upper, forearm, wrist, side, restHeading) {
  const rest = [upper, forearm, wrist].map(b => b.quaternion.clone());
  const wristOffset = halfTurn.clone().multiply(q().setFromAxisAngle(up, -restHeading)).multiply(wrist.getWorldQuaternion(q()));
  const shoulder = v(), elbow = v(), hand = v(), target = v(), axis = v(), pole = v(), midway = v();
  const from = v(), to = v(), rotation = q(), world = q(), parent = q();
  const lowerLength = forearm.getWorldPosition(elbow).distanceTo(wrist.getWorldPosition(hand));
  const upperLength = upper.getWorldPosition(shoulder).distanceTo(elbow);
  function aim(bone, child, at) {
    bone.getWorldPosition(from);
    to.copy(at).sub(from).normalize();
    child.getWorldPosition(hand).sub(from).normalize();
    rotation.setFromUnitVectors(hand, to).multiply(bone.getWorldQuaternion(world));
    bone.quaternion.copy(bone.parent.getWorldQuaternion(parent).invert().multiply(rotation));
    bone.updateWorldMatrix(false, false);
  }
  return (grip, bodyYaw, scale) => {
    upper.quaternion.copy(rest[0]); forearm.quaternion.copy(rest[1]); wrist.quaternion.copy(rest[2]);
    if (!grip?.visible) return;
    grip.getWorldPosition(target);
    upper.getWorldPosition(shoulder);
    axis.subVectors(target, shoulder);
    const a = upperLength * scale, b = lowerLength * scale;
    const d = THREE.MathUtils.clamp(axis.length(), Math.abs(a - b) + .0001, a + b - .0001);
    if (axis.lengthSq() < 1e-8) axis.set(0, -1, 0);
    else axis.normalize();
    pole.set(side * .65, -.9, -.45).applyAxisAngle(up, bodyYaw);
    pole.addScaledVector(axis, -axis.dot(pole));
    if (pole.lengthSq() < 1e-6) pole.set(1, 0, 0).addScaledVector(axis, -axis.x);
    pole.normalize();
    const along = (a * a - b * b + d * d) / (2 * d);
    midway.copy(shoulder).addScaledVector(axis, along).addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)));
    aim(upper, forearm, midway);
    target.copy(shoulder).addScaledVector(axis, d);
    aim(forearm, wrist, target);
    rotation.copy(grip.getWorldQuaternion(world)).multiply(wristOffset);
    wrist.quaternion.copy(wrist.parent.getWorldQuaternion(parent).invert().multiply(rotation));
  };
}

export function createAvatarRig(gltf) {
  const root = new THREE.Group(), body = gltf.scene, bones = new Map(), meshes = [];
  root.add(body);
  body.traverse(node => {
    if (node.isBone) bones.set(boneName(node.name), node);
    if (node.isSkinnedMesh) { meshes.push(node); node.frustumCulled = false; }
  });
  const joint = name => {
    const bone = bones.get(name);
    if (!bone) throw new Error('Avatar rig is missing ' + name);
    return bone;
  };
  root.updateMatrixWorld(true);
  const head = joint('head'), center = head.getWorldPosition(v());
  const vertical = bones.get('headtopend')?.getWorldPosition(v()).y - center.y;
  const floor = new THREE.Box3().setFromObject(body, true).min.y;
  const eyes = center.clone();
  eyes.y += Number.isFinite(vertical) ? vertical * .57 : (center.y - floor) * .09;
  const shoulderAxis = joint('leftarm').getWorldPosition(v()).sub(joint('rightarm').getWorldPosition(v()));
  const front = shoulderAxis.cross(up).normalize(), restHeading = Math.atan2(front.x, front.z);
  eyes.addScaledVector(front, (eyes.y - floor) * .055);
  const naturalEyeHeight = eyes.y - floor;
  if (!Number.isFinite(naturalEyeHeight) || naturalEyeHeight <= 0) throw new Error('Invalid avatar height.');
  const arms = ['left', 'right'].map((s,i) => trackedArm(joint(s+'arm'), joint(s+'forearm'), joint(s+'hand'), i ? -1 : 1, restHeading));
  const legs=['left','right'].map(side=>[joint(side+'upleg'),joint(side+'leg'),joint(side+'foot')]);
  const restLegs=legs.map(leg=>leg.map(b=>b.quaternion.clone()));
  const hip=v(), knee=v(), ankle=v(), legAxis=v(), legDir=v(), legRotation=q(), parentRotation=q(), neutralFoot=q();
  function directBone(bone,child,direction){
    child.getWorldPosition(knee);bone.getWorldPosition(hip);
    legAxis.subVectors(knee,hip).normalize();
    legRotation.setFromUnitVectors(legAxis,direction).multiply(bone.getWorldQuaternion(parentRotation));
    bone.quaternion.copy(bone.parent.getWorldQuaternion(parentRotation).invert().multiply(legRotation));
    bone.updateWorldMatrix(false,true);
  }
  function sitLegs(){
    const angle=root.rotation.y+restHeading;
    legDir.set(Math.sin(angle),-.12,Math.cos(angle)).normalize();
    for(const [thigh,shin,foot] of legs){
      foot.getWorldQuaternion(neutralFoot);
      directBone(thigh,shin,legDir);
      directBone(shin,foot,ankle.set(0,-1,0));
      foot.quaternion.copy(foot.parent.getWorldQuaternion(parentRotation).invert().multiply(neutralFoot));
    }
  }
  let wasSeated=false;
  const surfaces = meshes.map(mesh => ({mesh,full:mesh.geometry,cut:wearableIndex(mesh, head)}));
  const mixer = new THREE.AnimationMixer(body);
  function gait(pattern) {
    const clip = gltf.animations.find(c => pattern.test(c.name));
    if (!clip) return null;
    const tracks = clip.tracks.filter(t => /(?:leg|foot|toe).*\.quaternion$/i.test(t.name));
    if (!tracks.length) return null;
    const action = mixer.clipAction(new THREE.AnimationClip(clip.name, clip.duration, tracks));
    action.setEffectiveWeight(0).play();
    return action;
  }
  const walk = gait(/walk/i), run = gait(/run/i);
  const offset = v(), previous = v();
  let full = null, lastPosition = false, speed = 0;
  return {
    root,
    update({eye, forward, eyeHeight, floorY, preview, grips, dt, seated=false}) {
      if(seated||wasSeated)legs.forEach((leg,i)=>leg.forEach((bone,j)=>bone.quaternion.copy(restLegs[i][j])));
      const changedView = full !== preview;
      if (changedView) {
        for (const s of surfaces) s.mesh.geometry = preview ? s.full : s.cut || s.full;
        full = preview; lastPosition = false;
      }
      const yaw = Math.atan2(forward.x, forward.z);
      if (!preview || changedView) root.rotation.y = yaw - restHeading + (preview ? Math.PI : 0);
      const scale = eyeHeight / naturalEyeHeight;
      root.scale.setScalar(scale);
      if (preview) {
        if (changedView || seated!==wasSeated) root.position.set(eye.x + forward.x * 2.85, floorY - floor * scale + (seated ? 1.16-eyeHeight : 0), eye.z + forward.z * 2.85);
      } else {
        offset.copy(eyes).multiplyScalar(scale).applyAxisAngle(up, root.rotation.y);
        root.position.copy(eye).sub(offset);
      }
      let pace = 0;
      if (!preview && lastPosition && dt > 0) {
        const distance = Math.hypot(eye.x - previous.x, eye.z - previous.z);
        if (distance < .30) pace = distance / dt;
      }
      speed = seated ? 0 : THREE.MathUtils.damp(speed, pace, 10, dt);
      previous.copy(eye); lastPosition = true;
      const running = run ? THREE.MathUtils.smoothstep(speed, 1.9, 2.8) : 0;
      walk?.setEffectiveWeight(THREE.MathUtils.smoothstep(speed, .05, .6) * (1 - running));
      run?.setEffectiveWeight(running);
      mixer.update(dt);
      root.updateMatrixWorld(true);
      if(seated)sitLegs();
      wasSeated=seated;
      arms[0](preview ? null : grips.left, yaw, scale);
      arms[1](preview ? null : grips.right, yaw, scale);
    },
    dispose() {
      mixer.stopAllAction(); mixer.uncacheRoot(body);
      for (const s of surfaces) { s.mesh.geometry = s.full; s.cut?.dispose(); s.mesh.skeleton.dispose(); }
    }
  };
}
