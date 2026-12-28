"""Exact QA-only source projection, never installed in public or dist.
Frozen Node fixture source remains byte-exact; append separately named
browser lexical entrances and replace only test-helper pinned-byte I/O.
"""
from pathlib import Path
import hashlib
import re

FIXTURE = "tests/browser-fixtures/08-02-12-01"
BASE = "public/equipment-prototypes/08-02/current/"
AUTH = "../../../../" + FIXTURE + "/browser-authority.mjs"
FROZEN = {
 BASE+"native-rig.mjs":("ac7155680ea5f105d19c79a05e758fbd620a9b39","186f919801cfa481c18ef8d60d6ccb8cf577f021fb4a1dab8d37b7993ed86c09"),
 BASE+"stereo-receiver-rig.mjs":("fbbe772dcf1420fb72d0a54f84118a5fb905e450","1820aba1dfa5460bd69ed2a06c8e5f4bf18ba24dc58aae07acc1dbc31f6a7759"),
 BASE+"workpiece-source-ownership.mjs":("bb4349c945b26d07302ce0ae11d50cd687d6be3e","cd5795fd169fa17ec7d58b5c84ed6884d620d7e11a354c64f39d9eaa4cc57ab1"),
 BASE+"workpiece-geometry.mjs":("e3b8e7822bc93b79215cf3d308fac99aa8a3135f","47c53a520fad129f5cdf45b81d4631ee5b2f0c89a768e950524d894c52536583"),
 BASE+"stereo-receiver-display.mjs":("7985b1c0c3cfc3060c3974d037381f947f33e523","6acb33fc34facf2a625c54ad738c18c7c2e54cffd554545eec92459881ff2186"),
 BASE+"workpiece-inspection-visual.mjs":("2f07039be6abfef53b81a727ca579cd292def60b","32ef8abb2cbccd2d331ed0730d8a1853eedd5bcdbcbcd001c96dc2ecdb674123"),
 BASE+"station-custody-live-codec.mjs":("f9565209f1107ee6e375f3ca015f96cc48bc27d7","13979b4e8d5890af108233140b72d5c8f4d065f47aea821fcfcd17a1d802dd34"),
 "tests/helpers/workpiece-carrier-candidate.mjs":("f07ec68aea4c89c82555ae15baa755dd11837441","a848999f11f0740efad678d8eba4050a6bffc09cefb12364b612c21d4c33c1ee"),
 "tests/helpers/workpiece-carrier-visual.mjs":("afcf9779c5daf8b1c857955c78ec3909f967c4f3","ab4c82ef8f6358c2fb6beff3cbd9e38b7b265cd0e4fd5eccdf30ead0ed96ec34"),
}
V12_PATH="tests/browser-fixtures/12-01/native-mechanics.mjs"
V12_SHA="063ccc1a12d8bc1e0aad36212f6ecc5fb7800acc7cb1bb23bd56511ed5a8a60b"
def sha(b):return hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def replace(s,old,new,changes,count=1):
    assert s.count(old)==count,(old,s.count(old),count)
    changes.append({"old":old,"new":new,"count":count})
    return s.replace(old,new)
def read_inputs(root):
    out={}
    for path,(g,h) in FROZEN.items():
        b=(root/FIXTURE/"frozen"/path).read_bytes()
        assert git(b)==g and sha(b)==h,(path,"frozen source changed")
        out[path]=b.decode("utf8")
    return out
