import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene, Raycaster, Vector3 } from 'three';
import { createPalaceInroomReference, referenceContent } from '../src/lib/crystal-palace/palace-inroom-reference.js';
import { PALACE_EQUIPMENT_SCHEMA } from '../src/lib/crystal-palace/palace-equipment-contract.js';

const specimen={schema:PALACE_EQUIPMENT_SCHEMA,id:'02-03',kind:'virtual',scope:'Fixture scope',
  project:[],photos:[{title:'External photo',url:'https://example.org/photo'}],
  handbooks:[{title:'Manual index',url:'https://example.org/manual'}],
  media:[{kind:'photo',title:'Credited photo',assetUrl:'/equipment-reference/crystal-palace/02-03-test.webp'},
    {kind:'pdf',title:'Wrong station',assetUrl:'/equipment-reference/crystal-palace/99-99-test.pdf'}]};

test('in-world reference rejects other-station media, keeps citations distinct',()=>{
  const rows=referenceContent(specimen,'02-03','photos');
  assert.deepEqual(rows.map(x=>x.kind),['photo','citation']);
  assert.deepEqual(referenceContent(specimen,'02-03','documents').map(x=>x.kind),['citation']);
  assert.deepEqual(referenceContent(specimen,'01-01','overview'),[]);
});

test('live-mesh inspection opens an in-scene object; physical rays operate it and close in place',async()=>{
  const labels=[];
  const context={fillRect(){},strokeRect(){},fillText(s){labels.push(s);},measureText(s){return {width:s.length*17};},drawImage(){}};
  const doc={createElement:()=>({getContext:()=>context})};
  const scene=new Scene(), camera=new PerspectiveCamera(66,.55);camera.position.set(6,1.65,8);
  const report=[];
  const oldFetch=globalThis.fetch, requests=[];
  globalThis.fetch=async url=>{requests.push(url);return {ok:true,json:async()=>specimen};};
  try{
    const panel=createPalaceInroomReference({scene,doc,announce:x=>report.push(x)});
    assert.equal(panel.open({stationId:'coffee-cup',label:'Loose cup'},camera),false);
    assert.equal(panel.open({stationId:'02-03',label:'Heidelberg MLA 150'},camera),true);
    await new Promise(r=>setImmediate(r));
    assert.equal(panel.isOpen,true);assert.equal(scene.children.length,1);
    assert.equal(scene.children[0].position.distanceTo(camera.position),1.75);
    assert.equal(scene.children[0].material.depthWrite,false);
    assert.equal(requests.length,1);assert.match(requests[0],/02-03\.json$/);
    assert.ok(labels.includes('Heidelberg MLA 150'));
    function click(x,y) {
      const panelMesh=scene.children[0];
      const target=panelMesh.localToWorld(new Vector3((x/1800-.5)*2.05,(.5-y/1240)*2.05*1240/1800,0));
      return panel.select(new Raycaster(camera.position.clone(),target.sub(camera.position).normalize(),.01,4));
    }
    assert.equal(click(600,201),true);
    assert.ok(labels.includes('Credited photo'));
    assert.equal(click(905,200),true);
    assert.ok(labels.includes('Manual index'));
    assert.equal(click(1610,105),true);
    assert.equal(panel.isOpen,false);
    panel.dispose();assert.equal(scene.children.length,0);
  }finally{globalThis.fetch=oldFetch;}
});
