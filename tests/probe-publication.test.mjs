import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {getStaticPaths,GET} from '../src/pages/simulations/foundry/runtime/[revision]/[name].js.js';
import {loadProbeKit} from '../src/lib/crystal-palace/foundry/probe-loader.js';
import {probeRuntime,revision} from '../src/lib/crystal-palace/foundry/probe-publication.mjs';

test('Published probe graph can run in isolation with no previous public modules',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'probe-runtime-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  await writeFile(join(dir,'package.json'),'{"type":"module"}');
  const entries=getStaticPaths();
  assert.equal(new Set(entries.map(x=>x.params.revision)).size,1);
  assert.ok(probeRuntime.endsWith('/'+revision+'/'));
  assert.ok(entries.some(x=>x.params.name==='physics-worker'));
  for(const path of entries){
    const r=GET(path);
    assert.equal(r.status,200);
    const source=await r.text();
    assert.doesNotMatch(source,/['"]\/simulations\/foundry\/.*\.js['"]/);
    await writeFile(join(dir,path.params.name+'.js'),source);
  }
  assert.equal(GET({params:{name:'probe-bench',revision:'stale'}}).status,404);
  const root=pathToFileURL(dir).href+'/';
  const kit=await loadProbeKit({closest:()=>({dataset:{probeRuntime:root}})});
  assert.equal(kit.lines.length,29);
  const line=kit.resolve('03');
  const d=(await import(root+'probe-automatic.js')).automatic(line),tray=d.model.createBench();
  d.control(tray,'autoOnce');
  for(let i=0;i<100;i++)d.model.tick(tray,.1);
  assert.equal(tray.history.length,1);
  assert.equal(tray.history[0].recordedBy,'automatic');
  assert.equal(kit.passport(line,tray).physics.revision,2);
});
