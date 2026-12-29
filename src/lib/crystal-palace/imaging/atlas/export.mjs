import {solid,rotation} from './geometry.mjs';
// Root converts µm to metres exactly once. Each instance has a stable ID.
export function modelGLB(spec,detail=false,chosen=spec.initial){
  const selected=spec.sites[chosen];
  const nodes=[{name:spec.title,scale:[1e-6,1e-6,1e-6],children:[1],
    extras:{id:spec.id,revision:spec.revision,units:'um',detail,dimensions:spec.dimensions,
      sourceOrigin:spec.origin,provenance:spec.provenance}}];
  function matrix(rot,at){
    const m=rotation(rot);
    return [m[0],m[3],m[6],0,m[1],m[4],m[7],0,m[2],m[5],m[8],0,...at,1];
  }
  nodes.push({name:'Pose',matrix:matrix(spec.pose.rotation,spec.pose.translation),children:[]});
  const materials=spec.materials.map(m=>({name:m.name,pbrMetallicRoughness:{
    baseColorFactor:[...m.optical.rgb,1],metallicFactor:m.optical.metal,roughnessFactor:m.optical.roughness}}));
  const siteMap=new Map(spec.sites.map(a=>[a.instance,a]));
  const accessors=[],bufferViews=[],parts=[],meshes=[];
  let bytes=0;
  function accessor(array,vector){
    const a=vector?new Float32Array(array):new Uint32Array(array);
    bufferViews.push({buffer:0,byteOffset:bytes,byteLength:a.byteLength,target:vector?34962:34963});
    const rec={bufferView:bufferViews.length-1,componentType:vector?5126:5125,
      count:a.length/(vector?3:1),type:vector?'VEC3':'SCALAR'};
    if(vector){
      const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
      for(let i=0;i<a.length;i++){
        const j=i%3;lo[j]=Math.min(lo[j],a[i]);hi[j]=Math.max(hi[j],a[i]);
      }
      rec.min=lo;rec.max=hi;
    }
    bytes+=a.byteLength;parts.push(a);
    return accessors.push(rec)-1;
  }

  for(const part of spec.parts){
    if(detail&&part.id!==spec.detailPart)continue;
    const all=part.instances,instances=detail?[all.find(o=>o.id===selected.instance)??all[0]]:all;
    const mesh=solid(part.shape,detail?'export':'standard',instances[0].at);
    const attributes={POSITION:accessor(mesh.v,true),NORMAL:accessor(mesh.normal,true)};
    const indices=[0,mesh.top,mesh.bottom,mesh.idx.length],primitives=[];
    for(const [i,name] of ['top','wall','bottom'].entries()){
      if(indices[i]===indices[i+1])continue;
      const material=spec.materials.findIndex(m=>m.id===(part.faces[name]??part.faces.all));
      primitives.push({attributes,indices:accessor(mesh.idx.slice(indices[i],indices[i+1]),false),material});
    }
    const index=meshes.push({name:part.name,primitives})-1;
    for(const obj of instances){
      const site=siteMap.get(obj.id);
      const node={name:site?'Site '+site.id:part.name+' '+obj.id,mesh:index,
        matrix:matrix(obj.rotation,detail?[0,0,0]:obj.at),extras:{instance:obj.id,part:part.id,
        site:site?.id,terminal:site?.terminal,sourceOffsetUm:obj.at,areaUm2:site?.areaUm2}};
      nodes[1].children.push(nodes.push(node)-1);
    }
  }
  const doc={asset:{version:'2.0',generator:'Build the Simulation • shared atlas'},scene:0,
    scenes:[{nodes:[0]}],nodes,meshes,materials,accessors,bufferViews,buffers:[{byteLength:bytes}]};
  const json=new TextEncoder().encode(JSON.stringify(doc)),padded=(json.length+3)&~3;
  const padding=new Uint8Array(padded-json.length).fill(32);
  return new Blob([new Uint32Array([0x46546c67,2,28+padded+bytes,padded,0x4e4f534a]),json,padding,
    new Uint32Array([bytes,0x004e4942]),...parts],{type:'model/gltf-binary'});
}
