"""Local deterministic QA harness contract tests; not actual Chromium evidence."""
import ast,hashlib,json,sys,urllib.request,threading,tempfile,copy,base64,subprocess,math,time,concurrent.futures,struct,gzip
from pathlib import Path
from PIL import Image,ImageStat,ImageDraw
from io import BytesIO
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
 env=dict(__builtins__=__builtins__,entry="/equipment-prototypes/10-10/current/index.html",base="http://127.0.0.1:13999",SimpleHTTPRequestHandler=SimpleHTTPRequestHandler,HTTPRedirectHandler=HTTPRedirectHandler,hashlib=hashlib,Path=Path,base64=base64,urlsplit=urlsplit,math=math,time=time,json=json,struct=struct,gzip=gzip,Image=Image,ImageStat=ImageStat,ImageDraw=ImageDraw,lock=threading.Lock(),out=out,prov=lambda x:None,dist=public,fixture_arm=None,fixture_receipts=[],fixture_epochs=[],http_rows=[],http_starts=[])
 exec(compile(ast.Module(body=found,type_ignores=[]),str(file),"exec"),env);return env
names={"chart_clip","FAVICON","FAVICON_MIME","FAVICON_BYTES","FAVICON_SHA","cdp_auto_icon","match_icon_server","exact_icon_body","cdp_icon_roster","ORBIT","ORBIT_RAW","ORBIT_STRIPPED","CONDITIONAL","UTF8_TEXT_ROUTES","BINARY_MIMES","MIMES","DEPARTURE_ROUTES","SOLVER_PATH","SOLVER_SHA","SOLVER_BYTES","sha","Quiet","typed_native","cdp_header","CDP_HEADERS","cdp_pair","cdp_module","cdp_module_roster","verified_initiator_frame","native_source_headers","exact_poison","native_transport_timing","native_extras","native_phase_proof","expected_native_bytes","server_body_match","server_body_candidates","typed_request_fields","icon_server_candidates","completed_server","reserve_http","finish_http","arm_fixture","disarm_fixture","_log_locked","save","server_stream_roster","document_roster","doc_key","expected_preactions","preaction_roster","typed_host_times","finite_pair","exact_roi_rays","exact_offset_points","native_event_times","exact_touch_stream","capture_event_shape","exact_capture_phases","exact_svg_visibility","texture_correspondence","gesture_action","exact_writer_bracket","exact_native_gesture","resize_capture_rects","mesh_owner_matches","historical_frame_bound","FOOTER_TEXT","footer_pixels"}
a=namespace(q/"browser-qa.py",names);b=namespace(q/"evidence-check.py",{"exact_icon_gesture","exact_icon_request_headers","ENTRY","SOLVER","SOLVER_SHA","ORBIT","ORBIT_RAW","ORBIT_STRIPPED","CONDITIONAL","MIMES","exact_host_ns","valid_css_point","independently_ordered_roi","independently_ordered_offsets","independent_event_times","independently_typed_touch","matrix_point","independently_visible_svg","hdr","headers","check_cdp_transport","independent_texture_correspondence","verify_texture_receipt","exact_encoded_crop","sha","independent_mesh_owner_matches","independent_historical_frame_bound","independent_gesture_action","independent_writer_bracket","independent_gesture_shape","independent_resize_capture_rects","independent_native_gesture","FOOTER_TEXT","independent_footer_pixels"})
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
document=actual_base+"/equipment-prototypes/10-10/current/index.html";source_url=actual_base+a["SOLVER_PATH"];frame="cdp-frame";loader="cdp-loader"
source_headers={"Content-Type":"text/javascript; charset=utf-8","Content-Length":str(len(solver)),"Cache-Control":"no-store, max-age=0"}
pw=[dict(path=a["SOLVER_PATH"],url=source_url,resourceType="fetch",method="GET",status=200,responseHeaders={k.lower():v for k,v in source_headers.items()},requestHeaders={},requestId=99)]
def event(kind,record,seq):return dict(page="static",event=kind,sequence=seq,observedNs=seq*1000,record=record)
events=[event("Network.requestWillBeSent",dict(requestId="r1",frameId=frame,loaderId=loader,documentURL=document,type="Fetch",request=dict(url=source_url,method="GET",headers={}),initiator={"type":"script","stack":{"callFrames":[{"url":actual_base+"/equipment-prototypes/10-10/current/session.mjs"}]}}),1),event("Network.responseReceived",dict(requestId="r1",loaderId=loader,type="Fetch",response=dict(url=source_url,status=200,headers=source_headers)),2),event("Network.loadingFinished",dict(requestId="r1"),3)]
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
network=[event("Network.requestWillBeSent",dict(requestId="blob1",frameId=frame,loaderId=loader,documentURL=document,type="Script",request=dict(url=bu,method="GET",headers={})),3),event("Network.responseReceived",dict(requestId="blob1",frameId=frame,loaderId=loader,type="Script",response=dict(url=bu,status=200,headers={"Content-Type":"text/javascript"})),4),event("Network.loadingFinished",dict(requestId="blob1"),5)]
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
expected_frame=dict(url=actual_base+"/equipment-prototypes/10-10/current/session.mjs",functionName="verified")
assert a["verified_initiator_frame"]({"stack":{"callFrames":[expected_frame]}},actual_base)==expected_frame
assert a["verified_initiator_frame"]({"stack":{"callFrames":[],"parent":{"callFrames":[expected_frame]}}},actual_base)==expected_frame
for f in ({**expected_frame,"url":"https://bad.invalid"+expected_frame["url"]},{**expected_frame,"url":expected_frame["url"]+"?wrong"},{**expected_frame,"functionName":"other"},{**expected_frame,"url":actual_base+"/other","note":expected_frame["url"]}):
 assert a["verified_initiator_frame"]({"stack":{"callFrames":[f]}},actual_base) is None;negative+=1
# Exact same native original body observed; actual fixture must be exact first byte XOR.
mutated=bytes([solver[0]^1])+solver[1:];assert len(solver)==5429 and hashlib.sha256(solver).hexdigest()==a["SOLVER_SHA"]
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
z=copy.deepcopy(events);z[-1]["record"]["headers"]["Content-Range"]="bytes 0-1/5429";refuse(lambda:a["native_extras"](z,"r1",z[:3]))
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
 for edits in ({"rawAfter":"B"},{"writesAfter":3},{"attemptsAfter":3},{"hitAfter":"Authored local cutaway"}):
  z=copy.deepcopy(q0);z.update(edits);assert not a["exact_touch_stream"](z,mixed) and not b["independently_typed_touch"](z,mixed);negative+=2
 for index,key,value in ((0,"type","mouse"),(0,"target","foreign"),(0,"trusted",False),(0,"primary",False),(0,"id",True),(0,"button",False),(0,"buttons",True),(0,"nativeTime",-1),(0,"observedTime",0),(len(q0["rows"])-1,"id",999),(len(q0["rows"])-1,"type","mouse"),(len(q0["rows"])-1,"primary",not q0["rows"][-1]["primary"]),(len(q0["rows"])-1,"kind","pointerdown")):
  z=copy.deepcopy(q0);z["rows"][index][key]=value;assert not a["exact_touch_stream"](z,mixed) and not b["independently_typed_touch"](z,mixed);negative+=2
 for rows0 in (q0["rows"][:-1],q0["rows"]+[q0["rows"][-1]],q0["rows"][1:]):
  z=touchcase(rows0);assert not a["exact_touch_stream"](z,mixed) and not b["independently_typed_touch"](z,mixed);negative+=2
for alias in ("referer","sec-fetch-dest","sec-fetch-mode","sec-fetch-site"):
 z=copy.deepcopy(events);z[0]["record"]["request"]["headers"]={alias:"one",alias.upper():"two"};refuse(lambda:a["cdp_pair"](z,frame,loader,document,pw))
z=copy.deepcopy(events);z[0]["record"]["request"]["headers"]={"Referer":"https://foreign.invalid/"};refuse(lambda:a["cdp_pair"](z,frame,loader,document,pw))
# Distinct actual known SVG attributes and typed visible/hidden boxes; no synthetic native outcome claim.
visible=dict(chartHidden=False,chartChildren=47,chartDisplay="block",chartBox=[251.5,280],chartText=["Original counter replay","A · 0–15 mV","B · 100–115 mV","1000","1008","1015","Original sample counter","Marker 1010 · 0.010 s"])
hidden=dict(chartHidden=True,chartChildren=0,chartDisplay="none",chartBox=[0,0],chartText=[])
for q0,flag in ((visible,True),(hidden,False)):
 assert a["exact_svg_visibility"](q0,flag) and b["independently_visible_svg"](q0,flag)
 for k,v in (("chartHidden",1),("chartChildren",True),("chartDisplay","inline"),("chartDisplay"," hidden "),("chartBox",[None,1]),("chartBox",[0,1]) if flag else ("chartBox",[1,1]),("chartText",["wrong"])):
  z=copy.deepcopy(q0);z[k]=v;assert not a["exact_svg_visibility"](z,flag) and not b["independently_visible_svg"](z,flag);negative+=2
