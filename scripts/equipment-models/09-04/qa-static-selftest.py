"""Local deterministic QA harness contract tests; not actual Chromium evidence."""
import ast,hashlib,json,sys,urllib.request,threading,tempfile,copy,base64,subprocess,math
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from urllib.parse import urlsplit
from urllib.request import Request,build_opener,ProxyHandler,HTTPRedirectHandler
q=Path(sys.argv[1]);public=Path(sys.argv[2])
def namespace(file,names,classes=()):
 root=ast.parse(file.read_text());found=[]
 for n in root.body:
  if isinstance(n,(ast.Assign,ast.AnnAssign)):
   ts=n.targets if isinstance(n,ast.Assign) else [n.target]
   if any(isinstance(t,ast.Name) and t.id in names for t in ts):found.append(n)
  elif isinstance(n,(ast.FunctionDef,ast.ClassDef)) and n.name in names:found.append(n)
 env=dict(__builtins__=__builtins__,entry="/equipment-prototypes/09-04/current/index.html",base="http://127.0.0.1:13999",SimpleHTTPRequestHandler=SimpleHTTPRequestHandler,HTTPRedirectHandler=HTTPRedirectHandler,hashlib=hashlib,Path=Path,base64=base64,urlsplit=urlsplit,math=math,prov=lambda x:None)
 exec(compile(ast.Module(body=found,type_ignores=[]),str(file),"exec"),env);return env
names={"chart_clip","FAVICON","FAVICON_MIME","FAVICON_BYTES","FAVICON_SHA","cdp_auto_icon","match_icon_server","exact_icon_body","cdp_icon_roster","ORBIT","ORBIT_RAW","ORBIT_STRIPPED","CONDITIONAL","UTF8_TEXT_ROUTES","BINARY_MIMES","MIMES","DEPARTURE_ROUTES","SOLVER_PATH","SOLVER_SHA","SOLVER_BYTES","sha","Quiet","typed_native","cdp_header","CDP_HEADERS","cdp_pair","cdp_module","cdp_module_roster","verified_initiator_frame","native_source_headers","POISON_SHA","exact_poison"}
a=namespace(q/"browser-qa.py",names);b=namespace(q/"evidence-check.py",{"exact_chart_clip","ENTRY","SOLVER","SOLVER_SHA","ORBIT","ORBIT_RAW","ORBIT_STRIPPED","CONDITIONAL","MIMES"})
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
finally:server.shutdown()
solver=(public/a["SOLVER_PATH"].lstrip("/")).read_bytes();u="blob:"+actual_base+"/qa-local-static";headers={"content-type":"text/javascript","content-length":str(len(solver))};r=reflect(u,solver,headers,"script");r["url"]=r["responseURL"]=u;r["cacheControl"]=None;assert a["typed_native"](r,solver,solver)
for k,v in (("resourceType","fetch"),("contentType","application/json"),("contentLength","1"),("representation","pinned-native-BOM-stripped"),("fromServiceWorker",True)):
 z=copy.deepcopy(r);z[k]=v;assert not a["typed_native"](z,solver,solver);negative+=1
