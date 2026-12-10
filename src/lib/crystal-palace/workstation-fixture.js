import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const x = -7.9, z = 5.1, yaw = .34;
export const deskFootprint = [x,z,.81,.405,yaw,.80,0];
export const deskView = {id:'workstation', label:'West aisle internet workstation',
  x:x+1.14*Math.sin(yaw), y:0, z:z+1.14*Math.cos(yaw), yaw, pitch:-.20};

export function makeWorkstation(display) {
  const group = new THREE.Group();
  group.name = 'West aisle internet workstation';
  group.position.set(x,0,z); group.rotation.y = yaw;
  const finish = (color,metalness,roughness) => new THREE.MeshStandardMaterial({color,metalness,roughness});
  const steel = finish(0xb3b4ad,.76,.29), brass = finish(0xb49a67,.68,.36);
  const graphite = finish(0x252a29,.23,.41), enamel = finish(0x505956,.33,.38), ivory = finish(0xefe4c8,.07,.42);
  function solid(w,h,d,r,mat,x,y,z) {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,r),mat);
    mesh.position.set(x,y,z); group.add(mesh); return mesh;
  }
  solid(1.62,.069,.81,.034,steel,0,.765,0);
  solid(1.56,.052,.75,.024,graphite,0,.713,0);
  for (const side of [-1,1]) {
    solid(.26,.65,.55,.034,enamel,side*.60,.365,-.035);
    solid(.31,.056,.60,.023,graphite,side*.60,.040,-.035);
    for (const h of [.28,.49,.615]) {
      solid(.224,.009,.011,.002,graphite,side*.60,h,.241);
      solid(.11,.012,.030,.005,steel,side*.60,h-.031,.251);
    }
  }
  solid(.45,.037,.28,.017,steel,0,.818,-.14);
  solid(.15,.27,.11,.021,graphite,0,.95,-.19);
  solid(1.20,.75,.18,.055,enamel,0,1.365,-.188);
  solid(1.175,.728,.021,.009,brass,0,1.365,-.096);
  solid(1.157,.714,.022,.010,graphite,0,1.365,-.082);
  const map = new THREE.CanvasTexture(display);
  map.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.1,.66),new THREE.MeshBasicMaterial({map,toneMapped:false}));
  screen.position.set(0,1.383,-.069); group.add(screen);
  solid(.70,.045,.215,.02,enamel,-.032,.826,.208);
  const cap = new THREE.InstancedMesh(new RoundedBoxGeometry(.038,.014,.031,1,.005),ivory,52);
  const m = new THREE.Matrix4();
  let i=0;
  for(let row=0;row<4;row++) for(let col=0;col<13;col++)
    cap.setMatrixAt(i++,m.makeTranslation(-.314+col*.045+row*.003,.855,.139+row*.041));
  group.add(cap);
  solid(.145,.014,.028,.005,brass,-.035,.855,.298);
  solid(.081,.037,.125,.017,ivory,.409,.821,.213);
  group.updateMatrixWorld(true);
  return {group, screen, map};
}

export function pickWorkstation(fixture, ray, blocked) {
  if (!fixture) return null;
  const hit = ray.intersectObject(fixture.screen)[0];
  if (!hit || hit.distance>4 || blocked?.(ray.ray.origin,ray.ray.direction,hit.distance-.005)) return null;
  return {x:hit.uv.x*1000,y:(1-hit.uv.y)*600};
}
