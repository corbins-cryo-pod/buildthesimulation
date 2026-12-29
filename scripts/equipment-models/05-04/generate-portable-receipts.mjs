// Exact finite portable authority. Run only on the recorded local Node runtime.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as solver from '../../../public/equipment/05-04/solver.mjs';
const req=(v,m)=>{if(!v)throw Error(m)};
const sha=x=>createHash('sha256').update(x).digest('hex');
const read=p=>fs.readFileSync(new URL(p,import.meta.url));
req(process.version==='v24.24.0','Receipt authority Node v24.24.0 required.');
const source=read('../../../public/equipment/05-04/solver.mjs'),referenceRaw=read('../../../public/equipment/05-04/independent-spectrum.json');
const solverSHA256='88121cd011457433878e846685e13a423a75243b85db7cc9ea80ef6c7983bf52',referenceSHA256='aaa31162f306223e159908f8d42597e5e69eceb0ba53ad478ad88302cf959b07';
req(sha(source)===solverSHA256&&sha(referenceRaw)===referenceSHA256,'Exact original scientific sources required.');
const fixtureRaw=read('../../../tests/fixtures/equipment-05-04-legacy-v1.json'),fixture=JSON.parse(fixtureRaw);
req(sha(fixtureRaw)==='ab65d3f792b4274980ea9d8b9be33806f9f8d8951a56cb97c9ac5598d739883b','Exact original fourteen legacy raw fixtures required.');
req(fixture.artifactId===18149723180&&fixture.artifactSHA256==='3a189568aafe43d7e7442e25922af26ef8290cb055a45dea8bec3198bd128b11'&&fixture.chrome==='158.0.8127.88','Historical actual authority identity mismatch.');
for(const record of fixture.records)req(sha(record.raw)===record.sha256,'Historical raw record mismatch.');
const legacy=JSON.parse(fixture.records.find(x=>x.file==='combined-session.json').raw);
req(fixture.records.find(x=>x.file==='combined-session.json').sha256==='0d0b9be5a01a78d16469de75b7233a025fd9271892caf908f606abaf9be3d241','Exact original actual combined journal required.');
const r=JSON.parse(referenceRaw);solver.validate(r);
const options={minNm:0,maxNm:1000,resolutionNm:.5,agreementDeg:.1};
function input(key){return {schema:r.schema,sampleId:r.sampleId,revision:r.revision,stack:r.stack,substrate:r.substrate,rows:key==='combined'?r.rows:r.rows.filter(x=>x.angleDeg===Number(key)&&x.wavelengthNm===600),provenance:r.provenance}}
const receipts={};
for(const key of ['combined','65','70','75']){
 const d=input(key),fit=solver.fit(d,options);
 receipts[key]={id:'reference-'+key,inputSHA256:sha(JSON.stringify(d)),input:d,fitSHA256:sha(JSON.stringify(fit)),fit};
}
const oldChrome={combined:{fitSHA256:sha(JSON.stringify(legacy.snapshot.report.fit)),fit:legacy.snapshot.report.fit},70:{fitSHA256:sha(JSON.stringify(legacy.snapshot.archive.fit)),fit:legacy.snapshot.archive.fit}};
req(oldChrome.combined.fitSHA256==='d10b98ed9ea42c0aa0aeb351252ea308ecf0bd3fe5a1f94dada15f65538c709e'&&oldChrome[70].fitSHA256==='81a7774e354b0e432109ab4569cf1f20b00daa13f1e070b0d6205ac8a9380241','Observed old Chrome exact full-fit receipt mismatch.');
const table={schema:'bts.alpha-se.portable-fit-receipts.v1',deviceId:'05-04',sampleId:r.sampleId,materialRevision:0,solverSHA256,referenceSHA256,options,optionsSHA256:sha(JSON.stringify(options)),authority:{runtime:'Node v24.24.0',scope:'Original unchanged solver, exact four finite frozen synthetic-reference input subsets and fixed options. Full original output; not generalized to arbitrary input or hardware.'},receipts,legacyChrome:{runtime:'Chromium 158.0.8127.88',artifactId:fixture.artifactId,artifactSHA256:fixture.artifactSHA256,fixtureSHA256:sha(fixtureRaw),scope:'Only the two actually observed old v1 fit variants; do not invent missing variants.',receipts:oldChrome}};
const bytes=JSON.stringify(table)+'\n';
if(process.argv.includes('--write'))fs.writeFileSync(new URL('../../../public/equipment-prototypes/05-04/current/portable-fit-receipts.json',import.meta.url),bytes);
else req(read('../../../public/equipment-prototypes/05-04/current/portable-fit-receipts.json').equals(Buffer.from(bytes)),'Portable receipt regeneration mismatch.');
console.log(JSON.stringify({runtime:process.version,bytes:Buffer.byteLength(bytes),sha256:sha(bytes),fits:Object.fromEntries(Object.entries(receipts).map(([k,v])=>[k,{inputSHA256:v.inputSHA256,fitSHA256:v.fitSHA256}]))}));