# Exact independent immutable source CPU: no browser source/pose evidence inferred.
geom=namespace(q/"evidence-check.py",{"matrix_point","gltf","mul","trs","worlds","acc","triangles","cross","dot","sub","ray_nearest","closevec","project_point","verify_native_ray","exact_source_roster"})
src=(public/"equipment/10-10/open-ephys-gen3-display.glb").read_bytes();historic=gzip.decompress((public/"simulations/crystal-palace/working-models/10-10.glb.gz").read_bytes());D,DB=geom["gltf"](src);H,HB=geom["gltf"](historic);DW=geom["worlds"](D,[0,0,0]);HW=geom["worlds"](H,[0,-.928,.565])
DT=geom["triangles"](D,DB,DW);HT=geom["triangles"](H,HB,HW);geom.update(DT=DT,HT=HT,D=D,DW=DW,H=H,HW=HW);assert len(DT)==6744 and len(HT)==86670 and len(DW)==103 and len(HW)==143 and all(len(v["matrix"])==16 for v in H["nodes"])
repo=public.parent
js="""import fs from 'node:fs';import z from 'node:zlib';import * as R from './public/equipment-prototypes/10-10/current/rig.mjs';const b=fs.readFileSync('public/equipment/10-10/open-ephys-gen3-display.glb'),h=z.gunzipSync(fs.readFileSync('public/simulations/crystal-palace/working-models/10-10.glb.gz')),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),g=R.makeGeometry(ab(b)),old=R.makeGeometry(ab(h),true),src=R.sourceCheck(g,old),T=R.T,rows=[];for(const [n,node,l] of [['overview','Top_shell_overlay',[0,.5,0]],['tag','Synthetic_demo_tag',[0,.5,0]],['front','Aux_1_rim',[0,.5,.5]],['rear','Rear_USB_shell',[0,.5,-.5]]]){const p=R.POSES[n],c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width/(2*4/3),-p.width/(2*4/3),.0002,14);c.position.fromArray(p.eye);c.lookAt(...p.target);c.updateMatrixWorld(true);let o=g.get(node),v=o.localToWorld(new T.Vector3(...l)).project(c),x=(v.x+1)*400,y=(1-v.y)*300,ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(v.x,v.y),c);const pts=[];for(const dx of [-.5,0,.5,1,2])for(const dy of [-.5,0,.5]){const q=[120+x+dx,80+y+dy];for(const xy of [q,q.map(Math.fround)])if(!pts.some(v=>v[0]===xy[0]&&v[1]===xy[1]))pts.push(xy)}const samples=pts.map(point=>{const rr=new T.Raycaster();rr.setFromCamera(new T.Vector2(2*(point[0]-120)/800-1,1-2*(point[1]-80)/600),c);return {point,hit:R.firstHit(rr,g,[],true),origin:rr.ray.origin.toArray(),direction:rr.ray.direction.toArray()}});rows.push({node,x,y,camera:[c.position.toArray(),c.quaternion.toArray(),c.zoom,c.projectionMatrix.elements.slice()],hit:R.firstHit(ray,g,[],true),samples})}const p=R.POSES.historyDisplay,c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width/(2*4/3),-p.width/(2*4/3),.0002,14);c.position.fromArray(p.eye);c.lookAt(...p.target);c.updateMatrixWorld(true);const roster=(x)=>x.nodes.filter(o=>o.isMesh).map(o=>({uuid:o.uuid,index:o.userData.sourceNodeIndex,originalName:o.userData.originalNodeName,nodeName:o.name,rootUUID:x.root.uuid,world:o.matrixWorld.elements.slice()})).sort((a,b)=>a.index-b.index);const screen=old.nodes[142],ps=screen.geometry.attributes.position,uv=screen.geometry.attributes.uv,vertices=Array.from({length:ps.count},(_,i)=>{const w=c.position.clone().fromBufferAttribute(ps,i).applyMatrix4(screen.matrixWorld),v=w.clone().project(c);return {world:w.toArray(),uv:[uv.getX(i),uv.getY(i)],pixel:[120+(v.x+1)*800,80+(1-v.y)*600,v.z]}}),hc=[Math.ceil(Math.min(...vertices.map(v=>v.pixel[0]))-120),Math.ceil(Math.min(...vertices.map(v=>v.pixel[1]))-80),Math.floor(Math.max(...vertices.map(v=>v.pixel[0]))-120),Math.floor(Math.max(...vertices.map(v=>v.pixel[1]))-80)],hr=roster(old),historicalRays=[.2,.5,.8].flatMap(u=>[.2,.5,.8].map(v=>{const point=[120+hc[0]+(hc[2]-hc[0])*u,80+hc[1]+(hc[3]-hc[1])*v],ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(point[0]-120)/1600-1,1-2*(point[1]-80)/1200),c);const hit=R.firstHit(ray,{root:old.root},[],false),owner=hr.find(o=>o.uuid===hit?.uuid);return {point,owned:true,hit,owner,rect:[120,80,1600,1200],camera:[c.position.toArray(),c.quaternion.toArray(),c.zoom,c.projectionMatrix.elements.slice()],rayOrigin:ray.ray.origin.toArray(),rayDirection:ray.ray.direction.toArray(),sourceUUID:g.root.uuid,historyUUID:old.root.uuid}}));console.log(JSON.stringify({rows,sourceUUID:g.root.uuid,historyUUID:old.root.uuid,directRoster:roster(g),historicalRoster:hr,historyCamera:[c.position.toArray(),c.quaternion.toArray(),c.zoom,c.projectionMatrix.elements.slice()],historyWorld:c.matrixWorld.elements,historyView:c.matrixWorldInverse.elements,historyVertices:vertices,historyCrop:hc,historicalRays,matrices:old.nodes.map(o=>({matrix:o.matrix.elements,world:o.matrixWorld.elements,auto:o.matrixAutoUpdate}))}))"""
cpu=json.loads(subprocess.check_output(["node","--input-type=module","-e",js],cwd=repo));assert len(cpu["matrices"])==143
for i,v in enumerate(cpu["matrices"]):assert v["matrix"]==H["nodes"][i]["matrix"] and not v["auto"] and geom["closevec"](v["world"],HW[i][0],1e-12)
for v in cpu["rows"]:
 best=geom["ray_nearest"](v["camera"],[0,0,800,600],[v["x"],v["y"]]);assert best[2]==v["node"]==v["hit"]["sourceNode"] and abs(best[0]-v["hit"]["distance"])<1e-6
 assert geom["ray_nearest"](v["camera"],[0,0,800,600],[0,0]) is None or geom["ray_nearest"](v["camera"],[0,0,800,600],[0,0])[2]!=v["node"];negative+=1
# Absolute enclosing chart clipping, not width tolerance or internal SVG view dimensions.
cap=dict(rect=[30.15,296.15625,337.75,250.578125],scroll=[0,0],pageOffset=[0,0],visualScale=1,dpr=1);assert a["chart_clip"](cap,cap)==[30,296,368,547]
z=copy.deepcopy(cap);z["dpr"]=2;assert a["chart_clip"](z,z) is None;negative+=1
# Static source replay in exact runtime; test local file row diagnostic mutation cannot pass post replay.
canon=json.loads(subprocess.check_output(["node","scripts/equipment-models/10-10/canonical-current.mjs"],cwd=repo));folder=Path(scratch.name)/"post";folder.mkdir();actual=[]
for n,row in enumerate(canon):
 d=json.loads(row["derived"]);name=str(n)+".json";(folder/name).write_text(row["derived"]);actual.append(dict(name=str(n),raw=row["raw"],savedRaw=row["raw"],state=json.loads(row["raw"])["state"],capture=d["record"] is not None,diagnosticFile=name))
f=folder/"browser-raw-rows.json";f.write_text(json.dumps(actual));cmd=["node","scripts/equipment-models/10-10/post-replay.mjs",str(f)];result=json.loads(subprocess.check_output(cmd,cwd=repo));assert len(result)==12
bad=folder/"1.json";before=bad.read_text();d=json.loads(before);d["record"]["samples"][10]["valuesMv"][0]=11;bad.write_text(json.dumps(d));assert subprocess.run(cmd,cwd=repo,capture_output=True).returncode!=0;negative+=1;bad.write_text(before)
# All published scripts parsed; critical native evidence accumulators cannot be rebound in top-level scopes.
for name in ("browser-qa.py","evidence-check.py","qa-static-selftest.py"):
 tree=ast.parse((q/name).read_text());compile(tree,name,"exec")
 if name=="evidence-check.py":
  class Top(ast.NodeVisitor):
   def __init__(self):self.names=[]
   def visit_FunctionDef(self,n):pass
   def visit_ClassDef(self,n):pass
   def visit_Lambda(self,n):pass
   def visit_Name(self,n):
    if isinstance(n.ctx,ast.Store):self.names.append(n.id)
  top=Top();top.visit(tree)
  for var in ("pw_requests","nav","native","docs","actions","metrics","pointers","motions","raws","chart_rows","server","starts","modules","icons","expected_http","lifecycle","crecs","cdp","screens","peers","theme","departures","body_by_id","files","direct","history","ink"):assert top.names.count(var)==1,(var,top.names.count(var))
assert "p.route(" not in (q/"browser-qa.py").read_text() and "networkidle" not in [n.value for n in ast.walk(ast.parse((q/"browser-qa.py").read_text())) if isinstance(n,ast.Constant) and isinstance(n.value,str)]

