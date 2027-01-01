// Focused DAGE 4000 physical native source-site scanner – exact emitted source
// renderer / current lexical active model & owner map / native ray path.
import {parse} from 'acorn';import {parse as parseHTML} from 'parse5';
import {readFileSync,mkdirSync,writeFileSync,statSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';import {createHash} from 'node:crypto';import {buildSync} from 'esbuild';
const need=(x,m)=>{if(!x)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const entry='/simulations/equipment/08-06/review/index.html';
const child=n=>Object.entries(n).flatMap(([k,v])=>k==='loc'||k==='range'?[]:Array.isArray(v)?v.filter(q=>q&&typeof q.type==='string'):v&&typeof v.type==='string'?[v]:[]);
const fn=n=>['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(n.type);
const field=(n,k)=>n?.type==='MemberExpression'&&!n.computed&&n.property?.name===k;
const ident=n=>n?.type==='Identifier',id=n=>{need(ident(n),'exact lexical native identifier');return n.name};
const text=(src,n)=>src.slice(n.start,n.end);
const markers=['Photo-informed physical inspection model loaded','Original metric GLB loaded','legacy visual poses can be previewed.','Move dry tool for inspection','Hide teaching coupon','Loading selected model; previous view remains until available.'];
const marked=s=>markers.every(v=>s.includes(v));
function trueLiteral(n){return n?.type==='Literal'&&n.value===true||n?.type==='UnaryExpression'&&n.operator==='!'&&n.prefix===true&&n.end-n.start===2&&n.argument?.start===n.start+1&&n.argument?.type==='Literal'&&n.argument.value===0&&n.argument.raw==='0'}
function falseLiteral(n){return n?.type==='Literal'&&n.value===false||n?.type==='UnaryExpression'&&n.operator==='!'&&n.prefix===true&&n.end-n.start===2&&n.argument?.start===n.start+1&&n.argument?.type==='Literal'&&n.argument.value===1&&n.argument.raw==='1'}
function exactFilter(n){if(n?.type!=='CallExpression'||!field(n.callee,'filter')||!ident(n.callee.object)||n.arguments.length!==1)return null;const f=n.arguments[0];if(f?.type!=='ArrowFunctionExpression'||!f.expression||f.params.length!==1||!ident(f.params[0])||f.body?.type!=='CallExpression'||!ident(f.body.callee)||f.body.arguments.length!==1||!ident(f.body.arguments[0])||f.body.arguments[0].name!==f.params[0].name)return null;return {meshes:n.callee.object.name,visible:f.body.callee.name}}
function activeTraverse(n,meshes){if(n?.type!=='CallExpression'||!field(n.callee,'traverse')||!ident(n.callee.object)||n.arguments.length!==1)return null;const f=n.arguments[0];if(f?.type!=='ArrowFunctionExpression'||f.params.length!==1||!ident(f.params[0]))return null;const p=f.params[0].name,q=f.body?.type==='BlockStatement'&&f.body.body.length===1?f.body.body[0]:f.body;
 let pred,call;if(q?.type==='IfStatement'&&!q.alternate){pred=q.test;call=q.consequent.type==='ExpressionStatement'?q.consequent.expression:null}else{const z=q?.type==='ExpressionStatement'?q.expression:q;if(z?.type==='LogicalExpression'&&z.operator==='&&'){pred=z.left;call=z.right}}
 if(!field(pred,'isMesh')||pred.object?.name!==p||call?.type!=='CallExpression'||!field(call.callee,'push')||call.callee.object?.name!==meshes||call.arguments.length!==1||call.arguments[0]?.name!==p)return null;return n.callee.object.name}
function exactVisibility(n,variable){if(n.type!=='VariableDeclarator'||n.id?.name!==variable)return false;const f=n.init;if(f?.type!=='ArrowFunctionExpression'||f.params.length!==1||!ident(f.params[0])||f.body?.type!=='BlockStatement'||f.body.body.length!==2)return false;const [loop,last]=f.body.body;if(loop.type!=='ForStatement'||loop.init?.type!=='VariableDeclaration'||loop.init.declarations.length!==1||loop.init.declarations[0].init?.name!==f.params[0].name)return false;const v=loop.init.declarations[0].id.name,u=loop.update,body=loop.body.type==='BlockStatement'&&loop.body.body.length===1?loop.body.body[0]:loop.body;if(loop.test?.name!==v||u?.type!=='AssignmentExpression'||u.operator!=='='||u.left?.name!==v||!field(u.right,'parent')||u.right.object?.name!==v||body?.type!=='IfStatement'||body.alternate||body.test?.type!=='UnaryExpression'||body.test.operator!=='!'||!field(body.test.argument,'visible')||body.test.argument.object?.name!==v||body.consequent?.type!=='ReturnStatement'||!falseLiteral(body.consequent.argument)||last.type!=='ReturnStatement'||!trueLiteral(last.argument))return false;return true}
function frameParts(n){
 const flat=x=>x?.type==='BinaryExpression'&&x.operator==='+'?[...flat(x.left),...flat(x.right)]:[x];
 if(n?.type==='ArrowFunctionExpression'&&n.expression){const a=flat(n.body);if(a.length===9&&a.every((x,i)=>i%2===0?ident(x):x?.type==='Literal'&&x.value===':'))return a.filter((_,i)=>i%2===0).map(x=>x.name)}
 return null
}
function lexical(source,file){
 const ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true}),renders=[],rays=[];
 function walk(n,anc){
  const f=anc.slice().reverse().find(fn),outer=anc.slice().reverse().find(q=>fn(q)&&marked(text(source,q)));
  if(outer&&f&&f!==outer&&n.type==='CallExpression'){
   const b=text(source,f),parent=anc.at(-1);
   if(field(n.callee,'render')&&ident(n.callee.object)&&n.arguments.length===2&&n.arguments.every(ident)&&b.includes('.background')&&b.includes('.render('))renders.push({outer,f,n,renderer:id(n.callee.object),scene:id(n.arguments[0]),camera:id(n.arguments[1])});
   if(field(n.callee,'intersectObjects')&&ident(n.callee.object)&&n.arguments.length===2&&falseLiteral(n.arguments[1])&&parent?.type==='CallExpression'&&parent.arguments[0]===n&&ident(parent.arguments[1])){const z=exactFilter(n.arguments[0]);if(z)rays.push({outer,f,n,ray:id(n.callee.object),owners:id(parent.arguments[1]),...z})}
  }
  for(const c of child(n))walk(c,[...anc,n]);
 }
 walk(ast,[]);
 need(renders.length===1&&rays.length===1&&renders[0].outer===rays[0].outer,'exact one common lexical physical documentary render/ray');
 const render=renders[0],ray=rays[0],outer=render.outer,frames=[],worlds=[],controls=[],maps=[],traverses=[],visibility=[];
 function scope(n,anc){
  const f=anc.slice().reverse().find(fn),b=f?text(source,f):'';
  const frame=frameParts(n);if(frame)frames.push(frame);if(exactVisibility(n,ray.visible))visibility.push(ray.visible);
  if(n.type==='CallExpression'){
   if(field(n.callee,'add')&&ident(n.callee.object)&&n.arguments.length===1&&ident(n.arguments[0])&&b.includes('Loading selected model; previous view remains until available.'))worlds.push({world:id(n.callee.object),active:id(n.arguments[0])});
   const tr=activeTraverse(n,ray.meshes);if(tr&&b.includes('Loading selected model; previous view remains until available.'))traverses.push(tr);
   if(field(n.callee,'set')&&field(n.callee.object,'target')&&ident(n.callee.object.object)&&n.arguments.length===1&&n.arguments[0]?.type==='SpreadElement'&&field(n.arguments[0].argument,'target')&&ident(n.arguments[0].argument.object))controls.push(id(n.callee.object.object));
   if(field(n.callee,'clear')&&ident(n.callee.object)&&n.callee.object.name===ray.owners&&n.arguments.length===0&&b.includes('Loading selected model; previous view remains until available.'))maps.push(ray.owners);
  }
  for(const c of child(n))scope(c,[...anc,n]);
 }
 scope(outer,[]);
 const attachments=worlds.filter(w=>traverses.length===1&&w.active===traverses[0]);
 need(frames.length===1&&new Set(frames[0]).size===5&&attachments.length===1&&traverses.length===1&&visibility.length===1&&controls.length===3&&new Set(controls).size===1&&maps.length===1,'exact source frame-key five state variables, world attachment, controls and current owner Map');
 const [asset,view,stage,hook,seated]=frames[0],common={renderer:render.renderer,scene:render.scene,camera:render.camera,world:attachments[0].world,owners:ray.owners,active:attachments[0].active,asset,view,stage,hook,seated,meshes:ray.meshes,visible:ray.visible,controls:controls[0],ray:ray.ray,outerSha256:sha(text(source,outer))};
 need(new Set(Object.values(common).slice(0,-1)).size===Object.values(common).length-1,'distinct exact source lexical bindings');
 return [['render',render],['ray',ray]].map(([phase,q])=>({phase,file,bytes:Buffer.byteLength(source),sha256:sha(source),line:q.n.loc.start.line-1,column:q.n.loc.start.column,endLine:q.n.loc.end.line-1,endColumn:q.n.loc.end.column,call:text(source,q.n),functionSha256:sha(text(source,q.f)),...common}))
}
export function scanPhysical(source,file){return marked(source)?lexical(source,file):[]}
function graph(dist,out){
 const origin='http://physical-dage4000-build.invalid',files=new Map(),todo=[entry],roots=[];
 const local=(base,x)=>{if(!x||x.startsWith('data:')||x.startsWith('blob:'))return null;let u;try{u=new URL(x,origin+base)}catch{return null}if(u.origin!==origin||u.hash)return null;const p=u.pathname;if(!p.startsWith('/')||p.split('/').some(q=>q==='..'))return null;const file=join(dist,p.slice(1));try{if(!statSync(file).isFile())return null}catch{return null}return p};
 const html=readFileSync(join(dist,entry.slice(1)),'utf8');need(html.includes('Enhanced physical inspection model')&&html.includes('dage-doc-model'),'exact current physical route SSR');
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
 need(site.length===2&&site[0].phase==='render'&&site[1].phase==='ray'&&site[0].file===site[1].file&&site[0].file.startsWith('/_astro/'),'exact reachable current compiled physical site pair, not arbitrary duplicate source');
 mkdirSync(out,{recursive:true});for(const q of files.values()){const p=join(out,'raw',q.path.slice(1));mkdirSync(dirname(p),{recursive:true});writeFileSync(p,readFileSync(join(dist,q.path.slice(1))))}
 writeFileSync(join(out,'sites.json'),JSON.stringify(site,null,2)+'\n');
 writeFileSync(join(out,'compiled-manifest.json'),JSON.stringify({entry,roots:roots.slice().sort(),files:[...files.values()].sort((a,b)=>a.path.localeCompare(b.path))},null,2)+'\n');
}
function selftest(){
 let positive=0,negative=0;
 const p=readFileSync('src/lib/equipment/08-06/review-client.mjs','utf8'),m=buildSync({stdin:{contents:"import './src/lib/equipment/08-06/review-client.mjs';",resolveDir:process.cwd()},bundle:true,format:'esm',minify:true,target:'esnext',external:['three','three/*'],write:false}).outputFiles[0].text;
 for(const q of [p,m]){const z=scanPhysical(q,'fixture.js');need(z.length===2&&z.every(v=>v.active&&v.owners&&v.stage&&v.hook&&v.seated&&v.meshes&&v.visible),'exact raw/minifier physical lexical source site');positive++}
 for(const [a,b]of [['intersectObjects(activeMeshes.filter(m=>visibleSource(m)),false)','intersectObjects(activeMeshes.filter(m=>visibleSource(m)),true)'],['intersectObjects(activeMeshes.filter(m=>visibleSource(m)),false)','intersectObjects(activeMeshes.filter(m=>visibleSource(m)),0)'],['activeMeshes.filter(m=>visibleSource(m))','activeMeshes.filter(m=>Boolean(m))'],['if(!v.visible)return false','if(!v.visible)return true'],['activeMeshes.push(o)','activeMeshes.push(active)'],['pickFrontmost(ray.intersectObjects(activeMeshes.filter(m=>visibleSource(m)),false),ownerSet)','pickFrontmost(ray.intersectObjects(activeMeshes.filter(m=>visibleSource(m)),false),new Map())'],['world.add(active)','world.add(world)'],["asset+':'+view+':'+stageChoice+':'+hookDown+':'+seated","asset+':'+view+':'+stageChoice+':'+hookDown"],['controls.target.set(...p.target)','controls.target.set(...p.position)'],["ownerSet.clear();","new Map().clear();"],['r.render(scene,camera);','r.render(scene,camera);r.render(scene,camera);']]){
  const q=p.replace(a,b);need(q!==p,'actual source scanner mutation');let failed=false;try{scanPhysical(q,'fixture.js')}catch{failed=true}
  need(failed,'forged source lexical binding rejected');negative++
 }
 const z=scanPhysical(p+"\nfunction unrelated(a,b,c){a.render(b,c)}", 'fixture.js');need(z.length===2,'foreign renderer cannot join source lexical proof');positive++;
 console.log(JSON.stringify({positive,negative}))
}
const args=process.argv.slice(2);if(args[0]==='--selftest')selftest();else{need(args.length===2,'usage scan.mjs dist compiled-out');graph(resolve(args[0]),resolve(args[1]))}
