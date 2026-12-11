import { TextureLoader, RepeatWrapping, SRGBColorSpace, LinearMipmapLinearFilter, LinearFilter } from 'three';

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
      if(/^(Near|Far) \/ Gallery \/ Wood$/.test(name))surfaces.set(material,balconyY);
      else if(/parquet/i.test(name)&&!/concrete|stair|rail|soffit|gallery|exterior/i.test(name))surfaces.set(material,groundY);
    }
  });
  for(const [surface,height] of surfaces){
    const compile=surface.onBeforeCompile;
    const oldKey=surface.customProgramCacheKey();
    surface.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      shader.uniforms.palaceParquet={value:texture};
      shader.uniforms.parquetLevel={value:height};
      shader.vertexShader='varying vec3 vParquetWorld;\n'+shader.vertexShader
        .replace('#include <project_vertex>','#include <project_vertex>\n'+worldPosition);
      shader.fragmentShader='varying vec3 vParquetWorld;\nuniform sampler2D palaceParquet;\nuniform float parquetLevel;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec3 parquetNormal=normalize(cross(dFdx(vParquetWorld),dFdy(vParquetWorld)));
          bool parquetWalkingFace=abs(vParquetWorld.y-parquetLevel)<0.065 && abs(parquetNormal.y)>0.94;
          vec3 parquetRGB=texture2D(palaceParquet,vParquetWorld.xz*vec2(1.0,-1.0)/1.8).rgb;
          if(parquetWalkingFace) diffuseColor.rgb=parquetRGB;`)
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(parquetWalkingFace)roughnessFactor=0.64;')
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(parquetWalkingFace)metalnessFactor=0.0;');
    };
    surface.customProgramCacheKey=()=>oldKey+'|palace-parquet-v1';
    surface.needsUpdate=true;
  }
  return surfaces.size;
}