assert not a["typed_native"](r,solver,solver[:-1]) and not a["typed_native"](r,solver,bytes([solver[0]^1])+solver[1:]);negative+=2
# Prospective actual-shaped CDP records only; independently mutate exact
# tuple and current-document anchor. Not browser output or native CDP claim.
document=actual_base+"/equipment-prototypes/09-04/current/index.html";source_url=actual_base+a["SOLVER_PATH"];frame="cdp-frame";loader="cdp-loader"
source_headers={"Content-Type":"text/javascript; charset=utf-8","Content-Length":str(len(solver)),"Cache-Control":"no-store, max-age=0"}
pw=[dict(path=a["SOLVER_PATH"],url=source_url,resourceType="fetch",method="GET",status=200,responseHeaders={k.lower():v for k,v in source_headers.items()},requestId=99)]
def event(kind,record,seq):return dict(page="static",event=kind,sequence=seq,record=record)
events=[event("Network.requestWillBeSent",dict(requestId="r1",frameId=frame,loaderId=loader,documentURL=document,type="Fetch",request=dict(url=source_url,method="GET",headers={}),initiator={"type":"script","stack":{"callFrames":[{"url":actual_base+"/equipment-prototypes/09-04/current/session.mjs"}]}}),1),event("Network.responseReceived",dict(requestId="r1",loaderId=loader,type="Fetch",response=dict(url=source_url,status=200,headers=source_headers)),2),event("Network.loadingFinished",dict(requestId="r1"),3)]
assert a["cdp_pair"](events,frame,loader,document,pw)[0]["pwRequestId"]==99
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
for z in (events[:-1],events+[events[0]],events+[event("Network.loadingFailed",{"requestId":"r1"},4)]):refuse(lambda:a["cdp_pair"](z,frame,loader,document,pw))
refuse(lambda:a["cdp_pair"](events,frame,loader,document,pw+pw))
# Exact prior actual browser-only icon class, this is a controlled prospective
# native-shaped fixture, not a second observed Chromium or native transfer.
iu=actual_base+a["FAVICON"];ih={"Content-Type":a["FAVICON_MIME"],"Content-Length":str(a["FAVICON_BYTES"]),"Cache-Control":"no-store, max-age=0"}
ir=event("Network.requestWillBeSent",dict(requestId="icon1",frameId=frame,loaderId=loader,documentURL=document,type="Other",initiator={"type":"other"},hasUserGesture=False,wallTime=1000.0,request=dict(url=iu,method="GET",headers={"Referer":document})),4)
ix=event("Network.requestWillBeSentExtraInfo",dict(requestId="icon1",headers={"Referer":document,"Sec-Fetch-Dest":"image","Sec-Fetch-Mode":"no-cors","Sec-Fetch-Site":"same-origin"}),5)
iy=event("Network.responseReceivedExtraInfo",dict(requestId="icon1",headers=ih,statusCode=200),6)
io=event("Network.responseReceived",dict(requestId="icon1",frameId=frame,loaderId=loader,type="Other",response=dict(url=iu,status=200,responseTime=1000005.0,headers=ih)),7)
iok=event("Network.loadingFinished",dict(requestId="icon1",encodedBodyLength=2630),8);icon_events=[ir,ix,iy,io,iok]
def icon_test(z):return a["cdp_auto_icon"](z,frame,loader,document,pw)
valid=icon_test(icon_events);assert valid["cdpRequestId"]=="icon1" and a["cdp_pair"](events+icon_events,frame,loader,document,pw)[0]["pwRequestId"]==99 and icon_test([]) is None
for i,k,v in [(0,"type","Script"),(0,"initiator",{"type":"script"}),(0,"documentURL",document+"?old"),(0,"hasUserGesture",True),(0,"redirectResponse",{}),(2,"statusCode",404),(3,"type","Script"),(3,"frameId","wrong"),(3,"loaderId","wrong"),(4,"encodedBodyLength",2631)]:
 z=copy.deepcopy(icon_events);z[i]["record"][k]=v;refuse(lambda:icon_test(z))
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
server_record=dict(httpOrdinal=44,url=iu,method="GET",status=200,referer=document,fetchDest="image",fetchMode="no-cors",fetchSite="same-origin",qaCounterpart=None,conditional=dict.fromkeys(a["CONDITIONAL"]),receivedUnixNs=1000002000000)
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
expected_frame=dict(url=actual_base+"/equipment-prototypes/09-04/current/session.mjs",functionName="verified")
assert a["verified_initiator_frame"]({"stack":{"callFrames":[expected_frame]}},actual_base)==expected_frame
assert a["verified_initiator_frame"]({"stack":{"callFrames":[],"parent":{"callFrames":[expected_frame]}}},actual_base)==expected_frame
for f in ({**expected_frame,"url":"https://bad.invalid"+expected_frame["url"]},{**expected_frame,"url":expected_frame["url"]+"?wrong"},{**expected_frame,"functionName":"other"},{**expected_frame,"url":actual_base+"/other","note":expected_frame["url"]}):
 assert a["verified_initiator_frame"]({"stack":{"callFrames":[f]}},actual_base) is None;negative+=1
