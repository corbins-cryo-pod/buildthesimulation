import * as THREE from 'three';

const up = new THREE.Vector3(0, 1, 0);
const halfTurn = new THREE.Quaternion().setFromAxisAngle(up, Math.PI);
const v = () => new THREE.Vector3();
const q = () => new THREE.Quaternion();
const boneName = name => name.toLowerCase().replace(/^mixamorig[:_]?/, '').replace(/[^a-z0-9]/g, '');

// Bits select the camera cutout and the two original gloves independently. Keep
// the baked hand until that side's replacement mesh has actually loaded.
function avatarSurface(mesh, head, left, right) {
  const full = mesh.geometry, joints = full.attributes.skinIndex, weights = full.attributes.skinWeight;
  const headBones = new Set(), indices = new Map([[0, full]]);
  head.traverse(bone => headBones.add(mesh.skeleton.bones.indexOf(bone)));
  const leftIndex = mesh.skeleton.bones.indexOf(left), rightIndex = mesh.skeleton.bones.indexOf(right);
  const mask = new Uint8Array(joints.count);
  for (let i = 0; i < joints.count; i++) {
    let headWeight = 0, leftWeight = 0, rightWeight = 0;
    for (let channel = 0; channel < 4; channel++) {
      const bone = joints.getComponent(i, channel), weight = weights.getComponent(i, channel);
      if (headBones.has(bone)) headWeight += weight;
      if (bone === leftIndex) leftWeight += weight;
      if (bone === rightIndex) rightWeight += weight;
    }
    mask[i] = (headWeight > .30 ? 1 : 0) | (leftWeight > .33 ? 2 : 0) | (rightWeight > .33 ? 4 : 0);
  }
  return {
    mesh,
    geometryFor(hidden) {
      if (!indices.has(hidden)) {
        const kept = [], source = full.index, count = source?.count ?? joints.count;
        for (let i = 0; i < count; i += 3) {
          const a = source ? source.getX(i) : i, b = source ? source.getX(i+1) : i+1, c = source ? source.getX(i+2) : i+2;
          if ((mask[a] | mask[b] | mask[c]) & hidden) continue;
          kept.push(a,b,c);
        }
        // Every variant uses the same skin, UVs and vertex buffers.
        const geometry = new THREE.BufferGeometry();
        for (const [name, attribute] of Object.entries(full.attributes)) geometry.setAttribute(name, attribute);
        geometry.setIndex(kept);
        indices.set(hidden, geometry);
      }
      return indices.get(hidden);
    },
    show(hidden) {
      mesh.geometry = this.geometryFor(hidden);
    },
    dispose() {
      mesh.geometry = full;
      for (const geometry of indices.values()) if (geometry !== full) geometry.dispose();
      mesh.skeleton.dispose();
    }
  };
}