# Controlled native-shaped capture fixture derived from actual original CPU ray, never native evidence.
a["key"]="bts.instrument.10-10.current.v1";v=cpu["rows"][0];start=[120+v["x"],80+v["y"]];moves=[[start[0]+1,start[1]],[start[0]+2,start[1]]];cam=v["camera"];rect=[120,80,800,600];uuid=v["hit"]["uuid"];f32=lambda x:struct.unpack("<f",struct.pack("<f",x))[0]
source_id=cpu["sourceUUID"];roster=dict(sceneUUID="scene",cameraUUID="cam",sourceUUID=source_id,frameSequence=1,meshes=cpu["directRoster"]);geom["exact_source_roster"](roster)
def ray(point,source=v,pose="overview"):
 cam0=source["camera"];best=geom["ray_nearest"](cam0,rect,point);assert best[2]==source["node"]
 o=next(x for x in roster["meshes"] if x["index"]==best[1]);assert o["uuid"]==source["hit"]["uuid"]
 native_shape=next(x for x in source["samples"] if x["point"]==point);assert native_shape["hit"]["uuid"]==o["uuid"] and math.dist(native_shape["hit"]["point"],best[3])<1e-6 and abs(native_shape["hit"]["distance"]-best[0])<1e-6
 return dict(owned=True,rect=rect,camera=cam0,hit=native_shape["hit"],owner=o,sourceUUID=source_id,historyUUID=cpu["historyUUID"],sceneUUID="scene",cameraUUID="cam",frameSequence=1,rayOrigin=native_shape["origin"],rayDirection=native_shape["direction"],pose=pose,review=True)
projection=dict(name="Top_shell_overlay",sourceUUID=source_id,nodeUUID=uuid,point=start,rect=rect,rows=[dict(point=[f32(start[0]+dx),f32(start[1]+dy)],**ray([f32(start[0]+dx),f32(start[1]+dy)])) for dx in (-.5,0,.5) for dy in (-.5,0,.5)])
scene=dict(sourceUUID=source_id,cameraUUID="cam",sceneUUID="scene",coverParts={"Top_shell_overlay":{"uuid":uuid}},canvasHeld=False,canvasVisible=True);held=[dict(name=a["key"],mode="exclusive",clientId="owner")];raw=canon[0]["raw"]
ev=[]
for kind,xy,t,button,buttons in (("pointerdown",start,1,0,1),("gotpointercapture",start,2,-1,1),("pointermove",moves[0],3,-1,1),("lostpointercapture",moves[0],6,-1,1),("pointermove",moves[1],7,-1,1),("pointerup",moves[1],9,0,0)):
 pos=[f32(x) for x in xy];ev.append(dict(kind=kind,x=pos[0],y=pos[1],pointerId=1,primary=True,trusted=True,pointerType="mouse",target="instrument",currentDocument=True,targetInstrument=True,targetNode="CANVAS",sourceUUID=source_id,cameraUUID="cam",sceneUUID="scene",nativeTime=t-.1,observedTime=float(t),button=button,buttons=buttons,ray=ray(pos),raw=raw,writes=0,attempts=0))
ph=[]
for name,t,ct,has,point in zip(("beforeDown","afterDown","afterMove1","beforeRelease","afterRelease","afterMove2","beforeUp","afterUp"),(0,1.5,3.1,4,5,7.1,8,9.1),(0,1,3,3,3,5,5,6),(None,True,True,True,False,False,False,False),(start,start,moves[0],moves[0],moves[0],moves[1],moves[1],moves[1])):
 ph.append(dict(name=name,observedTime=t,native=ev[:ct],counts=dict(reads=ct,writes=0,attempts=0),raw=raw,authority="Exclusive writer lease",hit="source",scene=scene,camera=cam,sequence=ct,hasCapture=has,ray=ray(point),held=held,point=point,rect=rect,backing=[800,600]))
proof=dict(start=start,moves=moves,projection=projection,phases=ph,complete=True);assert a["exact_capture_phases"](proof)
for k,val in (("complete",1),("complete",False),("moves",[start,start])):
 bad=copy.deepcopy(proof);bad[k]=val;assert not a["exact_capture_phases"](bad);negative+=1
for i,k,val in ((1,"hasCapture",1),(2,"point",start),(3,"authority","unverified"),(4,"raw","stale"),(7,"held",[])):
 bad=copy.deepcopy(proof);bad["phases"][i][k]=val;assert not a["exact_capture_phases"](bad);negative+=1
for k,val in (("targetNode","DIV"),("x",None),("y","100"),("ray",None),("pointerId",2),("trusted",False)):
 bad=copy.deepcopy(proof)
 for ph0 in bad["phases"]:
  if len(ph0["native"])>1:ph0["native"][1][k]=val
 assert not a["exact_capture_phases"](bad);negative+=1
# Actual source SVG construction against a simple DOM receiver, no native rendering.
chartjs="""import fs from 'node:fs';import * as M from './public/equipment/10-10/replay.mjs';import {renderCounterDiagram} from './public/equipment-prototypes/10-10/current/diagram.mjs';class E{constructor(t){this.t=t;this.children=[];this.a={}}append(o){this.children.push(o)}replaceChildren(){this.children=[]}setAttribute(k,v){this.a[k]=v}}globalThis.document={createElementNS:(_n,t)=>new E(t)};const out=[];for(const miss of [true,false])for(const width of [252,320]){let e=new E('svg'),r=M.replay(M.fixture(miss));if(!renderCounterDiagram(e,r,width))throw Error('source chart absent');out.push({missing:miss,width,children:e.children.length,labels:e.children.filter(x=>x.t==='text').map(x=>x.textContent),dots:e.children.filter(x=>x.t==='circle').length,segments:e.children.filter(x=>x.t==='polyline').length})}console.log(JSON.stringify(out))"""
svg_rows=json.loads(subprocess.check_output(["node","--input-type=module","-e",chartjs],cwd=repo))
assert [(r["missing"],r["width"],r["children"],r["dots"],r["segments"]) for r in svg_rows]==[(True,252,47,24,4),(True,320,49,24,4),(False,252,51,32,2),(False,320,53,32,2)]
# Literal producer/consumer roster: actual named producer calls, never a
# guessed evidence name. Also parse changed JS native observer expressions.
bt=ast.parse((q/"browser-qa.py").read_text());et=ast.parse((q/"evidence-check.py").read_text())
def literal_calls(tree,function):return [n.args[0].value for n in ast.walk(tree) if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and n.func.id==function and n.args and isinstance(n.args[0],ast.Constant) and isinstance(n.args[0].value,str)]
producer=literal_calls(bt,"save");consumer=literal_calls(et,"load")
def producer_roster(producer,consumer):return all(producer.count(k)>=1 and consumer.count(k)==1 for k in ("native-pointer-guard.json","native-capture-phases.json")) and not any(k.startswith("gesture_events-") for k in producer+consumer)
assert producer_roster(producer,consumer)
for k in ("native-pointer-guard.json","native-capture-phases.json"):
 assert not producer_roster(producer,[v.replace("native-","gesture_events-",1) if v==k else v for v in consumer]);negative+=1
js_receipts=[]
for node in bt.body:
 if isinstance(node,ast.FunctionDef) and node.name in ("early_state","actual_pointer_setup","footer_proof"):
  for x in ast.walk(node):
   if isinstance(x,ast.Constant) and isinstance(x.value,str) and (x.value.startswith("async k=>") or x.value.startswith("async()=>") or x.value.startswith("()=>{const f=")):
    subprocess.check_call(["node","-e","new Function('return ('+process.argv[1]+')')",x.value]);js_receipts.append(node.name)
assert sorted(js_receipts)==["actual_pointer_setup","early_state","footer_proof"]
for node in bt.body:
 if isinstance(node,ast.Assign) and any(isinstance(k,ast.Name) and k.id=="INIT" for k in node.targets):
  subprocess.check_call(["node","-e","new Function(process.argv[1])",node.value.value]);js_receipts.append("INIT")
assert "INIT" in js_receipts
# Raw selected headers (ordinary primary, actual ExtraInfo, and actual
# observed local Blob even when hasExtraInfo is false); no str coercion.
ht=a["native_transport_timing"](events[:3],actual_base);ex=a["native_extras"](events,"r1",events[:3]);receipt=dict(timing=ht,extras=ex)
b["check_cdp_transport"](events[:3],events,"r1",receipt,False)
for idx,sub,key,value in ((1,"response","Content-Length",2630),(3,None,"Sec-Fetch-Dest",7),(4,None,"Content-Length",2630),(1,"response","content-type","text/html"),(4,None,"content-type","text/html"),(0,"request","Referer",2630)):
 z=copy.deepcopy(events);m=z[idx]["record"];m=m[sub] if sub else m;m["headers"][key]=value
 refuse(lambda:a["native_extras"](z,"r1",z[:3]));refuse(lambda:b["check_cdp_transport"](z[:3],z,"r1",receipt,False))
rt=a["native_transport_timing"](network,actual_base,True);ex=a["native_extras"](network,"blob1",network,False);r0=dict(timing=rt,extras=ex);b["check_cdp_transport"](network,network,"blob1",r0,True)
for k,value in (("content-type","text/html"),("Content-Length",2630),("Content-Encoding",True),("Content-Range","bytes 0-1/3")):
 z=copy.deepcopy(network);z[1]["record"]["response"]["headers"][k]=value
 refuse(lambda:a["native_extras"](z,"blob1",z,False));refuse(lambda:b["check_cdp_transport"](z,z,"blob1",r0,True))
