"""Bounded exact native proof of current FL300 physical model/inspection.
No detached solver raster benchmark, no hardware/Quest/calibration claim.
"""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,zipfile
from collections import Counter
from PIL import Image
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/08-05/review/';ENTRY=ROOT+'index.html';DOC='flr-doc-model'
SOURCE='02657debf586d85ea441a552c1cef519a98583fb';SOURCE_TREE='e7c01f2336c49e323c34902d8c2a86ea3653b70a'
BRANCH='equipment/qa-08-05-fl300-physical-third-02657d';BASE='f61a565f8e28431fab814ec4996d48542cd3a3de'
PRIOR_RUN=53088050661;PRIOR_HEAD='9903bff688b7d660776024a082809e9c05c1cd92';PRIOR_BRANCH='equipment/qa-08-05-ficontec-third-6568a6'
PRIOR=json.loads('''{"jobs":{"capture (gl)":164392934558,"capture (narrow_390)":164392934701,"capture (narrow_320)":164392934713,"capture (viewport)":164392934758,"capture (lifecycle)":164392934759,"capture (integrity)":164392934781,"capture (consent)":164392934798,"capture (authority)":164392934818,"capture (focus)":164392934868,"capture (narrow_768)":164392934914,"capture (visual)":164392934922,"capture (pointer)":164392934951,"capture (normal)":164392935003,"strict-union":164394775985},"artifacts":{"ficontec-0805-narrow_390":[18381570531,24605197,"sha256:9f42f9bd3bfce6f0019083bd36959ada6e1c06578b343296d16a3014b5c1b66f"],"ficontec-0805-integrity":[18381370984,6523678,"sha256:62499b1242de9ab6d7e4511f5901b6c3196261dedbb653fbcfb3800b0018b130"],"ficontec-0805-normal":[18381171589,11888566,"sha256:033cb6375a8a6c468381d0bbbc46fbc485ee2dce835283a6967a8d4de88a9c57"],"ficontec-0805-viewport":[18381091650,6591036,"sha256:285c7ea930f47dae992715f5add08edc02e20e580ac7d269abb6795974375396"],"ficontec-0805-gl":[18381087611,6533705,"sha256:6a5b831cdbb1341c8e67ebec37b1bf3e59ffaac352b13e7e86da3d89ae5d10ae"],"ficontec-0805-pointer":[18381027627,12615645,"sha256:70283dccd21503e9534e217b493757a7414d1c6ca4f78ede12afd3c1a3f7d80d"],"ficontec-0805-authority":[18380897370,7085211,"sha256:744d4c70fd2ee8ab7b4bd18cdcdaa2b28afca5ac236f466ffe4fbd51c333dc97"],"ficontec-0805-consent":[18380764541,6609665,"sha256:4d4f38b8e5cbacbfc285a7f5c3235b945b7ebe0cfc57e26e9c119128ada89a86"],"ficontec-0805-narrow_768":[18380728015,28381971,"sha256:459758aecc2de0e65cb4d57cb5746e5d93607243e6b9ae3b62ddae6027137578"],"ficontec-0805-narrow_320":[18380722931,23489100,"sha256:2a7b207fb37e3adc45cc5e2d0a9c9ef2d69fd2c7c1a83056234599997c3a89af"],"ficontec-0805-visual":[18380373449,37736074,"sha256:7395eb445da49e000e4477432db2a4b8c59e5592fe0b48a4860de6c7bcc36049"],"ficontec-0805-focus":[18380373325,8026338,"sha256:82b66f33654ab905d5c158c0111c3d94ef0a756efd834e6dbacbf5ba6c85437a"],"ficontec-0805-lifecycle":[18380119553,7124079,"sha256:0d3e87ac52facaabd7d0603d55bb11ebf704b542c4a69a0e4ef7d8c998c099a3"],"ficontec-0805-strict-union":[18380784347,5428001,"sha256:828776aaec62772d7bf01d4444399b2784246164e1b1ba8fcb3929d015c93bb8"]},"unionSHA":"ee51cc80652ecb519cadb5327fb51cf59ef4607fdb50d892d7f2381aa58856c3","zipMembers":42}''')
SHA=lambda x:hashlib.sha256(x).hexdigest()
def need(x,m):
 if not x:raise AssertionError(m)
def read(p):return json.loads(pathlib.Path(p).read_text(),object_pairs_hook=unique_pairs)
def unique_pairs(rows):
 d={}
 for k,v in rows:need(k not in d,'exact unique JSON member');d[k]=v
 return d
def num(x):return type(x)in(int,float)and math.isfinite(x)
def ints(a,n=None):return isinstance(a,list)and(n is None or len(a)==n)and all(type(x)is int for x in a)
def near(a,b,e=1e-9):
 if num(a)and num(b):return abs(a-b)<=e
 if type(a)is list and type(b)is list:return len(a)==len(b)and all(near(x,y,e)for x,y in zip(a,b))
 if type(a)is dict and type(b)is dict:return a.keys()==b.keys()and all(near(a[k],b[k],e)for k in a)
 return type(a)is type(b)and a==b
def units(s):
 if s is None:return None
 b=s.encode('utf-16-le','surrogatepass');return [int.from_bytes(b[i:i+2],'little')for i in range(0,len(b),2)]
def oracle(args,v=None):
 return json.loads(subprocess.check_output(['node',str(HERE/'oracle.mjs'),*map(str,args)],input=None if v is None else json.dumps(v,separators=(',',':')).encode()))
def rect(r):
 return set(r)=={'x','y','width','height','right','bottom'}and all(num(x)for x in r.values())and r['width']>0 and r['height']>0 and near(r['right'],r['x']+r['width'])and near(r['bottom'],r['y']+r['height'])
def inside(a,b,eps=.02):return a['x']>=b['x']-eps and a['y']>=b['y']-eps and a['right']<=b['right']+eps and a['bottom']<=b['bottom']+eps
def srcpose(s):
 a=s['asset'];need(a in('enhanced','direct','history')and all(type(s[k])is bool for k in ('guardOpen','headApproach','carrierMoved')),'actual typed physical source pose')
 need((a!='enhanced'or not s['guardOpen'])and(a!='direct'or not s['carrierMoved'])and(a!='history'or not any(s[k]for k in ('guardOpen','headApproach','carrierMoved'))),'only valid source mode-specific local preview state')
 return [s['headApproach'],s['carrierMoved']if a=='enhanced'else s['guardOpen']]
def posekey(s):return ''.join(str(int(x))for x in srcpose(s))
def mat4(a,b):return [sum(a[k*4+r]*b[c*4+k]for k in range(4))for c in range(4)for r in range(4)]
I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
FIRST_FAILED_RUN=53102345093
FIRST_FAILED_HEAD='4e802ebdf455ba3ee7cfe846578c4eb64be035a1'
FIRST_FAILED_TREE='5674feb64256d9dc4e8421a6cbbe1ff85e853961'
FIRST_FAILED_BRANCH='equipment/qa-08-05-fl300-physical-first-02657d'
FIRST_FAILED_ROSTER={'jobs': 'd7b12f35fdeae43c39aa71c9685dcc6aa55d14f9dd97a864625bfc7f5158a335', 'artifacts': 'f9a7b7fdac26fba8663597ceffb8c3dfabc681f93cb65663f88b4d3ccbde90e3', 'archives': {'desktop': {'id': 18387071785, 'bytes': 1194, 'sha256': 'cd8c41c0ea192ec4b9f83d5f2ad8de2b5795655361c9c39746b9ec4854d4410b', 'members': {'artifact-inventory.json': 'a5ee2d2f27b1fe1f50c413287241ac8172261596808fac8aa562a84e19f0a611', 'first-natural-event.json': '4956248cb55b10fc6c8ceff80323c072aeb55729154d4343897c28392771e56a', 'runner.json': 'a75df0d65d2d3a3a8ebb11c7d7d82658a46568106426394bc5c0432188f84612'}}, 'narrow_768': {'id': 18387017072, 'bytes': 1200, 'sha256': '4cdcde85b1fcc8a1b81f4c76d2661b8d45628f58d7212a41487b1257ccef7f00', 'members': {'artifact-inventory.json': 'b765cf6eefb408c6428e918a90563df7ec8e9292f9a1b4ec27d3244f77eb21f4', 'first-natural-event.json': '4956248cb55b10fc6c8ceff80323c072aeb55729154d4343897c28392771e56a', 'runner.json': '34788f4cf6b949c5cccf0595a96ed5029d90996341bab378f934af49d0487ae8'}}, 'narrow_320': {'id': 18387410019, 'bytes': 1199, 'sha256': '07028c1de209a4f0f5a9678d6c3322dcb37f56b322fa18915288b62ea7c8e5ef', 'members': {'artifact-inventory.json': '9b024495d0ae9662715025128b318697331e9eb5e072586352b351d37f6d6202', 'first-natural-event.json': '4956248cb55b10fc6c8ceff80323c072aeb55729154d4343897c28392771e56a', 'runner.json': 'bc942b17eb43c82002936be08d0f7531716de86c175b31854b5e3921fcc6334b'}}, 'narrow_390': {'id': 18386522060, 'bytes': 1198, 'sha256': '2b0a35428cd90839b445378e813897f0d844d6f88a23c1510c78d7470beab00f', 'members': {'first-natural-event.json': '4956248cb55b10fc6c8ceff80323c072aeb55729154d4343897c28392771e56a', 'artifact-inventory.json': '483614fe279bb587d6f97a23658b1caa79ef0927760c8e165a9d16a7551806cb', 'runner.json': 'ebe1d2d60aa19b28aa35a9020ce8cedb801fe74f0dff29723505d8df6468900f'}}}}
def first_failed_norm(rows):
 return SHA(json.dumps(sorted(rows,key=lambda q:q['name']),sort_keys=True,separators=(',',':')).encode())
def first_failed_guard(root):
 # This is immutable *prebrowser* failure evidence, separate from
 # the V4 previously successful native proof and current V5.1 run.
 root=pathlib.Path(root);need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json',*[q+'.zip'for q in CASES]},'exact first focused historical prebrowser root')
 r=read(root/'run.json');need(r['id']==FIRST_FAILED_RUN and r['head_sha']==FIRST_FAILED_HEAD and r['head_branch']==FIRST_FAILED_BRANCH and r['status']=='completed'and r['conclusion']=='failure'and r['run_attempt']==1 and r['event']=='push','exact first focused natural isolated failed run')
 j=read(root/'jobs.json');jobs=j['jobs'];names={'capture ('+q+')'for q in CASES}|{'strict-union'}
 need(j['total_count']==len(jobs)==5 and len({q['id']for q in jobs})==5 and {q['name']for q in jobs}==names and all(q['run_id']==FIRST_FAILED_RUN and q['run_attempt']==1 and q['head_sha']==FIRST_FAILED_HEAD and q['head_branch']==FIRST_FAILED_BRANCH and q['status']=='completed'and q['conclusion']=='failure'for q in jobs),'exact all five first focused prebrowser jobs RED')
 need(first_failed_norm([dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:t[k]for k in ('number','name','status','conclusion')}for t in q['steps']])for q in jobs])==FIRST_FAILED_ROSTER['jobs'],'exact historical all five first focused job and step identities/statuses')
 need(all([(x['number'],x['name'])for x in q['steps']if x['conclusion']=='failure']==[(4,'Exact approved source V5.1 and additive physical QA ancestry')]for q in jobs),'exact first failed approved ancestry gate, no browser acceptance')
 a=read(root/'artifacts.json');rows=a['artifacts']
 need(a['total_count']==len(rows)==4 and len({q['id']for q in rows})==4 and {q['name']for q in rows}=={'fl300-physical-'+c for c in CASES},'exact first prebrowser four capture artifacts, no strict artifact')
 need(first_failed_norm([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in rows])==FIRST_FAILED_ROSTER['artifacts'],'exact first failed artifact IDs/lengths/digests')
 for case in CASES:
  p=root/(case+'.zip');raw=p.read_bytes();v=FIRST_FAILED_ROSTER['archives'][case];art=next(q for q in rows if q['name']=='fl300-physical-'+case)
  need((len(raw),SHA(raw))==(v['bytes'],v['sha256']) and (art['id'],art['size_in_bytes'],art['digest'])==(v['id'],v['bytes'],'sha256:'+v['sha256']),'exact first failed raw capture archive '+case)
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   members=z.namelist();want={'runner.json','first-natural-event.json','artifact-inventory.json'}
   need(len(members)==len(set(members))==3 and set(members)==set(v['members'])==want and z.testzip()is None and all(SHA(z.read(k))==v['members'][k]for k in members),'exact all three historical prebrowser raw ZIP members and CRC')
   runner=json.loads(z.read('runner.json'));event=json.loads(z.read('first-natural-event.json'));inv=json.loads(z.read('artifact-inventory.json'))
   need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_FAILED_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_FAILED_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_FAILED_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact first failed capture runner source')
   need(event==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_FAILED_HEAD,ref='refs/heads/'+FIRST_FAILED_BRANCH)and event['created']is True and event['forced']is False and event['deleted']is False,'exact first natural previously failed prebrowser branch push')
   need(inv==dict(runner=runner,files={k:dict(bytes=len(z.read(k)),sha256=SHA(z.read(k)))for k in want-{'artifact-inventory.json'}}),'complete exact historical prebrowser inventory; no native data')
 return dict(run=FIRST_FAILED_RUN,head=FIRST_FAILED_HEAD,qaTree=FIRST_FAILED_TREE,conclusion='failure',captureJobs=4,strictJob=164438119878,nativeEvidence=False)

