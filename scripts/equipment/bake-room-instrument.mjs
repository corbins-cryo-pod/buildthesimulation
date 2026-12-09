import { Scene } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import records from '../../src/lib/crystal-palace/instrument-packages.json' with {type:'json'};
import { loadInstrumentDocument } from '../../src/lib/crystal-palace/instrument-package.js';
import { createInstrumentHost, createInstrumentMirror } from '../../src/lib/crystal-palace/instrument-host.js';
import { createInstrumentClock } from '../../src/lib/crystal-palace/instrument-session.js';

// glTFExporter checks DOM image constructors in the parent realm. Copy
// iframe-owned canvas readouts into local canvases while preserving their pixels.
function copyImages(meshes) {
  const images=new Map(),textures=new Set();
  for(const mesh of meshes){
    for(const material of [].concat(mesh.material||[])){
      for(const texture of Object.values(material)){
        if(!texture?.isTexture||textures.has(texture))continue;
        textures.add(texture);
        const original=texture.image;
        if(!original||original.data||original instanceof ImageBitmap||original instanceof HTMLCanvasElement||original instanceof HTMLImageElement)continue;
        if(!images.has(original)){
          const canvas=document.createElement('canvas');
          canvas.width=original.width;canvas.height=original.height;
          canvas.getContext('2d').drawImage(original,0,0);
          images.set(original,canvas);
        }
        texture.image=images.get(original);
      }
    }
  }
}

export async function bake(id,expectedRoots) {
  const frame=document.createElement('iframe');
  frame.style.cssText='position:absolute;width:960px;height:720px;left:-10000px';
  const host=createInstrumentHost(frame,id,createInstrumentClock()),mirror=createInstrumentMirror(host);
  const source=await loadInstrumentDocument(id,records[id]);
  frame.palaceBench=host;frame.srcdoc=source.html;document.body.append(frame);
  try{
    const deadline=performance.now()+30000;
    while(!host.scene||host.models.filter(root=>root.parent).length<expectedRoots){
      if(host.error||performance.now()>deadline)throw Error(host.error||'Model timed out');
      await new Promise(resolve=>setTimeout(resolve,20));host.tick();
    }
    if(host.models.filter(root=>root.parent).length!==expectedRoots)throw Error('Unexpected number of loaded model roots on '+id);
    host.tick();mirror.sync();
    const scene=new Scene(),bounds=mirror.modelBounds();
    if(bounds.isEmpty()||!mirror.group.children.length)throw Error('Missing equipment geometry');
    scene.userData.sourceModelCount=expectedRoots;
    scene.userData.equipmentBounds=bounds.min.toArray().concat(bounds.max.toArray());
    if(!scene.userData.equipmentBounds.every(Number.isFinite))throw Error('Invalid equipment dimensions');
    const meshes=mirror.group.children.slice();
    copyImages(meshes);
    for(const [index,mesh] of meshes.entries()){
      mesh.userData={benchMeshIndex:index,benchMeshKey:mesh.userData.benchMeshKey};
      scene.add(mesh);
    }
    const binary=await new GLTFExporter().parseAsync(scene,{binary:true});
    // Check what the actual room loader receives, including the initial transforms
    // and geometry-to-live-part mapping used to open a bench in place.
    const decoded=(await new GLTFLoader().parseAsync(binary,'')).scene;
    if(decoded.children.length!==meshes.length||!decoded.userData.equipmentBounds){
      throw Error('Incomplete resting model for '+id);
    }
    const keys=new Set();
    for(const child of decoded.children){
      const sourceMesh=meshes[child.userData.benchMeshIndex];
      const key=child.userData.benchMeshKey;
      if(!sourceMesh||!key||keys.has(key)||key!==sourceMesh.userData.benchMeshKey){
        throw Error('Invalid live part mapping on '+id);
      }
      keys.add(key);
      const sourceMatrix=sourceMesh.matrix.elements;
      const tolerance=1e-5*Math.max(1,...sourceMatrix.slice(0,12).map(Math.abs));
      if(child.matrix.elements.some((value,i)=>Math.abs(value-sourceMatrix[i])>tolerance)){
        throw Error('Transform mismatch on '+id+' / '+child.name);
      }
    }
    // Playwright transfers typed arrays as objects. Send base64 in bounded chunks.
    const bytes=new Uint8Array(binary);
    let data='';
    for(let i=0;i<bytes.length;i+=16383)data+=btoa(String.fromCharCode(...bytes.subarray(i,i+16383)));
    return data;
  }finally{mirror.dispose();source.dispose();frame.remove();}
}
