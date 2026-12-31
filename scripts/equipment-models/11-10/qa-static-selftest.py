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
 env=dict(__builtins__=__builtins__,entry="/equipment-prototypes/11-10/current/index.html",base="http://127.0.0.1:13999",SimpleHTTPRequestHandler=SimpleHTTPRequestHandler,HTTPRedirectHandler=HTTPRedirectHandler,hashlib=hashlib,Path=Path,base64=base64,urlsplit=urlsplit,math=math,time=time,json=json,struct=struct,gzip=gzip,Image=Image,ImageStat=ImageStat,ImageDraw=ImageDraw,lock=threading.Lock(),out=out,prov=lambda x:None,dist=public,fixture_arm=None,fixture_receipts=[],fixture_epochs=[],http_rows=[],http_starts=[])
 exec(compile(ast.Module(body=found,type_ignores=[]),str(file),"exec"),env);return env
names={"REVIEW","chart_clip","chart_font","chart_anchors","consent_case_valid","stale_original_hidden","local_module_blob","FAVICON","FAVICON_MIME","FAVICON_BYTES","FAVICON_SHA","cdp_auto_icon","match_icon_server","exact_icon_body","cdp_icon_roster","ORBIT","ORBIT_RAW","ORBIT_STRIPPED","CONDITIONAL","UTF8_TEXT_ROUTES","BINARY_MIMES","MIMES","DEPARTURE_ROUTES","SOLVER_PATH","SOLVER_SHA","SOLVER_BYTES","sha","Quiet","typed_native","cdp_header","CDP_HEADERS","cdp_pair","cdp_module","exact_import_operand","exact_operand_script","exact_operand_body","retain_native_script","cdp_module_roster","verified_initiator_frame","native_source_headers","exact_poison","native_transport_timing","native_extras","native_phase_proof","expected_native_bytes","server_body_match","server_body_candidates","typed_request_fields","icon_server_candidates","completed_server","reserve_http","finish_http","arm_fixture","disarm_fixture","_log_locked","save","server_stream_roster","document_roster","doc_key","expected_preactions","preaction_roster","typed_host_times","finite_pair","exact_roi_rays","exact_offset_points","native_event_times","exact_touch_stream","exact_touch_stream_legacy","native_frame_valid","native_phase_valid","native_phase_event","pointer_phase_prefix","pointer_phase_host","capture_event_shape","exact_capture_phases","exact_svg_visibility","texture_correspondence","gesture_action","exact_writer_bracket","exact_native_gesture","exact_gesture_plan","typed_current_frame","current_gesture_bound","shared_current_bound","exact_svg_mapping","chart_current_frames","scroll_native_frames","exact_source_projection","exact_native_matte","shared_matte_bound","exact_paper_elements","paper_shape_pixels","measured_scroll_bound","exact_visibility_plan","resize_capture_rects","mesh_owner_matches","historical_frame_bound","FOOTER_TEXT","footer_source_font","footer_pixels","typed_select_append","typed_select_bound"}
a=namespace(q/"browser-qa.py",names);b=namespace(q/"evidence-check.py",{"exact_import_operand","exact_operand_script","exact_operand_body","chart_clip","chart_font","chart_anchors","consent_case_valid","stale_original_hidden","local_module_blob","exact_icon_gesture","exact_icon_request_headers","ENTRY","SOLVER","SOLVER_SHA","ORBIT","ORBIT_RAW","ORBIT_STRIPPED","CONDITIONAL","MIMES","exact_host_ns","valid_css_point","independently_ordered_roi","independently_ordered_offsets","independent_event_times","independently_typed_touch","independently_typed_touch_legacy","native_frame_valid","native_phase_valid","native_phase_event","pointer_phase_prefix","pointer_phase_host","matrix_point","independently_visible_svg","hdr","headers","check_cdp_transport","independent_texture_correspondence","verify_texture_receipt","exact_encoded_crop","sha","independent_mesh_owner_matches","independent_historical_frame_bound","independent_gesture_action","independent_writer_bracket","independent_gesture_shape","independent_resize_capture_rects","independent_native_gesture","exact_gesture_plan","typed_current_frame","current_gesture_bound","shared_current_bound","exact_svg_mapping","chart_current_frames","scroll_native_frames","exact_source_projection","exact_native_matte","shared_matte_bound","exact_paper_elements","paper_shape_pixels","measured_scroll_bound","exact_visibility_plan","FOOTER_TEXT","independent_footer_source_font","independent_footer_pixels","typed_select_append","typed_select_bound"})
assert len(a["DEPARTURE_ROUTES"])==26 and len(a["MIMES"])==len(b["MIMES"])==27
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
document=actual_base+"/equipment-prototypes/11-10/current/index.html";source_url=actual_base+a["SOLVER_PATH"];frame="cdp-frame";loader="cdp-loader"
source_headers={"Content-Type":"text/javascript; charset=utf-8","Content-Length":str(len(solver)),"Cache-Control":"no-store, max-age=0"}
pw=[dict(path=a["SOLVER_PATH"],url=source_url,resourceType="fetch",method="GET",status=200,responseHeaders={k.lower():v for k,v in source_headers.items()},requestHeaders={},requestId=99)]
def event(kind,record,seq):return dict(page="static",event=kind,sequence=seq,observedNs=seq*1000,record=record)
events=[event("Network.requestWillBeSent",dict(requestId="r1",frameId=frame,loaderId=loader,documentURL=document,type="Fetch",request=dict(url=source_url,method="GET",headers={}),initiator={"type":"script","stack":{"callFrames":[{"url":actual_base+"/equipment-prototypes/11-10/current/session.mjs"}]}}),1),event("Network.responseReceived",dict(requestId="r1",loaderId=loader,type="Fetch",response=dict(url=source_url,status=200,headers=source_headers)),2),event("Network.loadingFinished",dict(requestId="r1"),3)]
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
parsed=event("Debugger.scriptParsed",dict(url=bu,isModule=True,scriptId="scr",executionContextId=7),7)
module_events=[nav,ctx,parsed]
network=[event("Network.requestWillBeSent",dict(requestId="blob1",frameId=frame,loaderId=loader,documentURL=document,type="Script",request=dict(url=bu,method="GET",headers={})),4),event("Network.responseReceived",dict(requestId="blob1",frameId=frame,loaderId=loader,type="Script",response=dict(url=bu,status=200,headers={"Content-Type":"text/javascript"})),5),event("Network.loadingFinished",dict(requestId="blob1"),6)]
for r,t in zip(network,(1,1.04,1.03)):r["record"]["timestamp"]=t
network[1]["record"]["hasExtraInfo"]=False
network[0]["record"]["initiator"]={"type":"script","stack":{"callFrames":[dict(url=actual_base+"/equipment-prototypes/11-10/current/session.mjs",functionName="importModule",lineNumber=20,columnNumber=78,scriptId="original-session")]}}
session_parse=event("Debugger.scriptParsed",dict(url=actual_base+"/equipment-prototypes/11-10/current/session.mjs",isModule=True,scriptId="original-session",executionContextId=7,executionContextAuxData=dict(isDefault=True,type="default",frameId=frame),length=10752,hash="71de21275d0b2d28f39e9a2a9d269453800cb38adda5f57f58b20aaf8d941917"),3)
full=[nav,ctx,*network,parsed,session_parse]
# Test exact actual recorder filter with native-shaped events: unrelated
# ordinary sources discarded; same-origin exact session and original Blob retained.
for row in full:assert a["retain_native_script"](row["event"],row["record"],actual_base)
for other in (actual_base+"/foreign.mjs",actual_base+"/equipment-prototypes/11-10/current/session.mjs?x=1","http://foreign/equipment-prototypes/11-10/current/session.mjs","",None):
 assert not a["retain_native_script"]("Debugger.scriptParsed",dict(url=other),actual_base);negative+=1
assert a["retain_native_script"]("Network.requestWillBeSent",{},actual_base)

def module(z):return a["cdp_module"](z,blobpw,frame,loader,document)
positive=module(full);absent=module(module_events);assert positive["networkObserved"] is True and absent["networkObserved"] is False and positive["navigationEvent"]==1 and positive["contextEvent"]==2 and positive["scriptEvent"]==7 and positive["executionContextUniqueId"]=="native-context-7"
assert b["exact_import_operand"](network[0]["record"],document) and b["exact_operand_script"](full,network[0]["record"],ctx,nav,4)
# Exact pinned source bytes and native-shaped source identity/body model, not a
# new actual native parse. Both full body validators refuse a substituted byte,
# duplicate-number identity, wrong URL or typed length.
ss=(Path(sys.argv[2])/"equipment-prototypes/11-10/current/session.mjs").read_bytes();hs=hashlib.sha256(ss).hexdigest();su=session_parse["record"]["url"];assert len(ss)==10752 and hs==session_parse["record"]["hash"]
op=dict(url=su,pwRequestId=13,cdpRequestId="source-script",sourceSHA=hs,sourceBytes=len(ss),scriptEvent=70)
pwop=dict(url=su,requestId=13,bytes=len(ss),sha256=hs,exact=True,resourceType="script")
pairop=dict(url=su,pwRequestId=13,cdpRequestId="source-script",events=[51,75,76],nativeBody=dict(pwRequestId=13,requestId="source-script",bytes=len(ss),sha256=hs,representation="exact"))
for env in (a,b):
 fn=env["exact_operand_body"]
 # Actual first RED's named source 51/75/76 and Blob start141 are retained;
 # the source parse70 or80 is modeled only (both sides of loadingFinished).
 assert fn(op,pairop,pwop,ss,ss,ss,ss,141)
 assert fn(dict(op,scriptEvent=80),pairop,pwop,ss,ss,ss,ss,141)
 for ev,parse,start in (([100,101,102],3,4),([51,75,76],51,141),([51,75,76],50,141),([51,75,76],75,141),([51,75,76],76,141),([51,75,76],141,141),([51,75,141],70,141),([51,141,142],70,141),([51,76,75],70,141),([51,51,76],70,141),([51,75],70,141),([51,75,76,77],70,141),([True,75,76],70,141),([51,75.0,76],70,141),([-1,75,76],70,141),([51,75,76],True,141),([51,75,76],70.0,141),([51,75,76],70,141.0),([51,75,76],70,True),(None,70,141)):
  assert not fn(dict(op,scriptEvent=parse),dict(pairop,events=ev),pwop,ss,ss,ss,ss,start);negative+=1
 for oo,pp in (({k:v for k,v in op.items() if k!="scriptEvent"},pairop),(op,{k:v for k,v in pairop.items() if k!="events"})):
  assert not fn(oo,pp,pwop,ss,ss,ss,ss,141);negative+=1
 wrong=bytes([ss[0]^1])+ss[1:]
 for i in range(4):
  bodies=[ss]*4;bodies[i]=wrong;assert not fn(op,pairop,pwop,*bodies,141);negative+=1
 for field,value in (("pwRequestId",True),("pwRequestId",14),("cdpRequestId","wrong"),("sourceBytes",10752.0),("url",su+"?other"),("sourceSHA","0"*64)):
  assert not fn(dict(op,**{field:value}),pairop,pwop,ss,ss,ss,ss,141);negative+=1
 assert not fn(op,dict(pairop,nativeBody=dict(pairop["nativeBody"],requestId="foreign")),pwop,ss,ss,ss,ss,141);negative+=1

for bad in (dict(scriptId="wrong"),dict(executionContextId=8),dict(executionContextId=True),dict(isModule=False),dict(url=actual_base+"/foreign.mjs"),dict(hash="0"*64),dict(length=10751),dict(length=10752.0),dict(executionContextAuxData=dict(isDefault=False,type="isolated",frameId=frame)),dict(executionContextAuxData=dict(isDefault=True,type="default",frameId="foreign"))):
 z=copy.deepcopy(full);z[-1]["record"].update(bad);refuse(lambda:module(z));assert not b["exact_operand_script"](z,z[2]["record"],ctx,nav,4);negative+=1
refuse(lambda:module(full[:-1]));assert not b["exact_operand_script"](full[:-1],network[0]["record"],ctx,nav,4);negative+=1
for bad in (full+[dict(session_parse,sequence=3)],full[:-1]+[dict(session_parse,sequence=4)],full[:-1]+[dict(session_parse,sequence=2)],full+[event("Runtime.executionContextDestroyed",{"executionContextId":7},3)],full+[event("Runtime.executionContextsCleared",{},3)]):
 refuse(lambda:module(bad));assert not b["exact_operand_script"](bad,network[0]["record"],ctx,nav,4);negative+=1
for k,v in (("url",actual_base+"/foreign.mjs"),("lineNumber",21),("columnNumber",71),("columnNumber",True),("functionName","verifiedModule"),("scriptId","")):
 z=copy.deepcopy(full);z[2]["record"]["initiator"]["stack"]["callFrames"][0][k]=v;refuse(lambda:module(z));assert not b["exact_import_operand"](z[2]["record"],document);negative+=1
for bad in (None,{"type":"other"},{"type":"script","stack":{"callFrames":[]}}):
 z=copy.deepcopy(full);z[2]["record"]["initiator"]=bad;refuse(lambda:module(z));assert not b["exact_import_operand"](z[2]["record"],document);negative+=1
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
for case_rows,case_expected in ((full+[dict(parsed,sequence=7)],named),([v for v in full if v is not parsed],named),(full+[dict(parsed,page="negative",sequence=7)],named),(full,[dict(label="static",module=None)]),(module_events,named),(full+[dict(network[0],page="retired",sequence=7)],named),(full+[{**parsed,"sequence":7,"record":{**parsed["record"],"url":bu+"alternate"}}],named),(full+[dict(network[1],sequence=7)],named)):
 refuse(lambda:a["cdp_module_roster"](case_rows,case_expected,[]))
download_url="blob:"+actual_base+"/download";other=event("Network.requestWillBeSent",dict(requestId="download1",type="Document",request={"url":download_url}),7)
assert a["cdp_module_roster"](full+[other],named,[{"page":"static","all":[{"url":download_url,"type":"text/csv"}]}])["nonScriptDownloadEvents"][0]["url"]==download_url
refuse(lambda:a["cdp_module_roster"](full+[other],named,[]))
# Native verified initiator exact same-origin URL and function name, not
# an arbitrary substring in a foreign frame or metadata field.
expected_frame=dict(url=actual_base+"/equipment-prototypes/11-10/current/session.mjs",functionName="verified")
assert a["verified_initiator_frame"]({"stack":{"callFrames":[expected_frame]}},actual_base)==expected_frame
assert a["verified_initiator_frame"]({"stack":{"callFrames":[],"parent":{"callFrames":[expected_frame]}}},actual_base)==expected_frame
for f in ({**expected_frame,"url":"https://bad.invalid"+expected_frame["url"]},{**expected_frame,"url":expected_frame["url"]+"?wrong"},{**expected_frame,"functionName":"other"},{**expected_frame,"url":actual_base+"/other","note":expected_frame["url"]}):
 assert a["verified_initiator_frame"]({"stack":{"callFrames":[f]}},actual_base) is None;negative+=1