SECOND_FAILED_RUN=53103410512
SECOND_FAILED_HEAD='99879dbaea2a65216fad969b9bfdd75c25d452bf'
SECOND_FAILED_TREE='9820f1c827d2b49658abc1011b9fa86dfc14e3a1'
SECOND_FAILED_BRANCH='equipment/qa-08-05-fl300-physical-second-02657d'
SECOND_FAILED_ROSTER={"jobs":"d9084eaded77b0728a99c66b8af585dab9107ab3032468d2507168f913ae54f8","artifacts":"a2abbb99919ee78b9510042499b3c79c957beff2c78ee6101b0ae22804904fac","archives":{"desktop":{"bytes":10138872,"sha256":"bb9f2056d65b1c9d9ac6e99c4a9fe0c5503b3dc9600bb35460bf24c51c54cf3f","memberCount":90,"memberRosterSHA":"54b3b977e8e5417bb8688260204b4633c4f4d86fbbae21ddc493329a3f48fc0e","id":18386239278},"narrow_320":{"bytes":2550174,"sha256":"0515c8c45a324d7aa6b9ccb8320888e30752ed8357404352e8f056afbca60e69","memberCount":73,"memberRosterSHA":"f18a530b021634e315c4e4d0f2c94dab1207b6feb1507346d8ce9aca21741d71","id":18386513357},"narrow_390":{"bytes":2806707,"sha256":"2a8914b3cf73c9d8bf020df8f93daf32f5f1819b932be2a49c8effa5e54cb1db","memberCount":73,"memberRosterSHA":"d6fe7d711741f91331a1502b28d7b49ff87f9a02e228c9fbe4c09c3a6fad7055","id":18386834442},"narrow_768":{"bytes":3280821,"sha256":"4c15d8006f9968c8c443a142ab52f0f7c2d629164b85a377da86b87c2635efd8","memberCount":73,"memberRosterSHA":"5a8cc9a780dffd001f6eb9f52abdb83f8398e9a3962b50864c9b3bcdfb1894b4","id":18387581603},"strict-union":{"bytes":6835865,"sha256":"cbeef0d5e7d4f5d5de129081cc32220b4946569bdd360eae2bc0e852139ec7f5","memberCount":65,"memberRosterSHA":"c37d6c5eef5b21a9266c5d55373ce90bef3aba34532f4121f616f1a9fde8d5a6","id":18388170195}}}
SECOND_FAILED_LINEAGE={"base":"f61a565f8e28431fab814ec4996d48542cd3a3de","baseTree":"be02ea4d232a3c6db5989f4f9feedb3854cdd550","sourceV2Commit":"76d1b13d8735324009fe1b11d2a3928467d2c2b3","sourceV2Tree":"16b7dbf9d92a4ceded2c475176da0c018d079c0a","sourceV3Commit":"d68af8c24a5dac37687d18c28682637b01e8bc29","sourceV3Tree":"923878691fa97dff37e1e0296579528838b0976c","priorSourceCommit":"6568a6db4a1283ba736475d262107cd92fa8a2f7","priorSourceTree":"959b5b7303256b59aedcf7320f72f6512ce0147a","sourceCommit":"02657debf586d85ea441a552c1cef519a98583fb","sourceTree":"e7c01f2336c49e323c34902d8c2a86ea3653b70a","qa":"99879dbaea2a65216fad969b9bfdd75c25d452bf","qaTree":"9820f1c827d2b49658abc1011b9fa86dfc14e3a1","qaPaths":[".github/workflows/equipment-08-05-ficontec-fl300-fidelity-native.yml","scripts/equipment-models/08-05-physical/browser.py","scripts/equipment-models/08-05-physical/oracle.mjs","scripts/equipment-models/08-05-physical/runtime.js","scripts/equipment-models/08-05-physical/scan.mjs","scripts/equipment-models/08-05-physical/source-pins.json","scripts/equipment-models/08-05-physical/union.py"]}
SECOND_FAILED_COUNTS={'desktop':[115,32,42,15,109,547,3,0,30],'narrow_320':[41,9,13,7,62,282,0,0,27],'narrow_390':[41,9,13,7,71,314,0,0,29],'narrow_768':[41,9,13,7,62,281,0,0,27]}
def stream_digest(f):
 h=hashlib.sha256();count=0
 for b in iter(lambda:f.read(1024*1024),b''):h.update(b);count+=len(b)
 return dict(bytes=count,sha256=h.hexdigest())
def second_failed_guard(root,common):
 # Four actual native capture jobs completed successfully, but the exact
 # independent second strict union failed; no retrospective native acceptance.
 root=pathlib.Path(root);need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json',*[q+'.zip'for q in CASES],'strict.zip'},'exact second historical native failed aggregate root')
 r=read(root/'run.json');need(r['id']==SECOND_FAILED_RUN and r['head_sha']==SECOND_FAILED_HEAD and r['head_branch']==SECOND_FAILED_BRANCH and r['status']=='completed' and r['conclusion']=='failure' and r['run_attempt']==1 and r['event']=='push','exact second focused official failed native aggregate run')
 jobs0=read(root/'jobs.json');jobs=jobs0['jobs'];names={'capture ('+q+')'for q in CASES}|{'strict-union'}
 need(jobs0['total_count']==len(jobs)==len({q['id']for q in jobs})==5 and {q['name']for q in jobs}==names and all(q['run_id']==SECOND_FAILED_RUN and q['run_attempt']==1 and q['head_sha']==SECOND_FAILED_HEAD and q['head_branch']==SECOND_FAILED_BRANCH and q['status']=='completed' and q['conclusion']==('failure'if q['name']=='strict-union'else'success')for q in jobs),'exact second four capture successes and strict official RED')
 need(first_failed_norm([dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:t[k]for k in ('number','name','status','conclusion')}for t in q['steps']])for q in jobs])==SECOND_FAILED_ROSTER['jobs'],'exact second official complete job and step identity roster')
 arts=read(root/'artifacts.json');rows=arts['artifacts'];need(arts['total_count']==len(rows)==5 and len({q['id']for q in rows})==5 and {q['name']for q in rows}=={'fl300-physical-'+k for k in (*CASES,'strict-union')},'exact second five official retained artifacts')
 need(first_failed_norm([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in rows])==SECOND_FAILED_ROSTER['artifacts'],'exact second original official artifact IDs/size/digest roster')
 for case in (*CASES,'strict-union'):
  name='strict'if case=='strict-union'else case;p=root/(name+'.zip');v=SECOND_FAILED_ROSTER['archives'][case];a=next(q for q in rows if q['name']=='fl300-physical-'+case)
  with p.open('rb')as f:need(stream_digest(f)=={k:v[k]for k in ('bytes','sha256')} and (a['id'],a['size_in_bytes'],a['digest'])==(v['id'],v['bytes'],'sha256:'+v['sha256']),'exact actual immutable second ZIP bytes and official artifact '+case)
  with zipfile.ZipFile(p)as z:
   names=z.namelist();need(len(names)==len(set(names))==v['memberCount'] and all(not k.startswith('/')and '..'not in pathlib.PurePosixPath(k).parts for k in names),'exact complete unique safe historical second ZIP member roster')
   actual={}
   for k in names:
    with z.open(k)as f:actual[k]=stream_digest(f)
   need(SHA(json.dumps(actual,sort_keys=True,separators=(',',':')).encode())==v['memberRosterSHA'],'exact every retained raw historical second member digest and CRC')
   need(json.loads(z.read('lineage.json'))==SECOND_FAILED_LINEAGE,'exact immutable second V5.1 physical source and old QA tree')
   for k in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
    with (common/k).open('rb')as f:need(stream_digest(f)==actual[k],'exact same independently rebuilt approved V5.1 source fixture across focused second and prospective third '+k)
   if case in CASES:
    run=json.loads(z.read('runner.json'));event=json.loads(z.read('first-natural-event.json'));inv=json.loads(z.read('artifact-inventory.json'))
    need(run['QA_CASE']==case and run['GITHUB_RUN_ID']==str(SECOND_FAILED_RUN)and run['GITHUB_RUN_ATTEMPT']=='1'and run['GITHUB_SHA']==SECOND_FAILED_HEAD and run['GITHUB_REF']=='refs/heads/'+SECOND_FAILED_BRANCH and run['GITHUB_JOB']=='capture'and run['RUNNER_OS']=='Linux'and run['RUNNER_ARCH']=='X64','exact previous focused second native capture runner')
    need(event==dict(created=True,forced=False,deleted=False,before='0'*40,after=SECOND_FAILED_HEAD,ref='refs/heads/'+SECOND_FAILED_BRANCH)and event['created']is True and event['forced']is False and event['deleted']is False,'exact second natural branch event')
    need(inv==dict(runner=run,files={k:actual[k]for k in names if k!='artifact-inventory.json'}),'exact complete original actual native capture file inventory')
    need(json.loads(z.read('status.json'))==dict(case=case,revision=SECOND_FAILED_HEAD,error=None,pageerrors=[]),'exact completed previous capture, separate from aggregate rejection')
    c=json.loads(z.read('capture.json'));n=c['native'];need([len(c['snapshots']),len(c['geometry']),len(c['actions']),len(c['images']),len(n['frames']),len(n['events']),len(n['hits']),len(n['writes']),len(c['transport']['requests'])]==SECOND_FAILED_COUNTS[case],'exact retained old current source native capture census, not an accepted aggregate')
   else:need(z.read('union.json')==b'','actual second official strict failed aggregate remains empty, no retrospective acceptance')
 return dict(run=SECOND_FAILED_RUN,head=SECOND_FAILED_HEAD,qaTree=SECOND_FAILED_TREE,conclusion='failure',captureGreen=4,strictJob=164442638304,strictArtifact=18388170195)

def prior_guard(root):
 r=read(root/'run.json');need(r['id']==PRIOR_RUN and r['head_sha']==PRIOR_HEAD and r['head_branch']==PRIOR_BRANCH and r['status']=='completed'and r['conclusion']=='success'and r['run_attempt']==1 and r['event']=='push','exact immutable previous V4 official terminal native success')
 j=read(root/'jobs.json');jobs=j['jobs'];need(j['total_count']==len(jobs)==14 and len({x['id']for x in jobs})==14 and {x['name']:x['id']for x in jobs}==PRIOR['jobs']and all(x['conclusion']=='success'and x['status']=='completed'and x['head_sha']==PRIOR_HEAD and x['head_branch']==PRIOR_BRANCH and x['run_id']==PRIOR_RUN and x['run_attempt']==1 for x in jobs),'exact all 13 original V4 native captures and previous official strict terminal job')
 a=read(root/'artifacts.json');rows=a['artifacts'];need(a['total_count']==len(rows)==14 and len({q['id']for q in rows})==14 and {q['name']:[q['id'],q['size_in_bytes'],q['digest']]for q in rows}==PRIOR['artifacts'],'exact immutable prior original 14 artifact identities/digests')
 b=(root/'strict.zip').read_bytes();need((len(b),SHA(b))==(5428001,'828776aaec62772d7bf01d4444399b2784246164e1b1ba8fcb3929d015c93bb8'),'exact original V4 strict native archive')
 with zipfile.ZipFile(io.BytesIO(b))as z:
  need(len(z.namelist())==len(set(z.namelist()))==PRIOR['zipMembers'] and z.testzip()is None and SHA(z.read('union.json'))==PRIOR['unionSHA'],'exact previous strict original proof and all member CRC')
  u=json.loads(z.read('union.json'));q=json.loads(z.read('lineage.json'));need(u['revision']==q['qa']==PRIOR_HEAD and u['run']==str(PRIOR_RUN)and len(u['rows'])==13 and q['sourceCommit']=='6568a6db4a1283ba736475d262107cd92fa8a2f7'and q['sourceTree']=='959b5b7303256b59aedcf7320f72f6512ce0147a','prior independent original V4 acceptance remains source-version-specific')
 return {'run':PRIOR_RUN,'head':PRIOR_HEAD,'strictArtifact':18380784347,'conclusion':'success','captureJobs':13}
def attr_check(actual,expected,raw):
 if expected is None:need(actual is None,'exact absent source geometry attribute');return
 need(type(actual)is dict and set(actual)==set(expected)|({'base64'}if raw else set())and {k:v for k,v in actual.items()if k!='base64'}==expected,'actual exact native typed source attribute digest/count')
 if raw:
  b=base64.b64decode(actual['base64'],validate=True);need(len(b)==expected['bytes']and SHA(b)==expected['sha256'],'exact retained current native raw typed source attribute bytes')