def native_projection(original):
    # Append a new distinct browser-only function to the exact lexical owner
    # module. Never edit/remove/enable either original Node-only entrance.
    start="export async function createDisposableNativeSourceTransferFixture(rig,mountedRaw){"
    assert original.count(start)==1
    before,tail=original.split(start)
    frozen_func=start+tail
    assert frozen_func.rstrip().endswith("}")
    # Only the explicit private Node fixture constructor is projected into a
    # new browser entrance. All mechanics, candidate, path, compare/readback
    # and source lifetime methods are the same reviewed original function.
    c=[];s=frozen_func
    old="""export async function createDisposableNativeSourceTransferFixture(rig,mountedRaw){
 if(typeof globalThis.window!=='undefined'||globalThis.process?.release?.name!=='node'||!globalThis.process?.env?.NODE_TEST_CONTEXT)
  throw Error('Disposable native visual transfer is available only in the Node test runner.');
 await import('node:worker_threads');
 const owner=sourceVisualOwners.get(rig),locks=globalThis.navigator?.locks;
 if(!owner?.available()||typeof locks?.request!=='function'||typeof mountedRaw!=='string')throw Error('Require genuine fresh native rig and private fixture source.');"""
    new="""export async function createBrowserFixtureNativeSourceTransfer(rig,mountedRaw,qaBinding){
 const owner=sourceVisualOwners.get(rig),bound=claimBrowserSourceBinding(qaBinding,rig),locks=bound.locks;
 if(!owner?.available()||typeof locks?.request!=='function'||typeof mountedRaw!=='string')throw Error('Require genuine fresh native rig and private browser fixture source.');"""
    s=replace(s,old,new,c)
    # Replace only the copied Node fixture memory adapter with actual
    # Storage methods under the genuine exact callback and one-use token.
    old=""" const lease=await api.acquireEditorLease(locks,api.STORAGE_KEY);
 if(!lease.held())throw Error('Actual fixture editor lock unavailable.');
 let raw=mountedRaw,reads=0,attempts=0,writes=0,externalChanges=0,closed=false,committing=false,fault=null,nestedTicket=null,nestedResult=null,readFault=false;"""
    new=""" const lease=await api.acquireEditorLease(locks,api.STORAGE_KEY);
 if(!lease.held())throw Error('Actual browser fixture editor lock unavailable.');
 try{bound.attachLease(lease);await bound.seed(mountedRaw);}catch(e){bound.retire('seed-failure');lease.release();throw e;}
 const ownerCurrent=()=>lease.held()&&bound.current(),rawNow=()=>bound.read();
 let reads=0,attempts=0,writes=0,closed=false,committing=false;"""
    s=replace(s,old,new,c)
    # Avoid changing base Current predicate's lease definition: apply
    # exact replacements only to copied guard occurrences outside initial.
    originals={
        " const store=api.createSessionStore(storage,api.STORAGE_KEY,lease.held),":" const store=api.createSessionStore(storage,api.STORAGE_KEY,ownerCurrent),",
        "if(!lease.held()||raw!==mountedRaw||!store.isCurrent())":"if(!ownerCurrent()||rawNow()!==mountedRaw||!store.isCurrent())",
        "||!lease.held()||!store.isCurrent()":"||!ownerCurrent()||!store.isCurrent()",
        "await createDisposableSourceVisualPermit()":"await createBrowserFixtureVisualPermit(qaBinding,rig)",
        "const retireSource=()=>{sourceRetired=true;lease.release();};":"const retireSource=()=>{sourceRetired=true;bound.retire('source-fixture-retired');lease.release();};",
        "const literalCurrent=()=>!closed&&!sourceRetired&&lease.held()&&":"const literalCurrent=()=>!closed&&!sourceRetired&&ownerCurrent()&&",
        "writes===0&&raw===mountedRaw":"writes===0&&rawNow()===mountedRaw",
        "&&raw===carrierWrittenLiteral":"&&rawNow()===carrierWrittenLiteral",
        "&&raw===preparedState.raw&&lease.held();":"&&rawNow()===preparedState.raw&&ownerCurrent();",
        "const {openDisposableStereoCarrierScope}=await import('./stereo-receiver-rig.mjs');":"const {openBrowserFixtureStereoCarrierScope}=await import('./stereo-receiver-rig.mjs');",
        "receiverScope=openDisposableStereoCarrierScope(receiverRig,receiverToken,auth,receiverProof);":"receiverScope=openBrowserFixtureStereoCarrierScope(qaBinding,receiverRig,receiverToken,auth,receiverProof);",
        "if(raw!==preparedState.raw)":"if(rawNow()!==preparedState.raw)",
        "priorLiteralRetained:raw===mountedRaw":"priorLiteralRetained:rawNow()===mountedRaw",
    }
    for a,b in originals.items():
        n=s.count(a);assert n>0,a
        # Known counts pinned by exact frozen source fingerprint. Record each.
        s=replace(s,a,b,c,n)
    storage_start=s.index(" const storage={\n")
    storage_end=s.index(" const store=api.",storage_start)
    old=s[storage_start:storage_end]
    assert "raw=next;writes++;" in old and "Injected private fixture quota refusal." in old
    new=""" const storage={
  getItem(key){if(key!==api.STORAGE_KEY)throw Error('Wrong private browser fixture key.');reads++;return rawNow();},
  setItem(key,next){
   if(key!==api.STORAGE_KEY||typeof next!=='string')throw Error('Wrong private browser fixture key/value.');
   attempts++;bound.write(next);writes++;
  }
 };
"""
    s=replace(s,old,new,c)
    s=replace(s,"retainedLiteral:raw","retainedLiteral:rawNow()",c,s.count("retainedLiteral:raw"))
    # Exact private candidate preflight must authorize the single real
    # Remove write AFTER replay and BEFORE synchronous applyDurably.
    s=replace(s,"   const result=api.applyDurably(start,{type:'mount',now:10000001},store);",
      "   if(!ownerCurrent()||!bound.authorizeRemoval(p.expectedRaw))return refuse('ACTUAL_SOURCE_REMOVE_INTENT_REFUSED');\n   const result=api.applyDurably(start,{type:'mount',now:10000001},store);",c)
    s=replace(s,"if(!result.ok||observed!==p.expectedRaw||writes!==priorWrites+1||",
      "if(!result.ok||!ownerCurrent()||observed!==p.expectedRaw||writes!==priorWrites+1||",c)
    s=replace(s,"try{owner.afterWrittenRemoval(result.session.device);}",
      "try{owner.afterWrittenRemoval(result.session.device);if(!bound.confirmRemoval(p.expectedRaw)||!ownerCurrent())throw Error('Actual browser source changed after exact write/scene application.');}",c)
    s=replace(s,"try{owner.releaseTraveler();}finally{lease.release();}",
      "try{owner.releaseTraveler();}finally{bound.retire('explicit-browser-fixture-close');lease.release();}",c)
    # Node memory fault injection and detached old borrow API remain in the
    # unchanged original function, not in the new browser facade. Stage A
    # exposes only the known repaired candidate path, never return/remount.
    i=s.index(" const facade=freeze({scope:SOURCE_VISUAL_SCOPE")
    suffix=s[i:]
    assert "replaceLiteralForTest(value)" in suffix and "sourceFixtureReceivers.set(facade" in suffix
    new=""" return freeze({scope:SOURCE_VISUAL_SCOPE,fixtureOnly:true,prepareCandidateCarrierIllustration,settleCarrierSourceIllustration,startCarrierIllustration,startCandidateSeatIllustration,stepCarrierIllustration,prepareRemoval,commit,close,
  raw:()=>rawNow(),stats:()=>freeze({reads,attempts,writes,sourceRetired,leaseObservedActive:ownerCurrent(),productionMutationAvailable:false}),
  report:owner.report,visual:owner.visual});
}
"""
    s=replace(s,suffix,new,c)
    assert not re.search(r"(?<![.\w])raw(?![\w:])(?=\s*[=;},)])",s), "Unknown standalone shadow raw"
    assert "node:worker_threads" not in s and "NODE_TEST_CONTEXT" not in s
    assert "bound.write(next)" in s and "bound.authorizeRemoval(p.expectedRaw)" in s
    # Inverse exact transformation for review; original function remains
    # unmodified in the first module bytes even before inverse.
    recovered=s
    for row in reversed(c):
        assert recovered.count(row["new"])==row["count"],row["new"][:160]
        recovered=recovered.replace(row["new"],row["old"])
    assert recovered==frozen_func
    extra="\n// Test-only lexical extension: original Node functions above remain exact.\n"+f"import {{claimBrowserSourceBinding}} from '{AUTH}';\nimport {{createBrowserFixtureVisualPermit}} from './workpiece-source-ownership.mjs';\n"+s
    return original+extra,{"kind":"append-explicit-browser-constructor","originalFunctionSha256":sha(frozen_func.encode()),"clonedFunctionSha256":sha(s.encode()),"changes":c,"originalPrefixExact":True,"inverseExact":True}