# Exact same native original body observed; actual fixture must be exact first byte XOR.
mutated=bytes([solver[0]^1])+solver[1:];assert len(solver)==1642 and hashlib.sha256(solver).hexdigest()==a["SOLVER_SHA"]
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
z=copy.deepcopy(events);z[-1]["record"]["headers"]["Content-Range"]="bytes 0-1/1642";refuse(lambda:a["native_extras"](z,"r1",z[:3]))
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
assert len(hs0)==len(hr0)==30 and a["server_stream_roster"](hs0,hr0,fx0,ep0)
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
# duplicate allowed only exact 26 HTTP IDs then same 26 plus one genuine Blob.
nd=[];nr=[];ne=[];nn=[];rr=[]
for pn,ordinal,u,ncount in (("regular",1,document,1),("regular",2,actual_base+"/qa-peer.html",1),("held-positive",1,document,27)):
 frame_id=1;start=len(nr)+1;ts=start*10;prior=next((x for x in nd if x["page"]==pn and x["ordinal"]==ordinal-1),None)
 for j in range(ncount):nr.append(dict(page=pn,frameId=frame_id,documentOrdinal=ordinal,documentURL=u,navigationRequest=j==0,resourceType="document" if j==0 else "script" if j==ncount-1 and ncount==27 else "fetch",url=u if j==0 else "blob:"+actual_base+"/exact" if j==ncount-1 and ncount==27 else actual_base+"/source"+str(j),requestId=start+j))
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

# Separate typed current source proof and modeled input boundaries, never actual Chrome.
import symtable,builtins
for file in (q/"browser-qa.py",q/"evidence-check.py"):
 p0=file.read_text();table=symtable.symtable(p0,str(file),"exec")
 defined={x.get_name() for x in table.get_symbols() if x.is_assigned() or x.is_imported() or x.is_namespace()}|set(dir(builtins))|{"__name__","__file__"}
 def scope(t):
  assert not [x.get_name() for x in t.get_symbols() if x.is_global() and x.is_referenced() and x.get_name() not in defined],(file,t.get_name(),t.get_lineno())
  for z in t.get_children():scope(z)
 scope(table)
# Every changed source-specific evidence path is static and both actual emitters and
# independent consumers present. Current source no physical device actions.
prog=(q/"browser-qa.py").read_text();check=(q/"evidence-check.py").read_text()
for n in ("native-capture-phases.json","native-pointer-guard.json","native-wheel-control.json","native-file-cancel.json","native-front-occlusion.json","browser-raw-rows.json","native-preactions.json","native-final-roster.json","charts.json","footers.json","native-documents.json","cdp-module-roster.json"):
 assert (n in prog or (n.removesuffix(".json") in prog and 'save(n+".json",v)' in prog)) and n in check,n
for n in ("native_chord_pinch","exact_chord_or_pinch","native_chooser_cancel","metric","native_plaque","diagram_proof","footer_proof","original_geometry","texture_frame"):
 assert n in {x.name for x in ast.parse(prog).body if isinstance(x,ast.FunctionDef)}
assert "release[\"frame\"][\"camera\"]==unheld[\"frame\"][\"camera\"]" in check and "release[\"camera\"]==unheld[\"camera\"]" not in check
assert "p.route(" not in prog and "Reflect.apply(nativeResponseBody,this,args)" in prog
# Exact actual-origin typed local HTTP only; all other fixtures below modeled.
bv=namespace(q/"browser-qa.py",{"exact_svg_visibility","gesture_action","REVIEW","chart_clip"});iv=namespace(q/"evidence-check.py",{"independently_visible_svg","independent_gesture_action","REVIEW","chart_clip"})
good={"chartHidden":False,"chartDisplay":"block","chartChildren":18,"chartBox":[250,160],"chartText":["DETACHED IDEAL PAPER CARD","CONTINUOUS SERIES","R1","R2","3.3 kΩ","6.8 kΩ","1 V","normalized paper reference","NO FIXTURE CONNECTION"]}
held={"chartHidden":True,"chartDisplay":"none","chartChildren":0,"chartBox":[0,0],"chartText":[]}
for row,v in ((good,True),(held,False)):
 assert bv["exact_svg_visibility"](row,v) and iv["independently_visible_svg"](row,v)
 for k,x in (("chartHidden",int(not v)),("chartDisplay","contents"),("chartBox",[False,False]),("chartChildren",False),("chartText",["unrelated"])):
  bad=copy.deepcopy(row);bad[k]=x;assert not bv["exact_svg_visibility"](bad,v) and not iv["independently_visible_svg"](bad,v);negative+=2
bad=dict(good,chartChildren=20);assert not bv["exact_svg_visibility"](bad,True) and not iv["independently_visible_svg"](bad,True);negative+=2
for pose0 in ("overview","front","shell","display","badge","plan","donorCommon","historyCommon","donorFront","historyFront"):
 for node0 in ("detached_card_select_badge","sealed_central_cover","opaque_external_contact_mark","fixed_upper_bridge_shroud","circuit_card_display_anchor","Authored_detached_paper_texture"):
  expected="cycle" if pose0 in bv["REVIEW"] and node0=="detached_card_select_badge" else None
  assert bv["gesture_action"](pose0,node0)==iv["independent_gesture_action"](pose0,node0)==expected
chart=dict(rect=[20.25,40.5,200.1,249.2],locator=dict(x=20.25,y=40.5,width=200.1,height=249.2),scroll=[0,10],pageOffset=[0,10],viewport=[320,600],dpr=1,visualScale=1)
assert bv["chart_clip"](chart,chart)==iv["chart_clip"](chart,chart)==[20,50,221,300]
for k,v in (("dpr",True),("visualScale",False),("locator",dict(x=20.25,y=40.5,width=201,height=249.2)),("rect",[20.25,400,200.1,249.2])):
 bad=dict(chart,**{k:v});assert bv["chart_clip"](bad,bad) is None and iv["chart_clip"](bad,bad) is None;negative+=2
# Modeled wrong-level receipt accessor, exact nested emitted frame camera only.
expr=next(x for x in ast.walk(ast.parse(check)) if isinstance(x,ast.Compare) and ast.unparse(x)=="release['frame']['camera'] == unheld['frame']['camera']")
e=compile(ast.Expression(expr),"<source accessor>","eval");frame={"camera":[[0,0,1],[0,0,0,1],1,[1]*16]}
assert eval(e,{"release":{"frame":frame},"unheld":{"frame":frame}})
try:eval(e,{"release":{"camera":frame["camera"]},"unheld":{"frame":frame}});raise AssertionError("wrong level accepted")
except KeyError:negative+=1


# Narrow modeled corrections: source-derived AST/actual original SVG element
# roster and exact named native-shaped receipt joins. No Chrome/GPU claim.
repo=q.resolve().parents[2]
source_proof="""import fs from 'node:fs';import * as A from 'acorn';import {renderPaperDiagram,renderPaperTexture} from './public/equipment-prototypes/11-10/current/diagram.mjs';import * as T from 'three';const src=fs.readFileSync('public/equipment-prototypes/11-10/current/session.mjs','utf8'),ast=A.parse(src,{sourceType:'module',ecmaVersion:'latest',locations:true});const fn=ast.body.find(x=>x.type==='ExportNamedDeclaration'&&x.declaration?.id?.name==='verifiedModule').declaration,prop=fn.params[2].left.properties.find(x=>x.key.name==='importModule'),arrow=prop.value.right,imp=arrow.body;if(prop.value.type!=='AssignmentPattern'||prop.value.left.name!=='importModule'||arrow.type!=='ArrowFunctionExpression'||arrow.params[0].name!=='url'||imp.type!=='ImportExpression'||imp.source.type!=='Identifier'||imp.source.name!=='url')throw Error('Wrong original import owner');globalThis.document={createElementNS(ns,tag){return{tag,attributes:{},textContent:'',setAttribute(k,v){this.attributes[k]=String(v)}}}};const rows=[];for(const mode of ['complete','gap'])for(const theme of ['dark','light']){const el={items:[],setAttribute(){},replaceChildren(){this.items=[]},append(x){this.items.push(x)}};renderPaperDiagram(el,{mode},theme);const texture=[],g={setTransform(){},fillRect(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},arc(){},stroke(){},fillText(s,x,y){texture.push({s,x,y,font:this.font,align:this.textAlign,fill:this.fillStyle})}},canvas={getContext:()=>g};renderPaperTexture(canvas,{mode},theme);rows.push({mode,theme,texture,textureSize:[canvas.width,canvas.height],elements:el.items.map(x=>({tag:x.tag,attributes:x.attributes,text:x.textContent})),text:el.items.filter(x=>x.tag==='text').map(x=>({text:x.textContent,x:+x.attributes.x,y:+x.attributes.y,fontAttribute:x.attributes['font-size'],font:x.attributes['font-size']+'px',weightAttribute:x.attributes['font-weight'],weight:x.attributes['font-weight']==='bold'?'700':'400',family:'"BTS Century", Georgia, serif',anchorAttribute:x.attributes['text-anchor'],anchor:x.attributes['text-anchor'],fill:'rgb('+x.attributes.fill.slice(1).match(/../g).map(v=>parseInt(v,16)).join(', ')+')'}))})}const matte={};for(const [n,h] of [['dark','#302f2d'],['light','#e8dfce']]){const rgb={};new T.Color(h).getRGB(rgb,T.SRGBColorSpace);matte[n]=[...Object.values(rgb).map(Math.fround),1]}console.log(JSON.stringify({operand:imp.source.loc.start,importExpression:imp.loc.start,owner:prop.key.name,rows,matte}));"""
srcproof=json.loads(subprocess.check_output(["node","--input-type=module","-e",source_proof],cwd=repo,text=True))
assert srcproof["operand"]==dict(line=21,column=78) and srcproof["importExpression"]==dict(line=21,column=71) and srcproof["owner"]=="importModule"
for v in srcproof["rows"]:
 for env in (a,b):
  assert env["exact_paper_elements"](v["mode"],v["theme"],v["elements"],v["text"])
  i=next(i for i,x in enumerate(v["elements"]) if x["tag"]=="circle")
  for tag,attrs in (("foreign",{"cx":"99999","r":"99999"}),("circle",{"cx":"99999","cy":"99999","r":"99999"})):
   bad=copy.deepcopy(v["elements"]);bad[i]["tag"]=tag;bad[i]["attributes"]=attrs;assert not env["exact_paper_elements"](v["mode"],v["theme"],bad,v["text"]);negative+=1
  bad=copy.deepcopy(v["elements"]);bad[0]["attributes"]["fill"]="#000000";assert not env["exact_paper_elements"](v["mode"],v["theme"],bad,v["text"]);negative+=1
  bad=copy.deepcopy(v["text"]);bad[0]["fill"]="rgb(0, 0, 0)";assert not env["exact_paper_elements"](v["mode"],v["theme"],v["elements"],bad);negative+=1
  # Authored computed typography models, not browser-generated receipts.
  # Challenge every distinct native text row independently; the true source
  # attributes must not be used to excuse a wrong computed style.
  checked=env["exact_paper_elements"];mode=v["mode"];theme=v["theme"];elements=v["elements"];texts=v["text"]
  for index,t in enumerate(texts):
   bad=copy.deepcopy(texts);bad[index]["font"]="19px";assert t["font"]!="19px" and not checked(mode,theme,elements,bad);negative+=1
  for malformed in ("26px","32pt","32","32.0px",32,True,None):
   bad=copy.deepcopy(texts);bad[0]["font"]=malformed;assert not checked(mode,theme,elements,bad);negative+=1
  bad=copy.deepcopy(texts);del bad[0]["font"];assert not checked(mode,theme,elements,bad);negative+=1
  bad=copy.deepcopy(texts)
  for t in bad:t["font"]="19px"
  assert not checked(mode,theme,elements,bad);negative+=1
  # Coherent wrong authored-attribute and computed-style values still fail
  # the independent fixed original element roster rather than self-attesting.
  els=copy.deepcopy(elements);bad=copy.deepcopy(texts)
  for t in els:
   if t["tag"]=="text":t["attributes"]["font-size"]="19"
  for t in bad:t["fontAttribute"]="19";t["font"]="19px"
  assert not checked(mode,theme,els,bad);negative+=1
  bad=copy.deepcopy(texts);bad[0]["family"]='"Not BTS Century", Georgia, serif';assert not checked(mode,theme,elements,bad);negative+=1
  bad=copy.deepcopy(texts);bad[-2]["anchor"]="middle";assert not checked(mode,theme,elements,bad);negative+=1
  bad=copy.deepcopy(texts);bad[1]["fill"]=bad[0]["fill"];assert not checked(mode,theme,elements,bad);negative+=1
  els=copy.deepcopy(elements);bad=copy.deepcopy(texts)
  for t in els:
   if t["tag"]=="text":t["attributes"]["fill"]="#000000"
  for t in bad:t["fill"]="rgb(0, 0, 0)"
  assert not checked(mode,theme,els,bad);negative+=1
  # Actual local in-memory modeled raster only; independent exact source-relative pixel positions.
  img=Image.new("RGB",(660,436));geometry=dict(matrix=[1,0,0,1,0,0],scroll=[0,0]);points=env["paper_shape_pixels"](v["mode"],v["theme"],geometry,img,[0,0,660,436])
  assert len(points)==6 and not all(z["passColor"] for z in points)
  for z in points:img.putpixel(tuple(z["pixel"]),tuple(z["expected"]))
  assert all(z["passColor"] for z in env["paper_shape_pixels"](v["mode"],v["theme"],geometry,img,[0,0,660,436]))
  img.putpixel(tuple(points[3]["pixel"]),(0,0,0));assert not env["paper_shape_pixels"](v["mode"],v["theme"],geometry,img,[0,0,660,436])[3]["passColor"];negative+=1
# Native-shaped source-backed SVG mapping. Paired coherent false squeezed
# CTM/text/shape raster cannot pass the original native viewBox geometry.
svgcss=dict(viewBoxAttr="0 0 660 436",preserveAttr=None,align=6,meet=1,display="block",widthStyle="",heightStyle="",border=["0px"]*4,padding=["0px"]*4,computedWidth="660px",computedHeight="436px")
svg=dict(rect=[0,0,660,436],view=[0,0,660,436],matrix=[1,0,0,1,0,0],svgLayout=svgcss)
for env in (a,b):
 assert env["exact_svg_mapping"](svg)
 for key,val in (("matrix",[.5,0,0,.5,100,50]),("matrix",[1,0,0,1,1,0]),("matrix",[1,0,0,1,0,1]),("view",[0,0,600,436]),("rect",[0,0,660,400])):
  bad=copy.deepcopy(svg);bad[key]=val;assert not env["exact_svg_mapping"](bad);negative+=1
 for key,val in (("align",True),("meet",1.0),("preserveAttr","none"),("border",["1px"]*4),("computedWidth","320px")):
  bad=copy.deepcopy(svg);bad["svgLayout"][key]=val;assert not env["exact_svg_mapping"](bad);negative+=1
 # Genuine-shaped narrow layout quantized CSS 1/64-px, computed serialization.
 w=319.375;h=round(w*436/660*64)/64;scale=min(w/660,h/436);r=[12.125,44.5,w,h];m=[scale,0,0,scale,r[0]+(w-660*scale)/2,r[1]+(h-436*scale)/2];css=dict(svgcss,computedWidth=f"{w:.4f}px",computedHeight=f"{h:.4f}px");assert env["exact_svg_mapping"](dict(svg,rect=r,matrix=m,svgLayout=css))
