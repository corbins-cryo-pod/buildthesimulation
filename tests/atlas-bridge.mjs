// In the site checkout, exercise the public laboratory adapter as well.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
const base='../src/lib/crystal-palace/imaging/';
test('Palace specimen, column and raster keep existing fixtures and use the shared atlas renderer',
 {skip:!existsSync(new URL(base+'specimen.js',import.meta.url))},async()=>{
  const {specimen,loadSpecimen,column,heightAt}=await import(base+'specimen.js');
  const {raster}=await import(base+'specimen-image.js');
  const {rasterAtlas}=await import(base+'atlas/loader.mjs');
  const one=specimen({},'BTSD-0004'),two=specimen({},'TEST-01');
  assert.equal(one,loadSpecimen('BTSD-0004'));
  assert.equal(specimen({},'img-ref').kind,'grid');assert.equal(specimen({},'unknown'),null);
  assert.equal(heightAt(two,14,0),-5);assert.deepEqual(column(two,-20,0),[]);
  assert.equal(column(one,0,300)[0][0],-24);
  for(const s of [one,two])for(const mode of ['bright','sem']){
    const v={mode,field:'contact',fov:24};
    assert.deepEqual(raster(s,132,98,v),rasterAtlas(s,132,98,v));
  }
});
