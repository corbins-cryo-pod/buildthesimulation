import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from 'three';
import {deskFootprint,deskView,makeWorkstation,pickWorkstation} from '../src/lib/crystal-palace/workstation-fixture.js';
import {destination,publicReaderAddress} from '../src/lib/crystal-palace/workstation-web.js';
import {createWorkstationDisplay} from '../src/lib/crystal-palace/workstation-display.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import {onRequestGet} from '../functions/api/palace/web-search.js';

test('the anchored monitor is reachable by eye and controller in the open atrium',()=>{
  const load=name=>JSON.parse(readFileSync(new URL('../public/models/crystal-palace-vr/'+name+'.json',import.meta.url)));
  const floor=load('equipment-footprints'),layout=load('navigation');
  const nav=navigationFromData(layout,{...floor,benches:[...floor.benches,deskFootprint]});
  assert.equal(nav.floorAt(deskFootprint[0],deskFootprint[1],0),null);
  assert.equal(nav.floorAt(deskView.x,deskView.z,0),0);
  for(const p of layout.landmarks)assert.equal(nav.floorAt(p.x,p.z,p.y),navigationFromData(layout,floor).floorAt(p.x,p.z,p.y),p.id);
  const station=makeWorkstation({width:1000,height:600});
  const center=station.screen.getWorldPosition(new Vector3());
  for(const y of [1.62,1.15]){
    const from=new Vector3(deskView.x,y,deskView.z);
    const ray=new Raycaster(from,center.clone().sub(from).normalize());
    const hit=pickWorkstation(station,ray,nav.blocksWallControl);
    assert.ok(Math.abs(hit.x-500)<.001 && Math.abs(hit.y-300)<.001);
    assert.equal(pickWorkstation(station,ray,()=>true),null);
    from.addScaledVector(ray.ray.direction,-5);
    assert.equal(pickWorkstation(station,new Raycaster(from,ray.ray.direction)),null);
  }
});
test('addresses, encoded searches and private text-service boundaries',()=>{
  assert.equal(destination(' example.org/a ').url,'https://example.org/a');
  assert.equal(destination('en.wikipedia.org/wiki/Optic_nerve').title,'Optic nerve');
  assert.deepEqual(destination('spinal cord?','web'),{kind:'search',query:'spinal cord?',source:'web'});
  for(const url of ['javascript:void(0)','file:///tmp/a','https://user:pass@example.org','data:text/plain,test',''])
    assert.throws(()=>destination(url));
  assert.equal(publicReaderAddress('https://example.org/article'),true);
  for(const url of ['https://a.local/a','https://127.0.0.1/','https://[::1]/','https://site.org/?key=x','https://site.org/#x','https://a:b@site.org/'])
    assert.equal(publicReaderAddress(url),false);
});
test('the in-world keyboard and article paging use the same screen hit coordinates as the controller ray',t=>{
  const ctx={fillRect(){},fillText(){},strokeRect(){},measureText:s=>({width:s.length*13})};
  const previous=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  const display=createWorkstationDisplay();
  const hits=[];
  const actions={mode:m=>hits.push(m),key:k=>hits.push(k),submit:()=>hits.push('submit'),
    reader:()=>hits.push('reader'),full:()=>hits.push('full'),scroll:(d,n)=>hits.push([d,n])};
  display.render({active:true,edit:true,draft:'',mode:'web'},actions);
  for(const [x,y] of [[130,160],[72,245],[570,552]])display.select({x,y});
  assert.deepEqual(hits,['web','q','submit']);
  display.render({active:true,page:{kind:'site',title:'Example',reader:true,url:'https://example.org',body:'Choose a reading mode.'},offset:0},actions);
  display.select({x:124,y:551});display.select({x:450,y:551});
  assert.deepEqual(hits.slice(-2),['reader','full']);
  display.render({active:true,page:{kind:'article',title:'Reading',url:'https://example.org',body:'A printed line.\n'.repeat(16)},offset:0},actions);
  display.select({x:253,y:551});assert.deepEqual(hits.at(-1),[1,6]);
});
test('general search calls only the fixed web index and drops non-web links',async t=>{
  const fetchMock=t.mock.method(globalThis,'fetch',async (href,options)=>{
    const url=new URL(href);
    assert.equal(options.redirect,'manual');
    assert.equal(url.origin,'https://wiby.me');assert.equal(url.searchParams.get('q'),'one & two');
    return Response.json([{Title:'A result',URL:'https://example.org',Description:'Text'},{URL:'javascript:alert(1)'}]);
  });
  const req=q=>new Request('https://buildthesimulation.com/api/palace/web-search?q='+encodeURIComponent(q));
  assert.equal((await onRequestGet({request:req(' ')})).status,400);
  const res=await onRequestGet({request:req('one & two')});assert.equal(res.status,200);
  assert.equal((await res.json()).items.length,1);assert.equal(fetchMock.mock.calls.length,1);
});

test('research search requests abstracts only from Europe PMC and returns a compact result',async t=>{
  t.mock.method(globalThis,'fetch',async href=>{
    const url=new URL(href);
    assert.equal(url.origin,'https://www.ebi.ac.uk');
    assert.equal(url.searchParams.get('query'),'peripheral nerves');
    return Response.json({resultList:{result:[{id:'1',source:'MED',title:'Nerves',abstractText:'An abstract',ignored:'metadata'}]}});
  });
  const request=new Request('https://buildthesimulation.com/api/palace/web-search?q=peripheral+nerves&source=papers');
  const res=await onRequestGet({request});
  assert.equal(res.status,200);
  const {items}=await res.json();
  assert.equal(items[0].abstractText,'An abstract');
  assert.equal(items[0].ignored,undefined);
});
