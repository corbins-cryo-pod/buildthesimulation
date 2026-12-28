import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {projectPalaceEquipment} from '../src/lib/crystal-palace/palace-equipment-projection.js';
import {RECOVERED_LINK_ONLY_REFERENCES as referenceRows} from '../src/data/recovered-desktop-reference-links.js';
import {PALACE_EQUIPMENT_MEDIA as media} from '../src/data/palace-equipment-media.js';
import {getProjectProvenance as getProject} from '../src/data/station-project-provenance.mjs';
import {reviewedReferenceUrl,KTH,OEM,MANUAL_RECORD_TITLE,MANUAL_RIGHTS} from '../src/lib/crystal-palace/palace-08-02-rights.js';
import {referenceContent} from '../src/lib/crystal-palace/palace-inroom-reference.js';
import {sourceAction08} from '../src/lib/crystal-palace/palace-08-02-reference.js';
const j=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const equipment=readdirSync(new URL('../src/data/equipment/zones/',import.meta.url)).sort().flatMap(p=>j('src/data/equipment/zones/'+p));
const inputs={equipment,zones:j('src/data/equipment/zones.json'),revisions:j('src/data/equipment-revisions.generated.json').records,manifest:j('payloads/equipment-revised/manifest.json'),referenceRows,media,getProject};
const actual=projectPalaceEquipment(inputs);
const row=actual.records.get('08-02'),raw=referenceRows['08-02'];
test('exact 199 station projection, other 198 and catalogue byte fingerprint from d302 unchanged',()=>{
 assert.equal(actual.records.size,199);
 assert.equal(createHash('sha256').update(JSON.stringify([actual.catalogue,[...actual.records].filter(([k])=>k!=='08-02')])).digest('hex'),'44f01eed82cb22b901d624355f46a831e3de01d79db19b47f2f28d34e6e1320a');
 assert.deepEqual(row.photos.map(x=>x.url),[KTH]);assert.deepEqual(row.handbooks.map(x=>x.url),[OEM]);assert.deepEqual(row.media,[]);
 assert.equal(row.handbooks[0].title,MANUAL_RECORD_TITLE);assert.equal(row.handbooks[0].rights,MANUAL_RIGHTS);
 assert.equal(raw.handbooks[0].completePublication,false);
 assert.match(row.handbooks[0].scope,/Specific manual availability via the portal is unverified/);
 assert.equal(raw.handbooks[0].sourceUrl,OEM);
});
test('08-02 stale source, altered identity, fragment and local photo/pdf are not publishable or opened',()=>{
 for(const change of [{url:'https://unverified.example/manual.pdf'},{url:OEM+'#page=25'},{title:'Operator manual'},{kind:'operator-manual'},{rights:'Unknown'},{edition:'new'}]){
  const document={...raw.handbooks[0],...change};
  assert.equal(reviewedReferenceUrl('08-02','document',document),null);
  const malicious={...row,handbooks:[document],media:[{kind:'pdf',title:'Manual',assetUrl:'/equipment-reference/08-02/manual.pdf'},{kind:'photo',title:'Photo',assetUrl:'/equipment-reference/08-02/photo.png'}]};
  const docs=referenceContent(malicious,'08-02','documents');assert.equal(docs.length,1);assert.equal(docs[0].url,undefined);assert.equal(sourceAction08(docs[0]),null);
  assert.equal(referenceContent(malicious,'08-02','photos').length,1);
  const projected=projectPalaceEquipment({...inputs,referenceRows:{...referenceRows,'08-02':{...raw,handbooks:[document]}},media:{...media,'08-02':malicious.media}}).records.get('08-02');
  assert.deepEqual(projected.handbooks,[]);assert.deepEqual(projected.media,[]);
 }
 assert.equal(reviewedReferenceUrl('08-03','document',{url:'https://example.org/book'}),'https://example.org/book');
 for(const item of referenceContent({...row,handbooks:[row.handbooks[0],row.handbooks[0]]},'08-02','documents'))assert.equal(sourceAction08(item),null);
 assert.deepEqual(referenceContent({...row,photos:[{...row.photos[0],url:'https://unverified.example/photo'}]},'08-02','photos'),[]);
});
test('old direct mirror not actionable from targeted source register, station/simulator or shared reference surface',()=>{
 const station=j('src/data/equipment-program/stations/08-02.json');
 const simulator=readFileSync(new URL('../src/pages/simulations/equipment/08-02/simulator.astro',import.meta.url),'utf8');
 const consumer=readFileSync(new URL('../src/lib/crystal-palace/palace-equipment-dossier.js',import.meta.url),'utf8');
 const current=readFileSync(new URL('../public/equipment-prototypes/08-02/current/index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../public/equipment-prototypes/08-02/current/app.mjs',import.meta.url),'utf8');
 const index=readFileSync(new URL('../src/lib/crystal-palace/palace-08-02-reference.js',import.meta.url),'utf8');
 for(const text of [JSON.stringify(raw),JSON.stringify(station),simulator,index,current])assert.doesNotMatch(text,/apachepersonal\.miun\.se|device\.report/);
 assert.equal(createHash('sha1').update(Buffer.concat([Buffer.from('blob '+Buffer.byteLength(app)+'\0'),Buffer.from(app)])).digest('hex'),'ad1355d65fe98ef7f10dc14804b6cb50e2818b3d');
 assert.equal((current.match(/https:\/\/www\.kns\.com\/software\//g)||[]).length,1);assert.match(current,/manual availability unverified/);
 assert.equal(station.sources.filter(s=>s.url===OEM).length,2);assert.match(simulator,/Manufacturer technical publications portal \(manual availability unverified\)/);
 assert.match(consumer,/reviewedReferenceUrl\(id,key,item\)/);assert.match(consumer,/if\(id==='08-02'\)return null/);
});
