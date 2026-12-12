import {
  Color, Frustum, LinearMipmapLinearFilter, Matrix4, Mesh, Scene, ShaderMaterial,
  Sphere, Vector2, Vector3, WebGLRenderTarget,
} from 'three';

// All fitted steel tops share one horizontal plane. The overview meshes keep
// following the user's station and part transforms even when a working model
// has taken over drawing the instrument. Borrow just those coloured meshes.
const height = .90, reach = 7;

function reflectedInstruments(sources) {
  const scene = new Scene(), pairs = [];
  const material = new ShaderMaterial({
    vertexColors:true, toneMapped:false,
    vertexShader: `
      varying vec4 pigment;
      varying float aboveTop;
      void main() {
        vec4 reflected = modelMatrix * vec4(position,1.);
        aboveTop = ${height} - reflected.y;
        // Undo the mirror's Y flip for a soft overhead fill. Store premultiplied
        // coverage so blurred edges do not introduce a black fringe.
        float up = -dot(normalize(normalMatrix * normal),viewMatrix[1].xyz);
        float coverage = 1. - smoothstep(4.5, ${reach.toFixed(1)}, distance(cameraPosition,reflected.xyz));
        pigment = vec4(color.rgb * (.74 + .26 * up),1.) * coverage;
        gl_Position = projectionMatrix * viewMatrix * reflected;
      }`,
    fragmentShader: `
      varying vec4 pigment;
      varying float aboveTop;
      void main() {
        if (aboveTop < 0.) discard;
        gl_FragColor = pigment;
      }`,
  });
  for (const source of sources) {
    if (!source.geometry.boundingSphere) source.geometry.computeBoundingSphere();
    const image = new Mesh(source.geometry,material);
    image.matrixAutoUpdate = image.frustumCulled = image.visible = false;
    scene.add(image);
    pairs.push({source,image});
  }
  return {scene,pairs,material};
}

// Add the planar term after the wing probe and before Three evaluates the
// specular BRDF. Empty pixels retain the baked environment. Rolled edges,
// undersides and the drawers sharing this finish retain their normal lighting.
const planar = `
#if defined(RE_IndirectSpecular) && !defined(USE_INSTANCING)
  if (benchPixel.x > 0. && abs(vPalaceLampPosition.y - ${height}) < .002) {
    vec3 up = viewMatrix[1].xyz;
    float facing = smoothstep(.55,.95,dot(geometryNormal,up));
    vec2 uv = gl_FragCoord.xy * benchPixel + (geometryNormal.xy - up.xy) * .007;
    float blur = log2(1. + 32. * material.roughness * material.roughness);
    vec4 equipment = textureLod(benchMirror, uv, blur);
    radiance += .78 * facing * (equipment.rgb * benchLight - equipment.a * radiance);
  }
#endif
`;

