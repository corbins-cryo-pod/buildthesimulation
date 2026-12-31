import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import * as S from '../../../public/equipment-prototypes/07-11/current/session.mjs';
import {renderPlates} from '../../../public/equipment-prototypes/07-11/current/charts.mjs';
import {plate,ROWS,COLS,MAPS,CAPS,IDS} from '../../../public/equipment-prototypes/07-11/current/plate.mjs';
import * as O from '../../../public/equipment/07-11/chart.mjs';
import {ASSETS,SOLVER} from '../../../public/equipment-prototypes/07-11/current/original-model.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),digest=p=>sha(read('public'+p)),id={model:ASSETS.direct.sha256,history:ASSETS.history.sha256,solver:SOLVER.sha256,example:digest('/equipment/07-11/example-chart.json'),interaction:digest('/equipment/07-11/xr.json')},c=S.createCodec(O,id),e=(action,value=null)=>({action,value}),walk=(...ev)=>ev.reduce((r,x)=>c.appendRaw(r,x),null);
const typed={a:[e('read','A'),e('map','Q')],b:[e('read','U'),e('map','U')],visual:[e('read','B'),e('map','Q'),e('cap',25),e('point','B3')],normal:[e('read','B'),e('map','Q'),e('cap',25),e('row','D'),e('col',6),e('point','D6'),e('point','A1'),e('seal')]};
const raw={null:null,blank:c.blankRaw(),...Object.fromEntries(Object.entries(typed).map(([k,v])=>[k,walk(...v)]))},rec=r=>({raw:r,state:c.parseRaw(r).state,report:c.report(c.parseRaw(r).state),record:c.parseRaw(r).record,rawUTF16:r===null?null:Array.from({length:r.length},(_,i)=>r.charCodeAt(i)),sha256:r===null?null:sha(r)});
if(process.argv[2]==='--matrix'){
 const records=[];for(const map of MAPS)for(const cap of CAPS)for(const row of ['all',...ROWS])for(const col of [0,...COLS])for(const id of IDS)records.push(plate(map,cap,id,row,col));console.log(JSON.stringify({records}))
}else if(process.argv[2]==='--edge-check'){
 const {parse,version}=await import('acorn');if(version!=='8.15.0')throw Error('Exact lock-pinned Acorn parser drift');
 const [path,parent,target,lineS,colS,mode]=process.argv.slice(3),line=Number(lineS),col=Number(colS),src=read(path,'utf8').replace(/^\uFEFF/,'');const rows=src.split('\n');
 if(!Number.isInteger(line)||!Number.isInteger(col)||line<0||line>=rows.length||col<0||col>rows[line].length){console.log('false');process.exit(0)}
 const point=rows.slice(0,line).reduce((n,x)=>n+x.length+1,0)+col;
 const exactURL=x=>{try{return typeof x==='string'&&new URL(x,parent).href===target}catch{return false}},contains=(n,o)=>n.start+o<=point&&point<=n.end+o;
 const attr=(tag,k)=>{const m=tag.match(new RegExp('(?:^|\\s)'+k+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')','i'));return m?m[1]??m[2]:null};
 let count=0;
 // The one observed Astro island hydration renderer edge. The native
 // source coordinate is the identifier in import(n), not the caller.
 // No general identifier resolution, no arbitrary module or attribute.
 const legacyPath='/simulations/equipment/07-11/simulator/',renderer='/_astro/client.BpK0GUeu.js',component='/_astro/SiteSearch.CyoqXoau.js';
 const {parse:parseHTML}=await import('parse5');
 const getAttr=(n,k)=>n?.type==='CallExpression'&&n.callee?.type==='MemberExpression'&&!n.callee.computed&&n.callee.object?.type==='ThisExpression'&&n.callee.property?.name==='getAttribute'&&n.arguments.length===1&&n.arguments[0]?.type==='Literal'&&n.arguments[0].value===k;
 const isId=(n,x)=>n?.type==='Identifier'&&n.name===x;
 function exactRenderer(n,o,A){
  if(mode!=='dynamic'||!path.endsWith('.html')||new URL(parent).pathname!==legacyPath||new URL(parent).search||!exactURL(renderer)||n.source?.type!=='Identifier'||n.source.start+o!==point)return false;
  const [decl,hydration,awaiting,all,arr,cond]=A.slice(-6),name=n.source.name;
  if(decl?.type!=='VariableDeclaration'||decl.kind!=='let'||hydration?.type!=='VariableDeclarator'||awaiting?.type!=='AwaitExpression'||hydration.init!==awaiting||all?.type!=='CallExpression'||awaiting.argument!==all||all.callee?.type!=='MemberExpression'||all.callee.computed||!isId(all.callee.object,'Promise')||!isId(all.callee.property,'all')||all.arguments.length!==1||all.arguments[0]!==arr||arr?.type!=='ArrayExpression'||arr.elements.length!==2||arr.elements[1]!==cond||cond?.type!=='ConditionalExpression'||!isId(cond.test,name)||cond.consequent!==n)return false;
  const first=arr.elements[0],i=decl.declarations.indexOf(hydration),binding=decl.declarations[i-1],destructure=hydration.id,alt=cond.alternate;
  if(i!==1||destructure?.type!=='ArrayPattern'||destructure.elements.length!==2||destructure.elements[0]?.type!=='Identifier'||destructure.elements[1]?.type!=='ObjectPattern'||destructure.elements[1].properties.length!==1)return false;
  const prop=destructure.elements[1].properties[0];if(prop.type!=='Property'||prop.computed||!isId(prop.key,'default')||prop.value?.type!=='Identifier'||alt?.type!=='ArrowFunctionExpression'||alt.params.length||alt.async||alt.body?.type!=='ArrowFunctionExpression'||alt.body.params.length||alt.body.async||alt.body.body?.type!=='BlockStatement'||alt.body.body.body.length)return false;
  if(first?.type!=='ImportExpression'||!getAttr(first.source,'component-url')||i<1||binding?.type!=='VariableDeclarator'||!isId(binding.id,name)||!getAttr(binding.init,'renderer-url')||!decl.declarations.every(x=>x===binding||!isId(x.id,name)))return false;
  const doc=parseHTML(src,{sourceCodeLocationInfo:true}),matches=[];
  function visit(q){if(q.tagName==='astro-island'&&q.sourceCodeLocation){const a=Object.fromEntries((q.attrs||[]).map(x=>[x.name,x.value]));if(a['renderer-url']===renderer&&a['component-url']===component&&a['component-export']==='default'&&a.client==='load')matches.push(q)}for(const c of q.childNodes||[])visit(c)}
  visit(doc);return matches.length===1;
 }
 function walk(n,o,A=[]){
  if(!n||typeof n!=='object')return;
  if(mode==='static'&&['ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration'].includes(n.type)&&n.source&&n.source.start+o===point&&exactURL(n.source.value))count++;
  if(mode==='dynamic'&&contains(n,o)){
   if(path.endsWith('/simulations/equipment/07-11/simulator/index.html')&&new URL(parent).pathname==='/simulations/equipment/07-11/simulator/'&&new URL(target).pathname==='/equipment/07-11/chart.mjs'&&n.type==='AssignmentExpression'&&n.operator==='='&&n.start+o===point&&n.left?.type==='MemberExpression'&&!n.left.computed&&n.left.object?.type==='Identifier'&&n.left.object.name==='window'&&n.left.property?.type==='Identifier'&&n.left.property.name==='i3Graphic'&&n.right?.type==='ImportExpression'&&n.right.source?.type==='Literal'&&n.right.source.value==='/equipment/07-11/chart.mjs'&&exactURL(n.right.source.value)&&!contains(n.right,o))count++;
   if(n.type==='ImportExpression'){
    if(exactRenderer(n,o,A))count++;
    if(n.source.type==='Literal'&&exactURL(n.source.value))count++;
    if(n.source.type==='CallExpression'&&n.source.callee?.type==='MemberExpression'&&n.source.callee.property?.name==='getAttribute'&&n.source.arguments.length===1&&['component-url','renderer-url'].includes(n.source.arguments[0]?.value)){
     const k=n.source.arguments[0].value;const islands=[...src.matchAll(/<astro-island\b[^>]*>/gi)].map(x=>attr(x[0],k));if(islands.some(exactURL))count++;
    }
   }
   if(n.type==='CallExpression'&&['fetch','load','loadAsync'].includes(n.callee?.name??n.callee?.property?.name)&&n.arguments.some(x=>x.type==='Literal'&&exactURL(x.value)))count++;
  }
  if(mode==='image'&&contains(n,o)&&n.type==='AssignmentExpression'&&n.operator==='='&&n.left?.type==='MemberExpression'&&n.left.property?.name==='src'&&n.right.type==='Literal'&&n.right.value===target)count++;
  for(const [k,x]of Object.entries(n)){if(['loc','start','end'].includes(k))continue;if(Array.isArray(x))for(const y of x)walk(y,o,[...A,n]);else if(x&&typeof x==='object')walk(x,o,[...A,n])}
 }
 function check(code,origin){try{let a;try{a=parse(code,{ecmaVersion:'latest',sourceType:'module',locations:true})}catch{a=parse(code,{ecmaVersion:'latest',sourceType:'script',locations:true})}walk(a,origin)}catch{}}
 if(path.endsWith('.html')){
  if(mode==='html'){for(const m of src.matchAll(/<(?:script|link)\b[^>]*>/gi)){const tag=m[0],key=tag.toLowerCase().startsWith('<script')?'src':'href',u=attr(tag,key),rel=attr(tag,'rel');if(point>=m.index&&point<=m.index+tag.length&&exactURL(u)&&(key==='src'||['stylesheet','modulepreload'].includes(rel)))count++}}
  else for(const m of src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)){const offset=m.index+m[0].indexOf('>')+1;if(point>=offset&&point<=offset+m[1].length)check(m[1],offset)}
 }else check(src,0);
 console.log(JSON.stringify(count===1));
}else if(process.argv[2]==='--plates'){
 const ownerDocument={createElementNS(ns,tag){if(ns!=='http://www.w3.org/2000/svg')throw Error('Unexpected SVG namespace');return {tag,attrs:{},textContent:null,setAttribute(k,v){this.attrs[k]=String(v)}}}};
 const plate=()=>({ownerDocument,children:[],replaceChildren(){this.children=[]},appendChild(x){this.children.push(x)}});
 const out={};for(const k of ['null','visual','normal']){const projection=plate(),network=plate(),trace=plate();renderPlates({projection,network,trace},rec(raw[k]).report);out[k]={raster:projection.children.map(({tag,attrs,textContent})=>({tag,attrs,textContent})),tile:network.children.map(({tag,attrs,textContent})=>({tag,attrs,textContent})),trace:trace.children.map(({tag,attrs,textContent})=>({tag,attrs,textContent}))}}console.log(JSON.stringify(out))
}else if(process.argv[2]==='--replay'){console.log(JSON.stringify(JSON.parse(read(process.argv[3])).map(x=>({name:x.name,page:x.page,loader:x.loader,...rec(x.raw)}))))}
else if(['--dist','--expected'].includes(process.argv[2])){
 const {default:postcss}=await import('postcss'),{adaptStaticDocument,adaptStaticScript}=await import('../../viewer-publication.mjs');
 const expectedOnly=process.argv[2]==='--expected',dir=process.argv[3],root='equipment-prototypes/07-11/current/';
 const names=['index.html','app.mjs','session.mjs','rig.mjs','pointer.mjs','original-model.mjs','plate.mjs','charts.mjs','station.css','manifest.json'].map(x=>root+x).concat(['equipment/07-11/spectramax-i3x.glb','equipment/07-11/front-reference.webp','equipment/07-11/chart.mjs','equipment/07-11/example-chart.json','equipment/07-11/xr.json','simulations/crystal-palace/working-models/07-11.glb.gz','vendor/three/three.module.js','vendor/three/three.core.js','vendor/three/OrbitControls.js','scripts/theme.js','scripts/viewer-theme.js','styles/theme.css','styles/viewer-theme.css','styles/technical-publication.css','fonts/tex-gyre-schola/texgyreschola-regular.otf','fonts/tex-gyre-schola/texgyreschola-bold.otf','fonts/futura/Futura-Book.ttf','fonts/twentieth-century/Twentieth-Century-Bold.ttf','fonts/bodoni/BodoniMT-Compressed.ttf','fonts/urw-base35/C059-Roman.otf','fonts/urw-base35/URWGothic-Demi.otf','favicon.ico','favicon-16.png','favicon-32.png']);
 const out={};for(const path of names){const a=read('public/'+path);let exp=a;if(path===root+'index.html')exp=Buffer.from(adaptStaticDocument(a.toString(),path).code);if(path==='vendor/three/three.module.js')exp=Buffer.from(adaptStaticScript(a.toString(),path).code);
  if(path==='styles/technical-publication.css'){const ns=postcss.parse(read('public/styles/theme.css').toString()),aliases=ns.nodes.filter(n=>n.type==='rule'&&[':root','html[data-theme="dark"]'].includes(n.selector)).map(n=>{const rule=n.clone();rule.nodes=rule.nodes.filter(d=>d.type==='decl'&&d.prop.startsWith('--'));rule.walkDecls(d=>{d.prop='--bts-site-'+d.prop.slice(2);d.value=d.value.replaceAll('var(--','var(--bts-site-');});return rule.toString()}).join('\n');exp=Buffer.from(aliases+'\n'+a.toString());if(exp.length!==7033||sha(exp)!=='11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb')throw Error('exact canonical theme publisher drift');if(!expectedOnly&&JSON.parse(read(dir+'/technical-publication.json'))['/styles/technical-publication.css']!==sha(exp))throw Error('exact published ledger CSS receipt')}
  const b=expectedOnly?exp:read(dir+'/'+path);if(!b.equals(exp))throw Error('Published exact source drift '+path);out['/'+path]={bytes:b.length,sha256:sha(b),sourceBytes:a.length,sourceSha256:sha(a)};
 }
 if(!expectedOnly){const coverage=JSON.parse(read(dir+'/viewer-theme-coverage.json'));for(const path of [root+'index.html','vendor/three/three.module.js'])if(!coverage.changed.some(x=>x.file===path)&&out['/'+path].sha256!==out['/'+path].sourceSha256)throw Error('exact viewer publication coverage '+path);const legacy='/simulations/equipment/07-11/simulator/index.html',b=read(dir+legacy);if(!b.toString().includes('/equipment-prototypes/07-11/current/'))throw Error('legacy route missing current source link');out[legacy]={bytes:b.length,sha256:sha(b)}}
 console.log(JSON.stringify(out));
}else if(process.argv[2]==='--selftest'){
 const rows=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,rec(v)]));if(rows.normal.state.sequence!==8||!rows.normal.state.sealed||rows.normal.report.original.tag!=='B'||rows.normal.report.plate.selected.id!=='A1'||rows.visual.report.plate.selected.id!=='B3'||rows.b.report.plate.known!==0)throw Error('canonical seed semantics');
 let rejected=0;for(const f of [()=>c.appendRaw(raw.a,e('cap',4)),()=>c.parseRaw(' '+raw.a),()=>c.parseRaw(raw.a.replace('"map":"Q"','"map":"P"')),()=>S.canonicalUTF8(new Uint8Array([0xff])),()=>c.appendRaw(raw.a,e('cabinet')),()=>c.appendRaw(raw.normal,e('point','A1')),()=>S.canonicalUTF8(new Uint8Array([239,187,191,123]))]){try{f()}catch{rejected++;continue}throw Error('invalid canonical fixture accepted')}
 console.log(JSON.stringify({scope:'modeled exact source fixtures',canonical:Object.keys(rows).length,negative:rejected}));
}else console.log(JSON.stringify(Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,rec(v)]))));
