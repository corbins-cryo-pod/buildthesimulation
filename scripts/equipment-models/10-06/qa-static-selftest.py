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
 env=dict(__builtins__=__builtins__,entry="/equipment-prototypes/10-06/current/index.html",base="http://127.0.0.1:13999",SimpleHTTPRequestHandler=SimpleHTTPRequestHandler,HTTPRedirectHandler=HTTPRedirectHandler,hashlib=hashlib,Path=Path,base64=base64,urlsplit=urlsplit,math=math,time=time,json=json,struct=struct,gzip=gzip,lock=threading.Lock(),out=out,prov=lambda x:None,dist=public,fixture_arm=None,fixture_receipts=[],fixture_epochs=[],http_rows=[],http_starts=[])
 exec(compile(ast.Module(body=found,type_ignores=[]),str(file),"exec"),env);return env
names={"chart_clip","FAVICON","FAVICON_MIME","FAVICON_BYTES","FAVICON_SHA","cdp_auto_icon","match_icon_server","exact_icon_body","cdp_icon_roster","ORBIT","ORBIT_RAW","ORBIT_STRIPPED","CONDITIONAL","UTF8_TEXT_ROUTES","BINARY_MIMES","MIMES","DEPARTURE_ROUTES","SOLVER_PATH","SOLVER_SHA","SOLVER_BYTES","sha","Quiet","typed_native","cdp_header","CDP_HEADERS","cdp_pair","cdp_module","cdp_module_roster","verified_initiator_frame","native_source_headers","exact_poison","native_transport_timing","native_extras","native_phase_proof","expected_native_bytes","server_body_match","server_body_candidates","typed_request_fields","icon_server_candidates","completed_server","reserve_http","finish_http","arm_fixture","disarm_fixture","_log_locked","save","server_stream_roster","document_roster","doc_key","expected_preactions","preaction_roster","typed_host_times","finite_pair","exact_roi_rays","exact_offset_points","native_event_times","exact_touch_stream","capture_event_shape","exact_capture_phases","exact_svg_visibility"}
a=namespace(q/"browser-qa.py",names);b=namespace(q/"evidence-check.py",{"exact_chart_clip","exact_icon_gesture","exact_icon_request_headers","ENTRY","SOLVER","SOLVER_SHA","ORBIT","ORBIT_RAW","ORBIT_STRIPPED","CONDITIONAL","MIMES","exact_host_ns","valid_css_point","independently_ordered_roi","independently_ordered_offsets","independent_event_times","independently_typed_touch","matrix_point","independent_capture_event","independent_capture_proof","independently_visible_svg"})
assert len(a["DEPARTURE_ROUTES"])==24 and len(a["MIMES"])==len(b["MIMES"])==25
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
document=actual_base+"/equipment-prototypes/10-06/current/index.html";source_url=actual_base+a["SOLVER_PATH"];frame="cdp-frame";loader="cdp-loader"
source_headers={"Content-Type":"text/javascript; charset=utf-8","Content-Length":str(len(solver)),"Cache-Control":"no-store, max-age=0"}
pw=[dict(path=a["SOLVER_PATH"],url=source_url,resourceType="fetch",method="GET",status=200,responseHeaders={k.lower():v for k,v in source_headers.items()},requestHeaders={},requestId=99)]
def event(kind,record,seq):return dict(page="static",event=kind,sequence=seq,observedNs=seq*1000,record=record)
events=[event("Network.requestWillBeSent",dict(requestId="r1",frameId=frame,loaderId=loader,documentURL=document,type="Fetch",request=dict(url=source_url,method="GET",headers={}),initiator={"type":"script","stack":{"callFrames":[{"url":actual_base+"/equipment-prototypes/10-06/current/session.mjs"}]}}),1),event("Network.responseReceived",dict(requestId="r1",loaderId=loader,type="Fetch",response=dict(url=source_url,status=200,headers=source_headers)),2),event("Network.loadingFinished",dict(requestId="r1"),3)]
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
assert b["exact_icon_request_headers"](ir["record"]["request"]["headers"],ix["record"]["headers"],document)
for which,header,value in ((0,"referer",document),(1,"referer",document),(1,"sec-fetch-dest","image"),(1,"sec-fetch-mode","no-cors"),(1,"sec-fetch-site","same-origin")):
 z=copy.deepcopy(icon_events);h=z[0]["record"]["request"]["headers"] if which==0 else z[1]["record"]["headers"];h[header]=value;refuse(lambda:icon_test(z));assert not b["exact_icon_request_headers"](z[0]["record"]["request"]["headers"],z[1]["record"]["headers"],document);negative+=1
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
expected_frame=dict(url=actual_base+"/equipment-prototypes/10-06/current/session.mjs",functionName="verified")
assert a["verified_initiator_frame"]({"stack":{"callFrames":[expected_frame]}},actual_base)==expected_frame
assert a["verified_initiator_frame"]({"stack":{"callFrames":[],"parent":{"callFrames":[expected_frame]}}},actual_base)==expected_frame
for f in ({**expected_frame,"url":"https://bad.invalid"+expected_frame["url"]},{**expected_frame,"url":expected_frame["url"]+"?wrong"},{**expected_frame,"functionName":"other"},{**expected_frame,"url":actual_base+"/other","note":expected_frame["url"]}):
 assert a["verified_initiator_frame"]({"stack":{"callFrames":[f]}},actual_base) is None;negative+=1
