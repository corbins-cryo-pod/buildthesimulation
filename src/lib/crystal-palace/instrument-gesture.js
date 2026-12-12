import {Quaternion, Vector3} from 'three';

// A detent emits one ordinary instrument press. Keep sub-step travel between
// frames, but bound bursts after a tracking jump so they cannot run on.
export function dialDetents(spacing, first = spacing) {
  let sum = 0, armed = false;
  return delta => {
    if (!Number.isFinite(delta)) return 0;
    sum += delta;
    if (Math.abs(sum) + 1e-8 < (armed ? spacing : first)) return 0;
    armed = true;
    const count = Math.max(1, Math.floor((Math.abs(sum) + 1e-8) / spacing));
    const sign = Math.sign(sum);
    sum = sign * Math.max(0, Math.abs(sum) - count * spacing);
    return sign * Math.min(4, count);
  };
}

// Freeze the aiming axis at contact. A WebXR target ray can turn as the
// fingers pinch, so read travel and roll from the grip or wrist instead.
export function startInstrumentGesture(input, optical) {
  const {controller, grip, handSpace} = input;
  const physical = optical ? handSpace?.joints?.wrist : grip;
  const space = physical?.visible ? physical : controller;
  const origin = space.getWorldPosition(new Vector3());
  const start = space.getWorldQuaternion(new Quaternion()), previous = start.clone();
  const aim = controller.getWorldQuaternion(new Quaternion());
  const axis = new Vector3(0,0,1).applyQuaternion(aim);
  const inverse = aim.invert(), current = new Quaternion(), change = new Quaternion();
  const delta = new Vector3(), steps = dialDetents(.22);
  return {
    tracked() {return controller.visible && space.visible && (!optical || handSpace?.visible !== false);},
    turn() {
      space.getWorldQuaternion(current);
      change.copy(previous).invert().premultiply(current);
      previous.copy(current);
      const projection = axis.x * change.x + axis.y * change.y + axis.z * change.z;
      // Signed twist about the initial (world) pointing axis. Quaternion sign
      // reversals at the +/- pi seam must not cause a full turn.
      const angle = 2 * Math.atan2(projection,change.w);
      return steps(-Math.atan2(Math.sin(angle), Math.cos(angle)));
    },
    pull(directional, preparing) {
      space.getWorldPosition(delta).sub(origin).applyQuaternion(inverse);
      if (delta.length() < .035 && !(preparing && start.angleTo(space.getWorldQuaternion(current)) >= .22)) return 0;
      const lateral = Math.abs(delta.x) > Math.abs(delta.z) ? delta.x : delta.z;
      const travel = Math.abs(delta.y) > Math.abs(lateral) ? delta.y : lateral;
      return directional && travel < 0 ? -1 : 1;
    }
  };
}

export function feedbackPulse(source, amplitude = .17, duration = 16) {
  const actuator = source?.gamepad?.hapticActuators?.[0];
  if (!actuator?.pulse) return;
  try {actuator.pulse(amplitude,duration)?.catch?.(()=>{});} catch {}
}
