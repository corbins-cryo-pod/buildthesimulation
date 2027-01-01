// Labcoter 2 V2 focused compiled source scanner, actual renderer and gesture ray
// sites, current label measurement/paint and exact parameterized asset fetch.
import {parse} from 'acorn';import {parse as parseHTML} from 'parse5';
import {readFileSync,mkdirSync,writeFileSync,statSync,mkdtempSync,rmSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';import {tmpdir} from 'node:os';import {createHash} from 'node:crypto';import {buildSync} from 'esbuild';
const need=(x,m)=>{if(!x)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
const entry='/simulations/equipment/03-08/review/index.html';
const children=n=>Object.entries(n).flatMap(([k,v])=>k==='loc'?[]:Array.isArray(v)?v.filter(q=>q&&typeof q.type==='string'):v&&typeof v.type==='string'?[v]:[]);
const fn=n=>['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(n?.type),isId=n=>n?.type==='Identifier',id=n=>{need(isId(n),'exact source lexical identifier');return n.name},eqId=(n,k)=>isId(n)&&n.name===k;
const field=(n,k)=>n?.type==='MemberExpression'&&!n.computed&&n.property?.name===k,lit=(n,v)=>n?.type==='Literal'&&n.value===v;
const trueLit=n=>lit(n,true)||n?.type==='UnaryExpression'&&n.operator==='!'&&n.prefix&&lit(n.argument,0)&&n.argument.raw==='0';
const falseLit=n=>lit(n,false)||n?.type==='UnaryExpression'&&n.operator==='!'&&n.prefix&&lit(n.argument,1)&&n.argument.raw==='1';
const text=(s,n)=>s.slice(n.start,n.end),prop=(o,k)=>o?.type==='ObjectExpression'?o.properties.find(p=>p.type==='Property'&&!p.computed&&(p.key.name===k||p.key.value===k))?.value:null;
const keys=o=>o?.type==='ObjectExpression'?o.properties.map(p=>p.key?.name??p.key?.value):[],hasKeys=(o,ks)=>keys(o).length===ks.length&&ks.every(k=>keys(o).includes(k));
const call=(n,k)=>n?.type==='CallExpression'&&field(n.callee,k),flat=n=>flatten(n).map(q=>q.n);
function flatten(ast){const out=[];function visit(n,a){out.push({n,a});for(const x of children(n))visit(x,[...a,n])}visit(ast,[]);return out}
function only(a,m){need(a.length===1,m+' ('+a.length+')');return a[0]}
const nearest=q=>q.a.slice().reverse().find(fn),loc=(s,n,f)=>({line:n.loc.start.line-1,column:n.loc.start.column,endLine:n.loc.end.line-1,endColumn:n.loc.end.column,call:text(s,n),functionSha256:sha(text(s,f))});
const markers=['Viewport changed; waiting for verified frame.','Viewport changed; no current frame.','Rendering unavailable: ','Immutable reference mesh, not a manufacturer measurement.','Select a visible component.','Photo-informed dry reconstruction','Pinned physical legend face not loaded'];
const marked=s=>markers.every(v=>s.includes(v));
function ancestorFilter(f,active){if(f?.type!=='ArrowFunctionExpression'||f.params.length!==1||!isId(f.params[0])||f.body?.type!=='BlockStatement'||f.body.body.length!==2)return false;
 const [loop,finish]=f.body.body;if(loop.type!=='ForStatement'||loop.init?.type!=='VariableDeclaration'||loop.init.declarations.length!==1||finish.type!=='ReturnStatement'||!falseLit(finish.argument))return false;
 const d=loop.init.declarations[0],p=d.id?.name,init=d.init,u=loop.update;if(!isId(d.id)||!field(init,'object')||!eqId(init.object,f.params[0].name)||!eqId(loop.test,p)||u?.type!=='AssignmentExpression'||u.operator!=='='||!eqId(u.left,p)||!field(u.right,'parent')||!eqId(u.right.object,p))return false;
 const body=loop.body;if(body.type!=='BlockStatement'||body.body.length!==2)return false;const [vis,root]=body.body;
 if(vis.type!=='IfStatement'||vis.alternate||vis.test?.type!=='UnaryExpression'||vis.test.operator!=='!'||!field(vis.test.argument,'visible')||!eqId(vis.test.argument.object,p)||vis.consequent?.type!=='ReturnStatement'||!falseLit(vis.consequent.argument))return false;
 return root.type==='IfStatement'&&!root.alternate&&root.test?.type==='BinaryExpression'&&['===','=='].includes(root.test.operator)&&((eqId(root.test.left,p)&&eqId(root.test.right,active))||(eqId(root.test.right,p)&&eqId(root.test.left,active)))&&root.consequent?.type==='ReturnStatement'&&trueLit(root.consequent.argument)}
function findPicker(N,name){const d=only(N.filter(n=>n.type==='VariableDeclarator'&&eqId(n.id,name)&&fn(n.init)),'exact source pickVisible declaration');const f=d.init;need(f.params.length===2&&f.params.every(isId),'exact source pickVisible parameters');const [ray,root]=f.params.map(id);const hit=only(flat(f).filter(n=>call(n,'find')&&n.arguments.length===1&&call(n.callee.object,'intersectObject')&&eqId(n.callee.object.callee.object,ray)&&n.callee.object.arguments.length===2&&eqId(n.callee.object.arguments[0],root)&&trueLit(n.callee.object.arguments[1])&&ancestorFilter(n.arguments[0],root)),'exact native recursive visible-owner source ray');need(f.body===hit||f.body?.type==='BlockStatement'&&f.body.body.length===1&&f.body.body[0].type==='ReturnStatement'&&f.body.body[0].argument===hit,'exact source first visible result returned');return f}
// Source URL admission uses lexical bindings, not a name search. The
// current public witness URL must resolve browser-native URL/window and
// the captured immutable local URL even through a preload callback.
function patternNames(n){
 if(!n)return [];
 if(n.type==='Identifier')return [n.name];
 if(n.type==='RestElement')return patternNames(n.argument);
 if(n.type==='AssignmentPattern')return patternNames(n.left);
 if(n.type==='ArrayPattern')return n.elements.flatMap(patternNames);
 if(n.type==='ObjectPattern')return n.properties.flatMap(p=>patternNames(p.type==='RestElement'?p.argument:p.value));
 return [];
}
function visibleBindings(A,target,name){
 const chain=new Set([...target.a,target.n]);const found=[];
 const add=(p,scope,n)=>{if(scope&&chain.has(scope)&&patternNames(p).includes(name))found.push({n,scope})};
 const lexical=q=>q.a.slice().reverse().find(n=>['Program','BlockStatement','StaticBlock','SwitchStatement','ForStatement','ForInStatement','ForOfStatement'].includes(n.type));
 const functionScope=q=>q.a.slice().reverse().find(n=>fn(n)||n.type==='Program');
 for(const q of A){const n=q.n;
  if(n.type==='VariableDeclarator'){const d=q.a.at(-1);add(n.id,d?.kind==='var'?functionScope(q):lexical(q),n)}
  if(n.type==='FunctionDeclaration'||n.type==='ClassDeclaration')add(n.id,lexical(q),n);
  if(n.type==='FunctionExpression'||n.type==='ClassExpression')add(n.id,n,n);
  if(fn(n))for(const p of n.params)add(p,n,n);
  if(n.type==='CatchClause')add(n.param,n,n);
  if(['ImportSpecifier','ImportDefaultSpecifier','ImportNamespaceSpecifier'].includes(n.type))add(n.local,q.a.find(v=>v.type==='Program'),n);
 }
 return found;
}
function changesBinding(n,name){
 if(n.type==='AssignmentExpression')return patternNames(n.left).includes(name);
 if(n.type==='UpdateExpression')return patternNames(n.argument).includes(name);
 if((n.type==='ForInStatement'||n.type==='ForOfStatement')&&n.left?.type!=='VariableDeclaration')return patternNames(n.left).includes(name);
 return false;
}
const wanted={direct:{url:'/equipment/03-08/labcoter2.glb',bytes:402212,sha:'de0f2da10e15062fd5e8ca7f14ec7d96df51873e15ec18f2476261f5adffd3e4'},history:{url:'/simulations/crystal-palace/working-models/03-08.glb.gz',bytes:39754,sha:'bc7521397c344e2f05bf990d8a970b1cc11b3e312f4c96918de9e1a0210ad63a',rawBytes:102080,rawSha:'fc2e42f3925560989a039987925cc20ddfdc9c043ccc1247c70729f45ffb76a6'}};
const witnessPath='/equipment/03-08/witness.mjs',witnessSha='103c2e0414e952b7c86639e2679b72bceec9a6d0534239ff7586ca6e47336853';
function pins(N,name){need(N.filter(n=>n.type==='VariableDeclarator'&&eqId(n.id,name)&&hasKeys(n.init,Object.keys(wanted))&&Object.entries(wanted).every(([k,v])=>{const o=prop(n.init,k);return hasKeys(o,Object.keys(v))&&Object.entries(v).every(([a,b])=>lit(prop(o,a),b))})).length===1,'exact original/historical source pin registry')}
// Actual retained Three r182 production core CanvasTexture and Texture class
// structure. Filename and export aliases may shift when another route changes
// the graph; bind the current reachable vendor bytes, exact export, and both
// known class structures, not a substring or a stale PVD filename alone.
const CANVAS_REFERENCE={path:'/_astro/three.core.NlUKceL7.js',bytes:375414,sha256:'892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d',exported:'d9',definition:'wf',parent:'ot',canvasShape:'bdb96a1c63287537ba662ed192db8f1812b620a8d1d9e463be40fcbcd80edcfe',baseShape:'23d46e89b20708b5c99d926a2331c2d81a8e335be95dd6de2aa499bac31ef71f'};
function canonicalClass(n,parent=null,key=null){if(Array.isArray(n))return n.map(v=>canonicalClass(v,parent,key));if(n===null||typeof n!=='object')return typeof n==='bigint'?String(n):n;const o={};for(const k of Object.keys(n).sort()){if(['start','end','loc','raw','range'].includes(k))continue;if(n.type==='Identifier'&&k==='name'){const preserve=parent&&((['Property','MethodDefinition','PropertyDefinition'].includes(parent.type)&&key==='key'&&!parent.computed)||(parent.type==='MemberExpression'&&key==='property'&&!parent.computed));o[k]=preserve?n[k]:'$';continue}o[k]=canonicalClass(n[k],n,k)}return o}
const classShape=n=>sha(JSON.stringify(canonicalClass(n)));
const vendorCache=new Map();
function vendorCanvas(dep,exported){
 if(!dep||!/^\/_astro\/three\.core\.[A-Za-z0-9_-]+\.js$/.test(dep.path)||dep.raw.length<300000||dep.raw.length>550000||typeof exported!=='string')return null;
 const digest=sha(dep.raw),cache=dep.path+':'+digest+':'+exported;if(vendorCache.has(cache))return vendorCache.get(cache);
 const src=dep.raw.toString('utf8'),ast=parse(src,{ecmaVersion:'latest',sourceType:'module',locations:true});
 const ex=ast.body.filter(n=>n.type==='ExportNamedDeclaration'&&n.source===null).flatMap(n=>n.specifiers).filter(s=>s.exported?.name===exported);if(ex.length!==1||!isId(ex[0].local))return null;
 const k=ast.body.find(n=>n.type==='ClassDeclaration'&&eqId(n.id,ex[0].local.name));if(!k||!isId(k.superClass))return null;
 const baseClass=ast.body.find(n=>n.type==='ClassDeclaration'&&eqId(n.id,k.superClass.name));if(!baseClass||classShape(k)!==CANVAS_REFERENCE.canvasShape||classShape(baseClass)!==CANVAS_REFERENCE.baseShape)return null;
 const C=only(k.body.body.filter(n=>n.type==='MethodDefinition'&&n.kind==='constructor'),'exact current native CanvasTexture constructor').value;
 need(C.params.length===9&&C.params.every(isId)&&C.body.body.length===1&&C.body.body[0].type==='ExpressionStatement','exact native CanvasTexture constructor arity/body');const seq=C.body.body[0].expression;need(seq.type==='SequenceExpression'&&seq.expressions.length===3,'exact native CanvasTexture constructor assignment roster');const [base,flag,update]=seq.expressions;need(base.type==='CallExpression'&&base.callee.type==='Super'&&base.arguments.length===C.params.length&&base.arguments.every((n,i)=>eqId(n,C.params[i].name)),'exact native CanvasTexture base Texture constructor');for(const [n,key]of [[flag,'isCanvasTexture'],[update,'needsUpdate']])need(n.type==='AssignmentExpression'&&n.operator==='='&&field(n.left,key)&&n.left.object.type==='ThisExpression'&&trueLit(n.right),'exact native CanvasTexture '+key);
 const proof={path:dep.path,bytes:dep.raw.length,sha256:digest,exported,definition:k.id.name,parent:k.superClass.name,constructor:loc(src,k,C),canvasShape:CANVAS_REFERENCE.canvasShape,baseShape:CANVAS_REFERENCE.baseShape,referenceVendorSHA256:CANVAS_REFERENCE.sha256};vendorCache.set(cache,proof);return proof;
}
function canvasConstructor(ast,n,resolveImport){
 if(n?.type!=='NewExpression'||n.arguments.length!==1||!isId(n.arguments[0]))return null;
 const imports=ast.body.filter(d=>d.type==='ImportDeclaration');
 if(field(n.callee,'CanvasTexture')&&isId(n.callee.object)&&!resolveImport){
  const v=imports.flatMap(d=>d.source.value==='three'?d.specifiers:[]).filter(s=>s.type==='ImportNamespaceSpecifier'&&eqId(s.local,n.callee.object.name));
  return v.length===1?{kind:'exact-source-three-namespace',local:n.callee.object.name}:null;
 }
 if(!isId(n.callee))return null;
 const v=imports.flatMap(d=>d.specifiers.filter(s=>s.type==='ImportSpecifier'&&eqId(s.local,n.callee.name)).map(s=>({s,d})));
 if(v.length!==1)return null;
 const {s,d}=v[0];
 if(!resolveImport)return d.source.value==='three'&&s.imported.name==='CanvasTexture'?{kind:'exact-source-three-named',local:s.local.name}:null;
 const dep=resolveImport(d.source.value),proof=vendorCanvas(dep,s.imported.name);
 return proof?{kind:'exact-production-pinned-three-canvas-texture',local:s.local.name,...proof}:null;
}
function paintRecipe(A,D,detail,source,dSource,q,resolveImport){
 const n=q.n,arrow=nearest(q);
 if(!call(n,'fillText')||n.arguments.length!==4||!isId(n.callee.object)||!arrow||arrow.params.length!==2||!arrow.params.every(isId))return null;
 const ctx=n.callee.object.name,[txt,ii]=arrow.params.map(id),loop=q.a.slice().reverse().find(a=>call(a,'forEach')&&a.arguments.length===1&&a.arguments[0]===arrow&&isId(a.callee.object));
 if(!loop)return null;const lines=loop.callee.object.name;
 if(!eqId(n.arguments[0],txt))return null;
 for(const f of q.a.slice().reverse().filter(x=>fn(x)&&text(dSource,x).includes('Twentieth Century')&&text(dSource,x).includes('1024'))){
  const N=flat(f),contexts=N.filter(v=>v.type==='VariableDeclarator'&&eqId(v.id,ctx)&&call(v.init,'getContext')&&isId(v.init.callee.object)&&v.init.arguments.length===1&&lit(v.init.arguments[0],'2d'));
  if(contexts.length!==1)continue;const canvas=id(contexts[0].init.callee.object);
  const create=N.filter(v=>v.type==='VariableDeclarator'&&eqId(v.id,canvas)&&call(v.init,'createElement')&&eqId(v.init.callee.object,'document')&&v.init.arguments.length===1&&lit(v.init.arguments[0],'canvas'));
  if(create.length!==1)continue;
  const fieldOf=(a,key,obj)=>field(a,key)&&eqId(a.object,obj);
  const binary=(v,op,a,b)=>v?.type==='BinaryExpression'&&v.operator===op&&a(v.left)&&b(v.right);
  const isWidth=v=>fieldOf(v,'width',canvas),isHeight=v=>fieldOf(v,'height',canvas),isLines=v=>fieldOf(v,'length',lines);
  if(!binary(n.arguments[1],'/',isWidth,v=>lit(v,2))||!binary(n.arguments[2],'/',v=>binary(v,'*',isHeight,t=>binary(t,'+',r=>eqId(r,ii),r=>lit(r,.5))),isLines)||!binary(n.arguments[3],'*',isWidth,v=>lit(v,.94)))continue;
  if(N.filter(v=>v.type==='AssignmentExpression'&&v.operator==='='&&fieldOf(v.left,'width',canvas)&&lit(v.right,1024)).length!==1)continue;
  if(N.filter(v=>call(v,'fillRect')&&eqId(v.callee.object,ctx)&&v.arguments.length===4&&lit(v.arguments[0],0)&&lit(v.arguments[1],0)&&isWidth(v.arguments[2])&&isHeight(v.arguments[3])).length!==1)continue;
  const constructors=N.filter(v=>v.type==='VariableDeclarator'&&isId(v.id)&&v.init?.type==='NewExpression'&&v.init.arguments.length===1&&eqId(v.init.arguments[0],canvas)).map(v=>({v,proof:canvasConstructor(detail,v.init,resolveImport)})).filter(r=>r.proof);
  if(constructors.length!==1)continue;const {v,proof}=constructors[0],tex=v.id.name;
  const maps=N.filter(x=>x.type==='AssignmentExpression'&&x.operator==='='&&field(x.left,'material')&&isId(x.left.object)&&x.right?.type==='NewExpression'&&x.right.arguments.length===1&&hasKeys(x.right.arguments[0],['map'])&&eqId(prop(x.right.arguments[0],'map'),tex));
  if(maps.length!==1||v.start>=maps[0].start||n.start>=v.start)continue;const owner=maps[0].left.object.name;
  const ownerDecl=N.filter(x=>x.type==='VariableDeclarator'&&x.id?.type==='ObjectPattern'&&field(x.init,'label')&&field(x.init.object,'userData')&&eqId(x.init.object.object,owner)&&x.id.properties.some(p=>p.type==='Property'&&!p.computed&&p.key.name==='lines'&&eqId(p.value,lines)));
  if(ownerDecl.length!==1)continue;
  return {f,textureConstructor:proof};
 }
 return null;
}
function scan(source,file,rawDetail=null,resolveImport=null){
 const ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true}),A=flatten(ast),N=A.map(q=>q.n);
 const detail=rawDetail?parse(rawDetail,{ecmaVersion:'latest',sourceType:'module',locations:true}):ast,D=flat(detail),dSource=rawDetail??source;
 const renders=A.filter(q=>call(q.n,'render')&&q.n.arguments.length===2&&q.n.arguments.every(isId)&&isId(q.n.callee.object)&&nearest(q)&&markers.slice(0,3).every(v=>text(source,nearest(q)).includes(v)));
 const rr=only(renders,'one exact current document renderer draw'),render=rr.n,draw=nearest(rr),renderer=id(render.callee.object),scene=id(render.arguments[0]),camera=id(render.arguments[1]);
 const rays=A.filter(q=>{const n=q.n,f=nearest(q);return n.type==='CallExpression'&&isId(n.callee)&&n.arguments.length===2&&n.arguments.every(isId)&&f&&f.params.length===2&&f.params.every(isId)&&text(source,f).includes(markers[3])&&text(source,f).includes(markers[4])&&text(source,f).includes('Original unnamed mesh')&&q.a.at(-1)?.type==='VariableDeclarator'});
 const R=only(rays,'one actual trusted gesture first-visible source call'),rayCall=R.n,rf=nearest(R),[event,witness]=rf.params.map(id),[ray,active]=rayCall.arguments.map(id),pick=id(rayCall.callee),hit=id(R.a.at(-1).id);
 findPicker(D,rawDetail?'pickVisible':pick);
 const scope=flat(rf);need(scope.filter(n=>call(n,'setFromCamera')&&eqId(n.callee.object,ray)&&n.arguments.length===2&&eqId(n.arguments[1],camera)).length===1,'same current source ray and exact renderer camera');
 const own=only(scope.filter(n=>call(n,'get')&&field(n.callee.object,'owners')&&isId(n.callee.object.object)&&n.arguments.length===1&&field(n.arguments[0],'object')&&eqId(n.arguments[0].object,hit)),'exact chosen physical owner');const model=id(own.callee.object.object);
 const selected=id(only(scope.filter(n=>n.type==='AssignmentExpression'&&isId(n.left)&&n.right?.type==='LogicalExpression'&&n.right.operator==='||'&&field(n.right.left,'name')&&field(n.right.left.object,'object')&&eqId(n.right.left.object.object,hit)&&lit(n.right.right,'Original unnamed mesh')),'exact native selected mesh identity').left);
 const anchor=id(only(scope.filter(n=>n.type==='AssignmentExpression'&&isId(n.left)&&hasKeys(n.right,['o','local'])&&field(prop(n.right,'o'),'object')&&eqId(prop(n.right,'o').object,hit)&&call(prop(n.right,'local'),'worldToLocal')&&field(prop(n.right,'local').callee.object,'object')&&eqId(prop(n.right,'local').callee.object.object,hit)),'exact selected native mesh local anchor').left);
 const wit=only(N.filter(n=>n.type==='ObjectExpression'&&hasKeys(n,['box','asset','view','serial','camera','projection','source'])&&isId(prop(n,'asset'))&&isId(prop(n,'view'))&&isId(prop(n,'serial'))&&field(prop(n,'source'),'uuid')&&eqId(prop(n,'source').object,active)),'exact current source witness and active UUID'),asset=id(prop(wit,'asset')),view=id(prop(wit,'view')),serial=id(prop(wit,'serial'));
 const poseKeys=['cover','stage','knob0','knob1','knob2','pressed'];
 const zreg=only(D.filter(n=>n.type==='VariableDeclarator'&&isId(n.id)&&hasKeys(n.init,poseKeys)&&poseKeys.slice(0,-1).every(k=>lit(prop(n.init,k),0))&&lit(prop(n.init,'pressed'),null)),'exact source zero pose registry'),zeroName=id(zreg.id);
 const pose=id(only(A.filter(q=>!q.a.some(fn)).map(q=>q.n).filter(n=>n.type==='VariableDeclarator'&&isId(n.id)&&n.init?.type==='ObjectExpression'&&n.init.properties.length===1&&n.init.properties[0].type==='SpreadElement'&&eqId(n.init.properties[0].argument,rawDetail?'zero':zeroName)&&N.some(q=>call(q,'apply')&&eqId(q.callee.object,model)&&q.arguments.length===1&&eqId(q.arguments[0],n.id.name))),'exact canonical documentary pose spread lexical declaration').id);
 const mov=only(A.filter(q=>nearest(q)&&nearest(q).params.length===1&&isId(nearest(q).params[0])).filter(q=>{const n=q.n,d=prop(n.right,'duration')?.test;return d?.type==='BinaryExpression'&&['===','=='].includes(d.operator)&&((eqId(d.left,nearest(q).params[0].name)&&lit(d.right,'cover'))||(eqId(d.right,nearest(q).params[0].name)&&lit(d.left,'cover')))}).map(q=>q.n).filter(n=>n.type==='AssignmentExpression'&&isId(n.left)&&hasKeys(n.right,['old','next','start','generation','duration'])&&call(prop(n.right,'start'),'now')&&eqId(prop(n.right,'start').callee.object,'performance')&&isId(prop(n.right,'generation'))&&prop(n.right,'duration').type==='ConditionalExpression'&&lit(prop(n.right,'duration').consequent,1250)&&lit(prop(n.right,'duration').alternate,520)),'exact source motion lexical assignment'),motion=id(mov.left),generation=id(prop(mov.right,'generation'));
 const rootInit=only(N.filter(n=>call(n,'set')&&isId(n.callee.object)&&n.arguments.length===2&&lit(n.arguments[0],'physical')&&field(n.arguments[1],'root')&&eqId(n.arguments[1].object,model)),'exact physical root Map binding'),roots=id(rootInit.callee.object);
 need(N.filter(n=>n.type==='VariableDeclarator'&&eqId(n.id,roots)&&n.init?.type==='NewExpression'&&eqId(n.init.callee,'Map')&&n.init.arguments.length===0).length===1,'exact source root Map');
 for(const a of ['direct','history'])need(N.filter(n=>call(n,'set')&&eqId(n.callee.object,roots)&&n.arguments.length===2&&lit(n.arguments[0],a)&&isId(n.arguments[1])).length===1,'exact retained original root member '+a);
 need(N.filter(n=>n.type==='AssignmentExpression'&&eqId(n.left,active)&&field(n.right,'root')&&eqId(n.right.object,model)).length===1&&N.filter(n=>n.type==='AssignmentExpression'&&eqId(n.left,active)&&call(n.right,'get')&&eqId(n.right.callee.object,roots)&&n.right.arguments.length===1).length===1,'exact source mode selection/initial active root');
 const attach=only(N.filter(n=>n.type==='ForOfStatement'&&eqId(n.right,roots)&&n.left?.type==='VariableDeclaration'&&n.left.declarations[0]?.id?.type==='ArrayPattern').filter(n=>{const [k,o]=n.left.declarations[0].id.elements.map(id),inside=flat(n.body);return inside.some(x=>call(x,'add')&&eqId(x.callee.object,scene)&&x.arguments.length===1&&eqId(x.arguments[0],o))&&inside.some(x=>x.type==='AssignmentExpression'&&field(x.left,'visible')&&eqId(x.left.object,o)&&x.right?.type==='BinaryExpression'&&['===','=='].includes(x.right.operator)&&((eqId(x.right.left,k)&&lit(x.right.right,'physical'))||(eqId(x.right.right,k)&&lit(x.right.left,'physical'))))}),'exact source attached root scene and physical initial visibility');need(attach,'exact current source roots attached');
 const orbit=id(only(N.filter(n=>call(n,'fromArray')&&field(n.callee.object,'target')&&isId(n.callee.object.object)&&n.arguments.length===1&&field(n.arguments[0],'t')),'exact current source named camera target').callee.object.object);
 const last=only(flat(draw).filter(n=>n.type==='AssignmentExpression'&&isId(n.left)&&isId(n.right)&&n.start>render.end&&N.some(v=>v.type==='VariableDeclarator'&&eqId(v.id,n.left.name)&&lit(v.init,null))),'exact completed source render frame lease'),lastFrame=id(last.left);
 // True source label ray is explicitly distinct from gesture ray; tie
 // reciprocal projected source anchor, actual measured current element, and
 // clamped CSS owner/anchor dataset to the same source object.
 const labelRows=A.filter(q=>q.n.type==='CallExpression'&&eqId(q.n.callee,pick)&&q.n.arguments.length===2&&eqId(q.n.arguments[0],ray)&&eqId(q.n.arguments[1],active)&&nearest(q)!==rf);
 const L=only(labelRows,'exact one separate reciprocal source label ray'),lf=nearest(L),ls=flat(lf),labelHit=id(L.a.at(-1).id);
 need(ls.some(n=>call(n,'localToWorld')&&field(n.callee.object,'o')&&eqId(n.callee.object.object,anchor)&&n.arguments.length===1&&call(n.arguments[0],'clone')&&field(n.arguments[0].callee.object,'local')&&eqId(n.arguments[0].callee.object.object,anchor))&&ls.some(n=>call(n,'project')&&n.arguments.length===1&&eqId(n.arguments[0],camera))&&ls.some(n=>n.type==='BinaryExpression'&&['!==','!='].includes(n.operator)&&field(n.left,'object')&&eqId(n.left.object,labelHit)&&field(n.right,'o')&&eqId(n.right.object,anchor)),'exact source label projected anchor and reciprocal owner');
 const measure=only(ls.filter(n=>call(n,'getBoundingClientRect')&&isId(n.callee.object)&&n.arguments.length===0),'exact native label element measurement'),label=id(measure.callee.object);
 for(const k of ['owner','anchorX','anchorY'])need(ls.some(n=>n.type==='AssignmentExpression'&&field(n.left,k)&&field(n.left.object,'dataset')&&eqId(n.left.object.object,label)),'exact actual source label dataset '+k);
 need(ls.some(n=>n.type==='AssignmentExpression'&&field(n.left,'textContent')&&eqId(n.left.object,label)&&eqId(n.right,selected)),'exact selected source label text');
 const canvasPaintCall=only(N.filter(n=>call(n,'paint')&&eqId(n.callee.object,model)&&n.arguments.length===0),'exact model texture paint call');
 const paintLines=flatten(detail).flatMap(q=>{const recipe=paintRecipe(A,D,detail,source,dSource,q,resolveImport);return recipe?[{...q,recipe}]:[]});
 const P=only(paintLines,'exact current source label canvas text paint'),pf=P.recipe.f;
 const fetches=A.filter(q=>{const n=q.n,f=nearest(q);return n.type==='CallExpression'&&eqId(n.callee,'fetch')&&n.arguments.length===1&&field(n.arguments[0],'url')&&isId(n.arguments[0].object)&&q.a.at(-1)?.type==='AwaitExpression'&&f&&f.params.length===1&&isId(f.params[0])&&text(source,f).includes('Original byte mismatch')&&text(source,f).includes('Historical raw mismatch')});
 const F=only(fetches,'exact source native original asset Fetch'),f=nearest(F),parameter=id(f.params[0]),pin=id(F.n.arguments[0].object),lookup=only(flat(f).filter(n=>n.type==='VariableDeclarator'&&eqId(n.id,pin)&&n.init?.type==='MemberExpression'&&n.init.computed&&isId(n.init.object)&&eqId(n.init.property,parameter)),'exact parameter-driven asset pin lookup'),pinRegistry=id(lookup.init.object);
 pins(D,rawDetail?'PINS':pinRegistry);
 const fs=flat(f);for(const k of ['bytes','sha','rawBytes','rawSha'])need(fs.some(n=>field(n,k)&&eqId(n.object,pin)),'exact source hash/length admission '+k);const decompress=only(fs.filter(n=>n.type==='NewExpression'&&eqId(n.callee,'DecompressionStream')&&n.arguments.length===1&&lit(n.arguments[0],'gzip')),'exact source historical gzip decode');const parseCall=only(fs.filter(n=>call(n,'parseAsync')&&n.arguments.length===2&&lit(n.arguments[1],'')&&n.start>decompress.end),'exact verified source parse after decoding');need(parseCall.start>F.n.end,'exact source parse after fetch');
 // The original, separately delivered, immutable witness module must be the
 // third Promise.all admission beside exact source direct/history. The native
 // inspect call must consume that same lexical module, not a substitute.
 const imports=A.filter(q=>q.n.type==='ImportExpression'&&isId(q.n.source)&&q.a.some(n=>fn(n)&&text(source,n).includes('Verified original or documentary source unavailable')));const WI=only(imports,'exact original witness runtime URL module import'),wi=WI.n;
 const launch=WI.a.slice().reverse().find(q=>fn(q)&&text(source,q).includes('Verified original or documentary source unavailable'));need(launch,'exact source startup lexical owner');const witnessURL=id(wi.source);
 const U=only(A.filter(q=>nearest(q)===launch&&q.n.type==='VariableDeclarator'&&eqId(q.n.id,witnessURL)&&field(q.n.init,'href')&&q.n.init.object?.type==='NewExpression'&&eqId(q.n.init.object.callee,'URL')&&q.n.init.object.arguments.length===2&&lit(q.n.init.object.arguments[0],witnessPath)&&field(q.n.init.object.arguments[1],'origin')&&field(q.n.init.object.arguments[1].object,'location')&&eqId(q.n.init.object.arguments[1].object.object,'window')),'exact lexical same-origin URL object binding'),urlDecl=U.n,urlScope=U.a.slice().reverse().find(n=>n.type==='BlockStatement');
 need(urlScope&&WI.a.includes(urlScope)&&urlDecl.end<wi.start&&['let','const','var'].includes(U.a.at(-1)?.kind),'exact original runtime URL lexically established before native import');
 const between=A.filter(q=>q.n.start>=urlScope.start&&q.n.end<=wi.end&&q.a.includes(urlScope));
 const local=visibleBindings(A,WI,witnessURL);need(local.length===1&&local[0].n===urlDecl&&!between.some(q=>changesBinding(q.n,witnessURL)),'exact sole unmodified unshadowed current runtime witness URL binding');
 for(const k of ['URL','window'])need(visibleBindings(A,U,k).length===0&&visibleBindings(A,WI,k).length===0,'exact current unshadowed browser URL and origin global '+k);
 const wd=only(WI.a.filter(n=>n.type==='VariableDeclarator'&&n.id.type==='ArrayPattern'&&n.id.elements.length===3&&n.id.elements.every(isId)&&n.init?.type==='AwaitExpression'&&call(n.init.argument,'all')&&eqId(n.init.argument.callee.object,'Promise')&&n.init.argument.arguments.length===1&&n.init.argument.arguments[0].type==='ArrayExpression'&&n.init.argument.arguments[0].elements.length===3),'exact source witness Promise.all admission');
 const [di,hi,wm]=wd.id.elements.map(id),items=wd.init.argument.arguments[0].elements;need(f.id&&eqId(items[0].callee,f.id.name)&&lit(items[0].arguments[0],'direct')&&eqId(items[1].callee,f.id.name)&&lit(items[1].arguments[0],'history')&&flat(items[2]).includes(wi),'exact source native module third admission beside checked originals');
 need(N.some(n=>call(n,'set')&&eqId(n.callee.object,roots)&&lit(n.arguments[0],'direct')&&eqId(n.arguments[1],di))&&N.some(n=>call(n,'set')&&eqId(n.callee.object,roots)&&lit(n.arguments[0],'history')&&eqId(n.arguments[1],hi)),'exact admitted originals attached to current source roots');
 const assignment=only(A.filter(q=>nearest(q)===launch&&q.n.type==='AssignmentExpression'&&q.n.operator==='='&&isId(q.n.left)&&eqId(q.n.right,wm)).map(q=>q.n),'exact witness module lexical binding'),witnessMod=id(assignment.left);need(A.filter(q=>!q.a.some(fn)&&q.n.type==='VariableDeclarator'&&eqId(q.n.id,witnessMod)&&lit(q.n.init,null)).length===1,'exact current source top-level witness module registry, not nested alias');
 const inspect=only(A.filter(q=>call(q.n,'act')&&eqId(q.n.callee.object,witnessMod)&&q.n.arguments.length===2&&call(q.n.arguments[0],'station')&&eqId(q.n.arguments[0].callee.object,witnessMod)&&q.n.arguments[0].arguments.length===0&&lit(q.n.arguments[1],'inspect')&&field(q.a.at(-1),'result')&&q.a.at(-1).object===q.n),'exact immutable witness read-only source invocation');
 const inspectFn=nearest(inspect);need(inspectFn&&inspectFn.params.length===1&&isId(inspectFn.params[0])&&text(source,inspectFn).includes('Exact original fixed tags: ')&&text(source,inspectFn).includes('synthetic geometry only'),'exact native source inspect lexical owner');const arg=inspectFn.params[0].name,gate=only(inspect.a.filter(n=>n.type==='IfStatement'&&n.test?.type==='LogicalExpression'&&n.test.operator==='&&'&&[n.test.left,n.test.right].some(q=>q.type==='BinaryExpression'&&['===','=='].includes(q.operator)&&((eqId(q.left,arg)&&lit(q.right,'inspect'))||(eqId(q.right,arg)&&lit(q.left,'inspect'))))&&[n.test.left,n.test.right].some(q=>q.type==='BinaryExpression'&&['===','=='].includes(q.operator)&&((field(q.left,'cover')&&eqId(q.left.object,pose)&&lit(q.right,1))||(field(q.right,'cover')&&eqId(q.right.object,pose)&&lit(q.left,1))))),'exact current source inspect cover-open action guard');need(flat(gate.consequent).includes(inspect.n),'actual source inspect inside guarded branch');
 const sourceModule={file:witnessPath,sha256:witnessSha,registry:witnessMod,urlBinding:{identifier:witnessURL,path:witnessPath,origin:'window.location.origin',declaration:loc(source,urlDecl,launch)},load:loc(source,wi,launch),inspect:loc(source,inspect.n,nearest(inspect))};
 const common={renderer,scene,camera,active,model,roots,asset,view,pose,motion,selected,anchor,orbit,lastFrame,serial,generation};
 need(new Set(Object.values(common)).size===Object.values(common).length,'distinct exact current source lexical render state');
 const assetFetch={...loc(source,F.n,f),registry:pinRegistry,parameter,parse:loc(source,parseCall,f)},labelMeasure={...loc(source,measure,lf),label,anchor,selected,ray,active,camera,reciprocal:loc(source,L.n,lf)},labelPaint={...loc(dSource,P.n,pf),file:rawDetail?'src/lib/equipment/03-08/physical-detail.mjs':file,textureConstructor:P.recipe.textureConstructor,modelCall:loc(source,canvasPaintCall,nearest(A.find(x=>x.n===canvasPaintCall)))};
 return [['render',render,draw],['ray',rayCall,rf]].map(([phase,n,f])=>({phase,file,bytes:Buffer.byteLength(source),sha256:sha(source),...loc(source,n,f),...common,ray,event,witness,pick,assetFetch,labelMeasure,labelPaint,sourceModule}))
}
export const scanPhysical=(source,file,rawDetail=null,resolveImport=null)=>marked(source)?scan(source,file,rawDetail,resolveImport):[];
// Current Astro shared search hydration is an actual native dynamic import
// origin in the document, not a literal ES module import in the station chunk.
// Admit only the pinned runtime and exact corresponding island attributes.
const islandRuntimeSHA='53b6bbda82ae145cfc0fb1941cb035359d1c8b298798339cf53f5a543836ad65';
export function searchIslands(html,doc,local,modeled=false){
 const islands=[],scripts=[];function visit(n){const a=Object.fromEntries((n.attrs||[]).map(q=>[q.name,q.value]));
  if(n.tagName==='astro-island')islands.push({a,n});
  if(n.tagName==='script'&&!a.src){const body=(n.childNodes||[]).find(c=>c.nodeName==='#text')?.value||'';if(body.includes('component-url')&&body.includes('renderer-url'))scripts.push({a,n,body})}
  for(const c of n.childNodes||[])visit(c)}visit(doc);
 if(modeled&&!islands.length&&!scripts.length)return [];
 const {a}=only(islands,'exact current shared Astro SiteSearch island');
 need(/^[A-Za-z0-9_-]+$/.test(a.uid)&&a.client==='load'&&a['component-export']==='default'&&Object.hasOwn(a,'ssr')&&Object.hasOwn(a,'await-children')&&!a['before-hydration-url']&&JSON.parse(a.opts).name==='SiteSearch'&&JSON.parse(a.opts).value===true,'exact current SiteSearch hydration attributes');
 const component=a['component-url'],renderer=a['renderer-url'];
 need(/^\/_astro\/SiteSearch\.[A-Za-z0-9_-]+\.js$/.test(component)&&/^\/_astro\/client\.[A-Za-z0-9_-]+\.js$/.test(renderer)&&local(entry,component)===component&&local(entry,renderer)===renderer,'exact current SiteSearch component and renderer URL');
 const {body,n,a:scriptAttrs}=only(scripts,'exact current inline Astro island runtime');need(!Object.hasOwn(scriptAttrs,'type')&&sha(body)===islandRuntimeSHA,'exact pinned inline native Astro runtime bytes');
 const offset=n.sourceCodeLocation.startTag.endOffset;need(html.slice(offset,n.sourceCodeLocation.endTag.startOffset)===body,'exact raw document inline runtime text');
 const ast=parse(body,{ecmaVersion:'latest',sourceType:'script',locations:true}),A=flatten(ast),N=A.map(q=>q.n);
 const attr=(x,k)=>call(x,'getAttribute')&&x.callee.object.type==='ThisExpression'&&x.arguments.length===1&&lit(x.arguments[0],k);
 const ci=only(A.filter(q=>q.n.type==='ImportExpression'&&attr(q.n.source,'component-url')),'exact shared runtime component dynamic import');
 const parent=ci.a.find(n=>call(n,'all')&&eqId(n.callee.object,'Promise'));need(parent,'exact shared component Promise.all');
 const ri=only(flat(parent).filter(n=>n.type==='ImportExpression'&&isId(n.source)),'exact shared runtime renderer dynamic import');
 const f=nearest(ci);need(f&&flat(f).some(n=>n.type==='VariableDeclarator'&&eqId(n.id,ri.source.name)&&attr(n.init,'renderer-url')),'exact renderer import attribute source');
 const span=n=>{const pos=i=>{const ls=html.slice(0,offset+i).split('\n');return [ls.length-1,ls.at(-1).length]};const [line,column]=pos(n.start),[endLine,endColumn]=pos(n.end);return{line,column,endLine,endColumn}};
 return [{uid:a.uid,client:a.client,'component-export':a['component-export'],component,renderer,runtime:{sha256:sha(body),bytes:Buffer.byteLength(body),component:span(ci.n),renderer:span(ri)}}];
}
function graph(dist,out,modeled=false){
 const origin='http://physical-labcoter2-build.invalid',files=new Map(),todo=[entry],roots=[];
 const local=(base,x)=>{if(!x||x.startsWith('data:')||x.startsWith('blob:'))return null;let u;try{u=new URL(x,origin+base)}catch{return null}if(u.origin!==origin||u.hash)return null;const path=u.pathname;if(!path.startsWith('/')||path.split('/').includes('..'))return null;try{if(!statSync(join(dist,path.slice(1))).isFile())return null}catch{return null}return path};
 const html=readFileSync(join(dist,entry.slice(1)),'utf8');need(html.includes('scs-doc-canvas')&&html.includes('Photo-informed dry reconstruction')&&html.includes('data-bts-preserve-backdrop'),'exact current source review SSR document');
 mkdirSync(out,{recursive:true});
 const keep=(path,raw)=>{const p=join(out,'raw',path.slice(1));mkdirSync(dirname(p),{recursive:true});writeFileSync(p,raw)};
 keep(entry,Buffer.from(html,'utf8'));
 const doc=parseHTML(html,{sourceCodeLocationInfo:true});const islands=searchIslands(html,doc,local,modeled);for(const q of islands){roots.push(q.component,q.renderer);todo.push(q.component,q.renderer)}function visitHTML(n){const a=Object.fromEntries((n.attrs||[]).map(q=>[q.name,q.value]));if(n.tagName==='script'&&a.src){const p=local(entry,a.src);if(p){roots.push(p);todo.push(p)}}if(n.tagName==='link'&&String(a.rel||'').split(/\s+/).includes('modulepreload')&&a.href){const p=local(entry,a.href);if(p){roots.push(p);todo.push(p)}}for(const c of n.childNodes||[])visitHTML(c)}visitHTML(doc);
 need(roots.length,'actual compiled current document script roots');const r=[...new Set(roots)];const site=[];const errors=[];
 while(todo.length){const path=todo.shift();if(files.has(path))continue;const raw=readFileSync(join(dist,path.slice(1))),s=raw.toString('utf8'),edges=[];keep(path,raw);
  if(path===entry)edges.push(...r);else if(/\.m?js$/.test(path)){let ast;try{ast=parse(s,{ecmaVersion:'latest',sourceType:'module'})}catch{ast=parse(s,{ecmaVersion:'latest',sourceType:'script'})}
   function visit(n){if((['ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration'].includes(n.type)&&n.source?.type==='Literal')||(n.type==='ImportExpression'&&n.source?.type==='Literal')){const p=local(path,n.source.value);if(p&&/\.m?js$/.test(p))edges.push(p)}for(const c of children(n))visit(c)}visit(ast);
   try{const current=scanPhysical(s,path,null,modeled?null:spec=>{const p=local(path,spec);return p&&edges.includes(p)?{path:p,raw:readFileSync(join(dist,p.slice(1)))}:null});if(current.length){need(current.length===2&&current.every(q=>q.sourceModule.file===witnessPath&&q.sourceModule.urlBinding.path===witnessPath&&q.sourceModule.urlBinding.origin==='window.location.origin'),'exact current reachable source lexical runtime witness module edge');const w=local(path,witnessPath);need(w===witnessPath,'exact original runtime witness publication exists');edges.push(w)}site.push(...current)}catch(e){errors.push({path,error:String(e)})}}
  if(path===witnessPath)need(sha(raw)===witnessSha,'exact retained original witness module published bytes');files.set(path,{path,bytes:raw.length,sha256:sha(raw),edges:[...new Set(edges)].sort()});todo.push(...edges)}
 writeFileSync(join(out,'compiled-manifest.json'),JSON.stringify({entry,roots:r.sort(),islands,files:[...files.values()].sort((a,b)=>a.path.localeCompare(b.path))},null,2)+'\n');
 writeFileSync(join(out,'sites.json'),JSON.stringify(site,null,2)+'\n');
 if(errors.length)writeFileSync(join(out,'scan-errors.json'),JSON.stringify(errors,null,2)+'\n');
 need(files.has(witnessPath)&&errors.length===0&&site.length===2&&site[0].phase==='render'&&site[1].phase==='ray'&&site[0].file===site[1].file&&site[0].file.startsWith('/_astro/'),'exact one reachable current compiled physical renderer and ray pair')
}

function selftest(){let positive=0,negative=0;
 const p=readFileSync('src/lib/equipment/03-08/physical-client.mjs','utf8'),d=readFileSync('src/lib/equipment/03-08/physical-detail.mjs','utf8'),m=buildSync({stdin:{contents:"import './src/lib/equipment/03-08/physical-client.mjs';",resolveDir:process.cwd()},bundle:true,format:'esm',minify:true,target:'esnext',external:['three','three/*'],write:false}).outputFiles[0].text;
 for(const [s,detail]of [[p,d],[m,null]]){const z=scanPhysical(s,'fixture.js',detail);need(z.length===2&&z.every(v=>v.active&&v.model&&v.roots&&v.anchor&&v.labelMeasure&&v.labelPaint&&v.event&&v.witness&&v.sourceModule),'exact raw/minified actual current lexical proof');positive++}
 const pm=[['renderer.render(scene,camera);','renderer.render(scene,camera);renderer.render(scene,camera);'],["roots.set('physical',model.root)","roots.set('physical',direct)"],["roots.set('direct',direct)","roots.set('foreign',direct)"],['active=roots.get(a)','active=scene'],['source:active.uuid','source:scene.uuid'],['model.owners.get(h.object)','model.owners.get(active)'],['local:h.object.worldToLocal(h.point.clone())','local:h.point.clone()'],['selected=h.object.name','selected=active.name'],['const h=pickVisible(ray,active)','const h=pickVisible(ray,scene)'],['const hit=pickVisible(ray,active)','const hit=pickVisible(ray,scene)'],['hit.object!==anchor.o','hit.object!==active'],['label.textContent=selected','label.textContent=asset'],['label.dataset.owner=anchor.o.name','label.dataset.other=anchor.o.name'],['fetch(p.url)','fetch(p.sha)'],['b.byteLength!==p.rawBytes','b.byteLength!==p.bytes'],['orbit.target.fromArray(views[v].t)','orbit.target.fromArray(views[v].p)'],["motion={old,next,start:performance.now(),generation,duration:action==='cover'?1250:520}","motion={old,next,start:performance.now(),other:generation,duration:action==='cover'?1250:520}"],["pose={...zero}","pose={...foreign}"],["/equipment/03-08/witness.mjs","/equipment/03-08/foreign.mjs"],["witnessModule.act(witnessModule.station(),'inspect')","witnessModule.act(witnessModule.station(),'reset')"],["witnessModule=wm","witnessModule=direct"],["duration:action==='cover'?1250:520","duration:action==='stage'?1250:520"],["action==='inspect'&&pose.cover===1","action==='inspect'&&pose.cover===0"]];
 for(const [a,b]of pm){const s=p.replace(a,b);need(s!==p,'real source scanner mutation');let fail=false;try{scanPhysical(s,'fixture.js',d)}catch{fail=true}need(fail,'source lexical forgery rejected '+a);negative++}
 const runtimeMutations=[["window.location.origin","window.location.href"],["new URL('/equipment/03-08/witness.mjs',window.location.origin).href","new URL('/equipment/03-08/witness.mjs',window.location.origin).pathname"],["import(/* @vite-ignore */ witnessURL)","import(/* @vite-ignore */ '/equipment/03-08/witness.mjs')"],["const witnessURL=new URL","let witnessURL=new URL"],["import(/* @vite-ignore */ witnessURL)","(()=>{const witnessURL='foreign';return import(/* @vite-ignore */ witnessURL)})()"]];
 for(const [a,b]of runtimeMutations.filter((q,i)=>i!==3)){const z=p.replace(a,b);need(z!==p,'exact current runtime URL mutation');let bad=false;try{scanPhysical(z,'fixture.js',d)}catch{bad=true}need(bad,'forged current runtime URL binding rejected '+a);negative++}
 const reassign=p.replace("const witnessURL=new URL","let witnessURL=new URL").replace(" const [direct,history,wm]"," witnessURL='foreign';const [direct,history,wm]");need(reassign!==p,'exact runtime URL reassignment model');let changed=false;try{scanPhysical(reassign,'fixture.js',d)}catch{changed=true}need(changed,'mutable current runtime URL reassignment rejected');negative++;
 const putBefore=x=>p.replace(" const witnessURL=new URL",x+"\n const witnessURL=new URL");
 const caught=(binding)=>p.replace("async function start(){try{","async function start(){try{throw 0}catch("+binding+"){try{").replace("\nstart();","}\nstart();");
 const shadowed=[
 putBefore(" function URL(){return {href:'https://foreign.invalid/witness.mjs'}}"),
 putBefore(" class URL{constructor(){this.href='https://foreign.invalid/witness.mjs'}}"),
 p+"\nfunction window(){return {location:{origin:'https://foreign.invalid'}}}",
 p+"\nclass window{}",
 putBefore(" const {x:URL}={x:function(){return {href:'https://foreign.invalid/witness.mjs'}}};"),
 putBefore(" var {x:window}={x:{location:{origin:'https://foreign.invalid'}}};"),
 caught("URL"),caught("{window}"),
 p.replace("import(/* @vite-ignore */ witnessURL)","(({witnessURL})=>import(/* @vite-ignore */ witnessURL))({witnessURL:'foreign'})"),
 p.replace("import(/* @vite-ignore */ witnessURL)","(()=>{function witnessURL(){}return import(/* @vite-ignore */ witnessURL)})()"),
 p.replace(" go(view);draw()"," {var URL=function(){return {href:'foreign'}}}go(view);draw()"),
 "import {other as URL} from 'foreign';\n"+p,
 p.replace("const witnessURL=new URL","let witnessURL=new URL").replace(" const [direct,history,wm]"," ({payload:witnessURL}={payload:'foreign'});const [direct,history,wm]")
 ];
 for(const z of shadowed){need(z!==p,'exact current source lexical shadow mutation');let bad=false;try{scanPhysical(z,'fixture.js',d)}catch{bad=true}need(bad,'foreign lexical hoist/catch/destructure/import/runtime URL shadow rejected');negative++}
 const unrelated=p+"\nfunction unrelated({URL,window}){function witnessURL(){return URL}return window}";
 need(scanPhysical(unrelated,'fixture.js',d).length===2,'exact unrelated non-owning lexical parameter and hoist unaffected');positive++;
 const sibling=p.replace(" go(view);draw()"," {const URL=1,window=2;void URL;void window}go(view);draw()");
 need(sibling!==p&&scanPhysical(sibling,'fixture.js',d).length===2,'exact sibling-only lexical names do not shadow current runtime URL');positive++;
 const dm=[['intersectObject(root,true)','intersectObject(root,false)'],['if(!x.visible)return false','if(!x.visible)return true'],['if(x===root)return true','if(x===ray)return true'],['/equipment/03-08/labcoter2.glb','/equipment/03-08/foreign.glb'],['bytes:402212','bytes:402211'],['cover:0,stage:0','cover:1,stage:0'],['c.fillText','c.strokeText'],['cv.width*.94','cv.width*.95'],['new T.CanvasTexture(cv)','new T.Texture(cv)'],['cv.width=1024','cv.width=1025'],["document.createElement('canvas')","document.createElement('video')"]];
 for(const [a,b]of dm){const s=d.replace(a,b);need(s!==d,'real source detail mutation');let fail=false;try{scanPhysical(p,'fixture.js',s)}catch{fail=true}need(fail,'forged source pick/pin/paint rejected '+a);negative++}
 const z=scanPhysical(p+'\nfunction unrelated(a,b,c){a.render(b,c)}\nfunction unrelatedAlias(wm){let witnessModule=null;witnessModule=wm;}','fixture.js',d);need(z.length===2,'foreign renderer not admitted');positive++;
 // Production bundlers can wrap a public dynamic import in a preload alias;
 // prove the actual nested import remains the third exact admission, not
 // permission for an unrelated lexical module or stale published bytes.
 const wrapped=p.replace("import(/* @vite-ignore */ witnessURL)","__qaPreload(()=>import(/* @vite-ignore */ witnessURL))");need(wrapped!==p,'actual source dynamic import preload variant');const w=buildSync({stdin:{contents:'const __qaPreload=f=>f();\n'+wrapped,resolveDir:resolve('src/lib/equipment/03-08')},bundle:true,format:'esm',minify:true,target:'esnext',external:['three','three/*'],write:false}).outputFiles[0].text;need(scanPhysical(w,'fixture.js').length===2,'nested source preload alias exact current lexical proof');positive++;
 const t=mkdtempSync(join(tmpdir(),'scs-scan-')),dist=join(t,'dist'),out=join(t,'proof');function put(path,b){const f=join(dist,path.slice(1));mkdirSync(dirname(f),{recursive:true});writeFileSync(f,b)}try{put(entry,'<!doctype html><html><body><canvas id="scs-doc-canvas" data-bts-preserve-backdrop></canvas><p>Photo-informed dry reconstruction</p><script type="module" src="/_astro/current.js"></script></body></html>');put('/_astro/current.js',w);const exact=readFileSync('public'+witnessPath);put(witnessPath,exact);graph(dist,out,true);const M=JSON.parse(readFileSync(join(out,'compiled-manifest.json'),'utf8')),S=JSON.parse(readFileSync(join(out,'sites.json'),'utf8'));need(M.files.some(q=>q.path===witnessPath&&q.sha256===witnessSha)&&S.length===2&&S.every(q=>q.sourceModule.file===witnessPath),'exact source public module compiled graph admission');positive++;put(witnessPath,Buffer.concat([exact,Buffer.from('\n')]));let bad=false;try{graph(dist,out,true)}catch{bad=true}need(bad,'actual stale published witness module graph rejected');negative++;rmSync(join(dist,witnessPath.slice(1)));bad=false;try{graph(dist,out,true)}catch{bad=true}need(bad,'missing exact original witness module graph rejected');negative++}finally{rmSync(t,{recursive:true,force:true})}console.log(JSON.stringify({positive,negative}))
}
function retainedSelftest(file){
 const vendor=readFileSync(file);need(vendor.length===CANVAS_REFERENCE.bytes&&sha(vendor)===CANVAS_REFERENCE.sha256,'exact actual retained reference vendor bytes');const m=buildSync({stdin:{contents:"import './src/lib/equipment/03-08/physical-client.mjs';",resolveDir:process.cwd()},bundle:true,format:'esm',minify:true,target:'esnext',external:['three','three/*'],write:false}).outputFiles[0].text;const ast=parse(m,{ecmaVersion:'latest',sourceType:'module'}),ctor=only(flat(ast).filter(n=>n.type==='NewExpression'&&field(n.callee,'CanvasTexture')&&n.arguments.length===1),'exact current modeled namespace canvas constructor');
 const alias='ScsExactCanvasAlias',route='/_astro/current.js',bind=(exported,path)=>'import{'+exported+' as '+alias+'}from'+JSON.stringify('.'+path.slice('/_astro'.length))+';'+m.slice(0,ctor.callee.start)+alias+m.slice(ctor.callee.end),resolve=(path,raw)=>spec=>spec==='.'+path.slice('/_astro'.length)?{path,raw}:null;
 const actual=bind(CANVAS_REFERENCE.exported,CANVAS_REFERENCE.path),good=scanPhysical(actual,route,null,resolve(CANVAS_REFERENCE.path,vendor));need(good.length===2&&good.every(x=>x.labelPaint.textureConstructor.kind==='exact-production-pinned-three-canvas-texture'&&x.labelPaint.textureConstructor.definition===CANVAS_REFERENCE.definition&&x.labelPaint.textureConstructor.canvasShape===CANVAS_REFERENCE.canvasShape&&x.labelPaint.textureConstructor.baseShape===CANVAS_REFERENCE.baseShape&&x.sourceModule.file===witnessPath),'exact current Parylene source paint using actual retained production class alias');let positive=1,negative=0;
 const raw=vendor.toString('utf8'),renamed=Buffer.from(raw.replace('wf as d9','wf as ZZ'),'utf8'),altPath='/_astro/three.core.RenamedCurrent.js';need(!renamed.equals(vendor),'actual export alias mutation');const alt=scanPhysical(bind('ZZ',altPath),route,null,resolve(altPath,renamed));need(alt.length===2&&alt.every(x=>x.labelPaint.textureConstructor.exported==='ZZ'&&x.labelPaint.textureConstructor.path===altPath&&x.labelPaint.textureConstructor.sha256===sha(renamed)&&x.labelPaint.textureConstructor.canvasShape===CANVAS_REFERENCE.canvasShape),'reachable current graph file and export alias change without class change remains exact');positive++;
 function reject(src,res){let fail=false;try{scanPhysical(src,route,null,res)}catch{fail=true}need(fail,'forged actual current vendor/paint alias rejected');negative++}
 reject(bind('d8',CANVAS_REFERENCE.path),resolve(CANVAS_REFERENCE.path,vendor));reject(actual,()=>null);reject(actual,resolve(CANVAS_REFERENCE.path,Buffer.from(raw.replace('this.isCanvasTexture=!0','this.isCanvasTexture=!1'))));reject(actual,resolve(CANVAS_REFERENCE.path,Buffer.from(raw.replace('wf as d9','ot as d9'))));reject(actual,resolve(CANVAS_REFERENCE.path,Buffer.from(raw.replace('this.isTexture=!0','this.isTexture=!1'))));reject(bind(CANVAS_REFERENCE.exported,'/_astro/other.current.js'),resolve('/_astro/other.current.js',vendor));console.log(JSON.stringify({positive,negative}));
}
function islandSelftest(file){
 const html=readFileSync(file,'utf8'),doc=s=>parseHTML(s,{sourceCodeLocationInfo:true}),local=(base,x)=>x;
 const r=searchIslands(html,doc(html),local),q=only(r,'actual retained current SiteSearch island');
 need(q.runtime.component.line===1&&q.runtime.component.column<=4539&&q.runtime.component.endColumn>4539&&q.runtime.renderer.line===1&&q.runtime.renderer.column<=4579&&q.runtime.renderer.endColumn>4579,'exact retained actual native CDP import source locations');
 let positive=1,negative=0;const reject=s=>{let bad=false;try{searchIslands(s,doc(s),local)}catch{bad=true}need(bad,'forged island/runtime proof rejected');negative++};
 for(const [a,b]of [['component-export="default"','component-export="foreign"'],['client="load"','client="idle"'],['component-url="'+q.component+'"','component-url="/_astro/foreign.js"'],['renderer-url="'+q.renderer+'"','renderer-url="/_astro/foreign.js"'],['import(this.getAttribute("component-url"))','import(this.getAttribute("renderer-url"))'],['n?import(n):','n?import(h):'],['<astro-island uid=','<astro-island before-hydration-url="/foreign.js" uid=']]){const changed=html.replace(a,b);need(changed!==html,'real actual island mutation '+a);reject(changed)}
 let bad=false;try{searchIslands(html,doc(html),(base,x)=>x===q.renderer?null:x)}catch{bad=true}need(bad,'missing exact renderer raw member rejected');negative++;
 const renamed=html.replace(q.component,'/_astro/SiteSearch.Renamed.js').replace(q.renderer,'/_astro/client.Renamed.js'),alt=only(searchIslands(renamed,doc(renamed),local),'changed graph aliases retain exact runtime');need(alt.component==='/_astro/SiteSearch.Renamed.js'&&alt.renderer==='/_astro/client.Renamed.js'&&alt.runtime.sha256===q.runtime.sha256,'current island filenames independently bound');positive++;
 console.log(JSON.stringify({positive,negative,island:q}));
}
const argv=process.argv.slice(2);if(argv[0]==='--selftest')selftest();else if(argv[0]==='--island-selftest'){need(argv.length===2,'exact retained HTML path');islandSelftest(resolve(argv[1]))}else if(argv[0]==='--retained-selftest'){need(argv.length===2,'exact retained vendor path');retainedSelftest(resolve(argv[1]))}else{need(argv.length===2,'usage scan.mjs dist compiled-out');graph(resolve(argv[0]),resolve(argv[1]))}