# Exact same native original body observed; actual fixture must be exact first byte XOR.
mutated=bytes([solver[0]^1])+solver[1:];assert len(solver)==1877 and hashlib.sha256(solver).hexdigest()==a["SOLVER_SHA"]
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
z=copy.deepcopy(events);z[-1]["record"]["headers"]["Content-Range"]="bytes 0-1/1877";refuse(lambda:a["native_extras"](z,"r1",z[:3]))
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
assert len(hs0)==len(hr0)==28 and a["server_stream_roster"](hs0,hr0,fx0,ep0)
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
# duplicate allowed only exact 24 HTTP IDs then same 24 plus one genuine Blob.
nd=[];nr=[];ne=[];nn=[];rr=[]
for pn,ordinal,u,ncount in (("regular",1,document,1),("regular",2,actual_base+"/qa-peer.html",1),("held-positive",1,document,25)):
 frame_id=1;start=len(nr)+1;ts=start*10;prior=next((x for x in nd if x["page"]==pn and x["ordinal"]==ordinal-1),None)
 for j in range(ncount):nr.append(dict(page=pn,frameId=frame_id,documentOrdinal=ordinal,documentURL=u,navigationRequest=j==0,resourceType="document" if j==0 else "script" if j==ncount-1 and ncount==25 else "fetch",url=u if j==0 else "blob:"+actual_base+"/exact" if j==ncount-1 and ncount==25 else actual_base+"/source"+str(j),requestId=start+j))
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
for bad in (-1,True,2.5,None):
 z=copy.deepcopy(acts);z[0]["preparedMonotonicNs"]=bad;refuse(lambda:a["preaction_roster"](z));assert not b["exact_host_ns"](z);negative+=1
assert b["exact_host_ns"](acts)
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
# The exact held QA accepted duplicated valid-looking ray coordinates and
# unrelated mouse terminal events. These are controlled modeled receipts, not
# native Chromium evidence. Both current distinct validators must reject them.
roi=[28,28,33,33];rect=[120,80,1600,1200];good=[dict(point=[120+x+.5,80+y+.5],owned=True,node="Deck_plate") for y in range(28,33) for x in range(28,33)]
assert a["exact_roi_rays"](good,roi,rect,"Deck_plate") and b["independently_ordered_roi"](good,roi,rect,"Deck_plate")
for wrong in ([copy.deepcopy(good[0]) for _ in range(25)],good[::-1],good[:-1],good+[good[0]]):
 assert not a["exact_roi_rays"](wrong,roi,rect,"Deck_plate") and not b["independently_ordered_roi"](wrong,roi,rect,"Deck_plate");negative+=2
for k,v in (("point",[149.25,108.5]),("owned",1),("node",None)):
 wrong=copy.deepcopy(good);wrong[0][k]=v;assert not a["exact_roi_rays"](wrong,roi,rect,"Deck_plate") and not b["independently_ordered_roi"](wrong,roi,rect,"Deck_plate");negative+=2
for step_size in (.25,.5):
 center=[923.12345678,678.98765432];p0=[dict(point=list(struct.unpack("<2f",struct.pack("<2f",center[0]+x,center[1]+y))),owned=True,node="exact-source") for x in (-step_size,0,step_size) for y in (-step_size,0,step_size)]
 assert a["exact_offset_points"](p0,center,step_size) and b["independently_ordered_offsets"](p0,center,step_size)
 for wrong in ([copy.deepcopy(p0[0]) for _ in range(9)],p0[::-1],p0[:-1],p0+[p0[0]]):
  assert not a["exact_offset_points"](wrong,center,step_size) and not b["independently_ordered_offsets"](wrong,center,step_size);negative+=2
 wrong=copy.deepcopy(p0);wrong[4]["point"][0]+=.001;assert not a["exact_offset_points"](wrong,center,step_size) and not b["independently_ordered_offsets"](wrong,center,step_size);negative+=2
 wrong=copy.deepcopy(p0);wrong[0]["owned"]=1;assert not a["exact_offset_points"](wrong,center,step_size) and not b["independently_ordered_offsets"](wrong,center,step_size);negative+=2
def touchrow(k,id,primary,t,button=0,device="touch",target="instrument"):
 return dict(kind=k,id=id,primary=primary,trusted=True,type=device,target=target,button=button,buttons=int(k=="pointerdown"),nativeTime=t,observedTime=t+.25,ray=dict(owned=True))
