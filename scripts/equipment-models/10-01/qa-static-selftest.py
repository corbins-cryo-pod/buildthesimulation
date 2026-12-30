"""Local deterministic QA harness contract tests; not actual Chromium evidence."""
import ast,hashlib,json,sys,urllib.request,threading,tempfile,copy,base64,subprocess,math,time,concurrent.futures,struct,gzip
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from urllib.parse import urlsplit
from urllib.request import Request,build_opener,ProxyHandler,HTTPRedirectHandler
q=Path(sys.argv[1]);public=Path(sys.argv[2]);scratch=tempfile.TemporaryDirectory();ns_count=0
def namespace(file,names,classes=()):
 global ns_count
 ns_count+=1;out=Path(scratch.name)/str(ns_count);out.mkdir();root=ast.parse(file.read_text());found=[]
 for n in root.body:
  if isinstance(n,(ast.Assign,ast.AnnAssign)):
   ts=n.targets if isinstance(n,ast.Assign) else [n.target]
   if any(isinstance(t,ast.Name) and t.id in names for t in ts):found.append(n)
  elif isinstance(n,(ast.FunctionDef,ast.ClassDef)) and n.name in names:found.append(n)
 env=dict(__builtins__=__builtins__,entry="/equipment-prototypes/10-01/current/index.html",base="http://127.0.0.1:13999",SimpleHTTPRequestHandler=SimpleHTTPRequestHandler,HTTPRedirectHandler=HTTPRedirectHandler,hashlib=hashlib,Path=Path,base64=base64,urlsplit=urlsplit,math=math,time=time,json=json,struct=struct,gzip=gzip,lock=threading.Lock(),out=out,prov=lambda x:None,dist=public,fixture_arm=None,fixture_receipts=[],fixture_epochs=[],http_rows=[],http_starts=[])
 exec(compile(ast.Module(body=found,type_ignores=[]),str(file),"exec"),env);return env
names={"chart_clip","FAVICON","FAVICON_MIME","FAVICON_BYTES","FAVICON_SHA","cdp_auto_icon","match_icon_server","exact_icon_body","cdp_icon_roster","ORBIT","ORBIT_RAW","ORBIT_STRIPPED","CONDITIONAL","UTF8_TEXT_ROUTES","BINARY_MIMES","MIMES","DEPARTURE_ROUTES","SOLVER_PATH","SOLVER_SHA","SOLVER_BYTES","sha","Quiet","typed_native","cdp_header","CDP_HEADERS","cdp_pair","cdp_module","cdp_module_roster","verified_initiator_frame","native_source_headers","exact_poison","native_transport_timing","native_extras","native_phase_proof","expected_native_bytes","server_body_match","server_body_candidates","typed_request_fields","icon_server_candidates","completed_server","reserve_http","finish_http","arm_fixture","disarm_fixture","_log_locked","save","server_stream_roster","document_roster","doc_key","expected_preactions","preaction_roster"}
a=namespace(q/"browser-qa.py",names);b=namespace(q/"evidence-check.py",{"exact_chart_clip","exact_icon_gesture","ENTRY","SOLVER","SOLVER_SHA","ORBIT","ORBIT_RAW","ORBIT_STRIPPED","CONDITIONAL","MIMES"})
assert len(a["DEPARTURE_ROUTES"])==27 and len(a["MIMES"])==len(b["MIMES"])==28
assert {p:(t,a["DEPARTURE_ROUTES"].get(p,"document")) for p,t in a["MIMES"].items()}==b["MIMES"]
rows=[];negative=0
server=ThreadingHTTPServer(("127.0.0.1",0),partial(a["Quiet"],directory=str(public)));threading.Thread(target=server.serve_forever,daemon=True).start()
actual_base=f"http://127.0.0.1:{server.server_port}";a["base"]=actual_base
def reflect(path,data,h,kind):
 url=actual_base+path;return dict(path=path,url=url,responseURL=url,resourceType=kind,method="GET",postData=None,status=200,fromServiceWorker=False,conditional=dict.fromkeys(a["CONDITIONAL"]),redirectedFrom=[],redirectedTo=[],location=None,contentEncoding=None,requestHeaders={},responseHeaders=h,contentType=h.get("content-type"),contentLength=h.get("content-length"),cacheControl=h.get("cache-control"),representation="exact")
try:
 for path,t in a["MIMES"].items():
  # The raw entry and vendor files are used only to prove exact local HTTP MIME/body
  # contract; full standard publication transformation separately checked in CI.
  with build_opener(ProxyHandler({})).open(Request(actual_base+path),timeout=10) as resp:
   body=resp.read();h={k.lower():v for k,v in resp.headers.items()};assert resp.status==200 and h["content-type"]==t and h["cache-control"]=="no-store, max-age=0" and h["content-length"]==str(len(body)) and h.get("content-encoding") is None
   expected=b"<!doctype html><title>QA independent origin peer</title>" if path=="/qa-peer.html" else (public/urlsplit(path).path.lstrip("/")).read_bytes();assert body==expected
   r=reflect(path,body,h,a["DEPARTURE_ROUTES"].get(path,"document"));assert a["typed_native"](r,body,body)
   for key,value in (("method","POST"),("status",206),("fromServiceWorker",True),("contentEncoding","gzip"),("location","/redirect"),("responseURL",actual_base+"/foreign"),("redirectedFrom",["/redirect"]),("redirectedTo",["/redirect"]),("resourceType","other"),("contentType","text/plain"),("contentLength","0")):
    z=copy.deepcopy(r);z[key]=value;assert not a["typed_native"](z,body,body);negative+=1
   for key in a["CONDITIONAL"]:
    z=copy.deepcopy(r);z["conditional"][key]="present";z["requestHeaders"][key]="present";assert not a["typed_native"](z,body,body);negative+=1
   if body:
    assert not a["typed_native"](r,body,body+b"x") and not a["typed_native"](r,body,bytes([body[0]^1])+body[1:]);negative+=2
   rows.append(dict(path=path,type=t,bytes=len(body),sha256=hashlib.sha256(body).hexdigest()))
 # The icon is a distinct exact actual local HTTP route, not part of the
 # unchanged named-browser-PW source contract.
 icon_source=(public/"favicon.ico").read_bytes()
 with build_opener(ProxyHandler({})).open(Request(actual_base+a["FAVICON"]),timeout=10) as resp:
  ib=resp.read();ih={k.lower():v for k,v in resp.headers.items()};assert resp.status==200 and ih["content-type"]==a["FAVICON_MIME"] and ih["content-length"]==str(a["FAVICON_BYTES"]) and ih["cache-control"]=="no-store, max-age=0" and a["exact_icon_body"](ib,icon_source)
  icon_http=dict(path=a["FAVICON"],type=ih["content-type"],bytes=len(ib),sha256=hashlib.sha256(ib).hexdigest())
 # Actual local source fixture uses only one exact native URL and ordinal;
 # no route interception, no product-body substitution in browser.
 plain=(public/a["SOLVER_PATH"].lstrip("/")).read_bytes();target=actual_base+a["SOLVER_PATH"]
 for ordinal in (1,2):
  a["arm_fixture"]("poison-first" if ordinal==1 else "poison-second",ordinal)
  with build_opener(ProxyHandler({})).open(Request(target,headers={"Referer":actual_base+a["entry"]}),timeout=10) as resp:
   data=resp.read();assert resp.status==200 and resp.headers.get("Content-Length")==str(len(plain)) and resp.headers.get("Cache-Control")=="no-store, max-age=0" and data==(bytes([plain[0]^1])+plain[1:] if ordinal==1 else plain)
  deadline=time.monotonic()+10
  while not a["fixture_arm"]["completed"] and time.monotonic()<deadline:time.sleep(.01)
  assert a["fixture_arm"]["observed"]==1 and a["fixture_arm"]["issued"]==int(ordinal==1);a["disarm_fixture"]()
 assert a["server_stream_roster"](a["http_starts"],a["http_rows"],a["fixture_receipts"],a["fixture_epochs"])
