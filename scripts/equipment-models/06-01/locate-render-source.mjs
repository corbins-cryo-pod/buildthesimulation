// QA only: exact actual Vite-compiled firstAction after nearest initialization.
import {readFileSync,readdirSync,statSync} from 'node:fs';import {join,relative,resolve} from 'node:path';import {parse} from 'acorn';import{createHash}from'node:crypto';
const dir=resolve(process.argv[2]||'dist'),hits=[];
function files(p){return readdirSync(p).flatMap(n=>{const q=join(p,n);return statSync(q).isDirectory()?files(q):q.endsWith('.js')?[q]:[]})}
for(const path of files(join(dir,'_astro'))){const source=readFileSync(path,'utf8');if(!source.includes('actionSurface')||!source.includes('intersectObject'))continue;const ast=parse(source,{ecmaVersion:'latest',sourceType:'module',locations:true});
 function walk(n){if(!n||typeof n!=='object')return;
 if(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(n.type)&&n.params?.length===2&&n.params.every(p=>p.type==='Identifier')&&n.body?.type==='BlockStatement'){const [root,ray]=n.params.map(p=>p.name),ss=n.body.body;
 for(let i=0;i<ss.length-1;i++){const v=ss[i].type==='VariableDeclaration'&&ss[i].declarations.find(d=>d.id.type==='Identifier'&&d.init&&source.slice(d.init.start,d.init.end).includes(ray+'.intersectObject('+root+','));if(!v)continue;const tail=source.slice(ss[i+1].start,n.body.end),init=source.slice(v.init.start,v.init.end);if(!init.includes('.find(')||!init.includes('.visible')||!tail.includes('actionSurface'))continue;
 hits.push({path:'/'+relative(dir,path).replaceAll('\\','/'),sha256:createHash('sha256').update(source).digest('hex'),line:ss[i+1].loc.start.line-1,column:ss[i+1].loc.start.column,root,ray,hit:v.id.name,actualInitializer:init,actualFollowing:tail.slice(0,400)})}}
 for(const v of Object.values(n))if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')walk(v)}
 walk(ast)}
if(hits.length!==1)throw Error('Expected one actual compiled whole-root firstAction after nearest initialization; got '+JSON.stringify(hits));console.log(JSON.stringify(hits[0],null,2));