doc=dict(documentKey=["p","f",1,document],receiptCompletedMonotonicNs=1);scene=dict(sceneUUID="s",cameraUUID="c",sourceUUID="g");frame=dict(**scene,topDocument=True,rendererUUIDOwner=True,documentURL=document,timeOrigin=1,observedTime=3,rect=[120,80,800,600],backing=[800,600],viewport=[1600,1000],sequence=2,camera=[[0,1,2],[0,0,0,1],1,[2,0,0,0,0,3,0,0,0,0,-1,0,0,0,0,1]])
px=[681.052632,455.590641]
def model_event(kind,x,y):
 return dict(kind=kind,pointerType="mouse",x=struct.unpack("<f",struct.pack("<f",x))[0],y=struct.unpack("<f",struct.pack("<f",y))[0],reads=0,writes=0,attempts=0,nativeTime=2,observedTime=2,frame=dict(copy.deepcopy(frame),observedTime=2),ray=dict(**scene,rect=frame["rect"],frameSequence=2,camera=frame["camera"]),**scene)
gq=dict(projection=dict(point=px),native=[model_event("pointerdown",*px),model_event("pointermove",px[0]+1,px[1]),model_event("pointerup",px[0]+1,px[1])],tiny=True,documentBefore=doc,documentAfter=copy.deepcopy(doc),nativeFrameBefore=dict(copy.deepcopy(frame),observedTime=1),nativeFrameAfter=dict(copy.deepcopy(frame),observedTime=4),driverIssueNs=2,driverReturnNs=3,driverObservedNs=4)
ident=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];pr=dict(local=[0,0,0],nodeUUID="u",name="detached_card_select_badge",worldMatrix=ident,sourceUUID="g",rect=[120,80,800,600],projectionMatrix=ident,viewMatrix=ident,world=[0,0,0],ndc=[0,0,0],point=[520,380],rows=[dict(**scene,camera=[[0,0,0],[0,0,0,1],1,ident],rect=[120,80,800,600]) for i in range(9)]);roster=dict(**scene,meshes=[dict(uuid="u",originalName=pr["name"],world=ident)])
for env in (a,b):
 assert env["exact_source_projection"](pr,roster)
 for key,val in (("point",[521,380]),("nodeUUID","foreign"),("world",[1,0,0]),("local",[1,0,0]),("viewMatrix",[0]*16)):
  bad=copy.deepcopy(pr);bad[key]=val;assert not env["exact_source_projection"](bad,roster);negative+=1
 assert env["exact_gesture_plan"](gq,True)
 for path,value in ((("native",0,"x"),gq["native"][0]["x"]+2),(("native",1,"frame","sourceUUID"),"foreign"),(("native",1,"frame","backing"),[840,600]),(("native",2,"frame","documentURL"),"foreign"),(("native",1,"frame","timeOrigin"),999999),(("native",1,"frame","observedTime"),99999),(("native",1,"frame","viewport"),[1,1]),(("native",1,"frame","observedTime"),1.5),(("native",1,"frame","sequence"),True),(("nativeFrameAfter","observedTime"),1.5),(("nativeFrameBefore","topDocument"),False),(("driverIssueNs",),True),(("driverObservedNs",),2)):
  bad=copy.deepcopy(gq);cur=bad
  for k in path[:-1]:cur=cur[k]
  cur[path[-1]]=value;assert not env["exact_gesture_plan"](bad,True);negative+=1
# Execute the exact current producer capture expression in a controlled JS
# receiver/source environment. No product getter or native browser is invoked.
capture_expr="(scene,camera)=>"+prog.split(" const capture=(scene,camera)=>",1)[1].split(";\n r.render=",1)[0]
assert capture_expr.count("attempts:qaAttempts")==1 and capture_expr.count("get.call(area,K)")==1
capture_js="""import fs from 'node:fs';const expr=JSON.parse(fs.readFileSync(0,'utf8')),scene={uuid:'s'},camera={uuid:'c'},qaFrame={scene,camera},area={},K='scope',get=function(k){if(this!==area||k!==K)throw Error('foreign passive raw');return 'raw'},passive=(s,c)=>({sceneUUID:s.uuid,cameraUUID:c.uuid,sourceUUID:'g'});let qaRenderSeq=1,qaReads=0,qaWrites=0,qaAttempts=0;const capture=eval('('+expr+')'),before=capture(scene,camera);qaRenderSeq++;qaReads++;const after=capture(scene,camera);qaAttempts=7;const attempted=capture(scene,camera);console.log(JSON.stringify({before,after,attempted}));"""
emitted=json.loads(subprocess.check_output(["node","--input-type=module","-e",capture_js],input=json.dumps(capture_expr),text=True))
assert emitted["before"]==dict(sequence=1,raw="raw",reads=0,writes=0,attempts=0,sameScene=True,sameCamera=True,**scene) and emitted["after"]==dict(sequence=2,raw="raw",reads=1,writes=0,attempts=0,sameScene=True,sameCamera=True,**scene) and emitted["attempted"]["attempts"]==7
for theme,rgba in srcproof["matte"].items():
 matte=dict(contextId=1,rawOrdinal=2,ordinalBefore=6,ordinalAfter=12,sequence=2,raw="raw",reads=1,writes=0,attempts=0,theme=theme,documentURL=document,timeOrigin=1,started=3,completed=5,receiver=True,argCount=2,canvasOwner=True,returned=True,first=dict(ordinal=7,method="drawElements",args=[4,6,5123,0],nativeMethod="function drawElements() { [native code] }",contextId=1,canvasOwner=True,defaultFramebuffer=True,clear=rgba,clearType="[object Float32Array]",observedTime=4,lost=False),**scene)
 phase=dict(matte=matte,document=doc,admitted=dict(timeOrigin=1,**scene),sequence=2,raw="raw",reads=2,writes=0,attempts=0)
 for env in (a,b):
  assert env["exact_native_matte"](phase,copy.deepcopy(phase),theme)
  for key,val in (("clear",[0,0,0,1]),("contextId",2),("contextId",True),("contextId",1.0),("defaultFramebuffer",False),("ordinal",8),("observedTime",6),("clearType","[object Array]")):
   bad=copy.deepcopy(phase);bad["matte"]["first"][key]=val;assert not env["exact_native_matte"](bad,bad,theme);negative+=1
  held=[dict(name="bts.instrument.11-10.current.v1",mode="exclusive",clientId="actual-modeled")];nativeLease=dict(held=held,pending=[])
  ub=dict(matte=copy.deepcopy(matte),raw="raw",sequence=2,sequenceBefore=1,callbackId=1,reads=1,writes=0,attempts=0,documentURL=document,timeOrigin=1,localStarted=2.5,localCompleted=5.5,authority="Exclusive writer lease",contextId=1,**scene)
  cb=dict(id=1,ran=True,rawBefore="raw",rawAfter="raw",sequenceBefore=1,sequenceAfter=2,documentURL=document,timeOrigin=1,started=2,completed=6,nativeRAFTime=1.5,beforeCounts=dict(reads=0,writes=0,attempts=0),afterCounts=dict(reads=1,writes=0,attempts=0))
  bef=dict(frame=dict(copy.deepcopy(frame),observedTime=1,sequence=1),sequence=1,raw="raw",passive=scene,reads=0,writes=0,attempts=0,authority="Exclusive writer lease",contextId=1,nativeLease=nativeLease,held=[held[0]["name"]])
  aft=dict(copy.deepcopy(bef),frame=dict(copy.deepcopy(frame),observedTime=7),sequence=2,reads=2,boundary=[dict(callbackId=1,receiver=True,returned=True,thrown=None,before=copy.deepcopy(emitted["before"]),after=copy.deepcopy(emitted["after"]))])
  case=dict(name="healthy-writer",before=bef,evidence=aft,documentBefore=doc,documentAfter=copy.deepcopy(doc),issueNs=2,observedNs=3)
  assert env["shared_matte_bound"](ub,cb,theme,case)
  for phase_name in ("before","after"):
   for bad_attempts in ("missing","wrong-level",True,False,0.0,1,-1):
    bad=copy.deepcopy(case);boundary=bad["evidence"]["boundary"][0];row=boundary[phase_name]
    if bad_attempts in ("missing","wrong-level"):
     v=row.pop("attempts")
     if bad_attempts=="wrong-level":boundary["attempts"]=v
    else:row["attempts"]=bad_attempts
    assert not env["shared_matte_bound"](ub,cb,theme,bad);negative+=1
  assert not env["shared_matte_bound"](ub,{**cb,"sequenceAfter":3},theme,case);negative+=1
  read_case=copy.deepcopy(case);read_case["name"]="healthy-read-only";read_case["before"]["authority"]=read_case["evidence"]["authority"]="Another station tab owns the writer lease";read_ub=dict(ub,authority="Another station tab owns the writer lease");assert env["shared_matte_bound"](read_ub,cb,theme,read_case)
  for key,value in (("documentURL","http://foreign/"),("timeOrigin",999999),("rawOrdinal",0),("argCount",999),("reads",False),("sequence",2.0),("contextId",True),("started",1),("completed",9)):
   bad=copy.deepcopy(ub);bad["matte"][key]=value;assert not env["shared_matte_bound"](bad,cb,theme,case);negative+=1
  for key,value in (("authority","foreign"),("nativeLease",dict(held=[],pending=[])),("contextId",1.0)):
   bad=copy.deepcopy(case);bad["evidence"][key]=value;assert not env["shared_matte_bound"](ub,cb,theme,bad);negative+=1
lease=dict(held=[dict(name="bts.instrument.11-10.current.v1",mode="exclusive",clientId="real-modeled")],pending=[]);f=dict(**scene,url=document,timeOrigin=1,theme="dark",camera=frame["camera"],backing=[800,600],owner=True,seq=2)
native_scroll_before=dict(copy.deepcopy(frame),observedTime=2.1,rect=[0,-10,800,600],viewport=[320,300]);native_scroll_after=dict(copy.deepcopy(native_scroll_before),observedTime=6.1,rect=[0,-11,800,600],sequence=3)
before=dict(time=2,nativeFrame=native_scroll_before,scroll=[0,10],frame=f,raw="raw",reads=1,writes=0,attempts=0,authority="Exclusive writer lease",lease=lease)
after=copy.deepcopy(before);after.update(time=6,scroll=[0,11],nativeFrame=native_scroll_after,frame=dict(f,seq=3))
pre=dict(x=0,y=200.25,width=320,height=100);aft=dict(x=0,y=199.25,width=320,height=100)
receipt=dict(kind="object",brand="[object Promise]",sameRealm=True,nativeMethod="function scrollBy() { [native code] }",nativeThen="function then() { [native code] }",sameIntrinsicThen=True,receiver=True,plainResult=True,keys=["interrupted"],ownData=True,interrupted=False,options=dict(top=1,left=0,behavior="instant"))
ms=dict(bbox=pre,after=aft,dy=1,viewport=dict(w=320,h=300,scroll=[0,10]),documentBefore=doc,documentAfter=copy.deepcopy(doc),issueHost=2,returnHost=3,actual=dict(before=before,after=after,receipt=receipt,events=[dict(trusted=True,targetDocument=True,currentDocument=True,time=4,observed=5,url=document,timeOrigin=1)],issue=3,returned=3.5))
chartFrameBefore=dict(copy.deepcopy(native_scroll_after),observedTime=7,sequence=4);chartFrameAfter=dict(copy.deepcopy(chartFrameBefore),observedTime=8)
chart=dict(name="modeled",nativeFrameBefore=chartFrameBefore,nativeFrameAfter=chartFrameAfter,after=dict(scene=scene,draws=4),measuredVisibility=dict(file="modeled-measured-scroll.json",bbox=pre,viewport=ms["viewport"],dy=1),measuredScroll="modeled-measured-scroll.json",documentBefore=doc,documentAfter=doc,before=dict(raw="raw",reads=1,writes=0,attempts=0,authority="Exclusive writer lease",nativeLease=lease,scene=scene,draws=4),rawBefore="raw",beforeHostMonotonicNs=4,captureBefore=dict(theme="dark",locator=aft,scroll=[0,11],viewport=[320,300]),captureAfter=dict(theme="dark",locator=aft,scroll=[0,11],viewport=[320,300]))
# The exact snap awaits its one existing native lease query before reading
# either frame alias. Controlled frame change during that await is modeled,
# not a current actual Chromium timing claim. Compare old emitter order too.
snap_expr="async()=>"+prog.split("const snap=async()=>",1)[1].split(";const before=await snap()",1)[0]
frame_expr="()=>"+prog.split("window.qaCurrentNativeFrame=()=>",1)[1].split(";\nwindow.qaPassive=",1)[0]
assert snap_expr.count("await navigator.locks.query()")==1
snap_js="""import fs from 'node:fs';const {snapExpr,frameExpr,stable,documentURL}=JSON.parse(fs.readFileSync(0,'utf8')),SOURCE='Original_MICROLED_CONCEPT_metric_source',k='bts.instrument.11-10.current.v1',projection=[2,0,0,0,0,3,0,0,0,0,-1,0,0,0,0,1],scene={uuid:'s',getObjectByName(n){if(n!==SOURCE)throw Error('wrong source');return {uuid:'g'}}},makeFrame=seq=>({sequence:seq,scene,camera:{uuid:'c',position:{toArray:()=>[stable?0:seq,1,2]},quaternion:{toArray:()=>[0,0,0,1]},zoom:1,projectionMatrix:{elements:projection}}});let qaFrame=makeFrame(1),queries=0;let scrollY=10,clock=2;const performance={timeOrigin:1,now:()=>{const t=clock;clock+=.1;return t}},cn={width:800,height:600,getBoundingClientRect:()=>({x:0,y:-scrollY,width:800,height:600})},qaRenderer={domElement:cn},document={documentElement:{dataset:{theme:'dark'}},querySelector(s){if(s==='#instrument')return cn;if(s==='#authority')return {textContent:'Exclusive writer lease'};throw Error(s)}},navigator={locks:{query:async()=>{queries++;await Promise.resolve();qaFrame=makeFrame(qaFrame.sequence+1);return {held:[{name:k,mode:'exclusive',clientId:'real-modeled'}],pending:[]}}}},window={},top=window,location={href:documentURL},scrollX=0,innerWidth=320,innerHeight=300,qaReads=1,qaWrites=0,qaAttempts=0,qaPeek=x=>{if(x!==k)throw Error('wrong raw');return 'raw'},qaCurrentNativeFrame=eval('('+frameExpr+')'),snap=eval('('+snapExpr+')');const before=await snap();scrollY=11;clock=6;const after=await snap();console.log(JSON.stringify({before,after,queries}));"""
def modeled_snap(expr,stable=False):return json.loads(subprocess.check_output(["node","--input-type=module","-e",snap_js],input=json.dumps(dict(snapExpr=expr,frameExpr=frame_expr,stable=stable,documentURL=document)),text=True))
ss=modeled_snap(snap_expr)
assert ss["queries"]==2 and all(ss[k]["frame"]["seq"]==ss[k]["nativeFrame"]["sequence"]==seq and ss[k]["frame"]["camera"]==ss[k]["nativeFrame"]["camera"] and ss[k]["frame"]["camera"][0][0]==seq for k,seq in (("before",2),("after",3)))
legacy=snap_expr.replace("const n=await navigator.locks.query(),f=qaFrame,c=f.camera,cn=document.querySelector('#instrument'),","const f=qaFrame,c=f.camera,cn=document.querySelector('#instrument'),n=await navigator.locks.query(),")
assert legacy!=snap_expr;ls=modeled_snap(legacy);assert ls["queries"]==2 and all(ls[k]["frame"]["seq"]+1==ls[k]["nativeFrame"]["sequence"] and ls[k]["frame"]["camera"]!=ls[k]["nativeFrame"]["camera"] for k in ("before","after"))
stable_snap=modeled_snap(snap_expr,True);legacy_stable=modeled_snap(legacy,True)
assert stable_snap["queries"]==legacy_stable["queries"]==2 and stable_snap["before"]["frame"]["camera"]==stable_snap["after"]["frame"]["camera"] and stable_snap["before"]["frame"]["seq"]==2 and stable_snap["after"]["frame"]["seq"]==3
actual_model=copy.deepcopy(ms);actual_model["actual"]["before"]=stable_snap["before"];actual_model["actual"]["after"]=stable_snap["after"]
legacy_model=copy.deepcopy(ms);legacy_model["actual"]["before"]=legacy_stable["before"];legacy_model["actual"]["after"]=legacy_stable["after"]
for env in (a,b):
 assert env["scroll_native_frames"](actual_model,chart) and env["measured_scroll_bound"](actual_model,chart)
 assert not env["scroll_native_frames"](legacy_model,chart) and not env["measured_scroll_bound"](legacy_model,chart);negative+=2
 assert env["measured_scroll_bound"](ms,chart) and env["exact_visibility_plan"](chart)
 zero=copy.deepcopy(chart);zero["measuredVisibility"]=dict(file=None,bbox=aft,viewport=dict(w=320,h=300,scroll=[0,11]),dy=0);zero["measuredScroll"]=None;assert env["exact_visibility_plan"](zero)
 zero["measuredVisibility"]["bbox"]=pre;assert not env["exact_visibility_plan"](zero);negative+=1
 for path,val in ((("actual","receipt","sameRealm"),False),(("actual","receipt","interrupted"),0),(("actual","receipt","kind"),"undefined"),(("actual","events"),[]),(("actual","events"),ms["actual"]["events"]*2),(("actual","after","frame","sourceUUID"),"other"),(("actual","before","frame","camera"),None),(("actual","before","frame","backing"),[0,0]),(("actual","before","frame","backing"),[False,False]),(("actual","after","nativeFrame","camera"),None),(("actual","after","nativeFrame","backing"),[0,0]),(("actual","after","lease"),dict(held=[],pending=[])),(("actual","after","raw"),"other"),(("actual","after","reads"),2),(("actual","events",0,"targetDocument"),False),(("actual","events",0,"time"),1),(("dy",),0)):
  bad=copy.deepcopy(ms);cur=bad
  for k in path[:-1]:cur=cur[k]
  cur[path[-1]]=val;assert not env["measured_scroll_bound"](bad,chart);negative+=1
 for key,value in (("camera",None),("backing",[0,0]),("backing",[False,False])):
  bad=copy.deepcopy(ms);bad["actual"]["before"]["frame"][key]=bad["actual"]["after"]["frame"][key]=value;assert not env["measured_scroll_bound"](bad,chart);negative+=1
 for key,value in (("camera",None),("backing",[0,0]),("timeOrigin",999999),("viewport",[1,1])):
  bad=copy.deepcopy(chart);bad["nativeFrameBefore"][key]=bad["nativeFrameAfter"][key]=value;assert not env["measured_scroll_bound"](ms,bad);negative+=1

