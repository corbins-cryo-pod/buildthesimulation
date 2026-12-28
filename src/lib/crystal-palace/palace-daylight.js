import {
  BackSide, Color, DirectionalLight, DoubleSide, FogExp2, HemisphereLight,
  MathUtils, Mesh, MeshBasicMaterial, PCFShadowMap, ShaderMaterial, SphereGeometry, Vector3,
} from 'three';

import { createExteriorAtmosphere } from './exterior-atmosphere.js';
import { createPalaceGlazing } from './palace-glazing.js';

const { clamp, lerp, smoothstep } = MathUtils;
const palette = {
  zenithDay: 0x598cc0, horizonDay: 0xd1e3e6, zenithNight: 0x111d35, horizonNight: 0x233244,
  zenithDusk: 0x706d93, horizonDusk: 0xf0a372,
  cloudHigh: 0x697d91, cloudLow: 0xa0b2be, nightCloud: 0x172332,
  overhead: 0xbacfe8, ground: 0xb4987d, moonSky: 0x92acd5, moonGround: 0x425066,
  daylight: 0xffebcd, sunset: 0xffa568, moonlight: 0xa9c7ef, overcast: 0xd0ddea,
};
for (const key in palette) palette[key] = new Color(palette[key]);

// The dome has no parallax. Both eyes see a common celestial sphere, even at the
// distant jungle viewpoints. Geometry and transparent glazing still depth-test normally.
function createSky() {
  const uniforms = {
    zenith: { value: new Color() }, horizon: { value: new Color() },
    sunDirection: { value: new Vector3() }, cloud: { value: 0 },
    night: { value: 0 }, twilight: { value: 0 }, flash: { value: 0 },
  };
  const sky = new Mesh(new SphereGeometry(1, 32, 20), new ShaderMaterial({
    uniforms, side: BackSide, depthWrite: false,
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        vec4 clip = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 280.0, 1.0);
        gl_Position = clip.xyww;
      }`,
    fragmentShader: `
      uniform vec3 zenith, horizon, sunDirection;
      uniform float cloud, night, twilight, flash;
      varying vec3 vDirection;
      float hash21(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * 0.1031);
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f*f*(3.0-2.0*f);
        return mix(mix(hash21(i), hash21(i+vec2(1.,0.)),u.x),
                   mix(hash21(i+vec2(0.,1.)),hash21(i+1.),u.x),u.y);
      }
      void main() {
        vec3 d = normalize(vDirection);
        float h = max(d.y, 0.0);
        float solar = max(dot(d,sunDirection), 0.0);
        float lunar = max(dot(d,-sunDirection), 0.0);
        float clear = 1.0 - cloud;
        vec3 color = mix(horizon, zenith, pow(h, .53));
        color += vec3(1.0,.41,.12) * twilight * pow(solar, 6.) * .46 * clear;
        color += vec3(1.0,.81,.60) * (pow(solar, 90.)*.28 + smoothstep(.99988,.99998,solar)*4.0) * clear;
        color += vec3(.57,.72,1.0) * (pow(lunar, 110.)*.10 + smoothstep(.99976,.99994,lunar)*1.25) * night * clear;
        if (d.y > 0.0) {
          vec2 plane = d.xz / (.32 + h) * 4.3;
          float field = noise(plane)*.60 + noise(plane*2.03 + 3.1)*.29 + noise(plane*4.05 - 9.7)*.11;
          float cover = smoothstep(.60-cloud*.34, .84-cloud*.24, field);
          color *= 1.0 - cover*(.11+.35*cloud);
          color += vec3(.43,.51,.60)*cover*(.13+.14*solar)*clear*(1.0-night);
          // Octahedral sky coordinates avoid concentrating stars at the poles.
          vec2 star = d.xz / (abs(d.x)+h+abs(d.z)) * 285.0;
          float radius = length(fract(star)-.5);
          color += vec3(.66,.77,1.0) * (.8 * (1.-smoothstep(.03,.24,radius)) *
                   step(.993,hash21(floor(star))) * night * clear*clear * smoothstep(.07,.34,h));
        }
        float strike = pow(max(dot(d, normalize(vec3(.66,.34,.75))),0.0),7.);
        color += vec3(.42,.54,.73) * flash * strike;
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.name = 'Jungle sky';
  sky.frustumCulled = false;
  sky.renderOrder = 100;
  return sky;
}

export function createPalaceDaylight({ scene, renderer, detailed, probes, shadowEvidence = null }) {
  const sky = createSky();
  const uniforms = sky.material.uniforms;
  const glazing = createPalaceGlazing(uniforms, probes);
  const atmosphere = createExteriorAtmosphere();
  const hemi = new HemisphereLight();
  hemi.name = 'Sky and ground bounce';
  const key = new DirectionalLight();
  key.name = 'Sun and moon';
  key.target.position.y = 7.5;
  key.castShadow = true;
  const camera = key.shadow.camera;
  Object.assign(camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 112 });
  camera.updateProjectionMatrix();
  const size = detailed ? 2048 : 1024;
  key.shadow.mapSize.set(size, size);
  key.shadow.bias = -.00009;
  key.shadow.normalBias = .016;
  key.shadow.radius = 1.4;
  key.shadow.autoUpdate = false;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  const fog = new FogExp2(0xabbcc3, .005);
  scene.fog = fog;
  scene.add(sky, hemi, key, key.target);

  const shadowMaterial = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  shadowMaterial.shadowSide = DoubleSide;
  const shadowCopies = [];
  const forestCards = new Map();
  const forestTint = new Color();
  const cloudColor = new Color();
  const lightDirection = new Vector3();
  const previousDirection = new Vector3();
  let lastHour = NaN, lastCloud = NaN, lastFlash = NaN, lastCapture = -Infinity;
  let dirty = true;

  // Optional bounded QA only; keep scheduling and returned values unchanged.
  const tracingShadow = () => {try{return shadowEvidence?.active?.()===true;}catch{return false;}};
  const observeShadow = (kind, fields) => {try{shadowEvidence?.(kind, fields);}catch{}};
  const shadowState = shadowEvidence ? () => ({
    dirty, lastHour, lastCloud, lastFlash, lastCapture:Number.isFinite(lastCapture)?lastCapture:null,
    direction:lightDirection.toArray(),previousDirection:previousDirection.toArray(),
    deltaSquared:lightDirection.distanceToSquared(previousDirection),
    globalNeedsUpdate:renderer.shadowMap.needsUpdate,lightNeedsUpdate:key.shadow.needsUpdate,
    globalAutoUpdate:renderer.shadowMap.autoUpdate,lightAutoUpdate:key.shadow.autoUpdate,
    type:renderer.shadowMap.type,mapSize:key.shadow.mapSize.toArray(),mapId:key.shadow.map?.texture?.id??null,
    lightId:key.id,lightPosition:key.position.toArray(),lightWorld:key.matrixWorld.elements.slice(),
    targetPosition:key.target.position.toArray(),targetWorld:key.target.matrixWorld.elements.slice(),
    cameraId:camera.id,cameraWorld:camera.matrixWorld.elements.slice(),cameraProjection:camera.projectionMatrix.elements.slice(),
    shadowMatrix:key.shadow.matrix.elements.slice(),bias:key.shadow.bias,normalBias:key.shadow.normalBias,radius:key.shadow.radius
  }) : null;
  function invalidateShadows(reason='unclassified') {
    if(tracingShadow())observeShadow('invalidate',{reason:typeof reason==='string'?reason:'unclassified',wasDirty:dirty});
    dirty = true;
  }

  function setCinematic(active) {
    const nextSize = active ? 4096 : size;
    if (key.shadow.mapSize.x === nextSize) return;
    // r182 allocates a fresh depth target only when the map is absent.
    key.shadow.map?.dispose();
    key.shadow.map = null;
    key.shadow.mapSize.set(nextSize, nextSize);
    key.shadow.normalBias = active ? .009 : .016;
    key.shadow.radius = active ? 2.6 : 1.4;
    lastCapture = -Infinity;
    invalidateShadows('cinematic-map-allocation');
  }

  function prepareModel(id, root) {
    if (id === 'palace') glazing.prepare(root);
    const casters = [];
    root.traverse(mesh => {
      if (!mesh.isMesh) return;
      const materials = [].concat(mesh.material);
      const solid = materials.every(mat => !mat.transparent && !/glass/i.test(mat.name));
      mesh.receiveShadow = solid;
      if (id === 'forest') {
        // The color of the canopy cards and distant panorama is baked into their
        // images. Darken those originals at dusk rather than leaving a sunlit tree line.
        for (const mat of materials) {
          if (mat.isMeshBasicMaterial && !forestCards.has(mat)) {
            forestCards.set(mat, mat.color.clone());
            mat.color.multiply(forestTint);
          }
        }
        for (const mat of materials) {
          if (!mat.name.startsWith('Distant forest image')) continue;
          glazing.setForestMap(mat.map);
          // The distant forest photograph has a feathered alpha channel above the
          // tree line. Its GLB alpha cutoff turns the haze into a hard rectangle.
          mat.transparent = true;
          mat.alphaTest = 0;
          mat.depthWrite = false;
          mat.forceSinglePass = true;
          mat.onBeforeCompile = shader => {
            shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
              #ifdef USE_MAP
                diffuseColor.a *= smoothstep(.035, .24, vMapUv.y);
              #endif`);
          };
          mat.needsUpdate = true;
          mesh.renderOrder = -10; // draw the distant ridge behind lightning, rain and glazing
          mesh.receiveShadow = false;
        }
        // The dense botanical reconstruction can exceed several million leaves.
        // Keep the cutout tree silhouettes, terrain, rock faces and modeled trunks.
        mesh.castShadow = materials.some(mat => /canopy|understory|forest timber|fig bark|wrapped ridge|basalt|weathered banyan/i.test(mat.name));
        return;
      }
      if (id === 'palace' && mesh.isInstancedMesh && /^(Near|Far) \/ /.test(materials[0].name)) {
        // The visible architecture compacts its instance matrices against the visitor's
        // frustum. Keep all the original far-tier mullions in the light's frustum.
        if (solid && materials[0].name.startsWith('Far / ')) casters.push(mesh);
        mesh.castShadow = false;
      } else {
        mesh.castShadow = solid && !materials.some(mat => /parquet/i.test(mat.name));
      }
    });
    for (const mesh of casters) {
      const proxy = mesh.clone(false);
      const count = mesh.count;
      proxy.name = 'Shadow • '+mesh.material.name;
      proxy.material = shadowMaterial;
      proxy.castShadow = true;
      proxy.receiveShadow = false;
      proxy.frustumCulled = false;
      proxy.count = 0;
      // Submit these instances exclusively in the shadow pass. Their displayed
      // geometry is already provided by the normal camera-specific architecture LOD.
      proxy.onBeforeShadow = () => { proxy.count = count; };
      proxy.onAfterShadow = () => { proxy.count = 0; };
      mesh.parent.add(proxy);
      shadowCopies.push(proxy);
    }
    invalidateShadows('prepare-model:'+id);
  }

  function update(hour, cloud = 0, flash = 0) {
    if (hour !== lastHour || cloud !== lastCloud || flash !== lastFlash) {
      lastHour = hour; lastCloud = cloud; lastFlash = flash;
      // Local solar noon faces south (+Z). The moon follows the opposite arc.
      const angle = (hour - 12) * Math.PI / 12;
      const altitude = Math.cos(angle) * .83;
      const direction = uniforms.sunDirection.value.set(-Math.sin(angle), altitude, .56*Math.cos(angle)).normalize();
      const elevation = direction.y;
      const day = smoothstep(elevation, -.18, .32);
      const twilight = 1 - smoothstep(Math.abs(elevation - .025), .025, .36);
      const night = 1 - smoothstep(elevation, -.27, .04);
      const sunUp = smoothstep(elevation, -.015, .23);
      const moonUp = smoothstep(-elevation, .025, .26);
      const direct = clamp(1 - .96*cloud, .04, 1);
      const skyHigh = uniforms.zenith.value;
      const skyLow = uniforms.horizon.value;
      cloudColor.copy(palette.nightCloud).lerp(palette.cloudHigh, day);
      skyHigh.copy(palette.zenithNight).lerp(palette.zenithDay, day).lerp(palette.zenithDusk, twilight*.70).lerp(cloudColor, cloud);
      cloudColor.copy(palette.nightCloud).lerp(palette.cloudLow, day);
      skyLow.copy(palette.horizonNight).lerp(palette.horizonDay, day).lerp(palette.horizonDusk, twilight*.83).lerp(cloudColor, cloud);
      uniforms.cloud.value = cloud;
      uniforms.night.value = night;
      uniforms.twilight.value = twilight;
      uniforms.flash.value = flash;
      atmosphere.update(skyLow, direction, day, cloud, twilight, flash);
      fog.color.copy(skyLow);
      fog.density = lerp(.0065, .0057, day) + .010*cloud;

      hemi.color.copy(palette.moonSky).lerp(palette.overhead, day).lerp(palette.overcast, cloud*day*.5);
      hemi.groundColor.copy(palette.moonGround).lerp(palette.ground, day);
      // Keep ambient fill below the directional and baked contributions.
      hemi.intensity = .19 + .34*day + .20*cloud*day;
      key.color.copy(palette.moonlight);
      if (elevation >= 0) {
        key.color.copy(palette.sunset).lerp(palette.daylight, smoothstep(elevation,.03,.64));
      }
      key.color.lerp(palette.overcast, cloud*.64);
      key.intensity = direct * (sunUp*(3.12 + 1.55*Math.max(0,elevation)) + moonUp*.34);
      lightDirection.copy(direction).multiplyScalar(elevation >= 0 ? 1 : -1);
      key.position.copy(lightDirection).multiplyScalar(57).add(key.target.position);
      scene.environmentIntensity = (.078 + .59*day) * (1-.39*cloud);
      glazing.setDaylight(day);
      renderer.toneMappingExposure = lerp(1.20, 1.19, day) + .09*cloud;
      forestTint.setRGB(.045+.96*day, .072+.94*day, .13+.86*day);
      forestTint.r += twilight*.18;
      forestTint.b *= 1 - twilight*.25;
      forestTint.multiplyScalar(1-.48*cloud).addScalar(flash*.16);
      for (const [mat, original] of forestCards) mat.color.copy(original).multiply(forestTint);
    }

    // A still sun costs one capture, never a second full-scene pass per XR frame.
    // Bound refreshes while scrubbing the clock or manipulating a movable instrument.
    const now = performance.now();
    const deltaSquared=lightDirection.distanceToSquared(previousDirection);
    const interval=renderer.xr?.isPresenting ? 240 : 140;
    const requested=(dirty || deltaSquared > .000001) && now-lastCapture>=interval;
    if(tracingShadow())observeShadow('schedule',{now,hour,cloud,flash,dirty,deltaSquared,interval,
      elapsed:Number.isFinite(lastCapture)?now-lastCapture:null,
      direction:lightDirection.toArray(),previousDirection:previousDirection.toArray(),
      globalBefore:renderer.shadowMap.needsUpdate,lightBefore:key.shadow.needsUpdate,requested});
    if (requested) {
      key.shadow.needsUpdate = true;
      renderer.shadowMap.needsUpdate = true;
      previousDirection.copy(lightDirection);
      lastCapture = now;
      dirty = false;
    }
    if(tracingShadow())observeShadow('scheduled-state',{globalAfter:renderer.shadowMap.needsUpdate,lightAfter:key.shadow.needsUpdate,dirtyAfter:dirty});
  }

  function dispose() {
    for (const proxy of shadowCopies) { proxy.removeFromParent(); proxy.dispose(); }
    shadowMaterial.dispose();
    for (const [mat, original] of forestCards) mat.color.copy(original);
    forestCards.clear();
    sky.removeFromParent();
    sky.geometry.dispose();
    sky.material.dispose();
    key.removeFromParent();
    key.target.removeFromParent();
    hemi.removeFromParent();
    key.dispose();
    if (scene.fog === fog) scene.fog = null;
  }

  update(14.5, 0, 0);
  return { update, prepareModel, prepareExterior: atmosphere.apply, invalidateShadows, setCinematic, shadowState, sun:key, dispose, setReflectionMap: glazing.setReflectionMap };
}
