import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {projectPalaceEquipment} from '../src/lib/crystal-palace/palace-equipment-projection.js';
import {RECOVERED_LINK_ONLY_REFERENCES as referenceRows} from '../src/data/recovered-desktop-reference-links.js';
import {PALACE_EQUIPMENT_MEDIA as media} from '../src/data/palace-equipment-media.js';
import {getProjectProvenance as getProject} from '../src/data/station-project-provenance.mjs';
import {buildEquipmentProgram} from '../src/lib/equipment-program.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const json=p=>JSON.parse(read(p));
const sha=s=>createHash('sha256').update(s).digest('hex');
const snap=x=>sha(JSON.stringify(x));
const KTH='https://www.nanophys.kth.se/nanolab/bonder/bonder.html';
const OEM='https://www.kns.com/software/';
const stale=/apachepersonal\.miun\.se|device\.report|nanophys\.kth\.se\/nanolab\/bonder\/nikon-pics\//i;
const equipment=readdirSync(new URL('../src/data/equipment/zones/',import.meta.url)).sort().flatMap(p=>json('src/data/equipment/zones/'+p));
const input={equipment,zones:json('src/data/equipment/zones.json'),revisions:json('src/data/equipment-revisions.generated.json').records,manifest:json('payloads/equipment-revised/manifest.json'),referenceRows,media,getProject};