# Independent actual loaded original pinned source geometry in Node, not native Chrome.
repo=q.resolve().parents[2]
js="""import fs from 'node:fs';import zlib from 'node:zlib';import * as R from './public/equipment-prototypes/11-10/current/rig.mjs';const ab=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),g=R.makeGeometry(ab(fs.readFileSync('public/equipment/11-10/fixture-concept-static.glb'))),h=R.makeGeometry(ab(zlib.gunzipSync(fs.readFileSync('public/simulations/crystal-palace/working-models/11-10.glb.gz'))),true),src=R.sourceCheck(g,h),T=R.T;const roots=[g.root,h.root],visible=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};let rows=roots.map(root=>{root.updateMatrixWorld(true);const nodes=[];root.traverse(o=>{if(Number.isInteger(o.userData.sourceNodeIndex))nodes.push({index:o.userData.sourceNodeIndex,uuid:o.uuid,name:o.name,originalName:o.userData.originalNodeName,parent:o.parent.name,parentUUID:o.parent.uuid,visible:visible(o),world:o.matrixWorld.elements.slice(),local:o.matrix.elements.slice(),matrixAutoUpdate:o.matrixAutoUpdate,positions:o.isMesh?Array.from(o.geometry.attributes.position.array):null,indices:o.isMesh&&o.geometry.index?Array.from(o.geometry.index.array):null})});return {uuid:root.uuid,name:root.name,world:root.matrixWorld.elements.slice(),local:root.matrix.elements.slice(),visible:visible(root),nodes:nodes.sort((a,b)=>a.index-b.index)}});const p=R.POSES.front,c=new T.OrthographicCamera(-p.width/2,p.width/2,p.width*3/8,-p.width*3/8,.0002,14);c.position.fromArray(p.eye);c.lookAt(...p.target);c.updateMatrixWorld(true);let v=g.get('detached_card_select_badge').getWorldPosition(new T.Vector3()).project(c),x=120+(v.x+1)*400,y=80+(1-v.y)*300;const hit=(dx)=>{const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(x+dx-120)/800-1,1-2*(y-80)/600),c);return R.firstHit(ray,g)?.sourceNode??null};console.log(JSON.stringify({sourceUUID:g.root.uuid,historyUUID:h.root.uuid,roots:rows,offsets:[0,60,64].map(hit)}))"""
model=json.loads(subprocess.check_output(["node","--input-type=module","-e",js],cwd=repo,text=True));assert model["offsets"]==["detached_card_select_badge","detached_card_pedestal","detached_card_pedestal"]
gn=namespace(q/"evidence-check.py",{"verify_geometry","matrix_point","mul","trs","worlds","closevec","acc","gltf","ROOT","HISTORY"})
D,DB=gn["gltf"]((repo/"public/equipment/11-10/fixture-concept-static.glb").read_bytes());H,HB=gn["gltf"](gzip.decompress((repo/"public/simulations/crystal-palace/working-models/11-10.glb.gz").read_bytes()))
gn.update(D=D,DB=DB,H=H,HB=HB,DW=gn["worlds"](D,[0,0,0]),HW=gn["worlds"](H,[.126,-.928,.705]))
gn["verify_geometry"](model,{"sourceRoot":{"uuid":model["sourceUUID"]},"historical":{"body":{"uuid":model["historyUUID"]}}})
for kind in ("wrongPosition","wrongParent","wrongHistoricalMatrix","wrongIndexType","duplicateUUID"):
 bad=copy.deepcopy(model);r=bad["roots"][0]["nodes"][0]
 if kind=="wrongPosition":r["positions"][0]+=1
 elif kind=="wrongParent":r["parentUUID"]="wrong"
 elif kind=="wrongHistoricalMatrix":bad["roots"][1]["nodes"][0]["local"][0]+=.1
 elif kind=="wrongIndexType":r["index"]=False
 else:r["uuid"]=bad["roots"][0]["nodes"][1]["uuid"]
 refuse(lambda:gn["verify_geometry"](bad,{"sourceRoot":{"uuid":model["sourceUUID"]},"historical":{"body":{"uuid":model["historyUUID"]}}}))
# Source geometry local CPU actual root identity from original bytes; no browser.
# The independent current frame native emitter static accessor is checked on
# exact historical actual receipt separately in the owner evidence, never copied into hosted acceptance.

# Fresh independent typed host-control examples bound to their actual phase keys.
bh=namespace(q/"browser-qa.py",{"chord_driver_host"})["chord_driver_host"];ih=namespace(q/"evidence-check.py",{"independent_chord_driver_host"})["independent_chord_driver_host"]
ph=[dict(name="before",observedMonotonicNs=100),dict(name="down",observedMonotonicNs=130),dict(name="terminal",observedMonotonicNs=160)]
dr=dict(drivers=[dict(name="down",before="before",description="native model",issueMonotonicNs=110,returnedMonotonicNs=120,observedMonotonicNs=130),dict(name="terminal",before="down",description="native model",issueMonotonicNs=140,returnedMonotonicNs=150,observedMonotonicNs=160)])
assert bh(dr,ph) and ih(dr,ph)
for k,v in (("issueMonotonicNs",-1),("returnedMonotonicNs",False),("observedMonotonicNs",131),("returnedMonotonicNs",99),("before","foreign"),("name","wrong"),("description","")):
 z=copy.deepcopy(dr);z["drivers"][0][k]=v;assert not bh(z,ph) and not ih(z,ph);negative+=2
for z in (dict(drivers=[]),dict(drivers=dr["drivers"]+[dr["drivers"][0]])):
 assert not bh(z,ph) and not ih(z,ph);negative+=2
# Controlled native-shaped return-phase contract: strictly modeled, not a
# retrofitted native frame from either immutable actual RED. Old immediate
# sample can have current native move but still hold the previous admitted
# sequence/zoom; the ready frame must actually advance before touch release.
return_model_names={"coherent_pinch_sample_bound","capture_coherent_pinch_phase","COHERENT_PINCH_SNAPSHOT","pinch_return_bound","pointer_phase_prefix","native_phase_valid","native_phase_event","native_frame_valid","native_event_times","independent_event_times","exact_writer_bracket","independent_writer_bracket","mesh_owner_matches","independent_mesh_owner_matches"}
bp=namespace(q/"browser-qa.py",return_model_names);ip=namespace(q/"evidence-check.py",return_model_names)
pd=dict(documentKey=["p",1,1,document],receiptCompletedMonotonicNs=1,cdpCompletedMonotonicNs=1,cdpAnchor=dict(url=document,main=True,frameId="modeled-frame",loaderId="modeled-loader"),actualPW=dict(key=["p",1,1,document],main=True,frameURL=document,sameActualPage=True,attached=True))
ps=dict(scene,reviewVisible=True,canvasVisible=True)
pl=dict(held=[dict(name="bts.instrument.11-10.current.v1",mode="exclusive",clientId="modeled-pinch-owner")],pending=[])
own0=dict(uuid="badge",index=33,originalName="detached_card_select_badge",nodeName="detached_card_select_badge",rootUUID="g",world=ident)
own1=dict(uuid="pedestal",index=28,originalName="detached_card_pedestal",nodeName="detached_card_pedestal",rootUUID="g",world=ident)
ro=dict(**scene,meshes=[own0,own1])
cam0=copy.deepcopy(frame["camera"]);camp=copy.deepcopy(cam0);camp[2]=16/15;camp[3]=[v*(16/15) if i in (0,5) else v for i,v in enumerate(camp[3])]
def pm_frame(seq,cam,t):return dict(copy.deepcopy(frame),sequence=seq,camera=copy.deepcopy(cam),observedTime=t)
def pm_phase(name,seq,cam,t,host,ev):
 e=dict(raw="modeled-pinch-raw",reads=1,writes=0,attempts=0,draws=seq,authority="Exclusive writer lease",scene=ps,nativeLease=pl,held=[dict(name=pl["held"][0]["name"],mode="exclusive")])
 return dict(name=name,evidence=e,frame=pm_frame(seq,cam,t-.1),document=pd,native=ev,localObservedTime=t,observedMonotonicNs=host)
def pm_event(kind,pid,primary,x,t,seq,cam):
 o=own0 if primary else own1;hit=dict(node=o["nodeName"],sourceNode=o["originalName"],uuid=o["uuid"],action=dict(type="cycle",p=None) if primary else None,point=[0,0,0],distance=1)
 ray=dict(**scene,hit=hit,owner=o,owned=True,rayOrigin=[0,0,1],rayDirection=[0,0,-1],frameSequence=seq,camera=cam,rect=frame["rect"])
 return dict(**scene,kind=kind,pointerId=pid,primary=primary,pointerType="touch",x=x,y=456,button=0 if kind=="pointerdown" else -1,buttons=1,trusted=True,nativeTime=t-.1,observedTime=t,frame=pm_frame(seq,cam,t+.01),ray=ray,targetDocument=False,targetNode="CANVAS",targetInstrument=True,target="instrument",currentDocument=True,raw="modeled-pinch-raw",authority="Exclusive writer lease",reads=1,writes=0,attempts=0)
m0=pm_event("pointerdown",7,True,681,2,10,cam0);m1=pm_event("pointerdown",8,False,741,4,10,cam0);m2=pm_event("pointermove",8,False,745,6,10,cam0);m3=pm_event("pointermove",8,False,741,9.9,11,camp)
p0=pm_phase("before",10,cam0,1,10,[]);p1=pm_phase("primary",10,cam0,3,30,[m0]);p2=pm_phase("compatible",10,cam0,5,50,[m0,m1]);p3=pm_phase("pinch",11,camp,8,80,[m0,m1,m2]);imm=pm_phase("returned-immediate",11,camp,10,100,[m0,m1,m2,m3]);p4=pm_phase("returned",12,cam0,13,130,[m0,m1,m2,m3])
prq=dict(kind="pinch",projection=dict(point=[681.052632,455.590641]),roster=ro,phases=[p0,p1,p2,p3,p4],drivers=[{}, {}, {}, dict(name="returned",before="pinch",description="modeled return",issueMonotonicNs=81,returnedMonotonicNs=82,observedMonotonicNs=130)],returnWait=dict(immediate=imm,issueMonotonicNs=101,observedMonotonicNs=120,ready=dict(event=m3,frame=pm_frame(12,cam0,11),localObservedTime=11.1)))
def with_coherent_model_samples(q):
 q=copy.deepcopy(q);w=q["returnWait"];i=w["immediate"];r=q["phases"][4]
 def sample(p,issue,captured):
  f=p["frame"]
  raw=dict(evidence=p["evidence"],frame=f,native=p["native"],localObservedTime=p["localObservedTime"],nativeDocument={k:f[k] for k in ("documentURL","timeOrigin","topDocument","rendererUUIDOwner")})
  return dict(name=p["name"],issueMonotonicNs=issue,capturedMonotonicNs=captured,documentObservedMonotonicNs=p["observedMonotonicNs"],raw=copy.deepcopy(raw),document=copy.deepcopy(p["document"]))
 w["samples"]={"returned-immediate":sample(i,83,99),"returned":sample(r,121,129)}
 return q
