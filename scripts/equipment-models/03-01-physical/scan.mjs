// Focused BJD native source-site scanner: current inert documentary
// orthographic renderer, active source root and actual first visible ray.
import {parse} from 'acorn';import {parse as parseHTML} from 'parse5';
import {readFileSync,mkdirSync,writeFileSync,statSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';import {createHash} from 'node:crypto';import {buildSync} from 'esbuild';
const need=(q,m)=>{if(!q)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const entry='/simulations/equipment/03-01/review/index.html';
const children=n=>Object.entries(n).flatMap(([k,v])=>k==='loc'?[]:Array.isArray(v)?v.filter(q=>q&&typeof q.type==='string'):v&&typeof v.type==='string'?[v]:[]);
const fn=n=>['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(n?.type);
const isId=n=>n?.type==='Identifier',id=n=>{need(isId(n),'exact source lexical identifier');return n.name};
const eqId=(n,k)=>isId(n)&&n.name===k,field=(n,k)=>n?.type==='MemberExpression'&&!n.computed&&n.property?.name===k;
const lit=(n,v)=>n?.type==='Literal'&&n.value===v;
const text=(s,n)=>s.slice(n.start,n.end);
const trueLit=n=>lit(n,true)||n?.type==='UnaryExpression'&&n.operator==='!'&&n.prefix===true&&lit(n.argument,0)&&n.end-n.start===2&&n.argument.raw==='0';
const falseLit=n=>lit(n,false)||n?.type==='UnaryExpression'&&n.operator==='!'&&n.prefix===true&&lit(n.argument,1)&&n.end-n.start===2&&n.argument.raw==='1';
const prop=(o,k)=>o?.type==='ObjectExpression'?o.properties.find(p=>p.type==='Property'&&!p.computed&&(p.key.name===k||p.key.value===k))?.value:null;
const keys=o=>o?.type==='ObjectExpression'?o.properties.map(p=>p.key?.name??p.key?.value):[];
const hasKeys=(o,ks)=>keys(o).length===ks.length&&ks.every(k=>keys(o).includes(k));
const call=(n,k)=>n?.type==='CallExpression'&&field(n.callee,k);
const markers=['Viewport changed; waiting for current frame.','Viewport changed; no current frame.','Rendering unavailable: ','Open dry display; inferred hinge and holder layout.','Original geometry shown without alterations or motion.','Select a visible part.'];
const marked=s=>markers.every(v=>s.includes(v));
function flatten(ast){const out=[];function visit(n,a){out.push({n,a});for(const x of children(n))visit(x,[...a,n])}visit(ast,[]);return out}
function only(a,m){need(a.length===1,m);return a[0]}
function ancestorFilter(f,active){
 if(f?.type!=='ArrowFunctionExpression'||f.params.length!==1||!isId(f.params[0])||f.body?.type!=='BlockStatement'||f.body.body.length!==2)return false;
 const [loop,finish]=f.body.body;
 if(loop.type!=='ForStatement'||loop.init?.type!=='VariableDeclaration'||loop.init.declarations.length!==1||finish.type!=='ReturnStatement'||!falseLit(finish.argument))return false;
 const d=loop.init.declarations[0],p=d.id?.name,init=d.init,u=loop.update;
 if(!isId(d.id)||!field(init,'object')||!eqId(init.object,f.params[0].name)||!eqId(loop.test,p)||u?.type!=='AssignmentExpression'||u.operator!=='='||!eqId(u.left,p)||!field(u.right,'parent')||!eqId(u.right.object,p))return false;
 const body=loop.body;if(body.type!=='BlockStatement'||body.body.length!==2)return false;
 const [vis,root]=body.body;
 if(vis.type!=='IfStatement'||vis.alternate||vis.test?.type!=='UnaryExpression'||vis.test.operator!=='!'||!field(vis.test.argument,'visible')||!eqId(vis.test.argument.object,p)||vis.consequent?.type!=='ReturnStatement'||!falseLit(vis.consequent.argument))return false;
 return root.type==='IfStatement'&&!root.alternate&&root.test?.type==='BinaryExpression'&&['===','=='].includes(root.test.operator)&&((eqId(root.test.left,p)&&eqId(root.test.right,active))||(eqId(root.test.right,p)&&eqId(root.test.left,active)))&&root.consequent?.type==='ReturnStatement'&&trueLit(root.consequent.argument)
}
function scan(source,file){
 const ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true}),A=flatten(ast),N=A.map(q=>q.n);
 // Identify the call's nearest actual lexical function, not any outer bundle.
 const renders=A.filter(q=>{if(!call(q.n,'render')||q.n.arguments.length!==2||!q.n.arguments.every(isId)||!isId(q.n.callee.object))return false;const f=q.a.slice().reverse().find(fn);return !!f&&markers.slice(0,3).every(v=>text(source,f).includes(v))});
 const rrow=only(renders,'one exact source renderer draw call'),rr=rrow.n,draw=rrow.a.slice().reverse().find(fn),renderer=id(rr.callee.object),scene=id(rr.arguments[0]),camera=id(rr.arguments[1]);
 const rays=[];
 for(const q of A){const n=q.n;if(!call(n,'find')||n.arguments.length!==1)continue;const r=n.callee.object;if(!call(r,'intersectObject')||!isId(r.callee.object)||r.arguments.length!==2||!isId(r.arguments[0])||!trueLit(r.arguments[1]))continue;const active=id(r.arguments[0]);if(!ancestorFilter(n.arguments[0],active))continue;const f=q.a.slice().reverse().find(fn);if(!f||!text(source,f).includes('documentary-cover')||!text(source,f).includes('Selected: '))continue;rays.push({r,find:n,f,active,ray:id(r.callee.object)})}
 const R=only(rays,'exact one current native recursive first-visible owner ray');const {active,ray}=R;
 const setCamera=A.filter(q=>call(q.n,'setFromCamera')&&eqId(q.n.callee.object,ray)&&q.n.arguments.length===2&&eqId(q.n.arguments[1],camera)&&q.a.slice().reverse().find(fn)===R.f);
 need(setCamera.length===1,'same exact current source ray and native renderer camera');
 const witnesses=N.filter(n=>n.type==='ObjectExpression'&&hasKeys(n,['box','asset','view','serial','camera','projection','source'])&&isId(prop(n,'asset'))&&isId(prop(n,'view'))&&field(prop(n,'source'),'uuid')&&eqId(prop(n,'source').object,active));
 const witness=only(witnesses,'exact current source frame witness and active UUID'),asset=id(prop(witness,'asset')),view=id(prop(witness,'view'));
 const opened=id(only(N.filter(n=>n.type==='ConditionalExpression'&&lit(n.consequent,markers[3])&&lit(n.alternate,'Closed dry display; no operation available.')&&isId(n.test)),'exact documentary cover display state').test);
 const poses=N.filter(n=>n.type==='AssignmentExpression'&&n.operator==='='&&isId(n.left)&&hasKeys(n.right,['start','from','to','target'])&&prop(n.right,'start')?.type==='CallExpression'&&field(prop(n.right,'start').callee,'now')&&eqId(prop(n.right,'start').callee.object,'performance'));
 const pose=id(only(poses,'exact documentary cover motion state').left);
 const rootSet=N.filter(n=>call(n,'set')&&n.arguments.length===2&&lit(n.arguments[0],'physical')&&field(n.arguments[1],'root')&&isId(n.arguments[1].object)&&isId(n.callee.object));
 const rootInit=only(rootSet,'exact source physical root Map binding'),roots=id(rootInit.callee.object),physical=id(rootInit.arguments[1].object);
 need(N.filter(n=>n.type==='VariableDeclarator'&&eqId(n.id,roots)&&n.init?.type==='NewExpression'&&eqId(n.init.callee,'Map')&&n.init.arguments.length===0).length===1,'source root Map declaration');
 for(const name of ['original','installed'])need(N.filter(n=>call(n,'set')&&eqId(n.callee.object,roots)&&n.arguments.length===2&&lit(n.arguments[0],name)&&isId(n.arguments[1])).length===1,'exact original source root Map member '+name);
 need(N.filter(n=>n.type==='AssignmentExpression'&&eqId(n.left,active)&&n.operator==='='&&field(n.right,'root')&&eqId(n.right.object,physical)).length===1,'exact source initial active physical root');
 need(N.filter(n=>n.type==='AssignmentExpression'&&eqId(n.left,active)&&n.operator==='='&&call(n.right,'get')&&eqId(n.right.callee.object,roots)&&n.right.arguments.length===1&&isId(n.right.arguments[0])).length===1,'exact source mode root selection');
 const attached=N.filter(n=>n.type==='ForOfStatement'&&eqId(n.right,roots)&&n.left?.type==='VariableDeclaration'&&n.left.declarations.length===1&&n.left.declarations[0].id?.type==='ArrayPattern'&&n.left.declarations[0].id.elements.length===2&&n.left.declarations[0].id.elements.every(isId));
 const attach=only(attached.filter(n=>{const [k,o]=n.left.declarations[0].id.elements.map(id),inside=flatten(n.body).map(q=>q.n);return inside.some(x=>call(x,'add')&&eqId(x.callee.object,scene)&&x.arguments.length===1&&eqId(x.arguments[0],o))&&inside.some(x=>x.type==='AssignmentExpression'&&field(x.left,'visible')&&eqId(x.left.object,o)&&x.right?.type==='BinaryExpression'&&['===','=='].includes(x.right.operator)&&((eqId(x.right.left,k)&&lit(x.right.right,'physical'))||(eqId(x.right.right,k)&&lit(x.right.left,'physical'))))}),'exact source scene root attachment and physical initial visibility');
 need(attach,'exact current source roots attached');
 const rayScope=flatten(R.f).map(q=>q.n);
 const hitDecl=only(rayScope.filter(n=>n.type==='VariableDeclarator'&&n.init===R.find&&isId(n.id)),'exact chosen native frontmost source hit variable'),hit=id(hitDecl.id);
 need(rayScope.filter(n=>call(n,'action')&&eqId(n.callee.object,physical)&&n.arguments.length===1&&field(n.arguments[0],'object')&&eqId(n.arguments[0].object,hit)).length===1,'exact physical native chosen owner action');
 const controls=only(N.filter(n=>call(n,'fromArray')&&field(n.callee.object,'target')&&isId(n.callee.object.object)&&n.arguments.length===1&&field(n.arguments[0],'t')&&isId(n.arguments[0].object)),'exact source named camera target').callee.object.object.name;
 const sourceCamera=only(N.filter(n=>call(n,'fromArray')&&field(n.callee.object,'position')&&eqId(n.callee.object.object,camera)&&n.arguments.length===1&&field(n.arguments[0],'p')),'exact source named camera position');
 need(sourceCamera,'exact current source camera position');
 // Bind runtime dynamic native Fetch to the exact frozen two-asset source
 // registry and the source parameter-driven lookup, not another fetch site.
 const wanted={original:{url:'/equipment/03-01/bjd-1800-witness.glb',length:474016,sha:'a249afcf5cb5c7ad90d58d2efc2847404da54ebce53e496b0765f1e6c329074a'},installed:{url:'/simulations/crystal-palace/working-models/03-01.glb.gz',length:121128,sha:'24620179c794fac6f86a7dd28abc392600f6ab70ef908f83328c315a179bcd55',rawLength:596040,raw:'e4b043e9e0d310fad0efc003ec83bbc0284ca17e6e89c0024462e56be46b42c1'}};
 const registries=N.filter(n=>n.type==='VariableDeclarator'&&isId(n.id)&&hasKeys(n.init,Object.keys(wanted))&&Object.entries(wanted).every(([k,v])=>{const o=prop(n.init,k);return hasKeys(o,Object.keys(v))&&Object.entries(v).every(([a,b])=>lit(prop(o,a),b))}));
 const pinRegistry=id(only(registries,'exact original+installed source Fetch literal registry').id);
 const fetches=A.filter(q=>{const n=q.n,f=q.a.slice().reverse().find(fn);
  if(n.type!=='CallExpression'||!eqId(n.callee,'fetch')||n.arguments.length!==1||!field(n.arguments[0],'url')||!isId(n.arguments[0].object)||q.a.at(-1)?.type!=='AwaitExpression'||!f||f.params.length!==1||!isId(f.params[0]))return false;
  const v=n.arguments[0].object.name,p=f.params[0].name;
  return flatten(f).some(({n:x})=>x.type==='VariableDeclarator'&&eqId(x.id,v)&&x.init?.type==='MemberExpression'&&x.init.computed&&eqId(x.init.object,pinRegistry)&&eqId(x.init.property,p))
 });
 const fetched=only(fetches,'exact source parameter-driven native original asset Fetch').n;
 const assetFetch={line:fetched.loc.start.line-1,column:fetched.loc.start.column,endLine:fetched.loc.end.line-1,endColumn:fetched.loc.end.column,call:text(source,fetched)};
 const common={renderer,scene,camera,active,roots,asset,view,opened,pose,physical,controls,ray};
 need(new Set(Object.values(common)).size===Object.values(common).length,'distinct exact current lexical source variables');
 return [['render',rr,draw],['ray',R.r,R.f]].map(([phase,n,f])=>({phase,file,bytes:Buffer.byteLength(source),sha256:sha(source),line:n.loc.start.line-1,column:n.loc.start.column,endLine:n.loc.end.line-1,endColumn:n.loc.end.column,call:text(source,n),functionSha256:sha(text(source,f)),...common,assetFetch}))
}
export const scanPhysical=(source,file)=>marked(source)?scan(source,file):[];
function graph(dist,out){
 const origin='http://physical-bjd1800-build.invalid',files=new Map(),todo=[entry],roots=[];
 const local=(base,x)=>{if(!x||x.startsWith('data:')||x.startsWith('blob:'))return null;let u;try{u=new URL(x,origin+base)}catch{return null}if(u.origin!==origin||u.hash)return null;const path=u.pathname;if(!path.startsWith('/')||path.split('/').includes('..'))return null;try{if(!statSync(join(dist,path.slice(1))).isFile())return null}catch{return null}return path};
 const html=readFileSync(join(dist,entry.slice(1)),'utf8');need(html.includes('bjd-canvas')&&html.includes('Photo-informed documentary model')&&html.includes('data-bts-preserve-backdrop'),'exact current source review SSR document');
 mkdirSync(out,{recursive:true});
 const keep=(path,raw)=>{const p=join(out,'raw',path.slice(1));mkdirSync(dirname(p),{recursive:true});writeFileSync(p,raw)};
 keep(entry,Buffer.from(html,'utf8'));
 const doc=parseHTML(html);function visitHTML(n){const a=Object.fromEntries((n.attrs||[]).map(q=>[q.name,q.value]));if(n.tagName==='script'&&a.src){const p=local(entry,a.src);if(p){roots.push(p);todo.push(p)}}if(n.tagName==='link'&&String(a.rel||'').split(/\s+/).includes('modulepreload')&&a.href){const p=local(entry,a.href);if(p){roots.push(p);todo.push(p)}}for(const c of n.childNodes||[])visitHTML(c)}visitHTML(doc);
 need(roots.length,'actual compiled current document script roots');const r=[...new Set(roots)];const site=[];const errors=[];
 while(todo.length){const path=todo.shift();if(files.has(path))continue;const raw=readFileSync(join(dist,path.slice(1))),s=raw.toString('utf8'),edges=[];keep(path,raw);
  if(path===entry)edges.push(...r);else if(/\.m?js$/.test(path)){let ast;try{ast=parse(s,{ecmaVersion:'latest',sourceType:'module'})}catch{ast=parse(s,{ecmaVersion:'latest',sourceType:'script'})}
   function visit(n){if((['ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration'].includes(n.type)&&n.source?.type==='Literal')||(n.type==='ImportExpression'&&n.source?.type==='Literal')){const p=local(path,n.source.value);if(p&&/\.m?js$/.test(p))edges.push(p)}for(const c of children(n))visit(c)}visit(ast);
   try{site.push(...scanPhysical(s,path))}catch(e){errors.push({path,error:String(e)})}}
  files.set(path,{path,bytes:raw.length,sha256:sha(raw),edges:[...new Set(edges)].sort()});todo.push(...edges)}
 writeFileSync(join(out,'compiled-manifest.json'),JSON.stringify({entry,roots:r.sort(),files:[...files.values()].sort((a,b)=>a.path.localeCompare(b.path))},null,2)+'\n');
 writeFileSync(join(out,'sites.json'),JSON.stringify(site,null,2)+'\n');
 if(errors.length)writeFileSync(join(out,'scan-errors.json'),JSON.stringify(errors,null,2)+'\n');
 need(errors.length===0&&site.length===2&&site[0].phase==='render'&&site[1].phase==='ray'&&site[0].file===site[1].file&&site[0].file.startsWith('/_astro/'),'exact one reachable current compiled physical renderer and ray pair')
}
function selftest(){
 let positive=0,negative=0;
 const p=readFileSync('src/lib/equipment/03-01/physical-client.mjs','utf8'),m=buildSync({stdin:{contents:"import './src/lib/equipment/03-01/physical-client.mjs';",resolveDir:process.cwd()},bundle:true,format:'esm',minify:true,target:'esnext',external:['three','three/*'],write:false}).outputFiles[0].text;
 for(const q of [p,m]){const z=scanPhysical(q,'fixture.js');need(z.length===2&&z.every(v=>v.active&&v.roots&&v.opened&&v.pose&&v.physical),'exact raw and actual esbuild minified lexical source proof');positive++}
 const mutants=[['intersectObject(active,true)','intersectObject(active,false)'],['intersectObject(active,true)','intersectObjects(active,true)'],['if(!p.visible)return false','if(!p.visible)return true'],['if(p===active)return true','if(p===scene)return true'],['source:active.uuid','source:scene.uuid'],['renderer.render(scene,camera);','renderer.render(scene,camera);renderer.render(scene,camera);'],["roots.set('physical',physical.root)","roots.set('physical',original)"],["roots.set('original',original)","roots.set('foreign',original)"],['active=roots.get(mode)','active=scene'],['orbit.target.fromArray(q.t)','orbit.target.fromArray(q.p)'],['),camera);\n const h=ray.intersectObject','),scene);\n const h=ray.intersectObject'],['physical.action(h.object)','physical.action(active)'],['pose={start:performance.now(),from:','pose={start:performance.now(),other:'],['fetch(q.url)','fetch(q.sha)'],['/equipment/03-01/bjd-1800-witness.glb','/equipment/03-01/foreign.glb'],['length:474016','length:474015']];
 for(const [a,b]of mutants){const q=p.replace(a,b);need(q!==p,'real source scanner mutation');let failed=false;try{scanPhysical(q,'fixture.js')}catch{failed=true}need(failed,'forged source lexical current binding rejected: '+a);negative++}
 const z=scanPhysical(p+'\nfunction unrelated(a,b,c){a.render(b,c)}','fixture.js');need(z.length===2,'foreign renderer cannot join source lexical proof');positive++;
 console.log(JSON.stringify({positive,negative}))
}
const argv=process.argv.slice(2);if(argv[0]==='--selftest')selftest();else{need(argv.length===2,'usage scan.mjs dist compiled-out');graph(resolve(argv[0]),resolve(argv[1]))}
