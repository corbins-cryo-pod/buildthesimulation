import {displaySkin} from '../crystal-palace/imaging/atlas/geometry.mjs';
import * as T from 'three';
import {loadSpecimen,assembly} from '../crystal-palace/imaging/atlas/loader.mjs';
// Both viewers take mm. Preserve each batch member's ID even after instancing.
export function buildGrid(group,bodies,contacts,individual=false) {
  const s=loadSpecimen(group.userData.deviceId),{items,batches}=assembly(s);
  const materials=new Map(s.materials.map(m=>{
    const o=m.optical,t=new T.MeshStandardMaterial({name:m.name,color:new T.Color(...o.rgb),roughness:o.roughness,
      metalness:o.metal,transparent:!!o.transmission,opacity:1-o.transmission,depthWrite:true});
    return [m.id,t];
  }));
  group.userData.specimenRevision=s.revision;
  for(const batch of batches){
    const item=items[batch.ids[0].index],p=item.part,g=displaySkin(p,item.standard);
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.BufferAttribute(g.v,3));
    shape.setAttribute('normal',new T.BufferAttribute(g.normal,3));
    shape.setIndex(new T.BufferAttribute(g.idx,1));
    let mat=materials.get(p.faces.all);
    if(p.faces.wall){
      shape.addGroup(0,g.top,0);shape.addGroup(g.top,g.bottom-g.top,1);shape.addGroup(g.bottom,g.idx.length-g.bottom,0);
      mat=[mat,materials.get(p.faces.wall)];
    }
    const parent=p.registryPart==='contacts'?contacts:bodies;
    const batched=!individual&&batch.ids.length>=4;
    const obj=batched?new T.InstancedMesh(shape,mat,batch.ids.length):null;
    const stamp={part:p.id,registryPart:p.registryPart};
    const transform=new T.Matrix4();
    batch.ids.forEach(({index,instance,site},i)=>{
      const t=items[index],v=t.at;
      transform.makeScale(.001,.001,.001).setPosition(...v.map(x=>x*.001));
      if(obj)obj.setMatrixAt(i,transform);
      else {
        const m=new T.Mesh(shape,mat);m.matrixAutoUpdate=false;m.matrix.copy(transform);m.name=site||instance;
        m.userData={...stamp,site,instance,terminal:t.site?.terminal};parent.add(m);
      }
    });
    if(obj){obj.name=p.name;obj.userData={...stamp,instances:batch.ids.map(o=>({...o,terminal:items[o.index].site?.terminal}))};obj.computeBoundingSphere();obj.computeBoundingBox();parent.add(obj)}
  }
  return {group,bodies,contacts};
}

// On a well close-up, avoid sending millions of off-screen triangles to the GPU.
// Keep the original transform table for selection, context changes and reset.
const originals=new WeakMap();
export function gridMatrix(mesh,i){
  const stored=originals.get(mesh);
  if(stored)return new T.Matrix4().fromArray(stored.matrices,16*i);
  const m=new T.Matrix4();mesh.getMatrixAt(i,m);return m;
}
export function gridIndex(mesh,i){return originals.get(mesh)?.visible?.[i]??i}
export function clipGrid(group,camera,distance){
  const crop=distance<45;
  group.updateMatrixWorld(true);camera.updateMatrixWorld();
  const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const box=new T.Box3(),mat=new T.Matrix4();
  const wide=distance>=30&&camera.getWorldDirection(new T.Vector3()).z<-.55;
  group.traverse(mesh=>{
    if(mesh.isMesh)wideFaceOnly(mesh,wide);
    if(!mesh.isInstancedMesh)return;
    let entry=originals.get(mesh);
    if(!crop){
      if(entry?.visible){
        mesh.instanceMatrix.array.set(entry.matrices);mesh.count=entry.matrices.length/16;
        mesh.instanceMatrix.needsUpdate=true;entry.visible=null;
      }
      return;
    }
    if(!entry){
      mesh.geometry.computeBoundingBox();
      entry={matrices:mesh.instanceMatrix.array.slice()};originals.set(mesh,entry);
    }
    const ids=entry.visible=[];
    for(let i=0;i<entry.matrices.length;i+=16){
      mat.fromArray(entry.matrices,i).premultiply(mesh.matrixWorld);
      box.copy(mesh.geometry.boundingBox).applyMatrix4(mat);
      if(!f.intersectsBox(box))continue;
      mesh.instanceMatrix.array.set(entry.matrices.subarray(i,i+16),16*ids.length);ids.push(i/16);
    }
    mesh.count=ids.length;mesh.instanceMatrix.needsUpdate=true;
  });
}

// The wide recording-face view only needs the upper metal pass, cover
// surfaces, and top of the bed. Preserve the actual perimeter and the entire
// via wall. Restore all depth faces on approach, flip or grazing inspection.
const faceRanges=new WeakMap();
function wideFaceOnly(mesh,wide){
  const g=mesh.geometry,part=mesh.userData.part;
  if(!g?.index||!part)return;
  let range=faceRanges.get(g);
  if(!range&&wide){
    if(!(/-(Cr[02]|Au[13]|cover)$/.test(part)||part==='pt'||part==='base'||part==='backing'))return;
    const start=g.index.count,idx=g.index.array;
    const keep=[];
    if(part==='pt'||part.endsWith('-Au3')||part.endsWith('-cover')){
      const n=g.getAttribute('normal');
      for(let k=0;k<start;k+=3)if(n.getZ(idx[k])>.999)keep.push(idx[k],idx[k+1],idx[k+2]);
    }
    // Keep the original index stream first. The overview range reuses the
    // exact same vertices and normals with no change to the source buffers.
    if(keep.length){
      const extended=new Uint32Array(start+keep.length);extended.set(idx);extended.set(keep,start);
      g.setIndex(new T.BufferAttribute(extended,1));
    }
    range={start,count:keep.length};faceRanges.set(g,range);
  }
  if(range)g.setDrawRange(wide?range.start:0,wide?range.count:range.start);
}
