// Evidence only: inspect actual fresh built files and their local HTTP responses.
// This is not production deployment, browser rendering, instrument or rights qualification.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdir,readFile,stat,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {parse} from 'parse5';
import {artworkPath,foundryPath,licensePath,masmanidisNotice,licensed64DArtwork,licensed64DFoundry} from '../src/lib/crystal-palace/foundry/masmanidis-publication.mjs';
import {modules,revision} from '../src/lib/crystal-palace/foundry/probe-publication.mjs';
import {restyleHTML} from './technical-publication.mjs';
import {adaptStaticDocument} from './viewer-publication.mjs';

const PARENT='29183c072b4edde0165f6af97d69dabed846459a';
const SCRIPT='scripts/verify-masmanidis-64d-source-license-build.mjs';
const WORKFLOW='.github/workflows/verify-masmanidis-64d-source-license-build.yml';
const root=process.cwd(),dist=join(root,'dist'),pub=p=>join(root,'public',p);
const devicePath='devices/masmanidis-64d/index.html';
const labLedger='src/data/foundry-atlas/lab-releases.json',protoLedger='src/data/equipment-prototypes-2026-11-27.json';
const sha=b=>createHash('sha256').update(b).digest('hex');
const git=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const notice=masmanidisNotice(root);
const jsNotice='/* Original source copyright and permission notice:\n'+notice+'*/\n';
const htmlNotice='<!-- Original source copyright and permission notice:\n'+notice+'-->\n';
const {artwork64D:die,channelMapping64D}=await import(pathToFileURL(pub(artworkPath)).href);
const points=ring=>ring.map(([x,z])=>z+','+x).join(' ');
const channels=Array.from({length:64},(_,i)=>({...channelMapping64D(i+1),bottom:channelMapping64D(i+1,'bottom'),metal:die.metalPolysUm[i]}));

function nodes(node,pred){return [...(pred(node)?[node]:[]),...(node.childNodes??[]).flatMap(n=>nodes(n,pred))];}
const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
const text=n=>n.nodeName==='#text'?n.value:(n.childNodes??[]).map(text).join('');
const children=n=>(n.childNodes??[]).filter(x=>x.tagName);
function one(rows,label){assert.equal(rows.length,1,label);return rows[0];}
function visibleSemantically(node){
 for(let n=node;n;n=n.parentNode)if(attr(n,'hidden')!==undefined||attr(n,'inert')!==undefined||attr(n,'aria-hidden')==='true'||/(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)\s*(?:;|$)/i.test(attr(n,'style')??''))return false;
 return true;
}
export function verifyDevice(html){
 const doc=parse(html);
 const license=one(nodes(doc,n=>n.tagName==='pre'&&(attr(n,'class')??'').split(/\s+/).includes('source-license')),'one source license pre');
 const detail=license.parentNode,summary=children(detail)[0];
 assert.equal(detail.tagName,'details');assert.equal(summary.tagName,'summary');
 assert.equal(text(summary),'Source layout license (MIT)');
 assert.equal(text(license),notice);
 assert.ok(visibleSemantically(summary)&&visibleSemantically(license),'license disclosure is not semantically hidden');
 assert.equal(nodes(detail,n=>n.tagName==='summary').length,1);
 const plate=one(nodes(doc,n=>attr(n,'id')==='instrument-plate'),'one reticle plate');
 const svg=nodes(plate,n=>n.tagName==='svg');assert.equal(svg.length,2);
 const polygons=nodes(svg[0],n=>n.tagName==='polygon');assert.equal(polygons.length,66);
 assert.equal(attr(polygons[0],'points'),points(die.outlineUm));
 assert.equal(attr(polygons[65],'id'),'metal');assert.equal(attr(polygons[65],'points'),points(channels[0].metal));
 const sites=nodes(svg[1],n=>n.tagName==='g'&&attr(n,'data-site')!==undefined);assert.equal(sites.length,64);
 const select=one(nodes(plate,n=>n.tagName==='select'&&attr(n,'id')==='trace-number'),'one trace selector');
 const options=nodes(select,n=>n.tagName==='option');assert.equal(options.length,64);
 const table=one(nodes(plate,n=>n.tagName==='tbody'),'one connector assignment table');
 const rows=nodes(table,n=>n.tagName==='tr');assert.equal(rows.length,64);
 for(let i=0;i<64;i++){
  const c=channels[i],g=sites[i],ch=String(c.channel);
  assert.equal(attr(polygons[i+1],'points'),points(c.metal));
  assert.equal(attr(options[i],'value'),ch);assert.equal(text(options[i]),ch);
  assert.equal(attr(g,'data-site'),ch);assert.equal(attr(g,'data-metal'),points(c.metal));
  assert.equal(attr(g,'data-pad'),c.bondUm.join(','));
  assert.equal(attr(g,'data-top'),c.connectorPin+','+c.amplifierZero);
  assert.equal(attr(g,'data-bottom'),c.bottom.connectorPin+','+c.bottom.amplifierZero);
  assert.equal(attr(g,'transform'),'translate('+c.siteUm[1]+' '+c.siteUm[0]+')');
  assert.deepEqual(children(rows[i]).map(n=>text(n)),[ch,c.connectorPin,c.amplifierZero,c.bottom.connectorPin,c.bottom.amplifierZero].map(String));
 }
 return {details:true,summary:text(summary),decodedNoticeSHA256:sha(text(license)),sourcePolygons:64,siteRows:64,connectorRows:64,scope:'actual SSR static disclosure semantics and exact authored geometry; no rendered/accessibility-device claim'};
}

