import {
  BoxGeometry, CanvasTexture, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial,
  Path, PlaneGeometry, Shape, SRGBColorSpace
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Box dimensions are width, height, depth in metres. Both cases fit on the
// unused corner of the surveyed coffee bench. The bars sit on the oak floor.
const cases = [
  {id:'prop-sample-case-a', mark:'A', kg:.37, x:5.88, z:4.10, size:[.168,.068,.116], finish:0x6a807a},
  {id:'prop-sample-case-b', mark:'B', kg:.25, x:5.98, z:3.92, size:[.132,.052,.092], finish:0x9a714a}
];
// The modeled steel volumes, including slots and bevels, give the labeled
// weights at a nominal steel density of 7,850 kg/m³.
const weights = [
  {id:'prop-ballast-45', lb:45, x:5.89, size:[.23,.08158,.15]},
  {id:'prop-ballast-90', lb:90, x:6.245, size:[.30,.104656,.18]},
  {id:'prop-ballast-135', lb:135, x:6.65, size:[.35,.11558,.21]}
];
const items = [
  ...cases.map(item => ({...item, bottom:.9, label:'Sample transport case '+item.mark})),
  ...weights.map(item => ({...item, bottom:0, z:4.45, kg:item.lb*.45359237, label:item.lb+' lb steel handling weight'}))
];

export const looseMassKg = Object.fromEntries(items.map(item => [item.id,item.kg]));
export const looseFootprints = Object.fromEntries(items.map(({id,x,z,bottom,size:[w,h,d]}) =>
  [id,[x,z,w/2,d/2,0,bottom+h,bottom]]));
export const handlingView = {id:'handling-bench',label:'Sample cases & handling weights',x:6.15,z:5.32,y:0,yaw:.12,pitch:-.77};

function addMesh(parent, geometry, material, x=0, y=0, z=0) {
  const mesh=new Mesh(geometry,material);
  mesh.position.set(x,y,z);
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}

function topLabel(group, lines, width, depth, y) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=160;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#e1d7b8'; ctx.fillRect(0,0,512,160);
  ctx.fillStyle='#272e2a'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.font='bold 76px sans-serif'; ctx.fillText(lines[0],256,52,474);
  ctx.font='34px sans-serif'; ctx.fillText(lines[1],256,120,474);
  const texture=new CanvasTexture(canvas);
  texture.colorSpace=SRGBColorSpace;
  const plate=addMesh(group,new PlaneGeometry(width,depth),
    new MeshStandardMaterial({map:texture,roughness:.54,metalness:.12}),0,y+.00015,0);
  plate.rotation.x=-Math.PI/2;
  plate.castShadow=false;
}

function makeCase(group, item, clip, seal) {
  const [w,h,d]=item.size;
  const shell=new MeshStandardMaterial({color:item.finish,metalness:.12,roughness:.41});
  const lidHeight=h*.31;
  const seam=h-lidHeight;
  addMesh(group,new RoundedBoxGeometry(w-.002,seam,d-.004,2,.004),shell,0,seam/2);
  addMesh(group,new BoxGeometry(w-.003,.0025,d-.0035),seal,0,seam);
  addMesh(group,new RoundedBoxGeometry(w,lidHeight-.001,d-.002,2,.003),shell,0,seam+lidHeight/2+.0005);
  for (const sign of [-1,1]) {
    addMesh(group,new BoxGeometry(w*.095,h*.30,.003),clip,sign*w*.31,seam-.002,d/2-.0015);
  }
  topLabel(group,['CASE '+item.mark,item.kg.toFixed(2)+' kg'],w*.62,d*.31,h);
}

function roundOutline(path,cx,cz,w,d,r) {
  const l=cx-w/2, b=cz-d/2, right=cx+w/2, t=cz+d/2;
  path.moveTo(l+r,b); path.lineTo(right-r,b); path.quadraticCurveTo(right,b,right,b+r);
  path.lineTo(right,t-r); path.quadraticCurveTo(right,t,right-r,t);
  path.lineTo(l+r,t); path.quadraticCurveTo(l,t,l,t-r);
  path.lineTo(l,b+r); path.quadraticCurveTo(l,b,l+r,b);
  return path;
}

function makeWeight(group,item,iron) {
  const [w,h,d]=item.size;
  const bevel=.002;
  const profile=roundOutline(new Shape(),0,0,w-2*bevel,d-2*bevel,.011);
  // Through-slots give each side a genuine integral grip and leave a flat
  // center surface on which the smaller weight or a sample case can sit.
  for (const side of [-1,1]) {
    profile.holes.push(roundOutline(new Path(),side*w*.358,0,w*.09,d*.53,.008));
  }
  const block=new ExtrudeGeometry(profile,{depth:h-2*bevel,bevelEnabled:true,
    bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:6});
  block.rotateX(-Math.PI/2);
  addMesh(group,block,iron,0,bevel);
  topLabel(group,[item.lb+' lb','STEEL BALLAST'],w*.52,d*.32,h);
}

export function createLooseItems() {
  const assembly=new Group();
  assembly.name='Sample handling equipment';
  const clip=new MeshStandardMaterial({color:0xc0bcac,roughness:.34,metalness:.75});
  const seal=new MeshStandardMaterial({color:0x272f2d,roughness:.85});
  const iron=new MeshStandardMaterial({color:0x52605d,metalness:.62,roughness:.48});
  for (const item of items) {
    const {id,label,x,z,bottom,size:[w,h,d]}=item;
    const group=new Group();
    group.name=label;
    group.position.set(x,bottom,z);
    group.userData={equipmentId:id,equipmentLabel:label,looseProp:true,
      equipmentBounds:[x-w/2,bottom,z-d/2,x+w/2,bottom+h,z+d/2]};
    if (item.lb) makeWeight(group,item,iron);
    else makeCase(group,item,clip,seal);
    assembly.add(group);
  }
  return assembly;
}
