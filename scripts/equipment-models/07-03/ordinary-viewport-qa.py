#!/usr/bin/env python3
"""Supplementary ordinary viewport evidence; never alters the approved product or old QA."""
import hashlib,importlib.util,json,math,pathlib
from PIL import Image
here=pathlib.Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("approved_ts2_browser",here/"browser-qa.py")
old=importlib.util.module_from_spec(spec);spec.loader.exec_module(old)

SIZES=((390,844),(360,800),(320,720))
MODES=("light","dark")
STEP=360
MARGIN=96
MAX_SEGMENTS=16
SETTLE_POLL_MS=125
SETTLE_STABLE_MS=500
SETTLE_MIN_SAMPLES=5
SETTLE_MAX_MS=3000
SETTLE_MAX_SAMPLES=25
# All rects are native CSS geometry. No inset, CSS override, manual resize,
# full-page or locator screenshot, or inferred screenshot cause.
GEOMETRY=r"""passive=>{
 const sec=document.querySelector('#mm-custody'),root=document.documentElement,body=document.body;
 const rect=r=>[r.left,r.top,r.right,r.bottom],box=e=>rect(e.getBoundingClientRect());
 const css=e=>{let s=getComputedStyle(e);return {display:s.display,visibility:s.visibility,overflowX:s.overflowX,overflowY:s.overflowY,whiteSpace:s.whiteSpace,textOverflow:s.textOverflow,font:s.font,lineHeight:s.lineHeight,clipPath:s.clipPath,contain:s.contain,position:s.position,color:s.color,backgroundColor:s.backgroundColor}};
 const path=e=>{let a=[];for(;e&&e!==sec;e=e.parentElement){let p=e.parentElement;if(!p)return null;a.unshift([...p.children].indexOf(e))}return a.join('.')};
 const name=e=>({id:e.id||null,tag:e.tagName,path:path(e),classes:[...e.classList]});
 const section=box(sec),view=[0,0,root.clientWidth,root.clientHeight];
 const clipped=(e,outerFile=false)=>{
   let h=[0,root.clientWidth],v=[0,root.clientHeight],ancestors=[];
   for(let z=e;z&&z!==root;z=z.parentElement){
    let s=getComputedStyle(z),b=box(z),nativeClient=[b[0]+z.clientLeft,b[1]+z.clientTop,b[0]+z.clientLeft+z.clientWidth,b[1]+z.clientTop+z.clientHeight],px=x=>Number.parseFloat(x)||0;
    // Hidden/clip padding-box boundaries are fractional native CSS rects, not rounded clientWidth. Actual scroll containers retain native client edges.
    let pad=[b[0]+px(s.borderLeftWidth),b[1]+px(s.borderTopWidth),b[2]-px(s.borderRightWidth),b[3]-px(s.borderBottomWidth)],c=[['auto','scroll'].includes(s.overflowY)?nativeClient[0]:pad[0],['auto','scroll'].includes(s.overflowX)?nativeClient[1]:pad[1],['auto','scroll'].includes(s.overflowY)?nativeClient[2]:pad[2],['auto','scroll'].includes(s.overflowX)?nativeClient[3]:pad[3]];
    const hx=['hidden','clip','auto','scroll'].includes(s.overflowX)||s.contain.split(' ').some(x=>['paint','strict','content'].includes(x));
    const vy=['hidden','clip','auto','scroll'].includes(s.overflowY)||s.contain.split(' ').some(x=>['paint','strict','content'].includes(x));
    const excludedOwnOuter=outerFile&&z===e&&e.id==='mm-file'&&e.tagName==='INPUT'&&e.type==='file'&&s.overflowX==='clip'&&s.overflowY==='clip';
    if(hx&&!excludedOwnOuter){h=[Math.max(h[0],c[0]),Math.min(h[1],c[2])]}
    if(vy&&!excludedOwnOuter){v=[Math.max(v[0],c[1]),Math.min(v[1],c[3])]}
    if(hx||vy||s.clipPath!=='none')ancestors.push({element:name(z),box:b,clientBox:nativeClient,paddingBox:pad,clipBox:c,hx,vy,excludedOwnOuter,css:css(z)});
   }return{h,v,ancestors};
 };
 const hit=(e,b,lim)=>{
    if(passive)return [];
    if(b[0]<lim.h[0]||b[2]>lim.h[1]||b[1]<lim.v[0]||b[3]>lim.v[1]||b[2]<=b[0]||b[3]<=b[1])return [];
    return [.2,.5,.8].map(f=>{let x=b[0]+(b[2]-b[0])*f,y=(b[1]+b[3])/2,t=document.elementFromPoint(x,y);return{xy:[x,y],same:!!t&&(e===t||e.contains(t)),hit:t?{tag:t.tagName,id:t.id||null,classes:[...t.classList],path:path(t)}:null}});
 };
 const visible=e=>{let s=getComputedStyle(e);return s.display!=='none'&&s.visibility==='visible'&&!e.closest('[hidden]')&&e.getClientRects().length>0};
 const controls=[...sec.querySelectorAll('button,input,canvas')].filter(visible).map(e=>{let b=box(e),file=e.id==='mm-file'&&e.tagName==='INPUT'&&e.type==='file',lim=clipped(e,file),s=getComputedStyle(e),nativeFile=file?{type:e.type,value:e.value,files:e.files.length,borderWidths:[s.borderLeftWidth,s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth].map(Number.parseFloat),borderStyles:[s.borderLeftStyle,s.borderTopStyle,s.borderRightStyle,s.borderBottomStyle],borderColors:[s.borderLeftColor,s.borderTopColor,s.borderRightColor,s.borderBottomColor]}:null;return{key:path(e),element:name(e),rect:b,limits:lim,hit:hit(e,b,lim),css:css(e),disabled:('disabled'in e)?e.disabled:null,text:e.tagName==='INPUT'?null:e.textContent,aria:e.getAttribute('aria-label'),clientWidth:e.clientWidth,scrollWidth:e.scrollWidth,nativeFile}});
 const w=document.createTreeWalker(sec,NodeFilter.SHOW_TEXT),tokens=[];let n;
 while(n=w.nextNode()){
  let e=n.parentElement;if(!e||!visible(e)||e.closest('script,style,dialog:not([open]),canvas,input'))continue;
  const ni=[...e.childNodes].indexOf(n),lim=clipped(e);for(let m of n.data.matchAll(/\S+/gu)){
   let r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);
   [...r.getClientRects()].forEach((raw,i)=>{let b=rect(raw);if(b[2]<=b[0]||b[3]<=b[1])return;
    tokens.push({key:path(e)+'/'+ni+'/'+m.index+'/'+i,element:name(e),word:m[0],rect:b,limits:lim,hit:hit(e,b,lim),css:css(e),elementRect:box(e)});
   });
  }
 }
 const blocks=[...sec.querySelectorAll('h2,h3,.mm-deck,.mm-note,.mm-state,.mm-controls-group,.mm-pair,.mm-measure,.mm-file,#mm-status,.mm-camera,.mm-raster')].filter(visible).map(e=>({key:path(e),element:name(e),rect:box(e),css:css(e),text:e.textContent,clientWidth:e.clientWidth,scrollWidth:e.scrollWidth}));
 return{section,sectionDocument:[section[0]+scrollX,section[1]+scrollY,section[2]+scrollX,section[3]+scrollY],viewport:view,inner:[innerWidth,innerHeight],scroll:[scrollX,scrollY],root:[root.clientWidth,root.clientHeight,root.scrollWidth,root.scrollHeight],body:[body.clientWidth,body.clientHeight,body.scrollWidth,body.scrollHeight],documentScroll:[document.scrollingElement.scrollLeft,document.scrollingElement.scrollTop],visualViewport:{width:visualViewport.width,height:visualViewport.height,offsetLeft:visualViewport.offsetLeft,offsetTop:visualViewport.offsetTop,scale:visualViewport.scale},dpr:devicePixelRatio,theme:root.dataset.theme,fontStatus:document.fonts.status,controls,tokens,blocks};
}"""
PASSIVE_GEOMETRY="()=>{const start=performance.now(),geometry=("+GEOMETRY+")(true);return{start,end:performance.now(),geometry}}"
def sha(b):return hashlib.sha256(b).hexdigest()
def without_hits(g):
 return {**g,**{k:[{**x,"hit":[]}for x in g[k]]for k in ["tokens","controls"]}}
