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
 const deskMarker=s=>s.includes('Fictional two-leg tension base')&&s.includes('Current leg');
 const docMarker=s=>s.includes('Original metric GLB loaded')&&s.includes('legacy visual poses can be previewed.');
 const visibleFilter=n=>n?.type==='CallExpression'&&field(n.callee,'filter')&&n.callee.object.type==='Identifier'&&n.arguments.length===1&&n.arguments[0].type==='ArrowFunctionExpression'&&n.arguments[0].params.length===1&&n.arguments[0].params[0].type==='Identifier'&&field(n.arguments[0].body,'visible')&&n.arguments[0].body.object.name===n.arguments[0].params[0].name;
 const docFilter=(n,anc)=>n?.type==='CallExpression'&&field(n.callee,'filter')&&n.callee.object.type==='Identifier'&&n.arguments.length===1&&n.arguments[0].type==='ArrowFunctionExpression'&&n.arguments[0].params.length===1&&n.arguments[0].params[0].type==='Identifier'&&n.arguments[0].body.type==='CallExpression'&&n.arguments[0].body.callee.type==='Identifier'&&n.arguments[0].body.arguments.length===1&&n.arguments[0].body.arguments[0].name===n.arguments[0].params[0].name&&anc.filter(fn).some(f=>f.body?.type==='BlockStatement'&&f.body.body.some(stmt=>stmt.type==='VariableDeclaration'&&stmt.declarations.some(v=>{const a=v.init,b=a?.body?.body;if(v.id?.name!==n.arguments[0].body.callee.name||a?.type!=='ArrowFunctionExpression'||a.params.length!==1||a.params[0].type!=='Identifier'||!Array.isArray(b)||b.length!==2||b[0].type!=='ForStatement'||b[1].type!=='ReturnStatement'||sourceBoolean(b[1].argument)!==true)return false;const loop=b[0],dec=loop.init?.declarations?.[0],name=dec?.id?.name,cond=loop.body;return loop.init?.type==='VariableDeclaration'&&loop.init.declarations.length===1&&dec.init?.name===a.params[0].name&&loop.test?.name===name&&loop.update?.type==='AssignmentExpression'&&loop.update.operator==='='&&loop.update.left.name===name&&field(loop.update.right,'parent')&&loop.update.right.object.name===name&&cond?.type==='IfStatement'&&cond.test?.type==='UnaryExpression'&&cond.test.operator==='!'&&field(cond.test.argument,'visible')&&cond.test.argument.object.name===name&&cond.consequent?.type==='ReturnStatement'&&sourceBoolean(cond.consequent.argument)===false&&!cond.alternate})));
 const vendorAlias=(n,anc)=>n?.type==='Identifier'&&anc.filter(fn).some(f=>f.body?.type==='BlockStatement'&&f.body.body.some(stmt=>stmt.type==='VariableDeclaration'&&stmt.declarations.some(v=>v.id?.name===n.name&&v.init?.type==='LogicalExpression'&&v.init.operator==='||'&&field(v.init.left,'URL')&&v.init.left.object?.name==='self'&&field(v.init.right,'webkitURL')&&v.init.right.object?.name==='self')));
 function visit(n,anc){
  const f=anc.slice().reverse().find(fn),body=f?source.slice(f.start,f.end):'',enclosing=anc.filter(fn).slice().reverse().map(x=>source.slice(x.start,x.end));
  const doc=enclosing.some(docMarker),desk=enclosing.some(deskMarker);
  if(n.type==='CallExpression'&&field(n.callee,'render')&&n.callee.object.type==='Identifier'&&n.arguments.length===2&&n.arguments.every(x=>x.type==='Identifier')&&f){
   const d=doc&&body.includes('.background'),l=desk&&!deskMarker(body)&&body.includes('.render(');
   if(d||l){const q={phase:'render',kind:d?'documentary':'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,renderer:n.callee.object.name,scene:n.arguments[0].name,camera:n.arguments[1].name,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)};out.push(q)}
  }
  if(n.type==='CallExpression'&&(field(n.callee,'intersectObject')||field(n.callee,'intersectObjects'))&&n.callee.object.type==='Identifier'&&n.arguments.length===2&&sourceBoolean(n.arguments[1])!==null&&f){
   const parent=anc.at(-1),d=doc&&n.callee.property.name==='intersectObjects'&&docFilter(n.arguments[0],anc)&&sourceBoolean(n.arguments[1])===false,l=desk&&n.callee.property.name==='intersectObjects'&&visibleFilter(n.arguments[0])&&sourceBoolean(n.arguments[1])===false;
   if((d||l)&&parent?.type==='CallExpression'&&parent.arguments[0]===n&&parent.arguments[1]?.type==='Identifier')out.push({phase:'ray',kind:d?'documentary':'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,ray:n.callee.object.name,model:source.slice(n.arguments[0].start,n.arguments[0].end),owners:parent.arguments[1].name,recursive:sourceBoolean(n.arguments[1]),call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)});
  }
  if(n.type==='CallExpression'&&field(n.callee,'fillText')&&n.callee.object.type==='Identifier'&&n.arguments.length===3&&f&&desk&&body.includes('#eee3ce')&&body.includes('#282620')){
   const [t,x,y]=n.arguments;if(t.type==='Identifier'&&field(x,'x')&&field(y,'y')&&x.object.type==='Identifier'&&x.object.name===y.object.name)out.push({phase:'trayLabel',kind:'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)})
  }
  if(n.type==='CallExpression'&&n.callee?.type==='MemberExpression'&&!n.callee.computed&&n.arguments.length>0){
   const write=n.callee.property.name==='setItem'&&n.callee.object.name==='localStorage'&&body.includes('Write could not be confirmed')&&body.includes('Saved fictional spring revision'),deskBlob=n.callee.property.name==='createObjectURL'&&n.callee.object.name==='URL'&&enclosing.some(x=>x.includes('dage-fictional-tension-')),vendorBlob=n.arguments.length===1&&n.callee.property.name==='createObjectURL'&&vendorAlias(n.callee.object,anc)&&body.includes('new Blob')&&body.includes('.mimeType')&&source.includes('is missing URI and bufferView');
   if(write||deskBlob||vendorBlob)out.push({phase:write?'write':vendorBlob?'embeddedBlob':'blob',kind:vendorBlob?'vendor':'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)});
  }
  for(const c of child(n))visit(c,[...anc,n])
 }
 visit(ast,[]);
 return out
}
// Actual syntax-owned emitted dependencies, not arbitrary matching strings.
function jsEdges(source,file){
 let ast;try{ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true})}catch{ast=parse(source,{ecmaVersion:'latest',sourceType:'script',locations:true})}
 const out=[],lit=n=>n?.type==='Literal'&&typeof n.value==='string',constants=new Map(),duplicates=new Set();
 function declared(n){if(n.type==='VariableDeclarator'&&n.id?.type==='Identifier'&&lit(n.init)){if(constants.has(n.id.name))duplicates.add(n.id.name);else constants.set(n.id.name,n.init.value==='\/equipment\/08-06\/'?n.init.value:undefined)}for(const c of child(n))declared(c)}declared(ast);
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
 walk(ast,[]);return out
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
 const entry='/simulations/equipment/08-06/review/index.html',origin='http://dage4000-build.invalid',files={},todo=[entry];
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
 return {entry,files}
}

// Finite source-owned chunk identities, independent of function name minification.
export function sourceClasses(source){
 const has=(...words)=>words.every(w=>source.includes(w));
 return [
  ...(has('legacy visual poses can be previewed.','Original metric GLB loaded')?['documentary']:[]),
  ...(has('Fictional two-leg tension base','Current leg')?['desk']:[]),
  ...(has('Saved fictional spring revision','dage-fictional-tension-report-')?['state']:[]),
  ...(has('THREE.GLTFLoader:','is missing URI and bufferView')?['vendor']:[])
 ];
}
const exactEight=rows=>rows.length===8&&rows.map(x=>x.kind+'-'+x.phase).sort().join('|')==='desk-blob|desk-ray|desk-render|desk-trayLabel|desk-write|documentary-ray|documentary-render|vendor-embeddedBlob';
function rayDiagnostics(source){
 const candidates=[],ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true});
 function walk(n,anc){if(n.type==='CallExpression'&&(field(n.callee,'intersectObject')||field(n.callee,'intersectObjects'))){const parent=anc.at(-1),a=n.arguments[1],f=anc.slice().reverse().find(fn),body=f?source.slice(f.start,f.end):'';candidates.push({line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),parent:parent?.type,ownerArgument:parent?.arguments?.[1]?source.slice(parent.arguments[1].start,parent.arguments[1].end):null,booleanAST:a??null,recognized:sourceBoolean(a),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)})}for(const c of child(n))walk(c,[...anc,n])}
 walk(ast,[]);return candidates
}
async function retainCompiled(dist,out){
 mkdirSync(out,{recursive:true});
 const rawRows=[],diag=[],write=(n,v)=>writeFileSync(join(out,n),JSON.stringify(v,null,2)+'\n');
 const observe=(file,b)=>{
  // Exact route and every discovered ESM module are preserved before parsing
  // that file. If parse/graph fails, partial raw and diagnostic outcome survive.
  if(file!=='/simulations/equipment/08-06/review/index.html'&&!/\.m?js$/.test(file))return;
  const name=file.slice(1);need(!name.split('/').some(x=>!x||x==='.'||x==='..'),'exact emitted route module path');
  const dst=join(out,'raw',name);mkdirSync(dirname(dst),{recursive:true});writeFileSync(dst,b);
  rawRows.push({file,raw:'raw/'+name,bytes:b.length,sha256:sha(b)});
  write('raw-manifest.json',rawRows.slice().sort((a,b)=>a.file.localeCompare(b.file)));
 };
 let graph;
 try{graph=await dependencies(dist,observe);write('route-graph.json',graph)}catch(e){write('retention-status.json',{stage:'graph',error:String(e)});throw e}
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
 const sourceFiles=['review-client.mjs','tension-rig.mjs','tension-client.mjs','GLTFLoader.js'];
 const all=[],markerMinified=sourceFiles.map((file,i)=>{const raw=readFileSync(i===3?'node_modules/three/examples/jsm/loaders/'+file:'src/lib/equipment/08-06/'+file,'utf8'),text=m.transformSync(raw,{minify:true,format:'esm',target:'esnext'}).code,classes=sourceClasses(text);need(classes.join('|')===['documentary','desk','state','vendor'][i],'exact minified source marker '+file);all.push(text);return{file,classes,bytes:Buffer.byteLength(text),sha256:sha(text),sites:sites(text,file).map(x=>x.kind+'-'+x.phase).sort()}});
 const combinedClasses=sourceClasses(all.join('\n'));need(combinedClasses.join('|')==='documentary|desk|state|vendor'&&markerMinified.flatMap(x=>x.sites).sort().join('|')==='desk-blob|desk-ray|desk-render|desk-trayLabel|desk-write|documentary-ray|documentary-render|vendor-embeddedBlob','exact eight minified source sites');
 const runtime=readFileSync('scripts/equipment-models/08-06/runtime.js','utf8'),wrapped='('+runtime+')('+JSON.stringify({key:'bts.equipment.08-06.tension-review.v1',seed:null,seedEnabled:false,seedId:'fixture'})+')';
 const wrapAST=parse(wrapped,{ecmaVersion:'latest',sourceType:'script'});need(wrapAST.body.length===1&&wrapAST.body[0].expression.type==='CallExpression'&&wrapAST.body[0].expression.callee.type==='FunctionExpression','exact browser runtime injected wrapper syntax');
 console.log(JSON.stringify({version:m.version,input,output,rows,markerMinified,combinedClasses,runtimeWrapperSha:sha(wrapped)}));
}
async function selftest(){
 const d=readFileSync('src/lib/equipment/08-06/review-client.mjs','utf8'),l=readFileSync('src/lib/equipment/08-06/tension-rig.mjs','utf8'),c=readFileSync('src/lib/equipment/08-06/tension-client.mjs','utf8'),v=readFileSync('node_modules/three/examples/jsm/loaders/GLTFLoader.js','utf8');
 need(exactEight([...sites(d,'doc'),...sites(l,'desk'),...sites(c,'state'),...sites(v,'vendor')]),'exact eight raw source sites');
 need(sites(d.replace('intersectObjects(activeMeshes.filter(m=>visibleSource(m)),false)','intersectObjects(activeMeshes.filter(m=>visibleSource(m)),!1)'),'doc').some(x=>x.phase==='ray')&&sites(l.replace('meshes.filter(m=>m.visible),false','meshes.filter(m=>m.visible),!1'),'desk').some(x=>x.phase==='ray'),'canonical minifier booleans');
 let negatives=0;for(const q of ['!0','!2','!false','!!1','!0x1','!1.0','!(1)','! 1','!/*x*/1','0===1','0','flag']){need(!sites(d.replace('intersectObjects(activeMeshes.filter(m=>visibleSource(m)),false)','intersectObjects(activeMeshes.filter(m=>visibleSource(m)),'+q+')'),'doc').some(x=>x.phase==='ray'),'documentary recursive false');negatives++}
 for(const q of ['!0','!2','!false','!!1','!0x1','!1.0','!(1)','! 1','!/*x*/1','0===1','0','flag']){need(!sites(l.replace('meshes.filter(m=>m.visible),false','meshes.filter(m=>m.visible),'+q),'desk').some(x=>x.phase==='ray'),'recursive false');negatives++}
 for(const q of ['meshes','meshes.filter(m=>!m.visible)','meshes.filter(m=>m.hidden)','meshes.filter(m=>x.visible)']){need(!sites(l.replace('meshes.filter(m=>m.visible),false',q+',false'),'desk').some(x=>x.phase==='ray'),'exact visible mesh filter');negatives++}
 for(const q of ['m=>!visibleSource(m)','m=>visibleSource(x)','m=>m.visible','m=>true']){need(!sites(d.replace('m=>visibleSource(m)',q),'doc').some(x=>x.phase==='ray'),'exact documentary source visibility owner');negatives++}
 for(const q of ['v=v.parent','v=v.visible','v=v.children']){if(q==='v=v.parent')continue;need(!sites(d.replace('v=v.parent',q),'doc').some(x=>x.phase==='ray'),'documentary ancestor visibility exact source lexical predicate');negatives++}
 for(const replacement of ['g.fillText(text,fit.x,fit.y,470)','g.fillText(text,fit.x,other.y)','g.fillText(text,fit.x,fit.x)']){need(!sites(l.replace('g.fillText(text,fit.x,fit.y)',replacement),'desk').some(x=>x.phase==='trayLabel'),'reject inexact aspect-fit text call');negatives++}
 need(!sites(v.replace('URL.createObjectURL( blob )','URL.createObjectURL( blob, 2 )').replace('sourceDef.mimeType','sourceDef.type'),'vendor').some(x=>x.phase==='embeddedBlob'),'reject unrelated vendor blob');negatives++;
 const inline='<html>\r\n<script type="module">import z from "./z.js";\nfetch("/data.json")</script>',start=inline.indexOf('>import')+1,end=inline.indexOf('</script>'),edges=inlineEdges(inline,start,end,'/index.html');need(edges.length===2&&edges[0].line===1&&edges[1].line===2&&edges[1].callStartColumn===0,'exact inline source coordinates');
 for(const q of ['', 'legacy visual poses can be previewed.','Fictional two-leg tension base','dage-fictional-tension-','Original metric GLB loaded','Current leg','dage-fictional-tension-report-','is missing URI and bufferView']){need(!sourceClasses(q).length,'incomplete candidate');negatives++}
 const root=mkdtempSync(join(tmpdir(),'dage-retention-')),dist=join(root,'dist'),out=join(root,'out'),entry=join(dist,'simulations/equipment/08-06/review/index.html'),astro=join(dist,'_astro');const save=(p,s)=>{mkdirSync(dirname(p),{recursive:true});writeFileSync(p,s)};
 try{
  save(entry,'<script type="module" src="/_astro/doc.js"></script><script type="module" src="/_astro/desk.js"></script><script type="module" src="/_astro/state.js"></script><script type="module" src="/_astro/vendor.js"></script>');
  for(const [n,s]of [['doc',d],['desk',l],['state',c],['vendor',v],['unreachable',d]])save(join(astro,n+'.js'),s);
  need(exactEight(await retainCompiled(dist,out)),'exact finite candidate retention');
  need(JSON.parse(readFileSync(join(out,'candidate-manifest.json'))).length===4&&JSON.parse(readFileSync(join(out,'manifest.json'))).length===4,'four site-bearing candidate chunks');
  save(join(astro,'doc.js'),d.replace('intersectObjects(activeMeshes.filter(m=>visibleSource(m)),false)','intersectObjects(activeMeshes.filter(m=>visibleSource(m)),true)'));const fail=join(root,'fail');let rejected=false;try{await retainCompiled(dist,fail)}catch{rejected=true}need(rejected&&JSON.parse(readFileSync(join(fail,'retention-status.json'))).stage==='strict-sites','retain exact strict false ray before fail');negatives++;
  save(join(astro,'doc.js'),d+'\n?');const mal=join(root,'malformed');rejected=false;try{await retainCompiled(dist,mal)}catch{rejected=true}need(rejected&&readFileSync(join(mal,'raw/_astro/doc.js')).equals(readFileSync(join(astro,'doc.js')))&&JSON.parse(readFileSync(join(mal,'retention-status.json'))).stage==='graph','retain exact malformed generated body before parse fail');negatives++;
 }finally{rmSync(root,{recursive:true,force:true})}
 console.log(JSON.stringify({positive:7,negative:negatives}));
}
if(process.argv[2]==='--selftest')await selftest();else if(process.argv[2]==='--minifier-selftest')await minifierSelftest();else if(process.argv[2]==='--retain-compiled')await retainCompiled(process.argv[3],process.argv[4]);else if(process.argv[2]==='--dependencies')console.log(JSON.stringify(await dependencies(process.argv[3])));else{
 const dist=process.argv[2];need(dist,'dist directory');const graph=await dependencies(dist);let found=[];
 for(const file of Object.keys(graph.files).sort((a,b)=>a.localeCompare(b))){if(!file.startsWith('/_astro/')||!/\.m?js$/.test(file))continue;const b=readFileSync(join(dist,file.slice(1))),s=b.toString('utf8');if(!sourceClasses(s).length)continue;for(const a of sites(s,file))found.push({...a,bytes:b.length,sha256:sha(b)})}
 need(exactEight(found),'exact four native render/ray and four static sites: '+JSON.stringify(found));
 console.log(JSON.stringify(found,null,2));
}
