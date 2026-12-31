// QA-only strict current compiled source identity and timer source callsite.
import {readFileSync,readdirSync,statSync} from 'node:fs';import {join,relative,resolve} from 'node:path';import {parse} from 'acorn';import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'dist'),results=[],requireDisplay=process.argv[3]==='--display';if(process.argv.length>4||(process.argv.length===4&&!requireDisplay))throw Error('Invalid compiled locator scope');
const files=p=>readdirSync(p).flatMap(n=>{const f=join(p,n);return statSync(f).isDirectory()?files(f):f.endsWith('.js')?[f]:[]});
for(const f of files(join(root,'_astro'))){
 const code=readFileSync(f,'utf8');if(!code.includes('doric-custody')||!code.includes('Exact source hash mismatch')||!code.includes('Original Doric LEDD_1 dormant source'))continue;
 const ast=parse(code,{ecmaVersion:'latest',sourceType:'module',locations:true}),nodes=[],parents=new WeakMap();
 function walk(n,parent=null){if(!n||typeof n!=='object'||!n.type)return;nodes.push(n);if(parent)parents.set(n,parent);for(const v of Object.values(n)){if(Array.isArray(v))v.forEach(x=>walk(x,n));else if(v&&typeof v==='object'&&v.type)walk(v,n)}}walk(ast);
 const text=n=>code.slice(n.start,n.end),loc=n=>({line:n.loc.start.line,columnStart:n.loc.start.column+1,columnEnd:n.loc.end.column+1,endLine:n.loc.end.line,text:text(n)});
 const timers=nodes.filter(n=>n.type==='ObjectExpression').flatMap(n=>{const p=Object.fromEntries(n.properties.filter(x=>x.type==='Property'&&!x.computed).map(x=>[x.key.name??x.key.value,x.value]));const a=p.schedule?.body,b=p.cancel?.body;return p.apply&&a?.type==='CallExpression'&&a.callee.name==='setTimeout'&&a.arguments.length===2&&a.arguments[1].value===0&&b?.type==='CallExpression'&&b.callee.name==='clearTimeout'?[{object:text(n),schedule:loc(a),cancel:loc(b)}]:[]});
 if(timers.length!==1)throw Error('Exact deferred timer source count '+timers.length);
 const member=(n,k)=>n?.type==='MemberExpression'&&!n.computed&&n.property.name===k;
 const flag=n=>n?.type==='Literal'&&typeof n.value==='boolean'?n.value:n?.type==='UnaryExpression'&&n.operator==='!'&&n.argument.type==='Literal'&&typeof n.argument.value==='number'?!n.argument.value:null;
 const constructors=nodes.filter(n=>n.type==='CallExpression'&&member(n.callee,'construct')&&n.callee.object.type==='Identifier'&&n.callee.object.name==='Reflect'&&n.arguments.length===2&&n.arguments[1].type==='ArrayExpression'&&n.arguments[1].elements.length===1&&n.arguments[1].elements[0].type==='ObjectExpression').filter(n=>{const props=Object.fromEntries(n.arguments[1].elements[0].properties.filter(p=>p.type==='Property'&&!p.computed).map(p=>[p.key.name??p.key.value,p.value]));return Object.keys(props).sort().join(',')==='alpha,antialias,canvas,context'&&props.canvas?.type==='Identifier'&&props.context?.type==='Identifier'&&flag(props.alpha)===false&&flag(props.antialias)===true});
 if(constructors.length!==1)throw Error('Exact raw native renderer constructor count '+constructors.length);
 const ctor=constructors[0],assignment=parents.get(ctor);const receiver=assignment?.type==='AssignmentExpression'&&assignment.operator==='='&&assignment.left.type==='Identifier'?assignment.left.name:assignment?.type==='VariableDeclarator'&&assignment.id.type==='Identifier'?assignment.id.name:null;if(!receiver)throw Error('Original raw renderer receiver unavailable');
 const attach=nodes.filter(n=>n.type==='CallExpression'&&member(n.callee,'attach')&&member(n.callee.object,'BTSViewer')&&n.callee.object.object.type==='Identifier'&&n.callee.object.object.name==='window');if(attach.length!==1||attach[0].arguments.length!==1||attach[0].arguments[0].type!=='Identifier'||attach[0].arguments[0].name!==receiver||attach[0].start<=ctor.start)throw Error('Unique later explicit shared attach to same raw renderer unavailable');
 if(nodes.some(n=>n.type==='MemberExpression'&&member(n,'constructorFor')))throw Error('Unexpected publication auto-attach in source bundle');
 const urlCall=(n,name)=>n?.type==='CallExpression'&&member(n.callee,name)&&n.callee.object.type==='Identifier'&&n.callee.object.name==='URL';
 const creates=nodes.filter(n=>urlCall(n,'createObjectURL')&&n.arguments.length===1&&n.arguments[0].type==='NewExpression'&&n.arguments[0].callee.name==='Blob'&&n.arguments[0].arguments.length===2&&n.arguments[0].arguments[1].type==='ObjectExpression'&&n.arguments[0].arguments[1].properties.some(p=>p.type==='Property'&&!p.computed&&(p.key.name??p.key.value)==='type'&&p.value.value==='text/javascript'));
 if(creates.length!==1)throw Error('Unique verified solver Blob creation absent');const create=creates[0],decl=parents.get(create);if(decl?.type!=='VariableDeclarator'||decl.id.type!=='Identifier')throw Error('Solver Blob original URL binding absent');
 const revokes=nodes.filter(n=>urlCall(n,'revokeObjectURL')&&n.arguments.length===1&&n.arguments[0].type==='Identifier'&&n.arguments[0].name===decl.id.name&&n.start>create.start).filter(n=>{for(let p=parents.get(n);p;p=parents.get(p)){if(p.type==='TryStatement')return !!p.finalizer&&n.start>=p.finalizer.start&&n.end<=p.finalizer.end}return false});
 if(revokes.length!==1)throw Error('Unique verified solver finally revoke absent');
 const revoke=revokes[0];let scope=parents.get(revoke);while(scope&&scope.type!=='TryStatement')scope=parents.get(scope);
 const declaration=parents.get(decl);if(!scope||!scope.finalizer||parents.get(scope)!==parents.get(declaration)||declaration.end>scope.start)throw Error('Verified solver URL must bind original surrounding try');
 const imports=nodes.filter(n=>n.type==='ImportExpression'&&n.source.type==='Identifier'&&n.source.name===decl.id.name&&n.start>=scope.block.start&&n.end<=scope.block.end);
 if(imports.length!==1)throw Error('Unique original verified solver URL import absent');const originalImport=imports[0];if(originalImport.loc.start.line!==originalImport.loc.end.line)throw Error('Unanticipated split original import callsite');const originalOperand=originalImport.source;if(originalOperand.type!=='Identifier'||text(originalOperand)!==decl.id.name||originalOperand.loc.start.line!==originalOperand.loc.end.line||originalOperand.start<=originalImport.start||originalOperand.end>=originalImport.end)throw Error('Exact verified solver URL operand absent');
 // Unique original URL binding in this lexical scope, not an unrelated shadow.
 for(let p=parents.get(originalImport);p!==scope;p=parents.get(p)){if(!p||['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression','ClassDeclaration','ClassExpression'].includes(p.type))throw Error('Foreign solver import binding');if(p.type==='BlockStatement'&&p.body.some(n=>n.type==='VariableDeclaration'&&n.declarations.some(d=>d.id.type==='Identifier'&&d.id.name===decl.id.name)))throw Error('Shadowed solver import binding')}

 // The nearest actual enclosing callable is the lexical owner of the
 // original verified import operand. Never skip an intervening anonymous
 // or foreign callable to search a deeper stack.
 const nearestFunction=n=>{for(let p=parents.get(n);p;p=parents.get(p))if(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(p.type))return p;return null};
 const owner=nearestFunction(originalOperand);if(owner?.type!=='FunctionDeclaration'||owner.async!==true||owner.id?.type!=='Identifier'||!owner.id.name||text(owner.id)!==owner.id.name||nearestFunction(create)!==owner||nearestFunction(revoke)!==owner)throw Error('Exact nearest named async solver owner absent');
 const ownerFunction={type:owner.type,async:owner.async,name:owner.id.name,identifier:{...loc(owner.id),type:owner.id.type},line:owner.loc.start.line,columnStart:owner.loc.start.column+1,endLine:owner.loc.end.line,columnEnd:owner.loc.end.column+1};
 let displayMatte;
 if(requireDisplay){
  // Prove the exact approved local native display seam in this emitted module,
  // rather than guessing its content hash or minifier identifiers.
  const fail=()=>{throw Error('Exact approved station-specific native matte seam absent')};
  const id=(n,name)=>n?.type==='Identifier'&&n.name===name,lit=(n,value)=>n?.type==='Literal'&&n.value===value;
  const prop=(n,name,key)=>member(n,key)&&id(n.object,name);
  const eq=(n,left,right)=>n?.type==='BinaryExpression'&&n.operator==='==='&&left(n.left)&&right(n.right);
  const lexicalBlock=n=>{for(let p=parents.get(n);p;p=parents.get(p))if(p.type==='BlockStatement'||p.type==='Program')return p;return null};
  const block=lexicalBlock(ctor);if(!block||lexicalBlock(attach[0])!==block)fail();
  const set=nodes.filter(n=>n.type==='AssignmentExpression'&&n.operator==='='&&prop(n.left,receiver,'setClearColor')&&n.start>ctor.end&&n.end<attach[0].start&&lexicalBlock(n)===block&&nearestFunction(n)===nearestFunction(ctor));
  if(set.length!==1)fail();const seam=set[0],fn=seam.right;
  if(fn.type!=='FunctionExpression'||fn.async||fn.generator||fn.params.length!==1||fn.params[0].type!=='RestElement'||fn.params[0].argument.type!=='Identifier')fail();
  const rest=fn.params[0].argument.name,statements=fn.body.body;
  const arg0=n=>n?.type==='MemberExpression'&&n.computed&&id(n.object,rest)&&lit(n.property,0);
  const and=n=>n?.type==='LogicalExpression'&&n.operator==='&&'?[...and(n.left),...and(n.right)]:[n];
  const rootMode=n=>member(n,'theme')&&member(n.object,'dataset')&&member(n.object.object,'documentElement')&&id(n.object.object.object,'document');
  let predicates,change,forward;
  if(statements.length===2&&statements[0].type==='IfStatement'&&!statements[0].alternate&&statements[1].type==='ReturnStatement'){
   predicates=and(statements[0].test);const c=statements[0].consequent;
   if(c.type!=='ExpressionStatement')fail();change=c.expression;forward=statements[1].argument;
  }else if(statements.length===1&&statements[0].type==='ReturnStatement'&&statements[0].argument?.type==='SequenceExpression'&&statements[0].argument.expressions.length===2){
   const parts=and(statements[0].argument.expressions[0]);predicates=parts.slice(0,-1);change=parts.at(-1);forward=statements[0].argument.expressions[1];
  }else fail();
  if(predicates.length!==4||!eq(predicates[0],n=>n?.type==='ThisExpression',n=>id(n,receiver))||!eq(predicates[1],n=>prop(n,rest,'length'),n=>lit(n,2))||!eq(predicates[2],arg0,n=>lit(n,'#302f2d'))||!eq(predicates[3],rootMode,n=>lit(n,'dark'))||change?.type!=='AssignmentExpression'||change.operator!=='='||!arg0(change.left)||!lit(change.right,'#10100f'))fail();
  if(forward?.type!=='CallExpression'||!prop(forward.callee,'Reflect','apply')||forward.arguments.length!==3||forward.arguments[0].type!=='Identifier'||forward.arguments[1].type!=='ThisExpression'||!id(forward.arguments[2],rest))fail();
  const native=forward.arguments[0].name;
  if(native===rest||native===receiver||rest===receiver)fail();
  // Resolve the two *actual* outer bindings, including nested executable
  // blocks and loop/catch/function scopes. A same spelling in a genuinely
  // independent lexical shadow is not a write to the original renderer.
  const fscope=n=>['Program','FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(n.type);
  const vscope=n=>fscope(n)||n.type==='StaticBlock';
  const lscope=n=>vscope(n)||['BlockStatement','CatchClause','ForStatement','ForInStatement','ForOfStatement','SwitchStatement','ClassDeclaration','ClassExpression'].includes(n.type);
  const scopes=new Map(nodes.filter(lscope).map(n=>[n,new Map()]));
  const enclosing=(n,kind)=>{for(let p=parents.get(n);p;p=parents.get(p))if(kind(p))return p;return null};
  const patternIds=n=>{
   if(!n)return [];
   if(n.type==='Identifier')return [n];
   if(n.type==='RestElement')return patternIds(n.argument);
   if(n.type==='AssignmentPattern')return patternIds(n.left);
   if(n.type==='ArrayPattern')return n.elements.flatMap(patternIds);
   if(n.type==='ObjectPattern')return n.properties.flatMap(p=>patternIds(p.type==='RestElement'?p.argument:p.value));
   return [];
  };
  const declare=(scope,p,kind,node)=>{if(!scope||!scopes.has(scope))fail();for(const ident of patternIds(p)){const map=scopes.get(scope);let binding=map.get(ident.name);if(!binding){binding={scope,name:ident.name,declarations:[]};map.set(ident.name,binding)}binding.declarations.push({id:ident,kind,node})}};
  for(const n of nodes){
   if(n.type==='VariableDeclarator'){const declaration=parents.get(n);if(declaration?.type!=='VariableDeclaration')fail();declare(enclosing(declaration,declaration.kind==='var'?vscope:lscope),n.id,declaration.kind,n)}
   else if(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(n.type)){
    if(n.type==='FunctionDeclaration'&&n.id)declare(enclosing(n,lscope),n.id,'function',n);
    if(n.type==='FunctionExpression'&&n.id)declare(n,n.id,'function-name',n);
    for(const p of n.params)declare(n,p,'parameter',n);
   }else if(n.type==='CatchClause'&&n.param)declare(n,n.param,'catch',n);
   else if(n.type==='ImportDeclaration')for(const p of n.specifiers)declare(enclosing(n,lscope),p.local,'import',p);
   else if(['ClassDeclaration','ClassExpression'].includes(n.type)&&n.id){if(n.type==='ClassDeclaration')declare(enclosing(n,lscope),n.id,'class',n);declare(n,n.id,'class-name',n)}
  }
  const bindingAt=(n,name)=>{for(let p=n;p;p=parents.get(p)){const binding=scopes.get(p)?.get(name);if(binding)return binding}return null};
  const receiverIdentifier=assignment.type==='AssignmentExpression'?assignment.left:assignment.id;
  const rendererBinding=bindingAt(receiverIdentifier,receiver),clearBinding=bindingAt(forward.arguments[0],native);
  if(!rendererBinding||rendererBinding===clearBinding||rendererBinding.declarations.length!==1||rendererBinding.declarations[0].node.type!=='VariableDeclarator'||!clearBinding||clearBinding.declarations.length!==1)fail();
  const original=clearBinding.declarations[0].node;
  if(original.type!=='VariableDeclarator'||!id(original.id,native)||!prop(original.init,receiver,'setClearColor')||original.start<=ctor.end||original.end>=seam.start||lexicalBlock(original)!==block||nearestFunction(original)!==nearestFunction(ctor)||parents.get(original)?.type!=='VariableDeclaration'||!['const','let'].includes(parents.get(original).kind))fail();
  if([original.init.object,seam.left.object,predicates[0].right,attach[0].arguments[0]].some(n=>bindingAt(n,receiver)!==rendererBinding)||bindingAt(original.id,native)!==clearBinding)fail();
  // Preserve the unique same-bound setter; unrelated shadow receiver members
  // are not the exposed renderer's native setter. The approved seam remains
  // the exact original dot assignment. Recognize also direct static computed
  // members and direct writes, updates, deletions and pattern/loop targets.
  const setterMember=n=>n?.type==='MemberExpression'&&id(n.object,receiver)&&
   (!n.computed?id(n.property,'setClearColor'):lit(n.property,'setClearColor')||
    (n.property.type==='TemplateLiteral'&&n.property.expressions.length===0&&n.property.quasis.length===1&&n.property.quasis[0].value.cooked==='setClearColor'))&&bindingAt(n.object,receiver)===rendererBinding;
  const setterTargets=n=>{
   if(!n)return [];
   if(setterMember(n))return [n];
   if(n.type==='RestElement')return setterTargets(n.argument);
   if(n.type==='AssignmentPattern')return setterTargets(n.left);
   if(n.type==='ArrayPattern')return n.elements.flatMap(setterTargets);
   if(n.type==='ObjectPattern')return n.properties.flatMap(p=>setterTargets(p.type==='RestElement'?p.argument:p.value));
   return [];
  };
  if(nodes.some(n=>n!==seam&&(
   (n.type==='AssignmentExpression'&&setterTargets(n.left).length)||
   (n.type==='UpdateExpression'&&setterTargets(n.argument).length)||
   (n.type==='UnaryExpression'&&n.operator==='delete'&&setterTargets(n.argument).length)||
   (['ForInStatement','ForOfStatement'].includes(n.type)&&setterTargets(n.left).length)
  )))fail();
  const writes=nodes.flatMap(n=>{
   if(n.type==='AssignmentExpression')return patternIds(n.left).map(target=>({node:n,target}));
   if(n.type==='UpdateExpression')return patternIds(n.argument).map(target=>({node:n,target}));
   if(['ForInStatement','ForOfStatement'].includes(n.type)&&n.left.type!=='VariableDeclaration')return patternIds(n.left).map(target=>({node:n,target}));
   return [];
  });
  // The only original renderer assignment is its exact Reflect.construct
  // assignment (or declaration initializer). No captured or nested write to
  // either original binding is admitted; unrelated shadow writes are inert.
  const rendererWrites=writes.filter(w=>bindingAt(w.target,w.target.name)===rendererBinding);
  const clearWrites=writes.filter(w=>bindingAt(w.target,w.target.name)===clearBinding);
  if(clearWrites.length||rendererWrites.length!==(assignment.type==='AssignmentExpression'?1:0)||rendererWrites.some(w=>w.node!==assignment||w.target!==receiverIdentifier))fail();
  displayMatte={renderer:receiver,originalClear:loc(original),setter:loc(seam),changedArgument:loc(change),forward:loc(forward),scope:'exact same renderer, two args, exact shared dark matte, actual root dark; native original apply'};
 }
 const path='/'+relative(root,f).replaceAll('\\','/');results.push({path,sha256:createHash('sha256').update(code).digest('hex'),bytes:Buffer.byteLength(code),timerSite:{path,...timers[0]},rawRenderer:loc(ctor),explicitAttach:loc(attach[0]),solverBlob:{create:loc(create),import:loc(originalImport),importOperand:{...loc(originalOperand),type:originalOperand.type},ownerFunction,revoke:loc(revoke),binding:decl.id.name},receiver,...(requireDisplay?{displayMatte}:{})});
}
if(results.length!==1)throw Error('Expected single exact candidate source '+JSON.stringify(results));
console.log(JSON.stringify(results[0],null,2));
