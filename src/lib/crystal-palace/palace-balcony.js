import * as THREE from 'three';

const whiteEnamel = {color:0xf0efe7,metalness:.24,roughness:.4};

// The native planks and handrail share a textured mesh. Split its downward
// plank faces, keeping the original triangles and instancing for both tiers.
function separateBalconySoffit(mesh,deckY){
  const geometry=mesh.geometry, position=geometry.attributes.position, index=geometry.index;
  const bayToRoom=new THREE.Matrix4();
  mesh.getMatrixAt(0,bayToRoom);
  bayToRoom.premultiply(mesh.matrixWorld);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),normal=new THREE.Vector3();
  const wood=[],paint=[];
  for(let i=0;i<(index?.count??position.count);i+=3){
    const ia=index?index.getX(i):i, ib=index?index.getX(i+1):i+1, ic=index?index.getX(i+2):i+2;
    a.fromBufferAttribute(position,ia).applyMatrix4(bayToRoom);
    b.fromBufferAttribute(position,ib).applyMatrix4(bayToRoom);
    c.fromBufferAttribute(position,ic).applyMatrix4(bayToRoom);
    const belowDeck=Math.max(a.y,b.y,c.y)<deckY-.002;
    normal.crossVectors(b.sub(a),c.sub(a)).normalize();
    (belowDeck && normal.y<-.05?paint:wood).push(ia,ib,ic);
  }
  if(!paint.length)return null;
  const soffit=mesh.clone(false);
  soffit.geometry=geometry.clone();
  soffit.geometry.setIndex(paint);
  soffit.material=new THREE.MeshStandardMaterial(whiteEnamel);
  soffit.material.name=mesh.material.name.replace(/Wood$/,'Soffit');
  geometry.setIndex(wood);
  return soffit;
}

export function finishOuterBalcony(root, deckY) {
  const additions = [];
  root.updateWorldMatrix(true, true);
  root.traverse(mesh => {
    if (!mesh.isInstancedMesh || !/^(Far|Near) \/ Gallery \/ Wood$/.test(mesh.material.name)) return;
    const soffit = separateBalconySoffit(mesh, deckY);
    if (soffit) additions.push([mesh.parent, soffit]);
  });
  for (const [parent, soffit] of additions) parent.add(soffit);
}
