"""Evidence-only production test of one immutable archive alias.
No source edits, deployment, generic retries, or physical/XR claims.
Independent HTTP refetches and actual browser response bodies are distinct.
"""
import argparse, base64, hashlib, json, pathlib, re, shutil, subprocess, sys, traceback
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock, Thread
from urllib.parse import urljoin, urlsplit, unquote
from urllib.request import build_opener, ProxyHandler
from urllib.error import HTTPError
from html.parser import HTMLParser

TREE="a28e35860a56a3e4bca9267ffd38ff135f4c6019"
PARENT="fddadf6e6e7d060467389b1941db8f5680628027"
PARENT_TREE="955fc75c3b12ded017232b1ff45f3fa1cc4e322e"
BASE="5c71df3872d1d2c7a6e4b26d1f86c7b07ca5f60e"
ORIGINAL="equipment-prototypes/11-07/index.html"
RAW_SHA="f4953a40b23d787daaa0cd4d4aa3a5d3b1530a422a3384e36ec8ea11c7524f3a"
RAW_BLOB="7fa818f00d1c8f8f05e464d118d8cd50be65c331"
GLB_SHA="3436a444c99284dd91c41f161f82d1e9d9c66f92d0db2dfe0056e196ed369ee0"
ALIAS="equipment-prototypes/11-07/source/sha256-"+RAW_SHA+".html.txt"
HEADERS="_headers"
HEADER_TEXT=("/"+ALIAS+"\n  Content-Type: text/plain; charset=utf-8\n"
             "  X-Content-Type-Options: nosniff\n  Content-Disposition: attachment\n")
METER="equipment-prototypes/11-05/current/instrument.glb"
METER_SHA="41916fac0a83ae24f4591b6e09e3def6d8541bb70aa18ed3f20192bcac2e7d33"
PALACE="simulations/crystal-palace/index.html"
LEDGER="technical-publication.json"; COVERAGE="viewer-theme-coverage.json"
L="bts.instrument.11-07.session.v1"; M="bts.instrument.11-05.optical.v1"
PEERS=["equipment-prototypes/11-07/current/index.html","equipment-prototypes/11-05/current/index.html"]
VENDOR=["vendor/three/three.module.js","vendor/three/three.core.js","vendor/three/OrbitControls.js",
        "styles/viewer-theme.css","scripts/viewer-theme.js"]
POSITIVE="scripts/equipment-models/optical-pair/palace-browser-qa.py"
POSITIVE_SHA="6218991eb7756e8fd1f7dba01742f59d38e896f5f47c78f433d406d321dd393b"
def sha(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def put(p,x):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(x,indent=2)+"\n")
def desc(p):
    if not p.is_file():return {"exists":False}
    b=p.read_bytes();return {"exists":True,"bytes":len(b),"sha256":sha(b)}
def git(repo,*args):return subprocess.check_output(["git",*args],cwd=repo,text=True).strip()
def glb(b):
    tags=re.findall(rb'<script\b[^>]*\bid="glb"[^>]*\btype="application/octet-stream"[^>]*>(.*?)</script>',b,re.S)
    assert len(tags)==1,"exact original data element absent/ambiguous"
    x=base64.b64decode(re.sub(rb"\s+",b"",tags[0]),validate=True)
    assert x[:4]==b"glTF"
    return x
def check_manifest(m):
    assert m["productTree"]==TREE and m["parentProduct"]==PARENT and m["parentTree"]==PARENT_TREE and m["originalBase"]==BASE
    assert len(m["deltaPaths"])==5 and len(m["cumulativeProductFiles"])==38 and len(m["immutableInputs"])==11
    delta={x["path"] for x in m["deltaPaths"]}
    assert delta=={"docs/equipment-development/11-07.md","public/_headers","public/equipment-prototypes/11-07/current/rig.mjs","public/"+ALIAS,"tests/equipment-11-07-source-archive.mjs"}
