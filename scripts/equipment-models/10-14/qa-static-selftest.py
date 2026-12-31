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
 env=dict(__builtins__=__builtins__,entry="/equipment-prototypes/10-14/current/index.html",base="http://127.0.0.1:13999",SimpleHTTPRequestHandler=SimpleHTTPRequestHandler,HTTPRedirectHandler=HTTPRedirectHandler,hashlib=hashlib,Path=Path,base64=base64,urlsplit=urlsplit,math=math,time=time,json=json,struct=struct,gzip=gzip,Image=Image,ImageStat=ImageStat,ImageDraw=ImageDraw,lock=threading.Lock(),out=out,prov=lambda x:None,dist=public,fixture_arm=None,fixture_receipts=[],fixture_epochs=[],http_rows=[],http_starts=[])
 exec(compile(ast.Module(body=found,type_ignores=[]),str(file),"exec"),env);return env
names={"REVIEW","chart_clip","chart_font","chart_anchors","consent_case_valid","stale_original_hidden","local_module_blob","FAVICON","FAVICON_MIME","FAVICON_BYTES","FAVICON_SHA","cdp_auto_icon","match_icon_server","exact_icon_body","cdp_icon_roster","ORBIT","ORBIT_RAW","ORBIT_STRIPPED","CONDITIONAL","UTF8_TEXT_ROUTES","BINARY_MIMES","MIMES","DEPARTURE_ROUTES","SOLVER_PATH","SOLVER_SHA","SOLVER_BYTES","sha","Quiet","typed_native","cdp_header","CDP_HEADERS","cdp_pair","cdp_module","cdp_module_roster","verified_initiator_frame","native_source_headers","exact_poison","native_transport_timing","native_extras","native_phase_proof","expected_native_bytes","server_body_match","server_body_candidates","typed_request_fields","icon_server_candidates","completed_server","reserve_http","finish_http","arm_fixture","disarm_fixture","_log_locked","save","server_stream_roster","document_roster","doc_key","expected_preactions","preaction_roster","typed_host_times","finite_pair","exact_roi_rays","exact_offset_points","native_event_times","exact_touch_stream","exact_touch_stream_legacy","native_frame_valid","native_phase_valid","native_phase_event","pointer_phase_prefix","pointer_phase_host","capture_event_shape","exact_capture_phases","exact_svg_visibility","texture_correspondence","gesture_action","exact_writer_bracket","exact_native_gesture","resize_capture_rects","mesh_owner_matches","historical_frame_bound","FOOTER_TEXT","footer_source_font","footer_pixels"}
a=namespace(q/"browser-qa.py",names);b=namespace(q/"evidence-check.py",{"chart_clip","chart_font","chart_anchors","consent_case_valid","stale_original_hidden","local_module_blob","exact_icon_gesture","exact_icon_request_headers","ENTRY","SOLVER","SOLVER_SHA","ORBIT","ORBIT_RAW","ORBIT_STRIPPED","CONDITIONAL","MIMES","exact_host_ns","valid_css_point","independently_ordered_roi","independently_ordered_offsets","independent_event_times","independently_typed_touch","independently_typed_touch_legacy","native_frame_valid","native_phase_valid","native_phase_event","pointer_phase_prefix","pointer_phase_host","matrix_point","independently_visible_svg","hdr","headers","check_cdp_transport","independent_texture_correspondence","verify_texture_receipt","exact_encoded_crop","sha","independent_mesh_owner_matches","independent_historical_frame_bound","independent_gesture_action","independent_writer_bracket","independent_gesture_shape","independent_resize_capture_rects","independent_native_gesture","FOOTER_TEXT","independent_footer_source_font","independent_footer_pixels"})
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
document=actual_base+"/equipment-prototypes/10-14/current/index.html";source_url=actual_base+a["SOLVER_PATH"];frame="cdp-frame";loader="cdp-loader"
source_headers={"Content-Type":"text/javascript; charset=utf-8","Content-Length":str(len(solver)),"Cache-Control":"no-store, max-age=0"}
pw=[dict(path=a["SOLVER_PATH"],url=source_url,resourceType="fetch",method="GET",status=200,responseHeaders={k.lower():v for k,v in source_headers.items()},requestHeaders={},requestId=99)]
def event(kind,record,seq):return dict(page="static",event=kind,sequence=seq,observedNs=seq*1000,record=record)
events=[event("Network.requestWillBeSent",dict(requestId="r1",frameId=frame,loaderId=loader,documentURL=document,type="Fetch",request=dict(url=source_url,method="GET",headers={}),initiator={"type":"script","stack":{"callFrames":[{"url":actual_base+"/equipment-prototypes/10-14/current/session.mjs"}]}}),1),event("Network.responseReceived",dict(requestId="r1",loaderId=loader,type="Fetch",response=dict(url=source_url,status=200,headers=source_headers)),2),event("Network.loadingFinished",dict(requestId="r1"),3)]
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
expected_frame=dict(url=actual_base+"/equipment-prototypes/10-14/current/session.mjs",functionName="verified")
assert a["verified_initiator_frame"]({"stack":{"callFrames":[expected_frame]}},actual_base)==expected_frame
assert a["verified_initiator_frame"]({"stack":{"callFrames":[],"parent":{"callFrames":[expected_frame]}}},actual_base)==expected_frame
for f in ({**expected_frame,"url":"https://bad.invalid"+expected_frame["url"]},{**expected_frame,"url":expected_frame["url"]+"?wrong"},{**expected_frame,"functionName":"other"},{**expected_frame,"url":actual_base+"/other","note":expected_frame["url"]}):
 assert a["verified_initiator_frame"]({"stack":{"callFrames":[f]}},actual_base) is None;negative+=1
# Exact same native original body observed; actual fixture must be exact first byte XOR.
mutated=bytes([solver[0]^1])+solver[1:];assert len(solver)==2410 and hashlib.sha256(solver).hexdigest()==a["SOLVER_SHA"]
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
z=copy.deepcopy(events);z[-1]["record"]["headers"]["Content-Range"]="bytes 0-1/2410";refuse(lambda:a["native_extras"](z,"r1",z[:3]))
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
# Complete modeled native-shaped receipt; no actual Chrome evidence.
MK="bts.instrument.10-14.current.v1";mu="http://127.0.0.1:13999/equipment-prototypes/10-14/current/index.html"
ml=[dict(name=MK,mode="exclusive",clientId="modeled-client")];md={"documentKey":["model",1,1,mu],"cdpAnchor":{"url":mu},"receiptCompletedMonotonicNs":1}
ms=dict(sourceUUID="model-source",cameraUUID="model-camera",sceneUUID="model-scene",reviewVisible=True,canvasVisible=True)
ids={k:ms[k] for k in ("sourceUUID","cameraUUID","sceneUUID")}
def mf(seq=10,zoom=1,orient=0,clock=0):return dict(observedTime=clock,documentURL=mu,timeOrigin=1234.,topDocument=True,rendererUUIDOwner=True,sequence=seq,camera=[[orient,0,1],[0,0,0,1],zoom,[1.]*16],rect=[120,80,800,600],backing=[800,600],viewport=[1840,1360],**ids)
def me(seq=10,reads=3,zoom=1):return dict(raw="A",writes=2,attempts=2,reads=reads,draws=seq,authority="Exclusive writer lease",nativeLease={"held":ml,"pending":[]},held=[dict(name=MK,mode="exclusive")],scene=ms)
def phase(name,rows,seq=10,reads=3,zoom=1,orient=0,host=100):return dict(name=name,native=copy.deepcopy(rows),evidence=me(seq,reads),frame=mf(seq,zoom,orient,max((v["observedTime"]+.5 for v in rows),default=0)),document=md,localObservedTime=max((v["observedTime"]+.5 for v in rows),default=0),observedMonotonicNs=host)
def mo(node):return dict(uuid="orig-"+node,index=0 if node=="fixed_clear_dry_endcaps" else 1,originalName=node,nodeName=node,rootUUID=ms["sourceUUID"],world=[1.]*16)
mr=dict(meshes=[mo("fixed_clear_dry_endcaps"),mo("block_display_toggle")],**ids)
def touchrow(k,id,primary,t,button=0,device="touch",target="instrument",buttons=None,seq=10,orient=0,node="fixed_clear_dry_endcaps",x=400,y=300):
 f=mf(seq,orient=orient,clock=t+.3);o=mo(node);doc=target is None
 return dict(kind=k,id=id,pointerId=id,primary=primary,trusted=True,type=device,pointerType=device,target=target,targetNode="#document" if doc else "CANVAS",targetInstrument=not doc,targetDocument=doc,currentDocument=True,button=button,buttons=int(k=="pointerdown") if buttons is None else buttons,nativeTime=t,observedTime=t+.25,x=x,y=y,ray=None if doc else dict(owned=True,owner=o,hit=dict(sourceNode=node,node=node,uuid=o["uuid"],point=[1,0,0],distance=1,action=None if node=="fixed_clear_dry_endcaps" else dict(type="insert",p=None)),rayOrigin=[0,0,0],rayDirection=[1,0,0],camera=f["camera"],rect=f["rect"],frameSequence=seq,**ids),frame=f,raw="A",authority="Exclusive writer lease",reads=3,writes=2,attempts=2,**ids)
