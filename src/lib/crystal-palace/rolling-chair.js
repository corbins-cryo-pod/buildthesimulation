import {BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Vector3} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const up = new Vector3(0, 1, 0);
export const chairRadius = .34;
const drag = .33, topSpeed = 1.65;

function chairModel() {
  const root = new Group();
  root.name = 'Rolling laboratory chair';
  const steel = new MeshStandardMaterial({color:0xb0b1a7,metalness:.75,roughness:.31});
  const vinyl = new MeshStandardMaterial({color:0x384f49,roughness:.61});
  const rubber = new MeshStandardMaterial({color:0x282b29,roughness:.87});
  const parts = new Map();
  function part(geometry, material, x, y, z, yaw=0, roll=0) {
    geometry.rotateZ(roll).rotateY(yaw).translate(x,y,z);
    if (!parts.has(material)) parts.set(material, []);
    // Rounded boxes and cylinders use different index conventions.
    const surface = geometry.index ? geometry.toNonIndexed() : geometry;
    if (surface !== geometry) geometry.dispose();
    parts.get(material).push(surface);
  }
  part(new RoundedBoxGeometry(.44,.082,.42,3,.04),vinyl,0,.46,0);
  part(new RoundedBoxGeometry(.43,.26,.065,3,.032),vinyl,0,.75,.19);
  part(new BoxGeometry(.052,.37,.035),steel,0,.588,.205);
  part(new CylinderGeometry(.038,.051,.31,14),steel,0,.273,0);
  for(let i=0;i<5;i++){
    const angle=i*Math.PI*2/5, x=Math.sin(angle), z=Math.cos(angle);
    part(new BoxGeometry(.043,.032,.26),steel,.14*x,.111,.14*z,angle);
    part(new CylinderGeometry(.023,.023,.061,8),steel,.268*x,.078,.268*z);
    part(new CylinderGeometry(.047,.047,.058,12),rubber,.274*x,.047,.274*z,angle,Math.PI/2);
  }
  for(const [mat,geometries] of parts){
    const mesh=new Mesh(mergeGeometries(geometries),mat);
    mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
    geometries.forEach(g=>g.dispose());
  }
  return root;
}

export function createRollingChairs(scene) {
  const template=chairModel(), chairs=[], hands=new Map();
  const velocity=new Vector3(), stroke=new Vector3(), position=new Vector3(), previous=new Vector3();
  let occupied=null;
  function stop(){hands.clear();velocity.set(0,0,0);}
  function contact(hand, nav){
    hand.getWorldPosition(position);
    return nav.touchesSupport(position,.12);
  }
  return {
    get riding(){return !!occupied;},
    add(point,yaw=0){
      const chair=template.clone();
      chair.position.set(point.x,point.y,point.z);chair.rotation.y=yaw;
      chairs.push(chair);scene.add(chair);chair.updateMatrixWorld(true);return chair;
    },
    nearest(feet){
      return chairs.filter(c=>c.visible&&Math.abs(c.position.y-feet.y)<.2)
        .sort((a,b)=>a.position.distanceToSquared(feet)-b.position.distanceToSquared(feet))[0];
    },
    pick(ray,blocked){
      const hit=ray.intersectObjects(chairs.filter(c=>c.visible),true)[0];
      return hit&&hit.distance<=4&&!blocked(ray.ray.origin,ray.ray.direction,hit.distance-.02)?hit.object.parent:null;
    },
    sit(chair){stop();occupied=chair;},
    leave(){stop();occupied=null;},
    stop,
    follow(feet,yaw){if(occupied){occupied.position.set(feet.x,feet.y,feet.z);occupied.rotation.y=yaw;occupied.updateMatrixWorld(true);}},
    visible(value){for(const c of chairs)c.visible=value;},
    grip(hand,nav){
      if(!occupied||!hand.visible||!contact(hand,nav))return false;
      hands.set(hand,hand.position.clone());return true;
    },
    release(hand){hands.delete(hand);},
    pushing(hand){return hands.has(hand);},
    tick(dt,dx,dz,rigYaw,nav,feet){
      if(!occupied||dt<=0)return feet;
      stroke.set(0,0,0);
      for(const [hand,last] of hands){
        if(!hand.visible||!contact(hand,nav)){hands.delete(hand);continue;}
        previous.subVectors(last,hand.position).applyAxisAngle(up,rigYaw);
        previous.y=0;stroke.add(previous);last.copy(hand.position);
      }
      if(hands.size){
        stroke.multiplyScalar(1/(hands.size*dt)).clampLength(0,topSpeed);
        velocity.lerp(stroke,1-Math.exp(-24*dt));
      }
      if(dx||dz){
        stroke.set(dx,0,dz).clampLength(0,1).multiplyScalar(topSpeed);
        velocity.lerp(stroke,1-Math.exp(-4*dt));
      }else if(!hands.size)velocity.multiplyScalar(Math.exp(-drag*dt));
      if(velocity.lengthSq()<.0001)velocity.set(0,0,0);
      const x=velocity.x*dt,z=velocity.z*dt,next=nav.move(feet,x,z,chairRadius);
      if(Math.abs(next.x-feet.x-x)>.00001)velocity.x=0;
      if(Math.abs(next.z-feet.z-z)>.00001)velocity.z=0;
      return next;
    },
    dispose(){
      stop();for(const c of chairs)c.removeFromParent();
      for(const mesh of template.children){mesh.geometry.dispose();mesh.material.dispose();}
    }
  };
}
