"""Local deterministic adverse proof-policy checks; never an actual browser run."""
import argparse,ast,copy,hashlib,json,pathlib,subprocess,tempfile
from native_network_qa import *
P=argparse.ArgumentParser();P.add_argument('--public',type=pathlib.Path,required=True);P.add_argument('--node',default='node');P.add_argument('--browser',type=pathlib.Path,required=True);args=P.parse_args()
positives=[];negatives=[]
def pos(n,f):
 f();positives.append(n)
def neg(n,f):
 try:f()
 except (AssertionError,KeyError,ValueError,TypeError):negatives.append(n);return
 raise AssertionError('adversary accepted '+n)
origin='http://127.0.0.1:34567'
def req(url):return {'url':url,'method':'GET','postData':None,'redirectedFrom':None,'redirectedTo':None,'headers':{},'headerList':[]}
def res(url,mime,n):return {'url':url,'status':200,'fromServiceWorker':False,'headers':{'content-type':mime,'content-length':str(n),'cache-control':'no-store'},'headerList':[{'name':k,'value':v}for k,v in [('content-type',mime),('content-length',str(n)),('cache-control','no-store')]]}
# Exact station-specific original and poison bytes and independent named source
# roster. Same-length unrelated mutation fails even with plausible metadata.
root=args.public
for k,(path,n,digest,modified)in SOURCES.items():
 b=(root/path.lstrip('/')).read_bytes();assert len(b)==n and SHA(b)==digest and SHA(xor(b,3))==modified;positives.append('exact source '+k)
 assert SHA(xor(b,2))!=modified;negatives.append('wrong same-length mutation '+k)
 u=origin+path;m=content_type(path);q=req(u);w=res(u,m,n);pos('typed '+k,lambda:typed_headers(q,w,n,m))
 for header in CONDITIONAL:
  a=copy.deepcopy(q);a['headerList']=[{'name':header,'value':'test'}];neg('conditional '+k+' '+header,lambda:typed_headers(a,w,n,m))
 bad=copy.deepcopy(w);bad['headers']['content-encoding']='gzip';bad['headerList'].append({'name':'content-encoding','value':'gzip'});neg('unexpected encoding '+k,lambda:typed_headers(q,bad,n,m))
 bad=copy.deepcopy(w);bad['status']=304;neg('unexpected status '+k,lambda:typed_headers(q,bad,n,m))
 bad=copy.deepcopy(w);bad['headerList'].append({'name':'Content-Type','value':m});neg('duplicate response type '+k,lambda:typed_headers(q,bad,n,m))
 typ='loadHistorical'if k=='history'else 'loadOriginal'if k=='geometry'else 'loadTeaching';mod='history.mjs'if k=='history'else 'rig.mjs'if k=='geometry'else 'identity.mjs'
 frames=[{'functionName':'fetchExact','url':origin+CURRENT+'identity.mjs','lineNumber':1,'columnNumber':1},{'functionName':typ,'url':origin+CURRENT+mod,'lineNumber':2,'columnNumber':2}]
 event={'initiator':{'type':'script','stack':{'callFrames':frames}}};pos('actual-shaped stack '+k,lambda:native_source_stack(event,origin,path))
 bad=copy.deepcopy(event);bad['initiator']['stack']['callFrames'][1]['url']=origin+CURRENT+'app.mjs';neg('wrong source stack '+k,lambda:native_source_stack(bad,origin,path))