def touchcase(rows):return dict(rows=rows,rawBefore="A",rawAfter="A",writesBefore=2,writesAfter=2,attemptsBefore=2,attemptsAfter=2,hitBefore="Passive documentary source",hitAfter="Passive documentary source")
mx=touchcase([touchrow("pointerdown",11,True,1),touchrow("pointerdown",12,False,2),touchrow("pointerup",11,True,3),touchrow("pointercancel",12,False,4,-1)])
cl=touchcase([touchrow("pointerdown",21,True,1),touchrow("pointercancel",21,True,2,-1)])
for q0,mixed in ((mx,True),(cl,False)):
 assert a["exact_touch_stream"](q0,mixed) and b["independently_typed_touch"](q0,mixed)
 for edits in ({"rawAfter":"B"},{"writesAfter":3},{"attemptsAfter":3},{"hitAfter":"Authored virtual cover"}):
  z=copy.deepcopy(q0);z.update(edits);assert not a["exact_touch_stream"](z,mixed) and not b["independently_typed_touch"](z,mixed);negative+=2
 for index,key,value in ((0,"type","mouse"),(0,"target","foreign"),(0,"trusted",False),(0,"primary",False),(0,"id",True),(0,"button",False),(0,"buttons",True),(0,"nativeTime",-1),(0,"observedTime",0),(len(q0["rows"])-1,"id",999),(len(q0["rows"])-1,"type","mouse"),(len(q0["rows"])-1,"primary",not q0["rows"][-1]["primary"]),(len(q0["rows"])-1,"kind","pointerdown")):
  z=copy.deepcopy(q0);z["rows"][index][key]=value;assert not a["exact_touch_stream"](z,mixed) and not b["independently_typed_touch"](z,mixed);negative+=2
 for rows0 in (q0["rows"][:-1],q0["rows"]+[q0["rows"][-1]],q0["rows"][1:]):
  z=touchcase(rows0);assert not a["exact_touch_stream"](z,mixed) and not b["independently_typed_touch"](z,mixed);negative+=2
# Exact two known reviewer counterexamples and a missing/mismatched terminal.
fake_mix=touchcase([touchrow("pointerdown",11,True,1,device="mouse",target="foreign"),touchrow("pointerdown",12,False,2,device="mouse",target="foreign")])
fake_cancel=touchcase([touchrow("pointercancel",99,True,1,device="mouse",target="foreign")])
for z,mixed in ((fake_mix,True),(fake_cancel,False)):
 assert not a["exact_touch_stream"](z,mixed) and not b["independently_typed_touch"](z,mixed);negative+=2
z=copy.deepcopy(mx);z["rows"][3]["id"]=11;assert not a["exact_touch_stream"](z,True) and not b["independently_typed_touch"](z,True);negative+=2
z=copy.deepcopy(cl);z["rows"][1]["kind"]="pointerup";z["rows"][1]["button"]=0;assert not a["exact_touch_stream"](z,False) and not b["independently_typed_touch"](z,False);negative+=2
# Actual source QA controlled synthetic probes before and during genuine
# down then single trusted release, no synthetic positive API.
browser_text=(q/"browser-qa.py").read_text();assert browser_text.count("guard_probe=True")==1 and "c.hasPointerCapture(id)" in browser_text and "fire(document,t,id" in browser_text and "p.mouse.down(button=" in browser_text and "p.mouse.up(button=" in browser_text
# Controlled prospective native-shaped capture receipt only, NOT an actual
# browser event. Both independently extracted gates reject altered ownership,
# ordering/coordinates/phase completeness/current raw/writer/geometry.
ident=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];point=[520,380];ray=dict(owned=True,rect=[120,80,800,600],camera=[[0,0,1],[0,0,0,1],1,ident],hit=dict(node="Cover_handle",sourceNode="Cover_handle",action=dict(type="cover",p=None),point=[0,0,0],distance=1))
base_counts=dict(reads=7,writes=0,attempts=0);scene=dict(sourceUUID="s",cameraUUID="cam",sceneUUID="scene",cover=dict(uuid="c",angle=0),rod=dict(uuid="r"),coverParts={"Cover_handle":dict(uuid="h")},canvasHeld=False,canvasVisible=True)
lock=[dict(name="bts.instrument.10-06.current.v1",mode="exclusive",clientId="actual-shaped-owner")]
ev=[]
for i,(kind,dx,btn,buttons) in enumerate((("pointerdown",0,0,1),("gotpointercapture",1,-1,1),("pointermove",1,-1,1),("lostpointercapture",2,-1,1),("pointermove",2,-1,1),("pointerup",2,0,0)),1):
 ev.append(dict(kind=kind,trusted=True,nativeTime=i*10,observedTime=i*10,x=point[0]+dx,y=point[1],target="instrument",pointerId=1,primary=True,button=btn,buttons=buttons,pointerType="mouse",ray=copy.deepcopy(ray),reads=7,writes=0,attempts=0,raw="same raw",targetNode="CANVAS",currentDocument=True,targetInstrument=True,sourceUUID="s",cameraUUID="cam",sceneUUID="scene"))
