#!/usr/bin/env python3
"""Prospective actual browser saved-state authority QA. Storage faults deliberately injected; no physical exposure."""
import argparse,functools,hashlib,http.server,json,pathlib,threading
from playwright.sync_api import sync_playwright
from PIL import Image
KEY="bts.instrument.02-03.current.v1"
PATH="/equipment-prototypes/02-03/current/"
def digest(b):return hashlib.sha256(b).hexdigest()
def settle(p):
    p.wait_for_function("()=>window.mla150Inspection&&!mla150Inspection.busy()",timeout=25000)
def inspect(p):
    return p.evaluate("""()=>{const x=mla150Inspection,q=id=>document.getElementById(id),rect=(id)=>q(id).getBoundingClientRect().toJSON();
      return {unknown:x.unknownSaved(),denied:x.storageDenied(),writer:x.writable(),lease:x.leaseHeld(),canExport:x.canExport(),canRepair:x.canRepair(),canImport:x.canImport(),corrupt:x.corrupt(),scene:x.sceneVisible(),snapshot:x.snapshot(),metrics:x.metrics(),project:x.project('coupon_surface'),inspection:x.inspection(),ray:x.rayTarget('coupon_surface'),details:x.details(),labels:x.labels(),exterior:x.exterior(),last:x.lastInput(),
        canvasVisibility:getComputedStyle(q('instrument')).visibility,sceneNotice:q('scene-unavailable').textContent,sceneNoticeVisible:!q('scene-unavailable').hidden,
        readouts:['sample','window','custody','vacuum','registration'].map(id=>q(id).textContent),params:[...document.querySelectorAll('[data-param]')].map(e=>({value:e.value,disabled:e.disabled})),
        modes:[...document.querySelectorAll('[data-exterior]')].map(e=>({disabled:e.disabled,pressed:e.getAttribute('aria-pressed')})),
        actions:[...document.querySelectorAll('[data-act], [data-pose]')].map(e=>e.disabled),mapsHidden:q('maps').hidden,legendHidden:q('legend').hidden,
        predictionNotice:q('unknown-output').textContent,predictionNoticeVisible:!q('unknown-output').hidden,
        quantities:[...q('quantities').querySelectorAll('dd')].map(e=>e.textContent),journal:[...q('journal').children].map(e=>e.textContent),journalCount:q('journal-count').textContent,
        exportDisabled:q('export').disabled,doseDisabled:q('export-dose').disabled,importDisabled:q('import-btn').disabled,repairHidden:q('repair-btn').hidden,repairDisabled:q('repair-btn').disabled,status:q('event').textContent,authority:q('authority').textContent,record:q('record-status').textContent};}""")
def unknown(a,*,denied,corrupt=False,repair=False,lease=None):
    assert a['unknown'] and a['denied']==denied and not a['writer'] and not a['scene'] and a['lease']==(repair if lease is None else lease)
    assert a['corrupt']==corrupt and a['canExport']==corrupt and a['canRepair']==repair and not a['canImport']
    assert all(a[x] is None for x in ['snapshot','metrics','project','inspection','ray','details','labels','exterior','last']),a
    assert a['canvasVisibility']=='hidden' and a['sceneNoticeVisible'] and 'Saved custody unknown' in a['sceneNotice']
    assert a['readouts']==['Unknown saved sample']+['Unknown saved state']*4
    assert all(x['value']=='' and x['disabled'] for x in a['params']) and all(x['disabled'] and x['pressed']=='false' for x in a['modes']) and all(a['actions'])
    assert a['mapsHidden'] and a['legendHidden'] and a['predictionNoticeVisible'] and all(x=='—' for x in a['quantities']) and not a['journal']
    assert a['exportDisabled']==(not corrupt) and a['doseDisabled'] and a['importDisabled'] and a['repairHidden']==(not corrupt) and a['repairDisabled']==(not repair),a
def install_denial(p):
    p.evaluate("""key=>{const getter=Storage.prototype.getItem,setter=Storage.prototype.setItem,q={reads:0,writes:0,original:()=>getter.call(localStorage,key)};
      q.restore=()=>{Storage.prototype.getItem=getter;Storage.prototype.setItem=setter};
      Storage.prototype.getItem=function(k){if(this===localStorage&&String(k)===key){q.reads++;throw new DOMException('QA injected saved-record access denial','SecurityError')}return getter.call(this,k)};
      Storage.prototype.setItem=function(k,v){if(this===localStorage&&String(k)===key)q.writes++;return setter.call(this,k,v)};window.qaStorage=q;}""",KEY)
