"""Reversible exact disposable QA-only audit projection; no product/ref changes."""
import argparse,ast,hashlib,json,pathlib,sys
ROUTE='src/lib/crystal-palace/native-wedge-route.js'
PALACE='src/lib/crystal-palace/palace-vr.js'
HELPER='src/lib/crystal-palace/native-controller-positive-observe.mjs'
ORIGINAL='scripts/equipment-models/08-02/test-palace-native-xr.py'
SOURCES={ROUTE:('9ca5423c83a6d5015d4b0ce15d49a428ee05fea0','cfe1f5ca66d7c3c66231e134138bbf745ee8bf20676285a0fa0cae99accdaa42'),
         PALACE:('fbde7e221abc6351606037fa3b65bc20a134be05','d15b273512c9665976e37f270574027739f6656e6f305d55f3d8dbb15933f65a'),
         ORIGINAL:('19203d3cc97cd2428dacc4af34b3006018c2d0b8','536ea57d827da941fc4eeb69491167d3d71654951298d20f7c2cf89e57a53866')}
def sha(b):return hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def exact(b,a,c):
 if b.count(a)!=1:raise ValueError(f'expected exactly one seam {a[:80]!r}')
 return b.replace(a,c,1)
SEAMS={
 ROUTE:[
 (b"import {Box3,Matrix4,Raycaster,Vector3} from 'three';",b"import {Box3,Matrix4,Raycaster,Vector3} from 'three';\nimport {makeControllerObserver} from './native-controller-positive-observe.mjs';"),
 (b"  let current=null,token=null,handle=null,mode=null,context=null,operating=false,suspended=false,seq=0,notice='';",b"  let current=null,token=null,handle=null,mode=null,context=null,operating=false,suspended=false,seq=0,notice='';\n  const positiveParams=new URLSearchParams(typeof location==='undefined'?'':location.search);\n  const positiveObserver=positiveParams.get('wedgeControllerPositiveQA')==='1'&&positiveParams.get('wedgeQA')==='1'&&positiveParams.get('wedgeXRQA')==='1'&&positiveParams.get('wedgePlacement')==='installed'?makeControllerObserver():null;"),
 (b"    const result={},dragTargets={},opticalDragTargets={},worldRays={};",b"    const result={},dragTargets={},opticalDragTargets={},worldRays={};\n    let positiveMouse=null;"),
 (b"        worldRays[key]={origin:ray.ray.origin.toArray(),direction:ray.ray.direction.toArray(),surface:hit.action.surface??null};",b"        worldRays[key]={origin:ray.ray.origin.toArray(),direction:ray.ray.direction.toArray(),surface:hit.action.surface??null};\n        if(positiveObserver&&key==='mouse')positiveMouse={ray,action:hit.action};"),
 (b"    return {controls:result,dragTargets,opticalDragTargets,worldRays,sourceTagView:sourceTagView(camera,eye,occluders),\n      custody:report(),pose,ready:!!handle.anchor.visible};",b"    const original={controls:result,dragTargets,opticalDragTargets,worldRays,sourceTagView:sourceTagView(camera,eye,occluders),\n      custody:report(),pose,ready:!!handle.anchor.visible};\n    if(positiveObserver){\n      try{original.controllerPositive=positiveObserver({handle,current,token,run:original.custody?.couponSession,pose,...(positiveMouse??{})});}\n      catch(e){original.controllerPositive={error:String(e?.message??e)};}\n    }\n    return original;")],
 PALACE:[
 (b"import {createNativeWedgeXRInput} from './native-wedge-xr-input.js';",b"import {createNativeWedgeXRInput} from './native-wedge-xr-input.js';\nimport {referenceDrag} from './native-controller-positive-observe.mjs';"),
 (b"            q.sessionVisible=renderer.xr.getSession()?.visibilityState==='visible';",b"            q.sessionVisible=renderer.xr.getSession()?.visibilityState==='visible';\n            if(q.controllerPositive?.observedDrag){\n              try{q.controllerPositive.reference=referenceDrag(q.controllerPositive.observedDrag,rig.matrixWorld,inv);}\n              catch(e){q.controllerPositive.referenceError=String(e?.message??e);}\n            }")]
}
def project(path,b):
 if (git(b),sha(b))!=SOURCES[path]:raise ValueError('wrong exact frozen input '+path)
 z=b
 for a,c in SEAMS[path]:z=exact(z,a,c)
 if restore(path,z)!=b:raise ValueError('projection inverse failed')
 return z