def paths(m):
    critical=sorted(x["path"][7:] for x in m["cumulativeProductFiles"] if x["path"].startswith("public/equipment-prototypes/") and (x["path"].endswith(".mjs") or x["path"]=="public/"+METER))
    pub=sorted(set([ORIGINAL,ALIAS,HEADERS,METER,*PEERS,*VENDOR,*critical,"equipment-prototypes/optical-pair-lab/index.html"]))
    return critical,pub,sorted(set(pub+[PALACE,LEDGER,COVERAGE]))
def verify(repo,out,m):
    assert git(repo,"rev-parse","HEAD^{tree}")==TREE
    assert git(repo,"rev-parse","HEAD^")==PARENT
    assert git(repo,"rev-parse",PARENT+"^{tree}")==PARENT_TREE
    assert git(repo,"rev-parse",PARENT+"^")==BASE
    assert not git(repo,"status","--porcelain","--untracked-files=no")
    assert git(repo,"rev-list","--parents","-n","1","HEAD")==git(repo,"rev-parse","HEAD")+" "+PARENT
    for branch,rows in [(PARENT,m["deltaPaths"]),(BASE,m["cumulativeProductFiles"])]:
        assert set(git(repo,"diff","--name-only",branch,"HEAD").splitlines())=={x["path"] for x in rows}
    att=[]
    for x in m["cumulativeProductFiles"]+m["immutableInputs"]:
        p=x["path"];b=(repo/p).read_bytes()
        a={"path":p,"bytes":len(b),"sha256":sha(b),"gitBlob":blob(b)}
        assert all(a[k]==x[k] for k in a),p
        assert git(repo,"rev-parse","HEAD:"+p)==x["gitBlob"],p
        att.append(a)
    put(out/"actual-product-source-attestation.json",{"head":git(repo,"rev-parse","HEAD"),"tree":TREE,"verified":att})
def completed(out):
    p=out/"standard-build-complete.json"
    return p.is_file() and json.loads(p.read_text())=={"productTree":TREE,"standardBuildExit":0}
def collect(repo,out,m):
    _,pub,dist=paths(m);final=completed(out);rows=[]
    for label,base,ps in [("raw-public",repo/"public",pub),("published-dist" if final else "partial-dist-not-final",repo/"dist",dist)]:
        for rel in ps:
            f=base/rel;a=desc(f);rows.append({"kind":label,"path":rel,**a})
            if f.is_file():
                t=out/"byte-artifacts"/label/rel;t.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(f,t);assert desc(t)==a
    put(out/"byte-artifact-manifest.json",{"standardBuildCompleted":final,"artifacts":rows})
def rawpins(repo):
    public=repo/"public";raw=(public/ORIGINAL).read_bytes();a=(public/ALIAS).read_bytes();b=glb(raw)
    assert a==raw and len(a)==3796188 and sha(a)==RAW_SHA and blob(a)==RAW_BLOB
    assert len(b)==2122488 and sha(b)==GLB_SHA
    assert sha((public/METER).read_bytes())==METER_SHA
    assert (public/HEADERS).read_bytes()==HEADER_TEXT.encode()
    return raw,b
