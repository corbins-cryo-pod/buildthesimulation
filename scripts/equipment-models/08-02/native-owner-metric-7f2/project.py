"""QA-only reversible projection for exact frozen 7f2. Never run on main.
This creates a temporary stock-derived build in the isolated CI checkout only.
"""
import argparse, hashlib, json, pathlib, subprocess
ROOT=pathlib.Path(__file__).resolve().parent
HOST='src/lib/crystal-palace/native-wedge-host.js'
PAL='src/lib/crystal-palace/palace-vr.js'
MODULE='src/lib/crystal-palace/__qa-native-metric-review.mjs'
HEAD='7f2b0e034d6d07bc640d8a1397847e7ef7a4bb18'
TREE='156e27f384a2de900cb7fe9037165d055ab94f33'
PINS={
 HOST:'38d05387b6a01faf6f21afdccd444ac19d8be4de',
 PAL:'fbde7e221abc6351606037fa3b65bc20a134be05',
 'src/lib/crystal-palace/working-detail.js':'2ce508cef57b6786511416496218a93ce1c81ed4',
 'src/lib/crystal-palace/native-wedge-route.js':'9ca5423c83a6d5015d4b0ce15d49a428ee05fea0',
 'src/lib/crystal-palace/native-reference-desktop.js':'11fdfff4b6b6768e9c9ff0ec198a83cf58712c2c',
 'src/lib/crystal-palace/culture/room.js':'98c2946c9c1d8e7ebcd2ceb3de4b95dea1ae1848',
 'src/lib/crystal-palace/assembly/wedge-native-layout.js':'42aa966e7a2cb6c7e016cc2b6516b630919187d7',
 'scripts/equipment-models/08-02/test-palace-active-reference.py':'acaf36b0ffb73a4426be4cce647d6a9986eb1792',
 'public/equipment-prototypes/08-02/current/model-asset.mjs':'aa9a748a5e9d48dcbae8be3580dd515c6b8ebc9d',
}
SOURCE='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c'
REVIEW_SHA='7c5578723b4c894df95bb3d69a45c44556a59e3e367e7779ac62d066f73cbfd8'
OLD_HOST=b'    return {native:true,anchor,group,rig,bounds,pickBounds,place,acquire,releaseOwner,advance,'
NEW_HOST=b"""    // Test-only read; closure identities never exposed to the external API.
    function nativeMetricOwner(){
      try{
        const c=claim,s=session,l=lease,j=journal,o=owner,f=installed;
        const stable=()=>c&&s&&l&&j&&o&&f&&claim===c&&session===s&&lease===l&&journal===j&&owner===o&&installed===f&&
          c.mode==='coupon'&&c.placement?.placementMode==='installed-owner'&&referenceBlock===null&&!referenceStorageRetired&&!j.recoveryBlocked&&
          readonly===false&&l.held()===true&&j.isCurrent()&&rig.root===group&&anchor.visible===true&&
          virtualSourceCurrent(o,c.placement,l);
        if(!stable())return null;
        const q=observeGeometry(c.placement);
        if(q.reason||!q.g||!stable())return null;
        const d=s.device,p=j.programBank();
        if(!p||!stable())return null;
        return {owner:o,claim:c,session:s,lease:l,journal:j,installed:f,group,anchor,
          source:api.asset.MODEL_SHA256,placement:{mode:c.placement.placementMode,row:[...c.placement.row],tableId:c.placement.operator?.tableId??null},
          matrix:q.g.elements.slice(),revision:d.assembly.revision,accepted:d.assembly.bonds.length,bankRevision:p.revision};
      }catch{return null;}
    }
    return {nativeMetricOwner,native:true,anchor,group,rig,bounds,pickBounds,place,acquire,releaseOwner,advance,"""
OLD_PAL=b'  let housingView=null;\n  const inspectInstrument=createInstrumentInspection();'
NEW_PAL=b"""  let housingView=null;
  const nativeMetricReview=createNativeMetricReview({T:THREE,renderer,scene,canvas,
    enabled:desktopReferenceEvidenceURL(location.href,'wedgeReferenceQA'),
    owner:()=>{const h=workingDetail?.get('08-02');return h?.native===true&&h.rig.root===h.group?h.nativeMetricOwner():null;},
    eligible:()=>referenceQAOuterClear()&&!referenceQA?.fixture&&!virtualQA&&!cinematic&&!housingView&&!referencePanel.isOpen});
  if(nativeMetricReview){
    Object.defineProperty(root,'nativeMetricQA',{value:Object.freeze({request:nativeMetricReview.request,release:nativeMetricReview.release,read:nativeMetricReview.read}),configurable:true});
    abort.signal.addEventListener('abort',()=>{nativeMetricReview.dispose();delete root.nativeMetricQA;},{once:true});
  }
  const inspectInstrument=createInstrumentInspection();"""
