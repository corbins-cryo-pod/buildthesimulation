// QA only: locate exact actual built source controls/poses and native timer callsites.
import {readFileSync,readdirSync,statSync} from 'node:fs';import {join,relative,resolve} from 'node:path';import {parse} from 'acorn';import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'dist'),results=[],legacy=[];
const files=p=>readdirSync(p).flatMap(n=>{const f=join(p,n);return statSync(f).isDirectory()?files(f):f.endsWith('.js')?[f]:[]});
const prop=n=>n?.type==='MemberExpression'&&!n.computed?n.property.name:null;
const obj=n=>n?.type==='MemberExpression'&&n.object.type==='Identifier'?n.object.name:null;
for(const file of files(join(root,'_astro'))){
 const code=readFileSync(file,'utf8'),candidate=code.includes('pc-custody')&&code.includes('firstHit');if(!candidate)continue;
 const ast=parse(code,{ecmaVersion:'latest',sourceType:'module',locations:true}),nodes=[],parents=new WeakMap();
 function walk(n,parent=null){if(!n||typeof n!=='object'||!n.type)return;nodes.push(n);if(parent)parents.set(n,parent);for(const v of Object.values(n)){if(Array.isArray(v))v.forEach(x=>walk(x,n));else if(v&&typeof v==='object'&&v.type)walk(v,n)}}
 walk(ast);
 const text=n=>code.slice(n.start,n.end),loc=n=>({line:n.loc.start.line-1,column:n.loc.start.column,text:text(n).slice(0,240)}),stackLoc=n=>({line:n.loc.start.line,columnStart:n.loc.start.column+1,columnEnd:n.loc.end.column+1,endLine:n.loc.end.line,text:text(n)});
 const calls=nodes.filter(n=>n.type==='CallExpression'),member=(n,name)=>n.type==='CallExpression'&&prop(n.callee)===name;
 const fn=n=>{for(let p=parents.get(n);p;p=parents.get(p))if(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(p.type))return p;return null};
 const afterCall=n=>{
  let p=parents.get(n);
  // Minified comma sequences retain a precise subsequent call breakpoint.
  if(p?.type==='SequenceExpression'){let i=p.expressions.indexOf(n);if(i>=0&&i+1<p.expressions.length)return p.expressions[i+1]}
  let current=n;while(p&&p.type!=='BlockStatement'&&p.type!=='Program'){current=p;p=parents.get(p)}
  if(p){const i=p.body.indexOf(current);if(i>=0&&i+1<p.body.length)return p.body[i+1]}
  throw Error('No next source statement for '+text(n));
 };
 // Only the authored direct return or the exact esbuild two-operand
 // returned sequence is admitted. Never search an arbitrary nested comma
 // expression, ignore another firstHit, or move a ray construction.
 const actual=calls.filter(n=>member(n,'firstHit'));
 if(actual.length!==1)throw Error('Exact single firstHit call count '+actual.length);
 const hit=actual[0],rig=obj(hit.callee),ray=hit.arguments[0]?.name,hitFunction=fn(hit);
 if(!rig||hit.arguments.length!==1||hit.arguments[0].type!=='Identifier'||!hitFunction||hitFunction.params.length!==2)throw Error('Exact pointerHit receiver/argument unavailable');
 const rayDefs=nodes.filter(n=>n.type==='VariableDeclarator'&&n.id.type==='Identifier'&&n.id.name===ray&&n.init?.type==='NewExpression'&&n.start<hit.start&&fn(n)===hitFunction);
 const raySets=calls.filter(n=>member(n,'setFromCamera')&&obj(n.callee)===ray&&fn(n)===hitFunction);
 if(rayDefs.length!==1||raySets.length!==1)throw Error('Exact actual ray constructor/sole setFromCamera unresolved');
 const rayDef=rayDefs[0],setRay=raySets[0];
 if(rayDef.end>setRay.start||setRay.end>hit.start||setRay.arguments.length!==2||setRay.arguments[1]?.type!=='Identifier')throw Error('Exact ray/camera operand order unavailable');
 const camera=setRay.arguments[1].name,rayCtor=text(rayDef.init.callee),parent=parents.get(hit);
 let returnForm;
 if(parent?.type==='ReturnStatement'&&parent.argument===hit){
  const block=parents.get(parent),i=block?.type==='BlockStatement'?block.body.indexOf(parent):-1,previous=i>0?block.body[i-1]:null;
  if(previous?.type!=='ExpressionStatement'||previous.expression!==setRay)throw Error('Direct return must immediately follow exact setFromCamera statement');
  returnForm='direct';
 }else if(parent?.type==='SequenceExpression'&&parent.expressions.length===2&&parent.expressions[0]===setRay&&parent.expressions[1]===hit&&parents.get(parent)?.type==='ReturnStatement'&&parents.get(parent).argument===parent){
  returnForm='returned-two-operand-sequence';
 }else throw Error('Exact final returned firstHit operand unavailable');
 const updates=calls.filter(n=>member(n,'updateMatrixWorld')&&obj(n.callee)===camera&&fn(n)===hitFunction&&n.end<=rayDef.start);
 if(updates.length!==1||updates[0].arguments.length!==1||!(updates[0].arguments[0].value===true||updates[0].arguments[0].type==='UnaryExpression'&&updates[0].arguments[0].operator==='!'&&updates[0].arguments[0].argument.value===0))throw Error('Exact ray camera updateMatrixWorld unavailable');
 const poseCandidates=calls.filter(n=>member(n,'fromArray')&&n.callee.object?.type==='MemberExpression'&&prop(n.callee.object)==='position'&&obj(n.callee.object)===camera&&n.arguments.length===1);
 // One source camera pose function plus initial startup pose (select the
 // source function with gate and a final draw invocation).
 const views=[];
 for(const n of poseCandidates){
  let p=parents.get(n);while(p&&!['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(p.type))p=parents.get(p);
  if(!p||p.body?.type!=='BlockStatement'||p.params.length!==2)continue;
  const sameViewRig=calls.filter(x=>member(x,'setView')&&obj(x.callee)===rig&&x.arguments.length===1&&fn(x)===p&&x.end<=n.start);
  if(sameViewRig.length!==1)continue;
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
 const timers=nodes.filter(n=>n.type==='ObjectExpression').flatMap(n=>{
  const p=Object.fromEntries(n.properties.filter(x=>x.type==='Property'&&!x.computed).map(x=>[x.key.name??x.key.value,x.value]));
  const a=p.schedule?.body,b=p.cancel?.body;
  return p.apply&&a?.type==='CallExpression'&&a.callee.name==='setTimeout'&&a.arguments.length===2&&a.arguments[1].value===0&&b?.type==='CallExpression'&&b.callee.name==='clearTimeout'?[{object:text(n),schedule:stackLoc(a),cancel:stackLoc(b)}]:[];
 });
 if(timers.length!==1)throw Error('Exact deferred timer source count '+timers.length);
 const path='/'+relative(root,file).replaceAll('\\','/'),sha256=createHash('sha256').update(code).digest('hex');
 results.push({path,sha256,rig,ray,camera,rayCtor,returnForm,raySetLoc:loc(setRay),hitLoc:loc(hit),view:views[0],zoomSite,timerSite:{path,...timers[0]}});
}
if(results.length!==1)throw Error('Expected single exact candidate source '+JSON.stringify(results));console.log(JSON.stringify(results[0],null,2));