assert SHA(xor((root/SOURCES['session'][0].lstrip('/')).read_bytes(),4))==SECOND_SOLVER_SHA
for url in [origin+'//equipment/10-07/solver.mjs',origin+'x/equipment/10-07/solver.mjs',origin+'/equipment/10-07/solver.mjs?bad=1',origin+'/other',origin+'/equipment/10-07/solver.mjs#hash']:neg('wrong route '+url,lambda:request_path(origin,url))
for raw in [{'Referer':'one','referer':'two'},{'Referer':'one','referer':'one'},{'Referer':3},{}]:neg('raw casefold header '+str(raw),lambda:unique_native_header(raw,'referer'))
assert unique_native_header({'Referer':'one'},'referer')=='one';positives.append('one raw unique header')
# Whole ordinary native CDP typed current-document path, not merely the
# raw helper. Old normalized Content-Type alias bypass fails both directions.
url=origin+CURRENT+'station.css';headers={'Content-Type':'text/css; charset=utf-8','Content-Length':'100','Cache-Control':'no-store'}
doc={'page':1,'frameId':'frame','loaderId':'loader','url':origin+ENTRY}
start={'requestId':'native-typed','frameId':'frame','loaderId':'loader','documentURL':doc['url'],'type':'Stylesheet','timestamp':1.0,'request':{'url':url,'method':'GET','headers':{'Referer':doc['url']}}}
response={'requestId':'native-typed','frameId':'frame','loaderId':'loader','type':'Stylesheet','timestamp':1.05,'hasExtraInfo':True,'response':{'url':url,'status':200,'headers':headers,'timing':{'requestTime':1.0,'receiveHeadersStart':5.0,'receiveHeadersEnd':10.0}}}
native={'id':'native-typed','page':1,'start':start,'response':response,'finished':{'requestId':'native-typed','timestamp':1.02},'startObservedNs':1,'responseObservedNs':2,'finishedObservedNs':3,'requestExtra':{'requestId':'native-typed','headers':{'Referer':doc['url']}},'responseExtra':{'requestId':'native-typed','statusCode':200,'headers':dict(headers)}}
def verify_native(row):
 _,_,_,request,response,_=native_typed_current(row,'native-typed',1,{('current',):doc},origin)
 typed_headers(request,response,100,'text/css; charset=utf-8')
pos('ordinary native typed exact unique raw headers',lambda:verify_native(native))
for phase in ['response','responseExtra']:
 for value in ['text/css; charset=utf-8','text/html',123]:
  bad=copy.deepcopy(native);h=bad[phase]['response']['headers']if phase=='response'else bad[phase]['headers'];h['content-type']=value
  neg('ordinary native raw alias '+phase+' '+str(value),lambda:verify_native(bad))
for phase in ['start','requestExtra']:
 for value in [doc['url'],'wrong',123]:
  bad=copy.deepcopy(native);h=bad[phase]['request']['headers']if phase=='start'else bad[phase]['headers'];h['referer']=value
  neg('ordinary native raw request alias '+phase+' '+str(value),lambda:verify_native(bad))
bad=copy.deepcopy(native);bad['response']['response']['headers']['Content-Length']=100;neg('ordinary native raw type nonstring',lambda:verify_native(bad))
bad=copy.deepcopy(native);bad['start']['request']['headers']['Range']='bytes=0-9';neg('ordinary native conditional range',lambda:verify_native(bad))
bad=copy.deepcopy(native);bad['requestExtra']['headers']['If-None-Match']='foo';neg('ordinary native conditional extra',lambda:verify_native(bad))
pw={'requestRawAtStart':{'Referer':doc['url']},'request':{'headersRaw':{'Referer':doc['url']},'headers':{'referer':doc['url']},'headerList':[{'name':'Referer','value':doc['url']}]},'response':{'headersRaw':dict(headers),'headers':lower_headers(headers),'headersAtResponseRaw':dict(headers),'headersAtResponse':lower_headers(headers),'headerList':[{'name':k,'value':v}for k,v in headers.items()]}}
pos('actual shaped PW raw phases and arrays',lambda:verify_pw_header_evidence(pw))
for path in [('requestRawAtStart',),('request','headersRaw'),('response','headersRaw'),('response','headersAtResponseRaw')]:
 bad=copy.deepcopy(pw);h=bad
 for k in path:h=h[k]
 field='referer'if path[0]=='requestRawAtStart'or path[0]=='request'else'content-type';h[field]='wrong'
 neg('PW raw phase alias '+str(path),lambda:verify_pw_header_evidence(bad))