for env in (bp,ip):
 fn=env["pinch_return_bound"];assert fn(with_coherent_model_samples(prq))
 # Ready and returned are observations of the same admitted frame, so even
 # coherent finite position/quaternion changes are not admissible.
 for part,index,delta in ((0,0,100),(1,0,.05)):
  bad=copy.deepcopy(prq);bad["returnWait"]["ready"]["frame"]["camera"][part][index]+=delta;assert not fn(with_coherent_model_samples(bad));negative+=1
 # A legitimately newer admitted frame may move in orientation/position:
 # preserve the original frame ordering and exact restored zoom/projection.
 distinct=copy.deepcopy(prq);distinct["phases"][4]["frame"]["sequence"]=13;distinct["phases"][4]["evidence"]["draws"]=13;distinct["phases"][4]["frame"]["camera"][0][0]+=.001;distinct["phases"][4]["frame"]["camera"][1]=[0,math.sin(.001),0,math.cos(.001)];assert fn(with_coherent_model_samples(distinct))

 # If immediate sample is already at restored frame, do not require another
 # draw: ready remains the same existing admitted frame newer than pinch.
 same=copy.deepcopy(prq);same["returnWait"]["immediate"]["frame"]=pm_frame(12,cam0,9.95);same["returnWait"]["immediate"]["evidence"]["draws"]=12;assert fn(with_coherent_model_samples(same))
 # Modeled event delivery after immediate sample is also permitted.
 early=copy.deepcopy(prq);early["returnWait"]["immediate"]["native"]=early["phases"][3]["native"];early["returnWait"]["immediate"]["frame"]["observedTime"]=9.7;early["returnWait"]["immediate"]["localObservedTime"]=9.8;assert fn(with_coherent_model_samples(early))
 for path,value in ((("returnWait","ready","frame","sequence"),11),(("returnWait","ready","frame","sequence"),True),(("returnWait","ready","frame","camera"),camp),(("phases",4,"frame","sequence"),11),(("phases",4,"frame","camera"),camp),(("returnWait","ready","frame","sourceUUID"),"foreign"),(("returnWait","ready","frame","documentURL"),"foreign"),(("returnWait","ready","frame","observedTime"),9.8),(("returnWait","ready","localObservedTime"),False),(("returnWait","issueMonotonicNs"),99),(("returnWait","observedMonotonicNs"),131),(("returnWait","observedMonotonicNs"),True),(("returnWait","immediate","evidence","raw"),"wrong"),(("returnWait","immediate","evidence","attempts"),False),(("returnWait","immediate","evidence","authority"),"wrong"),(("returnWait","immediate","native"),[]),(("returnWait","ready","event","pointerId"),7),(("returnWait","ready","event","trusted"),False),(("returnWait","ready","event","x"),745),(("returnWait","ready","event","buttons"),0),(("returnWait","ready","event","targetNode"),"DIV"),(("returnWait","ready","event","ray","hit","uuid"),"foreign"),(("returnWait","ready","event","observedTime"),99),(("returnWait","immediate","observedMonotonicNs"),131)):
  bad=copy.deepcopy(prq);v=bad
  for n in path[:-1]:v=v[n]
  v[path[-1]]=value;assert not fn(with_coherent_model_samples(bad)),path;negative+=1
 bad=copy.deepcopy(prq);bad.pop("returnWait");assert not fn(bad);negative+=1
 # Coherent wrong secondary ID, wrong return coordinate or owner across
 # all retained prefixes is still rejected by the fixed original touch plan.
 for field,val in (("pointerId",7),("x",745),("y",457),("primary",True),("trusted",False),("buttons",0),("targetInstrument",False)):
  bad=copy.deepcopy(prq);event=bad["returnWait"]["ready"]["event"];event[field]=val
  for phh in (bad["returnWait"]["immediate"],bad["phases"][4]):phh["native"][-1]=copy.deepcopy(event)
  assert not fn(with_coherent_model_samples(bad)),field;negative+=1
for env in (bp,ip):
 full=with_coherent_model_samples(prq);bound=env["coherent_pinch_sample_bound"];fn=env["pinch_return_bound"]
 assert fn(full) and bound(full["returnWait"]["samples"]["returned-immediate"],full["returnWait"]["immediate"]) and bound(full["returnWait"]["samples"]["returned"],full["phases"][4])
 old=copy.deepcopy(full);old["returnWait"].pop("samples");assert not fn(old);negative+=1
 for phase_name in ("returned-immediate","returned"):
  for path,val in ((("raw","evidence","draws"),999),(("raw","evidence","draws"),True),(("raw","evidence","scene","sourceUUID"),"foreign"),(("raw","evidence","scene","sceneUUID"),"foreign"),(("raw","evidence","scene","cameraUUID"),"foreign"),(("raw","evidence","raw"),"foreign"),(("raw","evidence","authority"),"foreign"),(("raw","nativeDocument","documentURL"),"foreign"),(("raw","nativeDocument","timeOrigin"),False),(("raw","nativeDocument","topDocument"),False),(("raw","nativeDocument","rendererUUIDOwner"),False),(("raw","native"),[]),(("capturedMonotonicNs",),-1),(("issueMonotonicNs",),True),(("document","actualPW","attached"),False)):
   bad=copy.deepcopy(full);s=bad["returnWait"]["samples"][phase_name];v=s
   for k in path[:-1]:v=v[k]
   v[path[-1]]=val;assert not fn(bad),path;negative+=1
  # Coherent forged q/frame evidence and phase alias must still fail the
  # original direct equality, not merely the duplicate sample equality.
  for field,val in (("draws",999),("draws",True)):
   bad=copy.deepcopy(full);sample=bad["returnWait"]["samples"][phase_name];phh=bad["returnWait"]["immediate"] if phase_name=="returned-immediate" else bad["phases"][4]
   sample["raw"]["evidence"][field]=val;phh["evidence"][field]=val;assert not bound(sample,phh) and not fn(bad);negative+=1
  for k in ("sceneUUID","cameraUUID","sourceUUID"):
   bad=copy.deepcopy(full);sample=bad["returnWait"]["samples"][phase_name];phh=bad["returnWait"]["immediate"] if phase_name=="returned-immediate" else bad["phases"][4]
   sample["raw"]["evidence"]["scene"][k]="wrong";phh["evidence"]["scene"][k]="wrong";assert not bound(sample,phh) and not fn(bad);negative+=1
early_ast=next(n for n in ast.parse(prog).body if isinstance(n,ast.FunctionDef) and n.name=="early_state")
early_js=early_ast.body[0].value.args[0].value
early_q=early_js.split("return ",1)[1][:-1]
expr=bp["COHERENT_PINCH_SNAPSHOT"]
assert "const evidence="+early_q+";" in expr and expr.count("await navigator.locks.query()")==1 and expr.count("await ")==1
coherent_mock_js="""import fs from 'node:fs';const {expr,frameExpr,url}=JSON.parse(fs.readFileSync(0,'utf8')),SOURCE='Original_MICROLED_CONCEPT_metric_source',key='bts.instrument.11-10.current.v1',window={},top=window,location={href:url},innerWidth=1600,innerHeight=1000;let tick=20,queries=0,peeks=0,passes=0,qaRenderSeq=1,qaReads=23,qaWrites=0,qaAttempts=0;const performance={timeOrigin:1,now:()=>{tick+=.125;return tick}},cn={width:800,height:600,dataset:{unrecoveredGraphics:'ready'},getBoundingClientRect:()=>({x:120,y:80,width:800,height:600})},qaRenderer={domElement:cn},authority={textContent:'Exclusive writer lease'},identity={textContent:'SYNTHETIC-PAPER-SERIES-01'},document={querySelector(s){if(s==='#instrument')return cn;if(s==='#authority')return authority;if(s==='#fixture')return identity;throw Error(s)}},getComputedStyle=x=>({visibility:'visible'}),makeFrame=n=>({sequence:n,scene:{uuid:'scene',getObjectByName(s){if(s!==SOURCE)throw Error(s);return {uuid:'source'}}},camera:{uuid:'cam',position:{toArray:()=>[n,1,2]},quaternion:{toArray:()=>[0,0,0,1]},zoom:1,projectionMatrix:{elements:[2,0,0,0,0,3,0,0,0,0,-1,0,0,0,0,1]}}});let qaFrame=makeFrame(1);window.qaPointer=[{kind:'pointerdown',frame:1}];const navigator={locks:{query:async()=>{queries++;await Promise.resolve();qaRenderSeq=2;qaFrame=makeFrame(2);window.qaPointer.push({kind:'pointermove',frame:2});return {held:[{name:key,mode:'exclusive',clientId:'modeled-native-client'}],pending:[]}}}},qaPassive=()=>{passes++;return {sceneUUID:qaFrame.scene.uuid,cameraUUID:qaFrame.camera.uuid,sourceUUID:'source',reviewVisible:true,canvasVisible:true}},qaPeek=k=>{peeks++;if(k!==key)throw Error(k);return 'modeled-raw'},qaBlobs=[],qaSourceAttempts=[],qaSourceFetches=1,qaSourceBody=null,qaStoreEvents=[],qaLockEntered=0,qaLockPassed=0,qaFontWait=false,qaFontReleased=false,qaFileWaiting=0,qaSourceWait=false,seriesCardInspection={},qaNativeFrame=eval('('+frameExpr+')'),capture=eval('('+expr+')');const result=await capture([key,'qaPointer']);window.qaPointer.push({kind:'later-mutation'});console.log(JSON.stringify({result,queries,peeks,passes,qaReads,qaWrites,qaAttempts}));"""
emitted_phase=json.loads(subprocess.check_output(["node","--input-type=module","-e",coherent_mock_js],input=json.dumps(dict(expr=expr,frameExpr=frame_expr,url=document)),text=True))
em=emitted_phase["result"]
assert {k:emitted_phase[k] for k in ("queries","peeks","passes","qaReads","qaWrites","qaAttempts")}==dict(queries=1,peeks=1,passes=1,qaReads=23,qaWrites=0,qaAttempts=0)
assert em["evidence"]["draws"]==em["frame"]["sequence"]==2 and em["frame"]["camera"][0]==[2,1,2] and em["evidence"]["raw"]=="modeled-raw" and len(em["native"])==2 and em["native"][-1]==dict(kind="pointermove",frame=2)
assert em["nativeDocument"]=={k:em["frame"][k] for k in ("documentURL","timeOrigin","topDocument","rendererUUIDOwner")} and em["frame"]["observedTime"]<=em["localObservedTime"] and all(em["evidence"]["scene"][k]==em["frame"][k] for k in ("sceneUUID","cameraUUID","sourceUUID"))
# Actual Python producer wrapper retains raw before binding and compound. Use
# simple modeled fixture inputs, separate from the emitted JS model above.
class CoherentModelPage:
 def __init__(self,raw):self.raw=raw;self.calls=0
 def evaluate(self,got,args):
  self.calls+=1;assert got==expr and args==["bts.instrument.11-10.current.v1","qaPointer"];return copy.deepcopy(self.raw)
class CoherentModelClock:
 def __init__(self):self.values=iter((83,99,100))
 def monotonic_ns(self):return next(self.values)
def model_binding_failure(_p):raise RuntimeError("modeled binding failure")
bp["key"]="bts.instrument.11-10.current.v1"
for wrong in ("draws","sourceUUID","cameraUUID","sceneUUID","binding"):
 raw=copy.deepcopy(with_coherent_model_samples(prq)["returnWait"]["samples"]["returned-immediate"]["raw"])
 if wrong=="draws":raw["evidence"]["draws"]=999
 elif wrong!="binding":raw["evidence"]["scene"][wrong]="foreign"
 page=CoherentModelPage(raw);proof=dict(returnWait=dict(samples={}),phases=[]);kept=[]
 bp["time"]=CoherentModelClock();bp["binding"]=model_binding_failure if wrong=="binding" else lambda _p:copy.deepcopy(pd)
 try:bp["capture_coherent_pinch_phase"](page,proof,"returned-immediate",lambda:kept.append(copy.deepcopy(proof)))
 except (AssertionError,RuntimeError):pass
 else:raise AssertionError("wrong coherent sample accepted")
 assert page.calls==1 and len(kept)>=2
 assert kept[1]["returnWait"]["samples"]["returned-immediate"]["raw"]==raw and "document" not in kept[1]["returnWait"]["samples"]["returned-immediate"]
 if wrong!="binding":
  assert kept[-1]["returnWait"]["immediate"]["evidence"]==raw["evidence"] and kept[-1]["returnWait"]["immediate"]["frame"]==raw["frame"]
 else:assert "immediate" not in kept[-1]["returnWait"]
 negative+=1
# Optional positive wrapper smoke in same controlled model, exact actual q/f
# contract and retained raw. No browser.
raw=with_coherent_model_samples(prq)["returnWait"]["samples"]["returned-immediate"]["raw"]
page=CoherentModelPage(raw);proof=dict(returnWait=dict(samples={}),phases=[]);kept=[]
bp["time"]=CoherentModelClock();bp["binding"]=lambda _p:copy.deepcopy(pd)
p0coherent=bp["capture_coherent_pinch_phase"](page,proof,"returned-immediate",lambda:kept.append(copy.deepcopy(proof)))
assert page.calls==1 and bp["coherent_pinch_sample_bound"](proof["returnWait"]["samples"]["returned-immediate"],p0coherent) and len(kept)==4
oc_names={"front_occlusion_hover_bound","front_occlusion_driver_bound","observe_front_occlusion_approach","clear_front_occlusion_approach","drive_front_occlusion_pair","current_gesture_bound","typed_current_frame","exact_gesture_plan","exact_writer_bracket","independent_writer_bracket","mesh_owner_matches","independent_mesh_owner_matches"}
ocb=namespace(q/"browser-qa.py",oc_names);oci=namespace(q/"evidence-check.py",oc_names)
oc_document=dict(documentKey=["model",1,1,document],receiptCompletedMonotonicNs=1)
oc_pt=[331.5789454861691,414.49878647818724];oc_xy=list(struct.unpack("<2f",struct.pack("<2f",*oc_pt)))
oc_cam=copy.deepcopy(frame["camera"]);oc_scene=dict(scene,reviewVisible=True,canvasVisible=True)
oc_lease=dict(held=[dict(name="bts.instrument.11-10.current.v1",mode="exclusive",clientId="modeled-occlusion-owner")],pending=[])
oc_evidence=dict(raw="modeled-occlusion-raw",reads=3,writes=0,attempts=0,draws=76,authority="Exclusive writer lease",scene=oc_scene,nativeLease=oc_lease,held=[dict(name=oc_lease["held"][0]["name"],mode="exclusive")])
oc_owner=dict(uuid="modeled-cowl",index=17,originalName="empty_fixed_base_center_cowl",nodeName="empty_fixed_base_center_cowl",rootUUID=scene["sourceUUID"],world=ident)
oc_hit=dict(node=oc_owner["nodeName"],sourceNode=oc_owner["originalName"],uuid=oc_owner["uuid"],action=None,point=[0,0,0],distance=1)
oc_roster=dict(**scene,meshes=[oc_owner])
def oc_frame(t):return dict(copy.deepcopy(frame),camera=copy.deepcopy(oc_cam),sequence=76,observedTime=t)
def oc_event(kind,t,button,buttons):
 f=oc_frame(t+.125);ray=dict(**scene,pose="front",review=True,owned=True,hit=oc_hit,owner=oc_owner,rayOrigin=[0,0,1],rayDirection=[0,0,-1],frameSequence=f["sequence"],camera=f["camera"],rect=f["rect"])
 return dict(**scene,kind=kind,nativeTime=t-.125,observedTime=t,frame=f,ray=ray,x=oc_xy[0],y=oc_xy[1],trusted=True,primary=True,pointerType="mouse",pointerId=1,button=button,buttons=buttons,targetInstrument=True,currentDocument=True,targetDocument=False,targetNode="CANVAS",target="instrument",raw=oc_evidence["raw"],authority=oc_evidence["authority"],reads=3,writes=0,attempts=0)