def ownership_projection(s):
    extra=f"""
// QA-only separate lexical browser entrance. Original Node guard unchanged.
import {{admitBrowserVisualPermit}} from '{AUTH}';
export function createBrowserFixtureVisualPermit(qaBinding,rig){{
 if(!admitBrowserVisualPermit(qaBinding,rig))throw Error('Require private current actual browser fixture owner.');
 const permit=Object.freeze({{kind:'private-disposable-browser-visual'}});localPermits.add(permit);return permit;
}}
"""
    return s+extra,{"kind":"append-lexical-visual-permit","originalPrefixExact":True}
def receiver_projection(s):
    extra=f"""
// QA-only separate lexical browser entrance. Original Node guard unchanged.
import {{admitBrowserReceiverScope}} from '{AUTH}';
export function openBrowserFixtureStereoCarrierScope(qaBinding,rig,owner,sourceScope,proof){{
 if(!admitBrowserReceiverScope(qaBinding,rig,owner))return null;
 return carrierReceiverOwners.get(rig)?.(owner,sourceScope,proof)??null;
}}
"""
    return s+extra,{"kind":"append-lexical-receiver-scope","originalPrefixExact":True}
def candidate_projection(original):
    # Precisely replace pinned synchronous Node byte I/O with once verified
    # real allowlisted bytes. Keep all geometric and fit functions intact.
    c=[];s=replace(original,"import {readFileSync} from 'node:fs';\nimport {createHash} from 'node:crypto';\n","",c)
    s=replace(s,"const sha=b=>createHash('sha256').update(b).digest('hex');",
      """const verifiedInputs=new Map();
const decoder=new TextDecoder('utf-8',{fatal:true});
for(const [path,expected] of Object.entries(pinned)){
 const url=new URL('../../'+path,import.meta.url),response=await fetch(url.href,{credentials:'omit',cache:'no-store',redirect:'error'});
 need(response.ok&&response.url===url.href,'Exact isolated room source unavailable: '+path);
 const bytes=new Uint8Array(await response.arrayBuffer());
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 need(sha===expected,'Pinned room asset/source changed: '+path);verifiedInputs.set(path,bytes.slice());
}""",c)
    s=replace(s,"const read=path=>{const bytes=readFileSync(new URL('../../'+path,import.meta.url));need(sha(bytes)===pinned[path],'Pinned room asset/source changed: '+path);return bytes;};\nconst json=path=>JSON.parse(read(path).toString('utf8'));",
      """const read=path=>{need(verifiedInputs.has(path),'Unknown isolated room source: '+path);return verifiedInputs.get(path).slice();};
const json=path=>JSON.parse(decoder.decode(read(path)));""",c)
    s=replace(s,"const mesh=read('public/models/crystal-palace-vr/machines-grab.glb');need(mesh.readUInt32LE(0)===0x46546c67&&mesh.readUInt32LE(4)===2&&mesh.readUInt32LE(8)===mesh.length&&mesh.readUInt32LE(16)===0x4e4f534a,'Actual GLB header changed.');\n const meta=JSON.parse(mesh.subarray(20,20+mesh.readUInt32LE(12)).toString('utf8'));",
      """const mesh=read('public/models/crystal-palace-vr/machines-grab.glb'),view=new DataView(mesh.buffer,mesh.byteOffset,mesh.byteLength);need(view.getUint32(0,true)===0x46546c67&&view.getUint32(4,true)===2&&view.getUint32(8,true)===mesh.length&&view.getUint32(16,true)===0x4e4f534a,'Actual GLB header changed.');
 const meta=JSON.parse(decoder.decode(mesh.subarray(20,20+view.getUint32(12,true))));""",c)
    assert "node:fs" not in s and "node:crypto" not in s
    # All path/geometry code starts at loadRepairedCarrierLayout and is exact.
    marker='export function loadRepairedCarrierLayout()'
    assert s[s.index(marker):]==original[original.index(marker):]
    recovered=s
    for row in reversed(c):
        if row["new"]=="":
            # The two imports sat after the exact frozen four-line header;
            # restore them at the next unchanged import.
            at="import * as T from 'three';"
            assert recovered.count(at)==1
            recovered=recovered.replace(at,row["old"]+at,1)
        else:
            assert recovered.count(row["new"])==row["count"]
            recovered=recovered.replace(row["new"],row["old"])
    assert recovered==original
    return s,{"kind":"browser-pinned-byte-io-only","changes":c,"geometrySuffixExact":True,"inverseExact":True}