finally:server.shutdown()
solver=(public/a["SOLVER_PATH"].lstrip("/")).read_bytes();u="blob:"+actual_base+"/qa-local-static";headers={"content-type":"text/javascript","content-length":str(len(solver))};r=reflect(u,solver,headers,"script");r["url"]=r["responseURL"]=u;r["cacheControl"]=None;assert a["typed_native"](r,solver,solver)
for k,v in (("resourceType","fetch"),("contentType","application/json"),("contentLength","1"),("representation","pinned-native-BOM-stripped"),("fromServiceWorker",True)):
 z=copy.deepcopy(r);z[k]=v;assert not a["typed_native"](z,solver,solver);negative+=1
assert not a["typed_native"](r,solver,solver[:-1]) and not a["typed_native"](r,solver,bytes([solver[0]^1])+solver[1:]);negative+=2
# Prospective actual-shaped CDP records only; independently mutate exact
# tuple and current-document anchor. Not browser output or native CDP claim.
document=actual_base+"/equipment-prototypes/10-01/current/index.html";source_url=actual_base+a["SOLVER_PATH"];frame="cdp-frame";loader="cdp-loader"
source_headers={"Content-Type":"text/javascript; charset=utf-8","Content-Length":str(len(solver)),"Cache-Control":"no-store, max-age=0"}
pw=[dict(path=a["SOLVER_PATH"],url=source_url,resourceType="fetch",method="GET",status=200,responseHeaders={k.lower():v for k,v in source_headers.items()},requestHeaders={},requestId=99)]
def event(kind,record,seq):return dict(page="static",event=kind,sequence=seq,observedNs=seq*1000,record=record)
events=[event("Network.requestWillBeSent",dict(requestId="r1",frameId=frame,loaderId=loader,documentURL=document,type="Fetch",request=dict(url=source_url,method="GET",headers={}),initiator={"type":"script","stack":{"callFrames":[{"url":actual_base+"/equipment-prototypes/10-01/current/session.mjs"}]}}),1),event("Network.responseReceived",dict(requestId="r1",loaderId=loader,type="Fetch",response=dict(url=source_url,status=200,headers=source_headers)),2),event("Network.loadingFinished",dict(requestId="r1"),3)]
def timed_http(q):
 a0,r0,f0=[x["record"] for x in q];a0.update(timestamp=1,wallTime=1000.0);r0.update(timestamp=1.04,frameId=frame,hasExtraInfo=True);r0["response"].update(responseTime=1000040.0,timing=dict(requestTime=1.001,receiveHeadersStart=10,receiveHeadersEnd=11));f0["timestamp"]=1.03
 return q
events=timed_http(events)
events.extend([event("Network.requestWillBeSentExtraInfo",dict(requestId="r1",headers={}),4),event("Network.responseReceivedExtraInfo",dict(requestId="r1",headers=source_headers,statusCode=200),5)])
assert a["cdp_pair"](events,frame,loader,document,pw)[0]["pwRequestId"]==99
# Callback response event later than native finish accepted with genuine
# ResourceTiming; missing/bad native signal remains strict.
assert a["native_transport_timing"](events[:3],actual_base)["responseEventAfterFinish"] is True

def refuse(call):
 global negative
 try:call()
 except (AssertionError,KeyError,TypeError,ValueError):negative+=1;return
 raise AssertionError("Adverse actual-shaped QA validator input accepted")
for which,k,value in [(0,"frameId","other"),(0,"loaderId","other"),(0,"documentURL",document+"?wrong"),(0,"type","Script"),(0,"redirectResponse",{}),(1,"loaderId","other"),(1,"type","Script")]:
 z=copy.deepcopy(events);z[which]["record"][k]=value;refuse(lambda:a["cdp_pair"](z,frame,loader,document,pw))
for k,value in (("url",source_url+"?wrong"),("method","POST"),("headers",{"If-None-Match":"bad"})):
 z=copy.deepcopy(events);z[0]["record"]["request"][k]=value;refuse(lambda:a["cdp_pair"](z,frame,loader,document,pw))
for k,value in (("status",206),("url",source_url+"?wrong"),("fromDiskCache",True),("fromServiceWorker",True),("headers",{"Content-Type":"wrong"})):
 z=copy.deepcopy(events);z[1]["record"]["response"][k]=value;refuse(lambda:a["cdp_pair"](z,frame,loader,document,pw))
for z in (events[:-1],events[:2]+events[3:],events+[events[0]],events+[event("Network.loadingFailed",{"requestId":"r1"},4)]):refuse(lambda:a["cdp_pair"](z,frame,loader,document,pw))
refuse(lambda:a["cdp_pair"](events,frame,loader,document,pw+pw))
# Exact prior actual browser-only icon class, this is a controlled prospective
# native-shaped fixture, not a second observed Chromium or native transfer.
iu=actual_base+a["FAVICON"];ih={"Content-Type":a["FAVICON_MIME"],"Content-Length":str(a["FAVICON_BYTES"]),"Cache-Control":"no-store, max-age=0"}
ir=event("Network.requestWillBeSent",dict(requestId="icon1",frameId=frame,loaderId=loader,documentURL=document,type="Other",initiator={"type":"other"},hasUserGesture=False,wallTime=1000.0,request=dict(url=iu,method="GET",headers={"Referer":document})),4)
ix=event("Network.requestWillBeSentExtraInfo",dict(requestId="icon1",headers={"Referer":document,"Sec-Fetch-Dest":"image","Sec-Fetch-Mode":"no-cors","Sec-Fetch-Site":"same-origin"}),5)
iy=event("Network.responseReceivedExtraInfo",dict(requestId="icon1",headers=ih,statusCode=200),6)
io=event("Network.responseReceived",dict(requestId="icon1",frameId=frame,loaderId=loader,type="Other",response=dict(url=iu,status=200,responseTime=1000005.0,headers=ih)),7)
iok=event("Network.loadingFinished",dict(requestId="icon1",encodedBodyLength=2630),8);ir["record"]["timestamp"]=1;io["record"]["timestamp"]=1.02;io["record"]["hasExtraInfo"]=True;io["record"]["response"]["timing"]={"requestTime":1.001,"receiveHeadersStart":1,"receiveHeadersEnd":2};iok["record"]["timestamp"]=1.03
icon_events=[ir,ix,iy,io,iok]
def icon_test(z):return a["cdp_auto_icon"](z,frame,loader,document,pw)
valid=icon_test(icon_events);assert valid["cdpRequestId"]=="icon1" and valid["hasUserGesture"] is False and b["exact_icon_gesture"](ir["record"],valid) and a["cdp_pair"](events+icon_events,frame,loader,document,pw)[0]["pwRequestId"]==99 and icon_test([]) is None
for i,k,v in [(0,"type","Script"),(0,"initiator",{"type":"script"}),(0,"documentURL",document+"?old"),(0,"hasUserGesture",1),(0,"hasUserGesture",0),(0,"hasUserGesture",None),(0,"hasUserGesture","true"),(0,"hasUserGesture",[]),(0,"redirectResponse",{}),(2,"statusCode",404),(3,"type","Script"),(3,"frameId","wrong"),(3,"loaderId","wrong"),(4,"encodedBodyLength",2631)]:
 z=copy.deepcopy(icon_events);z[i]["record"][k]=v;refuse(lambda:icon_test(z))