test('current 08-02 register correction changes only one of 199 projected records',()=>{
 const {catalogue,records}=projectPalaceEquipment(input),row=records.get('08-02'),raw=referenceRows['08-02'];
 assert.equal(records.size,199);
 assert.equal(snap([catalogue,[...records].filter(([id])=>id!=='08-02')]),'44f01eed82cb22b901d624355f46a831e3de01d79db19b47f2f28d34e6e1320a');
 assert.equal(snap(Object.entries(referenceRows).filter(([id])=>id!=='08-02')),'013b379e220150589b0de8694b2105aca353562ad801a433b60dadf5049507c9');
 assert.equal(snap(raw.photos),'3989fef998760e5bfa6c2dab00704d9be4d820f87fcd073946ece0cee80d5120');
 assert.equal(snap(row),'b78521614de5ad6eb0edc0d54672dadbca541c4a9e0ad77add95502b9f67b065');
 assert.deepEqual(row.photos.map(r=>r.url),[KTH]);assert.deepEqual(row.handbooks.map(r=>r.url),[OEM]);assert.deepEqual(row.media,[]);
 assert.equal(raw.handbooks[0].completePublication,false);assert.equal(raw.handbooks[0].sourceUrl,OEM);
 assert.match(row.handbooks[0].title,/manufacturer access portal/);
 assert.match(row.handbooks[0].rights,/Licensed reading copy unavailable/);
 assert.match(row.handbooks[0].scope,/Specific manual availability via the portal is unverified/);
 assert.doesNotMatch(JSON.stringify(raw),stale);
});
test('development record updates exactly the two cited manual access links, not station acceptance, assignments, gates or evidence',()=>{
 // This is the exact safe post-rights historical correction. Its masked
 // digest protects that correction, not future independently reviewed work.
 const historical=read('tests/fixtures/equipment-08-02-corrected-source-publication-2026-12-28.json');
 assert.equal(sha(historical),'0cdf45821354c08adf21508d7b667c8019c7a5b631d720bcd735c2b540749063');
 const record=JSON.parse(historical);
 assert.equal(snap({...record,sources:record.sources.slice(2)}),'679a4ab814c33dbf2a3e8ebc6fa072b1fe033badf469e4d31955063f3bdb431d');
 assert.equal(record.sources.length,15);
 assert.deepEqual(record.sources.slice(0,2).map(r=>r.url),[OEM,OEM]);
 assert.equal(record.sources[2].url,KTH);
 for(const r of record.sources.slice(0,2)){assert.match(r.title,/Manufacturer access portal/);assert.match(r.scope,/Licensed reading copy unavailable; specific manual availability via portal unverified/);}
 assert.doesNotMatch(JSON.stringify(record),stale);
});
test('living 08-02 record retains the three safe source references and current scoped progress does not confer acceptance',()=>{
 const record=json('src/data/equipment-program/stations/08-02.json');
 const historical=json('tests/fixtures/equipment-08-02-corrected-source-publication-2026-12-28.json');
 assert.deepEqual(record.sources.slice(0,3),historical.sources.slice(0,3));
 assert.doesNotMatch(JSON.stringify(record),stale);
 // Always exercise the living complete ledger. Its existing validator
 // governs future candidates and independently reviewed acceptance.
 const records=readdirSync(new URL('../src/data/equipment-program/stations/',import.meta.url)).filter(f=>f.endsWith('.json')).map(f=>json('src/data/equipment-program/stations/'+f));
 const programInput={equipment,zones:input.zones,revisions:input.revisions,
  prototypes:json('src/data/equipment-prototypes-2026-11-27.json'),
  history:json('src/data/equipment-model-history.json'),
  packages:json('src/lib/crystal-palace/instrument-packages.json'),
  ledger:json('src/data/equipment-program/ledger.json'),records};
 const program=buildEquipmentProgram(programInput);
 assert.equal(program.stats.total,199);
 assert.equal(program.stats.originalPrototypes,18);
 assert.equal(new Set(program.rows.map(r=>r.id)).size,199);
 assert.deepEqual(program.phases.map(p=>p.id),['A','B','C','D','E']);
 // The presently reviewed, unpublished integration evidence is not a
 // formal gate review. Do not freeze unrelated future progress records.
 if(record.candidate?.revision==='1504fa7db7af490827f47ea210a6772406c8283f'){
  const current=program.rows.find(r=>r.id==='08-02');
  assert.equal(record.status,'integrating');
  assert.equal(record.candidate.public,false);
  assert.equal(Object.hasOwn(record,'renderSet'),false);
  assert.equal(current.reviewedGates,0);
  assert.equal(Object.keys(record.gates).length,12);
  assert.ok(Object.values(record.gates).every(g=>!Object.hasOwn(g,'reviewer')&&!Object.hasOwn(g,'revision')));
  assert.equal(record.physicalHeadset.status,'not-tested');
  assert.equal(record.experimentalValidation.status,'awaiting-evidence');
  assert.deepEqual(record.assignment,{id:'reference-08-02',owner:'08-02 development',branch:'equipment/qa-08-02-common-4f69-ed27',active:true});
  assert.deepEqual(program.rows.filter(r=>r.active).map(r=>r.id),['08-02']);
  assert.equal(program.stats.accepted,0);
  assert.equal(program.stats.engineeringAccepted,0);
  assert.deepEqual(program.phases.map(p=>p.available),[true,false,false,false,false]);
  const other=program.rows.filter(r=>r.id!=='08-02');
  const prior=buildEquipmentProgram({...programInput,records:records.map(r=>r.id==='08-02'?historical:r)});
  assert.equal(other.length,198);
  assert.deepEqual(other,prior.rows.filter(r=>r.id!=='08-02'));
 }
});
test('simulator changes only reference link and factual source status, retaining original model, solver bindings, inputs and all unrelated markup',()=>{
 const s=read('src/pages/simulations/equipment/08-02/simulator.astro');
 assert.doesNotMatch(s,stale);
 assert.equal(s.split(OEM).length-1,1);assert.equal(s.split(KTH).length-1,1);
 assert.match(s,/K&amp;S manual P\/N 94500-000D-000-01 Rev 03\/02 lists 680 × 530 × 700 mm W\/H\/D \(p\. 1-6\), a 0\.750-inch wedge option \(pp\. 5-1–2\), and a 1 × 5 mil ribbon entry in Table 5-1\./);
 assert.match(s,/Licensed manual copy unavailable\. <a href=\{op\}>Manufacturer technical publications portal \(manual availability unverified\)<\/a>/);
 assert.match(s,/The teaching cross-section \(25 × 127 µm\) is a rounded geometry input, not an instruction to configure a real tool\./);
 assert.match(s,/Compare <a href=\{kth\}>KTH 4523D image<\/a> and <a href=\{mmf\}>Montana MMF 4523AD, figs\. 1–2<\/a> for operator\/workholder detail\. Small fixtures, ports, shell transitions and motion are inferred\./);
 const masked=s.replace(/(?<=op=')[^']+(?=',kth=)/,'[OEM PORTAL]').replace(/(?<=<section><h3>Selected machine and references<\/h3>)<p>[^\n]*<\/p>/,'[REFERENCE PARAGRAPH]');
 assert.equal(sha(masked),'0da5bfb84cf5052b5f5c19a1a13325b9b533d30cce3ad62f0e00a2392583817f');
});
