import { Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Use the material names in the working exhibits. An amber LED and a brass
// socket can have the same base colour. Never infer their finish from colour.
export function instrumentFinish(material) {
  if (!material?.isMeshStandardMaterial || material.transparent || material.opacity < 1 ||
      material.map || material.normalMap || material.roughnessMap || material.emissiveMap ||
      material.metalnessMap || material.emissive?.getHex() || material.vertexColors) return;
  const name = material.name.toLowerCase();
  if (/glass|gasket|rubber|silicone|print|screen|text|readout|label|legend|ink|indicator|display|\bled\b|lens|wafer|sample|specimen|marking|teaching|window|optic\b/.test(name)) return;
  if (/brass|gold|bronze|copper/.test(name)) return 'brass';
  if (/enamel|powder|paint|coat/.test(name)) return 'enamel';
  if (/steel|inox|stainless|alum|^al$|chrome|nickel|metal|silver|brush|alloy|anodiz/.test(name)) return 'steel';
  if (/cast iron|^iron$/.test(name)) return 'iron';
  if (/enclosure|housing|shell|cabinet|chassis|panel|ivory|fas?cia|cover|molded|casing|case$|^cab|^body|^cream|^polywhite$|^white$|^trim$|^base[_ ]/.test(name)) return 'enamel';
}

// Narrow rolls on the edges of separate door skins leave a visible seam.
// Only accept full rectangular solids. Keep shaped faces, control targets,
// displays and all authored UV artwork exactly as supplied by the exhibit.
function isBox(geometry) {
  const {position} = geometry.attributes;
  if ((geometry.index?.count ?? position.count) !== 36 ||
      Object.keys(geometry.attributes).some(key => !['position','normal','uv'].includes(key))) return false;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const {min,max} = geometry.boundingBox;
  const v = new Vector3();
  let corners = 0;
  for (let i=0; i<position.count; i++) {
    v.fromBufferAttribute(position,i);
    if ((v.x !== min.x && v.x !== max.x) || (v.y !== min.y && v.y !== max.y) ||
        (v.z !== min.z && v.z !== max.z)) return false;
    corners |= 1 << ((v.x === max.x ? 1 : 0) | (v.y === max.y ? 2 : 0) | (v.z === max.z ? 4 : 0));
  }
  return corners === 255;
}

export function cabinetBevel(node) {
  if (!node.isMesh || node.isInstancedMesh || node.isSkinnedMesh || node.morphTargetInfluences ||
      !instrumentFinish(node.material) || /label|button|switch|dial|sample|specimen|screen|keyboard|handle|gasket|reveal|target|pick|hitbox|fixture/i.test(node.name) ||
      !isBox(node.geometry)) return;
  const original = node.geometry;
  const box = original.boundingBox;
  const scale = new Vector3().setFromMatrixScale(node.matrixWorld);
  const size = box.getSize(new Vector3()).multiply(scale);
  const [thickness,width] = size.toArray().sort((a,b)=>a-b);
  if (!(thickness >= .004 && width >= .10)) return;
  // The GLBs include both metre-authored solids and scaled unit boxes. Round
  // in metres, then return to the original local origin and hinge transform.
  const radius = Math.min(.0032, thickness*.18, width*.015);
  const center = box.getCenter(new Vector3());
  const skin = new RoundedBoxGeometry(size.x,size.y,size.z,1,radius);
  skin.scale(1/scale.x,1/scale.y,1/scale.z).translate(center.x,center.y,center.z);
  // Match the original layout so the opaque rest batches stay intact.
  if (!original.attributes.uv) skin.deleteAttribute('uv');
  if (!original.attributes.normal) skin.deleteAttribute('normal');
  return original.index ? mergeVertices(skin, 1e-7) : skin;
}

// A live door usually changes only its matrix. Reuse its resting skin when
// the native geometry agrees, but always yield to a replacement or deformation.
export function usesCabinetBevel(binding, source) {
  if (!binding?.originalBox || !source.isMesh || source.isInstancedMesh || source.isSkinnedMesh ||
      source.morphTargetInfluences || Array.isArray(source.material) || source.material?.map || source.material?.transparent) return false;
  const geometry = source.geometry;
  if (!binding.sourceBox) {
    if (!isBox(geometry) || !geometry.boundingBox.equals(binding.originalBox)) return false;
    binding.sourceBox = geometry;
    binding.positionVersion = geometry.attributes.position.version;
  }
  return geometry === binding.sourceBox && binding.positionVersion === geometry.attributes.position.version;
}
