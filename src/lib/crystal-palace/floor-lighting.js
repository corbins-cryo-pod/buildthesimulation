import { RedFormat, TextureLoader } from 'three';

// The ground floor spans the XY plane of the Blender scene. In the walkthrough
// north is -Z. The map covers 32 m, centred on the original survey origin.
const projectContact = `
vec4 floorContactPosition = vec4(transformed, 1.0);
#ifdef USE_BATCHING
  floorContactPosition = batchingMatrix * floorContactPosition;
#endif
#ifdef USE_INSTANCING
  floorContactPosition = instanceMatrix * floorContactPosition;
#endif
vFloorContactPosition = (modelMatrix * floorContactPosition).xyz;`;

export async function loadFloorLighting(assetBase) {
  const texture = await new TextureLoader().loadAsync(new URL('floor-contact.webp', assetBase).href);
  texture.format = RedFormat;
  texture.anisotropy = 4;
  return texture;
}

export function applyFloorLighting(architecture, texture) {
  const surfaces = new Set();
  architecture.traverse(mesh => {
    if (!mesh.isMesh) return;
    for (const material of [].concat(mesh.material)) {
      if (/parquet|concrete|ground & lab.*solid/i.test(material.name)) surfaces.add(material);
    }
  });

  for (const surface of surfaces) {
    // The ground/lab batch includes walls. Limit contact attenuation to the
    // height of the ground finishes so the enclosure above retains its own light.
    const compile = surface.onBeforeCompile;
    surface.onBeforeCompile = function(shader, renderer) {
      compile.call(this, shader, renderer);
      shader.uniforms.floorContact = { value: texture };
      shader.vertexShader = 'varying vec3 vFloorContactPosition;\n' + shader.vertexShader
        .replace('#include <project_vertex>', '#include <project_vertex>\n' + projectContact);
      shader.fragmentShader = 'varying vec3 vFloorContactPosition;\nuniform sampler2D floorContact;\n' +
        shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          if (vFloorContactPosition.y < 0.035) {
            vec2 floorUV = vFloorContactPosition.xz * vec2(1.0, -1.0) / 32.0 + 0.5;
            diffuseColor.rgb *= texture2D(floorContact, floorUV).r;
          }`);
    };
    surface.needsUpdate = true;
  }
}