# Same otherwise exact modeled class with each genuinely observed native
# flag value; reject absence/nonboolean, and independent receipt mismatch.
for flag in (False,True):
 z=copy.deepcopy(icon_events);z[0]["record"]["hasUserGesture"]=flag
 proof=icon_test(z);assert proof["hasUserGesture"] is flag and b["exact_icon_gesture"](z[0]["record"],proof)
 assert a["cdp_pair"](events+z,frame,loader,document,pw)[0]["pwRequestId"]==99
 for invalid in ({},{"hasUserGesture":not flag},{"hasUserGesture":1},{"hasUserGesture":0},{"hasUserGesture":None},{"hasUserGesture":"true"},{"hasUserGesture":[]}):
  assert not b["exact_icon_gesture"](z[0]["record"],invalid);negative+=1
  if type(invalid.get("hasUserGesture")) is not bool:assert not b["exact_icon_gesture"](invalid,proof);negative+=1
z=copy.deepcopy(icon_events);del z[0]["record"]["hasUserGesture"];refuse(lambda:icon_test(z))
for k,v in (("method","POST"),("headers",{"Referer":"http://foreign.invalid"}),("headers",{"Referer":document,"If-None-Match":"bad"})):
 z=copy.deepcopy(icon_events);z[0]["record"]["request"][k]=v;refuse(lambda:icon_test(z))
for k,v in (("Sec-Fetch-Dest","script"),("Sec-Fetch-Mode","cors"),("Sec-Fetch-Site","cross-site"),("Referer","http://foreign.invalid"),("Range","bytes=0-1")):
 z=copy.deepcopy(icon_events);z[1]["record"]["headers"][k]=v;refuse(lambda:icon_test(z))
for k,v in (("status",404),("url",iu+"?wrong"),("fromDiskCache",True),("fromServiceWorker",True),("headers",{"Content-Type":"text/html"}),("headers",{"Content-Type":a["FAVICON_MIME"],"Content-Length":"2631","Cache-Control":"no-store, max-age=0"})):
 z=copy.deepcopy(icon_events);z[3]["record"]["response"][k]=v;refuse(lambda:icon_test(z))
for z in (icon_events[:-1],icon_events+[ir],icon_events+[ix],icon_events+[iy],[ir,io,iok]):refuse(lambda:icon_test(z))
refuse(lambda:a["cdp_auto_icon"](icon_events,frame,loader,document,[*pw,{"url":iu}]))
# Other same-origin traffic remains fatal; wrong current frame/loader icon
# cannot be silently assigned and exact final aggregate catches unmatched IDs.
z=copy.deepcopy(icon_events);z[0]["record"]["request"]["url"]=actual_base+"/other.ico";refuse(lambda:a["cdp_pair"](events+z,frame,loader,document,pw))
server_record=dict(httpOrdinal=44,url=iu,method="GET",status=200,referer=document,fetchDest="image",fetchMode="no-cors",fetchSite="same-origin",qaCounterpart=None,conditional=dict.fromkeys(a["CONDITIONAL"]),receivedUnixNs=1000002000000,contentLength=a["FAVICON_BYTES"],contentType=a["FAVICON_MIME"],bodySHA=a["FAVICON_SHA"],path=a["FAVICON"],host=urlsplit(actual_base).netloc,headersEnded=True,writtenBytes=a["FAVICON_BYTES"],flushed=True,streamComplete=True,streamError=None,receivedMonotonicNs=1,completedMonotonicNs=2,completedUnixNs=1000003000000,responseHeaders={"content-type":a["FAVICON_MIME"],"content-length":str(a["FAVICON_BYTES"]),"cache-control":"no-store, max-age=0"})
assert a["match_icon_server"](valid,[server_record],set())==server_record
for k,v in (("referer",document+"?bad"),("fetchDest","script"),("fetchMode","cors"),("fetchSite","cross-site"),("status",304),("receivedUnixNs",999000000000),("receivedUnixNs",1001000000000),("conditional",{"range":"bytes=0-1"})):
 z={**server_record,k:v};refuse(lambda:a["match_icon_server"](valid,[z],set()))
refuse(lambda:a["match_icon_server"](valid,[server_record,{**server_record,"httpOrdinal":45}],set()))
refuse(lambda:a["match_icon_server"](valid,[server_record],{44}))
assert a["exact_icon_body"](icon_source,icon_source) and not a["exact_icon_body"](icon_source[:-1],icon_source) and not a["exact_icon_body"](bytes([icon_source[0]^1])+icon_source[1:],icon_source);negative+=2
proof=dict(valid,serverReceipt=server_record)
assert a["cdp_icon_roster"](icon_events,[server_record],{("static","icon1"):proof},actual_base)
for rr,ss,mm in ((icon_events,[],{("static","icon1"):proof}),(icon_events,[server_record],{}),(icon_events[:-2],[server_record],{("static","icon1"):proof}),(icon_events,[server_record,{**server_record,"httpOrdinal":45}],{("static","icon1"):proof})):
 assert not a["cdp_icon_roster"](rr,ss,mm,actual_base);negative+=1
