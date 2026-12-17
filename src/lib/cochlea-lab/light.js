import * as THREE from 'three';

export default function lightRig(scene) {
  const T = THREE;
  const sky = new T.HemisphereLight(0xfff9ed, 0xa2a7b8, 1.25);
  scene.add(sky);
  const lights = [
    new T.DirectionalLight(0xffedd4, 2.08),
    new T.DirectionalLight(0xd9f1ff, 0.79),
    new T.DirectionalLight(0xb9f5ff, 2.45),
  ];
  scene.add(...lights);
  return (camera) => {
    const q = camera.quaternion;
    lights[0].position.set(-4, 7, 4).applyQuaternion(q);
    lights[1].position.set(4, -2, 4).applyQuaternion(q);
    lights[2].position.set(2, 3, -5).applyQuaternion(q);
  };
}