oc_hover=oc_event("pointermove",11,-1,0);oc_down=oc_event("pointerdown",15,0,1);oc_up=oc_event("pointerup",15.5,0,0)
oc_projection=dict(point=oc_pt,sourceUUID=scene["sourceUUID"],rows=[dict(hit=oc_hit,owner=oc_owner)]*9)
oc_approach=dict(name="front-occlusion-approach",documentBefore=oc_document,documentAfter=oc_document,nativeFrameBefore=oc_frame(10),nativeFrameAfter=oc_frame(12),nativeBefore=[],native=[oc_hover],localObservedTime=12.125,driverIssueNs=100,driverReturnNs=110,ready=dict(event=oc_hover,frame=oc_frame(11.25),localObservedTime=11.375),readyObservedNs=120,driverObservedNs=130,after=oc_evidence)
oc_clear=dict(issueNs=140,observedNs=150,before=[oc_hover],after=[],frame=oc_frame(13),localObservedTime=13.125)
oc_plan=dict(name="front-occlusion",tiny=False,projection=oc_projection,native=[oc_down,oc_up],documentBefore=oc_document,documentAfter=oc_document,nativeFrameBefore=oc_frame(14),nativeFrameAfter=oc_frame(16),driverIssueNs=160,driverReturnNs=190,driverObservedNs=200)
oc_proof=dict(before=oc_evidence,after=oc_evidence,projection=oc_projection,events=oc_plan["native"],source=oc_roster,plan=oc_plan,approach=oc_approach,clear=oc_clear,clickDrivers=[dict(method="mouse.down",button="left",issueNs=160,returnNs=170),dict(method="mouse.up",button="left",issueNs=180,returnNs=190)])
for env in (ocb,oci):
 fn=env["front_occlusion_driver_bound"];assert fn(oc_proof)
 # Old genuine extra hover is not silently dropped or accepted.
 bad=copy.deepcopy(oc_proof);h=oc_event("pointermove",14.5,-1,0);bad["events"].insert(0,h);bad["plan"]["native"]=bad["events"];assert not env["exact_gesture_plan"](bad["plan"],True) and not fn(bad);negative+=1
 for path,val in ((("approach","nativeBefore"),[oc_hover]),(("approach","native"),[]),(("approach","ready","event","trusted"),False),(("approach","ready","event","pointerId"),True),(("approach","ready","frame","sourceUUID"),"foreign"),(("approach","readyObservedNs"),False),(("approach","after","raw"),"foreign"),(("clear","before"),[]),(("clear","after"),[oc_hover]),(("clear","issueNs"),129),(("clear","observedNs"),161),(("clear","frame","sourceUUID"),"foreign"),(("clickDrivers",0,"method"),"mouse.click"),(("clickDrivers",1,"button"),"right"),(("clickDrivers",0,"returnNs"),True),(("clickDrivers",1,"returnNs"),191)):
  bad=copy.deepcopy(oc_proof);v=bad
  for k in path[:-1]:v=v[k]
  v[path[-1]]=val;assert not fn(bad),path;negative+=1
 for key in ("approach","clear","clickDrivers"):
  bad=copy.deepcopy(oc_proof);bad.pop(key);assert not fn(bad);negative+=1
 # Coherent wrong hover owner, native identity, buttons, raw/authority:
 # adversaries change all actual sample aliases, not merely one duplicate.
 for field,val in (("trusted",False),("primary",False),("buttons",1),("button",0),("pointerId",True),("targetInstrument",False),("currentDocument",False),("x",oc_xy[0]+1),("raw","wrong"),("authority","wrong")):
  bad=copy.deepcopy(oc_proof);h=bad["approach"]["native"][0];h[field]=val;bad["approach"]["ready"]["event"]=copy.deepcopy(h);bad["clear"]["before"]=[copy.deepcopy(h)];assert not fn(bad),field;negative+=1

# Mock receiver exact actual QA helper control order (not native Chrome).
# Source before/after and event rows explicitly modeled; old static genuine
# pinned source geometry/solver tests retained separate, no physical claim.
class OcModelReady:
 def json_value(self):return copy.deepcopy(oc_approach["ready"])
class OcModelClock:
 def __init__(self):self.v=iter((100,110,120,130,140,150,160,170,180,190))
 def monotonic_ns(self):return next(self.v)
class OcModelMouse:
 def __init__(self,owner):self.owner=owner
 def move(self,*p):
  assert list(p)==oc_pt;self.owner.trace.append("move")
 def down(self,button):
  assert button=="left" and self.owner.cleared;self.owner.trace.append("down")
 def up(self,button):
  assert button=="left" and self.owner.cleared;self.owner.trace.append("up")
class OcModelPage:
 def __init__(self,fail=False):self.trace=[];self.cleared=False;self.mouse=OcModelMouse(self);self.fail=fail;self.frameCalls=0
 def evaluate(self,source):
  if source=="qaCurrentNativeFrame()":self.frameCalls+=1;assert self.frameCalls==1;return copy.deepcopy(oc_approach["nativeFrameBefore"])
  if source=="()=>structuredClone(qaPointer)":return []
  if source.startswith("()=>structuredClone({native:qaPointer"):
   self.trace.append("observe");return copy.deepcopy(dict(native=oc_approach["native"],frame=oc_approach["nativeFrameAfter"],localObservedTime=oc_approach["localObservedTime"]))
  if source.startswith("()=>{const before=structuredClone(qaPointer)"):
   assert self.trace==["move","wait","observe"];self.trace.append("clear");self.cleared=True;return {k:copy.deepcopy(oc_clear[k]) for k in ("before","after","frame","localObservedTime")}
  raise AssertionError(source)
 def wait_for_function(self,source,arg):
  assert self.trace==["move"] and arg==dict(x=oc_pt[0],y=oc_pt[1],source=oc_projection["sourceUUID"],hit=oc_hit["uuid"]) and "qaPointer.length!==1" in source and "Math.fround(a.x)" in source
  self.trace.append("wait")
  if self.fail:raise RuntimeError("modeled missing native approach")
  return OcModelReady()
ocb["binding"]=lambda _p:copy.deepcopy(oc_document);ocb["early_state"]=lambda _p:copy.deepcopy(oc_evidence)
ocb["time"]=OcModelClock();pp=OcModelPage();receipt={};kept=[]
ocb["observe_front_occlusion_approach"](pp,oc_projection,oc_evidence,receipt,lambda:kept.append(copy.deepcopy(receipt)))
ocb["clear_front_occlusion_approach"](pp,receipt,lambda:kept.append(copy.deepcopy(receipt)))
assert ocb["drive_front_occlusion_pair"](pp,receipt,lambda:kept.append(copy.deepcopy(receipt)))==(160,190)
assert pp.trace==["move","wait","observe","clear","down","up"] and receipt["approach"]==oc_approach and receipt["clear"]==oc_clear and receipt["clickDrivers"]==oc_proof["clickDrivers"]
ocb["time"]=OcModelClock();pp=OcModelPage(True);receipt={};kept=[]
try:ocb["observe_front_occlusion_approach"](pp,oc_projection,oc_evidence,receipt,lambda:kept.append(copy.deepcopy(receipt)))
except RuntimeError:pass
else:raise AssertionError("missing native approach advanced")
assert pp.trace==["move","wait","observe"] and "failure" in kept[-1]["approach"] and kept[-1]["approach"]["failureObservation"]["native"]==[oc_hover] and "clear" not in receipt and "clickDrivers" not in receipt;negative+=1

# Exact static JavaScript syntax of all native observer and constant driver
# expressions; no browser, DOM emulation or actual input executed.
jsrows=[dict(line=0,source=expr,kind="expr")]
for e in ast.walk(ast.parse(prog)):
 if isinstance(e,ast.Assign) and any(isinstance(k,ast.Name) and k.id=="INIT" for k in e.targets):jsrows.append(dict(line=e.lineno,source=ast.literal_eval(e.value),kind="script"))
 if isinstance(e,ast.Call) and isinstance(e.func,ast.Attribute) and e.func.attr in ("evaluate","wait_for_function") and e.args and isinstance(e.args[0],ast.Constant) and isinstance(e.args[0].value,str):jsrows.append(dict(line=e.lineno,source=e.args[0].value,kind="expr"))
jsparse=subprocess.check_output(["node","--input-type=module","-e",'import fs from "node:fs";const a=JSON.parse(fs.readFileSync(0,"utf8"));let e=[];for(const q of a){try{new Function(q.kind==="script"?q.source:"return ("+q.source+String.fromCharCode(10)+")")}catch(x){e.push([q.line,x.message])}}console.log(JSON.stringify({count:a.length,errors:e}));if(e.length)process.exit(1)'],input=json.dumps(jsrows),text=True)
assert json.loads(jsparse)==dict(count=len(jsrows),errors=[]) and len(jsrows)>150
# Exact prior 1645 modeled negatives remain; new typed SELECT receipt tests
# derive raw from existing original canonical source fixture, no browser/event claim.
assert negative==1645
source_rows=json.loads(subprocess.check_output(["node",str(repo/"scripts/equipment/11-10/canonical-current.mjs")],cwd=repo,text=True))
assert len(source_rows)==12
def select_fixture(payload,helper):
 old=source_rows[0 if payload=="gap"else 2]["raw"];new=helper["typed_select_append"](old,payload)
 mode=json.loads(old)["state"]["mode"];assert mode!=payload
 url="http://127.0.0.1:13999/equipment-prototypes/11-10/current/index.html";lease=dict(held=[dict(name="bts.instrument.11-10.current.v1",mode="exclusive",clientId="modeled-client")],pending=[])
 names=("proposed_fixture_anchor","nominal_baseplate","fixed_upper_bridge_shroud","sealed_central_cover","detached_display_glass","circuit_card_display_anchor","detached_card_select_badge")
 scene=dict(sceneUUID="scene",cameraUUID="camera",sourceUUID="source",historyUUID="history",original={n:{"uuid":"uid-"+n}for n in names},paper={"uuid":"paper"})
 body=dict(root="source",history="history",groups={k:"uid-"+n for k,n in zip(("fixture","base","bridge","cover","screen","anchor","badge"),names)},paper="paper")
 h=dict(documentKey=["modeled",1,1,url],receipt="modeled-pw",cdpReceipt="modeled-cdp",receiptCompletedMonotonicNs=1,actualPW=dict(sameActualPage=True,attached=True))
 def evidence(raw,post):return dict(raw=raw,writes=4+post,attempts=5+post,reads=20+post,draws=42+post,authority="Exclusive writer lease",nativeLease=copy.deepcopy(lease),scene=copy.deepcopy(scene))
 def state(at,value,post=False,active=True):
  return dict(raw=new if post else old,writes=4+post,attempts=5+post,reads=20+post,authority="Exclusive writer lease",documentURL=url,timeOrigin=1000,at=at,
    owner=dict(ownerId=1,currentOwner=True,connected=True,ownerDocument=True,htmlSelect=True,id="card-mode",tag="SELECT",disabled=False,value=value,options=[dict(value="",label="—",disabled=False),dict(value="complete",label="Continuous ideal series",disabled=False),dict(value="gap",label="Ideal open gap",disabled=False)],active=active),
    frame=dict(observedTime=at+.01,documentURL=url,timeOrigin=1000,topDocument=True,rendererUUIDOwner=True,sceneUUID="scene",cameraUUID="camera",sourceUUID="source",sequence=42+post,camera=[[1,2,3],[0,0,0,1],1,[1]*16],backing=[1600,1200],viewport=[1840,1360]))
 key="End"if payload=="gap"else"ArrowUp"
 def row(serial,stage,kind,at,value,post=False,active=True,k=None,evt=None):
  return dict(**state(at,value,post,active),serial=serial,stage=stage,type=kind,trusted=True,target=True,current=True,phase=2,time=at-.1 if evt is None else evt,key=k,code=k,keyboard=k is not None,sameEvent=True)
 events=[]
 for i,(kind,k,t0,t1,val,p0,p1)in enumerate([("keydown",key,21,22,mode,False,False),("input",None,23,24,payload,False,False),("change",None,25,28,payload,False,True),("keyup",key,29,30,payload,True,True),("keydown","Tab",32,33,payload,True,True)]):
  events+=[row(i+1,"capture",kind,t0,val,p0,k=k,evt=t0-.1),row(i+1,"after",kind,t1,val,p1,k=k,evt=t0-.1)]
 w=dict(serial=3,trusted=True,target=True,current=True,currentOwner=True,sameArea=True,sameEvent=True,key="bts.instrument.11-10.current.v1",value=new,rawBefore=old,writesBefore=4,attemptsBefore=5,documentURL=url,timeOrigin=1000,issue=26,returned=27,success=True,error=None,rawAfter=new,writesAfter=5,attemptsAfter=6)
 return dict(selector="#card-mode",payload=payload,key=key,complete=True,error=None,before=evidence(old,False),after=evidence(new,True),bodyBefore=copy.deepcopy(body),bodyAfter=copy.deepcopy(body),documentBefore=copy.deepcopy(h),documentAfter=copy.deepcopy(h),
  host=dict(preparedNs=2,focusIssueNs=3,focusReturnNs=4,focusObservedNs=5,keyIssueNs=6,keyReturnNs=7,tabIssueNs=8,tabReturnNs=9,observedNs=10),initial=state(10,mode,active=False),focused=state(20,mode),afterKey=dict(state=state(31,payload,True),rows=copy.deepcopy(events[:8]),writes=[copy.deepcopy(w)],activeChange=None),probe=dict(state=state(34,payload,True,False),rows=events,writes=[w],activeChange=None))
# Mutation changes both duplicated retained snapshots only where relevant, not independent expected fixed roster.
def mutate_rows(z,index,key,value):
 z["probe"]["rows"][index][key]=value
 if index<8:z["afterKey"]["rows"][index][key]=copy.deepcopy(value)
def mutate_owner(z,index,key,value):
 z["probe"]["rows"][index]["owner"][key]=value
 if index<8:z["afterKey"]["rows"][index]["owner"][key]=copy.deepcopy(value)
def mutate_write(z,key,value):
 z["probe"]["writes"][0][key]=value;z["afterKey"]["writes"][0][key]=copy.deepcopy(value)