bu="blob:"+actual_base+"/static-exact";blobpw=dict(url=bu,requestId=100)
nav=event("Page.frameNavigated",{"frame":dict(id=frame,loaderId=loader,url=document)},1)
ctx=event("Runtime.executionContextCreated",{"context":{"id":7,"uniqueId":"native-context-7","origin":actual_base,"auxData":{"frameId":frame,"isDefault":True}}},2)
parsed=event("Debugger.scriptParsed",dict(url=bu,isModule=True,scriptId="scr",executionContextId=7),6)
module_events=[nav,ctx,parsed]
network=[event("Network.requestWillBeSent",dict(requestId="blob1",frameId=frame,loaderId=loader,documentURL=document,type="Script",request=dict(url=bu,method="GET")),3),event("Network.responseReceived",dict(requestId="blob1",frameId=frame,loaderId=loader,type="Script",response=dict(url=bu,status=200,headers={"Content-Type":"text/javascript"})),4),event("Network.loadingFinished",dict(requestId="blob1"),5)]
for r,t in zip(network,(1,1.04,1.03)):r["record"]["timestamp"]=t
network[1]["record"]["hasExtraInfo"]=False
full=[nav,ctx,*network,parsed]
def module(z):return a["cdp_module"](z,blobpw,frame,loader,document)
positive=module(full);absent=module(module_events);assert positive["networkObserved"] is True and absent["networkObserved"] is False and positive["navigationEvent"]==1 and positive["contextEvent"]==2 and positive["scriptEvent"]==6 and positive["executionContextUniqueId"]=="native-context-7"
# Existing missing/ambiguous native module positives/negatives retain criteria.
for z in ([],[nav,parsed],module_events+[parsed],[nav,ctx,*network[:-1],parsed],full+[network[1]]):refuse(lambda:module(z))
for k,value in (("isModule",False),("executionContextId",8),("url",bu+"wrong")):
 z=copy.deepcopy(module_events);z[2]["record"][k]=value;refuse(lambda:module(z))
z=copy.deepcopy(module_events);z[1]["record"]["context"]["auxData"]["isDefault"]=False;refuse(lambda:module(z))
# Current exact native loader/context lifecycle: destroyed by numeric OR unique
# identity, global clear, new document, context created before nav, no nav,
# alternate origin/id/unique context, duplicate, and wrong populated network.
for kind,record in (("Runtime.executionContextDestroyed",{"executionContextId":7}),("Runtime.executionContextDestroyed",{"executionContextUniqueId":"native-context-7"}),("Runtime.executionContextsCleared",{}),("Page.frameNavigated",{"frame":{"id":frame,"loaderId":"old","url":document}}),("Page.frameNavigated",{"frame":{"id":frame,"loaderId":loader,"url":document}})):
 refuse(lambda:module([nav,ctx,event(kind,record,3),parsed]))
refuse(lambda:module([dict(ctx,sequence=1),dict(nav,sequence=2),parsed]))
refuse(lambda:module([ctx,parsed]))
refuse(lambda:module([nav,ctx,dict(ctx,sequence=3),parsed]))
for k,v in (("origin","http://untrusted.invalid"),("uniqueId",""),("id",8)):
 z=copy.deepcopy(module_events);z[1]["record"]["context"][k]=v;refuse(lambda:module(z))
z=copy.deepcopy(module_events);z[1]["record"]["context"]["auxData"]["frameId"]="foreign";refuse(lambda:module(z))
for i,k,v in [(2,"loaderId","old"),(2,"frameId","foreign"),(2,"documentURL",document+"?old"),(3,"loaderId","old"),(3,"frameId","foreign")]:
 z=copy.deepcopy(full);z[i]["record"][k]=v;refuse(lambda:module(z))
# Truly absent native fields are disclosed, never fabricated by expected anchor.
z=copy.deepcopy(full)
for i in (2,3):
 for k in ("loaderId","frameId"):z[i]["record"].pop(k,None)
m=module(z);assert m["network"]["requestFrameId"] is None and m["network"]["requestLoaderId"] is None and m["network"]["responseFrameId"] is None and m["network"]["responseLoaderId"] is None
# Exact aggregate native module scriptParsed plus observed Script Blob network
# subset; extra/dup/missing module in any other docs is refused.
named=[dict(label="static",module=positive)];assert len(a["cdp_module_roster"](full,named,[])["actualScriptParsed"])==1
assert a["cdp_module_roster"](module_events,[dict(label="static",module=absent)],[])["actualScriptNetwork"]==[]
for case_rows,case_expected in ((full+[dict(parsed,sequence=7)],named),(full[:-1],named),(full+[dict(parsed,page="negative",sequence=7)],named),(full,[dict(label="static",module=None)]),(module_events,named),(full+[dict(network[0],page="retired",sequence=7)],named),(full+[{**parsed,"sequence":7,"record":{**parsed["record"],"url":bu+"alternate"}}],named),(full+[dict(network[1],sequence=7)],named)):
 refuse(lambda:a["cdp_module_roster"](case_rows,case_expected,[]))
download_url="blob:"+actual_base+"/download";other=event("Network.requestWillBeSent",dict(requestId="download1",type="Document",request={"url":download_url}),7)
assert a["cdp_module_roster"](full+[other],named,[{"page":"static","all":[{"url":download_url,"type":"text/csv"}]}])["nonScriptDownloadEvents"][0]["url"]==download_url
refuse(lambda:a["cdp_module_roster"](full+[other],named,[]))
# Native verified initiator exact same-origin URL and function name, not
# an arbitrary substring in a foreign frame or metadata field.
expected_frame=dict(url=actual_base+"/equipment-prototypes/10-01/current/session.mjs",functionName="verified")
assert a["verified_initiator_frame"]({"stack":{"callFrames":[expected_frame]}},actual_base)==expected_frame
assert a["verified_initiator_frame"]({"stack":{"callFrames":[],"parent":{"callFrames":[expected_frame]}}},actual_base)==expected_frame
for f in ({**expected_frame,"url":"https://bad.invalid"+expected_frame["url"]},{**expected_frame,"url":expected_frame["url"]+"?wrong"},{**expected_frame,"functionName":"other"},{**expected_frame,"url":actual_base+"/other","note":expected_frame["url"]}):
 assert a["verified_initiator_frame"]({"stack":{"callFrames":[f]}},actual_base) is None;negative+=1
# Exact same native original body observed; actual fixture must be exact first byte XOR.
mutated=bytes([solver[0]^1])+solver[1:];assert len(solver)==3810 and hashlib.sha256(solver).hexdigest()==a["SOLVER_SHA"]
sha=lambda b:hashlib.sha256(b).hexdigest()
assert a["expected_native_bytes"]("poison-first",a["SOLVER_PATH"],solver)==mutated and a["expected_native_bytes"]("poison-second",a["SOLVER_PATH"],solver)==solver
def enc(v):return base64.b64encode(v).decode()
poison=dict(url=source_url,status=200,ok=True,type="basic",redirected=False,headers=[[k.lower(),v] for k,v in source_headers.items()],cache="no-store, max-age=0",contentType="text/javascript; charset=utf-8",contentEncoding=None,contentLength=str(len(solver)),location=None,ordinal=1,poisoned=True,native=dict(nativeResponse=True,nativeMethod=True,bodyUsedBefore=False,invocations=1,receiverSame=True,argsLength=0,bodyUsedAfter=True,nativeArrayBuffer=True,returnedSameBuffer=True,bytes=len(mutated),base64=enc(mutated),sha256=sha(mutated)),appDigestCalls=1,appDigestSameBuffer=True,appDigestAlgorithm="SHA-256",appDigestResult=sha(mutated))
assert a["exact_poison"](poison)
for where,k,v in (("root","ordinal",2),("root","appDigestCalls",2),("root","appDigestSameBuffer",False),("root","appDigestResult",sha(solver)),("native","base64",enc(bytes([solver[0],solver[1]^1])+solver[2:])),("native","base64",enc(solver)),("native","receiverSame",False),("native","invocations",2),("native","returnedSameBuffer",False),("native","bytes",3811),("native","sha256",sha(solver))):
 z=copy.deepcopy(poison);(z if where=="root" else z["native"])[k]=v;assert not a["exact_poison"](z);negative+=1