def touchcase(rows):
 downs=[v for v in rows if v["kind"]=="pointerdown"]
 return dict(rows=rows,rawBefore="A",rawAfter="A",writesBefore=2,writesAfter=2,attemptsBefore=2,attemptsAfter=2,hitBefore="Passive documentary source",hitAfter="Passive documentary source",sourceRoster=mr,issueMonotonicNs=110,observedMonotonicNs=310,phases=[phase("before",[],host=100),phase("down",downs,host=200),phase("terminal",rows,host=300)])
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
document_cancel=touchcase([touchrow("pointerdown",21,True,1),touchrow("pointercancel",21,True,2,-1,target=None)])
assert a["exact_touch_stream"](document_cancel,False) and b["independently_typed_touch"](document_cancel,False)
for field,value in (("targetNode","DIV"),("targetDocument",True),("currentDocument",False),("pointerId",-4),("buttons",False),("authority","Inspection-only"),("frame",{}),("sourceUUID","foreign-source"),("ray",None)):
 bad=copy.deepcopy(mx);bad["rows"][0][field]=value;bad["phases"][1]["native"][0]=bad["rows"][0];bad["phases"][2]["native"][0]=bad["rows"][0];assert not a["exact_touch_stream"](bad,True) and not b["independently_typed_touch"](bad,True),(field,value);negative+=2
# Earlier contradictory top envelope was accepted despite exact native phase raw/counters.
for edits in ({"rawBefore":"forged","rawAfter":"forged","writesBefore":False,"writesAfter":False,"attemptsBefore":True,"attemptsAfter":True,"issueMonotonicNs":-1,"observedMonotonicNs":False},{"rawBefore":"forged","rawAfter":"forged"},{"writesBefore":False,"writesAfter":False},{"attemptsBefore":True,"attemptsAfter":True},{"issueMonotonicNs":-1},{"observedMonotonicNs":False},{"issueMonotonicNs":201},{"observedMonotonicNs":299}):
 bad=copy.deepcopy(mx);bad.update(edits);assert not a["exact_touch_stream"](bad,True) and not b["independently_typed_touch"](bad,True);negative+=2
# A real admitted terminal phase can advance frame sequence, but cannot
# retroactively authorize a future frame for the earlier native down.
recent=copy.deepcopy(mx)
for v in recent["rows"][2:]:v["frame"]["sequence"]=11;v["ray"]["frameSequence"]=11
recent["phases"][-1]=phase("terminal",recent["rows"],seq=11,host=300)
assert a["exact_touch_stream"](recent,True) and b["independently_typed_touch"](recent,True)
bad=copy.deepcopy(recent);bad["rows"][0]["frame"]["sequence"]=11;bad["rows"][0]["ray"]["frameSequence"]=11
for ph0 in bad["phases"]:
 if ph0["native"]:ph0["native"][0]=copy.deepcopy(bad["rows"][0])
assert not a["exact_touch_stream"](bad,True) and not b["independently_typed_touch"](bad,True);negative+=2
for alias in ("referer","sec-fetch-dest","sec-fetch-mode","sec-fetch-site"):
 z=copy.deepcopy(events);z[0]["record"]["request"]["headers"]={alias:"one",alias.upper():"two"};refuse(lambda:a["cdp_pair"](z,frame,loader,document,pw))
z=copy.deepcopy(events);z[0]["record"]["request"]["headers"]={"Referer":"https://foreign.invalid/"};refuse(lambda:a["cdp_pair"](z,frame,loader,document,pw))
# Distinct actual known SVG attributes and typed visible/hidden boxes; no synthetic native outcome claim.
visible=dict(chartHidden=False,chartChildren=7,chartDisplay="block",chartBox=[251.5,280],chartText=["Nominal 85 × 120 mm seat","+X →","+Y ↑","65 × 80 mm inert drawing block"])
hidden=dict(chartHidden=True,chartChildren=0,chartDisplay="none",chartBox=[0,0],chartText=[])
for q0,flag in ((visible,True),(hidden,False)):
 assert a["exact_svg_visibility"](q0,flag) and b["independently_visible_svg"](q0,flag)
 for k,v in (("chartHidden",1),("chartChildren",True),("chartDisplay","inline"),("chartDisplay"," hidden "),("chartBox",[None,1]),("chartBox",[0,1]) if flag else ("chartBox",[1,1]),("chartText",["wrong"])):
  z=copy.deepcopy(q0);z[k]=v;assert not a["exact_svg_visibility"](z,flag) and not b["independently_visible_svg"](z,flag);negative+=2
# Original dry geometry CPU only. Independent raw native-shaped source ray
# computation and exact original matrix proof; no browser/actual image claim.
geom=namespace(q/"evidence-check.py",{"matrix_point","gltf","mul","trs","worlds","acc","triangles","cross","dot","sub","ray_nearest","closevec","project_point","source_positions"})
src=(public/"equipment/10-14/dry-fixture.glb").read_bytes();historic=gzip.decompress((public/"simulations/crystal-palace/working-models/10-14.glb.gz").read_bytes());D,DB=geom["gltf"](src);H,HB=geom["gltf"](historic);DW=geom["worlds"](D,[0,0,0]);HW=geom["worlds"](H,[0,-.928,.615]);DT=geom["triangles"](D,DB,DW);HT=geom["triangles"](H,HB,HW);geom.update(DT=DT,HT=HT,D=D,DW=DW,H=H,HW=HW);assert len(DT)==848 and len(HT)==10786 and len(DW)==39 and len(HW)==30 and all(len(v["matrix"])==16 for v in H["nodes"])
repo=public.parent
js="""import fs from 'node:fs';import z from 'node:zlib';import * as R from './public/equipment-prototypes/10-14/current/rig.mjs';const b=fs.readFileSync('public/equipment/10-14/dry-fixture.glb'),h=z.gunzipSync(fs.readFileSync('public/simulations/crystal-palace/working-models/10-14.glb.gz')),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),g=R.makeGeometry(ab(b)),old=R.makeGeometry(ab(h),true),src=R.sourceCheck(g,old),T=R.T,rows=[];for(const [n,node] of [['front','block_display_toggle'],['front','tag_display_toggle'],['front','fixed_clear_dry_endcaps'],['front','contrast_marker'],['donorCommon','block_display_toggle']]){const p=R.POSES[n],c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width*3/8,-p.width*3/8,.0002,14);c.position.fromArray(p.eye);c.lookAt(...p.target);c.updateMatrixWorld(true);let o=g.get(node),v=new T.Vector3().applyMatrix4(o.matrixWorld).project(c),x=120+(v.x+1)*400,y=80+(1-v.y)*300;const samples=[-.5,0,.5].flatMap(dx=>[-.5,0,.5].map(dy=>{const point=[Math.fround(x+dx),Math.fround(y+dy)],r=new T.Raycaster();r.setFromCamera(new T.Vector2(2*(point[0]-120)/800-1,1-2*(point[1]-80)/600),c);return {point,hit:R.firstHit(r,g,[],p.mode==='review')}}));rows.push({n,node,camera:[c.position.toArray(),c.quaternion.toArray(),c.zoom,c.projectionMatrix.elements.slice()],samples})}console.log(JSON.stringify({rows,matrices:old.nodes.map(o=>({matrix:o.matrix.elements,world:o.matrixWorld.elements,auto:o.matrixAutoUpdate}))}))"""
cpu=json.loads(subprocess.check_output(["node","--input-type=module","-e",js],cwd=repo));assert len(cpu["matrices"])==30
for i,v in enumerate(cpu["matrices"]):assert v["matrix"]==H["nodes"][i]["matrix"] and not v["auto"] and geom["closevec"](v["world"],HW[i][0],1e-12)
for v in cpu["rows"]:
 for r in v["samples"]:
  best=geom["ray_nearest"](v["camera"],[120,80,800,600],r["point"]);assert best[2]==v["node"]==r["hit"]["sourceNode"] and abs(best[0]-r["hit"]["distance"])<1e-6