bad=copy.deepcopy(pw);bad['response']['headerList'].append({'name':'content-type','value':'text/css; charset=utf-8'});neg('PW actual raw array duplicate same value',lambda:verify_pw_header_evidence(bad))
bad=copy.deepcopy(pw);bad['response']['headerList'][0]['value']=3;neg('PW actual raw array non-string',lambda:verify_pw_header_evidence(bad))
# Exact observed-semantics timing form from prior approved native ledger,
# local modeled timestamps. Strict native callback order and wire timing.
url=origin+SOURCES['history'][0]
timing={'id':'native-1','start':{'requestId':'native-1','type':'Fetch','timestamp':1.0,'request':{'url':url}},'response':{'requestId':'native-1','type':'Fetch','timestamp':1.05,'response':{'url':url,'timing':{'requestTime':1.0,'receiveHeadersStart':5.0,'receiveHeadersEnd':10.0}}},'finished':{'requestId':'native-1','timestamp':1.02},'startObservedNs':1,'responseObservedNs':2,'finishedObservedNs':3}
assert native_timing_proof(timing,origin,3)['responseEventAfterFinish'];positives.append('native event stamp after finish but exact header transport')
for field,val in [('receiveHeadersStart',-1),('receiveHeadersEnd',80),('requestTime',.9),('receiveHeadersStart',True),('receiveHeadersEnd',float('nan'))]:
 bad=copy.deepcopy(timing);bad['response']['response']['timing'][field]=val;neg('bad actual-shaped transport timing '+field+str(val),lambda:native_timing_proof(bad,origin,3))
bad=copy.deepcopy(timing);del bad['response']['response']['timing'];neg('HTTP no timing forbidden',lambda:native_timing_proof(bad,origin,3))
bad=copy.deepcopy(timing);bad['finishedObservedNs']=1;neg('native actual-shaped callback order forbidden',lambda:native_timing_proof(bad,origin,3))
# Strict exact CBOR-free/browser-driver-safe JS compile from actual authored
# Python AST literals. No page, browser, native event or source work executed.
text=args.browser.read_text();tree=ast.parse(text)
expressions=[];init=[]
for q in ast.walk(tree):
 if not isinstance(q,ast.Call):continue
 f=q.func.id if isinstance(q.func,ast.Name)else q.func.attr if isinstance(q.func,ast.Attribute)else ''
 idx=1 if f in ['safe_eval','safe_locator_eval','safe_locator_eval_all','safe_wait']else None
 if idx is not None and len(q.args)>idx and isinstance(q.args[idx],ast.Constant)and isinstance(q.args[idx].value,str):expressions.append([q.lineno,q.args[idx].value])
 if f=='add_init_script' and q.args:
  for z in ast.walk(q.args[0]):
   if isinstance(z,ast.Constant)and isinstance(z.value,str)and z.value.startswith('(()=>{'):init.append(z.value)
assert len(init)==1 and len(expressions)>80,(len(init),len(expressions))
source=init[0]
for k,v in {'DENY_ACCESSOR_START_TOKEN':'false','DENY_START_TOKEN':'false','GATE_LEASE_TOKEN':'false','NO_LOCKS_TOKEN':'false','SOURCE_GATE_TOKEN':'null','SOURCE_TEACHING_SIDE_TOKEN':'[]'}.items():source=source.replace(k,v)
guard=next(q.value.value for q in tree.body if isinstance(q,ast.Assign)and any(isinstance(x,ast.Name)and x.id=='QA_RESULT_GUARD'for x in q.targets))
assert 'const __qaExactSentinel' in guard and 'Promise.prototype.then.call' in text
payload={'init':source,'expressions':expressions,'guard':guard};check=r"""const fs=require('fs'),p=JSON.parse(fs.readFileSync(0,'utf8'));new Function(p.init);for(const [line,x]of p.expressions){try{new Function('return ('+x+')')}catch(e){throw Error('line '+line+': '+e.message)}};new Function(p.guard);console.log('Compiled exact '+p.expressions.length+' native driver expression literals and one init script, no browser.');"""
r=subprocess.run([args.node,'-e',check],input=json.dumps(payload),text=True,capture_output=True,check=False);assert r.returncode==0,r.stderr;print(r.stdout.strip());positives.append('all actual static JS expressions and init compile')
assert '.route(' not in text and 'p.route(' not in text and 'await response.clone' not in text
print(json.dumps({'scope':'Local modeled policy and exact source bytes, no actual browser/native evidence','positives':positives,'adversaries':negatives,'staticExpressions':len(expressions)},indent=2))
# Deterministic local synthetic ideal texture only, never a browser screenshot.
# Original decoded exact image and source-relative fixed front projection scale;
# ideal render model plus strict spatially unrelated/blank variants.
from texture_proof import compare_texture,predictor
from PIL import Image
import gzip,struct,io
raw=gzip.decompress((root/SOURCES['history'][0].lstrip('/')).read_bytes());jlen=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+jlen]);v=j['bufferViews'][j['images'][0]['bufferView']];hpng=raw[28+jlen+v['byteOffset']:28+jlen+v['byteOffset']+v['byteLength']]
assert SHA(hpng)=='4b931fafd2287d1990c9f98bf463470b2e349e1ad6d0ad8bceeeba68cc647995';source=Image.open(io.BytesIO(hpng)).convert('RGBA')
# Fixed 0.90m camera with actual authored 0.182×0.0204m plane,
# typical 1559px common focus width; tested several integer raster boundaries.
all_texture=[]
for w,h in [(315,35),(314,36),(316,35)]:
 box={'left':10.25,'top':10.5,'right':10.25+w,'bottom':10.5+h};_,pred=predictor(source,box);ideal=Image.new('RGB',(w+30,h+30));rows=[]
 for x in range(12,10+w-1):
  for y in range(12,10+h-1):
   uv=[(x+.5-box['left'])/w,(y+.5-box['top'])/h];rows.append({'x':x,'y':y,'uv':uv});ideal.putpixel((x,y),tuple(round(z)for z in pred(*uv)))
 proof=compare_texture(source,ideal,ideal,rows,box);assert proof['pass'] and all(not x['pass'] for x in proof['adverse'].values());all_texture.append({'raster':[w,h],'syntheticIdeal':proof['actualOn'],'adversaries':proof['adverse']})
