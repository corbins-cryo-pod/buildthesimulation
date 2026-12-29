import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {catalog,loadSpecimen,releaseSpecimen,version} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
const directory='src/lib/crystal-palace/imaging/atlas/';
const root=()=>resolve(process.cwd(),directory);
// Tiny offline packer. Supports local named imports, named exports and one
// export list. Each module is evaluated only once, including inside workers.
export function buildMicroscope(base=root()){
  const modules=new Map(),chunks=[];
  function bundle(path){
    path=resolve(path);
    const prima=resolve(base,'../../../prima');
    if(relative(base,path).startsWith('..')&&![resolve(prima,'physics.mjs'),resolve(prima,'geometry.mjs')].includes(path))throw Error('Import outside the instrument: '+path);
    if(modules.has(path))return modules.get(path);
    const name='module'+modules.size;
    modules.set(path,name);
    const exports=new Set();
    let code=readFileSync(path,'utf8')
      .replace(/^import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?/gm,
        (_,keys,file)=>'const {'+keys+'}='+bundle(resolve(dirname(path),file))+';')
      .replace(/^export\s+(function|const|class)\s+(\w+)/gm,(_,type,key)=>{
        exports.add(key);return type+' '+key;
      })
      .replace(/^export\s*\{([^}]+)\};?/gm,(_,keys)=>{
        keys.split(',').forEach(k=>exports.add(k.trim()));return '';
      });
    if(/^(import|export)\s/m.test(code))throw Error('Use named local imports in '+path);
    chunks.push('const '+name+'=(()=>{\n'+code+'\nreturn {'+[...exports].join(',')+'};})();');
    return name;
  }
  const entry=bundle(resolve(base,'loader.mjs'));
  const runtime='"use strict";\n'+chunks.join('\n')+'\nconst Atlas='+entry+';';
  const controls=readFileSync(resolve(base,'controls.js'),'utf8');
  const shell=readFileSync(resolve(base,'shell.html'),'utf8');
  const hash=createHash('sha256').update(runtime).update(controls).update(shell).digest('hex');
  const pin='<meta name="atlas-microscope" content="'+version+' sha256:'+hash+'">';
  const html=shell.replace('<head>','<head>\n'+pin)
    .replace('@@runtime@@',()=>runtime.replaceAll('</script','<\\/script'))
    .replace('@@controls@@',()=>controls);
  return {html,hash,files:[...modules.keys()].map(p=>relative(base,p))};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {html,hash}=buildMicroscope();
  const ids=catalog.map(e=>{const id=loadSpecimen(e.id).id;releaseSpecimen(id);return id});
  if(new Set(ids).size!==ids.length)throw Error('Duplicate catalog IDs');
  mkdirSync('dist',{recursive:true});
  writeFileSync('dist/Atlas-Microscope.html',html);
  console.log(version,hash,ids);
}
