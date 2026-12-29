"""Pure bounded-sidecar tests, not browser evidence."""
import ast
import json
import pathlib
import subprocess
import sys
import tempfile
import unittest
from balanced_trace import ColdTrace, GL_EVENTS, augment_sample
from project import project, gitblob, sha, SOURCE_GIT, SOURCE_SHA

SOURCE=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else None
if SOURCE:del sys.argv[1]

class TestTrace(unittest.TestCase):
    def test_exact_frozen_and_inverse(self):
        b=SOURCE.read_bytes();assert gitblob(b)==SOURCE_GIT and sha(b)==SOURCE_SHA
        candidate=project(b);assert candidate!=b
        with self.assertRaises(ValueError):project(b+b'\n')
        ast.parse(candidate)
    def test_bounded_actual_state_retention(self):
        with tempfile.TemporaryDirectory() as t:
            p=pathlib.Path(t);q=ColdTrace(p,'desktop');q.MAX_EMITS=8;q.MAX_BYTES=7000
            q.stage('navigation')
            healthy={'contextLost':False,'losses':0,'stageInert':False,'documentHidden':False,'sameCanvas':None,
                     'sameContext':None,'url':'http://127.0.0.1:4321/simulations/crystal-palace/',
                     'status':'Ready','canvas':[1033,566],'raw':None,'render':None,'audit':None}
            for _ in range(1600):q.observe(healthy,{'glEvents':{'total':0}})
            q.stage('painted:first-visible-frame-confirmed');q.event('existing-painted-raf-pair',{'timestamps':[1,2]})
            bad={**healthy,'contextLost':True,'losses':1,'stageInert':True,'sameCanvas':True,'sameContext':True,'status':'Interrupted'}
            q.observe(bad,{'glEvents':{'total':1,'events':[{'trusted':True,'type':'webglcontextlost'}]}})
            q.failure('original gate failed');q.finish(False)
            s=json.loads((p/'balanced-passive-summary.json').read_text())
            self.assertFalse(s['originalVerified']);self.assertEqual(s['sampleCount'],1601)
            self.assertEqual(len(s['first']),12);self.assertEqual(len(s['recent']),24)
            self.assertEqual(s['lastHealthy']['details']['original']['status'],'Ready')
            self.assertEqual(s['firstActualContextLostSample']['details']['original']['contextLost'],True)
            self.assertEqual(s['lastUnhealthy']['details']['passive']['glEvents']['total'],1)
            self.assertEqual(s['lastStage'],'painted:first-visible-frame-confirmed')
            self.assertGreater(s['dropped'],0);self.assertLessEqual(s['emitted'],8);self.assertLessEqual(s['bytes'],7000)
            self.assertEqual(healthy['raw'],None)
    def test_javascript_existing_sample_once_and_same_original_result(self):
        tree=ast.parse(SOURCE.read_bytes())
        src=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and isinstance(n.targets[0],ast.Name) and n.targets[0].id=='SAMPLE')
        diag=augment_sample(src)
        # Executable synthetic browser-API fixture. It exercises the same JS
        # source expressions, not a real WebGL context or a real frame.
        js=r"""
const assert=require('node:assert/strict');
let count={getContext:0,getParameter:0,getContextAttributes:0,frames:0,auditReads:0},lost=false;
const gl={VERSION:1,SHADING_LANGUAGE_VERSION:2,RENDERER:3,VENDOR:4,MAX_TEXTURE_SIZE:5,MAX_RENDERBUFFER_SIZE:6,
    getParameter(k){assert.equal(count.auditReads,2,'original final audit must precede diagnostic descriptor reads');count.getParameter++;return k;},getContextAttributes(){count.getContextAttributes++;return {alpha:false};},
    isContextLost(){return lost;},drawingBufferWidth:1033,drawingBufferHeight:566,
    getError(){throw Error('must not consume error');},getExtension(){throw Error('must not enable extension');}};
const canvas={width:1033,height:566,clientWidth:1033,clientHeight:566,isConnected:true,hidden:false,
    getContext(type){assert.equal(type,'webgl2');count.getContext++;return gl;},getClientRects(){return [1];}};
const stage={inert:false,querySelector(sel){if(sel==='canvas')return canvas;if(sel==='.palace-loading')return {hidden:true};return null;}};
const root={dataset:{wedgeRender:JSON.stringify({profile:'balanced',calls:333}),get wedgeAudit(){count.auditReads++;return undefined;}}};
const selectors={'.palace-stage':stage,'[data-wedge-render]':root,'.palace-status':{textContent:'Ready'},'.palace-command-enter':{disabled:false},'[data-world-status]':{textContent:'Guest'}};
const listeners={};
global.window={btsBalancedLosses:0,addEventListener(type,fn,options){listeners[type]={fn,options};}};
global.document={hidden:false,visibilityState:'visible',querySelector(sel){return selectors[sel]??null;},querySelectorAll(){return [];}};
global.location={href:'http://127.0.0.1:4321/simulations/crystal-palace/'};
global.localStorage={getItem(){return null;}};
global.innerWidth=1100;global.innerHeight=800;global.devicePixelRatio=1;
global.getComputedStyle=()=>({visibility:'visible',display:'block'});
global.requestAnimationFrame=()=>{count.frames++;throw Error('must not request frame');};
global.performance={now:()=>22,timeOrigin:10,getEntriesByType:()=>[{name:'http://127.0.0.1:4321/models/crystal-palace-vr/palace-detail.glb',initiatorType:'fetch',startTime:1,duration:2,responseStart:1,responseEnd:3,transferSize:100,encodedBodySize:99,decodedBodySize:250,responseStatus:200}]};
eval(EVENTS);assert.equal(listeners.webglcontextlost.options.passive,true);
const old=eval(ORIGINAL),changed=eval(PROJECTED),key='raw';
const a=old(key),b=changed(key),passive=b.__balancedPassive;delete b.__balancedPassive;
assert.deepEqual(a,b);assert.equal(count.getContext,2);assert.equal(count.getParameter,6);
assert.equal(count.getContextAttributes,1);assert.equal(count.auditReads,2);assert.equal(passive.requiredAssets['palace-detail.glb'].decoded,250);
const c=changed(key);delete c.__balancedPassive;assert.deepEqual(a,c);assert.equal(count.getParameter,6);
lost=true;window.btsBalancedLosses=1;
listeners.webglcontextlost.fn({isTrusted:true,type:'webglcontextlost',timeStamp:33,target:{matches:()=>true,tagName:'CANVAS'},statusMessage:'lost'});
const d=old(key),e=changed(key),trace=e.__balancedPassive;delete e.__balancedPassive;
assert.deepEqual(d,e);assert.equal(trace.glEvents.total,1);assert.equal(trace.glEvents.events[0].trusted,true);
assert.equal(count.getContext,5);assert.equal(count.getParameter,6);assert.equal(count.auditReads,5);assert.equal(count.frames,0);
console.log('Synthetic JS sample equivalence, one existing context lookup per sample, original audit before passive descriptor reads, bounded passive metadata and trusted loss listener: PASS');
"""
        prefix='const ORIGINAL='+json.dumps(src)+',PROJECTED='+json.dumps(diag)+',EVENTS='+json.dumps(GL_EVENTS)+';\n'
        r=subprocess.run(['node','-'],input=prefix+js,text=True,capture_output=True)
        self.assertEqual(r.returncode,0,r.stdout+r.stderr);print(r.stdout.strip())

if __name__=='__main__':
    if SOURCE is None:raise SystemExit('original source path needed')
    unittest.main()
