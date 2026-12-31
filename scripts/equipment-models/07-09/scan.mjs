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
   const doc=body.includes('Metric GLB loaded')&&body.includes('.setClearColor(')&&enclosing.some(s=>s.includes('detached_outline_panel')&&s.includes('Documentary graphics held'));
   const desk=!doc&&enclosing.some(s=>s.includes('Fictional record tray slab')&&s.includes('FICTIONAL RECORDS ONLY')&&s.includes('Record_'))&&body.includes('.render(')&&!body.includes('Fictional record tray slab');
   if(doc||desk)out.push({phase:'render',kind:doc?'documentary':'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,renderer:n.callee.object.name,scene:n.arguments[0].name,camera:n.arguments[1].name,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)});
  }
  if(n.type==='CallExpression'&&(field(n.callee,'intersectObject')||field(n.callee,'intersectObjects'))&&n.callee.object.type==='Identifier'&&n.arguments.length===2&&n.arguments[0].type==='Identifier'&&sourceBoolean(n.arguments[1])!==null){
   const parent=anc.at(-1),enclosing=anc.filter(fn).slice().reverse().map(x=>source.slice(x.start,x.end)),doc=n.callee.property.name==='intersectObject'&&sourceBoolean(n.arguments[1])===true&&enclosing.some(x=>x.includes('detached_outline_panel')&&x.includes('Documentary graphics held')),desk=n.callee.property.name==='intersectObjects'&&sourceBoolean(n.arguments[1])===false&&enclosing.some(x=>x.includes('Fictional record tray slab')&&x.includes('FICTIONAL RECORDS ONLY')&&x.includes('Record_'));
   if((doc||desk)&&parent?.type==='CallExpression'&&parent.arguments[0]===n&&parent.arguments[1]?.type==='Identifier')out.push({phase:'ray',kind:doc?'documentary':'desk',file,line:n.loc.start.line-1,column:n.loc.start.column,ray:n.callee.object.name,model:n.arguments[0].name,owners:parent.arguments[1].name,recursive:sourceBoolean(n.arguments[1]),call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(source.slice(anc.slice().reverse().find(fn).start,anc.slice().reverse().find(fn).end)),functionSha256:sha(source.slice(anc.slice().reverse().find(fn).start,anc.slice().reverse().find(fn).end))})
  }
  if(n.type==='CallExpression'&&n.callee?.type==='MemberExpression'&&!n.callee.computed&&n.arguments.length>0){
   const f=anc.slice().reverse().find(fn),body=f?source.slice(f.start,f.end):'',stack=anc.filter(fn).map(x=>source.slice(x.start,x.end)),write=n.callee.property.name==='setItem'&&n.callee.object.name==='localStorage'&&body.includes('Write could not be confirmed')&&body.includes('Saved fictional record revision'),blob=n.callee.property.name==='createObjectURL'&&n.callee.object.name==='URL'&&stack.some(x=>x.includes('lonza-fictional-records-')||x.includes('drawingId')&&x.includes('viewId'));
   if(write||blob)out.push({phase:write?'write':'blob',kind:write?'desk':stack.some(x=>x.includes('lonza-fictional-records-'))?'desk':'documentary',file,line:n.loc.start.line-1,column:n.loc.start.column,call:source.slice(n.start,n.end),functionBytes:Buffer.byteLength(body),functionSha256:sha(body)});
  }
  for(const c of child(n))visit(c,[...anc,n])
 }
 visit(ast,[]);return out
}
// Actual syntax-owned emitted dependencies, not arbitrary matching strings.
function jsEdges(source,file){
 let ast;try{ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true})}catch{ast=parse(source,{ecmaVersion:'latest',sourceType:'script',locations:true})}
 const out=[],lit=n=>n?.type==='Literal'&&typeof n.value==='string',constants=new Map(),duplicates=new Set();
 function declared(n){if(n.type==='VariableDeclarator'&&n.id?.type==='Identifier'&&lit(n.init)){if(constants.has(n.id.name))duplicates.add(n.id.name);else constants.set(n.id.name,n.init.value==='\/equipment\/07-09\/'?n.init.value:undefined)}for(const c of child(n))declared(c)}declared(ast);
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
async function dependencies(dist){
 const {parse:parseHTML}=await import('parse5'),{default:postcss}=await import('postcss');
 const entry='/simulations/equipment/07-09/simulator/index.html',origin='http://lonza-build.invalid',files={},todo=[entry];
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

function retainCompiled(dist,out){
 mkdirSync(out,{recursive:true});const rows=[];
 for(const p of walkFiles(join(dist,'_astro'))){const b=readFileSync(p),source=b.toString('utf8');if(!(source.includes('detached_outline_panel')&&source.includes('Documentary graphics held'))&&!(source.includes('Fictional record tray slab')&&source.includes('FICTIONAL RECORDS ONLY')&&source.includes('Record_')))continue;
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
function selftest(){
 const d='async function m(){const title="detached_outline_panel",hold="Documentary graphics held";function draw(){r.setClearColor(1);r.render(s,c);x.textContent="Metric GLB loaded"}}';
 const l='function rig(){const marker="Fictional record tray slab",id="FICTIONAL RECORDS ONLY",k="Record_";function draw(){if(!ok())return;clear();r.render(s,c)}}';
 need(sites(d,'d').length===1&&sites(d,'d')[0].kind==='documentary','documentary exact lexical');
 need(sites(l,'l').length===1&&sites(l,'l')[0].kind==='desk','desk exact lexical');
 for(const x of ['r.render(s,c)','function f(){r.render(s,c)}',d.replace('detached_outline_panel','Fake'),l.replace('Record_','Other'),l.replace('r.render(s,c)','r.render(x.s,c)')])need(!sites(x,'bad').length,'false lexical match');
 const dr=d.replace('function draw(){','function hit(){pick(ray.intersectObject(m,true),owners)}function draw(){'),lr=l.replace('function draw(){','function hit(){pick(ray.intersectObjects(meshes,false),owners)}function draw(){');need(sites(dr,'d').filter(x=>x.phase==='ray').length===1&&sites(lr,'l').filter(x=>x.phase==='ray').length===1,'exact native source ray callsites');need(!sites(dr.replace('ray.intersectObject(m,true)','ray.intersectObject(m,false)'),'d').some(x=>x.phase==='ray'),'wrong recursive owner');need(!sites(lr.replace('pick(ray.intersectObjects(meshes,false),owners)','other(ray.intersectObjects(meshes,false))'),'l').some(x=>x.phase==='ray'),'missing exact source owner map');
 const inline='<html>\r\n<script type="module">import z from "./z.js";\nfetch("/data.json")</script>',start=inline.indexOf('>import')+1,end=inline.indexOf('</script>'),edges=inlineEdges(inline,start,end,'/index.html');
 need(edges.length===2&&edges[0].line===1&&edges[0].column===inline.split(/\r\n|\n/)[1].indexOf('"./z.js"')&&edges[0].callStartColumn===22,'exact inline AST absolute opening-tag end coordinates');
 need(edges[1].line===2&&edges[1].column===6&&edges[1].callStartLine===2&&edges[1].callStartColumn===0&&edges[1].loaderMethod==='fetch','exact inline loader absolute multiline span');
 need(edges[0].column!==0&&edges[1].callStartLine!==0,'reject former tag-start/local inline coordinates');
 const drMin=dr.replace('m,true','m,!0'),lrMin=lr.replace('meshes,false','meshes,!1');need(sites(drMin,'d').some(x=>x.phase==='ray'&&x.recursive===true)&&sites(lrMin,'l').some(x=>x.phase==='ray'&&x.recursive===false),'exact canonical minified Boolean AST');for(const bad of ['!1','!2','!true','!!0','!0x0','!0.0','!(0)','! 0','!/*x*/0','1===1','1','flag'])need(!sites(dr.replace('m,true','m,'+bad),'d').some(x=>x.phase==='ray'),'not exact source/minifier true '+bad);for(const bad of ['!0','!2','!false','!!1','!0x1','!1.0','!(1)','! 1','!/*x*/1','0===1','0','flag'])need(!sites(lr.replace('meshes,false','meshes,'+bad),'l').some(x=>x.phase==='ray'),'not exact source/minifier false '+bad);const blocked=drMin.replace('pick(ray.intersectObject(m,!0),owners)','if(sprite.visible&&ray.intersectObject(sprite)[0])return;pick(ray.intersectObject(m,!0),owners)');const bs=sites(blocked,'d').filter(x=>x.phase==='ray');need(bs.length===1&&bs[0].model==='m'&&bs[0].recursive===true,'one-argument original label sprite occlusion is not a source action');need(!sites(dr.replace('pick(ray.intersectObject(m,true),owners)','if(sprite.visible&&ray.intersectObject(sprite)[0])return'),'d').some(x=>x.phase==='ray'),'label sprite alone cannot substitute owned source ray');console.log(JSON.stringify({positive:8,negative:33}));
}
if(process.argv[2]==='--selftest')selftest();else if(process.argv[2]==='--minifier-selftest')await minifierSelftest();else if(process.argv[2]==='--retain-compiled')retainCompiled(process.argv[3],process.argv[4]);else if(process.argv[2]==='--dependencies')console.log(JSON.stringify(await dependencies(process.argv[3])));else{
 const dist=process.argv[2];need(dist,'dist directory');let found=[];
 for(const p of walkFiles(join(dist,'_astro'))){const b=readFileSync(p),s=b.toString('utf8');if(!s.includes('detached_outline_panel')&&!s.includes('Fictional record tray slab')&&!s.includes('lonza-fictional-records-'))continue;for(const a of sites(s,'/'+relative(dist,p).replaceAll('\\','/')))found.push({...a,bytes:b.length,sha256:sha(b)})}
 need(found.length===7&&found.map(x=>x.kind+'-'+x.phase).sort().join('|')==='desk-blob|desk-ray|desk-render|desk-write|documentary-blob|documentary-ray|documentary-render','exact four native render/ray and three static sites: '+JSON.stringify(found));
 console.log(JSON.stringify(found,null,2));
}
