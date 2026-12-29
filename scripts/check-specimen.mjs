// node scripts/check-specimen.mjs Models/BTSD-0004.json
// With no argument the example registers a third specimen using only public APIs.
import {readFileSync} from 'node:fs';
import {coupon} from '../src/lib/crystal-palace/imaging/atlas/specimens/coupon.mjs';
import {registerSpecimen,loadSpecimen,rasterAtlas,modelGLB,labInputs} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
const specimen=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):coupon();
if(!process.argv[2]){
  specimen.id='LOCAL-02';
  specimen.title='Calibration coupon B';
  specimen.parts.find(p=>p.id==='bore').shape.radius=6;
  specimen.fields.find(f=>f.id==='hole').caption='12 µm';
}
registerSpecimen(specimen);
const data=loadSpecimen(specimen.id);
for(const mode of ['bright','sem','3d']){
  const pixels=rasterAtlas(data,288,192,{mode});
  if(pixels.length!==288*192*4||!pixels.some((v,i)=>i%4===0&&v>0))throw Error('Empty image');
}
const lab=labInputs(data);
console.log(data.id,data.revision,lab.sites.length,'sites',lab.terminals.length,'terminals',modelGLB(data).size,'GLB bytes');