def audit(repo,out,m):
    public=repo/"public";dist=repo/"dist";raw,raw_glb=rawpins(repo)
    a=(dist/ALIAS).read_bytes();viewer=(dist/ORIGINAL).read_bytes();ab=glb(a);vb=glb(viewer)
    ledger=json.loads((dist/LEDGER).read_text());coverage=json.loads((dist/COVERAGE).read_text());critical,pub,_=paths(m)
    rows=[{"path":p,"raw":desc(public/p),"published":desc(dist/p),"byteExact":desc(public/p)==desc(dist/p)} for p in pub]
    result={"rawViewer":desc(public/ORIGINAL),"publishedViewer":desc(dist/ORIGINAL),"rawAlias":desc(public/ALIAS),
       "publishedAlias":desc(dist/ALIAS),"archiveExact":a==raw,"archiveGLBExact":ab==raw_glb,
       "publishedViewerGLBExact":vb==raw_glb,"embeddedGLB":{"bytes":len(ab),"sha256":sha(ab)},
       "viewerDistinct":viewer!=raw,"ledgerDigest":ledger.get("/"+ORIGINAL),"ledgerMatchesPublishedViewer":ledger.get("/"+ORIGINAL)==sha(viewer),
       "archiveNotViewerLedgerEntry":"/"+ALIAS not in ledger,"coverage":desc(dist/COVERAGE),
       "historicalCoverageRows":[r for r in coverage.get("changed",[]) if r.get("file")==ORIGINAL],
       "archiveCoverageRows":[r for r in coverage.get("changed",[]) if r.get("file")==ALIAS],
       "headersArtifactExact":(dist/HEADERS).read_bytes()==HEADER_TEXT.encode(),
       "headersScope":"exact built configuration, locally emulated only; Cloudflare not deployed/tested",
       "meterExact":sha((dist/METER).read_bytes())==METER_SHA,
       "criticalModulesExact":all((public/p).read_bytes()==(dist/p).read_bytes() for p in critical),
       "ledger":desc(dist/LEDGER),"palace":desc(dist/PALACE),"rawVsPublished":rows}
    put(out/"built-byte-audit.json",result)
    conditions=["archiveExact","archiveGLBExact","publishedViewerGLBExact","viewerDistinct","ledgerMatchesPublishedViewer",
                "archiveNotViewerLedgerEntry","historicalCoverageRows","headersArtifactExact","meterExact","criticalModulesExact"]
    assert all(result[k] for k in conditions) and not result["archiveCoverageRows"],"actual production artifact integrity or separation failure"
    return result
class Refs(HTMLParser):
    def __init__(self):super().__init__();self.paths=set()
    def handle_starttag(self,tag,attributes):
        a=dict(attributes)
        if tag=="script" and a.get("src"):self.paths.add(a["src"])
        if tag=="link" and a.get("rel") in ("stylesheet","modulepreload") and a.get("href"):self.paths.add(a["href"])
class Server:
    def __init__(self,root,out):
        assert (root/HEADERS).read_bytes()==HEADER_TEXT.encode()
        self.root=root.resolve();self.log=out/"static-http.log"; lock=Lock();log=self.log
        class Handler(SimpleHTTPRequestHandler):
            def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
            def guess_type(self,path):
                if urlsplit(self.path).path=="/"+ALIAS:return "text/plain; charset=utf-8"
                return super().guess_type(path)
            def end_headers(self):
                if urlsplit(self.path).path=="/"+ALIAS:
                    self.send_header("X-Content-Type-Options","nosniff");self.send_header("Content-Disposition","attachment")
                super().end_headers()
            def log_message(self,fmt,*a):
                with lock,log.open("a") as f:f.write(fmt%a+"\n")
        self.server=ThreadingHTTPServer(("127.0.0.1",0),Handler);self.server.daemon_threads=True
        self.base=f"http://127.0.0.1:{self.server.server_port}";self.opener=build_opener(ProxyHandler({}))
        self.thread=Thread(target=self.server.serve_forever,daemon=True);self.thread.start()
    def close(self):self.server.shutdown();self.server.server_close()
    def fetch(self,path):
        url=urljoin(self.base+"/",path);u=urlsplit(url);assert u.scheme=="http" and u.netloc==urlsplit(self.base).netloc
        local=(self.root/unquote(u.path).lstrip("/")).resolve();assert local==self.root or self.root in local.parents
        if local.is_dir():local=local/"index.html"
        try:
            with self.opener.open(url,timeout=15) as r:
                assert urlsplit(r.geturl()).netloc==u.netloc
                b=r.read();return {"url":url,"status":r.status,"bytes":len(b),"sha256":sha(b),"contentType":r.headers.get("Content-Type"),
                    "nosniff":r.headers.get("X-Content-Type-Options"),"disposition":r.headers.get("Content-Disposition"),
                    "matchesDistBytes":local.is_file() and b==local.read_bytes()}
        except HTTPError as e:return {"url":url,"status":e.code,"matchesDistBytes":False}
def refetch(server,out,urls,name):
    # This is a separate HTTP request by the test harness, never browser response body evidence.
    rows=[]
    for u in dict.fromkeys(urls):
        r=server.fetch(u);rows.append(r);put(out/(name+"-independent-http-refetch.json"),rows)
        print("HTTP REFETCH",r["status"],r.get("sha256"),r["url"],flush=True)
    assert all(r["status"]==200 and r["matchesDistBytes"] for r in rows),name+" HTTP refetch gap"
    return rows