def source_shape(g,E,history):
 a=g['source']['asset'];k=posekey(g['source']);rows=g['meshes'];want=E['geometry'][a];dynamic=E['poses'][a][k]
 need(len(rows)==len(want)==len(dynamic)and len({tuple(q['path'])for q in rows})==len(rows)and len({q['uuid']for q in rows})==len(rows)and all(type(q['uuid'])is str and q['uuid']and type(q['parentUUID'])is str and q['parentUUID']for q in rows),'complete unique actual source mesh path/identity roster')
 need(type(g['rawGeometry'])is bool and g['ownerMapSize']==sum(q['owner']is not None for q in want),'actual exact source physical owner map roster')
 ids={}
 for r,s,z in zip(rows,want,dynamic):
  for f in ('path','name','originalName','parent','owner','visible'):need(type(r[f])is type(s[f])and r[f]==s[f],f'exact native source mesh {f} {s["name"]}')
  need(r['ancestorVisible'] is True,'active physical source mesh ancestor visibility')
  need(near(r['matrix'],z['matrix'],1e-9)and len(r['matrix'])==len(r['inverse'])==16 and near(mat4(r['matrix'],r['inverse']),I,1e-7),'actual exact source mesh world matrix and inverse')
  need(near(r['material'],s['material'],1e-10),'actual source current material/color/opacity/map identity dimensions')
  for f in ('position','normal','uv','index'):attr_check(r[f],s[f],g['rawGeometry'])
  ids[tuple(r['path'])]=(r['uuid'],r['parentUUID'])
 active=g['source']['active'];need(type(active)is str and active,'actual source active model identity')
 previous=history.get(a)
 if previous is None:
  need(active not in {v[0]for v in history.values()},'distinct source asset current actual scene identity');history[a]=(active,ids)
 else:need(previous==(active,ids),'exact same cached source model/mesh/parent native identities across all local dry poses and returns')
 if a=='enhanced':
  specimen=[r for r in rows if r['owner']=='1013'];need(len(specimen)==4 and all(r['parent']=='Inert witness coupon' for r in specimen)and len({r['parentUUID']for r in specimen})==1,'same exact source witness and trace child identity, never replaced')
 return len(rows)
def source_state(s,E):
 a=s['asset'];srcpose(s);need(s['view']in E['views'][a]and type(s['active'])is str and s['active']and len(s['target'])==3 and all(num(x)for x in s['target']),'exact actual source lexical view/target/active')
def camera_check(c,s,frames,allow_lost=False):
 need(c is not None and all(c[k]==s[k]for k in ('asset','view','guardOpen','headApproach','carrierMoved','active','target'))and c['currentCanvas'] is True and rect(c['rect']) and ints(c['backing'],2)and num(c['pixelRatio'])and 0<c['pixelRatio']<=1.6,'actual current source camera and canvas')
 r=c['rect'];ratio=c['pixelRatio'];need(c['backing']==[math.floor(r['width']*ratio),math.floor(r['height']*ratio)] and near(c['aspect'],r['width']/r['height'],1e-10)and near(c['near'],.006)and near(c['far'],15)and near(c['zoom'],1)and num(c['fov'])and 0<c['fov']<170,'actual source projection current CSS/backing/finite FOV')
 m,p,v=c['matrix'],c['projection'],c['inverse'];need(all(type(x)is list and len(x)==16 and all(num(y)for y in x)for x in (m,p,v))and near([m[i]for i in (3,7,11,15)],[0,0,0,1])and near(m[12:15],c['position']),'actual finite native source perspective/world pose')
 axes=[m[i:i+3]for i in (0,4,8)];need(all(near(sum(x*x for x in a),1,1e-8)for a in axes)and all(abs(sum(x*y for x,y in zip(axes[i],axes[j])))<=1e-8 for i,j in ((0,1),(0,2),(1,2))),'actual native orthonormal source camera axes')
 f=1/math.tan(math.radians(c['fov'])/2);n,z=c['near'],c['far'];want=[f/c['aspect'],0,0,0,0,f,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0];need(near(p,want,1e-8)and near(mat4(p,v),I,1e-7),'actual exact native perspective projection and inverse')
 need(type(c['nativeLost'])is bool and (allow_lost or not c['nativeLost']),'current native source graphics context available')
 if c['nativeLost']:return
 frame=frames.get(c['renderOrdinal']);need(frame is not None and frame['source']==s and frame['scene']==c['scene']and frame['camera']==c['camera']and frame['context']==c['context']and frame['backing']==c['backing']and frame['pixelRatio']==c['pixelRatio']and near(frame['cameraMatrix'],m)and near(frame['projection'],p),'actual current source camera and pose bound to native successful render')
 fr=frame['rect'];need(near(fr['width'],r['width'])and near(fr['height'],r['height'])and near(fr['x']+frame['scroll'][0],r['x']+c['scroll'][0],.02)and near(fr['y']+frame['scroll'][1],r['y']+c['scroll'][1],.02),'actual source render/current canvas document coordinates including physical page scroll')
def named_camera(c,asset,view,carrier):
 r=c['rect'];q=oracle(['--camera',asset,view,r['width'],r['height'],int(carrier)])
 need(all(near(c[k],q[k],1e-8)for k in q),'native exact source named camera current fit, not claimed identical projection between different assets')
def options(q,id,values,selected):
 need(q['id']==id and q['tag']=='SELECT'and q['current']is True and q['value']==selected and type(q['disabled'])is bool and q['options']==[dict(value=a,text=b,disabled=False,selected=a==selected)for a,b in values],'exact current source SELECT typed ordered option identity')
ASSET_TEXT=[('enhanced','Photo-informed physical reconstruction'),('direct','Original metric model (unchanged)'),('history','Historical installed Palace model (unchanged)')]
def snapshot_check(s,E,frames,viewport):
 src=s['source'];source_state(src,E);a=src['asset'];c=s['camera'];camera_check(c,src,frames,True)
 q=s['controls'];options(q['asset'],'flr-doc-asset-mode',ASSET_TEXT,a);p=q['part']['value'];parts=E['parts'][a];options(q['part'],'flr-doc-part',[(x['id'],x['label'])for x in parts],p);part=next(x for x in parts if x['id']==p)
 need(q['partInfo']==part['label']+' · '+part['note'],'exact selected source part documentary text')
 need(q['guard']['current']is True and q['head']['current']is True and q['guard']['pressed']==str(src['carrierMoved']if a=='enhanced'else src['guardOpen']).lower()and q['head']['pressed']==str(src['headApproach']).lower(),'actual current source dry local pose controls')
 need({x['view']for x in q['views']if not x['hidden']}==set(E['views'][a])and all(x['current']is True and type(x['disabled'])is bool for x in q['views']),'actual source current named view owner roster')
 if not c['nativeLost']and not q['asset']['disabled']:
  need(q['guard']['disabled']is(a=='history')and q['head']['disabled']is(a=='history'),'actual history passive or local visual preview enabled')
 l=s['layout'];need(l['viewport']==viewport and l['root']['scroll'][0]<=l['root']['client'][0] and l['body']['scroll'][0]<=l['body']['client'][0] and l['scroll'][0]==0,'actual current source responsive root/body without hidden horizontal overflow')
 rootW=l['root']['client'][0];need(0<rootW<=viewport[0]and l['canvas']['id']==DOC and l['owner']['id']=='flr-doc-viewport' and l['canvas']['current']is True and l['owner']['current']is True and l['canvas']['rect']==c['rect'] and inside(c['rect'],l['owner']['rect']),'actual responsive source canvas inside native current viewport container')
 for e in l['elements']:need(e['current']is True and rect(e['rect'])and e['rect']['x']>=-.02 and e['rect']['right']<=rootW+.02,'actual current source control/table container within responsive root')
 lab=l['label'];need(lab['current']is True and lab['text']==part['label']and type(lab['hidden'])is bool and lab['visible']is(not lab['hidden']),'exact native current source floating part label')
 if c['nativeLost']:need(lab['hidden']is True and s['graphics']['nativeLost']is True,'no stale visible source floating label while native graphics held')
 if a=='enhanced'and lab['visible']:
  d=lab['dataset'];need(d['sourcePart']==p and d['sourceAsset']==a and inside(lab['rect'],c['rect']),'actual current visible enhanced source owner label within canvas')
  ox=float(d['anchorX'])+l['owner']['rect']['x'];oy=float(d['anchorY'])+l['owner']['rect']['y'];need(num(ox)and num(oy)and c['rect']['x']<=ox<=c['rect']['right'] and c['rect']['y']<=oy<=c['rect']['bottom'],'actual unshifted source owner anchor in current native canvas')
 need(s['graphics']['context']==c['context'] and s['graphics']['bad']==0 and s['graphics']['nativeLost']is c['nativeLost'] and s['graphics']['lastFrame']==c['renderOrdinal']and s['theme']in('light','dark'),'actual source snapshot current graphics counters/theme')
 return part

def native_clock(q,N,raw,events,terminal=False):
 need(q['documentToken']==N['documentToken'] and q['timeOrigin']==N['timeOrigin'] and q['url']==N['url'] and q['raw']==raw and q['rawUnits']==units(raw),'exact same current native document/custody bytes')
 if not terminal:need(q['writes']==0,'no detached registration source mutation by physical viewer')
 def add(o,t):
  need(type(o)is int and o>0 and num(t)and t>=0 and o not in events,'unique finite current source native ordinal')
  events[o]=t
 add(q['ordinal'],q['time'])
 for n,t in (('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime')):
  if n in q:need(q[n]>q['ordinal']and q[t]>=q['time'],'native source completion follows start');add(q[n],q[t])
def finite_seq(d,keys):return all(num(d[k])and d[k]>=0 for k in keys)
def pause_at(pauses,t,driver=False):
 need(type(t)is int and t>0,'exact finite native monotonic transport clock')
 q=[p for p in pauses if p['observedNs']<=t]
 if not q:return None
 p=q[-1]
 return p['ordinal']if t<p['resumedNs'if driver else'resumeCallNs']else None
def native_tree_pause_proof(fe,pauses,F):
 # This mirrors producer's native activePauseOrdinal lifecycle. A reentrant
 # pause supersedes an older pause only after the latter sent Debugger.resume.
 # The physical token retires at the resume command, not its later callback.
 # The driver response token stays live through that callback; newer pauses
 # supersede older tokens without requiring their return order. A query/return
 # requires both physical and driver idle, while the response may legitimately
 # name an actual outstanding driver resume callback. An older callback retires
 # only itself and can leave a newer active pause intact.
 prev=None
 for p in pauses:
  a,b,c=(p[k]for k in ('observedNs','resumeCallNs','resumedNs'))
  need(all(type(v)is int and v>0 for v in (a,b,c))and a<b<=c and (prev is None or prev['observedNs']<a),'exact native pause monotonic chronology')
  expected=pause_at(pauses[:p['ordinal']-1],a,True)
  need(type(p['previousActivePauseOrdinal'])is type(expected)and p['previousActivePauseOrdinal']==expected and (expected is None or pauses[expected-1]['resumeCallNs']<a),'exact native reentrant pause causal resume call')
  active=pause_at(pauses,c,True)
  need(type(p['activePauseOrdinalAfterResume'])is type(active)and p['activePauseOrdinalAfterResume']==active and type(p['pausedAfterResume'])is bool and p['pausedAfterResume']is(active is not None),'exact actual driver after-resume token; older callback may not retire newer active pause')
  prev=p
 for q in (x for x in fe if x['kind']=='unpausedTreeQuery'):
  es=[x for x in fe if x['kind']=='unpausedTreeConfirm'and x['params']['queryEventOrdinal']==q['ordinal']]
  zs=[x for x in fe if x['kind']=='unpausedTreeReturn'and x['params']['queryEventOrdinal']==q['ordinal']]
  need(len(es)==len(zs)==1,'exact unique native tree query/response/return');e,z=es[0],zs[0];qp,ep,zp=q['params'],e['params'],z['params']
  qt,et,zt=q['observedNs'],e['observedNs'],z['observedNs']
  need(qt<et<zt and qp['queryCallNs']==ep['queryCallNs']==qt and qp['frameEventOrdinal']==ep['frameEventOrdinal']==zp['frameEventOrdinal'] and qp['frame']==F and qp['paused']is False and zp['paused']is False and qp['activePauseOrdinal']is None and zp['activePauseOrdinal']is None and zp['responseEventOrdinal']==e['ordinal'],'exact native Page query/confirm/return clock and frame identity')
  need(pause_at(pauses,qt)is None and pause_at(pauses,zt)is None and pause_at(pauses,qt,True)is None and pause_at(pauses,zt,True)is None and type(ep['responseActivePauseOrdinal'])is type(pause_at(pauses,et,True))and ep['responseActivePauseOrdinal']==pause_at(pauses,et,True) and (pause_at(pauses,et)is None or ep['responseActivePauseOrdinal']==pause_at(pauses,et)),'native Page query and return require actual physical and driver idle; response records exact outstanding pause')
