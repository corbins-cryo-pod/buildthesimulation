import { DynamicDrawUsage, Frustum, Matrix4, Sphere } from 'three';

// A hidden frame may leave a range pending. Merge it now so an invisible
// batch cannot accumulate an unbounded list while the visitor turns.
function upload(attribute, first, last) {
  const start = first * attribute.itemSize, end = (last + 1) * attribute.itemSize;
  const pending = attribute.updateRanges[0];
  if (pending) {
    const endPending = pending.start + pending.count;
    pending.start = Math.min(pending.start, start);
    pending.count = Math.max(endPending, end) - pending.start;
  } else {
    attribute.addUpdateRange(start, end - start);
  }
  attribute.needsUpdate = true;
}

// The static planting stretches around the entire building. A single sphere
// for a whole batch almost always intersects the view, even when most of its
// leaves are behind the visitor. Test individual bounds without splitting
// batches or dropping distant geometry.
export function createPlantVisibility(...groups) {
  const batches = [], transform = new Matrix4();
  function register(mesh) {
    if (!mesh.isInstancedMesh || !mesh.count || mesh.castShadow) return;
    // Keep the full batch bound for Three's own culling, even when a later
    // view uses only a subset. The input matrices here are static TRS.
    if (!mesh.boundingSphere) mesh.computeBoundingSphere();
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    const spheres = [], slots = new Uint32Array(mesh.count);
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, transform);
      spheres.push(new Sphere().copy(mesh.geometry.boundingSphere)
        .applyMatrix4(transform).applyMatrix4(mesh.matrixWorld));
      slots[i] = i;
    }
    const matrices = mesh.instanceMatrix.array.slice();
    const colors = mesh.instanceColor?.array.slice();
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.instanceColor?.setUsage(DynamicDrawUsage);
    batches.push({ mesh, matrices, colors, spheres, slots });
  }
  for (const group of groups) {
    if (!group) continue;
    group.updateWorldMatrix(true, true);
    group.traverse(register);
  }

  const views = [], projection = new Matrix4();
  let previousCount = 0;
  return function update(camera) {
    const eyes = camera?.isArrayCamera ? camera.cameras : null;
    const viewCount = eyes ? eyes.length : camera ? 1 : 0;
    let moved = previousCount !== viewCount;
    previousCount = viewCount;
    for (let i = 0; i < viewCount; i++) {
      const eye = eyes ? eyes[i] : camera;
      const view = views[i] ??= { frustum: new Frustum(), matrix: new Matrix4() };
      projection.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
      if (view.matrix.equals(projection) && view.system === eye.coordinateSystem &&
          view.reversed === eye.reversedDepth) continue;
      view.matrix.copy(projection);
      view.system = eye.coordinateSystem;
      view.reversed = eye.reversedDepth;
      view.frustum.setFromProjectionMatrix(projection, view.system, view.reversed);
      moved = true;
    }
    if (!moved) return;

    for (const { mesh, matrices, colors, spheres, slots } of batches) {
      let count = 0, first = slots.length, last = -1;
      for (let i = 0; i < spheres.length; i++) {
        // A missing view restores the full planting. In XR either eye can
        // keep a blade, including one that only grazes a peripheral plane.
        let visible = !viewCount;
        for (let j = 0; j < viewCount && !visible; j++) {
          visible = views[j].frustum.intersectsSphere(spheres[i]);
        }
        if (!visible) continue;
        const dest = count++;
        if (slots[dest] === i) continue;
        slots[dest] = i;
        first = Math.min(first, dest);
        last = dest;
        for (let k = 0; k < 16; k++) mesh.instanceMatrix.array[dest*16+k] = matrices[i*16+k];
        if (colors) for (let k = 0; k < 3; k++) mesh.instanceColor.array[dest*3+k] = colors[i*3+k];
      }
      mesh.count = count;
      if (last < first) continue;
      upload(mesh.instanceMatrix, first, last);
      if (colors) upload(mesh.instanceColor, first, last);
    }
  };
}