def served(repo,out,server,m):
    _,_,ps=paths(m);refs=Refs();refs.feed((repo/"dist"/PALACE).read_text())
    same=[urljoin(server.base+"/simulations/crystal-palace/",u) for u in refs.paths]
    same=[u for u in same if urlsplit(u).netloc==urlsplit(server.base).netloc]
    rows=refetch(server,out,["/"+p for p in ps if p!=HEADERS]+sorted(same)+["/simulations/crystal-palace/"],"baseline")
    d={urlsplit(r["url"]).path:r for r in rows};a=d["/"+ALIAS]
    assert a["sha256"]==RAW_SHA and a["bytes"]==3796188 and a["contentType"]=="text/plain; charset=utf-8" and a["nosniff"]=="nosniff" and a["disposition"]=="attachment"
    assert d["/"+ORIGINAL]["contentType"].startswith("text/html") and not d["/"+ORIGINAL]["disposition"]
    assert d["/simulations/crystal-palace/"]["sha256"]==d["/"+PALACE]["sha256"]
    return rows
def observed_refetch(server,out,requests,name):
    urls=sorted({r["url"] for r in requests if r["status"]==200 and urlsplit(r["url"]).netloc==urlsplit(server.base).netloc and re.search(r"\.(?:m?js|css|html|html\.txt)$",urlsplit(r["url"]).path)})
    return refetch(server,out,urls,name+"-observed-paths")
