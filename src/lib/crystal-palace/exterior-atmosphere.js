import { Color, Vector4 } from 'three';

// Integrate only the portion of the sight line outside the glass cylinder.
// Evaluate at vertices (including instanced blades) so the stereo path needs
// neither a scene depth copy nor another texture lookup per layer of foliage.
const gardenAir = /* glsl */ `
  vec2 forestAir(vec3 ray) {
    float distanceToEye = max(.001, length(ray));
    float d2 = max(.00001, dot(ray.xz, ray.xz));
    float centre = -dot(cameraPosition.xz, ray.xz) / d2;
    float chord = sqrt(max(0., centre * centre +
      (15.8 * 15.8 - dot(cameraPosition.xz, cameraPosition.xz)) / d2));
    float enter = clamp(centre - chord, 0., 1.);
    float exitAt = clamp(centre + chord, 0., 1.);
    float metres = distanceToEye * (1. - (exitAt - enter));

    // Clear air immediately beside the path. The lower ravine retains
    // more moisture than the sunlit crowns above the gallery.
    float height = cameraPosition.y + ray.y * (.5 + .5 * (exitAt - enter));
    float humidity = 1. - .68 * smoothstep(1., 17., height)
      + .47 * (1. - smoothstep(-8., 1., height));
    float depth = max(0., metres - 2.) * humidity * gardenMist.w;
    float intoLight = max(0., dot(ray / distanceToEye, gardenSun.xyz));
    float scatter = gardenSun.w * pow(intoLight, 6.);
    return vec2(1. - exp(-min(.95, depth)), scatter);
  }
`;

export function createExteriorAtmosphere() {
  const prepared = new WeakSet();
  const tint = new Color();
  const mist = { value: new Vector4(0,0,0,0) };
  const sun = { value: new Vector4(0,1,0,0) };

  function update(horizon, direction, day, cloud, twilight, flash) {
    // Work in linear colour before tonemapping. Keep nocturnal fog dim
    // and let cloud cover suppress the warm forward-scattering lobe.
    tint.copy(horizon).multiplyScalar(.28 + .10 * day).addScalar(.095 * flash);
    mist.value.set(tint.r * .76, tint.g, tint.b * .97, .0095 + .011 * cloud + .005 * twilight);
    sun.value.set(direction.x, direction.y, direction.z, day * (1 - cloud) * (.17 + .12 * twilight));
  }

  function prepare(material) {
    if (!material?.fog || prepared.has(material) ||
        !(material.isMeshBasicMaterial || material.isMeshStandardMaterial ||
          material.isMeshLambertMaterial || material.isMeshPhongMaterial)) return;
    prepared.add(material);
    const compile = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + '|forest-air';
    material.onBeforeCompile = function(shader, renderer) {
      compile.call(this, shader, renderer);
      shader.uniforms.gardenMist = mist;
      shader.uniforms.gardenSun = sun;
      const declarations = 'uniform vec4 gardenMist; varying vec2 vForestAir;\n';
      shader.vertexShader = declarations + 'uniform vec4 gardenSun;\n' + gardenAir +
        shader.vertexShader.replace('#include <project_vertex>', `$&
          vForestAir = forestAir((vec4(mvPosition.xyz, 0.) * viewMatrix).xyz);
        `);
      shader.fragmentShader = declarations + shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 airLight = gardenMist.rgb + vForestAir.y * vec3(1., .81, .52);
        outgoingLight = mix(outgoingLight, airLight, vForestAir.x);
        $&`);
    };
    material.needsUpdate = true;
  }

  function apply(...roots) {
    for (const root of roots) root?.traverse(mesh => {
      if (!mesh.isMesh) return;
      if (Array.isArray(mesh.material)) mesh.material.forEach(prepare);
      else prepare(mesh.material);
    });
  }
  return { update, apply };
}