mutations=[
 ("synthetic-input",lambda z:mutate_rows(z,2,"trusted",False)),
 ("synthetic-change",lambda z:mutate_rows(z,4,"trusted",False)),
 ("lookalike-owner-id",lambda z:mutate_owner(z,4,"ownerId",2)),
 ("other-current-target",lambda z:mutate_rows(z,4,"current",False)),
 ("nonselect-owner",lambda z:mutate_owner(z,4,"htmlSelect",False)),
 ("detached-owner",lambda z:mutate_owner(z,4,"connected",False)),
 ("foreign-owner-document",lambda z:mutate_owner(z,4,"ownerDocument",False)),
 ("wrong-option-roster",lambda z:mutate_owner(z,4,"options",z["probe"]["rows"][4]["owner"]["options"][1:])),
 ("wrong-key",lambda z:mutate_rows(z,0,"key","Home")),
 ("wrong-key-code",lambda z:mutate_rows(z,1,"code","ArrowDown")),
 ("same-value",lambda z:z.update(payload=json.loads(z["before"]["raw"])["state"]["mode"])),
 ("duplicate-input-pair",lambda z:z["probe"]["rows"].extend(copy.deepcopy(z["probe"]["rows"][2:4]))),
 ("wrong-event-serial",lambda z:mutate_rows(z,5,"serial",99)),
 ("false-same-event-object",lambda z:mutate_rows(z,5,"sameEvent",False)),
 ("wrong-event-phase",lambda z:mutate_rows(z,4,"phase",3)),
 ("wrong-source",lambda z:z["probe"]["rows"][4]["frame"].update(sourceUUID="foreign")),
 ("wrong-camera",lambda z:z["probe"]["rows"][4]["frame"].update(cameraUUID="foreign")),
 ("wrong-document",lambda z:mutate_rows(z,4,"documentURL","http://foreign")),
 ("wrong-time-origin",lambda z:mutate_rows(z,4,"timeOrigin",999)),
 ("wrong-doc-receipt",lambda z:z["documentAfter"].update(receipt="foreign")),
 ("late-doc-binding",lambda z:z["documentAfter"].update(receiptCompletedMonotonicNs=11)),
 ("native-event-after-observed",lambda z:mutate_rows(z,4,"time",26)),
 ("write-outside-change",lambda z:mutate_write(z,"issue",24)),
 ("write-return-outside-change",lambda z:mutate_write(z,"returned",29)),
 ("write-wrong-area",lambda z:mutate_write(z,"sameArea",False)),
 ("write-wrong-key",lambda z:mutate_write(z,"key","foreign")),
 ("write-untrusted-owner",lambda z:mutate_write(z,"trusted",False)),
 ("write-wrong-event",lambda z:mutate_write(z,"serial",4)),
 ("write-copy-event",lambda z:mutate_write(z,"sameEvent",False)),
 ("failed-write",lambda z:mutate_write(z,"success",False)),
 ("quota-thrown",lambda z:mutate_write(z,"error","QuotaExceededError")),
 ("extra-write",lambda z:z["probe"]["writes"].append(copy.deepcopy(z["probe"]["writes"][0]))),
 ("extra-attempt",lambda z:z["after"].update(attempts=8)),
 ("input-mutates",lambda z:mutate_rows(z,3,"raw",z["after"]["raw"])),
 ("wrong-canonical",lambda z:z["after"].update(raw=z["before"]["raw"])),
 ("missing-complete",lambda z:z.update(complete=False)),
 ("missing-tab",lambda z:z["probe"]["rows"].pop()),
 ("no-blur",lambda z:z["probe"]["state"]["owner"].update(active=True)),
 ("different-lease",lambda z:z["after"]["nativeLease"]["held"][0].update(clientId="foreign")),
 ("changed-body-id",lambda z:z["bodyAfter"]["groups"].update(base="foreign")),
 ("after-key-not-current",lambda z:z["afterKey"]["state"]["owner"].update(currentOwner=False)),
 ("after-key-raw-contradiction",lambda z:z["afterKey"]["state"].update(raw=z["before"]["raw"])),
 ("wrong-host-order",lambda z:z["host"].update(keyIssueNs=1)),
]
for env in (a,b):
 for payload in ("gap","complete"):
  z=select_fixture(payload,env);assert env["typed_select_bound"](z)
  for label,mut in mutations:
   bad=copy.deepcopy(z);mut(bad);assert not env["typed_select_bound"](bad),(payload,label);negative+=1
  assert not env["typed_select_bound"]({"payload":payload,"complete":False,"error":"old actual unavailable"});negative+=1
