// Focused current Laurell compiled renderer/ray/source byte-admission scanner.
import {parse}from'acorn';import{parse as parseHTML}from'parse5';import{readFileSync,mkdirSync,writeFileSync,statSync}from'node:fs';import{join,dirname,resolve}from'node:path';import{createHash}from'node:crypto';import{buildSync}from'esbuild';
const need=(x,m)=>{if(!x)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const entry='/simulations/equipment/02-07/review/index.html';
const child=n=>Object.entries(n).flatMap(([k,v])=>k==='loc'||k==='range'?[]:Array.isArray(v)?v.filter(q=>q&&typeof q.type==='string'):v&&typeof v.type==='string'?[v]:[]);
const fn=n=>['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(n.type),ident=n=>n?.type==='Identifier',id=n=>{need(ident(n),'exact native lexical identifier');return n.name};
const field=(n,k)=>n?.type==='MemberExpression'&&!n.computed&&n.property?.name===k;
const text=(s,n)=>s.slice(n.start,n.end),str=(n,v)=>n?.type==='Literal'&&n.value===v;
const truth=(n,v)=>str(n,v)||n?.type==='UnaryExpression'&&n.operator==='!'&&n.prefix===true&&n.end-n.start===2&&n.argument?.type==='Literal'&&n.argument.value===(v?0:1)&&n.argument.raw===(v?'0':'1');
const markers=['Photo-informed nominal dry physical reconstruction. No hardware, coating or actual spindle rotation.','Original metric model retained without new physical modifications.','Historical installed Palace geometry retained in its original metric coordinates.','Exact retained source byte mismatch.','Exact original source unavailable; documentary reference remains available.'];
const marked=s=>markers.every(v=>s.includes(v));
const hashPins=['56e5e614cd22ec948c073bcc519e6c66b64609ab16a5fe911b0a31fabca7e087','bf2e9437c5365e633bb7b9fff53eeb40dae24d814faec33f35cdb948b5837c89','9a462fae1a53f1ef15355667ab2414d63ae7829a65fbb8d9df8bc4d4f3797ba9'];
const prop=(n,k)=>n?.type==='ObjectExpression'?n.properties.find(p=>!p.computed&&p.key.name===k)?.value:null;
const keys=n=>n?.type==='ObjectExpression'?n.properties.map(p=>p.key?.name).join(','):'';
function paintSites(source){
 const ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true}),calls=[];
 function walk(n,anc){const f=anc.slice().reverse().find(fn)??null;if(n.type==='CallExpression')calls.push({n,f});for(const c of child(n))walk(c,[...anc,n])}walk(ast,[]);
 const textCalls=calls.filter(({n,f})=>f&&field(n.callee,'fillText')&&ident(n.callee.object)&&n.arguments.length===3&&n.arguments[0]?.type==='MemberExpression'&&n.arguments[0].computed&&ident(n.arguments[0].object)&&ident(n.arguments[0].property)&&text(source,f).includes('Twentieth Century')&&text(source,f).includes('.clearRect'));
 need(textCalls.length===1,'exact authored physical label paint closure');
 const tx=textCalls[0],ctx=id(tx.n.callee.object),f=tx.f,rs=calls.filter(q=>q.f===f&&q.n.callee.object?.name===ctx);
 const clear=rs.filter(({n})=>field(n.callee,'clearRect')&&n.arguments.length===4&&str(n.arguments[0],0)&&str(n.arguments[1],0)&&field(n.arguments[2],'width')&&field(n.arguments[3],'height')&&ident(n.arguments[2].object)&&n.arguments[2].object.name===n.arguments[3].object?.name);
 need(clear.length===1,'exact authored label complete native canvas clear');const canvas=id(clear[0].n.arguments[2].object);
 const fill=rs.filter(({n})=>field(n.callee,'fillRect')&&n.arguments.length===4&&str(n.arguments[0],0)&&str(n.arguments[1],0)&&field(n.arguments[2],'width')&&field(n.arguments[3],'height')&&n.arguments[2].object.name===canvas&&n.arguments[3].object.name===canvas);
 const meas=calls.filter(({n,f:g})=>g!==f&&g&&field(n.callee,'measureText')&&n.callee.object?.name===ctx&&n.arguments.length===1&&ident(n.arguments[0])&&g.start>f.start&&g.end<f.end);
 need(fill.length===1&&meas.length===1&&clear[0].n.start<fill[0].n.start&&fill[0].n.start<meas[0].n.start&&meas[0].n.start<tx.n.start,'exact authored source ordered optional background, native text measure and current text draw');
 const x=tx.n.arguments[1],y=tx.n.arguments[2];need(x?.type==='BinaryExpression'&&x.operator==='/'&&field(x.left,'width')&&x.left.object.name===canvas&&str(x.right,2)&&y?.type==='BinaryExpression'&&y.operator==='+'&&y.left?.type==='BinaryExpression'&&y.left.operator==='/'&&field(y.left.left,'height')&&y.left.left.object.name===canvas&&str(y.left.right,2),'exact source native centered physical label lines');
 const span=q=>({line:q.n.loc.start.line-1,column:q.n.loc.start.column,endLine:q.n.loc.end.line-1,endColumn:q.n.loc.end.column,call:text(source,q.n),functionSha256:sha(text(source,q.f))});
 return{clear:span(clear[0]),fill:span(fill[0]),measure:span(meas[0]),text:span(tx),closureSha256:sha(text(source,f))}
}
function lexical(source,file){
 const ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true}),calls=[],decls=[],assigns=[],binary=[],objects=[];
 function walk(n,anc){const scopes=anc.filter(fn),f=scopes.at(-1)??null,p=anc.at(-1);if(n.type==='CallExpression')calls.push({n,f,parent:p,scopes});if(n.type==='VariableDeclarator'&&ident(n.id))decls.push({n,f});if(n.type==='AssignmentExpression'&&n.operator==='=')assigns.push({n,f});if(n.type==='BinaryExpression'&&n.operator==='+')binary.push({n,f});if(n.type==='ObjectExpression')objects.push({n,f});for(const c of child(n))walk(c,[...anc,n])}walk(ast,[]);
 const render=calls.filter(({n,f})=>f&&field(n.callee,'render')&&ident(n.callee.object)&&n.arguments.length===2&&n.arguments.every(ident)&&text(source,f).includes('.background'));
 const rays=calls.filter(({n,f,parent})=>f&&text(source,f).includes('Long front lever body')&&text(source,f).includes('Molded upper finger grip')&&field(n.callee,'intersectObject')&&ident(n.callee.object)&&n.arguments.length===2&&ident(n.arguments[0])&&truth(n.arguments[1],true)&&parent?.type==='CallExpression'&&ident(parent.callee)&&parent.arguments.length===2&&parent.arguments[0]===n&&ident(parent.arguments[1]));
 need(render.length===1&&rays.length===1,'exact one current render and genuine source pointer hit, not label anchor helper');
 const R=render[0],H=rays[0],setup=R.scopes.at(-2);need(setup&&H.scopes.at(-2)===setup,'exact common source lexical setup scope');const current=decls.filter(q=>q.f===setup).map(q=>q.n),names=new Set(current.map(q=>q.id.name));
 const renderer=id(R.n.callee.object),scene=id(R.n.arguments[0]),camera=id(R.n.arguments[1]),active=id(H.n.arguments[0]),record=id(H.parent.arguments[1]),ray=id(H.n.callee.object),frontmost=id(H.parent.callee);
 const attach=calls.filter(({n,f})=>f&&text(source,f).includes('Verifying selected original source bytes.')&&field(n.callee,'add')&&ident(n.callee.object)&&n.arguments.length===1&&n.arguments[0]?.name===active);
 need(attach.length===1,'exact source active object attaches to current world');const world=id(attach[0].n.callee.object),setAsset=attach[0].f,attached=assigns.filter(({n,f})=>f===setAsset&&n.left?.name===active&&field(n.right,'scene')&&ident(n.right.object));
 need(attached.length===1&&assigns.some(({n,f})=>f===setAsset&&n.left?.name===record&&n.right?.name===attached[0].n.right.object.name),'exact current active native record/scene provider');
 function labelVar(k){const q=assigns.filter(({n,f})=>f&&field(n.left,k)&&field(n.left.object,'dataset')&&ident(n.right)&&text(source,f).includes('.dataset.anchorX'));need(q.length===1,'exact current native source label '+k);return id(q[0].n.right)}
 const asset=labelVar('sourceAsset'),chosen=labelVar('sourcePart');
 const frame=binary.filter(({n})=>n.left?.type==='BinaryExpression'&&n.left.operator==='+'&&n.left.left?.name===asset&&str(n.left.right,':')&&ident(n.right));need(frame.length===1,'exact current source asset/view frame key');const view=id(frame[0].n.right);
 const pp=current.filter(n=>keys(n.init)==='lidOpen,latchOpen,waferPosition,pressed'&&str(prop(n.init,'lidOpen'),0)&&str(prop(n.init,'latchOpen'),0)&&str(prop(n.init,'pressed'),null));need(pp.length===1,'exact finite named source dry state');const pose=id(pp[0].id);
 const ec=calls.filter(({n,f})=>f===setAsset&&field(n.callee,'apply')&&ident(n.callee.object)&&n.arguments.length===1&&n.arguments[0]?.name===pose);need(ec.length===1,'current exact enhanced pose application');const enhanced=id(ec[0].n.callee.object);
 need(calls.some(({n,f})=>f===setAsset&&field(n.callee,'attachWafer')&&n.callee.object?.name===enhanced&&n.arguments.length===0)&&calls.some(({n,f})=>f===setAsset&&field(n.callee,'restoreWafer')&&n.callee.object?.name===enhanced&&n.arguments.length===0),'same original source wafer attach and restore');
 const srcs=calls.filter(({n})=>field(n.callee,'set')&&ident(n.callee.object)&&n.arguments.length===2&&str(n.arguments[0],'enhanced')&&n.arguments[1]?.name===enhanced);need(srcs.length===1,'exact cached source model map');const sources=id(srcs[0].n.callee.object);
 const cc=calls.filter(({n})=>field(n.callee,'set')&&field(n.callee.object,'target')&&ident(n.callee.object.object)&&n.arguments.length===1&&n.arguments[0]?.type==='SpreadElement'&&field(n.arguments[0].argument,'target')&&ident(n.arguments[0].argument.object));need(cc.length===2&&new Set(cc.map(x=>x.n.callee.object.object.name)).size===1,'exact current source camera target bindings');const controls=id(cc[0].n.callee.object.object);
 function assigned(k){const q=assigns.filter(({n})=>ident(n.left)&&keys(n.right)===k);need(q.length===1,'exact current dry source motion state '+k);return id(q[0].n.left)}
 const flight=assigned('kind,epoch,id'),transfer=assigned('from,to,progress,target');
 const cu=current.filter(n=>str(n.init,'stage')&&assigns.some(({n:q})=>q.left.name===n.id.name&&field(q.right,'target')&&q.right.object.name===transfer));need(cu.length===1,'exact finite source custody source field');const custody=id(cu[0].id);
 const ws=objects.filter(({n})=>keys(n)==='box,matrix,projection,asset,view,revision,backing'&&prop(n,'asset')?.name===asset&&prop(n,'view')?.name===view&&ident(prop(n,'revision')));need(ws.length===1,'exact current native gesture revision witness');const revision=id(prop(ws[0].n,'revision'));
 const motion=assigns.find(x=>x.n.left.name===flight&&keys(x.n.right)==='kind,epoch,id');const ge=decls.filter(({n,f})=>f===motion.f&&n.id.name===prop(motion.n.right,'epoch')?.name&&ident(n.init)&&names.has(n.init.name));need(ge.length===1,'exact source motion generation identity');const generation=id(ge[0].n.init);
 const literal=[renderer,scene,camera,world,active,record,asset,view,chosen,pose,controls,ray,enhanced,sources,flight,transfer,custody,revision,generation];need(new Set(literal).size===literal.length&&literal.every(x=>names.has(x)),'exact distinct actual current source setup lexical bindings');
 const label=calls.filter(({n,f})=>f&&text(source,f).includes('.dataset.sourcePart')&&ident(n.callee)&&n.arguments.length===3&&n.arguments[0]?.name===record&&n.arguments[1]?.name===chosen&&n.arguments[2]?.name===camera);need(label.length===1,'exact source current visible owner anchor ray separate from pointer');
 const fetches=calls.filter(({n,f})=>f&&text(source,f).includes('Original source unavailable.')&&n.callee?.name==='fetch'&&n.arguments.length===2&&field(n.arguments[0],'url')&&ident(n.arguments[0].object)&&keys(n.arguments[1])==='cache'&&str(prop(n.arguments[1],'cache'),'no-store'));
 need(fetches.length===1,'exact native Fetch current finite source registry');const ft=fetches[0],spec=id(ft.n.arguments[0].object),lookup=decls.filter(({n,f})=>f===ft.f&&n.id.name===spec&&n.init?.type==='MemberExpression'&&n.init.computed&&ident(n.init.object)&&ident(n.init.property));need(lookup.length===1,'exact native finite original source indexed spec');const registry=id(lookup[0].n.init.object);
 const reg=decls.find(({n})=>n.id.name===registry&&n.init?.type==='CallExpression'&&field(n.init.callee,'freeze')&&n.init.callee.object?.name==='Object');
 if(reg){const o=reg.n.init.arguments[0];need(keys(o)==='direct,history'&&['direct','history'].every((k,i)=>{const f=prop(o,k);return f?.type==='CallExpression'&&field(f.callee,'freeze')&&f.callee.object.name==='Object'&&str(prop(f.arguments[0],'url'),['/equipment/02-07/laurell.glb','/simulations/crystal-palace/working-models/02-07.glb.gz'][i])})&&hashPins.every(x=>source.includes(x)),'exact compiled finite original registry paths and immutable three byte pins')}
 else need(ast.body.some(n=>n.type==='ImportDeclaration'&&str(n.source,'./documentary.mjs')&&n.specifiers.some(x=>x.imported?.name==='assets'&&x.local.name===registry)),'exact raw source finite registry import');
 const dig=calls.filter(({n})=>field(n.callee,'digest')&&field(n.callee.object,'subtle')&&n.callee.object.object?.name==='crypto'&&n.arguments.length===2&&str(n.arguments[0],'SHA-256')&&ident(n.arguments[1]));need(dig.length===1,'exact current native source WebCrypto SHA-256 admission');
 const span=z=>({line:z.n.loc.start.line-1,column:z.n.loc.start.column,endLine:z.n.loc.end.line-1,endColumn:z.n.loc.end.column,call:text(source,z.n),functionSha256:sha(text(source,z.f))});
 const common={renderer,scene,camera,world,active,record,owners:record+'.owners',glazing:record+'.glazing',asset,view,chosen,pose,controls,ray,frontmost,enhanced,sources,flight,transfer,custody,revision,generation,outerSha256:sha(source),integrity:span(dig[0]),assetFetch:span(ft),labelPaint:source.includes('.fillText')?paintSites(source):null};
 return [['render',R],['ray',H]].map(([phase,q])=>({phase,file,bytes:Buffer.byteLength(source),sha256:sha(source),...span(q),...common}))
}
export function scanPhysical(source,file){return marked(source)?lexical(source,file):[]}
function graph(dist,out){
 const origin='http://physical-laurell-build.invalid',files=new Map(),todo=[entry],roots=[];
 const local=(base,x)=>{if(!x||x.startsWith('data:')||x.startsWith('blob:'))return null;let u;try{u=new URL(x,origin+base)}catch{return null}if(u.origin!==origin||u.hash)return null;const p=u.pathname;if(!p.startsWith('/')||p.split('/').some(q=>q==='..'))return null;const file=join(dist,p.slice(1));try{if(!statSync(file).isFile())return null}catch{return null}return p};
 const html=readFileSync(join(dist,entry.slice(1)),'utf8');need(html.includes('Photo-informed physical reconstruction')&&html.includes('laur-doc-model'),'exact current physical route SSR');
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
 need(site.length===2&&site[0].phase==='render'&&site[1].phase==='ray'&&site[0].file===site[1].file&&site[0].file.startsWith('/_astro/')&&site.every(x=>x.integrity&&x.integrity.call&&x.assetFetch&&x.labelPaint),'exact reachable current compiled physical site pair, not arbitrary duplicate source');
 mkdirSync(out,{recursive:true});for(const q of files.values()){const p=join(out,'raw',q.path.slice(1));mkdirSync(dirname(p),{recursive:true});writeFileSync(p,readFileSync(join(dist,q.path.slice(1))))}
 writeFileSync(join(out,'sites.json'),JSON.stringify(site,null,2)+'\n');
 writeFileSync(join(out,'compiled-manifest.json'),JSON.stringify({entry,roots:roots.slice().sort(),files:[...files.values()].sort((a,b)=>a.path.localeCompare(b.path))},null,2)+'\n');
}
function selftest(){
 let positive=0,negative=0;
 const raw=readFileSync('src/lib/equipment/02-07/review-client.mjs','utf8'),min=buildSync({stdin:{contents:"import './src/lib/equipment/02-07/review-client.mjs';",resolveDir:process.cwd()},bundle:true,format:'esm',minify:true,target:'esnext',external:['three','three/*'],write:false}).outputFiles[0].text;
 for(const s of[raw,min]){const r=scanPhysical(s,'fixture.js');need(r.length===2&&r.every(v=>v.owners===v.record+'.owners'&&v.glazing===v.record+'.glazing'&&v.pose&&v.enhanced&&v.sources&&v.custody&&v.flight&&v.transfer&&v.generation&&v.integrity&&v.assetFetch),'exact real raw/minified source setup sites');positive++}
 for(const [a,b]of[['ray.intersectObject(active,true)','ray.intersectObject(active,false)'],['ray.intersectObject(active,true)','ray.intersectObject(world,true)'],['frontmost(ray.intersectObject(active,true),record)','frontmost(ray.intersectObject(active,true),enhanced)'],['world.add(active)','world.add(world)'],["asset+':'+view","asset+':'+chosen"],['controls.target.set(...p.target)','controls.target.set(...p.position)'],['r.render(scene,camera);','r.render(scene,camera);r.render(scene,camera);'],['enhanced.apply(pose)','enhanced.apply({})'],['enhanced.attachWafer()','enhanced.restoreWafer()'],["fetch(spec.url,{cache:'no-store'})","fetch(spec.url,{cache:'force-cache'})"],['label.dataset.sourcePart=chosen','label.dataset.sourcePart=asset'],["crypto.subtle.digest('SHA-256',b)","crypto.subtle.digest('SHA-512',b)"]]){
  const s=raw.replace(a,b);need(s!==raw,'actual scanner mutation '+a);let failed=false;try{scanPhysical(s,'fixture.js')}catch{failed=true}need(failed,'reject foreign source lexical bind '+a);negative++}
 const sourcePaint=readFileSync('src/lib/equipment/02-07/enhanced-model.mjs','utf8');need(paintSites(sourcePaint).text&&scanPhysical(min,'fixture.js')[0].labelPaint.text,'exact raw/compiled authored physical label paint spans');positive++;
 for(const [a,b]of [['ctx.clearRect(0,0,c.width,c.height)','ctx.clearRect(1,0,c.width,c.height)'],['ctx.fillRect(0,0,c.width,c.height)','ctx.fillRect(0,1,c.width,c.height)'],['ctx.fillText(lines[i],c.width/2,','ctx.fillText(lines[i],c.width/3,'],['ctx.measureText(t)','ctx.measureText(t,t)']]){const q=sourcePaint.replace(a,b);need(q!==sourcePaint,'actual native label source mutation');let fail=false;try{paintSites(q)}catch{fail=true}need(fail,'reject malformed physical source Canvas paint');negative++}
 let failed=false;try{scanPhysical(min.replace(hashPins[0],'0'.repeat(64)),'fixture.js')}catch{failed=true}need(failed,'reject altered compiled exact source pin');negative++;
 need(scanPhysical(raw+'\nfunction unrelated(a,b,c){a.render(b,c)}','fixture.js').length===2,'unrelated render ignored');positive++;
 console.log(JSON.stringify({positive,negative}))
}
const args=process.argv.slice(2);if(args[0]==='--selftest')selftest();else{need(args.length===2,'usage scan.mjs dist compiled-out');graph(resolve(args[0]),resolve(args[1]))}