function trackedArm(upper, forearm, wrist, side, restHeading, socket) {
  const rest = [upper, forearm, wrist].map(b => b.quaternion.clone());
  const wristOffset = halfTurn.clone().multiply(q().setFromAxisAngle(up, -restHeading)).multiply(wrist.getWorldQuaternion(q()));
  const bindWrist = wrist.getWorldQuaternion(q());
  const assetFrame = q().setFromUnitVectors(v().set(0,-1,0), up.clone().applyQuaternion(bindWrist))
    .multiply(q().setFromAxisAngle(up, restHeading + Math.PI));
  socket.quaternion.copy(bindWrist).invert().multiply(assetFrame);
  socket.scale.setScalar(1 / wrist.getWorldScale(v()).x);
  wrist.add(socket);
  // Finish the cut cloth with a turned shirt cuff. Its mouth covers the glove
  // heel even when the wearer bends the wrist across the forearm.
  const cuffProfile = [[0,-.080],[.035,-.078],[.043,-.055],[.042,-.046],[.038,-.009],[.037,-.005],[.031,-.004],[.025,-.011],[0,-.014]];
  const cuff = new THREE.Mesh(new THREE.LatheGeometry(cuffProfile.map(([r,y])=>new THREE.Vector2(r,y)), 20),
    new THREE.MeshStandardMaterial({color:0xf4f3ef, roughness:.92}));
  cuff.scale.copy(socket.scale);
  cuff.visible = false;
  forearm.add(cuff);
  const socketInverse = socket.quaternion.clone().invert();
  const elbowRest = forearm.position.clone(), wristRest = wrist.position.clone();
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
  return (grip, bodyYaw, scale, fitted) => {
    forearm.position.copy(elbowRest); wrist.position.copy(wristRest);
    upper.quaternion.copy(rest[0]); forearm.quaternion.copy(rest[1]); wrist.quaternion.copy(rest[2]);
    cuff.visible = fitted;
    cuff.position.copy(wristRest);
    if (!grip?.visible) return;
    grip.getWorldPosition(target);
    upper.getWorldPosition(shoulder);
    axis.subVectors(target, shoulder);
    // Keep the cuff attached when the wearer's arm span exceeds the avatar's.
    const reach = fitted ? Math.max(1, axis.length() / ((upperLength + lowerLength) * scale)) : 1;
    forearm.position.multiplyScalar(reach); wrist.position.multiplyScalar(reach); cuff.position.copy(wrist.position);
    const a = upperLength * scale * reach, b = lowerLength * scale * reach;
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
    rotation.copy(grip.getWorldQuaternion(world)).multiply(fitted ? socketInverse : wristOffset);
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
  const sides = ['left', 'right'], sockets = {left:new THREE.Group(), right:new THREE.Group()};
  const arms = sides.map((s,i) => trackedArm(joint(s+'arm'), joint(s+'forearm'), joint(s+'hand'), i ? -1 : 1, restHeading, sockets[s]));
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
  const surfaces = meshes.map(mesh => avatarSurface(mesh, head, joint('lefthand'), joint('righthand')));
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
  const previewTarget = new THREE.Group(), previewTurn = q(), previewEyes = v();
  let lastMask = -1, full = null, lastPosition = false, speed = 0;
  return {
    root, sockets,
    createProjection(material, gloves = {}) {
      const group = new THREE.Group();
      function addSkin(mesh, geometry) {
        // Attached source skins output their posed vertices in lab coordinates.
        // A detached skin cancels its bind transform before applying the map pose.
        const miniature = new THREE.SkinnedMesh(geometry, material);
        miniature.bindMode = THREE.DetachedBindMode;
        miniature.bind(mesh.skeleton, mesh.bindMatrix);
        miniature.matrixAutoUpdate = false;
        miniature.matrix.copy(mesh.bindMatrix);
        miniature.frustumCulled = false;
        group.add(miniature);
      }
      const mask = (gloves.left ? 2 : 0) | (gloves.right ? 4 : 0);
      for (const surface of surfaces) addSkin(surface.mesh, surface.geometryFor(mask));
      for (const glove of Object.values(gloves)) {
        const mesh = glove.root.getObjectByProperty('isSkinnedMesh', true);
        addSkin(mesh, mesh.geometry);
      }
      return group;
    },
    update({eye, forward, eyeHeight, floorY, preview, grips, dt, seated=false, gloves={}}) {
      if(seated||wasSeated)legs.forEach((leg,i)=>leg.forEach((bone,j)=>bone.quaternion.copy(restLegs[i][j])));
      const changedView = full !== preview;
      const mask = (preview ? 0 : 1) | (gloves.left ? 2 : 0) | (gloves.right ? 4 : 0);
      if (mask !== lastMask) {
        for (const surface of surfaces) surface.show(mask);
        lastMask = mask;
      }
      if (changedView) {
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
      const bodyYaw = root.rotation.y + restHeading;
      if (preview) {
        previewTurn.setFromAxisAngle(up, bodyYaw - yaw);
        previewEyes.copy(eyes); root.localToWorld(previewEyes);
      }
      for (const [i, side] of sides.entries()) {
        let target = grips[side];
        if (preview && target?.visible) {
          target.getWorldPosition(previewTarget.position).sub(eye).applyQuaternion(previewTurn).add(previewEyes);
          target.getWorldQuaternion(previewTarget.quaternion).premultiply(previewTurn);
          target = previewTarget;
        }
        arms[i](target, bodyYaw, scale, !!gloves[side]);
      }
    },
    dispose() {
      mixer.stopAllAction(); mixer.uncacheRoot(body);
      for (const surface of surfaces) surface.dispose();
    }
  };
}