# Old spatial comparator intentionally judges provided UV. Demonstrate the
# exact coupled mirrored image + forged u->1-u that old gating cannot detect.
# New independent original-GLB geometry replay rejects those forged UVs.
box={'left':10.25,'top':10.5,'right':325.25,'bottom':45.5};_,pred=predictor(source,box)
mirrored=Image.new('RGB',(345,65));forged=[]
for x in range(12,324):
 for y in range(12,44):
  uv=[1-(x+.5-box['left'])/315,(y+.5-box['top'])/35]
  forged.append({'x':x,'y':y,'uv':uv});mirrored.putpixel((x,y),tuple(round(z)for z in pred(*uv)))
old=compare_texture(source,mirrored,mirrored,forged,box);assert old['pass']
print(json.dumps({'modeledOnly':True,'oldCoupledMirrorAndForgedUVAccepted':old['pass'],'forgedSamples':len(forged),'newOriginalGeometryAdversary':'same horizontal UV reflection rejected in both pinned Node independent geometry proof'},indent=2))
print(json.dumps({'scope':'Local modeled filtering/shape only, no actual native texture claim','textureAdversarialControls':all_texture},indent=2))
# Execute the exact actual generated browser-driver wrapper without a browser,
# with native same-realm Promise and native microtask semantics. Exact retained
# malformed sentinel numeric units, no fake absence and no sync timing gap.
ns={'QA_RESULT_GUARD':guard}
wrapped=next(x for x in tree.body if isinstance(x,ast.FunctionDef)and x.name=='wrapped_result');exec(compile(ast.Module(body=[wrapped],type_ignores=[]),str(args.browser),'exec'),ns);wrap=ns['wrapped_result']
cases={'sync':wrap('()=>{const o={raw:String.fromCharCode(120,0,55296,13,10)};queueMicrotask(()=>o.raw="changed-after-native-stack");return o}'),'async':wrap('()=>Promise.resolve({raw:String.fromCharCode(120,0,55296,13,10)})'),'valid':wrap('o=>o'),'bad':wrap('()=>({nested:[String.fromCharCode(55297)]})'),'wait':wrap('()=>Promise.resolve(true)',True),'badwait':wrap('()=>({raw:"not boolean"})',True),'noValue':wrap('()=>null')}
js=r"""const fs=require('fs'),assert=require('node:assert/strict'),p=JSON.parse(fs.readFileSync(0,'utf8'));const f=k=>new Function('return ('+p[k]+')')();const expected={raw:null,rawTransportOmittedForExactNumericWitness:true,forensicUnits:[120,0,55296,13,10]};(async()=>{const sync=f('sync')();assert.equal(sync instanceof Promise,false);assert.deepEqual(sync.raw,expected);await Promise.resolve();assert.deepEqual(sync.raw,expected);assert.deepEqual((await f('async')()).raw,expected);const valid={a:'canonical string',n:null,arr:[1,true,'ok']};assert.equal(f('valid')(valid),valid);assert.throws(()=>f('bad')(),/Unexpected malformed UTF-16/);assert.equal(await f('wait')(),true);assert.throws(()=>f('badwait')(),/Boolean/);assert.equal(f('noValue')(),null);console.log('Actual generated wrapper local sync/async/numeric/valid/negative timing tests passed');})().catch(e=>{console.error(e);process.exit(1)});"""
r=subprocess.run([args.node,'-e',js],input=json.dumps(cases),text=True,capture_output=True);assert r.returncode==0,r.stderr;print(r.stdout.strip())
rawfunc=next(x for x in tree.body if isinstance(x,ast.FunctionDef)and x.name=='session_raw')
for v in [None,'canonical exact',{'raw':None,'rawTransportOmittedForExactNumericWitness':True,'forensicUnits':[120,0,55296,13,10]}]:
 env={'KEY':'fixed-key','safe_eval':lambda *_:v};exec(compile(ast.Module(body=[rawfunc],type_ignores=[]),str(args.browser),'exec'),env)
 if isinstance(v,dict):
  try:env['session_raw'](None)
  except ValueError:pass
  else:raise AssertionError('numeric sentinel mapped to absent')
 else:assert env['session_raw'](None)==v
