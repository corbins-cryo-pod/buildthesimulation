import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createAvatarHand} from './avatar-hand.js';
import {availableHand} from './xr-hand-input.js';
import {createAvatarRig} from './avatar-rig.js';

export const AVATARS = Object.freeze({male:'Male', female:'Female', none:'No avatar'});
export const avatarModels = Object.freeze({male:'male.glb', female:'female.glb'});
const key = 'crystal-palace.avatar.v1';
export function avatarChoice(value) { return value === 'none' || (Object.hasOwn(avatarModels, value) && avatarModels[value]) ? value : 'male'; }

export function createPalaceAvatar({scene, base, disposeModel, onChange}) {
  let choice = 'male';
  try { choice = avatarChoice(localStorage.getItem(key)); } catch {}
  let rig = null, pending = null, disposed = false, preview = false, error = '', calibrated = null;
  let currentEyeHeight = 1.62, inXR = false;
  const loader = new GLTFLoader(), forward = new THREE.Vector3(0, 0, -1);
  const grips = {left:null, right:null};
  const sides = ['left','right'], gloves = {}, inputs = {};
  const loadingHands = new Set(), failedHands = new Set(), handRequest = new AbortController();
  async function loadHand(side) {
    loadingHands.add(side);
    let gltf;
    try {
      const url = new URL('avatars/webxr-hands/'+side+'.glb', base);
      const response = await fetch(url, {signal:handRequest.signal});
      if (!response.ok) throw new Error('Hand model unavailable');
      gltf = await loader.parseAsync(await response.arrayBuffer(), '');
      if (disposed) { disposeModel(gltf.scene); return; }
      const glove = createAvatarHand(gltf, side);
      scene.add(glove.root);
      gloves[side] = glove;
    } catch {
      if (gltf) disposeModel(gltf.scene);
      failedHands.add(side);
      // Keep the avatar's original hand. A new session or avatar choice retries.
    } finally {
      loadingHands.delete(side);
    }
  }
  const pose = {gloves,eye:null, forward, eyeHeight:1.62, floorY:0, preview:false, grips, dt:0};
  function release() {
    if (!rig) return;
    rig.root.removeFromParent();
    rig.dispose();
    disposeModel(rig.root);
    rig = null;
  }
  function load() {
    if (choice === 'none' || disposed || rig || pending || error) return;
    const name = choice, job = new AbortController();
    pending = job;
    const url = new URL('avatars/'+avatarModels[name], base);
    (async () => {
      let gltf;
      try {
        const response = await fetch(url, {signal:job.signal});
        if (!response.ok) throw new Error('Could not load avatar');
        const bytes = await response.arrayBuffer();
        if (job.signal.aborted) return;
        gltf = await loader.parseAsync(bytes, '');
        if (job.signal.aborted) { disposeModel(gltf.scene); return; }
        rig = createAvatarRig(gltf);
        rig.root.name = AVATARS[name]+' visitor avatar';
        rig.root.visible = false;
        scene.add(rig.root);
      } catch {
        if (!job.signal.aborted) {
          if (gltf) disposeModel(gltf.scene);
          error = 'Could not load the '+name+' avatar. Select it again to retry.';
        }
      } finally {
        if (pending === job) { pending = null; onChange(); }
      }
    })();
  }
  return {
    prepare: load,
    get projectionRig() { return rig; },
    get projectionHands() { return gloves; },
    state() { return {choice, preview, loaded:!!rig, femaleAvailable:!!avatarModels.female, message:error || (pending?'Loading '+AVATARS[choice]+' avatar…':'')}; },
    select(value) {
      if (avatarChoice(value) !== value) return;
      if (choice !== value) {
        pending?.abort(); pending = null; release();
        choice = value;
        if (value === 'none') preview = false;
        try { localStorage.setItem(key, choice); } catch {}
      }
      error = ''; failedHands.clear();
      load();
      onChange();
    },
    togglePreview() {
      if (rig) preview = !preview;
      return preview;
    },
    calibrate() {
      if (inXR && currentEyeHeight > .6 && currentEyeHeight < 2.5) calibrated = currentEyeHeight;
    },
    sessionChange() { preview = false; calibrated = null; failedHands.clear(); },
    update(eye, direction, floorY, controllers, dt, xr, posture='tracked') {
      inXR = xr;
      currentEyeHeight = eye.y - floorY;
      if (xr && posture==='tracked' && calibrated === null && currentEyeHeight > .6 && currentEyeHeight < 2.5) calibrated = currentEyeHeight;
      if (Math.hypot(direction.x,direction.z) > .05) forward.set(direction.x,0,direction.z).normalize();
      for (const side of sides) {
        const input = inputs[side] = xr ? availableHand(controllers, side) : null;
        if ((rig || input?.source?.hand) && !gloves[side] && !loadingHands.has(side) && !failedHands.has(side)) loadHand(side);
        grips[side] = gloves[side]?.locate(input) ?? (input?.source?.hand ? input.handSpace.joints.wrist : input?.grip);
      }
      pose.eye = eye; pose.floorY = floorY; pose.dt = dt;
      pose.seated=posture==='seated';
      pose.eyeHeight=posture==='tracked' && xr ? calibrated ?? 1.62 : 1.64; pose.preview = preview;
      if (rig) { rig.update(pose); rig.root.visible = true; }
      for (const side of sides) {
        const input = inputs[side];
        const socket = rig?.sockets[side] ?? (input?.source?.hand ? grips[side] : null);
        gloves[side]?.draw(socket, input);
      }
    },
    dispose() {
      disposed = true;
      handRequest.abort();
      for (const glove of Object.values(gloves)) {
        glove.root.removeFromParent();
        glove.root.getObjectByProperty('isSkinnedMesh', true).skeleton.dispose();
        disposeModel(glove.root);
      }
      pending?.abort(); pending = null; release();
    }
  };
}
