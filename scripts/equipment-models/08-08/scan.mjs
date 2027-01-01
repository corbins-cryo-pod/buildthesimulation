import {parse} from 'acorn';
import {readFileSync,readdirSync,statSync,mkdirSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join,dirname,relative} from 'node:path';
import {tmpdir} from 'node:os';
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
 const ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true}),out=[],renderGroups=new Map();
 const deskMarker=s=>s.includes('#eee3ce')&&s.includes('#282620')&&s.includes('#302f2d')&&s.includes('Twentieth Century');
 const docMarker=s=>s.includes('Original metric GLB loaded')&&s.includes('legacy visual poses can be previewed.');
 const visibleFilter=n=>n?.type==='CallExpression'&&field(n.callee,'filter')&&n.callee.object.type==='Identifier'&&n.arguments.length===1&&n.arguments[0].type==='ArrowFunctionExpression'&&n.arguments[0].params.length===1&&n.arguments[0].params[0].type==='Identifier'&&field(n.arguments[0].body,'visible')&&n.arguments[0].body.object.name===n.arguments[0].params[0].name;
 const vendorAlias=(n,anc)=>n?.type==='Identifier'&&anc.filter(fn).some(f=>f.body?.type==='BlockStatement'&&f.body.body.some(stmt=>stmt.type==='VariableDeclaration'&&stmt.declarations.some(v=>v.id?.name===n.name&&v.init?.type==='LogicalExpression'&&v.init.operator==='||'&&field(v.init.left,'URL')&&v.init.left.object?.name==='self'&&field(v.init.right,'webkitURL')&&v.init.right.object?.name==='self')));
 function visit(n,anc){
  const f=anc.slice().reverse().find(fn),body=f?source.slice(f.start,f.end):'',enclosing=anc.filter(fn).slice().reverse().map(x=>source.slice(x.start,x.end));
  const doc=enclosing.some(docMarker),desk=enclosing.some(deskMarker);
  if(n.type==='CallExpression'&&field(n.callee,'render')&&n.callee.object.type==='Identifier'&&n.arguments.length===2&&n.arguments.every(x=>x.type==='Identifier')&&f){
   const d=doc&&body.includes('.background'),l=desk&&!deskMarker(body)&&body.includes('.render(');
   if(d||l){const q={phase:'render',kind:d?'documentary':'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,renderer:n.callee.object.name,scene:n.arguments[0].name,camera:n.arguments[1].name,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)};out.push(q)}
  }
  if(n.type==='CallExpression'&&(field(n.callee,'intersectObject')||field(n.callee,'intersectObjects'))&&n.callee.object.type==='Identifier'&&n.arguments.length===2&&sourceBoolean(n.arguments[1])!==null&&f){
   const parent=anc.at(-1),d=doc&&n.callee.property.name==='intersectObject'&&n.arguments[0].type==='Identifier'&&sourceBoolean(n.arguments[1])===true,l=desk&&n.callee.property.name==='intersectObjects'&&visibleFilter(n.arguments[0])&&sourceBoolean(n.arguments[1])===false;
   if((d||l)&&parent?.type==='CallExpression'&&parent.arguments[0]===n&&parent.arguments[1]?.type==='Identifier'&&((d&&parent.arguments.length===3&&parent.arguments[2]?.type==='Identifier'&&parent.arguments[2].name!==parent.arguments[1].name)||(l&&parent.arguments.length===2)))out.push({phase:'ray',kind:d?'documentary':'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,ray:n.callee.object.name,model:source.slice(n.arguments[0].start,n.arguments[0].end),owners:parent.arguments[1].name,glazing:d?parent.arguments[2].name:null,recursive:sourceBoolean(n.arguments[1]),call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)});
  }
  if(n.type==='CallExpression'&&field(n.callee,'fillText')&&n.callee.object.type==='Identifier'&&n.arguments.length===3&&f&&desk&&body.includes('#eee3ce')&&body.includes('#282620')){
   const [t,x,y]=n.arguments;if(t.type==='Identifier'&&field(x,'x')&&field(y,'y')&&x.object.type==='Identifier'&&x.object.name===y.object.name)out.push({phase:'trayLabel',kind:'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)})
  }
  if(n.type==='CallExpression'&&n.callee?.type==='MemberExpression'&&!n.callee.computed&&n.arguments.length>0){
   const write=n.callee.property.name==='setItem'&&n.callee.object.name==='localStorage'&&body.includes('Write could not be confirmed')&&body.includes('Saved fictional seam revision'),deskBlob=n.callee.property.name==='createObjectURL'&&n.callee.object.name==='URL'&&enclosing.some(x=>x.includes('amada-fictional-seam-')),vendorBlob=n.arguments.length===1&&n.callee.property.name==='createObjectURL'&&vendorAlias(n.callee.object,anc)&&body.includes('new Blob')&&body.includes('.mimeType')&&source.includes('is missing URI and bufferView');
   if(write||deskBlob||vendorBlob)out.push({phase:write?'write':vendorBlob?'embeddedBlob':'blob',kind:vendorBlob?'vendor':'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)});
  }
  for(const c of child(n))visit(c,[...anc,n])
 }
 visit(ast,[]);
 return out
}
// Finite AMADA source asset registry, bound to the actual emitted fetch.
// The original approved model pins are not guessed from string occurrences:
// the two frozen records are joined lexically to the checked loader function.
const AMADA_ASSETS=Object.freeze({
 direct:{url:'/equipment/08-08/amada-wl-300a.glb',bytes:109332,sha256:'7c6bffb6122b9e955d5e1f36f54146329316818ee63d7dbca7abd9954f0a437f',nodes:6,meshes:22,triangles:1572},
 history:{url:'/simulations/crystal-palace/working-models/08-08.glb.gz',bytes:74251,sha256:'72f4dcfe4c206fbbdb6a754e66f93cd95f43cb1d26ea9b37ad11bcf7f14d6ae0',rawBytes:1045532,rawSHA:'c187cc2de8e41260c5df59fb3907715d51d51d4a92e4c937bf42454abcf08acc',nodes:139,meshes:139,triangles:15128}
});
const identifier=(n,k)=>n?.type==='Identifier'&&n.name===k;
function frozenObject(n){
 if(n?.type!=='CallExpression'||!field(n.callee,'freeze')||!identifier(n.callee.object,'Object')||n.arguments.length!==1||n.arguments[0]?.type!=='ObjectExpression')return null;
 const out=new Map();for(const p of n.arguments[0].properties){if(p.type!=='Property'||p.computed||p.method||p.shorthand||p.kind!=='init'||p.key.type!=='Identifier'||out.has(p.key.name))return null;out.set(p.key.name,p.value)}return out;
}
function sameRecord(n,want){
 const p=frozenObject(n);return p&&p.size===Object.keys(want).length&&Object.entries(want).every(([k,v])=>p.get(k)?.type==='Literal'&&p.get(k).value===v);
}
function declarationNames(n){
 if(!n)return [];
 if(n.type==='Identifier')return [n.name];
 if(n.type==='RestElement')return declarationNames(n.argument);
 if(n.type==='AssignmentPattern')return declarationNames(n.left);
 if(n.type==='ArrayPattern')return n.elements.flatMap(declarationNames);
 if(n.type==='ObjectPattern')return n.properties.flatMap(p=>declarationNames(p.value??p.argument));
 return [];
}
// Collect all declarations/rebindings of a name along the actual function
// scope, conservatively treating nested blocks as potentially shadowing.
// Never confuse a sibling function's local binding with this load site.
function scopeLedger(scope){
 const bindings=[],writes=[];
 const add=n=>bindings.push(...declarationNames(n));
 if(fn(scope))for(const p of scope.params)add(p);
 function visit(n){
  if(n!==scope&&fn(n)){if(n.type==='FunctionDeclaration')add(n.id);return}
  if(n.type==='VariableDeclarator')add(n.id);
  if(n.type==='ClassDeclaration')add(n.id);
  if(n.type==='ImportDeclaration')for(const x of n.specifiers)add(x.local);
  if(n.type==='CatchClause')add(n.param);
  if(n.type==='AssignmentExpression')writes.push(...declarationNames(n.left));
  if(n.type==='UpdateExpression')writes.push(...declarationNames(n.argument));
  if(n.type==='ForInStatement'||n.type==='ForOfStatement')writes.push(...declarationNames(n.left));
  for(const c of child(n))visit(c)
 }
 visit(scope);return {bindings,writes};
}
function checkedAssetEdges(ast,source,file){
 const maps=[];
 for(const stmt of ast.body){const decl=stmt.type==='ExportNamedDeclaration'?stmt.declaration:stmt;if(decl?.type!=='VariableDeclaration'||decl.kind!=='const')continue;for(const v of decl.declarations){const p=frozenObject(v.init);if(v.id.type==='Identifier'&&p?.size===2&&sameRecord(p.get('direct'),AMADA_ASSETS.direct)&&sameRecord(p.get('history'),AMADA_ASSETS.history))maps.push({v,p})}}
 if(maps.length!==1)return [];
 const {v:map,p}=maps[0],name=map.id.name,global=scopeLedger(ast),edges=[];
 if(global.bindings.filter(x=>x===name).length!==1||global.writes.includes(name)||global.bindings.includes('Object')||global.bindings.includes('fetch')||global.writes.includes('fetch')||global.writes.includes('Object'))return [];
 function visit(n,anc){
  if(n.type==='FunctionDeclaration'&&n.async===true&&!n.generator&&n.params.length===1&&n.params[0].type==='Identifier'){
   const param=n.params[0].name,body=n.body.body,[init,guard,read,verify]=body;
   const ds=init?.type==='VariableDeclaration'?init.declarations:[],[pin,res]=ds,idx=pin?.init,awaited=res?.init,call=awaited?.argument;
   if(ds.length===2&&pin.id.type==='Identifier'&&res.id.type==='Identifier'&&new Set([param,pin.id.name,res.id.name,name,'fetch']).size===5&&idx?.type==='MemberExpression'&&idx.computed&&identifier(idx.object,name)&&identifier(idx.property,param)&&awaited?.type==='AwaitExpression'&&call?.type==='CallExpression'&&identifier(call.callee,'fetch')&&call.arguments.length===1&&field(call.arguments[0],'url')&&identifier(call.arguments[0].object,pin.id.name)){
    const parentScopes=anc.filter(fn).map(scopeLedger),local=scopeLedger(n),sameName=x=>[name,'fetch','Object'].includes(x);
    const clean=parentScopes.every(z=>!z.bindings.some(sameName)&&!z.writes.some(sameName))&&!local.bindings.some(sameName)&&!local.writes.some(sameName)&&[param,pin.id.name,res.id.name].every(x=>local.bindings.filter(k=>k===x).length===1&&!local.writes.includes(x));
    const throws=(stmt,msg)=>stmt?.type==='ThrowStatement'&&stmt.argument?.type==='CallExpression'&&identifier(stmt.argument.callee,'Error')&&stmt.argument.arguments.length===1&&stmt.argument.arguments[0].type==='Literal'&&stmt.argument.arguments[0].value===msg;
    const ok=guard?.type==='IfStatement'&&!guard.alternate&&guard.test.type==='UnaryExpression'&&guard.test.operator==='!'&&field(guard.test.argument,'ok')&&identifier(guard.test.argument.object,res.id.name)&&throws(guard.consequent,'Original source response unavailable');
    const rd=read?.type==='VariableDeclaration'&&read.declarations.length===1?read.declarations[0]:null,rdCall=rd?.init?.argument;
    const bytes=rd?.id.type==='Identifier'&&rd.init?.type==='AwaitExpression'&&rdCall?.type==='CallExpression'&&field(rdCall.callee,'arrayBuffer')&&identifier(rdCall.callee.object,res.id.name)&&rdCall.arguments.length===0;
    const check=verify?.test,left=check?.left,right=check?.right,hash=right?.left?.argument;
    const custody=bytes&&verify?.type==='IfStatement'&&!verify.alternate&&check?.type==='LogicalExpression'&&check.operator==='||'&&left?.type==='BinaryExpression'&&left.operator==='!=='&&field(left.left,'byteLength')&&identifier(left.left.object,rd.id.name)&&field(left.right,'bytes')&&identifier(left.right.object,pin.id.name)&&right?.type==='BinaryExpression'&&right.operator==='!=='&&right.left?.type==='AwaitExpression'&&hash?.type==='CallExpression'&&hash.arguments.length===1&&identifier(hash.arguments[0],rd.id.name)&&field(right.right,'sha256')&&identifier(right.right.object,pin.id.name)&&throws(verify.consequent,'Original source bytes do not match the pinned model.');
    if(clean&&ok&&custody)for(const key of ['direct','history']){
     const literal=frozenObject(p.get(key)).get('url'),arg=call.arguments[0];edges.push({raw:literal.value,kind:'explicit-loader',loaderMethod:'fetch',assetKey:key,registrySha256:AMADA_ASSETS[key].sha256,line:arg.loc.start.line-1,column:arg.loc.start.column,callStartLine:call.loc.start.line-1,callStartColumn:call.loc.start.column,callEndLine:call.loc.end.line-1,callEndColumn:call.loc.end.column,registryLine:literal.loc.start.line-1,registryColumn:literal.loc.start.column,functionSha256:sha(source.slice(n.start,n.end))})
    }
   }
  }
  for(const c of child(n))visit(c,[...anc,n])
 }
 visit(ast,[]);return edges.length===2?edges:[];
}
// Actual syntax-owned emitted dependencies, not arbitrary matching strings.
function jsEdges(source,file){
 let ast;try{ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true})}catch{ast=parse(source,{ecmaVersion:'latest',sourceType:'script',locations:true})}
 const out=[],lit=n=>n?.type==='Literal'&&typeof n.value==='string',constants=new Map(),duplicates=new Set();
 function declared(n){if(n.type==='VariableDeclarator'&&n.id?.type==='Identifier'&&lit(n.init)){if(constants.has(n.id.name))duplicates.add(n.id.name);else constants.set(n.id.name,n.init.value==='\/equipment\/08-08\/'?n.init.value:undefined)}for(const c of child(n))declared(c)}declared(ast);
 const value=n=>lit(n)?n.value:n?.type==='Identifier'&&!duplicates.has(n.name)?constants.get(n.name):n?.type==='BinaryExpression'&&n.operator==='+'&&typeof value(n.left)==='string'&&typeof value(n.right)==='string'?value(n.left)+value(n.right):undefined;
 const add=(n,kind,call=null,extra={})=>{const v=value(n);if(typeof v==='string')out.push({raw:v,kind,...extra,line:n.loc.start.line-1,column:n.loc.start.column,...(call?{callStartLine:call.loc.start.line-1,callStartColumn:call.loc.start.column,callEndLine:call.loc.end.line-1,callEndColumn:call.loc.end.column}:{})})};
 function walk(n,anc){
  if(['ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration'].includes(n.type))add(n.source,'esm-static',n);
  if(n.type==='ImportExpression')add(n.source,'esm-dynamic',n);
  if(n.type==='NewExpression'&&n.callee.type==='Identifier'&&n.callee.name==='URL'&&n.arguments[1]?.type==='MemberExpression'&&n.arguments[1].object?.type==='MetaProperty')add(n.arguments[0],'module-url');
  if(n.type==='CallExpression'&&(n.callee.type==='Identifier'&&n.callee.name==='fetch'||field(n.callee,'loadAsync')||field(n.callee,'load')))add(n.arguments[0],'explicit-loader',n,{loaderMethod:n.callee.type==='Identifier'?n.callee.name:n.callee.property.name});
  if(n.type==='ArrayExpression'&&n.elements.every(lit)&&anc.some(x=>x.type==='VariableDeclarator'&&x.id?.name?.startsWith('__vite__mapDeps'))&&anc.some(x=>x.type==='AssignmentExpression'&&field(x.left,'f')&&x.right===n))for(const x of n.elements)add(x,'vite-deps');
  for(const c of child(n))walk(c,[...anc,n])
 }
 walk(ast,[]);return [...out,...checkedAssetEdges(ast,source,file)]
}
// Parse the raw inline script body from the end of its actual open tag,
// not the tag start or normalized child-node text. Convert all AST points,
// including both ends of loader spans, to the emitted document coordinates.
function inlineEdges(source,start,end,file){
 const prefix=source.slice(0,start),lines=prefix.split(/\r\n|[\n\r\u2028\u2029]/),baseLine=lines.length-1,baseColumn=lines.at(-1).length;
 return jsEdges(source.slice(start,end),file).map(e=>{
  const r={...e,kind:'html-inline-'+e.kind,line:baseLine+e.line,column:(e.line===0?baseColumn:0)+e.column};
  if(e.callStartLine!==undefined){r.callStartLine=baseLine+e.callStartLine;r.callStartColumn=(e.callStartLine===0?baseColumn:0)+e.callStartColumn;r.callEndLine=baseLine+e.callEndLine;r.callEndColumn=(e.callEndLine===0?baseColumn:0)+e.callEndColumn}
  return r;
 });
}
async function dependencies(dist,observe=null){
 const {parse:parseHTML}=await import('parse5'),{default:postcss}=await import('postcss');
 const entry='/simulations/equipment/08-08/review/index.html',origin='http://amada-build.invalid',files={},todo=[entry];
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
 while(todo.length){const owner=todo.pop();if(files[owner])continue;const b=readFileSync(join(dist,owner.slice(1))),source=b.toString('utf8');observe?.(owner,b,files);let raw=[];
  if(owner.endsWith('.html')){
   const doc=parseHTML(source,{sourceCodeLocationInfo:true});function visit(n){const a=Object.fromEntries((n.attrs||[]).map(x=>[x.name,x.value])),tag=n.tagName||'',at=n.sourceCodeLocation?.startTag??n.sourceCodeLocation??{},loc={line:(at.startLine??1)-1,column:(at.startCol??1)-1};
    const add=(k,kind)=>{if(a[k])raw.push({raw:a[k],kind,...loc})};
    if(tag==='script'){add('src','html-script');if(!a.src&&(!a.type||['module','text/javascript','application/javascript'].includes(a.type))){const start=n.sourceCodeLocation?.startTag?.endOffset,end=n.sourceCodeLocation?.endTag?.startOffset;if(Number.isInteger(start)&&Number.isInteger(end)&&source.slice(start,end).trim())raw.push(...inlineEdges(source,start,end,owner))}}
    if(tag==='link'&&String(a.rel||'').split(/\s+/).some(v=>['stylesheet','modulepreload','preload','icon','apple-touch-icon','manifest'].includes(v)))raw.push({raw:a.href,kind:'html-link:'+a.rel,as:a.as??null,tag,...loc});
    if(tag==='img'||tag==='source')add('src','html-image');
    if(tag==='astro-island'){add('component-url','html-island-component');add('renderer-url','html-island-renderer')}
    if(tag==='style'){const code=(n.childNodes||[]).map(x=>x.value||'').join('');const tree=postcss.parse(code);tree.walkDecls(x=>raw.push(...cssValue(x.value,'html-style-url')))}
    for(const k of n.childNodes||[])visit(k)
   }visit(doc)
  }else if(owner.endsWith('.webmanifest')){const manifest=JSON.parse(source);raw=(manifest.icons||[]).filter(x=>typeof x.src==='string').map(x=>({raw:x.src,kind:'manifest-icon'}))}
  else if(/\.m?js$/.test(owner))raw=jsEdges(source,owner);
  else if(owner.endsWith('.css')){const tree=postcss.parse(source);tree.walkDecls(x=>raw.push(...cssValue(x.value,'css-url').map(e=>({...e,line:(x.source?.start?.line??1)-1,column:(x.source?.start?.column??1)-1}))));tree.walkAtRules('import',x=>{const m=/^\s*(['"])(.*?)\1/.exec(x.params);if(m)raw.push({raw:m[2],kind:'css-import'});else raw.push(...cssValue(x.params,'css-import'))})}
  const seen=new Set(),edges=[];for(const e of raw){const x=resolve(owner,e);if(!x)continue;const k=JSON.stringify(x);if(seen.has(k))continue;seen.add(k);edges.push(x);todo.push(x.path)}
  files[owner]={bytes:b.length,sha256:sha(b),edges}
 }
 const expected=Object.entries(AMADA_ASSETS);
 const owned=Object.values(files).flatMap(v=>v.edges).filter(e=>e.assetKey!==undefined);
 // The raw source/synthetic retention fixture lacks a bundled registry;
 // production graph closure is independently required by build-index below.
 if(owned.length)need(owned.length===2&&new Set(owned.map(e=>e.parent)).size===1&&expected.every(([k,v])=>owned.some(e=>e.assetKey===k&&e.path===v.url&&e.url===v.url&&e.registrySha256===v.sha256)),'exact finite two source-owned AMADA model dependencies');
 return {entry,files}
}

// Finite source-owned chunk identities, independent of function name minification.
export function sourceClasses(source){
 const has=(...words)=>words.every(w=>source.includes(w));
 return [
  ...(has('legacy visual poses can be previewed.','Original metric GLB loaded')?['documentary']:[]),
  ...(has('Detached fictional seam comparison base','Matched locus edge')?['desk']:[]),
  ...(has('Saved fictional seam revision','amada-fictional-seam-report-')?['state']:[]),
  ...(has('THREE.GLTFLoader:','is missing URI and bufferView')?['vendor']:[])
 ];
}
const exactEight=rows=>rows.length===8&&rows.map(x=>x.kind+'-'+x.phase).sort().join('|')==='desk-blob|desk-ray|desk-render|desk-trayLabel|desk-write|documentary-ray|documentary-render|vendor-embeddedBlob';
function rayDiagnostics(source){
 const candidates=[],ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true});
 function walk(n,anc){if(n.type==='CallExpression'&&(field(n.callee,'intersectObject')||field(n.callee,'intersectObjects'))){const parent=anc.at(-1),a=n.arguments[1],f=anc.slice().reverse().find(fn),body=f?source.slice(f.start,f.end):'';candidates.push({line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),parent:parent?.type,ownerArgument:parent?.arguments?.[1]?source.slice(parent.arguments[1].start,parent.arguments[1].end):null,glazingArgument:parent?.arguments?.[2]?source.slice(parent.arguments[2].start,parent.arguments[2].end):null,argumentCount:parent?.arguments?.length??null,booleanAST:a??null,recognized:sourceBoolean(a),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)})}for(const c of child(n))walk(c,[...anc,n])}
 walk(ast,[]);return candidates
}
const scopedReviewCSS=file=>/^\/_astro\/review\.[A-Za-z0-9_-]{8}\.css$/.test(file);
async function retainCompiled(dist,out){
 mkdirSync(out,{recursive:true});
 const rawRows=[],diag=[],write=(n,v)=>writeFileSync(join(out,n),JSON.stringify(v,null,2)+'\n');
 const observe=(file,b)=>{
  // Exact route, source-owned scoped review stylesheet and every discovered ESM module are preserved before parsing
  // that file. If parse/graph fails, partial raw and diagnostic outcome survive.
  if(file!=='/simulations/equipment/08-08/review/index.html'&&!/\.m?js$/.test(file)&&!scopedReviewCSS(file))return;
  const name=file.slice(1);need(!name.split('/').some(x=>!x||x==='.'||x==='..'),'exact emitted route module path');
  const dst=join(out,'raw',name);mkdirSync(dirname(dst),{recursive:true});writeFileSync(dst,b);
  rawRows.push({file,raw:'raw/'+name,bytes:b.length,sha256:sha(b)});
  write('raw-manifest.json',rawRows.slice().sort((a,b)=>a.file.localeCompare(b.file)));
 };
 let graph;
 try{
  graph=await dependencies(dist,observe);write('route-graph.json',graph);
  const scope=Object.keys(graph.files).filter(scopedReviewCSS),owned=graph.files[graph.entry].edges.filter(e=>scopedReviewCSS(e.path));
  need(scope.length===1&&owned.length===1&&owned[0].kind==='html-link:stylesheet'&&owned[0].tag==='link'&&owned[0].raw===scope[0]&&owned[0].url===scope[0]&&owned[0].path===scope[0]&&owned[0].parent===graph.entry&&graph.files[scope[0]].edges.length===0,'exact single graph-resolved direct source review stylesheet with no foreign dependency');
  need(rawRows.filter(r=>scopedReviewCSS(r.file)).length===1&&rawRows.some(r=>r.file===scope[0]&&r.bytes===graph.files[scope[0]].bytes&&r.sha256===graph.files[scope[0]].sha256),'exact retained source review stylesheet raw body');
 }catch(e){write('retention-status.json',{stage:'graph',error:String(e)});throw e}
 const candidates=rawRows.filter(r=>r.file.startsWith('/_astro/')&&/\.m?js$/.test(r.file)).map(r=>({...r,classes:sourceClasses(readFileSync(join(out,r.raw),'utf8'))})).filter(r=>r.classes.length>0).sort((a,b)=>a.file.localeCompare(b.file));
 // Candidate manifest always precedes strict structural site() checking.
 write('candidate-manifest.json',candidates);
 for(const r of candidates){
  const source=readFileSync(join(out,r.raw),'utf8');let rays=null,error=null;
  try{rays=rayDiagnostics(source)}catch(e){error=String(e)}
  diag.push({...r,candidates:rays,error});write('candidate-ast.json',diag);
 }
 write('candidate-ast.json',diag);
 const rows=[];
 try{
  need(candidates.length>0,'retain exact emitted station source chunks before strict scan');
  need(diag.every(x=>x.error===null),'parsed all finite emitted source candidates');
  for(const r of diag){
   const b=readFileSync(join(out,r.raw)),source=b.toString('utf8'),accepted=sites(source,r.file);
   if(!accepted.length){need(r.candidates.length===0,'no unaccounted action ray in diagnostic-only source chunk');continue}
   const name=relative('_astro',r.file.slice(1)).replaceAll('\\','/');need(!name.includes('/')&&!name.includes('..'),'flat exact emitted station chunk');
   writeFileSync(join(out,name),b);rows.push({file:r.file,name,bytes:r.bytes,sha256:r.sha256,candidates:r.candidates,accepted});
  }
  const found=rows.flatMap(r=>r.accepted.map(q=>({...q,bytes:r.bytes,sha256:r.sha256})));
  need(exactEight(found),'exact four native render/ray and four static sites: '+JSON.stringify(found));
  write('manifest.json',rows);write('retention-status.json',{stage:'accepted',error:null});return found
 }catch(e){write('retention-status.json',{stage:'strict-sites',error:String(e)});throw e}
}
async function minifierSelftest(){
 const m=await import('esbuild');need(m.version==='0.25.12','exact pinned esbuild');
 const input='export function fixture(ray,m,meshes,owners,pick){return [pick(ray.intersectObject(m,true),owners),pick(ray.intersectObjects(meshes,false),owners)]}',output=m.transformSync(input,{minify:true,format:'esm',target:'esnext'}).code,ast=parse(output,{ecmaVersion:'latest',sourceType:'module',locations:true}),rows=[];
 function scan(n){if(n.type==='CallExpression'&&(field(n.callee,'intersectObject')||field(n.callee,'intersectObjects')))rows.push({call:output.slice(n.start,n.end),type:n.arguments[1].type,raw:output.slice(n.arguments[1].start,n.arguments[1].end),decoded:sourceBoolean(n.arguments[1])});for(const c of child(n))scan(c)}scan(ast);
 need(rows.length===2&&rows[0].raw==='!0'&&rows[0].decoded===true&&rows[1].raw==='!1'&&rows[1].decoded===false,'exact actual minifier booleans');
 const sourceFiles=['review-client.mjs','seam-rig.mjs','seam-client.mjs','GLTFLoader.js'];
 const all=[],markerMinified=sourceFiles.map((file,i)=>{const raw=readFileSync(i===3?'node_modules/three/examples/jsm/loaders/'+file:'src/lib/equipment/08-08/'+file,'utf8'),text=m.transformSync(raw,{minify:true,format:'esm',target:'esnext'}).code,classes=sourceClasses(text);need(classes.join('|')===['documentary','desk','state','vendor'][i],'exact minified source marker '+file);all.push(text);return{file,classes,bytes:Buffer.byteLength(text),sha256:sha(text),sites:sites(text,file).map(x=>x.kind+'-'+x.phase).sort()}});
 const combinedClasses=sourceClasses(all.join('\n'));need(combinedClasses.join('|')==='documentary|desk|state|vendor'&&markerMinified.flatMap(x=>x.sites).sort().join('|')==='desk-blob|desk-ray|desk-render|desk-trayLabel|desk-write|documentary-ray|documentary-render|vendor-embeddedBlob','exact eight minified source sites');
 const bundle=m.buildSync({stdin:{contents:"import './src/lib/equipment/08-08/review-client.mjs';import './src/lib/equipment/08-08/seam-client.mjs';",resolveDir:process.cwd()},bundle:true,tsconfigRaw:{compilerOptions:{}},format:'esm',minify:true,target:'esnext',external:['three','three/*'],write:false}).outputFiles[0].text,bundledRows=sites(bundle,'modeled-route').map(x=>({kind:x.kind,phase:x.phase,owners:x.owners??null,glazing:x.glazing??null}));need(bundledRows.length===7&&bundledRows.filter(x=>x.phase==='ray').every(x=>typeof x.owners==='string'&&(x.kind==='documentary'?typeof x.glazing==='string'&&x.glazing!==x.owners:x.glazing===null)),'exact modeled combined local module lexical ownership');const bundled={bytes:Buffer.byteLength(bundle),sha256:sha(bundle),sites:bundledRows};
 const runtime=readFileSync('scripts/equipment-models/08-08/runtime.js','utf8'),wrapped='('+runtime+')('+JSON.stringify({key:'bts.equipment.08-08.seam-review.v1',seed:null,seedEnabled:false,seedId:'fixture'})+')';
 const wrapAST=parse(wrapped,{ecmaVersion:'latest',sourceType:'script'});need(wrapAST.body.length===1&&wrapAST.body[0].expression.type==='CallExpression'&&wrapAST.body[0].expression.callee.type==='FunctionExpression','exact browser runtime injected wrapper syntax');
 console.log(JSON.stringify({version:m.version,input,output,rows,markerMinified,combinedClasses,bundled,runtimeWrapperSha:sha(wrapped)}));
}
async function assetDependencyFixture(){
 const a=readFileSync('src/lib/equipment/08-08/documentary.mjs','utf8'),b=readFileSync('src/lib/equipment/08-08/review-client.mjs','utf8');
 const opts={ecmaVersion:'latest',sourceType:'module',locations:true},astA=parse(a,opts),astB=parse(b,opts);
 const decl=astA.body.find(x=>x.type==='ExportNamedDeclaration'&&x.declaration?.declarations?.some(v=>identifier(v.id,'assets')));
 let loader;function visit(n){if(n.type==='FunctionDeclaration'&&identifier(n.id,'checkedAsset'))loader=n;for(const c of child(n))visit(c)}visit(astB);
 need(decl&&loader,'exact original source registry and checked loader');
 const table=a.slice(decl.start,decl.end),load=b.slice(loader.start,loader.end),raw=table+'\n'+load;
 const rows=x=>jsEdges(x,'fixture').filter(e=>e.assetKey!==undefined);
 function positive(x){const q=rows(x);need(q.length===2&&q.every(e=>e.loaderMethod==='fetch'&&e.raw===AMADA_ASSETS[e.assetKey].url&&e.registrySha256===AMADA_ASSETS[e.assetKey].sha256)&&q[0].callStartColumn===q[1].callStartColumn&&q[0].functionSha256===q[1].functionSha256,'exact finite source-bound native assets');return q}
 positive(raw);const esbuild=await import('esbuild');positive(esbuild.transformSync(raw,{minify:true,format:'esm',target:'esnext'}).code);
 const corrupt=[
 raw.replace('export const assets','export let assets'),raw.replace('Object.freeze({','({'),raw.replace('direct:Object.freeze','wrong:Object.freeze'),
 raw.replace('/equipment/08-08/amada-wl-300a.glb','/equipment/08-08/other.glb'),raw.replace('bytes:109332','bytes:109331'),
 raw.replace(AMADA_ASSETS.history.sha256,'0'.repeat(64)),raw.replace(AMADA_ASSETS.history.rawSHA,'0'.repeat(64)),
 raw.replace('assets[name]','assets[other]'),raw.replace('fetch(pin.url)','fetch(other.url)'),raw.replace('fetch(pin.url)','fetch(pin.bytes)'),
 raw.replace('fetch(pin.url)','fetch(pin.url,{})'),raw.replace('fetch(pin.url)','loader.loadAsync(pin.url)'),
 raw.replace('!response.ok','response.ok'),raw.replace('bytes.byteLength!==pin.bytes','bytes.byteLength===pin.bytes'),
 raw.replace('await hash(bytes)!==pin.sha256','await hash(bytes)===pin.sha256'),
 table+'\nfunction foreign(assets){'+load+'}',table+'\nfunction foreign(fetch){'+load+'}',
 raw.replace('const pin=assets[name]','const pin=assets[name]').replace('if(!response.ok)','pin=other;if(!response.ok)'),
 table+'\n'+load+'\n'+load.replace('checkedAsset','otherCheckedAsset'),table+'\nconst extra='+table.slice(table.indexOf('Object.freeze'))+'\n'+load
 ];
 let n=0;for(const x of corrupt){need(x!==raw&&rows(x).length===0,'reject foreign or mutated frozen registry/fetch identity '+n);n++}
 return {positive:2,negative:n};
}
async function selftest(){
 const d=readFileSync('src/lib/equipment/08-08/review-client.mjs','utf8'),l=readFileSync('src/lib/equipment/08-08/seam-rig.mjs','utf8'),c=readFileSync('src/lib/equipment/08-08/seam-client.mjs','utf8'),v=readFileSync('node_modules/three/examples/jsm/loaders/GLTFLoader.js','utf8');
 need(exactEight([...sites(d,'doc'),...sites(l,'desk'),...sites(c,'state'),...sites(v,'vendor')]),'exact eight raw source sites');
 need(sites(d.replace('intersectObject(active,true)','intersectObject(active,!0)'),'doc').some(x=>x.phase==='ray')&&sites(l.replace('meshes.filter(m=>m.visible),false','meshes.filter(m=>m.visible),!1'),'desk').some(x=>x.phase==='ray'),'canonical minifier booleans');
 let negatives=0;for(const q of ['!1','!2','!true','!!0','!0x0','!0.0','!(0)','! 0','!/*x*/0','1===1','1','flag']){need(!sites(d.replace('intersectObject(active,true)','intersectObject(active,'+q+')'),'doc').some(x=>x.phase==='ray'),'recursive true');negatives++}
 for(const q of ['!0','!2','!false','!!1','!0x1','!1.0','!(1)','! 1','!/*x*/1','0===1','0','flag']){need(!sites(l.replace('meshes.filter(m=>m.visible),false','meshes.filter(m=>m.visible),'+q),'desk').some(x=>x.phase==='ray'),'recursive false');negatives++}
 for(const q of ['meshes','meshes.filter(m=>!m.visible)','meshes.filter(m=>m.hidden)','meshes.filter(m=>x.visible)']){need(!sites(l.replace('meshes.filter(m=>m.visible),false',q+',false'),'desk').some(x=>x.phase==='ray'),'exact visible mesh filter');negatives++}
 for(const replacement of ['g.fillText(text,fit.x,fit.y,470)','g.fillText(text,fit.x,other.y)','g.fillText(text,fit.x,fit.x)']){need(!sites(l.replace('g.fillText(text,fit.x,fit.y)',replacement),'desk').some(x=>x.phase==='trayLabel'),'reject inexact aspect-fit text call');negatives++}
 need(!sites(v.replace('URL.createObjectURL( blob )','URL.createObjectURL( blob, 2 )').replace('sourceDef.mimeType','sourceDef.type'),'vendor').some(x=>x.phase==='embeddedBlob'),'reject unrelated vendor blob');negatives++;
 for(const q of ['ownerSet','null','[]','{has(){return true}}','glazingSet,extra']){need(!sites(d.replace('ownerSet,glazingSet);if(a)','ownerSet,'+q+');if(a)'),'doc').some(x=>x.phase==='ray'),'reject missing/inexact/distinct glazing argument');negatives++}
 const inline='<html>\r\n<script type="module">import z from "./z.js";\nfetch("/data.json")</script>',start=inline.indexOf('>import')+1,end=inline.indexOf('</script>'),edges=inlineEdges(inline,start,end,'/index.html');need(edges.length===2&&edges[0].line===1&&edges[1].line===2&&edges[1].callStartColumn===0,'exact inline source coordinates');
 for(const q of ['', 'legacy visual poses can be previewed.','Detached fictional seam comparison base','amada-fictional-seam-','Original metric GLB loaded','Matched locus edge','amada-fictional-seam-report-','is missing URI and bufferView']){need(!sourceClasses(q).length,'incomplete candidate');negatives++}
 const root=mkdtempSync(join(tmpdir(),'amada-retention-')),dist=join(root,'dist'),out=join(root,'out'),entry=join(dist,'simulations/equipment/08-08/review/index.html'),astro=join(dist,'_astro');const save=(p,s)=>{mkdirSync(dirname(p),{recursive:true});writeFileSync(p,s)};
 try{
  const html='<link rel="stylesheet" href="/_astro/review.ABCdef12.css"><script type="module" src="/_astro/doc.js"></script><script type="module" src="/_astro/desk.js"></script><script type="module" src="/_astro/state.js"></script><script type="module" src="/_astro/vendor.js"></script>';save(entry,html);const css='.amda-loci{max-height:28rem;overflow:auto;padding-bottom:1px}';save(join(astro,'review.ABCdef12.css'),css);
  for(const [n,s]of [['doc',d],['desk',l],['state',c],['vendor',v],['unreachable',d]])save(join(astro,n+'.js'),s);
  need(exactEight(await retainCompiled(dist,out)),'exact finite candidate retention');
  need(readFileSync(join(out,'raw/_astro/review.ABCdef12.css'),'utf8')===css&&JSON.parse(readFileSync(join(out,'raw-manifest.json'))).filter(x=>scopedReviewCSS(x.file)).length===1,'exact current graph-owned source scoped stylesheet raw');
  for(const [i,mut]of [html.replace('<link rel="stylesheet" href="/_astro/review.ABCdef12.css">',''),html.replace('rel="stylesheet"','rel="preload"'),html+'<link rel="stylesheet" href="/_astro/review.ZYX987ab.css">'].entries()){
   save(join(astro,'review.ZYX987ab.css'),css);save(entry,mut);const bad=join(root,'scope-'+i);let rejected=false;try{await retainCompiled(dist,bad)}catch{rejected=true}need(rejected&&JSON.parse(readFileSync(join(bad,'retention-status.json'))).stage==='graph','missing/nonstylesheet/duplicate finite scoped stylesheet source ownership');negatives++;
  }save(entry,html);
  need(JSON.parse(readFileSync(join(out,'candidate-manifest.json'))).length===4&&JSON.parse(readFileSync(join(out,'manifest.json'))).length===4,'four site-bearing candidate chunks');
  save(join(astro,'doc.js'),d.replace('intersectObject(active,true)','intersectObject(active,false)'));const fail=join(root,'fail');let rejected=false;try{await retainCompiled(dist,fail)}catch{rejected=true}need(rejected&&JSON.parse(readFileSync(join(fail,'retention-status.json'))).stage==='strict-sites','retain exact strict false ray before fail');negatives++;
  save(join(astro,'doc.js'),d+'\n?');const mal=join(root,'malformed');rejected=false;try{await retainCompiled(dist,mal)}catch{rejected=true}need(rejected&&readFileSync(join(mal,'raw/_astro/doc.js')).equals(readFileSync(join(astro,'doc.js')))&&JSON.parse(readFileSync(join(mal,'retention-status.json'))).stage==='graph','retain exact malformed generated body before parse fail');negatives++;
 }finally{rmSync(root,{recursive:true,force:true})}
 const a=await assetDependencyFixture();console.log(JSON.stringify({positive:7+a.positive,negative:negatives+a.negative}));
}
if(process.argv[2]==='--selftest')await selftest();else if(process.argv[2]==='--minifier-selftest')await minifierSelftest();else if(process.argv[2]==='--retain-compiled')await retainCompiled(process.argv[3],process.argv[4]);else if(process.argv[2]==='--dependencies')console.log(JSON.stringify(await dependencies(process.argv[3])));else{
 const dist=process.argv[2];need(dist,'dist directory');const graph=await dependencies(dist);let found=[];
 for(const file of Object.keys(graph.files).sort((a,b)=>a.localeCompare(b))){if(!file.startsWith('/_astro/')||!/\.m?js$/.test(file))continue;const b=readFileSync(join(dist,file.slice(1))),s=b.toString('utf8');if(!sourceClasses(s).length)continue;for(const a of sites(s,file))found.push({...a,bytes:b.length,sha256:sha(b)})}
 need(exactEight(found),'exact four native render/ray and four static sites: '+JSON.stringify(found));
 console.log(JSON.stringify(found,null,2));
}
