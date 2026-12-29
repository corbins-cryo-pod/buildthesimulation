// Run after node scripts/build-microscopy.mjs. No external network reads.
import {loadSpecimen,labInputs,modelGLB,preset,rasterAtlas,scaleBar,version} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
import {solve,bend} from '../src/lib/crystal-palace/imaging/atlas/specimens/time4h-physics.mjs';
import {stack} from '../src/lib/crystal-palace/imaging/atlas/specimens/time4h-data.mjs';
import {cableAxis} from '../src/lib/crystal-palace/imaging/atlas/specimens/time4h-solids.mjs';
import {existsSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs';
const dir=process.argv[2]||'dist/time4h',s=loadSpecimen('BTSD-0006'),p=s.parameters;
for(const name of ['models','views','checks'])mkdirSync(dir+'/'+name,{recursive:true});
const out=(name,v)=>writeFileSync(dir+'/'+name,v),json=(n,o)=>out(n+'.json',JSON.stringify(o,null,2));
out('TIME-4H.html',readFileSync('dist/Atlas-Microscope.html','utf8').replace('<html lang="en">','<html lang="en" data-specimen="BTSD-0006">'));
for(const detail of [false,true])out('models/TIME-4H-'+(detail?'L4':'full')+'.glb',new Uint8Array(await modelGLB(s,detail,3).arrayBuffer()));
out('models/BTSD-0006.json',JSON.stringify(s));
json('models/lab-inputs',labInputs(s));
json('models/parameters',{runtime:version,revision:s.revision,coordinateUnit:'µm',parameters:p,sectionUm:stack(p),materials:s.materials,evidence:s.provenance});
json('models/terminals',s.terminals);
out('models/openings.csv',['site,terminal,logicalChannel,hardwarePin,role,x_um,y_um,z_um,nx,ny,nz,face,instance,diameter_um,projected_um2,geometric_wet_um2,effective_um2',
 ...s.sites.map(o=>[o.id,o.terminal,s.terminals.find(t=>t.id===o.terminal).channel,null,o.role,...o.center,...o.normal,o.face,o.instance,o.diameterUm,o.areaUm2,o.wetAreaUm2,null].join(','))].join('\n')+'\n');
const normal=solve(s,3),study=[0,1,2,4,6,8,10,14].map(terms=>({terms,ohm:solve(s,3,{terms}).mediumOhm}));
json('checks/calculations',{normal,convergence:study,fold:[75,100,150,200,300].map(r=>bend(r,p)),leadCentrelineUm:cableAxis(p).length,
  matrix:s.sites.slice(0,14).map((_,i)=>{const {returns,...row}=solve(s,i);return row})});
console.log('Model exports',s.sites.length,'openings',normal.mediumOhm,study);
if(process.argv.includes('--png')){
  const sharp=(await import('sharp')).default;
  const cases=[
    ['01-Light','bright','edge'],['02-SEM','sem','edge'],['03-Oxide','sem','pore'],
    ['04-Registration','3d','offset'],['05-Ground','sem','ground'],['06-Fold','3d','fold'],
    ['07-Neutral','3d','contact',-1,46],['08-Underside','3d','contact',10,149],
    ['09-Ground-SEM','sem','ground',-1,0,5280],['10-Plan','bright','film'],['11-Assembly','3d','full'],
    ['12-Opening-SEM','sem','contact',-1,0,100]
  ];
  sharp.cache(false);sharp.concurrency(1);const log={};
  for(const [name,mode,f,idx=-1,tilt,span] of cases){
    const site=idx<0?s.fields.find(x=>x.id===f).target??3:idx;
    const w=1600,h=f==='offset'?640:f==='full'?760:name==='09-Ground-SEM'?330:960;
    const v=preset(s,f,mode,site,w/h);
    if(tilt!=null)v.tilt=tilt;
    if(span)v.span=span;
    if(name==='09-Ground-SEM'){v.cy=p.groundY;v.cx=6431.25;}
    if(name==='12-Opening-SEM'){v.roll=0;v.span=164}
    log[name]={...v,mode,site:s.sites[site].id,w,h};
    if(process.argv.includes('--resume')&&existsSync(dir+'/views/'+name+'.png'))continue;
    const pix=rasterAtlas(s,w,h,{...v,site,mode}),bar=scaleBar(v.span,w);
    const label=mode==='bright'?'REFLECTED LIGHT':mode==='sem'?'SEM':'ORDINARY 3D';
    const msg=({edge:'L4  /  Opening edge',pore:'L4  /  Porous finish, illustrative',contact:s.sites[site].id+'  /  SIROF',offset:'L + R  /  Parallel inspection, display separation',ground:'GL  /  Connected return',film:'Thin film  /  Estimated pose',fold:'Distal loop  /  Assumed bend',full:'Assembly  /  Illustrative cable pose'})[f];
    const caption=Buffer.from(`<svg width="${w}" height="98"><rect width="100%" height="100%" fill="#22231f"/><g fill="#f8f4e9" font-family="DejaVu Sans Mono" font-size="23"><text x="38" y="41">TIME-4H   /   ${label}    ·    SIMULATED</text><text x="38" y="75" fill="#c5c2b9" font-size="20">${msg}    ·    ${v.tilt}°</text><text x="${w-38}" y="41" text-anchor="end">${bar.label}</text></g><rect x="${w-38-bar.px}" y="66" width="${bar.px}" height="4" fill="white"/></svg>`);
    await sharp(pix,{raw:{width:w,height:h,channels:4}}).extend({bottom:98,background:'#22231f'}).composite([{input:caption,top:h,left:0}]).png().toFile(dir+'/views/'+name+'.png');
    console.log("rendered",name);global.gc?.();
  }
  json('checks/frames',log);
}