print('Ordinary raw exact valid/null preserved and known malformed numeric marker never becomes absence.')

# Exact retained first official actual RED checkpoint, NOT a new browser
# observation. The genuine historic ray was captured before the old Python
# AttributeError and before any native click, so replay the unchanged full
# predicate with the sole Python string-indexing correction. Recompute the
# vertex roster from the same immutable original historical GLB.
first=pathlib.Path(__file__).with_name('historical-ray-first-actual.json').read_bytes()
assert SHA(first)=='fb0cc35b07832ef8bd38ba766575930ff97d2ea4184695fed08f215ba2ff91b5'
actual=json.loads(first)
assert (actual['run'],actual['job'],actual['head'],actual['artifact'],actual['artifactSHA256'],actual['actualResultSHA256'],actual['actualOldHarnessSHA256'])==(52818124884,163496698327,'b4128fa80ed9a4c7954e17942c5693e116f93834',18268988537,'bf41b3efd76b9a5a527b310575e24e32b006ffbf083c330bfcc46d1378ec6fa9','26c723cd857fb699a237186b1d8726361dbd18743bf93203b0ed60dabf0a7e93','4f38f25f46ca73d0c25b2af569c5ca0dc421e1d4a766b258006a596fa542a560')
row=actual['row'];assert SHA(json.dumps(row,ensure_ascii=True,separators=(',',':')).encode())==actual['rowCanonicalSHA256']=='abcd5f87bf85895e9e4c89b5aac2c56db17a6a25dcbb6df03cbd81d25860da91'
assert row['name']=='historical-light-texture-passive' and row['kind']=='hist:Historical original node 53' and 'after'not in row and 'events'not in row
hraw=gzip.decompress((root/SOURCES['history'][0].lstrip('/')).read_bytes());hn=struct.unpack_from('<I',hraw,12)[0];hj=json.loads(hraw[20:20+hn])
hcounts={node.get('name','Historical original node '+str(i)):sum(hj['accessors'][p['attributes']['POSITION']]['count']for p in hj['meshes'][node['mesh']]['primitives'])for i,node in enumerate(hj['nodes'])}
assert hcounts['Historical original node 53']==4
probe,kind,before=row['probe'],row['kind'],row['before'];q=probe['chosen']
assert probe['groupVertices']==4 and probe['scanned']==len(probe['rows'])==36 and probe['matched']==len(probe['matches'])==36 and probe['robust']==1 and [q['x'],q['y']]==[371,616] and len(q['neighbors'])==9 and all(n['owned']is True and n['uuid']==q['uuid']for n in q['neighbors'])
ray_func=next(x for x in tree.body if isinstance(x,ast.FunctionDef)and x.name=='ray_valid');env={'H_VERTEX_COUNTS':hcounts,'VERTEX_COUNTS':{}}
exec(compile(ast.Module(body=[ray_func],type_ignores=[]),str(args.browser),'exec'),env)
assert env['ray_valid'](probe,kind,before)is True
reconstructed_old=copy.deepcopy(ray_func)
class OldSyntax(ast.NodeTransformer):
 count=0
 def visit_Subscript(self,node):
  if isinstance(node.value,ast.Name)and node.value.id=='kind' and isinstance(node.slice,ast.Slice)and isinstance(node.slice.lower,ast.Constant)and node.slice.lower.value==5 and node.slice.upper is None and node.slice.step is None:
   self.count+=1;return ast.copy_location(ast.Call(func=ast.Attribute(value=ast.Name(id='kind',ctx=ast.Load()),attr='slice',ctx=ast.Load()),args=[ast.Constant(5)],keywords=[]),node)
  return self.generic_visit(node)
