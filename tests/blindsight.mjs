import test from 'node:test';
import assert from 'node:assert/strict';
import { counts, encode, initial, settings, seriesURL, mapSites, renderSites, twoSources, twoSpots, siteCoordinates, nearestSite } from '../src/lib/blindsight.mjs';
import { registryEvidenceData } from '../src/lib/registry-evidence-data.mjs';

const n=100, white=new Float32Array(n*n).fill(1);
const build=(config={},image=white)=>mapSites(image,n,{...initial,...config});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);
test('S2 channel count stays distinct from implant contacts and contact pitch',()=>{
  const evidence=registryEvidenceData['43-neuralink-blindsight'].claims;
  assert.ok(evidence.some(c=>c.field==='Channels per S2 chip'&&c.value.includes('1,680')));
  for(const key of ['physicalSites','sitePitchUm'])assert.equal(evidence.find(c=>c.field===key).status,'not-reported');
});
test('all requested site counts are exact, bounded and repeatable',()=>{
  for(const sites of counts){
    const a=build({sites,loss:0});
    assert.equal(a.sites.length,sites);
    assert.equal(a.active,sites);
    assert.ok(a.sites.every(p=>p.u>=0&&p.u<1&&p.v>=0&&p.v<1&&p.sigma>0));
  }
  assert.deepEqual(build(),build());
  assert.notDeepEqual(build(),build({seed:8}));
});
test('loss, cutoff and independent hemifields',()=>{
  const left=build({side:'left'}),right=build({side:'right'});
  assert.equal(left.available+right.available,build().available);
  assert.ok(left.sites.every(p=>p.u<.5 || p.a===0));
  assert.equal(build({loss:100}).available,0);
  for(const m of [build({loss:100}),build({},new Float32Array(n*n).fill(.1))]){
    const r=renderSites(m,n);assert.equal(m.active,0);assert.equal(r.lit,0);assert.equal(r.mixed,0);
  }
});
test('encoding keeps edges local and the test pattern upright',()=>{
  const p=new Uint8ClampedArray(n*n*4);
  p.fill(255,0,n*n*2);
  const e=encode(p,n,'edges'), L=encode(p,n,'light');
  assert.equal(e[0],0);assert.equal(e[50*n],1);assert.equal(e[52*n],0);
  assert.equal(L[0],1);assert.equal(L[52*n],0);
  assert.deepEqual(encode(p,n,'binary'),L);
  assert.ok(build({},L).sites.every(p=>p.a===0||p.v<.5));
});
test('gaze shifts samples without shifting the mapped spot, error stays within its angular bound',()=>{
  const a=build({scatter:0}),b=build({offset:3,scatter:0});
  const k=nearestSite(a,.4,.6);
  assert.ok(k>=0);
  const x=siteCoordinates(a.sites[k],initial,n);
  const y=siteCoordinates(b.sites[k],{...initial,offset:3},n);
  near(x.horizontal,x.spotX);near(x.vertical,x.spotY);
  near(y.spotX,x.spotX);near(y.cameraX,x.cameraX+3);
  assert.ok(x.vertical<0 && x.horizontal<0);
  assert.equal(nearestSite(build({loss:100}),.5,.5),-1);
  for(const site of build().sites){
    const {horizontal,vertical,spotX,spotY}=siteCoordinates(site,initial,n);
    assert.ok(Math.abs(horizontal-spotX)<=initial.scatter && Math.abs(vertical-spotY)<=initial.scatter);
  }
});
test('overlap counts contributions before saturation, never background',()=>{
  const spot={x:50,y:50,a:1,sigma:4};
  const one=renderSites({sites:[spot]},n),both=renderSites({sites:[spot,spot]},n);
  assert.equal(one.mixed,0);assert.ok(one.lit>0);assert.equal(both.lit,both.mixed);
  assert.ok(both.lit>one.lit);assert.ok(both.image[4*5050]>one.image[4*5050]);
  assert.equal(both.image[0],one.image[0]);
  assert.ok(renderSites(build({sites:96,spread:.6}),n).lit>renderSites(build({sites:96,spread:.1}),n).lit);
});
test('two point sources and two delayed spots obey independent scales',()=>{
  near(twoSources(0,.4,.2),Math.SQRT2);near(twoSources(.8,.4,.2),twoSources(-.8,.4,.2));
  near(twoSpots(-1,2,.2,300,0,100),1);
  near(twoSpots(-1,2,.2,300,100,100),Math.exp(-1));
  near(twoSpots(1,2,.2,300,300,100),1);
  near(twoSpots(0,0,.2,0,0,100),2);
});
test('Vision Laboratory can restore all settings and rejects out-of-range or unsupported choices',()=>{
  const expected={...initial,spread:.31,sites:25000,encoder:'edges',density:75,side:'right',seed:1,offset:-5.25,threshold:0,loss:100};
  const url=new URL(seriesURL('/simulations/retinal-implant/',expected),'https://buildthesimulation.com');
  assert.deepEqual(settings(url.searchParams),expected);
  assert.deepEqual(settings(new URLSearchParams('bs_sites=550000&bs_spread=Infinity&bs_side=x&bs_encoder=y&bs_seed=-3')),initial);
});
