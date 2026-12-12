import { Data3DTexture, LinearFilter, MathUtils, Vector3 } from 'three';
import bake from './palace-irradiance.json' with { type: 'json' };

// The two halves of this 120 KiB field hold indirect light from the sky/sun
// and the permanent fixtures. See scripts/bake_palace_irradiance.py.
// X and Z have one site per metre. Y sites are spaced every 1.5 metres.
const { size, layers, bottom, spacingY } = bake;

export function createPalaceIrradiance() {
  const data = Uint8Array.from(atob(bake.rgba), ch => ch.charCodeAt(0));
  const texture = new Data3DTexture(data, 2 * size, layers, size);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  const sky = new Vector3();
  function setDaylight(day, cloud) {
    // Grade clear-sky bounce separately from the existing hemisphere fill.
    // Overcast attenuates the warm component more than the blue skylight.
    const gain = 1.65 * MathUtils.clamp(day, 0, 1);
    const cover = MathUtils.clamp(cloud, 0, 1);
    sky.set(1 - .65 * cover, 1 - .57 * cover, 1 - .48 * cover).multiplyScalar(gain);
  }
  setDaylight(1, 0);
  return {
    uniforms: { palaceBounceField: { value: texture }, palaceSkyBounce: { value: sky } },
    setDaylight,
    dispose: () => texture.dispose(),
  };
}

export const irradianceGLSL = `
uniform highp sampler3D palaceBounceField;
uniform vec3 palaceSkyBounce;

vec3 palaceBounceLobe(vec3 uv, float normalY) {
  vec4 site = texture(palaceBounceField, uv);
  // Alpha is the fraction of irradiance incident from the upper hemisphere.
  return site.rgb * (1.0 + 0.82 * normalY * (2.0 * site.a - 1.0));
}

vec3 palaceBounce(vec3 positionWS, float normalY, float hallLevel) {
  const float side = ${size.toFixed(1)};
  const float height = ${layers.toFixed(1)};
  vec3 uv = vec3(positionWS.x / side + 0.5,
                 ((positionWS.y - ${bottom}) / ${spacingY} + 0.5) / height,
                 positionWS.z / side + 0.5);
  // Clamp on texel centres at the seam. Never mix the two light states.
  uv.x = 0.5 * clamp(uv.x, 0.5 / side, 1.0 - 0.5 / side);
  vec3 indirect = vec3(0.0);
  if (palaceSkyBounce.b > 0.001) indirect += palaceSkyBounce * palaceBounceLobe(uv, normalY);
  // The lamp bake spans twice the range. Account for the shades and
  // distance falloff of the runtime lamps relative to bare Cycles bulbs.
  if (hallLevel > 0.001) indirect += 2.0 * 0.22 * hallLevel * palaceBounceLobe(uv + vec3(0.5,0.0,0.0), normalY);
  // Tools carried through a door lose the interior contribution outside.
  float radiusSquared = dot(positionWS.xz, positionWS.xz);
  return indirect * (1.0 - smoothstep(225.0, 272.25, radiusSquared));
}
`;
