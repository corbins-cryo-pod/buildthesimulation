import {Matrix4, Quaternion, Vector3} from 'three';

const up = new Vector3(0, 1, 0);

// The midpoint is the pivot. Hand separation never scales the instrument.
export function twoHandTransform(first, second, initial, upright = false) {
  const a = new Vector3(), b = new Vector3(), mid = new Vector3(), axis = new Vector3();
  function sample() {
    first.getWorldPosition(a);
    second.getWorldPosition(b);
    mid.addVectors(a, b).multiplyScalar(.5);
    axis.subVectors(b, a);
    if (upright) axis.y = 0;
  }
  sample();
  const center = mid.clone(), baseline = axis.clone();
  const pose = initial.clone();
  const rotation = new Quaternion(), trim = new Vector3(), offset = new Vector3();
  const turn = new Quaternion(), delta = new Matrix4(), result = new Matrix4();
  let yaw = 0;
  return function update({side = 0, forward = 0, lift = 0, twist = 0, heading = 0, dt = 0} = {}) {
    sample();
    // If the hands meet or cross, re-anchor once separated. Preserve the last orientation.
    if (axis.lengthSq() < .0025) baseline.set(0, 0, 0);
    else if (baseline.lengthSq() < .0025) baseline.copy(axis).applyQuaternion(rotation.clone().invert());
    else if (upright) rotation.setFromAxisAngle(up, Math.atan2(baseline.z*axis.x-baseline.x*axis.z,baseline.dot(axis)));
    else rotation.setFromUnitVectors(baseline.normalize(), axis.normalize());
    yaw -= twist * dt * .85;
    trim.x += (side * Math.cos(heading) - forward * Math.sin(heading)) * dt * .40;
    trim.z += (-side * Math.sin(heading) - forward * Math.cos(heading)) * dt * .40;
    trim.y += lift * dt * .32;
    turn.setFromAxisAngle(up, yaw).multiply(rotation);
    delta.makeRotationFromQuaternion(turn);
    offset.copy(center).applyQuaternion(turn).negate().add(mid).add(trim);
    return result.multiplyMatrices(delta.setPosition(offset), pose);
  };
}

export function manipulationAxes(left, right, heading, dt) {
  const axis = (pad, i) => {
    const axes = pad?.axes;
    const value = axes?.[(axes.length >= 4 ? 2 : 0) + i] || 0;
    return Math.sign(value) * Math.max(0, Math.abs(value) - .15) / .85;
  };
  return {side:axis(left,0), forward:-axis(left,1), twist:axis(right,0), lift:-axis(right,1), heading, dt};
}