export function createBenchReflections(furnitureGroup, overviewRoot) {
  const surface = furnitureGroup.getObjectByName('Rolled stainless work surfaces')?.material;
  if (!surface) return {setEnabled(){},update(){return false;},dispose(){}};
  // Remember source references before optional detail tiles stream in. Wait
  // until Cinematic is enabled to allocate a second scene or any GPU resources.
  const sources = [];
  overviewRoot.traverse(station => {
    if (!station.userData.equipmentId) return;
    station.traverse(source => {
      if (source.isMesh && source.geometry.attributes.color) sources.push(source);
    });
  });
  const mirror = new Matrix4().makeScale(1,-1,1).setPosition(0,2*height,0);
  const pose = new Matrix4(), bounds = new Sphere(), frustum = new Frustum();
  const view = new Matrix4(), captured = new Matrix4(), eye = new Vector3();
  const map = {value:null}, light = new Color(), pixel = new Vector2();
  const size = new Vector2(), clear = new Color();
  const previous = surface.onBeforeCompile, previousKey = surface.customProgramCacheKey;
  const key = previousKey.call(surface) + '|steel-reflections-v1';
  let enabled = false, closed = false, target, reflected;

  function compile(shader,renderer) {
    previous.call(this,shader,renderer);
    Object.assign(shader.uniforms,{benchMirror:map,benchPixel:{value:pixel},benchLight:{value:light}});
    shader.fragmentShader = `
      uniform sampler2D benchMirror;
      uniform vec2 benchPixel;
      uniform vec3 benchLight;
    ` + shader.fragmentShader.replace('#include <lights_fragment_end>',planar+'\n#include <lights_fragment_end>');
  }

  function setEnabled(value) {
    if (closed || enabled === value) return;
    enabled = value;
    surface.onBeforeCompile = enabled ? compile : previous;
    surface.customProgramCacheKey = enabled ? () => key : previousKey;
    surface.needsUpdate = true;
    if (enabled) reflected ??= reflectedInstruments(sources);
    else {
      target?.dispose();
      target = map.value = null;
      pixel.set(0,0);
    }
  }

  function capture(renderer,camera) {
    const output = renderer.getRenderTarget(), face = renderer.getActiveCubeFace();
    const mip = renderer.getActiveMipmapLevel(), shadows = renderer.shadowMap.enabled;
    const autoClear = renderer.autoClear, alpha = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    try {
      renderer.shadowMap.enabled = false;
      renderer.autoClear = true;
      renderer.setRenderTarget(target);
      renderer.setClearColor(0,0);
      renderer.render(reflected.scene,camera);
    } finally {
      renderer.setRenderTarget(output,face,mip);
      renderer.setClearColor(clear,alpha);
      renderer.autoClear = autoClear;
      renderer.shadowMap.enabled = shadows;
    }
  }

  function update(renderer,camera,day,clouds,lampLevel,benchLevel) {
    if (renderer.xr.isPresenting) setEnabled(false);
    if (!enabled) return false;
    camera.updateWorldMatrix(true,false);
    eye.setFromMatrixPosition(camera.matrixWorld);
    if (eye.y <= height || !furnitureGroup.visible || !overviewRoot.visible) {
      pixel.set(0,0);
      return false;
    }
    renderer.getDrawingBufferSize(size);
    const scale = Math.min(.5,640/size.x,384/size.y);
    const width = Math.max(1,Math.round(size.x*scale)), h = Math.max(1,Math.round(size.y*scale));
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(view,camera.coordinateSystem,camera.reversedDepth);
    let dirty = !pixel.x || !captured.equals(view) || target?.width !== width || target?.height !== h;
    let visible = false;
    for (const {source,image} of reflected.pairs) {
      source.updateWorldMatrix(true,false);
      pose.multiplyMatrices(mirror,source.matrixWorld);
      bounds.copy(source.geometry.boundingSphere).applyMatrix4(pose);
      const wanted = bounds.center.y - bounds.radius < height &&
        bounds.distanceToPoint(eye) < reach && frustum.intersectsSphere(bounds);
      if (wanted !== image.visible) { image.visible = wanted; dirty = true; }
      if (!wanted) continue;
      visible = true;
      if (!image.matrix.equals(pose)) {
        image.matrix.copy(pose);
        image.matrixWorldNeedsUpdate = dirty = true;
      }
    }
    if (!visible) { pixel.set(0,0); return false; }

    // Time and weather tint the cached albedo without triggering a redraw.
    const sun = day * (1 - .42*clouds), warm = .24*lampLevel + .07*benchLevel;
    light.setRGB(.025 + .61*sun + warm, .036 + .63*sun + .83*warm, .06 + .66*sun + .64*warm);
    pixel.set(1/size.x,1/size.y);
    if (!dirty) return false;

    target ??= new WebGLRenderTarget(width,h,{generateMipmaps:true,minFilter:LinearMipmapLinearFilter});
    target.setSize(width,h);
    pixel.set(0,0);
    capture(renderer,camera);
    map.value = target.texture;
    captured.copy(view);
    pixel.set(1/size.x,1/size.y);
    return true;
  }

  function dispose() {
    if (closed) return;
    setEnabled(false);
    closed = true;
    reflected?.material.dispose();
    reflected = null;
    sources.length = 0;
  }
  return {setEnabled,update,dispose};
}