async function actualStaticServer(directory){
 const requests=[];
 const server=createServer(async(req,res)=>{
  const record={method:req.method,path:req.url,status:null,bytes:0,sha256:null};requests.push(record);
  try{
   const u=new URL(req.url,'http://127.0.0.1');
   if(req.method!=='GET'||u.search||u.hash)throw Object.assign(new Error('Only exact static GETs are admitted'),{status:400});
   const path=decodeURIComponent(u.pathname);let target=resolve(directory,'.'+path);
   const rel=relative(directory,target);if(isAbsolute(rel)||rel==='..'||rel.startsWith('../'))throw Object.assign(new Error('Path outside static root'),{status:400});
   if(path.endsWith('/'))target=join(target,'index.html');
   const info=await stat(target);if(!info.isFile())throw Object.assign(new Error('Not a static file'),{status:404});
   const body=await readFile(target);record.status=200;record.bytes=body.length;record.sha256=sha(body);
   const mime=target.endsWith('.js')?'text/javascript; charset=utf-8':target.endsWith('.html')?'text/html; charset=utf-8':target.endsWith('.json')?'application/json; charset=utf-8':'text/plain; charset=utf-8';
   res.writeHead(200,{'Content-Type':mime,'Content-Length':body.length,'Connection':'close'});res.end(body);
  }catch(e){
   record.status=e.status??(e.code==='ENOENT'||e.code==='ENOTDIR'?404:500);
   const body=Buffer.from(record.status===404?'Not found\n':'Rejected static request\n');record.bytes=body.length;record.sha256=sha(body);
   res.writeHead(record.status,{'Content-Type':'text/plain; charset=utf-8','Content-Length':body.length,'Connection':'close'});res.end(body);
  }
 });
 await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',()=>{server.off('error',no);ok();});});
 const origin='http://127.0.0.1:'+server.address().port;
 let closed=false;
 return {origin,requests,async close(){if(closed)return;await new Promise((ok,no)=>server.close(e=>e?no(e):ok()));closed=true;},get closed(){return closed&&!server.listening;}};
}

