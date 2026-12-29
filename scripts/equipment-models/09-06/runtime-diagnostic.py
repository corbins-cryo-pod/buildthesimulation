"""Read-only actual Chrome runtime mismatch diagnostic for 09-06.
This is a QA-only artifact producer, not a station implementation or acceptance run.
"""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread,Lock
from urllib.parse import urlsplit
import argparse,base64,collections,hashlib,json,math,platform,struct,traceback
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument("--chrome",required=True)
parser.add_argument("--public",required=True)
parser.add_argument("--out",required=True)
args=parser.parse_args()
pub=Path(args.public).resolve();out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
solver=pub/"equipment-prototypes/09-06/current/solver.mjs";original=pub/"equipment/09-06/solver.mjs";witness=pub/"equipment/09-06/example-waveform.json"
SRC="33691c5c9ff9cf53861cb832a40b127ec62c37483a7dc6f0d31719847a74f41d";WIT="b70b50af4b8a8648e3e79c777fe639999e0c6f17c3a1a9132891c0fb45fa36b7"
sha=lambda b:hashlib.sha256(b).hexdigest()
assert solver.read_bytes()==original.read_bytes() and sha(solver.read_bytes())==SRC and sha(witness.read_bytes())==WIT
write=lambda name,v:(out/name).write_text(json.dumps(v,ensure_ascii=False,indent=2)+"\n")
raw=lambda n:(out/n).read_bytes()
lock=Lock()
def log(row):
    with lock,(out/"diagnostic-responses.jsonl").open("a",encoding="utf-8") as f:f.write(json.dumps(row,ensure_ascii=False)+"\n")
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def log_request(self,code="-",size="-"):log(dict(kind="http",url="http://"+str(self.headers.get("Host"))+self.path,method=self.command,status=int(code) if str(code).isdigit() else str(code)))
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(pub)))
Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}";url=base+"/equipment-prototypes/09-06/current/";key="bts.instrument.09-06.current.v1"
browser_receipt={}
def bits(v):return struct.pack(">d",float(v)).hex()
def value(v):
    if isinstance(v,(int,float)) and not isinstance(v,bool):return {"value":v,"binary64":bits(v)}
    return {"value":v,"binary64":None}
def diffs(a,b,path=()):
    p=list(path)
    if isinstance(a,(int,float)) and not isinstance(a,bool) and isinstance(b,(int,float)) and not isinstance(b,bool):
        if bits(a)!=bits(b):yield {"path":p,"kind":"numeric","expected":value(a),"actual":value(b),"delta":b-a,"absDelta":abs(b-a)}
    elif isinstance(a,dict) and isinstance(b,dict):
        if list(a)!=list(b):yield {"path":p,"kind":"object-key-order-or-members","expected":value(list(a)),"actual":value(list(b))}
        for k in a:
            if k in b:yield from diffs(a[k],b[k],path+(k,))
        for k in b:
            if k not in a:yield {"path":p+[k],"kind":"unexpected-key","expected":value(None),"actual":value(b[k])}
        for k in a:
            if k not in b:yield {"path":p+[k],"kind":"missing-key","expected":value(a[k]),"actual":value(None)}
    elif isinstance(a,list) and isinstance(b,list):
        if len(a)!=len(b):yield {"path":p,"kind":"array-length","expected":value(len(a)),"actual":value(len(b))}
        for i,(x,y) in enumerate(zip(a,b)):yield from diffs(x,y,path+(i,))
    elif type(a)!=type(b) or a!=b:yield {"path":p,"kind":"value-or-type","expected":value(a),"actual":value(b)}
def byte_delta(a,b):
    i=next((i for i,(x,y) in enumerate(zip(a,b)) if x!=y),min(len(a),len(b)))
    return None if a==b else {"offset":i,"expectedByte":a[i] if i<len(a) else None,"actualByte":b[i] if i<len(b) else None,"expectedContextHex":a[max(0,i-24):i+25].hex(),"actualContextHex":b[max(0,i-24):i+25].hex()}
def ui(p):
    return p.evaluate("""k=>({authority:document.querySelector('#authority')?.textContent,event:document.querySelector('#event')?.textContent,inspectionDefined:typeof window.generatorInspection!=='undefined',raw:localStorage.getItem(k),held:document.querySelector('#instrument')?.dataset.unrecoveredGraphics,disabled:document.querySelector('[data-act=power]')?.disabled,exportDisabled:document.querySelector('#export')?.disabled,sourceStatus:document.querySelector('#source-hit')?.textContent})""",key)
