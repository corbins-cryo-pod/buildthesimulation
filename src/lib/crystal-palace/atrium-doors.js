// The four Blender leaves are exported around their hinges. Evaluate the two
// entrances separately so either desktop or tracked headset approach opens a pair.
export function createAtriumDoors(architecture) {
  const pairs = new Map();
  architecture.traverse(leaf => {
    const {vaultDoor, vaultDoorPair} = leaf.userData;
    if (vaultDoor !== 1 && vaultDoor !== -1) return;
    if (!pairs.has(vaultDoorPair)) pairs.set(vaultDoorPair, []);
    pairs.get(vaultDoorPair).push(leaf);
  });
  return (eye, dt) => {
    let changed = false;
    for (const leaves of pairs.values()) {
      const near = eye.y < 3.2 && leaves.some(leaf =>
        Math.hypot(eye.x - leaf.position.x, eye.z - leaf.position.z) < 2.05);
      for (const leaf of leaves) {
        const target = near ? leaf.userData.vaultDoor * 1.53 : 0;
        const step = Math.min(Math.abs(target - leaf.rotation.y), dt * 2.9);
        if (step > 0) {
          leaf.rotation.y += Math.sign(target - leaf.rotation.y) * step;
          changed = true;
        }
      }
    }
    return changed;
  };
}
