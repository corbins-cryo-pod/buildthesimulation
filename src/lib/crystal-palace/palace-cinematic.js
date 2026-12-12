// Desktop only. Resolve the ordinary scene once, then reuse its depth and the
// cached solar shadow map. No additional geometry, normal or light passes.
import {
  DepthTexture, HalfFloatType, Matrix4, NearestFilter, NoBlending,
  ShaderMaterial, Vector2, Vector3, WebGLRenderTarget,
} from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const vertexShader = `
  varying vec2 screenUV;
  void main() {
    screenUV = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;
const depthGLSL = `
  varying vec2 screenUV;
  uniform sampler2D sceneDepth;
  uniform vec2 clipPlanes;
  float eyeDistance(vec2 uv) {
    float z = texture2D(sceneDepth, uv).x;
    return clipPlanes.x * clipPlanes.y / mix(clipPlanes.y, clipPlanes.x, z);
  }
`;
const lightGLSL = depthGLSL + `
  uniform highp sampler2DShadow sunDepth;
  uniform mat4 viewToShadow, eyeToWorld;
  uniform vec2 rayScale, texel;
  uniform vec3 toSun;
  uniform float sunWeight;
  vec3 ray(vec2 uv) {
    return vec3((uv * 2. - 1.) * rayScale, -1.);
  }
  vec3 point(vec2 uv) { return ray(uv) * eyeDistance(uv); }
  // Select the shallower depth discontinuity on each axis. Differentiation
  // across an instrument silhouette would assign the wall's normal to its rim.
  vec3 tangentAt(vec2 uv, vec3 p, vec2 delta) {
    vec3 a = point(uv + delta) - p, b = p - point(uv - delta);
    return abs(a.z) < abs(b.z) ? a : b;
  }
  float occlusion(vec2 uv, vec3 p, float noise) {
    if (-p.z > 34.) return 0.;
    vec3 dx = tangentAt(uv,p,vec2(texel.x,0.));
    vec3 dy = tangentAt(uv,p,vec2(0.,texel.y));
    vec3 n = normalize(cross(dx,dy));
    float phi = noise * 6.283185;
    vec2 direction = vec2(cos(phi),sin(phi));
    float sum = 0.;
    // Two physical scales, a tight radius for cabinet feet and a broader
    // one at wall returns. Limit the pixel radius for close control panels.
    float radius = clamp(-p.z * .045, .09, .58);
    vec2 extent = min(vec2(.11), radius / (-2. * p.z * rayScale));
    for (int i = 0; i < 16; ++i) {
      float t = (float(i)+.5)/16.;
      vec2 at = uv + direction * extent * (.065 + .935*t*t);
      vec3 v = point(at) - p;
      float d = max(.0001, length(v));
      float cosine = max(0., (dot(v,n) - .0018) / d - .055);
      sum += cosine * max(0., 1. - d*d/(radius*radius));
      direction = mat2(-.737369, .675490, -.675490, -.737369) * direction;
    }
    return min(.54, sum * .198) * (1. - smoothstep(19.,34.,-p.z));
  }
  float shafts(vec3 p, float noise) {
    if (sunWeight < .001) return 0.;
    vec3 dir = normalize(p);
    float travel = min(length(p), 32.);
    vec3 stride = dir * (travel / 16.);
    vec3 stepUV = mat3(viewToShadow) * stride;
    vec3 stepWS = mat3(eyeToWorld) * stride;
    vec3 shadowUV = viewToShadow[3].xyz + stepUV * noise;
    vec3 world = eyeToWorld[3].xyz + stepWS * noise;
    float visibility = 0.;
    for (int i = 0; i < 16; ++i) {
      if (all(greaterThan(shadowUV, vec3(0.))) && all(lessThan(shadowUV, vec3(1.)))) {
        // Moist air beneath the canopy scatters more direct light. Use
        // the same jittered samples for the window and leaf silhouettes.
        float outside = smoothstep(15.8*15.8, 18.*18., dot(world.xz, world.xz));
        float damp = 1. - smoothstep(1., 14., world.y);
        visibility += texture(sunDepth, shadowUV) * (1. + 2.9 * outside * damp);
      }
      shadowUV += stepUV;
      world += stepWS;
    }
    float forward = max(0.,dot(dir,toSun));
    float phase = .18 + 1.25 * pow(forward,5.);
    return sunWeight * phase * travel * visibility * (.0026 / 16.);
  }
  void main() {
    vec3 p = point(screenUV);
    float noise = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
    gl_FragColor = vec4(occlusion(screenUV,p,noise), shafts(p,noise), -p.z, 1.);
  }
