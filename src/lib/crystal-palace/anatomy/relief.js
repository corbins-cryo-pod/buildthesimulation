import * as THREE from 'three';

// An orthographic depth buffer is linear. Measure the rise of nearby surfaces
// in pixel units so shading works equally well on the mm and nm plates.
// Pair opposite samples to cancel the slope of flat, tilted membranes.
export function createRelief(renderer) {
  const size = new THREE.Vector2();
  const target = new THREE.WebGLRenderTarget(1, 1, {
    depthTexture: new THREE.DepthTexture(1, 1),
    samples: Math.min(4, renderer.capabilities.maxSamples)
  });
  const uniforms = {
    tissue: {value: target.texture}, depths: {value: target.depthTexture},
    size: {value: size}, range: {value: 1}
  };
  const material = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: `void main() { gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `
      uniform sampler2D tissue, depths;
      uniform vec2 size;
      uniform float range;
      float slope(vec2 pixel, float depth, float r) {
        float d = texture2D(depths, pixel / size).r;
        float z = (depth - d) * range;
        return z * inversesqrt(z*z + r*r) * (1. - smoothstep(r*2.,r*6.,abs(z)));
      }
      void main() {
        vec2 p = gl_FragCoord.xy;
        vec4 c = texture2D(tissue, p / size);
        if (c.a == 0.) discard;
        float depth = texture2D(depths, p / size).r;
        float radius = clamp(min(size.x,size.y)*.0035, 1.5, 5.);
        float sum = 0.;
        // Rotate the sample spiral per pixel to avoid bands at sharp edges.
        float phi = 3.14159 * fract(52.982 * fract(dot(p, vec2(.06711056, .00583715))));
        vec2 axis = vec2(cos(phi),sin(phi));
        for (int i=0; i<12; ++i) {
          vec2 offset = round(axis * radius);
          float rise = slope(p+offset,depth,radius) + slope(p-offset,depth,radius);
          sum += max(0., rise - .08);
          axis = mat2(.73737,.67549,-.67549,.73737) * axis;
          radius *= 1.23;
        }
        // Resolve coverage in linear space, then premultiply for the canvas.
        gl_FragColor = vec4(c.rgb / c.a * exp(-sum * .19), c.a);
        #include <colorspace_fragment>
        gl_FragColor.rgb *= c.a;
      }`
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  const screen = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    render(scene, camera) {
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x, size.y);
      uniforms.range.value = (camera.far - camera.near) * size.y * camera.zoom / (camera.top - camera.bottom);
      renderer.setRenderTarget(target);
      try { renderer.render(scene, camera); }
      finally { renderer.setRenderTarget(null); }
      renderer.render(quad, screen);
    },
    dispose() { target.dispose(); material.dispose(); quad.geometry.dispose(); }
  };
}
