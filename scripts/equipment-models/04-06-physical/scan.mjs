// Focused current wet-bench compiled renderer/ray/source byte-admission scanner.
import {parse}from'acorn';import{parse as parseHTML}from'parse5';import{readFileSync,mkdirSync,writeFileSync,statSync}from'node:fs';import{join,dirname,resolve}from'node:path';import{createHash}from'node:crypto';import{buildSync}from'esbuild';
const need=(x,m)=>{if(!x)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const entry='/simulations/equipment/04-06/review/index.html';
const child=n=>Object.entries(n).flatMap(([k,v])=>k==='loc'||k==='range'?[]:Array.isArray(v)?v.filter(q=>q&&typeof q.type==='string'):v&&typeof v.type==='string'?[v]:[]);
const fn=n=>['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(n.type),ident=n=>n?.type==='Identifier',id=n=>{need(ident(n),'exact native lexical identifier');return n.name};
const field=(n,k)=>n?.type==='MemberExpression'&&!n.computed&&n.property?.name===k;
const text=(s,n)=>s.slice(n.start,n.end),str=(n,v)=>n?.type==='Literal'&&n.value===v;
const truth=(n,v)=>str(n,v)||n?.type==='UnaryExpression'&&n.operator==='!'&&n.prefix===true&&n.end-n.start===2&&n.argument?.type==='Literal'&&n.argument.value===(v?0:1)&&n.argument.raw===(v?'0':'1');
const markers=['Photo-informed dry enclosure; individual proportions and moving inspection poses inferred.','Original metric direct model, including detached footprint stand. Geometry unchanged.','Original installed archive model, fixed shell geometry unchanged.','Loading selected documentary source.','Graphics context held. No dry preview movement while unavailable.'];
const marked=s=>markers.every(v=>s.includes(v));
const poseKeys=['shield','tray','wand'];
const hashPins=['43d4a56876a914b2776f14e02ef2aa49494edb5277507fe969751327ae8166ea','9486ff0fe4e75a6319f01d79260628788b5339b126e50131115a2343175eb6a1','9e34bfc69cd6f91313587e8d6eaa474db4235c319762a85c9f583669c6f88422'];
function exactPose(n){return n?.type==='ObjectExpression'&&n.properties.length===3&&n.properties.every((p,i)=>p.type==='Property'&&!p.computed&&p.key.name===poseKeys[i]&&truth(p.value,false))}
function lexical(source,file){
 const ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true}),calls=[],decls=[],assigns=[],binary=[],functions=[];
 function walk(n,anc){const f=anc.slice().reverse().find(fn)??null;
  if(n.type==='CallExpression')calls.push({n,f,parent:anc.at(-1)});if(n.type==='VariableDeclarator'&&!f&&ident(n.id))decls.push(n);
  if(n.type==='AssignmentExpression'&&n.operator==='=')assigns.push({n,f});if(n.type==='BinaryExpression'&&n.operator==='+')binary.push(n);if(fn(n))functions.push(n);
  for(const c of child(n))walk(c,[...anc,n]);
 }walk(ast,[]);
 const top=new Set(decls.map(n=>n.id.name));
 const render=calls.filter(({n,f})=>f&&field(n.callee,'render')&&ident(n.callee.object)&&n.arguments.length===2&&n.arguments.every(ident)&&text(source,f).includes('.background'));
 const rays=calls.filter(({n,f,parent})=>f&&text(source,f).includes('Shield wide dry inspection grip')&&text(source,f).includes('Empty lid handle')&&field(n.callee,'intersectObject')&&ident(n.callee.object)&&n.arguments.length===2&&ident(n.arguments[0])&&truth(n.arguments[1],true)&&parent?.type==='CallExpression'&&ident(parent.callee)&&parent.arguments.length===3&&parent.arguments[0]===n&&field(parent.arguments[1],'owners')&&field(parent.arguments[2],'glazing')&&ident(parent.arguments[1].object)&&parent.arguments[1].object.name===parent.arguments[2].object.name);
 need(render.length===1&&rays.length===1,'exact one current render and current addressed source pointer ray, not anchor helper');
 const R=render[0],H=rays[0],renderer=id(R.n.callee.object),scene=id(R.n.arguments[0]),camera=id(R.n.arguments[1]),active=id(H.n.arguments[0]),record=id(H.parent.arguments[1].object),ray=id(H.n.callee.object),frontmost=id(H.parent.callee);
 const attached=calls.filter(({n,f})=>f&&text(source,f).includes('Loading selected documentary source.')&&field(n.callee,'add')&&ident(n.callee.object)&&n.arguments.length===1&&n.arguments[0]?.name===active);
 need(attached.length===1,'exact source active object attaches to current world');const world=id(attached[0].n.callee.object),setAsset=attached[0].f;
 const bound=assigns.filter(({n,f})=>f===setAsset&&n.left?.name===active&&field(n.right,'scene')&&ident(n.right.object));need(bound.length===1,'current active exact source record scene');
 need(assigns.some(({n,f})=>f===setAsset&&n.left?.name===record&&n.right?.name===bound[0].n.right.object.name),'current record same source scene provider');
 function labelVar(key){const q=assigns.filter(({n,f})=>f&&field(n.left,key)&&field(n.left.object,'dataset')&&ident(n.right)&&text(source,f).includes('.dataset.anchorX'));need(q.length===1,'exact current native source label '+key);return id(q[0].n.right)}
 const asset=labelVar('sourceAsset'),chosen=labelVar('sourcePart');
 const frame=binary.filter(n=>n.left?.type==='BinaryExpression'&&n.left.operator==='+'&&n.left.left?.name===asset&&str(n.left.right,':')&&ident(n.right));need(frame.length>=2&&new Set(frame.map(n=>n.right.name)).size===1,'exact current frame source asset/view key');const view=id(frame[0].right);
 const pp=decls.filter(n=>exactPose(n.init));need(pp.length===1,'exact finite three named dry pose source state');const pose=id(pp[0].id);
 need(calls.filter(({n})=>field(n.callee,'apply')&&n.callee.object?.name===record&&n.arguments.length===1&&n.arguments[0]?.name===pose).length===2,'actual source pose applied current record at both source transitions');
 const cc=calls.filter(({n})=>field(n.callee,'set')&&field(n.callee.object,'target')&&ident(n.callee.object.object)&&n.arguments.length===1&&n.arguments[0]?.type==='SpreadElement'&&field(n.arguments[0].argument,'target')&&ident(n.arguments[0].argument.object));need(cc.length===2&&new Set(cc.map(x=>x.n.callee.object.object.name)).size===1,'exact current source camera target bindings');const controls=id(cc[0].n.callee.object.object);
 const literal=[renderer,scene,camera,world,active,record,asset,view,chosen,pose,controls,ray];need(new Set(literal).size===literal.length&&literal.every(x=>top.has(x)),'exact distinct module-level current source bindings');
 const label=calls.filter(({n,f})=>f&&text(source,f).includes('.dataset.sourcePart')&&ident(n.callee)&&n.arguments.length===3&&n.arguments[0]?.name===record&&n.arguments[1]?.name===chosen&&n.arguments[2]?.name===camera);need(label.length===1,'exact source foreground label call current asset/owner/camera');
 const fetches=calls.filter(({n,f})=>f&&text(source,f).includes('Original archive unavailable')&&n.callee?.name==='fetch'&&n.arguments.length===1&&n.arguments[0]?.type==='MemberExpression'&&n.arguments[0].computed&&ident(n.arguments[0].object)&&ident(n.arguments[0].property));
 need(fetches.length===1,'exact original native finite source registry Fetch');const ft=fetches[0],reg=id(ft.n.arguments[0].object);
 const registry=decls.find(n=>n.id.name===reg);
 if(registry){const v=registry.init;need(v?.type==='CallExpression'&&field(v.callee,'freeze')&&v.callee.object?.name==='Object'&&v.arguments.length===1&&v.arguments[0]?.type==='ObjectExpression'&&v.arguments[0].properties.length===2&&v.arguments[0].properties.every((q,i)=>q.type==='Property'&&!q.computed&&q.key.name===['direct','history'][i]&&str(q.value,['/equipment/04-06/wet-bench.glb','/simulations/crystal-palace/working-models/04-06.glb.gz'][i])),'exact compiled finite original two-path registry')}
 else need(ast.body.some(n=>n.type==='ImportDeclaration'&&str(n.source,'./documentary.mjs')&&n.specifiers.some(x=>x.imported?.name==='originalPaths'&&x.local.name===reg)),'exact raw source original registry import');
 const assetFetch={line:ft.n.loc.start.line-1,column:ft.n.loc.start.column,endLine:ft.n.loc.end.line-1,endColumn:ft.n.loc.end.column,call:text(source,ft.n),functionSha256:sha(text(source,ft.f))};
 const common={renderer,scene,camera,world,active,record,owners:record+'.owners',glazing:record+'.glazing',asset,view,chosen,pose,controls,ray,frontmost,outerSha256:sha(source)};
 const dig=calls.filter(({n,f})=>f&&text(source,f).includes('Original source SHA-256 mismatch')&&field(n.callee,'digest')&&ident(n.callee.object)&&n.arguments.length===2&&str(n.arguments[0],'SHA-256')&&ident(n.arguments[1]));
 let integrity=null;
 if(source.includes('Original source SHA-256 mismatch')){need(dig.length===1&&hashPins.every(x=>source.includes(x)),'exact compiled current source SHA-256 admission and immutable three pins');const z=dig[0];integrity={line:z.n.loc.start.line-1,column:z.n.loc.start.column,endLine:z.n.loc.end.line-1,endColumn:z.n.loc.end.column,call:text(source,z.n),functionSha256:sha(text(source,z.f))}}
 else need(ast.body.some(n=>n.type==='ImportDeclaration'&&str(n.source,'./documentary.mjs')&&n.specifiers.some(x=>x.imported?.name==='verifiedOriginal')),'raw source exact verified original import');
 return [['render',R],['ray',H]].map(([phase,q])=>({phase,file,bytes:Buffer.byteLength(source),sha256:sha(source),line:q.n.loc.start.line-1,column:q.n.loc.start.column,endLine:q.n.loc.end.line-1,endColumn:q.n.loc.end.column,call:text(source,q.n),functionSha256:sha(text(source,q.f)),...common,integrity,assetFetch}))
}
export function scanPhysical(source,file){return marked(source)?lexical(source,file):[]}
function graph(dist,out){
 const origin='http://physical-wetbench-build.invalid',files=new Map(),todo=[entry],roots=[];
 const local=(base,x)=>{if(!x||x.startsWith('data:')||x.startsWith('blob:'))return null;let u;try{u=new URL(x,origin+base)}catch{return null}if(u.origin!==origin||u.hash)return null;const p=u.pathname;if(!p.startsWith('/')||p.split('/').some(q=>q==='..'))return null;const file=join(dist,p.slice(1));try{if(!statSync(file).isFile())return null}catch{return null}return p};
 const html=readFileSync(join(dist,entry.slice(1)),'utf8');need(html.includes('Enhanced documentary reconstruction')&&html.includes('wbr-model'),'exact current physical route SSR');
 const doc=parseHTML(html);function listen(n){const a=Object.fromEntries((n.attrs||[]).map(q=>[q.name,q.value]));if(n.tagName==='script'&&a.src){const p=local(entry,a.src);if(p){roots.push(p);todo.push(p)}}if(n.tagName==='link'&&String(a.rel||'').split(/\s+/).includes('modulepreload')&&a.href){const p=local(entry,a.href);if(p){roots.push(p);todo.push(p)}}for(const c of n.childNodes||[])listen(c)}listen(doc);
 need(roots.length>0,'exact local source route script roots');const uniqueRoots=[...new Set(roots)];roots.length=0;roots.push(...uniqueRoots);
 const site=[];
 while(todo.length){const path=todo.shift();if(files.has(path))continue;const raw=readFileSync(join(dist,path.slice(1))),s=raw.toString('utf8'),edges=[];
  if(path===entry)edges.push(...roots);
  else if(/\.m?js$/.test(path)){
   let ast;try{ast=parse(s,{ecmaVersion:'latest',sourceType:'module'})}catch{ast=parse(s,{ecmaVersion:'latest',sourceType:'script'})}
   function visit(n){if(['ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration'].includes(n.type)&&n.source?.type==='Literal'||n.type==='ImportExpression'&&n.source?.type==='Literal'){const p=local(path,n.source.value);if(p&&/\.m?js$/.test(p))edges.push(p)}for(const c of child(n))visit(c)}
   visit(ast);site.push(...scanPhysical(s,path))
  }
  files.set(path,{path,bytes:raw.length,sha256:sha(raw),edges:[...new Set(edges)].sort()});todo.push(...edges)
 }
 need(site.length===2&&site[0].phase==='render'&&site[1].phase==='ray'&&site[0].file===site[1].file&&site[0].file.startsWith('/_astro/')&&site.every(x=>x.integrity&&x.integrity.call&&x.assetFetch),'exact reachable current compiled physical site pair, not arbitrary duplicate source');
 mkdirSync(out,{recursive:true});for(const q of files.values()){const p=join(out,'raw',q.path.slice(1));mkdirSync(dirname(p),{recursive:true});writeFileSync(p,readFileSync(join(dist,q.path.slice(1))))}
 writeFileSync(join(out,'sites.json'),JSON.stringify(site,null,2)+'\n');
 writeFileSync(join(out,'compiled-manifest.json'),JSON.stringify({entry,roots:roots.slice().sort(),files:[...files.values()].sort((a,b)=>a.path.localeCompare(b.path))},null,2)+'\n');
}
function selftest(){
 let positive=0,negative=0;
 const p=readFileSync('src/lib/equipment/04-06/review-client.mjs','utf8'),m=buildSync({stdin:{contents:"import './src/lib/equipment/04-06/review-client.mjs';",resolveDir:process.cwd()},bundle:true,format:'esm',minify:true,target:'esnext',external:['three','three/*'],write:false}).outputFiles[0].text;
 for(const [i,q]of [p,m].entries()){const z=scanPhysical(q,'fixture.js');need(z.length===2&&z.every(v=>v.active&&v.record&&v.owners===v.record+'.owners'&&v.glazing===v.record+'.glazing'&&v.pose&&v.chosen&&(!i||v.integrity)),'exact raw/minified current source lexical sites');positive++}
 for(const [a,b]of [['ray.intersectObject(active,true)','ray.intersectObject(active,false)'],['ray.intersectObject(active,true)','ray.intersectObject(world,true)'],['record.owners,record.glazing','record.owners,new Set()'],['record.owners,record.glazing','record.glazing,record.owners'],['world.add(active)','world.add(world)'],["asset+':'+view","asset+':'+chosen"],['controls.target.set(...p.target)','controls.target.set(...p.position)'],['r.render(scene,camera);','r.render(scene,camera);r.render(scene,camera);'],['record.apply(pose)','record.apply({})'],['fetch(originalPaths[name])','fetch(name)'],['label.dataset.sourcePart=chosen','label.dataset.sourcePart=asset'],['var invalid','var invalid']].slice(0,-1)){
  const q=p.replace(a,b);need(q!==p,'actual source scanner mutation');let failed=false;try{scanPhysical(q,'fixture.js')}catch{failed=true}need(failed,'forged source lexical binding rejected '+a);negative++
 }
 for(const [a,b]of [['.digest("SHA-256",','.digest("SHA-512",'],[hashPins[0],'0'.repeat(64)]]){const q=m.replace(a,b);need(q!==m,'actual compiled source integrity mutation');let failed=false;try{scanPhysical(q,'fixture.js')}catch{failed=true}need(failed,'forged source integrity literal rejected');negative++}
 need(scanPhysical(p+"\nfunction unrelated(a,b,c){a.render(b,c)}",'fixture.js').length===2,'unrelated source renderer ignored');positive++;
 console.log(JSON.stringify({positive,negative}))
}
const args=process.argv.slice(2);if(args[0]==='--selftest')selftest();else{need(args.length===2,'usage scan.mjs dist compiled-out');graph(resolve(args[0]),resolve(args[1]))}