# Exact original historical texture and independent raw quad/camera. Native
# image here deliberately modeled, no actual Chrome pixels.
node=H["nodes"][142];prim=H["meshes"][node["mesh"]]["primitives"][0];posa=geom["acc"](H,HB,prim["attributes"]["POSITION"]);uv=geom["acc"](H,HB,prim["attributes"]["TEXCOORD_0"])
coords=[]
for i,v in enumerate(posa):
 world=geom["matrix_point"](HW[142][0],list(v));coords.append(dict(world=world,uv=list(uv[i]),pixel=[120+(world[0]-.253+.17)*1600/.34,80+(.093+.1275-world[1])*1600/.34,0]))
v=H["bufferViews"][H["images"][0]["bufferView"]];bitmap=Image.open(BytesIO(HB[v.get("byteOffset",0):v.get("byteOffset",0)+v["byteLength"]])).convert("RGB")
box=[math.ceil(min(v["pixel"][0] for v in coords)-120),math.ceil(min(v["pixel"][1] for v in coords)-80),math.floor(max(v["pixel"][0] for v in coords)-120),math.floor(max(v["pixel"][1] for v in coords)-80)]
assert box==[283,273,1317,927],box
# Independently model original source correct mapping as vertically flipped
# raw bitmap due to actual authored UV top=1 and texture flipY=false.
size=(box[2]-box[0],box[3]-box[1]);modeled=bitmap.transpose(Image.Transpose.FLIP_TOP_BOTTOM).resize(size,Image.Resampling.BILINEAR)
def texture_test(im):
 full=Image.new("RGB",(1600,1200),(1,2,3));full.paste(im,box[:2]);c=a["texture_correspondence"](full,coords,[120,80,1600,1200],bitmap);d=b["independent_texture_correspondence"](full,coords,[120,80,1600,1200],bitmap);assert c==d
 return c
texture=texture_test(modeled);assert texture["passed"] and texture["cropBox"]==box,texture
full=Image.new("RGB",(1600,1200),(1,2,3));full.paste(modeled,box[:2]);buf=BytesIO();full.crop(box).save(buf,format="PNG");cb=buf.getvalue()
record=dict(cropBox=box,stddev=texture["stddev"],cropSHA=hashlib.sha256(cb).hexdigest(),correspondence=texture)
assert b["verify_texture_receipt"](record,full,coords,[120,80,1600,1200],bitmap,cb)==texture
for k,value in (("cropBox",[box[0]+1,*box[1:]]),("stddev",[99,99,99]),("cropSHA","0"*64),("correspondence",dict(texture,correlation=1.0))):
 z=copy.deepcopy(record);z[k]=value;refuse(lambda:b["verify_texture_receipt"](z,full,coords,[120,80,1600,1200],bitmap,cb))
# Original modeled wrong raster cannot be rescued by forging receipt.
bad=Image.new("RGB",(1600,1200),(1,2,3));bad.paste(Image.new("RGB",size,(127,127,127)),box[:2]);badbuf=BytesIO();bad.crop(box).save(badbuf,format="PNG");badbytes=badbuf.getvalue();z=copy.deepcopy(record);z["cropSHA"]=hashlib.sha256(badbytes).hexdigest();z["stddev"]=[99,99,99]
refuse(lambda:b["verify_texture_receipt"](z,bad,coords,[120,80,1600,1200],bitmap,badbytes))
for bad in (Image.new("RGB",size,(127,127,127)),modeled.transpose(Image.Transpose.FLIP_LEFT_RIGHT),modeled.transpose(Image.Transpose.FLIP_TOP_BOTTOM),Image.new("RGB",size,(196,181,157)),modeled.rotate(180),Image.new("RGB",size,(0,0,0))):
 assert not texture_test(bad)["passed"];negative+=2