# Exercise the exact original source withdrawal, not a copied native receipt.
# Modeled visibility snapshots from pinned original mesh, source dimensions,
# original Three.js transforms and actual applyDocumentary() code only.
stale_js="""import fs from 'node:fs';import z from 'node:zlib';import * as R from './public/equipment-prototypes/10-14/current/rig.mjs';const b=fs.readFileSync('public/equipment/10-14/dry-fixture.glb'),h=z.gunzipSync(fs.readFileSync('public/simulations/crystal-palace/working-models/10-14.glb.gz')),ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),g=R.makeGeometry(ab(b)),old=R.makeGeometry(ab(h),true),src=R.sourceCheck(g,old),T=R.T,scene=new T.Scene(),camera=new T.OrthographicCamera();scene.add(g.root,old.root);old.root.visible=false;const vis=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true},part=o=>({uuid:o.uuid,world:o.matrixWorld.elements.slice(),localMatrix:o.matrix.elements.slice(),quaternion:o.quaternion.toArray(),position:o.position.toArray(),scale:o.scale.toArray(),visible:vis(o)}),take=known=>{scene.updateMatrixWorld(true);const coverParts=Object.fromEntries(['inert_block','block_display_toggle','baseplate','fixed_clear_dry_endcaps','tag_display_toggle','solid_mock_block'].map(n=>[n,part(g.get(n))])),passiveParts=Object.fromEntries(['contrast_marker','capped_dummy_left_plug','capped_dummy_right_plug','blank_left_label_plate','blank_right_label_plate'].map(n=>[n,part(g.get(n))]));return {sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:g.root.uuid,historyUUID:old.root.uuid,sourceRest:part(g.root),cover:coverParts.inert_block,tag:coverParts.tag_display_toggle,coverParts,passiveParts,sourceVisible:vis(g.root),historyVisible:vis(old.root),labelParts:['Authored_left_TAG-A','Authored_left_TAG-B','Authored_right_TAG-A','Authored_right_TAG-B'].map((name,i)=>({name,visible:known&&(i===0||i===3)}))}};R.applyDocumentary(src,{visible:true,parameters:{xMm:0,yMm:0}},'review');const a=take(true);R.applyDocumentary(src,null,'reference');const b0=take(false);console.log(JSON.stringify([a,b0]));"""
known0,unknown0=json.loads(subprocess.check_output(["node","--input-type=module","-e",stale_js],cwd=repo))
assert a["stale_original_hidden"](known0,unknown0) and b["stale_original_hidden"](known0,unknown0)
assert known0["cover"]["visible"] is True and unknown0["cover"]["visible"] is False and unknown0["coverParts"]["solid_mock_block"]["visible"] is False
for mut in ("old-positive-cover","integer-false-cover","true-solid","integer-false-solid","true-tag","integer-false-tag","wrong-cover-uuid","wrong-solid-uuid","wrong-source-uuid","wrong-root-position","no-original-source","wrong-rest","wrong-child-local","nonnumeric-matrix","missing-tag","wrong-tag-roster","changed-passive","wrong-history"):
 x,y=copy.deepcopy(known0),copy.deepcopy(unknown0)
 if mut in ("old-positive-cover","integer-false-cover"):y["cover"]["visible"]=y["coverParts"]["inert_block"]["visible"]=True if mut=="old-positive-cover" else 0
 elif mut in ("true-solid","integer-false-solid"):y["coverParts"]["solid_mock_block"]["visible"]=True if mut=="true-solid" else 0
 elif mut in ("true-tag","integer-false-tag"):y["labelParts"][0]["visible"]=True if mut=="true-tag" else 0
 elif mut=="wrong-cover-uuid":y["cover"]["uuid"]=y["coverParts"]["inert_block"]["uuid"]="foreign"
 elif mut=="wrong-solid-uuid":y["coverParts"]["solid_mock_block"]["uuid"]="foreign"
 elif mut=="wrong-source-uuid":y["sourceUUID"]=y["sourceRest"]["uuid"]="foreign"
 elif mut=="wrong-root-position":y["sourceRest"]["position"]=[1,0,0]
 elif mut=="no-original-source":y["sourceVisible"]=False
 elif mut=="wrong-rest":y["cover"]["position"]=y["coverParts"]["inert_block"]["position"]=[0,0,0]
 elif mut=="wrong-child-local":y["coverParts"]["solid_mock_block"]["localMatrix"][13]=0
 elif mut=="nonnumeric-matrix":y["cover"]["world"][0]=y["coverParts"]["inert_block"]["world"][0]=True
 elif mut=="missing-tag":y["labelParts"].pop()
 elif mut=="wrong-tag-roster":y["labelParts"][0]["name"]="foreign"
 elif mut=="changed-passive":y["passiveParts"]["contrast_marker"]["visible"]=False
 else:y["historyVisible"]=True
 assert not a["stale_original_hidden"](x,y) and not b["stale_original_hidden"](x,y),mut;negative+=2
# Exact independent frozen raw donor node records corroborate all nine
# new original static/passive native identity receipt poses.
static_nodes={"baseplate":0,"block_display_toggle":36,"fixed_clear_dry_endcaps":8,"tag_display_toggle":37}
passive_nodes={"contrast_marker":38,"capped_dummy_left_plug":25,"capped_dummy_right_plug":31,"blank_left_label_plate":24,"blank_right_label_plate":30}
for roster,nodes in (("coverParts",static_nodes),("passiveParts",passive_nodes)):
 for k,i in nodes.items():
  v=D["nodes"][i];p0=v["translation"];m0=[1,0,0,0,0,1,0,0,0,0,1,0,*p0,1]
  assert v["name"]==k and not any(z in v for z in ("rotation","scale","matrix")) and all(q0[roster][k]["position"]==p0 and q0[roster][k]["world"]==q0[roster][k]["localMatrix"]==m0 and q0[roster][k]["visible"] is True for q0 in (known0,unknown0))
# Exact reviewer paired malformed receipts passed the old equality-only
# scope. Both helper versions must now reject even if both phases agree.
for mut in ("empty-passive","null-marker","empty-uuid-base","forged-base-position","forged-passive-position","missing-marker","extra-passive","empty-uuid-marker","duplicate-uuid","wrong-passive-world","wrong-static-local","nonnumeric-static-scale","wrong-passive-quaternion","integer-passive-visible","wrong-static-visibility"):
 x,y=copy.deepcopy(known0),copy.deepcopy(unknown0)
 for z in (x,y):
  if mut=="empty-passive":z["passiveParts"]={}
  elif mut=="null-marker":z["passiveParts"]["contrast_marker"]=None
  elif mut=="empty-uuid-base":z["coverParts"]["baseplate"]["uuid"]=""
  elif mut=="forged-base-position":z["coverParts"]["baseplate"]["position"]=[999,999,999]
  elif mut=="forged-passive-position":z["passiveParts"]["contrast_marker"]["position"]=[999,999,999]
  elif mut=="missing-marker":del z["passiveParts"]["contrast_marker"]
  elif mut=="extra-passive":z["passiveParts"]["foreign"]=z["passiveParts"]["contrast_marker"]
  elif mut=="empty-uuid-marker":z["passiveParts"]["contrast_marker"]["uuid"]=""
  elif mut=="duplicate-uuid":z["passiveParts"]["contrast_marker"]["uuid"]=z["coverParts"]["baseplate"]["uuid"]
  elif mut=="wrong-passive-world":z["passiveParts"]["contrast_marker"]["world"][12]=999
  elif mut=="wrong-static-local":z["coverParts"]["baseplate"]["localMatrix"][13]=999
  elif mut=="nonnumeric-static-scale":z["coverParts"]["baseplate"]["scale"][0]=True
  elif mut=="wrong-passive-quaternion":z["passiveParts"]["contrast_marker"]["quaternion"]=[0,1,0,0]
  elif mut=="integer-passive-visible":z["passiveParts"]["contrast_marker"]["visible"]=1
  else:z["coverParts"]["baseplate"]["visible"]=False
 assert not a["stale_original_hidden"](x,y) and not b["stale_original_hidden"](x,y),mut;negative+=2
# Original product authority, live raw, lease and all older SVG predicates
# remain unchanged: this is a scoped hidden-body correction, not a bypass.
# Construct original modeled fixture set, dual post helper tests; not actual browser.
canon=json.loads(subprocess.check_output(["node","scripts/equipment/10-14/canonical-current.mjs"],cwd=repo));folder=Path(scratch.name)/"post";folder.mkdir();actual=[]
for v in canon:
 name="modeled-"+str(v["id"]);d=json.loads(v["derived"]);file=name+"-diagnostic.json";(folder/file).write_text(v["derived"]);actual.append(dict(name=name,raw=v["raw"],savedRaw=v["raw"],state=json.loads(v["raw"])["state"],capture=d["record"] is not None,diagnosticFile=file))
