import {MeshMatcapMaterial} from 'three';

// View-space shading reads the authored normals (including the TiN surface
// relief) in either eye, independent of the laboratory's lighting or weather.
function shadeProjection(shader) {
  shader.fragmentShader=shader.fragmentShader.replace('vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;', `
    float rim = pow(1.0 - clamp(abs(dot(normal, viewDir)), 0.0, 1.0), 2.0);
    float relief = dot(normal, normalize(vec3(-0.45, 0.65, 0.65))) * 0.15 + 0.85;
    vec3 outgoingLight = mix(diffuseColor.rgb * relief, vec3(0.48, 0.93, 1.0), rim * 0.8);
    diffuseColor.a *= 1.0 + rim * 0.53;
  `);
}

export function createDeviceProjection(root) {
  const meshes=[], variants=new Map();
  function materialFor(source, accent) {
    const key=source.uuid+(accent?'A':'B');
    if(variants.has(key))return variants.get(key);
    const opacity=accent ? .55 : .26;
    const blue=new MeshMatcapMaterial({
      name:accent?'Hologram contacts':'Hologram body',color:accent?0x8aeeff:0x239ffc,
      transparent:true,opacity,depthWrite:false,side:source.side,
      alphaMap:source.alphaMap??null,alphaTest:source.alphaTest*opacity,
      normalMap:source.normalMap??null,bumpMap:source.bumpMap??null,
      flatShading:!!source.flatShading,toneMapped:false,fog:false,forceSinglePass:true
    });
    if(source.normalScale)blue.normalScale.copy(source.normalScale);
    if(source.bumpMap)blue.bumpScale=source.bumpScale;
    blue.onBeforeCompile=shadeProjection;
    variants.set(key,blue);
    return blue;
  }
  root.traverse(mesh=>{
    if(!mesh.isMesh || mesh.userData.hologramLabel)return;
    const original=mesh.material;
    const part=(mesh.parent?.name??'')+' '+mesh.name;
    const accent=/contact|electrode|recording.site|terminal|trace|wires|threads/i.test(part);
    const convert=m=>materialFor(m,accent||/^(TiN|TiN_reference|platinum|platinum-iridium|gold)$/i.test(m.name));
    const blue=Array.isArray(original)?original.map(convert):convert(original);
    meshes.push({mesh,original,blue});
  });
  function apply(enabled) {
    for(const {mesh,original,blue} of meshes)mesh.material=enabled?blue:original;
  }
  apply(true);
  return {apply,dispose(){apply(false);for(const material of variants.values())material.dispose();}};
}
