import {solid,rotation,displaySkin} from './geometry.mjs';
// Root converts µm to metres exactly once. Each instance has a stable ID.
export function modelGLB(spec,detail=false,chosen=spec.initial){
  const selected=spec.sites[chosen],group=detail?selected.detailGroup:null;
  const pivot=group?selected.center:[0,0,0];
  const instancesOrigin=spec.parts.find(p=>p.id===selected.part).instances.find(o=>o.id===selected.instance).at;
  // Optional local section, including adjoining insulators and conductors.
  // Coordinates are relative to the selected site's XY, in the original Z datum.
  const cut=detail&&spec.detailStack,origin=cut?[selected.center[0],selected.center[1],0]:null;
  const nodes=[{name:spec.title,scale:[1e-6,1e-6,1e-6],children:[1],
    extras:{id:spec.id,revision:spec.revision,units:'um',detail,dimensions:spec.dimensions,
      ...(group?{sourcePivotUm:pivot,selected:selected.id}:{}),sourceOrigin:spec.origin,...(cut?{offsetUm:origin,site:selected.id,centerUm:selected.center,cutWidthUm:cut.width}:{}),provenance:spec.provenance}}];
  function matrix(rot,at){
    const m=rotation(rot);
    return [m[0],m[3],m[6],0,m[1],m[4],m[7],0,m[2],m[5],m[8],0,...at,1];
  }
  nodes.push({name:'Pose',matrix:matrix(spec.pose.rotation,spec.pose.translation),children:[]});
  const materials=spec.materials.map(({name,optical:o})=>{
    const rgb=o.linearRGB??o.rgb.map(c=>o.colorSpace==='srgb'?(c<=.04045?c/12.92:((c+.055)/1.055)**2.4):c);
    const mat={name,pbrMetallicRoughness:{baseColorFactor:[...rgb,spec.showBuried?1-(o.transmission??0):1],metallicFactor:o.metal,roughnessFactor:o.roughness}};
    if(o.transmission){
      if(spec.showBuried)mat.alphaMode='BLEND';
      else mat.extensions={KHR_materials_transmission:{transmissionFactor:o.transmission}};
    }
    return mat;
  });
  const terminals=new Map(spec.terminals.map(t=>[t.instance,t.id]));
  const siteMap=new Map();
  for(const s of spec.sites){
    if(!siteMap.has(s.instance))siteMap.set(s.instance,[]);
    siteMap.get(s.instance).push(s);
  }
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

  const neighborhood=detail&&spec.detailNeighborhood;
  if(neighborhood)nodes[0].extras.cropCenterUm=selected.center;
  const allowed=spec.detailGroup??spec.detailParts??[spec.detailPart];
  for(const part of cut?cut.parts:spec.parts){
    if(detail&&!group&&!neighborhood&&!cut&&!allowed.includes(part.id))continue;
    let instances=part.instances;
    if(cut)instances=instances.map(o=>({...o,id:part.id===spec.detailPart?selected.instance:o.id+'-'+selected.id}));
    else if(group)instances=instances.filter(o=>o.detailGroup===group);
    else if(neighborhood)instances=instances.filter(o=>o.id===selected.instance||o.detailFor?.includes(chosen));
    else if(detail)instances=[spec.detailParts?instances[chosen]:instances.find(o=>o.id===selected.instance||o.siteId===selected.id)??instances[0]];
    if(!instances.length)continue;
    const mesh=displaySkin(part,solid(part.shape,detail?'export':'standard',instances[0].at));
    const attributes={POSITION:accessor(mesh.v,true),NORMAL:accessor(mesh.normal,true)};
    const indices=[0,mesh.top,mesh.bottom,mesh.idx.length],primitives=[];
    for(const [i,name] of ['top','wall','bottom'].entries()){
      if(indices[i]===indices[i+1])continue;
      const material=spec.materials.findIndex(m=>m.id===(part.faces[name]??part.faces.all));
      primitives.push({attributes,indices:accessor(mesh.idx.slice(indices[i],indices[i+1]),false),material});
    }
    const index=meshes.push({name:part.name,primitives})-1;
    for(const obj of instances){
      const attached=siteMap.get(obj.id)??[],site=attached.length===1?attached[0]:null;
      const node={name:site?'Site '+site.id:part.name+' '+obj.id,mesh:index,
        matrix:matrix(obj.rotation,detail&&!cut?obj.at.map((v,i)=>v-(group||neighborhood?selected.center:spec.detailParts?selected.rootUm:instancesOrigin)[i]):obj.at),
        extras:{instance:obj.id,part:part.id,site:site?.id,terminal:site?.terminal??terminals.get(obj.id),
        sourceOffsetUm:cut?obj.at.map((q,j)=>q+origin[j]):obj.at,areaUm2:site?.areaUm2,
        siteIndex:obj.siteIndex,mask:site?.face,centerUm:site?.center,face:site?.face,registryPart:part.registryPart,
        associatedSite:obj.siteId,annotationFor:obj.marks,
        ...(attached.length>1?{locations:attached.map(({id,terminal,center,areaUm2})=>({id,terminal,center,areaUm2}))}:{}),
        ...(site?.mask?{wetAreaUm2:site.wetAreaUm2,mask:{...site.mask,indexCount:mesh.top},exposedPrimitive:0}:{})}};
      nodes[1].children.push(nodes.push(node)-1);
    }
  }
  const doc={asset:{version:'2.0',generator:'Build the Simulation • shared atlas'},scene:0,
    scenes:[{nodes:[0]}],nodes,meshes,materials,accessors,bufferViews,buffers:[{byteLength:bytes}]};
  if(materials.some(m=>m.extensions))doc.extensionsUsed=['KHR_materials_transmission'];
  const json=new TextEncoder().encode(JSON.stringify(doc)),padded=(json.length+3)&~3;
  const padding=new Uint8Array(padded-json.length).fill(32);
  return new Blob([new Uint32Array([0x46546c67,2,28+padded+bytes,padded,0x4e4f534a]),json,padding,
    new Uint32Array([bytes,0x004e4942]),...parts],{type:'model/gltf-binary'});
}