async function get(server,path){
 const response=await fetch(server.origin+path,{method:'GET',redirect:'error',signal:AbortSignal.timeout(30000)});
 const bytes=Buffer.from(await response.arrayBuffer()),headers=Object.fromEntries(response.headers);
 return {path,status:response.status,headers,bytes,sha256:sha(bytes)};
}
function requireReceipt(receipt,expected){
 assert.equal(receipt.status,expected,receipt.path);
 assert.equal(Number(receipt.headers['content-length']),receipt.bytes.length,receipt.path);
 return receipt.bytes;
}
async function sourcePins(){
 const expected=[
  ['public/'+artworkPath,'56c1fee402681f17a8da43d0af1e07c05e6945c9','8654bb1f5d9c5cadc1265d70ed0780773dc73efd7e5105a31a295535af2889a9'],
  ['public/'+foundryPath,'c4f9acf53299e6bd46ced07f92f2ce24a3cc50ce','97df69874f94b9c4410cdc04948f67181508b4a607e6ad82ca97c1838a809d98'],
  ['public/'+licensePath,'2a5c8ad4d2c715e65e24cd9659bfa4cb6ea37431','992965c9726422b130d7a58e7894dcfaef5f7e2aafc5141fc5512c6c3c64ee41'],
  [labLedger,'2611f233509b8494d632c12c7d6a0d3aa01eb399'],
  [protoLedger,'4356ab6b0c9c524a3a13dbcbb419d290b3dbbf7e'],
  ['payloads/equipment-revised/manifest.json','1b21a643d1988ed3e4e1d66ba422fd55a9143461'],
  ['src/pages/devices/masmanidis-64d.astro','9850e61a9337729862009f51c296a246aad9fbe9']
 ];
 const records=[];
 for(const [file,h,s] of expected){
  const b=await readFile(join(root,file)),g=git(b),digest=sha(b);assert.equal(g,h,file);if(s)assert.equal(digest,s,file);
  records.push({file,gitBlob:g,sha256:digest,bytes:b.length});
 }
 const lab=JSON.parse(await readFile(join(root,labLedger),'utf8'));
 assert.equal(one(Object.values(lab).filter(v=>v.url==='/simulations/masmanidis-64d-foundry/'),'exact pinned legacy release').sha256,expected[1][2]);
 const proto=JSON.parse(await readFile(join(root,protoLedger),'utf8'));assert.equal(proto.devices.length,18);
 const archived=[];
 for(const row of proto.devices){
  assert.match(row.href,/^\/(?:[\w-]+\/)+$/);
  const file='public'+row.href+'index.html',b=await readFile(join(root,file));
  assert.equal(sha(b),row.sha256,file);archived.push({id:row.id,file,sha256:sha(b),bytes:b.length});
 }
 return {records,archived};
}
async function verify(out){
 await mkdir(out,{recursive:true});
 const result={verified:false,scope:'actual complete built static files and loopback HTTP bytes only; no deployment, browser, rendering or physical instrument claim',head:null,parent:null,source:null,requests:[],responses:[],serverClosed:false};
 const save=()=>writeFile(join(out,'result.json'),JSON.stringify(result,null,2)+'\n');
 const preserve=async(name,receipt)=>{
  await writeFile(join(out,name),receipt.bytes);
  const {bytes,...meta}=receipt;result.responses.push({...meta,bytes:bytes.length,artifact:name});
  await save();
 };
 let server;
 try{
  const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),parent=execFileSync('git',['show','-s','--format=%P','HEAD'],{encoding:'utf8'}).trim();
  result.head=head;result.parent=parent;assert.equal(parent,PARENT);
  const changed=execFileSync('git',['diff-tree','--no-commit-id','--name-only','-r','HEAD'],{encoding:'utf8'}).trim().split('\n').sort();assert.deepEqual(changed,[SCRIPT,WORKFLOW].sort());
  result.source=await sourcePins();await save();
  const raw=await readFile(pub(artworkPath),'utf8'),original=await readFile(pub(foundryPath),'utf8'),theme=(await readFile(pub('scripts/theme.js'),'utf8')).trim();
  const oldHTML=adaptStaticDocument(restyleHTML(original,'foundry',theme,foundryPath),foundryPath).code;
  const expectedHTML=adaptStaticDocument(restyleHTML(licensed64DFoundry(original,notice),'foundry',theme,foundryPath),foundryPath).code;
  assert.equal(expectedHTML.replace(htmlNotice,''),oldHTML);
  const previous=createHash('sha256');
  for(const [name,source] of modules){
    const old=await readFile(pub('simulations/foundry/'+name+'.js'),'utf8');
    assert.equal(source,name==='cleanroom-64d-artwork'?jsNotice+old:old);
    previous.update(name+'\0'+old+'\0');
  }
  assert.equal(modules.size,36);const oldRevision=previous.digest('hex').slice(0,16);assert.equal(oldRevision,'900b47456d71ee0d');
  assert.equal(revision,'eb6fbd7cefc6f7af');assert.notEqual(revision,oldRevision);
  result.revisions={previous:oldRevision,current:revision,modules:modules.size};
  server=await actualStaticServer(dist);result.origin=server.origin;
  const read=async(path,file,name)=>{
   const receipt=await get(server,path);
   // Keep actual bytes/headers before assertions, including a failed GET.
   if(name)await preserve(name,receipt);
   else{const {bytes,...meta}=receipt;result.responses.push({...meta,bytes:bytes.length});if(receipt.status!==200)await writeFile(join(out,'failed-runtime-response.txt'),bytes);}
   const body=requireReceipt(receipt,200);assert.deepEqual(body,await readFile(join(dist,file)),path);
   return body;
  };
  const art=await read('/'+artworkPath,artworkPath,'served-raw-artwork.js');
  const expectedArtwork=licensed64DArtwork(raw,notice);
  assert.equal(art.toString('utf8'),expectedArtwork);assert.equal(sha(art),'b810f5d61fbc1d328de7c2679ad2f4d527c8d47d723c37cfcbebcaf7647c0676');
  for(const [name,source] of modules){
   const file='simulations/foundry/runtime/'+revision+'/'+name+'.js';
   const b=await read('/'+file,file,name==='cleanroom-64d-artwork'?'served-versioned-artwork.js':null);
   assert.equal(b.toString('utf8'),source);if(name==='cleanroom-64d-artwork')assert.deepEqual(b,art);
  }
  const license=await read('/'+licensePath,licensePath,'served-MASMANIDIS-LICENSE.txt');assert.equal(license.toString('utf8'),notice);
  const legacy=await read('/simulations/masmanidis-64d-foundry/',foundryPath,'served-foundry.html');
  assert.equal(legacy.toString('utf8'),expectedHTML);assert.equal(legacy.toString('utf8').replace(htmlNotice,''),oldHTML);
  assert.equal(sha(legacy),'33d23092d091b2729adc0405597a4b9e3475214554ed223272a9d8cc01d0feff');
  const device=await read('/devices/masmanidis-64d/',devicePath,'served-device.html');result.device=verifyDevice(device.toString('utf8'));
  const ledger=await read('/technical-publication.json','technical-publication.json','served-technical-publication.json');
  const parsed=JSON.parse(ledger);
  for(const [file,b] of [[artworkPath,art],[licensePath,license],[foundryPath,legacy]])assert.equal(parsed['/'+file],sha(b));
  const staleFile='simulations/foundry/runtime/'+oldRevision+'/cleanroom-64d-artwork.js';
  await assert.rejects(stat(join(dist,staleFile)),e=>e.code==='ENOENT'||e.code==='ENOTDIR');
  const stale=await get(server,'/'+staleFile);await preserve('stale-revision-response.txt',stale);requireReceipt(stale,404);
  assert.deepEqual(result.source,await sourcePins(),'source immutable across verification');
  assert.equal(result.responses.length,42);
  assert.equal(server.requests.length,result.responses.length);
  assert.equal(server.requests.filter(x=>x.status===404).length,1);
  assert.equal(server.requests.filter(x=>x.status===200).length,41);
  result.requests=server.requests;result.oldStyledHTMLSHA256=sha(oldHTML);
  result.checksComplete=true;
 }catch(e){result.error=String(e.stack??e);throw e;}
 finally{
  if(server){result.requests=server.requests;try{await server.close();result.serverClosed=server.closed;}catch(e){result.closeError=String(e);}}
  result.verified=result.checksComplete===true&&result.serverClosed===true&&!result.error&&!result.closeError;
  await save();
 }
 assert.equal(result.verified,true,'verification or actual loopback server closure failed');
 console.log(JSON.stringify({verified:result.verified,head:result.head,revisions:result.revisions,requests:result.requests.length,device:result.device,serverClosed:result.serverClosed}));
}