mutated=bytes([solver[0]^1])+solver[1:];assert hashlib.sha256(mutated).hexdigest()==a["POISON_SHA"]
def enc(b):return base64.b64encode(b).decode()
poison=dict(url=source_url,status=200,ok=True,type="basic",redirected=False,headers=[[k.lower(),v] for k,v in source_headers.items()],cache="no-store, max-age=0",contentType="text/javascript; charset=utf-8",contentEncoding=None,contentLength=str(len(solver)),location=None,ordinal=1,poisoned=True,originalLength=len(solver),returnedLength=len(mutated),originalBase64=enc(solver),returnedBase64=enc(mutated),originalSHA=a["SOLVER_SHA"],returnedSHA=a["POISON_SHA"],originalFirst=solver[0],returnedFirst=mutated[0],nativeOriginal=dict(nativeResponse=True,nativeMethod=True,bodyUsedBefore=False,invocations=1,bodyUsedAfter=True),replacement=dict(nativeResponse=True,nativeMethod=True,bodyUsedBefore=False,invocations=1,receiverSame=True,argsLength=0,bodyUsedAfter=True,nativeArrayBuffer=True,returnedSameBuffer=True,bytes=8550,base64=enc(mutated)),appDigestCalls=1,appDigestSameBuffer=True,appDigestAlgorithm="SHA-256",appDigestResult=a["POISON_SHA"])
assert a["exact_poison"](poison)
for k,v in (("originalLength",8551),("returnedLength",8551),("returnedBase64",enc(bytes([solver[0],solver[1]^1])+solver[2:])),("originalBase64",enc(mutated)),("appDigestResult",a["SOLVER_SHA"]),("appDigestCalls",2),("appDigestSameBuffer",False),("ordinal",2)):
 z=copy.deepcopy(poison);z[k]=v;assert not a["exact_poison"](z);negative+=1
for k,v in (("receiverSame",False),("invocations",2),("returnedSameBuffer",False),("base64",enc(solver)),("bytes",8551)):
 z=copy.deepcopy(poison);z["replacement"][k]=v;assert not a["exact_poison"](z);negative+=1
for k in ("replacement","nativeOriginal","appDigestResult","originalBase64"):
 z=copy.deepcopy(poison);del z[k];assert not a["exact_poison"](z);negative+=1
# Exact actual source observer snippet uses native call immediately and returns
# original Promise. This is only a controlled JS regression, not native image.
root=ast.parse((q/"browser-qa.py").read_text());init=next(v.value.value for v in root.body if isinstance(v,ast.Assign) and any(isinstance(x,ast.Name) and x.id=="INIT" for x in v.targets));snippet=init[init.index("const nativeBitmap="):init.index("const nativeFetch=")]
code="""const assert=(v)=>{if(!v)throw Error('observer modified native invocation')};let calls=[],resolveNative;const promise=new Promise(r=>resolveNative=r);globalThis.window=globalThis;globalThis.createImageBitmap=(...a)=>{calls.push('native');return promise};globalThis.Blob=class{constructor(){this.size=4;this.type='image/png'}arrayBuffer(){calls.push('hash-read');return new Promise(()=>{})}};"""+snippet+"""const b=new Blob();let returned=createImageBitmap(b);assert(returned===promise&&calls.join(',')==='native,hash-read');resolveNative({width:1024,height:576});await returned;assert(qaBitmaps[0].width===1024&&qaBitmaps[0].height===576);"""
subprocess.run(["node","--input-type=module","-e",code],check=True)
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
assert len(rows)==28 and len({v["path"] for v in rows})==28
print(json.dumps(dict(scope="actual loopback MIME and controlled QA validator tests only; no actual browser/CDP",routes=rows,automaticIconHTTP=icon_http,negative=negative,cdpAndPoisonProspective=True,bitmapImmediateNativePromise=True),indent=2))
