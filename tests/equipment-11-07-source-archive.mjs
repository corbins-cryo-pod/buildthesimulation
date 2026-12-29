import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from '../public/vendor/three/three.module.js';
import {SOURCE,loadOriginal} from '../public/equipment-prototypes/11-07/current/rig.mjs';

const read=p=>readFileSync(new URL('../public'+p,import.meta.url));
const hash=b=>createHash('sha256').update(b).digest('hex');
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const originalSHA='f4953a40b23d787daaa0cd4d4aa3a5d3b1530a422a3384e36ec8ea11c7524f3a';
const originalBlob='7fa818f00d1c8f8f05e464d118d8cd50be65c331';
const glbSHA='3436a444c99284dd91c41f161f82d1e9d9c66f92d0db2dfe0056e196ed369ee0';
const archive='/equipment-prototypes/11-07/source/sha256-'+originalSHA+'.html.txt';
const extract=s=>{
 const tags=[...s.matchAll(/<script\b[^>]*\bid="glb"[^>]*\btype="application\/octet-stream"[^>]*>([\s\S]*?)<\/script>/g)];
 assert.equal(tags.length,1);return tags[0][1].trim();
};
const raw=read('/equipment-prototypes/11-07/index.html'),alias=read(archive);
const binary=Buffer.from(extract(raw.toString('utf8')),'base64');
const response=b=>({ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)});

test('content-addressed archive is exact original Git blob; immutable dual pins and narrow plaintext header contract',()=>{
 assert.equal(SOURCE.viewerHtml,'/equipment-prototypes/11-07/index.html');
 assert.equal(SOURCE.archive,archive);
 assert.notEqual(SOURCE.archive,SOURCE.viewerHtml);
 assert.equal(SOURCE.htmlSha256,originalSHA);assert.equal(SOURCE.glbSha256,glbSHA);
 assert.equal(alias.length,3796188);assert.deepEqual(alias,raw);assert.equal(hash(alias),originalSHA);assert.equal(gitBlob(alias),originalBlob);
 assert.equal(binary.length,2122488);assert.equal(SOURCE.bytes,binary.length);assert.equal(hash(binary),glbSHA);
 assert.equal(read('/_headers').toString('utf8'),archive+'\n  Content-Type: text/plain; charset=utf-8\n  X-Content-Type-Options: nosniff\n  Content-Disposition: attachment\n');
});

test('shared source loader refuses same-GLB changed wrapper before any DOM parse; unavailable archive has no fallback',async()=>{
 const changed=Buffer.from(raw.toString('utf8').replace('</head>','<!-- modified wrapper, original GLB untouched --></head>'),'utf8');
 assert.notEqual(hash(changed),originalSHA);
 assert.deepEqual(Buffer.from(extract(changed.toString('utf8')),'base64'),binary);
 const prior=globalThis.DOMParser;let parses=0;const urls=[];
 try {
  globalThis.DOMParser=class{constructor(){parses++;throw Error('parser must not be reached')}};
  await assert.rejects(loadOriginal(T,async url=>{urls.push(url);return response(changed)}),/Original prototype integrity mismatch/);
  assert.deepEqual(urls,[archive]);assert.equal(parses,0);
  urls.length=0;
  await assert.rejects(loadOriginal(T,async url=>{urls.push(url);return {ok:false,arrayBuffer:()=>assert.fail('HTTP failure cannot decode')}}),/Original model unavailable/);
  assert.deepEqual(urls,[archive]);assert.equal(parses,0);
  const altered=Buffer.from(raw);altered[altered.length-1]^=1;
  urls.length=0;
  await assert.rejects(loadOriginal(T,async url=>{urls.push(url);return response(altered)}),/Original prototype integrity mismatch/);
  assert.deepEqual(urls,[archive]);assert.equal(parses,0);
 } finally {if(prior===undefined)delete globalThis.DOMParser;else globalThis.DOMParser=prior}
});

test('exact archive passes both gates and decodes original named geometry via real Three; Node only uses an inert parser adapter',async()=>{
 // Node has no DOMParser. This adapter extracts the sole frozen data tag without any evaluation.
 // Actual production browser QA separately exercises the real DOMParser and authority gate.
 const prior=globalThis.DOMParser;const urls=[];let parses=0;
 try {
  globalThis.DOMParser=class{parseFromString(s,type){parses++;assert.equal(type,'text/html');assert.equal(hash(Buffer.from(s,'utf8')),originalSHA);const data=extract(s);return{getElementById(id){assert.equal(id,'glb');return{textContent:data}}}}};
  const model=await loadOriginal(T,async url=>{urls.push(url);return response(alias)});
  assert.deepEqual(urls,[archive]);assert.equal(parses,1);assert.equal(model.scene.name,'11-07');
  const names=['Control_Knob','Control_Pointer','Mode_Selector','Limit_indicator','CaptiveTail','CaptiveTangent','DC_socket','BNC_shield','Fixture_body','SMA_source_inner_barrel','Presentation_plinth'];
  for(const name of names) assert.ok(model.scene.getObjectByName(name),name);
  let meshNodes=0,objects=0;model.scene.traverse(n=>{objects++;if(n.isMesh)meshNodes++});assert.equal(objects,304);assert.equal(meshNodes,286);
 } finally {if(prior===undefined)delete globalThis.DOMParser;else globalThis.DOMParser=prior}
});