def native_frame_viewport(r):
 # The exact Playwright native context uses device_scale_factor=1. Three r182
 # WebGLRenderer.setSize floors the drawing buffer, whereas setViewport
 # rounds CSS width/height * native renderer pixel ratio independently.
 b=r['rect'];ratio=r['pixelRatio'];need(rect(b)and type(ratio)in(int,float)and ratio==1 and all(ints(r[k],2)for k in ('backing','backingAfter'))and all(ints(r[k],4)for k in ('viewport','viewportAfter')),'exact native source CSS viewport/current renderer DPR and typed values')
 backing=[math.floor(b[k]*ratio)for k in ('width','height')]
 viewport=[0,0,*[math.floor(b[k]*ratio+.5)for k in ('width','height')]]
 need(r['backing']==r['backingAfter']==backing and min(backing)>0 and r['viewport']==r['viewportAfter']==viewport,'exact distinct floor drawing buffer and rounded native Three viewport, no tolerance')
 return True
def blob_custody(b,N,origin):
 # The object URL is never the Document URL. Both creator and the actual
 # native revoke carry current document identity, raw record and their
 # exact same native object URL, independently of native clock receipt.
 need(b['url']==b['documentURL']==N['url']==origin+ROOT and b['documentToken']==N['documentToken']and b['timeOrigin']==N['timeOrigin'] and b['raw']==N['raw'] and b['rawUnits']==N['rawUnits']==units(N['raw']) and type(b['writes'])is int and b['writes']==0 and N['writes']==[],'exact source historical native PNG creator current document/custody')
 uri=b['blobURL'];need(type(uri)is str and re.fullmatch(re.escape('blob:'+origin+'/')+r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',uri) is not None,'exact current-origin native object URL identity')
 rev=b['revocations'];need(type(rev)is list and len(rev)==1,'one actual historical source native object URL retirement')
 r=rev[0];need(r['url']==r['documentURL']==N['url'] and r['blobURL']==uri and r['documentToken']==N['documentToken'] and r['timeOrigin']==N['timeOrigin'] and r['raw']==N['raw'] and r['rawUnits']==units(N['raw']) and type(r['writes'])is int and r['writes']==0 and type(r['ordinal'])is int and b['ordinal']<r['ordinal']<N['ordinal'] and num(r['time']) and b['time']<=r['time']<=N['time'],'exact same historical native object URL retired within current document and raw custody')
 return True
def blob_transport_join(b,r,p,z,N,F,R,Z,origin):
 blob_custody(b,N,origin)
 need(r['url']==p['url']==b['blobURL'] and r['documentURL']==b['documentURL']==F['url'] and r['frameId']==p['frameId']==F['id'] and r['loaderId']==p['loaderId']==F['loaderId'] and r['type']==p['type']=='Fetch' and r['method']=='GET' and p['status']==200,'exact actual current document native derived image Fetch and same object URL body')
 path='/simulations/crystal-palace/working-models/08-05.glb.gz';donor=[i for i,v in R.items()if v['url']==origin+path]
 need(len(donor)==1,'exact single current native original historical donor request')
 own=R[donor[0]];end=Z[donor[0]]
 need(own['documentURL']==F['url'] and own['frameId']==F['id'] and own['loaderId']==F['loaderId'] and num(end['time']) and num(r['timestamp']) and end['time']<=r['timestamp'],'actual source donor backend transfer completed before derived historical native PNG request')
 return True

def historical_png_bijection(blobs,source,paths):
 visited=paths.count('/simulations/crystal-palace/working-models/08-05.glb.gz')
 want=Counter((x['bytes'],x['sha256'],x['mime'])for x in source['embedded'])
 actual=Counter((x['size'],x['sha256'],x['type'])for x in blobs)
 need(visited in(0,1)and len(want)==2 and sum(want.values())==2 and len({x['blobURL']for x in blobs})==len(blobs)and actual==(want if visited else Counter()),'exact two distinct original historical PNG source digest/size/type and native URL bijection, or zero when unvisited')
def transport_check(T,N,source,sites,dist,root,origin):
 need(not any(T[k]for k in ('failures','redirects','debugErrors','paused','framePending'))and T['activePauseOrdinal']is None,'complete clean actual source native transport')
 F=T['frame'];need(F==T['frameCache']and F['url']==origin+ROOT and 'parentId'not in F,'current committed source root frame')
 fe=T['frameEvents'];need([x['ordinal']for x in fe]==list(range(1,len(fe)+1))and all(a['observedNs']<b['observedNs']for a,b in zip(fe,fe[1:])),'complete ordered actual native frame/context/script ledger')
 initial=[x for x in fe if x['kind']=='initialTree'];commits=[x for x in fe if x['kind']=='Page.frameNavigated'and 'parentId'not in x['params']['frame'] and x['params']['frame']['url']==origin+ROOT]
 need(len(initial)==len(commits)==1 and initial[0]['params']['frameTree']['frame']['url']=='about:blank'and initial[0]['ordinal']<commits[0]['ordinal']==T['frameCacheOrdinal']and commits[0]['params']['frame']==F,'exact initial blank then current source navigation')
 active={};printed=[]
 for x in fe:
  k=x['kind'];p=x['params']
  if k=='Runtime.executionContextCreated':need(p['context']['id'] not in active,'unique active native execution context');active[p['context']['id']]=p['context']
  elif k=='Runtime.executionContextDestroyed':active.pop(p['executionContextId'],None)
  elif k=='Runtime.executionContextsCleared':active.clear()
  elif k=='Debugger.scriptParsed':printed.append(p)
 need({str(k):v for k,v in active.items()}==T['liveContexts']and printed==T['scripts'],'exact native live context/script inventory')
 ctx=[x for x in active.values()if x.get('auxData',{}).get('isDefault')and x['auxData'].get('frameId')==F['id']]
 need(len(ctx)==1 and ctx[0]['origin']==origin,'exact current default native source context');ctx=ctx[0]
 for k in ('unpausedTreeQuery','unpausedTreeConfirm','unpausedTreeReturn'):need(sum(x['kind']==k for x in fe)==2,'two current native frame tree corroborations')
 for q in (x for x in fe if x['kind']=='unpausedTreeQuery'):
  e=[x for x in fe if x['kind']=='unpausedTreeConfirm'and x['params']['queryEventOrdinal']==q['ordinal']]
  z=[x for x in fe if x['kind']=='unpausedTreeReturn'and x['params']['queryEventOrdinal']==q['ordinal']]
  need(len(e)==len(z)==1 and q['ordinal']<e[0]['ordinal']<z[0]['ordinal']and q['params']['frame']==F and q['params']['paused']is False and z[0]['params']['paused']is False and z[0]['params']['responseEventOrdinal']==e[0]['ordinal'] and all(e[0]['params']['tree']['frameTree']['frame'][k]==F[k]for k in ('id','loaderId','url')),'exact independent unpaused current native tree response')
 need(len(T['breakpoints'])==2 and [x['site']for x in T['breakpoints']]==sites,'exact native source lexical breakpoint roster')
 bps={x['result']['breakpointId']:x['site']for x in T['breakpoints']};need(len(bps)==2,'distinct actual source lexical breakpoint IDs')
 grant=T['binds'];hits=T['nativeHits'];need(len(grant)==1 and [x['binding']for x in grant]==N['binds']and [x['binding']for x in hits]==N['hits'],'actual source lexical grant/hit wire exact native runtime receipts')
 pp=T['pauseEvents'];wire=grant+hits;need(len(pp)==len(wire)and [x['ordinal']for x in pp]==list(range(1,len(pp)+1))and len({x['pauseOrdinal']for x in wire})==len(pp),'complete native pause/resume grant roster')
 native_tree_pause_proof(fe,pp,F)
 by={x['pauseOrdinal']:x for x in wire}
 for p in pp:
  x=by[p['ordinal']];s=x['site'];bp=x['breakpoint'];loc=x['location'];sid=loc['scriptId']
  need(bps[bp]==s and p['hitBreakpoints']==[bp]and p['location']==loc and p['resume']=={}and p['observedNs']<p['resumeCallNs']<=p['resumedNs']and p['frame']==x['frame']==F['id']and p['loader']==x['loader']==F['loaderId']and p['url']==x['documentURL']==F['url'],'actual native current source pause and exact successful resume')
  need(p['frameEventOrdinal']==x['frameEventOrdinal']==commits[0]['ordinal'] and p['contextEventOrdinal']==x['contextEventOrdinal'] and p['scriptEventOrdinal']==x['scriptEventOrdinal'] and p['frameEventOrdinal']<p['contextEventOrdinal']<p['scriptEventOrdinal'],'actual current source context and compiled script chronology')
  ce=fe[p['contextEventOrdinal']-1];se=fe[p['scriptEventOrdinal']-1];need(ce['kind']=='Runtime.executionContextCreated'and ce['params']['context']==x['context']==ctx and se['kind']=='Debugger.scriptParsed' and se['params']==x['script'] and se['params']['scriptId']==sid and se['params']['url']==origin+s['file'] and se['params']['isModule'] is True and se['params']['executionContextId']==ctx['id'] and p['executionContextId']==ctx['id'],'exact native active source compiled module grant')
  need(loc['lineNumber']==s['line']==s['endLine']and s['column']<=loc['columnNumber']<s['endColumn']and x['actualBytes']==s['bytes']and x['actualSha']==s['sha256']and T['scriptSources'][sid]=={'bytes':s['bytes'],'sha':s['sha256']}and json.loads(x['bindingJSON'],object_pairs_hook=unique_pairs)==x['binding'],'exact actual emitted source AST site and lossless lexical grant')
 need(set(T['scriptSources'])=={x['location']['scriptId']for x in wire},'exact source script byte grants')
 R=T['requests'];P=T['responses'];Z=T['finished'];B=T['bodies'];S=T['serverBodies'];need(set(R)==set(P)==set(Z)==set(B)==set(S)and R,'complete actual native request/response/finish/body accounting')
 ids=[];paths=[];blobs=[]
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual typed current source resource native callbacks and event order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual exact decoded native response body')
  if r['url'].startswith('blob:'):
   matches=[x for x in N['blobs']if x['blobURL']==r['url']];need(len(matches)==1,'exact original historical native PNG creator');v=matches[0];blob_transport_join(v,r,p,z,N,F,R,Z,origin);data=base64.b64decode(v['base64'],validate=True);need(v['type']=='image/png'and len(data)==v['size'] and SHA(data)==v['sha256']and any((x['bytes'],x['sha256'],x['mime'])==(len(data),SHA(data),v['type'])for x in source['embedded']),'exact original historical PNG bytes/dimensions provenance');path='source-embedded-png-'+SHA(data);blobs.append(v['blobURL'])
  else:
   need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe current same-origin source path')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/');need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'exact retained source publication path');data=f.read_bytes();need(ret.read_bytes()==data,'actual retained native current published body equals independently rebuilt source');paths.append(path)
  need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'actual native body bytes exact source publication or embedded image')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete unique actual native network callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current entry and executed source module response')
 need(sorted(blobs)==sorted(x['blobURL']for x in N['blobs'])and len(blobs)==len(set(blobs)),'complete actual original historical image request/creator identity')
 historical_png_bijection(N['blobs'],source,paths)
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built current native script site bytes')
 return len(R),sorted(set(paths)),ctx['id']
def select_events(rows,id,keys,progress):
 relevant=[e for e in rows if e['stage']=='early'and e['id']==id and e['type']in('input','change','keydown','keyup')]
 need(all(e['trusted'] is True and e['targetCurrent']is True and e['tag']=='SELECT' for e in relevant),'trusted current native SELECT input')
 need([e['key']for e in relevant if e['type']=='keydown']==keys and [e['key']for e in relevant if e['type']=='keyup']==keys and [e['selected']['value']for e in relevant if e['type']=='input']==progress and [e['selected']['value']for e in relevant if e['type']=='change']==progress,'complete exact ordered native keyboard SELECT progression')
def action_roster(case):
 if case=='desktop':
  return 'light-whole-view select-left click-stage-view click-stage select-pickup select-upper-camera select-coupon click-coupon-view click-coupon select-console click-console-view click-console wheel-whole-view native-wheel native-drag restore-named-camera parked-coupon-select parked-coupon-view carrier-shift pickup-approach both-coupon-view carrier-return pickup-only-head-view pickup-park old-direct old-direct-whole-view old-guard-open old-head-approach old-direct-stage-view old-head-park old-guard-close old-history old-history-whole-view return-enhanced site-dark dark-whole-view dark-left-select dark-stage-view dark-console-select gl-loss gl-blocked-preview gl-restore'.split(), 'light-enhanced-whole light-enhanced-stage light-enhanced-console light-parked-coupon light-carrier-coupon light-both-head light-both-coupon light-pickup-only-head light-restored-head light-original-direct-whole light-original-direct-stage light-original-history-whole dark-enhanced-whole dark-enhanced-stage dark-enhanced-console'.split()
 detail='console'if case=='narrow_390'else'coupon';old='history'if case=='narrow_390'else'direct'
 return ['light-whole-view','light-left-select','light-stage-view','light-'+detail+'-select','site-dark','dark-cabinet-select','dark-whole-view','dark-left-select','dark-stage-view','dark-'+detail+'-select','old-'+old,'old-whole-view','return-enhanced'],['light-enhanced-whole','light-enhanced-stage','light-enhanced-'+detail,'dark-enhanced-whole','dark-enhanced-stage','dark-enhanced-'+detail,'dark-original-'+old+'-whole']
