import { TextureLoader, RepeatWrapping, SRGBColorSpace, LinearMipmapLinearFilter, LinearFilter } from 'three';
import { createPalaceFinishes } from './palace-finishes.js';
import { galleryY } from './atrium-gallery.js';

// Three square panels per 1.8 m repeat. All levels share the same photo;
// use world metres rather than the original baked plank UVs.
export async function loadPalaceParquet(base) {
  const texture=await new TextureLoader().loadAsync(new URL('parquet-versailles.webp?v=2',base).href);
  texture.colorSpace=SRGBColorSpace;
  texture.wrapS=texture.wrapT=RepeatWrapping;
  texture.magFilter=LinearFilter;
  texture.minFilter=LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.anisotropy=4;
  texture.needsUpdate=true;
  return texture;
}

const worldPosition=`
vec4 parquetPosition=vec4(transformed,1.0);
#ifdef USE_BATCHING
  parquetPosition=batchingMatrix*parquetPosition;
#endif
#ifdef USE_INSTANCING
  parquetPosition=instanceMatrix*parquetPosition;
#endif
vParquetWorld=(modelMatrix*parquetPosition).xyz;`;

// Do not replace the shared balcony material wholesale: its handrails use
// the same wood. Restrict the new finish to horizontal faces at deck height.
// Concrete, stairs, ironwork, soffits, furniture and the outdoor deck are
// excluded. Chain the existing floor-contact shader rather than discarding it.
export function applyPalaceParquet(root,texture,groundY=0,balconyY=9.4) {
  const surfaces=new Map();
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    for(const material of [].concat(mesh.material)){
      if(!material?.isMeshStandardMaterial)continue;
      const name=material.name||'';
      if(name==='Atrium gallery walking surface')surfaces.set(material,galleryY);
      else if(/^(Near|Far) \/ Gallery \/ Wood$/.test(name))surfaces.set(material,balconyY);
      else if(/parquet/i.test(name)&&!/concrete|stair|rail|soffit|gallery|exterior/i.test(name))surfaces.set(material,groundY);
    }
  });
  if(!surfaces.size)return 0;
  // The directional grain tile is shared with the metalwork. Its pigment
  // channel supplies fine fibres at close range without a larger photograph.
  const finishes=createPalaceFinishes();
  texture.addEventListener('dispose', finishes.dispose);
  for(const [surface,height] of surfaces){
    const compile=surface.onBeforeCompile;
    const oldKey=surface.customProgramCacheKey();
    surface.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      shader.uniforms.palaceParquet={value:texture};
      shader.uniforms.parquetGrainMap={value:finishes.grain};
      shader.uniforms.parquetLevel={value:height};
      shader.vertexShader='varying vec3 vParquetWorld;\n'+shader.vertexShader
        .replace('#include <project_vertex>','#include <project_vertex>\n'+worldPosition);
      shader.fragmentShader='varying vec3 vParquetWorld;\nuniform sampler2D palaceParquet;\nuniform sampler2D parquetGrainMap;\nuniform float parquetLevel;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec3 parquetNormal=normalize(cross(dFdx(vParquetWorld),dFdy(vParquetWorld)));
          bool parquetWalkingFace=abs(vParquetWorld.y-parquetLevel)<0.065 && abs(parquetNormal.y)>0.94;
          // The 3x3 photograph has stiles along every third. Place the
          // sample boundaries down their centres, then vary the choice of
          // panel without moving the lattice or the underlying contact map.
          vec2 parquetUV=vParquetWorld.xz*vec2(1.0,-1.0)/1.8;
          vec2 parquetPanel=floor(parquetUV*3.0);
          vec3 parquetSeed=fract(parquetPanel.xyx*vec3(0.1031,0.1030,0.0973));
          parquetSeed+=dot(parquetSeed,parquetSeed.yzx+33.33);
          vec3 parquetPick=fract((parquetSeed.xxy+parquetSeed.yzz)*parquetSeed.zyx);
          vec2 parquetOffset=floor(parquetPick.xy*3.0)/3.0;
          // Use undisplaced differentials to avoid blurry stripes where two
          // neighbouring panels sample different areas of the photograph.
          vec3 parquetRGB=textureGrad(palaceParquet,parquetUV+parquetOffset,dFdx(parquetUV),dFdy(parquetUV)).rgb;
          // Run along the border stiles, then diagonally through the lattice.
          vec2 parquetLocal=fract(parquetUV*3.0)-0.5;
          vec2 parquetEdge=abs(parquetLocal);
          vec2 parquetDir=max(parquetEdge.x,parquetEdge.y)>0.405 ?
            (parquetEdge.x>parquetEdge.y ? vec2(0.0,1.0) : vec2(1.0,0.0)) :
            (abs(fract((parquetLocal.x+parquetLocal.y)*2.0+0.5)-0.5)<0.15 ?
              vec2(0.707,-0.707) : vec2(0.707,0.707));
          mat2 parquetGrain=mat2(parquetDir.x,-parquetDir.y,parquetDir.y,parquetDir.x);
          vec2 parquetScale=vec2(5.0,7.0);
          float parquetFibre=textureGrad(parquetGrainMap,parquetGrain*parquetUV*parquetScale+parquetRGB.rg*0.052,
            parquetGrain*dFdx(parquetUV)*parquetScale,parquetGrain*dFdy(parquetUV)*parquetScale).a-0.58;
          parquetRGB*=0.93+0.14*parquetPick.z+0.87*parquetFibre;
          float parquetLuma=dot(parquetRGB,vec3(0.2126,0.7152,0.0722));
          if(parquetWalkingFace) diffuseColor.rgb=parquetRGB;`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          if(parquetWalkingFace)roughnessFactor=0.60-0.16*smoothstep(0.018,0.22,parquetLuma)+0.046*(parquetPick.z-0.5)-0.17*parquetFibre;`)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          // A shallow satin finish follows the photographed grain, with
          // darker grooves slightly recessed. Derive the slope in metres.
          vec2 parquetDx=dFdx(vParquetWorld.xz), parquetDy=dFdy(vParquetWorld.xz);
          float parquetDet=parquetDx.x*parquetDy.y-parquetDx.y*parquetDy.x;
          vec2 parquetSlope=(parquetDy.yx*dFdx(parquetLuma)-parquetDx.yx*dFdy(parquetLuma))
            *vec2(1.0,-1.0)*sign(parquetDet)/max(abs(parquetDet),1e-9);
          if(parquetWalkingFace)normal=normalize(normal-mat3(viewMatrix)*vec3(parquetSlope.x,0.0,parquetSlope.y)*0.0022);`)
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(parquetWalkingFace)metalnessFactor=0.0;');
    };
    surface.customProgramCacheKey=()=>oldKey+'|palace-parquet-v2';
    surface.needsUpdate=true;
  }
  return surfaces.size;
}