ANNOUNCE="""(()=>{const rows=[];Object.defineProperty(window,'__opticalQADomAnnouncements',{value:rows});
let prev='';const push=t=>{if(t&&t!==prev){prev=t;rows.push(t)}};
const record=rs=>{if(Array.isArray(rs))for(const r of rs){const t=r.target.nodeType===1?r.target:r.target.parentElement;
if(t?.classList?.contains('palace-status'))for(const n of [...r.removedNodes,...r.addedNodes])push(n.textContent||'')}
push(document.querySelector('.palace-status')?.textContent||'')};
new MutationObserver(record).observe(document,{subtree:true,childList:true,characterData:true});
document.addEventListener('DOMContentLoaded',()=>record([]))})()"""
def negative(server,out,chrome):
    from playwright.sync_api import sync_playwright
    exact=(server.root/ALIAS).read_bytes();assert sha(exact)==RAW_SHA and exact.count(b"</head>")==1
    tampered=exact.replace(b"</head>",b"<!-- deliberate QA change: original embedded GLB unchanged --></head>",1)
    assert tampered!=exact and glb(tampered)==glb(exact) and sha(glb(tampered))==GLB_SHA
    (out/"intentional-same-glb-tampered-alias.html.txt").write_bytes(tampered)
    result={"scope":"actual built Palace deliberate same-GLB altered wrapper; only this response intercepted",
            "checks":[],"requests":[],"errors":[],"warnings":[],"failure":None,"waitingStage":"negative source page",
            "tamperedSHA256":sha(tampered),"originalGLBSHA256":sha(glb(tampered)),"viewport":[1200,900],"requestedDPR":.5}
    def save():put(out/"negative-browser-result.json",result)
    def ck(name,v):
        result["checks"].append({"name":name,"pass":bool(v)});save();print("NEGATIVE",bool(v),name,flush=True);assert v,name
    received=[];intercepted=[]
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=chrome,args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        ctx=b.new_context(viewport={"width":1200,"height":900},device_scale_factor=.5,reduced_motion="reduce")
        ctx.add_init_script(ANNOUNCE);page=ctx.new_page()
        def inject(route):
            assert urlsplit(route.request.url).path=="/"+ALIAS
            intercepted.append(route.request.url)
            route.fulfill(status=200,body=tampered,headers={"Content-Type":"text/plain; charset=utf-8","X-Content-Type-Options":"nosniff","Content-Disposition":"attachment"})
        def observe(r):
            result["requests"].append({"status":r.status,"url":r.url})
            if urlsplit(r.url).path=="/"+ALIAS:received.append(r)
        page.route(server.base+"/"+ALIAS,inject);page.on("response",observe)
        page.on("pageerror",lambda e:result["errors"].append(str(e)))
        page.on("console",lambda e:result["warnings"].append({"type":e.type,"text":e.text}) if e.type in ("warning","error") else None)
        try:
            page.goto(server.base+"/simulations/crystal-palace/?location=instrument-11-07&optical-evidence=1&hour=12",wait_until="domcontentloaded",timeout=180000)
            page.locator(".palace-stage").scroll_into_view_if_needed(timeout=60000)
            result["waitingStage"]="actual integrity refusal";save()
            page.wait_for_function("()=>window.__opticalQADomAnnouncements?.some(x=>x.includes('11-07 native source unavailable: Original prototype integrity mismatch'))",polling=100,timeout=180000)
            result["announcements"]=page.evaluate("window.__opticalQADomAnnouncements")
            ck("actual native source integrity refusal announced",any("11-07 native source unavailable: Original prototype integrity mismatch" in x for x in result["announcements"]))
            ck("one exact alias request fulfilled HTTP200",len(intercepted)==len(received)==1 and received[0].status==200)
            r=received[0];body=r.body();(out/"negative-actual-browser-alias-body.html.txt").write_bytes(body)
            result["actualBrowserAliasResponse"]={"url":r.url,"status":r.status,"bytes":len(body),"sha256":sha(body),"headers":r.headers,
                "matchesInjectedBytes":body==tampered,"matchesDistBytes":body==exact,"sameEmbeddedGLB":glb(body)==glb(exact)}
            ck("actual response bytes equal intentional altered wrapper, same embedded GLB, not raw dist",body==tampered and body!=exact and glb(body)==glb(exact))
            ck("no fallback request to original themed viewer",not any(urlsplit(x["url"]).path=="/"+ORIGINAL for x in result["requests"]))
            a=page.evaluate("""async ([l,m])=>{const c=document.querySelector('.palace-stage canvas');
            return {source:localStorage.getItem(l),meter:localStorage.getItem(m),locksSupported:!!navigator.locks?.query,
            locks:navigator.locks?.query?await navigator.locks.query():null,
            ready:!!document.querySelector('.palace-optical-panel[data-station="11-07"][data-ready="true"]'),
            writer:!!document.querySelector('.palace-optical-panel[data-station="11-07"][data-writer="true"]'),
            fallback:!!document.querySelector('iframe[data-instrument="11-07"]'),DPR:devicePixelRatio,
            canvas:c?{width:c.width,height:c.height,clientWidth:c.clientWidth,clientHeight:c.clientHeight}:null}}""",[L,M])
            result["actualAuthority"]=a
            ck("both original journals remain unwritten",a["source"] is None and a["meter"] is None)
            ck("no original station held or pending lock",a["locksSupported"] and not any(x["name"] in (L,M) for x in a["locks"]["held"]+a["locks"]["pending"]))
            ck("no ready/writer/native fallback iframe",not(a["ready"] or a["writer"] or a["fallback"]))
            result["waitingStage"]="negative complete before separate positive context"
        except Exception as e:result["failure"]=str(e);traceback.print_exc()
        finally:save();b.close()
    observed_refetch(server,out,result["requests"],"negative")
    assert result["failure"] is None and len(result["checks"])==7 and all(x["pass"] for x in result["checks"]),"negative gate incomplete"
    return result