try:
    with sync_playwright() as pw:
        flags=["--no-sandbox","--disable-dev-shm-usage","--enable-webgl","--use-angle=swiftshader","--enable-unsafe-swiftshader"]
        browser=pw.chromium.launch(executable_path=args.chrome,headless=False,args=flags)
        browser_receipt.update(version=browser.version,flags=flags,headless=False,host=platform.platform(),python=platform.python_version(),platformMachine=platform.machine())
        cdp=browser.new_browser_cdp_session();browser_receipt["cdpVersion"]=cdp.send("Browser.getVersion");browser_receipt["gpu"]=cdp.send("SystemInfo.getInfo")["gpu"]
        context=browser.new_context(viewport={"width":1440,"height":1080},device_scale_factor=1,color_scheme="dark")
        page=context.new_page();page_errors=[];requests=[];responses=[];console=[]
        page.on("pageerror",lambda e:page_errors.append(str(e)))
        page.on("request",lambda r:requests.append(r.url))
        def respond(r):
            row=dict(kind="browser-response",url=r.url,status=r.status,method=r.request.method,resourceType=r.request.resource_type,page=page.url);responses.append(row);log(row)
        page.on("response",respond)
        page.on("requestfailed",lambda r:log(dict(kind="browser-requestfailed",url=r.url,failure=r.failure,resourceType=r.resource_type,page=page.url)))
        def on_console(msg):
            row=dict(kind="console",type=msg.type,text=msg.text,location=msg.location);console.append(row);log(row)
        page.on("console",on_console)
        # Load unchanged original product entry, passively inspect its own startup.
        # No button click, no writer or instrument operation is invoked.
        page.goto(url,wait_until="domcontentloaded")
        page.wait_for_function("typeof window.generatorInspection!=='undefined'||document.querySelector('#authority')?.textContent.startsWith('Inspection unavailable:')",timeout=30000)
        before=ui(page);page.screenshot(path=out/"original-entry-before.png",full_page=True)
        (out/"original-entry-before.html").write_text(page.content())
        browser_receipt["before"]=before
        assert before["raw"] is None
        if not before["inspectionDefined"]:
            assert before["disabled"] and before["exportDisabled"] and before["held"]=="held" and before["authority"].startswith("Inspection unavailable:")
        # An independent diagnostic on the same native renderer, read only. The
        # application itself is neither bypassed nor modified. Verify both
        # source and witness raw bytes; import exact original source once as a Blob.
        v=page.evaluate(r"""async ([sourceUrl,witnessUrl,sourceSha,witnessSha])=>{
          const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
          const fetchExact=async (url,hash)=>{const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error('Diagnostic fetch '+r.status);const b=await r.arrayBuffer(),actual=await digest(b);if(actual!==hash)throw Error('Diagnostic byte mismatch '+actual);return {bytes:b,url:r.url,status:r.status,sha:actual}};
          const sr=await fetchExact(sourceUrl,sourceSha),wr=await fetchExact(witnessUrl,witnessSha);
          const dec=new TextDecoder('utf-8',{fatal:true}),enc=new TextEncoder(),toBase=b=>{const a=new Uint8Array(b);let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)};
          const blob=URL.createObjectURL(new Blob([sr.bytes],{type:'text/javascript'}));let M;try{M=await import(blob)}finally{URL.revokeObjectURL(blob)}
          const state=M.dispatch(M.initial(),'load-example').state,r=M.capture(state);
          if(!r.ok)throw Error('Original solver rejected archived input '+r.message);
          const ch=r.result.channels[0],c=state.channels[0];if(r.result.channels.length!==1||ch.id!=='CH1'||c.function!=='sine'||ch.samples.length!==8192)throw Error('Original diagnostic identity mismatch');
          const bits=v=>{const a=new ArrayBuffer(8);new DataView(a).setFloat64(0,v,false);return Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,'0')).join('')};
          const trace=ch.samples.map((v,i)=>{const dtS=1/state.clockHz,cycle=i*dtS*c.frequencyHz+c.phaseDeg/360,p=cycle-Math.floor(cycle),angle=2*Math.PI*p,sin=Math.sin(angle),formula=c.offsetOC*M.divider(c.loadOhms)+(c.amplitudeOC/2*M.divider(c.loadOhms))*sin;return [i,bits(cycle),bits(p),bits(angle),bits(sin),bits(formula),bits(v)]});
          const expected=dec.decode(wr.bytes),produced=JSON.stringify(r.result)+'\n',csv=M.toCsv(r.result),pb=enc.encode(produced),equal=expected===produced;
          return {expectedBase64:toBase(wr.bytes),producedBase64:toBase(pb),csvBase64:toBase(enc.encode(csv)),source:{url:sr.url,status:sr.status,sha:sr.sha,bytes:sr.bytes.byteLength,execution:'exact verified bytes via separate diagnostic Blob'},witness:{url:wr.url,status:wr.status,sha:wr.sha,bytes:wr.bytes.byteLength},producedSha:await digest(pb),producedBytes:pb.byteLength,byteEqual:equal,state,trace:{format:['index','cycle','phase','angle','sin','formula','originalSolverSample'],binary64:'big-endian hexadecimal',sourceFormulaMatchesExact:trace.every(x=>x[5]===x[6]),rows:trace},navigator:{userAgent:navigator.userAgent,platform:navigator.platform,hardwareConcurrency:navigator.hardwareConcurrency,language:navigator.language},diagnosticMathPIBits:bits(Math.PI)};
        }""",[base+"/equipment-prototypes/09-06/current/solver.mjs",base+"/equipment/09-06/example-waveform.json",SRC,WIT])
        for name,k in [("chrome-expected.json","expectedBase64"),("chrome-produced.json","producedBase64"),("chrome-produced.csv","csvBase64")]:
            b=base64.b64decode(v.pop(k),validate=True);(out/name).write_bytes(b)
        tr=v.pop("trace");write("chrome-trace.json",tr)
        after=ui(page);page.screenshot(path=out/"original-entry-after.png",full_page=True);(out/"original-entry-after.html").write_text(page.content())
        browser_receipt.update(after=after,source=v["source"],witness=v["witness"],generated={k:v[k] for k in ("producedSha","producedBytes","byteEqual","state")},navigator=v["navigator"],mathPIBits=v["diagnosticMathPIBits"],sourceFormulaMatchesExact=tr["sourceFormulaMatchesExact"],requests=requests,responses=responses,console=console,pageErrors=page_errors)
        assert before==after and after["raw"] is None and not page_errors
        assert raw("chrome-expected.json")==witness.read_bytes() and sha(raw("chrome-produced.json"))==v["producedSha"] and len(raw("chrome-produced.json"))==v["producedBytes"]
        assert all(urlsplit(u).hostname=="127.0.0.1" or u.startswith("blob:") for u in requests)
        context.close();browser.close()
    for lab in ("node22","node24"):
        n=json.loads(raw(lab+"-runtime.json"));assert n["sourceSha"]==SRC and n["archiveSha"]==WIT and n["byteEqual"] and raw(lab+"-expected.json")==raw(lab+"-produced.json")==witness.read_bytes()
    expected=raw("chrome-expected.json");actual=raw("chrome-produced.json");a=json.loads(expected);b=json.loads(actual)
    delta=list(diffs(a,b));write("all-json-differences.json",delta)
    by_kind=collections.Counter(q["kind"] for q in delta);num=[q for q in delta if q["kind"]=="numeric"]
    group=collections.Counter("sample" if q["path"][:3]==["channels",0,"samples"] else "/".join(map(str,q["path"])) for q in delta)
    # Independently compare source formula intermediates at each identical
    # source sample. A causal origin is reported only if these measured binary
    # receipts establish the first differing field; no numerical tolerance.
    fmt=["index","cycle","phase","angle","sin","formula","originalSolverSample"];nt22=json.loads(raw("node22-trace.json"));nt24=json.loads(raw("node24-trace.json"));ct=json.loads(raw("chrome-trace.json"))
    assert nt22==nt24 and nt22["format"]==ct["format"]==fmt and len(nt22["rows"])==len(ct["rows"])==8192
    trace_delta=[];first_stage=collections.Counter()
    for nr,cr in zip(nt22["rows"],ct["rows"]):
        assert nr[0]==cr[0] and nr[6]==bits(a["channels"][0]["samples"][nr[0]]) and cr[6]==bits(b["channels"][0]["samples"][cr[0]])
        changed=[fmt[i] for i in range(1,len(fmt)) if nr[i]!=cr[i]]
        if changed:
            first_stage[changed[0]]+=1
            trace_delta.append({"index":nr[0],"firstDifferingStage":changed[0],"differentStages":changed,"nodeBinary64":dict(zip(fmt[1:],nr[1:])),"chromeBinary64":dict(zip(fmt[1:],cr[1:]))})
    write("all-trace-differences.json",trace_delta)
    first=delta[0] if delta else None;report={"scope":"diagnostic-only; no instrument use, repair, tolerance or product change","priorFailure":"Exact original fixed waveform mismatch","sourceSha":SRC,"archiveSha":WIT,"archiveBytes":len(expected),"producedSha":sha(actual),"producedBytes":len(actual),"rawByteEqual":expected==actual,"firstByteDivergence":byte_delta(expected,actual),"firstJsonDivergence":first,"differenceCount":len(delta),"countsByKind":dict(by_kind),"countsByPathGroup":dict(group),"numericDifferenceCount":len(num),"maxAbsNumericDifference":max([q["absDelta"] for q in num],default=0),"sourceSampleTraceDifferenceCount":len(trace_delta),"firstTraceDivergence":trace_delta[0] if trace_delta else None,"countsByFirstTraceStage":dict(first_stage),"sourceFormulaMatchesExact":{"node22":nt22["sourceFormulaMatchesExact"],"node24":nt24["sourceFormulaMatchesExact"],"chrome":ct["sourceFormulaMatchesExact"]},"startupObserved":browser_receipt["before"],"originalStartupMismatchReproduced":not browser_receipt["before"]["inspectionDefined"] and "Exact original fixed waveform mismatch" in browser_receipt["before"]["authority"],"runtime":browser_receipt["cdpVersion"]}
    assert browser_receipt["generated"]["byteEqual"]==(expected==actual)
    write("diagnostic-diff-summary.json",report);print(json.dumps(report,ensure_ascii=False),flush=True)
except Exception:
    (out/"diagnostic-failure.txt").write_text(traceback.format_exc());raise
finally:
    write("chrome-runtime-and-authority.json",browser_receipt);server.shutdown()