INIT_DENIAL="""(()=>{const key='bts.instrument.02-03.current.v1',get=Storage.prototype.getItem,set=Storage.prototype.setItem;if(get.call(sessionStorage,'qaAllowSavedReload')==='1')return;
 const q={reads:0,writes:0,original:()=>get.call(localStorage,key)};
 q.restore=()=>{Storage.prototype.getItem=get;Storage.prototype.setItem=set};
 Storage.prototype.getItem=function(k){if(this===localStorage&&String(k)===key){q.reads++;throw new DOMException('QA injected saved-record startup denial','SecurityError')}return get.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this===localStorage&&String(k)===key)q.writes++;return set.call(this,k,v)};window.qaStorage=q;})();"""
def raw(p):return p.evaluate("(k)=>localStorage.getItem(k)",KEY)
def underlying(p):return p.evaluate("()=>({raw:qaStorage.original(),reads:qaStorage.reads,writes:qaStorage.writes})")
def expect_no_download(p,selector):
    files=[];p.on("download",lambda d:files.append(d.suggested_filename))
    p.locator(selector).click();p.wait_for_function("mla150Inspection.unknownSaved()");p.wait_for_timeout(200)
    assert not files,files
def quota(p):
    return p.evaluate("""()=>{let low=0,high=16*1024*1024,fail=0;localStorage.removeItem('__mlaQaFill');
      while(low+1<high){const n=Math.floor((low+high)/2);try{localStorage.setItem('__mlaQaFill','q'.repeat(n));low=n}catch(e){if(e.name!=='QuotaExceededError')throw e;fail++;high=n}}
      localStorage.setItem('__mlaQaFill','q'.repeat(low));return {stored:low,failures:fail,refused:high};}""")
def event_witness(p):
    p.evaluate("""()=>{window.qaStorageEvents=[];addEventListener('storage',e=>qaStorageEvents.push({trusted:e.isTrusted,key:e.key,local:e.storageArea===localStorage,session:e.storageArea===sessionStorage}));}""")
