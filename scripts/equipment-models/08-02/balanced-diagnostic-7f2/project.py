"""Exact reversible disposable projection of the unchanged Balanced QA test."""
import argparse
import ast
import hashlib
import json
import pathlib
import runpy
import sys
import tempfile
from balanced_trace import ColdTrace, augment_sample

SOURCE_GIT='eec6d9a8c90c7ec5ea81fb28d202caf38e7fbaff'
SOURCE_SHA='5cd41a24befdf6bb9bd3d481f636d7fc2fa1a17663ac59e6683b08f16d28ba6b'
PROJECTED_GIT='5556259bef36be42b019564d261c85305e452d47'
PROJECTED_SHA='0a013b7e9d28999b0339cfcc21e774cb67a9ff8669b03782c1b791ae90fdbaad'
def gitblob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def sha(b):return hashlib.sha256(b).hexdigest()

# All original predicates, action order, modes, timeout, screenshot, two
# actual RAFs, native store and source geometry remain byte-identical after
# exact inverse of these instrumentation-only seams.
SEAMS=[
 (b'from urllib.parse import urlsplit\n',b'from urllib.parse import urlsplit\nfrom balanced_trace import ColdTrace, augment_sample, GL_EVENTS\n'),
 (b'    started=time.monotonic()\n    chrome=',b'    trace=ColdTrace(out,args.mode)\n    diagnostic_sample=augment_sample(SAMPLE)\n    started=time.monotonic()\n    chrome='),
 (b'        context=browser.new_context(viewport=viewport,device_scale_factor=1,accept_downloads=True)', b'        trace.capture_browser(browser)\n        context=browser.new_context(viewport=viewport,device_scale_factor=1,accept_downloads=True)'),
 (b"        page.on('pageerror',lambda e:results['errors'].append({'kind':'pageerror','message':str(e)}))",b"        page.on('pageerror',lambda e:results['errors'].append({'kind':'pageerror','message':str(e)}))\n        page.on('pageerror',lambda e:trace.event('pageerror',{'message':str(e)[:3500]}))\n        page.on('requestfailed',lambda r:trace.event('requestfailed',{'url':r.url,'failure':r.failure}))"),
 (b"            elif m.type=='warning': results['warnings'].append(m.text)\n        page.on('console',console)",b"            elif m.type=='warning': results['warnings'].append(m.text)\n            trace.console(m)\n        page.on('console',console)"),
 (b'        def sample():return page.evaluate(SAMPLE,KEY)',b"        page.add_init_script(GL_EVENTS)\n        def sample():\n            s=page.evaluate(diagnostic_sample,KEY)\n            passive=s.pop('__balancedPassive',None)\n            trace.observe(s,passive)\n            return s"),
 (b'        def stage(label,pred,deadline=None):\n            begin=',b"        def stage(label,pred,deadline=None):\n            trace.stage('stage:'+label)\n            begin="),
 (b'        def painted(label,predicate):\n',b"        def painted(label,predicate):\n            trace.stage('painted:'+label)\n"),
 (b'            assert after and after[1]>after[0],after\n',b"            trace.event('existing-painted-raf-pair',{'label':label,'timestamps':after})\n            assert after and after[1]>after[0],after\n"),
 (b'        def capture(label,predicate):\n',b"        def capture(label,predicate):\n            trace.stage('capture:'+label)\n"),
 (b"                assert stamps and len(stamps)==2 and stamps[1]>stamps[0],stamps\n",b"                trace.event('existing-capture-raf-pair',{'label':label,'timestamps':stamps})\n                assert stamps and len(stamps)==2 and stamps[1]>stamps[0],stamps\n"),
 (b'                state=page.evaluate(CAPTURE_SAMPLE,KEY)\n                evidence[label]=state;save()',b"                state=page.evaluate(CAPTURE_SAMPLE,KEY)\n                trace.observe(state,label='existing-capture:'+label)\n                evidence[label]=state;save()"),
 (b"                evidence['verified']=False;evidence['failure']=traceback.format_exc();save()\n",b"                evidence['verified']=False;evidence['failure']=traceback.format_exc();save()\n                trace.failure(evidence['failure'])\n"),
 (b'                try:evidence[\'failureHealth\']=page.evaluate(CAPTURE_SAMPLE,KEY)\n',b"                try:\n                    evidence['failureHealth']=page.evaluate(CAPTURE_SAMPLE,KEY)\n                    trace.observe(evidence['failureHealth'],label='existing-capture-failure-health')\n"),
 (b'        def export(label):\n            before=',b"        def export(label):\n            trace.stage('export:'+label)\n            before="),
 (b'            save();started=time.monotonic()\n            page.goto(',b"            save();started=time.monotonic()\n            trace.stage('navigation')\n            page.goto("),
 (b"            results['failure']=traceback.format_exc()\n            save()\n",b"            results['failure']=traceback.format_exc()\n            trace.failure(results['failure'])\n            save()\n"),
 (b"            results['totalSeconds']=time.monotonic()-started\n            save();context.close();browser.close()",b"            results['totalSeconds']=time.monotonic()-started\n            trace.finish(results['verified'])\n            save();context.close();browser.close()"),
]
def exact_replace(data,a,b):
    if data.count(a)!=1:raise ValueError('nonunique projection seam: '+repr(a[:120]))
    return data.replace(a,b,1)
