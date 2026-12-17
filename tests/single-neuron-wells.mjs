import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
const root='public/simulations/neuron-selectivity/methods/wells/';
const read=name=>readFileSync(root+name,'utf8');
const window={};
vm.runInNewContext(read('results.js'),{window});
const {designs,papers,oxygen,fields}=window.wellStudy;
const csv=file=>read(file).trim().split(/\r?\n/).slice(1).map(x=>x.split(','));
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol, a+' != '+b);

test('Wells are linked directly from the control, methods and relay studies',()=>{
  for(const [route,link] of [['../../','./methods/wells/'],['../','./wells/'],['../relay/','../wells/']]){
    assert.ok(read(route+'index.html').includes('href="'+link+'"'));
  }
  for(const [,path] of read('index.html').matchAll(/(?:src|href)="\.\/([^"]+)"/g)) {
    assert.ok(existsSync(root+path),path);
  }
  for(const p of ['cut.webp','top.webp','base.webp','explode.webp','02-Seat.svg','03-Guide.svg','04-Layers.svg','Readout-Sensitivity.svg','obstruction.svg','oxygen-section.svg'])assert.ok(existsSync(root+p),p);
  assert.equal(readFileSync(root+'Well-Engineering.zip').subarray(0,2).toString(),'PK');
});
test('Each design links to published observations and includes a failure mode',()=>{
  assert.equal(designs.length,12);
  assert.equal(new Set(designs.map(d=>d.id)).size,12);
  for(const d of designs) {
    assert.ok(d.drawing.startsWith('<svg')&&d.test&&d.risk&&d.decision);
    assert.ok(d.refs.length>0);
    for(const id of d.refs)assert.match(papers[id-1][4],/^https:\/\//);
  }
});
test('The oxygen viewer contains all and only the exported parameter grid',()=>{
  const rows=csv('stress.csv');
  assert.equal(rows.length,756);
  assert.equal(oxygen.length,rows.length);
  assert.equal(new Set(oxygen.map(r=>r.slice(0,5).join(','))).size,756);
  oxygen.forEach((r,i)=>{
    r.forEach((v,j)=>near(v,Number(rows[i][j]),1e-8));
    assert.ok(r[7]>=r[5]&&r[7]>=r[6]);
    assert.equal(rows[i][9]==='positive',r[7]<r[3]);
  });
  let baseline=oxygen.filter(([d,f,D,b,q])=>f===0&&D===2690&&b===200&&q===14.375);
  near(baseline.find(r=>r[0]===30)[5],.284824,.00001);
  near(baseline.find(r=>r[0]===0)[5],95.192,.001);
});
test('The two passive input columns conserve current and obey reciprocity',()=>{
  const rows=csv('fields.csv');
  assert.equal(rows.length,78);
  assert.equal(Object.keys(fields).length,39);
  for(const row of rows){
    const v=fields[row[0]][row[12]];
    assert.equal(v.length,8);
    v.forEach((val,j)=>near(val,Number(row[17+j]),1e-7));
    assert.ok(Number(row[15])<2e-8);
    near(Number(row[16]),1);
  }
  for(const {S,P} of Object.values(fields))near(S[1],P[0]);
  const {S,P}=fields.ref2;
  near(S[2]/P[2],.424498577,1e-7);
  for(const source of ['S','P']){
    const r=fields.closed2[source];near(r[2]-r[3],20000/3,.01);
    for(const i of [2,3])near(fields.ref3[source][i]/fields.ref4[source][i],1,.002);
  }
});
test('Matched widening uses the same port and contact geometry in both cases',()=>{
  const rows=csv('widening.csv');
  assert.equal(rows.length,10);
  for(const row of rows){
    assert.equal(Number(row[2]),30);
    assert.equal(Number(row[3]),1);
    const pair=rows.find(r=>r[1]===row[1]&&r[8]===row[8]&&r[0]==='10');
    for(const i of [15,16])near(100*(Number(row[i])/Number(pair[i])-1),Number(row[i+8]),.00001);
  }
});
