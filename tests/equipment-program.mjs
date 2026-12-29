import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildEquipmentProgram,matchesEquipment,GATES,STATUSES,RENDER_POSES} from '../src/lib/equipment-program.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const base='src/data/equipment/';
const equipment=readdirSync(new URL('../'+base+'zones/',import.meta.url)).filter(f=>f.endsWith('.json')).flatMap(f=>read(base+'zones/'+f));
const ledger=read('src/data/equipment-program/ledger.json');
const prototypes=read('src/data/equipment-prototypes-2026-11-27.json');
const records=readdirSync(new URL('../src/data/equipment-program/stations/',import.meta.url)).filter(f=>f.endsWith('.json')).map(f=>read('src/data/equipment-program/stations/'+f));
const fixture={equipment,zones:read(base+'zones.json'),prototypes,revisions:read('src/data/equipment-revisions.generated.json').records,history:read('src/data/equipment-model-history.json'),packages:read('src/lib/crystal-palace/instrument-packages.json'),ledger,records};
const {preparatoryWork:recordedPreparatory,boundedReviewEvidence:recordedReview,...legacyLedger}=ledger;
const build=(changes={})=>buildEquipmentProgram({...fixture,ledger:legacyLedger,...changes});
const sha='0'.repeat(40);
const refRecord={schema:'bts.equipment-program.station.v1',id:'08-02',status:'researching',updated:'2026-12-27',assignment:{id:'test-08-02',owner:'builder',branch:'equipment/test-08-02',active:true},candidate:{href:'/equipment-prototypes/08-02/current/',revision:sha,public:false},gates:{}};
const allPassed=()=>Object.fromEntries(Object.keys(GATES).map(k=>[k,{status:'passed',revision:sha,reviewer:'independent QA',scope:'Fixture review only',evidence:['fixture result']}]));
function accepted(){return {...structuredClone(refRecord),status:'engineering-accepted',assignment:{...refRecord.assignment,active:false},candidate:{...refRecord.candidate,public:true},gates:allPassed(),sources:[{title:'fixture source',url:'https://example.com/reference',scope:'Fixture only'}],renderSet:RENDER_POSES.map((pose,i)=>({pose,revision:sha,status:'captured',href:'/equipment-prototypes/08-02/review/'+pose+'.webp',sha256:i.toString(16).padStart(64,'0'),camera:{position:[[0,0,1],[0,0,-1],[1,0,0],[1,.3,1],[0,.4,1],[.4,.2,1],[0,.7,.5],[.8,.1,.4]][i],target:[0,0,0],projection:'orthographic',scale:1,units:'m'}}))};}
test('program ledger covers every authoritative station and retains exact original prototype release',()=>{
 const p=build({ledger});
 assert.equal(p.stats.total,equipment.length);
 assert.equal(new Set(p.rows.map(r=>r.id)).size,equipment.length);
 assert.deepEqual(p.rows.filter(r=>r.prototype).map(r=>r.id).sort(),prototypes.devices.map(r=>r.id).sort());
 assert.equal(p.stats.originalPrototypes,18);
 assert.equal(p.stats.remaining,p.stats.total-p.stats.accepted);
 assert.equal(p.rows[0].id,'08-02');
 assert.ok(p.stats.active<=ledger.maxActive);
 for(const row of p.rows){
   assert.ok(row.installedURL.endsWith('/'+row.id+'.glb.gz'));
   assert.ok(row.originalURL.startsWith('/'));
   assert.ok(row.simulator?.startsWith('/simulations/equipment/'));
   assert.ok(Object.hasOwn(STATUSES,row.status));
   assert.equal(Object.keys(row.gates).length,12);
   if(row.record?.candidate?.public){
     const href=row.record.candidate.href;
     const publicFile=new URL('../public'+href+(href.endsWith('/')?'index.html':''),import.meta.url);
     const sourceFile=new URL('../src/pages'+href.replace(/\/$/,'')+'/index.astro',import.meta.url);
     const flatPage=new URL('../src/pages'+href.replace(/\/$/,'')+'.astro',import.meta.url);
     assert.ok(existsSync(publicFile)||existsSync(sourceFile)||existsSync(flatPage),'Missing published candidate '+row.id);
     for(const shot of row.record.renderSet??[])if(shot.status==='captured'){
       const file=new URL('../public'+shot.href,import.meta.url);
       assert.ok(existsSync(file),'Missing render evidence '+row.id+'/'+shot.pose);
       assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),shot.sha256,'Render digest '+row.id+'/'+shot.pose);
       if(shot.cameraMatch){const manifest=new URL('../public'+shot.cameraMatch.manifest,import.meta.url);assert.ok(existsSync(manifest),'Camera match manifest missing');assert.equal(createHash('sha256').update(readFileSync(manifest)).digest('hex'),shot.cameraMatch.sha256,'Camera match digest '+row.id+'/'+shot.pose);}
     }
   }
 }
});
test('historical prototypes and revised exercise packages never confer new-program acceptance',()=>{
 const p=build({records:[]});
 assert.equal(p.stats.accepted,0);
 assert.ok(p.rows.every(x=>x.status==='unstarted'&&x.reviewedGates===0&&x.physicalHeadset.status==='not-assessed'));
 assert.equal(p.rows.filter(r=>r.prototype).length,18);
 assert.deepEqual(p.next.map(r=>r.id),['08-02']);
});
test('preparatory snapshot reserves three isolated scopes without changing the formal program',()=>{
 const legacy=build(), current=build({ledger:{...legacyLedger,preparatoryWork:recordedPreparatory}});
 assert.deepEqual(legacy.preparatoryWork,[]);
 assert.deepEqual(current.preparatoryWork.map(x=>x.id),['04-05','13-02','11-03']);
 assert.deepEqual(current.rows,legacy.rows);
 assert.deepEqual(current.stats,legacy.stats);
 assert.deepEqual(current.phases,legacy.phases);
 assert.deepEqual(current.next,legacy.next);
 assert.equal(current.stats.active,1);
 assert.equal(current.stats.engineeringAccepted,0);
 assert.equal(current.stats.accepted,0);
 assert.equal(current.stats.total,199);
 assert.equal(current.stats.remainingEngineering,199);
 assert.equal(current.stats.originalPrototypes,18);
 assert.ok(current.phases.slice(1).every(p=>!p.available));
 for(const {id} of current.preparatoryWork){
   const row=current.rows.find(r=>r.id===id);
   assert.equal(row.status,'unstarted');
   assert.equal(row.active,false);
   assert.equal(row.reviewedGates,0);
   assert.equal(row.record,undefined);
 }
 assert.deepEqual(build({ledger:{...legacyLedger,preparatoryWork:[]}}),legacy);
});
test('preparatory snapshot refuses duplicate, unknown, formal collision, unlocked, malformed and over-capacity scopes',()=>{
 const [work]=recordedPreparatory;
 const withWork=preparatoryWork=>({...legacyLedger,preparatoryWork});
 assert.throws(()=>build({ledger:withWork([work,work]),records:[refRecord]}),/Duplicate preparatory station/);
 assert.throws(()=>build({ledger:withWork([{...work,id:'99-99'}]),records:[refRecord]}),/Unknown preparatory station/);
 assert.throws(()=>build({ledger:withWork([{...work,id:'08-02'}]),records:[refRecord]}),/collides with formal assignment/);
 const contaminated={...structuredClone(refRecord),id:work.id,status:'unstarted',assignment:{...refRecord.assignment,active:false},
   candidate:{href:'/equipment-prototypes/'+work.id+'/current/',revision:sha,public:true},gates:{dimensions:allPassed().dimensions}};
 assert.throws(()=>build({ledger:withWork([work]),records:[refRecord,contaminated]}),/cannot have a formal station record/);
 const neutral={schema:refRecord.schema,id:work.id,status:'unstarted',updated:refRecord.updated,gates:{}};
 assert.throws(()=>build({ledger:withWork([work]),records:[refRecord,neutral]}),/cannot have a formal station record/);
 assert.throws(()=>build({ledger:withWork([work]),records:[accepted()]}),/locked prerequisites/);
 assert.throws(()=>build({ledger:withWork([work,{...work,id:'11-03',date:'2026-02-30'}])}),/Malformed preparatory/);
 assert.throws(()=>build({ledger:withWork([{...work,candidate:{public:true}}])}),/Malformed preparatory/);
 assert.throws(()=>build({ledger:withWork(null)}),/Malformed preparatory/);
 assert.throws(()=>build({ledger:{...withWork(recordedPreparatory),maxActive:3},records:[refRecord]}),/scope limit/);
});
test('dated bounded reviews cover the original station IDs and never change formal state or capacity',()=>{
 const {boundedReviewEvidence:omitted,...priorLedger}=ledger;
 const prior=build({ledger:priorLedger}), current=build({ledger});
 assert.equal(prior.boundedReviewEvidence.length,0);
 assert.equal(current.boundedReviewEvidence.length,18);
 assert.deepEqual(current.boundedReviewEvidence.map(x=>x.id).sort(),prototypes.devices.map(x=>x.id).sort());
 assert.equal(current.boundedReviewEvidence.filter(x=>x.kind==='draft-standard-ci').length,16);
 assert.equal(current.boundedReviewEvidence.filter(x=>x.kind==='isolated-reference-qa').length,1);
 assert.equal(current.boundedReviewEvidence.filter(x=>x.kind==='targeted-desktop-qa').length,1);
 for(const key of ['rows','stats','phases','next','preparatoryWork'])assert.deepEqual(current[key],prior[key]);
 assert.equal(current.stats.active,1);
 assert.equal(current.preparatoryWork.length,3);
 assert.equal(current.stats.engineeringAccepted,0);
 assert.equal(current.stats.accepted,0);
 assert.equal(current.stats.total,199);
 assert.ok(current.phases.slice(1).every(p=>!p.available));
 assert.deepEqual(build({ledger:{...priorLedger,boundedReviewEvidence:[]}}),prior);
 const acceptedPrior=build({ledger:legacyLedger,records:[accepted()]});
 const acceptedHistory=build({ledger:{...legacyLedger,boundedReviewEvidence:recordedReview},records:[accepted()]});
 for(const key of ['rows','stats','phases','next','preparatoryWork'])assert.deepEqual(acceptedHistory[key],acceptedPrior[key]);
});
test('bounded review metadata rejects malformed, duplicate, unknown/non-original stations and reference kinds',()=>{
 const [entry]=recordedReview;
 const withReview=boundedReviewEvidence=>({...legacyLedger,boundedReviewEvidence});
 assert.throws(()=>build({ledger:withReview([entry,entry])}),/Duplicate bounded review station/);
 assert.throws(()=>build({ledger:withReview([{...entry,id:'99-99'}])}),/Unknown or non-original/);
 const nonOriginal=equipment.find(x=>!prototypes.devices.some(p=>p.id===x.id)).id;
 assert.throws(()=>build({ledger:withReview([{...entry,id:nonOriginal}])}),/Unknown or non-original/);
 for(const bad of [{...entry,revision:'short'},{...entry,date:'2026-02-30'},{...entry,kind:'accepted'},{...entry,kind:[entry.kind]},{...entry,reference:0},{...entry,reference:'123'},{...entry,public:true},null])assert.throws(()=>build({ledger:withReview([bad])}),/Malformed bounded review evidence entry/);
 assert.throws(()=>build({ledger:withReview(null)}),/Malformed bounded review evidence list/);
 assert.throws(()=>build({ledger:withReview([entry,{...entry,id:'04-05'}])}),/Duplicate bounded review reference/);
});
test('preparatory reservations reduce formal recommendations when an earlier phase opens',()=>{
 const legacy=build({records:[accepted()]});
 const later=['11-03','11-05','11-07'].map(id=>({id,date:'2026-12-29',scope:'isolated pre-prerequisite development'}));
 const reserved=build({ledger:{...legacyLedger,preparatoryWork:later},records:[accepted()]});
 assert.deepEqual(legacy.next.map(x=>x.id),['04-05','13-02']);
 assert.deepEqual(reserved.next.map(x=>x.id),['04-05']);
 assert.equal(reserved.preparatoryWork.length+reserved.next.length,ledger.maxActive);
 assert.deepEqual(reserved.stats,legacy.stats);
 assert.deepEqual(reserved.rows,legacy.rows);
 assert.deepEqual(reserved.phases,legacy.phases);
 assert.equal(reserved.phases[1].available,true);
 assert.equal(reserved.phases[2].available,false);
});
test('reference phase blocks new assignments until independent reference acceptance',()=>{
 const next={...structuredClone(refRecord),id:'04-05',assignment:{id:'station-04-05',owner:'developer B',branch:'equipment/test-04-05',active:true},candidate:{href:'/equipment-prototypes/04-05/current/',revision:null,public:false}};
 assert.throws(()=>build({records:[refRecord,next]}),/prerequisite/);
 const p=build({records:[accepted(),next]});
 const other={...next,id:'13-02',assignment:{...next.assignment,id:'station-13-02',owner:'developer C'},candidate:{href:'/equipment-prototypes/13-02/current/',revision:null,public:false}};
 assert.throws(()=>build({records:[accepted(),next,other]}),/duplicate active branch/);
 assert.throws(()=>build({records:[{...refRecord,assignment:{...refRecord.assignment,branch:''}}]}),/canonical isolated branch/);
 assert.equal(p.phases[1].available,true);
 assert.equal(p.stats.active,1);
 assert.equal(p.stats.engineeringAccepted,1);
 assert.equal(p.stats.accepted,0);
 assert.deepEqual(p.next.map(r=>r.id),['13-02']);
});
test('reject duplicate claims, incomplete acceptance and self-review',()=>{
 assert.throws(()=>build({records:[refRecord,refRecord]}),/Duplicate/);
 const invalid=accepted();delete invalid.gates.visual;
 assert.throws(()=>build({records:[invalid]}),/incomplete/);
 const self=accepted();self.gates.visual.reviewer='  BUILDER  ';
 assert.throws(()=>build({records:[self]}),/independent reviewer/);
 const repeated=accepted();repeated.renderSet[1].sha256=repeated.renderSet[0].sha256;
 assert.throws(()=>build({records:[repeated]}),/distinct image file/);
 const sameCamera=accepted();sameCamera.renderSet[1].camera=structuredClone(sameCamera.renderSet[0].camera);
 assert.throws(()=>build({records:[sameCamera]}),/distinct camera directions/);
 const matched=accepted();matched.renderSet[7].camera=structuredClone(matched.renderSet[0].camera);
 assert.throws(()=>build({records:[matched]}),/matched-view manifest/);
 matched.renderSet[7].cameraMatch={withPose:'front',reason:'Same pose before/after operation',manifest:'/equipment-prototypes/08-02/review/paired.json',sha256:'a'.repeat(64)};
 assert.equal(build({records:[matched]}).stats.engineeringAccepted,1);
 const noRenders=accepted();noRenders.renderSet=[];
 assert.throws(()=>build({records:[noRenders]}),/standard render poses/);
 const stale=accepted();stale.gates.visual.revision='1'.repeat(40);
 assert.throws(()=>build({records:[stale]}),/exact candidate revision/);
});
test('reject false acceptance loopholes and membership changes; permit only explicit dependency regression hold',()=>{
 const fake=accepted();fake.gates=Object.fromEntries(Object.keys(GATES).map(k=>[k,{status:'not-applicable',revision:sha,reviewer:'QA',scope:'none',evidence:['fixture'],reason:'not modeled'}]));fake.renderSet=[];fake.sources=[];
 assert.throws(()=>build({records:[fake]}),/required engineering gate/);
 const missingSources=accepted();missingSources.sources=[];
 assert.throws(()=>build({records:[missingSources]}),/source-linked reference/);
 const old=accepted();old.candidate.href='/equipment-prototypes/08-02/';
 assert.throws(()=>build({records:[old]}),/exact current path/);
 const b={...accepted(),id:'04-05',candidate:{href:'/equipment-prototypes/04-05/current/',revision:sha,public:true},renderSet:accepted().renderSet.map(s=>({...s,href:s.href.replace('08-02','04-05')}))};
 assert.throws(()=>build({records:[b]}),/prerequisite/);
 const swapped=structuredClone(ledger);const temp=swapped.phases[1].stations[0];swapped.phases[1].stations[0]=swapped.phases[2].stations[0];swapped.phases[2].stations[0]=temp;
 assert.throws(()=>build({ledger:swapped,records:[]}),/membership/);
 const broken={...refRecord,status:'regression-detected'};
 const held={...b,status:'requires-correction',dependencyHold:{station:'08-02',revision:sha,reason:'Reference regression blocks follow-on'}};
 assert.equal(build({records:[broken,held]}).phases[1].available,false);
 assert.throws(()=>build({records:[broken,{...held,dependencyHold:{...held.dependencyHold,revision:'1'.repeat(40)}}]}),/dependency regression hold/);
});
test('external headset evidence requires specific hardware and physical date; overall acceptance cannot borrow engineering review',()=>{
 const invalid={...structuredClone(refRecord),physicalHeadset:{status:'passed',scope:'emulated',revision:sha,reviewer:'QA',evidence:['simulator video'],hardware:'IWER emulator',date:'yesterday',verificationMethod:'software-emulation'}};
 assert.throws(()=>build({records:[invalid]}),/actual Quest 3/);
 const p=build({records:[refRecord]});
 assert.equal(p.rows.find(r=>r.id==='08-02').physicalHeadset.status,'not-assessed');
 const overall={...accepted(),status:'accepted'};
 assert.throws(()=>build({records:[overall]}),/overall acceptance/);
 const reviewed={...overall,physicalHeadset:{status:'passed',hardware:'Meta Quest 3',date:'2026-12-27',verificationMethod:'physical-headset',revision:sha,reviewer:'QA',scope:'Fixture physical test',evidence:['fixture physical receipt']},experimentalValidation:{status:'passed',verificationMethod:'experimental-comparison',measurementSource:'Fixture measurement source',revision:sha,reviewer:'QA',scope:'Fixture comparison only',evidence:['fixture reviewer']}};
 assert.equal(build({records:[reviewed]}).stats.accepted,1);
 const na={status:'not-applicable',revision:sha,reviewer:'QA',reason:'not implemented',scope:'Missing test',evidence:['fixture']};
 assert.throws(()=>build({records:[{...reviewed,physicalHeadset:na}]}),/reference external test/);
 assert.throws(()=>build({records:[{...reviewed,experimentalValidation:na}]}),/reference external test/);
 const skipped=accepted();for(const k of ['science','workpiece','controllers','hands'])skipped.gates[k]={...skipped.gates[k],status:'not-applicable',reason:'not done'};
 assert.throws(()=>build({records:[skipped]}),/required engineering gate/);
 assert.throws(()=>build({records:[{...reviewed,physicalHeadset:{...reviewed.physicalHeadset,hardware:'IWER Quest 3 emulator'}}]}),/actual Quest 3/);
 assert.throws(()=>build({records:[{...reviewed,physicalHeadset:{...reviewed.physicalHeadset,date:'2026-02-30'}}]}),/ISO date/);
 assert.throws(()=>build({records:[{...reviewed,physicalHeadset:{...reviewed.physicalHeadset,revision:'1'.repeat(40)}}]}),/exact current candidate revision/);
 assert.throws(()=>build({records:[{...reviewed,status:'engineering-accepted',physicalHeadset:{...reviewed.physicalHeadset,status:'failed'}}]}),/failed independent external/);
});
test('browse filters use exact station identity and separate reference scope, visual, functional, hand and workflow evidence',()=>{
 const wr=new Map([['08-02',[{group:'Foundry',key:'03',title:'64D example',kind:'native',href:'/simulations/foundry/bench/?probe=03'}]],['01-01',[{group:'Tour',key:'review',title:'Tour',kind:'tour',href:'/simulations/crystal-palace/?route=review'}]]]);
 const {rows}=build({records:[refRecord],workflows:wr});
 const find=filter=>rows.filter(r=>matchesEquipment(r,filter)).map(r=>r.id);
 assert.deepEqual(find({q:'08-02'}),['08-02']);
 assert.deepEqual(find({manufacturer:'Kulicke & Soffa',scope:'prototype'}),['08-02']);
 assert.equal(find({scope:'prototype'}).length,18);
 assert.deepEqual(find({workflow:'Foundry'}),['08-02']);
 assert.deepEqual(find({workflow:'all'}),['08-02']);
 assert.deepEqual(find({workflow:'Tour'}),['01-01']);
 assert.deepEqual(find({phase:'A',status:'researching',functional:'not-assessed',hands:'not-assessed'}),['08-02']);
 assert.deepEqual(find({visual:'passed'}),[]);
 assert.deepEqual(find({q:'unlikely-no-match'}),[]);
});
test('directory source preserves the previous prototype link, contains a single lazy actual model viewer and no fake thumbnails',()=>{
 const page=readFileSync(new URL('../src/pages/simulations/equipment/prototypes/index.astro',import.meta.url),'utf8');
 assert.match(page,/href=\{r\.prototype\.href\}/);
 assert.match(page,/r\.record\?\.candidate\?\.public===true/);
 assert.match(page,/register\/viewer\.js/);
 assert.equal([...page.matchAll(/<canvas /g)].length,1);
 assert.doesNotMatch(page,/<iframe|placeholder\.png|stock-image/i);
 assert.match(page,/Formal assignments/);
 assert.match(page,/Formal next eligible/);
 assert.match(page,/Parallel preparatory development/);
 assert.match(page,/not live agent presence/);
 assert.match(page,/Historical bounded review evidence/);
 assert.match(page,/None changes assignment capacity or the formal prerequisite sequence/);
});
