// Native window bays use vertex colours to model the cast mouldings. Tint the
// shared material so the relief and shading agree across both detail tiers.
export function createIronworkFinish(architecture) {
  const surfaces = new Map();
  architecture.traverse(mesh => {
    if (!mesh.isMesh) return;
    const material = mesh.material;
    if (surfaces.has(material)) return;
    let charcoal;
    if (/^(Near|Far|Fixed) \/ .+ \/ Joinery$/.test(material.name)) charcoal = 0x44494d;
    else if (/^(Near|Far) \/ Gallery \/ Soffit$/.test(material.name) || mesh.name === 'Atrium gallery · enamel') charcoal = 0x393e41;
    else if (mesh.name === 'Atrium gallery · edge') charcoal = 0x494e51;
    else if (mesh.name === 'Atrium gallery · tread') charcoal = 0x53595b;
    else if (material.name === 'Vault | graphite-green baked enamel') charcoal = 0x393e41;
    else return;
    surfaces.set(material, {original:material.color.clone(), charcoal});
  });
  return finish => {
    for (const [material, {original, charcoal}] of surfaces) {
      if (finish === 'charcoal') material.color.setHex(charcoal);
      else material.color.copy(original);
    }
  };
}
