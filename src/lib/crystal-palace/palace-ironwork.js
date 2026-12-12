import { createPalaceFinishes } from './palace-finishes.js';

// Native window bays use vertex colours to model the cast mouldings. Tint the
// shared material so the relief and shading agree across both detail tiers.
export function createIronworkFinish(architecture) {
  const surfaces = new Map();
  const finishes = createPalaceFinishes();
  architecture.traverse(mesh => {
    if (!mesh.isMesh) return;
    const material = mesh.material;
    if (!material?.isMeshStandardMaterial || surfaces.has(material)) return;
    if (/^(Vault|Enclosure) .*bronze/.test(material.name)) finishes.apply(material, 'brass');
    if (/ \/ Metal$|satin nickel|brushed stainless/.test(material.name)) finishes.apply(material, 'steel');
    if (material.name === 'Services | satin warm-grey enclosure') finishes.apply(material, 'enamel');
    if (/^Ground & lab .*solid$/i.test(material.name)) finishes.apply(material, 'resin');
    let charcoal;
    if (/^(Near|Far|Fixed) \/ .+ \/ Joinery$/.test(material.name)) charcoal = 0x44494d;
    else if (/^(Near|Far) \/ Gallery \/ Soffit$/.test(material.name) || mesh.name === 'Atrium gallery · enamel') charcoal = 0x393e41;
    else if (mesh.name === 'Atrium gallery · edge') charcoal = 0x494e51;
    else if (mesh.name === 'Atrium gallery · tread') charcoal = 0x53595b;
    else if (material.name === 'Vault | graphite-green baked enamel') charcoal = 0x393e41;
    else return;
    if (mesh.name !== 'Atrium gallery · tread') {
      // Leave the anti-slip tread relief intact. Retain the moulding's
      // original vertex colours underneath the optional coat of paint.
      material.metalness = Math.max(material.metalness, .23);
      material.roughness = .41;
      finishes.apply(material, 'iron');
    }
    surfaces.set(material, {original:material.color.clone(), charcoal});
  });
  const setFinish = finish => {
    for (const [material, {original, charcoal}] of surfaces) {
      if (finish === 'white') material.color.copy(original);
      else material.color.setHex(charcoal);
    }
  };
  setFinish.dispose = finishes.dispose;
  return setFinish;
}
