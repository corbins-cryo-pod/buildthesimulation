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
 const deskMarker=s=>s.includes('Fictional closed ring base')&&s.includes('FICTIONAL TRACER / NO VESSEL');
 const docMarker=s=>s.includes('Original metric GLB loaded')&&s.includes('Original detached abstract outline overlay');
 const visibleFilter=n=>n?.type==='CallExpression'&&field(n.callee,'filter')&&n.callee.object.type==='Identifier'&&n.arguments.length===1&&n.arguments[0].type==='ArrowFunctionExpression'&&n.arguments[0].params.length===1&&n.arguments[0].params[0].type==='Identifier'&&field(n.arguments[0].body,'visible')&&n.arguments[0].body.object.name===n.arguments[0].params[0].name;
 function visit(n,anc){
  const f=anc.slice().reverse().find(fn),body=f?source.slice(f.start,f.end):'',enclosing=anc.filter(fn).slice().reverse().map(x=>source.slice(x.start,x.end));
  const doc=enclosing.some(docMarker),desk=enclosing.some(deskMarker);
  if(n.type==='CallExpression'&&field(n.callee,'render')&&n.callee.object.type==='Identifier'&&n.arguments.length===2&&n.arguments.every(x=>x.type==='Identifier')&&f){
   const d=doc&&body.includes('.background'),l=desk&&!deskMarker(body)&&body.includes('.render(');
   if(d||l){const q={phase:'render',kind:d?'documentary':'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,renderer:n.callee.object.name,scene:n.arguments[0].name,camera:n.arguments[1].name,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)};out.push(q)}
  }
  if(n.type==='CallExpression'&&(field(n.callee,'intersectObject')||field(n.callee,'intersectObjects'))&&n.callee.object.type==='Identifier'&&n.arguments.length===2&&sourceBoolean(n.arguments[1])!==null&&f){
   const parent=anc.at(-1),d=doc&&n.callee.property.name==='intersectObject'&&n.arguments[0].type==='Identifier'&&sourceBoolean(n.arguments[1])===true,l=desk&&n.callee.property.name==='intersectObjects'&&visibleFilter(n.arguments[0])&&sourceBoolean(n.arguments[1])===false;
   if((d||l)&&parent?.type==='CallExpression'&&parent.arguments[0]===n&&parent.arguments[1]?.type==='Identifier')out.push({phase:'ray',kind:d?'documentary':'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,ray:n.callee.object.name,model:source.slice(n.arguments[0].start,n.arguments[0].end),owners:parent.arguments[1].name,recursive:sourceBoolean(n.arguments[1]),call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)});
  }
  // The original DOM and detached overlay use the same source chart function.
  // Pin the two actual lexical Canvas text callsites, not guessed pixels or labels.
  if(n.type==='CallExpression'&&field(n.callee,'fillText')&&n.callee.object.type==='Identifier'&&n.arguments.length===4&&f&&body.includes('DETACHED OUTLINE READER')&&body.includes('NO ENCLOSED REGION')&&body.includes('22px Twentieth Century')){
   const a=n.arguments[0],title=a.type==='Literal'&&a.value==='DETACHED OUTLINE READER',footer=a.type==='ConditionalExpression';
   if(title||footer)out.push({phase:title?'chartTitle':'chartFooter',kind:'documentary',file,line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)})
  }
  if(n.type==='CallExpression'&&field(n.callee,'fillText')&&n.callee.object.type==='Identifier'&&n.arguments.length===3&&f&&desk&&body.includes('#eee3ce')&&body.includes('#48423a')&&body.includes('#282620')&&body.includes('.fillRect(')&&body.includes('.strokeRect(')&&body.includes('.entries()')&&n.arguments[0].type==='Identifier'&&field(n.arguments[1],'x')&&field(n.arguments[2],'y')&&n.arguments[1].object.type==='Identifier'&&n.arguments[2].object.type==='Identifier'&&n.arguments[1].object.name===n.arguments[2].object.name)out.push({phase:'trayLabel',kind:'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)})
  if(n.type==='CallExpression'&&n.callee?.type==='MemberExpression'&&!n.callee.computed&&n.arguments.length>0){
   const write=n.callee.property.name==='setItem'&&n.callee.object.name==='localStorage'&&body.includes('Write could not be confirmed')&&body.includes('Saved fictional tracer revision'),deskBlob=n.callee.property.name==='createObjectURL'&&n.callee.object.name==='URL'&&enclosing.some(x=>x.includes('rccs-fictional-tracer-')),docBlob=n.callee.property.name==='createObjectURL'&&n.callee.object.name==='URL'&&body.includes('-area.json')&&body.includes('application/json');
   if(write||deskBlob||docBlob)out.push({phase:write?'write':'blob',kind:write||deskBlob?'desk':'documentary',file,line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)});
  }
  if(n.type==='CallExpression'&&field(n.callee,'arrayBuffer')&&n.callee.object.type==='Identifier'&&n.arguments.length===0&&f&&body.includes('Import refused: ')&&body.includes('Replace current fictional tracer with '))out.push({phase:'fileRead',kind:'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)});
  if(n.type==='CallExpression'&&field(n.callee,'revokeObjectURL')&&n.callee.object.name==='URL'&&n.arguments.length===1&&anc.some(x=>x.type==='CallExpression'&&x.callee.type==='Identifier'&&x.callee.name==='setTimeout'&&x.arguments[1]?.type==='Literal'&&x.arguments[1].value===1500)){
   const ds=enclosing.some(x=>x.includes('rccs-fictional-tracer-')),dd=enclosing.some(x=>x.includes('-area.json')&&x.includes('application/json'));
   if(ds||dd)out.push({phase:'revoke',kind:ds?'desk':'documentary',file,line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)})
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
 function declared(n){if(n.type==='VariableDeclarator'&&n.id?.type==='Identifier'&&lit(n.init)){if(constants.has(n.id.name))duplicates.add(n.id.name);else constants.set(n.id.name,n.init.value==='\/equipment\/07-15\/'?n.init.value:undefined)}for(const c of child(n))declared(c)}declared(ast);
 const value=n=>lit(n)?n.value:n?.type==='Identifier'&&!duplicates.has(n.name)?constants.get(n.name):n?.type==='BinaryExpression'&&n.operator==='+'&&typeof value(n.left)==='string'&&typeof value(n.right)==='string'?value(n.left)+value(n.right):undefined;
 const add=(n,kind,call=null,extra={})=>{const v=value(n);if(typeof v==='string')out.push({raw:v,kind,...extra,line:n.loc.start.line-1,column:n.loc.start.column,...(call?{callStartLine:call.loc.start.line-1,callStartColumn:call.loc.start.column,callEndLine:call.loc.end.line-1,callEndColumn:call.loc.end.column}:{})})};
 const getAttr=(n,k)=>n?.type==='CallExpression'&&field(n.callee,'getAttribute')&&n.callee.object?.type==='ThisExpression'&&n.arguments.length===1&&lit(n.arguments[0])&&n.arguments[0].value===k;
 const isId=(n,x)=>n?.type==='Identifier'&&n.name===x;
 function rendererAlias(n,A){
  if(file!=='/simulations/equipment/07-15/simulator/index.html'||n.source?.type!=='Identifier')return false;
  const [decl,hydration,awaiting,all,arr,cond]=A.slice(-6),name=n.source.name;
  if(decl?.type!=='VariableDeclaration'||decl.kind!=='let'||hydration?.type!=='VariableDeclarator'||awaiting?.type!=='AwaitExpression'||hydration.init!==awaiting||all?.type!=='CallExpression'||awaiting.argument!==all||!field(all.callee,'all')||!isId(all.callee.object,'Promise')||all.arguments.length!==1||all.arguments[0]!==arr||arr?.type!=='ArrayExpression'||arr.elements.length!==2||arr.elements[1]!==cond||cond?.type!=='ConditionalExpression'||!isId(cond.test,name)||cond.consequent!==n)return false;
  const first=arr.elements[0],i=decl.declarations.indexOf(hydration),binding=decl.declarations[i-1],pattern=hydration.id,alt=cond.alternate;
  if(i!==1||pattern?.type!=='ArrayPattern'||pattern.elements.length!==2||pattern.elements[0]?.type!=='Identifier'||pattern.elements[1]?.type!=='ObjectPattern'||pattern.elements[1].properties.length!==1)return false;
  const prop=pattern.elements[1].properties[0];if(prop.type!=='Property'||prop.computed||!isId(prop.key,'default')||prop.value?.type!=='Identifier'||alt?.type!=='ArrowFunctionExpression'||alt.params.length||alt.async||alt.body?.type!=='ArrowFunctionExpression'||alt.body.params.length||alt.body.async||alt.body.body?.type!=='BlockStatement'||alt.body.body.body.length)return false;
  return first?.type==='ImportExpression'&&getAttr(first.source,'component-url')&&binding?.type==='VariableDeclarator'&&isId(binding.id,name)&&getAttr(binding.init,'renderer-url')&&decl.declarations.every(x=>x===binding||!isId(x.id,name));
 }
 function walk(n,anc){
  if(['ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration'].includes(n.type))add(n.source,'esm-static',n);
  if(n.type==='ImportExpression'){
   add(n.source,'esm-dynamic',n);
   if(rendererAlias(n,anc))out.push({kind:'island-import:renderer-url',alias:true,line:n.source.loc.start.line-1,column:n.source.loc.start.column,callStartLine:n.loc.start.line-1,callStartColumn:n.loc.start.column,callEndLine:n.loc.end.line-1,callEndColumn:n.loc.end.column});
   for(const k of ['component-url','renderer-url'])if(getAttr(n.source,k))out.push({kind:'island-import:'+k,line:n.source.loc.start.line-1,column:n.source.loc.start.column,callStartLine:n.loc.start.line-1,callStartColumn:n.loc.start.column,callEndLine:n.loc.end.line-1,callEndColumn:n.loc.end.column});
  }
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
 const entry='/simulations/equipment/07-15/simulator/index.html',origin='http://synthecon-build.invalid',files={},todo=[entry];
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
   const doc=parseHTML(source,{sourceCodeLocationInfo:true}),islandEdges=[],islandSites=[];function visit(n){const a=Object.fromEntries((n.attrs||[]).map(x=>[x.name,x.value])),tag=n.tagName||'',at=n.sourceCodeLocation?.startTag??n.sourceCodeLocation??{},loc={line:(at.startLine??1)-1,column:(at.startCol??1)-1};
    const add=(k,kind)=>{if(a[k])raw.push({raw:a[k],kind,...loc})};
    if(tag==='script'){add('src','html-script');if(!a.src&&(!a.type||['module','text/javascript','application/javascript'].includes(a.type))){const start=n.sourceCodeLocation?.startTag?.endOffset,end=n.sourceCodeLocation?.endTag?.startOffset;if(Number.isInteger(start)&&Number.isInteger(end)&&source.slice(start,end).trim())for(const edge of inlineEdges(source,start,end,owner)){if(edge.kind.startsWith('html-inline-island-import:'))islandSites.push(edge);else raw.push(edge)}}}
    if(tag==='link'&&String(a.rel||'').split(/\s+/).some(v=>['stylesheet','modulepreload','preload','icon','apple-touch-icon','manifest'].includes(v)))raw.push({raw:a.href,kind:'html-link:'+a.rel,as:a.as??null,tag,...loc});
    if((tag==='img'||tag==='source')&&a.src)raw.push({raw:a.src,kind:'html-image',tag,alt:a.alt??null,width:a.width??null,height:a.height??null,loading:a.loading??null,...loc});
    if(tag==='astro-island')for(const [key,kind]of [['component-url','html-island-component'],['renderer-url','html-island-renderer']])if(a[key])islandEdges.push({raw:a[key],kind,key,component:a['component-url'],renderer:a['renderer-url'],componentExport:a['component-export'],client:a.client,...loc})
    if(tag==='style'){const code=(n.childNodes||[]).map(x=>x.value||'').join('');const tree=postcss.parse(code);tree.walkDecls(x=>raw.push(...cssValue(x.value,'html-style-url')))}
    for(const k of n.childNodes||[])visit(k)
   }visit(doc);
   for(const e of islandEdges)for(const q of islandSites)if(q.kind==='html-inline-island-import:'+e.key){
    if(q.alias){if(e.key==='renderer-url'&&e.component==='/_astro/SiteSearch.CyoqXoau.js'&&e.renderer==='/_astro/client.BpK0GUeu.js'&&e.componentExport==='default'&&e.client==='load'&&islandEdges.filter(x=>x.key==='renderer-url'&&x.component===e.component&&x.renderer===e.renderer&&x.componentExport==='default'&&x.client==='load').length===1)raw.push({...e,alias:true,nativeLine:q.line,nativeColumn:q.column,callStartLine:q.callStartLine,callStartColumn:q.callStartColumn,callEndLine:q.callEndLine,callEndColumn:q.callEndColumn})}
    else raw.push({...e,nativeLine:q.line,nativeColumn:q.column,callStartLine:q.callStartLine,callStartColumn:q.callStartColumn,callEndLine:q.callEndLine,callEndColumn:q.callEndColumn})
   }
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
  ...(has('Original detached abstract outline overlay','Original metric GLB loaded')?['documentary']:[]),
  ...(has('Fictional closed ring base','FICTIONAL TRACER / NO VESSEL')?['desk']:[]),
  ...((has('rccs-fictional-tracer-report-')&&/['"]rccs-fictional-tracer-['"]/.test(source))?['state']:[])
 ];
}
const exactTen=rows=>rows.length===13&&rows.map(x=>x.kind+'-'+x.phase).sort().join('|')==='desk-blob|desk-fileRead|desk-ray|desk-render|desk-revoke|desk-trayLabel|desk-write|documentary-blob|documentary-chartFooter|documentary-chartTitle|documentary-ray|documentary-render|documentary-revoke';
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
  if(file!=='/simulations/equipment/07-15/simulator/index.html'&&!/\.m?js$/.test(file))return;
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
  need(exactTen(found),'exact four native render/ray and nine static sites: '+JSON.stringify(found));
  write('manifest.json',rows);write('retention-status.json',{stage:'accepted',error:null});return found
 }catch(e){write('retention-status.json',{stage:'strict-sites',error:String(e)});throw e}
}
async function minifierSelftest(){
 const m=await import('esbuild');need(m.version==='0.25.12','exact lock-pinned esbuild minifier');const input='export function fixture(ray,m,meshes,owners,pick){return [pick(ray.intersectObject(m,true),owners),pick(ray.intersectObjects(meshes,false),owners)]}';const output=m.transformSync(input,{minify:true,format:'esm',target:'esnext'}).code,ast=parse(output,{ecmaVersion:'latest',sourceType:'module',locations:true}),rows=[];
 function walk(n){if(n.type==='CallExpression'&&(field(n.callee,'intersectObject')||field(n.callee,'intersectObjects')))rows.push({call:output.slice(n.start,n.end),type:n.arguments[1].type,raw:output.slice(n.arguments[1].start,n.arguments[1].end),decoded:sourceBoolean(n.arguments[1])});for(const c of child(n))walk(c)}
 walk(ast);need(rows.length===2&&rows[0].type==='UnaryExpression'&&rows[0].raw==='!0'&&rows[0].decoded===true&&rows[1].type==='UnaryExpression'&&rows[1].raw==='!1'&&rows[1].decoded===false,'exact lock-pinned minifier idiom fixture');const allMinified=[];const markerMinified=['client.mjs','tracer-rig.mjs','tracer-client.mjs'].map((file,i)=>{const raw=readFileSync('src/lib/equipment/07-15/'+file,'utf8'),text=m.transformSync(raw,{minify:true,format:'esm',target:'esnext'}).code,classes=sourceClasses(text);need(classes.join('|')===['documentary','desk','state'][i],'exact actual source markers survive lock-pinned minifier '+file);allMinified.push(text);return {file,classes,bytes:Buffer.byteLength(text),sha256:sha(text),sites:sites(text,file).map(x=>x.kind+'-'+x.phase).sort()}});const combinedClasses=sourceClasses(allMinified.join('\n'));need(combinedClasses.join('|')==='documentary|desk|state'&&markerMinified.flatMap(x=>x.sites).sort().join('|')==='desk-blob|desk-fileRead|desk-ray|desk-render|desk-revoke|desk-trayLabel|desk-write|documentary-blob|documentary-chartFooter|documentary-chartTitle|documentary-ray|documentary-render|documentary-revoke','all thirteen exact separate minified sites and combined source classes');console.log(JSON.stringify({version:m.version,input,output,rows,markerMinified,combinedClasses}))
}
async function selftest(){
 const d=readFileSync('src/lib/equipment/07-15/client.mjs','utf8'),l=readFileSync('src/lib/equipment/07-15/tracer-rig.mjs','utf8'),c=readFileSync('src/lib/equipment/07-15/tracer-client.mjs','utf8');
 const gd=sites(d,'doc'),gl=sites(l,'desk'),gc=sites(c,'state');
 need(gd.map(x=>x.phase).sort().join('|')==='blob|chartFooter|chartTitle|ray|render|revoke'&&gl.map(x=>x.phase).sort().join('|')==='ray|render|trayLabel'&&gc.map(x=>x.phase).sort().join('|')==='blob|fileRead|revoke|write','thirteen exact actual source callsites');
 let negatives=0;
 for(const bad of ['g.fillText(text,fit.x,fit.y,470)','g.fillText(text,fit.x,other.y)','g.fillText(text,fit.y,fit.x)','g.fillText("foreign",fit.x,fit.y)']){need(!sites(l.replace('g.fillText(text,fit.x,fit.y)',bad),'desk').some(x=>x.phase==='trayLabel'),'wrong dynamic source plaque AST');negatives++}

 const dr=d.replace('intersectObject(active,true)','intersectObject(active,!0)'),lr=l.replace('meshes.filter(m=>m.visible),false','meshes.filter(m=>m.visible),!1');
 need(sites(dr,'doc').some(x=>x.phase==='ray')&&sites(lr,'desk').some(x=>x.phase==='ray'),'canonical minified booleans');
 for(const q of ['!1','!2','!true','!!0','!0x0','!0.0','!(0)','! 0','!/*x*/0','1===1','1','flag']){need(!sites(d.replace('intersectObject(active,true)','intersectObject(active,'+q+')'),'doc').some(x=>x.phase==='ray'),'exact recursive true');negatives++}
 for(const q of ['!0','!2','!false','!!1','!0x1','!1.0','!(1)','! 1','!/*x*/1','0===1','0','flag']){need(!sites(l.replace('meshes.filter(m=>m.visible),false','meshes.filter(m=>m.visible),'+q),'desk').some(x=>x.phase==='ray'),'exact recursive false');negatives++}
 for(const q of ['meshes','meshes.filter(m=>!m.visible)','meshes.filter(m=>m.hidden)','meshes.filter(m=>x.visible)']){need(!sites(l.replace('meshes.filter(m=>m.visible),false',q+',false'),'desk').some(x=>x.phase==='ray'),'exact actual visible mesh filter');negatives++}
 const inline='<html>\r\n<script type="module">import z from "./z.js";\nfetch("/data.json")</script>',start=inline.indexOf('>import')+1,end=inline.indexOf('</script>'),edges=inlineEdges(inline,start,end,'/index.html');
 need(edges.length===2&&edges[0].line===1&&edges[0].column===inline.split(/\r\n|\n/)[1].indexOf('"./z.js"')&&edges[1].line===2&&edges[1].callStartColumn===0,'exact inline source coordinates');
 need(JSON.stringify(sourceClasses(d))==='["documentary"]'&&JSON.stringify(sourceClasses(l))==='["desk"]'&&JSON.stringify(sourceClasses(c))==='["state"]'&&sourceClasses(d+l+c).join('|')==='documentary|desk|state','exact separate and combined approved source markers');
 need(!d.includes('Documentary graphics held')&&!l.includes('Record_'),'old nonexistent markers confirmed absent from exact source');negatives+=2;
 for(const q of ['', 'Original detached abstract outline overlay','Fictional closed ring base','rccs-fictional-tracer-','Documentary graphics held Record_','Original metric GLB loaded','FICTIONAL TRACER / NO VESSEL','rccs-fictional-tracer-report-']){need(!sourceClasses(q).length,'incomplete/unrelated chunk candidate rejected');negatives++}
 const alias='const f=async()=>{let n=this.getAttribute("renderer-url"),[h,{default:p}]=await Promise.all([import(this.getAttribute("component-url")),n?import(n):()=>()=>{}]),u=0}',route='/simulations/equipment/07-15/simulator/index.html';const ae=jsEdges(alias,route).filter(e=>e.alias);need(ae.length===1&&ae[0].column===alias.indexOf('import(n)')+7,'exact bound native renderer identifier');
 for(const bad of [alias.replace('n?import(n)','x?import(n)'),alias.replace('this.getAttribute("renderer-url")','x.getAttribute("renderer-url")'),alias.replace('Promise.all','Q.all'),alias.replace('component-url','renderer-url'),alias.replace(',[h,{default:p}]',',x=0,[h,{default:p}]'),alias.replace('()=>()=>{}','()=>()=>{return 1}')]){need(!jsEdges(bad,route).some(e=>e.alias),'foreign renderer alias rejected');negatives++}
 need(!jsEdges(alias,'/foreign.html').some(e=>e.alias),'renderer alias not authorized on unrelated route');negatives++;
 const root=mkdtempSync(join(tmpdir(),'tsx-retention-')),dist=join(root,'dist'),out=join(root,'out'),entry=join(dist,'simulations/equipment/07-15/simulator/index.html'),astro=join(dist,'_astro');
 const save=(p,v)=>{mkdirSync(dirname(p),{recursive:true});writeFileSync(p,v)};
 try{
  save(entry,'<script type="module" src="/_astro/doc.js"></script><script type="module" src="/_astro/desk.js"></script><script type="module" src="/_astro/state.js"></script><script type="module" src="/_astro/helper.js"></script>');
  save(join(astro,'doc.js'),d);save(join(astro,'desk.js'),l);save(join(astro,'state.js'),c);
  save(join(astro,'helper.js'),'export const text="Original detached abstract outline overlay"+"Original metric GLB loaded";');save(join(astro,'unreachable.js'),d);
  const roster=await retainCompiled(dist,out);need(exactTen(roster),'exact finite route candidate retention gives thirteen sites');
  let rows=JSON.parse(readFileSync(join(out,'candidate-manifest.json'))),final=JSON.parse(readFileSync(join(out,'manifest.json')));need(rows.length===4&&final.length===3&&rows.some(x=>x.file.endsWith('/helper.js'))&&!final.some(x=>x.file.endsWith('/helper.js'))&&!rows.some(x=>x.file.endsWith('/unreachable.js')),'diagnostic candidate/site-bearing partition and unreachable exclusion');
  save(join(astro,'doc.js'),d.replace('intersectObject(active,true)','intersectObject(active,false)'));const fail=join(root,'fail');let rejected=false;try{await retainCompiled(dist,fail)}catch{rejected=true}
  need(rejected&&readFileSync(join(fail,'raw/_astro/doc.js')).equals(readFileSync(join(astro,'doc.js')))&&JSON.parse(readFileSync(join(fail,'candidate-ast.json'))).length===4&&JSON.parse(readFileSync(join(fail,'retention-status.json'))).stage==='strict-sites','raw candidate and AST retained before strict site failure');negatives++;
  save(join(astro,'doc.js'),d+'\n?');const malformed=join(root,'malformed');rejected=false;try{await retainCompiled(dist,malformed)}catch{rejected=true}
  need(rejected&&readFileSync(join(malformed,'raw/_astro/doc.js')).equals(readFileSync(join(astro,'doc.js')))&&JSON.parse(readFileSync(join(malformed,'retention-status.json'))).stage==='graph','raw malformed graph module retained before AST parse rejection');negatives++;
 }finally{rmSync(root,{recursive:true,force:true})}
 console.log(JSON.stringify({positive:7,negative:negatives}))
}
if(process.argv[2]==='--selftest')await selftest();else if(process.argv[2]==='--minifier-selftest')await minifierSelftest();else if(process.argv[2]==='--retain-compiled')await retainCompiled(process.argv[3],process.argv[4]);else if(process.argv[2]==='--dependencies')console.log(JSON.stringify(await dependencies(process.argv[3])));else{
 const dist=process.argv[2];need(dist,'dist directory');const graph=await dependencies(dist);let found=[];
 for(const file of Object.keys(graph.files).sort((a,b)=>a.localeCompare(b))){if(!file.startsWith('/_astro/')||!/\.m?js$/.test(file))continue;const b=readFileSync(join(dist,file.slice(1))),s=b.toString('utf8');if(!sourceClasses(s).length)continue;for(const a of sites(s,file))found.push({...a,bytes:b.length,sha256:sha(b)})}
 need(exactTen(found),'exact four native render/ray and nine static sites: '+JSON.stringify(found));
 console.log(JSON.stringify(found,null,2));
}