t=OldSyntax();old=t.visit(reconstructed_old);assert t.count==1
old_env={'H_VERTEX_COUNTS':hcounts,'VERTEX_COUNTS':{}}
exec(compile(ast.fix_missing_locations(ast.Module(body=[old],type_ignores=[])),'prior exact syntax diagnostic only','exec'),old_env)
try:old_env['ray_valid'](probe,kind,before)
except AttributeError as ex:assert str(ex)=="'str' object has no attribute 'slice'"
else:raise AssertionError('Prior actual failure not reproduced')
regressions=[]
for name,mutate in [
 ('wrong original vertex count',lambda x:x.update(groupVertices=3)),
 ('wrong source root UUID',lambda x:x.update(sourceUUID='wrong')),
 ('neighbor not actual canvas owned',lambda x:x['chosen']['neighbors'][0].update(owned=False)),
 ('neighbor different original mesh',lambda x:x['chosen']['neighbors'][0].update(uuid='wrong')),
 ('chosen wrong original mesh',lambda x:x['chosen'].update(uuid='wrong')),
 ('chosen wrong named historical source',lambda x:x['chosen'].update(sourceName='wrong')),
 ('wrong historical flag',lambda x:x['chosen'].update(historical=False)),
 ('missing nine neighbor proof',lambda x:x['chosen']['neighbors'].pop())]:
 bad=copy.deepcopy(probe);mutate(bad);assert env['ray_valid'](bad,kind,before)is False,name;regressions.append(name)
print(json.dumps({'scope':'Exact prior actual RED checkpoint replay locally only; no native click/browser rerun','oldAttributeErrorReproduced':True,'solePythonIndexCorrectionFullPredicate':True,'actualRowSHA256':actual['rowCanonicalSHA256'],'originalVertexCount':4,'actualRows':36,'actualMatches':36,'actualRobust':1,'nativeClickPreviouslyReached':False,'adversariesRejected':regressions},indent=2))

