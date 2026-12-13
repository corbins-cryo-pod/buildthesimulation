import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {population,simulate} from '../public/models/cortex/validation/culture/model.js';
import {spacedPopulation} from '../public/models/cortex/validation/culture/spacing.js';
const data=JSON.parse(readFileSync(new URL('../public/models/cortex/validation/culture/active.json',import.meta.url)));
const decode=c=>'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'.indexOf(c);

test('Recovered contact positions, levels and status match both solver runs',()=>{
  for(const [name,cells,expected] of [['primary',population(),[0,95,493,9412]],['spaced',spacedPopulation(),[0,85,497,9418]]]){
    const proxy=simulate(cells,{pitch:10,w:5,h:9,length:300});
    const counts=[0,0,0,0],passing=new Set();
    assert.equal(data[name].length,30000);
    cells.forEach((c,i)=>{
      const [tag,offset,step]=[...data[name].slice(i*3,i*3+3)].map(decode);
      const status=tag%4;
      assert.equal(tag>>4,proxy.status[i]);
      assert.ok(status>=((tag>>2)%4));
      const x=Math.floor(c.x/10)+offset%7-3,y=Math.floor(c.y/10)+Math.floor(offset/7)-3;
      assert.ok(x>=0&&x<385&&y>=0&&y<210);
      const dx=x*10+5-c.x,dy=y*10+5-c.y;
      const s=Math.max(-15,Math.min(15,dx*Math.cos(c.angle)+dy*Math.sin(c.angle)));
      assert.ok(Math.hypot(dx-s*Math.cos(c.angle),dy-s*Math.sin(c.angle))<=9.00001);
      assert.ok(step>=1&&step<=48);
      if(status===3)passing.add(385*y+x);
      counts[status]++;
    });
    assert.deepEqual(counts,expected);assert.equal(passing.size,counts[3]);
  }
});
test('All 16 µm soma disks fit and have disjoint interiors',()=>{
  const cells=spacedPopulation().map(c=>[c.x-28*Math.cos(c.angle),c.y-28*Math.sin(c.angle)]).sort((a,b)=>a[0]-b[0]);
  for(const [i,[x,y]] of cells.entries()){
    assert.ok(x>=8&&y>=8&&x<=3842&&y<=2092);
    for(let j=i+1;j<cells.length&&cells[j][0]<x+16;j++)assert.ok(Math.hypot(cells[j][0]-x,cells[j][1]-y)>=16);
  }
});
test('All 22 pattern outcomes balance and first-draw maps match the full solver counts',()=>{
  assert.equal(data.patterns.reduce((s,p)=>s+p.runs.length,0),22);
  for(const p of data.patterns){
    const counts=[0,0,0,0];
    for(let i=0;i<10000;i++){
      const v=decode(p.mask[Math.floor(i/3)])>>(i===9999?0:4-2*(i%3))&3;
      counts[v]++;
      if(v>=2&&p.n!==10000)assert.equal(decode(data.primary[i*3])%4,3);
    }
    assert.equal(p.n,counts[2]+counts[3]);
    assert.equal(counts[3],p.runs[0][0]);assert.equal(counts[1],p.runs[0][2]);
    for(const [hit,off,warn] of p.runs)assert.ok(hit<=p.n&&off<=warn&&warn<=10000-p.n);
  }
  assert.ok(data.waves[1].slice(25).some(([s])=>s>=0));
  assert.ok(data.waves[9412].slice(25).every(([s])=>s<0));
  assert.ok(data.waves[9412].slice(25).some(([,a])=>a>=0));
});