phases=[]
for name,n,captured,t in zip("beforeDown afterDown afterMove1 beforeRelease afterRelease afterMove2 beforeUp afterUp".split(),[0,1,3,3,3,5,5,6],[None,True,True,True,False,False,False,False],[1,11,31,32,33,51,52,61]):
 phases.append(dict(name=name,observedTime=t,native=copy.deepcopy(ev[:n]),counts=copy.deepcopy(base_counts),raw="same raw",authority="Exclusive writer lease",hit="unchanged",scene=copy.deepcopy(scene),camera=copy.deepcopy(ray["camera"]),sequence=1,hasCapture=captured,ray=copy.deepcopy(ray),held=copy.deepcopy(lock),rect=[120,80,800,600],backing=[800,600]))
projection=dict(name="Cover_handle",sourceUUID="s",nodeUUID="h",point=point,rect=[120,80,800,600],local=[0,0,0],world=[0,0,0],ndc=[0,0,0],worldMatrix=ident,projectionMatrix=ident,viewMatrix=ident,rows=[dict(point=[point[0]+dx,point[1]+dy],owned=True) for dx in (-.5,0,.5) for dy in (-.5,0,.5)])
proof=dict(complete=True,start=point,moves=[[521,380],[522,380]],projection=projection,phases=phases)
plain=lambda e:{k:v for k,v in e.items() if k not in ("targetNode","currentDocument","targetInstrument","sourceUUID","cameraUUID","sceneUUID")}
case=dict(point=[point,point],rawBefore="same raw",rawAfter="same raw",countsBefore=base_counts,countsBeforeGetter=base_counts,beforeHit="unchanged",afterHit="unchanged",body=dict(root="s",cover="c",rod="r"),native=[plain(e) for e in ev if e["kind"]!="gotpointercapture"],lostCapture=dict(id=1,event=plain(ev[3])))
gates=(a["exact_capture_phases"],b["independent_capture_proof"])
assert all(g(proof,case) for g in gates)
for path,value in ((["complete"],False),(["moves",0,0],520.25),(["phases",3,"hasCapture"],False),(["phases",4,"hasCapture"],True),(["phases",6,"native",3,"kind"],"pointerup"),(["phases",7,"native",1,"trusted"],False),(["phases",7,"native",1,"pointerId"],9),(["phases",7,"native",3,"targetInstrument"],False),(["phases",7,"native",3,"pointerType"],"pen"),(["phases",7,"native",3,"primary"],False),(["phases",7,"native",2,"x"],520.25),(["phases",7,"native",4,"x"],521),(["phases",7,"native",3,"observedTime"],69),(["phases",3,"observedTime"],19),(["phases",5,"raw"],"changed"),(["phases",5,"counts","attempts"],1),(["phases",5,"counts","writes"],1),(["phases",5,"authority"],"unknown"),(["phases",5,"held",0,"clientId"],"other"),(["phases",5,"scene","rod","uuid"],"other"),(["phases",5,"ray","camera",2],2),(["phases",5,"ray","hit","sourceNode"],"Cover_smoked_main"),(["projection","nodeUUID"],"other"),(["projection","rows",8,"point"],[519.5,379.5])):
 z=copy.deepcopy(proof);target=z
 for k in path[:-1]:target=target[k]
 target[path[-1]]=value;assert not any(g(z,case) for g in gates),path;negative+=1
for change in (dict(rawAfter="changed"),dict(afterHit="changed"),dict(body=dict(root="different",cover="c",rod="r"))):
 z=dict(case,**change);assert not any(g(proof,z) for g in gates);negative+=1
# Same malformed event copied consistently into every retained phase and
# ordinary stream / lost receipt; equality alone may not certify native data.
def changed_capture_event(index,edit):
 z=copy.deepcopy(proof);c=copy.deepcopy(case)
 for row in z["phases"]:
  if len(row["native"])>index:edit(row["native"][index])
 current=z["phases"][-1]["native"];c["native"]=[plain(e) for e in current if e["kind"]!="gotpointercapture"];c["lostCapture"]["event"]=plain(current[3])
 return z,c
for index in (1,3):
 for k,v in (("x","not native"),("y",None),("ray",None),("targetNode","DIV"),("sourceUUID","other"),("cameraUUID","other"),("sceneUUID","other"),("x",True),("y",False)):
  z,c=changed_capture_event(index,lambda e:e.__setitem__(k,v));assert not any(g(z,c) for g in gates),(index,k);negative+=1
 for k,v in (("owned","true"),("camera",None),("rect",[0,0,800,600]),("hit",dict(node="x",sourceNode="x",action=None,point=None,distance=1)),("hit",dict(node="x",sourceNode="x",action=None,point=[0,1,2],distance=-1))):
  z,c=changed_capture_event(index,lambda e:e["ray"].__setitem__(k,v));assert not any(g(z,c) for g in gates),(index,k);negative+=1
 # Native capture is target ownership, not hit-test. Truthfully typed outside
 # canvas coordinates and no nearest source hit may differ from motion.
 z,c=changed_capture_event(index,lambda e:e.update(x=-1,y=-1,buttons=0,ray=dict(e["ray"],owned=False,hit=None)));assert all(g(z,c) for g in gates)