def single_click(rows,id=None,view=None):
 q=[e for e in rows if e['stage']=='early'and e['type']=='click'and (id is None or e['id']==id)and (view is None or e['view']==view)]
 need(len(q)==1 and q[0]['trusted']is True and q[0]['targetCurrent']is True and q[0]['tag']=='BUTTON','exact current trusted native source control click');return q[0]
def ray_payload(s,point):
 c=s['camera'];r=c['rect'];return dict(asset=s['source']['asset'],pose=srcpose(s['source']),camera=c,x=point[0]-r['x'],y=point[1]-r['y'],width=r['width'],height=r['height'])
def action_check(a,x,z,G,N,E,consumed):
 k=a['kind'];name=a['name'];s=x['source'];t=z['source'];rows=[e for e in N['events']if x['ordinal']<e['ordinal']<z['ordinal']]
 need(x['ordinal']<z['ordinal']and x['raw']==z['raw']and x['writes']==z['writes']==0,'actual physical action exact custody and bracket')
 if k not in ('asset',):need(s['asset']==t['asset']and s['active']==t['active'],'actual same current source asset and model identity')
 if k not in ('preview','asset'):need(srcpose(s)==srcpose(t),'no unrequested current source physical pose changes')
 if k!='theme':need(x['theme']==z['theme'],'no unrequested source theme change')
 if k=='theme':
  single_click(rows,'themeToggle');need(z['theme']==a['target']!=x['theme'],'exact trusted source theme transition')
 elif k=='view':
  single_click(rows,view=a['target']);need(t['view']==a['target'],'exact source named view transition');named_camera(z['camera'],t['asset'],t['view'],srcpose(t)[1])
 elif k=='part':
  p=[v['id']for v in E['parts'][s['asset']]];old=p.index(x['controls']['part']['value']);end=p.index(a['target']);keys=['Home']if end==0 else['End']if end==len(p)-1 else ['ArrowDown' if end>old else 'ArrowUp']*abs(end-old)
  prog=[p[end]]if keys[0]in('Home','End')else[p[i]for i in range(old+(1 if end>old else -1),end+(1 if end>old else -1),1 if end>old else -1)]
  need(a['keys']==keys and a['result']==prog and z['controls']['part']['value']==a['target'],'exact source physical part selection and ordered intermediate controls');select_events(rows,'flr-doc-part',keys,prog)
  part=next(v for v in E['parts'][s['asset']]if v['id']==a['target']);need(t['view']==part['view'],'selected source part exact named inspection camera');named_camera(z['camera'],t['asset'],t['view'],srcpose(t)[1])
 elif k=='asset':
  need(t['asset']==a['target']!=s['asset'] and not z['controls']['asset']['disabled']and t['active']!=s['active'],'actual distinct ready source reference/current model');select_events(rows,'flr-doc-asset-mode',[a['key']],[a['target']]);need(x['ordinal']<a['result']['ordinal']<z['ordinal'] and ((a['result']['controls']['asset']['disabled']is True and a['result']['controls']['asset']['value']==s['asset'])or(a['result']['controls']['asset']['disabled']is False and a['result']['controls']['asset']['value']==a['target'])),'actual immediate native selector pending or already committed before final ready asset')
  need(not any(srcpose(t)),'new source asset local physical preview reset')
 elif k=='preview':
  control=a['control'];single_click(rows,'flr-doc-'+control+'-preview');old=srcpose(s);want=old.copy();want[0 if control=='head' else 1]=not old[0 if control=='head' else 1];need(srcpose(t)==want,'exact single source dry visual joint transition')
  if s['asset']=='enhanced':need(z['controls']['part']['value']==('1009'if control=='head'else'1013'),'exact current moving source subassembly owner selected')
 elif k=='ray':
  point=a['point'];need(ints(point,2),'actual integer native pointer owner coordinates');ev=[e for e in rows if e['stage']=='early'and e['type']in('pointerdown','pointerup')and e['id']==DOC];need(len(ev)==2 and [e['type']for e in ev]==['pointerdown','pointerup']and all(e['trusted']is True and e['targetCurrent']is True and e['pointOwnsCanvas']is True and [e['x'],e['y']]==point and e['pointerType']=='mouse'and e['primary']is True for e in ev)and ev[0]['pointerId']==ev[1]['pointerId']and [e['buttons']for e in ev]==[1,0],'actual genuine current native source owner pointer down/up')
  rr=oracle(['--ray'],ray_payload(x,point));need(near(rr,a['independentRay'],1e-8)and rr['hit']['owner']==a['target']==z['controls']['part']['value'],'independent exact current geometry source owner ray')
  h=[q for q in N['hits']if q['eventToken']==ev[1]['token']];need(len(h)==1 and ev[1]['ordinal']==h[0]['eventOrdinal']<h[0]['ordinal']<z['ordinal'] and h[0]['ordinal']not in consumed,'actual exact source native ray event binding');h=h[0];consumed.add(h['ordinal'])
  need(near(h['origin'],rr['origin'],1e-8)and near(h['direction'],rr['direction'],1e-8)and near({p:v for p,v in h['hit'].items()if p!='uuid'},rr['hit'],1e-7)and any(r['uuid']==h['hit']['uuid']and r['owner']==a['target']for r in G[a['geometry']]['meshes']),'actual native frontmost source pointer hit exact geometry identity and independent ray')
 elif k in ('wheel','drag'):
  need(not near(x['camera']['matrix'],z['camera']['matrix'],1e-6),'actual trusted native camera motion with unchanged local preview')
  ev=[e for e in rows if e['stage']=='early'and e['id']==DOC and e['type']in('wheel','pointerdown','pointerup','pointermove')]
  need(all(e['trusted']is True and e['targetCurrent']is True for e in ev),'genuine actual current native camera input')
  if k=='wheel':
   q=[e for e in ev if e['type']=='wheel'];need(len(q)==1 and q[0]['pointOwnsCanvas']is True and [q[0]['x'],q[0]['y']]==a['point']and q[0]['delta']==[0,-160,0,0],'actual source native wheel point/delta')
  else:
   down=[e for e in ev if e['type']=='pointerdown'];up=[e for e in ev if e['type']=='pointerup'];held=[e for e in ev if e['type']=='pointermove'and e['buttons']==1];need(len(down)==len(up)==1 and len(held)>=2 and [down[0]['x'],down[0]['y']]==a['point']and [up[0]['x'],up[0]['y']]==a['end']and down[0]['pointOwnsCanvas'] is True and all(e['pointerId']==down[0]['pointerId']and e['pointerType']=='mouse'and down[0]['ordinal']<e['ordinal']<=up[0]['ordinal']for e in held+up),'actual source native held drag and release exact pointer path')
 elif k=='glBlocked':
  single_click(rows,'flr-doc-head-preview');need(x['graphics']['nativeLost']and z['graphics']['nativeLost']and x['graphics']==z['graphics']and x['source']==z['source']and x['controls']['head']['disabled']is False and z['controls']['head']['disabled']is False,'actual source held GL trusted enabled preview handler refuses actuation/draw')
 elif k in ('glLose','glRestore'):
  q=a['result'];need(q in N['interventions'] and x['ordinal']<q['ordinal']<q['afterOrdinal']<z['ordinal']and q['kind']=='gl'and q['currentCanvas']is True and q['context']==x['graphics']['context']==z['graphics']['context'],'actual same current native source GL intervention')
  kind='webglcontextlost'if k=='glLose'else'webglcontextrestored';es=[e for e in rows if e['type']==kind and e['stage']=='post-task'];need(len(es)==1 and es[0]['trusted']is True and es[0]['targetCurrent']is True and es[0]['context']==q['context']and q['ordinal']<es[0]['ordinal'],'actual trusted current context native dispatch completed')
  if k=='glLose':need(q['action']=='lose'and q['before']is False and x['graphics']['nativeLost']is False and z['graphics']['nativeLost']is True and es[0]['defaultPrevented']is True and x['graphics']['draws']==z['graphics']['draws'],'actual native source context held without corrupt draw')
  else:need(q['action']=='restore'and q['before']is True and x['graphics']['nativeLost']is True and z['graphics']['nativeLost']is False and z['graphics']['draws']>x['graphics']['draws'] and any(e['token']==q['lossToken']and e['ordinal']==q['lossOrdinal'] and e['defaultPrevented']is True and e['type']=='webglcontextlost'and e['stage']=='post-task'for e in N['events']),'same native lost epoch exact trusted recovery and source draws')
 else:need(False,'unexpected physical action')
 if 'geometry'in a:need(G[a['geometry']]['source']==t and G[a['geometry']]['ordinal']>z['ordinal'],'actual post-action exact native geometry')

PANEL_NAME='1000 / Wide front removable access panel'
PANEL_MATERIAL=[dict(name='powder',color='e4e2d9',side=0,metalness=.09,roughness=.48,transparent=False,opacity=1,map=None)]
def distributed_foreground(s,W,H):
 return len(s)>=3 and len({(x,y)for x,y,_ in s})>=3 and max(x for x,y,_ in s)-min(x for x,y,_ in s)>=max(4,W*.05) and max(y for x,y,_ in s)-min(y for x,y,_ in s)>=max(4,H*.05)
def paired_whole_identity(i,x,z,g,other,ox,oz,og,viewport):
 # Only the actual light overview of these three native narrow widths can
 # use the same opaque near-matte panel sampled in its opposite dark view.
 need(viewport in ([320,844],[390,844],[768,844]) and i['name']=='light-enhanced-whole' and other['name']=='dark-enhanced-whole' and i['clip']==other['clip'],'exact narrow opposite-theme enhanced whole paired screenshot only')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']<ox['ordinal']<og['ordinal']<og['afterOrdinal']<oz['ordinal'] and x['theme']==z['theme']=='light' and ox['theme']==oz['theme']=='dark','actual stable separated native source screenshot geometry brackets and opposite theme')
 for a in (z,g,ox,oz,og):
  need(a['documentToken']==x['documentToken'] and a['url']==x['url'] and a['timeOrigin']==x['timeOrigin'] and a['raw']==x['raw'] and a['rawUnits']==x['rawUnits'] and a['writes']==x['writes']==0 and a['source']==x['source'],'exact same current source document raw/physical source pose and active UUID for opposite-theme pair')
 need(x['source']['asset']=='enhanced' and x['source']['view']=='whole' and posekey(x['source'])=='00','actual parked current enhanced whole source')
 c=x['camera'];d=ox['camera']
 need(c==z['camera']==g['camera'] and d==oz['camera']==og['camera'] and {k:v for k,v in c.items()if k!='renderOrdinal'}=={k:v for k,v in d.items()if k!='renderOrdinal'} and not c['nativeLost'] and c['pixelRatio']==1,'exact same current native model camera/scene/context/matrices/projection/rect/backing/scroll in opposite-theme pair; only source render ordinal differs')
 need(g['rawGeometry'] is False and og['rawGeometry'] is False and g['ownerMapSize']==og['ownerMapSize'] and g['meshes']==og['meshes'],'exact same whole source geometry/mesh UUID/typed positions/materials/visibility in paired native screenshots')
 panel=[m for m in g['meshes']if m['path']==[0,2]];need(len(panel)==1 and panel[0]['name']==PANEL_NAME and panel[0]['owner']=='1000' and panel[0]['visible'] is True and panel[0]['ancestorVisible'] is True and panel[0]['material']==PANEL_MATERIAL,'exact independently pinned opaque source front removable access panel, not arbitrary pale material')
 for v in (x,ox):
  lab=v['layout']['label'];need(v['controls']['part']['value']=='1000' and lab['visible'] is True and lab['hidden'] is False and inside(lab['rect'],v['camera']['rect']),'exact current visible same owner label; exclude both actual label boxes from native paired supports')
 return True
def paired_panel_witness(group,light,dark,sx,sy,labels):
 # Actual retained source profile: exact same opaque panel color in both
 # themes. Preserve original five independently computed stable foreground
 # rays and all original distributed witness thresholds; no global color
 # or geometry tolerance and no expected matte substitution.
 if not(len(group)==5 and all(v['hit'] and v['hit']['name']==PANEL_NAME and v['hit']['owner']=='1000'for v in group)):return False
 if any(l['visible'] and l['rect']['x']-3<=sx<=l['rect']['right']+3 and l['rect']['y']-3<=sy<=l['rect']['bottom']+3 for l in labels):return False
 return light==dark==(224,221,205) and 0<max(abs(v-w)for v,w in zip(light,(232,223,206)))<12 and max(abs(v-w)for v,w in zip(dark,(48,47,45)))>=12
