import {mkdirSync,writeFileSync} from 'node:fs';
import {catalog,loadSpecimen,modelGLB,labInputs} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
mkdirSync('Models',{recursive:true});
for(const r of catalog){
 const s=loadSpecimen(r.id);
 for(const detail of [false,true]){
   const blob=modelGLB(s,detail);
   writeFileSync('Models/'+s.id+(detail?'-detail':'-full')+'.glb',new Uint8Array(await blob.arrayBuffer()));
 }
 writeFileSync('Models/'+s.id+'.json',JSON.stringify(s));
 writeFileSync('Models/'+s.id+'-lab.json',JSON.stringify(labInputs(s)));
}