def restore(path,b):
 z=b
 for a,c in reversed(SEAMS[path]):z=exact(z,c,a)
 if (git(z),sha(z))!=SOURCES[path]:raise ValueError('wrong exact restored bytes '+path)
 return z
def harness(src,body):
 if (git(src),sha(src))!=SOURCES[ORIGINAL]:raise ValueError('wrong frozen original XR harness')
 boundary=b'with sync_playwright() as pw:\n'
 if src.count(boundary)!=1:raise ValueError('nonunique original entry')
 prefix=src.split(boundary)[0]
 old=b'/simulations/crystal-palace/?route=bond&stop=4&graphics=fast&wedgeQA=1&wedgeXRQA=1'
 new=b'/simulations/crystal-palace/?route=bond&stop=4&graphics=fast&wedgePlacement=installed&wedgeQA=1&wedgeXRQA=1&wedgeControllerPositiveQA=1'
 altered=exact(prefix,old,new)
 if exact(altered,new,old)!=prefix or not body.startswith(boundary):raise ValueError('harness reuse boundary')
 full=altered+body;ast.parse(full)
 return full,prefix
# Values frozen after pure/source tests; exact gate prevents future drift.
PINS={'src/lib/crystal-palace/native-wedge-route.js': {'git': 'c52db347f814b7f0da9b0f7d3bd4c31612a985b6', 'sha256': 'da6754171e8702ab4ff3e0dc51d92ffe8dc8b444d93d38a935df8ae4206b124f', 'bytes': 50025}, 'src/lib/crystal-palace/palace-vr.js': {'git': 'ec25fa363253f12956990dfa884f2b9c51ccb522', 'sha256': 'ee0cfe5b8580a2f8a99c74add27b7bbe3439e45e0093919ca4fb43e9b86dbdf8', 'bytes': 158753}, 'src/lib/crystal-palace/native-controller-positive-observe.mjs': {'git': 'ed3eac6a28d3e31518cf12485ab8a9f17c3ba20d', 'sha256': '56a1e28a6fc758f1d7d2c6dc18da0c77441de3f707926ff33063a53db48164ae', 'bytes': 7532}, 'positive-harness.py': {'git': '61fb46f25af458f357a464f98b78ec00e6b1e5de', 'sha256': 'b565ef076d8f0e06e8591f7e3c069527bde59ddd45ad7f24e9b6e37b0cdfb81b', 'bytes': 40872}}
def main():
 p=argparse.ArgumentParser();p.add_argument('--root',required=True);p.add_argument('--qa',required=True);p.add_argument('--out',required=True);p.add_argument('--mode',choices=['check','apply','restore'],required=True);a=p.parse_args()
 root=pathlib.Path(a.root);qa=pathlib.Path(a.qa);out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True)
 if a.mode=='restore':
  for name in SEAMS:
   f=root/name;original=restore(name,f.read_bytes());f.write_bytes(original)
  h=root/HELPER
  if h.read_bytes()!=(qa/'controller-observe.mjs').read_bytes():raise ValueError('temporary helper drift')
  h.unlink()
  (out/'restoration-proof.json').write_text(json.dumps({'restored':{n:{'git':git((root/n).read_bytes()),'sha256':sha((root/n).read_bytes())} for n in SEAMS},'removedTemporaryHelper':not h.exists()},indent=2));return
 helper=(qa/'controller-observe.mjs').read_bytes()
 full,prefix=harness((root/ORIGINAL).read_bytes(),(qa/'positive-body.py').read_bytes())
 files={name:project(name,(root/name).read_bytes()) for name in SEAMS}
 files[HELPER]=helper
 receipt={name:{'git':git(z),'sha256':sha(z),'bytes':len(z)} for name,z in files.items()}
 receipt['positive-harness.py']={'git':git(full),'sha256':sha(full),'bytes':len(full)}
 if PINS and receipt!=PINS:raise ValueError('projected bytes differ from freeze')
 (out/'positive-harness.py').write_bytes(full)
 (out/'projection-proof.json').write_text(json.dumps({'source':SOURCES,'qaProjection':receipt,'exactInverse':True,'seams':sum(map(len,SEAMS.values())),'originalHarnessPrefixSHA256':sha(prefix),'originalHarnessHelpersReused':True,'originalTestNotModified':True},indent=2))
 if a.mode=='apply':
  if (root/HELPER).exists():raise ValueError('unexpected helper path exists')
  for name,z in files.items():(root/name).write_bytes(z)
if __name__=='__main__':main()