def paired_model_image(i,root,viewport):
 name=i['name'];need(i['full']==name+'-viewport.png'and i['model']==name+'-model.png','exact native paired source image identity')
 for f,length,sha in (('full','fullBytes','fullSha'),('model','modelBytes','modelSha')):
  b=(root/i[f]).read_bytes();need(len(b)==i[length]and SHA(b)==i[sha]and b.startswith(b'\x89PNG\r\n\x1a\n'),'actual native opposite-theme retained PNG bytes')
 with Image.open(root/i['full'])as f,Image.open(root/i['model'])as m:
  im=m.convert('RGB');clip=i['clip'];need(f.size==tuple(viewport)and im.size==(clip[2]-clip[0],clip[3]-clip[1])and f.convert('RGB').crop(tuple(clip)).tobytes()==im.tobytes(),'actual single opposite-theme viewport native PNG exact model crop')
  return im

def image_check(i,x,z,g,E,root,viewport,pair=None):
 c=x['camera'];r=c['rect'];need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['source']==z['source']==g['source']and x['camera']==z['camera']==g['camera']and x['raw']==z['raw']and x['theme']==z['theme']and c['nativeLost']is False,'stable actual current native source screenshot/geometry bracket')
 clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])];need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual complete current canvas screenshot integer clipping')
 name=i['name'];need(i['full']==name+'-viewport.png'and i['model']==name+'-model.png','exact source image names')
 for f,length,sha in (('full','fullBytes','fullSha'),('model','modelBytes','modelSha')):
  b=(root/i[f]).read_bytes();need(len(b)==i[length]and SHA(b)==i[sha]and b.startswith(b'\x89PNG\r\n\x1a\n'),'actual native source retained PNG bytes')
 with Image.open(root/i['full'])as f,Image.open(root/i['model'])as m:
  im=m.convert('RGB');need(f.size==tuple(viewport)and im.size==(clip[2]-clip[0],clip[3]-clip[1])and f.convert('RGB').crop(tuple(clip)).tobytes()==im.tobytes(),'actual single viewport native PNG exact model crop, not substitute composition')
  source=x['source'];a=source['asset'];label=x['layout']['label'];box=label['rect'];W,H=im.size
  points=[]
  for ny in range(1,8):
   for nx in range(1,10):
    X=round(W*nx/10);Y=round(H*ny/8);sx=clip[0]+X+.5;sy=clip[1]+Y+.5
    if label['visible']and box['x']-3<=sx<=box['right']+3 and box['y']-3<=sy<=box['bottom']+3:continue
    points.append((X,Y,sx-r['x'],sy-r['y']))
  req=dict(asset=a,pose=srcpose(source),camera=c,width=r['width'],height=r['height'],points=[[p[2]+dx,p[3]+dy]for p in points for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2))])
  anchor=None
  if a=='enhanced':need(label['visible'] is True and label['hidden'] is False and inside(box,r) and len(label['text'])>0,'actual readable floating source owner label in each named enhanced inspection image')
  if a=='enhanced'and label['visible']:
   d=label['dataset'];o=x['layout']['owner']['rect'];anchor=[float(d['anchorX'])+o['x']-r['x'],float(d['anchorY'])+o['y']-r['y']];req['points'].append(anchor)
  rays=oracle(['--rays'],req);need(len(rays)==len(req['points']),'exact independent source geometry ray sample roster')
  matte=(232,223,206)if x['theme']=='light'else(48,47,45);support=[];paper=[];fg=bg=0;pairedForeground=0
  for j,p in enumerate(points):
   group=rays[j*5:j*5+5];q=group[0]['hit'];diff=max(abs(v-w)for v,w in zip(im.getpixel(p[:2]),matte))
   if q and all(v['hit']and v['hit']['name']==q['name']for v in group):
    fg+=1
    if diff>=12:support.append((p[0],p[1],q['name']))
   elif all(v['hit']is None for v in group):
    bg+=1
    if diff<=4:paper.append((p[0],p[1]))
  # Source-bounded sparse witnesses, not per-material calibration or a
  # general silhouette acceptance metric. Every rendered frame must have
  # actual separated source-owned foreground and actual expected paper.
  if not distributed_foreground(support,W,H) and pair is not None:
   other,ox,oz,og=pair;paired_whole_identity(i,x,z,g,other,ox,oz,og,viewport);dark=paired_model_image(other,root,viewport);need(dark.size==im.size,'exact same native opposite-theme model image dimensions')
   for j,p in enumerate(points):
    group=rays[j*5:j*5+5];sx=clip[0]+p[0]+.5;sy=clip[1]+p[1]+.5
    if paired_panel_witness(group,im.getpixel(p[:2]),dark.getpixel(p[:2]),sx,sy,[label,ox['layout']['label']]):
     support.append((p[0],p[1],PANEL_NAME));pairedForeground+=1
  need(fg>=3 and distributed_foreground(support,W,H),'actual source geometric raster foreground at independent distributed stable ray hits')
  if bg:need(len(paper)>=max(1,math.ceil(bg*.90)),'actual source reciprocal stable ray-miss expected matte, no arbitrary whole-image background threshold')
  if anchor is not None:need(rays[-1]['hit']and rays[-1]['hit']['owner']==x['controls']['part']['value'],'actual visible floating label anchor reciprocally names true source foreground owner')
  return dict(name=name,asset=a,view=source['view'],part=x['controls']['part']['value'],pose=posekey(source),theme=x['theme'],foreground=len(support),pairedForeground=pairedForeground,predictedForeground=fg,matte=len(paper),predictedMatte=bg,labelOwner=anchor is not None)
def inventory(root):
 m=read(root/'artifact-inventory.json');files=m['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==set(files),'exact complete capture artifact file inventory')
 for n,r in files.items():
  b=(root/n).read_bytes();need(r=={'bytes':len(b),'sha256':SHA(b)},'exact retained capture artifact file digest')
 need(m['runner']==read(root/'runner.json'),'exact current artifact runner identity')
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 82$',s,re.M)and re.search(r'^# pass 82$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current exact modeled source regression 82 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-08-05-ficontec-fl300-fidelity-native.yml']+['scripts/equipment-models/08-05-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 expected=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceV2Commit='76d1b13d8735324009fe1b11d2a3928467d2c2b3',sourceV2Tree='16b7dbf9d92a4ceded2c475176da0c018d079c0a',sourceV3Commit='d68af8c24a5dac37687d18c28682637b01e8bc29',sourceV3Tree='923878691fa97dff37e1e0296579528838b0976c',priorSourceCommit='6568a6db4a1283ba736475d262107cd92fa8a2f7',priorSourceTree='959b5b7303256b59aedcf7320f72f6512ce0147a',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree']) and line['qaTree'] not in (FIRST_FAILED_TREE,SECOND_FAILED_TREE),'exact full approved original main to V2/V3/V4/V5.1 ancestry plus seven additive third native QA paths')
 return True
def frozen_inputs(root,common,revision,run,case=None):
 line=read(root/'lineage.json');need(line==read(common/'lineage.json'),'exact independent capture/current complete source-lineage receipt');exact_lineage(line,revision)
 for fn in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
  need((root/fn).read_bytes()==(common/fn).read_bytes(),'exact independently rebuilt current source/compiled fixture '+fn)
 manifest=read(root/'compiled-manifest.json')
 need(manifest['entry']==ENTRY and len({x['path']for x in manifest['files']})==len(manifest['files'])and set(manifest['roots']).issubset({x['path']for x in manifest['files']}),'exact current physical route compiled source manifest')
 for q in manifest['files']:
  p=root/'raw'/q['path'].lstrip('/');b=p.read_bytes();need(len(b)==q['bytes']and SHA(b)==q['sha256'] and b==(common/'raw'/q['path'].lstrip('/')).read_bytes(),'exact retained actual/fresh physical route compiled source bytes')
 need((root/'oracle.json').read_bytes()==(root/'oracle22.json').read_bytes(),'byte-identical pinned Node22/24 current source geometry oracles')
 tap(root/'source22.tap');tap(root/'source24.tap')
 if case:
  runner=read(root/'runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(run)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==revision and runner['GITHUB_REF']=='refs/heads/'+BRANCH and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact actual current natural capture runner revision')
  n=read(root/'first-natural-event.json');need(n==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH)and n['created']is True and n['forced']is n['deleted']is False,'exact first natural current source branch event')