assert len(mutations)==43 and negative==1821 # 1645 + (43+1)*2*2
def cancel_fixture():
 url="http://127.0.0.1:13999/equipment-prototypes/11-10/current/index.html";scene={k:k for k in ("sceneUUID","cameraUUID","sourceUUID","historyUUID")};names=("proposed_fixture_anchor","nominal_baseplate","fixed_upper_bridge_shroud","sealed_central_cover","detached_display_glass","circuit_card_display_anchor","detached_card_select_badge");scene.update(reviewVisible=True,canvasVisible=True,original={n:{"uuid":"uid-"+n} for n in names},paper={"uuid":"paper"})
 body=dict(root=scene["sourceUUID"],history=scene["historyUUID"],groups={k:scene["original"][n]["uuid"]for k,n in zip(("fixture","base","bridge","cover","screen","anchor","badge"),names)},paper="paper")
 owner=dict(name="bts.instrument.11-10.current.v1",mode="exclusive",clientId="modeled-client");lease=dict(held=[owner],pending=[]);before=dict(raw="modeled original",writes=3,attempts=4,reads=20,draws=42,authority="Exclusive writer lease",nativeLease=lease,held=[dict(name=owner["name"],mode="exclusive")],scene=scene);after=copy.deepcopy(before);after["reads"]=21
 tree={"frameTree":{"frame":{"id":"frame","loaderId":"loader","url":url}}};doc=dict(documentKey=["page",1,1,url],receiptCompletedMonotonicNs=1,actualPW=dict(sameActualPage=True,attached=True),cdpAnchor=dict(main=True,url=url,frameId="frame",loaderId="loader"),frameTree=tree)
 node=dict(nodeId=2,backendNodeId=3,nodeType=1,nodeName="INPUT",localName="input",attributes=["id","session-file","type","file"]);native=dict(root={"root":dict(nodeId=1,nodeType=9,nodeName="#document",documentURL=url)},query=dict(nodeId=2),node={"node":node},live={"node":dict(node,nodeId=0)},runtime={"result":dict(type="object",subtype="node",className="HTMLInputElement",objectId="modeled-object")},released={},frameTree=tree)
 def state(at,empty=True,rd=21):
  return dict(raw=before["raw"],writes=3,attempts=4,reads=rd,authority=before["authority"],documentURL=url,timeOrigin=1000,at=at,sameInput=True,inputConnected=True,inputDocument=True,inputType="file",value="" if empty else "oldfile",files=[] if empty else [{"name":"old.json","size":1,"type":"application/json"}],dialog=False,frame=dict(observedTime=at+.01,documentURL=url,timeOrigin=1000,topDocument=True,rendererUUIDOwner=True,sceneUUID=scene["sceneUUID"],cameraUUID=scene["cameraUUID"],sourceUUID=scene["sourceUUID"],sequence=42,camera=[[1,2,3],[0,0,0,1],1,[1]*16],rect=[10,20 if not empty else -60,800,600],backing=[800,600],viewport=[1600,1200]))
 clicks=[dict(state(21,False,20),type="click",trusted=True,target=True,currentOwner=True,userActivation=True,node="BUTTON",id="import-btn",phase=2,time=21),dict(state(22),type="click",trusted=False,target=True,currentOwner=True,userActivation=True,node="INPUT",id="session-file",phase=2,time=22)]
 rows=[dict(state(23+i),type="cancel",trusted=i>=2,owner=True,currentOwner=True,node="INPUT",phase=2,time=23+2*(i//2),serial=1+i//2,sameEvent=True,stage="capture" if i%2==0 else "after")for i in range(4)]
 command=lambda bit,issue:dict(method="Page.setInterceptFileChooserDialog",params=dict(enabled=bit,cancel=bit),response={},issueNs=issue,returnedNs=issue+1)
 q=dict(complete=True,stage="complete",error=None,scope="pinned Chrome renderer-native chooser cancel; OS modal suppressed, not physical",dialog=False,version=dict(playwrightBrowser="158.0.8127.88",runner="Google Chrome 158.0.8127.88",cdp=dict(product="Chrome/158.0.8127.88")),before=before,after=after,bodyBefore=copy.deepcopy(body),bodyAfter=copy.deepcopy(body),documentBefore=copy.deepcopy(doc),documentAfter=copy.deepcopy(doc),nodeBefore=copy.deepcopy(native),nodeAfter=copy.deepcopy(native),host=dict(preparedNs=2,clickIssueNs=5,clickReturnNs=6,observedNs=7,afterObservedNs=8),enable=command(True,3),disable=command(False,9),opened=[dict(page="page",method="Page.fileChooserOpened",params=dict(frameId="frame",backendNodeId=3,mode="selectSingle"),observedNs=6)],initial=dict(rows=[],clicks=[],injected=False,state=state(20,False,20)),probe=dict(rows=rows,clicks=clicks,injected=True,state=state(27)),events=[copy.deepcopy(rows[0]),copy.deepcopy(rows[2])])
 cmds=[dict(method="DOM.getDocument",params={"depth":0,"pierce":False}),dict(method="DOM.querySelector",params={"nodeId":1,"selector":"#session-file"}),dict(method="DOM.describeNode",params={"nodeId":2}),dict(method="Runtime.evaluate",params={"expression":"document.getElementById('session-file')","returnByValue":False}),dict(method="DOM.describeNode",params={"objectId":"modeled-object"}),dict(method="Runtime.releaseObject",params={"objectId":"modeled-object"}),dict(method="Page.getFrameTree",params={})]
 q["nodeBefore"]["commands"]=copy.deepcopy(cmds);q["nodeAfter"]["commands"]=copy.deepcopy(cmds)
 cases=[]
 for i,(label,name,n,sha0)in enumerate([("duplicate","fixture-nominal.json",883,"fb88c2cb1c3f4fdbe43b5d2fa59f50f341d278ee0f1c741c9bf2d87dc715dda0"),("cancel","fixture-shifted.json",956,"b8c88c45f61bd3bad051a306c8267100e2f41a79e413f466e5b1fc30f50a313c"),("escape","fixture-swapped.json",948,"f6c600f9d45abb50bd2dbff3d6ce673a3948388a5a1a58da1bdf82d10d362a25")]):
  t=12+5*i;v=dict(document=copy.deepcopy(doc),evidence=copy.deepcopy(after),dom=dict(sourceUUID=scene["sourceUUID"],timeOrigin=1000),observedMonotonicNs=t)
  events=[dict(type=typ,trusted=True,currentDocument=True,target="session-file",targetNode="INPUT",documentURL=url,timeOrigin=1000,writes=3,files=[dict(sha256=sha0,size=n)],nativeTime=28+4*i+j,observedTime=29+4*i+j)for j,typ in enumerate(("input","change"))]
  cases.append(dict(name=label,complete=True,before=v,afterChooser=dict(document=copy.deepcopy(doc),observedMonotonicNs=t+3),chooserPreparedMonotonicNs=t+1,chooserReturnedMonotonicNs=t+2,file=dict(name=name,bytes=n,fileSHA=sha0,synthetic=False,kind="json",uniquePath=f"native-chooser/{i:02d}-{name}",events=events)))
 cases.append(dict(name="synthetic"))
 return q,cases

def cancel_change(o,path,val):
 for k in path[:-1]:o=o[k]
 o[path[-1]]=val
cancel_mutations=[
 (("version","playwrightBrowser"),"wrong"),(("version","cdp","product"),"wrong"),(("enable","params","enabled"),1),(("enable","params","cancel"),False),(("disable","params","cancel"),True),(("disable","response"),None),(("opened",0,"params","frameId"),"foreign"),(("opened",0,"params","backendNodeId"),True),(("opened",0,"params","mode"),"selectMultiple"),(("opened",0,"page"),"foreign"),(("opened",0,"observedNs"),99),(("nodeAfter","live","node","backendNodeId"),4),(("nodeBefore","node","node","nodeType"),2),(("nodeBefore","runtime","result","className"),"HTMLButtonElement"),(("host","observedNs"),1),(("probe","rows",1,"sameEvent"),False),(("probe","rows",1,"serial"),3),(("probe","rows",3,"phase"),3),(("probe","rows",1,"trusted"),True),(("probe","rows",3,"trusted"),False),(("probe","rows",3,"type"),"change"),(("probe","rows",3,"node"),"BUTTON"),(("probe","rows",3,"currentOwner"),False),(("probe","rows",3,"timeOrigin"),23),(("probe","rows",3,"time"),99),(("probe","clicks",0,"trusted"),False),(("probe","clicks",1,"trusted"),True),(("probe","clicks",1,"userActivation"),False),(("probe","rows",3,"value"),"unexpected"),(("probe","rows",3,"dialog"),True),(("probe","rows",3,"raw"),"different"),(("probe","rows",3,"writes"),4),(("probe","rows",3,"attempts"),5),(("probe","rows",3,"frame","cameraUUID"),"different"),(("probe","rows",3,"frame","camera",0),[9,2,3]),(("after","nativeLease","held",0,"clientId"),"foreign"),(("complete",),False)]

cb=namespace(q/"browser-qa.py",{"native_cancel_bound","cancel_followup_bound"})
ci=namespace(q/"evidence-check.py",{"independent_native_cancel_bound","independent_cancel_followup_bound"})
cq,ccs=cancel_fixture()
for env,fnname,followname in ((cb,"native_cancel_bound","cancel_followup_bound"),(ci,"independent_native_cancel_bound","independent_cancel_followup_bound")):
 gate=env[fnname];follow=env[followname];assert gate(cq) and follow(cq,ccs)
 for path,val in cancel_mutations:
  z=copy.deepcopy(cq);cancel_change(z,path,val)
  z["events"]=[copy.deepcopy(z["probe"]["rows"][0]),copy.deepcopy(z["probe"]["rows"][2])]
  assert not gate(z),path;negative+=1
 for path,val in [((1,"chooserPreparedMonotonicNs"),3),((0,"file","synthetic"),True),((1,"file","uniquePath"),"foreign"),((1,"file","fileSHA"),"foreign"),((2,"file","events",1,"trusted"),False),((0,"before","evidence","raw"),"foreign")]:
  z=copy.deepcopy(ccs);cancel_change(z,path,val);assert not follow(cq,z),path;negative+=1
 for field,val in (("trusted",False),("phase",3),("raw","foreign"),("node","BUTTON"),("sameEvent",False),("timeOrigin",1234)):
  z=copy.deepcopy(cq)
  for i in (2,3):z["probe"]["rows"][i][field]=val
  z["events"][1]=copy.deepcopy(z["probe"]["rows"][2]);assert not gate(z),field;negative+=1
 for where,idx,k,val in (("nodeBefore",1,"selector","#foreign"),("nodeAfter",3,"expression","document.body"),("nodeAfter",4,"objectId","foreign"),("nodeBefore",0,"depth",True),("nodeBefore",0,"pierce",1)):
  z=copy.deepcopy(cq);z[where]["commands"][idx]["params"][k]=val;assert not gate(z),(where,idx,k);negative+=1

assert negative==1929 # exact eighth native-cancel regression prefix
# Modeled only: exact passive native root scroll -> current strict theme action.
# This is not a new browser run and never rewrites the old actual RED receipt.
tp=namespace(q/"browser-qa.py",{"typed_current_frame","theme_position_bound"})
ti=namespace(q/"evidence-check.py",{"typed_current_frame","independent_theme_position_bound"})
def theme_position_fixture(scrolled=True,reader=False):
 from copy import deepcopy as cp
 url="http://127.0.0.1:13999/equipment-prototypes/11-10/current/index.html";origin=10000.5
 view=[1600,1000];backing=[1178,883];camera=[[.6,.36,.78],[-.14210549298821357,.2631174739124506,.03921657924183313,.9534344674371054],1,[2.6315789473684212,0,0,0,0,3.508771929824561,0,0,0,0,-.14285918370262432,0,0,0,-1.0000285718367405,1]]
 doc=dict(documentKey=["theme-position",1,2,url],receiptCompletedMonotonicNs=1)
 authority="Another station tab owns the writer lease" if reader else "Exclusive writer lease"
 lease=dict(held=[dict(name="bts.instrument.11-10.current.v1",mode="exclusive",clientId="modeled-exclusive-client")],pending=[])
 def frame(t,seq,y):return dict(documentURL=url,timeOrigin=origin,topDocument=True,rendererUUIDOwner=True,sceneUUID="modeled-scene",cameraUUID="modeled-camera",sourceUUID="modeled-source",sequence=seq,observedTime=t,camera=cp(camera),rect=[203.5,y,1178,883.5],backing=cp(backing),viewport=cp(view))
 def state(t,seq,y):return dict(frame=frame(t,seq,y),sequence=seq,contextId=1,raw="modeled-exact-raw",reads=89,writes=0,attempts=0,passive=dict(sceneUUID="modeled-scene",cameraUUID="modeled-camera",sourceUUID="modeled-source",original={"modeled-body":True}),nativeLease=cp(lease),held=["bts.instrument.11-10.current.v1"],authority=authority,storage=[],callbacks=[],underlying=[],boundary=[])
 def event(kind,t,scroll,**extra):return dict(kind=kind,nativeTime=t-.1,observedTime=t,trusted=True,topDocument=True,documentURL=url,timeOrigin=origin,scroll=cp(scroll),**extra)
 def layout(t,scroll,theme,events,owned):
  top=20-scroll[1];return dict(documentURL=url,timeOrigin=origin,topDocument=True,scroll=cp(scroll),rootScroll=cp(scroll),viewport=cp(view),visual=[0,0,1600,1000,1],theme=theme,button=dict(id="theme",tag="BUTTON",connected=True,enabled=True,rect=[1400,top,100,40],point=[1450,top+20],owned=owned),events=cp(events),observedTime=t)
 prior=[0,2090] if scrolled else [0,0];after=[0,0];root_events=[event("scroll",3,after,root=True)]if scrolled else []
 a=state(1,6,577.984375-prior[1]);b=state(4,6,577.984375);before=state(6,6,577.984375);final=state(13,8,577.984375);final["reads"]=94
 la=layout(2,prior,"dark",[],not scrolled);lb=layout(5,after,"dark",root_events,True);l0=layout(7,after,"dark",root_events,True)
 pt=l0["button"]["point"];physical=[event(kind,t,after,root=False,target="theme",tag="BUTTON",owner=True,point=cp(pt),button=0,buttons=mask,pointerType="mouse",primary=kind!="click",pointerId=1)for kind,t,mask in [("pointerdown",8,1),("pointerup",9,0),("click",10,0)]]
 l1=layout(14,after,"light",root_events+physical,True)
 common=dict(raw=before["raw"],writes=0,attempts=0,authority=authority,contextId=1,documentURL=url,timeOrigin=origin,sceneUUID="modeled-scene",cameraUUID="modeled-camera",sourceUUID="modeled-source")
 ordinary=dict(common,callbackId=None,sequenceBefore=6,sequence=7,localStarted=10.1,localCompleted=10.5,matte={"theme":"light","first":{"clear":[.188,.184,.176,1]}})
 owned=dict(common,callbackId=1,sequenceBefore=7,sequence=8,localStarted=11.1,localCompleted=12.5,matte={"theme":"light","first":{"clear":[.909,.874,.807,1]}})
 final["underlying"]=[ordinary,owned];final["callbacks"]=[dict(id=1,started=11)]
 pos=dict(method="locator.scroll_into_view_if_needed",selector="#theme",before=a,after=b,layoutBefore=la,layoutAfter=lb,documentBefore=cp(doc),documentAfter=cp(doc),issueNs=2,returnedNs=3,observedNs=4)
 return dict(name="healthy-read-only"if reader else"healthy-writer",target="light",preposition=pos,before=before,evidence=final,documentBefore=cp(doc),documentAfter=cp(doc),issueNs=5,observedNs=6,actionBefore=l0,actionAfter=l1,actionPoint=pt,drawRoster=[dict(callbackId=u["callbackId"],before=u["sequenceBefore"],after=u["sequence"])for u in final["underlying"]])
def tp_change(z,path,value):
 for k in path[:-1]:z=z[k]
 z[path[-1]]=value
for gate in (tp["theme_position_bound"],ti["independent_theme_position_bound"]):
 for reader in (False,True):
  assert gate(theme_position_fixture(True,reader)) and gate(theme_position_fixture(False,reader))
 # One mutation each, including coherent renderer/owner mismatches and native
 # event chronology/position. Non-scrolling positive is modeled separately.
 mutations=[
  (("preposition","method"),"script-scroll"),
  (("preposition","selector"),"#foreign"),
  (("preposition","documentAfter","documentKey",1),9),
  (("preposition","before","raw"),"foreign"),
  (("preposition","after","reads"),90),
  (("preposition","after","writes"),1),
  (("preposition","after","attempts"),1),
  (("preposition","after","sequence"),7),
  (("preposition","after","nativeLease","held",0,"clientId"),"foreign"),
  (("preposition","after","storage"),[{}]),
  (("preposition","after","passive","original"),{}),
  (("preposition","after","frame","sourceUUID"),"foreign"),
  (("preposition","after","frame","camera",0,0),9),
  (("preposition","after","frame","rect",1),580),
  (("preposition","layoutAfter","rootScroll"),[0,1]),
  (("preposition","layoutAfter","button","owned"),False),
  (("preposition","layoutAfter","button","rect",1),21),
  (("preposition","layoutAfter","events",0,"trusted"),False),
  (("preposition","layoutAfter","events",0,"root"),False),
  (("preposition","layoutAfter","events",0,"scroll"),[0,1]),
  (("preposition","returnedNs"),1),
  (("actionBefore","scroll"),[0,5]),
  (("actionBefore","button","point"),[1451,40]),
  (("actionBefore","theme"),"light"),
  (("actionBefore","events"),[]),
  (("actionAfter","scroll"),[0,1]),
  (("actionAfter","visual",1),1),
  (("actionAfter","theme"),"dark"),
  (("actionAfter","events",1,"kind"),"click"),
  (("actionAfter","events",1,"trusted"),False),
  (("actionAfter","events",1,"owner"),False),
  (("actionAfter","events",1,"target"),"foreign"),
  (("actionAfter","events",1,"point"),[1451,40]),
  (("actionAfter","events",1,"pointerId"),True),
  (("actionAfter","events",2,"buttons"),1),
  (("actionAfter","events",3,"pointerId"),2),
  (("actionAfter","events",3,"nativeTime"),100),
  (("evidence","frame","rect",1),580),
  (("evidence","underlying",0,"callbackId"),1),
  (("evidence","underlying",0,"localCompleted"),12),
  (("evidence","underlying",1,"sequence"),9),
  (("drawRoster",0,"callbackId"),1),
  (("drawRoster",1,"after"),9),
  (("evidence","underlying",0,"raw"),"foreign"),
  (("evidence","nativeLease","held",0,"clientId"),"foreign")]
 for path,val in mutations:
  bad=theme_position_fixture();tp_change(bad,path,val);assert not gate(bad),path;negative+=1
 # Coherent removal from both passive snapshots cannot substitute for actual
 # observed native root scroll. Coherent callback reclassification also fails.
 bad=theme_position_fixture()
 bad["preposition"]["layoutAfter"]["events"]=[];bad["actionBefore"]["events"]=[];bad["actionAfter"]["events"]=bad["actionAfter"]["events"][1:]
 assert not gate(bad);negative+=1
 bad=theme_position_fixture();bad["evidence"]["underlying"][0]["callbackId"]=1;bad["drawRoster"][0]["callbackId"]=1
 assert not gate(bad);negative+=1
 bad=theme_position_fixture();bad["actionAfter"]["events"].append(copy.deepcopy(bad["actionAfter"]["events"][-1]));assert not gate(bad);negative+=1
 # Preserve real native chronology and causal ordering from click capture to render.
 bad=theme_position_fixture();bad["evidence"]["underlying"][0].update(localStarted=7.1,localCompleted=7.5);assert not gate(bad);negative+=1
 bad=theme_position_fixture();bad["actionAfter"]["events"][2]["nativeTime"]=0;assert not gate(bad);negative+=1
 bad=theme_position_fixture();bad["actionAfter"]["events"][2]["nativeTime"]=7.5;assert not gate(bad);negative+=1
 bad=theme_position_fixture()
 for holder in (bad["preposition"]["layoutAfter"],bad["actionBefore"],bad["actionAfter"]):holder["events"][0]["nativeTime"]=0
 assert not gate(bad);negative+=1
 # Preserve pointer ownership on genuine pointerdown/up and exact pinned native click default.
 for idx,field,value in ((1,"primary",False),(2,"primary",False),(3,"primary",True),(3,"primary",0),(3,"primary",None),(3,"pointerId",99),(3,"pointerType","touch"),(3,"buttons",1),(3,"owner",False),(3,"trusted",False),(3,"nativeTime",0)):
  bad=theme_position_fixture();bad["actionAfter"]["events"][idx][field]=value;assert not gate(bad),(idx,field,value);negative+=1
# Parse exact browser driver JS locally without a DOM or browser.
for name in ("theme_position_install","theme_position_layout"):
 node=next(n for n in ast.parse((q/"browser-qa.py").read_text()).body if isinstance(n,ast.FunctionDef)and n.name==name)
 code=next(n.args[0].value for n in ast.walk(node) if isinstance(n,ast.Call)and isinstance(n.func,ast.Attribute)and n.func.attr=="evaluate"and isinstance(n.args[0],ast.Constant))
 subprocess.run(["node","-e","const fs=require('fs');new Function('return ('+fs.readFileSync(0,'utf8')+')')"],input=code,text=True,check=True)

assert negative==2055 # prior 2033 plus 11 focused event-type adversaries per independent gate

# New authored paper metrics: exact shared SVG/CanvasTexture source witness;
# no native rendered pixels or actual new browser claimed here.
for v in srcproof["rows"]:
 assert v["textureSize"]==[1320,872]
 labels=[x for x in v["elements"] if x["tag"]=="text"]
 expected_texture=[dict(s=x["text"],x=int(x["attributes"]["x"]),y=int(x["attributes"]["y"]),font=("bold " if x["attributes"]["font-weight"]=="bold" else "")+x["attributes"]["font-size"]+'px "BTS Century", Georgia, serif',align="center" if x["attributes"]["text-anchor"]=="middle" else x["attributes"]["text-anchor"],fill=x["attributes"]["fill"]) for x in labels]
 assert v["texture"]==expected_texture
 for env in (a,b):
  mode,theme,els,txt=v["mode"],v["theme"],v["elements"],v["text"];gate=env["exact_paper_elements"];assert gate(mode,theme,els,txt)
  for name,size in (("3.3 kΩ","31"),("6.8 kΩ","31"),("normalized paper reference","28")):
   i=next(i for i,x in enumerate(txt) if x["text"]==name)
   j=next(i for i,x in enumerate(els) if x["tag"]=="text" and x["text"]==name)
   assert txt[i]["fontAttribute"]==size and txt[i]["weightAttribute"]=="bold" and txt[i]["weight"]=="700"
   for wrong in ("400",700):
    bad=copy.deepcopy(txt);bad[i]["weight"]=wrong;assert not gate(mode,theme,els,bad);negative+=1
   bad=copy.deepcopy(txt);wrong_els=copy.deepcopy(els);bad[i]["weightAttribute"]="normal";bad[i]["weight"]="400";wrong_els[j]["attributes"]["font-weight"]="normal"
   assert not gate(mode,theme,wrong_els,bad);negative+=1
  i=next(i for i,x in enumerate(txt) if x["text"]=="normalized paper reference");j=next(i for i,x in enumerate(els) if x["tag"]=="text" and x["text"]=="normalized paper reference")
  bad=copy.deepcopy(txt);wrong_els=copy.deepcopy(els);bad[i]["fontAttribute"]="25";bad[i]["font"]="25px";wrong_els[j]["attributes"]["font-size"]="25"
  assert not gate(mode,theme,wrong_els,bad);negative+=1
# Exact independent canonical source seed binding, not assumed fixture index.
seed_ast=ast.parse((q/"evidence-check.py").read_text());seed_name=next(n for n in seed_ast.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=="consent_names" for t in n.targets))
seed_map=ast.literal_eval(seed_name.value)
assert seed_map=={"fixture-nominal.json":1,"fixture-shifted.json":4,"fixture-swapped.json":6}
seed_expected={"fixture-nominal.json":(883,"fb88c2cb1c3f4fdbe43b5d2fa59f50f341d278ee0f1c741c9bf2d87dc715dda0"),"fixture-shifted.json":(956,"b8c88c45f61bd3bad051a306c8267100e2f41a79e413f466e5b1fc30f50a313c"),"fixture-swapped.json":(948,"f6c600f9d45abb50bd2dbff3d6ce673a3948388a5a1a58da1bdf82d10d362a25")}
def seed_binding(candidate):
 return set(candidate)==set(seed_expected) and all(type(i) is int and 0<=i<len(source_rows) and source_rows[i]["id"]==i and (len(source_rows[i]["raw"].encode()),sha(source_rows[i]["raw"].encode()))==seed_expected[n] for n,i in candidate.items())
assert seed_binding(seed_map)
for name,bad_index in (("fixture-shifted.json",5),("fixture-nominal.json",6),("fixture-swapped.json",4)):
 bad=dict(seed_map);bad[name]=bad_index;assert not seed_binding(bad);negative+=1
assert negative==2138 # 2055 preserved + 80 source weight/size negatives + 3 exact seed negatives
print(json.dumps(dict(scope="Actual local loopback HTTP streams + modeled adversarial native transport, typed source and chart/chooser contracts only; no Chromium actual",routes=rows,icon=icon_http,negative=negative,actualLocalServerStreams=len(hr0),currentSourceActionRoster=6*10,staticSymbolResolution=True,javaScriptSyntaxExpressions=len(jsrows))))