def settle_receipt(samples):
 assert samples and all(s["start"]<=s["end"]for s in samples) and all(a["end"]<=b["start"]for a,b in zip(samples,samples[1:]))
 end=samples[-1];i=len(samples)-1
 while i>0 and samples[i-1]["geometry"]==end["geometry"]:i-=1
 elapsed=end["end"]-samples[0]["start"];stable=end["start"]-samples[i]["end"]
 return {"firstEqualIndex":i,"equalSamples":len(samples)-i,"elapsedMs":elapsed,"stableMs":stable,"stable":elapsed<=SETTLE_MAX_MS and len(samples)-i>=SETTLE_MIN_SAMPLES and stable>=SETTLE_STABLE_MS}
def file_outer_receipt(row):
 f=row["nativeFile"];assert row["element"]["id"]=="mm-file" and row["element"]["tag"]=="INPUT" and f["type"]=="file" and f["value"]=="" and f["files"]==0
 assert f["borderWidths"]==[1,1,1,1] and f["borderStyles"]==["solid"]*4 and len(f["borderColors"])==4 and all(f["borderColors"])
 own=[a for a in row["limits"]["ancestors"]if a["excludedOwnOuter"]];assert len(own)==1;own=own[0];assert own["element"]==row["element"] and own["box"]==row["rect"] and own["css"]["overflowX"]==own["css"]["overflowY"]=="clip"
 l,t,r,b=row["rect"];a,border,c,d=f["borderWidths"];assert own["paddingBox"]==[l+a,t+border,r-c,b-d] and own["clipBox"]==own["paddingBox"] and row["clientWidth"]==row["scrollWidth"]==own["clientBox"][2]-own["clientBox"][0]
 if row["hit"]:
  x0,y0,x1,y1=own["paddingBox"];assert len(row["hit"])==3 and all(x0<q["xy"][0]<x1 and y0<q["xy"][1]<y1 for q in row["hit"])
 return own