def case_check(root,E,sites,dist,case,revision,run,common):
 st=read(root/'status.json');need(st=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'actual full completed native browser capture without errors')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];need(C['schema']=='bts.fl300.physical-native-capture.v1'and C['case']==case and C['revision']==revision and C['viewport']==viewport,'exact actual current source case identity')
 origin=C['origin'];need(re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and C['native']['url']==origin+ROOT,'actual current local native origin')
 total=inventory(root);frozen_inputs(root,common,revision,run,case)
 N=C['native'];raw=N['raw'];clock={};need(N['rawUnits']==units(raw)and N['writes']==[],'physical source viewer never writes detached scientific record')
 native_clock(N,N,raw,clock,True)
 for k in ('events','frames','hits','binds','interventions','blobs'):
  for v in N[k]:
   native_clock(v,N,raw,clock)
   if k=='blobs':
    blob_custody(v,N,origin)
    need(v['resolvedOrdinal']>v['ordinal'] and len(v['revocations'])==1,'actual exact original image creation, bytes and retirement')
    for r in v['revocations']:native_clock(r,N,raw,clock);need(r['ordinal']>v['ordinal'],'actual original source Blob revoke follows create')
 tokens={}
 for e in N['events']:
  need(type(e['token'])is int and e['token']>0 and e['stage']in('early','bubble','post-task') and e['trusted'] is True and e['targetCurrent'] is True,'actual typed trusted current source event owner')
  if e['stage']=='early':
   need(e['token']not in tokens,'unique actual early source native event token');tokens[e['token']]=[e]
  else:
   prior=tokens.get(e['token']);need(prior and e['ordinal']>prior[-1]['ordinal']and e['stage']not in {r['stage']for r in prior}and all(e[k]==prior[0][k]for k in ('type','id','view','tag','trusted','targetCurrent')),'actual native source event stage identity/chronology');prior.append(e)
 need(sorted(tokens)==list(range(1,len(tokens)+1)),'complete native source event token roster')
 frames={r['ordinal']:r for r in N['frames']};need(frames and len(frames)==len(N['frames'])and len(N['binds'])==1,'complete actual source native current renderer frame and grant')
 bind=N['binds'][0];need(bind['ownerMap']is True and bind['currentCanvas']is True and bind['canvas']==DOC,'actual native source renderer/owner map grant')
 last=None
 for r in N['frames']:
  native_frame_viewport(r)
  need(r['ordinal']>bind['ordinal'] and r['canvas']==DOC and r['currentCanvas']is True and r['scene']==bind['scene']and r['camera']==bind['camera']and r['context']==bind['context'] and not r['nativeLost']and not r['nativeLostAfter']and 'error' not in r and r['before']['bad']==r['after']['bad']==0 and r['after']['clears']>r['before']['clears']and r['after']['draws']>r['before']['draws'] and r['backing']==r['backingAfter'] and r['matte']==('e8dfce'if r['theme']=='light'else'302f2d'),'actual source successful current native frame draws/clear/context/theme')
  if last:need(last['afterOrdinal']<r['ordinal']and all(last['after'][k]<=r['before'][k]for k in ('clears','draws','bad','lossCalls','restoreCalls')),'actual current source native graphics event chronology')
  last=r
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry']),'unique actual source named native snapshots/geometry')
 nreq,paths,ctx=transport_check(C['transport'],N,E['source'],sites,dist,root,origin)
 for v in S.values():
  native_clock(v,N,raw,clock);need(v['frame']==C['transport']['frame']['id']and v['loader']==C['transport']['frame']['loaderId']and v['executionContext']==ctx and v['hidden']is False,'actual source current visible default document');snapshot_check(v,E,frames,viewport)
 hist={};meshes=0
 for g in G.values():native_clock(g,N,raw,clock);source_state(g['source'],E);camera_check(g['camera'],g['source'],frames,True);meshes+=source_shape(g,E,hist)
 need(sum(g['rawGeometry']for g in G.values())==(case=='desktop')and (case!='desktop'or G['light-enhanced-whole:geometry']['rawGeometry']is True),'exact raw typed native geometry desktop baseline owner')
 aa=C['actions'];images=C['images'];want,wi=action_roster(case);names=[a['name']for a in aa]
 if names and names[0]=='initial-light-theme':want=['initial-light-theme']+want
 need(names==want and [i['name']for i in images]==wi,'exact complete actual focused source action and screenshot roster')
 usedS=set();usedG=set();usedH=set();progress=[]
 for a in aa:
  x,z=S[a['before']],S[a['after']];need(a['before']==a['name']+':before'and a['after']==a['name']+':after','exact source action checkpoint names')
  if a['kind']=='asset':native_clock(a['result'],N,raw,clock)
  n=a['name'];k=a['kind'];partTargets={'select-left':'1006','select-pickup':'1009','select-upper-camera':'1010','select-coupon':'1013','select-console':'1015','parked-coupon-select':'1013','dark-left-select':'1006','dark-console-select':'1015','light-left-select':'1006','dark-cabinet-select':'1000','light-coupon-select':'1013','dark-coupon-select':'1013','light-console-select':'1015'}
  rayTargets={'click-stage':'1006','click-coupon':'1013','click-console':'1015'}
  if n in partTargets:need(k=='part'and a['target']==partTargets[n],'exact intended source physical part selection')
  elif n in rayTargets:need(k=='ray'and a['target']==rayTargets[n],'exact intended source native foreground ray owner')
  elif n.endswith('-view')or n=='restore-named-camera':
   v='whole'if n=='restore-named-camera'else n.split('-')[-2];v='head'if n=='pickup-only-head-view'else v
   need(k=='view'and a['target']==v,'exact intended source named camera action')
  elif n in ('old-direct','old-history','return-enhanced'):need(k=='asset'and a['target']=={'old-direct':'direct','old-history':'history','return-enhanced':'enhanced'}[n],'exact intended source reference transition')
  elif n in ('site-dark','initial-light-theme'):need(k=='theme'and a['target']==('dark'if n=='site-dark'else'light'),'exact intended native theme')
  elif n in ('carrier-shift','carrier-return','old-guard-open','old-guard-close','pickup-approach','pickup-park','old-head-approach','old-head-park'):need(k=='preview'and a['control']==('guard'if n.startswith('carrier')or '-guard-'in n else'head'),'exact intended dry physical control')
  else:need(k=={'native-wheel':'wheel','native-drag':'drag','gl-loss':'glLose','gl-blocked-preview':'glBlocked','gl-restore':'glRestore'}[n],'exact intended native camera/GL action')
  action_check(a,x,z,G,N,E,usedH);usedS.update((a['before'],a['after']))
  if 'geometry'in a:usedG.add(a['geometry'])
  progress.append((x['ordinal'],z['ordinal'],a['name']))
 need(usedH=={h['ordinal']for h in N['hits']}and len(usedH)==(3 if case=='desktop'else 0),'complete actual source pointer hit consumption, no orphan')
 checks=[];images_by_name={i['name']:i for i in images};need(len(images_by_name)==len(images),'exact unique native image names')
 for i in images:
  x,z=S[i['before']],S[i['after']];need(i['before']==i['name']+':before'and i['after']==i['name']+':after'and i['geometry']==i['name']+':geometry','exact source native image checkpoint ownership')
  pair=None
  if case!='desktop'and i['name']=='light-enhanced-whole':
   dark=images_by_name['dark-enhanced-whole'];pair=(dark,S[dark['before']],S[dark['after']],G[dark['geometry']])
  checks.append(image_check(i,x,z,G[i['geometry']],E,root,viewport,pair))
  v=checks[-1];n=i['name'];expected_theme='dark'if n.startswith('dark-')else'light';expected_asset='history'if 'original-history'in n else'direct'if 'original-direct'in n else'enhanced';expected_view=n.split('-')[-1]
  if n in ('light-parked-coupon','light-carrier-coupon','light-both-coupon'):expected_view='coupon'
  if n in ('light-both-head','light-pickup-only-head','light-restored-head'):expected_view='head'
  expected_pose={'light-carrier-coupon':'01','light-both-head':'11','light-both-coupon':'11','light-pickup-only-head':'10','light-original-direct-stage':'11'}.get(n,'00')
  need(v['theme']==expected_theme and v['asset']==expected_asset and v['view']==expected_view and v['pose']==expected_pose,'exact intended current source physical image mode/view/dry pose/theme')
  usedS.update((i['before'],i['after']));usedG.add(i['geometry']);progress.append((x['ordinal'],z['ordinal'],i['name']))
 tail=[x for x in S.values()if x['name']=='terminal:before'];need(len(tail)==1,'actual terminal native current source checkpoint');usedS.add('terminal:before')
 need(usedS==set(S)and usedG==set(G),'all exact native source current snapshot and geometry evidence consumed')
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<tail[0]['ordinal']<N['ordinal'],'actual non-overlapping action/image sequence before exact native terminal')
 need(all(a<=b for a,b in zip([clock[k]for k in sorted(clock)],[clock[k]for k in sorted(clock)][1:]))and max(clock)==N['ordinal'],'complete retained native ordinal/monotonic source chronology with terminal last')
 need(tail[0]['source']['asset']=='enhanced'and tail[0]['theme']=='dark'and tail[0]['graphics']['nativeLost']is False and N['stats']['bad']==0,'actual current source reconstruction recovered terminal native graphics')
 expectedAssets={'enhanced','direct','history'}if case=='desktop'else{'enhanced','history'if case=='narrow_390'else'direct'};need(set(hist)==expectedAssets,'actual complete current source+unchanged reference model identities')
 need(paths.count('/equipment/08-05/fl300.glb')==('direct'in hist)and paths.count('/simulations/crystal-palace/working-models/08-05.glb.gz')==('history'in hist)and len(N['blobs'])==(2 if 'history'in hist else 0),'exact native original source asset and embedded image request roster')
 if 'history'in hist:
  first=min(g['ordinal']for g in G.values()if g['source']['asset']=='history');need(all(b['ordinal']<b['revocations'][0]['ordinal']<first for b in N['blobs']),'actual original history native Blob retirement before source attached geometry')
 need(len(N['interventions'])==(2 if case=='desktop'else 0),'exact current source native GL intervention inventory')
 return dict(case=case,requests=nreq,paths=paths,snapshots=len(S),geometry=len(G),meshRows=meshes,actions=len(aa),images=checks,nativeRays=len(usedH),artifactMembers=total,sourceModes=sorted(hist))