shift=Image.new("RGB",size,(127,127,127));shift.paste(modeled,(size[0]//7,0));assert not texture_test(shift)["passed"];negative+=2
for val in (True,"0",None):
 broken=copy.deepcopy(coords);broken[0]["pixel"][0]=val
 refuse(lambda:a["texture_correspondence"](Image.new("RGB",(1600,1200)),broken,[120,80,1600,1200],bitmap));refuse(lambda:b["independent_texture_correspondence"](Image.new("RGB",(1600,1200)),broken,[120,80,1600,1200],bitmap))
# Complete modeled native event phase/owner/authority adversaries. Use
# existing exact source CPU capture events, separate actual native gates.
scene["reviewVisible"]=True
base_state=dict(raw=raw,reads=0,draws=0,writes=0,attempts=0,authority="Exclusive writer lease",scene=scene,held=[dict(name=a["key"],mode="exclusive")],nativeLease=dict(held=held,pending=[]))
done=copy.deepcopy(base_state);done["draws"]=1;done["reads"]=9
def complete_event(v):
 z=copy.deepcopy(v);z.update(authority="Exclusive writer lease",reads=int(z["observedTime"])-1);z["ray"].update(pose="overview",review=True);return z
native=[complete_event(v) for v in ev]
ng=dict(name="lost-capture",before=base_state,after=done,native=native,projection={"sourceUUID":source_id},sourceBefore=roster,sourceAfter=roster)
def g_ok(z,ordinary=False):return a["exact_native_gesture"](z,ordinary),b["independent_native_gesture"](z,ordinary)
assert g_ok(ng)==(True,True)
for key0,val in (("pointerId",True),("trusted",False),("primary",1),("target","foreign"),("targetNode","DIV"),("targetInstrument",1),("currentDocument",False),("authority","not authority"),("raw","different"),("attempts",1),("x",None),("reads",True)):
 z=copy.deepcopy(ng);z["native"][0][key0]=val;assert g_ok(z)==(False,False);negative+=2
for field,val in (("pose","donorCommon"),("review",1),("review",False)):
 z=copy.deepcopy(ng);z["native"][0]["ray"][field]=val;assert g_ok(z)==(False,False);negative+=2
z=copy.deepcopy(ng);z["projection"]["sourceUUID"]="not-source";assert g_ok(z)==(False,False);negative+=2
for fld,val in (("held",[]),("authority","read only"),("nativeLease",{"held":[],"pending":[]}),("nativeLease",{"held":held,"pending":held}),("raw",None)):
 z=copy.deepcopy(ng);z["before"][fld]=z["after"][fld]=val;assert g_ok(z)==(False,False);negative+=2
for k in ("pointerdown","pointerup","pointercancel"):
 z=copy.deepcopy(ng);z["native"].insert(2,dict(z["native"][1],kind=k));assert g_ok(z)==(False,False);negative+=2
# A modeled ordinary passive genuine mouse stream, original known Run_marker
# semantic distinct from the two reviewed dry action sources.
passive_source=cpu["rows"][2];passive_point=[120+passive_source["x"],80+passive_source["y"]]
passive=copy.deepcopy(ng);passive.update(name="ordinary",pose="front",node=passive_source["node"],button="left",tiny=False,action=None,projection={"nodeUUID":passive_source["hit"]["uuid"],"sourceUUID":source_id,"rows":[dict(point=[f32(passive_point[0]+dx),f32(passive_point[1]+dy)],**ray([f32(passive_point[0]+dx),f32(passive_point[1]+dy)],passive_source,"front")) for dx in (-.5,0,.5) for dy in (-.5,0,.5)]})
passive["native"]=[copy.deepcopy(native[i]) for i in (0,1,5,3)]
passive["native"][-1].update(nativeTime=9.5,observedTime=9.6,reads=8)
for z in passive["native"]:
 z["x"],z["y"]=[f32(v) for v in passive_point];z["ray"]=ray([z["x"],z["y"]],passive_source,"front")
assert g_ok(passive,True)==(True,True)
for field,val in (("action","cutaway"),("pose","donorCommon"),("node","Top_shell_overlay"),("button","right"),("tiny",True)):
 z=copy.deepcopy(passive);z[field]=val
 if field=="pose":z["node"]="Top_shell_overlay";z["action"]="cutaway"
 assert g_ok(z,True)==(False,False);negative+=2
# Exact narrow footer source text and a modeled native-shaped viewport;
# text-region pixels are not OCR or evidence of actual browser readability.
footer_text=a["FOOTER_TEXT"];assert footer_text==b["FOOTER_TEXT"] and all(v in (public/"equipment-prototypes/10-10/current/index.html").read_text() for v in footer_text)
def footer_fixture(width,theme,advance=6):
 background=(37,35,31) if theme=="dark" else (239,232,217);full=Image.new("RGB",(width,844),background);draw=ImageDraw.Draw(full);color=(196,181,157) if theme=="dark" else (105,88,65);fy=580
 q=dict(theme=theme,client=width,scroll=width,body=width,bodyBackground="rgb(%d, %d, %d)"%background,viewport=[width,844],rect=[0,fy,width,180],dpr=1,visualScale=1,scrollX=0,items=[])
 for n,text in enumerate(footer_text):
  rr=[];start=fy+10+45*n
  for i,c in enumerate(text):
   cx=8+(i%50)*advance;yy=start+(i//50)*14;rr.append(dict(i=i,char=c,rect=[cx,yy,6,12]))
   if not c.isspace():draw.rectangle((cx+1,yy+2,cx+3,yy+9),fill=color)
  rect=[0,start,width,40]
  lineRects=[]
  for yy in sorted({v["rect"][1] for v in rr}):
   members=[v["rect"] for v in rr if v["rect"][1]==yy];x0=min(v[0] for v in members);x1=max(v[0]+v[2] for v in members);lineRects.append([x0,yy,x1-x0,12])
  aa=[dict(node=node,rect=box,clientRect=box,scroll=[0,0],viewportClip=node=="HTML",overflowX="visible",overflowY="visible",visibility="visible",display="block",opacity="1",clipPath="none") for node,box in (("SPAN",rect),("FOOTER",q["rect"]),("BODY",[0,0,width,844]),("HTML",[0,0,width,844]))]
  q["items"].append(dict(text=text,rows=rr,lineRects=lineRects,font="BTS Gothic",display="block",visibility="visible",opacity="1",transform="uppercase",direction="ltr",writingMode="horizontal-tb",paddingBorder=[0]*8,contentRect=rect,color="rgb(%d, %d, %d)"%color,rect=rect,ancestors=aa))
 return full,q
for width in (320,390):
 for theme0 in ("dark","light"):
  im,ft=footer_fixture(width,theme0);r0=a["footer_pixels"](ft,im);r1=b["independent_footer_pixels"](ft,im);assert r0==r1 and r0["passed"]
  for key,val in (("text",""),("rows",[]),("text","unrelated"),("display","none")):
   z=copy.deepcopy(ft);z["items"][0][key]=val;refuse(lambda:a["footer_pixels"](z,im));refuse(lambda:b["independent_footer_pixels"](z,im))
  for kind in ("missing","duplicate","bool-index"):
   z=copy.deepcopy(ft);rr=z["items"][0]["rows"]
   if kind=="missing":rr.pop(0)
   elif kind=="duplicate":rr.insert(0,copy.deepcopy(rr[0]))
   else:rr[0]["i"]=False
   refuse(lambda:a["footer_pixels"](z,im));refuse(lambda:b["independent_footer_pixels"](z,im))
  solid=Image.new("RGB",im.size,(196,181,157) if theme0=="dark" else (105,88,65));assert not a["footer_pixels"](ft,solid)["passed"] and not b["independent_footer_pixels"](ft,solid)["passed"];negative+=2
  blank=Image.new("RGB",im.size,(10,10,10));ImageDraw.Draw(blank).rectangle((width-5,585,width-1,750),fill=(255,255,255))
  assert not a["footer_pixels"](ft,blank)["passed"] and not b["independent_footer_pixels"](ft,blank)["passed"];negative+=2
  z=copy.deepcopy(ft);z["items"][0]["rows"][0]["rect"][0]=-10
  refuse(lambda:a["footer_pixels"](z,im));refuse(lambda:b["independent_footer_pixels"](z,im))
# Exact second independent HOLD adversaries, modeled not actual browser.
reshape=Image.frombytes("RGB",(size[1],size[0]),full.crop(box).tobytes());buf=BytesIO();reshape.save(buf,format="PNG");wrong=buf.getvalue();z=copy.deepcopy(record);z["cropSHA"]=hashlib.sha256(wrong).hexdigest();refuse(lambda:b["verify_texture_receipt"](z,full,coords,[120,80,1600,1200],bitmap,wrong))
assert not b["exact_encoded_crop"](wrong,full.crop(box));negative+=1
for target in (0,2,4,5):
 r0=ng["native"][target]["ray"];xy=[ng["native"][target]["x"],ng["native"][target]["y"]];assert geom["verify_native_ray"](r0,xy,"Top_shell_overlay",roster=roster)
 for k,val in (("uuid","wrong-mesh"),("point",[123,456,789])):
  z=copy.deepcopy(r0);z["hit"][k]=val;refuse(lambda:geom["verify_native_ray"](z,xy,"Top_shell_overlay",roster=roster))
# Distinct original source world points at actual-shaped +1/+2 px; old
# copied earliest point cannot pass even with correct new closest distance.
assert math.dist(ng["native"][0]["ray"]["hit"]["point"],ng["native"][2]["ray"]["hit"]["point"])>1e-6
z=copy.deepcopy(ng["native"][2]["ray"]);z["hit"]["point"]=ng["native"][0]["ray"]["hit"]["point"];xy=[ng["native"][2]["x"],ng["native"][2]["y"]]
refuse(lambda:geom["verify_native_ray"](z,xy,"Top_shell_overlay",roster=roster))
assert not a["mesh_owner_matches"](z,roster) and not b["independent_mesh_owner_matches"](z,roster);negative+=2
# Actual-shaped current admitted frame model based on exact original
# historical node142 and original fixed camera. No actual native frame claim.
historical=dict(sceneUUID="scene",cameraUUID="cam",sourceUUID=source_id,historyUUID=cpu["historyUUID"],sourceVisible=False,historyVisible=True,meshVisible=True,mesh=next(x for x in cpu["historicalRoster"] if x["index"]==142),camera=cpu["historyCamera"],cameraWorld=cpu["historyWorld"],view=cpu["historyView"],projection=cpu["historyCamera"][3],rect=[120,80,1600,1200],backing=[1600,1200],canvasOwner=True,canvasVisible=True,scroll=[0,0],dpr=1,viewport=[1840,1360],theme="dark",url=document,timeOrigin=1000.0)
doc_key=["desktop",1,1,document];bind0=dict(documentKey=doc_key,actualPW=dict(key=doc_key,frameURL=document,main=True,attached=True,sameActualPage=True),cdpAnchor=dict(url=document,main=True))
q0=dict(sequence=5,renderSequence=5,admitted=historical,current=historical,raw=raw,reads=10,writes=0,attempts=0,authority="Exclusive writer lease",nativeLease=dict(held=held,pending=[]),document=bind0)
fp={k:copy.deepcopy(q0) for k in ("before","after","later")};fp["later"]["reads"]=12
r0=dict(x=120,y=80,width=1600,height=1200);png0=dict(width=1600,height=1200)
def frame_ok(q):return a["historical_frame_bound"](q,png0,r0,"dark"),b["independent_historical_frame_bound"](q,png0,r0,"dark")
assert frame_ok(fp)==(True,True)
for k,val in (("sequence",6),("renderSequence",6),("raw","B"),("authority","Reader"),("nativeLease",{"held":[],"pending":[]}),("admitted",None),("document",{"different":1}),("reads",11)):
 z=copy.deepcopy(fp);z["after"][k]=val;assert frame_ok(z)==(False,False);negative+=2
for k,val in (("rect",[120,81,1600,1200]),("cameraUUID","other"),("sourceUUID","other"),("cameraWorld",[0]*16),("theme","light"),("timeOrigin",1001.0),("mesh",{"uuid":"wrong"})):
 z=copy.deepcopy(fp);z["later"]["current"][k]=val;assert frame_ok(z)==(False,False);negative+=2
for W in (320,390):
 for th in ("dark","light"):
  im,ft=footer_fixture(W,th);bg=(37,35,31) if th=="dark" else (239,232,217);ink0=(196,181,157) if th=="dark" else (105,88,65);wrongfull=Image.new("RGB",im.size,bg);dr=ImageDraw.Draw(wrongfull);dr.rectangle((9,592,11,599),fill=ink0);dr.rectangle((W-5,585,W-1,750),fill=(5,5,5) if th=="light" else (255,255,255))
  z=copy.deepcopy(ft)
  for item in z["items"]:
   for v in item["rows"]:
    if not v["char"].isspace():v["rect"]=[8,590,6,12]
  refuse(lambda:a["footer_pixels"](z,wrongfull));refuse(lambda:b["independent_footer_pixels"](z,wrongfull))
  z=copy.deepcopy(ft);z["items"][1]["rows"][0]["rect"]=ft["items"][0]["rows"][0]["rect"]
  refuse(lambda:a["footer_pixels"](z,im));refuse(lambda:b["independent_footer_pixels"](z,im))
  q=a["footer_pixels"](ft,im);crop0=im.crop(q["cropBox"]);bc=BytesIO();crop0.save(bc,format="PNG");assert b["exact_encoded_crop"](bc.getvalue(),crop0)
  swapped=Image.frombytes("RGB",(crop0.height,crop0.width),crop0.tobytes());bc=BytesIO();swapped.save(bc,format="PNG");assert not b["exact_encoded_crop"](bc.getvalue(),crop0);negative+=1
# Third HOLD concrete alias controls: canonical original106 nonspace
# indices at 1/64px x progression, one 24-pixel patch plus unrelated stripe.
# Separately exercise legitimate ordered modeled adjacent range overlap.
alias_cases=0
for W in (320,390):
 for th in ("dark","light"):
  im,ft=footer_fixture(W,th);bg=(37,35,31) if th=="dark" else (239,232,217);ink0=(196,181,157) if th=="dark" else (105,88,65)
  stripe=Image.new("RGB",im.size,bg);dr=ImageDraw.Draw(stripe);dr.rectangle((10,592,12,599),fill=ink0);dr.rectangle((W-5,585,W-1,750),fill=(5,5,5) if th=="light" else (255,255,255))
  overlap,ov=footer_fixture(W,th,advance=5);op=a["footer_pixels"](ov,overlap);ip=b["independent_footer_pixels"](ov,overlap);assert op==ip and op["passed"] and len(op["textPixels"])==106 and all(v["ownedInkPixels"]>=1 for v in op["textPixels"])
  for overlap_spans in (True,False):
   z=copy.deepcopy(ft);j=0
   for item in z["items"]:
    yy=590 if overlap_spans else item["rect"][1]
    if overlap_spans:item["rect"]=item["contentRect"]=[0,yy,W,40];item["ancestors"][0]["rect"]=item["ancestors"][0]["clientRect"]=item["rect"]
    jlocal=0
    for v in item["rows"]:
     v["rect"]=[8+jlocal/64,yy,6,12];jlocal+=1
     if not v["char"].isspace():j+=1
    item["lineRects"]=[[8,yy,6+(jlocal-1)/64,12]]
   assert j==106
   refuse(lambda:a["footer_pixels"](z,stripe));refuse(lambda:b["independent_footer_pixels"](z,stripe));alias_cases+=1
  p0=a["footer_pixels"](ft,stripe);p1=b["independent_footer_pixels"](ft,stripe);assert p0==p1 and not p0["passed"];negative+=2
  # A complete actual-shaped whole-line extent mismatch is rejected.
  z=copy.deepcopy(ft);z["items"][0]["lineRects"][0][2]+=1
  refuse(lambda:a["footer_pixels"](z,im));refuse(lambda:b["independent_footer_pixels"](z,im))
# Execute the exact complete historical branch of the independent verifier,
# against original pinned Three CPU camera/world/UV/nine source intersections
# and a modeled source-pinned raster/current-document/authority envelope.
# No actual native screenshot or Chrome claim.
assert cpu["historyCrop"]==box and len(cpu["historyVertices"])==4 and len(cpu["historicalRays"])==9 and all(v["owner"]["index"]==142 for v in cpu["historicalRays"])
he=H["bufferViews"][H["images"][0]["bufferView"]];embedded=HB[he.get("byteOffset",0):he.get("byteOffset",0)+he["byteLength"]]
history_image=Image.new("RGB",(1600,1200),(1,2,3));history_image.paste(modeled,box[:2]);history_png_bytes=BytesIO();history_image.crop(box).save(history_png_bytes,format="PNG");history_crop_bytes=history_png_bytes.getvalue();history_proof=a["texture_correspondence"](history_image,cpu["historyVertices"],[120,80,1600,1200],Image.open(BytesIO(embedded)));assert history_proof["passed"]
model_fp=copy.deepcopy(fp);doc=copy.deepcopy(bind0);doc.update(receipt="modeled-pw.json",cdpReceipt="modeled-cdp.json",pwRequestIds=[1],cdpRequestIds=["model-r1"])
for phase in model_fp.values():phase["document"]=copy.deepcopy(doc)
model_png=dict(png0,name="modeled-historyDisplay")
model_rays=[]
for rr in cpu["historicalRays"]:
 v=copy.deepcopy(rr);v.update(sceneUUID="scene",cameraUUID="cam",frameSequence=model_fp["before"]["sequence"]);model_rays.append(v)
model_screen=dict(uuid=historical["mesh"]["uuid"],isBasic=True,unlitPinned=True,toneMapped=False,textureMatrix=[1,0,0,0,1,0,0,0,1],bitmap=[dict(nativeBlob=True,bytes=len(embedded),type="image/png",options=dict(premultiplyAlpha="none",colorSpaceConversion="none",imageOrientation="none"),sha256=hashlib.sha256(embedded).hexdigest(),width=800,height=516)],texture=dict(width=800,height=516,flipY=False,colorSpace="srgb",wrapS=1001,wrapT=1001,min=1008,mag=1006,mip=True),vertices=cpu["historyVertices"],crop="modeled-crop.png",cropBox=box,cropSHA=hashlib.sha256(history_crop_bytes).hexdigest(),stddev=history_proof["stddev"],correspondence=history_proof,rays=model_rays)
model_metrics=dict(historicalFrame=model_fp,png=model_png,sourceProjection=dict(view=historical["view"],projection=historical["projection"]),historicalScreen=model_screen)
model_meshes=[dict(uuid=v["uuid"],sourceIndex=v["index"],originalName=v["originalName"],node=v["nodeName"],worldMatrix=v["world"]) for v in cpu["historicalRoster"]]
model_files={"modeled-historyDisplay-historical-frame.json":model_fp,"modeled-pw.json":dict(documentKey=doc_key,requestIds=[1],complete=True),"modeled-cdp.json":dict(complete=True,anchor=doc["cdpAnchor"],pairs=[dict(cdpRequestId="model-r1")])}
tree=ast.parse((Path(sys.argv[1])/"evidence-check.py").read_text());branches=[n for n in ast.walk(tree) if isinstance(n,ast.If) and isinstance(n.test,ast.Compare) and isinstance(n.test.left,ast.Name) and n.test.left.id=="n" and len(n.test.comparators)==1 and isinstance(n.test.comparators[0],ast.Constant) and n.test.comparators[0].value=="historyDisplay" and any(isinstance(v,ast.Assign) and any(isinstance(x,ast.Name) and x.id=="frame" for x in v.targets) for v in n.body)]
assert len(branches)==1
code=compile(ast.Module(body=branches[0].body,type_ignores=[]),"exact-historical-verifier-branch","exec")
bitmap_env=namespace(Path(sys.argv[1])/"evidence-check.py",{"bitmap_valid","sha"});bitmap_env["embedded"]=embedded
def run_history(model):
 env=dict(geom);env.update(independent_historical_frame_bound=b["independent_historical_frame_bound"],verify_texture_receipt=b["verify_texture_receipt"],bitmap_valid=bitmap_env["bitmap_valid"],embedded=embedded,H=H,HB=HB,HW=HW,load=lambda n:copy.deepcopy(model_files[n]),content=lambda n:history_crop_bytes if n=="modeled-crop.png" else None,r=copy.deepcopy(model),rect=r0,t="dark",eye=[.253,.093,.45],meshes=model_meshes,image=history_image,actual_screen=[])
 exec(code,env)
 assert len(env["actual_screen"])==1 and env["actual_screen"][0]==model["historicalScreen"] and env["z"]==model_fp["before"]["admitted"]
 return True
assert run_history(model_metrics)
for k,val in (("sceneUUID","wrong"),("frameSequence",6),("sourceUUID","wrong"),("cameraUUID","wrong")):
 z=copy.deepcopy(model_metrics);z["historicalScreen"]["rays"][0][k]=val;refuse(lambda:run_history(z))
z=copy.deepcopy(model_metrics);z["historicalScreen"]["vertices"][0]["world"][0]+=1;refuse(lambda:run_history(z))
# Exact historical actual RED motion fixture: run52829374837 artifact
# 18274460366 SHA714b34de2c18cf48afd8ba509c18c2b4773d8b28b689a6b1ddf5e9ac106d23fb,
# original browser/motions.json SHA85c4ba8a529603bdcad0c33ea939eea154a1101b3ffc96aee57e18c3596b6da3.
# Only original fourth JSON object, byte exact; not a later actual run.
resize_red_bytes=gzip.decompress(base64.b64decode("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"))
assert len(resize_red_bytes)==201714 and hashlib.sha256(resize_red_bytes).hexdigest()=="210b829727dbde0d331fd41fde637897d26604542b2f7c09d55bb8ce4331b7c5"
resize_red=json.loads(resize_red_bytes);assert resize_red["name"]=="resize-ABA"
assert a["resize_capture_rects"](resize_red)==b["independent_resize_capture_rects"](resize_red)==[[120,80,800,600],[120,80,840,600],[120,80,800,600],[120,80,800,600]] and g_ok(resize_red)==(True,True)
for rr in (resize_red["sourceBefore"],resize_red["sourceAfter"]):geom["exact_source_roster"](rr)
for event0 in resize_red["native"]:
 assert geom["verify_native_ray"](event0["ray"],[event0["x"],event0["y"]],"Top_shell_overlay",roster=resize_red["sourceBefore"])
assert resize_red["native"][1]["ray"]["hit"]["point"]!=resize_red["native"][0]["ray"]["hit"]["point"]
# Contradictory phase receipt/event controls: no arbitrary capture rectangle
# tolerance, fake metadata replacement, wrong native owner or raw/lease.
resize_negatives=[]
def resize_refused(z,label):
 global negative
 assert g_ok(z)==(False,False),label
 resize_negatives.append(label);negative+=2
for index,k,value,label in ((1,"frameSequence",23,"got/start frame"),(1,"frameSequence",25,"got/returned frame"),(2,"frameSequence",24,"up/intermediate frame"),(3,"frameSequence",24,"lost/intermediate frame"),(1,"rect",[120,80,800,600],"got/wrong rect"),(1,"rect",[121,80,840,600],"got/wrong origin"),(0,"rect",[120,80,840,600],"down/intermediate rect"),(3,"rect",[120,80,840,600],"lost/intermediate rect"),(1,"sourceUUID","wrong","got/wrong source UUID"),(1,"cameraUUID","wrong","got/wrong camera UUID")):
 z=copy.deepcopy(resize_red);z["native"][index]["ray"][k]=value;resize_refused(z,label)
for i,k,value,label in ((0,"backing",[839,600],"intermediate backing mismatch"),(0,"css",[839,600],"intermediate CSS mismatch"),(1,"backing",[840,600],"return backing mismatch"),(0,"sequence",25,"intermediate frame mismatch"),(1,"sequence",24,"return frame mismatch"),(0,"projection",resize_red["observedResizes"][1]["projection"],"intermediate projection mismatch"),(1,"projection",[0]*16,"return projection mismatch")):
 z=copy.deepcopy(resize_red);z["observedResizes"][i][k]=value;resize_refused(z,label)
for i in (0,1,2,3):
 z=copy.deepcopy(resize_red);z["native"][i]["ray"]["camera"][3]=[0]*16;resize_refused(z,"wrong native projection "+str(i))
for k in ("owner","hit"):
 z=copy.deepcopy(resize_red);z["native"][1]["ray"][k]["uuid"]="wrong";resize_refused(z,"got wrong mesh "+k)
z=copy.deepcopy(resize_red);z["native"][1]["ray"]["hit"]["point"]=z["native"][0]["ray"]["hit"]["point"];resize_refused(z,"copied down ray point")
for k,value in (("currentDocument",False),("trusted",False),("pointerId",True),("target","wrong"),("authority","Reader"),("writes",1),("attempts",1),("raw","different")):
 z=copy.deepcopy(resize_red);z["native"][1][k]=value;resize_refused(z,"got wrong "+k)
z=copy.deepcopy(resize_red);z["after"]["nativeLease"]["held"][0]["clientId"]="wrong";resize_refused(z,"changed lease")
z=copy.deepcopy(resize_red);z["observedResizes"].append(copy.deepcopy(z["observedResizes"][1]));resize_refused(z,"extra resize receipt")
z=copy.deepcopy(resize_red);z["native"].insert(2,copy.deepcopy(z["native"][1]));resize_refused(z,"extra genuine capture receipt")
z=copy.deepcopy(resize_red);z["projection"]["projectionMatrix"]=[0]*16;resize_refused(z,"wrong initial/restored projection")
z=copy.deepcopy(resize_red);z["before"]["raw"]=z["after"]["raw"]="different"
for event0 in z["native"]:event0["raw"]="different"
resize_refused(z,"all-phase forged raw")
# Full modeled execution of the restored native plaque producer/independent
# consumer. Real pinned Three geometry/camera/rays under CPU only; modeled
# same-frame/browser receipt and raster are explicitly not new native pixels.
plaque_qa_dir=Path(sys.argv[1]);pa=namespace(plaque_qa_dir/"browser-qa.py",{"POSES","sha","save","plaque_frame_receipt","plaque_frame_bound","native_plaque"})
pb=namespace(plaque_qa_dir/"evidence-check.py",{"POSES","sha","matrix_point","trs","mul","closevec","f32","valid_css_point","independent_plaque_frame_bound","independent_plaque_receipt","exact_ink"})
pa["key"]="bts.instrument.10-10.current.v1";pa["visual_failures"]=[]
pb["file"]=lambda n:pa["out"]/n;pb["content"]=lambda n:pb["file"](n).read_bytes();pb["load"]=lambda n:json.loads(pb["content"](n))
def model_plaque_geometry(pose):
 js="""import * as R from './public/equipment-prototypes/10-10/current/rig.mjs';import fs from 'node:fs';import zlib from 'node:zlib';const n=process.argv[1],p=R.POSES[n],T=R.T,w=p.width,ratio=4/3,c=new T.OrthographicCamera(-w/2,w/2,w/(2*ratio),-w/(2*ratio),.0002,14),t=new T.Vector3(...p.target);c.position.fromArray(p.eye);c.lookAt(t);c.updateMatrixWorld(true);const scene=new T.Scene(),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),g=R.makeGeometry(ab(fs.readFileSync('public/equipment/10-10/open-ephys-gen3-display.glb'))),h=R.makeGeometry(ab(zlib.gunzipSync(fs.readFileSync('public/simulations/crystal-palace/working-models/10-10.glb.gz'))),true);g.root.visible=!n.startsWith('history');h.root.visible=n.startsWith('history');scene.add(g.root,h.root);const ruler=new T.Group(),l=R.rulerLayout(n,w),scale=new T.Mesh(new T.PlaneGeometry(l.boardWidth*.96,l.height*.55),new T.MeshBasicMaterial({side:T.DoubleSide})),title=new T.Mesh(new T.PlaneGeometry(w*.59,w*.065),new T.MeshBasicMaterial({side:T.DoubleSide}));scale.name='Authored_scale_'+n+'_label';scale.position.set(0,l.height*.28,.002);ruler.add(scale);title.name='Authored_title_'+n;scene.add(ruler,title);R.placeRuler(ruler,c,t,n,w,ratio);R.placeTitle(title,c,t,w,ratio);scene.updateMatrixWorld(true);const project=(o,x,y)=>{const v=new T.Vector3(x,y,0).applyMatrix4(o.matrixWorld).project(c);return [120+(v.x+1)*800,80+(1-v.y)*600,v.z]},visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true},plaque=(o,font)=>{const b=o.geometry.parameters;return {name:o.name,uuid:o.uuid,visible:true,world:o.matrixWorld.elements,plane:[b.width,b.height],positions:Array.from(o.geometry.attributes.position.array),uv:Array.from(o.geometry.attributes.uv.array),texture:[768,184],font:'bold '+font+'px Arial',outer:[project(o,-b.width/2,-b.height/2),project(o,b.width/2,-b.height/2),project(o,b.width/2,b.height/2),project(o,-b.width/2,b.height/2)],inner:[project(o,-b.width*.44,-b.height*.37),project(o,b.width*.44,-b.height*.37),project(o,b.width*.44,b.height*.37),project(o,-b.width*.44,b.height*.37)]}},rays=o=>{const b=o.geometry.parameters,rows=[];for(const i of [-.28,0,.28])for(const j of [-.25,0,.25]){const pt=project(o,i*b.width,j*b.height).slice(0,2).map(Math.fround),r=new T.Raycaster();r.setFromCamera(new T.Vector2(2*(pt[0]-120)/1600-1,1-2*(pt[1]-80)/1200),c);const hit=r.intersectObjects(scene.children,true).find(v=>visible(v.object));rows.push({point:pt,owned:true,node:hit?.object.name??null,uuid:hit?.object.uuid??null,frameSequence:10,sceneUUID:scene.uuid,cameraUUID:c.uuid,sourceUUID:g.root.uuid})}return rows};console.log(JSON.stringify({sceneUUID:scene.uuid,cameraUUID:c.uuid,sourceUUID:g.root.uuid,historyUUID:h.root.uuid,camera:[c.position.toArray(),c.quaternion.toArray(),c.zoom,c.projectionMatrix.elements],cameraWorld:c.matrixWorld.elements,view:c.matrixWorldInverse.elements,projection:c.projectionMatrix.elements,plaques:[plaque(scale,116),plaque(title,118)],rays:[rays(scale),rays(title)]}))"""
 return json.loads(subprocess.check_output(["node","--input-type=module","-e",js,pose],cwd=repo))
class ModelPlaquePage:
 def __init__(self,model,phase,doc):self.model=model;self.phase=phase;self.doc=doc;self.calls=[];self.wrongRay=False;self.wrongFrame=False
 def evaluate(self,script,arg):
  self.calls.append((script[:24],arg))
  if script.startswith("async k=>"):
   assert arg==pa["key"];v=copy.deepcopy(self.phase);v.pop("document")
   if self.wrongFrame:v["sequence"]+=1
   return v
  assert script.startswith("n=>import('/equipment-prototypes/10-10/current/rig.mjs')") and "updateMatrixWorld" not in script and "localToWorld" not in script
  index=next(i for i,m in enumerate(self.model["plaques"]) if m["name"]==arg);r=copy.deepcopy(self.model["rays"][index])
  if self.wrongRay:r[0]["uuid"]="different-owner"
  return r
pa["binding"]=lambda p:copy.deepcopy(p.doc)
plaque_cases=[];plaque_negatives=[]
def plaque_refused(label,fn):
 refuse(fn);plaque_negatives.append(label)
for pose0 in ("overview","historyDisplay"):
 pm=model_plaque_geometry(pose0);eye,target,w,_=pa["POSES"][pose0];url0="http://127.0.0.1:13999/equipment-prototypes/10-10/current/index.html";doc_key=["model","frame",1,url0]
 doc=dict(documentKey=doc_key,actualPW=dict(key=doc_key,frameURL=url0,main=True,attached=True,sameActualPage=True),cdpAnchor=dict(url=url0,main=True,frameId="modeled-CDP-frame",loaderId="model-loader"),frameTree=dict(frameTree=dict(frame=dict(id="modeled-CDP-frame",loaderId="model-loader",url=url0))),receipt=pose0+"-modeled-pw.json",cdpReceipt=pose0+"-modeled-cdp.json",pwRequestIds=["pw-model"],cdpRequestIds=["cdp-model"])
 pa["save"](doc["receipt"],dict(documentKey=doc_key,requestIds=doc["pwRequestIds"],complete=True));pa["save"](doc["cdpReceipt"],dict(anchor=doc["cdpAnchor"],pairs=[dict(cdpRequestId="cdp-model")],complete=True))
 z={k:copy.deepcopy(v) for k,v in pm.items() if k!="rays"};z.update(pose=pose0,sourceVisible=not pose0.startswith("history"),historyVisible=pose0.startswith("history"),rect=[120,80,1600,1200],backing=[1600,1200],canvasOwner=True,canvasVisible=True,scroll=[0,0],dpr=1,viewport=[1840,1360],theme="dark",url=url0,timeOrigin=1.0)
 phase=dict(sequence=10,renderSequence=10,admitted=z,current=copy.deepcopy(z),raw="model-only",reads=4,writes=0,attempts=0,authority="Exclusive writer lease",nativeLease=dict(held=[dict(name=pa["key"],mode="exclusive",clientId="model-client")],pending=[]),document=doc)
 shotname="modeled-dark-metric-"+pose0;proof=dict(before=copy.deepcopy(phase),after=copy.deepcopy(phase))
 im=Image.new("RGB",(1600,1200),(40,35,30));draw=ImageDraw.Draw(im)
 for m in z["plaques"]:
  inner=[(v[0]-120,v[1]-80) for v in m["inner"]];xx=[v[0] for v in inner];yy=[v[1] for v in inner]
  # Explicit modeled ink inside true source-projected native-shaped text area.
  for i in range(5):
   lx=min(xx)+(max(xx)-min(xx))*(.1+i*.16);rx=lx+(max(xx)-min(xx))*.09;ly=min(yy)+(max(yy)-min(yy))*.1;ry=max(yy)-(max(yy)-min(yy))*.1;draw.rectangle((lx,ly,rx,ry),fill=(240,219,176))
 path=pa["out"]/(shotname+".png");im.save(path);row=dict(name=pose0,theme="dark",metric=dict(known=True,contextReady=True,camera=dict(pose=pose0,width=w,target=target,position=eye,zoom=1),sourceRoot=dict(uuid=z["sourceUUID"]),historical=dict(body=dict(uuid=z["historyUUID"]))),png=dict(name=shotname,width=1600,height=1200,sha256=pa["sha"](path.read_bytes())),rect=dict(x=120,y=80,width=1600,height=1200),sourceProjection=dict(view=z["view"],projection=z["projection"]),plaqueFrame=proof)
 assert pa["plaque_frame_bound"](proof,row) and pb["independent_plaque_frame_bound"](proof,row)
 probe=copy.deepcopy(phase);probe["reads"]=5;page=ModelPlaquePage(pm,probe,doc)
 for m in z["plaques"]:
  n=m["name"];rec=pa["native_plaque"](page,n,im,shotname,14,row);assert rec["complete"] and not rec["failedPredicates"]
  assert pb["independent_plaque_receipt"](rec,row,im)==rec["perpendicularNativeInkHeightPx"]>=14
  assert json.loads((pa["out"]/(shotname+"-"+n+"-plaque.json")).read_text())==rec and json.loads((pa["out"]/(shotname+"-"+n+"-plaque-native-frame.json")).read_text())==rec["nativeFrame"]
  plaque_cases.append(dict(pose=pose0,name=n,height=rec["perpendicularNativeInkHeightPx"],rays=len(rec["visibleRays"])))
  for key,val in (("uuid","wrong"),("node","wrong"),("owned",False),("frameSequence",11),("sourceUUID","wrong"),("point",rec["visibleRays"][1]["point"])):
   bad=copy.deepcopy(rec);bad["visibleRays"][0][key]=val;plaque_refused("ray "+key,lambda:pb["independent_plaque_receipt"](bad,row,im))
  for key,val in (("crop","wrong.png"),("sha256","0"*64),("bounds",[1,2,3,4]),("fullSHA","0"*64),("sourceUUIDAfter","wrong"),("cameraAfter",[])):
   bad=copy.deepcopy(rec);bad[key]=val;plaque_refused("crop or source "+key,lambda:pb["independent_plaque_receipt"](bad,row,im))
  f=pa["out"]/rec["crop"];original=f.read_bytes();ci=Image.open(f).convert("RGB");assert ci.width!=ci.height
  altered=Image.frombytes("RGB",(ci.height,ci.width),ci.tobytes());altered.save(f);bad=copy.deepcopy(rec);bad["sha256"]=pa["sha"](f.read_bytes());plaque_refused("swapped actual encoded crop shape",lambda:pb["independent_plaque_receipt"](bad,row,im));f.write_bytes(original)
  for phaseName,key,val in (("before","sequence",11),("probeAfter","reads",6),("probeAfter","writes",1),("probeBefore","authority","reader"),("probeAfter","raw","changed"),("after","attempts",1)):
   bad=copy.deepcopy(rec["nativeFrame"]);bad[phaseName][key]=val;assert not pa["plaque_frame_bound"](bad,row,True) and not pb["independent_plaque_frame_bound"](bad,row,True);negative+=2;plaque_negatives.append("frame "+phaseName+" "+key)
  bad=copy.deepcopy(rec["nativeFrame"]);bad["probeAfter"]["nativeLease"]["held"][0]["clientId"]="wrong";assert not pa["plaque_frame_bound"](bad,row,True) and not pb["independent_plaque_frame_bound"](bad,row,True);negative+=2;plaque_negatives.append("lease drift")
  for key,val in (("sourceUUID","wrong"),("cameraUUID","wrong"),("rect",[120,80,1599,1200]),("backing",[1599,1200]),("projection",[0]*16)):
   bad=copy.deepcopy(rec["nativeFrame"]);bad["probeAfter"]["current"][key]=val;assert not pa["plaque_frame_bound"](bad,row,True) and not pb["independent_plaque_frame_bound"](bad,row,True);negative+=2;plaque_negatives.append("current "+key)
  for label,change in (("all-phase wrong authority",lambda p:p.update(authority="reader")),("all-phase wrong source",lambda p:[p[k].update(sourceUUID="wrong") for k in ("admitted","current")]),("all-phase nonnumeric dpr",lambda p:[p[k].update(dpr=True) for k in ("admitted","current")]),("all-phase wrong document loader",lambda p:p["document"]["frameTree"]["frameTree"]["frame"].update(loaderId="wrong"))):
   bad=copy.deepcopy(rec["nativeFrame"])
   for v in bad.values():change(v)
   assert not pa["plaque_frame_bound"](bad,row,True) and not pb["independent_plaque_frame_bound"](bad,row,True);negative+=2;plaque_negatives.append(label)
  receipt_path=pa["out"]/doc["receipt"];receipt_bytes=receipt_path.read_bytes();invalid=json.loads(receipt_bytes);invalid["requestIds"]=["wrong"];pa["save"](doc["receipt"],invalid);plaque_refused("named current-doc actual receipt mismatch",lambda:pb["independent_plaque_receipt"](rec,row,im));receipt_path.write_bytes(receipt_bytes)
  page.wrongRay=True;bad=pa["native_plaque"](page,n,im,shotname,14,row);assert bad["failedPredicates"]==["nineOwnRays"] and pa["visual_failures"][-1]["failed"]==["nineOwnRays"];plaque_refused("wrong real-shape owner deferred then independent strict red",lambda:pb["independent_plaque_receipt"](bad,row,im));page.wrongRay=False
  page.wrongFrame=True;plaque_refused("wrong admitted frame immediate",lambda:pa["native_plaque"](page,n,im,shotname,14,row));page.wrongFrame=False
 assert all("openEphysInspection" not in call[0] for call in page.calls)
# Actual producer/consumer source AST and both passive JS expressions syntax.
defs=[v.name for v in bt.body if isinstance(v,ast.FunctionDef)]
assert defs.count("native_plaque")==1 and defs.count("plaque_frame_receipt")==1 and defs.count("plaque_frame_bound")==1
mfn=next(v for v in bt.body if isinstance(v,ast.FunctionDef) and v.name=="metric");assert sum(isinstance(v,ast.Call) and isinstance(v.func,ast.Name) and v.func.id=="native_plaque" for v in ast.walk(mfn))==2
for n in ("native_plaque","plaque_frame_receipt"):
 node=next(v for v in bt.body if isinstance(v,ast.FunctionDef) and v.name==n)
 names=[v.func.id for v in ast.walk(node) if isinstance(v,ast.Call) and isinstance(v.func,ast.Name)];assert not set(names)&{"metric_data","raw","writes","shot","settle","pose","snapshot"}
 for v in ast.walk(node):
  if isinstance(v,ast.Constant) and isinstance(v.value,str) and (v.value.startswith("async k=>") or v.value.startswith("n=>import(")):
   assert all(word not in v.value for word in ("openEphysInspection","updateMatrixWorld","localToWorld","requestAnimationFrame","renderer.render("))
   subprocess.check_call(["node","-e","new Function('return ('+process.argv[1]+')')",v.value])
assert "independent_plaque_receipt(q,r,image)" in (plaque_qa_dir/"evidence-check.py").read_text() and "plaque-native-frame.json" in (plaque_qa_dir/"evidence-check.py").read_text()
print(json.dumps(dict(scope="actual local exact HTTP streams and modeled native-shaped adverse controls, original source CPU only; no actual browser",routes=rows,automaticIconHTTP=icon_http,negative=negative,realCompletedStreams=len(hr0),realConcurrentSecondOrdinalRefusal=True,modeledExactDocumentReciprocal=True,modeledExactHostActionRoster=len(acts),exactHistoricalMatrices=143,exactOriginalRayCPU=len(cpu["rows"]),localExactPostRows=len(result),typedSVGBounds=True,exactNativeCaptureModeled=True,sourceSVGModeled=svg_rows,exactFiveHoldCorrectionsModeled=True,actualOriginalTextureCPU={k:texture[k] for k in ("cropBox","sourceSD","nativeSD","correlation","gradientCorrelation","contrastRatio","gradientContrastRatio")},nativeObserverSyntax=js_receipts,secondHoldFourAdversariesModeled=True,thirdHoldSubpixelAliasCases=alias_cases,fullExactHistoricalBranchModeled=True,retainedActualResizeABAExact=True,resizeCapturePhaseAdverse=resize_negatives,restoredPlaqueProducerModeled=plaque_cases,restoredPlaqueAdverse=plaque_negatives),indent=2))
