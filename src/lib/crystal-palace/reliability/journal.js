// Read-only navigation. Each row points at a real fixture. Opening a log or
// selecting a row never measures, transports a part or changes a switch.
import {continuity} from './durability.js';
import {stationAt} from '../imaging/session.js';

const homes={
  'dur-home':'14-10','mat-A':'14-01','mat-B':'14-03','mat-C':'14-07',
  'reg-home':'15-01','sense-home':'15-14','rec-dock':'10-11','rec-home':'10-11',
  stock:'08-11'
};
const locate=(s,k)=>stationAt(s.locations[k])??homes[s.locations[k]]??s.locations[k];
const ohms=r=>r===null?'OPEN':Number.isFinite(r)?r.toFixed(2)+' Ω':'—';
const sameTerminals=(pair,m)=>pair?.every(Number.isInteger)&&
  ((pair[0]===m.a&&pair[1]===m.b)||(pair[1]===m.a&&pair[0]===m.b));
const visit=(name,value,id,detail)=>[name,value,detail??('Go to '+id),id];

// Use only confirmed meter saves, never substitute predictions for a retest.
// Guard against different packages with coincident revision numbers, another
// terminal pair on the same board, and a calibration load left in the meter.
export function evidence(s){
  const p=s.assembly,history=s.history;
  const subject=history.findLast(e=>e.reading?.kind==='Device durability'&&
    e.reading.item==='board'&&e.reading.serial===p.serial)?.reading;
  const damage=p.durability;
  const first=history.find(e=>e.reading?.kind==='Device durability'&&
    e.reading.item==='board'&&e.reading.serial===p.serial&&e.reading.damage>0)?.reading;
  const last=damage?.last??subject;
  const serial=p.serial,revision=p.rev;
  const pair=damage?.control.pair??(p.mounted?continuity(p).pair:[]);
  const old=first?.before.revision??revision;
  // An unrelated measurement can replace the meter screen. Keep the last
  // actual acquisition for each matching pair in the experiment ledger.
  const stored=rev=>history.findLast(e=>e.control==='bench:09-03:key'&&
    e.reading?.serial===serial&&e.reading.revision===rev&&sameTerminals(pair,e.reading))?.reading??null;
  const image=rev=>{
    const matches=f=>f.item==='board'&&f.sample.serial===serial&&
      f.sample.revision===rev&&f.id==='12-01';
    return s.lab.imaging.frames.findLast(matches)??s.lab.archive.saved.findLast(matches);
  };
  return {subject,last,first,pair,baseline:stored(old),retest:damage?stored(revision):null,
    prior:first&&image(old),current:image(revision),
    clip:s.lab.record.clip?.serial===serial&&s.lab.record.clip.revision===revision?s.lab.record.clip:null};
}
const tag=f=>f?'Image '+f.n+'  ·  R'+f.sample.revision:'Capture at 12-01';
export function testsPage(s){
  if(!s?.lab)return ['Visit Phase VI', [visit('Bend fixture','Practice board','14-10')]];
  const p=s.assembly,l=s.lab;
  if(!p.mounted){
    const flex=l.durability.reference,d=flex.durability;
    return ['Practice board   /   mount your own package at 08-12 for a full retest',[
      visit('Find '+flex.serial,d?.failed?'Open at P2':'Practice board',locate(s,'dur-ref')),
      visit('1 · Inspect','LOCK then SCAN','12-01'),
      visit('2 · Bend',d?Math.round(d.damage*100)+'% model damage':'LOCK · SEED · RUN','14-10'),
      visit('3 · Inspect again','Same view · SCAN','12-01'),
      visit('4 · Archive','WRITE both views','01-06'),
      visit('5 · Compare','VIEW then MARK','01-03'),
      visit('6 · Sensory','Compare predictions','15-14'),
      visit('Your package',p.source?p.serial:'Dice a wafer',p.source?'08-12':'04-07')
    ]];
  }
  const {last,first,pair,baseline,retest,prior,current,clip}=evidence(s);
  const terminals=pair.length===2&&pair.every(Number.isInteger)?pair.map(i=>'N'+(i+1)).join('–'):'P1–P2';
  const status=last?.failed?'Open at P2':last?Math.round(100*last.damage)+'% model damage':'Ready';
  return [p.serial+'   /   R'+p.rev+'   /   select a row to visit its bench',[
    visit('Find board',status,locate(s,'board')),
    visit('1 · Baseline',baseline?ohms(baseline.ohms):'Store '+terminals,'09-03'),
    visit('2 · Stereo',tag(first?prior:current),'12-01'),
    visit('3 · Exposure',last?last.delivered+' '+last.unit:'PROOF or SEED',last?.id??'14-10'),
    visit('4 · New image',first?tag(current):'After exposure','12-01'),
    visit('5 · Retest',retest?ohms(retest.ohms):'Store '+terminals,'09-03'),
    visit('6 · Archive','WRITE both views','01-06'),
    visit('7 · Compare','VIEW then MARK','01-03'),
    visit('8 · Record',clip?'Frame '+clip.n:'Acquire at R'+p.rev,'10-11'),
    visit('9 · Sensory','Compare same board','15-14')
  ]];
}
export function kitPage(s){
  if(!s?.lab)return ['Visit Phase VI',[visit('Materials','Micro-tester','14-01')]];
  const {durability,register,links}=s.lab;
  const film=s.locations['mat-strip']==='mat-A'?links.film:s.lab.materials.film;
  const rms=register.reference?.fit.rms;
  return ['Select a row to locate a part or check a result at its bench',[
    visit('Flex board',durability.reference.serial,locate(s,'dur-ref')),
    visit('Film strip',film?film.nm+' nm witness':'Reference',locate(s,'mat-strip')),
    visit('Test disc','Material response',locate(s,'mat-disc')),
    visit('Sample pan','Thermal response',locate(s,'mat-pan')),
    visit('Phantom',rms!=null?rms.toFixed(3)+' mm RMS':'Fit four landmarks',locate(s,'reg-phantom')),
    visit('Sensory tile','Four terminals',locate(s,'sense-ref')),
    visit('Array tile','Recording reference',locate(s,'rec-ref')),
    visit('Eye','Retinal field','15-14'),
    visit('Ear','Cochlear map','15-13')
  ]];
}