for k in ("native","appDigestResult","headers"):
 z=copy.deepcopy(poison);del z[k];assert not a["exact_poison"](z);negative+=1
# Independent actual native timing and ExtraInfo predicates: preserve
# callback ordering vs ResourceTiming, no false native event ordering claim.
assert a["native_extras"](events,"r1",events[:3])["hasExtraInfo"]
for k,v in (("requestTime",.99),("receiveHeadersStart",-1),("receiveHeadersEnd",90)):
 z=copy.deepcopy(events[:3]);z[1]["record"]["response"]["timing"][k]=v;refuse(lambda:a["native_transport_timing"](z,actual_base))
for index,k,value in ((0,"timestamp",2),(1,"timestamp",.5),(2,"timestamp",.8)):
 z=copy.deepcopy(events[:3]);z[index]["record"][k]=value;refuse(lambda:a["native_transport_timing"](z,actual_base))
z=copy.deepcopy(events[:3]);z[1]["observedNs"]=4000;refuse(lambda:a["native_transport_timing"](z,actual_base))
for z in (events[:-1],events+[events[-1]],events+[events[-2]]):refuse(lambda:a["native_extras"](z,"r1",z[:3]))
z=copy.deepcopy(events);z[-1]["record"]["statusCode"]=304;refuse(lambda:a["native_extras"](z,"r1",z[:3]))
z=copy.deepcopy(events);z[-2]["record"]["headers"]["Range"]="bytes=0-1";refuse(lambda:a["native_extras"](z,"r1",z[:3]))
z=copy.deepcopy(events);z[-1]["record"]["headers"]["Content-Range"]="bytes 0-1/3810";refuse(lambda:a["native_extras"](z,"r1",z[:3]))
z=copy.deepcopy(events);z[-1]["record"]["headers"]["content-type"]="text/javascript";refuse(lambda:a["native_extras"](z,"r1",z[:3]))
pair=dict(url=source_url,requestWallTime=1000.0,responseWallTimeMs=1000040.0,nativeRequestFields=dict(referer=None,fetchDest=None,fetchMode=None,fetchSite=None));body=dict(path=a["SOLVER_PATH"],expectedSHA=sha(mutated),expectedBytes=len(mutated),contentType=a["MIMES"][a["SOLVER_PATH"]],requestHeaders={})
srv=dict(httpOrdinal=1,url=source_url,method="GET",status=200,qaCounterpart=None,conditional=dict.fromkeys(a["CONDITIONAL"]),bodySHA=sha(mutated),originalSHA=a["SOLVER_SHA"],fixture="poison-first",contentLength=len(mutated),contentType=body["contentType"],receivedUnixNs=1000010000000,path=a["SOLVER_PATH"],host=urlsplit(actual_base).netloc,referer=None,fetchDest=None,fetchMode=None,fetchSite=None,headersEnded=True,writtenBytes=len(mutated),flushed=True,streamComplete=True,streamError=None,receivedMonotonicNs=1,completedMonotonicNs=2,completedUnixNs=1000011000000,responseHeaders={"content-type":body["contentType"],"content-length":str(len(mutated)),"cache-control":"no-store, max-age=0"})
assert a["server_body_match"](pair,body,[srv],set())==srv
for k,v in (("originalSHA",sha(mutated)),("bodySHA",a["SOLVER_SHA"]),("fixture",None),("fixture","poison-second"),("contentLength",1),("receivedUnixNs",0),("headersEnded",False),("writtenBytes",1),("flushed",False),("streamComplete",False),("streamError","broken"),("fetchMode","cors"),("referer","foreign"),("completedMonotonicNs",0)):
 z=dict(srv,**{k:v});refuse(lambda:a["server_body_match"](pair,body,[z],set()))
# Modeled legitimate navigation timing: request/response callbacks before
# commit, finish/body after; old/other/released frame proofs independently negative.
identity=dict(documentOrdinal=2,documentURL=document,committedOrdinal=1,committedURL=actual_base+"/qa-peer.html",frameURL=actual_base+"/qa-peer.html",frameName="",mainFrame=True,frameId=1,parentFrameId=None,sameActualPage=True,sameActualRequest=True,sameActualFrame=True,sameActualParent=True,sameActualResponse=None,attached=True,observedNs=1)
comm=dict(identity,committedOrdinal=2,committedURL=document,frameURL=document,sameActualResponse=True)
docs=[dict(page="static",frameId=1,ordinal=2,url=document,parentFrameId=None,previousCommittedOrdinal=1,previousCommittedURL=actual_base+"/qa-peer.html",frameURLAtStart=actual_base+"/qa-peer.html",commits=[dict(frameURL=document,observedNs=3)])]
phase=[dict(page="static",ownership=dict(identity,observedNs=1)),dict(page="static",ownership=dict(identity,sameActualResponse=True,observedNs=2)),dict(page="static",ownership=dict(comm,observedNs=4))]
body=dict(documentURL=document,documentOrdinal=2,frameId=1,metadataBefore=dict(comm,observedNs=5),metadataAfter=dict(comm,observedNs=6),requestHeaderList=[],requestHeaders={},responseHeaderList=[],responseHeaders={})
assert a["native_phase_proof"](body,phase,docs)
for k,v in (("sameActualFrame",False),("sameActualResponse",False),("sameActualPage",False),("sameActualParent",False),("committedOrdinal",1),("documentOrdinal",1),("frameURL",actual_base+"/other"),("attached",False),("observedNs",1)):
 z=copy.deepcopy(body);z["metadataAfter"][k]=v;refuse(lambda:a["native_phase_proof"](z,phase,docs))
z=copy.deepcopy(body);z["requestHeaderList"]=[dict(name="Range",value="bytes=0-2")];refuse(lambda:a["native_phase_proof"](z,phase,docs))
z=copy.deepcopy(body);z["responseHeaders"]["content-type"]="x";refuse(lambda:a["native_phase_proof"](z,phase,docs))
# Actual real loopback source-stream/epoch evidence from exact positive
# HTTP tests above. No CDP browser claim. Reject missing/duplicate/mismatched
# starts, failed complete streams, broken epochs, wrong fixture bytes/identity.
hs0=copy.deepcopy(a["http_starts"]);hr0=copy.deepcopy(a["http_rows"]);fx0=copy.deepcopy(a["fixture_receipts"]);ep0=copy.deepcopy(a["fixture_epochs"])
assert len(hs0)==len(hr0)==31 and a["server_stream_roster"](hs0,hr0,fx0,ep0)
for rr,dd,ff,ee in ((hs0[:-1],hr0,fx0,ep0),(hs0+[hs0[0]],hr0,fx0,ep0),(hs0,hr0[:-1],fx0,ep0),(hs0,hr0+[hr0[0]],fx0,ep0),(hs0,hr0,fx0[:-1],ep0),(hs0,hr0,fx0,ep0[:-1])):
 refuse(lambda:a["server_stream_roster"](rr,dd,ff,ee))
