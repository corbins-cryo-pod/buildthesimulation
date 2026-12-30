// QA only: locate exact actual built source controls/poses and native timer callsites.
import {readFileSync,readdirSync,statSync} from 'node:fs';import {join,relative,resolve} from 'node:path';import {parse} from 'acorn';import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'dist'),results=[],legacy=[];
const files=p=>readdirSync(p).flatMap(n=>{const f=join(p,n);return statSync(f).isDirectory()?files(f):f.endsWith('.js')?[f]:[]});
const prop=n=>n?.type==='MemberExpression'&&!n.computed?n.property.name:null;
const obj=n=>n?.type==='MemberExpression'&&n.object.type==='Identifier'?n.object.name:null;
for(const file of files(join(root,'_astro'))){
 const code=readFileSync(file,'utf8'),candidate=code.includes('mm-custody')&&code.includes('firstHit')&&code.includes('poseAt'),old=code.includes('optics.mjs')&&code.includes('handoff.mjs')&&code.includes('#observations tbody');if(!candidate&&!old)continue;
 const ast=parse(code,{ecmaVersion:'latest',sourceType:'module',locations:true}),nodes=[],parents=new WeakMap();
 function walk(n,parent=null){if(!n||typeof n!=='object'||!n.type)return;nodes.push(n);if(parent)parents.set(n,parent);for(const v of Object.values(n)){if(Array.isArray(v))v.forEach(x=>walk(x,n));else if(v&&typeof v==='object'&&v.type)walk(v,n)}}
 walk(ast);
 const text=n=>code.slice(n.start,n.end),loc=n=>({line:n.loc.start.line-1,column:n.loc.start.column,text:text(n).slice(0,240)}),stackLoc=n=>({line:n.loc.start.line,columnStart:n.loc.start.column+1,columnEnd:n.loc.end.column+1,endLine:n.loc.end.line,text:text(n)});
 const calls=nodes.filter(n=>n.type==='CallExpression'),member=(n,name)=>n.type==='CallExpression'&&prop(n.callee)===name;
 const fn=n=>{for(let p=parents.get(n);p;p=parents.get(p))if(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(p.type))return p;return null};
 if(old){
  const imports=nodes.filter(n=>n.type==='ImportExpression'),literalSuffix=(n,suffix)=>n?.type==='Literal'&&typeof n.value==='string'&&n.value.endsWith(suffix)||n?.type==='BinaryExpression'&&n.operator==='+'&&literalSuffix(n.right,suffix);
  const optics=imports.filter(n=>literalSuffix(n.source,'optics.mjs')),handoff=imports.filter(n=>literalSuffix(n.source,'handoff.mjs'));
  const asyncOwner=n=>{for(let p=parents.get(n);p;p=parents.get(p))if(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(p.type)&&p.async)return p;return null};
  if(optics.length!==1||handoff.length!==1||asyncOwner(optics[0])!==asyncOwner(handoff[0])||!asyncOwner(optics[0])||optics[0].start>=handoff[0].start)throw Error('Exact legacy paired module import site unresolved');
  const n=optics[0],f=asyncOwner(n),path='/'+relative(root,file).replaceAll('\\','/'),sha256=createHash('sha256').update(code).digest('hex');
  legacy.push({path,sha256,importText:text(n),lineStart:n.loc.start.line-1,columnStart:n.loc.start.column,lineEnd:n.loc.end.line-1,columnEnd:n.loc.end.column,companionImportText:text(handoff[0]),sourceFunctionPrefix:text(f).slice(0,500)});
 }
 if(!candidate)continue;
 const afterCall=n=>{
  let p=parents.get(n);
  // Minified comma sequences retain a precise subsequent call breakpoint.
  if(p?.type==='SequenceExpression'){let i=p.expressions.indexOf(n);if(i>=0&&i+1<p.expressions.length)return p.expressions[i+1]}
  let current=n;while(p&&p.type!=='BlockStatement'&&p.type!=='Program'){current=p;p=parents.get(p)}
  if(p){const i=p.body.indexOf(current);if(i>=0&&i+1<p.body.length)return p.body[i+1]}
  throw Error('No next source statement for '+text(n));
 };
 const actual=nodes.filter(n=>n.type==='VariableDeclarator'&&n.id.type==='Identifier'&&n.init&&member(n.init,'firstHit')&&obj(n.init.callee)&&n.init.arguments.length===1&&n.init.arguments[0].type==='Identifier');
 if(actual.length!==1)throw Error('Actual firstHit declaration count '+actual.length);
 const hit=actual[0],rig=obj(hit.init.callee),ray=hit.init.arguments[0].name,hitVar=hit.id.name;
 const rayDef=nodes.filter(n=>n.type==='VariableDeclarator'&&n.id.type==='Identifier'&&n.id.name===ray&&n.init?.type==='NewExpression'&&n.start<hit.start&&fn(n)===fn(hit));
 const setRay=calls.filter(n=>member(n,'setFromCamera')&&obj(n.callee)===ray&&n.start<hit.start&&fn(n)===fn(hit)&&n.arguments[1]?.type==='Identifier');
 if(rayDef.length!==1||setRay.length!==1)throw Error('Exact actual ray constructor/camera unresolved');
 const camera=setRay[0].arguments[1].name,rayCtor=text(rayDef[0].init.callee);
 const poseCandidates=calls.filter(n=>member(n,'fromArray')&&n.callee.object?.type==='MemberExpression'&&prop(n.callee.object)==='position'&&obj(n.callee.object)===camera&&n.arguments.length===1);
 // One source camera pose function plus initial startup pose (select the
 // source function with gate and a final draw invocation).
 const views=[];
 for(const n of poseCandidates){
  let p=parents.get(n);while(p&&!['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(p.type))p=parents.get(p);
  if(!p||p.body?.type!=='BlockStatement'||p.params.length!==2)continue;
  const localCalls=calls.filter(x=>x.start>n.end&&x.end<p.body.end);
  const orbitUpdate=localCalls.find(x=>member(x,'update')&&x.arguments.length===0);
  if(!orbitUpdate)continue;
  const following=afterCall(orbitUpdate),draw=following.type==='ExpressionStatement'?following.expression:following;if(draw.type!=='CallExpression'||draw.callee.type!=='Identifier'||!obj(orbitUpdate.callee))throw Error('Exact native orbit/draw call missing');views.push({loc:loc(following),functionText:text(p).slice(0,500),orbit:obj(orbitUpdate.callee),draw:draw.callee.name});
 }
 if(views.length!==1)throw Error('Exact source view breakpoint count '+views.length);
 const orbit=views[0].orbit,draw=views[0].draw,change=calls.filter(n=>member(n,'addEventListener')&&obj(n.callee)===orbit&&n.arguments.length===2&&n.arguments[0].value==='change'&&['ArrowFunctionExpression','FunctionExpression'].includes(n.arguments[1].type));
 if(change.length!==1)throw Error('Exact original OrbitControls change listener count '+change.length);
 const cb=change[0].arguments[1],zoom=calls.filter(n=>fn(n)===cb&&n.callee.type==='Identifier'&&n.callee.name===draw);if(zoom.length!==1)throw Error('Exact original OrbitControls change draw call count '+zoom.length);
 const zoomSite={loc:loc(zoom[0]),orbit,draw,listener:text(change[0])};
 const motion=calls.filter(n=>member(n,'poseAt')&&obj(n.callee)===rig&&n.arguments.length===2&&n.arguments[0].type==='Identifier').map(n=>({loc:loc(afterCall(n)),points:n.arguments[0].name,progress:text(n.arguments[1])}));
 if(motion.length!==2)throw Error('Exact source motion breakpoint count '+motion.length);
 const timers=nodes.filter(n=>n.type==='ObjectExpression').flatMap(n=>{
  const p=Object.fromEntries(n.properties.filter(x=>x.type==='Property'&&!x.computed).map(x=>[x.key.name??x.key.value,x.value]));
  const a=p.schedule?.body,b=p.cancel?.body;
  return p.apply&&a?.type==='CallExpression'&&a.callee.name==='setTimeout'&&a.arguments.length===2&&a.arguments[1].value===0&&b?.type==='CallExpression'&&b.callee.name==='clearTimeout'?[{object:text(n),schedule:stackLoc(a),cancel:stackLoc(b)}]:[];
 });
 if(timers.length!==1)throw Error('Exact deferred timer source count '+timers.length);
 const path='/'+relative(root,file).replaceAll('\\','/'),sha256=createHash('sha256').update(code).digest('hex');
 results.push({path,sha256,rig,ray,hit:hitVar,camera,rayCtor,hitLoc:loc(afterCall(hit.init)),view:views[0],zoomSite,motion,timerSite:{path,...timers[0]}});
}
if(results.length!==1||legacy.length!==1)throw Error('Expected exactly one candidate source and legacy optics module callsite, got '+JSON.stringify({results,legacy}));console.log(JSON.stringify({...results[0],legacyOptics:legacy[0]},null,2));
