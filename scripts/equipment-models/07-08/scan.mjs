import {parse} from 'acorn';
import {readFileSync,readdirSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
const need=(p,m)=>{if(!p)throw Error(m)},sha=b=>createHash('sha256').update(b).digest('hex');
function* walkFiles(root){for(const n of readdirSync(root)){const p=join(root,n);if(statSync(p).isDirectory())yield*walkFiles(p);else if(n.endsWith('.js'))yield p}}
const child=n=>Object.entries(n).flatMap(([k,v])=>k==='loc'||k==='range'?[]:Array.isArray(v)?v.filter(x=>x&&typeof x.type==='string'):v&&typeof v.type==='string'?[v]:[]);
const fn=n=>['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(n.type);
const field=(n,k)=>n?.type==='MemberExpression'&&!n.computed&&n.property?.name===k;
// Exact booleans only: source AST literals and the canonical esbuild
// minified forms !0 / !1. Do not evaluate arbitrary truthy expressions.
function sourceBoolean(n){if(n?.type==='Literal'&&typeof n.value==='boolean')return n.value;if(n?.type==='UnaryExpression'&&n.operator==='!'&&n.prefix===true&&n.end-n.start===2&&n.argument?.start===n.start+1&&n.argument?.type==='Literal'&&typeof n.argument.value==='number'&&((n.argument.value===0&&n.argument.raw==='0')||(n.argument.value===1&&n.argument.raw==='1')))return n.argument.value===0;return null}
export function sites(source,file){
 const ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true}),out=[];
 function visit(n,anc){
  if(n.type==='CallExpression'&&field(n.callee,'render')&&n.callee.object.type==='Identifier'&&n.arguments.length===2&&n.arguments.every(x=>x.type==='Identifier')){
   const f=anc.slice().reverse().find(fn),body=f?source.slice(f.start,f.end):'';
   const enclosing=anc.filter(fn).slice().reverse().map(x=>source.slice(x.start,x.end));
   const doc=body.includes('Metric GLB loaded')&&body.includes('.setClearColor(')&&enclosing.some(s=>s.includes('Shape_texture_datum')&&s.includes('Documentary graphics held'));
   const desk=!doc&&enclosing.some(s=>s.includes('Record desk slab')&&s.includes('FICTIONAL RECORDS')&&s.includes('Ledger_group_'))&&body.includes('.render(')&&!body.includes('Record desk slab');
   if(doc||desk)out.push({phase:'render',kind:doc?'documentary':'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,renderer:n.callee.object.name,scene:n.arguments[0].name,camera:n.arguments[1].name,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)});
  }
  if(n.type==='CallExpression'&&field(n.callee,'setItem')&&n.callee.object.type==='Identifier'&&n.callee.object.name==='localStorage'&&n.arguments.length===2){const f=anc.slice().reverse().find(fn),body=f?source.slice(f.start,f.end):'';if(body.includes('Saved fictional record revision'))out.push({phase:'write',kind:'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),functionStart:[f.loc.start.line-1,f.loc.start.column],functionEnd:[f.loc.end.line-1,f.loc.end.column],functionSha256:sha(body)})}
  if(n.type==='CallExpression'&&(field(n.callee,'intersectObject')||field(n.callee,'intersectObjects'))&&n.callee.object.type==='Identifier'&&n.arguments.length===2&&n.arguments[0].type==='Identifier'&&sourceBoolean(n.arguments[1])!==null){
   const parent=anc.at(-1),enclosing=anc.filter(fn).slice().reverse().map(x=>source.slice(x.start,x.end)),doc=n.callee.property.name==='intersectObject'&&sourceBoolean(n.arguments[1])===true&&enclosing.some(x=>x.includes('Shape_texture_datum')&&x.includes('Documentary graphics held')),desk=n.callee.property.name==='intersectObjects'&&sourceBoolean(n.arguments[1])===false&&enclosing.some(x=>x.includes('Record desk slab')&&x.includes('FICTIONAL RECORDS')&&x.includes('Ledger_group_'));
   if((doc||desk)&&parent?.type==='CallExpression'&&parent.arguments[0]===n&&parent.arguments[1]?.type==='Identifier')out.push({phase:'ray',kind:doc?'documentary':'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,ray:n.callee.object.name,model:n.arguments[0].name,owners:parent.arguments[1].name,recursive:sourceBoolean(n.arguments[1]),call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(source.slice(anc.slice().reverse().find(fn).start,anc.slice().reverse().find(fn).end)),functionSha256:sha(source.slice(anc.slice().reverse().find(fn).start,anc.slice().reverse().find(fn).end))})
  }
  for(const c of child(n))visit(c,[...anc,n])
 }
 visit(ast,[]);return out
}
// Actual syntax-owned emitted dependencies, not arbitrary matching strings.
function jsEdges(source,file){
 let ast;try{ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true})}catch{ast=parse(source,{ecmaVersion:'latest',sourceType:'script',locations:true})}
 const out=[],maps=new Map(),calls=[],lit=n=>n?.type==='Literal'&&typeof n.value==='string',pos=n=>[n.line-1,n.column],loc=n=>({callStart:pos(n.loc.start),callEnd:pos(n.loc.end)}),add=(n,kind,call)=>{if(lit(n))out.push({raw:n.value,kind,line:n.loc.start.line-1,column:n.loc.start.column,...loc(call)})};
 const getAttr=(n,k)=>n?.type==='CallExpression'&&field(n.callee,'getAttribute')&&n.callee.object?.type==='ThisExpression'&&n.arguments.length===1&&lit(n.arguments[0])&&n.arguments[0].value===k;
 const isId=(n,x)=>n?.type==='Identifier'&&n.name===x;
 function rendererAlias(n,A){
  if(file!=='/simulations/equipment/07-08/simulator/index.html'||n.source?.type!=='Identifier')return false;
  const [decl,hydration,awaiting,all,arr,cond]=A.slice(-6),name=n.source.name;
  if(decl?.type!=='VariableDeclaration'||decl.kind!=='let'||hydration?.type!=='VariableDeclarator'||awaiting?.type!=='AwaitExpression'||hydration.init!==awaiting||all?.type!=='CallExpression'||awaiting.argument!==all||!field(all.callee,'all')||!isId(all.callee.object,'Promise')||all.arguments.length!==1||all.arguments[0]!==arr||arr?.type!=='ArrayExpression'||arr.elements.length!==2||arr.elements[1]!==cond||cond?.type!=='ConditionalExpression'||!isId(cond.test,name)||cond.consequent!==n)return false;
  const first=arr.elements[0],i=decl.declarations.indexOf(hydration),binding=decl.declarations[i-1],pattern=hydration.id,alt=cond.alternate;
  if(i!==1||pattern?.type!=='ArrayPattern'||pattern.elements.length!==2||pattern.elements[0]?.type!=='Identifier'||pattern.elements[1]?.type!=='ObjectPattern'||pattern.elements[1].properties.length!==1)return false;
  const prop=pattern.elements[1].properties[0];if(prop.type!=='Property'||prop.computed||!isId(prop.key,'default')||prop.value?.type!=='Identifier'||alt?.type!=='ArrowFunctionExpression'||alt.params.length||alt.async||alt.body?.type!=='ArrowFunctionExpression'||alt.body.params.length||alt.body.async||alt.body.body?.type!=='BlockStatement'||alt.body.body.body.length)return false;
  return first?.type==='ImportExpression'&&getAttr(first.source,'component-url')&&binding?.type==='VariableDeclarator'&&isId(binding.id,name)&&getAttr(binding.init,'renderer-url')&&decl.declarations.every(x=>x===binding||!isId(x.id,name));
 }
 function walk(n,anc){
  if(['ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration'].includes(n.type))add(n.source,'esm-static',n);
  if(n.type==='ImportExpression'){add(n.source,'esm-dynamic',n);if(rendererAlias(n,anc))out.push({kind:'island-import:renderer-url',alias:true,...loc(n),line:n.source.loc.start.line-1,column:n.source.loc.start.column});const a=n.source;if(a?.type==='CallExpression'&&field(a.callee,'getAttribute')&&a.callee.object?.type==='ThisExpression'&&lit(a.arguments[0])&&['component-url','renderer-url'].includes(a.arguments[0].value))out.push({kind:'island-import:'+a.arguments[0].value,...loc(n),line:n.loc.start.line-1,column:n.loc.start.column})}
  if(n.type==='NewExpression'&&n.callee.type==='Identifier'&&n.callee.name==='URL'&&n.arguments[1]?.type==='MemberExpression'&&n.arguments[1].object?.type==='MetaProperty')add(n.arguments[0],'module-url',n);
  if(n.type==='CallExpression'&&(n.callee.type==='Identifier'&&n.callee.name==='fetch'||field(n.callee,'loadAsync')||field(n.callee,'load')))add(n.arguments[0],'explicit-loader',n);
  if(n.type==='ArrayExpression'&&n.elements.every(lit)&&anc.some(x=>x.type==='AssignmentExpression'&&field(x.left,'f')&&x.right===n)){const owner=anc.slice().reverse().find(x=>x.type==='VariableDeclarator'&&x.id?.name?.startsWith('__vite__mapDeps'));if(owner)maps.set(owner.id.name,n.elements)}
  if(n.type==='CallExpression'&&n.callee?.type==='Identifier'&&n.callee.name.startsWith('__vite__mapDeps')&&n.arguments[0]?.type==='ArrayExpression'&&n.arguments[0].elements.every(x=>x?.type==='Literal'&&Number.isInteger(x.value)&&x.value>=0))calls.push(n);
  for(const c of child(n))walk(c,[...anc,n])
 }
 walk(ast,[]);for(const call of calls){const map=maps.get(call.callee.name);if(map)for(const x of call.arguments[0].elements){need(x.value<map.length,'exact Vite preload map index');add(map[x.value],'vite-deps',call)}}
 return out
}
async function dependencies(dist){
 const {parse:parseHTML}=await import('parse5'),{default:postcss}=await import('postcss');
 const entry='/simulations/equipment/07-08/simulator/index.html',origin='http://octo-build.invalid',files={},todo=[entry];
 function resolve(owner,e){
  if(!e.raw||e.raw.startsWith('data:')||e.raw.startsWith('blob:'))return null;
  let u;try{u=new URL(e.raw,origin+owner)}catch{return null}if(u.origin!==origin||u.hash)return null;
  const path=u.pathname;const dst=join(dist,path.slice(1));
  try{if(!statSync(dst).isFile())return null}catch{return null}
  return {...e,parent:owner,path,url:path+u.search}
 }
 function cssValue(value,kind){
  // Quote/comment-aware scanning of actual parsed CSS declaration values,
  // not arbitrary strings/comments or regex-matched entire stylesheets.
  const out=[];let i=0;
  while(i<value.length){
   if(value.slice(i,i+2)==='/*'){const j=value.indexOf('*/',i+2);i=j<0?value.length:j+2;continue}
   if(value[i]==='"'||value[i]==="'"){const q=value[i++];while(i<value.length&&value[i]!==q){if(value[i]==='\\')i++;i++}i++;continue}
   const m=/^url\s*\(/i.exec(value.slice(i));
   if(m&&(i===0||!/[\w-]/.test(value[i-1]))){const start=i;i+=m[0].length;while(/\s/.test(value[i]||''))i++;let raw='',q= value[i]==='"'||value[i]==="'"?value[i++]:null;
    while(i<value.length&&(q?value[i]!==q:value[i]!==')')){if(value[i]==='\\'&&i+1<value.length)raw+=value[++i];else raw+=value[i];i++}if(q)i++;while(/\s/.test(value[i]||''))i++;if(value[i]===')'){i++;out.push({raw:raw.trim(),kind,offset:start});continue}}
   i++
  }return out
 }
 while(todo.length){const owner=todo.pop();if(files[owner])continue;const b=readFileSync(join(dist,owner.slice(1))),source=b.toString('utf8');let raw=[];
  if(owner.endsWith('.html')){
   const doc=parseHTML(source,{sourceCodeLocationInfo:true}),islandEdges=[],islandSites=[];function visit(n){const a=Object.fromEntries((n.attrs||[]).map(x=>[x.name,x.value])),tag=n.tagName||'',at=n.sourceCodeLocation?.startTag??n.sourceCodeLocation??{},loc={line:(at.startLine??1)-1,column:(at.startCol??1)-1};
    const add=(k,kind)=>{if(a[k])raw.push({raw:a[k],kind,...loc})};
    if(tag==='script'){add('src','html-script');if(!a.src&&(!a.type||['module','text/javascript','application/javascript'].includes(a.type))){const code=(n.childNodes||[]).map(x=>x.value||'').join('');if(code.trim()){const base=n.childNodes?.[0]?.sourceCodeLocation??{},originLine=(base.startLine??at.endLine??1)-1,originCol=(base.startCol??at.endCol??1)-1,absolute=p=>[originLine+p[0],p[1]+(p[0]===0?originCol:0)];for(const e of jsEdges(code,owner)){const q={...e,kind:'html-inline-'+e.kind,line:originLine+e.line,column:e.column+(e.line===0?originCol:0),callStart:absolute(e.callStart),callEnd:absolute(e.callEnd)};if(e.kind.startsWith('island-import:'))islandSites.push(q);else raw.push(q)}}}}
    if(tag==='link'&&String(a.rel||'').split(/\s+/).some(v=>['stylesheet','modulepreload','preload','icon','apple-touch-icon','manifest'].includes(v))&&a.href)raw.push({raw:a.href,kind:'html-link:'+a.rel,as:a.as??null,...loc});
    if(tag==='img'||tag==='source'){if(a.src)raw.push({raw:a.src,kind:'html-image',tag,alt:a.alt??null,width:a.width??null,height:a.height??null,loading:a.loading??null,...loc})}
    if(tag==='astro-island')for(const [key,kind]of [['component-url','html-island-component'],['renderer-url','html-island-renderer']])if(a[key])islandEdges.push({raw:a[key],kind,key,component:a['component-url'],renderer:a['renderer-url'],componentExport:a['component-export'],client:a.client,...loc})
    if(tag==='style'){const code=(n.childNodes||[]).map(x=>x.value||'').join('');const tree=postcss.parse(code);tree.walkDecls(x=>raw.push(...cssValue(x.value,'html-style-url')))}
    for(const k of n.childNodes||[])visit(k)
   }visit(doc);for(const e of islandEdges){for(const q of islandSites)if(q.kind==='html-inline-island-import:'+e.key){if(q.alias){if(e.key==='renderer-url'&&e.component==='/_astro/SiteSearch.CyoqXoau.js'&&e.renderer==='/_astro/client.BpK0GUeu.js'&&e.componentExport==='default'&&e.client==='load'&&islandEdges.filter(x=>x.key==='renderer-url'&&x.component===e.component&&x.renderer===e.renderer&&x.componentExport==='default'&&x.client==='load').length===1)raw.push({...e,alias:true,nativeLine:q.line,nativeColumn:q.column,callStart:q.callStart,callEnd:q.callEnd})}else raw.push({...e,callStart:q.callStart,callEnd:q.callEnd})}}
  }else if(owner.endsWith('.webmanifest')){const manifest=JSON.parse(source);raw=(manifest.icons||[]).filter(x=>typeof x.src==='string').map(x=>({raw:x.src,kind:'manifest-icon'}))}
  else if(/\.m?js$/.test(owner))raw=jsEdges(source,owner);
  else if(owner.endsWith('.css')){const tree=postcss.parse(source);tree.walkDecls(x=>raw.push(...cssValue(x.value,'css-url').map(e=>({...e,line:(x.source?.start?.line??1)-1,column:(x.source?.start?.column??1)-1}))));tree.walkAtRules('import',x=>{const m=/^\s*(['"])(.*?)\1/.exec(x.params);if(m)raw.push({raw:m[2],kind:'css-import'});else raw.push(...cssValue(x.params,'css-import'))})}
  const seen=new Set(),edges=[];for(const e of raw){const x=resolve(owner,e);if(!x)continue;const k=JSON.stringify(x);if(seen.has(k))continue;seen.add(k);edges.push(x);todo.push(x.path)}
  files[owner]={bytes:b.length,sha256:sha(b),edges}
 }
 return {entry,files}
}

function retainCompiled(dist,out){
 mkdirSync(out,{recursive:true});const rows=[];
 for(const p of walkFiles(join(dist,'_astro'))){const b=readFileSync(p),source=b.toString('utf8');if(!(source.includes('Shape_texture_datum')&&source.includes('Documentary graphics held'))&&!(source.includes('Record desk slab')&&source.includes('FICTIONAL RECORDS')&&source.includes('Ledger_group_')))continue;
  const file='/'+relative(dist,p).replaceAll('\\','/'),name=relative(join(dist,'_astro'),p).replaceAll('\\','/');need(!name.includes('/')&&!name.includes('..'),'flat exact emitted station chunk');writeFileSync(join(out,name),b);
  const candidates=[];const ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true});
  function walk(n,anc){if(n.type==='CallExpression'&&(field(n.callee,'intersectObject')||field(n.callee,'intersectObjects'))){const parent=anc.at(-1),a=n.arguments[1],f=anc.slice().reverse().find(fn),body=f?source.slice(f.start,f.end):'';candidates.push({line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),parent:parent?.type,ownerArgument:parent?.arguments?.[1]?source.slice(parent.arguments[1].start,parent.arguments[1].end):null,booleanAST:a??null,recognized:sourceBoolean(a),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)})}for(const c of child(n))walk(c,[...anc,n])}
  walk(ast,[]);rows.push({file,name,bytes:b.length,sha256:sha(b),candidates,accepted:sites(source,file)})
 }
 need(rows.length>0,'retain exact emitted station source chunks before strict scan');rows.sort((a,b)=>a.file.localeCompare(b.file));writeFileSync(join(out,'manifest.json'),JSON.stringify(rows,null,2)+'\n');return rows
}
async function minifierSelftest(){
 const m=await import('esbuild');need(m.version==='0.25.12','exact lock-pinned esbuild minifier');const input='export function fixture(ray,m,meshes,owners,pick){return [pick(ray.intersectObject(m,true),owners),pick(ray.intersectObjects(meshes,false),owners)]}';const output=m.transformSync(input,{minify:true,format:'esm',target:'esnext'}).code,ast=parse(output,{ecmaVersion:'latest',sourceType:'module',locations:true}),rows=[];
 function walk(n){if(n.type==='CallExpression'&&(field(n.callee,'intersectObject')||field(n.callee,'intersectObjects')))rows.push({call:output.slice(n.start,n.end),type:n.arguments[1].type,raw:output.slice(n.arguments[1].start,n.arguments[1].end),decoded:sourceBoolean(n.arguments[1])});for(const c of child(n))walk(c)}
 walk(ast);need(rows.length===2&&rows[0].type==='UnaryExpression'&&rows[0].raw==='!0'&&rows[0].decoded===true&&rows[1].type==='UnaryExpression'&&rows[1].raw==='!1'&&rows[1].decoded===false,'exact lock-pinned minifier idiom fixture');console.log(JSON.stringify({version:m.version,input,output,rows}))
}
// Execute the exact tracked default-framebuffer producer, not a hand
// reconstructed receipt. Actual browser APIs are modeled in this local test.
function gpuStackSelftest(){
 const runtime=readFileSync(new URL('./runtime.js',import.meta.url),'utf8'),start=runtime.indexOf(' for(const proto of [globalThis.WebGLRenderingContext?'),end=runtime.indexOf(' q.gl=',start);need(start>=0&&end>start,'exact runtime tracked GPU producer span');
 const frames=[],stats={clears:0,draws:0,badDraws:0,frame:0,operations:0},document={documentElement:{dataset:{theme:'light'}},getElementById:()=>canvas},canvas={id:'octo-model',ownerDocument:document,isConnected:true,width:242,height:300};let box={x:0,y:0,width:242.4,height:300,right:242.4,bottom:300},ord=0,returned=0;
 class GL{constructor(){this.canvas=canvas;this.FRAMEBUFFER_BINDING=1;this.COLOR_CLEAR_VALUE=2;this.VIEWPORT=3;this.framebuffer=null}getParameter(v){return v===1?this.framebuffer:v===2?[.9,.8,.7,1]:[0,0,242,300]}isContextLost(){return false}clear(){returned++}drawElements(){returned++}};
 const gl=new GL(),scope={WebGLRenderingContext:GL};new Function('globalThis','ids','contextStats','rect','devicePixelRatio','frames','oid','contextIDs','refs','document',runtime.slice(start,end))(scope,['octo-model'],()=>stats,()=>box,1,frames,()=>++ord,new Map([[gl,1]]),{own:{r:{domElement:canvas}}},document);
 function compiledOwnSource(){gl.clear();gl.drawElements()}
 compiledOwnSource();need(frames.length===2&&frames.every(v=>v.valid===true&&v.sourceBound===true&&typeof v.stack==='string'&&v.stack.includes('compiledOwnSource')),'actual positive tracked producer retains source-attributed stack for both clear and draw');
 function publishedCachedRAF(){gl.drawElements()}
 box={x:0,y:0,width:0,height:0,right:0,bottom:0};publishedCachedRAF();need(frames.length===3&&frames[2].valid===false&&frames[2].stack.includes('publishedCachedRAF')&&stats.badDraws===1,'actual invalid tracked producer retains exact originating stack');
 gl.framebuffer={};compiledOwnSource();need(frames.length===3&&returned===5&&stats.operations===5,'nondefault GPU calls do not forge tracked evidence; original calls still forwarded');
}
function selftest(){
 const d='async function m(){const title="Shape_texture_datum",hold="Documentary graphics held";function draw(){r.setClearColor(1);r.render(s,c);x.textContent="Metric GLB loaded"}}';
 const l='function rig(){const marker="Record desk slab",id="FICTIONAL RECORDS",k="Ledger_group_";function draw(){if(!ok())return;clear();r.render(s,c)}}';
 need(sites(d,'d').length===1&&sites(d,'d')[0].kind==='documentary','documentary exact lexical');
 need(sites(l,'l').length===1&&sites(l,'l')[0].kind==='desk','desk exact lexical');
 for(const x of ['r.render(s,c)','function f(){r.render(s,c)}',d.replace('Shape_texture_datum','Fake'),l.replace('Ledger_group_','Other'),l.replace('r.render(s,c)','r.render(x.s,c)')])need(!sites(x,'bad').length,'false lexical match');
 const dr=d.replace('function draw(){','function hit(){pick(ray.intersectObject(m,true),owners)}function draw(){'),lr=l.replace('function draw(){','function hit(){pick(ray.intersectObjects(meshes,false),owners)}function draw(){');need(sites(dr,'d').filter(x=>x.phase==='ray').length===1&&sites(lr,'l').filter(x=>x.phase==='ray').length===1,'exact native source ray callsites');need(!sites(dr.replace('ray.intersectObject(m,true)','ray.intersectObject(m,false)'),'d').some(x=>x.phase==='ray'),'wrong recursive owner');need(!sites(lr.replace('pick(ray.intersectObjects(meshes,false),owners)','other(ray.intersectObjects(meshes,false))'),'l').some(x=>x.phase==='ray'),'missing exact source owner map');
 const wr='function commit(){localStorage.setItem(k,n);say("Saved fictional record revision "+n)}';need(sites(wr,'w').length===1&&sites(wr,'w')[0].phase==='write','exact source write stack site');need(!sites(wr.replace('Saved fictional record revision','Other'),'w').length,'unrelated storage cannot become source write');const es=jsEdges('import x from "./a.js";import("./b.js");const q="./false.js";/* import "./comment.js" */ fetch("/asset.glb")','e');need(es.map(x=>x.raw).join('|')==='./a.js|./b.js|/asset.glb','actual syntax edges, no arbitrary string/comment');const st=jsEdges('import a from "./a.js";\nfetch("/a.glb"); import("./b.js")','e');need(st[0].line===0&&st[0].column===14&&JSON.stringify(st[0].callStart)==='[0,0]'&&st[1].line===1&&st[1].column===6&&JSON.stringify(st[1].callStart)==='[1,0]'&&st[2].kind==='esm-dynamic','exact literal and call source coordinates');const island=jsEdges('import(this.getAttribute("component-url"));import(this.getAttribute("renderer-url"))','e');need(island.map(x=>x.kind).join('|')==='island-import:component-url|island-import:renderer-url','exact finite island attribute import callsites');const deps=jsEdges('const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./a.js","./b.css","./unused.js"])))=>i.map(i=>d[i]);pre(()=>import("./a.js"),__vite__mapDeps([0,1]));','e');need(deps.filter(x=>x.kind==='vite-deps').map(x=>x.raw).join('|')==='./a.js|./b.css','only actual mapped preload indices');need(!deps.some(x=>x.raw==='./unused.js'),'unreferenced mapped item rejected');need(!jsEdges('const x=["./a.js"];const y=import(foo)','e').length,'no arbitrary dynamic import string');need(!jsEdges('import(this.getAttribute("other"))','e').length,'unrelated island attribute rejected');const drMin=dr.replace('m,true','m,!0'),lrMin=lr.replace('meshes,false','meshes,!1');need(sites(drMin,'d').some(x=>x.phase==='ray'&&x.recursive===true)&&sites(lrMin,'l').some(x=>x.phase==='ray'&&x.recursive===false),'exact canonical minified Boolean AST');for(const bad of ['!1','!2','!true','!!0','!0x0','!0.0','!(0)','! 0','!/*x*/0','1===1','1','flag'])need(!sites(dr.replace('m,true','m,'+bad),'d').some(x=>x.phase==='ray'),'not exact source/minifier true '+bad);for(const bad of ['!0','!2','!false','!!1','!0x1','!1.0','!(1)','! 1','!/*x*/1','0===1','0','flag'])need(!sites(lr.replace('meshes,false','meshes,'+bad),'l').some(x=>x.phase==='ray'),'not exact source/minifier false '+bad);const alias='const f=async()=>{let n=this.getAttribute("renderer-url"),[h,{default:p}]=await Promise.all([import(this.getAttribute("component-url")),n?import(n):()=>()=>{}]),u=0}',route='/simulations/equipment/07-08/simulator/index.html';const se=jsEdges(alias,route).filter(e=>e.alias);need(se.length===1&&se[0].column===alias.indexOf('import(n)')+7,'exact bound native renderer import Identifier coordinate');
 for(const bad of [alias.replace('n?import(n)','x?import(n)'),alias.replace('this.getAttribute("renderer-url")','x.getAttribute("renderer-url")'),alias.replace('Promise.all','Q.all'),alias.replace('component-url','renderer-url'),alias.replace(',[h,{default:p}]',',x=0,[h,{default:p}]'),alias.replace('()=>()=>{}','()=>()=>{return 1}')])need(!jsEdges(bad,route).some(e=>e.alias),'foreign renderer alias rejected');
 need(!jsEdges(alias,'/foreign.html').some(e=>e.alias),'renderer alias not authorized on unrelated route');gpuStackSelftest();console.log(JSON.stringify({positive:13,negative:44}));
}
if(process.argv[2]==='--selftest')selftest();else if(process.argv[2]==='--minifier-selftest')await minifierSelftest();else if(process.argv[2]==='--retain-compiled')retainCompiled(process.argv[3],process.argv[4]);else if(process.argv[2]==='--dependencies')console.log(JSON.stringify(await dependencies(process.argv[3])));else{
 const dist=process.argv[2];need(dist,'dist directory');let found=[];
 for(const p of walkFiles(join(dist,'_astro'))){const b=readFileSync(p),s=b.toString('utf8');if(!s.includes('Shape_texture_datum')&&!s.includes('Record desk slab'))continue;for(const a of sites(s,'/'+relative(dist,p).replaceAll('\\','/')))found.push({...a,bytes:b.length,sha256:sha(b)})}
 need(found.length===5&&found.map(x=>x.kind+'-'+x.phase).sort().join('|')==='desk-ray|desk-render|desk-write|documentary-ray|documentary-render','exact four native render/ray plus typed write call site: '+JSON.stringify(found));
 console.log(JSON.stringify(found,null,2));
}