def visual_projection(original):
    # Browser-only byte adapter over exact stock, non-shared buffer views.
    # Node Buffer.from(buffer,offset,length) is a view; Buffer.from(view)
    # copies. Preserve both semantics and exact full-byte equality.
    old="""function arrayView(a){need(ArrayBuffer.isView(a)&&!Object.hasOwn(a,'buffer')&&!Object.hasOwn(a,'byteOffset')&&!Object.hasOwn(a,'byteLength')&&!Object.hasOwn(a,'length')&&!(a.buffer instanceof SharedArrayBuffer),'Unsupported local carrier buffer.');return Buffer.from(a.buffer,a.byteOffset,a.byteLength);}"""
    new="""function arrayView(a){
 need(ArrayBuffer.isView(a)&&!Object.hasOwn(a,'buffer')&&!Object.hasOwn(a,'byteOffset')&&!Object.hasOwn(a,'byteLength')&&!Object.hasOwn(a,'length'),'Unsupported local carrier buffer.');
 // Read actual view slots, not overridable inherited property accessors.
 // The ordinary browser need not expose a shared-buffer constructor.
 const viewProto=Object.getPrototypeOf(a)===DataView.prototype?DataView.prototype:Object.getPrototypeOf(Uint8Array.prototype);
 const read=k=>Reflect.apply(Object.getOwnPropertyDescriptor(viewProto,k).get,a,[]);
 const backing=read('buffer'),offset=read('byteOffset'),length=read('byteLength');
 need(Object.getPrototypeOf(backing)===ArrayBuffer.prototype,'Unsupported local carrier backing buffer.');
 const bytes=Reflect.apply(Object.getOwnPropertyDescriptor(ArrayBuffer.prototype,'byteLength').get,backing,[]);
 need(Number.isSafeInteger(bytes)&&Number.isSafeInteger(offset)&&Number.isSafeInteger(length)&&offset>=0&&length>=0&&offset<=bytes&&length<=bytes-offset,'Unsupported local carrier byte window.');
 return new Uint8Array(backing,offset,length);
}"""
    c=[];s=replace(original,old,new,c)
    s=replace(s,"bytes:Buffer.from(arrayView(q.arr))","bytes:new Uint8Array(arrayView(q.arr))",c)
    old="""function attrCurrent(r){try{
 const q=attributeStampWithoutCopy(r.a);return q.owner===r.owner&&q.arr===r.arr&&q.range===r.range&&same(q.format,r.format)&&arrayView(q.arr).equals(r.bytes);"""
    new="""function equalCarrierBytes(a,b){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;}
function attrCurrent(r){try{
 const q=attributeStampWithoutCopy(r.a);return q.owner===r.owner&&q.arr===r.arr&&q.range===r.range&&same(q.format,r.format)&&equalCarrierBytes(arrayView(q.arr),r.bytes);"""
    s=replace(s,old,new,c)
    assert "Buffer.from" not in s and ".equals(r.bytes)" not in s and "SharedArrayBuffer" not in s
    recovered=s
    for row in reversed(c):
        assert recovered.count(row["new"])==row["count"]
        recovered=recovered.replace(row["new"],row["old"])
    assert recovered==original
    return s,{"kind":"browser-exact-visual-byte-view-copy-equality-only","changes":c,"inverseExact":True}
