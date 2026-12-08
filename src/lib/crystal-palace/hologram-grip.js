import {Box3, Matrix4, Quaternion, Ray, Vector3} from 'three';

const MIN_SPAN = .055;
export const clampHologramSize = value => Math.max(.12, Math.min(16, value));

// The content's longest dimension is one local unit, so scale is its size in metres.
export function createHologramGrip(root, bounds) {
  const hands = [];
  const inverse = new Matrix4(), offset = new Matrix4(), pose = new Matrix4();
  const ray = new Ray(), padded = new Box3(), hit = new Vector3();
  const a = new Vector3(), b = new Vector3(), mid = new Vector3(), axis = new Vector3();
  const lastMid = new Vector3(), lastAxis = new Vector3();
  const swing = new Quaternion(), twist = new Quaternion(), wrist = new Quaternion();
  const lastWrist = new Quaternion(), wristDelta = new Quaternion();
  let lastSpan = 0;

  function samplePair() {
    hands[0].getWorldPosition(a);
    hands[1].getWorldPosition(b);
    mid.addVectors(a, b).multiplyScalar(.5);
    axis.subVectors(b, a);
    const span = axis.length();
    if (span > 0) axis.divideScalar(span);
    hands[0].getWorldQuaternion(wrist);
    return span;
  }

  function rebase() {
    if (hands.length === 1) {
      hands[0].updateWorldMatrix(true, false);
      root.updateWorldMatrix(true, false);
      offset.copy(hands[0].matrixWorld).invert().multiply(root.matrixWorld);
    } else if (hands.length === 2) {
      lastSpan = samplePair();
      lastAxis.copy(axis);
      lastMid.copy(mid);
      lastWrist.copy(wrist);
    }
  }

  function update() {
    // Tracking can disappear between squeeze events. Leave the model at its last pose.
    if (hands.some(hand => !hand.visible)) {
      for (let i = hands.length - 1; i >= 0; i--) if (!hands[i].visible) hands.splice(i, 1);
      rebase();
      return;
    }
    if (hands.length === 1) {
      hands[0].updateWorldMatrix(true, false);
      pose.multiplyMatrices(hands[0].matrixWorld, offset);
      pose.decompose(root.position, root.quaternion, root.scale);
    } else if (hands.length === 2) {
      const span = samplePair();
      let ratio = 1;
      swing.identity();
      if (span >= MIN_SPAN && lastSpan >= MIN_SPAN && axis.dot(lastAxis) > -.95) {
        const size = clampHologramSize(root.scale.x * span / lastSpan);
        ratio = size / root.scale.x;
        swing.setFromUnitVectors(lastAxis, axis);
        // The hand-to-hand line gives two axes of rotation. The first wrist
        // supplies roll around that line, even with the hands held stationary.
        wristDelta.copy(lastWrist).invert().premultiply(wrist).multiply(twist.copy(swing).invert());
        const along = wristDelta.x * axis.x + wristDelta.y * axis.y + wristDelta.z * axis.z;
        twist.setFromAxisAngle(axis, 2 * Math.atan2(along, wristDelta.w));
        swing.premultiply(twist);
      }
      root.position.sub(lastMid).multiplyScalar(ratio).applyQuaternion(swing).add(mid);
      root.quaternion.premultiply(swing).normalize();
      root.scale.multiplyScalar(ratio);
      lastSpan = span;
      lastAxis.copy(axis);
      lastMid.copy(mid);
      lastWrist.copy(wrist);
    }
  }

  function distanceTo(raycaster, hand) {
    if (!root.visible || hand?.visible === false || bounds.isEmpty()) return Infinity;
    root.updateWorldMatrix(true, false);
    inverse.copy(root.matrixWorld).invert();
    padded.copy(bounds).expandByScalar(.035 / root.scale.x);
    if (hand && padded.containsPoint(hand.getWorldPosition(hit).applyMatrix4(inverse))) return 0;
    ray.copy(raycaster.ray).applyMatrix4(inverse);
    if (padded.containsPoint(ray.origin)) return 0;
    if (!ray.intersectBox(padded, hit)) return Infinity;
    const distance = raycaster.ray.origin.distanceTo(hit.applyMatrix4(root.matrixWorld));
    return distance <= raycaster.far ? distance : Infinity;
  }

  return {
    distanceTo,
    get active() { return hands.length > 0; },
    holds(hand) { return hands.includes(hand); },
    start(hand, raycaster, blocked) {
      if (!root.visible || !hand.visible || hands.includes(hand) || hands.length === 2) return false;
      if (!hands.length) {
        const distance = distanceTo(raycaster, hand);
        if (!Number.isFinite(distance) || (distance > 0 && blocked?.(raycaster.ray.origin, raycaster.ray.direction, distance))) return false;
      }
      update();
      hands.push(hand);
      rebase();
      return true;
    },
    release(hand) {
      if (!hands.includes(hand)) return;
      update();
      const index = hands.indexOf(hand);
      if (index >= 0) hands.splice(index, 1);
      rebase();
    },
    clear() { hands.length = 0; },
    update
  };
}