for field,value in (("authority","No durable state recovered"),("authority","Writer refused"),("held",[dict(name="foreign-key",mode="exclusive",clientId="actual-shaped-owner")]),("held",[dict(name="bts.instrument.10-06.current.v1",mode="exclusive",clientId=123)])):
 z=copy.deepcopy(proof)
 for row in z["phases"]:row[field]=value
 assert not any(g(z,case) for g in gates),(field,value);negative+=1
# SVG property differs from HTML hidden. Check exact actual-observer expressions
# and typed visible/hidden receipts in both extracted independent validators.
bt=(q/"browser-qa.py").read_text()
assert bt.count("chartHidden:id('#interval-diagram').hasAttribute('hidden')")==1 and bt.count("chartHidden:document.querySelector('#interval-diagram').hasAttribute('hidden')")==1 and "chartHidden:id('#interval-diagram').hidden" not in bt and "chartHidden:document.querySelector('#interval-diagram').hidden" not in bt
assert bt.count("chartChildren:")==2 and bt.count("chartDisplay:")==2 and bt.count("chartBox:")==2 and bt.count("chartText:")==2 and "weight:style.fontWeight" in bt
svg_hidden=dict(chartHidden=True,chartDisplay="none",chartChildren=0,chartBox=[0,0],chartText=[])
svg_visible=dict(chartHidden=False,chartDisplay="block",chartChildren=21,chartBox=[627.3125,205.09375],chartText=["Dry interval geometry","mm","−80","−40","0","40","80","Solid drawing","Fictional bands","Interval overlap"])
svg_gates=(a["exact_svg_visibility"],b["independently_visible_svg"])
assert all(g(svg_hidden,False) and g(svg_visible,True) and not g(svg_hidden,True) and not g(svg_visible,False) for g in svg_gates)
for witness,visible in ((svg_hidden,False),(svg_visible,True)):
 for field,value in (("chartHidden",None),("chartHidden",1),("chartHidden","true"),("chartChildren",False),("chartChildren","0"),("chartDisplay",None),("chartDisplay",""),("chartText",None),("chartText",""),("chartHidden",not witness["chartHidden"]),("chartDisplay","none" if visible else "inline"),("chartChildren",20 if visible else 1),("chartText",["wrong visible data"])):
  z=dict(witness,**{field:value});assert not any(g(z,visible) for g in svg_gates),(visible,field,value);negative+=1
 for field in witness:
  z=dict(witness);del z[field];assert not any(g(z,visible) for g in svg_gates);negative+=1
# The exact original station stylesheet specifies svg display:block and
# global [hidden] display:none!important. A visible string alone is not proof.
css=(public/"equipment-prototypes/10-06/current/station.css").read_text();assert "svg{display:block;width:100%" in css and "[hidden]{display:none!important}" in css
for witness,visible in ((svg_hidden,False),(svg_visible,True)):
 for value in ("garbage"," ","hidden","inline","contents","block " if visible else "none ",True,[],1):
  z=dict(witness,chartDisplay=value);assert not any(g(z,visible) for g in svg_gates);negative+=1
 for value in (None,[],[0],[1,2,3],["0",0],[True,False],[float("nan"),0],[0,float("inf")],[-1,1]):
  z=dict(witness,chartBox=value);assert not any(g(z,visible) for g in svg_gates);negative+=1
 for value in ([[0,0],[1,0],[0,1],[-1,205]] if visible else [[1,0],[0,1],[1,1],[0,-1]]):
  z=dict(witness,chartBox=value);assert not any(g(z,visible) for g in svg_gates);negative+=1
