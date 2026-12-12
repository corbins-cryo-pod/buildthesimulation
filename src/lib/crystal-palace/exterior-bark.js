// Work in metres across the survey sectors and instanced palms. Project the
// bark plate along both vertical planes, favouring the least stretched one.
// The existing UVs still carry the fine relief on the foreground banyans.
const point = `
  vec4 woodPoint = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    woodPoint = instanceMatrix * woodPoint;
  #endif
  vTimber = (modelMatrix * woodPoint).xyz;
`;

// Convert millimetres of bark relief into a view-space normal perturbation.
// The area estimate suppresses implausibly steep slopes at grazing angles.
const relief = `
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  vec3 slope = cross(dy, normal) * dFdx(barkHeight) + cross(normal, dx) * dFdy(barkHeight);
  normal = normalize(normal - slope * (2. / max(1.e-7, dot(dx, dx) + dot(dy, dy))));
`;

// Moisture varies more slowly than the fissures. Rotate the growth field
// across them so patches can wrap around a trunk and continue onto its roots.
// The blue channel separates the pale crusts from the ochre wood in the plate.
const growth = `
  vec2 colonyA = vec2(.41*vTimber.x, -.49*vTimber.y + .14*vTimber.x);
  vec2 colonyB = vec2(.41*vTimber.z, -.49*vTimber.y - .14*vTimber.z);
  vec3 colony = mix(texture2D(map, colonyA, 1.).rgb, texture2D(map, colonyB, 1.).rgb, axis);
  float moisture = colony.g + .19*nWorld.y + .07*nWorld.z;
  float moss = smoothstep(.64, .86, moisture + .09*(.55 - grain));
  float crust = smoothstep(.56, .78, cortex.b) * (1. - .78*moss);
  float cavity = 1. - smoothstep(.36, .61, grain);
  vec3 wood = diffuseColor.rgb;
  float tone = dot(wood, vec3(.45, .42, .13));
  // Recover some neutral fibre colour under the baked warm timber tint.
  wood = mix(wood, vec3(tone), .38) * vec3(1.27, 1.45, 1.62);
  wood *= 1.18 - .55*cavity;
  wood = mix(wood, (tone + .033)*vec3(.81, 1.41, .41), moss);
  diffuseColor.rgb = mix(wood, (tone + .103)*vec3(.95, 1.07, .78), crust);
  roughnessFactor = mix(roughnessFactor - .11*cavity, .97, max(crust, moss));
  float barkHeight = -.009*cavity + .004*moss + .0015*crust;
`;

const prepared = new WeakSet();

function finish(material, family, fragment, palmMap) {
  if (prepared.has(material)) return;
  prepared.add(material);
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '|bark-' + family;
  material.onBeforeCompile = function(shader, renderer) {
    previous.call(this, shader, renderer);
    if (palmMap) shader.uniforms.palmBark = {value:palmMap};
    shader.vertexShader = 'varying vec3 vTimber;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', '$&\n' + point);
    const samplers = palmMap ? 'uniform sampler2D palmBark;\n' : '';
    shader.fragmentShader = 'varying vec3 vTimber;\n' + samplers + shader.fragmentShader.replace(
      '#include <normal_fragment_maps>', `$&\n{\n${fragment}\n}`);
  };
  material.needsUpdate = true;
}

export function finishForestTimber(forest) {
  let bark;
  forest.traverse(({material}) => {
    if (!material?.isMeshStandardMaterial || !material.map || !material.normalMap ||
        material.name !== 'Weathered banyan cortex and fluted bark') return;
    bark = material;
    finish(material, 'banyan', `
      vec3 nWorld = inverseTransformDirection(nonPerturbedNormal,viewMatrix);
      float axis = smoothstep(.28,.87,abs(nWorld.x));
      vec2 a = vTimber.xy * vec2(.52,-.24);
      vec2 b = vTimber.zy * vec2(.52,-.24) + .25;
      vec3 cortex = mix(texture2D(map,a,1.5).rgb, texture2D(map,b,1.5).rgb, axis);
      float grain = dot(cortex, vec3(.32,.56,.12));
      ${growth}
      ${relief}
    `);
  });
  return bark;
}

export function finishPalmTrunk(mat, bark) {
  finish(mat, 'palm', `
    if (lamina < .001) {
      float woody = step(.001, vMapUv.x) * (1. - smoothstep(.01,.047,diffuseColor.g-diffuseColor.r));
      vec3 q = vTimber * vec3(1.2, -.76, 1.2);
      vec3 n = inverseTransformDirection(normal,viewMatrix);
      float axis = smoothstep(.22,.78,abs(n.x));
      vec3 fibres = mix(texture2D(palmBark,q.xy).rgb,texture2D(palmBark,q.zy+.23).rgb,axis);
      float grain = dot(fibres,vec3(.32,.56,.12));
      float scar = vMapUv.x * 255.;
      float seam = abs(fract(scar+.5)-.5);
      float width = max(.02,fwidth(scar));
      float ridge = (1. - smoothstep(.011,.045+width,seam)) * min(1.,.15/width);
      float patina = smoothstep(.43,.69,fibres.b);
      vec3 shell = vec3(clamp(.15 + 1.42*grain - .38*ridge,.25,1.33));
      shell *= mix(vec3(1.), vec3(.84,1.04,.82), patina);
      diffuseColor.rgb *= mix(vec3(1.), shell, woody);
      float barkHeight = woody * (.003*grain - .004*ridge);
      ${relief}
    }
  `, bark.map);
}
