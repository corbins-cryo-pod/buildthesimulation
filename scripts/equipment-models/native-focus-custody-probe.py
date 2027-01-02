"""Headed native focus-custody diagnostic only; no station/source qualification."""
import argparse, contextlib, importlib.metadata, json, os, pathlib, subprocess, tempfile, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

HTML = b'''<!doctype html><title>Native lifecycle source</title><canvas id="c" width="400" height="260"></canvas><script>
const c=document.querySelector("#c"), ctx=c.getContext("2d");
let serial=0, events=[], frames=[], held=false, retired=false;
function row(e) {
  events.push({ordinal:++serial,type:e.type,trusted:e.isTrusted,targetWindow:e.target===window,
    targetDocument:e.target===document,targetCanvas:e.target===c,hidden:document.hidden,
    focus:document.hasFocus(),button:e.button??null,buttons:e.buttons??null,primary:e.isPrimary??null,
    pointerId:e.pointerId??null,x:e.clientX??null,y:e.clientY??null});
}
for(const t of ["blur","visibilitychange","pointerdown","pointerup","pointercancel","pointerleave","focus"])
  window.addEventListener(t,row,true);
c.addEventListener("pointerdown",e=>{if(e.isTrusted){held=true;retired=false}});
window.addEventListener("blur",e=>{if(e.isTrusted&&e.target===window&&held)retired=true});
document.addEventListener("visibilitychange",e=>{
  if(!e.isTrusted||e.target!==document)return;
  if(document.hidden){if(held)retired=true}
  else requestAnimationFrame(()=>{
    ctx.fillStyle="#008000";ctx.fillRect(0,0,c.width,c.height);
    frames.push({ordinal:++serial,type:"raf-draw",trustedVisibility:e.isTrusted,
      hidden:document.hidden,focus:document.hasFocus(),retired,rgba:[...ctx.getImageData(10,10,1,1).data]});
  });
});
c.addEventListener("pointerup",()=>{held=false});
ctx.fillStyle="#803000";ctx.fillRect(0,0,c.width,c.height);
window.receipt=()=>({serial,events,frames,hidden:document.hidden,focus:document.hasFocus(),held,retired});
</script>'''
class Handler(BaseHTTPRequestHandler):
 def do_GET(self):
  body=HTML if self.path=="/source" else b"<!doctype html><title>Native lifecycle peer</title><p>Peer</p>"
  self.send_response(200);self.send_header("Content-Type","text/html; charset=utf-8");self.send_header("Content-Length",str(len(body)));self.end_headers();self.wfile.write(body)
 def log_message(self,*args):pass
def poll(page,predicate,seconds=8):
 end=time.monotonic()+seconds
 while True:
  v=page.evaluate("()=>window.receipt()")
  if predicate(v) or time.monotonic()>=end:return v
  time.sleep(.05)
def early(v,start,typ,**fields):
 return [e for e in v["events"] if e["ordinal"]>start and e["type"]==typ and e["trusted"] and all(e[k]==x for k,x in fields.items())]
def stage(v,start,restored=False):
 d=early(v,start,"pointerdown",targetCanvas=True,button=0,buttons=1,primary=True)
 if len(d)!=1:return False
 b=early(v,d[0]["ordinal"],"blur",targetWindow=True)
 h=early(v,d[0]["ordinal"],"visibilitychange",targetDocument=True,hidden=True)
 if not b or not h or early(v,d[0]["ordinal"],"pointerup",targetCanvas=True) or not v["retired"]:return False
 if not restored:return v["hidden"] and not v["focus"]
 vis=early(v,h[-1]["ordinal"],"visibilitychange",targetDocument=True,hidden=False)
 if not vis or v["hidden"] or not v["focus"]:return False
 return any(f["ordinal"]>vis[-1]["ordinal"] and f["trustedVisibility"] and not f["hidden"] and f["focus"] and f["retired"] and f["rgba"]==[0,128,0,255] for f in v["frames"])