assert all(g(dict(svg_visible,chartBox=[1e-3,1e-3]),True) and g(dict(svg_hidden,chartBox=[0.0,-0.0]),False) for g in svg_gates)
# Actual original source renderer (modeled DOM, not native browser) exactly
# provides the nominal21 children and source text, only 5 bold style attrs.
svgjs="""import {pathToFileURL} from 'node:url';import fs from 'node:fs';const root=process.argv[1],{renderIntervalDiagram}=await import(pathToFileURL(root+'/equipment-prototypes/10-06/current/diagram.mjs'));class SVG{constructor(tag){this.tag=tag;this.attributes={};this.children=[];this.textContent=''}setAttribute(k,v){this.attributes[k]=v}append(e){this.children.push(e)}replaceChildren(){this.children=[]}};globalThis.document={createElementNS:(ns,tag)=>new SVG(tag)};const svg=new SVG('svg'),archive=JSON.parse(fs.readFileSync(root+'/equipment/10-06/example-fit.json'));if(!renderIntervalDiagram(svg,archive.geometry,627))throw Error('render');console.log(JSON.stringify({n:svg.children.length,text:svg.children.filter(e=>e.tag==='text').map(e=>e.textContent),bold:svg.children.filter(e=>e.attributes.style==='font-weight:700').map(e=>e.textContent)}))"""
svg_model=json.loads(subprocess.check_output(["node","--input-type=module","-e",svgjs,str(public.resolve())]));assert svg_model==dict(n=21,text=svg_visible["chartText"],bold=["−80","−40","0","40","80"])
# Actual historical narrow-dark rect and PNG size retained; the old width
# tolerance is not accepted as a substitute for exact enclosing absolute edges.
for rect,scroll,png,edges in (
 ([26.109375,296.984375,337.78125,250.578125],[0,0],[338,252],[26,296,364,548]),
 ([60.1875,367.78125,627.3125,345.171875],[0,1200],[628,346],[60,1567,688,1913]),
 ([10,20,300,210],[0,15],[300,210],[10,35,310,245]),
 ([.5,.75,300,210],[0,0],[301,211],[0,0,301,211])):
 c=dict(rect=rect,scroll=scroll,pageOffset=scroll,visualScale=1,dpr=1);assert a["chart_clip"](c,c)==edges
 row=dict(rect=rect,captureBefore=c,captureAfter=copy.deepcopy(c),absoluteClipEdges=edges,png=dict(width=png[0],height=png[1]));assert b["exact_chart_clip"](row)
 for field in ("width","height"):
  z=copy.deepcopy(row);z["png"][field]-=1;assert not b["exact_chart_clip"](z);negative+=1
 z=copy.deepcopy(row);z["absoluteClipEdges"][0]+=1;assert not b["exact_chart_clip"](z);negative+=1
 for k,v in (("dpr",2),("visualScale",.9),("pageOffset",[1,2]),("scroll",[4,5]),("rect",[10,20,1,1])):
  changed=copy.deepcopy(c);changed[k]=v
  assert a["chart_clip"](c,changed) is None
  z=copy.deepcopy(row);z["captureAfter"]=changed;assert not b["exact_chart_clip"](z);negative+=1
 assert a["chart_clip"](dict(c,dpr=2),dict(c,dpr=2)) is None;negative+=1
# Exact original source binary and fixed-pose CPU projection independently replay
# the actual checker. This is not native Chromium evidence.
cpu_js="import {pathToFileURL} from 'node:url';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';const p=process.argv[1],{T,makeGeometry,sourceCheck,createRod,applyDryGeometry,POSES,visible}=await import(pathToFileURL(p+'/equipment-prototypes/10-06/current/rig.mjs'));const ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),g=makeGeometry(ab(fs.readFileSync(p+'/equipment/10-06/p1000.glb'))),h=makeGeometry(ab(gunzipSync(fs.readFileSync(p+'/simulations/crystal-palace/working-models/10-06.glb.gz'))),true),src=sourceCheck(g,h),rod=createRod(),result=[];\nfor(const open of [false,true])for(const [n,p] of Object.entries(POSES)){if(n==='gauge'&&!open)continue;applyDryGeometry(src,rod,{settings:{coverOpen:open,centerMm:0,lengthMm:120,diameterMm:6},checkRevision:open?2:null},p.mode);g.root.visible=p.mode!=='historical';h.root.visible=p.mode==='historical';const c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width/(2*4/3),-p.width/(2*4/3),.0002,14);c.position.fromArray(p.eye);c.lookAt(...p.target);c.updateMatrixWorld(true);const roots=p.mode==='historical'?h.root:g.root,rows=[];roots.traverse(o=>{if(!o.isMesh||!visible(o))return;const a=o.geometry.attributes.position,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.count;i++){const v=c.position.clone().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c),q=[120+(v.x+1)*800,80+(1-v.y)*600,v.z];for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],q[k]);hi[k]=Math.max(hi[k],q[k])}}rows.push({node:o.name,sourceIndex:o.userData.sourceNodeIndex,originalName:o.userData.originalNodeName,worldMatrix:o.matrixWorld.elements.slice(),count:a.count,lo,hi})});\nconst roi=n==='gauge'||n==='fascia'?[28,28]:[1528,28],owners=[];for(let y=roi[1];y<roi[1]+5;y++)for(let x=roi[0];x<roi[0]+5;x++){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x+.5)/1600-1,1-2*(y+.5)/1200),c);owners.push(ray.intersectObjects([g.root,h.root,rod],true).find(q=>visible(q.object))?.object.name??null)}result.push({pose:n,open,owners,projection:{view:c.matrixWorldInverse.elements.slice(),projection:c.projectionMatrix.elements.slice()},rows})};console.log(JSON.stringify(result));"
cpu=json.loads(subprocess.check_output(["node","--input-type=module","-e",cpu_js,str(public.resolve())]))
vg=namespace(q/"evidence-check.py",{"matrix_point","source_positions","source_bounds_exact"})
direct=(public/"equipment/10-06/p1000.glb").read_bytes();historic=gzip.decompress((public/"simulations/crystal-palace/working-models/10-06.glb.gz").read_bytes())
verts=meshes=0
for v in cpu:
 binary=historic if v["pose"].startswith("archived") else direct
 assert len(v["owners"])==25 and all(x==("Deck_plate" if v["pose"]=="gauge" else None) for x in v["owners"])
 for row in v["rows"]:
  lo,hi=vg["source_bounds_exact"](binary,row,v["projection"]);assert lo==row["lo"] and hi==row["hi"] and lo[0]<hi[0] and lo[1]<hi[1]
  verts+=row["count"];meshes+=1
