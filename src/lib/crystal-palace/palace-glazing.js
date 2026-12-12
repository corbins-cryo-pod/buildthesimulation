import { probeGLSL, probeUniforms } from './palace-probes.js';
import { DoubleSide, ShaderMaterial, UniformsLib, UniformsUtils } from 'three';

// Only the building's actual GLB glazing: not optics, screens, gaskets or
// translucent foliage. Preserve these names for the existing near/far bay LOD.
export function isPalaceGlazing(material) {
  return !!material?.transparent && /^(?:(?:Near|Far|Fixed) \/ .+ \/ Glass|Ground & lab . glass|Glass \| .+|Enclosure \| low-iron partition glass)$/i.test(material.name);
}

export const glazingVertex = `
  #include <common>
  #include <fog_pars_vertex>
  varying vec3 paneNormal, paneView, paneWorld;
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
    // Recover world metres after the GLB instance and any door animation.
    paneWorld = cameraPosition - (vec4(paneView, 0.0) * viewMatrix).xyz;
    #include <fog_vertex>
  }
`;

export const glazingFragment = `
  #include <common>
  #include <fog_pars_fragment>
  ${probeGLSL}
  uniform sampler2D hallReflection, forestReflection;
  uniform float hasHallReflection, hasForestReflection, exteriorPane;
  uniform float daylight, baseAlpha;
  uniform vec3 zenith, horizon, sunDirection, glassTint;
  uniform float cloud, flash;
  varying vec3 paneNormal, paneView, paneWorld;

  // Project onto an enclosing sphere before sampling the central probe.
  // This moves the opposite arcade across the panes as the visitor walks.
  // Let floor rays travel to the lower hemisphere too, so the downward
  // pole of the panorama stays well below eye level.
  vec3 hallDirection(vec3 p, vec3 ray) {
    vec3 offset = p - vec3(0.0, 5.0, 0.0);
    float b = dot(offset, ray);
    float t = sqrt(max(0.0, b*b + 17.5*17.5 - dot(offset,offset))) - b;
    return normalize(p + ray*t - vec3(0.0, 1.7, 0.0));
  }
  vec4 panorama(sampler2D source, vec2 uv) {
    return texture2D(source, uv);
  }
  void main() {
    vec3 n = normalize(paneNormal);
    vec3 v = normalize(paneView);
    if (dot(n,v) < 0.0) n = -n;
    vec3 worldNormal = (vec4(n,0.0) * viewMatrix).xyz;
    bool outside = exteriorPane > 0.5 && dot(worldNormal, paneWorld - vec3(0.,5.,0.)) > 0.0;

    // Small rolling variations disturb only the reflected ray. Keep the
    // transmitted view through the real geometry crisp in both eyes.
    vec2 wave = sin(vec2(dot(paneWorld,vec3(3.4,1.2,-2.9)),
                         dot(paneWorld,vec3(-1.6,7.5,3.6))));
    vec3 ripple = vec3(wave.x, wave.y, wave.x * .6 - wave.y * .4);
    n = normalize(n + mat3(viewMatrix) * ripple * .0018);
    float grazing = 1.0 - clamp(dot(n,v),0.0,1.0);
    float shoulder = grazing*grazing;
    float fresnel = shoulder*shoulder*grazing;
    vec3 r = reflect(-v,n);
    r = normalize((vec4(r,0.0) * viewMatrix).xyz);
    vec3 sky = mix(horizon,zenith,smoothstep(0.0,0.85,r.y));
    vec3 reflection = sky;
    float illumination = (0.12+0.88*daylight)*(1.0-0.42*cloud);
    // The outward-facing glass reflects the
    // panorama already bound to the forest ridge, never the room behind it.
    if (outside && hasForestReflection > 0.5) {
      vec2 uv = vec2(fract(atan(r.z,r.x)*0.159154943 + 1.0),
                     clamp(0.51 - r.y * 0.94, 0.01, 0.99));
      vec4 forest = panorama(forestReflection,uv);
      vec3 garden = mix(vec3(.033,.052,.027),forest.rgb,smoothstep(-.68,-.18,r.y));
      reflection = mix(sky,garden * illumination * 1.55,forest.a * smoothstep(.04,.31,uv.y));
    } else if (!outside && hasHallReflection > 0.5) {
      vec3 ray = hallDirection(paneWorld,r);
      vec2 uv = vec2(atan(ray.z,ray.x)*0.159154943 + 0.5,
                     asin(clamp(ray.y,-1.0,1.0))*0.318309886 + 0.5);
      vec3 hall = min(panorama(hallReflection,uv).rgb,vec3(4.0));
      // The roof, atrium centre, XR and fast mode keep the original hall.
      // Nearby interior panes see the same wing and lit fixtures as the steel.
      vec3 room = palaceLocalReflection(paneWorld,r,.42,.88,hall * illumination);
      reflection = mix(room,sky,0.04 + 0.36*smoothstep(0.0,0.95,ray.y));
    }

    float solar = max(dot(r,sunDirection),0.0);
    float lunar = max(dot(r,-sunDirection),0.0);
    float sun = pow(solar,72.0)*daylight*(1.0-cloud);
    float moon = pow(lunar,64.0)*(1.0-daylight)*(1.0-cloud);
    float sunGlint = sun * smoothstep(.995,.9997,solar);
    float moonGlint = moon * smoothstep(.995,.9997,lunar);
    reflection += vec3(1.0,0.88,0.70)*(sun*0.62+sunGlint*2.6)
                + vec3(0.55,0.70,1.0)*(moon*0.18+moonGlint*0.70);
    reflection += vec3(0.35,0.48,0.70)*flash*0.38;

    // Schlick's grazing term with a broad shoulder for the second interface.
    // The two faces together reflect roughly 8% at normal incidence.
    float opacity = clamp(0.58*baseAlpha + 0.50*fresnel + 0.13*shoulder
                         + 0.09*sun + 0.23*sunGlint + 0.065*moonGlint,0.0,0.68);
    vec3 tint = glassTint * mix(0.10,0.47,daylight);
    gl_FragColor = vec4(mix(tint,reflection,0.93+0.07*fresnel),opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export function createPalaceGlazing(sky, probes = probeUniforms()) {
  const shared = {
    ...probes,
    zenith: sky.zenith, horizon: sky.horizon, sunDirection: sky.sunDirection,
    cloud: sky.cloud, flash: sky.flash,
    daylight: { value: 1 }, hallReflection: { value: null },
    hasHallReflection: { value: 0 },
    forestReflection: { value: null }, hasForestReflection: { value: 0 },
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
            exteriorPane: { value: /^(Near|Far|Fixed) \/ /.test(material.name) ? 1 : 0 },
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
    setForestMap(texture) {
      shared.forestReflection.value = texture;
      shared.hasForestReflection.value = texture ? 1 : 0;
    },
    setReflectionMap(texture) {
      shared.hallReflection.value = texture;
      shared.hasHallReflection.value = texture ? 1 : 0;
    },
  };
}
