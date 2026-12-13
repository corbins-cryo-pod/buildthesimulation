import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {decodeRun,groups,score} from '../public/models/cortex/validation/culture/network-data.js';
import {spacedPopulation} from '../public/models/cortex/validation/culture/spacing.js';

const read=name=>JSON.parse(readFileSync(new URL('../public/models/cortex/validation/culture/'+name+'.json',import.meta.url)));
const film=read('replay/events');
const records=[...read('network'),...read('network-coverage')].map(decodeRun);
const runs=groups.map(id=>records.find(r=>r.seed===id));
const decoded=s=>Buffer.from(s,'base64');

test('film displays the same command, positions and full-response times as the investigator',()=>{
  const [first]=runs;
  const positions=spacedPopulation();
  const xy=decoded(film.xy),wanted=decoded(film.wanted);
  assert.equal(xy.length,40000);
  assert.deepEqual(new Uint8Array(wanted),first.wanted);
  for(const [index,name] of ['ais','network','strong'].entries()){
    const events=decoded(film[name]);assert.equal(events.length,20000);
    const tally=[0,0];
    for(let i=0;i<10000;i++){
      const cell=positions[i];
      assert.ok(Math.abs(cell.x-28*Math.cos(cell.angle)-xy.readUInt16LE(4*i)/10)<=.051);
      assert.ok(Math.abs(cell.y-28*Math.sin(cell.angle)-xy.readUInt16LE(4*i+2)/10)<=.051);
      const t=events.readUInt16LE(i*2);
      if(index<2)assert.equal(t,first.times[i*10+5*index+1]);
      if(t){assert.ok(t>50&&t<=1500);tally[wanted[i]]++;}
    }
    const stats=first.summary[name][1500];
    assert.deepEqual(tally,[stats.full_extras,stats.full_hits]);
  }
});
test('animated cells recover the recorded threshold times from compartment voltages',()=>{
  assert.equal(film.parents.length,123);
  for(const [key,cell] of Object.entries(film.cells)){
    const v=decoded(cell.v),off=decoded(cell.off);
    assert.equal(v.length,cell.last*123*2);
    assert.equal(off.length,cell.last*2);
    assert.equal(cell.pos.length,123);
    const events=[10,44,86,102,122].map(id=>{
      for(let i=51;i<cell.last;i++)if(v.readInt16LE(2*(i*123+id))>=(id===44?-2000:0))return i;
      return -1;
    });
    assert.deepEqual(events,cell.times);
    const saved=runs[0].times.slice((+key-1)*10,+key*10);
    assert.deepEqual([events[0],...events.slice(2)].map(v=>Math.max(0,v)),[saved[5],...saved.slice(7)]);
    let first=0;
    for(let i=51;i<cell.last;i++)if(off.readInt16LE(2*i)>=0){first=i;break;}
    assert.equal(first,saved[0]);
  }
});
test('film reveals the actual ten groups and only changes the veto for cells with the same hit status',()=>{
  const full=score(runs,1,'full',1500),strict=score(runs,1,'strict',1500),states=decoded(film.states);
  assert.equal(states.length,40000);
  for(let i=0;i<10000;i++){
    assert.equal(groups[states[4*i]-1],full.assigned[i]);
    assert.equal(full.hits[i],strict.hits[i]);
    assert.equal(states[4*i+1],full.hits[i]);
    assert.equal(states[4*i+2],Number(full.hits[i]&&!full.extras[i]));
    assert.equal(states[4*i+3],Number(strict.hits[i]&&!strict.extras[i]));
  }
});
