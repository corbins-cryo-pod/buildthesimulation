import { DoubleSide, ShaderMaterial, UniformsLib, UniformsUtils } from 'three';

// Only the building's actual GLB glazing: not optics, screens, gaskets or
// translucent foliage. Preserve these names for the existing near/far bay LOD.
export function isPalaceGlazing(material) {
  return !!material?.transparent && /^(?:(?:Near|Far|Fixed) \/ .+ \/ Glass|Ground & lab . glass|Glass \| .+|Enclosure \| low-iron partition glass)$/i.test(material.name);
}

export const glazingVertex = `
  #include <common>
  #include <fog_pars_vertex>
  varying vec3 paneNormal, paneView;
  void main() {
    vec3 n = normal;
    #ifdef USE_INSTANCING
      // The same inverse-scale correction as Three's default normal shader.
      mat3 im = mat3(instanceMatrix);
      n /= vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));
      n = im * n;
    #endif
    paneNormal = normalMatrix * n;
    vec3 transformed = position;
    #include <project_vertex>
    paneView = -mvPosition.xyz;
    #include <fog_vertex>
  }
`;

export const glazingFragment = `
  #include <common>
  #include <fog_pars_fragment>
  uniform sampler2D hallReflection;
  uniform float hasHallReflection, daylight, baseAlpha;
  uniform vec3 zenith, horizon, sunDirection, glassTint;
  uniform float cloud, flash;
  varying vec3 paneNormal, paneView;
  void main() {
    vec3 n = normalize(paneNormal);
    vec3 v = normalize(paneView);
    if (dot(n,v) < 0.0) n = -n;
    float grazing = 1.0 - clamp(dot(n,v),0.0,1.0);
    // A stronger, smoother Fresnel response across the pane; keep the
    // front-facing portion clear enough to see the forest and lab.
    float fresnel = grazing*grazing;
    vec3 r = reflect(-v,n);
    // Convert the reflected direction to world space, independently for
    // each XR eye. The baked equirectangular map never needs a scene capture.
    r = normalize((vec4(r,0.0) * viewMatrix).xyz);
    vec3 sky = mix(horizon,zenith,smoothstep(0.0,0.85,r.y));
    vec3 reflection = sky;
    if (hasHallReflection > 0.5) {
      vec2 uv = vec2(atan(r.z,r.x)*0.159154943 + 0.5,
                     asin(clamp(r.y,-1.0,1.0))*0.318309886 + 0.5);
      vec3 hall = min(texture2D(hallReflection,uv).rgb,vec3(5.0));
      reflection = mix(sky,hall*(0.23+0.77*daylight)*(1.0-0.34*cloud),0.84);
    }
    // Two smooth specular lobes give the glass a polished finish without
    // tiny, alias-prone glints or additional render passes in stereo VR.
    float solar = max(dot(r,sunDirection),0.0);
    float lunar = max(dot(r,-sunDirection),0.0);
    float sun = pow(solar,24.0)*daylight*(1.0-cloud);
    float moon = pow(lunar,24.0)*(1.0-daylight)*(1.0-cloud);
    float sunGlint = pow(solar,72.0)*daylight*(1.0-cloud);
    float moonGlint = pow(lunar,64.0)*(1.0-daylight)*(1.0-cloud);
    reflection += vec3(1.0,0.88,0.70)*(sun*0.85+sunGlint*0.80)
                + vec3(0.55,0.70,1.0)*(moon*0.30+moonGlint*0.28);
    reflection += vec3(0.35,0.48,0.70)*flash*0.38;
    float opacity = clamp(baseAlpha + 0.50*fresnel + 0.08*sun + 0.045*moon,0.0,0.68);
    vec3 tint = glassTint*mix(0.22,0.70,daylight);
    gl_FragColor = vec4(mix(tint,reflection,0.88+0.12*fresnel),opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export function createPalaceGlazing(sky) {
  const shared = {
    zenith: sky.zenith, horizon: sky.horizon, sunDirection: sky.sunDirection,
    cloud: sky.cloud, flash: sky.flash,
    daylight: { value: 1 }, hallReflection: { value: null },
    hasHallReflection: { value: 0 },
  };
  function prepare(root) {
    const replacements = new Map();
    function replace(material) {
      if (!isPalaceGlazing(material) || material.userData.palaceGlazing) return material;
      if (!replacements.has(material)) {
        const glass = new ShaderMaterial({
          name: material.name,
          uniforms: {
            ...UniformsUtils.clone(UniformsLib.fog), ...shared,
            glassTint: { value: material.color.clone() },
            // Keep partitions a little clearer than the exterior envelope.
            baseAlpha: { value: /^(Ground & lab|Enclosure)/i.test(material.name)
              ? Math.max(0.12, Math.min(0.17, material.opacity))
              : Math.max(0.155, Math.min(0.21, material.opacity)) },
          },
          vertexShader: glazingVertex, fragmentShader: glazingFragment,
          transparent: true, depthTest: true, depthWrite: false,
          side: DoubleSide, fog: true,
        });
        // Both sides work from the interior and garden. Never submit the
        // separate back/front transparent draws used by default for glass.
        glass.forceSinglePass = true;
        glass.userData.palaceGlazing = true;
        replacements.set(material,glass);
      }
      return replacements.get(material);
    }
    root.traverse(mesh => {
      if (!mesh.isMesh) return;
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map(replace) : replace(mesh.material);
      if ([].concat(mesh.material).every(m => m.userData.palaceGlazing)) {
        mesh.castShadow = false;
        mesh.receiveShadow = false;
      }
    });
    for (const material of replacements.keys()) material.dispose();
  }
  return {
    prepare,
    setDaylight(value) { shared.daylight.value = value; },
    setReflectionMap(texture) {
      shared.hallReflection.value = texture;
      shared.hasHallReflection.value = texture ? 1 : 0;
    },
  };
}