def instrument_positive(repo,out):
    # Exact reviewed behavior harness; add only read-only actual response capture and pre-peer BNC witness.
    src=(repo/POSITIVE).read_bytes();assert sha(src)==POSITIVE_SHA
    s=src.decode()
    def rep(old,new):
        nonlocal s
        assert s.count(old)==1,old
        s=s.replace(old,new,1)
    rep("from pathlib import Path","from pathlib import Path\nfrom urllib.parse import urlsplit")
    needle="L='bts.instrument.11-07.session.v1';M='bts.instrument.11-05.optical.v1';BNC='crystal-palace:virtual-bnc:v1'"
    rep(needle,needle+"\nLED_HTML_SHA='"+RAW_SHA+"'\nARCHIVE='/"+ALIAS+"'\nobserved_alias={}")
    rep(" page.on('response',lambda r:result['requests'].append({'status':r.status,'url':r.url}))",''' def observed(r):
  result['requests'].append({'status':r.status,'url':r.url})
  if urlsplit(r.url).path==ARCHIVE:observed_alias.setdefault(id(page),[]).append(r)
 page.on('response',observed)
def capture_original_alias_body(page):
 rows=observed_alias.get(id(page),[])
 check('actual positive built source archive response requested once',len(rows)==1)
 r=rows[0];body=r.body();digest=hashlib.sha256(body).hexdigest()
 record={'url':r.url,'status':r.status,'bytes':len(body),'sha256':digest,'headers':r.headers,
         'matchesExpectedArchive':r.status==200 and len(body)==3796188 and digest==LED_HTML_SHA}
 result['actualBrowserAliasResponse']=record
 (args.out/'positive-actual-browser-alias-body.html.txt').write_bytes(body);checkpoint()
 check('actual positive browser alias body equals immutable raw pin and scoped loopback headers',
       record['matchesExpectedArchive'] and r.headers.get('content-type')=='text/plain; charset=utf-8'
       and r.headers.get('x-content-type-options')=='nosniff' and r.headers.get('content-disposition')=='attachment')
 check('actual positive native source did not fall back to historical themed viewer',
       not any(urlsplit(x['url']).path=='/equipment-prototypes/11-07/index.html' for x in result['requests']))''')
    needle="  route(page,'11-07');src=pan(page,'11-07');s=meta(src);result['sourcePlacement']=s"
    rep(needle,needle+"\n  capture_original_alias_body(page)")
    needle="  check('duplicate receipt refusal has no journal write',raw(page,L)==source_raw and raw(page,M)==meter_raw)"
    rep(needle,needle+"\n  check('legacy BNC patch graph byte exact through completed core before peers',raw(page,BNC)==patch_before)")
    path=out/"generated-positive-harness.py";path.write_text(s)
    put(out/"positive-harness-identity.json",{"originalSHA256":sha(src),"generatedSHA256":sha(path.read_bytes()),
                    "scope":"read-only response capture and earlier BNC witness only; original behavior/timeout sequence retained"})
    return path