`;
const resolveGLSL = depthGLSL + `
  uniform sampler2D beauty, atmosphere;
  uniform vec3 sunlight;
  uniform vec2 pixel;
  void main() {
    float depth = eyeDistance(screenUV);
    vec3 sceneColor = texture2D(beauty, screenUV).rgb;
    vec2 light = vec2(0.);
    float weight = .001;
    // Joint bilateral upsampling keeps the half-resolution light on its
    // original surface, including around cables and narrow mullions.
    for (int y=-1; y<=1; ++y) for (int x=-1; x<=1; ++x) {
      vec2 delta = vec2(float(x),float(y));
      vec3 tap = texture2D(atmosphere,screenUV + delta*pixel).rgb;
      float diff = (tap.b-depth)/max(.014,.018*depth);
      float w = 1. / ((1. + dot(delta,delta)) * (1. + diff*diff));
      light += w * tap.rg;
      weight += w;
    }
    light /= weight;
    vec3 color = sceneColor * (1. - light.r) + sunlight * light.g;
    gl_FragColor = vec4(color,1.);
    #include <tonemapping_fragment>
    // A mild print contrast curve after AgX. Hold neutral greys through
    // the midtones and let bright panes roll off before sRGB encoding.
    vec3 printColor = gl_FragColor.rgb;
    float luma = dot(printColor, vec3(.2126,.7152,.0722));
    vec3 chroma = mix(vec3(luma),printColor,1.19);
    vec3 density = pow(max(vec3(0.),chroma),vec3(1.12));
    gl_FragColor.rgb = clamp(density * (1.32 - .32*density),0.,1.);
    #include <colorspace_fragment>
  }
`;

export function supportsCinematic(renderer) {
  return renderer.capabilities.maxTextureSize >= 4096 &&
    renderer.extensions.has('EXT_color_buffer_float');
}

export function createPalaceCinematic(renderer, camera, sun) {
  const size = new Vector2();
  const depthTexture = new DepthTexture(1,1);
  const sceneTarget = new WebGLRenderTarget(1,1, {
    type: HalfFloatType, depthTexture, samples: Math.min(4, renderer.capabilities.maxSamples),
  });
  const lightTarget = new WebGLRenderTarget(1,1, {
    type: HalfFloatType, depthBuffer:false, minFilter:NearestFilter, magFilter:NearestFilter,
  });
  const uniforms = {
    sceneDepth:{value:depthTexture}, beauty:{value:sceneTarget.texture},
    atmosphere:{value:lightTarget.texture}, clipPlanes:{value:new Vector2()},
    pixel:{value:new Vector2()}, texel:{value:new Vector2()}, rayScale:{value:new Vector2()},
    sunDepth:{value:null}, viewToShadow:{value:new Matrix4()}, toSun:{value:new Vector3()},
    sunWeight:{value:0}, sunlight:{value:sun.color}, eyeToWorld:{value:camera.matrixWorld},
  };
  function pass(fragmentShader, toneMapped) {
    return new FullScreenQuad(new ShaderMaterial({
      uniforms, vertexShader, fragmentShader, toneMapped,
      depthWrite:false, depthTest:false, blending:NoBlending,
    }));
  }
  const scatter = pass(lightGLSL,false), composite = pass(resolveGLSL,true);
  function render(scene) {
    renderer.getDrawingBufferSize(size);
    const width = Math.max(1, size.x), height = Math.max(1, size.y);
    sceneTarget.setSize(width,height);
    lightTarget.setSize(Math.ceil(width/2),Math.ceil(height/2));
    uniforms.clipPlanes.value.set(camera.near,camera.far);
    uniforms.rayScale.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
    uniforms.texel.value.set(1/width,1/height);
    uniforms.pixel.value.set(1/lightTarget.width,1/lightTarget.height);
    const target = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(sceneTarget);
      renderer.render(scene,camera);
      // Only now is the directional depth texture guaranteed to be allocated.
      uniforms.sunDepth.value = sun.shadow.map.depthTexture;
      uniforms.viewToShadow.value.multiplyMatrices(sun.shadow.matrix,camera.matrixWorld);
      uniforms.toSun.value.subVectors(sun.position,sun.target.position).transformDirection(camera.matrixWorldInverse);
      uniforms.sunWeight.value = Math.max(0, (sun.intensity - .4) / 3.5);
      renderer.setRenderTarget(lightTarget);
      scatter.render(renderer);
    } finally {
      renderer.setRenderTarget(target);
    }
    composite.render(renderer);
  }
  function dispose() {
    for (const quad of [scatter,composite]) {quad.material.dispose();quad.dispose();}
    sceneTarget.dispose();
    lightTarget.dispose();
  }
  return {render, dispose};
}
