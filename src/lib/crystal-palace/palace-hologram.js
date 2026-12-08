import * as THREE from 'three';
import {projectorHome, projectorSize} from './hologram-station.js';
import {createHologramGrip,clampHologramSize} from './hologram-grip.js';
import {disposeHologramContent,hologramSubjects, loadHologramSpecimen} from './hologram-specimens.js';

export function createPalaceHologram({scene, makeRoom, disposeModel, getView, loadSpecimen = loadHologramSpecimen}) {
  const root = new THREE.Group(), bounds = new THREE.Box3();
  root.name = 'Laboratory hologram';
  root.visible = false;
  scene.add(root);
  const grip = createHologramGrip(root, bounds);
  const size = new THREE.Vector3(), center = new THREE.Vector3(), forward = new THREE.Vector3();
  let subject = null, room = null, job = null, message = '';

  function cancelLoad() {
    job?.abort();
    job = null;
  }
  function removeContent() {
    grip.clear();
    room?.detachSharedMeshes();
    room = null;
    for (const item of [...root.children]) {
      item.removeFromParent();
      disposeHologramContent(item.children[0],disposeModel);
    }
    root.visible = false;
    subject = null;
    bounds.makeEmpty();
  }
  function dock() {
    grip.clear();
    root.position.copy(projectorHome);
    root.quaternion.identity();
    root.scale.setScalar(projectorSize);
    root.updateMatrixWorld(true);
  }
  function recall() {
    grip.clear();
    const {eye, direction} = getView();
    forward.set(direction.x, 0, direction.z);
    if (forward.lengthSq() < .0001) forward.set(0,0,-1);
    forward.normalize();
    root.position.copy(eye).addScaledVector(forward, .63);
    root.position.y -= .22;
    root.rotation.set(0, Math.atan2(-forward.x, -forward.z), 0);
    root.scale.setScalar(.48);
    root.updateMatrixWorld(true);
  }
  async function show(id, stillWanted = () => true, entry) {
    if (!Object.hasOwn(hologramSubjects, id) && (!entry || entry.id!==id)) return false;
    cancelLoad();
    message = '';
    if (subject === id) { dock(); return true; }
    const request = new AbortController();
    job = request;
    let nextRoom, content;
    try {
      if (id === 'room') {
        nextRoom = makeRoom();
        content = nextRoom.root;
      } else content = await loadSpecimen(id, request.signal,entry);
      if (request.signal.aborted || !stillWanted()) { disposeHologramContent(content,disposeModel); return false; }
      const box = new THREE.Box3().setFromObject(content);
      box.getSize(size);
      const extent = Math.max(size.x, size.y, size.z);
      if (!(extent > 0 && Number.isFinite(extent))) throw Error('Empty model');
      removeContent();
      room = nextRoom;
      const holder = new THREE.Group();
      holder.scale.setScalar(1 / extent);
      holder.position.copy(box.getCenter(center)).multiplyScalar(-1 / extent);
      holder.add(content);
      root.add(holder);
      holder.updateMatrix();
      bounds.copy(box).applyMatrix4(holder.matrix);
      subject = id;
      dock();
      root.visible = true;
      return true;
    } catch {
      if (content && !content.parent) disposeHologramContent(content,disposeModel);
      if (!request.signal.aborted) message = 'Could not load ' + (entry?.label??hologramSubjects[id][0]) + '. Select it to retry.';
      return false;
    } finally {
      if (job === request) job = null;
    }
  }
  function hide() { cancelLoad(); removeContent(); message = ''; }
  return {
    root, grip, show, hide, cancelLoad,
    get subject() { return subject; },
    get message() { return message; },
    adjust(action) {
      if(!root.visible)return;
      cancelLoad();grip.clear();
      switch(action){
        case 'smaller':root.scale.setScalar(clampHologramSize(root.scale.x/1.35));break;
        case 'larger':root.scale.setScalar(clampHologramSize(root.scale.x*1.35));break;
        case 'left':root.rotateOnWorldAxis(THREE.Object3D.DEFAULT_UP,Math.PI/8);break;
        case 'right':root.rotateOnWorldAxis(THREE.Object3D.DEFAULT_UP,-Math.PI/8);break;
        case 'up':root.position.y+=.15;break;
        case 'down':root.position.y-=.15;break;
      }
      root.updateMatrixWorld(true);
    },
    suspend(active) { cancelLoad(); grip.clear(); root.visible = !!subject && !active; },
    dock() { cancelLoad(); if (subject) dock(); },
    recall() { cancelLoad(); if (subject) recall(); },
    update(eye, direction, floorY) {
      if (!root.visible) return;
      grip.update();
      room?.update(eye, direction, floorY);
    },
    stationMoved(id, delta) { room?.stationMoved(id, delta); },
    dispose() { hide(); root.removeFromParent(); }
  };
}