# Exact retained second official RED checkpoint: real historical native rows
# and held original body; the old locator failed before independent driver
# body, preaction or any requested peer mutation. All adapter calls below
# are modeled request-start registration only, never new actual events.
import time
second=pathlib.Path(__file__).with_name('history-collector-second-actual.json').read_bytes()
assert SHA(second)=='16a5f5d5ad83281c36af1bfb9a4fd386f00f99b697f8927f96267477a02f846b'
fixture=json.loads(second)
assert fixture['source']=={'run':52821352126,'job':163507627346,'head':'006a06654a0491f2a6b98fb553bd971d173ad888','artifact':18272208135,'artifactSHA256':'1b0db33bbf9566bbf7cd0773969a38a692c45bd02e934822f87d87f612297f15','resultSHA256':'4132786c699551d1e9d747db5f747479a8af96acbb68284f91ec43c1c0e76700','ledgerSHA256':'021cf5b601e0837f32e2a4fabef5132dba8f8e3bad9a1f4f8fcea59bab8ee679'}
assert fixture['actualChecksCount']==583 and fixture['actualFailure']['error']=='[]' and fixture['actualPreactionPages']==[65,67,69,71]
actual_origin=fixture['origin'];native=fixture['actualPWProjection'];history=fixture['actualHistoryNativeRows']
assert [p['id'] for p in native]==list(range(1,1985)) and len(history)==53
browser_tree=ast.parse(args.browser.read_text());browser_source=next(x for x in browser_tree.body if isinstance(x,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='SOURCES' for t in x.targets));specs=ast.literal_eval(browser_source.value);history_path=specs['history'][0];history_url=actual_origin+history_path
old_chronology=fixture['actualOldChronology'];assert len(old_chronology)==119 and [x['requestId']for x in old_chronology]==list(range(1,120)) and all(x['requestURL'] in [actual_origin+specs[k][0]for k in ('session','geometry')] for x in old_chronology)
for record in history:
 p,c,d,commit=(record[k] for k in ('pw','cdp','document','cdpCommit'));st=c['start'];res=c['response'];finish=c['finished']
 assert p['url']==history_url and p['type']=='fetch' and p['response']['url']==p['finished']['url']==history_url and p['response']['status']==200 and p['failed'] is None
 assert p['startNs']<=p['response']['atNs']<=p['finished']['atNs']
 assert p['document']==[d['page'],d['frameId'],d['ordinal']]
 for phase,rec in [('request',p['ownershipAtStart']),('response',p['response']['ownership']),('requestfinished',p['finished']['ownership'])]:
  assert rec['phase']==phase and rec['page']==p['page'] and rec['frame']==p['frameAtStart'] and rec['committedDocument']==p['document']==rec['currentDocument']
  assert all(rec[k] is True for k in ['sameActualRequest','sameActualFrame','sameActualParent','sameDocumentFrame','sameDocumentParent','sameActualPage','attached'])
 assert st['request']['url']==res['response']['url']==history_url and st['request']['method']=='GET' and st['type']==res['type']=='Fetch' and res['response']['status']==200 and finish['encodedBodyLength']==specs['history'][1]
 assert c['id']==st['requestId']==res['requestId']==finish['requestId'] and c['page']==p['page']==commit['page'] and st['frameId']==res['frameId']==commit['event']['frame']['id'] and st['loaderId']==res['loaderId']==commit['event']['frame']['loaderId']
 assert [f['functionName']for f in st['initiator']['stack']['callFrames']][-3:]==['fetchExact','loadHistorical','start']
 assert native[p['id']-1]['frameAtStart']==p['frameAtStart'] and native[p['id']-1]['url']==p['url']
last=history[-1];assert last['pw']['id']==1984 and last['pw']['page']==73 and last['pw']['document']==[73,73,1] and last['cdp']['id']=='7486.39' and last['cdp']['start']['frameId']=='6409C6FAB66FB6792EF0055089AF359A' and last['cdp']['start']['loaderId']=='9A9FA85C97280B1107376B4AFA9DF5AE'
assert old_chronology[-1]['requestId']==119 and old_chronology[-1]['pageId']==73
life=fixture['actualLastGatedLifecycle'];q=life['receipt'];assert life['pageId']==73 and q['documentId']=='bdeb115b-96d0-4b82-8023-253dd323dc85' and q['kind']=='exact-source-response-gated' and q['sourceAuthority']=='No writer' and q['writes']==0 and q['attempts']==0
gate_functions=[x for x in browser_tree.body if isinstance(x,ast.FunctionDef) and x.name in ('source_gate_spec','source_gate_body_valid')]
gate_env={'SOURCES':specs,'origin':actual_origin,'CURRENT':CURRENT,'exact_mime':content_type};exec(compile(ast.Module(body=gate_functions,type_ignores=[]),str(args.browser),'exec'),gate_env)
assert gate_env['source_gate_body_valid'](q['gate'],history_path) is True and len(q['gate']['appDigests'])==0 and q['gate']['released'] is False
# Re-execute exact locator in a passive modeled adapter for all retained starts.
locator=next(x for x in browser_tree.body if isinstance(x,ast.FunctionDef) and x.name=='source_request_row');source=ast.get_source_segment(args.browser.read_text(),locator);addition=",origin+SOURCES['history'][0]";assert source.count(addition)==1
old=ast.parse(source.replace(addition,'')).body[0]
def modeled(fn):
 env={'SOURCES':specs,'origin':actual_origin,'time':time,'result':{},'source_request_ids':{},'source_page_ids':{},'source_frame_ids':{},'source_request_records':{}}
 exec(compile(ast.Module(body=[fn],type_ignores=[]),str(args.browser),'exec'),env)
 return env