def project(source):
    if gitblob(source)!=SOURCE_GIT or sha(source)!=SOURCE_SHA:raise ValueError('wrong frozen Balanced source')
    data=source
    for a,b in SEAMS:data=exact_replace(data,a,b)
    restored=data
    for a,b in reversed(SEAMS):restored=exact_replace(restored,b,a)
    if restored!=source:raise ValueError('projection inverse mismatch')
    ast.parse(data)
    if gitblob(data)!=PROJECTED_GIT or sha(data)!=PROJECTED_SHA:raise ValueError('projected QA source differs from exact local freeze')
    return data
def inspect(source,projected,out):
    # Verify original logic functions and every diagnostic seam reversible.
    a=ast.parse(source);b=ast.parse(projected)
    defs=lambda root:{n.name:ast.dump(n,include_attributes=False) for n in root.body if isinstance(n,ast.FunctionDef) and n.name!='main'}
    assert defs(a)==defs(b),'original pure/acceptance helper definitions changed'
    def strings(x):return {n.targets[0].id:ast.literal_eval(n.value) for n in x.body if isinstance(n,ast.Assign) and isinstance(n.targets[0],ast.Name) and n.targets[0].id=='SAMPLE'}
    assert strings(a)==strings(b),'original SAMPLE literal changed'
    sample=strings(a)['SAMPLE'];diag=augment_sample(sample)
    assert diag.count('getContext(')==sample.count('getContext('),'extra context acquisition'
    assert diag.count('requestAnimationFrame(')==sample.count('requestAnimationFrame('),'extra frame request'
    report={'sourceGit':SOURCE_GIT,'sourceSHA256':SOURCE_SHA,'sourceBytes':len(source),
       'projectedGit':gitblob(projected),'projectedSHA256':sha(projected),'projectedBytes':len(projected),
       'seams':len(SEAMS),'inverseExact':True,'unchangedPureHelperDefinitions':len(defs(a)),
       'sampleSHA256':sha(sample.encode()),'diagnosticSampleSHA256':sha(diag.encode()),
       'originalFramesModesTimeoutPredicatesUnchangedByInverse':True}
    (out/'balanced-projection-proof.json').write_text(json.dumps(report,indent=2))
    print(json.dumps(report,indent=2))
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--original',required=True)
    parser.add_argument('--artifacts',required=True)
    parser.add_argument('--check-only',action='store_true')
    parser.add_argument('--self-test',action='store_true')
    parser.add_argument('--base',default='http://127.0.0.1:4321')
    parser.add_argument('--mode',choices=['desktop','narrow','telemetry'],default='desktop')
    parser.add_argument('--stage-seconds',type=int,choices=[300],default=300)
    args=parser.parse_args()
    src=pathlib.Path(args.original).read_bytes();out=pathlib.Path(args.artifacts).resolve();out.mkdir(parents=True,exist_ok=True)
    projected=project(src);inspect(src,projected,out)
    if args.check_only:return
    # Quarantined tempfile outside tracked product sources. Execute exactly
    # the projected original test, with unchanged original stage300 and mode.
    with tempfile.TemporaryDirectory(prefix='bts-balanced-diagnostic-') as directory:
        path=pathlib.Path(directory)/'test-palace-balanced.py';path.write_bytes(projected)
        assert path.read_bytes()==projected
        argv=sys.argv[:]
        try:
            sys.argv=[str(path),*(['--self-test'] if args.self_test else ['--base',args.base,'--artifacts',str(out),'--mode',args.mode,'--stage-seconds',str(args.stage_seconds)])]
            runpy.run_path(str(path),run_name='__main__')
        finally:sys.argv=argv
if __name__=='__main__':main()
