import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {initial,validate,encode,decode,transition,solve,profiles} from '../src/lib/equipment/06-08/synthetic.mjs';
test('Initial reachable series circuit conserves model pressure drop',()=>{const s=initial(),r=solve(s);assert.equal(r.rows.length,61);assert.equal(r.settled,true);assert.ok(Math.abs(r.final.p-.6)<1e-12);assert.ok(Math.abs(r.final.q-.2)<1e-12);for(const x of r.rows){assert.ok(Math.abs(x.p-x.q*(r.r1+r.r2))<1e-12);assert.equal(x.node,x.q*r.r2);assert.ok(x.q>=0&&x.p<=1)}assert.equal(r.measured,false);assert.equal(r.calibrated,false);assert.equal(r.realDevice,false)});
test('Limited target records saturation and residual without false settling',()=>{const r=solve(transition(initial(),'profile','limited'));assert.equal(r.final.p,1);assert.equal(r.final.q,.2);assert.equal(r.final.limited,true);assert.equal(r.settled,false);assert.ok(Math.abs(r.final.error-.7)<1e-12)});
test('Alternate series leaves total unchanged and changes junction',()=>{const a=solve(initial()),b=solve(transition(initial(),'profile','alternate'));assert.equal(a.final.q,b.final.q);assert.notEqual(a.final.node,b.final.node)});
test('Sensor absence removes feedback and cannot be overridden',()=>{const n=transition(initial(),'sensor',false);assert.equal(n.mode,'pressure');assert.equal(n.sensor,false);assert.throws(()=>transition(n,'mode','flow'));const r=solve(n);assert.equal(r.final.p,1);assert.equal(r.final.error,null);assert.equal(r.settled,null);assert.equal(r.target,null)});
test('Pressure zero gives a null flow trace, not a device command',()=>{const r=solve(transition(initial(),'zero'));assert.ok(r.rows.every(x=>x.p===0&&x.q===0&&x.node===0));assert.equal(r.mode,'pressure')});
test('Pressure independently prescribed and bounded',()=>{const s=transition(transition(initial(),'mode','pressure'),'pressure',.45);assert.equal(s.revision,2);assert.equal(s.pressure,.45);const r=solve(s);assert.ok(r.rows.every(x=>x.p===.45&&Math.abs(x.q-.15)<1e-12));assert.equal(transition(s,'reset').revision,3)});
test('Canonical input exact round-trip and extra/reordered keys refuse',()=>{const s=transition(initial(),'profile','limited');assert.deepEqual(decode(encode(s)),s);assert.throws(()=>decode(' '+encode(s)));assert.throws(()=>decode(JSON.stringify({...s,extra:0})));assert.throws(()=>decode(JSON.stringify({revision:s.revision,...s})));assert.throws(()=>decode(encode(s).replace('"revision":1','"revision":1,"revision":1')));assert.throws(()=>decode('\ufeff'+encode(s)))});
for(const bad of [-.1,1.1,NaN,Infinity,'0.1',null,undefined])test('Bad target '+String(bad)+' refuses without mutation',()=>{const s=initial();assert.throws(()=>transition(s,'target',bad));assert.deepEqual(s,initial())});
test('Unknown actions, inherited profiles, invalid mode and counterfeit sensors refuse',()=>{for(const [a,b] of [['profile','__proto__'],['profile','constructor'],['mode','real'],['sensor',1],['unknown',null]])assert.throws(()=>transition(initial(),a,b));assert.throws(()=>validate({...initial(),mode:'flow',sensor:false}));assert.throws(()=>validate({...initial(),revision:1.1}));assert.throws(()=>transition({...initial(),revision:Number.MAX_SAFE_INTEGER},'reset'))});
test('All bounded fixtures immutable and all sampled targets finite, predictable',()=>{assert.ok(Object.isFrozen(profiles));for(const [id,p] of Object.entries(profiles)){assert.ok(Object.isFrozen(p));for(let t=0;t<=100;t++){const s=transition(transition(initial(),'profile',id),'target',t/100),r=solve(s);const expected=Math.min(1/(p.r1+p.r2),t/100);assert.ok(Math.abs(r.final.q-expected)<1e-12);assert.equal(r.settled,Math.abs(t/100-expected)<=1e-6);assert.ok(r.rows.every(x=>Number.isFinite(x.p)&&Number.isFinite(x.q)&&Number.isFinite(x.node)))}}});

test('Profile IDs must be exact strings, not coerced keys',()=>{for(const bad of [['reachable'],['limited'],new String('reachable'),{toString:()=> 'reachable'}]){assert.throws(()=>validate({...initial(),profile:bad}));assert.throws(()=>transition(initial(),'profile',bad))}assert.equal(transition(initial(),'profile','limited').profile,'limited')});