def replay(repo,out,logs):
    if not all((logs/f).is_file() for f in ("source-recorded.json","meter-confirmed.json","selection.json")):return False
    code="""import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {strict as a} from 'node:assert';
import * as L from './public/equipment-prototypes/11-07/current/state.mjs';
import * as M from './public/equipment-prototypes/11-05/current/state.mjs';
const d=process.argv[1],read=f=>readFileSync(d+'/'+f,'utf8'),sha=s=>createHash('sha256').update(s).digest('hex');
const lr=read('source-recorded.json'),mr=read('meter-confirmed.json'),l=L.parse(lr),m=M.restore(mr),chosen=JSON.parse(read('selection.json'));
a.equal(L.serialize(l.events),lr);a.equal(M.serialized(m),mr);a.equal(L.canonical(l.snapshot.last),M.canonical(m.state.input));
a.equal(chosen.sha256,sha(M.canonical(m.state.input)));a.equal(chosen.sampleId,l.snapshot.last.sampleId);a.equal(chosen.revision,l.snapshot.last.revision);
a.equal(chosen.sampleId,'SPECTRUM-TRI-01');a.equal(chosen.revision,10);a.equal(l.snapshot.revision,10);
a.equal(chosen.sha256,'12f44a48f312bffcdaa120652b8e95a5b33a4d12137940b3e1d4e1199bd14714');
a.equal(chosen.synthetic,true);a.equal(chosen.measured,false);a.equal(chosen.calibrated,false);a.equal(m.events.length,4);a.equal(m.events.at(-1).action.type,'input');
console.log(JSON.stringify({sourceRawSHA256:sha(lr),meterRawSHA256:sha(mr),sourceRevision:l.snapshot.revision,sourceEvents:l.events.length,meterEvents:m.events.length,receiptMatchesBoth:true,selection:chosen,idealReading:M.reading(m.state),rawByteExact:true},null,2));"""
    p=subprocess.run(["node","--input-type=module","-e",code,str(logs.resolve())],cwd=repo,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    (out/"positive-independent-replay.log").write_bytes(p.stdout);return p.returncode==0
def positive(repo,out,server,chrome):
    logs=out/"positive-browser";logs.mkdir(exist_ok=True);h=instrument_positive(repo,out)
    with (out/"positive-browser-console.log").open("w") as f:
        p=subprocess.Popen([sys.executable,str(h),"--base",server.base,"--chrome",chrome,"--out",str(logs),"--dpr",".5"],cwd=repo,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,bufsize=1)
        for line in p.stdout:f.write(line);f.flush();print(line,end="",flush=True)
        rc=p.wait()
    rp=logs/"result.json"
    if not rp.is_file():rp=logs/"result-progress.json"
    r=json.loads(rp.read_text()) if rp.is_file() else {}
    actual=r.get("actualBrowserAliasResponse") or {};body=logs/"positive-actual-browser-alias-body.html.txt"
    browser_exact=body.is_file() and body.read_bytes()==(server.root/ALIAS).read_bytes() and actual.get("matchesExpectedArchive") is True
    replayed=replay(repo,out,logs)
    result={"exitCode":rc,"resultPresent":rp.is_file(),"waitingStage":r.get("waitingStage"),"failure":r.get("failure"),"checks":r.get("checks",[]),
            "actualBrowserAliasResponse":actual,"actualBodyByteExactWithDist":browser_exact,"independentRawReplay":replayed}
    put(out/"positive-summary.json",result)
    observed_refetch(server,out,r.get("requests",[]),"positive")
    return result
def main():
    p=argparse.ArgumentParser();p.add_argument("--repo",type=pathlib.Path,required=True);p.add_argument("--out",type=pathlib.Path,required=True);p.add_argument("--manifest",type=pathlib.Path,required=True)
    p.add_argument("--chrome");p.add_argument("--prebuild",action="store_true");p.add_argument("--collect-only",action="store_true");a=p.parse_args()
    repo=a.repo.resolve();out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);m=json.loads(a.manifest.read_text());check_manifest(m)
    if a.collect_only:collect(repo,out,m);return 0
    result={"tree":TREE,"productionCompatible":False,"scope":"actual final static loopback; scoped _headers emulation, not Cloudflare deployment",
        "fullClearance":False,"sourceOutsideRegisteredFootprint":"known LED cable-only overhang","softwareXRTested":False,"physicalHeadsetTested":False,
        "visualClaim":"none","waitingStage":"source attestation"}
    srv=None
    try:
        if a.prebuild:
            verify(repo,out/"prebuild",m);raw,b=rawpins(repo)
            put(out/"prebuild"/"pins.json",{"rawSHA256":sha(raw),"rawBlob":blob(raw),"rawBytes":len(raw),"glbSHA256":sha(b),"glbBytes":len(b),"headers":HEADER_TEXT})
            collect(repo,out/"prebuild",m);return 0
        assert completed(out),"standard build success marker absent"
        verify(repo,out,m);result["waitingStage"]="actual final dist byte audit";audit(repo,out,m)
        result["waitingStage"]="actual final static HTTP response bytes";srv=Server(repo/"dist",out);served(repo,out,srv,m)
        result["waitingStage"]="actual separate tampered same-GLB negative browser gate";put(out/"production-gate-result.json",result)
        neg=negative(srv,out,a.chrome);result["negativeGate"]={"checks":neg["checks"],"actualBrowserAliasResponse":neg["actualBrowserAliasResponse"]}
        result["waitingStage"]="actual separate normal built positive source-to-meter before peer/GL/narrow";put(out/"production-gate-result.json",result)
        pos=positive(repo,out,srv,a.chrome);result["positive"]=pos
        result["productionCompatible"]=pos["exitCode"]==0 and pos["actualBodyByteExactWithDist"] and pos["independentRawReplay"]
        return 0 if result["productionCompatible"] else 23
    except Exception as e:result["failure"]=str(e);traceback.print_exc();return 24
    finally:
        if srv:srv.close()
        if not a.prebuild:put(out/"production-gate-result.json",result);collect(repo,out,m)
if __name__=="__main__":raise SystemExit(main())
