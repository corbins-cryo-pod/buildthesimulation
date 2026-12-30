// QA-only strict current compiled source identity and timer source callsite.
import {readFileSync,readdirSync,statSync} from 'node:fs';import {join,relative,resolve} from 'node:path';import {parse} from 'acorn';import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'dist'),results=[];
const files=p=>readdirSync(p).flatMap(n=>{const f=join(p,n);return statSync(f).isDirectory()?files(f):f.endsWith('.js')?[f]:[]});
for(const f of files(join(root,'_astro'))){
 const code=readFileSync(f,'utf8');if(!code.includes('nc-custody')||!code.includes('Exact source hash mismatch')||!code.includes('NPX1 original relief'))continue;
 const ast=parse(code,{ecmaVersion:'latest',sourceType:'module',locations:true}),nodes=[],parents=new WeakMap();
 function walk(n,parent=null){if(!n||typeof n!=='object'||!n.type)return;nodes.push(n);if(parent)parents.set(n,parent);for(const v of Object.values(n)){if(Array.isArray(v))v.forEach(x=>walk(x,n));else if(v&&typeof v==='object'&&v.type)walk(v,n)}}walk(ast);
 const text=n=>code.slice(n.start,n.end),loc=n=>({line:n.loc.start.line,columnStart:n.loc.start.column+1,columnEnd:n.loc.end.column+1,endLine:n.loc.end.line,text:text(n)});
 const timers=nodes.filter(n=>n.type==='ObjectExpression').flatMap(n=>{const p=Object.fromEntries(n.properties.filter(x=>x.type==='Property'&&!x.computed).map(x=>[x.key.name??x.key.value,x.value]));const a=p.schedule?.body,b=p.cancel?.body;return p.apply&&a?.type==='CallExpression'&&a.callee.name==='setTimeout'&&a.arguments.length===2&&a.arguments[1].value===0&&b?.type==='CallExpression'&&b.callee.name==='clearTimeout'?[{object:text(n),schedule:loc(a),cancel:loc(b)}]:[]});
 if(timers.length!==1)throw Error('Exact deferred timer source count '+timers.length);
 const path='/'+relative(root,f).replaceAll('\\','/');results.push({path,sha256:createHash('sha256').update(code).digest('hex'),bytes:Buffer.byteLength(code),timerSite:{path,...timers[0]}});
}
if(results.length!==1)throw Error('Expected single exact candidate source '+JSON.stringify(results));
console.log(JSON.stringify(results[0],null,2));
