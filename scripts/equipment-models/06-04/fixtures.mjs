import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import * as S from '../../../public/equipment-prototypes/06-04/current/session.mjs';
import * as O from '../../../public/equipment/06-04/solver.mjs';
const c=S.createCodec(O),sha=b=>createHash('sha256').update(b).digest('hex'),e=(type,payload=null)=>({type,payload}),walk=(...events)=>events.reduce((r,x)=>c.appendRaw(r,x),null);
const typed={
 a:[e('clearance-select','tangent')],b:[e('clearance-select','offset')],
 visual:[e('clearance-select','tangent'),e('clearance-inspect'),e('slice-elevation','raised'),e('slice-support','overlap'),e('slice-index',10),e('slice-inspect')],
 normal:[e('clearance-cycle'),e('clearance-inspect'),e('clearance-select','offset'),e('clearance-inspect'),e('slice-orientation','edge-x'),e('slice-spacing',200),e('slice-placement','right-outside'),e('slice-elevation','raised'),e('slice-support','gap'),e('slice-index',54),e('slice-inspect')]
};
const raw={null:null,blank:c.blankRaw(),...Object.fromEntries(Object.entries(typed).map(([k,v])=>[k,walk(...v)]))},rec=v=>({raw:v,state:c.inspection(v),record:c.parseRaw(v).record,rawUTF16:v===null?null:Array.from({length:v.length},(_,i)=>v.charCodeAt(i)),sha256:v===null?null:sha(v)});
const mode=process.argv[2];
if(mode==='--replay'){
 const p=JSON.parse(read(process.argv[3]));const out=p.map(x=>({name:x.name,page:x.page,loader:x.loader,...rec(x.raw)}));console.log(JSON.stringify(out));
}else if(['--dist','--expected'].includes(mode)){
 const {default:postcss}=await import('postcss'),{adaptStaticDocument,adaptStaticScript}=await import('../../viewer-publication.mjs');
 const expectedOnly=mode==='--expected',dir=process.argv[3],root='equipment-prototypes/06-04/current/';
 const names=['index.html','app.mjs','session.mjs','rig.mjs','pointer.mjs','original-model.mjs','slicing.mjs','station.css','model-manifest.json'].map(x=>root+x).concat(['equipment/06-04/form4-static.glb','equipment/06-04/solver.mjs','equipment/06-04/front.webp','equipment/06-04/detail.webp','simulations/crystal-palace/working-models/06-04.glb.gz','vendor/three/three.module.js','vendor/three/three.core.js','vendor/three/OrbitControls.js','scripts/theme.js','scripts/viewer-theme.js','styles/theme.css','styles/viewer-theme.css','styles/technical-publication.css','fonts/tex-gyre-schola/texgyreschola-regular.otf','fonts/tex-gyre-schola/texgyreschola-bold.otf','fonts/urw-base35/C059-Roman.otf','fonts/urw-base35/URWGothic-Demi.otf','fonts/bodoni/BodoniMT-Compressed.ttf','favicon.ico','favicon-16.png','favicon-32.png']);
 const out={};for(const path of names){const a=read('public/'+path);let exp=a;if(path===root+'index.html')exp=Buffer.from(adaptStaticDocument(a.toString(),path).code);if(path==='vendor/three/three.module.js')exp=Buffer.from(adaptStaticScript(a.toString(),path).code);
  if(path==='styles/technical-publication.css'){const ns=postcss.parse(read('public/styles/theme.css').toString()),aliases=ns.nodes.filter(n=>n.type==='rule'&&[':root','html[data-theme="dark"]'].includes(n.selector)).map(n=>{const rule=n.clone();rule.nodes=rule.nodes.filter(d=>d.type==='decl'&&d.prop.startsWith('--'));rule.walkDecls(d=>{d.prop='--bts-site-'+d.prop.slice(2);d.value=d.value.replaceAll('var(--','var(--bts-site-');});return rule.toString()}).join('\n');exp=Buffer.from(aliases+'\n'+a.toString());if(exp.length!==7033||sha(exp)!=='11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb')throw Error('exact canonical theme publisher drift');if(!expectedOnly&&JSON.parse(read(dir+'/technical-publication.json'))['/styles/technical-publication.css']!==sha(exp))throw Error('exact published ledger CSS receipt');}
  const b=expectedOnly?exp:read(dir+'/'+path);if(!b.equals(exp))throw Error('Published exact source drift '+path);out['/'+path]={bytes:b.length,sha256:sha(b),sourceBytes:a.length,sourceSha256:sha(a)};
 }
 if(!expectedOnly){const coverage=JSON.parse(read(dir+'/viewer-theme-coverage.json'));for(const path of [root+'index.html','vendor/three/three.module.js'])if(!coverage.changed.some(x=>x.file===path))throw Error('exact viewer publication coverage '+path);const legacy='/simulations/equipment/06-04/simulator/index.html',b=read(dir+legacy);if(!b.toString().includes('/equipment-prototypes/06-04/current/'))throw Error('legacy route missing current source link');out[legacy]={bytes:b.length,sha256:sha(b)}}
 console.log(JSON.stringify(out));
}else if(mode==='--selftest'){
 const rows={};for(const [k,v]of Object.entries(raw))rows[k]=rec(v);
 if(rows.normal.state.slice.geometry.sliceCount!==55||rows.normal.state.slice.current.index!==54||rows.normal.state.slice.envelope.minimumUm!==-1000||rows.visual.state.slice.current.posts.length!==4||rows.visual.state.slice.current.part===null)throw Error('canonical seed semantics');
 let rejected=0;for(const f of [()=>c.appendRaw(raw.a,e('slice-spacing',26)),()=>c.parseRaw(' '+raw.a),()=>c.parseRaw(raw.a.replace('tangent','offset')),()=>c.portable(new Uint8Array([0xff])),()=>c.appendRaw(raw.a,e('print'))]){try{f()}catch{rejected++;continue}throw Error('invalid canonical fixture accepted')}
 console.log(JSON.stringify({scope:'modeled exact source fixtures',canonical:Object.keys(rows).length,negative:rejected}));
}else console.log(JSON.stringify(Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,rec(v)]))));
