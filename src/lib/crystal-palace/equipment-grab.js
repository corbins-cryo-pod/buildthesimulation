import {
  BufferGeometry, CanvasTexture, Group, Line, LineBasicMaterial, Matrix4,
  Mesh, MeshBasicMaterial, Raycaster, SphereGeometry, Sprite, SpriteMaterial,
  SRGBColorSpace, Vector2, Vector3
} from 'three';
import { EASY_LIFT_KG, MAX_LIFT_KG, POUNDS_TO_KG } from './equipment-masses.js';

import {twoHandTransform} from './two-hand-transform.js';
import {dialDetents,feedbackPulse,startInstrumentGesture} from './instrument-gesture.js';

const REACH = 4;
const HOVER_INTERVAL = 90;
const HOVER_COLOR = 0xb0ffdf;
const HELD_COLOR = 0xffcb83;
const WORLD_UP = new Vector3(0, 1, 0);

function massAction(mass) {
  if (mass.anchored) return 'Fixed';
  if (mass.kg > MAX_LIFT_KG) return 'Push only';
  return mass.kg > EASY_LIFT_KG ? 'Heavy lift' : 'Lift';
}

function massText(mass) {
  const lbs = mass.kg / POUNDS_TO_KG;
  const amount = lbs.toLocaleString('en-US', {maximumFractionDigits:lbs < 10 ? 1 : 0});
  const basis = mass.basis === 'design' ? 'nominal' : mass.basis;
  return massAction(mass)+' · '+amount+' lb '+basis;
}

// A depth-tested marker identifies the actual surface under the pointer in both eyes.
function makeIndicator(scene, name, controller, tooltip, canvas) {
  const group = new Group();
  group.name = name;
  group.visible = false;
  const dot = new Mesh(new SphereGeometry(1, 10, 8), new MeshBasicMaterial({
    color: HOVER_COLOR, toneMapped: false
  }));
  group.add(dot);

  const card = document.createElement('canvas');
  card.width = 768;
  card.height = 104;
  const context = card.getContext('2d');
  const texture = new CanvasTexture(card);
  texture.colorSpace = SRGBColorSpace;
  const caption = new Sprite(new SpriteMaterial({
    map: texture, toneMapped: false, transparent: true, depthWrite: false, depthTest: false
  }));
  caption.renderOrder=20;
  caption.visible=!tooltip;
  group.add(caption);
  scene.add(group);

  const beam = controller && new Line(
    new BufferGeometry().setFromPoints([new Vector3(), new Vector3(0, 0, -1)]),
    new LineBasicMaterial({color: HOVER_COLOR, opacity: .58, transparent: true, depthWrite: false, toneMapped: false})
  );
  if (beam) {
    beam.visible = false;
    controller.add(beam);
  }
  let shownLabel = '', cropWidth = card.width, cropHeight = card.height;
  return {
    show(point, distance, label, held, direction, pointer) {
      if (tooltip) {
        if (tooltip.textContent!==label) tooltip.textContent=label;
        tooltip.hidden=false;
        const rect=canvas.getBoundingClientRect();
        const locked=document.pointerLockElement===canvas;
        const x=locked?rect.width/2:pointer.x-rect.left;
        const y=locked?rect.height/2:pointer.y-rect.top;
        tooltip.style.left=Math.max(3,Math.min(x+14,rect.width-tooltip.offsetWidth-3))+'px';
        tooltip.style.top=Math.max(3,y+18+tooltip.offsetHeight<=rect.height?y+18:y-tooltip.offsetHeight-8)+'px';
      }
      if (!tooltip && context && label !== shownLabel) {
        shownLabel = label;caption.name=label;
        context.clearRect(0, 0, card.width, card.height);
        context.font = '500 32px sans-serif';
        const lines = label.split('\n').slice(0,2).map(line=>line.length>51 ? line.slice(0,50)+'…' : line);
        cropWidth = Math.min(card.width, Math.ceil(Math.max(...lines.map(line => context.measureText(line).width)) + 36));
        cropHeight = lines.length === 1 ? 64 : card.height;
        context.fillStyle = 'rgba(17,32,30,.95)';
        context.fillRect(0, 3, cropWidth, cropHeight-6);
        context.fillStyle = '#f5f4e6';
        context.textBaseline = 'middle';
        lines.forEach((line,index) => context.fillText(line,18,32+index*40,cropWidth-36));
        texture.repeat.set(cropWidth/card.width,cropHeight/card.height);
        texture.offset.y = 1-cropHeight/card.height;
        texture.needsUpdate = true;
      }
      const scale = Math.min(4, Math.max(.45, distance));
      group.visible = true;
      group.position.copy(point).addScaledVector(direction, -.012);
      dot.scale.setScalar(.006 * scale);
      dot.material.color.setHex(held ? HELD_COLOR : HOVER_COLOR);
      const height = .055 * scale * cropHeight/64;
      caption.position.y = height;
      caption.scale.set(height * cropWidth / cropHeight, height, 1);
      if (beam) {
        beam.visible = !held;
        beam.scale.z = distance;
      }
    },
    hide() {
      if(tooltip)tooltip.hidden=true;
      group.visible = false;
      if (beam) beam.visible = false;
    },
    dispose() {
      if (beam) {
        beam.removeFromParent();
        beam.geometry.dispose();
        beam.material.dispose();
      }
      group.removeFromParent();
      dot.geometry.dispose();
      dot.material.dispose();
      caption.material.dispose();
      texture.dispose();
    }
  };
}