assert (len(cpu),meshes,verts)==(15,1039,666940)
# Real original source pointer/rod center projection shape via exact pinned
# source CPU, no native-ray observation or native trust claim from this fixture.
projection_js="import {pathToFileURL} from 'node:url';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';const root=process.argv[1],{T,makeGeometry,sourceCheck,createRod,applyDryGeometry,POSES}=await import(pathToFileURL(root+'/equipment-prototypes/10-06/current/rig.mjs'));const ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),g=makeGeometry(ab(fs.readFileSync(root+'/equipment/10-06/p1000.glb'))),h=makeGeometry(ab(gunzipSync(fs.readFileSync(root+'/simulations/crystal-palace/working-models/10-06.glb.gz'))),true),parts=sourceCheck(g,h),rod=createRod();const rows=[];\nfor(const [pose,open,checked,n,l] of [['overview',false,false,'Cover_handle',[0,0,0]],['overview',false,false,'Dry_band_left',[0,.0015,.010]],['gauge',true,false,'Dry_band_left',[0,.0015,.010]],['gauge',true,true,'Dry_band_right',[0,.0015,.010]],['overview',true,true,'Cover_front_rail',[.18,.009,.006]],['fascia',false,false,'Static_dial',[0,0,0]],['donor',false,false,'Cover_handle',[0,0,0]],['gauge',true,true,rod.name,[0,0,0]]]){const p=POSES[pose];applyDryGeometry(parts,rod,{settings:{coverOpen:open,lengthMm:120,diameterMm:6,centerMm:0},checkRevision:checked?2:null},p.mode);const c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width/(2*4/3),-p.width/(2*4/3),.0002,14);c.position.fromArray(p.eye);c.lookAt(...p.target);c.updateMatrixWorld(true);const o=n===rod.name?rod:g.get(n),world=o.localToWorld(new T.Vector3(...l)),ndc=world.clone().project(c),width=n===rod.name?1600:800,height=n===rod.name?1200:600,point=[120+(ndc.x+1)*width/2,80+(1-ndc.y)*height/2],step=n===rod.name?.25:.5;rows.push({name:n,local:l,world:world.toArray(),worldMatrix:o.matrixWorld.elements.slice(),view:c.matrixWorldInverse.elements.slice(),projection:c.projectionMatrix.elements.slice(),ndc:ndc.toArray(),point,width,height,step,rays:[-step,0,step].flatMap(x=>[-step,0,step].map(y=>({point:[Math.fround(point[0]+x),Math.fround(point[1]+y)],owned:true})))})}\nconsole.log(JSON.stringify(rows));"
point_cpu=json.loads(subprocess.check_output(["node","--input-type=module","-e",projection_js,str(public.resolve())]));assert len(point_cpu)==8
for v in point_cpu:
 world=vg["matrix_point"](v["worldMatrix"],v["local"]);ndc=vg["matrix_point"](v["projection"],vg["matrix_point"](v["view"],world));expected=[120+(ndc[0]+1)*v["width"]/2,80+(1-ndc[1])*v["height"]/2];assert world==v["world"] and ndc==v["ndc"] and expected==v["point"] and a["exact_offset_points"](v["rays"],expected,v["step"]) and b["independently_ordered_offsets"](v["rays"],expected,v["step"])

first_cpu=cpu[0];first_mesh=first_cpu["rows"][0];z=copy.deepcopy(first_mesh);z["sourceIndex"]=10000;refuse(lambda:vg["source_bounds_exact"](direct,z,first_cpu["projection"]))
z=copy.deepcopy(first_mesh);z["worldMatrix"][12]+=.01;assert vg["source_bounds_exact"](direct,z,first_cpu["projection"])!=(first_mesh["lo"],first_mesh["hi"]);negative+=1
# Actual local post-replay code accepts exact canonical derived fixtures,
# not actual browser evidence; reject a same-length changed complete report.
fixture_rows=json.loads(subprocess.check_output(["node",str(q/"canonical-current.mjs")]))
assert len(fixture_rows)==12
post_dir=Path(scratch.name)/"modeled-post";post_dir.mkdir();post_rows=[]
for v in fixture_rows:
 e=json.loads(v["raw"]);diag=json.loads(v["diagnostic"]);name=v["name"];file_name=name+"-diag.json";(post_dir/file_name).write_text(v["diagnostic"])
 post_rows.append(dict(name=name,raw=v["raw"],savedRaw=v["raw"],state=e["state"],diagnosticFile=file_name,capture=diag["record"] is not None))