def signature(a):
 d=a["dom"]
 return {"raw":a["raw"],"writes":a["writes"],"authority":d["authority"],"graphics":d["graphics"],"phase":d["phase"],"controls":d["controls"],"values":d["values"],"status":d["status"],"modelReady":d["canvas"]["ready"],"modelVisible":not d["canvas"]["hidden"],"contexts":a["contexts"],"contextLost":d["contextLost"]}
def clean_horizontal(g):
 return g["root"][2]==g["root"][0] and g["body"][2]<=g["root"][0] and g["scroll"][0]==g["documentScroll"][0]==0
def clip_horizontal(row):
 x0,_,x1,_=row["rect"];lo,hi=row["limits"]["h"]
 return x0>=lo and x1<=hi
def contained_horizontal(row,g):
 x0,_,x1,_=row["rect"];a,_,b,_=g["section"]
 return x0>=a and x1<=b
def within_horizontal(row,g):
 return clip_horizontal(row) and contained_horizontal(row,g)
def fully_visible(row,g):
 a,b,c,d=row["rect"];v=row["limits"]["v"]
 return within_horizontal(row,g) and b>=v[0] and d<=v[1] and len(row["hit"])==3 and all(x["same"] for x in row["hit"])
def stable_layout(a,b):
 # Actual root/viewport/scroll, text geometry, text hit identity and clip tree
 # are compared across the screenshot itself, not presumed stable.
 return a==b