for k,v in (("streamComplete",False),("headersEnded",False),("flushed",False),("writtenBytes",0),("streamError","broken pipe"),("receivedMonotonicNs",2**62),("fixtureEpoch",8)):
 z=copy.deepcopy(hr0);z[-1][k]=v;refuse(lambda:a["server_stream_roster"](hs0,z,fx0,ep0))
for k,v in (("completed",[]),("reserved",[]),("issued",2),("disarmedMonotonicNs",0)):
 z=copy.deepcopy(fx0);z[-1][k]=v;refuse(lambda:a["server_stream_roster"](hs0,hr0,z,ep0))
# Independent source stream verifier predicate is separately extracted.
bstream=namespace(q/"evidence-check.py",{"stream_ok"})["stream_ok"];assert all(bstream(z) for z in hr0)
for k,v in (("streamComplete",False),("writtenBytes",0),("flushed",False),("headersEnded",False),("streamError","broken"),("completedMonotonicNs",0)):
 z=dict(hr0[-1],**{k:v});assert not bstream(z);negative+=1
# Separate genuine concurrent loopback second-ordinal test: exactly one
# original plus one altered response under locked epoch. Disarm must reject
# completion because a second source request actually occurred.
a2=namespace(q/"browser-qa.py",names);ss=ThreadingHTTPServer(("127.0.0.1",0),partial(a2["Quiet"],directory=str(public)));threading.Thread(target=ss.serve_forever,daemon=True).start();ob=f"http://127.0.0.1:{ss.server_port}";a2["base"]=ob
def getsolver():
 with build_opener(ProxyHandler({})).open(Request(ob+a2["SOLVER_PATH"],headers={"Referer":ob+a2["entry"]}),timeout=10) as v:return v.read()
try:
 a2["arm_fixture"]("poison-first",1);assert getsolver()==mutated
 deadline=time.monotonic()+10
 while not a2["fixture_arm"]["completed"] and time.monotonic()<deadline:time.sleep(.01)
 a2["disarm_fixture"]();a2["arm_fixture"]("poison-second",2)
 with concurrent.futures.ThreadPoolExecutor(max_workers=2) as exe:results=list(exe.map(lambda _:getsolver(),range(2)))
 deadline=time.monotonic()+10
 while len(a2["fixture_arm"]["completed"])<2 and time.monotonic()<deadline:time.sleep(.01)
 assert sorted(results)==sorted((solver,mutated)) and a2["fixture_arm"]["observed"]==2 and a2["fixture_arm"]["issued"]==1 and len(a2["fixture_arm"]["completed"])==2
 assert sorted(v["fixtureOrdinal"] for v in a2["http_rows"] if v["fixtureEpoch"]==2)==[1,2]
 assert all(a2["completed_server"](v) for v in a2["http_rows"]);refuse(a2["disarm_fixture"])
finally:ss.shutdown()
# Reciprocal modeled PW actual-shaped document sets; explicit held-positive
# duplicate allowed only exact 27 HTTP IDs then same 27 plus one genuine Blob.
nd=[];nr=[];ne=[];nn=[];rr=[]
for pn,ordinal,u,ncount in (("regular",1,document,1),("regular",2,actual_base+"/qa-peer.html",1),("held-positive",1,document,28)):
 frame_id=1;start=len(nr)+1;ts=start*10;prior=next((x for x in nd if x["page"]==pn and x["ordinal"]==ordinal-1),None)
 for j in range(ncount):nr.append(dict(page=pn,frameId=frame_id,documentOrdinal=ordinal,documentURL=u,navigationRequest=j==0,resourceType="document" if j==0 else "script" if j==ncount-1 and ncount==28 else "fetch",url=u if j==0 else "blob:"+actual_base+"/exact" if j==ncount-1 and ncount==28 else actual_base+"/source"+str(j),requestId=start+j))
 ne.append(dict(requestId=start,kind="browser-request",monotonicNs=ts))
 cm=dict(page=pn,frameId=1,currentOrdinal=ordinal,currentURL=u,frameURL=u,parentFrameId=None,sameActualPage=True,attached=True,observedNs=ts+1,previousCommittedOrdinal=prior["ordinal"] if prior else None);nn.append(cm)
 nd.append(dict(page=pn,frameId=1,ordinal=ordinal,url=u,parentFrameId=None,previousCommittedOrdinal=prior["ordinal"] if prior else None,previousCommittedURL=prior["url"] if prior else None,navigationRequestId=start,requestedMonotonicNs=ts,commits=[cm]))
 if pn=="held-positive":rr.append(dict(documentKey=[pn,1,ordinal,u],label=pn,complete=True,completedMonotonicNs=ts+2,requestIds=list(range(start,start+ncount-1)),wantBlob=False,gate="same-native-body-before-release"))
 rr.append(dict(documentKey=[pn,1,ordinal,u],label=pn,complete=True,completedMonotonicNs=ts+3,requestIds=list(range(start,start+ncount)),wantBlob=pn=="held-positive",gate="same-native-body-complete" if pn=="held-positive" else "ready"))
docproof=a["document_roster"](nr,ne,nd,nn,rr);assert docproof["documentCount"]==3
for xx,yy,zz,ww,vv in ((nr[:-1],ne,nd,nn,rr),(nr,ne,nd+[nd[0]],nn,rr),(nr,ne,nd,nn+[nn[0]],rr),(nr,ne,nd,nn,rr[:-1]),(nr,ne,nd,nn,rr+[rr[-1]]),(nr,ne,nd[:-1],nn,rr)):
 refuse(lambda:a["document_roster"](xx,yy,zz,ww,vv))
for k,v in (("wantBlob",True),("requestIds",rr[-1]["requestIds"]),("completedMonotonicNs",1)):
 z=copy.deepcopy(rr);z[-2][k]=v;refuse(lambda:a["document_roster"](nr,ne,nd,nn,z))
assert len(a["expected_preactions"]())==58
# Modeled host chronology complete expected case roster; no browser claim.
acts=[]
for i,(label,kind) in enumerate(a["expected_preactions"](),1):
 t=i*100;q0=dict(id=i,kind=kind,subject=dict(documentKey=[label,1,1,document],receiptCompletedMonotonicNs=t-3),actor=None,preparedMonotonicNs=t-2,issueMonotonicNs=t-1,driverReturnedMonotonicNs=t,readbackMonotonicNs=t+1,complete=True,navigated=False,sourceAfter=[1])
 if kind.startswith("peer-navigate:") or kind in ("competing-reader-navigate","native-iframe-peer-insert"):q0.update(peerReturned=dict(documentKey=["peer",1,1,actual_base+"/qa-peer.html"],receiptCompletedMonotonicNs=t+2),peerReturnedMonotonicNs=t+3,peerReturnedRaw=[1])
 if kind.startswith("native-pagehide:") or kind=="native-reload":q0.update(navigated=True,postNavigation=dict(documentKey=[label,1,2,document],receiptCompletedMonotonicNs=t+2),postNavigationMonotonicNs=t+3)
 acts.append(q0)