def action(p,t):
    p.locator('button[data-act="'+t+'"]').click();settle(p)
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--public',required=True,type=pathlib.Path);ap.add_argument('--out',required=True,type=pathlib.Path);ap.add_argument('--chrome',required=True);ap.add_argument('--revision',required=True);ap.add_argument('--headful',action='store_true');args=ap.parse_args();args.out.mkdir(parents=True,exist_ok=True)
    result={'revision':args.revision,'pass':False,'actions':[],'captures':[],'pageErrors':[],'consoleErrors':[],'requests':[]}
    class H(http.server.SimpleHTTPRequestHandler):
      def log_message(self,*a):pass
      def do_GET(self):result['requests'].append(self.path);super().do_GET()
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(args.public.resolve())))
    threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_port}';url=origin+PATH
    def open_page(ctx,*,reload=None):
        p=reload or ctx.new_page()
        if reload is None:
            p.on('pageerror',lambda e:result['pageErrors'].append(str(e)));p.on('console',lambda m:result['consoleErrors'].append(m.text) if m.type=="error" else None);p.goto(url,wait_until='networkidle')
        else:p.reload(wait_until='networkidle')
        settle(p);p.evaluate('document.fonts.ready');return p
    def log(name,p,extra=None):
        a=inspect(p);result['actions'].append({'step':name,'audit':a,'extra':extra});return a
    def capture(p,name):
        f=args.out/(name+'.png');p.screenshot(path=str(f),full_page=True,animations='disabled')
        with Image.open(f) as im:result['captures'].append({'file':f.name,'width':im.width,'height':im.height,'sha256':digest(f.read_bytes())})
    def context(b,mounted=None):
        kw={'viewport':{'width':1440,'height':1080},'device_scale_factor':1,'color_scheme':'light','accept_downloads':True}
        if mounted is not None:kw['storage_state']={'cookies':[],'origins':[{'origin':origin,'localStorage':[{'name':KEY,'value':mounted}]}]}
        return b.new_context(**kw)
    try:
      with sync_playwright() as pw:
       b=pw.chromium.launch(executable_path=args.chrome,headless=not args.headful,args=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
       result['browserVersion']=b.version
       # Establish canonical nonempty mounted state with visible actual controls.
       ctx=context(b);p=open_page(ctx)
       for t in ['window','mount','vacuum','aid','window','register','calculate']:action(p,t)
       mounted=raw(p);a=log('actual trusted mounted R0 baseline',p)
       assert a['writer'] and a['scene'] and a['snapshot']['state']['custody']=='chuck' and a['snapshot']['state']['result']
       assert a['snapshot']['state']['job']['parentRevision']==0 and len(a['snapshot']['journal'])==7
       assert json.loads(mounted)==a['snapshot'];(args.out/'mounted-exact.json').write_text(mounted)
       with p.expect_download() as dl:p.locator('#export').click()
       dl.value.save_as(args.out/'mounted-export.json');assert (args.out/'mounted-export.json').read_text()==mounted
       capture(p,'mounted-known');ctx.close()
       # Mounted record is genuinely preseeded, with startup getItem denial.
       ctx=context(b,mounted);ctx.add_init_script(INIT_DENIAL);p=open_page(ctx)
       a=log('denied mounted startup no synthetic fallback',p,underlying(p));unknown(a,denied=True);assert underlying(p)['raw']==mounted and underlying(p)['writes']==0
       capture(p,'denied-startup')
       p.evaluate("()=>{qaStorage.restore();sessionStorage.setItem('qaAllowSavedReload','1')}")
       assert inspect(p)['unknown'] and not inspect(p)['writer'] and raw(p)==mounted
       p=open_page(ctx,reload=p);a=log('reload after startup denial restores exact prior mounted receipt',p);assert a['writer'] and a['scene'] and raw(p)==mounted and a['snapshot']==json.loads(mounted);ctx.close()
       # Denial during actual trusted CAS action, no attempted write and released real lease.
       ctx=context(b,mounted);p=open_page(ctx);install_denial(p);p.locator('button[data-act="window"]').click();p.wait_for_function('mla150Inspection.unknownSaved()')
       a=log('active trusted CAS read denial hides exact prior custody and output',p,underlying(p));unknown(a,denied=True);assert underlying(p)['raw']==mounted and underlying(p)['writes']==0;capture(p,'active-CAS-denied')
       successor=open_page(ctx);a=log('exclusive successor after denial restores exact mounted raw',successor);assert a['writer'] and a['scene'] and raw(successor)==mounted;ctx.close()
       # Each live export rechecks actual access; no download can contain stale cached result.
       for selector in ['#export','#export-dose']:
        ctx=context(b,mounted);p=open_page(ctx);assert p.locator(selector).is_enabled();install_denial(p)
        expect_no_download(p,selector);a=log('real live export denied '+selector,p,underlying(p));unknown(a,denied=True);assert underlying(p)['raw']==mounted and underlying(p)['writes']==0
        assert 'Export unavailable' in a['status'];capture(p,'export-denied-'+selector[1:]);ctx.close()
       # Genuine storage events: reject a synthetic local clear and actual sessionStorage
       # clear; a real localStorage.clear from a third context invalidates both peers.
       ctx=context(b,mounted);writer=open_page(ctx);peer=open_page(ctx);third=open_page(ctx)
       assert inspect(writer)['writer'] and not inspect(peer)['writer'] and inspect(peer)['scene']
       event_witness(writer);event_witness(peer)
       writer.evaluate("()=>window.dispatchEvent(new StorageEvent('storage',{key:null,storageArea:localStorage}))")
       writer.evaluate("""()=>{const f=document.createElement('iframe');f.id='qaSameOriginFrame';f.src='about:blank';document.body.appendChild(f);f.contentWindow.sessionStorage.setItem('qaTemporary','1');f.contentWindow.sessionStorage.clear()}""")
       writer.wait_for_function("qaStorageEvents.some(e=>e.trusted&&e.key===null&&e.session)")
       a=log('synthetic local clear and trusted sessionStorage clear do not invalidate local record',writer,writer.evaluate("qaStorageEvents"));assert a['writer'] and not a['unknown'] and raw(writer)==mounted
       writer.evaluate("document.querySelector('#qaSameOriginFrame').remove()")
       third.evaluate("localStorage.clear()")
       for name,p in [('writer',writer),('peer',peer)]:
        p.wait_for_function("mla150Inspection.unknownSaved()&&qaStorageEvents.some(e=>e.trusted&&e.key===null&&e.local)")
        a=log('actual trusted localStorage key-null clear invalidates '+name,p,p.evaluate("qaStorageEvents"));unknown(a,denied=False);assert raw(p) is None;capture(p,'clear-'+name)
       third.close();writer=open_page(ctx,reload=writer);a=log('fresh authority after clear reads known empty',writer);assert a['writer'] and a['scene'] and raw(writer) is None and a['snapshot']['state']['custody']=='rack';ctx.close()
       # Native quota failure retains exact known previous raw (no new receipt);
       # a real localStorage clear still invalidates even an already faulted scene.
       ctx=context(b,mounted);p=open_page(ctx);q=quota(p);assert q['failures']>0
       event_witness(p);p.locator('button[data-act="light"]').click();p.wait_for_function('!mla150Inspection.writable()')
       a=log('native quota failure retains exact known prior raw',p,q);assert not a['unknown'] and a['scene'] and raw(p)==mounted and 'Storage hold' in a['status']
       third=open_page(ctx);third.evaluate('localStorage.clear()');p.wait_for_function("mla150Inspection.unknownSaved()&&qaStorageEvents.some(e=>e.trusted&&e.key===null&&e.local)")
       a=log('trusted localStorage clear invalidates prior storage fault',p,p.evaluate('qaStorageEvents'));unknown(a,denied=False);assert raw(p) is None;ctx.close()
       # Seed adversarial exact UTF-16 code units in real browser localStorage.
       units=[ord(c) for c in 'broken MLA 02-03 ']+[0,0xd800,13,10,0xdc00]
       ctx=context(b);ctx.add_init_script("""(()=>{const k='bts.instrument.02-03.current.v1';if(sessionStorage.getItem('qaSeeded')==='1')return;localStorage.setItem(k,String.fromCharCode(...UNITS));sessionStorage.setItem('qaSeeded','1')})()""".replace('UNITS',json.dumps(units)))
       p=open_page(ctx);a=log('readable corrupt saved state unknown, separate repair lease',p);unknown(a,denied=False,corrupt=True,repair=True);capture(p,'corrupt-unknown')
       observed=p.evaluate("(k)=>Array.from({length:localStorage.getItem(k).length},(_,i)=>localStorage.getItem(k).charCodeAt(i))",KEY);assert observed==units
       expected=b''.join(v.to_bytes(2,'little') for v in units)
       with p.expect_download() as dl:p.locator('#export').click()
       dl.value.save_as(args.out/'corrupt-exact.utf16le.bin');assert (args.out/'corrupt-exact.utf16le.bin').read_bytes()==expected
       log('actual exact UTF16LE forensic export',p,{'codeUnits':observed,'sha256':digest(expected),'bytes':len(expected)})
       q=quota(p);assert q['failures']>0;p.once('dialog',lambda d:d.accept());p.locator('#repair-file').set_input_files(args.out/'mounted-exact.json')
       p.wait_for_function("document.querySelector('#event').textContent.includes('Repair refused')")
       a=log('actual native quota refuses corrupt repair, original raw remains exportable',p,q);unknown(a,denied=False,corrupt=True,repair=False,lease=True)
       # Fault retains the repair lease until page reload, but no writer or new write.
       assert p.evaluate("(k)=>Array.from({length:localStorage.getItem(k).length},(_,i)=>localStorage.getItem(k).charCodeAt(i))",KEY)==units
       p.evaluate("localStorage.removeItem('__mlaQaFill')");p=open_page(ctx,reload=p);assert inspect(p)['canRepair']
       p.once('dialog',lambda d:d.accept());p.locator('#repair-file').set_input_files(args.out/'mounted-exact.json')
       p.wait_for_function("document.querySelector('#event').textContent.includes('Damaged record repaired')")
       a=log('explicit validated corrupt repair restores same mounted state only after consent',p);assert a['writer'] and a['scene'] and not a['unknown'] and raw(p)==mounted and a['snapshot']==json.loads(mounted);capture(p,'corrupt-repaired')
       ctx.close();assert not result['pageErrors'] and not result['consoleErrors'],result;result['pass']=True;b.close()
    finally:
       (args.out/'authority-evidence.json').write_text(json.dumps(result,indent=2)+'\n');srv.shutdown()
if __name__=='__main__':main()