OLD_DRAW=b'    else renderer.render(scene,camera);\n  }\n  if (firstParams.get('
NEW_DRAW=b"""    else if(nativeMetricReview)nativeMetricReview.draw(camera,selected=>renderer.render(scene,selected));
    else renderer.render(scene,camera);
  }
  if (firstParams.get("""
PREFIX=b"import {createNativeMetricReview} from './__qa-native-metric-review.mjs';\n"
def sha(d):return hashlib.sha256(d).hexdigest()
def gitblob(d):return hashlib.sha1(b'blob '+str(len(d)).encode()+b'\0'+d).hexdigest()
def git(root,*args):return subprocess.check_output(['git','-C',str(root),*args],text=True).strip()
def one(d,a,b):
 if d.count(a)!=1:raise ValueError('nonunique source seam')
 x=d.replace(a,b,1)
 if x.count(b)!=1 or x.replace(b,a,1)!=d:raise ValueError('nonreversible source seam')
 return x
def plan(root,review):
 pinned=(ROOT/'source-git-pins.json').read_bytes()
 if sha(pinned)!='43ea6b1fd06435050855f64f8030dcdc68a3eab7fe01ebecca990ece634b7d10':raise ValueError('complete immutable source-pin manifest mismatch')
 allpins=json.loads(pinned)
 if len(allpins)!=72 or any(allpins.get(p)!=h for p,h in PINS.items()):raise ValueError('incomplete source-pin manifest')
 original={}
 for p,h in allpins.items():
  d=(root/p).read_bytes()
  if gitblob(d)!=h:raise ValueError('immutable source mismatch '+p)
  original[p]=d
 if sha(review)!=REVIEW_SHA:raise ValueError('QA observer source mismatch')
 if (root/MODULE).exists():raise ValueError('already materialized or unexpected QA module')
 host=one(original[HOST],OLD_HOST,NEW_HOST)
 pal=PREFIX+one(one(original[PAL],OLD_PAL,NEW_PAL),OLD_DRAW,NEW_DRAW)
 if pal[len(PREFIX):].replace(NEW_DRAW,OLD_DRAW,1).replace(NEW_PAL,OLD_PAL,1)!=original[PAL]:raise ValueError('Palace projection did not invert')
 if gitblob(host)!='521de933c71e2075f3a6d2b8f9f871f12aa946ad' or sha(host)!='63dbcb356ade275dedc1f7b8b69be400f9752fb2a3e22f920406781c1c576666' or gitblob(pal)!='5342e8d67ec1402981b5d4d992696e151fc719a4' or sha(pal)!='8f2ca1d9fc28099f4ef76dfdd232e5e21b2aad3feac698b4d200496fc019d6e3':raise ValueError('projected source differs from independently computed expected bytes')
 return {HOST:host,PAL:pal,MODULE:review},original
def main():
 p=argparse.ArgumentParser();p.add_argument('--root',required=True);p.add_argument('--out',required=True);p.add_argument('--apply',action='store_true');a=p.parse_args()
 root=pathlib.Path(a.root).resolve();out=pathlib.Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
 if git(root,'rev-parse','HEAD')!=HEAD or git(root,'rev-parse','HEAD^{tree}')!=TREE or git(root,'status','--porcelain','--untracked-files=no'):raise ValueError('requires exact clean detached 7f2 product checkout')
 projected,original=plan(root,(ROOT/'review.mjs').read_bytes())
 manifest={p:{'before':None if p not in original else {'bytes':len(original[p]),'sha256':sha(original[p]),'gitBlob':gitblob(original[p])},'after':{'bytes':len(d),'sha256':sha(d),'gitBlob':gitblob(d)}} for p,d in projected.items()}
 (out/'projection.json').write_text(json.dumps(manifest,indent=2))
 if a.apply:
  for p,d in projected.items():(root/p).write_bytes(d)
  for p,d in projected.items():
   if (root/p).read_bytes()!=d:raise ValueError('projection readback mismatch '+p)
  if set(git(root,'diff','--name-only').splitlines())!={HOST,PAL}:raise ValueError('unexpected tracked changes')
if __name__=='__main__':main()