test('Responsive source permits tracks and native controls to shrink, matching component-local control palette (declaration check, not browser evidence)',()=>{
 const read=relative=>readFileSync(new URL(relative,import.meta.url),'utf8');
 const legacy=read('../src/pages/simulations/equipment/06-08/simulator.astro'),hydraulic=read('../src/components/equipment/FlowEZSynthetic.astro');
 const declaration=(text,selector,body)=>assert.ok(text.includes(selector+'{'+body+'}'),selector+' responsive declaration');
 declaration(legacy,'.e-grid','grid-template-columns:minmax(0,1fr)');
 declaration(legacy,'.e-grid>*','min-width:0;max-width:100%');
 declaration(legacy,'.e-fields label','min-width:0;max-width:100%');
 declaration(legacy,'#fez-frame','width:100%;min-width:0;max-width:100%');
 declaration(legacy,'#fez figure','min-width:0;max-width:100%');
 assert.ok(legacy.includes('@media(max-width:480px){.e-fields{grid-template-columns:minmax(0,1fr)}}'));
 declaration(hydraulic,'.fez-hydraulic button','min-width:0;min-height:2.45rem;border:1px solid var(--border);border-radius:3px;background:var(--panel);color:var(--text);font:inherit;padding:.3rem .5rem;box-sizing:border-box');
 declaration(hydraulic,'.fez-hydraulic button:disabled','opacity:.52');
 declaration(hydraulic,'.fez-hydraulic label','font-size:1rem;color:var(--text)');
 declaration(hydraulic,'.fez-h-grid>div','min-width:0;max-width:100%');
 declaration(hydraulic,'#fez-h-controls,.fez-h-io','grid-template-columns:minmax(0,1fr);min-width:0;max-width:100%');
 declaration(hydraulic,'#fez-h-controls','margin-inline:0');
 declaration(hydraulic,'#fez-h-controls label,.fez-h-io label','min-width:0;max-width:100%');
 declaration(hydraulic,'#fez-h-controls legend','max-width:100%;overflow-wrap:anywhere');
 declaration(hydraulic,'#fez-h-file','width:100%;min-width:0;max-width:100%');
 for(const text of [legacy,hydraulic])assert.doesNotMatch(text,/overflow(?:-x)?\s*:\s*(?:hidden|clip)\b/);
});

test('Only the Flow EZ documentary Layout heading can wrap emergency word breaks at 480px and below (source declaration, not native proof)',()=>{
 const read=relative=>readFileSync(new URL(relative,import.meta.url),'utf8');
 const legacy=read('../src/pages/simulations/equipment/06-08/simulator.astro');
 const layout=read('../src/layouts/Layout.astro'), typography=read('../src/styles/title-typography.css');
 assert.ok(legacy.includes('<Layout pageTitle="Fluigent Flow EZ documentary view"'));
 assert.ok(legacy.includes('<article id="fez" class="equipment">'));
 assert.ok(layout.includes('"equipment-instrument" : undefined'));
 assert.ok(layout.includes('<h1 class="pageTitle">{pageTitle}</h1>'));
 assert.ok(typography.includes('body .hero .pageTitle { font-size: clamp(40px, 4.8vw, 76px); }'));
 const exact='@media(max-width:480px){\n :global(body.equipment-instrument:has(article#fez) .hero h1.pageTitle){overflow-wrap:anywhere;word-break:normal;white-space:normal;min-width:0}\n}';
 assert.ok(legacy.includes(exact));
 const globalRules=legacy.match(/:global\([^\n]*\)\s*\{/g);
 assert.deepEqual(globalRules,[':global(body.equipment-instrument:has(article#fez) .hero h1.pageTitle){']);
 assert.doesNotMatch(exact,/font(?:-size|-family)?\s*:|overflow(?:-x)?\s*:\s*(?:hidden|clip)\b|word-break\s*:\s*break-all/);
});

test('Narrow chart ticks remain larger and keep the same exact axes and values (declaration check, not native glyph evidence)',()=>{
 const source=readFileSync(new URL('../src/components/equipment/FlowEZSynthetic.astro',import.meta.url),'utf8');
 const chart=source.match(/<svg class="fez-h-chart" viewBox="0 0 350 215"[^>]*>([\s\S]*?)<\/svg>/)?.[1];
 assert.ok(chart);
 assert.ok(chart.includes('<path d="M25 22V182H325 M25 22H325 M25 102H325" fill="none" stroke="currentColor" stroke-opacity=".45"/>'));
 const group=chart.match(/<g font-size="11" fill="currentColor">([\s\S]*?)<\/g>/)?.[1];
 assert.ok(group);
 assert.deepEqual([...group.matchAll(/<text x="(\d+)" y="(\d+)">([^<]+)<\/text>/g)].map(x=>x.slice(1)),[['5','25','1'],['0','105','.5'],['5','185','0'],['25','199','0'],['170','199','30'],['310','199','60']]);
 assert.ok(source.includes('@media(max-width:480px){.fez-h-chart > g > text{font-size:17px}}'));
 assert.equal((source.match(/\.fez-h-chart > g > text\s*\{/g)||[]).length,1);
 assert.doesNotMatch(source,/overflow(?:-x)?\s*:\s*(?:hidden|clip)\b/);
});