assert a["preaction_roster"](acts)
for rr0 in (acts[:-1],acts+[acts[0]],acts[::-1]):refuse(lambda:a["preaction_roster"](rr0))
for k,v in (("issueMonotonicNs",0),("preparedMonotonicNs",1000),("driverReturnedMonotonicNs",1),("readbackMonotonicNs",1),("complete",False)):
 z=copy.deepcopy(acts);z[3][k]=v;refuse(lambda:a["preaction_roster"](z))
z=copy.deepcopy(acts);z[0]["postNavigation"]["documentKey"]=z[0]["subject"]["documentKey"];refuse(lambda:a["preaction_roster"](z))
z=copy.deepcopy(acts);z[2]["peerReturnedRaw"]=[2];refuse(lambda:a["preaction_roster"](z))
# Independent host binding verifier modeled exact raw native current document,
# completed body+CDP stream stage. Separate extraction from evidence-check.py.
# The modeled fixture has no actual browser origin claim.
bind_env=namespace(q/"evidence-check.py",{"verify_action_binding","frames"})
record1=rr[0];key=tuple(record1["documentKey"]);d=next(x for x in nd if (x["page"],x["frameId"],x["ordinal"],x["url"])==key)
fixture_nav=next(x for x in nr if x["requestId"]==record1["requestIds"][0]);host_anchor=dict(frameId="actual-frame",loaderId="actual-loader",url=key[3],main=True)
tree={"frameTree":{"frame":{"id":"actual-frame","loaderId":"actual-loader","url":key[3]}}}
receipt=dict(record1,receiptName="actual-network.json",cdpReceipt="actual-cdp.json")
candidate=dict(complete=True,completedMonotonicNs=receipt["completedMonotonicNs"]-1,anchor=host_anchor,pairs=[dict(cdpRequestId="native-r",events=[1,2,3],extras=dict(requestExtraEvent=4,responseExtraEvent=5))],autoIcon=None,module=None)
docmap0={(x["page"],x["frameId"],x["ordinal"],x["url"]):x for x in nd}
bind_env.update(byreceipt={"actual-network.json":receipt},load=lambda n:candidate,docmap=docmap0,ids={fixture_nav["requestId"]:[{"monotonicNs":receipt["completedMonotonicNs"]-1}]},cdp=[dict(observedNs=candidate["completedMonotonicNs"]-1) for _ in range(5)])
t=receipt["completedMonotonicNs"]+1;bind=dict(documentKey=list(key),receipt="actual-network.json",receiptCompletedMonotonicNs=receipt["completedMonotonicNs"],cdpReceipt="actual-cdp.json",cdpCompletedMonotonicNs=candidate["completedMonotonicNs"],pwRequestIds=receipt["requestIds"],cdpRequestIds=["native-r"],cdpAnchor=host_anchor,frameTree=tree,actualPW=dict(key=list(key),main=True,frameURL=key[3],sameActualPage=True,attached=True))
assert bind_env["verify_action_binding"](bind,t)==key
for k,v in (("receiptCompletedMonotonicNs",t+1),("cdpCompletedMonotonicNs",0),("pwRequestIds",[]),("cdpRequestIds",["fake"]),("documentKey",["regular",1,2,document])):
 z=copy.deepcopy(bind);z[k]=v;refuse(lambda:bind_env["verify_action_binding"](z,t))
z=copy.deepcopy(bind);z["frameTree"]["frameTree"]["frame"]["loaderId"]="old";refuse(lambda:bind_env["verify_action_binding"](z,t))
z=copy.deepcopy(bind);z["actualPW"]["attached"]=False;refuse(lambda:bind_env["verify_action_binding"](z,t))
refuse(lambda:bind_env["verify_action_binding"](bind,t-2));refuse(lambda:bind_env["verify_action_binding"](bind,docmap0[("regular",1,2,actual_base+"/qa-peer.html")]["commits"][0]["observedNs"]))
# Independent checker exact marker must see all native events before completion.
bind_env["cdp"][-1]["observedNs"]=t+1;refuse(lambda:bind_env["verify_action_binding"](bind,t))
# Actual source QA controlled synthetic probes before and during genuine
# down then single trusted release, no synthetic positive API.
browser_text=(q/"browser-qa.py").read_text();assert browser_text.count("guard_probe=True")==1 and "c.hasPointerCapture(id)" in browser_text and "fire(document,t,id" in browser_text and "p.mouse.down(button=" in browser_text and "p.mouse.up(button=" in browser_text
# Actual historical narrow-dark rect and PNG size retained; the old width
# tolerance is not accepted as a substitute for exact enclosing absolute edges.
for rect,scroll,png,edges in (
 ([26.109375,296.984375,337.78125,250.578125],[0,0],[338,252],[26,296,364,548]),
 ([60.1875,367.78125,627.3125,345.171875],[0,1200],[628,346],[60,1567,688,1913]),
 ([10,20,300,210],[0,15],[300,210],[10,35,310,245]),
 ([.5,.75,300,210],[0,0],[301,211],[0,0,301,211])):
 c=dict(rect=rect,scroll=scroll,pageOffset=scroll,visualScale=1,dpr=1);assert a["chart_clip"](c,c)==edges
 row=dict(rect=rect,captureBefore=c,captureAfter=copy.deepcopy(c),absoluteClipEdges=edges,pagePNG=dict(width=png[0],height=png[1]));assert b["exact_chart_clip"](row)
 for field in ("width","height"):
  z=copy.deepcopy(row);z["pagePNG"][field]-=1;assert not b["exact_chart_clip"](z);negative+=1
 z=copy.deepcopy(row);z["absoluteClipEdges"][0]+=1;assert not b["exact_chart_clip"](z);negative+=1
 for k,v in (("dpr",2),("visualScale",.9),("pageOffset",[1,2]),("scroll",[4,5]),("rect",[10,20,1,1])):
  changed=copy.deepcopy(c);changed[k]=v
  assert a["chart_clip"](c,changed) is None
  z=copy.deepcopy(row);z["captureAfter"]=changed;assert not b["exact_chart_clip"](z);negative+=1
 assert a["chart_clip"](dict(c,dpr=2),dict(c,dpr=2)) is None;negative+=1