FLAGS=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--force-color-profile=srgb","--disable-background-networking","--no-first-run","--no-default-browser-check"]
BACKGROUND=["--disable-backgrounding-occluded-windows","--disable-background-timer-throttling","--disable-renderer-backgrounding"]
@contextlib.contextmanager
def external(pw,chrome,extra,no_defaults):
 with tempfile.TemporaryDirectory(prefix="native-focus-probe-")as profile:
  proc=subprocess.Popen([chrome,*FLAGS,*extra,"--remote-debugging-address=127.0.0.1","--remote-debugging-port=0","--user-data-dir="+profile,"--window-size=1000,800","about:blank"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
  try:
   active=pathlib.Path(profile)/"DevToolsActivePort";deadline=time.monotonic()+15
   while not active.is_file() and proc.poll()is None and time.monotonic()<deadline:time.sleep(.05)
   assert active.is_file() and proc.poll()is None,"private headed Chrome DevTools endpoint unavailable"
   port=int(active.read_text().splitlines()[0]);kwargs={"no_defaults":True}if no_defaults else {}
   b=pw.chromium.connect_over_cdp("http://127.0.0.1:"+str(port),timeout=15000,**kwargs)
   try:yield b
   finally:b.close()
  finally:
   if proc.poll()is None:proc.terminate()
   try:proc.wait(timeout=5)
   except subprocess.TimeoutExpired:proc.kill();proc.wait()
def run(browser,origin,mode,switch):
 if mode=="old":ctx=browser.new_context(viewport={"width":800,"height":600},device_scale_factor=1);page=ctx.new_page()
 else:
  assert len(browser.contexts)==1;ctx=browser.contexts[0];assert len(ctx.pages)==1;page=ctx.pages[0]
  page.set_viewport_size({"width":800,"height":600})
 page.goto(origin+"/source");ss=ctx.new_cdp_session(page);activation=browser.new_browser_cdp_session()
 # This second-session false is the old approach, deliberately retained as control.
 ss.send("Emulation.setFocusEmulationEnabled",{"enabled":False})
 peer=ctx.new_page();peer.goto(origin+"/peer");ps=ctx.new_cdp_session(peer);ps.send("Emulation.setFocusEmulationEnabled",{"enabled":False})
 source_id=ss.send("Target.getTargetInfo")["targetInfo"]["targetId"];peer_id=ps.send("Target.getTargetInfo")["targetInfo"]["targetId"]
 source_win=activation.send("Browser.getWindowForTarget",{"targetId":source_id});peer_win=activation.send("Browser.getWindowForTarget",{"targetId":peer_id})
 assert source_id!=peer_id and source_win["windowId"]==peer_win["windowId"],("different browser windows",source_win,peer_win)
 activation.send("Target.activateTarget",{"targetId":source_id});page.bring_to_front()
 visible=poll(page,lambda v:not v["hidden"] and v["focus"]);assert not visible["hidden"] and visible["focus"],visible
 start=visible["serial"];box=page.locator("#c").bounding_box();x,y=round(box["x"]+100),round(box["y"]+100)
 page.mouse.move(x,y);page.mouse.down()
 def activate(target,which):
  if switch=="cdp":activation.send("Target.activateTarget",{"targetId":target});which.bring_to_front()
  else:
   # This OS-level key reaches Chrome UI in its dedicated Xvfb session; no DOM event dispatch.
   subprocess.run(["xdotool","key","ctrl+Tab"],check=True,timeout=5)
 def get():
  return page.evaluate("()=>window.receipt()")
 try:
  activate(peer_id,peer);hidden=poll(page,lambda v:stage(v,start))
  hpass=stage(hidden,start)
  activate(source_id,page);restored=poll(page,lambda v:stage(v,start,True))if hpass else get()
  rpass=stage(restored,start,True)
  page.mouse.move(x,y);page.mouse.up();end=poll(page,lambda v:len(early(v,start,"pointerup",targetCanvas=True))==1)
  downs=early(end,start,"pointerdown",targetCanvas=True);ups=early(end,start,"pointerup",targetCanvas=True)
  release=len(downs)==len(ups)==1 and downs[0]["pointerId"]==ups[0]["pointerId"] and [downs[0]["x"],downs[0]["y"]]==[ups[0]["x"],ups[0]["y"]]==[x,y] and ups[0]["buttons"]==0 and ups[0]["button"]==0 and all(f["ordinal"]<ups[0]["ordinal"]for f in restored["frames"])
  receipt={"mode":mode,"switch":switch,"chrome":browser.version,"playwright":importlib.metadata.version("playwright"),"sourceWindow":source_win,"peerWindow":peer_win,"sourceTarget":source_id,"peerTarget":peer_id,"point":[x,y],"start":start,"hiddenPassed":hpass,"restoredPassed":rpass,"releasePassed":release,"hidden":hidden,"restored":restored,"end":end}
  print(json.dumps(receipt,separators=(",",":")),flush=True)
  return hpass and rpass and release
 finally:ps.detach();peer.close();ss.detach();activation.detach()
def main():
 p=argparse.ArgumentParser();p.add_argument("--chrome",required=True);p.add_argument("--mode",choices=("old","external-default","no-defaults","no-defaults-bg"),required=True);p.add_argument("--switch",choices=("cdp","x11"),default="cdp");a=p.parse_args()
 server=ThreadingHTTPServer(("127.0.0.1",0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();origin="http://127.0.0.1:"+str(server.server_port)
 try:
  with sync_playwright()as pw:
   if a.mode=="old":
    b=pw.chromium.launch(executable_path=a.chrome,headless=False,args=FLAGS[:5])
    try:ok=run(b,origin,a.mode,a.switch)
    finally:b.close()
   else:
    with external(pw,a.chrome,BACKGROUND if a.mode in ("external-default","no-defaults-bg")else [],a.mode.startswith("no-defaults"))as b:ok=run(b,origin,a.mode,a.switch)
  if a.mode.startswith("no-defaults") and not ok:raise AssertionError("native un-emulated focus cycle failed")
 finally:server.shutdown();server.server_close()
if __name__=="__main__":main()