def selftest():
 import copy
 ok=bad=0
 def pos(fn):nonlocal ok;fn();ok+=1
 def neg(fn):
  nonlocal bad
  try:fn()
  except (AssertionError,KeyError,TypeError,ValueError,IndexError):bad+=1
  else:raise AssertionError('accepted modeled physical evidence adversary')
 pos(lambda:need(units('A\x00\ud800')==[65,0,55296],'raw units'))
 neg(lambda:need(units('A\x00\ud800')==[65,0,0],'raw units'))
 p={'asset':'enhanced','headApproach':False,'carrierMoved':True,'guardOpen':False}
 pos(lambda:need(srcpose(p)==[False,True],'source pose'));neg(lambda:srcpose(dict(p,guardOpen=True)));neg(lambda:srcpose(dict(p,headApproach=1)))
 a=dict(count=1,itemSize=1,bytes=4,sha256=SHA(b'abcd'))
 pos(lambda:attr_check(dict(a,base64='YWJjZA=='),a,True));neg(lambda:attr_check(dict(a,base64='YWJjZQ=='),a,True));neg(lambda:attr_check(dict(a,bytes=8),a,False))
 N=dict(documentToken='doc',timeOrigin=124,ordinal=9,time=20,url='http://local',raw=None,rawUnits=None,writes=0)
 pos(lambda:native_clock(dict(N,ordinal=4,time=8),N,None,{}));neg(lambda:native_clock(dict(N,ordinal=4,time=8),N,None,{4:1}));neg(lambda:native_clock(dict(N,raw='forged'),N,None,{}));neg(lambda:native_clock(dict(N,writes=1),N,None,{}))
 pos(lambda:need(len(action_roster('desktop')[1])==15 and len(action_roster('narrow_390')[1])==7,'source image roster'))
 E=oracle([]);history={}
 def modeled(asset,key):
  src={'asset':asset,'view':'whole','active':'active-'+asset,'target':[0,0,0],'guardOpen':key[1]=='1'and asset=='direct','headApproach':key[0]=='1','carrierMoved':key[1]=='1'and asset=='enhanced'}
  rows=[]
  for q,z in zip(E['geometry'][asset],E['poses'][asset][key]):
   r=dict(q);r['matrix']=z['matrix'];m=r['matrix'];# Inverse compose via simple Gauss-Jordan on exact source matrix.
   A=[[m[c*4+i]for c in range(4)]+[float(i==j)for j in range(4)]for i in range(4)]
   for i in range(4):
    j=max(range(i,4),key=lambda j:abs(A[j][i]));A[i],A[j]=A[j],A[i];t=A[i][i];A[i]=[v/t for v in A[i]]
    for j in range(4):
     if i!=j:
      t=A[j][i];A[j]=[x-t*y for x,y in zip(A[j],A[i])]
   r['inverse']=[A[i][4+c]for c in range(4)for i in range(4)];r.update(uuid='mesh-'+asset+':'+str(q['path']),parentUUID='group-'+asset+':'+str(q['path'][:-1]),ancestorVisible=True);rows.append(r)
  return dict(source=src,meshes=rows,ownerMapSize=sum(r['owner']is not None for r in rows),rawGeometry=False)
 for asset,keys in [('enhanced',('00','01','10','11')),('direct',('00','11')),('history',('00',))]:
  for key in keys:
   g=modeled(asset,key);pos(lambda g=g:source_shape(g,E,history))
 g=modeled('enhanced','11')
 for change in ('owner','raw','matrix','parent','missing','active'):
  h=copy.deepcopy(g)
  if change=='owner':h['meshes'][0]['owner']='forged'
  elif change=='raw':h['meshes'][0]['position']['sha256']='0'*64
  elif change=='matrix':h['meshes'][0]['matrix'][12]+=.01
  elif change=='parent':h['meshes'][0]['parentUUID']='fake'
  elif change=='missing':h['meshes'].pop()
  else:h['source']['active']='replacement'
  neg(lambda h=h:source_shape(h,E,dict(history)))
 ev=[]
 for typ in ('keydown','input','change','keyup'):
  ev.append(dict(stage='early',id='flr-doc-part',type=typ,trusted=True,targetCurrent=True,tag='SELECT',key='ArrowDown'if typ in ('keydown','keyup')else None,selected=dict(value='1006')))
 pos(lambda:select_events(ev,'flr-doc-part',['ArrowDown'],['1006']))
 for change in ('trust','owner','missing','fakeValue','reorder'):
  e=copy.deepcopy(ev)
  if change=='trust':e[1]['trusted']=False
  elif change=='owner':e[2]['targetCurrent']=False
  elif change=='missing':e.pop(1)
  elif change=='fakeValue':e[1]['selected']['value']='1005'
  else:e[0]['key']='ArrowUp'
  neg(lambda e=e:select_events(e,'flr-doc-part',['ArrowDown'],['1006']))
 # Two current native transport causal corrections. The physical pause
 # retires at resumeCallNs; response reports the exact driver outstanding
 # token until resumedNs. Every original historical PNG is distinct.
 F=dict(id='F',loaderId='L',url='http://127.0.0.1:4444'+ROOT)
 pause=dict(ordinal=1,observedNs=100,resumeCallNs=120,resumedNs=130,previousActivePauseOrdinal=None,activePauseOrdinalAfterResume=None,pausedAfterResume=False)
 def tree(q,e,z,response=None):
  return [dict(kind='unpausedTreeQuery',ordinal=10,observedNs=q,params=dict(frameEventOrdinal=2,queryCallNs=q,frame=F,paused=False,activePauseOrdinal=None)),dict(kind='unpausedTreeConfirm',ordinal=11,observedNs=e,params=dict(frameEventOrdinal=2,queryEventOrdinal=10,queryCallNs=q,responseActivePauseOrdinal=response)),dict(kind='unpausedTreeReturn',ordinal=12,observedNs=z,params=dict(frameEventOrdinal=2,queryEventOrdinal=10,responseEventOrdinal=11,paused=False,activePauseOrdinal=None))]
 for q,e,z,response in [(10,11,12,None),(90,110,140,1),(90,125,140,1),(220,221,222,None)]:
  pos(lambda q=q,e=e,z=z,response=response:native_tree_pause_proof(tree(q,e,z,response),[pause],F))
 nested=dict(ordinal=2,observedNs=123,resumeCallNs=125,resumedNs=127,previousActivePauseOrdinal=1,activePauseOrdinalAfterResume=None,pausedAfterResume=False)
 pos(lambda:native_tree_pause_proof(tree(90,124,128,2),[pause,nested],F))
 older=dict(pause,resumedNs=124,activePauseOrdinalAfterResume=2,pausedAfterResume=True)
 pos(lambda:native_tree_pause_proof(tree(90,124,128,2),[older,nested],F))
 pos(lambda:native_tree_pause_proof(tree(128,129,131,None),[pause,nested],F))
 neg(lambda:native_tree_pause_proof(tree(90,124,128,2),[dict(older,activePauseOrdinalAfterResume=None,pausedAfterResume=False),nested],F))
 neg(lambda:native_tree_pause_proof(tree(90,124,128,2),[dict(older,activePauseOrdinalAfterResume=True),nested],F))
 neg(lambda:native_tree_pause_proof(tree(90,124,128,2),[dict(pause,activePauseOrdinalAfterResume=2,pausedAfterResume=True),nested],F))
 for q,e,z,response in [(110,111,112,None),(90,110,112,1),(90,110,140,None),(90,125,140,None),(90,110,140,True),(90,140,141,1),(100,101,140,1),(121,125,140,1),(90,123,125,1)]:
  neg(lambda q=q,e=e,z=z,response=response:native_tree_pause_proof(tree(q,e,z,response),[pause],F))
 for field in ('queryCallNs','frameEventOrdinal','activePauseOrdinal','responseEventOrdinal'):
  a=tree(10,11,12);k=2 if field=='responseEventOrdinal'else 0;a[k]['params'][field]=999
  neg(lambda a=a:native_tree_pause_proof(a,[pause],F))
 neg(lambda:native_tree_pause_proof(tree(90,124,140,2),[pause,dict(nested,observedNs=119)],F))
 source=E['source'];blobs=[dict(blobURL='blob:source/'+str(i),size=x['bytes'],sha256=x['sha256'],type=x['mime'])for i,x in enumerate(source['embedded'])];path='/simulations/crystal-palace/working-models/08-05.glb.gz'
 pos(lambda:historical_png_bijection(blobs,source,[path]));pos(lambda:historical_png_bijection(list(reversed(blobs)),source,[path]));pos(lambda:historical_png_bijection([],source,[]))
 for q,paths in [(blobs,[]),([], [path]),([blobs[0]],[path]),([blobs[0],dict(blobs[0],blobURL=blobs[1]['blobURL'])],[path]),([blobs[0],dict(blobs[1],blobURL=blobs[0]['blobURL'])],[path]),([blobs[0],dict(blobs[1],size=1)],[path]),([blobs[0],dict(blobs[1],type='image/jpeg')],[path]),(blobs,[path,path])]:
  neg(lambda q=q,paths=paths:historical_png_bijection(q,source,paths))
 # Exact current native frame CSS fractions observed in the immutable
 # second actual desktop and 768 source captures. This is a modeled replay.
 for W,H,bh,vh in ((1360,676.796875,676,677),(703,360.953125,360,361),(255,340,340,340),(325,340,340,340),(320,500.5,500,501)):
  r=dict(rect=dict(x=0,y=0,width=W,height=H,right=W,bottom=H),pixelRatio=1,backing=[W,bh],backingAfter=[W,bh],viewport=[0,0,W,vh],viewportAfter=[0,0,W,vh])
  pos(lambda r=r:native_frame_viewport(r))
  for k,val in (('backing',[W,bh+1]),('viewportAfter',[0,0,W,vh+1]),('viewport',[0,0,W,vh-1]),('pixelRatio',1.01),('backingAfter',[W,bh+1])):
   neg(lambda r=r,k=k,val=val:native_frame_viewport(dict(r,**{k:val})))
 origin='http://127.0.0.1:45621';doc=origin+ROOT;uri='blob:'+origin+'/8c55e7a4-7ddc-4a87-b908-1ca36a8ebbf9'
 N=dict(documentToken='D',timeOrigin=123.,ordinal=99,time=99.,url=doc,raw='x\x00\ud800',rawUnits=[120,0,55296],writes=[])
 b=dict(N,ordinal=10,time=10.,writes=0,documentURL=doc,blobURL=uri,revocations=[dict(N,ordinal=20,time=20.,writes=0,documentURL=doc,blobURL=uri)])
 pos(lambda:blob_custody(b,N,origin));clock={};pos(lambda:(native_clock(b,N,N['raw'],clock),native_clock(b['revocations'][0],N,N['raw'],clock)))
 for change in (dict(url=uri),dict(documentURL=uri),dict(blobURL=doc),dict(blobURL='blob:https://other.invalid/8c55e7a4-7ddc-4a87-b908-1ca36a8ebbf9'),dict(documentToken='foreign'),dict(raw='other'),dict(revocations=[]),dict(revocations=[dict(b['revocations'][0],blobURL=doc)]),dict(revocations=[dict(b['revocations'][0],documentURL=uri)]),dict(revocations=[dict(b['revocations'][0],ordinal=100)])):
  neg(lambda change=change:blob_custody(dict(b,**change),N,origin))
 F=dict(id='F',loaderId='L',url=doc);req=dict(url=uri,documentURL=doc,frameId='F',loaderId='L',type='Fetch',method='GET',timestamp=3.);res=dict(url=uri,frameId='F',loaderId='L',type='Fetch',status=200)
 R={'donor':dict(url=origin+path,documentURL=doc,frameId='F',loaderId='L')};Z={'donor':dict(time=2.)}
 pos(lambda:blob_transport_join(b,req,res,{},N,F,R,Z,origin))
 for change in (dict(url='blob:'+origin+'/00000000-0000-0000-0000-000000000000'),dict(documentURL=uri),dict(type='Image'),dict(frameId='foreign'),dict(loaderId='foreign'),dict(timestamp=1.)):
  neg(lambda change=change:blob_transport_join(b,dict(req,**change),res,{},N,F,R,Z,origin))
 neg(lambda:blob_transport_join(b,req,dict(res,type='Image'),{},N,F,R,Z,origin));neg(lambda:blob_transport_join(b,req,res,{},N,F,{},Z,origin))
 # Native retained narrow whole source paired panel case (only modeled
 # source receipt/observed RGB samples; actual previous ZIPs immutable).
 import copy
 rect0=dict(x=25,y=100,width=255,height=340,right=280,bottom=440)
 lab=dict(visible=True,hidden=False,rect=dict(x=30,y=105,width=100,height=20,right=130,bottom=125))
 src=dict(asset='enhanced',view='whole',headApproach=False,carrierMoved=False,guardOpen=False,active='source-active',target=[0,.9,0])
 cam=dict(scene='scene',camera='camera',context=1,rect=rect0,renderOrdinal=1,pixelRatio=1,nativeLost=False,projection=[1]*16,matrix=[2]*16,backing=[255,340])
 base=dict(documentToken='D',url='http://127.0.0.1:1'+ROOT,timeOrigin=10.,raw=None,rawUnits=None,writes=0,source=src)
 x=dict(base,ordinal=10,theme='light',camera=cam,layout=dict(label=lab),controls=dict(part=dict(value='1000')));z=dict(x,ordinal=14)
 panel=dict(path=[0,2],name=PANEL_NAME,owner='1000',visible=True,ancestorVisible=True,material=PANEL_MATERIAL,uuid='panel-uuid')
 g=dict(base,ordinal=11,afterOrdinal=12,camera=cam,rawGeometry=False,ownerMapSize=1,meshes=[panel])
 dcam=dict(cam,renderOrdinal=20);ox=dict(x,ordinal=20,theme='dark',camera=dcam);oz=dict(ox,ordinal=24);og=dict(g,ordinal=21,afterOrdinal=22,camera=dcam)
 i=dict(name='light-enhanced-whole',clip=[25,100,280,440]);other=dict(name='dark-enhanced-whole',clip=i['clip'])
 pos(lambda:paired_whole_identity(i,x,z,g,other,ox,oz,og,[320,844]))
 for change in (dict(other,name='dark-enhanced-stage'),dict(other,clip=[25,100,279,440])):
  neg(lambda change=change:paired_whole_identity(i,x,z,g,change,ox,oz,og,[320,844]))
 neg(lambda:paired_whole_identity(i,x,z,g,other,ox,oz,og,[1440,1000]))
 for field,value in (('scene','foreign'),('camera','foreign'),('context',99),('projection',[0]*16),('backing',[254,340]),('rect',dict(rect0,width=254)),('nativeLost',True)):
  c2=dict(dcam,**{field:value});neg(lambda c2=c2:paired_whole_identity(i,x,z,g,other,dict(ox,camera=c2),dict(oz,camera=c2),dict(og,camera=c2),[320,844]))
 for changed in (dict(panel,uuid='replacement'),dict(panel,visible=False),dict(panel,material=[dict(PANEL_MATERIAL[0],transparent=True)])):
  neg(lambda changed=changed:paired_whole_identity(i,x,z,g,other,ox,oz,dict(og,meshes=[changed]),[320,844]))
 for field,value in (('active','other'),('carrierMoved',True),('view','stage')):
  p2=dict(src,**{field:value});neg(lambda p2=p2:paired_whole_identity(i,x,z,g,other,dict(ox,source=p2),dict(oz,source=p2),dict(og,source=p2),[320,844]))
 group=[dict(hit=dict(name=PANEL_NAME,owner='1000'))for _ in range(5)];rgb=(224,221,205);labels=[lab,lab]
 for W,H,points in ((255,340,[(51,212),(76,212),(102,212),(128,212),(102,254),(128,254)]),(325,340,[(98,212),(130,212),(162,212),(98,254),(130,254),(162,254)]),(703,360,[(281,225),(352,225),(281,270),(352,270)])):
  for xx,yy in points:pos(lambda xx=xx,yy=yy:need(paired_panel_witness(group,rgb,rgb,25+xx+.5,100+yy+.5,labels),'actual prior exact source panel pixel'))
  support=[(xx,yy,PANEL_NAME)for xx,yy in points];need(distributed_foreground(support,W,H),'exact distributed actual paired source samples')
 for light,dark in (((232,223,206),(232,223,206)),(rgb,(225,221,205)),((223,221,205),(223,221,205)),(rgb,(48,47,45)),((255,0,255),(255,0,255))):
  neg(lambda light=light,dark=dark:need(paired_panel_witness(group,light,dark,150,300,labels),'paired malformed color rejected'))
 for badgroup in (group[:4],[dict(hit=None)]+group[1:],[dict(hit=dict(name='foreign',owner='1000'))]+group[1:],[dict(hit=dict(name=PANEL_NAME,owner='999'))]+group[1:]):
  neg(lambda badgroup=badgroup:need(paired_panel_witness(badgroup,rgb,rgb,150,300,labels),'paired malformed five-ray owner rejected'))
 exclusion=dict(lab,rect=dict(x=145,y=295,width=10,height=10,right=155,bottom=305))
 for ll in ([exclusion,lab],[lab,exclusion]):neg(lambda ll=ll:need(paired_panel_witness(group,rgb,rgb,150,300,ll),'both exact source label exclusions'))
 # Exact current source chain had two intermediate source-only commits.
 qa=['.github/workflows/equipment-08-05-ficontec-fl300-fidelity-native.yml']+['scripts/equipment-models/08-05-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 revision='1'*40
 line=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceV2Commit='76d1b13d8735324009fe1b11d2a3928467d2c2b3',sourceV2Tree='16b7dbf9d92a4ceded2c475176da0c018d079c0a',sourceV3Commit='d68af8c24a5dac37687d18c28682637b01e8bc29',sourceV3Tree='923878691fa97dff37e1e0296579528838b0976c',priorSourceCommit='6568a6db4a1283ba736475d262107cd92fa8a2f7',priorSourceTree='959b5b7303256b59aedcf7320f72f6512ce0147a',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaTree='2'*40,qaPaths=sorted(qa))
 pos(lambda:exact_lineage(line,revision))
 for field in ('baseTree','sourceV2Commit','sourceV2Tree','sourceV3Commit','sourceV3Tree','priorSourceCommit','priorSourceTree','sourceTree','qa'):
  neg(lambda field=field:exact_lineage(dict(line,**{field:'0'*40}),revision))
 for field in ('sourceV2Commit','sourceV3Commit'):
  h=dict(line);h.pop(field);neg(lambda h=h:exact_lineage(h,revision))
 neg(lambda:exact_lineage(dict(line,qaTree=FIRST_FAILED_TREE),revision));neg(lambda:exact_lineage(dict(line,qaTree=SECOND_FAILED_TREE),revision));neg(lambda:exact_lineage(dict(line,qaPaths=qa[:-1]+['forged-path']),revision))
 print(json.dumps(dict(positive=ok,negative=bad),separators=(',',':')))
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run');p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--first-failed-root',type=pathlib.Path);p.add_argument('--second-failed-root',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 common=a.independent;prior=prior_guard(a.prior_root);first=first_failed_guard(a.first_failed_root);second=second_failed_guard(a.second_failed_root,common);frozen_inputs(common,common,a.revision,a.run)
 E=read(common/'oracle.json');need(E==oracle([])and E['triangles']==50904,'fresh current exact canonical three-mode physical source geometry independently recomputed')
 sites=read(common/'sites.json');need(len(sites)==2 and {x['phase']for x in sites}=={'render','ray'},'actual current physical compiled source AST site roster')
 jobs=read(a.jobs);j=jobs['jobs'];names={x['name']:x for x in j};expected={'capture ('+q+')'for q in CASES}|{'strict-union'}
 need(jobs['total_count']==len(j)==len(names)==5 and set(names)==expected and all(x['head_sha']==a.revision and x['run_id']==int(a.run)and x['head_branch']==BRANCH and x['run_attempt']==1 for x in j),'exact current first natural official native job roster')
 need(all(names['capture ('+q+')']['status']=='completed'and names['capture ('+q+')']['conclusion']=='success'for q in CASES),'all four official actual current native capture jobs success')
 rows=[]
 for case in CASES:rows.append(case_check(a.input/('fl300-physical-'+case),E,sites,common/'published',case,a.revision,a.run,common))
 print(json.dumps(dict(schema='bts.fl300.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,prior=prior,firstFailed=first,secondFailed=second,rows=rows,scope='Current standalone physical geometry, dry visual source controls and native browser proof only; not actual hardware, physical Quest, formal engineering, or public release.'),ensure_ascii=True,separators=(',',':')))
if __name__=='__main__':main()
