import { CompressedTexture, ImageLoader, RGBA_ASTC_6x6_Format, SRGBColorSpace } from 'three';

const canopyName = 'Canopy | original tree and leaf forms';
const width = 2240, height = 840;
const levels = 1 + Math.floor(Math.log2(Math.max(width,height)));

// This asset has a fixed, little-endian KTX1 header (2D, sRGB ASTC 6x6,
// one face, no metadata). Validate every mip before replacing the GLB map.
// Integer shifts match WebGL's mip dimensions for the odd 105px level.
export function parseCanopyKtx(buffer) {
  const view = new DataView(buffer);
  const header = [0x58544bab, 0xbb313120, 0x0a1a0a0d, 0x04030201,
    0, 1, 0, 0x93d4, 0x1908, width, height, 0, 0, 1, levels, 0];
  if (buffer.byteLength < 64 || header.some((n,i) => view.getUint32(i*4,true) !== n)) {
    throw new Error('Unexpected canopy KTX header');
  }
  let offset = 64;
  const mipmaps = [];
  for (let i = 0; i < levels; i++) {
    const w = Math.max(1,width >> i), h = Math.max(1,height >> i);
    const size = Math.ceil(w/6) * Math.ceil(h/6) * 16;
    if (offset + 4 + size > buffer.byteLength || view.getUint32(offset,true) !== size) {
      throw new Error('Invalid canopy mip ' + i);
    }
    offset += 4;
    mipmaps.push({ data:new Uint8Array(buffer,offset,size), width:w, height:h });
    offset += size;
  }
  if (offset !== buffer.byteLength) throw new Error('Unexpected canopy data');
  return { mipmaps };
}

export async function loadCanopyAtlas(renderer, signal) {
  // Quest normally loads the forest before the first immersive session.
  // Desktop and unsupported browsers request just the original WebP.
  const headset = renderer.xr?.isPresenting ||
    /OculusBrowser|Quest|PicoBrowser|Wolvic/i.test(globalThis.navigator?.userAgent ?? '');
  if (!signal?.aborted && headset && typeof DecompressionStream === 'function' &&
      renderer.extensions.has('WEBGL_compressed_texture_astc')) {
    try {
      const url = new URL('../../assets/jungle-canopy.ktx.gz',import.meta.url);
      const response = await fetch(url,{signal});
      if (!response.ok) throw new Error('Canopy fetch failed');
      let bytes = await response.arrayBuffer();
      // Some hosts already decompress .gz responses via Content-Encoding.
      if (new Uint8Array(bytes)[0] === 0x1f) {
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        bytes = await new Response(stream).arrayBuffer();
      }
      return signal?.aborted ? null : parseCanopyKtx(bytes);
    } catch {
      // A missing, stale or malformed compressed atlas falls back to WebP.
    }
  }
  if (signal?.aborted) return null;
  const url = new URL('../../assets/jungle-canopy.webp',import.meta.url);
  return new ImageLoader().loadAsync(url.href).then(image => ({image})).catch(() => null);
}

function compressedMap(source, mipmaps) {
  const map = new CompressedTexture(mipmaps,width,height,RGBA_ASTC_6x6_Format,undefined,
    source.mapping,source.wrapS,source.wrapT,source.magFilter,source.minFilter,source.anisotropy,SRGBColorSpace);
  map.name = source.name;
  map.channel = source.channel;
  map.offset.copy(source.offset);
  map.repeat.copy(source.repeat);
  map.center.copy(source.center);
  map.rotation = source.rotation;
  map.matrixAutoUpdate = source.matrixAutoUpdate;
  map.matrix.copy(source.matrix);
  map.needsUpdate = true;
  return map;
}

export function applyCanopyAtlas(forest, atlas) {
  if (!atlas) return false;
  const materials = new Set(), retained = new Set();
  forest.traverse(mesh => {
    const mat = mesh.material;
    if (!mat?.map) return;
    if (mat.name === canopyName) materials.add(mat);
    else retained.add(mat.map);
  });
  const replacements = new Map();
  for (const mat of materials) {
    const source = mat.map;
    if (atlas.mipmaps) {
      if (!replacements.has(source)) replacements.set(source,compressedMap(source,atlas.mipmaps));
      mat.map = replacements.get(source);
    } else {
      source.image = atlas.image;
      source.needsUpdate = true;
    }
  }
  for (const source of replacements.keys()) if (!retained.has(source)) source.dispose();
  return materials.size > 0;
}