def project(root):
    inputs=read_inputs(root)
    projections={};manifest={}
    for path,s in inputs.items():
        if path==BASE+"native-rig.mjs":out,info=native_projection(s)
        elif path==BASE+"workpiece-source-ownership.mjs":out,info=ownership_projection(s)
        elif path==BASE+"stereo-receiver-rig.mjs":out,info=receiver_projection(s)
        elif path=="tests/helpers/workpiece-carrier-candidate.mjs":out,info=candidate_projection(s)
        elif path=="tests/helpers/workpiece-carrier-visual.mjs":out,info=visual_projection(s)
        else:out,info=s,{"kind":"unchanged-exact-source"}
        b=out.encode("utf8");projections[path]=b;manifest[path]={"sourceSha256":sha(s.encode()),"projectedSha256":sha(b),"bytes":len(b),**info}
    # Import the already verified actual V12 ray functions as a utility
    # module, never execute its standalone main/second renderer.
    b=(root/V12_PATH).read_bytes();assert sha(b)==V12_SHA
    marker=b"async function main(){"
    assert b.count(marker)==1
    utility=b.split(marker)[0]
    assert b"export function currentSourceRay" in utility and b"export function hiddenIrisPoint" in utility and b"new T.WebGLRenderer" not in utility
    path="tests/browser-fixtures/12-01/actual-source-ray-utilities.mjs"
    projections[path]=utility;manifest[path]={"kind":"exact-v12-read-only-utility-prefix","sourceSha256":sha(b),"projectedSha256":sha(utility),"bytes":len(utility),"standaloneMainNotIncluded":True}
    return projections,manifest
