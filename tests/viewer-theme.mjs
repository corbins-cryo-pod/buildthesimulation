import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {adaptStaticDocument, adaptStaticScript, adaptThreeSource} from '../scripts/viewer-publication.mjs';

test('native Three, minified packaged Three, and headless HTML enter the same runtime',()=>{
  assert.match(adaptThreeSource('const r = new T.WebGLRenderer({alpha:true});'),/constructorFor\(T\.WebGLRenderer\)/);
  const input='const q=class{constructor(){this.isWebGLRenderer=!0;this.render=()=>{};}};new q();';
  const out=adaptStaticScript(input,'fixture.js');
  assert.equal(out.bundled,1);
  assert.match(out.code,/this\.render=.*?;globalThis\.BTSViewer\?\.attach\(this\);}/);
  const page=adaptStaticDocument('<!doctype html><html lang="en"><script type="module">'+input+'</script><main></main>','fixture.html');
  assert.equal(page.bundled,1);
  assert.ok(page.code.indexOf('/scripts/theme.js')<page.code.indexOf('/scripts/viewer-theme.js'));
  assert.ok(page.code.indexOf('/scripts/viewer-theme.js')<page.code.indexOf('const q=class'));
});

test('theme redraws an idle visible canvas without mutating its authored scene, texture, fog or export',()=>{
  const attrs=new Map(), callbacks=[], window=new EventTarget();
  const html={dataset:{theme:'light'}};
  const canvas={isConnected:true,dataset:{},setAttribute:attrs.set.bind(attrs),hasAttribute:attrs.has.bind(attrs)};
  const js=readFileSync(new URL('../public/scripts/viewer-theme.js',import.meta.url),'utf8');
  const ctx={document:{documentElement:html},window,Event,MutationObserver:class{observe(){}},
    getComputedStyle:()=>({getPropertyValue:()=> html.dataset.theme==='dark' ? '#302f2d' : '#e8dfce'}),
    requestAnimationFrame:f=>callbacks.push(f),cancelAnimationFrame(){}};
  runInNewContext(js,ctx);
  class Color { constructor(v){this.isColor=true;this.v=v} clone(){return new Color(this.v)} setStyle(v){this.v=v;return this} equals(other){return this.v===other.v} copy(other){this.v=other.v;return this} }
  let clear=new Color('original'), alpha=0.6, target=false;
  const renderLog=[];
  const renderer={domElement:canvas,xr:{},getRenderTarget:()=>target,getClearAlpha:()=>alpha,getClearColor:out=>out.copy(clear),
    setClearColor:(v,a)=>{clear=typeof v==='string'?new Color(v):v.clone();alpha=a},getScissorTest:()=>false,dispose(){},
    render(scene){renderLog.push({background:scene.background,fog:scene.fog?.color,clear:clear.v,alpha})}};
  assert.equal(ctx.BTSViewer.attach(renderer),renderer);
  const authored=new Color('green'), scene={background:authored,fog:{color:new Color('green')}};
  renderer.render(scene,{});
  assert.equal(renderLog[0].background.v,'#e8dfce');
  assert.equal(renderLog[0].fog.v,'#e8dfce');
  assert.equal(scene.background,authored);
  assert.equal(scene.fog.color.v,'green');
  html.dataset.theme='dark';
  window.dispatchEvent(new Event('bts:themechange'));
  assert.equal(callbacks.length,1);
  callbacks.shift()();
  assert.equal(renderLog[1].background.v,'#302f2d');
  const texture={isTexture:true};
  renderer.render({background:texture},{});
  assert.equal(renderLog[2].background,texture);
  renderer.render({background:null},{});
  assert.equal(renderLog[3].clear,'#302f2d');
  assert.equal(renderLog[3].alpha,0.6);
  assert.equal(clear.v,'original');
  target=true;
  renderer.render(scene,{});
  assert.equal(renderLog[4].background,authored);
  renderer.dispose();
});

test('module source does not hard-code the registry plate or model finder to one scheme',()=>{
 const plate=readFileSync(new URL('../src/components/RegistryInstrumentPlate.astro',import.meta.url),'utf8');
 const models=readFileSync(new URL('../src/pages/devices/models.astro',import.meta.url),'utf8');
 assert.match(plate,/--plate-ink:var\(--viewer-ink\)/);
 assert.match(models,/\.model-preview\{[^}]*var\(--viewer-bg\)/);
 assert.doesNotMatch(models,/device-registry-surface/);
});
