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
  const texture = await new TextureLoader().loadAsync(new URL('floor-contact.webp?v=atrium1', assetBase).href);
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

// Preserve the original bake everywhere except where a floor-standing tool has
// moved. Those patches use a second bake containing the fixed benches and shell.
export async function createEquipmentFloorShadows(texture, base) {
  const fixed = await new TextureLoader().loadAsync(new URL('fixed-floor-contact.webp?v=atrium1', base).href);
  const source = texture.image;
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext('2d');
  const pixels = canvas.width / 32;
  const moved = new Map();
  function repaint() {
    if (!moved.size) {
      texture.image = source;
    } else {
      context.drawImage(source, 0, 0);
      for (const {bounds} of moved.values()) {
        const [x0,,z0,x1,,z1] = bounds;
        const x = Math.max(0, Math.floor((16 + x0 - 1.1) * pixels));
        const y = Math.max(0, Math.floor((16 + z0 - 1.2) * pixels));
        const w = Math.min(canvas.width, Math.ceil((16 + x1 + .45) * pixels)) - x;
        const h = Math.min(canvas.height, Math.ceil((16 + z1 + .45) * pixels)) - y;
        if (w > 0 && h > 0) context.drawImage(fixed.image, x,y,w,h, x,y,w,h);
      }
      texture.image = canvas;
    }
    texture.needsUpdate = true;
  }
  return {
    update(id, bounds, delta, phase) {
      if (!context || bounds[1] > .18 || phase === 'update' || phase === 'begin') return;
      const m = delta.elements;
      const [x0,y0,z0,x1,,z1] = bounds;
      const x = (x0+x1)/2, z = (z0+z1)/2;
      const dx = m[0]*x + m[4]*y0 + m[8]*z + m[12]-x;
      const dz = m[2]*x + m[6]*y0 + m[10]*z + m[14]-z;
      if (Math.hypot(dx,dz) > .04 || Math.abs(m[0]-1) > .005) moved.set(id,{bounds});
      else if (!moved.delete(id)) return;
      repaint();
    },
    dispose() { fixed.dispose(); }
  };
}