f=folder/"browser-raw-rows.json";f.write_text(json.dumps(actual));cmd=["node","scripts/equipment-models/10-14/post-replay.mjs",str(f)];result=json.loads(subprocess.check_output(cmd,cwd=repo));assert len(result)==len(actual)==12
for field,value in (("raw","{}"),("savedRaw","bad"),("capture",True),("diagnosticFile","../other")):
 bad=copy.deepcopy(actual);bad[0][field]=value;f.write_text(json.dumps(bad));assert subprocess.run(cmd,cwd=repo,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode!=0;negative+=1
f.write_text(json.dumps(actual))
# Both science implementations reject stale/altered original report fields.
sc=namespace(q/"browser-qa.py",{"exact_replay","expected_append","report_rows"});iv=namespace(q/"evidence-check.py",{"original_science","append_input"});
for row in canon:
 d=json.loads(row["derived"]);e=json.loads(row["raw"]);sc["exact_replay"](d,e["state"]);iv["original_science"](d,e["state"])
 if d["record"] is not None:
  for k,val in (("marginMm",{"left":99}),("fitStatus","physical-fit"),("revision",99),("dimensionsUnit","m"),("origin","real"),("parameters",dict(xMm=999))):
   x=copy.deepcopy(d);x["record"][k]=val;refuse(lambda:sc["exact_replay"](x,e["state"]));refuse(lambda:iv["original_science"](x,e["state"]))
  x=copy.deepcopy(d);x["flags"]["actualSpecimen"]=True;refuse(lambda:sc["exact_replay"](x,e["state"]));refuse(lambda:iv["original_science"](x,e["state"]))
# Producer/consumer exact file roster; all referenced Python globals resolve.
import symtable,builtins
for file0 in ("browser-qa.py","evidence-check.py"):
 code=(q/file0).read_text();root=ast.parse(code);table=symtable.symtable(code,file0,"exec");decl={x.get_name() for x in table.get_symbols() if x.is_assigned() or x.is_imported() or x.is_namespace()}|set(dir(builtins))
 def check_scope(t):
  assert all(x.get_name() in decl for x in t.get_symbols() if x.is_global() and x.is_referenced()),t.get_name()
  for c in t.get_children():check_scope(c)
 check_scope(table);functions=[n.name for n in root.body if isinstance(n,ast.FunctionDef)];assert len(functions)==len(set(functions))
 for node in ast.walk(root):
  if isinstance(node,ast.Call) and isinstance(node.func,ast.Attribute):assert not (node.func.attr=="route" and isinstance(node.func.value,ast.Name) and node.func.value.id in ("p","page","c","context"))
prog=(q/"browser-qa.py").read_text();check=(q/"evidence-check.py").read_text()
assert all(n in prog and n in check for n in ("native-capture-phases.json","native-pointer-guard.json","native-wheel-control.json","native-unheld-","invalid-drawing.json","dry-inputs.json"))
assert {"native_plaque","native_wheel_key_guard","native_unheld_move","detached_label_proof","set_drawing","source_pointer","metric","final_transport_roster","assert_station_roster"}<={n.name for n in ast.parse(prog).body if isinstance(n,ast.FunctionDef)}
assert "Reflect.apply(nativeResponseBody,this,args)" in prog and "getScreenCTM" in prog and "qaFrame.camera" in prog
for row in cpu["rows"]:
 wrong=geom["ray_nearest"](row["camera"],[120,80,800,600],[0,0]);assert wrong is None or wrong[2]!=row["node"];negative+=1
# Explicit prospective typed native-shaped wheel/capture receipt controls.
# Model fields are deliberately named/model, never a native browser result.
wv=namespace(q/"browser-qa.py",{"exact_wheel_rows","native_event_times","exact_unheld_receipt","UNHELD_TRANSPORT_SOURCE","unheld_driver_specs","unheld_exact_value","unheld_phase_join","unheld_driver_receipts","exact_writer_bracket","native_frame_valid","native_phase_valid","native_phase_event","pointer_phase_prefix","pointer_phase_host","mesh_owner_matches","wheel_native_binding","wheel_reset_keys","wheel_observer_order","native_touch_motion_valid"})
iv=namespace(q/"evidence-check.py",{"independent_wheel_rows","independent_event_times","independent_unheld_receipt","UNHELD_TRANSPORT_SOURCE","unheld_driver_specs","unheld_exact_value","unheld_phase_join","unheld_driver_receipts","independent_writer_bracket","native_frame_valid","native_phase_valid","native_phase_event","pointer_phase_prefix","pointer_phase_host","independent_mesh_owner_matches","wheel_native_binding","wheel_reset_keys","wheel_observer_order","native_touch_motion_valid"})
wv["key"]=iv["K"]=MK
names0=["synthetic-wheel","ordinary-wheel","native-pinch","synthetic-control-down-then-native-pinch","genuine-control-down","synthetic-control-up-then-native-wheel","genuine-control-up","native-pinch-after-control-up"]
patterns=[[("wheel",False,None)],[("wheel",True,None)],[("wheel",True,None)],[("keydown",False,"Control"),("wheel",True,None)],[("keydown",True,"Control")],[("keyup",False,"Control"),("wheel",True,None)],[("keyup",True,"Control")],[("wheel",True,None)]]
def we(k,t,key0,i,j,seq,reads,zoom,clock):
 iswheel=k=="wheel";return dict(kind=k,trusted=t,key=key0,ctrl=(i not in (0,1)) if iswheel else k=="keydown",current="document",target="instrument" if iswheel else "#document",targetNode="CANVAS" if iswheel else "#document",targetInstrument=iswheel,targetDocument=not iswheel,deltaY=-100 if iswheel else None,deltaX=0 if iswheel else None,deltaMode=0 if iswheel else None,x=400 if iswheel else None,y=300 if iswheel else None,nativeTime=clock+j,observedTime=clock+.25+j,raw="A",reads=reads,writes=2,attempts=2,authority="Exclusive writer lease",frame=mf(seq,zoom,clock=clock+.3+j))
def ws(p):
 e=p["evidence"];f=p["frame"];return dict(phase=p,raw=e["raw"],writes=e["writes"],attempts=e["attempts"],reads=e["reads"],sequence=f["sequence"],authority=e["authority"],lease=ml,document=p["document"],scene=e["scene"],camera=f["camera"],events=p["native"])
def wphase(name,rows,seq,reads,zoom,clock,host,companion=None):
 p=phase(name,rows,seq=seq,reads=reads,zoom=zoom,host=host);p["localObservedTime"]=clock;p["frame"]["observedTime"]=clock
 if companion is not None:p["companion"]=copy.deepcopy(companion)
 return p
wr=[];prefix=[];reset_prefix=[];seq=10;reads=3;zoom=1
for i,(name,pattern) in enumerate(zip(names0,patterns)):
 clock=10+20*i;host=100+1000*i;reset=None
 if i in (2,3,4,7):
  x=wphase("before",reset_prefix,seq,reads,zoom,clock-8,host-80,prefix)
  keys=[dict(we(kind,True," ",i,j,seq,reads,zoom,clock-6),ctrl=False,targetNode="BUTTON",target="BUTTON",targetDocument=False,pose="front") for j,kind in enumerate(("keydown","keyup"))]
  click=dict(we("click",True,None,i,0,seq,reads,zoom,clock-3),ctrl=False,targetNode="BUTTON",target="BUTTON",targetDocument=False,pose="front")
  prefix=prefix+keys;reset_prefix=reset_prefix+[click];seq+=1;reads+=1;zoom=1
  y=wphase("after",reset_prefix,seq,reads,zoom,clock-2,host-20,prefix);reset=dict(before=x,after=y,event=click)
 before=ws(wphase("before",prefix,seq,reads,zoom,clock-1,host))
 ev=[we(k,t,key0,i,j,seq,reads,zoom,clock) for j,(k,t,key0) in enumerate(pattern)]
 prefix=prefix+ev
 if i not in (0,4,6):seq+=1;reads+=1;zoom=1.05 if i in (1,5) else 1.67
 after=ws(wphase("after",prefix,seq,reads,zoom,clock+len(ev),host+100));wr.append(dict(name=name,point=[400,300],before=before,after=after,events=ev,reset=reset,issueMonotonicNs=host+10,driverReturnedMonotonicNs=host+50,observedMonotonicNs=host+110))
assert wv["exact_wheel_rows"](wr) and iv["independent_wheel_rows"](wr)
for idx,field,value in ((0,"trusted",True),(1,"deltaY",-99),(2,"ctrl",False),(3,"trusted",True),(4,"key","Shift"),(5,"current","other"),(6,"nativeTime",-1),(7,"deltaMode",1),(0,"target","document"),(0,"targetInstrument",False),(1,"x",-4),(1,"deltaMode",False),(2,"frame",{}),(3,"authority","Inspection-only")):
 bad=copy.deepcopy(wr);n=len(bad[idx]["before"]["events"]);bad[idx]["events"][0][field]=value
 for row0 in bad[idx:]:
  for side in ("before","after"):
   if len(row0[side]["events"])>n:row0[side]["events"][n][field]=value;row0[side]["phase"]["native"][n][field]=value
  if row0["reset"]:
   for side in ("before","after"):
    if len(row0["reset"][side]["companion"])>n:row0["reset"][side]["companion"][n][field]=value
 assert not wv["exact_wheel_rows"](bad) and not iv["independent_wheel_rows"](bad),(idx,field);negative+=2
for field,value in (("document",{}),("authority","inspection only"),("attempts",1),("raw","different"),("lease",[]),("sequence",99),("reads",0),("camera",[[],[],1,[]])):
 bad=copy.deepcopy(wr);bad[1]["after"][field]=value;assert not wv["exact_wheel_rows"](bad) and not iv["independent_wheel_rows"](bad),field;negative+=2
bad=copy.deepcopy(wr);bad[2]["reset"]=None;assert not wv["exact_wheel_rows"](bad) and not iv["independent_wheel_rows"](bad);negative+=2
for field,value in (("trusted",False),("pose","tags"),("targetNode","DIV")):
 bad=copy.deepcopy(wr);bad[2]["reset"]["event"][field]=value;assert not wv["exact_wheel_rows"](bad) and not iv["independent_wheel_rows"](bad);negative+=2
for mutate in ("after-empty","before-extra","nonreset-gap","reset-omitted","reset-extra","reset-foreign","reset-wrong-phase","reset-click-prefix","backward-host"):
 bad=copy.deepcopy(wr)
 if mutate=="after-empty":bad[1]["after"]["phase"]["native"]=[]
 elif mutate=="before-extra":bad[1]["before"]["phase"]["native"]=[{"observedTime":0,"kind":"unrelated"}]
 elif mutate=="nonreset-gap":bad[1]["before"]["events"]=[];bad[1]["before"]["phase"]["native"]=[]
 elif mutate=="reset-omitted":bad[2]["reset"]["after"]["companion"]=[]
 elif mutate=="reset-extra":bad[2]["reset"]["after"]["companion"].append(copy.deepcopy(bad[2]["reset"]["after"]["companion"][-1]))
 elif mutate=="reset-foreign":
  n=len(bad[2]["reset"]["before"]["companion"]);bad[2]["reset"]["after"]["companion"][n]["targetNode"]="DIV";bad[2]["before"]["events"][n]["targetNode"]="DIV";bad[2]["before"]["phase"]["native"][n]["targetNode"]="DIV"
 elif mutate=="reset-wrong-phase":
  n=len(bad[2]["reset"]["before"]["companion"]);bad[2]["reset"]["after"]["companion"][n]["observedTime"]=0;bad[2]["before"]["events"][n]["observedTime"]=0;bad[2]["before"]["phase"]["native"][n]["observedTime"]=0
 elif mutate=="reset-click-prefix":bad[3]["reset"]["before"]["native"]=[];bad[3]["reset"]["after"]["native"]=[bad[3]["reset"]["event"]]
 else:bad[1]["before"]["phase"]["observedMonotonicNs"]=1
 assert not wv["exact_wheel_rows"](bad) and not iv["independent_wheel_rows"](bad),mutate;negative+=2
def ue(k,t,button,buttons,x):return touchrow(k,1,True,t,button,"mouse",buttons=buttons,node="block_display_toggle",x=x)
us=[ue("pointerdown",1,0,1,400),ue("gotpointercapture",2,-1,1,400),ue("pointermove",3,-1,1,401),ue("lostpointercapture",4,-1,0,0),ue("pointermove",5,-1,0,402),ue("pointerup",6,0,0,401)]
u0=phase("before",[],host=100);u=dict(complete=True,issueMonotonicNs=50,observedMonotonicNs=610,pointerId=1,pointerType="mouse",documentBefore=md,documentAfter=md,before=u0["evidence"],initialPhase=u0,projection={"nodeUUID":"orig-block_display_toggle","point":[400,300]},sourceRoster=mr,start=[400,300],move1=[401,300],move2=[402,300],terminalPoint=[401,300],phases=[dict(phase(n,us[:count],host=200+j*100),captured=cap) for j,(n,count,cap) in enumerate(zip(["down","got","release","unheld","terminal"],[1,3,3,5,6],[True,True,False,False,False]))])
# Modeled complete immediate input receipts retain the actual intended
# independent phase chronology, never claimed as a Chrome observation.
def observe_model(p,cap,pid,host=None,native=None,clock=None):
 r=copy.deepcopy(p);r.pop("name",None);r.update(observationErrors=[],captured=cap,pointerIdObserved=pid)
 if host is not None:r["observedMonotonicNs"]=host
 if native is not None:r["native"]=copy.deepcopy(native)
 if clock is not None:r["localObservedTime"]=clock;r["frame"]["observedTime"]=clock
 return r
def model_unheld_receipts(q0):
 q0["transportSource"]=copy.deepcopy(wv["UNHELD_TRANSPORT_SOURCE"])
 q0["initialPhase"]=observe_model(q0["initialPhase"],None,None)
 q0["phases"]=[dict(name=v["name"],**observe_model(v,v["captured"],q0["pointerId"])) for v in q0["phases"]]
 ph=q0["phases"];q0["preparationBefore"]=observe_model(q0["initialPhase"],None,None,host=60)
 prior=[q0["preparationBefore"],q0["initialPhase"]]+ph[:4]
 post=[observe_model(q0["initialPhase"],None,None,host=90),observe_model(ph[0],True,q0["pointerId"]),observe_model(ph[1],True,q0["pointerId"],host=260,native=ph[0]["native"],clock=1.9),observe_model(ph[2],False,q0["pointerId"]),observe_model(ph[3],False,q0["pointerId"],host=460,native=ph[3]["native"][:4],clock=4.75),observe_model(ph[4],False,q0["pointerId"],host=590)]
 specs=wv["unheld_driver_specs"](q0)
 q0["driverReceipts"]=[dict(name=n,spec=spec,before=a,after=b,stream="qaPointer" if i==0 else "qaCaptureEvents",preparedMonotonicNs=a["observedMonotonicNs"]+1,issueMonotonicNs=a["observedMonotonicNs"]+5,driverReturnedMonotonicNs=a["observedMonotonicNs"]+10,driverFailure=None) for i,(n,spec,a,b) in enumerate(zip(("prepare","down","held-move","release","unheld-move","terminal"),specs,prior,post))]
 return q0
u=model_unheld_receipts(u)
assert wv["exact_unheld_receipt"](u) and iv["independent_unheld_receipt"](u)
for idx,field,value in ((1,"trusted",False),(3,"pointerId",2),(4,"buttons",1),(4,"pointerType","touch"),(4,"targetNode","DIV"),(4,"currentDocument",False),(4,"nativeTime",-1),(4,"buttons",False),(5,"trusted",False),(5,"pointerId",999),(0,"targetInstrument",False),(5,"pointerType","touch"),(4,"frame",{}),(1,"ray",None),(3,"observedTime",999.0)):
 bad=copy.deepcopy(u)
 for ph in bad["phases"]:
  if len(ph["native"])>idx:ph["native"][idx][field]=value
 assert not wv["exact_unheld_receipt"](bad) and not iv["independent_unheld_receipt"](bad),(idx,field);negative+=2
for field,value in (("raw","different"),("reads",4),("draws",11),("attempts",1),("authority","inspection only"),("nativeLease",{"held":[],"pending":[]}),("writes",False),("attempts",False)):
 bad=copy.deepcopy(u);bad["phases"][3]["evidence"][field]=value;assert not wv["exact_unheld_receipt"](bad) and not iv["independent_unheld_receipt"](bad),field;negative+=2
for idx in range(5):
 bad=copy.deepcopy(u);bad["phases"][idx]["native"]=[];assert not wv["exact_unheld_receipt"](bad) and not iv["independent_unheld_receipt"](bad);negative+=2
pen=copy.deepcopy(u);pen["pointerType"]="pen";pen["terminalPoint"]=pen["move2"]
for p0 in pen["phases"]:
 for v in p0["native"]:
  v["pointerType"]=v["type"]="pen"
  if v["kind"]=="pointerup":v["x"]=402
pen=model_unheld_receipts(pen)
assert wv["exact_unheld_receipt"](pen) and iv["independent_unheld_receipt"](pen)
for q0 in (u,pen):
 observed=copy.deepcopy(q0);prepare=observed["driverReceipts"][0]["after"];native=touchrow("pointermove",q0["pointerId"],True,.2,-1,q0["pointerType"],buttons=0,node="block_display_toggle")
 prepare.update(native=[native],captured=False,pointerIdObserved=q0["pointerId"],localObservedTime=.6);prepare["frame"]["observedTime"]=.6
 observed["initialPhase"]["localObservedTime"]=.7;observed["initialPhase"]["frame"]["observedTime"]=.7
 observed["driverReceipts"][1]["before"]=observed["initialPhase"]
 assert wv["exact_unheld_receipt"](observed) and iv["independent_unheld_receipt"](observed)
assert u["driverReceipts"][2]["spec"]["method"]=="playwright.mouse.move" and u["driverReceipts"][-1]["spec"]==dict(method="playwright.mouse.up",button="left",trackedTerminal=[401,300])
assert pen["driverReceipts"][2]["spec"]["packet"]==dict(type="mouseMoved",x=401,y=300,button="left",buttons=1,modifiers=0,pointerType="pen",force=.5)
assert pen["driverReceipts"][4]["spec"]["packet"]==dict(type="mouseMoved",x=402,y=300,button="none",buttons=0,modifiers=0,pointerType="pen",force=0)
for typ0,current in (("mouse",u),("pen",pen)):
 for mut in ("missing-immediate","wrong-transport","bad-zero-force","no-driver-return","captured-bool-alias","wrong-terminal-coordinate","phase-future","wrong-native-prefix","extra-driver","wrong-prior","source-hash","prior-failure","out-of-order","prepared-bool"):
  bad=copy.deepcopy(current);rows0=bad["driverReceipts"]
  if mut=="missing-immediate":del rows0[2]["after"]
  elif mut=="wrong-transport":
   if typ0=="mouse":rows0[2]["spec"]=dict(method="Input.dispatchMouseEvent",packet=dict(type="mouseMoved",x=401,y=300,button="none",buttons=1,pointerType="mouse"))
   else:rows0[2]["spec"]["packet"]["button"]="none"
  elif mut=="bad-zero-force":rows0[4]["spec"]["packet"]["force"]=False
  elif mut=="no-driver-return":rows0[2]["driverReturnedMonotonicNs"]=None
  elif mut=="captured-bool-alias":rows0[2]["after"]["captured"]=1
  elif mut=="wrong-terminal-coordinate":bad["terminalPoint"]=[402 if typ0=="mouse" else 401,300]
  elif mut=="phase-future":rows0[2]["after"]["frame"]["sequence"]+=1
  elif mut=="wrong-native-prefix":rows0[2]["after"]["native"][0]["buttons"]=True
  elif mut=="extra-driver":rows0.append(copy.deepcopy(rows0[-1]))
  elif mut=="wrong-prior":rows0[4]["before"]["evidence"]["raw"]="forged"
  elif mut=="source-hash":bad["transportSource"]["crInput.ts"]="x"
  elif mut=="prior-failure":bad["failureObservation"]={}
  elif mut=="prepared-bool":rows0[2]["preparedMonotonicNs"]=False
  else:rows0[2]["driverReturnedMonotonicNs"]=0
  assert not wv["exact_unheld_receipt"](bad) and not iv["independent_unheld_receipt"](bad),(typ0,mut);negative+=2
# Native terminal accepted only exact actual planned Float32 coordinate and same source.
for q0 in (u,pen):
 bad=copy.deepcopy(q0);bad["phases"][-1]["native"][-1]["x"]+=.25
 # Reconstruct matching immediate and all model receipts so failure is from exact terminal position.
 bad=model_unheld_receipts(bad);assert not wv["exact_unheld_receipt"](bad) and not iv["independent_unheld_receipt"](bad);negative+=2
# Execute the actual authored transport function against passive modeled
# driver/observer doubles to prove a timeout saves post-driver evidence before
# wait and never retries or drives release/unheld/up. No Chrome is executed.
timeout_model=namespace(q/"browser-qa.py",{"UNHELD_TRANSPORT_SOURCE","unheld_driver_specs","native_unheld_move"})
driver_calls=[];saved=[];snapshots=[u["preparationBefore"],u["driverReceipts"][0]["after"],u["initialPhase"],u["driverReceipts"][1]["after"],u["driverReceipts"][2]["after"],u["driverReceipts"][2]["after"]]
class ModelMouse:
 def move(self,*xy):driver_calls.append(("mouse.move",list(xy)))
 def down(self,button):driver_calls.append(("mouse.down",button))
 def up(self,button):driver_calls.append(("mouse.up",button))
class ModelCDP:
 def detach(self):driver_calls.append(("detach",None))
 def send(self,*a):driver_calls.append(("CDP",a))
class ModelContext:
 def new_cdp_session(self,p):return ModelCDP()
class ModelPage:
 context=ModelContext();mouse=ModelMouse()
 def evaluate(self,source):driver_calls.append(("arm",None))
 def wait_for_function(self,source,arg):
  assert arg==1 and saved[-1]["driverReceipts"][-1]["name"]=="held-move" and saved[-1]["driverReceipts"][-1]["after"]["native"]==u["phases"][0]["native"] and saved[-1]["driverReceipts"][-1]["driverReturnedMonotonicNs"] is not None
  driver_calls.append(("wait-got",arg));raise TimeoutError("modeled absent got receipt")
timeout_model.update(pose=lambda *a:None,pointer_canvas=lambda p:None,pointer_unfix=lambda *a:None,actual_pointer_setup=lambda p:None,projected_target=lambda *a:u["projection"],source_scene_roster=lambda p:mr,binding=lambda p:md,unheld_observation=lambda *a,**k:copy.deepcopy(snapshots.pop(0)),save=lambda n,q:saved.append(copy.deepcopy(q)))
try:timeout_model["native_unheld_move"](ModelPage(),"mouse");raise AssertionError("modeled timeout incorrectly accepted")
except TimeoutError:pass
assert not snapshots and driver_calls==[("mouse.move",[400,300]),("arm",None),("mouse.down","left"),("mouse.move",[401,300]),("wait-got",1),("detach",None)]
assert saved[-1]["complete"] is False and saved[-1]["failedStage"]=="wait-got" and saved[-1]["failureObservation"]["native"]==u["phases"][0]["native"] and len(saved[-1]["driverReceipts"])==3
assert not wv["exact_unheld_receipt"](saved[-1]) and not iv["independent_unheld_receipt"](saved[-1]);negative+=2
# Execute both complete intended transport paths in a purely modeled driver,
# checking actual authored method dispatch rather than only declared specs.
class ModelLocator:
 def evaluate(self,expression,id):driver_calls.append(("releasePointerCapture",id))
class CompleteModelPage(ModelPage):
 def wait_for_function(self,source,arg):driver_calls.append(("wait",arg))
 def locator(self,selector):assert selector=="#instrument";return ModelLocator()
for model in (u,pen):
 driver_calls.clear();saved.clear();rr=model["driverReceipts"];ph0=model["phases"]
 snapshots=[model["preparationBefore"],rr[0]["after"],model["initialPhase"],rr[1]["after"],rr[2]["after"],{k:v for k,v in ph0[1].items() if k!="name"},rr[3]["after"],rr[4]["after"],{k:v for k,v in ph0[3].items() if k!="name"},rr[5]["after"],{k:v for k,v in ph0[4].items() if k!="name"}]
 host=[model["issueMonotonicNs"]]+[r[k] for r in rr for k in ("preparedMonotonicNs","issueMonotonicNs","driverReturnedMonotonicNs")]+[model["observedMonotonicNs"]]
 class ModelClock:
  def monotonic_ns(self):return host.pop(0)
 timeout_model.update(time=ModelClock(),settle=lambda p:None,unheld_observation=lambda *a,**k:copy.deepcopy(snapshots.pop(0)),exact_unheld_receipt=wv["exact_unheld_receipt"],exact_writer_bracket=wv["exact_writer_bracket"])
 timeout_model["native_unheld_move"](CompleteModelPage(),model["pointerType"])
 assert not snapshots and not host and saved[-1]["complete"] is True and wv["exact_unheld_receipt"](saved[-1]) and iv["independent_unheld_receipt"](saved[-1])
 expected=[]
 for i,r in enumerate(rr):
  sp=r["spec"];method=sp["method"]
  if method=="Input.dispatchMouseEvent":expected.append(("CDP",(method,sp["packet"])))
  elif method=="native.releasePointerCapture":expected.append(("releasePointerCapture",1))
  elif method=="playwright.mouse.move":expected.append(("mouse.move",sp["point"]))
  elif method=="playwright.mouse.down":expected.append(("mouse.down","left"))
  else:assert method=="playwright.mouse.up";expected.append(("mouse.up","left"))
  if i==0:expected.append(("arm",None))
  if i in (2,4):expected.append(("wait",1))
 expected.append(("detach",None));assert driver_calls==expected
te=[touchrow("pointerdown",41,True,1),touchrow("pointermove",41,True,2,-1,buttons=1,x=414,y=309),touchrow("pointerup",41,True,3,0,buttons=0,seq=11,orient=1,x=414,y=309)]
ph=[phase("before",[],host=100),phase("down",te[:1],host=200),phase("move",te[:2],seq=11,orient=1,host=300),phase("terminal",te,seq=11,orient=1,host=400)]
motion=dict(phases=ph,issueMonotonicNs=110,observedMonotonicNs=410,sourceRoster=mr,events=te,projection={"nodeUUID":"orig-fixed_clear_dry_endcaps"},cameraBefore=ph[0]["frame"]["camera"],cameraMoved=ph[2]["frame"]["camera"],documentBefore=md,documentAfter=md,before=ph[0]["evidence"],moved=ph[2]["evidence"],after=ph[3]["evidence"])
assert wv["native_touch_motion_valid"](motion) and iv["native_touch_motion_valid"](motion)
captured_motion=copy.deepcopy(motion)
got=touchrow("gotpointercapture",41,True,1.5,-1,buttons=1)
lost=touchrow("lostpointercapture",41,True,3.5,-1,target=None,buttons=0,seq=11,orient=1)
captured_motion["events"]=[te[0],got,te[1],te[2],lost]
captured_motion["phases"][2]=phase("move",captured_motion["events"][:3],seq=11,orient=1,host=300)
captured_motion["phases"][3]=phase("terminal",captured_motion["events"],seq=11,orient=1,host=400)
assert wv["native_touch_motion_valid"](captured_motion) and iv["native_touch_motion_valid"](captured_motion)
for idx,field,val in ((0,"pointerId",-4),(0,"button",False),(1,"ray",None),(1,"frame",{}),(2,"button",False),(2,"targetNode","DIV"),(1,"authority","Inspection-only")):
 bad=copy.deepcopy(motion);bad["events"][idx][field]=val
 for ph0 in bad["phases"]:
  if len(ph0["native"])>idx:ph0["native"][idx][field]=val
 assert not wv["native_touch_motion_valid"](bad) and not iv["native_touch_motion_valid"](bad),(idx,field);negative+=2
# Immediate actual phase only: no future down frame or earlier-frame terminal forgery.
future=copy.deepcopy(motion)
future["events"][0]["frame"]["sequence"]=11;future["events"][0]["ray"]["frameSequence"]=11
for p0 in future["phases"]:
 if p0["native"]:p0["native"][0]=copy.deepcopy(future["events"][0])
assert not wv["native_touch_motion_valid"](future) and not iv["native_touch_motion_valid"](future);negative+=2
for baseq,left,right in ((motion,"native_touch_motion_valid","native_touch_motion_valid"),(u,"exact_unheld_receipt","independent_unheld_receipt")):
 for k,v in (("issueMonotonicNs",-1),("issueMonotonicNs",False),("issueMonotonicNs",999),("observedMonotonicNs",False),("observedMonotonicNs",1)):
  bad=copy.deepcopy(baseq);bad[k]=v;assert not wv[left](bad) and not iv[right](bad);negative+=2
chart=dict(rect=[20.25,30.125,200.,250.75],locator=dict(x=20.25,y=30.125,width=200.,height=250.75),scroll=[0,20],pageOffset=[0,20],visualScale=1,dpr=1,viewport=[390,844],theme="light")
assert a["chart_clip"](chart,chart)==b["chart_clip"](chart,chart)==[20,50,221,301]
for k,v in (("dpr",True),("visualScale",True),("rect",[False,True,200,200]),("scroll",[False,True]),("viewport",[True,844]),("locator",dict(x=-1000,y=30.125,width=200,height=250.75)),("rect",[-1000,30.125,200,250.75])):
 bad=copy.deepcopy(chart);bad[k]=v;assert a["chart_clip"](bad,bad) is None and b["chart_clip"](bad,bad) is None;k0=k;negative+=2
labels=[dict(text="Nominal 85 × 120 mm seat",x=160,y=20,anchorAttribute="middle",anchor="middle",local=[80,6,160,18]),dict(text="+X →",x=316,y=139,anchorAttribute="end",anchor="end",local=[263.91168212890625,125.2266845703125,52.08831787109375,17.854297637939453]),dict(text="+Y ↑",x=12,y=139,anchorAttribute=None,anchor="start",local=[12,125,45,18]),dict(text="65 × 80 mm inert drawing block",x=160,y=280,anchorAttribute="middle",anchor="middle",local=[70,266,180,18])]
# Model local-to-screen from actual earlier screenshot geometry, not new Chrome.
# Use source-corrected expected local text and a separately quantized CSSOM rect.
native_chart=dict(rect=[60.1875,491.421875,627.3125,588.09375],locator=dict(x=60.1875,y=491.421875,width=627.3125,height=588.09375),scroll=[0,1508],pageOffset=[0,1508],visualScale=1,dpr=1,viewport=[1440,1080],theme="dark",matrix=[1.9603125,0,0,1.9603125,60.193750000000016,491.421875])
def f32(v):return struct.unpack("<f",struct.pack("<f",v))[0]
m=native_chart["matrix"];l=labels[1]["local"];label=labels[1];label["screen"]=[f32(m[0]*l[0]+m[4]),f32(m[3]*l[1]+m[5]),f32(m[0]*l[2]),f32(m[3]*l[3])]
x,y,w,h=label["screen"];label["inkBox"]=[math.floor(x-60),math.floor(y+1508-1999),math.ceil(x+w-60),math.ceil(y+h+1508-1999)]
native_chart["anchorGeometry"]={k:copy.deepcopy(label[k]) for k in ("text","x","y","anchorAttribute","anchor","local","screen")}
chart_receipt=dict(text=labels,captureBefore=copy.deepcopy(native_chart),captureAfter=copy.deepcopy(native_chart),absoluteClipEdges=[60,1999,688,2588],matrix=m,rect=native_chart["rect"],view=[0,0,320,300])
def anchors_accept(q):return a["chart_anchors"](q) and b["chart_anchors"](q)
def anchors_reject(q):return not a["chart_anchors"](q) and not b["chart_anchors"](q)
assert anchors_accept(chart_receipt)
for field,val in (("x",270),("anchorAttribute","start"),("anchor","start"),("local",[270,125.2266845703125,52.08831787109375,17.854297637939453]),("local",[263,125,False,18]),("local",[263,125,52,float("inf")]),("local",[0,0,1,1]),("screen",[0,0,1,1]),("inkBox",[1,2,3,4])):
 bad=copy.deepcopy(chart_receipt);bad["text"][1][field]=val
 if field!="inkBox":
  for z in ("captureBefore","captureAfter"):bad[z]["anchorGeometry"][field]=val
 assert anchors_reject(bad),field;negative+=2
for mut in ("matrix-bool","matrix-zero","matrix-after-bool","matrix-after-drift","anchor-after-drift","wrong-projected-right","wrong-clip"):
 bad=copy.deepcopy(chart_receipt)
 if mut=="matrix-bool":bad["matrix"][0]=True
 elif mut=="matrix-zero":bad["matrix"][0]=0
 elif mut=="matrix-after-bool":bad["captureAfter"]["matrix"][1]=False
 elif mut=="matrix-after-drift":bad["captureAfter"]["matrix"][4]+=1
 elif mut=="anchor-after-drift":bad["captureAfter"]["anchorGeometry"]["local"][0]+=1
 elif mut=="wrong-projected-right":
  # Self-consistent local and screen geometry but wrong end alignment.
  v=bad["text"][1];v["local"]=[200,125,40,18];u,t,w,h=v["local"];v["screen"]=[m[0]*u+m[4],m[3]*t+m[5],m[0]*w,m[3]*h];x,y,w,h=v["screen"];v["inkBox"]=[math.floor(x-60),math.floor(y+1508-1999),math.ceil(x+w-60),math.ceil(y+h+1508-1999)]
  for z in ("captureBefore","captureAfter"):
   for k in ("local","screen"):bad[z]["anchorGeometry"][k]=copy.deepcopy(v[k])
 else:bad["absoluteClipEdges"][2]+=1
 assert anchors_reject(bad),mut;negative+=2
# The selected actual source file intentionally retains original CSS 19px
# and the exact original geometry. Only the approved SVG presentation anchor
# is changed, never a new actual native pixel.
assert 'make("text",{x:316,y:139,"text-anchor":"end",fill:"var(--ink)","font-size":14},"+X →")' in (public/"equipment-prototypes/10-14/current/diagram.mjs").read_text()
font=dict(fontAttribute="14",font="19px",family='"BTS Century", Georgia, serif');assert a["chart_font"](font) and b["chart_font"](font)
for k,v in (("fontAttribute",14),("font","14px"),("family",'"BTS Century fake", Georgia, serif')):
 bad=dict(font,**{k:v});assert not a["chart_font"](bad) and not b["chart_font"](bad);negative+=2
bu0="blob:http://127.0.0.1:13999/model";sess=mu.replace("index.html","session.mjs");common=dict(time=2.,returnedAt=3.,timeOrigin=1234.,documentURL=mu,topDocument=True,receiver=True,argCount=1,thrown=None,url=bu0)
bl0=dict(common,stack="Error\n    at verifiedModule ("+sess+":24:17)",nativeBlob=True,bodySameObject=True,blobId=1,returnType="string",type="text/javascript",bytes=2410,sha256=a["SOLVER_SHA"],hashObservedAt=4.)
rev0=dict(common,time=5.,returnedAt=6.,stack="Error\n    at async verifiedModule ("+sess+":25:94)",returnType="undefined",argumentType="string")
bl=dict(url=mu,documentURL=mu,topDocument=True,timeOrigin=1234.,all=[bl0],module=[bl0],revokes=[bu0],revokeRows=[rev0]);assert a["local_module_blob"](bl,bl0) and b["local_module_blob"](bl,bl0)
for k,v in (("receiver",False),("time",True),("timeOrigin",False),("bodySameObject",False),("blobId",True),("stack","Error\n    at verifiedModule (https://foreign/session.mjs:24:17)"),("hashObservedAt",1.),("returnType","number"),("argCount",True)):
 bad=copy.deepcopy(bl);bad["all"][0][k]=v;assert not a["local_module_blob"](bad,bad["all"][0]) and not b["local_module_blob"](bad,bad["all"][0]);negative+=2
for k,v in (("time",1.),("returnType","string"),("stack","wrong"),("timeOrigin",1235.)):
 bad=copy.deepcopy(bl);bad["revokeRows"][0][k]=v;assert not a["local_module_blob"](bad,bad["all"][0]) and not b["local_module_blob"](bad,bad["all"][0]);negative+=2
# Direct exact original session source proves current nominal is rejected
# as duplicate before consent and the shifted/swapped fixtures prepare validly.
script="""import fs from 'node:fs';import assert from 'node:assert/strict';import * as M from './public/equipment/10-14/solver.mjs';import {makeStation} from './public/equipment-prototypes/10-14/current/state.mjs';import {storeSession} from './public/equipment-prototypes/10-14/current/session.mjs';
const read=n=>JSON.parse(fs.readFileSync('./public/equipment/10-14/'+n+'.json','utf8'));const machine=makeStation(M,read('example-report'),read('reference-cases'),read('verification'),read('xr-manifest'));const rows=JSON.parse(fs.readFileSync(0,'utf8'));const nominal=rows[1].raw,shifted=rows[5].raw,swapped=rows[6].raw;let value=nominal,writes=0;const storage={getItem:()=>value,setItem:(k,v)=>{writes++;value=v}};const s=storeSession(machine,storage);assert.ok(s.acquire());assert.throws(()=>s.prepareImport(s.beginImport(),nominal,{contextReady:()=>true}),/Duplicate session; existing record retained/);for(const raw of [shifted,swapped]){assert.notEqual(raw,nominal);const p=s.prepareImport(s.beginImport(),raw,{contextReady:()=>true});assert.equal(JSON.stringify(p.next),raw)}assert.equal(value,nominal);assert.equal(writes,0);console.log('duplicate refused; distinct shifted/swapped prepared; zero writes');"""
assert subprocess.check_output(["node","--input-type=module","-e",script],cwd=repo,input=json.dumps(canon),text=True).strip()=="duplicate refused; distinct shifted/swapped prepared; zero writes"
# Entire modeled native consent receipt. The actual browser is not executed here.
cbytes={n:canon[i]["raw"].encode() for n,i in (("fixture-nominal.json",1),("fixture-shifted.json",5),("fixture-swapped.json",6))};nominal_bytes=cbytes["fixture-nominal.json"];nominal_raw=nominal_bytes.decode();nominal_units=list(struct.unpack("<"+"H"*(len(nominal_raw.encode("utf-16-le"))//2),nominal_raw.encode("utf-16-le")));base=me();base["raw"]=nominal_raw;base["scene"]=dict(ms,historyUUID="model-history",sourceRest={"uuid":"model-root"},cover={"uuid":"model-cover"},tag={"uuid":"model-tag"},coverParts={},passiveParts={},labelParts=[],sourceVisible=True,historyVisible=False)
def d0(clock,opened,msg,mut,nat):
 return dict(raw=nominal_raw,reads=3,writes=2,attempts=2,authority="Exclusive writer lease",sourceUUID=ms["sourceUUID"],documentURL=mu,timeOrigin=1234.,observedTime=clock,open=opened,hasOpenAttribute=opened,display="block" if opened else "none",active="replacement-cancel" if opened else "import-btn",event=msg,title="Replace current teaching session",message="Replace the current teaching session with this validated portable input record?",confirm="Replace saved session",mutations=copy.deepcopy(mut),native=copy.deepcopy(nat))
def cphase(clock,host,opened=False,msg="previous",mut=(),nat=()):
 return dict(evidence=copy.deepcopy(base),document=md,dom=d0(clock,opened,msg,list(mut),list(nat)),visible=opened,observedMonotonicNs=host)
def trace(clock,opened):
 return dict(raw=nominal_raw,reads=3,writes=2,attempts=2,authority="Exclusive writer lease",documentURL=mu,timeOrigin=1234.,observedTime=clock,open=opened)
def cevent(kind,target,current,clock,key=None,node="BUTTON",button=None):
 return dict(trace(clock,True),type=kind,trusted=True,target=target,targetNode=node,current=current,nativeTime=clock-.25,key=key,button=button)
def ccase(name):
 choices={"duplicate":("fixture-nominal.json",nominal_bytes,"Input refused: Duplicate session; existing record retained"),"cancel":("fixture-shifted.json",cbytes["fixture-shifted.json"],"Replacement canceled; existing record retained."),"escape":("fixture-swapped.json",cbytes["fixture-swapped.json"],"Replacement canceled; existing record retained."),"synthetic":("fixture-nominal.json",nominal_bytes,"previous")}
 fixture,data,msg=choices[name];synthetic=name=="synthetic";fsha=hashlib.sha256(data).hexdigest();fp="native-chooser/00-"+fixture
 f=dict(name=fixture,uniquePath=fp,kind="json",synthetic=synthetic,fileSHA=fsha,bytes=len(data),events=[dict(type=kind,trusted=not synthetic,target="session-file",targetNode="INPUT",currentDocument=True,nativeTime=t,observedTime=t+.25,documentURL=mu,timeOrigin=1234.,attempts=2,authority="Exclusive writer lease",codes=nominal_units,writes=2,files=[dict(name="00-"+fixture,size=len(data),type="application/json",sha256=fsha,error=None)]) for kind,t in (("input",20),("change",21))])
 q0=dict(name=name,complete=True,file=f,before=cphase(10,100),afterChooser=cphase(30,200),openPhase=None,afterDriver=None,after=cphase(60,400,msg=msg),chooserPreparedMonotonicNs=105,chooserReturnedMonotonicNs=150,answer=None,answerIssuedMonotonicNs=None,answerReturnedMonotonicNs=None)
 if name in ("cancel","escape"):
  opened=dict(trace(25,True),oldValue=None);closed=dict(trace(45,False),oldValue="");events=[cevent("click","replacement-cancel","document",40,button=0)] if name=="cancel" else [cevent("keydown","replacement-cancel","document",40,key="Escape"),cevent("cancel","replacement-consent","dialog",41,node="DIALOG")]
  q0.update(afterChooser=cphase(30,200,True,mut=[opened]),openPhase=cphase(35,250,True,mut=[opened]),afterDriver=cphase(50,300,False,msg,[opened,closed],events),after=cphase(60,400,False,msg,[opened,closed],events),answer=name,answerIssuedMonotonicNs=260,answerReturnedMonotonicNs=280)
 return q0,data,f
def ca(which,q0,dt,f,expected=None,nominal=None):
 return which["consent_case_valid"](q0,dt,f,cbytes[f["name"]] if expected is None else expected,nominal_bytes if nominal is None else nominal)
for typ in ("duplicate","cancel","escape","synthetic"):
 q0,data,f=ccase(typ);assert ca(a,q0,data,f) and ca(b,q0,data,f),typ
 for mut in ("raw","writes","attempts","lease","authority","untrusted","file-sha","bad-host","unknown-doc","native-time","missing-proof","wrong-message","wrong-input-owner"):
  bad=copy.deepcopy(q0);bf=bad["file"]
  if mut=="raw":bad["after"]["evidence"]["raw"]="B"
  elif mut=="writes":bad["after"]["evidence"]["writes"]=False
  elif mut=="attempts":bad["after"]["evidence"]["attempts"]=3
  elif mut=="lease":bad["after"]["evidence"]["nativeLease"]={"held":[],"pending":[]}
  elif mut=="authority":bad["after"]["dom"]["authority"]="Inspection only"
  elif mut=="untrusted":bf["events"][0]["trusted"]=not bf["events"][0]["trusted"]
  elif mut=="file-sha":bf["fileSHA"]="forged"
  elif mut=="bad-host":bad["chooserPreparedMonotonicNs"]=False
  elif mut=="unknown-doc":bad["after"]["document"]={}
  elif mut=="native-time":bf["events"][0]["observedTime"]=False
  elif mut=="missing-proof":del bad["afterChooser"]
  elif mut=="wrong-message":bad["after"]["dom"]["event"]="forged"
  else:bf["events"][0]["targetNode"]="DIV"
  assert not ca(a,bad,data,bf) and not ca(b,bad,data,bf),(typ,mut);negative+=2
 if typ in ("duplicate","synthetic"):
  for mut in ("opened","answer","mutation"):
   bad=copy.deepcopy(q0)
   if mut=="opened":bad["after"]["visible"]=bad["after"]["dom"]["open"]=True
   elif mut=="answer":bad["answer"]="cancel"
   else:bad["after"]["dom"]["mutations"]=[dict(trace(40,False),oldValue="")]
   assert not ca(a,bad,data,bad["file"]) and not ca(b,bad,data,bad["file"]);negative+=2
 else:
  for mut in ("same-file","wrong-distinct-file","wrong-expected","late-native-decision","integer-open","earlier-integer-open","wrong-answer","missing-open","wrong-target","synthetic-answer","extra-mutation","reverse-host"):
   bad=copy.deepcopy(q0);bd=data;bf=bad["file"]
   expected=None
   if mut in ("same-file","wrong-distinct-file","wrong-expected"):
    bd=nominal_bytes if mut=="same-file" else cbytes["fixture-swapped.json" if typ=="cancel" else "fixture-shifted.json"]
    bf["fileSHA"]=hashlib.sha256(bd).hexdigest();bf["bytes"]=len(bd)
    for v in bf["events"]:v["files"][0].update(sha256=bf["fileSHA"],size=len(bd))
    if mut=="wrong-expected":expected=bd
   elif mut=="late-native-decision":
    for k in ("afterDriver","after"):
     for i,v in enumerate(bad[k]["dom"]["native"]):v.update(observedTime=48+i,nativeTime=47.75+i)
   elif mut=="integer-open":
    for k in ("afterChooser","openPhase","afterDriver","after"):
     for v in bad[k]["dom"]["mutations"]:v["open"]=int(v["open"])
   elif mut=="earlier-integer-open":bad["openPhase"]["dom"]["mutations"][0]["open"]=1
   elif mut=="wrong-answer":bad["answer"]="duplicate"
   elif mut=="missing-open":bad["openPhase"]=None
   elif mut=="wrong-target":
    for k in ("afterDriver","after"):bad[k]["dom"]["native"][0]["target"]="replacement-confirm"
   elif mut=="synthetic-answer":
    for k in ("afterDriver","after"):bad[k]["dom"]["native"][0]["trusted"]=False
   elif mut=="extra-mutation":bad["after"]["dom"]["mutations"].append(dict(trace(55,False),oldValue=None))
   else:bad["answerIssuedMonotonicNs"]=1
   assert not ca(a,bad,bd,bf,expected) and not ca(b,bad,bd,bf,expected),(typ,mut);negative+=2
# Exercise the exact wrapper using modeled driver/observer doubles. Ensure
# duplicate never asks/answers consent, real cancel/Escape use distinct choices,
# and the original synthetic input gets no dialog or answer. No Chrome run.
consent_model=namespace(q/"browser-qa.py",{"native_consent_case","consent_cases"})
croot=Path(scratch.name)/"consent-cases-model";croot.mkdir();(croot/"native-chooser").mkdir()
for typ in ("duplicate","cancel","escape","synthetic"):
 q0,bd,f=ccase(typ);(croot/f["uniquePath"]).write_bytes(bd);observations=[q0["before"],q0["afterChooser"]]+([q0["openPhase"],q0["afterDriver"]] if typ in ("cancel","escape") else [])+[q0["after"]];clock=[q0["chooserPreparedMonotonicNs"],q0["chooserReturnedMonotonicNs"]]+([q0["answerIssuedMonotonicNs"],q0["answerReturnedMonotonicNs"]] if typ in ("cancel","escape") else []);calls=[];saved=[]
 class CModelClock:
  def monotonic_ns(self):return clock.pop(0)
 class CModelLocator:
  def __init__(self,selector):self.selector=selector
  def click(self):calls.append(("click",self.selector))
  def wait_for(self,state,timeout):calls.append(("wait",self.selector,state,timeout))
 class CModelKeyboard:
  def press(self,k):calls.append(("press",k))
 class CModelPage:
  keyboard=CModelKeyboard()
  def locator(self,s):return CModelLocator(s)
  def evaluate(self,s):calls.append(("cleanup",s))
 def choose(p,n,synthetic=False):calls.append(("chooser",n,synthetic));return f
 def note(p,msg):calls.append(("message",msg))
 consent_model.update(consent_cases=[],consent_observer=lambda p:calls.append(("observe",)),consent_case_receipt=lambda p:copy.deepcopy(observations.pop(0)),upload=choose,message=note,wait_consent=lambda p:calls.append(("open-wait",)),settle=lambda p:None,time=CModelClock(),save=lambda n,v:saved.append(copy.deepcopy(v)),out=croot,consent_case_valid=a["consent_case_valid"],fixtures={k.removeprefix("fixture-").removesuffix(".json"):{"raw":v.decode()} for k,v in cbytes.items()})
 consent_model["native_consent_case"](CModelPage(),typ,f["name"])
 assert not observations and not clock and saved[-1][-1]["complete"] and ca(b,saved[-1][-1],bd,f)
 expected=[("observe",),("chooser",f["name"],typ=="synthetic")]
 if typ=="duplicate":expected += [("message","Input refused: Duplicate session; existing record retained")]
 if typ in ("cancel","escape"):
  expected += [("open-wait",),("click","#replacement-cancel") if typ=="cancel" else ("press","Escape"),("wait","#replacement-consent","hidden",30000),("message","Replacement canceled; existing record retained.")]
 expected += [("cleanup","qaConsentTraceStop()")];assert calls==expected,(typ,calls)
print(json.dumps(dict(scope="local exact HTTP streams and controlled modeled native transport/source validators only; no Chrome or actual native evidence",routes=rows,icon=icon_http,actualLocalHTTP=len(a["http_rows"]),negativeControls=negative,modeledGeometrySamples=sum(len(v["samples"]) for v in cpu["rows"]),canonicalModeledRows=len(result),complete=True),sort_keys=True))
