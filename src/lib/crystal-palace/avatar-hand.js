import {Group, Quaternion, Vector3} from 'three';

// The generic-hand GLBs store all 25 bones as siblings in reference-space axes.
// Reparent each digit once so the same skin can use tracked joints or a controller pose.
export function createAvatarHand(gltf, side) {
  const root = gltf.scene;
  const mesh = root.getObjectByProperty('isSkinnedMesh', true);
  const wrist = root.getObjectByName('wrist');
  const restPosition = wrist.position.clone(), restRotation = wrist.quaternion.clone();
  const inverseRest = restRotation.clone().invert();
  // The asset was authored fingers-down. A WebXR grip points forward (-Z),
  // with the index over the trigger and the thumb along the top of the grip.
  const gripRotation = new Quaternion().setFromAxisAngle(new Vector3(1,0,0), Math.PI / 2);
  const gripOffset = restPosition.clone().applyQuaternion(gripRotation);
  const chains = [
    ['thumb', ['metacarpal','phalanx-proximal','phalanx-distal','tip']],
    ...['index','middle','ring','pinky'].map(finger =>
      [finger + '-finger', ['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip']])
  ];
  const segments = [];
  for (const [digit, joints] of chains) {
    let parent = wrist;
    for (const name of joints) {
      const bone = root.getObjectByName(digit + '-' + name);
      parent.attach(bone);
      segments.push({bone, parent, rest:bone.quaternion.clone(), position:bone.position.clone(),
        index:digit === 'index-finger', curl:digit === 'thumb' || name === 'tip' || name === 'metacarpal' ? 0 : 1});
      parent = bone;
    }
  }
  wrist.position.set(0,0,0);
  wrist.quaternion.identity();
  mesh.material.color.setHex(0x317fc0);
  mesh.material.roughness = .53;
  mesh.frustumCulled = false;
  root.name = side + ' articulated laboratory glove';
  root.visible = false;
  const target = new Group(), parentInverse = new Quaternion(), bend = new Quaternion();
  const curlAxis = new Vector3(1,0,0);
  let lastTrigger, lastGrip;
  return {
    root, target,
    // The arm solver and its sleeve socket use the source asset axes at the wrist.
    locate(input) {
      target.visible = !!input;
      if (!input) return null;
      if (input.source?.hand) {
        const joint = input.handSpace.joints.wrist;
        joint.getWorldPosition(target.position);
        joint.getWorldQuaternion(target.quaternion).multiply(inverseRest);
      } else {
        target.position.copy(gripOffset);
        input.grip.localToWorld(target.position);
        input.grip.getWorldQuaternion(target.quaternion).multiply(gripRotation);
      }
      target.updateMatrixWorld();
      return target;
    },
    draw(socket, input) {
      root.visible = !!socket;
      if (!socket) return;
      socket.getWorldPosition(root.position);
      socket.getWorldQuaternion(root.quaternion).multiply(restRotation);
      if (input?.source?.hand) {
        root.scale.setScalar(1);
        const joints = input.handSpace.joints;
        for (const {bone, parent, rest, position} of segments) {
          const joint = joints[bone.name], upstream = joints[parent.name];
          if (!joint?.visible || !upstream?.visible) {
            bone.position.copy(position); bone.quaternion.copy(rest);
            continue;
          }
          parentInverse.copy(upstream.quaternion).invert();
          bone.position.subVectors(joint.position, upstream.position).applyQuaternion(parentInverse);
          bone.quaternion.multiplyQuaternions(parentInverse, joint.quaternion);
        }
        lastTrigger = lastGrip = undefined;
      } else {
        socket.getWorldScale(root.scale);
        const buttons = input?.source?.gamepad?.buttons;
        const trigger = input ? .10 + .90 * (buttons?.[0]?.value ?? 0) : 0;
        const grip = input ? .36 + .64 * (buttons?.[1]?.value ?? 0) : 0;
        if (trigger === lastTrigger && grip === lastGrip) return;
        lastTrigger = trigger; lastGrip = grip;
        for (const {bone, rest, position, index, curl} of segments) {
          bone.position.copy(position); bone.quaternion.copy(rest);
          if (curl) bone.quaternion.multiply(bend.setFromAxisAngle(curlAxis, -(index ? trigger : grip) * 1.2));
        }
      }
    }
  };
}
