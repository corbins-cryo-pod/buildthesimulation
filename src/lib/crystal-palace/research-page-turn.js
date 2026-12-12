import * as THREE from 'three';

// Snapshot one sheet on pickup. The panel underneath shows the destination.
// Only the bend, shading and progress bar change as the hand moves.
export function createPageTurn(frame, canvas, scale) {
  const x = 30, y = 198, w = 1220, h = 504;
  const sheet = document.createElement('canvas');
  sheet.width = w;
  sheet.height = h;
  const texture = new THREE.CanvasTexture(sheet);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  const width = w * scale;
  const paper = new THREE.PlaneGeometry(width, h * scale, 88, 1);
  const {position, uv} = paper.attributes;
  const shading = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  paper.setAttribute('color', shading);
  position.setUsage(THREE.DynamicDrawUsage);
  shading.setUsage(THREE.DynamicDrawUsage);
  function layer(name, geometry, options, order) {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false, ...options
    }));
    mesh.name = name;
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    frame.add(mesh);
    return mesh;
  }
  const print = layer('Turning page', paper, {map: texture, vertexColors: true}, 2053);
  const back = layer('Page reverse', paper, {
    side: THREE.BackSide, vertexColors: true, color: '#e6d6b6'
  }, 2054);
  const bar = layer('Page turn progress', new THREE.PlaneGeometry(width, 12 * scale), {}, 2055);
  print.position.y = back.position.y = (canvas.height / 2 - y - h / 2) * scale;
  bar.position.y = (canvas.height / 2 - 710) * scale;
  const start = new THREE.Vector3(), inward = new THREE.Vector3(), hand = new THREE.Vector3();
  let step;
  function begin(direction, space) {
    step = direction;
    space.getWorldPosition(start);
    inward.set(-step, 0, 0).transformDirection(frame.matrixWorld);
    sheet.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h);
    texture.needsUpdate = true;
    print.visible = back.visible = bar.visible = true;
    update(space);
  }
  function update(space) {
    // Travel is in metres regardless of panel size. The release decision
    // uses the current hand position, so reversing the gesture undoes it.
    const travel = space.getWorldPosition(hand).sub(start).dot(inward);
    const t = THREE.MathUtils.clamp(travel / .22, 0, 1);
    const ready = t >= .5;
    bar.material.color.set(ready ? '#57e9b2' : '#8e5420');
    bar.scale.x = Math.max(.02, t);
    bar.position.x = step * width * (1 - bar.scale.x) / 2;
    // A moving cylindrical crease, with the far edge tucked at the spine.
    // The opposite winding shows plain paper instead of mirrored print.
    const radius = .037;
    for (let i = 0; i < position.count; i++) {
      const u = step > 0 ? uv.getX(i) : 1 - uv.getX(i);
      const crease = width * (1 - t) - radius * t * (1.1 + .4 * uv.getY(i));
      const s = width * u - crease;
      const angle = THREE.MathUtils.clamp(s / radius, 0, Math.PI);
      const along = s <= 0 ? width * u :
        Math.max(0, crease + radius * Math.sin(angle) - Math.max(0, s - radius * Math.PI));
      position.setX(i, step * (along - width / 2));
      position.setZ(i, .001 + radius * (1 - Math.cos(angle)));
      const value = 1 - .38 * Math.sin(angle);
      shading.setXYZ(i, value, value, value);
    }
    position.needsUpdate = shading.needsUpdate = true;
    return ready;
  }
  function hide() { print.visible = back.visible = bar.visible = false; }
  function dispose() {
    for (const mesh of [print, back, bar]) {
      mesh.removeFromParent();
      mesh.material.dispose();
    }
    paper.dispose();
    bar.geometry.dispose();
    texture.dispose();
  }
  return {begin, update, hide, dispose};
}