# Exact current fixed source cameras and original binary positions, CPU
# only; not a claim this local process rendered the source in Chromium.
plane_names={"PLANAR","PLANAR_PAIR","PLANAR_INDEX","plane_roster","strict_frame","vertices_from_source","mat4_point","projected_point","validate_plane","exact_chart_layout"}
plane_a=namespace(q/"browser-qa.py",plane_names);plane_b=namespace(q/"evidence-check.py",plane_names)
cpu_script=r"""
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import {pathToFileURL} from 'node:url';
const root=process.argv[1],load=await import(pathToFileURL(root+'/equipment-prototypes/10-01/current/rig.mjs')), {T,makeGeometry,sourceCheck,applyGeometry,POSES}=load;
const ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),g=makeGeometry(ab(fs.readFileSync(root+'/equipment/10-01/multiclamp.glb'))),h=makeGeometry(ab(gunzipSync(fs.readFileSync(root+'/simulations/crystal-palace/working-models/10-01.glb.gz'))),true),parts=sourceCheck(g,h);applyGeometry(parts,{settings:{connected:true}});
const names=JSON.parse(process.argv[2]),rows=[];for(const [front,pair] of [['front','three'],['archivedFront','archivedThree']])for(const n of [front,pair]){
 const p=POSES[n],c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width*3/8,-p.width*3/8,.0002,14);
 c.position.fromArray(p.eye);c.lookAt(...p.target);c.updateMatrixWorld(true);const root=n.startsWith('archived')?h.root:g.root;root.updateMatrixWorld(true);
 for(const name of Object.keys(names[front])){const o=root.getObjectByName(name),a=o.geometry.attributes.position,local=[],world=[],projected=[];
 for(let i=0;i<a.count;i++){const l=new T.Vector3().fromBufferAttribute(a,i),w=l.clone().applyMatrix4(o.matrixWorld),v=w.clone().project(c);local.push(l.toArray());world.push(w.toArray());projected.push([120+(v.x+1)*800,80+(1-v.y)*600,v.z])}
 const lo=[0,1,2].map(i=>Math.min(...projected.map(v=>v[i]))),hi=[0,1,2].map(i=>Math.max(...projected.map(v=>v[i])));
 rows.push({pose:n,row:{root:root.name,node:o.name,count:a.count,lo,hi},proof:{name,count:a.count,root:root.name,uuid:o.uuid,sourceIndex:o.userData.sourceNodeIndex,visible:true,local,world,projected,worldMatrix:o.matrixWorld.elements.slice(),viewMatrix:c.matrixWorldInverse.elements.slice(),projectionMatrix:c.projectionMatrix.elements.slice(),rect:[120,80,1600,1200]}})
 }}console.log(JSON.stringify(rows));
"""
cpu=json.loads(subprocess.check_output(["node","--input-type=module","-e",cpu_script,str(public.resolve()),json.dumps(plane_a["PLANAR"])]))
assert len(cpu)==18
for v in cpu:
 n=v["pose"];row=v["row"];proof=v["proof"];data=(public/"equipment/10-01/multiclamp.glb").read_bytes() if not n.startswith("archived") else gzip.decompress((public/"simulations/crystal-palace/working-models/10-01.glb.gz").read_bytes())
 for e in (plane_a,plane_b):
  assert e["validate_plane"](n,proof,row,data) and e["strict_frame"](n,row,{proof["name"]})
  for key,val in (("count",proof["count"]+1),("sourceIndex",proof["sourceIndex"]+1),("visible",False),("root","wrong"),("name","wrong"),("rect",[121,80,1600,1200])):
   z=copy.deepcopy(proof);z[key]=val;refuse(lambda:e["validate_plane"](n,z,row,data));negative+=1
  for key in ("local","world","projected","worldMatrix","viewMatrix","projectionMatrix"):
   z=copy.deepcopy(proof)
   if key.endswith("Matrix"):z[key][0]+=.1
   else:z[key][0][0]+=.1
   refuse(lambda:e["validate_plane"](n,z,row,data));negative+=1
  if n in e["PLANAR"]:
   for pose,change,allowed in ((n,{},set()),("three",{}, {proof["name"]}),(n,{"node":"unlisted"},{proof["name"]}),(n,{"count":1},{proof["name"]}),(n,{"root":"other"},{proof["name"]}),(n,{"lo":[160,*row["lo"][1:]]},{proof["name"]}),(n,{"hi":[row["hi"][0],row["hi"][1],row["lo"][2]]},{proof["name"]})):
    assert not e["strict_frame"](pose,dict(row,**change),allowed);negative+=1
# Modeled native-like measured rows at wide and narrow widths, with exact
# positions from the approved source equations; new actual font raster
# and native pixel heights must still be observed in browser.
for width in (267,338,627):
 for max_y in (40,86.359):
  labels=[]
  for section in (0,1):
   y=10+section*120;L=max(72,math.ceil(max_y)+14);w=width-L-20;tw=229 if section else 120;uw=9.39;fits=L+tw+6<=width-20-uw
   def label(t,x,y,measure,align,font):
    left=x-measure if align=="right" else x-measure/2 if align=="center" else x
    return dict(text=t,x=x,y=y,rawWidth=measure,actualWidth=measure,maxWidth=None,font=font,align=align,rect=[left,y-7,left+measure,y+7])
   cent='14px "BTS Century", Georgia, serif';unit='13px "BTS Century", Georgia, serif';title='14px "BTS Gothic", Georgia, serif'
   labels.extend([label("title",L if fits else 8,y,tw,"left",title),label("V",width-(20 if fits else 8),y,uw,"right",unit)])
   for i in range(5):
    if i%2==0:labels.append(label("tick",L-7,y+20+i*20,max_y if i==0 else 12,"right",cent))
    labels.append(label("time",L+i/4*w,y+105,12,"center",cent))
  labels.append(label("Time (ms)",L+w/2,250,43,"center",unit));chart=dict(chart=labels,chartSize=[width,260])
  for e in (plane_a,plane_b):
   assert e["exact_chart_layout"](chart)
   for idx,key,val in ((2,"font",'12px "BTS Century", Georgia, serif'),(2,"x",1),(3,"x",1),(0,"x",4),(1,"x",width),(4,"rawWidth",300),(11,"rect",[0,0,1,1])):
    z=copy.deepcopy(chart);z["chart"][idx][key]=val
    # Rect/header gate assertion is meaningful only when it creates actual overlap.
    if idx==11:z["chart"][idx][key]=[0,0,width,1]
    refuse(lambda:e["exact_chart_layout"](z));negative+=1
assert len(rows)==28 and len({v["path"] for v in rows})==28
# No mutable top-level verifier list shadow by per-record request; no source
# interception route, no fabricated network idle, compile every executable.
import symtable
for name in ("browser-qa.py","evidence-check.py"):
 src=(q/name).read_text();compile(src,name,"exec");tree=ast.parse(src)
 if name=="browser-qa.py":assert not any(isinstance(x,ast.Call) and isinstance(x.func,ast.Attribute) and x.func.attr=="route" for x in ast.walk(tree))
 else:
  for roster_name in ("pw_requests","nav"):
   writes=[n for n in ast.walk(tree) if isinstance(n,ast.Name) and n.id==roster_name and isinstance(n.ctx,ast.Store)];assert len(writes)==1
  assert sum(isinstance(n,ast.Name) and n.id=="module_nav" and isinstance(n.ctx,ast.Store) for n in ast.walk(tree))==1
print(json.dumps(dict(scope="actual loopback exact MIME/source fixture and controlled QA validator tests; no actual browser/CDP",routes=rows,automaticIconHTTP=icon_http,negative=negative,cdpAndPoisonProspective=True,realCompletedStreams=len(hr0),realConcurrentSecondOrdinalRefusal=True,modeledExactDocumentReciprocal=True,modeledExactHostActionRoster=len(acts),independentHostBindingAdverse=True,exactCPUOriginalPlanes=len(cpu),modeledChartLayout=True),indent=2))