def segments(g):
 start=max(0,math.floor(g["sectionDocument"][1])-MARGIN)
 stop=max(start,math.ceil(g["sectionDocument"][3])-g["root"][1]+MARGIN)
 count=math.ceil((stop-start)/STEP)+1
 assert 0<count<=MAX_SEGMENTS,(start,stop,count)
 return [min(start+i*STEP,stop) for i in range(count)]
class ViewportQA(old.QA):
 def flush(self,p,boot_blocked=False,strict=True,native_only=None):
  # The two approved inherited reasons remain unchanged. Only this exact
  # three-width supplemental case may invoke the existing strict native-only completion.
  allowed={f'ordinary-viewport-{w}':(w,h) for w,h in SIZES}
  if self.case=='viewport_quality' and native_only in allowed:
   assert strict and not boot_blocked and p.viewport_size==dict(zip(('width','height'),allowed[native_only]))
   return self.flush_native_only(p,self.pid(p),native_only)
  return super().flush(p,boot_blocked=boot_blocked,strict=strict,native_only=native_only)
 def settle(self,p):
  samples=[]
  for i in range(SETTLE_MAX_SAMPLES):
   samples.append(p.evaluate(PASSIVE_GEOMETRY));receipt=settle_receipt(samples)
   if receipt['stable'] or receipt['elapsedMs']>=SETTLE_MAX_MS:break
   if i+1<SETTLE_MAX_SAMPLES:p.wait_for_timeout(SETTLE_POLL_MS)
  return {'pollMs':SETTLE_POLL_MS,'stableMsRequired':SETTLE_STABLE_MS,'minSamples':SETTLE_MIN_SAMPLES,'maxMs':SETTLE_MAX_MS,'maxSamples':SETTLE_MAX_SAMPLES,'samples':samples,'result':receipt}
 def viewportshot(self,p,name):
  f=self.out/"images"/(name+".png");f.parent.mkdir(parents=True,exist_ok=True)
  # No locator, full-page, clipping, temporary CSS, animation suppression,
  # browser scale or screenshot-induced fitting. Native current viewport only.
  p.screenshot(path=str(f),full_page=False,timeout=90000)
  z={"path":str(f.relative_to(self.out)),"sha256":sha(f.read_bytes()),"size":list(Image.open(f).size)}
  self.images.append(z);self.save("images.json",self.images);return z
 def crops(self,g,image,name):
  f=self.out/image["path"];im=Image.open(f).convert("RGB");w,h=im.size;out=[]
  # Retain native pixel patches for all visible authored blocks and every
  # horizontally failing token/control; never crop to invent whole visibility.
  rows=g["blocks"]+[x for x in g["controls"] if x["nativeFile"] is not None]+[x for k in ["tokens","controls"] for x in g[k] if not within_horizontal(x,g)]
  seen=set()
  for i,x in enumerate(rows):
   a,b,c,d=x["rect"];clip=[max(0,math.floor(a)),max(0,math.floor(b)),min(w,math.ceil(c)),min(h,math.ceil(d))]
   if clip[0]>=clip[2] or clip[1]>=clip[3] or tuple(clip) in seen:continue
   seen.add(tuple(clip));p=self.out/"crops"/(name+"-"+str(i)+".png");p.parent.mkdir(parents=True,exist_ok=True)
   crop=im.crop(clip);crop.save(p);assert Image.open(p).convert("RGB").tobytes()==im.crop(clip).tobytes()
   out.append({"key":x["key"],"css":x["rect"],"clip":clip,"sourceImage":image["path"],"sourceSHA256":image["sha256"],"crop":str(p.relative_to(self.out)),"sha256":sha(p.read_bytes()),"size":list(crop.size)})
  return out
 def viewport_quality(self):
  for width,height in SIZES:
   p=self.open(seed=None,size=(width,height));a=self.ready(p);assert a["raw"] is None and not a["writes"]
   peer=self.lease(p);after_peer=self.audit(p)
   self.save(f"viewport-{width}x{height}-peer.json",{"size":[width,height],"page":self.pid(p),"document":self.documents[self.pid(p)],"nativePeer":peer,"before":a,"after":after_peer})
   assert peer=={"distinct":True,"acquired":False,"name":None} and signature(a)==signature(after_peer) and a["raw"] is after_peer["raw"] is None and not a["writes"] and not after_peer["writes"]
   self.trusted_action(p,"seat");self.trusted_action(p,"capture");self.trusted_action(p,"index");matched=self.trusted_action(p,"capture")
   assert matched["raw"]==self.seed("matched")
   expected=self.seeds["records"]["matched"]["frames"]
   actual=[self.actual_raster(p,"mm-ten"),self.actual_raster(p,"mm-twenty")]
   assert all(x["sha256"]==y["pixelSHA256"] and x["width"]==384 and x["height"]==256 and x["bytes"]==393216 for x,y in zip(actual,expected))
   p.evaluate("async()=>await document.fonts.ready.then(()=>true)")
   for mode in MODES:
    if p.evaluate("document.documentElement.dataset.theme")!=mode:
     draws=self.audit(p)["draws"];self.theme(p);p.wait_for_function("n=>window.__mmQA.draws>n",arg=draws)
    p.evaluate("async()=>await document.fonts.ready.then(()=>true)")
    basis=self.audit(p);base=p.evaluate(GEOMETRY);planned=segments(base);roster={kind+":"+row["key"]:{"element":row["element"],"text":row.get("word",row.get("text"))} for kind in ["tokens","controls"] for row in base[kind]};baseline_keys=set(roster);fully=set();failures=[];receipts=[];file_full_crops=[]
    assert basis["raw"]==matched["raw"] and basis["dom"]["authority"]==basis["dom"]["graphics"]=="true"
    for i,y in enumerate(planned):
     name=f"viewport-{width}x{height}-{mode}-{i:02d}"
     # Fixed plan in document coordinates. Scroll only; no element layout mutation.
     p.evaluate("y=>window.scrollTo({left:0,top:y,behavior:'instant'})",y)
     p.wait_for_function("y=>scrollY===Math.min(y,document.scrollingElement.scrollHeight-document.documentElement.clientHeight)",arg=y)
     settled=self.settle(p);before=p.evaluate(GEOMETRY);audit0=self.audit(p);raster0=[self.actual_raster(p,"mm-ten"),self.actual_raster(p,"mm-twenty")]
     shot=self.viewportshot(p,name);after=p.evaluate(GEOMETRY);audit1=self.audit(p);raster1=[self.actual_raster(p,"mm-ten"),self.actual_raster(p,"mm-twenty")]
     crops=self.crops(after,shot,name)
     self.save(name+".json",{"requestedScrollY":y,"settle":settled,"before":before,"after":after,"auditBefore":audit0,"auditAfter":audit1,"rasterBefore":raster0,"rasterAfter":raster1,"image":shot,"crops":crops})
     receipts.append(name+".json")
     assert shot["size"]==[width,height] and before["inner"]==after["inner"]==[width,height] and before["dpr"]==after["dpr"]==1
     assert before["theme"]==after["theme"]==mode and before["fontStatus"]==after["fontStatus"]=="loaded"
     assert signature(audit0)==signature(audit1)==signature(basis) and raster0==raster1==actual
     if not settled["result"]["stable"]:failures.append({"segment":i,"reason":"bounded pre-capture document/layout never settled","result":settled["result"]})
     if without_hits(before)!=settled["samples"][-1]["geometry"]:failures.append({"segment":i,"reason":"actual document/layout changed after the pre-capture settled observation"})
     if audit0["dom"]["owner"]!=audit1["dom"]["owner"]:failures.append({"segment":i,"reason":"actual source canvas ownership changed across ordinary viewport capture","before":audit0["dom"]["owner"],"after":audit1["dom"]["owner"]})
     assert audit1["dom"]["contextLost"] is False and audit1["dom"]["authority"]==audit1["dom"]["graphics"]=="true"
     for moment,g in [("before",before),("after",after)]:
      if not clean_horizontal(g):failures.append({"segment":i,"moment":moment,"reason":"root horizontal overflow", "root":g["root"],"body":g["body"],"scroll":g["scroll"]})
      if not stable_layout(before,after):failures.append({"segment":i,"moment":moment,"reason":"native geometry changed across ordinary viewport capture"})
      seen_now={kind+":"+row["key"] for kind in ["tokens","controls"] for row in g[kind]}
      if seen_now!=baseline_keys:failures.append({"segment":i,"moment":moment,"reason":"actual text/control fragment roster changed from baseline","missing":sorted(baseline_keys-seen_now),"extra":sorted(seen_now-baseline_keys)})
      for kind in ["tokens","controls"]:
       for row in g[kind]:
        key=kind+":"+row["key"]
        if key in roster:assert roster[key]["text"]==row.get("word",row.get("text")),(key,row)
        else:roster[key]={"element":row["element"],"text":row.get("word",row.get("text"))}
        if any(x["css"]["clipPath"]!="none" for x in row["limits"]["ancestors"]):failures.append({"segment":i,"moment":moment,"reason":"nonrectangular clip path not qualified","kind":kind,"row":row})
        if not within_horizontal(row,g):failures.append({"segment":i,"moment":moment,"reason":"horizontal text/control clip or section containment","ancestorViewportClip":not clip_horizontal(row),"outsideSection":not contained_horizontal(row,g),"kind":kind,"row":row})
        if kind=="controls" and row["nativeFile"] is not None:
         file_outer_receipt(row)
         if moment=="after" and fully_visible(row,g):
          l,t,r,b=row["rect"];extent=[math.floor(l),math.floor(t),math.ceil(r),math.ceil(b)];matches=[c for c in crops if c["key"]==row["key"] and c["clip"]==extent and c["css"]==row["rect"]]
          if len(matches)==1:file_full_crops.append({"segment":i,"file":row,"nativeCrop":matches[0]})
        if moment=="after" and fully_visible(row,g):fully.add(key)
    if not file_full_crops:failures.append({"reason":"no actual full native empty-file outer-border crop with three owned interior probes"})
    missing=sorted(set(roster)-fully)
    if missing:failures.append({"reason":"no ordinary viewport screenshot establishes complete unoccluded visible token/control","missing":[{"key":k,**roster[k]} for k in missing]})
    self.save(f"viewport-{width}x{height}-{mode}-summary.json",{"size":[width,height],"mode":mode,"plan":{"step":STEP,"margin":MARGIN,"sectionDocument":base["sectionDocument"],"requestedY":planned},"receipts":receipts,"baseline":{"geometry":base,"audit":basis,"actualRaster":actual},"baselineKeys":sorted(baseline_keys),"roster":roster,"fullyVisible":sorted(fully),"fileFullCrops":file_full_crops,"failures":failures,"scope":"ordinary current viewport, text geometry/real hit probes/pixel crops; native file shadow text not directly measured, file control whole box captured; no OCR claim"})
    self.visual_failures.extend({"size":[width,height],"theme":mode,**x}for x in failures)
    self.group("ordinary-viewport-"+str(width)+"-"+mode,receipts=receipts,roster=len(roster),fullyVisible=len(fully),visualFailures=len(failures),actualRaster=actual,rawSHA256=sha(basis["raw"].encode("utf-8")))
   self.source_evidence(p,"ordinary-final-"+str(width));self.close(p,native_only="ordinary-viewport-"+str(width))
if __name__=="__main__":
 # QA entry point only; all original browser helpers and gates remain
 # byte-identical. The inherited main runs full native HTTP/Blob checks.
 old.QA=ViewportQA
 old.CASES=["viewport_quality"]
 old.main()
