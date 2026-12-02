import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {test} from 'node:test';
import {projectPalaceEquipment} from '../src/lib/crystal-palace/palace-equipment-projection.js';
import {externalSourceUrl,localMediaUrl,sourcePath} from '../src/lib/crystal-palace/palace-equipment-contract.js';
import {RECOVERED_LINK_ONLY_REFERENCES as referenceRows} from '../src/data/recovered-desktop-reference-links.js';
import {getProjectProvenance as getProject,PROJECT_PROVENANCE_COUNTS} from '../src/data/station-project-provenance.mjs';
import {PALACE_EQUIPMENT_MEDIA as media} from '../src/data/palace-equipment-media.js';

const json=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const zones=json('../src/data/equipment/zones.json');
const zoneFiles=new URL('../src/data/equipment/zones/',import.meta.url);
const equipment=readdirSync(zoneFiles).filter(name=>name.endsWith('.json'))
  .flatMap(name=>json('../src/data/equipment/zones/'+name));
const {records:revisions}=json('../src/data/equipment-revisions.generated.json');
const manifest=json('../payloads/equipment-revised/manifest.json');

test('published equipment projection remains exact, bounded and on demand',()=>{
  const {catalogue,records}=projectPalaceEquipment({equipment,zones,revisions,manifest,referenceRows,media,getProject});
  const idCount = Object.keys(Object.fromEntries(equipment.map(r=>[r.id,1]))).length;
  assert.equal(records.size,idCount);
  assert.deepEqual(new Set(catalogue.stations.map(x=>x.id)),new Set(equipment.map(x=>x.id)));
  const liveEquipment=new Map(equipment.map(x=>[x.id,x]));
  for (const station of catalogue.stations){
    assert.deepEqual(station,{id:station.id,name:liveEquipment.get(station.id).name,model:liveEquipment.get(station.id).model});
  }
  const counts={virtual:0,documentary:0,photos:0,documents:0,references:0,localPhotos:0,localPdfs:0,project:0,projectLinks:0};
  let bytesMax=0;
  for(const [id,d] of records){
    if(d.kind){counts[d.kind]++;assert(sourcePath(id,d.entry));}
    if(d.photos.length||d.handbooks.length) counts.references++;
    counts.photos+=d.photos.length; counts.documents+=d.handbooks.length;
    if(d.project.length) counts.project++;
    counts.projectLinks+=d.project.length;
    bytesMax=Math.max(bytesMax,Buffer.byteLength(JSON.stringify(d)));
    for(const item of [...d.photos,...d.handbooks]){
      assert.equal(externalSourceUrl(item.url),item.url);
      assert.equal(Object.hasOwn(item,'sourceAudit'),false);
      assert.equal(Object.hasOwn(item,'assetUrl'),false);
    }
    for(const item of d.media) {
      assert.equal(localMediaUrl(id,item.kind,item.assetUrl),item.assetUrl);
      assert.doesNotThrow(()=>new URL(item.sourceUrl));
      assert(existsSync(new URL('../public'+item.assetUrl,import.meta.url)),item.assetUrl+' missing from static output inputs');
      item.kind==='photo' ? counts.localPhotos++ : counts.localPdfs++;
    }
  }
  assert.equal(counts.virtual+counts.documentary,revisions.filter(x=>x.status==='ready').length);
  assert.equal(counts.project,PROJECT_PROVENANCE_COUNTS.stations);
  assert.equal(counts.projectLinks,PROJECT_PROVENANCE_COUNTS.revisedLinks+PROJECT_PROVENANCE_COUNTS.projectNotesLinks);
  assert.equal(counts.references,Object.keys(referenceRows).length);
  assert.equal(counts.localPhotos+counts.localPdfs,Object.values(media).flat().length);
  assert.equal(records.get('02-03').kind,'virtual');
  assert.equal(records.get('04-01').kind,'documentary');
  assert(records.get('10-10').handbooks.some(x=>x.kind==='web-manual'&&x.title==='Acquisition Board Docs: Getting Started'));
  assert(records.get('01-01').project.every(x=>x.href==='/simulations/equipment/01-01/revised/'));
  assert(!records.get('04-06').project.length);
  assert(!records.get('11-06').project.length);
  const index=JSON.stringify(catalogue);
  assert(Buffer.byteLength(index)<45_000);
  assert(bytesMax<20_000);
  console.log(JSON.stringify({stations:records.size,zones:catalogue.zones.length,indexBytes:Buffer.byteLength(index),indexGzip:gzipSync(index).length,maxDossierBytes:bytesMax,...counts}));
});

test('untrusted payload URLs, non-pinned sources, and cross-station media fail closed',()=>{
  const id='22-01', configured='fixture.html', tag='b'.repeat(64);
  const base={title:'A',author:'Author',scope:'Scope',credit:'Credit',rights:'Rights',sourceUrl:'https://lab.example/rights',kind:'photo'};
  const input={
    equipment:[{id,name:'Instrument',model:'Model'}],zones:[{id:'22',name:'Zone'}],
    revisions:[{id,status:'ready',entry:configured,sha256:tag,kind:'virtual'}],
    manifest:{schema:'bts.equipment-revisions.payload.v1',files:[{path:id+'/'+configured,sha256:'a'.repeat(64),bytes:20}]},
    referenceRows:{[id]:{photos:[{title:'Remote image',url:'https://lab.example/media',render:'local'}],handbooks:[
      {title:'Wrong protocol',url:'javascript:alert(1)',render:'link-only'},
      {title:'Credentials',url:'https://x:y@lab.example/book',render:'link-only'},
      {title:'Original',url:'https://lab.example/book',render:'link-only',sourceAudit:{ignore:true}},
    ]}},
    media:{[id]:[
      {...base,assetUrl:'/equipment-reference/crystal-palace/22-02-wrong.webp'},
      {...base,assetUrl:'/equipment-reference/crystal-palace/22-01-image.webp?remote=1'},
      {...base,assetUrl:'/equipment-reference/crystal-palace/22-01-image.svg'},
      {...base,assetUrl:'/equipment-reference/crystal-palace/22-01-image.webp',sourceUrl:'//lab.example/'},
      {...base,assetUrl:'/equipment-reference/crystal-palace/22-01-image.webp',rights:''},
      {...base,assetUrl:'/equipment-reference/crystal-palace/22-01-image.webp'},
    ]},
    getProject:()=>({sources:[{kind:'first-party-project-notes',title:'Unpublished',href:'/equipment-revised/22-01/operator-notes.html'}]}),
  };
  const {records}=projectPalaceEquipment(input), row=records.get(id);
  assert.equal(row.revised,true);
  assert.equal(row.kind,null);
  assert.equal(row.entry,null);
  assert.deepEqual(row.photos,[]);
  assert.deepEqual(row.handbooks,[{title:'Original',url:'https://lab.example/book'}]);
  assert.equal(row.media.length,1);
  assert.deepEqual(row.project,[]);
  assert.equal(sourcePath('22-01','../bad.html'),null);
  assert.equal(sourcePath('22-01','%2e%2e/bad.html'),null);
  assert.equal(sourcePath('22-01','legit.html#unsafe'),null);
  assert.equal(localMediaUrl(id,'pdf','/equipment-reference/crystal-palace/22-01-image.webp'),null);
  assert.equal(externalSourceUrl('http://lab.example/'),null);
});