/**
 * targets.pick(raycaster, {wholeStation}) returns the first selectable mesh hit.
 * targets.begin(hit) reserves its station and returns {object, update, release, cancel}.
 * update takes an absolute pivot matrix and the new world-space contact point.
 */
export function createEquipmentGrab({instrumentOnly,
  canvas, camera, scene, renderer, controllers, targets, announce = () => {},
  wholeStation = () => false, handBlocked = () => false, enabled = () => true, tooltip, patchMode = () => false, patchHover, instruments
}) {
  const abort = new AbortController();
  const previousCursor = canvas.style.cursor;
  const disposers = [];
  const raycaster = new Raycaster();
  raycaster.far = REACH;
  const ndc = new Vector2(), viewDirection = new Vector3();
  const desired = new Matrix4(), relative = new Matrix4(), rotation = new Matrix4();
  const point = new Vector3(), translation = new Vector3();
  const pointer = {x: 0, y: 0, inside: false, pointerId: null,
    indicator: makeIndicator(scene, 'Equipment pointer', null, tooltip, canvas), hold: null};
  const hands = controllers.map(({controller, handSpace}, i) => ({
    controller, handSpace, trigger: false, hit: null, hold: null, source: null, restorePressed: false, indicator: makeIndicator(scene, 'Equipment grip '+i, controller)
  }));
  let pair = null;
  let lastHover = -Infinity, disposed = false, lastReleased = null;

  function listen(target, event, fn, options = {}) {
    target.addEventListener(event, fn, {...options, signal: abort.signal});
  }
  function listenThree(target, event, fn) {
    target.addEventListener(event, fn);
    disposers.push(() => target.removeEventListener(event, fn));
  }
  function aimMouse() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    if (document.pointerLockElement === canvas) ndc.set(0, 0);
    else ndc.set((pointer.x - rect.left) / rect.width * 2 - 1, 1 - (pointer.y - rect.top) / rect.height * 2);
    camera.updateWorldMatrix(true, false);
    raycaster.setFromCamera(ndc, camera);
    return true;
  }
  function aimHand(hand) {
    const controller = hand.controller;
    controller.updateWorldMatrix(true, false);
    raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).transformDirection(controller.matrixWorld);
  }
  function pick(whole, preview = false, handIndex=0) {
    if (patchMode()) return preview && enabled() ? patchHover?.(raycaster) : null;
    const hit=enabled()?pickTarget(raycaster,whole,preview,handIndex):null;
    if (hit) {
      if(preview)hit.prepare?.();
      hit.caption = hint(hit);
    }
    return hit;
  }
  function pickTarget(ray,whole=false,preview=false,handIndex=0) {
    const stationOffer=!!instruments&&!whole;
    const instrumentHit=stationOffer?instruments.pick(ray,handIndex):null;
    if(instrumentOnly?.())return instrumentHit;
    const hit=targets.pick(ray,{wholeStation:whole,preview,stationOffer,instrumentHit});
    if(stationOffer&&hit&&!hit.command&&instruments.occludes(ray,hit.distance))return null;
    if(stationOffer&&hit&&!hit.partId&&!hit.wholeStation&&!hit.command)return instruments.offer(hit,ray);
    return hit;
  }
  function hint(hit) {
    if(hit.beginMove)return hit.label+'\n'+(renderer.xr.isPresenting?'Grip to reposition and turn':'Drag to move · Scroll for depth · Q/E to turn');
    if(hit.fixtureAction)return hit.label+'\n'+(renderer.xr.isPresenting?'Grip':'Shift-click')+' to '+(hit.fixtureVisible?'hide':'show')+' training fixture';
    if (hit.physical&&!hit.prepare) {
      const vr=renderer.xr.isPresenting;
      const instruction=hit.motion==='turn'?(vr?'Grip and twist · Trigger for one step':'Drag to turn · Shift-click for reverse'):
        hit.motion==='pull'?(vr?'Grip and pull':'Click or drag to operate'):(vr?'Trigger to operate':'Click to operate');
      return hit.label+'\n'+(hit.feedback||instruction);
    }
    if (hit.mass) return hit.label+'\n'+massText(hit.mass);
    if (!hit.jointType) return hit.label;
    const motion=hit.jointType==='slide'?'slide':'swing';
    return hit.label+'\n'+(renderer.xr.isPresenting?'Trigger to operate · Grip to '+motion:'Click to operate · Drag to '+motion);
  }
  function operate(gesture, index, steps, hand) {
    const {hit}=gesture;
    for(let i=0;i<Math.abs(steps);i++){
      const status=hit.press(index,steps<0);
      if(status===false){
        hit.caption=hit.label+'\nRelease and aim again';
        gesture.stopped=true;
        break;
      }
      gesture.fired=true;
      gesture.ticks=(gesture.ticks??0)+1;
      const prefix=hit.motion==='turn'?(steps<0?'↶ ':'↷ ')+gesture.ticks+' · ':'';
      hit.caption=hit.label+'\n'+prefix+(typeof status==='string'?status:hit.motion==='turn'?'Turn dial':hand?'Release grip':'Release pointer');
      if(i===0&&hand)feedbackPulse(hand.source);
    }
  }
  function acquire(input, hit) {
    if (!hit || (hit.command&&!hit.beginMove) || !enabled()) return null;
    const action = hit.beginMove ? hit.beginMove() : targets.begin(hit);
    if (!action) {
      if (hit.mass?.anchored) announce(hit.label+' is fixed in place.');
      return null;
    }
    action.object.updateWorldMatrix(true, false);
    const hold = {hit, action, initial: action.object.matrixWorld.clone(), contact: hit.point.clone()};
    hold.lastDesired = hold.initial.clone();
    hold.lastPoint = hold.contact.clone();
    hold.localContact = hold.contact.clone().applyMatrix4(new Matrix4().copy(hold.initial).invert());
    input.hold = hold;
    const verb = hit.partId ? 'Operating ' : hit.mass?.kg > MAX_LIFT_KG ? 'Pushing ' : 'Holding ';
    announce(verb + hit.label + (hit.mass ? ' ('+massText(hit.mass)+')' : '') + '.');
    return hold;
  }
  function finish(input, cancel = false) {
    const hold = input.hold;
    if (!hold) return;
    if (pair && pair.hold === hold) {
      const other = pair.hands.find(h => h !== input);
      pair = null;
      if (cancel) {
        other.hold = null;
        other.indicator.hide();
      } else {
        input.hold = null;
        input.indicator.hide();
        other.controller.updateWorldMatrix(true, false);
        hold.inverseHand.copy(other.controller.matrixWorld).invert();
        hold.initial.copy(hold.lastDesired);
        hold.contact.copy(hold.localContact).applyMatrix4(hold.initial);
        return;
      }
    }
    input.hold = null;
    let accepted = false;
    if (cancel) hold.action.cancel();
    else {
      accepted = hold.action.release() !== false;
      if (accepted&&!hold.hit.beginMove) lastReleased = hold.hit;
    }
    input.indicator.hide();
    if (input === pointer) {
      const id = pointer.pointerId;
      pointer.pointerId = null;
      if (id !== null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      canvas.style.cursor = previousCursor;
    }
    if (!cancel && !accepted) announce('Placement blocked. Returned ' + hold.hit.label + '.');
    else announce((cancel ? 'Returned ' : hold.toggled ? 'Operated ' : 'Released ') + hold.hit.label + '.');
    lastHover = -Infinity;
  }
  function checkClick(e) {
    const hold=pointer.hold;
    if (hold?.clickOrigin && (Math.hypot(e.clientX-hold.clickOrigin.x,e.clientY-hold.clickOrigin.y)>4 ||
        (document.pointerLockElement===canvas && (e.movementX||e.movementY)))) hold.clickOrigin=null;
  }
  function setPointer(e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.inside = true;
  }
  function claim(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  function showHeld(input) {
    const hold = input.hold;
    if (!hold.lastDesired.equals(desired) || hold.lastPoint.distanceToSquared(point) > 1e-12) {
      hold.lastDesired.copy(desired);
      hold.lastPoint.copy(point);
      hold.action.update(desired, point);
    }
    // The cursor follows the actual control or simulated body, including travel stops and drag lag.
    hold.action.object.updateWorldMatrix(true, false);
    point.copy(hold.localContact).applyMatrix4(hold.action.object.matrixWorld);
    input.indicator.show(point, point.distanceTo(raycaster.ray.origin), hold.hit.caption, true, raycaster.ray.direction, input);
  }
  function dragMouse() {
    const hold = pointer.hold;
    if (!hold || !aimMouse()) return;
    camera.getWorldDirection(viewDirection);
    // Intersect the cursor ray with a plane at a fixed camera-space depth. This
    // preserves the clicked point even on large instruments or wide-angle views.
    const distance = hold.depth / Math.max(.05, raycaster.ray.direction.dot(viewDirection));
    raycaster.ray.at(distance, point);
    rotation.makeRotationAxis(WORLD_UP, hold.yaw);
    translation.copy(hold.contact).applyMatrix4(rotation);
    rotation.setPosition(translation.negate().add(point));
    desired.multiplyMatrices(rotation, hold.initial);
    showHeld(pointer);
  }
  listen(canvas, 'pointerdown', e => {
    if (renderer.xr.isPresenting || e.button !== 0 || pointer.hold || pointer.commandId!=null) return;
    setPointer(e);
    if (!aimMouse()) return;
    const hit=pick(wholeStation());
    if(hit?.command&&!hit.beginMove) {
      pointer.commandId=e.pointerId;
      if(hit.fixtureAction&&e.shiftKey)hit.fixtureAction(0);
      else if(hit.motion){
        const turn=hit.motion==='turn';
        pointer.gesture={hit,x:e.clientX,y:e.clientY,fired:false,
          steps:turn?dialDetents(22,7):null,reverse:turn&&e.shiftKey};
        canvas.style.cursor=turn?'ew-resize':'grabbing';
      }
      else hit.press(0);
      canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});claim(e);return;
    }
    const hold = acquire(pointer, hit);
    if (!hold) return;
    camera.getWorldDirection(viewDirection);
    hold.depth = translation.subVectors(hold.contact, raycaster.ray.origin).dot(viewDirection);
    hold.yaw = 0;
    hold.clickOrigin = new Vector2(e.clientX,e.clientY);
    pointer.pointerId = e.pointerId;
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
    claim(e);
    dragMouse();
  }, {capture:true});
  listen(canvas, 'pointermove', e => {
    if (renderer.xr.isPresenting || (pointer.hold && pointer.pointerId !== e.pointerId)) return;
    setPointer(e);
    if(pointer.commandId===e.pointerId){
      const gesture=pointer.gesture;
      if(gesture&&!gesture.stopped&&(!gesture.fired||gesture.steps)){
        const locked=document.pointerLockElement===canvas;
        const dx=locked?e.movementX||0:e.clientX-gesture.x;
        const dy=locked?e.movementY||0:e.clientY-gesture.y;
        gesture.x=e.clientX;gesture.y=e.clientY;
        if(gesture.steps){
          const count=gesture.steps(dx-dy);
          if(count)operate(gesture,0,count);
        }else{
          gesture.dx=(gesture.dx||0)+dx;
          gesture.dy=(gesture.dy||0)+dy;
          if(Math.hypot(gesture.dx,gesture.dy)>=7)operate(gesture,0,gesture.hit.directional&&gesture.dx-gesture.dy<0?-1:1);
        }
      }
      claim(e);return;
    }
    if (pointer.hold) {
      checkClick(e);
      claim(e);
      dragMouse();
    } else if (e.buttons && !document.pointerLockElement) {
      pointer.inside = false;
      pointer.indicator.hide();
      canvas.style.cursor = previousCursor;
    }
  }, {capture:true});
  listen(canvas,'pointerenter',e=>{if(e.pointerType!=='touch')setPointer(e);});
  listen(canvas, 'pointerleave', () => {
    pointer.inside = false;
    if (!pointer.hold) {
      pointer.indicator.hide();
      canvas.style.cursor = previousCursor;
    }
  });
  listen(canvas, 'pointerup', e => {
    if(e.pointerType!=='touch')setPointer(e);
    if(pointer.commandId===e.pointerId) {
      if(pointer.gesture&&!pointer.gesture.fired&&!pointer.gesture.stopped)pointer.gesture.hit.press(0,pointer.gesture.reverse);
      pointer.gesture=null;instruments?.release(0);pointer.commandId=null;
      if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      pointer.indicator.hide();pointer.inside=e.pointerType!=='touch';
      canvas.style.cursor=previousCursor;lastHover=-Infinity;
      claim(e);return;
    }
    if (!pointer.hold || pointer.pointerId !== e.pointerId) return;
    setPointer(e);
    if (e.pointerType === 'touch') pointer.inside = false;
    checkClick(e);
    dragMouse();
    if (pointer.hold.clickOrigin && pointer.hold.action.toggle) {
      pointer.hold.action.toggle();pointer.hold.toggled=true;
    }
    finish(pointer);
    claim(e);
  }, {capture:true});
  for (const event of ['pointercancel', 'lostpointercapture']) {
    listen(canvas, event, e => {
      if(pointer.commandId===e.pointerId){
        pointer.gesture=null;instruments?.release(0,true);pointer.commandId=null;
        pointer.indicator.hide();canvas.style.cursor=previousCursor;lastHover=-Infinity;
      }
      if (pointer.pointerId === e.pointerId) finish(pointer, true);
    });
  }
  listen(canvas, 'wheel', e => {
    if (!pointer.hold) return;
    claim(e);
    pointer.hold.clickOrigin=null;
    const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1);
    pointer.hold.depth = Math.min(REACH, Math.max(.18, pointer.hold.depth * Math.exp(Math.max(-1, Math.min(1, pixels * .0018)))));
    dragMouse();
  }, {capture:true, passive:false});
  listen(canvas, 'keydown', e => {
    if (pointer.commandId!=null&&e.code==='Escape'){finishAll(true);claim(e);return;}
    if (!pointer.hold) return;
    if (e.code === 'Escape') {
      finish(pointer, true);
    } else if (e.code === 'KeyQ' || e.code === 'KeyE') {
      pointer.hold.clickOrigin=null;
      pointer.hold.yaw += (e.code === 'KeyQ' ? 1 : -1) * Math.PI / 18;
      dragMouse();
    } else return;
    claim(e);
  }, {capture:true});
  listen(canvas, 'dblclick', e => {
    setPointer(e);
    if (aimMouse() && pick(wholeStation())) claim(e);
  }, {capture:true});

  function tracked(hand, optical = !!hand.source?.hand) {
    return hand.controller.visible &&
      (!optical || (hand.handSpace?.visible && hand.handSpace.joints?.wrist?.visible));
  }
  function dragHand(hand) {
    const hold = hand.hold;
    // Also runs on squeezeend. Tracking can vanish between the last frame
    // and a release with no explicit loss flag. Never apply that final pose.
    if (hold.hit.beginMove && !tracked(hand, hold.optical)) {
      finish(hand, true);
      return;
    }
    aimHand(hand);
    relative.multiplyMatrices(hand.controller.matrixWorld, hold.inverseHand);
    desired.multiplyMatrices(relative, hold.initial);
    point.copy(hold.contact).applyMatrix4(relative);
    showHeld(hand);
  }
  function endGripCommand(hand,cancelled){
    const held=hand.command;
    if(!held)return;
    hand.command=null;
    if(held.fired)instruments.release(hands.indexOf(hand),cancelled);
    hand.indicator.hide();lastHover=-Infinity;
  }
  // A trigger and the side grip share one instrument input slot per hand.
  // Only the gesture which opened a press may release that slot.
  function endTrigger(hand, cancelled) {
    if (!hand.trigger) return;
    hand.trigger = false;
    instruments?.release(hands.indexOf(hand), cancelled);
    lastHover = -Infinity;
  }
  for (const hand of hands) {
    const controller = hand.controller;
    listenThree(controller, 'connected', e => { hand.source = e.data; });
    listenThree(controller, 'selectend', e => endTrigger(hand, !!e.lost || !tracked(hand)));
    listenThree(controller, 'disconnected', () => {
      endTrigger(hand,true);
      endGripCommand(hand,true);finish(hand, true);
      hand.source = null;
      hand.restorePressed = false;
      hand.hit = null;
      hand.indicator.hide();
    });
    listenThree(controller, 'squeezestart', e => {
      if (e.data?.hand && !e.optical) return;
      if (e.data) hand.source = e.data;
      if (!renderer.xr.isPresenting || !controller.visible || hand.hold || hand.command || hand.trigger || handBlocked(controller)) return;
      aimHand(hand);
      const hit = pick(wholeStation(),false,hands.indexOf(hand));
      if(hit?.fixtureAction){hit.fixtureAction(hands.indexOf(hand));return;}
      if(hit?.physical){
        hit.prepare?.();
        hand.command={hit,movement:startInstrumentGesture(controllers[hands.indexOf(hand)],e.optical),fired:false};
        if(!hit.motion&&!hit.prepare)operate(hand.command,hands.indexOf(hand),1,hand);
        return;
      }
      const other = hands.find(h => h !== hand && h.hold && !h.hold.hit.partId && !h.hold.hit.beginMove && !hit?.command && h.hold.hit.id === hit?.id);
      if (other) {
        const hold = other.hold;
        hand.hold = hold;
        pair = {hands:[other, hand], hold, update:twoHandTransform(other.controller, controller, hold.lastDesired, !!hold.hit.mass)};
        announce('Two-hand grip. Move both hands together or turn them around the instrument.');
        return;
      }
      const hold = acquire(hand, hit);
      if (hold) {
        if (hit.beginMove) hold.optical = !!e.optical;
        if (hold.hit.mass) {
          const strength = Math.min(.38,.10 + .22*hold.hit.mass.kg/MAX_LIFT_KG);
          feedbackPulse(hand.source,strength,35);
        }
        hold.inverseHand = controller.matrixWorld.clone().invert();
        dragHand(hand);
      }
    });
    listenThree(controller, 'squeezeend', e => {
      if (e.data?.hand && !e.optical) return;
      if(hand.command){endGripCommand(hand,!!e.lost);return;}
      if (e.lost) { finish(hand, true); return; }
      if (hand.hold) {
        if (!pair) dragHand(hand);
        finish(hand);
      }
    });
  }
  function finishAll(cancel) {
    for(const hand of hands){hand.trigger=false;endGripCommand(hand,true);}
    instruments?.release(0,true);instruments?.release(1,true);pointer.gesture=null;
    const commandId=pointer.commandId;pointer.commandId=null;
    if(commandId!=null&&canvas.hasPointerCapture(commandId))canvas.releasePointerCapture(commandId);
    finish(pointer, cancel);
    pointer.inside = false;
    pointer.indicator.hide();
    canvas.style.cursor = previousCursor;
    for (const hand of hands) {
      finish(hand, cancel);
      hand.hit = null;
      hand.indicator.hide();
    }
  }
  listen(window, 'blur', () => finishAll(true));
  listen(document, 'visibilitychange', () => { if (document.hidden) finishAll(true); });
  listenThree(renderer.xr, 'sessionstart', () => finishAll(true));
  listenThree(renderer.xr, 'sessionend', () => finishAll(false));
  return {
    update(time = performance.now(), axes) {
      if (disposed) return;
      if (!enabled()) {
        if (pointer.inside) canvas.style.cursor = previousCursor;
        pointer.indicator.hide();
        for (const hand of hands) {hand.hit=null;hand.indicator.hide();}
        lastHover=-Infinity;
        return;
      }
      const refresh = time - lastHover >= HOVER_INTERVAL || time < lastHover;
      if (refresh) lastHover = time;
      if (renderer.xr.isPresenting) {
        if (pair) {
          const hand = pair.hands[0];
          aimHand(hand);
          desired.copy(pair.update(axes));
          point.copy(pair.hold.localContact).applyMatrix4(desired);
          showHeld(hand);
          pair.hands[1].indicator.hide();
        }
        for (const [i, hand] of hands.entries()) {
          const restore = !!hand.source?.gamepad?.buttons?.[5]?.pressed;
          if (restore && !hand.restorePressed) {
            if(hand.trigger)endTrigger(hand,true);
            else if(hand.command)endGripCommand(hand,true);
            else if (hand.hold) finish(hand, true);
            else if (lastReleased && targets.reset(lastReleased.id)) {
              announce('Reset ' + lastReleased.label + '.');
              lastReleased = null;
            }
          }
          hand.restorePressed = restore;
          if(hand.trigger && !tracked(hand))endTrigger(hand,true);
          if(hand.command){
            const held=hand.command;
            if(!held.movement.tracked()){endGripCommand(hand,true);continue;}
            aimHand(hand);
            if(!held.stopped){
              const count=held.hit.motion==='turn'?held.movement.turn():
                held.fired?0:held.movement.pull(held.hit.directional,held.hit.prepare);
              if(count)operate(held,i,count,hand);
            }
            hand.indicator.show(held.hit.point,held.hit.distance,held.hit.caption,true,raycaster.ray.direction);
          }else if (hand.hold) {
            if (!pair) dragHand(hand);
          } else if (!hand.controller.visible || controllers[i].aiming || handBlocked(hand.controller)) {
            hand.hit = null;
            hand.indicator.hide();
          } else {
            aimHand(hand);
            if (refresh) hand.hit = pick(wholeStation(), true,i);
            if (hand.hit) {
              hand.indicator.show(hand.hit.point, hand.hit.distance, hand.hit.caption, false, raycaster.ray.direction);
            } else hand.indicator.hide();
          }
        }
      } else if(pointer.gesture){
        const hit=pointer.gesture.hit;
        if(aimMouse())pointer.indicator.show(hit.point,hit.distance,hit.caption,true,raycaster.ray.direction,pointer);
      } else if (pointer.hold) {
        dragMouse();
      } else if (refresh && (pointer.inside || document.pointerLockElement === canvas) && aimMouse()) {
        const hit = pick(wholeStation(), true);
        if (hit) pointer.indicator.show(hit.point, hit.distance, hit.caption, false, raycaster.ray.direction, pointer);
        else pointer.indicator.hide();
        canvas.style.cursor = hit ? 'pointer' : previousCursor;
      }
    },
    activate(ray,index=0) {
      if (!enabled() || wholeStation() || patchMode()) return false;
      const hand=hands[index];
      if (hand?.hold || hand?.command || hand?.trigger) return true;
      const hit=pickTarget(ray,false,false,index);
      if(hit?.command){
        // A panel action can synchronously open a menu and cancel all input.
        if(hand && renderer.xr.isPresenting)hand.trigger=true;
        const accepted=hit.press(index);
        if(hand && accepted===false)hand.trigger=false;
        if(hit.physical&&!hit.prepare&&accepted!==false)feedbackPulse(hands[index]?.source);
        lastHover=-Infinity;return true;
      }
      if (!hit?.jointType) return false;
      const action=targets.begin(hit);
      if (action?.toggle) {
        action.toggle();action.release();lastReleased=hit;
        lastHover=-Infinity;announce('Operated '+hit.label+'.');
      } else action?.cancel();
      return true;
    },
    get pointerHeld() { return !!pointer.hold || pointer.commandId!=null; },
    get twoHanded() { return !!pair; },
    isHolding(controller) { return hands.some(hand=>hand.controller===controller&&(hand.hold||hand.command||hand.trigger)); },
    releaseAll() { finishAll(false); },
    cancelAll() { finishAll(true); },
    dispose() {
      if (disposed) return;
      disposed = true;
      finishAll(true);
      abort.abort();
      for (const off of disposers) off();
      for (const {indicator} of [pointer, ...hands]) indicator.dispose();
    }
  };
}
