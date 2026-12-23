import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function csv(path){
  const [fields,...rows] = readFileSync(new URL('../'+path,import.meta.url),'utf8').trim().split(/\r?\n/).map(s=>s.split(','))
  return rows.map(row=>Object.fromEntries(fields.map((k,i)=>[k,isNaN(+row[i])?row[i]:+row[i]])))
}
const trials = csv('src/lib/innervation/compact-trials.csv')
const sweep = csv('public/innervation/paired-sensitivity.csv')
const audit = csv('public/innervation/loss-audit.csv')
const match = (r,q) => r.seed===q.seed && r.side===q.side && r.layout===q.layout && r.key===q.key && r.pad===q.pad && r.alignment===q.alignment && q.flow===1 && q.depth_um!==400
const results = ['seeded','alive21','alive','exit','entry','near','nearLocal','linked','unique','multiple','uniqueCopy','local','isolated','copied','contained']

test('Report replays the published trials and partitions day-90 passes',()=>{
  assert.equal(sweep.length,300)
  const references = sweep.filter(r=>r.p===.25)
  assert.equal(references.length,50)
  for(const ref of references){
    const original = trials.filter(q=>match(ref,q))
    assert.equal(original.length,1)
    for(const key of results) assert.equal(ref[key],original[0][key],key)
    const rows = sweep.filter(q=>match(q,{...ref,flow:1})).sort((a,b)=>a.p-b.p)
    assert.deepEqual(rows.map(r=>r.p),[0,.05,.1,.25,.5,1])
    let links=0
    for(const r of rows){
      for(const k of ['alive','entry','near','local']) assert.equal(r[k],ref[k])
      assert.ok(links<=r.linked && r.linked>=r.unique && r.unique>=r.isolated)
      links=r.linked
      assert.equal(r.late_link+r.prior_competition+r.prior_drive_only+r.sustained76_90,r.isolated)
      assert.ok(r.sustained76_90<=r.isolated76 && r.same_min_pulse76_90<=r.sustained76_90)
    }
  }
})
test('Audit uses compact defaults and counts distinct inbound parents',()=>{
  assert.equal(audit.length,40)
  for(const r of audit){
    if(r.damage===1 && r.early===1){
      const base=sweep.find(x=>x.p===.25 && x.seed===r.seed && x.key===r.key && x.layout==='compact' && !x.alignment)
      for(const key of results) assert.equal(r[key],base[key],key)
    }
    if(r.key==='shelf'){
      assert.ok(r.inlet_profiles>=r.admitted_parents && r.admitted_parents>=r.eligible_motor)
      assert.ok(r.eligible_motor<=1329 && r.eligible_motor>=r.parents_with_fit)
      assert.ok(r.parents_with_fit>=r.unique && r.sites_with_fit>=r.entry)
    }
  }
})