post_file=post_dir/"raw-rows.json";post_file.write_text(json.dumps(post_rows));post_cmd=["node",str(q/"post-replay.mjs"),str(post_file)];actual_post=json.loads(subprocess.check_output(post_cmd));assert len(actual_post)==12 and all(v["canonicalInputOnly"] for v in actual_post)
bad_file=post_dir/"nominal-diag.json";good=bad_file.read_text();bad=json.loads(good);bad["record"]["geometry"]["overlapMm"][0]=13;bad_file.write_text(json.dumps(bad,separators=(",",":")));r=subprocess.run(post_cmd,capture_output=True);assert r.returncode!=0 and b"Exact original interval diagnostic mismatch nominal" in r.stderr;negative+=1;bad_file.write_text(good)
# Exact authored cap construction is independently replayable by original
# current reducer. The last reserved cover close is the only added event.
fixture_env=namespace(q/"browser-qa.py",{"append_fixture"});raw=fixture_rows[0]["raw"];raw=fixture_env["append_fixture"](raw,"cover")
for i in range(1,127):raw=fixture_env["append_fixture"](raw,"set",["centerMm",1 if i%2 else 0])
cap=post_dir/"cap.json";cap.write_text(raw)
code="""import fs from 'node:fs';import {pathToFileURL} from 'node:url';const p=process.argv[1],M=await import(pathToFileURL(p+'/equipment/10-06/dry-gauges.mjs')),S=await import(pathToFileURL(p+'/equipment-prototypes/10-06/current/state.mjs')),read=n=>JSON.parse(fs.readFileSync(p+'/equipment/10-06/'+n)),m=S.makeStation(M,read('example-fit.json'),read('vr.json')),raw=fs.readFileSync(process.argv[2],'utf8'),e=m.parse(raw);if(JSON.stringify(e)!==raw||e.state.revision!==127||!e.state.settings.coverOpen||m.canAct(e,'check')||!m.canAct(e,'cover'))throw Error('Cap mismatch');const x=m.append(e,'cover');if(x.state.revision!==128||x.state.settings.coverOpen||m.canAct(x,'cover'))throw Error('Terminal reserve mismatch');console.log('exact cap')"""
assert subprocess.check_output(["node","--input-type=module","-e",code,str(public.resolve()),str(cap)]).strip()==b"exact cap"
assert len(rows)==25 and len({v["path"] for v in rows})==25
# No mutable top-level verifier list shadow by per-record request; no source
# interception route, no fabricated network idle, compile every executable.
import symtable
for name in ("browser-qa.py","evidence-check.py"):
 src=(q/name).read_text();compile(src,name,"exec");tree=ast.parse(src)
 if name=="browser-qa.py":assert not any(isinstance(x,ast.Call) and isinstance(x.func,ast.Attribute) and x.func.attr=="route" for x in ast.walk(tree))
 else:
  class TopStores(ast.NodeVisitor):
   def __init__(self):self.rows=[]
   def visit_FunctionDef(self,n):pass
   def visit_AsyncFunctionDef(self,n):pass
   def visit_ClassDef(self,n):pass
   def visit_Name(self,n):
    if isinstance(n.ctx,ast.Store):self.rows.append(n.id)
  stores=TopStores();stores.visit(tree)
  for roster_name in ("pw_requests","nav","native","docs","actions","metrics","pointers","motions","raws","chart_rows","server","starts","modules","icons","expected_http","lifecycle","crecs","cdp","screens","peers","theme","departures","body_by_id","files","invalid","neg","direct","history","ink"):
   assert stores.rows.count(roster_name)==1,(roster_name,stores.rows.count(roster_name))
  for roster_name in ("pw_requests","nav"):
   writes=[n for n in ast.walk(tree) if isinstance(n,ast.Name) and n.id==roster_name and isinstance(n.ctx,ast.Store)];assert len(writes)==1
  assert sum(isinstance(n,ast.Name) and n.id=="module_nav" and isinstance(n.ctx,ast.Store) for n in ast.walk(tree))==1
print(json.dumps(dict(scope="actual loopback exact MIME/source fixture and controlled QA validator tests; no actual browser/CDP",routes=rows,automaticIconHTTP=icon_http,negative=negative,cdpAndPoisonProspective=True,realCompletedStreams=len(hr0),realConcurrentSecondOrdinalRefusal=True,modeledExactDocumentReciprocal=True,modeledExactHostActionRoster=len(acts),independentHostBindingAdverse=True,exactCPUOriginalGeometry=dict(poses=len(cpu),meshes=meshes,vertices=verts,exact=True),nativeDiagramClipModeled=True,exactLocalDerivedPostRows=len(actual_post),exactLocalCapReserve=True,orderedNativeRayReceiptModeled=True,pairedNativeTouchReceiptModeled=True,exactNativeCapturePhasesModeled=True,exactSVGTypedVisibilityModeled=True,exactSVGNominalSourceChildren=svg_model["n"],exactOriginalPointerRodProjectionCPU=len(point_cpu)),indent=2))
