import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import {
  Group, ImageLoader, Mesh, MeshBasicMaterial, RGBA_ASTC_6x6_Format, SRGBColorSpace, Texture,
} from 'three';
import { applyCanopyAtlas, loadCanopyAtlas, parseCanopyKtx } from '../src/lib/crystal-palace/exterior-compression.js';

const file = await readFile(new URL('../src/assets/jungle-canopy.ktx.gz',import.meta.url));
const bytes = Uint8Array.from(gunzipSync(file)).buffer;

test('the shipped ASTC atlas has a bounded, complete mip chain with whole-pixel sizes', () => {
  const {mipmaps} = parseCanopyKtx(bytes);
  assert.equal(mipmaps.length,12);
  let compressed = 0, rgba = 0;
  mipmaps.forEach(({width,height,data},i) => {
    assert.equal(width,Math.max(1,2240 >> i));
    assert.equal(height,Math.max(1,840 >> i));
    assert.equal(data.byteLength,Math.ceil(width/6)*Math.ceil(height/6)*16);
    compressed += data.byteLength;
    rgba += width*height*4;
  });
  assert.ok(compressed < rgba * .12);
  assert.throws(() => parseCanopyKtx(bytes.slice(0,-16)),/mip/);
  const wrongFormat = bytes.slice(0);
  new DataView(wrongFormat).setUint32(28,0x93d0,true);
  assert.throws(() => parseCanopyKtx(wrongFormat),/header/);
});

test('the canopy swap retains GLB transforms, tint and cutouts and releases the old texture once', () => {
  const scene = new Group(), map = new Texture();
  map.flipY = false;
  map.repeat.set(15.93936,15.83219);
  map.offset.set(.001786,.004762);
  map.anisotropy = 4;
  map.updateMatrix();
  let released = 0;
  map.addEventListener('dispose',() => released++);
  const canopy = new MeshBasicMaterial({ name:'Canopy | original tree and leaf forms',
    color:0x678d50, map, alphaTest:.42 });
  const second = canopy.clone();
  const soil = new MeshBasicMaterial({name:'Wrapped ridge soil and forest floor',map:new Texture()});
  scene.add(new Mesh(undefined,canopy),new Mesh(undefined,second),new Mesh(undefined,soil));
  assert.ok(applyCanopyAtlas(scene,parseCanopyKtx(bytes)));
  assert.strictEqual(second.map,canopy.map);
  assert.equal(released,1);
  assert.equal(canopy.alphaTest,.42);
  assert.equal(canopy.color.getHex(),0x678d50);
  assert.equal(canopy.map.format,RGBA_ASTC_6x6_Format);
  assert.equal(canopy.map.colorSpace,SRGBColorSpace);
  assert.equal(canopy.map.generateMipmaps,false);
  for (const key of ['repeat','offset','matrix','rotation','center','channel','magFilter',
    'minFilter','wrapS','wrapT','flipY','anisotropy']) assert.deepEqual(canopy.map[key],map[key]);
  assert.ok(!soil.map.isCompressedTexture);
});

test('only capable headsets fetch ASTC, with WebP recovery and cancellation', async t => {
  const requests = [], image = {};
  t.mock.method(ImageLoader.prototype,'loadAsync',async url => {
    assert.match(url,/jungle-canopy\.webp$/);
    requests.push('webp');
    return image;
  });
  let body = file;
  t.mock.method(globalThis,'fetch',async url => {
    assert.match(url.href,/jungle-canopy\.ktx\.gz$/);
    requests.push('astc');
    return new Response(body);
  });
  const renderer = { xr:{isPresenting:false}, extensions:{has:name => name === 'WEBGL_compressed_texture_astc'} };
  assert.equal((await loadCanopyAtlas(renderer)).image,image);
  renderer.xr.isPresenting = true;
  assert.equal((await loadCanopyAtlas(renderer)).mipmaps.length,12);
  body = bytes; // already unpacked by HTTP Content-Encoding
  assert.equal((await loadCanopyAtlas(renderer)).mipmaps.length,12);
  body = bytes.slice(0,20);
  assert.equal((await loadCanopyAtlas(renderer)).image,image);
  renderer.extensions.has = () => false;
  assert.equal((await loadCanopyAtlas(renderer)).image,image);
  assert.equal(await loadCanopyAtlas(renderer,AbortSignal.abort()),null);
  assert.deepEqual(requests,['webp','astc','astc','astc','webp','webp']);
});