class ModelPage:
 def __init__(self,i,url): self.id=i;self.url=url
class ModelFrame:
 def __init__(self,i,url): self.id=i;self.url=url
class ModelRequest:
 def __init__(self,rec,frame):
  self.id=rec['id'];self.url=rec['url'];self.resource_type=rec['type'];self.method=rec.get('method');self.frame=frame
pages={};frames={};requests={}
for p in native:
 fid=p['frameAtStart']['frameId'];url=p['frameAtStart']['frameURL'];page=pages.setdefault(p['page'],ModelPage(p['page'],url));frame=frames.setdefault((p['page'],fid),ModelFrame(fid,url));requests[p['id']]=(page,ModelRequest(p,frame))
def register(env):
 out=[]
 for rid,(page,request) in requests.items():
  row=env['source_request_row'](page,request,True)
  if row is not None:
   assert env['source_request_row'](page,request) is row and row['requestURL']==request.url and row['requestMethod']=='GET'
   out.append(rid)
 return out
prior,current=modeled(old),modeled(locator);old_ids,new_ids=register(prior),register(current)
hist_ids=[x['pw']['id'] for x in history]
assert len(old_ids)==119 and len(new_ids)==172 and sorted(set(new_ids)-set(old_ids))==hist_ids and len(set(new_ids))==172 and 1984 not in old_ids and 1984 in new_ids
# Only the unmodified initial match/assert of the original preaction function
# is reexecuted. No driver body/preflight/actual peer continuation is invented.
pre=next(x for x in browser_tree.body if isinstance(x,ast.FunctionDef)and x.name=='original_body_gate_receipt')
assert isinstance(pre.body[0],ast.Assign) and isinstance(pre.body[1],ast.Assert)
fn=copy.deepcopy(pre);fn.body=fn.body[:2]+[ast.Return(ast.Name(id='matches',ctx=ast.Load()))]
for e in (prior,current):exec(compile(ast.fix_missing_locations(ast.Module(body=[fn],type_ignores=[])),str(args.browser),'exec'),e)
page,request=requests[1984];frame=request.frame
try:prior['original_body_gate_receipt'](page,None,frame,history_path)
except AssertionError as exc:assert exc.args==([],)
else:raise AssertionError('prior locator omission not reproduced')
actual_matches=current['original_body_gate_receipt'](page,None,frame,history_path);assert len(actual_matches)==1 and actual_matches[0][0]is request
negative=[]
for badurl,badtype in [(history_url+'?x=1','fetch'),(history_url+'#x','fetch'),(history_url+'x','fetch'),(actual_origin+'/simulations/crystal-palace/working-models/10-08.glb.gz','fetch'),(history_url,'script'),(history_url,'xhr')]:
 bad=ModelRequest({'id':-1,'url':badurl,'type':badtype,'method':'GET'},frame);assert current['source_request_row'](page,bad,True)is None;negative.append([badurl,badtype])
for badpage,badframe in [(page,ModelFrame(frame.id,frame.url)),(pages[71],frame)]:
 try:current['original_body_gate_receipt'](badpage,None,badframe,history_path)
 except AssertionError:negative.append('wrong native owner object')
 else:raise AssertionError('foreign same URL owner admitted')
try:current['source_request_row'](page,ModelRequest({'id':-1,'url':history_url,'type':'fetch','method':'GET'},frame))
except AssertionError:negative.append('unregistered request')
else:raise AssertionError('unregistered native request admitted')
assert len(negative)==9
print(json.dumps({'scope':'Exact official second RED retained native starts/held body with modeled local locator only, no new browser or peer action','actualNativeHistoryCount':len(history),'oldMatched':len(old_ids),'newMatched':len(new_ids),'oldActualFailedPW1984LocatorEmpty':True,'modeledCorrectedOwnFrameLookup':True,'actualHeldNativeOriginalBodyPredicate':True,'negativePathQueryTypeForeignFramePageRequestRejected':len(negative),'actualIndependentDriverBodyCapturePreviouslyReached':False,'actualPeerOrDriftPreviouslyReached':False},indent=2))