async function selfTest(){
 const xml=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 const poly=p=>'<polygon points="'+xml(points(p))+'"></polygon>';
 const fixture='<section id="instrument-plate"><select id="trace-number">'+channels.map(c=>'<option value="'+c.channel+'">'+c.channel+'</option>').join('')+'</select><svg>'+poly(die.outlineUm)+channels.map(c=>poly(c.metal)).join('')+'<polygon id="metal" points="'+xml(points(channels[0].metal))+'"></polygon></svg><svg>'+channels.map(c=>'<g data-site="'+c.channel+'" data-metal="'+xml(points(c.metal))+'" data-pad="'+c.bondUm.join(',')+'" data-top="'+c.connectorPin+','+c.amplifierZero+'" data-bottom="'+c.bottom.connectorPin+','+c.bottom.amplifierZero+'" transform="translate('+c.siteUm[1]+' '+c.siteUm[0]+')"></g>').join('')+'</svg><table><tbody>'+channels.map(c=>'<tr><th>'+c.channel+'</th>'+[c.connectorPin,c.amplifierZero,c.bottom.connectorPin,c.bottom.amplifierZero].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></section><details><summary>Source layout license (MIT)</summary><pre class="source-license">'+xml(notice)+'</pre></details>';
 assert.equal(verifyDevice(fixture).sourcePolygons,64);
 for(const bad of [
  fixture.replace('<details>','<details hidden>'),fixture.replace('<summary>','<summary aria-hidden="true">'),
  fixture.replace('Source layout license (MIT)','Different label'),fixture.replace('Copyright (c) 2024','Copyright (c) 2025'),
  fixture.replace('data-site="1"','data-site="999"'),fixture.replace('data-top="','data-top="9'),
  fixture.replace('<pre class="source-license">','<pre class="source-license"><pre class="source-license">'),
  fixture.replace(/<option value="64">64<\/option>/,'')
 ])assert.throws(()=>verifyDevice(bad));
 const raw=await readFile(pub(artworkPath),'utf8'),original=await readFile(pub(foundryPath),'utf8');
 assert.equal(licensed64DArtwork(raw,notice).slice(jsNotice.length),raw);
 assert.equal(licensed64DFoundry(original,notice).replace(htmlNotice,''),original);
 const t=await mkdtemp(join(tmpdir(),'bts-license-http-fixture-'));
 let s;
 try{
  await writeFile(join(t,'probe.js'),licensed64DArtwork(raw,notice));s=await actualStaticServer(t);
  const a=await get(s,'/probe.js'),b=await get(s,'/stale/probe.js');
  assert.equal(requireReceipt(a,200).toString('utf8'),jsNotice+raw);assert.equal(requireReceipt(b,404).toString('utf8'),'Not found\n');
  assert.throws(()=>requireReceipt(a,404));assert.throws(()=>requireReceipt({...a,headers:{'content-length':'0'}},200));
  assert.equal(s.requests.length,2);await s.close();assert.equal(s.closed,true);
 }finally{if(s&&!s.closed)await s.close();await rm(t,{recursive:true,force:true});}
 console.log('Pure source/fixture parser adversaries and actual disposable fixture HTTP/closure PASS; not a built site or SSR observation.');
}

if(process.argv[2]==='--self-test'){assert.equal(process.argv.length,3);await selfTest();}
else{
 assert.equal(process.argv.length,4,'usage: --verify <artifact directory>');
 assert.equal(process.argv[2],'--verify');
 const out=resolve(process.argv[3]);assert.ok(out!==root&&out!==dist&&!out.startsWith(dist+'/'));
 await verify(out);
}

