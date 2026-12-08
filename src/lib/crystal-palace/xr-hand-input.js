// WebXR assigns input slots by connection order. A wrist joint is in tracking
// space, while the target ray is for pointing and a controller grip is a third space.
export function availableHand(inputs, side) {
  let controller = null;
  for (const input of inputs) {
    if (input.handedness !== side) continue;
    if (input.source?.hand) {
      if (input.handSpace?.visible && input.handSpace.joints.wrist?.visible) return input;
    } else if (input.grip?.visible) controller = input;
  }
  return controller;
}

export function createHandGestures(item, toggleMenu) {
  let gesture = null, armed = false;
  function release(lost = false) {
    if (gesture === 'grip') item.controller.dispatchEvent({type:'squeezeend', data:item.source, optical:true, lost});
    gesture = null;
  }
  return {
    get active() { return gesture !== null; },
    reset() { release(true); armed = false; },
    update() {
      const joints = item.handSpace.joints;
      const thumb = joints['thumb-tip'], middle = joints['middle-finger-tip'], ring = joints['ring-finger-tip'];
      if (!item.source?.hand || !item.controller.visible || !item.handSpace.visible ||
          !joints.wrist?.visible || !thumb?.visible || !middle?.visible || !ring?.visible) {
        release(true); armed = false; return;
      }
      const gripDistance = thumb.position.distanceTo(middle.position);
      const menuDistance = thumb.position.distanceTo(ring.position);
      if (gesture) {
        if ((gesture === 'grip' ? gripDistance : menuDistance) > .034) release();
      } else if (gripDistance > .034 && menuDistance > .034) {
        armed = true;
      } else if (armed && Math.min(gripDistance, menuDistance) < .020 &&
                 joints['index-finger-tip']?.visible && thumb.position.distanceTo(joints['index-finger-tip'].position) > .028) {
        armed = false;
        if (gripDistance <= menuDistance) {
          gesture = 'grip';
          item.controller.dispatchEvent({type:'squeezestart', data:item.source, optical:true});
        } else {
          gesture = 'menu';
          toggleMenu();
        }
      }
    }
  };
}
