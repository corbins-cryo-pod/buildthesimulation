import { CircleGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, TorusGeometry, Vector2 } from 'three';

export const cupId = 'prop-coffee-cup';
export const cupFootprint = [5.582, 3.9, .065, .046, 0, 1.006, .9];
export const cupView = {id:'coffee-bench',label:'Coffee bench',x:5.582,z:5.05,y:0,yaw:0,pitch:-.52};
export function createCoffeeCup() {
  const [x,z,hx,hz,,top,bottom] = cupFootprint;
  const group = new Group();
  const cup = new Group();
  cup.position.set(x,bottom,z);
  cup.userData = {equipmentId:cupId,equipmentLabel:'Coffee cup', looseProp:true,
    equipmentBounds:[x-hx,bottom,z-hz,x+hx,top,z+hz]};
  const glaze = new MeshStandardMaterial({color:0xeee4c7,roughness:.23,metalness:.02});
  const profile = [[0,0],[.030,0],[.034,.004],[.044,.096],[.043,.100],[.040,.100],[.038,.095],[.028,.009],[0,.009]];
  const bowl = new Mesh(new LatheGeometry(profile.map(([r,h]) => new Vector2(r,h)),32),glaze);
  const handle = new Mesh(new TorusGeometry(.023,.005,8,28),glaze);
  handle.scale.set(1,1.16,1); handle.position.set(.041,.059,0);
  const coffee = new Mesh(new CircleGeometry(.0387,32),new MeshStandardMaterial({color:0x3e2417,roughness:.19}));
  coffee.rotation.x=-Math.PI/2; coffee.position.y=.087;
  cup.add(bowl,handle,coffee); group.add(cup);
  cup.traverse(mesh => { if(mesh.isMesh) mesh.castShadow=mesh.receiveShadow=true; });
  return group;
}
