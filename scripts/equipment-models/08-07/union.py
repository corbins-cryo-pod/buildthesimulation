"""Independent additive actual-native QA verifier. No instrument or biological claim."""
import argparse,base64,copy,functools,gzip,struct,hashlib,io,json,math,pathlib,re,sys,urllib.parse,subprocess,zipfile
from fontTools.ttLib import TTFont
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
from ray import nearest,nearest_documentary,ray as independent_ray,project,point
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/08-07/review/';ENTRY=ROOT+'index.html'
BRANCH='refs/heads/equipment/qa-08-07-evg810-third-source-v4'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BASE_TREE='be02ea4d232a3c6db5989f4f9feedb3854cdd550';SOURCE_TREE='539f5625a9deace8231f0cef6ef8cd67675ad6cc'
SOURCE_COMMIT='da813e81bc2b3a56565135e8462cce71c18b8c53'
PREVIOUS_SOURCE_COMMIT='37383bab8be356a55c9f771537616778833cdc98';PREVIOUS_SOURCE_TREE='911691d346a35841a75cc265e9b97faca4085306'
PRIOR_RUN=53090571102;PRIOR_HEAD='8a549e8f030ed9300eb5bda25a57735961484ace';PRIOR_BRANCH='equipment/qa-08-07-evg810-first-source-v3';PRIOR_TREE='097e6626f51c2f361b423578d64511de807fd0cd'
PRIOR_ROSTER={'jobs': 'c01631a585764cd1aacd0d09c65bb4b064d4f7303fcc30240180eed89f2b0575', 'artifacts': '205319dda490dd56c2f718c59c41b299ae7534d15cb616e60d0e8b976ee9c39d', 'archives': {'normal': {'bytes': 7732719, 'sha256': 'd0e90f543be9b84bbda074f6083f7789d7283f43f6e81b8a9128cb88f7f5ef14', 'members': {'artifact-inventory.json': '2d4ff8fea2e605123c6b0f886e39807bf55e806a048c9d3b77ce3fb2616ba436', 'build.log': '6b51331310bc400486bf05e9e4ca3fa11871d34a8834b606ac6a00b5596b7428', 'built-index.json': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'compiled/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/candidate-ast.json': 'd6d4947a10aa2aed6913e13ac248b9cd2f18c102669a05d46a881e14a70c85dd', 'compiled/candidate-manifest.json': 'd8d61e9d625d17657b80e873240d0e36fe11db82d1a5c679dc92f711aad4d7e2', 'compiled/manifest.json': 'e73771bf67dd55e2b7cc5fbd81d2f7a446f88d1abe96dd5b896321c7c2e7f256', 'compiled/raw/_astro/BufferGeometryUtils.C2ZuqmFE.js': '842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756', 'compiled/raw/_astro/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/raw/_astro/OrbitControls.CvX0IEyR.js': 'd20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367', 'compiled/raw/_astro/SiteSearch.CyoqXoau.js': 'b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2', 'compiled/raw/_astro/client.BpK0GUeu.js': '50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10', 'compiled/raw/_astro/hooks.module.Dtm_W4Ov.js': '017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703', 'compiled/raw/_astro/jsxRuntime.module.DyQSt29u.js': '898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089', 'compiled/raw/_astro/preact.module.D9mvYqus.js': 'ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3', 'compiled/raw/_astro/preload-helper.BlTxHScW.js': '1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b', 'compiled/raw/_astro/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js': '4b43e73087748d91e298d192eaa11622505c8518728608ead26bd128c580b218', 'compiled/raw/_astro/signals.module.B3kLpxlL.js': 'fe6b61f48267a414ecdde88131c89cfc708b0c684c2fdb84b547061e97b259fd', 'compiled/raw/_astro/three.core.NlUKceL7.js': '892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d', 'compiled/raw/_astro/three.module.CPZQEbcc.js': '4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef', 'compiled/raw/scripts/theme.js': 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9', 'compiled/raw/scripts/viewer-theme.js': 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6', 'compiled/raw/simulations/equipment/08-07/review/index.html': '866369c72b42ccb70b53eff71e1c01f405ee5b39f4a41e773dff84b795e59ad6', 'compiled/raw-manifest.json': 'a8df41b46d1b8bee41c68b522884de08289bff0f91d03d97144a1a0259e35f57', 'compiled/retention-status.json': 'b8ade906d6e6e547438748a06f802a6cf4869916d1644cda41dc693858e8c506', 'compiled/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js': '4b43e73087748d91e298d192eaa11622505c8518728608ead26bd128c580b218', 'compiled/route-graph.json': '4ae5dd1525ad26bddd5a42c21f598a9aef91055c5a91c3fe8b6ea35f861d9cfd', 'expected22.json': '942ab3226db723aee8657002db13365149d9cef00820c57d771677550636592a', 'expected24.json': '942ab3226db723aee8657002db13365149d9cef00820c57d771677550636592a', 'first-natural-event.json': '7b33aeb5b42b418ab0b449bd61c0fa63e4e51fc7bc516c3bd53440dc2df1322f', 'graph.json': 'c350ab765328eca722f6f675edf11a85cea5de06f8c8e2dca06ac2a662cccc18', 'lineage.json': '551e69f61b0e9ee6ccfb1924abe2c841ac7ca9c12a92b19418e90a42be515086', 'minifier-fixture.json': 'd2447c2a9830bae2d6382e7249265f0b07e5a8a407da0f7973a1d17d5ed3b3f2', 'node22.txt': 'bf858723f13b5c583ba79ce46e4812e300122960b425a935d7facd7d95eb4d7a', 'node24.txt': 'b97641592daa193e7ff61a44969dabe6aeff702ee4a0e12ca0c53760af079466', 'original22.tap': 'd3eced9af073cfbcb68abd952c38c317312c097996a83cfdd08978b289c55b22', 'original24.tap': '905fe392c48568db355a3e5c7ec50f410cf2de09ae215def1f7a6618cd90abe6', 'runner.json': '9a7b13e4cef20666a6bc56203b6d2b1b29718d16f598ddfeaead03d5c60231bf', 'scan.json': '0ed5b5d4628a970fffb88e142bd58d84ae0c26ff985ea8de5d9d0e4e85f38620', 'scan22-selftest.json': 'abcb1bce25c1beae3c57827215f7bf0402250242aafb99dcb673a9262bc4fb40', 'scan24-selftest.json': 'abcb1bce25c1beae3c57827215f7bf0402250242aafb99dcb673a9262bc4fb40', 'source-pins.json': '79fc0374891ef163315df490204fc30ce5e039744228f5aa75a0fe99d5b0997a', 'source22.tap': '3a33a4b28c058c71f3f6840490f215ae6e3e17bca34e9ca65259ddc0e9786158', 'source24.tap': '9207d2867f54f0cc4074151e1448650a8a15ccf134e9dd2bfea40b1d9e730f4b'}}, 'strict': {'bytes': 358639, 'sha256': '79d0216f5069a35ab6bb552b35ac5bcb410946cc4426601795276bc8ea515763', 'members': {'build.log': 'fc3c41575dc6df66cdec0e0098d9c6bdbd01af55f9ffecab30fc303cf8a7b0d0', 'compiled/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'built-index.json': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'compiled/candidate-ast.json': 'd6d4947a10aa2aed6913e13ac248b9cd2f18c102669a05d46a881e14a70c85dd', 'compiled/candidate-manifest.json': 'd8d61e9d625d17657b80e873240d0e36fe11db82d1a5c679dc92f711aad4d7e2', 'compiled/raw/_astro/BufferGeometryUtils.C2ZuqmFE.js': '842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756', 'compiled/manifest.json': 'e73771bf67dd55e2b7cc5fbd81d2f7a446f88d1abe96dd5b896321c7c2e7f256', 'compiled/raw/_astro/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/raw/_astro/OrbitControls.CvX0IEyR.js': 'd20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367', 'compiled/raw/_astro/SiteSearch.CyoqXoau.js': 'b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2', 'compiled/raw/_astro/client.BpK0GUeu.js': '50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10', 'compiled/raw/_astro/hooks.module.Dtm_W4Ov.js': '017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703', 'compiled/raw/_astro/jsxRuntime.module.DyQSt29u.js': '898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089', 'compiled/raw/_astro/preact.module.D9mvYqus.js': 'ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3', 'compiled/raw/_astro/preload-helper.BlTxHScW.js': '1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b', 'compiled/raw/_astro/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js': '4b43e73087748d91e298d192eaa11622505c8518728608ead26bd128c580b218', 'compiled/raw/_astro/signals.module.B3kLpxlL.js': 'fe6b61f48267a414ecdde88131c89cfc708b0c684c2fdb84b547061e97b259fd', 'compiled/raw/_astro/three.core.NlUKceL7.js': '892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d', 'compiled/raw/_astro/three.module.CPZQEbcc.js': '4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef', 'compiled/raw/scripts/theme.js': 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9', 'compiled/raw/scripts/viewer-theme.js': 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6', 'compiled/raw-manifest.json': 'a8df41b46d1b8bee41c68b522884de08289bff0f91d03d97144a1a0259e35f57', 'compiled/raw/simulations/equipment/08-07/review/index.html': '866369c72b42ccb70b53eff71e1c01f405ee5b39f4a41e773dff84b795e59ad6', 'compiled/retention-status.json': 'b8ade906d6e6e547438748a06f802a6cf4869916d1644cda41dc693858e8c506', 'compiled/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js': '4b43e73087748d91e298d192eaa11622505c8518728608ead26bd128c580b218', 'compiled/route-graph.json': '4ae5dd1525ad26bddd5a42c21f598a9aef91055c5a91c3fe8b6ea35f861d9cfd', 'graph.json': 'c350ab765328eca722f6f675edf11a85cea5de06f8c8e2dca06ac2a662cccc18', 'lineage.json': '551e69f61b0e9ee6ccfb1924abe2c841ac7ca9c12a92b19418e90a42be515086', 'minifier-fixture.json': 'd2447c2a9830bae2d6382e7249265f0b07e5a8a407da0f7973a1d17d5ed3b3f2', 'scan.json': '0ed5b5d4628a970fffb88e142bd58d84ae0c26ff985ea8de5d9d0e4e85f38620', 'source-pins.json': '79fc0374891ef163315df490204fc30ce5e039744228f5aa75a0fe99d5b0997a'}}}}
PRIOR_MARK={'run': 53090571102, 'head': '8a549e8f030ed9300eb5bda25a57735961484ace', 'conclusion': 'failure', 'captureCount': 13, 'strict': 'failure', 'native': False, 'reason': 'finite compiled registry not discovered by first QA scanner; build-index empty'}
KEY='bts.equipment.08-07.coverage-review.v1';DOC='evga-doc-model';DESK='evga-cov-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>EVG810 QA independent peer</title><p>Independent storage peer only.</p>\n'
ICONS={'/favicon.ico','/favicon-16.png','/favicon-32.png','/apple-touch-icon.png','/site.webmanifest','/android-chrome-192.png','/android-chrome-512.png'}
SHA=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise AssertionError(m)
def read(p):return json.loads(pathlib.Path(p).read_text())
def unique_pairs(rows):
 d={}
 for k,v in rows:need(k not in d,'duplicate canonical key');d[k]=v
 return d
def units(x):
 if x is None:return None
 b=x.encode('utf-16-le','surrogatepass');return [int.from_bytes(b[i:i+2],'little')for i in range(0,len(b),2)]
def canonical(s):return json.dumps(s,ensure_ascii=True,separators=(',',':'))
FACES=('A','B');PROFILES=('even','centre','rim');CAP=12;THRESHOLD=8;MARKLIMIT=4
SCHEMA='bts.evg810.coverage-review.v1'
SITES=[]
for y in range(-3,4):
 for x in range(-3,4):
  if x*x+y*y<=10:SITES.append(dict(id='P'+str(len(SITES)+1).zfill(2),x=x,y=y,zone='core'if x*x+y*y<=2 else'middle'if x*x+y*y<=5 else'rim'))
SITE_IDS=tuple(x['id']for x in SITES);CENTRE=next(x['id']for x in SITES if x['x']==x['y']==0)
WEIGHTS=dict(even=dict(core=2,middle=2,rim=2),centre=dict(core=4,middle=2,rim=1),rim=dict(core=1,middle=2,rim=4))
def state(raw):
 if raw is None:return dict(schema=SCHEMA,equipment='08-07',revision=0,face='A',profile='even',site=CENTRE,counts={f:dict(even=0,centre=0,rim=0)for f in FACES})
 need(type(raw)is str,'canonical fictional coverage state');s=json.loads(raw,object_pairs_hook=unique_pairs)
 need(type(s)is dict and list(s)==['schema','equipment','revision','face','profile','site','counts']and s['schema']==SCHEMA and s['equipment']=='08-07'and type(s['revision'])is int and 0<=s['revision']<=2**53-1 and s['face']in FACES and s['profile']in PROFILES and s['site']in SITE_IDS and type(s['counts'])is dict and tuple(s['counts'])==FACES,'strict canonical coverage fields')
 need(all(type(c)is dict and tuple(c)==PROFILES and all(type(v)is int and 0<=v<=MARKLIMIT for v in c.values())for c in s['counts'].values())and sum(sum(c.values())for c in s['counts'].values())<=s['revision']and canonical(s)==raw,'strict fictional marks and current revision');return s
def transition(s,a):
 need(type(a)is list and 1<=len(a)<=3 and s['revision']<2**53-1,'exact typed fictional coverage action');v=copy.deepcopy(s);v['revision']+=1;k=a[0]
 if k in ('face','profile','site'):need(len(a)==2,'exact value action');v[k]=a[1]
 elif k=='inspect':need(len(a)==3,'exact face/locus action');v['face'],v['site']=a[1:]
 elif k=='mark':need(len(a)==1 and v['counts'][v['face']][v['profile']]<MARKLIMIT,'exact finite mark limit');v['counts'][v['face']][v['profile']]+=1
 elif k=='reset':need(len(a)==1,'exact reset');v=dict(state(None),revision=v['revision'])
 else:need(False,'unsupported coverage action')
 return state(canonical(v))
def solve_face(c):
 rows=[{**p,'score':min(CAP,2*c['even']+WEIGHTS['centre'][p['zone']]*c['centre']+WEIGHTS['rim'][p['zone']]*c['rim'])}for p in SITES]
 total=sum(p['score']for p in rows);lo=min(p['score']for p in rows);hi=max(p['score']for p in rows);zones=[]
 for zone in('core','middle','rim'):
  q=[p for p in rows if p['zone']==zone];z=sum(p['score']for p in q);zones.append(dict(zone=zone,count=len(q),total=z,mean=z/(len(q)*CAP)))
 return dict(counts=dict(c),rows=rows,total=total,mean=total/(len(rows)*CAP),min=lo,max=hi,range=hi-lo,above=sum(p['score']>=THRESHOLD for p in rows),loci=len(rows),threshold=THRESHOLD,zones=zones)
def solve(s):
 r={f:solve_face(s['counts'][f])for f in FACES};return dict(faces=r,selected=dict(face=s['face'],site=s['site'],**{f:next(x['score']for x in r[f]['rows']if x['id']==s['site'])for f in FACES}),scope='Integer fictional marks on two independent surfaces. No time, gas, pressure, RF, chemistry, actual surface activation, calibrated uniformity, process yield or bond strength.',measured=False,calibrated=False)
def report(s):return dict(schema='bts.evg810.coverage-report.v1',equipment='08-07',revision=s['revision'],parameters={k:s[k]for k in ('face','profile','site')},cap=CAP,threshold=THRESHOLD,weights=WEIGHTS,**solve(s),note='Derived educational report. Not an importable state or physical result.')
def score_color(n):return '#'+''.join(format(math.floor(v+([217,182,111][i]-v)*n/12+.5),'02x')for i,v in enumerate([85,78,70]))
def marker_ink(n):
 def lum(h):
  rgb=[int(h[i:i+2],16)/255 for i in(1,3,5)];return sum(w*(c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4)for c,w in zip(rgb,(.2126,.7152,.0722)))
 L=lum(score_color(n));return '#141311'if(L+.05)/(lum('#141311')+.05)>(lum('#fff5df')+.05)/(L+.05)else'#fff5df'
def drawing_view(s):return s['documentary']['part']
DIRECT_PARTS={"0":["Lower chamber cabinet","front"],"1":["Footprint reference","front"],"2":["Cabinet door and latch","front"],"4":["Glazing support frame","front"],"16":["Transparent inspection enclosure","front"],"20":["Equipment deck","front"],"21":["Deck channels","front"],"43":["Accessory rack","rack"],"47":["Accessory shelf faces","rack"],"52":["Rack knobs","rack"],"60":["Monitor mount","console"],"63":["Monitor enclosure and screen","console"],"66":["Console shelf and keyboard","console"],"68":["Keyboard keys","console"],"116":["Trackball and mount","console"],"118":["Lower reaction chamber","chamber"],"119":["Stage flange and recess","chamber"],"121":["Coupon carrier","coupon"],"122":["Three support pins","coupon"],"125":["Inert coupon body","coupon"],"126":["Face A marker","coupon"],"127":["Face B marker","coupon"],"129":["Chamber lid assembly","chamber"],"134":["Lift column and brace","chamber"]}
HISTORY_PARTS={"0":["Historical rear clear panel","front"],"1":["Historical base supports","front"],"9":["Historical console trackball and keypad","console"],"11":["Historical keypad buttons","console"],"66":["Historical coupon guide insert","coupon"],"67":["Historical cover rim and cap","chamber"],"70":["Historical fork and tips","chamber"],"74":["Historical upper cover and witness","chamber"],"76":["Historical tank floor","chamber"],"77":["Historical coupon backbone","coupon"],"78":["Historical A/B index dots","coupon"],"83":["Historical blue face A","coupon"],"84":["Historical lavender face B","coupon"],"85":["Historical EVG badge","front"],"86":["Historical hinge pedestals","chamber"],"88":["Historical flange fasteners","chamber"],"100":["Historical chamber mount and hinge","chamber"],"103":["Historical keyboard tray","console"],"104":["Historical blank connectors","rear"],"107":["Historical upright anchors","front"],"111":["Historical two-hand cap shapes","chamber"],"113":["Historical inactive monitor","console"],"115":["Historical inert chuck disk","coupon"],"117":["Historical control housings","chamber"],"119":["Historical lower and main plinths","front"],"120":["Historical lower chamber and flange","chamber"],"123":["Historical clear frame uprights","front"],"127":["Historical service door","front"],"128":["Historical display mount and panel","console"],"130":["Historical perforated deck","chamber"],"132":["Historical pin guides","coupon"],"135":["Historical three pin shapes","coupon"],"138":["Historical rear service vents","rear"],"148":["Historical rear service cap","rear"],"151":["Historical service latch assembly","front"],"154":["Historical clear side panels","front"],"156":["Historical accessory rack and plates","rack"],"162":["Historical rack window and pulls","rack"],"166":["Historical rack fasteners and toe","rack"],"172":["Historical rack vent lines","rack"],"192":["Historical thin mating lip","chamber"],"194":["Historical top headers","front"]}
def parts(asset):
 need(asset in('direct','history'),'exact source asset');return DIRECT_PARTS if asset=='direct'else HISTORY_PARTS
def preview_key(g):
 need(all(g[k]in('true','false')for k in('lidPreview','flipPreview','loadPreview')),'exact native authored direct pose')
 return ''.join('1'if g[k]=='true'else'0'for k in('lidPreview','flipPreview','loadPreview'))
def layout_key(s):return ':'.join([s['face'],s['profile'],s['site'],*(str(s['counts'][f][p])for f in FACES for p in PROFILES)])
def fmt3(v):
 from decimal import Decimal,ROUND_HALF_UP
 return format(Decimal.from_float(float(v)).quantize(Decimal('.001'),rounding=ROUND_HALF_UP),'.3f')
def summary_values(s):
 a=solve(s)['faces'];return [[f,str(q['counts']['even']),str(q['counts']['centre']),str(q['counts']['rim']),fmt3(q['mean']),str(q['min'])+' / '+str(q['max']),str(q['range']),str(q['above'])+' / '+str(q['loci'])]for f,q in a.items()]
def table_values(s):
 return [[p['id'],p['zone'],str(solve(s)['faces']['A']['rows'][i]['score']),str(solve(s)['faces']['B']['rows'][i]['score'])]for i,p in enumerate(SITES)]


def equal_numeric(a,b,eps=2e-12):
 if type(a)is bool or type(b)is bool:return a is b
 if isinstance(a,(int,float))and isinstance(b,(int,float)):return math.isfinite(a)and math.isfinite(b)and abs(a-b)<=eps*max(1,abs(a),abs(b))
 if isinstance(a,list)and isinstance(b,list):return len(a)==len(b)and all(equal_numeric(x,y,eps)for x,y in zip(a,b))
 if isinstance(a,dict)and isinstance(b,dict):return set(a)==set(b)and all(equal_numeric(a[k],b[k],eps)for k in a)
 return a==b
def geometry_asset(g):return g['asset']if g['kind']=='documentary'else'desk'
def texture_roster(g,expected,document_history=None):
 # Detached source painting receipt is global to the actual Document,
 # not local to a canvas. Every operation has an exact unique oid.
 need(g['kind']=='desk' and type(g['context'])is int and g['context']>0 and type(g['documentToken'])is str and bool(g['documentToken']) and type(g['ordinal'])is int and g['ordinal']>0 and type(g['time'])in(int,float) and math.isfinite(g['time']),'actual current source desk geometry document/context and clock')
 want=expected['texts'];rows=[m for m in g['meshes']if m.get('texture') is not None];need(len(rows)==len(want)==88 and {m['name']for m in rows}==set(want)and len({m['uuid']for m in rows})==len({m['texture']['texture']for m in rows})==88,'exact complete eighty-eight source label meshes and unique textures')
 token=g['documentToken'];geometryOrdinal=g['ordinal'];geometryTime=g['time'];events=[];owners=[]
 for mesh in rows:
  t=mesh['texture'];c=t['call'];need(t['calls']==[c],'exact authored single-line source texture call roster');chain=[t['paint'],t['border'],*c['measureHistory'],c]
  need(t['sourceMesh']==mesh['uuid']and t['canvasOwner']is True and type(t['texture'])is str and bool(t['texture']),'exact actual source label mesh/texture ownership')
  need(all(type(x['ordinal'])is int and 0<x['ordinal']<geometryOrdinal and type(x['time'])in(int,float) and math.isfinite(x['time']) and x['time']<=geometryTime and x['documentToken']==token for x in chain)and all(a['ordinal']<b['ordinal']and a['time']<=b['time']for a,b in zip(chain,chain[1:])),'exact source paint/border/measure/fill current document and pregeometry chronology')
  # Per-label exact current texture, source text, aspect/native metrics,
  # paint palette and maximal font are independently checked here too.
  identity=(mesh['name'],mesh['uuid'],t['texture'],g['scene'],g['context'],SHA(base64.b64decode(t['png'].split(',',1)[1],validate=True)))
  for i,x in enumerate(chain):events.append((x['ordinal'],x['time'],identity,i,x))
  owners.append((identity,chain))
 need(len({x[0]for x in events})==len(events),'all eighty-eight globally unique actual source document paint/border/measure/fill ordinals')
 ordered=sorted(events,key=lambda x:x[0]);need(all(a[1]<=b[1]for a,b in zip(ordered,ordered[1:])),'actual global source texture ordinal/time chronology')
 if document_history is not None:
  # The native WeakMap receipt is the CURRENT paint of each source-owned
  # texture. An unchanged receipt can survive observations, but a changed
  # paint must have happened AFTER that owner's last observed geometry.
  # All bookkeeping is staged in a private copy until every raster passes.
  key=token;prior=copy.deepcopy(document_history.get(key,{'events':{},'owners':{},'lastGeometry':None}));priorEvents=prior['events'];priorOwners=prior['owners']
  last=prior['lastGeometry']
  if last is not None:need(last['ordinal']<geometryOrdinal and last['time']<=geometryTime,'strictly successive current document geometry observation ordinal/time')
  prior['lastGeometry']={'ordinal':geometryOrdinal,'time':geometryTime}
  for identity,chain in owners:
   name,meshUUID,textureUUID,scene,context,rasterSHA=identity;ownerKey=(scene,context,name)
   observed=priorOwners.get(ownerKey)
   if observed is not None:
    need(observed['identity'][:5]==identity[:5],'same native scene/context label retains its source mesh and texture ownership')
    need(observed['ordinal']<geometryOrdinal and observed['time']<=geometryTime,'strictly successive current source owner geometry observation')
    unchanged=observed['identity']==identity and observed['chain']==chain
    if not unchanged:
     need(all(observed['ordinal']<x['ordinal'] and observed['time']<=x['time'] and x['ordinal'] not in priorEvents for x in chain),'distinct current native source repaint has all fresh operations after preceding owner geometry, before current geometry')
   priorOwners[ownerKey]={'identity':identity,'chain':copy.deepcopy(chain),'ordinal':geometryOrdinal,'time':geometryTime}
  for ordinal,when,identity,i,x in ordered:
   receipt=(identity,i,x)
   if ordinal in priorEvents:need(priorEvents[ordinal]==receipt,'same actual native painting ordinal cannot change source owner, phase or receipt')
   else:priorEvents[ordinal]=copy.deepcopy(receipt)
  allOrdered=sorted(priorEvents.items());need(all(a[1][2]['time']<=b[1][2]['time']for a,b in zip(allOrdered,allOrdered[1:])),'global current document painting receipt time order across native geometry snapshots')
 for mesh in rows:texture_pixels(mesh['texture'],mesh['uuid'],want[mesh['name']])
 if document_history is not None:document_history[token]=prior
 return True
def geom_check(actual,expected):
 rows=actual['meshes'];asset=geometry_asset(actual);need(asset in('direct','history','desk'),'current source geometry kind');want=expected['directVariants'][preview_key(actual)]if asset=='direct'else expected['geometry'][asset]
 need(len(rows)==len(want)and len({m['uuid']for m in rows})==len(rows)and len({tuple(m['path'])for m in rows})==len(rows),'complete unique actual source mesh and path roster')
 s=state(actual['raw'])if asset=='desk'else None;r=solve(s)if s else None;textures=expected['texts']if s else {}
 for m,w in zip(rows,want):
  n=w['name'];need(m['path']==w['path']and m['visible']is w['visible']and m['ancestorVisible']is w['ancestorVisible']and m['name']==n and m['originalName']==w['originalName']and m['itemSize']==w['itemSize']==3 and m['side']==w['side']and m['index']==w['index']and m['materialName']==w['materialName']and m['transparent']is w['transparent']and equal_numeric(m['opacity'],w['opacity'])and m['glazing']is w['glazing'],'exact source mesh primitive/material/visibility/pass-through '+n)
  matrix,inverse,material,owner=desk_dynamic(w,s,r)if s else(w['matrix'],w['inverse'],w['material'],w['owner'])
  need(m['position']==w['position']and m['positionFloat32LE']==w['positionFloat32LE']and m['positionF32']==w['positionF32']and m['uv']==w['uv']and equal_numeric(m['matrix'],matrix)and equal_numeric(m['inverse'],inverse)and m['material']==material and m['owner']==owner,'exact native source raw position bytes/UV/transform/material/action '+n)
  if m['positionFloat32LE']is not None:
   import struct
   b=base64.b64decode(m['positionFloat32LE'],validate=True);need(len(b)==4*len(m['position'])and list(struct.unpack('<'+'f'*len(m['position']),b))==m['position']and m['positionF32']==dict(encoding='f32le',count=len(m['position']),bytes=len(b),base64=m['positionFloat32LE'],sha256=SHA(b)),'native exact little-endian typed Float32 source coordinate bytes')
  if n in textures:texture_pixels(m['texture'],m['uuid'],textures[n])
  else:need(m.get('texture')is None,'no foreign source texture '+n)
 if asset=='desk':texture_roster(actual,expected)
 return want

def camera_check(c,kind):
 need(c['kind']==kind and c['rendererCanvas']==(DOC if kind=='documentary'else DESK)and c['nativeLost']is False and type(c['context'])is int,'exact actual renderer owner')
 b=c['rect'];need(all(math.isfinite(b[k])for k in ('x','y','width','height','right','bottom'))and b['width']>0 and b['height']>0 and equal_numeric(b['right'],b['x']+b['width'])and equal_numeric(b['bottom'],b['y']+b['height']),'exact native CSS rectangle')
 need(c['backing']==[math.floor(b['width']*c['pixelRatio']),math.floor(b['height']*c['pixelRatio'])]and min(c['backing'])>0 and equal_numeric(c['aspect'],b['width']/b['height'])and c['zoom']==1 and 0<c['pixelRatio']<=1.6,'native backing and fractional projection')
 near,far=(.006,15)if kind=='documentary'else(.01,8);need((38 if kind=='documentary'else 42)<=c['fov']<180,'actual bounded adapted perspective')
 f=1/math.tan(math.radians(c['fov'])/2)*c['zoom'];aspect=c['aspect'];p=[f/aspect,0,0,0,0,f,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*far*near/(far-near),0]
 need(equal_numeric(c['projection'],p),'independent native perspective projection');inv=c['inverse'];need(len(inv)==16 and all(abs(sum(p[k*4+i]*inv[j*4+k]for k in range(4))-(1 if i==j else 0))<2e-10 for j in range(4)for i in range(4)),'independent actual inverse projection')
 m=c['matrix'];need(len(m)==16 and equal_numeric(m[12:15],c['position'])and equal_numeric([m[3],m[7],m[11],m[15]],[0,0,0,1]),'independent camera world pose')
 for i in range(3):
  for j in range(3):need(abs(sum(m[4*i+k]*m[4*j+k]for k in range(3))-(1 if i==j else 0))<1e-10,'native orthonormal camera basis')
 need(equal_numeric(cross(m[0:3],m[4:7]),m[8:11]),'exact right-handed native camera basis')
 return True
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def sub(a,b):return [x-y for x,y in zip(a,b)]
def normalized(a):
 n=math.sqrt(sum(x*x for x in a));return [x/n for x in a]
DIRECT_VIEWS={"whole": [[2.14, 1.61, 2.82], [-0.17, 0.98, 0]], "front": [[0.25, 1.45, 2.65], [0, 0.98, 0.03]], "chamber": [[0.5, 1.75, 1.05], [-0.116, 1.1, 0.088]], "coupon": [[0.12, 1.4, 0.48], [-0.116, 0.96, 0.088]], "console": [[1.55, 1.65, 1.5], [0.47, 1.17, 0.22]], "rack": [[-1.42, 1.27, 1.45], [-0.7, 0.61, 0]], "rear": [[1.63, 1.67, -2.72], [-0.17, 1.02, 0]]}
DIRECT_BOUNDS={"whole": [[-0.982, 0, -0.352], [0.744, 1.939, 0.462]], "front": [[-0.375, 0, -0.347], [0.375, 1.939, 0.378]], "chamber": [[-0.276, 0.738, -0.156], [0.044, 1.548, 0.248]], "coupon": [[-0.207, 0.95, -0.003], [-0.025, 0.967, 0.179]], "console": [[0.197, 0.759, -0.023], [0.744, 1.553, 0.462]], "rack": [[-0.982, 0.006, -0.352], [-0.416, 1.198, 0.286]], "rear": [[-0.982, 0, -0.352], [0.744, 1.939, 0.462]]}
HISTORY_VIEWS={"whole": [[2.02, 1.61, 2.04], [-0.24, 0.98, -0.75]], "front": [[0.13, 1.45, 1.87], [-0.12, 0.98, -0.75]], "chamber": [[0.48, 1.53, 0.31], [-0.12, 0.93, -0.79]], "coupon": [[0.15, 1.4, -0.24], [-0.076, 0.94, -0.65]], "console": [[1.43, 1.65, 0.72], [0.38, 1.17, -0.54]], "rack": [[-1.54, 1.27, 0.67], [-0.82, 0.61, -0.78]], "rear": [[1.51, 1.67, -3.5], [-0.24, 1.02, -0.75]]}
HISTORY_BOUNDS={"whole": [[-1.094, 0, -1.162], [0.617, 1.94, -0.336]], "front": [[-0.496, 0, -1.144], [0.252, 1.94, -0.412]], "chamber": [[-0.491, 0.781, -1.094], [0.246, 1.027, -0.423]], "coupon": [[-0.294, 0.91, -0.782], [0.163, 0.945, -0.502]], "console": [[0.151, 0.776, -0.748], [0.617, 1.571, -0.336]], "rack": [[-1.094, 0.004, -1.106], [-0.537, 1.217, -0.498]], "rear": [[-1.094, 0, -1.162], [0.617, 1.94, -0.336]]}
DESK_VIEWS={'overview':([.92,.95,1.25],[0,.06,-.03]),'cards':([.015,1.67,.36],[0,.06,-.03])}
def preset(c,kind,view):
 asset=c.get('asset');need(kind=='desk'or asset in('direct','history'),'exact source camera asset');poses=DIRECT_VIEWS if kind=='documentary'and asset=='direct'else HISTORY_VIEWS if kind=='documentary'and asset=='history'else DESK_VIEWS;need(view in poses,'exact current view preset')
 B=DIRECT_BOUNDS[view]if poses is DIRECT_VIEWS else HISTORY_BOUNDS[view]if poses is HISTORY_VIEWS else[[-.731,0,-.601],[.731,.141,.551]]
 return poses[view],B
def check_preset(c,kind,view,expected):
 camera_check(c,kind);(p,target),B=preset(c,kind,view);z=normalized(sub(p,target));x=normalized(cross([0,1,0],z));y=cross(z,x);t=0
 for X in (B[0][0],B[1][0]):
  for Y in (B[0][1],B[1][1]):
   for Z in (B[0][2],B[1][2]):
    v=sub([X,Y,Z],p);depth=-sum(a*b for a,b in zip(v,z));need(depth>0,'exact source frame depth');t=max(t,abs(sum(a*b for a,b in zip(v,x)))/(depth*c['aspect']),abs(sum(a*b for a,b in zip(v,y)))/depth)
 f=max(38 if kind=='documentary'else 42,math.degrees(2*math.atan(t/.88)))
 need(equal_numeric(c['position'],p)and equal_numeric(c['fov'],f)and equal_numeric(c['matrix'][0:3],x)and equal_numeric(c['matrix'][4:7],y)and equal_numeric(c['matrix'][8:11],z),'exact native source preset projection');return True
def desk_dynamic(w,s,r):
 n=w['name'];matrix=w['matrix'][:];inverse=w['inverse'][:];material=w['material'];owner=w['owner']
 def position(face,p):return [( -.35 if face=='A'else .35)+.068*p['x'],.068,-.14-.068*p['y']]
 match=re.fullmatch(r'(Mark column|Locus plaque) ([AB]) (P[0-9]{2})',n)
 if match:
  kind,face,id=match.groups();p=next(x for x in r['faces'][face]['rows']if x['id']==id);x,y,z=position(face,p);h=.009+.003*p['score']
  if kind=='Mark column':
   matrix[5]=h;inverse[5]=1/h;matrix[12:15]=[x,y+h/2,z];material=score_color(p['score'])[1:]
  else:matrix[12:15]=[x,y+h+.001,z]
 elif n in ('Matched locus ring A','Matched locus ring B'):
  face=n[-1];p=next(x for x in r['faces'][face]['rows']if x['id']==s['site']);x,y,z=position(face,p);matrix[12:15]=[x,y+(.009+.003*p['score'])+.003,z];material='f4e6be'if face==s['face']else'7aa5b2';owner=['inspect',face,s['site']]
 elif n.startswith('Key '):
  k=n[4:];limited=k=='Mark'and s['counts'][s['face']][s['profile']]>=4;selected=k=='Face '+s['face']or k.lower()==s['profile'];material='968b77'if limited else'd6ad6a'if selected else'9c8060'
 p=matrix[12:15];inverse[12:15]=[-sum(inverse[j*4+i]*p[j]for j in range(3))for i in range(3)]
 return matrix,inverse,material,owner

def doc(transport,s):
 p=next(p for p in transport if p['id']==s['page']);d=next(d for d in p['documents']if d['frame']['loaderId']==s['loader']);need(d['frame']['id']==s['frame']and d['evidence']['documentToken']==s['documentToken'],'same exact native document/frame/loader')
 return p,d,d['evidence']
def between(a,z,transport):
 need((a['page'],a['loader'],a['frame'],a['documentToken'])==(z['page'],z['loader'],z['frame'],z['documentToken'])and a['ordinal']<z['ordinal'],'same live native document order')
 return [e for e in doc(transport,a)[2]['events']if a['ordinal']<e['ordinal']<z['ordinal']]
def ptr(events,t,id,x,y,phase):
 return [e for e in events if e['stage']=='early' and e['type']==phase and e['id']==id and e['trusted']is True and e.get('primary')is True and e.get('pointerType')==t and abs(e.get('x',1e9)-x)<=1 and abs(e.get('y',1e9)-y)<=1 and e.get('button')==0 and e.get('buttons')==(1 if phase=='pointerdown'else 0)and e.get('canvasCurrent')is True and e.get('pointOwnsCanvas')is True]
def lease_at(ev,ordinal):
 # Validate the entire recorded lease lifecycle, then return only the
 # grant active immediately before the requested source observation.
 need(type(ordinal)is int and ordinal>0 and type(ev['leaseEvents'])is list,'typed current source lease observation')
 active=set();requests={};previous=0;lastTime=-1;prefix=None;prefixSet=False
 base={'ordinal','time','stage','token','raw','units','writes','documentToken'}
 extras={'request':{'name','mode','ifAvailable'},'callback':{'name','mode','granted'},'callback-settled':set(),'callback-error':{'error'},'request-complete':set(),'request-error':{'error'}}
 for q in ev['leaseEvents']:
  stage=q['stage'];token=q['token'];ord0=q['ordinal'];when=q['time']
  need(stage in extras and set(q)==base|extras[stage] and type(token)is int and token>0 and type(ord0)is int and ord0>previous and type(when)in(int,float)and math.isfinite(when)and when>=lastTime and q['documentToken']==ev['documentToken'] and q['units']==units(q['raw'])and type(q['writes'])is int and q['writes']>=0,'exact typed chronological native own lease event')
  if not prefixSet and ord0>=ordinal:prefix=next(iter(active),None);prefixSet=True
  previous=ord0;lastTime=when
  if stage=='request':
   need(token==len(requests)+1 and token not in requests and q['name']==KEY and q['mode']=='exclusive'and q['ifAvailable']is True,'exact monotonic native source exclusive request token');requests[token]='request'
  elif stage=='callback':
   need(requests.get(token)=='request'and type(q['granted'])is bool,'one actual native own request callback')
   if q['granted']:
    need(q['name']==KEY and q['mode']=='exclusive'and not active,'one exact own native exclusive grant');active.add(token)
   else:need(q['name']is None and q['mode']is None,'genuine denied callback has null native lock name/mode')
   requests[token]='callback'
  elif stage in ('callback-settled','callback-error'):
   need(requests.get(token)=='callback','one exact native callback terminal event')
   if stage=='callback-error':need(type(q['error'])is str and bool(q['error']),'native callback error text')
   active.discard(token);requests[token]=stage
  elif stage=='request-complete':
   need(requests.get(token)=='callback-settled','exact successful native request completes after settled callback');requests[token]=stage
  else:
   need(requests.get(token)in ('request','callback-error')and type(q['error'])is str and bool(q['error']),'native failed request before callback or after callback rejection');requests[token]=stage
 need(len(active)<=1,'no duplicate active native lease')
 return prefix if prefixSet else next(iter(active),None)
def native_history(transport,snapshots):
 # Actual per-document ordinal is authoritative for same-document writes;
 # cross-document clocks admit only actual overlapping observed peer transition.
 groups={};allTokens=set();allSnapshots=set()
 for p in transport:
  need(type(p['contextId'])is int and p['contextId']>=0,'exact browser context identity')
  groups.setdefault(p['contextId'],[]).append(p)
 for group in groups.values():
  initial=[];changes=[];checks=[];docmap={};observed={}
  def observe(e,token,row,name,ordKey='ordinal',timeKey='time',rawKey='raw',unitsKey='rawUnits',writesKey='writes'):
   ordinal=row[ordKey];when=row[timeKey];raw=row[rawKey];unit=row[unitsKey];writes=row[writesKey]
   need(type(ordinal)is int and ordinal>1 and type(when)in(int,float)and math.isfinite(when)and when>=e['initialTime'] and unit==units(raw)and type(writes)is int and writes==sum(w['ordinal']<ordinal for w in e['writes']),'exact own native observation raw units/time/write prefix '+name)
   need(row.get('documentToken',token)==token,'exact native observation document identity '+name)
   key=(token,ordinal);val=(e['timeOrigin']+when,raw,writes)
   if key in observed:need(observed[key]==val,'same exact duplicate native witness from independent receipt '+name)
   else:observed[key]=val;checks.append((val[0],raw,token,ordinal,name))
  for p in group:
   for d in p['documents']:
    e=d['evidence'];token=e['documentToken'];need(token not in allTokens and e['initialUnits']==units(e['initialRaw'])and type(e['seedApplied'])is bool and type(e['timeOrigin'])in(int,float)and math.isfinite(e['timeOrigin'])and type(e['initialTime'])in(int,float)and math.isfinite(e['initialTime'])and e['initialTime']>=0,'exact document initialization raw/clock')
    allTokens.add(token);docmap[token]=(p,d);stamp=e['timeOrigin']+e['initialTime']
    if e['seedApplied']:initial.append((stamp,e['initialRaw']))
    checks.append((stamp,e['initialRaw'],token,0,'document initial'))
    local=[]
    for q in e['writes']+[x for x in e['interventions']if x['kind']=='driverRaw']:
     need(type(q['ordinal'])is int and q['ordinal']>0 and q['beforeUnits']==units(q['before'])and q['afterUnits']==units(q['after'])and all(type(q[x])in(int,float)and math.isfinite(q[x])for x in ('startTime','time'))and e['initialTime']<=q['startTime']<=q['time'],'exact chronological UTF16 storage transition')
     local.append(q);changes.append((e['timeOrigin']+q['startTime'],e['timeOrigin']+q['time'],q['before'],q['after'],token,q['ordinal']))
    need(len({q['ordinal']for q in local})==len(local),'no duplicate own native storage transition ordinal')
    for family in ('frames','events','nativeHits','leaseEvents','blobs','fileReads','modals'):
     for q in e[family]:
      observe(e,token,q,family,unitsKey='rawUnits'if family in ('frames','events','nativeHits')else'units')
      if family=='fileReads'and 'resolvedRaw'in q:observe(e,token,q,'native file resolution',ordKey='resolvedOrdinal',timeKey='resolvedTime',rawKey='resolvedRaw',unitsKey='resolvedUnits',writesKey='resolvedWrites')
      if family=='blobs':
       for v in q.get('revocations',[]):observe(e,token,v,'native Blob revocation')
    for q in e['interventions']:
     if q['kind']!='driverRaw'and 'raw'in q:observe(e,token,q,'native intervention',unitsKey='units'if q['kind']=='nativeGL'else'rawUnits')
     for k in ('captureBefore','captureAfter'):
      if k in q:observe(e,token,q[k],'native intervention capture state')
    for row in e.get('captureCalls',[]):
     for k in ('before','after'):observe(e,token,row[k],'native actual source capture call state')
    for q in e.get('captureObservations',[]):observe(e,token,q['state'],'native post-task capture state')
    for q in e['events']:
     if 'pointerCapture'in q:observe(e,token,q['pointerCapture'],'native source event capture state')
    observe(e,token,d['terminal'],'exact native terminal snapshot')
  need(len(initial)==1,'one exact initial driver seed per browser context')
  time,current=initial[0];changes.sort(key=lambda x:(x[0],x[1],x[4],x[5]))
  for start,end,before,after,owner,ordinal in changes:
   need(start>=time-.05 and before==current,'no unaccounted native storage raw/revision progression')
   current=after;time=end
  for s in snapshots:
   if s['documentToken'] not in docmap:continue
   p,d=docmap[s['documentToken']];need(s['name']not in allSnapshots and s['page']==p['id']and s['loader']==d['frame']['loaderId']and s['timeOrigin']==d['evidence']['timeOrigin'],'exact current native unique snapshot document clock')
   allSnapshots.add(s['name']);observe(d['evidence'],s['documentToken'],s,s['name'])
  for p in group:
   for pair in p.get('pagehide',[]):
    for q in (pair['early'],pair['late']):
     token=q['documentToken'];need(token in docmap and docmap[token][0]['id']==p['id']and q['timeOrigin']==docmap[token][1]['evidence']['timeOrigin'],'actual late source pagehide same document clock')
     observe(docmap[token][1]['evidence'],token,q,'actual navigation pagehide')
  lag=set()
  for p in group:
   for d in p['documents']:
    e=d['evidence'];used=set();last=-1;deliveries=[];token=e['documentToken'];lastEventOrdinal=0;lastEventTime=-1;lastEventToken=0
    # The producer captures StorageEvent exactly once in the early native
    # Window listener. Unlike GL/pagehide, no late duplicate is registered.
    for q in e['events']:
     if q['type']!='storage'or q.get('key')!=KEY or not q.get('storageLocal'):continue
     need(q['trusted']is True and q['documentToken']==token and q['targetWindow']is True and q['targetDocument']is False and q['currentWindow']is True and q['stage']=='early'and q['phase']==2 and q['id']=='window'and q['url']==d['frame']['url']and type(q['eventToken'])is int and q['eventToken']>lastEventToken and sum(v.get('eventToken')==q['eventToken']for v in e['events'])==1 and type(q['ordinal'])is int and q['ordinal']>lastEventOrdinal and type(q['time'])in(int,float)and math.isfinite(q['time'])and q['time']>=lastEventTime,'actual unique positive current Window StorageEvent token and ordered native ordinal/time')
     lastEventOrdinal=q['ordinal'];lastEventTime=q['time'];lastEventToken=q['eventToken']
     exact=[i for i,(start,end,before,after,owner,_)in enumerate(changes)if before==q['oldValue']and after==q['newValue']and owner!=token and start<=e['timeOrigin']+q['time']+.05 and i not in used and i>last]
     need(exact,'exact distinct ordered native peer event from actual context storage transition');i=exact[0];used.add(i);last=i;deliveries.append((i,q))
    # A paired driver ABA can deliver the first new raw in the old writer
    # before its opposite delivery, despite both peer writes already ending.
    for (i,x),(j,y) in zip(deliveries,deliveries[1:]):
     start,end,A,B,owner,oi=changes[i];start2,end2,B2,A2,owner2,oj=changes[j]
     if not(j==i+1 and owner==owner2 and B==B2 and A==A2 and A!=B and oj==oi+1 and end<=start2):continue
     peer=docmap[owner][1]['evidence'];driver=[q for q in peer['interventions']if q['kind']=='driverRaw'and q['ordinal'] in (oi,oj)]
     if not(len(driver)==2 and [q['ordinal']for q in driver]==[oi,oj]and driver[0]['before']==A and driver[0]['after']==driver[1]['before']==B and driver[1]['after']==A and driver[0]['writes']==driver[1]['writes']==sum(q['ordinal']<oi for q in peer['writes']) and not any(oi<=q['ordinal']<=oj for q in peer['writes'])):continue
     live=x.get('lease');settled=[q for q in e['leaseEvents']if x['ordinal']<q['ordinal']<y['ordinal']]
     if not(type(live)is int and lease_at(e,x['ordinal'])==live and x.get('authority')=='Exclusive writer'and y.get('authority')=='Read only'and y.get('lease')is None and all(y.get(k)is True for k in ('controlsDisabled','saveDisabled','reportDisabled','fileDisabled'))and x['stage']==y['stage']=='early'and all(q.get('currentWindow')is True and q.get('phase')==2 and q.get('id')=='window'and q.get('url')==d['frame']['url']for q in (x,y))and x['eventToken']!=y['eventToken']and x['ordinal']<y['ordinal']and end2<=e['timeOrigin']+x['time']<=e['timeOrigin']+y['time'] and x['raw']==B and y['raw']==A and x['writes']==y['writes'] and len(settled)==2 and [q['stage']for q in settled]==['callback-settled','request-complete'] and all(q['token']==live and q['raw']==B and q['units']==units(B)and q['writes']==x['writes'] and q['documentToken']==token for q in settled)and x['time']<=settled[0]['time']<=settled[1]['time']<=y['time'] and lease_at(e,y['ordinal'])is None and not any(x['ordinal']<=q['ordinal']<=y['ordinal']for q in e['writes'])):continue
     lag.add((token,x['ordinal'],'events',B))
     for q in settled:lag.add((token,q['ordinal'],'leaseEvents',B))
  for t,raw,token,ordinal,name in checks:
   possible={initial[0][1]}
   for start,end,before,after,owner,changeOrdinal in changes:
    if owner==token:
     if changeOrdinal<ordinal:possible={after};continue
     break
    if end<t-.05:possible={after}
    elif start<=t+.05:possible.add(before);possible.add(after)
    else:break
   need(raw in possible or (token,ordinal,name,raw)in lag,'actual source raw progression unaccounted '+name)
 need(allSnapshots=={s['name']for s in snapshots},'every native raw snapshot assigned an actual source document')
 return True
def verify_snap(s,case,transport):
 _,d,ev=doc(transport,s);need(s['executionContext']==d['terminal']['executionContext'],'exact snapshot current default execution context');need(s['rawUnits']==units(s['raw'])and type(s['ordinal'])is int and s['writes']==sum(w['ordinal']<s['ordinal']for w in ev['writes']),'exact native raw/write prefix')
 if s['url'].endswith('/qa-peer.html'):return
 l=s['ledger'];q=s['documentary']
 if l['site'] is None:return
 if q['part']not in(None,''):
  need(q['assetMode']in('direct','history')and q['part']in parts(q['assetMode'])and q['partInfo'].startswith(parts(q['assetMode'])[q['part']][0]+' · ')and q['labelText']==parts(q['assetMode'])[q['part']][0],'exact current documentary source identity')
  if q['ready'] is None:need(q['labelHidden'] is True and q['labelDataset']=={},'no current native floating label or stale source anchor while documentary frame held')
  if q['labelHidden'] is True:need(q['labelDataset']=={},'hidden source label clears all anchor/asset/part metadata')
  else:need(set(q['labelDataset'])=={'anchorX','anchorY','sourcePart','sourceAsset','shifted'}and q['labelDataset']['sourcePart']==q['part']and q['labelDataset']['sourceAsset']==q['assetMode'],'visible current source label dataset agrees with native selected source')
  history=q['assetMode']=='history' or q['ready'] is None;need(q['lidDisabled'] is history and q['flipDisabled'] is (history or q['lidPreview']=='false' or q['loadPreview']=='false') and q['loadDisabled'] is (history or q['lidPreview']=='false'),'exact direct-only documentary preview control availability')
 if l['reading']=='No verified fictional coverage record.':
  need(case=='integrity'and s['raw']=='wrong\x00\ud800\n'and l['authority']=='Read only'and l['modelHidden'] is True and l['chartHidden'] is True and l['face']==l['profile']==l['site']==''and l['records']==l['summary']==[] and l['comparison']=='Current comparison unknown.'and l['selection']=='No current fictional locus selection.'and l['chartNote']=='Current fictional coverage unknown; no map inferred.'and all(l[k] is True for k in ('controls','save','report','file','mark','reset'))and s['graphics'][DESK].get('draws',0)==0,'initial corrupt native source explicitly unknown');return
 last=l['reading'].startswith('Last verified snapshot, not current · ')
 if last:
  need(l['authority']=='Read only'and l['chartNote']=='Last verified fictional maps only; current record unknown.'and l['modelHidden'] is False,'last verified source geometry explicitly not current')
  changes=[x for x in ev['events']if x['type']=='storage'and x['stage']=='early'and x['ordinal']<s['ordinal']and x['trusted'] is True and x.get('storageLocal') is True and x.get('key')==KEY and x.get('targetWindow') is True];need(changes,'last verified requires actual native peer/retirement')
  owned=[x for x in changes if x.get('lease') is not None and x['lease']==lease_at(ev,x['ordinal'])];v=state((owned[0]if owned else changes[-1])['oldValue'])
 else:v=state(s['raw'])
 r=solve(v);prefix='Last verified snapshot, not current · 'if last else''
 need(l['modelHidden']is False and l['chartHidden']is False and tuple(l[k]for k in ('face','profile','site'))==tuple(v[k]for k in ('face','profile','site')),'exact current source selectors')
 need(l['reading']==prefix+'Face '+v['face']+' · '+v['profile']+' profile · revision '+str(v['revision']),'exact independent fictional coverage readout')
 need(l['comparison']==prefix+'A mean '+fmt3(r['faces']['A']['mean'])+' · B mean '+fmt3(r['faces']['B']['mean'])+' · fictional normalized scores only.','exact independent means of two surfaces')
 need(l['selection']==prefix+v['site']+' · face A '+str(r['selected']['A'])+' / 12 · face B '+str(r['selected']['B'])+' / 12 · no measured activation.','exact selected source locus scores')
 need(l['records']==table_values(v) and l['summary']==summary_values(v),'all 148 selected fictional locus and 16 summary cells exact')
 admitted=l['authority']=='Exclusive writer'
 need(l['mark'] is (not admitted or v['counts'][v['face']][v['profile']]>=MARKLIMIT)and l['reset'] is (not admitted),'exact finite source mark/reset control availability')
 if admitted:need(not last and all(l[k] is False for k in ('controls','save','report','file'))and s['lease']==lease_at(ev,s['ordinal'])and s['lease'] is not None and len([x for x in s['locks']['held']if x['name']==KEY and x['mode']=='exclusive'])==1,'sole actual current exclusive writer')
 else:need(l['authority']=='Read only'and all(l[k] is True for k in ('controls','save','report','file')),'native read-only controls')
def frame_bindings(ev,receipts):
 expected=ev['bindEvents'];need(type(expected)is list and type(receipts)is list and len(expected)==len(receipts),'exact native renderer binding roster')
 by={};seen=set();previousOrdinal=0;previousTime=-1
 for b in expected:
  k=b['kind'];i=DOC if k=='documentary'else DESK
  need(k in('documentary','desk')and b['canvas']==i and i not in by and b['documentToken']==ev['documentToken']and b['currentCanvas']is True and b['ownersMap'] is True and b['glazingSet'] is (k=='documentary') and type(b['ordinal'])is int and b['ordinal']>previousOrdinal and b['ordinal']not in seen and type(b['time'])in(int,float)and math.isfinite(b['time'])and b['time']>=0 and b['time']>=previousTime and type(b['context'])is int and b['context']>0 and all(type(b[x])is str and bool(b[x])for x in ('scene','camera')),'exact unique native current WebGL document/scene/camera/canvas binding')
  matches=[r for r in receipts if r['site']['phase']=='render'and r['site']['kind']==k and r['binding']==b];need(len(matches)==1,'exact independent CDP source renderer scope binding receipt')
  by[i]=b;seen.add(b['ordinal']);previousOrdinal=b['ordinal'];previousTime=b['time']
 need(len({b['context']for b in by.values()})==len(by)and len({b['scene']for b in by.values()})==len(by)and len({b['camera']for b in by.values()})==len(by),'separate source canvas/context/scene/camera identities')
 return by
def finite_vector(v,n):
 return type(v)is list and len(v)==n and all(type(x)in(int,float)and math.isfinite(x)for x in v)
def frame_camera(q,b):
 v=q['bound'];kind=b['kind'];i=q['id']
 need(b['canvas']==i and b['ordinal']<q['ordinal']and type(b['time'])in(int,float)and math.isfinite(b['time'])and 0<=b['time']<=q['time']and b['documentToken']==q['documentToken']and b['currentCanvas']is True and v['current']is True and b['context']==v['context']==q['context']and (v['scene'],v['camera'])==(b['scene'],b['camera'])and v['pixelRatio']==q['ratio'],'actual source frame bound to exact prior native CDP renderer scope and current context')
 need(all(finite_vector(v[x],n)for x,n in [('matrix',16),('projection',16),('inverse',16),('position',3)])and all(type(v[x])in(int,float)and math.isfinite(v[x])for x in ('zoom','aspect','fov','pixelRatio')),'actual finite typed source camera matrices and metrics')
 c=dict(v,kind=kind,rendererCanvas=i,nativeLost=q['nativeLost'],rect=q['rect'],backing=q['actual'])
 camera_check(c,kind)
 return v
def frame_check(ev,matte,sites=None,origin=None,receipts=None):
 bindings=frame_bindings(ev,receipts if receipts is not None else [])
 by={};seen=set();previous=-1;previousTime=-1
 for q in ev['frames']:
  i=q['id'];need(i in(DOC,DESK)and type(q['ordinal'])is int and q['ordinal']>previous and q['ordinal']not in seen and type(q['context'])is int and q['currentCanvas']is True and q['sourceBound']is True,'exact native owned renderer frame');seen.add(q['ordinal']);previous=q['ordinal']
  need(type(q['time'])in(int,float)and math.isfinite(q['time'])and q['time']>=0 and q['time']>=previousTime,'monotonic finite native default framebuffer operation receipt time');previousTime=q['time']
  b=q['rect'];ratio=q['ratio'];expected=[math.floor(b['width']*ratio),math.floor(b['height']*ratio)]
  need(all(type(b[k])in(int,float)and math.isfinite(b[k])for k in('x','y','width','height','right','bottom'))and type(ratio)in(int,float)and 0<ratio<=1.6 and min(expected)>0 and q['actual']==q['expected']==expected and q['nativeLost']is False and q['valid']is True,'actual draw and clear cannot use stale/collapsed/lost backing')
  need(q['viewport']==[0,0,math.floor(b['width']*ratio+.5),math.floor(b['height']*ratio+.5)],'actual r182 rounded GL viewport versus floored backing')
  need(q['theme']in matte and equal_numeric(q['color'],matte[q['theme']],2e-7),'exact same source native WebGL clear matte')
  need(i in bindings and q['documentToken']==ev['documentToken'],'actual native frame exact current document and renderer binding');bound=frame_camera(q,bindings[i])
  if sites is not None:
   source_stack(q['stack'],sites,'render','documentary'if i==DOC else'desk',origin);need(q['rawUnits']==units(q['raw'])and q['writes']==sum(w['ordinal']<q['ordinal']for w in ev['writes'])and q['lease']==lease_at(ev,q['ordinal']),'actual current native source render callsite, raw and lease')
  s=by.setdefault(i,dict(context=q['context'],frame=0,draws=0,clears=0));need(s['context']==q['context'],'single owned native GL context per document')
  custody=(q['raw'],q['rawUnits'],q['writes'],q['lease'],q['theme'])
  if q['kind']=='clear':
   need(q['method']=='clear','exact native default framebuffer clear method');s['frame']+=1;s['clears']+=1;s['bound']=bound;s['rect']=b;s['actual']=q['actual'];s['scroll']=q['scroll'];s['custody']=custody
  else:
   need(q['kind']=='draw'and q['method']in('drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements')and s['frame']>0 and bound==s['bound']and b==s['rect']and q['actual']==s['actual']and q['scroll']==s['scroll']and custody==s['custody'],'real source default framebuffer draw preceded by same source clear with exact same native camera, viewport, raw, lease and theme');s['draws']+=1
  need(q['frame']==s['frame'],'exact frame clear/draw chronology')
 for i,s in ev['stats'].items():
  x=by.get(i,dict(draws=0,clears=0,frame=0));need(all(s.get(k,0)==x[k]for k in ('draws','clears','frame'))and s.get('badDraws',0)==0,'exact native source frame counters')
 return by
def source_path(url,origin):
 u=urllib.parse.urlsplit(url);o=urllib.parse.urlsplit(origin)
 need(u.scheme==o.scheme and u.netloc==o.netloc and not u.fragment and not u.username and not u.password and u.path.startswith('/')and '\\'not in u.path and '..'not in u.path.split('/')and urllib.parse.unquote(u.path)==u.path,'exact same origin native request URL')
 return (u.path+'index.html'if u.path.endswith('/')else u.path,u.path+('?' +u.query if u.query else''))
def edge_rows(build):
 return [e for p,row in build.items()for e in row.get('edges',[]) if e['parent']==p and e['path']in build]
def initiator_frames(i):
 f=[];stack=i.get('stack')
 while stack:
  f.extend(stack.get('callFrames',[]));stack=stack.get('parent')
 if i.get('url'):f.append(dict(url=i['url'],lineNumber=i.get('lineNumber'),columnNumber=i.get('columnNumber')))
 return f
def css_url_type(path):
 ext=pathlib.PurePosixPath(path).suffix.lower()
 return 'Font' if ext in('.woff','.woff2','.otf','.ttf') else 'Image' if ext in('.png','.webp','.svg','.jpg','.jpeg','.gif','.ico','.avif') else None
def exact_parent(r,path,url,origin,build,docurl,live):
 if path in (ENTRY,'/qa-peer.html'):
  need(r['type']=='Document'and r['url']==docurl and url in live.get(path,set()),'current observed exact native owning document');return True
 ee=[e for e in edge_rows(build)if e['path']==path and e['url']==url];i=r['initiator'];kind=i.get('type');frames=initiator_frames(i)
 if path in ICONS and url==path and kind=='other'and not frames and r['type'] in ({'Manifest'} if path.endswith('.webmanifest') else {'Other','Image'}):
  dp,du=source_path(docurl,origin);need(du in live.get(dp,set()),'native default icon requires same observed owning document');return True
 need(ee,'actual URL must be a syntax-owned dependency in independently built closure '+url)
 for e in ee:
  parent=e['parent'];typ=e['kind']
  for f in frames:
   try:pp,pu=source_path(f.get('url',''),origin)
   except AssertionError:continue
   if pp!=parent or pu not in live.get(parent,set())or not (pu==ROOT and parent==ENTRY or any(x['path']==parent and x['url']==pu for x in edge_rows(build))):continue
   if typ in('esm-static','esm-dynamic','html-inline-esm-static','html-inline-esm-dynamic') and kind=='script' and r['type']=='Script':
    if f.get('lineNumber')==e.get('line')and f.get('columnNumber')==e.get('column'):return True
    continue
   if typ in ('explicit-loader','html-inline-explicit-loader')and kind=='script':
    # Both exact EVG810 donors are fetched by the original checkedAsset()
    # registry lookup, then independently length/hash checked before parsing.
    # The sole independently compiled relation is the finite frozen two-key
    # registry; literal fetches or Three vendor loadAsync are not equivalent.
    models={'/equipment/08-07/evg810.glb':('direct','f69261644aba539cd74955e4552a8208ced2e41dee8b2666d2290aabb608c29e'),'/simulations/crystal-palace/working-models/08-07.glb.gz':('history','0648ba1bfbe0adfb65b13c0e9ec484b684076a8f013d4317a36ada6c1eda4e13')}
    method=e.get('loaderMethod');valid=typ=='explicit-loader'and method=='fetch' and path in models and (e.get('assetKey'),e.get('registrySha256'))==models[path] and e.get('raw')==e['url']==path and parent.startswith('/_astro/') and parent.endswith('.js') and re.fullmatch(r'[0-9a-f]{64}',e.get('functionSha256',''))is not None and all(type(e.get(k))is int and e[k]>=0 for k in ('registryLine','registryColumn'))
    if not valid or r['type']!='Fetch':continue
    # The independently emitted checkedAsset calls the native Fetch directly.
    # Its immediate synchronous initiator must be the admitted source module,
    # not a lower/async ancestor or synthesized initiator URL coordinate.
    st=i.get('stack');top=st.get('callFrames')if isinstance(st,dict)else None
    if not isinstance(top,list)or not top or f is not top[0]:continue
    loc=(f.get('lineNumber'),f.get('columnNumber'));start=(e.get('callStartLine'),e.get('callStartColumn'));end=(e.get('callEndLine'),e.get('callEndColumn'));need(all(type(x)is int for x in (*start,*end)),'exact parsed loader call location');
    if all(type(x)is int for x in loc)and start<=loc<end:return True
    continue
   if typ in('vite-deps','html-inline-vite-deps')and kind=='script'and ((path.endswith(('.js','.mjs'))and r['type']=='Script')or(path.endswith('.css')and r['type']=='Stylesheet')):return True
   if typ in ('html-script','html-island-component','html-island-renderer') and r['type']=='Script'and kind in('parser','script'):return True
   if typ.startswith('html-link:') and kind in ('parser','script','other'):
    relation=typ.split(':',1)[1]
    allowed={'stylesheet':{'Stylesheet'},'modulepreload':{'Script'},'icon':{'Image','Other'},'apple-touch-icon':{'Image','Other'},'manifest':{'Manifest'},'preload':{'script':{'Script'},'style':{'Stylesheet'},'font':{'Font'},'image':{'Image'},'fetch':{'Fetch'}}.get(e.get('as'),set())}.get(relation,set())
    if r['type'] in allowed:return True
   if typ=='html-image'and r['type']=='Image'and kind in('parser','script','other'):return True
   if typ=='html-style-url'and r['type']==css_url_type(path)and kind in('parser','script','other'):return True
   if typ=='css-import'and r['type']=='Stylesheet'and kind in('parser','script','other'):return True
   if typ=='css-url'and r['type']==css_url_type(path)and kind in('parser','script','other'):return True
   if typ=='manifest-icon'and r['type']in('Image','Other')and kind in('parser','other'):return True
  if kind=='other'and not frames and r['type']=='Font'and typ in('css-url','html-style-url')and path.startswith('/fonts/')and live.get(parent):return True
  if kind=='other'and not frames and r['type']=='Image'and typ=='html-image'and parent==ENTRY and ROOT in live.get(ENTRY,set())and path in('/equipment/08-07/station.webp','/equipment/08-07/chamber.webp'):return True
 need(False,'native resource initiator not joined to exact emitted AST/CSS/HTML parent '+url)
def native_transport_order(r,v,fin):
 times=(r['timestamp'],v['timestamp'],fin['time']);orders=(r['order'],v['order'],fin['order'])
 need(type(fin.get('bytes'))in(int,float)and math.isfinite(fin['bytes'])and fin['bytes']>=0,'native finite nonnegative encoded finish byte count')
 need(all(type(x)in(int,float)and math.isfinite(x)and x>=0 for x in times)and all(type(x)is int and x>0 for x in orders)and times[0]<=times[1]and times[0]<=times[2]and orders[0]<orders[1]<orders[2]and type(r['type'])is str and bool(r['type']) and r['type']==v['type'],'native exact request/response resource type and callback sequence, independent backend timestamps')
 return True
def check_resource(r,v,fin,a,b,origin,build,docurl,live):
 path,url=source_path(r['url'],origin);need(r['method']=='GET'and r['url']==v['url']and v['status']==200 and r['loaderId']==v['loaderId']and r['frameId']==v['frameId'],'exact native response loader/frame/method');native_transport_order(r,v,fin)
 want={'bytes':len(PEER),'sha256':SHA(PEER)}if path=='/qa-peer.html'else build.get(path);need(want,'current independent built response body '+path)
 need(a.get('path')==b.get('path')==path and (a.get('bytes'),a.get('sha256'))==(b.get('bytes'),b.get('sha256'))==(want['bytes'],want['sha256'])and a.get('representation') in('base64','UTF8'),'exact native received bytes and independent built bytes')
 need(not want.get('untrackedPublicSource'),'no untracked public source')
 exact_parent(r,path,url,origin,build,docurl,live);return path
def source_stack(stack,sites,phase,kind,origin):
 need(type(stack)is str,'native source stack receipt')
 candidates=[s for s in sites if s['phase']==phase and s['kind']==kind];need(len(candidates)==1,'one exact static compiled source call site '+phase+'/'+kind)
 q=candidates[0];url=re.escape(origin+q['file']);lines=stack.splitlines()
 need(len(lines)>=2 and lines[0]=='Error'and all(re.fullmatch(r'\s+at\s+.+',line)for line in lines[1:]),'actual native V8 source operation stack')
 found=[]
 for line in lines[1:]:
  r=(re.fullmatch(r'\s+at [^()\n]+ \('+url+r':(\d+):(\d+)\)',line)or re.fullmatch(r'\s+at '+url+r':(\d+):(\d+)',line))
  if r:found.append(tuple(map(int,r.groups())))
 need(any(l==q['line']+1 and q['column']+1<=c<=q['column']+len(q['call'])+1 for l,c in found),'actual anchored native V8 frame at exact independently compiled source operation site')
 return True
HISTORY_PATH='/simulations/crystal-palace/working-models/08-07.glb.gz'
def source_embedded(path):
 raw=pathlib.Path(path).read_bytes()
 if path.endswith('.gz'):raw=gzip.decompress(raw)
 need(len(raw)>=20 and raw[:4]==b'glTF'and struct.unpack_from('<I',raw,4)[0]==2 and struct.unpack_from('<I',raw,8)[0]==len(raw),'exact original GLB framing')
 size,kind=struct.unpack_from('<II',raw,12);need(kind==0x4e4f534a and size<=len(raw)-20,'exact GLB JSON chunk');meta=json.loads(raw[20:20+size])
 need(not meta.get('images',[]),'EVG original source GLBs contain no embedded images')
 return []
def embedded_blob_receipt(ev,origin,sites,live):
 source_embedded('public/equipment/08-07/evg810.glb');source_embedded('public'+HISTORY_PATH)
 need(type(ev['blobs'])is list and all(type(q)is dict and q.get('type')=='application/json'for q in ev['blobs']),'neither exact EVG original GLB permits embedded image or foreign non-JSON Blob')
 return {}
def embedded_resource(*args):
 need(False,'no exact source embedded resource exists for either EVG GLB')
def native_navigation(p,case):
 # Rebuild the actual event-only Page cache independently, including live
 # execution context lifetime. No Page tree RPC is permitted at a pause.
 events=p['frameEvents'];pauses=p['pauseEvents'];need(type(events)is list and type(pauses)is list and events and [q['ordinal']for q in events]==list(range(1,len(events)+1)) and [q['ordinal']for q in pauses]==list(range(1,len(pauses)+1)),'exact physical frame/cache and pause event rosters')
 for rows in (events,pauses):need(all(type(q['observedNs'])is int and q['observedNs']>0 for q in rows)and all(a['observedNs']<b['observedNs']for a,b in zip(rows,rows[1:])),'actual chronological native event observation clock')
 frame=None;frameOrd=None;pending=False;live={};contexts=[];scripts=[];creations={};parsed={};initial=[];queries={};confirmed={};returned={};commits={};cacheAt={}
 def identity(f):return {k:f[k]for k in ('id','loaderId','url')}
 def valid_frame(f):return type(f)is dict and 'parentId'not in f and all(type(f.get(k))is str and f[k]for k in ('id','loaderId','url'))
 for q in events:
  k=q['kind'];v=q['params'];o=q['ordinal']
  if k in ('initialTree','Page.frameNavigated'):
   f=v['frameTree']['frame']if k=='initialTree'else v['frame']
   if 'parentId'not in f:
    need(valid_frame(f),'exact native root Page frame identity')
    if k=='initialTree':
     initial.append(q);need(f['url']=='about:blank','pristine initial Page root')
     if frame is not None:need(identity(frame)==identity(f),'initial native tree agrees with prior event-only cache')
    if k!='initialTree'or frame is None:frame=dict(f);frameOrd=o;pending=False
    if k=='Page.frameNavigated':commits[o]=f
  elif k=='Page.frameStartedLoading':
   if frame and v['frameId']==frame['id']:pending=True
  elif k=='Page.frameDetached':
   if frame and v['frameId']==frame['id']:frame=None;frameOrd=None;pending=True
  elif k=='Page.navigatedWithinDocument':
   if frame and v['frameId']==frame['id']:frame=dict(frame,url=v['url']);frameOrd=o
  elif k=='Runtime.executionContextCreated':
   c=v['context'];need(type(c['id'])is int and c['id']>0 and c['id']not in live,'unique live native context creation');live[c['id']]=c;contexts.append(c);creations[c['id']]=o
  elif k=='Runtime.executionContextDestroyed':live.pop(v['executionContextId'],None)
  elif k=='Runtime.executionContextsCleared':live.clear()
  elif k=='Debugger.scriptParsed':
   need(type(v['scriptId'])is str and v['scriptId'] and v['scriptId']not in parsed,'exact unique parsed native script');scripts.append(v);parsed[v['scriptId']]=o
  elif k=='unpausedTreeQuery':
   prior=v['frameEventOrdinal'];need(set(v)=={'frameEventOrdinal','frame','paused','activePauseOrdinal','queryCallNs'} and v['paused']is False and v['activePauseOrdinal']is None and type(v['queryCallNs'])is int and v['queryCallNs']==q['observedNs'] and frame is not None and not pending and prior==frameOrd and prior in commits and v['frame']==frame==commits[prior]and prior not in queries,'actual Page tree query invocation exact current cache and explicitly unpaused native debugger');queries[prior]=q
  elif k=='unpausedTreeConfirm':
   f=v['tree']['frameTree']['frame'];prior=v['frameEventOrdinal'];sent=queries.get(prior);need(set(v)=={'tree','frameEventOrdinal','queryEventOrdinal','queryCallNs','responseActivePauseOrdinal'} and sent is not None and sent['ordinal']==v['queryEventOrdinal'] and type(v['queryCallNs'])is int and v['queryCallNs']==sent['observedNs'] and sent['observedNs']<q['observedNs'] and frame is not None and not pending and prior==frameOrd and prior in commits and identity(f)==identity(frame)==identity(commits[prior]) and prior not in confirmed,'actual previously invoked Page tree response corroborates unchanged current cached root event');confirmed[prior]=q
  elif k=='unpausedTreeReturn':
   prior=v['frameEventOrdinal'];sent=queries.get(prior);got=confirmed.get(prior);need(set(v)=={'frameEventOrdinal','queryEventOrdinal','responseEventOrdinal','paused','activePauseOrdinal'}and sent is not None and got is not None and sent['ordinal']==v['queryEventOrdinal'] and got['ordinal']==v['responseEventOrdinal']and got['observedNs']<q['observedNs'] and q['observedNs']-got['observedNs']<45_000_000_000 and v['paused']is False and v['activePauseOrdinal']is None and frame is not None and not pending and prior==frameOrd and prior in commits and frame==commits[prior]and prior not in returned,'actual previously invoked Page response returned to caller only with current unpaused committed root after bounded existing debugger resume barrier');returned[prior]=q
  else:need(False,'unaccounted native Page/runtime/debugger cache event')
  cacheAt[o]=(copy.deepcopy(frame),frameOrd,pending,dict(live),dict(creations),dict(parsed))
 need(len(initial)==1 and contexts==p['contexts']and scripts==p['scripts']and p['paused']is False and p['activePauseOrdinal'] is None and p['frameCache']==frame and p['frameCacheOrdinal']==frameOrd and p['framePending'] is pending and p['liveContexts']=={str(k):v for k,v in live.items()},'exact terminal native cache/context/script ledger')
 navigated={o:identity(f)for o,f in commits.items()if f['url'] in(p['origin']+ROOT,p['origin']+'/qa-peer.html')}
 need(set(queries)==set(confirmed)==set(returned)==set(navigated)and [identity(d['frame'])for d in p['documents']]==list(navigated.values()),'every actual root source/peer navigation has one unpaused tree and one document receipt')
 for o,d in zip(navigated,p['documents']):
  confirm=confirmed[o]['ordinal'];liveAt=cacheAt[confirm][3];contextsAt=[c for c in liveAt.values()if c.get('auxData',{}).get('isDefault')is True and c['auxData'].get('frameId')==d['frame']['id']]
  need(len(contextsAt)==1 and d['terminal']['executionContext']==contextsAt[0]['id'],'actual terminal snapshot exact same default native source/peer document execution context')
 for i,d in enumerate(p['documents']):
  ev=d['evidence'];x=ev['bootstrap'];conf=p['bootstrapConfig'];need(x['ordinal']==1 and x['documentToken']==ev['documentToken']==d['terminal']['documentToken']and x['url']==d['frame']['url']and x['readyState']=='loading'and x['sourceRootAbsent']is True and x['sourceCanvasAbsent']is True and x['seedEnabled'] is conf['seedEnabled'] and x['seed']==conf['seed'] and x['seedUnits']==units(conf['seed'])and x['seedApplied'] is ev['seedApplied']and x['raw']==ev['initialRaw']and x['rawUnits']==ev['initialUnits']==units(ev['initialRaw'])and x['writes']==0 and x['lease'] is None and x['timeOrigin']==ev['timeOrigin']and x['time']>=ev['initialTime'],'exact current native init script before source DOM and actual ledger, separate from source writes')
  if conf['seedEnabled'] and i==0:need(x['seedApplied'] is True and x['raw']==conf['seed'],'exact first native isolated seed')
  else:need(x['seedApplied'] is False,'native reload or source peer never re-seeds')
 if case=='visual'or case.startswith('narrow_'):
  d=p['fontDomain'];need(d['blank']==initial[0]['params']['frameTree']['frame'] and d['initialTreeOrdinal']==initial[0]['ordinal'] and d['dom']==d['css']=={} and type(d['target'])is str and d['target'],'exact pristine CSS and DOM enable native root receipt')
 else:need('fontDomain'not in p,'no extraneous font-domain replay')
 bindings=p['binds']+p['nativeHits'];need(len(bindings)==len(pauses)and len({x['pauseOrdinal']for x in bindings})==len(pauses),'exact one physical pause per native source binding or ray')
 sources={}
 for r in bindings:
  i=r['script']['scriptId'];v=dict(bytes=r['actualBytes'],sha=r['actualSha']);need(i not in sources or sources[i]==v,'exact native executed source body receipt per parsed script');sources[i]=v
 need(p['scriptSources']==sources,'complete actual Debugger.getScriptSource byte identity roster, no orphan or mismatched source')
 priorCall=0
 for q in pauses:
  o=q['ordinal'];b=next((x for x in bindings if x['pauseOrdinal']==o),None);fo=q['frameEventOrdinal'];co=q['contextEventOrdinal'];so=q['scriptEventOrdinal'];loc=q['location']
  need(b is not None and type(q.get('resumeCallNs')) is int and type(q['resumedNs'])is int and priorCall<q['observedNs']<q['resumeCallNs']<=q['resumedNs'] and q['resumedNs']-q['observedNs']<45_000_000_000 and q['resume']=={} and 'resumeError'not in q and q['reason']in('other','ambiguous') and q['hitBreakpoints']==[b['breakpoint']] and q['location']==b['location'],'exact native physical breakpoint and successful bounded resume')
  priorCall=q['resumeCallNs'];eligible=[x['ordinal']for x in events if x['observedNs']<=q['observedNs']];need(eligible,'native Page event history precedes pause');current=max(eligible);f,cur,pending,L,C,P=cacheAt[current]
  need(type(fo)is int and type(co)is int and type(so)is int and fo<co<so<=current and cur==fo and not pending and fo in commits and f==commits[fo] and f['url']==p['origin']+ROOT,'native pause uses exact current committed event-only Page frame, no stale or future loader')
  ctx=b['context'];script=b['script'];need(C.get(ctx['id'])==co and L.get(ctx['id'])==ctx and P.get(script['scriptId'])==so and events[co-1]['params']['context']==ctx and events[so-1]['params']==script and script['executionContextId']==ctx['id'] and ctx['auxData']==script['executionContextAuxData'] and ctx['auxData']['isDefault'] is True and ctx['auxData']['type']=='default' and ctx['auxData']['frameId']==f['id'],'native pause exact live default execution context and parsed source script, no retired IDs')
  need((q['frame'],q['loader'],q['url'],q['executionContextId'])==(f['id'],f['loaderId'],f['url'],ctx['id']) and (b['frame'],b['loader'],b['documentURL'],b['frameEventOrdinal'],b['contextEventOrdinal'],b['scriptEventOrdinal'])==(f['id'],f['loaderId'],f['url'],fo,co,so),'exact native pause and binding cached current document receipt')
  raw=b['bindingJSON'];need(type(raw)is str and json.loads(raw,object_pairs_hook=unique_pairs)==b['binding'],'exact lossless native lexical binding wire, duplicate members denied')
  matches=[x for x in p['breakpoints']if x['result']['breakpointId']==b['breakpoint']and x['site']==b['site']];need(matches,'actual corresponding installed compiled breakpoint')
 # Actual Page invocation must precede any overlapping pause. CDP can
 # deliver a response to an already-issued Page query while a later physical
 # source breakpoint is suspended; bind exact native active pause identity.
 timeline=sorted([(q['observedNs'],0,q)for q in pauses]+[(q['resumedNs'],1,q)for q in pauses],key=lambda x:(x[0],x[1]))
 active=None;history=[]
 need(len({ns for ns,_,_ in timeline})==len(timeline),'unique native physical callback clock')
 for ns,kind,q in timeline:
  if kind==0:
   need(q['previousActivePauseOrdinal']==active,'actual reentrant prior active physical pause token')
   if active is not None:need(pauses[active-1]['resumeCallNs']<ns,'new physical pause only after prior resume command invocation')
   active=q['ordinal']
  else:
   if active==q['ordinal']:active=None
   need(q['activePauseOrdinalAfterResume']==active and q['pausedAfterResume'] is (active is not None),'older native resume response cannot retire newer physical pause')
  history.append((ns,active))
 need(active is None,'all native pause generations retired')
 def active_pause(ns):
  return next((a for t,a in reversed(history)if t<=ns),None)
 for prior,sent in queries.items():
  got=confirmed[prior];need(active_pause(sent['observedNs'])is None,'no Page.getFrameTree invocation during physical debugger pause')
  active=active_pause(got['observedNs']);v=got['params']['responseActivePauseOrdinal'];need((v is None if active is None else type(v)is int and v==active),'actual previously sent Page query response active native pause identity')
  if active is not None:need(sent['observedNs']<pauses[active-1]['observedNs'],'already issued Page query before overlapping physical debugger pause')
  end=returned[prior];need(active_pause(end['observedNs'])is None and (active is None or pauses[active-1]['resumedNs']<=end['observedNs']),'exact current unpaused return after any active response-overlap debugger resumed')
 return True
def transport_check(transport,build,sites,case,matte,pins,index):
 total=0
 roster={'normal':[('normal',[ROOT])],'pointer':[('pointer',[ROOT])],'focus':[('focus-source',[ROOT]),('focus-peer',['/qa-peer.html'])],'authority':[('writer',[ROOT]),('peer',[ROOT])],'consent':[('consent',[ROOT,ROOT])],'gl':[('gl',[ROOT])],'lifecycle':[('lifecycle',[ROOT,'/qa-peer.html',ROOT]),('lifecycle-peer',[ROOT])],'integrity':[('bad-storage',[ROOT]),('integrity-peer',['/qa-peer.html'])],'viewport':[('viewport',[ROOT])],'visual':[('visual',[ROOT])],**{c:[('visual',[ROOT])]for c in ('narrow_320','narrow_390','narrow_768')}}[case]
 need([p['id']for p in transport]==list(range(len(roster)))and len(transport)==len(roster) and all(p['contextId']==0 for p in transport),'exact case-owned isolated browser page/context roster')
 for i,(p,(label,paths))in enumerate(zip(transport,roster)):
  conf=p['bootstrapConfig'];need(p['label']==label and [d['frame']['url'] for d in p['documents']]==[p['origin']+x for x in paths]and conf==dict(seed='wrong\x00\ud800\n'if case=='integrity'and i==0 else None,seedEnabled=i==0,seedId=label),'exact planned native page label, navigation and original seed; no extra document or forged initial source state')

 for p in transport:
  native_navigation(p,case)
  wanted=[q for q in sites if q['phase']in('render','ray')];sourceDocs=sum(d['frame']['url']==p['origin']+ROOT for d in p['documents']);need(Counter(json.dumps(r['site'],sort_keys=True)for r in p['breakpoints'])==Counter(json.dumps(q,sort_keys=True)for q in wanted for _ in range(sourceDocs)),'exact installed native render/ray breakpoint source roster per actual source document')
  origin=p['origin'];need(re.fullmatch(r'http://127\.0\.0\.1:\d+',origin)and not p.get('flushError')and not p['debugErrors']and not p['redirects']and not p['failures'],'actual native resource capture without errors/redirects')
  req,resp,fin,body,server=(p[k]for k in ('requests','responses','finished','bodies','serverBodies'));need(set(req)==set(resp)==set(fin)==set(body)==set(server),'complete every actual native request response finish and byte receipt');orders=[q['order']for group in (req,resp,fin)for q in group.values()];need(all(type(x)is int for x in orders)and sorted(orders)==list(range(1,3*len(req)+1))and p['transportOrdinal']==len(orders),'exact unique native callback roster without gaps or duplicates')
  ids=set();seenTokens=set()
  for d in p['documents']:
   frame=d['frame'];ev=d['evidence'];terminal=d['terminal'];url=frame['url'];need(url in(origin+ROOT,origin+'/qa-peer.html')and ev['documentToken']==terminal['documentToken'] and ev['documentToken']not in seenTokens and terminal['loader']==frame['loaderId']and terminal['frame']==frame['id'],'actual native distinct frame/loader and document')
   seenTokens.add(ev['documentToken']);need(type(d['ids'])is list and len(set(d['ids']))==len(d['ids'])and not ids.intersection(d['ids']),'nonduplicated native request roster')
   live={};moduleBodies={}
   for j in d['ids']:
    r,v=req[j],resp[j]
    if r['url'].startswith('blob:'):continue
    path,requestURL=source_path(r['url'],origin);want={'bytes':len(PEER),'sha256':SHA(PEER)}if path=='/qa-peer.html'else build.get(path)
    need(want and r['method']=='GET'and r['url']==v['url']and v['status']==200 and body[j]['path']==server[j]['path']==path and (body[j]['bytes'],body[j]['sha256'])==(server[j]['bytes'],server[j]['sha256'])==(want['bytes'],want['sha256']),'same document native observed exact parent body')
    live.setdefault(path,set()).add(requestURL)
    if r['type']==v['type']=='Script':moduleBodies.setdefault(r['url'],[]).append((body[j]['bytes'],body[j]['sha256']))
   blob=embedded_blob_receipt(ev,origin,sites,live);blobIds=[j for j in d['ids']if req[j]['url'].startswith('blob:')];need(len(blobIds)==len(blob)and {req[j]['url']for j in blobIds}==set(blob),'exact native original embedded PNG resource roster')
   for j in d['ids']:
    r=req[j]
    if j in blobIds:
     embedded_resource(r,resp[j],fin[j],body[j],server[j],origin,build,url,live,blob.get(r['url']),frame);continue
    path=check_resource(r,resp[j],fin[j],body[j],server[j],origin,build,url,live)
    need((r['loaderId']==frame['loaderId']and r['frameId']==frame['id']and r['documentURL']==url)or(path in ICONS and r['documentURL'] in (url,'')),'current native owning document/loader/frame')
   ids.update(d['ids']);total+=len(d['ids'])
   need(any(req[j]['type']=='Document'and req[j]['url']==url for j in d['ids']),'native current document body mandatory')
   if url.endswith(ROOT):
    binds=[b for b in p['binds']if b['loader']==frame['loaderId']and b['frame']==frame['id']];need(len(binds)==2 and {x['site']['kind']for x in binds}=={'desk','documentary'},'exact two current native renderer scope bindings')
    if case=='gl' and not terminal['documentary']['ready']:need(False,'terminal GL document must recover')
    need(any(body[j]['path']=='/equipment/08-07/evg810.glb'for j in d['ids']),'actual original documentary model body')
   else:need(not ev['refs']and not ev['writes']and not ev['leaseEvents'],'separate independent peer cannot own source renderer/lease/write')
   capture_observation_owners(ev)
   urls=native_capture_urls(p,d,index) if url.endswith(ROOT) else {}
   for c in ev['captureCalls']:global_capture_call(c,ev,urls)
   current_binds=[r for r in p['binds']if r['loader']==frame['loaderId']and r['frame']==frame['id']];frame_check(ev,matte,sites,origin,current_binds)
   for q in ev['writes']:
    need(q['ok']is True and q['method']=='setItem'and q['beforeUnits']==units(q['before'])and q['afterUnits']==units(q['after'])and q['argument']==q['after']and q['lease']==lease_at(ev,q['ordinal'])and q['lease']is not None,'exact native owned canonical write')
    state(q['after']);source_stack(q['stack'],sites,'write','desk',origin)
   for q in p['binds']+p['nativeHits']:
    if q['loader']!=frame['loaderId']:continue
    site=q['site'];ctx=q['context'];loc=q['location'];script=q['script'];need(moduleBodies.get(script['url'])==[(site['bytes'],site['sha256'])],'compiled source CDP binding has exact same-document observed module response body');need(site in sites and q['frame']==frame['id']and q['documentURL']==url and ctx['id']==script['executionContextId']and ctx['origin']==origin and ctx['auxData']['isDefault']is True and ctx['auxData']['frameId']==frame['id']and script['isModule']is True and script['url']==origin+site['file']and q['actualBytes']==site['bytes']and q['actualSha']==site['sha256']and loc['lineNumber']==site['line']and site['column']<=loc['columnNumber']<=site['column']+len(site['call']),'actual native source current default context compiled callsite')
  need(ids==set(req),'no unaccounted current native requests')
 return total

FONT_PATHS={
 "Futura Book/400":"public/fonts/futura/Futura-Book.ttf",
 "Twentieth Century/400":"public/fonts/twentieth-century/Twentieth-Century-Bold.ttf",
 "Twentieth Century/700":"public/fonts/twentieth-century/Twentieth-Century-Bold.ttf",
 "TeX Gyre Schola/400":"public/fonts/tex-gyre-schola/texgyreschola-regular.otf",
 "TeX Gyre Schola/700":"public/fonts/tex-gyre-schola/texgyreschola-bold.otf",
 "Bodoni MT Compressed/400":"public/fonts/bodoni/BodoniMT-Compressed.ttf",
 "BTS Century/400":"public/fonts/tex-gyre-schola/texgyreschola-regular.otf",
 "BTS Gothic/400":"public/fonts/urw-base35/URWGothic-Demi.otf",
 "BTS Gothic/700":"public/fonts/urw-base35/URWGothic-Demi.otf",
 "BTS Headline/400":"public/fonts/bodoni/BodoniMT-Compressed.ttf"
}
@functools.lru_cache(maxsize=16384)
def font_ref(font,text,size,scale):
 f=ImageFont.truetype(FONT_PATHS[font],max(12,round(size*scale)));r=f.getbbox(text);im=Image.new('L',(max(1,r[2]-r[0]+8),max(1,r[3]-r[1]+8)));ImageDraw.Draw(im).text((4-r[0],4-r[1]),text,font=f,fill=255);im=im.point(lambda v:255 if v>=112 else 0);b=im.getbbox();need(b,'pinned font glyph absent '+text);return im.crop(b)
@functools.lru_cache(maxsize=16384)
def template_shape(font,text,size):
 refs=[font_ref(font,text,size,s) for s in [1,2,4]]
 return [(im.width,im.height,sum(v!=0 for v in im.getdata())/(im.width*im.height),{i for i,v in enumerate(im.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}) for im in refs]
def member_glyph_fit(im,box,text,font,size,target,bg,strong_dot=False,chart_dot=False):
 x0,y0,x1,y1=box;region=im.crop(box);pix=list(region.getdata());d=[t-b for t,b in zip(target,bg)]
 cov=[];back=0;core=0
 for j,v in enumerate(pix):
  a=[(x-b)/c for x,b,c in zip(v,bg,d)]; valid=all(-.05<=z<=1.05 for z in a)
  back+=max(abs(x-b) for x,b in zip(v,bg))<=12
  core+=valid and max(a)>=.65 and sum(a)>=.6 and abs(j%region.width+.5-region.width/2)<=max(.5,region.width*.35)
  cov.append(tuple(a) if valid else (0,0,0))
 if not back or not core: return 'support',core,back
 # Fit all full outward Range and legal 1pix edge crop variants; use source
 # channel mean threshold for core silhouette (LCD neighboring fringes have one channel).
 refs=template_shape(font,text,size)
 best=0.;md=1.;ma=0.
 for threshold in [.26,.42,.56]:
  mask=Image.new('L',region.size);mask.putdata([255 if sum(a)/3>=threshold else 0 for a in cov])
  for ltrim,rtrim in [(0,0),(1,0),(0,1),(1,1)]:
   if mask.width-ltrim-rtrim<1:continue
   mm=mask.crop((ltrim,0,mask.width-rtrim,mask.height))
   b=mm.getbbox()
   if not b:continue
   mm=mm.crop(b);w,h=mm.size;den=sum(v!=0 for v in mm.getdata())/(w*h)
   if w*h<=8: # require native support and exact real tiny glyph context; aspect compared below
    pass
   aa={i for i,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}
   for rw,rh,rd,bb in refs:
    a=(w/h)/(rw/rh);delta=abs(den-rd)
    score=len(aa&bb)/len(aa|bb) if aa and bb else 0
    if .28<=a<=3.6 and delta<=.34:
     best=max(best,score)
    md=min(md,delta);ma=max(ma,a)
 if (best<.28 and text in ('.',',','-')) or text=='·' or strong_dot:
  # A tiny punctuation stroke can coexist with adjacent anti-aliased stems
  # in the outward-rounded DOM Range. Identify its connected native core,
  # anchored to the member center and expected vertical band, and compare
  # against the same pinned font shape, never waive the glyph proof.
  W,H=region.size
  componentBest=0.
  rw0,rh0,_,_=refs[0]
  for threshold in (.26,.42,.56):
   pending={(j%W,j//W) for j,a in enumerate(cov) if sum(a)/3>=threshold}
   while pending:
    q=[pending.pop()];component=set(q)
    while q:
     x,y=q.pop()
     for pt in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
      if pt in pending:pending.remove(pt);component.add(pt);q.append(pt)
    X=min(x for x,y in component);Y=min(y for x,y in component);x2=max(x for x,y in component)+1;y2=max(y for x,y in component)+1;w=x2-X;h=y2-Y
    cx=(X+x2)/2;cy=(Y+y2)/2/H
    if abs(cx-W/2)>(max(.75,W*.20) if text=='·' else max(1,W*.35)) or not ((.52<=cy<=.94) if text in ('.',',') else (.27<=cy<=.77)):continue
    if w>max(3,2*rw0+1) or h>max(3,2*rh0+1) or w<max(1,rw0*.25) or h<max(1,rh0*.25) or len(component)<min(2,rw0*rh0):continue
    if text=='·' or strong_dot:
     band=(.27,.77)if text=='·'else(.52,.80);limit=max(.75,W*.20)if text=='·'else 1;minimum=.30 if chart_dot else .40 if text=='·'else.50
     if not any(abs(sx+1-W/2)<=limit and band[0]<=(sy+1)/H<=band[1] and all((sx+dx,sy+dy)in component and sum(cov[(sy+dy)*W+sx+dx])/3>=minimum for dx in (0,1)for dy in (0,1)) and (not chart_dot or ((sx,sy)==(1,6) and (W,H)in((3,14),(4,14)) and sum(sum(cov[(sy+dy)*W+sx+dx])/3 for dx in (0,1)for dy in (0,1))>=2.10 and max(sum(cov[(sy+dy)*W+sx+dx])/3 for dx in (0,1)for dy in (0,1))>=.80)) and any(max(cov[(sy+dy)*W+sx+dx])>=.65 and sum(cov[(sy+dy)*W+sx+dx])>=.6 for dx in (0,1) for dy in (0,1))for sx,sy in component):continue
    mm=Image.new('L',(w,h));mm.putdata([255 if (x+X,y+Y) in component else 0 for y in range(h) for x in range(w)])
    den=len(component)/(w*h);aa={i for i,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}
    for rw,rh,rd,bb in refs:
     a=(w/h)/(rw/rh);delta=abs(den-rd);score=len(aa&bb)/len(aa|bb) if aa and bb else 0
     if .28<=a<=3.6 and delta<=.34:componentBest=max(componentBest,score)
  best=componentBest if text=='·' or strong_dot else max(best,componentBest)
 if best<.28:return 'shape',best,md,ma
 return 'ok',best
def ink_support(im,box,text,font,size,target,bg,strong_dot=False,chart_dot=False):
 x0,y0,x1,y1=box;need(0<=x0<x1<=im.width and 0<=y0<y1<=im.height and max(abs(a-b) for a,b in zip(target,bg))>=40,'actual glyph crop and contrast')
 pixels=list(im.crop(box).getdata());distance=lambda a,b:max(abs(x-y) for x,y in zip(a,b));strict=sum(distance(v,target)<=45 and distance(v,bg)>=30 for v in pixels);back=sum(distance(v,bg)<=12 for v in pixels)
 need(back>0 and strict<len(pixels)*.94 and member_glyph_fit(im,box,text,font,size,target,bg,strong_dot,chart_dot)[0]=='ok','actual native LCD glyph pinned fit/foreground/background '+text)
 return strict,back

def rgb(s):
 q=re.fullmatch(r'rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)',s);need(q,'native exact computed CSS RGB');return tuple(map(int,q.groups()))
def paper_ink(theme):
 return ((245,241,230),(17,17,17))if theme=='light'else((38,37,35),(238,229,213))
def font_query(m,text=None):
 style=m['fontStyle'];weight=m['weight'];size=m['size'];primary=m['font'].split(',')[0].strip();need(style=='normal'and weight in('400','700')and re.fullmatch(r'\d+(?:\.\d+)?px',size),'exact finite primary computed source font style/weight and size')
 return style+' '+weight+' '+size+' '+primary
def fontkey(m,fonts=None):
 face=m['font'].split(',')[0].strip().replace('"','').replace("'",'');weight=int(m['weight']);key=face+'/'+('700'if weight>=600 else'400');need(key in FONT_PATHS and weight in(400,700),'actual finite pinned source typeface/weight '+key)
 if fonts is not None:
  need(m['fontReady'] is True and m['fontQuery']==font_query(m),'exact computed style+weight+size+primary native font readiness, no fallback list/default 400')
  familyWeight=700 if face=='Twentieth Century'else weight
  need(any(x['family'].replace('"','')==face and x['status']=='loaded'and x['weight']==str(familyWeight)and x['style']==m['fontStyle']for x in fonts),'actual current exact loaded pinned source face '+face)
 return key,float(m['size'].removesuffix('px'))
def finite_rect(r):return len(r)==4 and all(type(x)in(int,float)and math.isfinite(x)for x in r)and r[2]>=0 and r[3]>=0
def contains(b,r,tol=0):return b[0]-tol<=r[0]and b[1]-tol<=r[1]and r[0]+r[2]<=b[0]+b[2]+tol and r[1]+r[3]<=b[1]+b[3]+tol
def glyph_box(r,clip,im):
 a=[math.floor(r[0])-clip[0],math.floor(r[1])-clip[1],math.ceil(r[0]+r[2])-clip[0],math.ceil(r[1]+r[3])-clip[1]]
 return [max(0,a[0]),max(0,a[1]),min(im.width,a[2]),min(im.height,a[3])]
def line_anchor(members,lines,key,size,owner):
 need(type(lines)is list and lines and all(finite_rect(r)and owner[0]-1<=r[0]and r[0]+r[2]<=owner[0]+owner[2]+1 and owner[1]-max(4,.22*r[3])<=r[1]and r[1]+r[3]<=owner[1]+owner[3]+max(4,.22*r[3])for r in lines),'actual native text-node line rects and typed owner')
 face=ImageFont.truetype(FONT_PATHS[key],round(size));space=face.getlength(' ');groups={}
 for v in members:
  r=v['rect'];choices=[i for i,L in enumerate(lines)if abs(r[1]-L[1])<=1 and contains(L,r,1)]
  need(len(choices)==1,'exact member native Range line ownership');groups.setdefault(choices[0],[]).append(v)
 for i,vs in groups.items():
  L=lines[i];X=vs[0]['rect'];Y=vs[-1]['rect'];need(X[0]-L[0]<=space+1.5 and L[0]+L[2]-Y[0]-Y[2]<=space+1.5,'native first/last visible glyph anchored to independent line bounds')
 return True
def glyph_order(im,clip,member,key,size,seen,prior,node):
 box=glyph_box(member['rect'],clip,im);need(tuple(box)not in seen and box[0]<box[2]and box[1]<box[3],'each glyph owns a distinct native compositor crop')
 seen.add(tuple(box));x,y,w,h=member['rect'];face=ImageFont.truetype(FONT_PATHS[key],round(size));char=member['char'].upper()if member.get('transform')=='uppercase'else member['char'];advance=face.getlength(char)
 need(advance>0 and .45*advance<=w<=1.8*advance+1,'native member width agrees with independently pinned glyph advance')
 if node in prior:
  prev,prevAdvance=prior[node];X,Y,W,H=prev['rect']
  if abs(y-Y)<=1:
   need(x>=X+max(.25,.45*prevAdvance) and x>=X+W-1.5,'ordered native line advances, no repeated or co-located glyph')
  else:need(y>Y+max(1,min(h,H)*.35),'native wrap advances to a distinct line')
 prior[node]=(member,advance)
 return box
TITLE='EVG 810 surface activation'
def font_names(path):
 with TTFont(path,lazy=True)as f:return {i:f['name'].getDebugName(i)for i in (1,2,4,6)},dict(f.getBestCmap())
def native_title_primary(q,p,d,a):
 r=q['platformFont'];node=r['nativeNode'];fonts=r['fonts'];need(r['selector']=='h1.pageTitle'and node['nodeName']=='H1'and node['localName']=='h1'and type(node['nodeId'])is int and node['nodeId']>0 and type(node['backendNodeId'])is int and node['backendNodeId']>0,'native typed H1 platform owner')
 dom=p['fontDomain'];need(dom['blank']['url']=='about:blank'and dom['dom']==dom['css']=={} and dom['target']==r['target']and dom['blank']['id']==d['frame']['id']and dom['blank']['loaderId']!=d['frame']['loaderId'],'native early CSS enabled pristine same target')
 need(r['frame']=={k:d['frame'][k]for k in ('id','loaderId','url')}and r['frame']['id']==a['frame']and r['frame']['loaderId']==a['loader']and r['frame']['url']==a['url'],'exact current native H1 frame/loader')
 names,cmap=font_names(FONT_PATHS['Futura Book/400']);need(all(ord(c)in cmap for c in TITLE.upper())and r['fallback']is None and len(fonts)==1 and fonts[0]['isCustomFont']is True and fonts[0]['familyName']in(names[1],names[4],'Futura Book')and fonts[0]['postScriptName']==names[6]and sum(not c.isspace()for c in TITLE)<=fonts[0]['glyphCount']<=len(TITLE),'actual solely pinned source H1 Futura font')
 return True
def authority_font_style(q):
 need(q['id']=='evga-cov-authority' and q['tag']=='STRONG' and q['style']['fontStyle']=='normal'and q['style']['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century' and q['style']['weight']=='700' and all(v['fontStyle']=='normal' and v['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century' and v['weight']=='700'for v in q['members']),'exact source upright canonical bold authority owner and every native member, not synthesized oblique')
 return True
def same_text_owner(q,expected,ink,cell=False):
 style=q if cell else q['style'];bounds=q['rect'] if cell else [q['rect'][k]for k in ('x','y','width','height')]
 rootTag=q['tag'] if cell else q['rootTag'];fonts=q['nativeFonts'] if cell else q['fonts'];nodes=q['nodes'];members=q['members']
 need(type(rootTag)is str and rootTag and finite_rect(bounds)and q['text']==expected and rgb(style['color'])==ink and style['opacity']=='1','exact actual root native text owner and palette')
 receipt={**style,'fontReady':q['fontReady'],'fontQuery':q['fontQuery']};fontkey(receipt,fonts)
 need(style['transform']==('uppercase'if rootTag=='H1' else'none'),'exact actual source plain text transform')
 need(type(nodes)is list and [n['node']for n in nodes]==list(range(len(nodes)))and ''.join(n['text']for n in nodes)==expected and all(n['path']==[]and n['tag']==rootTag and n['connected']is True and n['within']is True and n['rect']==bounds for n in nodes),'each native text node belongs to the exact source root, never an arbitrary descendant')
 want=[(n['node'],i,i+len(c),c)for n in nodes for i,c in enumerate(n['text'])if not c.isspace()]
 need([(m['node'],m['offset'],m['end'],m['char'])for m in members]==want,'complete exact current source text member roster')
 seen=set()
 for m in members:
  r=m['rect'];need(finite_rect(r)and r[2]>0 and r[3]>0 and tuple(r)not in seen and bounds[0]-2<=r[0] and r[0]+r[2]<=bounds[0]+bounds[2]+2 and bounds[1]-max(4,.22*r[3])<=r[1] and r[1]+r[3]<=bounds[1]+bounds[3]+max(4,.22*r[3]),'native distinct positive actual text range owned by the same current root');seen.add(tuple(r))
  n=nodes[m['node']];need(m['owner']=={k:n[k]for k in ('path','tag','connected','within','rect')} and all(m[k]==style[k]for k in ('font','size','weight','fontStyle','color','opacity','transform','letterSpacing')),'actual native same-owner root/member computed font, size, weight, palette, transform and spacing')
  fontkey(m,fonts)
 return True
def role_verify(im,q,theme,clip,expected,root=None,platform_context=None):
 need(q['text']==expected and q['theme']==theme and q['fontReady']is True and q['fontQuery']==font_query(q['style']),'exact source-owned native text/font readiness')
 r=q['rect'];bounds=[r['x'],r['y'],r['width'],r['height']];need(finite_rect(bounds),'native source role bounds')
 nodes=q['nodes'];need([n['node']for n in nodes]==list(range(len(nodes)))and ''.join(n['text']for n in nodes)==expected,'exact native source text-node roster')
 want=[(n['node'],i,i+len(c),c)for n in nodes for i,c in enumerate(n['text'])if not c.isspace()]
 got=[(v['node'],v['offset'],v['end'],v['char'])for v in q['members']];need(got==want,'exact native character and offset roster')
 seen=set();pixelSeen=set();prior={};bg,target=paper_ink(theme);same_text_owner(q,expected,target)
 if expected==TITLE:need(platform_context is not None and native_title_primary(q,*platform_context),'actual native pinned H1 CDP platform proof')
 if q['id']=='evga-cov-authority':authority_font_style(q)
 for n in nodes:need(n['connected']is True and n['within']is True and n['tag']and finite_rect(n['rect']) and contains(bounds,n['rect'],2),'native role text owner')
 for n in nodes:
  mm=[v for v in q['members']if v['node']==n['node']]
  if mm:
   k,size=fontkey(mm[0],q['fonts']);line_anchor(mm,n['lines'],k,size,n['rect'])
 for v in q['members']:
  n=nodes[v['node']];o=v['owner'];need(o=={k:n[k]for k in ('path','tag','connected','within','rect')}and finite_rect(v['rect'])and v['rect'][2]>0 and v['rect'][3]>0 and tuple(v['rect'])not in seen,'native unique member and exact DOM text owner');seen.add(tuple(v['rect']))
  x,y,w,h=v['rect'];need(bounds[0]-1<=x and x+w<=bounds[0]+bounds[2]+1 and bounds[1]-max(4,h*.22)<=y and y+h<=bounds[1]+bounds[3]+max(4,h*.22),'source glyph horizontal containment and bounded native line-height overhang')
  k,size=fontkey(v,q['fonts']);need(v['opacity']=='1'and rgb(v['color'])==target,'native role actual source text palette')
  c=v['char'].upper()if v['transform']=='uppercase'else v['char']
  if expected==TITLE:need(k=='Futura Book/400'and v['transform']=='uppercase'and abs(float(v['letterSpacing'].removesuffix('px'))-.08*size)<=.02,'actual source H1 exact typography')
  ink_support(im,glyph_order(im,clip,v,k,size,pixelSeen,prior,v['node']),c,k,size,target,bg)
 return len(got)
def image_bytes(root,row):
 p=root/row['file'];f=root/row['full'];b=p.read_bytes();native=f.read_bytes();need((len(b),SHA(b))==(row['bytes'],row['sha256'])and SHA(native)==row['fullSha256'],'exact owned compositor PNG bytes')
 im=Image.open(io.BytesIO(b)).convert('RGB');full=Image.open(io.BytesIO(native)).convert('RGB');clip=row['clip']
 need(len(clip)==4 and all(type(x)is int for x in clip)and 0<=clip[0]<clip[2]<=full.width and 0<=clip[1]<clip[3]<=full.height and im.size==(clip[2]-clip[0],clip[3]-clip[1])and im.tobytes()==full.crop(tuple(clip)).tobytes(),'exact actual compositor crop from full native viewport')
 return im
# Aspect-faithful native 2D texture pixels and their actual source call/face.
def rnd(x):return math.floor(x+.5)
def font_size(s):
 q=re.match(r'^bold ([0-9]+)px .*Twentieth Century',s);need(q is not None,'exact loaded canonical bold plaque font');return int(q[1])
def blend_score(pixel,bg,ink):
 a=[b-x for b,x in zip(ink,bg)];den=sum(x*x for x in a)
 if not den:return 0.
 t=sum((v-b)*d for v,b,d in zip(pixel,bg,a))/den
 return max(0,min(1,t))if -.04<=t<=1.04 and max(abs(v-(b+t*d))for v,b,d in zip(pixel,bg,a))<=12 else 0.
@functools.lru_cache(maxsize=1024)
def texture_raster(png):
 raw=base64.b64decode(png.split(',',1)[1],validate=True);q=Image.open(io.BytesIO(raw));need(q.mode in ('RGB','RGBA'),'actual native texture PNG format')
 if q.mode=='RGBA':need(q.getchannel('A').getextrema()==(255,255),'exact opaque source paper')
 return q.convert('RGB')
_TEXTURE_PROOFS=set()
def pinned_ink(font,text):
 mask,off=font.getmask2(text,anchor='ls');b=mask.getbbox()
 return None if b is None else [off[0]+b[0],off[1]+b[1],off[0]+b[2],off[1]+b[3]]
def check_plaque_metric(m,text,size):
 need(set(m)=={'width','left','right','ascent','descent'}and all(type(v)in(int,float)and math.isfinite(v)for v in m.values()),'actual finite exact native plaque signed metric')
 font=ImageFont.truetype(FONT_PATHS['Twentieth Century/700'],size);width=font.getlength(text);need(abs(m['width']-width)<=max(1.25,.035*size),'actual native plaque independent pinned font advance')
 b=pinned_ink(font,text)
 if b is not None:
  need(all(abs(m[k]-v)<=max(2.25,.035*size)for k,v in zip(('left','right','ascent','descent'),(-b[0],b[2],-b[1],b[3]))),'actual native plaque signed ink metrics agree with independent pinned font')
 return font
def texture_border_coverage(W,H,inset,edge,x,y):
 def area(left,top,right,bottom):return max(0,min(x+1,right)-max(x,left))*max(0,min(y+1,bottom)-max(y,top))
 return area(inset-edge/2,inset-edge/2,W-inset+edge/2,H-inset+edge/2)-area(inset+edge/2,inset+edge/2,W-inset-edge/2,H-inset-edge/2)
def exact_source_border_corner(W,H,text,edge,inset,x,y,p):
 # Exact finite source canvas dimensions/authored strings and the true four
 # outer plus four inner fractional corners of odd stroke widths only.
 valid=(W,H,text)==(2499,133,'FICTIONAL MARKS / TWO INDEPENDENT FACES')or(W,H)==(1004,113)and text in('FACE A / INERT INDEX','FACE B / INERT INDEX')or(W,H)==(74,43)and text in SITE_IDS or(W,H)==(172,141)and text in('0','4','8','12')or(W,H)==(344,166)and text in('FACE A','FACE B','EVEN','CENTRE','RIM','MARK','RESET')
 if not valid or edge!=max(1,rnd(H*.022))or inset!=max(2,rnd(H*.025))or edge%2!=1:return False
 bc=texture_border_coverage(W,H,inset,edge,x,y);outer=inset-(edge+1)//2;inner=inset+(edge-1)//2
 return ((bc==.25 and x in(outer,W-1-outer)and y in(outer,H-1-outer))or(bc==.75 and x in(inner,W-1-inner)and y in(inner,H-1-inner)))and color_distance(p,(155,147,132))<=1

def exact_locus_midpoint_border(W,H,text,edge,inset,im,paper,borderRGB):
 # The source draws an integer-centred one-pixel border around the
 # 74x43 locus texture. All four integer midpoint pixels are half
 # source stroke coverage, not pure border.
 if (W,H,edge,inset)!=(74,43,1,2)or text not in SITE_IDS:return False
 pts=[(inset,H//2),(W-inset-1,H//2),(W//2,inset),(W//2,H-inset-1)]
 for x,y in pts:
  a=texture_border_coverage(W,H,inset,edge,x,y)
  if a!=.5 or color_distance(im.getpixel((x,y)),tuple(rnd(v+(w-v)*a)for v,w in zip(paper,borderRGB)))>3:return False
 return True

def exact_score8_lower_fringe(W,H,text,size,c,inkboxes,pixels,xx,yy,paper,ink):
 # Source native Skia lower AA fringe of exact one score glyph only,
 # physically connected to independently anchored signed glyph extent.
 if (W,H,text,size)!=(172,141,'8',183)or not (78<=xx<=94 and yy==130)or c['x']!=37.5 or c['y']!=128:return False
 if inkboxes!=[(46,11,126,130)] or len(c['charMetrics'])!=1:return False
 v=c['charMetrics'][0]
 if v['char']!='8' or (v['left'],v['right'],v['ascent'],v['descent'])!=(-10,87,116,1):return False
 alpha,error=rgb_alpha(pixels[xx,yy],paper,ink);a1,e1=rgb_alpha(pixels[xx,yy-1],paper,ink)
 return .03<=alpha<=.22 and error<=1 and .58<=a1<=1.01 and e1<=1 and pixels[xx,yy-2]==ink and pixels[xx,yy+1]==paper

def texture_pixels(t,uuid,expected):
 W,H=expected['size'];text=expected['text']
 need(t and t['sourceMesh']==uuid and t['canvasOwner']is True and [t['width'],t['height']]==[W,H]and t['colorSpace']=='srgb'and type(t['texture'])is str and t['png'].startswith('data:image/png;base64,'),'actual source-owned aspect-correct texture and identity')
 proof=SHA(json.dumps([t,expected],sort_keys=True,separators=(',',':')).encode());
 if proof in _TEXTURE_PROOFS:return texture_raster(t['png'])
 c=t['call'];need(t['calls']==[c],'exact authored single-line source texture calls');need(c['text']==text and c['argc']==3 and c['maxWidth']is None and c['canvas']=='detached-source-texture'and c['owner']is True and c['color']=='#282620'and c['align']=='left'and c['baseline']=='alphabetic','actual source native no-stretch plaque text')
 size=font_size(c['font']);need(any(x['status']=='loaded'and 'Twentieth Century'in x['family']and x['weight']in('400','700','bold','normal')for x in c['fonts']),'actual canonical face loaded')
 px=max(4,rnd(W*.055));py=max(4,rnd(H*.085));rw=W-2*px;rh=H-2*py;m=c['whole'];keys=('width','left','right','ascent','descent')
 need(all(type(m[k])in(int,float)and math.isfinite(m[k])for k in keys)and 0<m['left']+m['right']<=rw and 0<m['ascent']+m['descent']<=rh,'actual native measured ink fits exact face inset')
 need(equal_numeric(c['x'],px+(rw+m['left']-m['right'])/2)and equal_numeric(c['y'],py+(rh+m['ascent']-m['descent'])/2),'exact anchored native centered glyph ink')
 paint=t['paint'];border=t['border'];token=c['documentToken'];edge=max(1,rnd(H*.022));inset=max(2,rnd(H*.025))
 need(type(token)is str and bool(token) and paint['documentToken']==border['documentToken']==token and paint['width']==W and paint['height']==H and paint['color']=='#eee3ce' and border['color']=='#48423a' and (border['x'],border['y'],border['width'],border['height'],border['lineWidth'])==(inset,inset,W-2*inset,H-2*inset,edge),'exact native full source paint and centered border geometry')
 history=c['measureHistory'];cap=math.ceil(rh*2);chain=[paint,border,*history,c];need(0<size<=cap and len(history)==(1 if size==cap else 2)and all(type(x['ordinal'])is int and x['ordinal']>0 and type(x['time'])in(int,float)and math.isfinite(x['time'])and x['documentToken']==token for x in chain)and all(a['ordinal']<b['ordinal']and a['time']<=b['time']for a,b in zip(chain,chain[1:])),'exact native paint/border/descending measure/fill chronology')
 check_plaque_metric(m,text,size)
 for i,v in enumerate(history):
  n=size+len(history)-1-i;need(v['text']==text and v['align']=='left'and v['baseline']=='alphabetic'and font_size(v['font'])==n,'exact source descending native integer font sequence')
  check_plaque_metric({k:v[k]for k in keys},text,n)
 fit=history[-1];need(fit['font']==c['font']and equal_numeric({k:fit[k]for k in keys},m),'exact current native final measured ink')
 if len(history)==2:
  prev=history[0];need(prev['left']+prev['right']>rw or prev['ascent']+prev['descent']>rh,'actual independently pinned one larger source measure fails fit')
 im=texture_raster(t['png']);need(im.size==(W,H),'exact actual per-face texture raster')
 paper=(238,227,206);ink=(40,38,32);borderRGB=(72,66,58);edge=max(1,rnd(H*.022));inset=max(2,rnd(H*.025))
 samples=[(max(1,inset+edge+2),max(1,inset+edge+2)),(W-inset-edge-3,max(1,inset+edge+2)),(max(1,inset+edge+2),H-inset-edge-3),(W-inset-edge-3,H-inset-edge-3)]
 need(all(color_distance(im.getpixel(pt),paper)<=4 for pt in samples),'actual four distinct source paper corners')
 border_pts=[(inset,H//2),(W-inset-1,H//2),(W//2,inset),(W//2,H-inset-1)]
 if (W,H,edge,inset)==(74,43,1,2) and text in SITE_IDS:need(exact_locus_midpoint_border(W,H,text,edge,inset,im,paper,borderRGB),'actual exact four half-coverage source locus border midpoints')
 else:need(sum(any(color_distance(im.getpixel((max(0,min(W-1,x+dx)),max(0,min(H-1,y+dy)))),borderRGB)<=25 for dx in(-1,0,1)for dy in(-1,0,1))for x,y in border_pts)>=3,'actual distributed source plaque border')
 adv=c['advances'];chars=c['charMetrics'];need(len(adv)==len(text)+1 and adv[0]==0 and len(chars)==len(text)and [x['char']for x in chars]==list(text)and all(type(x)in(int,float)and math.isfinite(x)for x in adv)and all(x<=y for x,y in zip(adv,adv[1:])),'actual ordered native character advances and metrics')
 ft=ImageFont.truetype(FONT_PATHS['Twentieth Century/700'],size);need(abs(ft.getlength(text)-adv[-1])<=max(2,.06*adv[-1])and abs(adv[-1]-m['width'])<.01,'independent canonical pinned whole-font advance')
 need(all(abs(adv[j]-ft.getlength(text[:j]))<=max(1.25,.035*size)for j in range(len(adv))),'complete independently pinned source glyph prefix advances')
 used=set();inkboxes=[];areas=[]
 for j,ch in enumerate(text):
  v=chars[j];need(all(type(v[k])in(int,float)and math.isfinite(v[k])for k in keys),'finite signed actual per-glyph metrics')
  check_plaque_metric({k:v[k]for k in keys},ch,size)
  expectedWidth=ft.getlength(ch);need(abs(v['width']-expectedWidth)<=max(1.25,.06*expectedWidth),'independent native pinned character advance '+ch)
  if ch.isspace():continue
  box=ft.getbbox(ch,anchor='ls');limit=max(2.25,.035*size)
  check_plaque_metric({k:v[k]for k in keys},ch,size)
  need(v['left']+v['right']>0 and v['ascent']+v['descent']>0,'positive actual native glyph')
  x=c['x']+adv[j];y=c['y'];l=max(math.ceil(x),math.floor(x-v['left'])-1);r=min(math.ceil(c['x']+adv[j+1]),math.ceil(x+v['right'])+1);T=max(0,math.floor(y-v['ascent'])-1);B=min(H,math.ceil(y+v['descent'])+1)
  need(0<=l<r<=W and 0<=T<B<=H and all(i not in used for i in range(l,r)),'distinct anchored actual native per-glyph ink crop')
  mask=Image.new('L',(max(4,box[2]-box[0]+6),max(4,box[3]-box[1]+6)));ImageDraw.Draw(mask).text((3-box[0],3-box[1]),ch,font=ft,fill=255,anchor='ls');area=sum(mask.getdata())/255
  values=[blend_score(z,paper,ink)for z in im.crop((l,T,r,B)).getdata()];need(area>2 and sum(values)>=max(2,.43*area)and sum(v>=.65 for v in values)>=max(2,math.ceil(.12*area)),'actual anchored distributed pinned glyph ink rather than sparse substitute '+ch)
  lo=max(0,math.ceil(x));hi=min(W,math.ceil(c['x']+adv[j+1]));need(lo<hi,'actual glyph advance cell');ink_support(im,[lo,T,hi,B],ch,'Twentieth Century/700',size,ink,paper)
  kerningX=c['x']+adv[j+1]-v['width'];inkboxes.append((max(0,math.floor(min(x,kerningX)-v['left'])-1),T,min(W,math.ceil(max(x,kerningX)+v['right'])+1),B));areas.append(area);used.update(range(l,r))
 # Independent full native paint/border and actual glyph-owned ink mask.
 # Every texture pixel must be source paper / exact geometric border blend
 # or actual source ink inside the corresponding signed glyph extent.
 pixels=im.load();totalInk=0.
 for yy in range(H):
  for xx in range(W):
   v=pixels[xx,yy];bc=texture_border_coverage(W,H,inset,edge,xx,yy)
   if bc>0:
    want=tuple(rnd(a+(b-a)*bc)for a,b in zip(paper,borderRGB));need(color_distance(v,want)<=5 or exact_source_border_corner(W,H,text,edge,inset,xx,yy,v),'actual complete exact source plaque border')
   elif any(l<=xx<r and T<=yy<B for l,T,r,B in inkboxes):
    need(color_distance(v,paper)<=4 or blend_score(v,paper,ink)>0,'only actual source ink/paper palette within anchored glyph extent');totalInk+=blend_score(v,paper,ink)
   elif exact_score8_lower_fringe(W,H,text,size,c,inkboxes,pixels,xx,yy,paper,ink):totalInk+=blend_score(v,paper,ink)
   else:need(color_distance(v,paper)<=4,'no foreign color or source ink outside exact signed glyph extent')
 need(.43*sum(areas)<=totalInk<=1.5*sum(areas)+4,'actual total independently bounded physical plaque glyph ink')
 _TEXTURE_PROOFS.add(proof);return im
def rgb_alpha(rgb,paper,ink):
 d=[x-y for x,y in zip(ink,paper)];den=sum(v*v for v in d);a=sum((v-b)*w for v,b,w in zip(rgb,paper,d))/den
 return a,max(abs(v-b-a*w)for v,b,w in zip(rgb,paper,d))
def local_uv(cam,m,sx,sy,w,h,W,H):
 o,d=independent_ray(cam,sx,sy);q=point(m['inverse'],o);v=[sum(m['inverse'][k*4+i]*d[k]for k in range(3))for i in range(3)]
 if abs(v[2])<1e-12:return None
 t=-q[2]/v[2]
 if t<=0:return None
 x,y=q[0]+t*v[0],q[1]+t*v[1]
 return [(x/w+.5)*W,(.5-y/h)*H]
def footprint_alphas(tex,uv,bg,ink):
 W,H=tex.size;lo=[min(p[i]for p in uv)for i in (0,1)];hi=[max(p[i]for p in uv)for i in (0,1)]
 if not(0<=lo[0]<hi[0]<=W and 0<=lo[1]<hi[1]<=H):return None
 cx,cy=(lo[0]+hi[0])/2,(lo[1]+hi[1])/2;radius=max(hi[0]-lo[0],hi[1]-lo[1])/2
 sq=[cx-radius,cy-radius,cx+radius,cy+radius]
 def weighted(bounds):
  l,t,r,b=bounds
  if not(0<=l<r<=W and 0<=t<b<=H):return None
  total=alpha=0;peak=0
  for y in range(math.floor(t),math.ceil(b)):
   for x in range(math.floor(l),math.ceil(r)):
    amount=(min(r,x+1)-max(l,x))*(min(b,y+1)-max(t,y));A,E=rgb_alpha(tex.getpixel((x,y)),bg,ink)
    if E>5 or A<-.025 or A>1.025:return None # exclude border/other source paint
    A=max(0,min(1,A));alpha+=A*amount;total+=amount;peak=max(peak,A)
  return (alpha/total,peak)if total>0 else None
 a=weighted([lo[0],lo[1],hi[0],hi[1]]);b=weighted(sq)
 return (a,b)if a and b else None
def projected_plaque_pixel(tex,uv,pixel,kind):
 bg=(238,227,206);ink=(40,38,32);ab=footprint_alphas(tex,uv,bg,ink)
 if not ab:return False
 means=[a[0]for a in ab];peaks=[a[1]for a in ab];a,e=rgb_alpha(pixel,bg,ink)
 if kind=='paper':return max(peaks)<=.025 and color_distance(pixel,bg)<=10
 # The independently calculated source footprint/bracket must contain
 # substantial real source glyph ink. The observed pixel is an actual
 # source paper/ink color blend, not merely non-matte or a neighboring mesh.
 return min(means)>=.30 and min(peaks)>=.65 and .25<=a<=1.025 and min(means)-.18<=a<=max(means)+.18 and e<=8
def texture_projected(im,clip,c,g,expected):
 rows=[(i,m)for i,m in enumerate(g['meshes'])if m['name']in expected['texts']];need(len(rows)==88,'exact all eighty-eight authored plaque meshes')
 for idx,m in rows:
  if not m['visible']:continue
  tex=texture_pixels(m['texture'],m['uuid'],expected['texts'][m['name']]);W,H=tex.size;xs=m['position'][0::3];ys=m['position'][1::3];w=max(xs)-min(xs);h=max(ys)-min(ys)
  call=m['texture']['call'];b=call['whole'];region=[max(1,math.floor(call['x']-b['left'])-1),max(1,math.floor(call['y']-b['ascent'])-1),min(W-1,math.ceil(call['x']+b['right'])+1),min(H-1,math.ceil(call['y']+b['descent'])+1)]
  accepted=set()
  for kind,reg in [('paper',(1,1,W-1,H-1)),('ink',region)]:
   l,t,r,b=reg;ok=set();considered=set();target=(40,38,32)if kind=='ink'else(238,227,206)
   for y in range(t,b,max(1,(b-t)//35)):
    for x in range(l,r,max(1,(r-l)//120)):
     if color_distance(tex.getpixel((x,y)),target)>4:continue
     X,Y,z=project(c,point(m['matrix'],[((x+.5)/W-.5)*w,(.5-(y+.5)/H)*h,0]));px=math.floor(X)-clip[0];py=math.floor(Y)-clip[1]
     if not(0<=px<im.width and 0<=py<im.height and -1<z<1)or (px,py)in considered or (px,py)in accepted:continue
     considered.add((px,py));sx,sy=clip[0]+px,clip[1]+py;uv=[local_uv(c,m,sx+dx,sy+dy,w,h,W,H)for dx,dy in ((0,0),(1,0),(1,1),(0,1))]
     if any(v is None for v in uv)or not projected_plaque_pixel(tex,uv,im.getpixel((px,py)),kind):continue
     hits=[nearest(c,g,sx+dx,sy+dy)for dx,dy in ((.5,.5),(0,0),(1,0),(1,1),(0,1))]
     if not all(v and v['mesh']==idx and v['uuid']==m['uuid']for v in hits):continue
     ok.add((px,py))
     if len(ok)>=3:break
    if len(ok)>=3:break
   need(len(ok)>=3 and any(abs(a[0]-b[0])+abs(a[1]-b[1])>=2 for a in ok for b in ok),'actual exact nearest projected source plaque '+kind+' support '+m['name']);accepted.update(ok)
 return True

def srgb_linear(v):return v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4
def linear_srgb(v):return 255*(v*12.92 if v<=.0031308 else 1.055*v**(1/2.4)-.055)
def historical_footprint(tex,coords,back):
 W,H=tex.size;lo=[min(v[i]for v in coords)for i in (0,1)];hi=[max(v[i]for v in coords)for i in (0,1)]
 if not(0<=lo[0]<hi[0]<=W and 0<=lo[1]<hi[1]<=H):return None
 cx,cy=(lo[0]+hi[0])/2,(lo[1]+hi[1])/2;radius=max(.5,(hi[0]-lo[0])/2,(hi[1]-lo[1])/2)
 def weighted(l,t,r,b):
  if not(0<=l<r<=W and 0<=t<b<=H):return None
  total=peak=foreground=0.;value=[0.,0.,0.]
  for y in range(math.floor(t),math.ceil(b)):
   for x in range(math.floor(l),math.ceil(r)):
    weight=(min(r,x+1)-max(l,x))*(min(b,y+1)-max(t,y));rgb=tex.getpixel((x,y));total+=weight
    for k,c in enumerate(rgb):value[k]+=srgb_linear(c)*weight
    contrast=min(color_distance(rgb,v)for v in back);peak=max(peak,contrast)
    if contrast>=45:foreground+=weight
  return ([linear_srgb(v/total)for v in value],peak,foreground/total)if total else None
 a=weighted(*[lo[0],lo[1],hi[0],hi[1]]);b=weighted(cx-radius,cy-radius,cx+radius,cy+radius)
 if not a or not b:return None
 for k,v in enumerate(back):
  if all(color_distance(w[0],v)<=3 and w[1]<=12 for w in (a,b)):return str(k),a[0],b[0]
 if all(min(color_distance(w[0],v)for v in back)>=18 and w[1]>=45 and w[2]>=.08 for w in(a,b)):return 'ink',a[0],b[0]
 return None
def history_texture_projected(im,clip,c,g,expected):
 need(expected['source']['embedded']==[]and all(m.get('texture')is None for m in g['meshes']),'exact original installed source has no embedded images')
 return True

def svg_expected(s,id):
 r=solve(s);E=[]
 def add(path,tag,attrs=None,text=None,paint=None,**extra):E.append(dict(path=path,tag=tag,attrs=attrs or {},text=text,paint=paint,**extra))
 def txt(path,x,y,t,anchor='middle',**kw):add(path,'text',{'x':x,'y':y,'text-anchor':anchor,**kw},str(t),'ink')
 if id in('evga-cov-map-A','evga-cov-map-B'):
  face=id[-1];add([0],'rect',{'class':'graph-paper','x':0,'y':0,'width':320,'height':320},paint='paper');txt([1],160,22,'Fictional face '+face);add([2],'g',{'id':'evga-cov-grid-'+face})
  for i,p in enumerate(chart_maps(s,r,face)):
   path=[2,i];add(path,'g',{'data-site':p['id'],'data-face':face,'data-score':str(p['score']),'data-matched':str(p['matched']).lower()});add(path+[0],'title',text='Face '+face+' '+p['id']+' · '+str(p['score'])+' / 12 fictional score')
   add(path+[1],'rect',{'x':p['x']-16,'y':p['y']-16,'width':32,'height':32,'rx':2,'fill':p['fill'],'class':'cell selected'if p['selected']else'cell matched'if p['matched']else'cell'},paint='cell',cell=p)
   for j,text,y in [(2,p['id'],p['y']-2),(3,str(p['score']),p['y']+12)]:
    add(path+[j],'text',{'x':p['x'],'y':y,'fill':p['ink'],'text-anchor':'middle','class':'locus-id'if j==2 else'locus-score'},text,'cellInk',cell=p)
  txt([3],160,305,'Locus ID / integer score')
 else:
  need(id=='evga-cov-zone-chart','exact source chart owner');add([0],'rect',{'class':'graph-paper','x':0,'y':0,'width':320,'height':224},paint='paper');txt([1],160,21,'Normalized fictional mean')
  add([2],'path',{'class':'graph-grid'},paint='grid',segments=[[[38,40],[292,40]],[[38,109],[292,109]],[[38,178],[292,178]],[[38,40],[38,178]]])
  txt([3],33,45,'1','end');txt([4],33,114,'0.5','end');txt([5],33,183,'0','end');add([6],'g',{'id':'evga-cov-zone-bars'})
  for i,p in enumerate(chart_zones(r)):
   path=[6,i];add(path,'g',{'data-zone':p['zone'],'data-face':p['face']});add(path+[0],'title',text=p['zone']+' face '+p['face']+' mean '+fmt3(p['mean']))
   add(path+[1],'rect',{k:p[k]for k in('x','y','width','height')}|{'class':'zone-'+p['face']},paint='bar',bar=p)
  txt([7],79,201,'Core');txt([8],161,201,'Middle');txt([9],243,201,'Rim')
 return E
def chart_fixture(s,q):
 r=solve(s);need(set(q)=={'A','B','zones'}and all(equal_numeric(q[f],chart_maps(s,r,f))for f in FACES)and equal_numeric(q['zones'],chart_zones(r)),'all independent source cell positions/scores/colors/labels and six zone bars')
 return True
def parse_path(d):
 # Exact source M/L/H/V syntax only, no unverified curves or commands.
 tok=re.findall(r'[MLHV]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?',d)
 need(re.sub(r'[\s,]','',d)==''.join(tok)and tok,'exact finite path source syntax')
 out=[];i=0
 while i<len(tok):
  c=tok[i];i+=1;need(c in('M','L','H','V'),'exact source explicit path command')
  if c in('M','L'):
   need(i+1<len(tok),'complete path vertex');x,y=float(tok[i]),float(tok[i+1]);i+=2
   if c=='M':out.append([])
  else:
   need(out and out[-1] and i<len(tok),'source line current start');x,y=out[-1][-1];v=float(tok[i]);i+=1;x,y=(v,y)if c=='H'else(x,v)
  need(out and all(math.isfinite(v)for v in(x,y)),'finite path vertex');out[-1].append([x,y])
 return out
def path_match(actual,want):
 need(len(actual)==len(want)and all(len(x)==len(y)and all(abs(a-b)<=.5001e-6 for p,q in zip(x,y)for a,b in zip(p,q))for x,y in zip(actual,want)),'exact independent full SVG source path vertices')
def source_svg_opacity(css,paint):
 need(css['opacity']=='1'and css['strokeOpacity']=='1','exact full native source stroke opacity')
 want='.7'if paint=='fixture'else'.55'if paint=='band'else'1'
 need(abs(float(css['fillOpacity'])-float(want))<=1e-12,'exact native source class fill opacity')
 return True
def longitudinal_coverage(groups,threshold):
 need(bool(groups)and len(groups)>=2 and all(v and all(math.isfinite(x)and 0<=x<=1 for x in v)for v in groups.values()),'exact finite source longitudinal stroke samples')
 for values in groups.values():
  # Every source 12-unit long stroke neighborhood must contain native
  # foreground evidence. Short terminal neighborhoods are not omitted.
  need(sum(x>=threshold for x in values)>=max(1,math.ceil(.25*len(values))),'actual distributed longitudinal source stroke support')
 return True

def chart_segment_distance(x,y,a,b):
 dx=b[0]-a[0];dy=b[1]-a[1];den=dx*dx+dy*dy;t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/den))if den else 0;return math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
def exact_chart_ctm(q):
 H=224 if q['id']=='evga-cov-zone-chart'else 320
 need(q['id']in('evga-cov-map-A','evga-cov-map-B','evga-cov-zone-chart')and q['svg']is True and q['owner']is True and q['viewBox']=='0 0 320 '+str(H)and q['preserveAspectRatio']=={'attribute':None,'align':6,'meetOrSlice':1},'exact actual centered default source SVG meet')
 x,y,w,h=q['rect'];t=q['ctm'];need(all(type(v)in(int,float)and math.isfinite(v)for v in[x,y,w,h,*t])and w>0 and h>0 and len(t)==6,'finite source chart rectangle/transform');scale=min(w/320,h/H);letter=[w-320*scale,h-H*scale];want=[scale,0,0,scale,x+letter[0]/2,y+letter[1]/2];need(max(map(abs,letter))<=1/64 and max(abs(a-b)for a,b in zip(want,t))<=1e-8,'actual exact isotropic centered source chart transform');return True
def chart_svg_opacity(css):
 # EVG chart paths, paper, circles and glyphs have full source opacity;
 # a painted screenshot cannot excuse a contradictory native computed owner.
 need(css['opacity']==css['fillOpacity']==css['strokeOpacity']=='1','exact full native EVG SVG member opacity')
 return True

def chart_text_baseline(a,e,q,key,size):
 # Independent source alphabetic baseline and actual pinned TrueType vertical
 # metrics, in device/CSS pixels. Chromium rounds the scaled font ascent and
 # descent to the nearest pixel; preserve only that half-pixel quantization
 # and native layout subpixel/floating precision. Do not let native extent,
 # Range and row bounds move together to an unrelated text line.
 need(key=='Twentieth Century/400' and size in(14,16),'exact pinned EVG chart font size and face')
 with TTFont(FONT_PATHS[key],lazy=True)as font:
  em=font['head'].unitsPerEm;h=font['hhea'];o=font['OS/2'];need((em,h.ascent,h.descent,o.usWinAscent,o.usWinDescent)==(2048,1753,-477,1753,477),'exact pinned chart font Windows/hhea metrics')
 asc=h.ascent*size/em;desc=-h.descent*size/em;t=q['ctm'];baseline=e['attrs']['y'];tol=.5+1/64+.01
 need(len(t)==6 and t[0]==t[3] and t[0]>0,'actual isotropic positive SVG text projection')
 y0=(baseline-asc)*t[3]+t[5];y1=(baseline+desc)*t[3]+t[5]
 def vertical(r):return finite_rect(r)and abs(r[1]-y0)<=tol and abs(r[1]+r[3]-y1)<=tol
 r=a['rect'];need(vertical(r),'actual native chart text owner vertically anchored to independent pinned source baseline')
 members=a['glyphs'];need(bool(members),'complete native chart text line')
 first=members[0]['start'][0]*t[0]+t[4];last=members[-1]['end'][0]*t[0]+t[4]
 # Native whole SVG ink bounds may overhang the final character Range by
 # approximately one pixel (font side bearing + subpixel quantization).
 need(abs(r[0]-first)<=.10 and abs(r[0]+r[2]-last)<=1.125,'actual native chart text row spans exact anchored character advances')
 for g in members:
  m=g['extent'];q0=[m[0]*t[0]+t[4],m[1]*t[3]+t[5],m[2]*t[0],m[3]*t[3]]
  need(vertical(q0)and vertical(g['rect']),'actual native chart extent and Range vertically anchored to independent pinned source baseline')
 return True

def chart_native_members(im,row,a,e,q,paper,ink,used):
 txt=e['text'];attrs=e['attrs'];css=a['css'];t=q['ctm'];clip=row['clip']
 chart_svg_opacity(css)
 need(a['text']==txt and rgb(css['fill'])==ink and css['font'].split(',')[0].strip().strip(chr(34))=='Twentieth Century'and css['weight']=='400'and css['size']==('14px'if e['paint']=='cellInk'else'16px') and css['fontStyle']=='normal','exact source chart text font and palette')
 need(equal_numeric(a['ctm'],t),'native text same chart transform');key,size=fontkey(css,q['fonts']);members=a['glyphs'];need([(g['i'],g['char'])for g in members]==list(enumerate(txt)),'complete native SVG glyph roster including whitespace')
 font=ImageFont.truetype(FONT_PATHS[key],round(size));spacing=css['letterSpacing'];spacing=0 if spacing=='normal'else float(spacing.removesuffix('px'));need(abs(spacing+.025*size)<=.01,'exact pinned Layout inherited SVG letter spacing')
 first=members[0]['start'][0];last=members[-1]['end'][0];anchor=attrs['text-anchor'];anchorX={'start':first,'middle':(first+last)/2,'end':last}[anchor];need(abs(anchorX-attrs['x'])<=.1,'native exact source text anchor')
 advance=lambda j:font.getlength(txt[:j])+spacing*j
 need(abs(last-first-advance(len(txt)))<=1,'actual complete pinned source chart line advance')
 chart_text_baseline(a,e,q,key,size)
 count=0;old=None
 for g in members:
  i=g['i'];r=g['rect'];st=g['start'];en=g['end'];m=g['extent'];need(abs(st[1]-attrs['y'])<=.02 and abs(en[1]-st[1])<=.02 and en[0]>st[0]and(old is None or abs(st[0]-old)<=.10),'exact native aligned contiguous baseline/advance including all spaces');old=en[0]
  need(abs(st[0]-first-advance(i))<=1 and abs(en[0]-first-advance(i+1))<=1 and abs(en[0]-st[0]-(advance(i+1)-advance(i)))<=.75,'independent cumulative pinned SVG glyph advance')
  need(finite_rect(m)and finite_rect(r)and abs(m[0]-st[0])<=.001 and abs(m[0]+m[2]-en[0])<=.001 and all(abs(x-y)<=.10 for x,y in zip([m[0]*t[0]+t[4],m[1]*t[3]+t[5],m[2]*t[0],m[3]*t[3]],r)),'exact native per-character extent and Range transform')
  if g['char'].isspace():continue
  b=glyph_box(r,clip,im);need(tuple(b)not in used,'no reused chart glyph crop');used.add(tuple(b));ink_support(im,b,g['char'],key,max(8,size*t[0]),ink,paper);count+=1
 return count






def chart_maps(s,r,face):
 return [dict(id=p['id'],face=face,x=160+35*p['x'],y=159-35*p['y'],score=p['score'],fill=score_color(p['score']),ink=marker_ink(p['score']),matched=p['id']==s['site'],selected=p['id']==s['site']and face==s['face'])for p in r['faces'][face]['rows']]

def chart_zones(r):
 return [dict(zone=zone,face=face,x=53+i*82+k*28,y=178-138*r['faces'][face]['zones'][i]['mean'],width=24,height=138*r['faces'][face]['zones'][i]['mean'],mean=r['faces'][face]['zones'][i]['mean'])for i,zone in enumerate(('core','middle','rim'))for k,face in enumerate(FACES)]

def evg_zone_bar_edges(im,t,clip,e,fill,outline,paper,E):
 # Native geometric source bar cross sections; independently prove each
 # projected stroke by legal common three-color image decomposition.
 a=e['attrs'];x,y,w,h=[a[k]for k in('x','y','width','height')];s=t[0]
 X=lambda q:t[4]+q*s-clip[0];Y=lambda q:t[5]+q*s-clip[1]
 grid=(136,125,110)if paper==(232,223,206)else(146,134,116)
 def decompose(v,parent):
  A=[aa-bb for aa,bb in zip(fill,parent)];B=[aa-bb for aa,bb in zip(outline,parent)];C=[aa-bb for aa,bb in zip(v,parent)]
  aa=sum(q*q for q in A);bb=sum(q*q for q in B);ab=sum(a*b for a,b in zip(A,B));det=aa*bb-ab*ab
  if det<=0:return None
  ac=sum(a*c for a,c in zip(A,C));bc=sum(b*c for b,c in zip(B,C))
  ff=(ac*bb-bc*ab)/det;ii=(bc*aa-ac*ab)/det;pp=1-ff-ii
  # Dark A/B/ink palettes can be nearly collinear: one-channel
  # native quantization may move the unconstrained solution outside
  # the simplex despite a genuine convex color. Project onto exact
  # three source palette line segments; never admit negative paint.
  candidates=[]
  if min(ff,ii,pp)>=0:candidates.append((ff,ii,pp))
  colors=(fill,outline,parent)
  for j,k in ((0,1),(0,2),(1,2)):
   d=[a-b for a,b in zip(colors[k],colors[j])];den=sum(q*q for q in d)
   if not den:continue
   w=max(0,min(1,sum((a-b)*q for a,b,q in zip(v,colors[j],d))/den));p0=[0.,0.,0.];p0[j]=1-w;p0[k]=w;candidates.append(tuple(p0))
  def residual(weights):
   error=[a-sum(weights[k]*colors[k][j]for k in range(3))for j,a in enumerate(v)];return sum(q*q for q in error),max(map(abs,error))
  best=min(candidates,key=lambda z:residual(z)[0]);return (*best,residual(best)[1])
 def parent_at(yy):
  # Independent SVG grid paint spans x38..292. x46 is outside every
  # source zone bar and all axis text or vertical line. Check current
  # observed grid underpaint on each eligible row; no arbitrary RGB.
  p=im.getpixel((math.floor(X(46)),yy));q,r=rgb_alpha(p,paper,grid)
  near=any(abs(yy+.5-Y(gy))<=.4*s+1.0 for gy in(40,109,178))
  return p if -.02<=q<=1.02 and r<=2 and (near or abs(q)<=.02)else None
 count=0
 for side in range(4):
  horizontal=side<2
  center=Y(y if side==0 else y+h)if horizontal else X(x if side==2 else x+w)
  aa,bb=(X(x),X(x+w))if horizontal else(Y(y),Y(y+h))
  sign=1 if side in(0,2)else -1
  rows=[]
  # Stay away from independently known corner/end effects and grid-line
  # intersections, which are separate exact source chart primitives.
  for z in range(math.ceil(aa+max(2,2*s)),math.floor(bb-max(2,2*s))):
   if not horizontal and any(abs(z+.5-Y(gy))<=max(2,1.2*s)for gy in(40,109,178)):continue
   indices=range(math.floor(center)-3,math.floor(center)+4);coeff=[];used=[];ok=True
   for k in indices:
    px,py=(z,k)if horizontal else(k,z)
    if not(0<=px<im.width and 0<=py<im.height):ok=False;break
    # Independently exclude a neighboring bar only when the native
    # pixel footprint actually intersects its known source stroke bounds.
    # The current source stroke's full near field cannot be excluded.
    occupied=any(other is not e and other['paint']=='bar' and other['attrs']['height']>0 and X(other['attrs']['x'])-.25*s-1.0<=px+.5<=X(other['attrs']['x']+other['attrs']['width'])+.25*s+1.0 and Y(other['attrs']['y'])-.25*s-1.0<=py+.5<=Y(other['attrs']['y']+other['attrs']['height'])+.25*s+1.0 for other in E)
    if occupied:
     if abs(k+.5-center)<=1.3:ok=False;break
     continue
    parent=parent_at(py) if horizontal else paper
    if parent is None:ok=False;break
    c=decompose(im.getpixel((px,py)),parent)
    if c is None or not all(-.025<=v<=1.025 for v in c[:3])or c[3]>2.1:ok=False;break
    coeff.append(c);used.append(k)
   if not ok:rows.append((False,None));continue
   stroke=sum(c[1]for c in coeff);moment=sum(c[1]*(k+.5)for k,c in zip(used,coeff))/stroke if stroke>0 else math.inf
   inside=[sign*(k+.5-center)for k in used]
   farIn=[c for c,z0 in zip(coeff,inside)if z0>=1.8];farOut=[c for c,z0 in zip(coeff,inside)if z0<=-max(1.0,.25*s+.55)]
   # The native .5 SVG-unit stroke can round fractional coverage, but its
   # integrated strength and first moment remain independently anchored.
   # A row is supported only with both adjacent genuine paint regions.
   legal=(bool(farIn)and bool(farOut)and all(c[0]>=.98 and abs(c[1])<=.025 for c in farIn)and all(c[2]>=.98 and abs(c[1])<=.025 for c in farOut)and max(.16,.5*s-.23)<=stroke<=.5*s+.25 and abs(moment-center)<=.45)
   rows.append((legal,(stroke,moment-center,tuple(tuple(round(v,3)for v in c[:3])for c in coeff))))
  eligible=len(rows);ok=sum(q[0]for q in rows)
  need(eligible>=3 and ok>=math.ceil(.70*eligible),'exact independent native zone bar cross-section side '+str(side)+' '+str((ok,eligible)))
  count+=ok
 return count

def evg_cell_edges(im,t,clip,e,fill,outline,paper,E):
 # Exact source map cell is a 32×32 rounded rect. Native label glyphs
 # and neighboring cells only exclude their independently projected
 # geometric near fields, never arbitrary failed screenshot pixels.
 a=e['attrs'];x,y,w,h=(a[k]for k in ('x','y','width','height'));s=t[0]
 need(e['paint']=='cell'and (w,h,a['rx'])==(32,32,2),'exact source locus geometry')
 ox=t[4]-clip[0];oy=t[5]-clip[1];rx=math.floor(ox+.5);ry=math.floor(oy+.5)
 X=lambda q:rx+q*s;Y=lambda q:ry+q*s
 stroke=2.5 if a['class']=='cell selected'else 2 if a['class']=='cell matched'else .7
 distinct=a['class'] in ('cell selected','cell matched')
 # Independent source color distinguishability after native integer RGB
 # quantization. The ordinary score1 palette (and dark score2) can lie
 # almost on the fill/paper line; actual antialias can be RGB-identical
 # with outline reallocated to fill. Do not assert separately visible
 # stroke color in that exact source palette only; still prove source
 # declared outline and the independently projected total paint extent.
 D=[a-b for a,b in zip(fill,paper)];O=[a-b for a,b in zip(outline,paper)];projection=sum(a*b for a,b in zip(D,O))/sum(a*a for a in D)
 perpendicular=max(abs(a-projection*b)for a,b in zip(O,D))
 distinguishable=perpendicular>=2.5 and perpendicular*min(1,stroke*s)>=1.4
 def pure_line(v):
  # Exact integer RGB could be a rounded point on only paper-to-fill.
  lo,hi=0.,1.
  for p,a,d in zip(v,paper,D):
   if not d:
    if abs(p-a)>.5:return False
   else:
    a0,a1=sorted(((p-.5-a)/d,(p+.5-a)/d));lo=max(lo,a0);hi=min(hi,a1)
  return lo<=hi+1e-9
 ft=ImageFont.truetype(FONT_PATHS['Twentieth Century/400'],14);labels=[]
 for q in E:
  if q['paint']!='cellInk'or q['path'][:-1]!=e['path'][:-1]:continue
  z=q['attrs'];txt=q['text'];advance=ft.getlength(txt)-.35*len(txt);l=z['x']-advance/2;b=ft.getbbox(txt,anchor='ls')
  labels.append((X(l+b[0])-1.5,Y(z['y']+b[1])-1.5,X(l+b[2])+1.5,Y(z['y']+b[3])+1.5))
 def decompose(v):
  colors=(fill,outline,paper);A=[a-b for a,b in zip(fill,paper)];B=[a-b for a,b in zip(outline,paper)];C=[a-b for a,b in zip(v,paper)]
  aa=sum(q*q for q in A);bb=sum(q*q for q in B);ab=sum(a*b for a,b in zip(A,B));det=aa*bb-ab*ab;candidates=[]
  if det>0:
   ac=sum(a*c for a,c in zip(A,C));bc=sum(b*c for b,c in zip(B,C));ff=(ac*bb-bc*ab)/det;ii=(bc*aa-ac*ab)/det;pp=1-ff-ii
   if min(ff,ii,pp)>=0:candidates.append((ff,ii,pp))
  for j,k in ((0,1),(0,2),(1,2)):
   d=[b-a for a,b in zip(colors[j],colors[k])];den=sum(q*q for q in d)
   if not den:continue
   v0=max(0,min(1,sum((a-b)*q for a,b,q in zip(v,colors[j],d))/den));p=[0.,0.,0.];p[j]=1-v0;p[k]=v0;candidates.append(tuple(p))
  def residual(p):
   err=[a-sum(p[k]*colors[k][j]for k in range(3))for j,a in enumerate(v)];return sum(q*q for q in err),max(map(abs,err))
  best=min(candidates,key=lambda p:residual(p)[0]);return (*best,residual(best)[1])
 def neighbor(px,py,near):
  for o in E:
   if o is e or o['paint']!='cell':continue
   b=o['attrs'];ow=2.5 if b['class']=='cell selected'else 2 if b['class']=='cell matched'else .7;radius=ow*s/2+(.5 if near else .8)
   if X(b['x'])-radius<=px+.5<=X(b['x']+b['width'])+radius and Y(b['y'])-radius<=py+.5<=Y(b['y']+b['height'])+radius:return True
  return False
 count=0
 for side in range(4):
  horizontal=side<2;sign=1 if side in(0,2)else -1;center=Y(y if side==0 else y+h)if horizontal else X(x if side==2 else x+w)
  aa,bb=(X(x+3),X(x+w-3))if horizontal else(Y(y+3),Y(y+h-3));rows=[]
  for z in range(math.ceil(aa),math.floor(bb)):
   coeff=[];inside=[];ok=True;paint_valid=True
   for k in range(math.floor(center)-3,math.floor(center)+4):
    px,py=(z,k)if horizontal else(k,z);d0=sign*(k+.5-center)
    if not(0<=px<im.width and 0<=py<im.height):ok=False;break
    occupied=neighbor(px,py,abs(d0)<=stroke*s/2+.5)or any(L<=px+.5<=R and T<=py+.5<=B for L,T,R,B in labels)
    if occupied:
     if abs(d0)<=stroke*s/2+.5:ok=False;break
     continue
    pix=im.getpixel((px,py));c=decompose(pix)
    if c[3]>2.1:paint_valid=False
    coeff.append((c,pix));inside.append(d0)
   if not ok:continue
   if len(coeff)<2:continue
   # Expected total opaque paint area from exact outer boundary,
   # integrated over the same independently visible native strip.
   outer=-stroke*s/2
   expect=sum(max(0,min(1,d0+.5-outer))for d0 in inside);observed=sum(c[0]+c[1]for c,pix in coeff)
   farIn=[pix for (c,pix),d0 in zip(coeff,inside)if d0>=stroke*s/2+1.0]
   farOut=[pix for (c,pix),d0 in zip(coeff,inside)if d0<=-stroke*s/2-.75]
   # Distinct selected/matched outline remains separately visible.
   # Normal near-equal source fill and outline have only a bounded
   # common paint proof; exact native DOM stroke remains mandatory.
   outlineWidth=sum(c[1]for c,pix in coeff);outlineMoment=sum(c[1]*d0 for (c,pix),d0 in zip(coeff,inside))/outlineWidth if outlineWidth>0 else math.inf
   legal=paint_valid and abs(observed-expect)<=.43 and (not farIn or all(color_distance(p,fill)<=4 for p in farIn))and (not farOut or all(color_distance(p,paper)<=4 for p in farOut))
   if distinct:legal=legal and .55*stroke*s<=outlineWidth<=stroke*s+.55 and abs(outlineMoment)<=.55
   elif distinguishable:legal=legal and max(.15,.20*stroke*s)<=outlineWidth<=stroke*s+.40 and abs(outlineMoment)<=.60 and any(not pure_line(pix)for c,pix in coeff)
   else:
    need(outline==(98,87,73) and fill==tuple(bytes.fromhex(score_color(e['cell']['score'])[1:])) and ((paper==(232,223,206) and e['cell']['score']==1) or (paper==(48,47,45) and e['cell']['score'] in (1,2))),'only exact finite source low-contrast cell palette admits quantized common-paint proof')
    # Still require full projected ordinary source total paint including
    # its .7px outline, with tighter independent boundary-integral band.
    legal=legal and abs(observed-expect)<=.18
   rows.append((legal,observed,expect,outlineWidth,outlineMoment,len(farIn),len(farOut),int((z-aa)/(6*s))))
  n=len(rows);hits=sum(q[0]for q in rows);groups={}
  for q in rows:groups.setdefault(q[-1],[]).append(q[0])
  need(n>=3 and hits>=math.ceil(.70*n) and all(len(v)<2 or sum(v)>=math.ceil(.5*len(v))for v in groups.values()),'actual exact source cell independent edge cross sections '+str(side)+' '+str((hits,n)))
  count+=hits
 return count

def source_chart_rect_pixels(im,t,clip,e,fill,outline,paper,E):
 # Independent source rectangle geometry, exact rounded corner exclusion
 # and source pinned glyph ink extents; no native mutable Range can erase
 # expected fill/outline samples.
 a=e['attrs'];x,y,w,h=[a[k]for k in('x','y','width','height')];s=t[0];X=lambda x:t[4]+x*s-clip[0];Y=lambda y:t[5]+y*s-clip[1]
 if h==0:
  # SVG zero-height rectangle has no paint; do not invent a visible bar.
  eligible=[]
  for yy in range(max(0,math.ceil(Y(y-4))),min(im.height,math.floor(Y(y-1)))):
   for xx in range(max(0,math.ceil(X(x+1))),min(im.width,math.floor(X(x+w-1)))):eligible.append(im.getpixel((xx,yy)))
  need(eligible and all(color_distance(p,fill)>12 or color_distance(fill,paper)<=12 for p in eligible),'zero-height source bar has no invented fill')
  return len(eligible)
 labelRects=[]
 if e['paint']=='cell':
  for q in E:
   if q['paint']!='cellInk'or q['path'][:-1]!=e['path'][:-1]:continue
   z=q['attrs'];txt=q['text'];ft=ImageFont.truetype(FONT_PATHS['Twentieth Century/400'],14);advance=ft.getlength(txt)-.35*len(txt);l=z['x']-advance/2;b=ft.getbbox(txt,anchor='ls')
   labelRects.append((X(l+b[0])-2,Y(z['y']+b[1])-2,X(l+b[2])+2,Y(z['y']+b[3])+2))
 stroke=2.5 if a['class']=='cell selected'else 2 if a['class']=='cell matched'else .7 if e['paint']=='cell'else .5
 margin=max(1.25/s,stroke/2+.75/s);radius=a.get('rx',0)
 groups={i:[]for i in range(4)}
 # Each exact expected interior pixel, excluding only independently
 # anchored text and rounded-edge support, must match actual fill.
 for yy in range(max(0,math.ceil(Y(y+margin)) -1),min(im.height,math.ceil(Y(y+h-margin))+1)):
  for xx in range(max(0,math.ceil(X(x+margin))-1),min(im.width,math.ceil(X(x+w-margin))+1)):
   sx=(xx+.5-X(0))/s;sy=(yy+.5-Y(0))/s
   if not (x+margin<=sx<=x+w-margin and y+margin<=sy<=y+h-margin):continue
   if radius and min(sx-x,x+w-sx)<radius+margin and min(sy-y,y+h-sy)<radius+margin:continue
   if any(l<=xx+.5<=r and T<=yy+.5<=B for l,T,r,B in labelRects):continue
   groups[(int(sx>=x+w/2)+2*int(sy>=y+h/2))].append(color_distance(im.getpixel((xx,yy)),fill)<=7)
 eligible=[g for g in groups.values()if g];need(len(eligible)>=3 and sum(map(len,eligible))>=8 and all(sum(g)>=math.ceil(len(g)*.75)for g in eligible),'actual distributed exact owned chart rectangle interior')
 # Source edge proof: exact independently projected straight edges,
 # skip small corner arc and glyph-adjacent pixels only.
 count=sum(sum(g)for g in eligible)
 if e['paint']=='bar':return count+evg_zone_bar_edges(im,t,clip,e,fill,outline,paper,E)
 if e['paint']=='cell':return count+evg_cell_edges(im,t,clip,e,fill,outline,paper,E)
 need(False,'exact source chart rectangle paint family')

def source_zone_grid_pixels(im,t,clip,e,paper,grid,E):
 s=t[0];X=lambda x:t[4]+x*s-clip[0];Y=lambda y:t[5]+y*s-clip[1];bars=[q['attrs']for q in E if q['paint']=='bar'and q['attrs']['height']>0];total=0
 for A,B in [tuple(v)for v in e['segments']]:
  length=math.dist(A,B);samples=[];used=set()
  for k in range(2,math.floor(length)-1,2):
   u=A[0]+(B[0]-A[0])*k/length;v=A[1]+(B[1]-A[1])*k/length
   if any(q['x']-1<=u<=q['x']+q['width']+1 and q['y']-1<=v<=q['y']+q['height']+1 for q in bars):continue
   x,y=math.floor(X(u)),math.floor(Y(v));pix=[]
   for xx,yy in ((x,y),(x-1,y),(x+1,y),(x,y-1),(x,y+1)):
    if not(0<=xx<im.width and 0<=yy<im.height)or(xx,yy)in used:continue
    sx=(xx+.5-X(0))/s;sy=(yy+.5-Y(0))/s
    if chart_segment_distance(sx,sy,A,B)<=.4+.72/s:pix.append((xx,yy))
   if not pix:continue
   used.update(pix);samples.append(max(blend_score(im.getpixel(q),paper,grid)for q in pix)>=.16)
  need(samples and sum(samples)>=max(1,math.ceil(len(samples)*.6)),'actual independently visible source zone grid stroke');total+=sum(samples)
 return total

STATIC_CHART_SCOPE='data-astro-cid-zmzgz2bb'
def chart_scope_from_html(raw,id):
 # Source route's exact independently rebuilt Astro scope is a static
 # authored SVG child detail, not a waiver for extra native attributes.
 from html.parser import HTMLParser
 want={'evga-cov-map-A':['rect','text','g','text'],'evga-cov-map-B':['rect','text','g','text'],'evga-cov-zone-chart':['rect','text','path','text','text','text','g','text','text','text']}[id]
 found=[]
 class Owner(HTMLParser):
  def __init__(self):super().__init__(convert_charrefs=True);self.active=False;self.stack=[]
  def handle_starttag(self,tag,attrs):
   a=dict(attrs)
   if self.active:
    need(len(attrs)==len(a)and not self.stack,'no static nested child can acquire a source scope inside the dynamically populated geometry')
    need(a.get(STATIC_CHART_SCOPE,'absent') in(None,'')and {k for k in a if k.startswith('data-astro-cid-')}=={STATIC_CHART_SCOPE},'exact static source scoped SVG child from independently retained compiled HTML')
    found[-1].append(tag);self.stack.append(tag)
   elif tag=='svg'and a.get('id')==id:
    need(len(attrs)==len(a)and a.get(STATIC_CHART_SCOPE,'absent') in(None,'')and {k for k in a if k.startswith('data-astro-cid-')}=={STATIC_CHART_SCOPE},'exact independently emitted source SVG scope owner')
    self.active=True;found.append([])
  def handle_endtag(self,tag):
   if not self.active:return
   if self.stack:need(self.stack.pop()==tag,'exact static SVG child markup ancestry')
   else:need(tag=='svg','exact original SVG end owner');self.active=False
  def handle_startendtag(self,tag,attrs):self.handle_starttag(tag,attrs);self.handle_endtag(tag)
 parser=Owner();parser.feed(raw.decode('utf8'));parser.close()
 need(not parser.active and found==[want],'exact complete source static chart child tag roster, no foreign or missing scoped child')
 return {(i,)for i in range(len(want))}
def native_chart_attrs(a,e,scope):
 attrs=e['attrs'];tag=e['tag'];has=tuple(e['path'])in scope;own=set(attrs)|({'d'}if tag=='path'else set())|({STATIC_CHART_SCOPE}if has else set())
 need(set(a['attrs'])==own and (not has or a['attrs'][STATIC_CHART_SCOPE]==''),'exact source native SVG attribute set and empty emitted static scope only on exact source child')
 return True
def chart_verify(im,root,row,snap):
 q=row['detail']['chart'];id=row['selector'][1:];theme=snap['theme'];dark=theme=='dark';s=state(snap['raw']);need(q['id']==id and q['hidden'] is False and q['ariaLabel']==('Fictional face '+id[-1]+' discrete score map: '+str(solve(s)['faces'][id[-1]]['above'])+' of 37 at arbitrary threshold. No measured activation.' if id.endswith(('-A','-B'))else 'Fictional normalized mean score by radial zone for face A and face B'),'exact current source chart owner/accessibility label');exact_chart_ctm(q);t=q['ctm'];clip=row['clip'];paper=matte_palette(theme);ink=paper_ink(theme)[1];grid=(146,134,116)if dark else(136,125,110);near=(231,184,120)if dark else(146,90,37);target=(167,182,179)if dark else(100,124,131)
 E=svg_expected(s,id);scope=chart_scope_from_html((pathlib.Path(root).parent/'compiled'/'raw'/ENTRY.lstrip('/')).read_bytes(),id);need(len(E)==len(q['kids']),'exact complete ordered actual source SVG roster');glyphs=0;support=0;used=set()
 for a,e in zip(q['kids'],E):
  tag=e['tag'];attrs=e['attrs'];paint=e['paint'];need(a['path']==e['path']and a['tag']==tag and a['owner']is True,'exact native current source SVG owner')
  native_chart_attrs(a,e,scope)
  for k,v in attrs.items():
   if type(v)in(float,int):need(abs(float(a['attrs'][k])-v)<=1e-6,'exact native numeric SVG source attribute '+k)
   else:need(a['attrs'].get(k)==v,'exact native source SVG attribute '+k)
  if tag=='title':need(a['text']==e['text']and a['ctm']is None,'exact native non-rendered source title');continue
  css=a['css'];need(css['display']!='none'and css['visibility']=='visible'and equal_numeric(a['ctm'],t),'exact current native source SVG member/transform');chart_svg_opacity(css)
  if paint is None:continue
  if paint=='ink':glyphs+=chart_native_members(im,row,a,e,q,paper,ink,used)
  elif paint=='cellInk':
   cell=e['cell'];fill=tuple(bytes.fromhex(cell['fill'][1:]));textInk=tuple(bytes.fromhex(cell['ink'][1:]));glyphs+=chart_native_members(im,row,a,e,q,fill,textInk,used)
  elif paint=='paper':
   need(rgb(css['fill'])==paper,'actual source chart matte palette')
   for x,y in((5,40),(315,40),(315,180),(5,180)):
    xx=math.floor(t[4]+x*t[0]-clip[0]);yy=math.floor(t[5]+y*t[3]-clip[1]);need(0<=xx<im.width and 0<=yy<im.height and color_distance(im.getpixel((xx,yy)),paper)<=5,'actual source chart distributed paper')
  elif paint=='grid':
   path_match(parse_path(a['attrs']['d']),e['segments']);need(css['fill']=='none'and rgb(css['stroke'])==grid and css['strokeWidth']=='0.8px'and css['dash']=='none','exact actual zone grid source stroke style');support+=source_zone_grid_pixels(im,t,clip,e,paper,grid,E)
  elif paint=='cell':
   q0=e['cell'];fill=tuple(bytes.fromhex(q0['fill'][1:]));stroke=(255,245,223)if q0['selected']else (214,173,106)if q0['matched']else(98,87,73);width=2.5 if q0['selected']else 2 if q0['matched']else .7
   need(rgb(css['fill'])==fill and rgb(css['stroke'])==stroke and abs(float(css['strokeWidth'].removesuffix('px'))-width)<=1e-12 and css['dash']=='none','exact native source cell score and matched/selected outline');support+=source_chart_rect_pixels(im,t,clip,e,fill,stroke,paper,E)
  elif paint=='bar':
   fill=near if e['bar']['face']=='A'else target;need(rgb(css['fill'])==fill and rgb(css['stroke'])==ink and css['strokeWidth']=='0.5px'and css['dash']=='none','exact native source zone mean bar palette and outline');support+=source_chart_rect_pixels(im,t,clip,e,fill,ink,paper,E)
 need(glyphs>=15 and support>=60,'complete independently owned native source chart raster');return glyphs

def table_physical_port(row):
 # Native CSSOM clientHeight/clientWidth are integer-rounded. The actual
 # borderless, untransformed source scrollport is the current fractional
 # border box less independently measured native scrollbar gutters.
 d=row['dimensions'];before=row['ownerMetricsBefore'];after=row['ownerMetricsAfter'];r=row['actual']
 keys={'rect','client','offset','scroll','clientInset','border','transform','direction','overflow','connected','documentOwner','tag'}
 need(set(before)==keys and before==after and before['rect']==r['rect'] and before['client']==d['client'] and before['scroll']==d['scroll'] and before['clientInset']==[0,0] and before['border']==['0px']*4 and before['transform']=='none' and before['direction']=='ltr' and before['overflow']==['auto','auto'] and before['connected']is True and before['documentOwner']is True and before['tag']=='DIV','actual pre/post same source borderless untransformed native table scroll owner and integer dimensions')
 rect=before['rect'];need(finite_rect(rect) and all(type(v)is int and v>=0 for v in [*before['client'],*before['offset'],*before['scroll'],*before['clientInset']]) and before['offset']==[math.floor(v+.5)for v in rect[2:]],'exact native CSSOM integer offset dimensions from current fractional border box')
 gutter=[a-b for a,b in zip(before['offset'],before['client'])]
 need(all(0<=v<=32 for v in gutter),'actual finite measured native source scrollbar gutters')
 # Gutter direction must agree with current native scroll range; an absent
 # overlay scrollbar may be zero, but cannot invent visible space.
 need(all(g==0 or before['scroll'][1-i]>before['client'][1-i]for i,g in enumerate(gutter)),'measured scrollbar gutter belongs to opposite native scroll axis')
 physical=[v-g for v,g in zip(rect[2:],gutter)]
 need(all(v>0 for v in physical)and [math.floor(v+.5)for v in physical]==before['client'],'exact fractional native scrollport and compatible rounded client dimensions')
 need(row['rowContent']['clientTop']==before['clientInset'][1],'exact row content inset same source owner')
 return [*rect[:2],*physical]

def table_row_port(row):
 x,y,w,h=table_physical_port(row);r=row['actual'];rx,ry,rw,rh=r['rowRect'];c0=row['rowContent'];d=row['dimensions']
 need(set(c0)=={'top','height','clientTop'}and finite_rect(r['rowRect'])and all(type(v)in(int,float)and math.isfinite(v)for v in c0.values()) and c0['height']>0 and c0['top']>=0,'exact current finite source row content bounds')
 target=max(0,min(d['scroll'][1]-d['client'][1],math.floor(c0['top']+c0['height']/2-d['client'][1]/2+.5)))
 need(type(r['top'])is int and r['top']==row['verticalOffset']==target and abs(c0['height']-rh)<=1/64 and abs(ry-(y+c0['clientTop']+c0['top']-r['top']))<=1/32 and y-1/32<=ry and ry+rh<=y+h+1/32,'native row content coordinate and actual fractional owner scrollport no clipping')
 return [x,y,w,h]
def table_verify(root,rows,theme,s):
 need(rows,'native source table tiles present');d=rows[0]['dimensions'];owner=rows[0]['actual']['ownerTable'];need(owner in('evga-cov-summary-table','evga-cov-record-table'),'exact source native table identity')
 summary=owner=='evga-cov-summary-table';data=([['Face','Even marks','Centre marks','Rim marks','Mean 0–1','Min / max','Range','At score ≥8']]+summary_values(s))if summary else([['Locus','Zone','A / 12','B / 12']]+table_values(s))
 N=len(data);C=len(data[0]);maximum=max(0,d['scroll'][0]-d['client'][0]);offsets=sorted(set([*range(0,maximum+1,max(1,d['client'][0]-16)),maximum]));need(d['rows']==N and {(r['row'],r['offset'])for r in rows}=={(i,x)for i in range(N)for x in offsets}and len(rows)==N*len(offsets),'complete native per-row horizontal source tile roster')
 paper,target=paper_ink(theme);seen=set();required=set();contents={}
 for row in rows:
  im=image_bytes(root,row);r=row['actual'];idx=row['row'];clip=row['clip'];c0=row['rowContent'];need(set(c0)=={'top','height','clientTop'}and all(type(v)in(int,float)and math.isfinite(v)for v in c0.values())and c0['height']>0 and c0['clientTop']>=0 and c0['top']>=0,'exact finite row content coordinates')
  targetTop=max(0,min(d['scroll'][1]-d['client'][1],math.floor(c0['top']+c0['height']/2-d['client'][1]/2+.5)))
  need(row['dimensions']==d and r['ownerTable']==owner and r['row']==idx and r['left']==row['offset']and r['top']==row['verticalOffset']==targetTop and r['tag']=='TR'and r['connected']and r['within']and r['ownerConnected']is True and r['documentOwner']is True and r['ownerTag']=='DIV'and 'evga-scroll'in r['ownerClass'].split(),'exact native current source table owner and row vertical/horizontal coordinates')
  need(summary==('evga-loci'not in r['ownerClass'].split()),'exact independent record-scroll versus summary owner')
  x,y,w,h=table_row_port(row);rx,ry,rw,rh=r['rowRect']
  if idx in contents:need(contents[idx]==c0,'same exact source row content over horizontal tiles')
  else:contents[idx]=c0
  need([c['text']for c in r['cells']]==data[idx]and finite_rect(r['rowRect'])and [c['cell']for c in r['cells']]==list(range(C))and all(contains(r['rowRect'],c['rect'],1)for c in r['cells'])and all(x['rect'][0]+x['rect'][2]<=y['rect'][0]+1 for x,y in zip(r['cells'],r['cells'][1:])),'exact native table whole row and ordered cell text')
  need(r['selected']==('true'if not summary and idx>0 and data[idx][0]==s['site']else None),'exact current selected locus row')
  pixelSeen=set()
  for c in r['cells']:
   j=c['cell'];tag='TH'if idx==0 or j==0 else'TD';need(c['tag']==tag and finite_rect(c['rect']),'actual typed source table cell')
   need(c['paired'] is None and c['nearest'] is None,'no foreign pairing or selection style')
   bg=paper;texts=[data[idx][j]];same_text_owner(dict(c,nativeFonts=r['fonts']),data[idx][j],target,cell=True)
   nodes=c['nodes'];need([n['node']for n in nodes]==list(range(len(nodes)))and [n['text']for n in nodes]==texts,'exact native two-source text nodes in score cell')
   want=[(i,k,v)for i,txt in enumerate(texts)for k,v in enumerate(txt)if not v.isspace()];need([(v['node'],v['offset'],v['char'])for v in c['members']]==want,'complete native table per-node character roster')
   prior={}
   for n in nodes:
    need(n['connected']is True and n['within']is True and n['tag']==tag and n['path']==[]and contains(c['rect'],n['rect'],2),'exact native root or small distance text owner')
    mm=[v for v in c['members']if v['node']==n['node']]
    if mm:
     key,size=fontkey(mm[0],r['fonts']);line_anchor(mm,n['lines'],key,size,n['rect'])
   for v in c['members']:
    n=nodes[v['node']];mark=(idx,j,v['node'],v['offset']);required.add(mark);need(v['owner']=={k:n[k]for k in ('path','tag','connected','within','rect')}and finite_rect(v['rect'])and contains(c['rect'],v['rect'],2)and v['opacity']=='1'and v.get('fontStyle','normal')=='normal'and rgb(v['color'])==target,'actual exact native table owned glyph')
    X,Y,W,H=v['rect'];key,size=fontkey(v,r['fonts'])
    if clip[0]<=X and X+W<=clip[2]and clip[1]<=Y and Y+H<=clip[3] and x<=X and X+W<=x+w and y<=Y and Y+H<=y+h:ink_support(im,glyph_order(im,clip,v,key,size,pixelSeen,prior,v['node']),v['char'],key,size,target,bg);seen.add(mark)
 need(all(contents[i]['top']+contents[i]['height']<=contents[i+1]['top']+1/32 and abs(contents[i]['top']+contents[i]['height']-contents[i+1]['top'])<=1/32 for i in range(N-1)),'complete contiguous ordered source table rows')
 need(seen==required,'every source table character visible at least once in genuine native tiles');return len(seen)
CRITICAL_DOM={'evga-doc-viewport':'DIV',DOC:'CANVAS','evga-doc-asset':'P','evga-doc-part-info':'P','evga-doc-part':'SELECT','evga-doc-label-toggle':'INPUT','evga-doc-asset-mode':'SELECT','evga-doc-camera-reset':'BUTTON','evga-doc-lid-preview':'BUTTON','evga-doc-flip-preview':'BUTTON','evga-doc-load-preview':'BUTTON','evga-coverage':'SECTION',DESK:'CANVAS','evga-cov-authority':'STRONG','evga-cov-controls':'FIELDSET','evga-cov-face':'SELECT','evga-cov-profile':'SELECT','evga-cov-site':'SELECT','evga-cov-mark':'BUTTON','evga-cov-reading':'OUTPUT','evga-cov-comparison':'P','evga-cov-selection':'P','evga-cov-chart-note':'P','evga-cov-status':'SPAN','evga-cov-file':'INPUT','evga-cov-record-table':'TBODY','evga-cov-summary-table':'TBODY','evga-cov-save':'BUTTON','evga-cov-report':'BUTTON','evga-cov-reset':'BUTTON','evga-cov-claim':'BUTTON','evga-cov-overview':'BUTTON','evga-cov-cards':'BUTTON','evga-cov-map-A':'svg','evga-cov-map-B':'svg','evga-cov-zone-chart':'svg'}
def layout_checks(rows,case,snap=None):
 width=int(case.split('_')[1])if case.startswith('narrow_')else 1440;need(len(rows)==2 and {r['theme']for r in rows}=={'light','dark'},'exact two native layout census')
 for q in rows:
  need(q['inner']==width and type(q['client'])is int and q['client']<=width and q['rootScroll']<=q['client']and q['bodyScroll']<=q['bodyClient']and q['scrollX']==0,'native root/body exact actual scrollbar/client')
  rr=q['rows'];need([r['i']for r in rr]==list(range(len(rr)))and rr[0]['tag']=='HTML'and rr[0]['parent']is None,'complete typed native DOM ancestry')
  ids={k:[r for r in rr if r['id']==k]for k in CRITICAL_DOM};need(all(len(ids[k])==1 and ids[k][0]['tag']==t for k,t in CRITICAL_DOM.items())and sum(r['tag']=='BODY'for r in rr)==1,'exact typed source DOM')
  ix={k:v[0]for k,v in ids.items()};body=next(r for r in rr if r['tag']=='BODY');need(body['parent']==0,'actual root-owned body')
  articles=[r for r in rr if r['tag']=='ARTICLE'and 'evga0807'in r['cls'].split()];need(len(articles)==1,'exact source article');article=articles[0]
  def ancestors(r):
   out=[]
   while r['parent']is not None:
    need(type(r['parent'])is int and 0<=r['parent']<r['i'],'exact native DOM parent ordinal');r=rr[r['parent']];out.append(r)
   return out
  for k,r in ix.items():
   need(r['connected']is True and r['display']!='none'and r['visibility']=='visible'and r['rect'][2]>0 and r['rect'][3]>0 and article in ancestors(r),'native visible critical source owner '+k)
   if k.startswith('evga-cov-'):need(ix['evga-coverage']in ancestors(r),'exact archive source ancestry')
   if k not in ('evga-cov-record-table','evga-cov-summary-table'):
    need(r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01,'critical source owner entirely inside actual horizontal client '+k)
    for t in ancestors(r):
     if t['overflowX']in('hidden','clip'):need(t['rect'][0]-1<=r['rect'][0]and r['rect'][4]<=t['rect'][4]+1,'critical source owner is not clipped')
  need(ix['evga-doc-viewport']in ancestors(ix[DOC]),'exact documentary canvas viewport')
  f=ix['evga-cov-file'];label=rr[f['parent']];need(f['inputType']=='file'and label['tag']=='LABEL'and q['file']=={'input':f['rect'],'label':label['rect']},'actual source file and immediate label')
  owners=[]
  for name in ('evga-cov-record-table','evga-cov-summary-table'):
   table=ix[name];own=[t for t in ancestors(table)if t['tag']=='DIV'and 'evga-scroll'in t['cls'].split()];need(len(own)==1 and rr[table['parent']]['tag']=='TABLE','exact native source table scroll owner');owners.extend(own)
  need(len({x['i']for x in owners})==2 and 'evga-loci'in owners[0]['cls'].split() and 'evga-loci'not in owners[1]['cls'].split(),'exact separately scoped vertical locus and horizontal summary owners')
  for r in rr:
   need(r['connected']is True and type(r['scroll'])is int and type(r['client'])is int and len(r['rect'])==6 and all(math.isfinite(x)for x in r['rect']),'finite connected native DOM')
   if r['display']=='none' or r['visibility']!='visible'or not r['rect'][2]or not r['rect'][3]:continue
   if r['rect'][0]>=0 and r['rect'][4]<=q['client']+.01:continue
   valid=False
   for t in ancestors(r):
    if t['tag']=='DIV'and (t in owners or 'evga-scroll'in t['cls'].split()and article in ancestors(t)and any(u['parent']==t['i']and u['tag']=='TABLE'for u in rr))and t['overflowX']in('auto','scroll')and t['rect'][0]>=0 and t['rect'][4]<=q['client']+.01 and t['scroll']>t['client']:valid=True;break
   need(valid,'uncontained actual source horizontal overflow '+r['tag']+' '+r['id'])
  a,b=q['file']['input'],q['file']['label'];need(a[0]>=b[0]-.5 and a[4]<=b[4]+.5 and a[1]>=b[1]-.5 and a[5]<=b[5]+.5 and b[4]<=q['client'],'actual current source chooser within owner/client')
  if snap is not None:
   w=snap[q['snapshot']];need(w['page']==q['page']and w['theme']==q['theme']and w['name']==q['name']+':layout','same native exact layout snapshot')
 return len(rows)
def bracket_write(transport,a,z,expected,used):
 p,d,ev=doc(transport,a);need(a['page']==z['page']and a['loader']==z['loader']and a['frame']==z['frame'],'same current source write bracket')
 rows=[q for q in ev['writes']if a['ordinal']<q['ordinal']<z['ordinal']];need(len(rows)==1 and z['writes']==a['writes']+1,'exact one native source write in bracket');q=rows[0]
 need(q['before']==a['raw']and q['after']==z['raw']==canonical(expected)and q['lease']==a['lease']==z['lease'] and a['lease'] is not None and lease_at(ev,q['ordinal'])==a['lease'],'exact canonical source write and same live lease')
 ident=(a['page'],a['loader'],q['ordinal']);need(ident not in used,'no reused native source write bracket');used.add(ident)
def unchanged(a,z,msg):need(a['raw']==z['raw']and a['writes']==z['writes'],msg)
def gl_event_pair(events,id,context,h):
 out=[]
 for typ in ('webglcontextlost','webglcontextrestored'):
  early=[x for x in events if x['id']==id and x['type']==typ and x['stage']=='early'];later=[x for x in events if x['id']==id and x['type']==typ and x['stage']=='post-task']
  need(len(early)==len(later)==1,'exact one genuine native loss/restore event pair');a,b=early[0],later[0]
  need(a['eventToken']==b['eventToken']and a['trusted']is True and b['trusted']is True and a['canvasCurrent']is True and b['canvasCurrent']is True and a['context']==b['context']==context and a['tag']==b['tag']=='CANVAS'and a['currentWindow']is True and not b['currentWindow']and b['currentTargetNull']is True and a['phase']==1 and b['phase']==0 and a['ordinal']<b['ordinal']and a['time']<=b['time'] and a['url']==b['url']and not a['targetWindow']and not a['targetDocument']and not b['targetWindow']and not b['targetDocument'],'actual same event native current canvas/after-dispatch')
  lost=typ=='webglcontextlost';need(a['canvasLost']is lost and b['canvasLost']is lost and (not lost or b['defaultPrevented']is True),'actual early and post-dispatch native context loss/restoration truth');out.append((a,b))
 need(out[0][1]['ordinal']<h<out[1][0]['ordinal'] and out[0][0]['eventToken']!=out[1][0]['eventToken'],'held snapshot strictly between native context loss and restore')
 return out
def stable_camera(a,b):
 need(all(a[x]==b[x]for x in ('kind','scene','camera','context','rendererCanvas','asset','rect','backing','scroll','pixelRatio','lidPreview','flipPreview','loadPreview'))and all(equal_numeric(a[x],b[x])for x in ('matrix','projection','inverse','position','zoom','aspect','fov')),'native ray gesture keeps exact current canvas/scene/context/camera/CSS viewport and pose')
 return True
def native_camera_frame(c,ordinal,ev,raw,writes,lease):
 k=c['kind'];camera_check(c,k);i=c['rendererCanvas'];frames=[f for f in ev['frames']if f['id']==i and f['ordinal']<ordinal]
 need(frames and frames[-1]['kind']=='draw'and type(c['renderOrdinal'])is int and c['renderOrdinal']==frames[-1]['ordinal'],'native current camera references exact latest completed source draw, not stale or future')
 f=frames[-1];b=f['bound'];need(c['context']==f['context']==b['context']and c['scene']==b['scene']and c['camera']==b['camera']and c['backing']==f['actual']and c['pixelRatio']==f['ratio']and all(equal_numeric(c[x],b[x])for x in ('matrix','projection','inverse','position','zoom','aspect','fov'))and current_frame_rect(f,c),'native camera exactly bound to latest source draw identity/current CSS/backing and pose')
 need(f['documentToken']==ev['documentToken']and f['raw']==raw and f['rawUnits']==units(raw)and f['writes']==writes and f['lease']==lease==lease_at(ev,ordinal),'actual latest source draw records exact current raw/writes/lease')
 return f
def camera_snapshot(c,s,ev):
 id=c['rendererCanvas'];g=s['graphics'][id]
 need(s['documentToken']==ev['documentToken']and g['context']==c['context']and g['rect']==c['rect']and g['backing']==c['backing']and g['lost']is False and s['scroll']==c['scroll'],'native camera exactly joins current source snapshot CSS/context/backing')
 return native_camera_frame(c,s['ordinal'],ev,s['raw'],s['writes'],s['lease'])
def isolated_native_ray_capture(ev,down,up):
 # Named actual successful single-pointer ray brackets run on an admitted
 # healthy source canvas, never held/disabled or a synthetic input. Pinned r182
 # OrbitControls sets native capture explicitly on the first tracked pointer.
 need(down['pointerId']==up['pointerId'] and down['id']==up['id'] and down['primary'] is True and up['primary'] is True and down['button']==up['button']==0 and down['buttons']==1 and up['buttons']==0,'exact named healthy primary source native ray bracket')
 a,z=down['ordinal'],up['ordinal'];p=down['pointerId'];t=down['eventToken'];k=down['id']
 others=[r for r in ev['events']if r['stage']=='early'and r['trusted'] is True and r['type']=='pointerdown'and a<=r['ordinal']<=z]
 need(others==[down]and type(down.get('pointerCapture'))is dict and type(up.get('pointerCapture'))is dict,'one actual isolated ray down and complete native capture queries')
 calls=[c for c in ev['captureCalls'] if c['method']=='setPointerCapture'and a<c['ordinal']<z and c['before']['canvas']==k and c['before']['pointerId']==p]
 need(len(calls)==1,'exact one native vendor capture call in the admitted isolated ray down/up')
 c=calls[0];b,e=c['before'],c['after'];d=c['dispatch'];need(d is not None and d['eventToken']==t and d['pointerId']==p and d['current']==k and d['phase']==2 and b['gestureToken']==e['gestureToken']==t and b['downOrdinal']==e['downOrdinal']==a and b['canvasToken']==e['canvasToken']==down['pointerCapture']['canvasToken']==up['pointerCapture']['canvasToken']and b['context']==e['context']==down['context']==up['context'] and c['returned'] is True and c['returnType']=='undefined'and e['captured'] is True,'same actual successful native vendor capture from named ray current owning source generation')
 return True
def native_ray_verify(q,snap,gs,transport,expected,used,hits_used):
 a,z=snap[q['before']],snap[q['after']];cam=q['camera'];g=gs[q['geometry']];k=q['kind'];camera_check(cam,k)
 need(g['kind']==k and g['page']==a['page']and g['frame']==a['frame']and g['loader']==a['loader']and g['scene']==cam['scene']and g['context']==cam['context'],'native same-document actual scene geometry')
 h=(nearest_documentary if k=='documentary'else nearest)(cam,g,*q['point']);need(h and equal_numeric(h,q['hit']),'independent reciprocal actual ray geometry')
 owner=g['meshes'][h['mesh']]['owner'];need(owner==q['action'],'exact nearest original or source owner')
 id=cam['rendererCanvas'];events=between(a,z,transport);dn=ptr(events,q['pointer'],id,*q['point'],'pointerdown');up=ptr(events,q['pointer'],id,*q['point'],'pointerup')
 need(len(dn)==len(up)==1 and dn[0]['pointerId']==up[0]['pointerId']and dn[0]['ordinal']<up[0]['ordinal'],'actual trusted matching complete native pointer gesture')
 p,d,ev=doc(transport,a);camera_snapshot(cam,a,ev);need(g['documentToken']==a['documentToken']and a['ordinal']<g['ordinal']<dn[0]['ordinal']and g['raw']==a['raw']and g['rawUnits']==units(a['raw'])and g['writes']==a['writes']and g['lease']==a['lease'],'native ray exact current geometry receipt after pre snapshot before native down');native=[x for x in ev['nativeHits']if x['eventToken']==up[0]['eventToken']and x['kind']==k]
 need(len(native)==1,'exact native source ray call at actual owning pointer release');n=native[0]
 by={m['uuid']:m for m in g['meshes']}
 if k=='documentary':
  need(n['candidates'] is None and type(n['skipped']) is list,'actual recursive original documentary traversal')
  for x in n['skipped']:
   m=by.get(x['uuid']);need(m is not None and x['visible'] is (m['visible'] and m['ancestorVisible']) and x['glazing'] is m['glazing'] and (not x['visible'] or x['glazing']),'native skip solely exact original source glazing or effectively hidden ancestor')
 else:
  need(n['skipped']==[] and n['candidates']==[m['uuid']for m in g['meshes']if m['visible']],'exact source filtered visible desk ray candidate roster')

 for event in (dn[0],up[0]):
  need(event['documentToken']==a['documentToken']and event['context']==cam['context']and event['raw']==a['raw']and event['rawUnits']==units(a['raw'])and event['writes']==a['writes']and event['lease']==a['lease'],'actual source-owned down/up current raw/writes/lease/context')
  stable_camera(cam,event['camera']);native_camera_frame(event['camera'],event['ordinal'],ev,event['raw'],event['writes'],event['lease'])
 isolated_native_ray_capture(ev,dn[0],up[0]);
 stable_camera(cam,n['camera']);need(n['lease']==a['lease'],'native source ray has current exact snapshot lease');native_camera_frame(n['camera'],n['ordinal'],ev,n['raw'],n['writes'],n['lease'])
 end=z['graphics'][id];need(end['context']==cam['context']and end['rect']==cam['rect']and end['backing']==cam['backing']and end['lost']is False and z['scroll']==cam['scroll'],'actual source ray terminal snapshot same owned native canvas/viewport')
 final=[f for f in ev['frames']if f['id']==id and f['ordinal']<z['ordinal']];need(final and final[-1]['kind']=='draw'and final[-1]['bound']['scene']==cam['scene']and final[-1]['bound']['camera']==cam['camera']and final[-1]['context']==cam['context']and final[-1]['raw']==z['raw']and final[-1]['writes']==z['writes']and final[-1]['lease']==z['lease'] and current_frame_rect(final[-1],cam),'actual terminal ray source latest native draw with current raw/writes/lease and owned scene/context/viewport')
 need(up[0]['ordinal']==n['eventOrdinal']<n['ordinal']<z['ordinal']and n['documentToken']==a['documentToken']and n['context']==cam['context']and n['canvas']==id and n['raw']==a['raw']and n['writes']==a['writes']and n['rawUnits']==units(a['raw'])and equal_numeric(n['camera']['matrix'],cam['matrix'])and equal_numeric(n['camera']['projection'],cam['projection']),'native source ray executes on matching current camera/lease/state')
 origin,direction=independent_ray(cam,*q['point']);need(equal_numeric(n['origin'],origin)and equal_numeric(n['direction'],direction),'actual vendor ray origin/direction independent projection');nh=n['hit'];need(nh and (nh['uuid'],nh['name'],nh['primitive'],nh['owner'])==(h['uuid'],h['name'],h['primitive'],owner)and equal_numeric(nh['distance'],h['distance'])and equal_numeric(nh['world'],h['world']),'actual vendor nearest face/identity matches independent geometry')
 receipts=[x for x in p['nativeHits']if x['loader']==a['loader']and x['binding']==n];need(len(receipts)==1,'actual vendor ray identity captured inside original compiled source call')
 ident=(a['page'],a['loader'],n['ordinal']);need(ident not in hits_used,'no duplicate native source ray consumption');hits_used.add(ident)
 if k=='desk'and owner:
  need(a['ledger']['authority']==z['ledger']['authority']=='Exclusive writer'and n['lease']==a['lease'],'actual native source ray owns exclusive writer')
  bracket_write(transport,a,z,transition(state(a['raw']),owner),used)
 else:
  unchanged(a,z,'passive/original documentary never writes fictional source ledger')
  if k=='documentary':need(drawing_view(z)==(owner if owner is not None else drawing_view(a)),'exact original native part identity without ledger write')
def touch_cancel(events,down,context):
 q=[x for x in events if x['type']=='pointercancel'and x['stage']=='early'and x['trusted']is True and x.get('pointerId')==down['pointerId']]
 need(len(q)==1,'one genuine native early touchcancel');x=q[0]
 need(x['id']==DESK and x['tag']=='CANVAS'and x['canvasCurrent']is True and x['context']==context and x['pointerType']=='touch'and x['primary']is True and x['phase']==1 and x['currentWindow']is True and x['ordinal']>down['ordinal']and x['eventToken']!=down['eventToken']and x['documentToken']==down['documentToken']and not x['targetWindow']and not x['targetDocument'],'actual matched native touchcancel owned canvas after down')
 need(not any(v['type']=='pointerup'and v['stage']=='early'and v['trusted']is True and v.get('pointerId')==down['pointerId'] for v in events if v['ordinal']>down['ordinal']),'canceled native gesture must not release into action')
 return True
def nonaction_verify(q,snap,gs,transport):
 k=q['kind'];a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'native nonaction cannot write')
 cam=q['camera'];g=gs[q['geometry']];camera_check(cam,'desk');need(g['kind']=='desk'and (g['page'],g['frame'],g['loader'])==(a['page'],a['frame'],a['loader'])and g['scene']==cam['scene']and g['context']==cam['context']==a['graphics'][DESK]['context']==z['graphics'][DESK]['context'],'native nonaction current owned scene/context')
 h=(nearest_documentary if k=='documentary'else nearest)(cam,g,*q['point']);need(h and equal_numeric(h,q['hit']),'exact nonaction independent source ray')
 need(g['documentToken']==a['documentToken']and g['ordinal']<a['ordinal']and g['raw']==a['raw']and g['rawUnits']==units(a['raw'])and g['writes']==a['writes']and g['lease']==a['lease'],'actual nonaction source geometry pre-bracket custody');e=between(a,z,transport);t=q.get('pointer','touch'if k=='touchCancel'else'mouse');dn=ptr(e,t,DESK,*q['point'],'pointerdown');need(len(dn)==1,'actual nonaction native down');d=dn[0]
 if k=='drag':
  mv=[x for x in e if x['stage']=='early'and x['type']=='pointermove'and x['trusted']and x.get('pointerId')==d['pointerId']and x.get('buttons')==1];X,Y=q['point'];up=ptr(e,t,DESK,X+45,Y+20,'pointerup')
  need(len(mv)==5 and len(up)==1 and up[0]['pointerId']==d['pointerId']and d['ordinal']<mv[0]['ordinal']<mv[-1]['ordinal']<up[0]['ordinal'],'actual matching native held drag and final release')
  for i,m in enumerate(mv,1):
   need(m['id']==DESK and m['canvasCurrent']is True and m['pointOwnsCanvas']is True and m['primary']is True and m['pointerType']==t and abs(m['x']-(X+9*i))<=1 and abs(m['y']-(Y+4*i))<=1 and m['camera']['scene']==cam['scene']and m['camera']['context']==cam['context'],'exact ordered planned native drag motion/owner')
  c=q['afterCamera'];camera_check(c,'desk');need(c['scene']==cam['scene']and c['context']==cam['context']and c['matrix']!=cam['matrix'],'actual same source camera moved')
 elif k=='touchCancel':touch_cancel(e,d,cam['context'])
 elif k=='unheld':
  moves=[x for x in e if x['type']=='pointermove'and x['stage']=='early'and x['trusted']and x.get('pointerId')==d['pointerId']and x.get('buttons')==0];need(len(moves)==1 and moves[0]['id']==DESK and moves[0]['canvasCurrent']and moves[0]['ordinal']>d['ordinal']and q['afterCamera']['matrix']==cam['matrix'] and q['afterCamera']['projection']==cam['projection'],'actual genuine unheld native source camera motion refused')
 else:
  up=ptr(e,t,DESK,*q['point'],'pointerup');need(len(up)==1 and up[0]['pointerId']==d['pointerId'],'actual postdeparture matching native release')
  depart=[x for x in e if d['ordinal']<x['ordinal']<up[0]['ordinal'] and x['trusted']and ((x['type']=='blur'and x['targetWindow']and not x['targetDocument'])or(x['type']=='visibilitychange'and x['targetDocument']and not x['targetWindow']and x['hidden']))]
  need(depart and q['afterCamera']['matrix']==cam['matrix']and q['afterCamera']['projection']==cam['projection']and snap[q['departed']]['ordinal']>depart[0]['ordinal'],'genuine isolated native focus/visibility departure')
  pre=[x for x in e if d['ordinal']<x['ordinal']<depart[0]['ordinal'] and x['trusted']and x.get('pointerId')==d['pointerId']]
  need(not any(x['type']in('pointercancel','pointerleave','lostpointercapture')or x['type']=='pointermove'and(x['id']!=DESK or math.hypot(x['x']-d['x'],x['y']-d['y'])>5 or t!='touch'and x.get('buttons')!=1)for x in pre),'no alternative earlier native cancellation')
def part_event_key(a,e):return (a['page'],a['loader'],e['ordinal'])
def source_part_events(events):
 return [e for e in events if e.get('id')=='evga-doc-part' and e.get('type')in('input','change')]
def expected_part_path(asset,old,target):
 options=list(parts(asset));need(old in options and target in options and old!=target,'exact distinct expected source part path endpoints')
 i,j=options.index(old),options.index(target);direction=1 if i<j else -1
 direct=[['ArrowDown'if direction>0 else'ArrowUp',options[k]]for k in range(i+direction,j+direction,direction)]
 via_home=([['Home',options[0]]]if i!=0 else[])+[['ArrowDown',options[k]]for k in range(1,j+1)]
 via_end=([['End',options[-1]]]if i!=len(options)-1 else[])+[['ArrowUp',options[k]]for k in range(len(options)-2,j-1,-1)]
 return min((direct,via_home,via_end),key=len)
def native_part_events(a,z,part,events,ev,used,path=None):
 # Every real keyboard SELECT change yields one trusted native input and
 # one trusted change, each with the exact current ordered source options.
 # A single named path may include several deliberate intermediate choices.
 asset=a['documentary']['assetMode'];old=a['documentary']['part'];roster=parts(asset)
 need(asset==z['documentary']['assetMode']and old in roster and part in roster and old!=part and z['documentary']['part']==part and z['documentary']['partInfo'].startswith(roster[part][0]+' · ')and z['documentary']['labelText']==roster[part][0],'actual distinct original documentary part/source label')
 need((a['page'],a['loader'],a['frame'],a['documentToken'],a['url'],a['timeOrigin'])==(z['page'],z['loader'],z['frame'],z['documentToken'],z['url'],z['timeOrigin'])and ev['documentToken']==a['documentToken'] and a['ordinal']<z['ordinal']and a['time']<=z['time'] and a['raw']==z['raw']and a['rawUnits']==z['rawUnits']==units(a['raw'])and a['writes']==z['writes']and a['lease']==z['lease']==lease_at(ev,a['ordinal'])==lease_at(ev,z['ordinal']),'exact own named source part selection custody/document/time bracket')
 values=[part]
 if path is not None:need(path==expected_part_path(asset,old,part),'exact independently derived finite keyboard path');values=[v for _,v in path]
 rows=source_part_events(events);need(len(rows)==2*len(values),'exact complete native input/change pair roster for source part selection')
 claimed=[];prevOrd=a['ordinal'];prevTime=a['time'];tokens=set()
 for i,value in enumerate(values):
  opts=[dict(value=k,disabled=False,selected=k==value)for k in roster]
  for typ,e in zip(('input','change'),rows[i*2:i*2+2]):
   need(e['type']==typ and e['stage']=='early'and e['tag']=='SELECT'and e['trusted']is True and e['currentWindow']is True and e['targetWindow']is False and e['targetDocument']is False and e['currentTargetNull']is False and type(e['phase'])is int and e['phase']==1 and e['selectCurrent']is True and e['selectValue']==value,'exact native trusted current source SELECT input/change identity/value')
   got=e['selectOptions'];need(type(got)is list and len(got)==len(opts)and all(type(r)is dict and set(r)=={'value','disabled','selected'}and type(r['value'])is str and type(r['disabled'])is bool and type(r['selected'])is bool for r in got)and got==opts,'exact ordered enabled native source part option roster, only actual target selected')
   need(type(e['ordinal'])is int and prevOrd<e['ordinal']<z['ordinal'] and type(e['time'])in(int,float)and math.isfinite(e['time'])and prevTime<=e['time']<=z['time'] and type(e['eventToken'])is int and e['eventToken']>0 and e['eventToken']not in tokens and sum(x.get('eventToken')==e['eventToken']for x in ev['events'])==1,'exact unique chronological own native part input/change event')
   need(e['documentToken']==a['documentToken']and e['timeOrigin']==a['timeOrigin']and e['url']==a['url']and e['raw']==a['raw']and e['rawUnits']==units(a['raw'])and e['writes']==a['writes']and e['lease']==a['lease']==lease_at(ev,e['ordinal']),'exact current raw/lease/document source select event')
   k=part_event_key(a,e);need(k not in used and k not in claimed,'native part SELECT event consumed exactly once in named bracket');claimed.append(k);tokens.add(e['eventToken']);prevOrd=e['ordinal'];prevTime=e['time']
 used.update(claimed);return True
def native_part_change(a,z,part,events,ev,used):
 return native_part_events(a,z,part,events,ev,used)
ASSET_STATUS={'direct':'3D asset loaded · Original metric GLB loaded. Original nominal direct model; only the legacy visual poses can be previewed.','history':'Installed Palace geometry loaded in its original metric coordinates. Part selection only.'}
ASSET_LOADING='Loading selected source asset; previous documentary view remains until validated.'
def source_asset_events(events):
 return [e for e in events if e.get('id')=='evga-doc-asset-mode'and e.get('type')in('input','change')]
def native_asset_events(a,z,asset,key,events,ev,used):
 old=a['documentary']['assetMode'];first=next(iter(parts(asset)))
 need(old in ASSET_STATUS and asset in ASSET_STATUS and old!=asset and key==('Home'if asset=='direct'else'End'),'exact distinct native source endpoint key')
 A,Z=a['documentary'],z['documentary'];need(A['asset']==ASSET_STATUS[old] and Z['asset']==ASSET_STATUS[asset] and A['ready']==Z['ready']=='true'and A['assetDisabled']is False and Z['assetDisabled']is False and Z['assetMode']==asset and Z['part']==first and Z['partInfo'].startswith(parts(asset)[first][0]+' · ') and Z['labelText']==parts(asset)[first][0] and (Z['lidPreview'],Z['flipPreview'],Z['loadPreview'])==('false','false','true'),'actual committed validated source and exact initial part, reset source inert preview')
 need((a['page'],a['loader'],a['frame'],a['documentToken'],a['url'],a['timeOrigin'],a['executionContext'])==(z['page'],z['loader'],z['frame'],z['documentToken'],z['url'],z['timeOrigin'],z['executionContext']) and ev['documentToken']==a['documentToken'] and a['ordinal']<z['ordinal'] and a['time']<=z['time'] and a['raw']==z['raw'] and a['rawUnits']==z['rawUnits']==units(a['raw']) and a['writes']==z['writes'] and a['lease']==z['lease']==lease_at(ev,a['ordinal'])==lease_at(ev,z['ordinal']),'exact source asset unchanged current document, raw, authority and time')
 rows=source_asset_events(events);need(len(rows)==3,'exact complete native asset input, change and same-event bubble roster')
 inp,change,bubble=rows;need([r['type']for r in rows]==['input','change','change']and [r['stage']for r in rows]==['early','early','asset-bubble']and [r['phase']for r in rows]==[1,1,3],'exact actual source asset native early pair and original change event after source target dispatch')
 need(type(inp['eventToken'])is int and type(change['eventToken'])is int and 0<inp['eventToken']<change['eventToken']==bubble['eventToken'] and sum(x.get('eventToken')==inp['eventToken']for x in ev['events'])==1 and sum(x.get('eventToken')==change['eventToken']for x in ev['events'])==2,'exact unique native input and same change object after target handler')
 prev=a;claimed=[]
 for e in rows:
  need(e['tag']=='SELECT'and e['trusted']is True and e['currentWindow']is True and e['targetWindow']is False and e['targetDocument']is False and e['currentTargetNull']is False and e['selectCurrent']is True and type(e['ordinal'])is int and prev['ordinal']<e['ordinal']<z['ordinal'] and type(e['time'])in(int,float)and math.isfinite(e['time']) and prev['time']<=e['time']<=z['time'],'exact actual source trusted current SELECT event ordering')
  need(e['documentToken']==a['documentToken'] and e['timeOrigin']==a['timeOrigin'] and e['url']==a['url'] and e['raw']==a['raw'] and e['rawUnits']==units(a['raw']) and e['writes']==a['writes'] and e['lease']==a['lease']==lease_at(ev,e['ordinal']),'exact actual native source asset event current document and unchanged custody')
  opts=[dict(value=k,disabled=False,selected=k==e['selectValue'])for k in ('direct','history')];need(e['selectOptions']==opts and all(type(v['disabled'])is bool and type(v['selected'])is bool for v in e['selectOptions']),'exact current source two-option asset SELECT roster')
  k=part_event_key(a,e);need(k not in used and k not in claimed,'native asset select event consumed exactly once');claimed.append(k);prev=e
 for e in (inp,change):need(e['selectValue']==asset and e['selectDisabled']is False and e['assetStatus']==ASSET_STATUS[old] and e['assetPart']==A['part'],'actual new native option before original target handler')
 pending=bubble['selectValue']==old and bubble['selectDisabled']is True and bubble['assetStatus']==ASSET_LOADING and bubble['assetPart']==A['part']
 committed=bubble['selectValue']==asset and bubble['selectDisabled']is False and bubble['assetStatus']==ASSET_STATUS[asset] and bubble['assetPart']==first
 need((asset=='history' and pending)or committed,'actual source async old value disabled loading or already committed source after same trusted change; never immediate-value waiver')
 need(not any(a['ordinal']<w['ordinal']<z['ordinal']for w in ev['writes']),'no fictional write during asset source selection')
 used.update(claimed);return True

def verify_part_event_ledger(transport,used):
 actual=[(p['id'],d['frame']['loaderId'],e['ordinal'])for p in transport for d in p['documents']for e in source_part_events(d['evidence']['events'])+source_asset_events(d['evidence']['events'])]
 need(len(actual)==len(set(actual))and set(actual)==used,'complete exact per-document native part and asset SELECT event roster, no unbracketed or duplicated event')
 return True
CAPTURE_EVENT_TYPES=('pointerdown','pointerup','pointermove','pointercancel','pointerleave','gotpointercapture','lostpointercapture')
def capture_event_parents(ev):
 # The runtime adds this nested query only to trusted current pointer
 # lifecycle events. Ordinary click remains an ordinary native event, even
 # if Chromium implements it as PointerEvent; no detached query is legal.
 events=ev['events'];interventions=ev['interventions'];downs={};intervals=[];pending=None
 for v in interventions:
  if v['kind']=='coverPhysical':pending=v
  elif v['kind']=='uncoverPhysical'and pending is not None:intervals.append((pending,v));pending=None
 for v in events:
  if v.get('stage')=='early'and v.get('trusted')is True and v['type']=='pointerdown'and type(v.get('pointerId'))is int:downs[v['pointerId']]=v
  pid=v.get('pointerId');token=v.get('eventToken');d=downs.get(pid)if type(pid)is int else None
  if 'pointerCapture'not in v:
   # Initial observation is independently required from native physical source ownership.
   if v['stage']=='early' and v['trusted'] is True and v['type']=='pointerdown' and v.get('id')in(DOC,DESK) and v.get('tag')=='CANVAS' and v.get('canvasCurrent') is True and v.get('pointOwnsCanvas') is True:
    ctx=v.get('context');kind='documentary'if v['id']==DOC else'desk'
    bound=[b for b in ev.get('bindEvents',[]) if b['ordinal']<v['ordinal'] and b['kind']==kind]
    registered=bool(bound and bound[-1]['canvas']==v['id']and bound[-1]['context']==ctx and bound[-1]['documentToken']==v['documentToken']and bound[-1]['currentCanvas'] is True)
    camera=v.get('camera');observed=type(camera)is dict and camera.get('rendererCanvas')==v['id']and camera.get('context')==ctx
    need(not(registered or observed),'mandatory first trusted physically owned bound source down capture query')
   need(not(v['stage']=='early'and v['trusted']is True and v['type']in CAPTURE_EVENT_TYPES and d is not None and d['id']in(DOC,DESK)and isinstance(d.get('pointerCapture'),dict)and ((v['id']==d['id']and v['canvasCurrent']is True)or any(c['ordinal']<v['ordinal']<z['captureBefore']['ordinal']and c['captureBefore']['gestureToken']==d['eventToken']for c,z in intervals))),'mandatory current native source capture query for each owned or physically covered lifecycle event')
   continue
  s=v['pointerCapture']
  need(not(v['type']=='pointerdown'and v.get('pointOwnsCanvas')is True)or v.get('pointOwner')==v['id'],'native physically owned initial capture query matches actual point owner')
  need(type(s)is dict and v['type']in CAPTURE_EVENT_TYPES and v['stage']=='early'and v['trusted']is True and v.get('currentWindow')is True and type(pid)is int and pid>=0 and type(token)is int and token>0 and v['pointerType']in('mouse','pen','touch') and v['documentToken']==ev['documentToken'],'nested native capture query must have a trusted current pointer lifecycle parent, never generic click or another event')
  need(d is not None and d['type']=='pointerdown'and d['id']in(DOC,DESK) and d['tag']=='CANVAS'and d['canvasCurrent']is True and d['pointOwnsCanvas']is True and d['documentToken']==v['documentToken']and d['pointerId']==pid and d['pointerType']==v['pointerType']and type(d['eventToken'])is int and d['eventToken']>0 and type(d['ordinal'])is int and d['ordinal']<=v['ordinal'] and type(d.get('pointerCapture'))is dict,'nested native capture query belongs to exact latest trusted same-pointer native source down')
  ds=d['pointerCapture'];need(s['documentToken']==v['documentToken'] and s['canvas']==d['id'] and s['currentCanvas']is True and s['sameGesture']is True and type(s['canvasToken'])is int and s['canvasToken']>0 and s['canvasToken']==ds['canvasToken'] and type(s['context'])is int and s['context']==d['context']==ds['context'] and type(s['pointerId'])is int and s['pointerId']==pid and s['pointerType']==v['pointerType'] and type(s['gestureToken'])is int and s['gestureToken']==d['eventToken'] and type(s['downOrdinal'])is int and s['downOrdinal']==d['ordinal'],'nested event query exact current source canvas/context/gesture generation')
  need(type(s['ordinal'])is int and s['ordinal']>v['ordinal'] and type(s['time'])in(int,float)and math.isfinite(s['time'])and s['time']>=v['time'] and type(s['captured'])is bool and s['captureError']is None and s['raw']==v['raw'] and s['rawUnits']==v['rawUnits']==units(v['raw']) and type(s['writes'])is int and s['writes']==v['writes'] and s['lease']==v['lease'],'nested native query synchronously matches same event observed state')
  if v['id']==d['id']:need(v['tag']=='CANVAS'and v['canvasCurrent']is True and v['context']==s['context'],'nested current source event exact native canvas identity')
  else:
   matches=[(c,u)for c,u in intervals if c['ordinal']<v['ordinal']<s['ordinal']<u['captureBefore']['ordinal']]
   need(len(matches)==1 and all(matches[0][0]['captureBefore'][k]==s[k]for k in ('documentToken','canvas','canvasToken','context','pointerId','pointerType','gestureToken','downOrdinal')),'foreign parent native capture query belongs to exactly one same-gesture physical overlay interval')
 return True
def capture_observation_owners(ev):
 # A capture observation cannot hide outside a known event-token filter.
 # Every producer observation belongs to one exact physical overlay interval.
 intervals=[];pending=None
 for v in ev['interventions']:
  if v['kind']=='coverPhysical':
   need(pending is None,'no overlapping current native capture observation owner intervals');pending=v
  if v['kind']=='uncoverPhysical':
   need(pending is not None and pending['ordinal']<v['captureBefore']['ordinal']<v['ordinal'],'exact complete native overlay capture observation owner interval')
   intervals.append((pending,v));pending=None
 need(pending is None,'no unclosed native capture observation owner interval')
 capture_event_parents(ev)
 eventRows=[v for v in ev['events'] if v['stage']=='early'];eventMap={v['eventToken']:v for v in eventRows}
 need(len(eventRows)==len(eventMap),'unique exact native early event token roster for capture observations')
 orders=[]
 for v in ev['captureObservations']:
  state=v['state'];ordinal=state['ordinal'];time=state['time'];need(type(ordinal)is int and ordinal>0 and type(time)in(int,float)and math.isfinite(time)and time>=0 and type(v['eventToken'])is int and v['eventToken']>0 and v['kind']in('post-task','driver-checkpoint'),'typed actual native capture observation identity and chronological clock')
  matches=[(c,u)for c,u in intervals if c['ordinal']<ordinal<u['captureBefore']['ordinal']]
  need(len(matches)==1,'every native capture observation belongs to one actual physical overlay interval, no orphan or straddling receipt')
  c,u=matches[0];early=eventMap.get(v['eventToken']);origin=c['captureBefore']
  need(early is not None and early['ordinal']==v['eventOrdinal'] and early['type']==v['eventType'] and early['type']in('pointerdown','pointerup','pointermove','pointercancel','pointerleave','gotpointercapture','lostpointercapture') and c['ordinal']<early['ordinal']<ordinal<u['captureBefore']['ordinal'] and early['trusted']is True and early.get('pointerCapture')is not None,'every current native capture observation binds a real covered early event, not an invented token')
  for field in ('documentToken','canvas','canvasToken','context','pointerId','pointerType','gestureToken','downOrdinal'):
   need(state[field]==origin[field]==early['pointerCapture'][field],'exact global overlay observation owner '+field)
  orders.append((ordinal,time))
 need(all(a[0]<b[0]and a[1]<=b[1]for a,b in zip(orders,orders[1:])),'globally unique chronological native capture observations, including other gestures')
 # All native capture API invocation and nested observation ordinals are
 # globally unique, also across unrelated gestures and ordinary source events.
 ordinary=[x['ordinal']for k in ('events','frames','writes','interventions','nativeHits','leaseEvents','blobs','fileReads','modals','bindEvents') for x in ev.get(k,[]) if type(x.get('ordinal'))is int]
 nested=[v['pointerCapture']for v in eventRows if v.get('pointerCapture')is not None]
 for c,u in intervals:nested.extend((c['captureBefore'],c['captureAfter'],u['captureBefore'],u['captureAfter']))
 calls=ev['captureCalls']
 need(all(type(v['ordinal'])is int and type(v['time'])in(int,float)and math.isfinite(v['time'])and v['time']>=0 and v['method']in('setPointerCapture','releasePointerCapture') and v['ordinal']<v['before']['ordinal']<v['after']['ordinal'] and v['time']<=v['before']['time']<=v['after']['time'] for v in calls),'exact native capture call global chronology and typed nested before/after')
 need(all(a['after']['ordinal']<b['ordinal'] and a['after']['time']<=b['time'] for a,b in zip(calls,calls[1:])),'globally ordered complete native capture API invocation roster')
 for v in calls:nested.extend((v,v['before'],v['after']))
 nested.extend(v['state']for v in ev['captureObservations'])
 proofOrd=[v['ordinal']for v in nested]
 need(all(type(x)is int and x>0 for x in proofOrd) and len(proofOrd)==len(set(proofOrd)) and not set(proofOrd).intersection(ordinary),'globally unique native capture invocation and nested query ordinals, no ordinary-receipt alias')
 return True
def capture_external_ordinals(transport,snapshots,geometry):
 # Native source query ordinals are global within the actual document, not
 # only inside an overlay action. External snapshot/geometry receipts
 # cannot reuse a capture API or nested query ordinal.
 for p in transport:
  for d in p['documents']:
   ev=d['evidence'];t=ev['documentToken'];rows=[q for q in snapshots+geometry if q['documentToken']==t];ordinals=[q['ordinal']for q in rows]
   need(all(type(x)is int and x>0 for x in ordinals)and len(ordinals)==len(set(ordinals)),'unique same-document external source snapshot/geometry observation ordinal')
   nested=[q['pointerCapture']for q in ev['events']if q.get('pointerCapture')is not None]
   for q in ev['interventions']:
    for k in ('captureBefore','captureAfter'):
     if k in q:nested.append(q[k])
   for c in ev['captureCalls']:nested.extend((c,c['before'],c['after']))
   nested.extend(q['state']for q in ev['captureObservations'])
   need(not set(ordinals).intersection(q['ordinal']for q in nested),'external source snapshot/geometry cannot alias native capture API or observation ordinal')
 return True
def overlay_capture_proof(q,a,z,ev,events,down,cam,source_urls):
 # Observe the saved native hasPointerCapture API, not a reconstructed
 # capture lifecycle. The query describes native pending capture only.
 canvas=cam['rendererCanvas'];need(canvas in(DOC,DESK),'exact one native source model canvas');name='evga-qa-physical-overlay';cover=q['cover'];uncover=q['uncover'];pt=q['pointer'];pid=down['pointerId'];token=down['eventToken'];dord=down['ordinal']
 need(type(pid)is int and pid>=0 and type(token)is int and token>0 and a['ordinal']<dord<cover['ordinal']<uncover['ordinal']<z['ordinal'] and down['documentToken']==a['documentToken']==z['documentToken']==ev['documentToken'] and down['context']==cam['context'] and down['id']==canvas and down['tag']=='CANVAS' and down['stage']=='early' and down['trusted']is True and down['primary']is True and down['pointerType']==pt and down['pointOwnsCanvas']is True and down['canvasCurrent']is True and down['button']==0 and down['buttons']==1 and down['phase']==1 and down['currentWindow']is True and down['targetWindow']is False and down['targetDocument']is False,'exact actual current overlay down identity and native routing')
 need(a['raw']==z['raw']==down['raw'] and down['rawUnits']==units(a['raw']) and a['writes']==z['writes']==down['writes'] and type(a['lease'])is int and a['lease']>0 and a['lease']==z['lease']==down['lease']==lease_at(ev,dord) and a['ledger']['authority']==z['ledger']['authority']=='Exclusive writer','current overlay down and terminal raw/write/exclusive lease')
 capture_observation_owners(ev)
 original=down['pointerCapture'];generation=original['canvasToken'];need(type(generation)is int and generation>0,'strict positive current canvas generation')
 # All native nested observation ordinals must be distinct from source events
 # and from each other. The action copy is joined by exact value, not counted
 # as an additional observation.
 orderedTop=[x['ordinal']for k in ('events','frames','writes','interventions','nativeHits','leaseEvents','blobs','fileReads','modals','bindEvents') for x in ev.get(k,[]) if type(x.get('ordinal'))is int and a['ordinal']<x['ordinal']<z['ordinal']]
 need(len(orderedTop)==len(set(orderedTop)) and all(v['ordinal']<w['ordinal'] and v['time']<=w['time'] for v,w in zip(events,events[1:])),'exact unique current source event and receipt ordinals')
 seen=set(orderedTop)
 states=[]
 def receipt(s,lo,hi):
  need(type(s)is dict and type(s['ordinal'])is int and lo<s['ordinal']<hi and s['ordinal']not in seen and type(s['time'])in(int,float)and math.isfinite(s['time']) and a['time']<=s['time']<=z['time'],'exact unique bounded native capture observation ordinal/time')
  seen.add(s['ordinal']);states.append(s)
  need(s['documentToken']==a['documentToken'] and s['canvas']==canvas and type(s['canvasToken'])is int and s['canvasToken']==generation and s['currentCanvas']is True and type(s['context'])is int and s['context']==cam['context'] and type(s['pointerId'])is int and s['pointerId']==pid and s['pointerType']==pt and type(s['gestureToken'])is int and s['gestureToken']==token and type(s['downOrdinal'])is int and s['downOrdinal']==dord and s['sameGesture']is True,'exact native current source canvas/document/context/gesture generation')
  need(type(s['captured'])is bool and s['captureError']is None and s['raw']==a['raw'] and s['rawUnits']==units(a['raw']) and type(s['writes'])is int and s['writes']==a['writes'] and type(s['lease'])is int and s['lease']==a['lease']==lease_at(ev,s['ordinal']),'truthful native capture query plus exact current raw/write/lease')
  return s['captured']
 eventset=[v for v in events if dord<=v['ordinal']<uncover['ordinal'] and v['stage']=='early' and v['type'] in ('pointerdown','pointerup','pointermove','pointercancel','pointerleave','gotpointercapture','lostpointercapture') and v.get('pointerId')==pid]
 need(eventset and eventset[0]==down and len({v['eventToken']for v in eventset})==len(eventset) and all(v['trusted']is True and v['documentToken']==a['documentToken'] and type(v['pointerId'])is int and v['pointerType']==pt and v['primary']is True and v['currentWindow']is True and v['phase']==1 and v['targetWindow']is False and (v['targetDocument']is False or pt=='touch' and v['type']=='pointerleave' and v['id']=='document' and v['tag']is None and v['targetDocument']is True) and type(v['eventToken'])is int and v['eventToken']>0 and v['raw']==a['raw'] and v['rawUnits']==units(a['raw']) and v['writes']==a['writes'] and v['lease']==a['lease']==lease_at(ev,v['ordinal'])for v in eventset),'exact trusted matched native pointer event roster and source state')
 need(all(x['ordinal']<y['ordinal'] and x['time']<=y['time']for x,y in zip(eventset,eventset[1:])),'exact chronological native capture event roster')
 # Every nested query in the current gesture bracket is accounted for, not
 # merely those found by the supported event-token filter. A prior unheld
 # source hover or a same-gesture hover after uncover is allowed only as
 # explicit retired pending-capture evidence, never a new active gesture.
 for v in ev['events']:
  if 'pointerCapture'not in v:continue
  s=v['pointerCapture'];same=s['gestureToken']==token or s['downOrdinal']==dord;inBracket=a['ordinal']<v['ordinal']<z['ordinal']
  if not same and not inBracket:continue
  if dord<=v['ordinal']<uncover['ordinal']:
   need(same and v in eventset and s['gestureToken']==token and s['downOrdinal']==dord,'all nested in current covered bracket belong to exact same native lifecycle/gesture, no unowned capture query')
   continue
  need(v['id']==canvas and v['type']in('pointermove','pointerleave','lostpointercapture') and v['buttons']==0 and v['pointerId']==pid and v['pointerType']==pt and s['captured']is False,'only actual unheld retired same-pointer source hover or loss outside covered gesture, no active capture rearm')
  if v['ordinal']<dord:need(not same and inBracket,'prior source hover cannot claim future current gesture identity')
  else:need(same and s['gestureToken']==token and s['downOrdinal']==dord,'post-uncover source hover remains exact retired current gesture, not competing native pointer')
  if inBracket:
   need(v['raw']==a['raw'] and v['rawUnits']==units(a['raw']) and v['writes']==a['writes'] and v['lease']==a['lease']==lease_at(ev,v['ordinal'])==lease_at(ev,s['ordinal']) and v['camera']['matrix']==cam['matrix'],'retired pre/post-overlay source observation retains exact current raw/write/lease/camera')
   if same:receipt(s,v['ordinal'],z['ordinal'])
 for v in eventset:
  # Before the overlay, only actual current source canvas events carry this
  # native query; once covered, every matched pointer event must carry it.
  if v['id']==canvas or cover['ordinal']<v['ordinal']:
   s=v['pointerCapture'];receipt(s,v['ordinal'],uncover['ordinal']);need(s['time']>=v['time'],'capture query after exact early native event')
   # A nested event observation is sampled synchronously before another
   # independent event, intervention or source method can be logged.
   nexts=[x for x in seen if x>v['ordinal'] and x!=s['ordinal']]
   need(not nexts or s['ordinal']<min(nexts),'same event synchronous capture-state ordinal')
  elif v.get('pointerCapture')is not None:need(False,'foreign pre-cover pointer cannot claim source canvas capture witness')
 for v in (cover,uncover):
  lo=dord if v is cover else cover['ordinal'];c1=v['captureBefore'];c2=v['captureAfter']
  receipt(c1,lo,v['ordinal']);receipt(c2,c1['ordinal'],v['ordinal'])
  need(c1['time']<=c2['time']<=v['time'],'exact current capture before/after physical DOM intervention clock')
  mid=[o for o in seen if c1['ordinal']<o<v['ordinal'] and o!=c2['ordinal']];need(not mid,'no other receipt or source action interleaved in synchronous physical intervention')
 # Audit the complete native current canvas API call roster inside this
 # gesture interval. Only original pinned vendor set and source retirement
 # release may participate, and every call is tied to its trusted dispatch.
 eventTokens={v['eventToken']for v in eventset}
 calls=[v for v in ev['captureCalls'] if v['ordinal']<z['ordinal'] and v['after']['ordinal']>a['ordinal'] or any(x['gestureToken']==token or x['downOrdinal']==dord for x in (v['before'],v['after'])) or v.get('dispatch')is not None and v['dispatch'].get('eventToken')in eventTokens]
 need(all(dord<v['ordinal']<uncover['ordinal'] and v['after']['ordinal']<uncover['captureBefore']['ordinal'] and all(x['gestureToken']==token and x['downOrdinal']==dord for x in (v['before'],v['after'])) for v in calls),'complete current native capture call interval and exact gesture/dispatch union; no late rearm, straddling or foreign invocation')
 roster={v['eventToken']:v for v in eventset};need(len(calls)>=1 and len(calls)<=2 and [v['method'] for v in calls].count('setPointerCapture')==1 and calls[0]['method']=='setPointerCapture','exact original native current canvas capture request roster')
 need(all(v['ordinal']<w['ordinal'] and v['time']<=w['time']for v,w in zip(calls,calls[1:])),'actual chronological native capture call list')
 for c in calls:
  need(c['method']in('setPointerCapture','releasePointerCapture') and type(c['ordinal'])is int and c['ordinal']not in seen and type(c['time'])in(int,float) and math.isfinite(c['time']) and c['documentToken']==a['documentToken'] and type(c['argCount'])is int and c['argCount']==1,'exact native capture API invocation identity')
  seen.add(c['ordinal']);dispatch=c['dispatch'];need(type(dispatch)is dict and dispatch['trusted']is True and type(dispatch['pointerId'])is int and dispatch['pointerId']==pid and type(dispatch['eventToken'])is int and dispatch['eventToken']in roster,'native capture call exact genuinely dispatched pointer identity')
  event=roster[dispatch['eventToken']]
  need(dispatch['eventType']==event['type'] and dispatch['target']==event['id'] and dispatch['current']in(canvas,'document') and dispatch['phase']in(1,2,3) and event['ordinal']<c['ordinal'] and event['time']<=c['time'],'native call actual source/foreign current dispatch and chronology')
  nextEvent=min([v['ordinal']for v in eventset if v['ordinal']>event['ordinal']]+[uncover['ordinal']]);need(c['ordinal']<nextEvent,'native capture call may not be inserted after its source event')
  if c['method']=='setPointerCapture':
   need(event==down and c['ordinal']<cover['ordinal'] and dispatch['current']==canvas and dispatch['target']==canvas and dispatch['phase']==2,'pinned native OrbitControls down requests actual capture on current canvas')
  else:
   need((event['type']in('lostpointercapture','pointerleave','pointercancel') and event['id']==canvas and dispatch['current']==canvas and dispatch['phase']==2) or (event['type']in('pointermove','pointerup') and dispatch['current']=='document'and dispatch['phase']==3),'current source retirement only releases capture from actual owned canvas or document dispatch')
  capture_stack_match(c,source_urls,overlay=True)
  b=c['before'];after=c['after'];receipt(b,c['ordinal'],nextEvent);receipt(after,b['ordinal'],nextEvent)
  need(c['time']<=b['time']<=after['time'] and (c['returned']is True and c['returnType']=='undefined' and 'errorName'not in c or c['returned']is False and c['errorName']=='NotFoundError' and 'returnType'not in c),'exact unmodified native capture method result or genuine tolerated NotFoundError')
  if c['method']=='setPointerCapture':need((b['captured'] is False or pt=='touch' and b['captured'] is True) and after['captured'] is True,'actual native set establishes current pending capture')
  if c['method']=='releasePointerCapture':
   need(b['captured']is True and after['captured']is False,'actual source guarded release has capture before and no pending capture afterward')
  need(not any(c['ordinal']<o<after['ordinal'] and o!=b['ordinal']for o in seen),'native set/release before/after synchronous capture API chronology')
 # Every actual matched early blocked move/up must be sampled by the driver
 # after its native CDP dispatch. Every overlay event must also have its
 # actual queued post-task observation, with no forged event substitution.
 covered=[v for v in eventset if cover['ordinal']<v['ordinal']<uncover['ordinal']]
 want=[v for v in covered if v['type']in('pointermove','pointerup')]
 need([v['type']for v in want]==(['pointermove','pointerup']if q['kind']=='overlayMove'else['pointerup']),'exact driver native move/release receipt roster')
 coveredTokens={e['eventToken']for e in covered}
 obs=[v for v in ev['captureObservations'] if cover['ordinal']<v['state']['ordinal']<uncover['captureBefore']['ordinal'] or v['state']['gestureToken']==token or v.get('eventToken')in coveredTokens]
 need(all(v['eventToken']in coveredTokens and cover['ordinal']<v['state']['ordinal']<uncover['captureBefore']['ordinal'] and v['state']['gestureToken']==token for v in obs),'complete union of current overlay interval, gesture identity and actual covered event tokens; no orphan capture observation')
 need(len(obs)==len(covered)+len(want) and {v['kind']for v in obs}=={'post-task','driver-checkpoint'},'complete unique native post-task and driver checkpoint observations')
 by={}
 need(all(v['state']['ordinal']<w['state']['ordinal'] and v['state']['time']<=w['state']['time']for v,w in zip(obs,obs[1:])),'actual chronological native capture observations in original order')
 for v in obs:
  k=(v['kind'],v['eventToken']);need(k not in by and v['eventToken']in roster,'one observation per exact current native event and kind');by[k]=v
  event=roster[v['eventToken']];s=v['state'];need(v['eventOrdinal']==event['ordinal'] and v['eventType']==event['type'],'actual capture observation exact event identity')
  receipt(s,event['pointerCapture']['ordinal'],uncover['captureBefore']['ordinal']);need(s['time']>=event['time'],'native capture observation clock follows exact event')
 for event in covered:need(('post-task',event['eventToken'])in by,'complete actual queued native event observation')
 checkpoints=[by[('driver-checkpoint',v['eventToken'])]for v in want]
 need(q['captureCheckpoints']==checkpoints and all(v['kind']=='driver-checkpoint'for v in checkpoints),'exact action copy of native driver capture checkpoints')
 for event,checkpoint in zip(want,checkpoints):
  nextEvent=min([v['ordinal']for v in want if v['ordinal']>event['ordinal']]+[uncover['captureBefore']['ordinal']])
  need(all(by[('post-task',v['eventToken'])]['state']['ordinal']<checkpoint['state']['ordinal'] for v in covered if v['ordinal']<checkpoint['state']['ordinal']) and checkpoint['state']['ordinal']<nextEvent and checkpoint['state']['captured']is False,'actual post-dispatch native blocked move or release has no pending capture')
 need(cover['captureBefore']['captured']is True and cover['captureAfter']['captured']is True and uncover['captureBefore']['captured']is False and uncover['captureAfter']['captured']is False,'actual native capture false across physical uncover and terminal recovery')
 ordered=sorted(states,key=lambda v:v['ordinal']);need(all(x['time']<=y['time']for x,y in zip(ordered,ordered[1:])),'actual chronological capture state observations')
 # The native leave-only alternative is intentionally much narrower than
 # generic input retirement. Preserve the existing exact lost+leave chain.
 lost=[v for v in covered if v['type']=='lostpointercapture' and v['id']==canvas]
 foreignMove=[v for v in want if v['type']=='pointermove' and v['id']==name]
 if q['kind']=='overlayMove'and pt=='mouse'and foreignMove and not lost:
  leave=[v for v in covered if v['type']=='pointerleave'and v['id']==canvas]
  need(len(leave)==len(foreignMove)==1 and all(v['id']==name and v['tag']=='DIV' and v['canvasCurrent']is None and v['context']is None and v['pointerCapture']['captured']is False for v in want) and leave[0]['ordinal']<foreignMove[0]['ordinal'],'actual current mouse leave-only before native foreign move and release with no pending canvas capture')
  need(by[('post-task',leave[0]['eventToken'])]['state']['captured']is False and all(v['captured']is False for v in states if v['ordinal']>foreignMove[0]['pointerCapture']['ordinal']),'native leave post-task and every later capture observation explicitly retired')
  got=[v for v in covered if v['type']=='gotpointercapture'];need(len(got)<=1 and all(v['id']==canvas and v['tag']=='CANVAS'and v['canvasCurrent']is True and v['context']==cam['context']and v['ordinal']<leave[0]['ordinal'] for v in got),'any observed native capture acquisition must be current and strictly precede leave, not substitute retirement')
  need(not any(v['type'] in ('lostpointercapture','pointercancel','pointerdown')for v in covered) and not any(v['type']in('pointermove','pointerup','pointercancel','pointerleave','lostpointercapture')for v in eventset if dord<v['ordinal']<cover['ordinal']),'no alternate native event retirement or source-captured action before leave-only witness')
  first=leave[0]['ordinal']
  need(not any(v['stage']=='early'and dord<v['ordinal']<uncover['ordinal'] and v.get('pointerId')!=pid and v['type']in('pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture')for v in events),'no alternate pointer gesture during leave-only proof')
  need(not any(v['stage']=='early' and v['trusted']is True and dord<v['ordinal']<first and ((v['type']=='blur'and v['targetWindow']is True) or (v['type']=='visibilitychange'and v['targetDocument']is True and v['hidden']is True) or v['type']=='pagehide' or v['type']=='webglcontextlost'and v['id']==canvas or v['type']=='wheel'and v['id']==canvas)for v in events),'no alternate actual source retirement before owned pointerleave')
  return True
 return False
def source_leave_ancestors(canvas):
 need(canvas in(DOC,DESK),'exact source native canvas owning ancestor chain')
 return ([('evga-doc-viewport','DIV'),('evga-documentary','SECTION')]if canvas==DOC else [('evga-coverage','SECTION')])+[('evga0807','ARTICLE'),('MAIN','MAIN')]
def overlay_owner_proof(q,a,z,ev,events,down,cam,nativeLeaveOnly=False):
 canvas=cam['rendererCanvas'];cover=q['cover'];uncover=q['uncover'];x,y=q['point'];mode=q['kind'];pointer=q['pointer'];name='evga-qa-physical-overlay'
 need(down['ordinal']<cover['ordinal']<uncover['ordinal']<z['ordinal'] and cover['kind']=='coverPhysical'and uncover['kind']=='uncoverPhysical' and cover['documentToken']==uncover['documentToken']==a['documentToken']==z['documentToken'] and cover['canvas']==uncover['canvas']==canvas and cover['point']==uncover['point']==[x,y] and cover['overlay']==uncover['overlay']==name and cover['before']==uncover['after']==canvas and cover['after']==uncover['before']==name and cover['owner']is True and uncover['owner']is True,'actual exact distinct current native physical overlay insertion/removal ancestry')
 need([t for t in ev['interventions']if t.get('ordinal')in (cover['ordinal'],uncover['ordinal'])]==[cover,uncover] and cover['raw']==uncover['raw']==a['raw'] and cover['rawUnits']==uncover['rawUnits']==units(a['raw'])and cover['writes']==uncover['writes']==a['writes'] and cover['lease']==uncover['lease']==a['lease']==lease_at(ev,cover['ordinal'])==lease_at(ev,uncover['ordinal']),'exact native physical overlay raw/write/lease chronology')
 R=cover['overlayRect'];need(R['x']==x-8 and R['y']==y-8 and R['width']==R['height']==16 and R['right']==x+8 and R['bottom']==y+8 and cover['canvasRect']==uncover['canvasRect']==cam['rect'],'actual native overlay exact CSS point/rect with unchanged owned canvas')
 e=[v for v in events if cover['ordinal']<v['ordinal']<uncover['ordinal']and v['stage']=='early'and v['trusted']is True and v.get('pointerId')==down['pointerId']]
 def blocked(v,phase,X,Y):
  return v['type']==phase and v['pointerType']==pointer and v['primary']is True and v['documentToken']==a['documentToken'] and v['pointOwner']==name and v['pointOwnsCanvas']is False and abs(v['x']-X)<=1 and abs(v['y']-Y)<=1
 if mode=='overlayRelease':
  blockedRows=[v for v in e if blocked(v,'pointerup',x,y)and v['id']==canvas and v['canvasCurrent']is True and v['buttons']==0];need(len(blockedRows)==1,'trusted captured source canvas release actually targets foreign visual overlay')
 else:
  blockedRows=[v for v in e if blocked(v,'pointermove',x+3,y+1)and v['id']==canvas and v['canvasCurrent']is True and v['buttons']==1]
  up=[v for v in e if blocked(v,'pointerup',x+3,y+1)and v['buttons']==0]
  if blockedRows:need(len(blockedRows)==len(up)==1 and blockedRows[0]['ordinal']<up[0]['ordinal'],'actual captured held native move physically over foreign visual overlay and matched release')
  else:
   need(pointer=='mouse','only observed native mouse release of actual canvas capture admits foreign held move')
   def same(v,phase,owner,buttons):
    return blocked(v,phase,x+3,y+1)and v['buttons']==buttons and v['id']==owner and v['currentWindow']is True and v['phase']==1 and v['targetWindow']is False and v['targetDocument']is False and v['raw']==a['raw'] and v['rawUnits']==units(a['raw']) and v['writes']==a['writes'] and v['lease']==a['lease']==lease_at(ev,v['ordinal'])
   lost=[v for v in e if same(v,'lostpointercapture',canvas,1)and v['tag']=='CANVAS'and v['canvasCurrent']is True and v['context']==cam['context']]
   leave=[v for v in e if same(v,'pointerleave',canvas,1)and v['tag']=='CANVAS'and v['canvasCurrent']is True and v['context']==cam['context']]
   move=[v for v in e if same(v,'pointermove',name,1)and v['tag']=='DIV'and v['canvasCurrent'] is None and v['context'] is None]
   release=[v for v in up if same(v,'pointerup',name,0)and v['tag']=='DIV'and v['canvasCurrent'] is None and v['context'] is None]
   need(len(leave)==len(move)==len(release)==len(up)==1 and (len(lost)==1 and nativeLeaveOnly is False or not lost and nativeLeaveOnly is True),'actual native owned capture retirement and foreign overlay mouse held move/release roster')
   v,m,u=(leave[0],move[0],release[0]);chain=[*lost,v,m,u];need(cover['ordinal']<chain[0]['ordinal'] and u['ordinal']<uncover['ordinal'] and all(r['ordinal']<t['ordinal'] and r['time']<=t['time']for r,t in zip(chain,chain[1:])) and all(type(q['eventToken'])is int and q['eventToken']>0 for q in chain)and len({q['eventToken']for q in chain})==len(chain),'actual exact native mouse capture loss or independently proven leave-only / foreign held move / release order')
   need(not any(x['type']in ('pointerdown','pointercancel','pointerup','pointermove','lostpointercapture') and x not in chain for x in e),'no alternate source gesture/action during foreign mouse overlay retirement')
   extra=[x for x in e if x['type']=='pointerleave'and x is not v];need([(x['id'],x['tag'])for x in extra]==source_leave_ancestors(canvas)and all(v['ordinal']<x['ordinal']<m['ordinal'] and same(x,'pointerleave',x['id'],1)and x['canvasCurrent']is None and x['context']is None and type(x['eventToken'])is int and x['eventToken']>0 for x in extra)and len({x['eventToken']for x in [*chain,*extra]})==len(chain)+len(extra) and all(x['ordinal']<y['ordinal']and x['time']<=y['time']for x,y in zip(extra,extra[1:])),'actual same-pointer ordered exact native source ancestor leaves before physically foreign held move')
   if lost:stable_camera(cam,lost[0]['camera'])
   stable_camera(cam,v['camera'])
 need(not any(a['ordinal']<v['ordinal']<z['ordinal']for v in ev['nativeHits']),'no actual source action ray under occluding foreign element')
 return True
@functools.lru_cache(maxsize=4)
def capture_site_index(compiled):
 # Source module identity is independently parsed by the standard-build
 # graph/candidate/site scanner. The camera-input source is bundled inside
 # the one current review module; never guess a standalone output filename.
 root=pathlib.Path(compiled);graph=read(root/'route-graph.json');need(graph['entry']==ENTRY,'exact source-rooted emitted graph for native capture expressions')
 files=graph['files'];manifest=read(root/'manifest.json');candidates=read(root/'candidate-manifest.json')
 local=[r for r in candidates if r['classes']==['documentary','desk','state']]
 need(len(local)==1,'one independently classified current emitted review owner')
 src=local[0]['file'];owned=[r for r in manifest if r['file']==src];want={('documentary','render'),('documentary','ray'),('desk','trayLabel'),('desk','render'),('desk','ray'),('desk','write'),('desk','blob')}
 need(len(owned)==1 and len(owned[0]['accepted'])==7 and {(q['kind'],q['phase'])for q in owned[0]['accepted']}==want and all(q['file']==src for q in owned[0]['accepted']),'exact current source scanner certified emitted review module site identity')
 vendor=[q for q in files if re.fullmatch(r'/_astro/OrbitControls\.[A-Za-z0-9_-]+\.js',q)]
 need(len(vendor)==1 and src in files and src.startswith('/_astro/')and re.fullmatch(r'/_astro/review\.astro_astro_type_script_index_0_lang\.[A-Za-z0-9_-]+\.js',src) and any(e['parent']==src and e['path']==vendor[0]and e['kind']=='esm-static'for e in files[src]['edges']),'exact independently rooted vendor dependency of current source emitted owner')
 vendor=vendor[0];paths=[q for q in files if q.startswith('/_astro/')and re.search(r'\.m?js$',q)]
 need(len(paths)==len(set(paths))and src in paths and vendor in paths,'complete finite graph native code roster')
 raw={}
 for q in paths:
  b=(root/'raw'/q.lstrip('/')).read_bytes();need((len(b),SHA(b))==(files[q]['bytes'],files[q]['sha256']),'exact independently built capture candidate code bytes');raw[q]=b
 need((len(raw[src]),SHA(raw[src]))==(local[0]['bytes'],local[0]['sha256'])==(owned[0]['bytes'],owned[0]['sha256']),'current exact same source candidate/accepted-site bytes')
 js="""import {parse} from 'acorn';import fs from 'node:fs';const files=process.argv.slice(1);for(const name of files){const s=fs.readFileSync(name,'utf8'),ast=parse(s,{sourceType:'module',ecmaVersion:'latest',locations:true}),out=[];const id=x=>x?.type==='Identifier'?x.name:null;const member=(x,p)=>x?.type==='MemberExpression'&&!x.computed&&x.property.name===p;function walk(x,anc=[]){if(!x||typeof x!=='object')return;if(x.type==='CallExpression'&&x.callee.type==='MemberExpression'&&!x.callee.computed&&['setPointerCapture','releasePointerCapture'].includes(x.callee.property.name)){const method=x.callee.property.name,receiver=x.callee.object,arg=x.arguments[0],ctx=anc.at(-1),loop=anc.at(-5),try0=anc.at(-4),block=anc.at(-3),stmt=anc.at(-2);if(x.arguments.length!==1||x.loc.start.line!==x.loc.end.line)throw Error('unexpected native capture call');const vendor=member(receiver,'domElement')&&receiver.object.type==='ThisExpression'&&member(arg,'pointerId')&&id(arg.object)!==null;const prior=ctx?.left,handler=try0?.handler,cond=handler?.body?.body?.[0],test=cond?.test,prop=test?.left?.expression;const catches=handler?.body?.body?.length===1&&cond?.type==='IfStatement'&&cond.alternate===null&&test?.type==='BinaryExpression'&&test.operator==='!=='&&test.left.type==='ChainExpression'&&member(prop,'name')&&prop.optional===true&&id(prop.object)===id(handler.param)&&test.right.type==='Literal'&&test.right.value==='NotFoundError'&&cond.consequent.type==='ThrowStatement'&&id(cond.consequent.argument)===id(handler.param);const guard=method==='releasePointerCapture'&&ctx?.type==='LogicalExpression'&&ctx.operator==='&&'&&ctx.right===x&&prior?.type==='CallExpression'&&member(prior.callee,'hasPointerCapture')&&id(receiver)!==null&&id(prior.callee.object)===id(receiver)&&id(arg)!==null&&prior.arguments.length===1&&id(prior.arguments[0])===id(arg)&&stmt?.type==='ExpressionStatement'&&stmt.expression===ctx&&block?.type==='BlockStatement'&&try0?.type==='TryStatement'&&try0.block===block&&catches&&loop?.type==='ForOfStatement'&&loop.body===try0&&loop.left.type==='VariableDeclaration'&&loop.left.declarations.length===1&&id(loop.left.declarations[0].id)===id(arg);out.push([method,x.loc.start.line,x.loc.start.column+1,x.loc.end.column,vendor?'vendor':guard?'guard':'foreign']);}for(const v of Object.values(x))if(Array.isArray(v))v.forEach(z=>walk(z,[...anc,x]));else if(v&&typeof v==='object')walk(v,[...anc,x]);}walk(ast);console.log(JSON.stringify({name,rows:out}));}"""
 rows=[json.loads(x)for x in subprocess.check_output(['node','--input-type=module','-e',js,*[str(root/'raw'/q.lstrip('/'))for q in paths]],text=True).splitlines()]
 need(len(rows)==len(paths) and len({q['name']for q in rows})==len(rows),'exact parsed emitted capture source roster')
 out={}
 for row in rows:
  q='/'+pathlib.Path(row['name']).relative_to(root/'raw').as_posix();b=raw[q];m=row['rows'];family='OrbitControls'if q==vendor else'camera-input'if q==src else None
  if family is None:need(not m,'no foreign emitted native capture API expression');continue
  want=[('releasePointerCapture','vendor'),('setPointerCapture','vendor')]if family=='OrbitControls'else[('releasePointerCapture','guard')]
  need(sorted((k,owner)for k,_,_,_,owner in m)==want and all(type(line)is int and line>0 and type(lo)is int and type(hi)is int and 0<lo<hi for k,line,lo,hi,owner in m),'exact source-owned AST native capture API expression roster')
  out[q]=dict(bytes=len(b),sha256=SHA(b),rows=[r[:4]for r in m],family=family)
 need(len(out)==2,'exact complete independently parsed vendor/current source capture expressions')
 return out
def native_capture_urls(p,d,index):
 result={}
 for i in d['ids']:
  r=p['requests'][i];url=r['url'];path=urllib.parse.urlsplit(url).path
  if path not in index:continue
  v=index[path];need(r['type']=='Script'and url==p['origin']+path and i in p['bodies'] and (p['bodies'][i]['bytes'],p['bodies'][i]['sha256'])==(v['bytes'],v['sha256']) and p['responses'][i]['type']=='Script'and r['frameId']==d['frame']['id']and r['loaderId']==d['frame']['loaderId'],'native same-document exact independent compiled camera-control source response')
  need(url not in result,'one actual admitted native camera control module');result[url]=v
 need(len(result)==2 and {v['family']for v in result.values()}=={'OrbitControls','camera-input'},'complete original pinned vendor and source camera-control script owner')
 return result
def capture_stack_match(c,source_urls,overlay=False):
 lines=c['stack'].splitlines();need(len(lines)>=2 and lines[0]=='Error' and all(re.fullmatch(r'\s+at\s+.+',line)for line in lines[1:]),'actual native V8 capture API stack')
 matches=[]
 for url,path in source_urls.items():
  for line in lines[1:]:
   # Anchored V8 frame, no isolated string mention or invented query URL.
   r=(re.fullmatch(r'\s+at [^()\n]+ \('+re.escape(url)+r':(\d+):(\d+)\)',line)or re.fullmatch(r'\s+at '+re.escape(url)+r':(\d+):(\d+)',line))
   if not r:continue
   n,col=map(int,r.groups())
   for method,l,lo,hi in path['rows']:
    if method==c['method']and n==l and lo<=col<=hi:matches.append(path['family'])
 need(matches and (not overlay or ('OrbitControls'if c['method']=='setPointerCapture'else'camera-input')in matches),'exact independently parsed native vendor/source API call expression stack')
 return True
def global_capture_call(c,ev,urls):
 b,z=c['before'],c['after'];need(c['documentToken']==ev['documentToken']==b['documentToken']==z['documentToken']and c['argCount']==1,'exact global native capture call current document')
 fields=('canvas','canvasToken','context','pointerId','pointerType','gestureToken','downOrdinal')
 need(all(b[k]==z[k]for k in fields)and b['canvas']in(DOC,DESK)and type(b['canvasToken'])is int and b['canvasToken']>0 and type(b['context'])is int and b['context']>0 and type(b['pointerId'])is int and b['pointerId']>=0 and b['pointerType']in('mouse','pen','touch') and all(v['currentCanvas']is True and v['sameGesture']is True and type(v['captured'])is bool and v['captureError']is None and v['rawUnits']==units(v['raw'])and v['lease']==lease_at(ev,v['ordinal'])for v in(b,z)),'exact global native capture API query generation and source identity')
 downs=[e for e in ev['events']if e['stage']=='early'and e['trusted']is True and e['type']=='pointerdown'and e.get('pointerId')==b['pointerId']and e['ordinal']<c['ordinal']]
 need(downs and downs[-1]['id']==b['canvas'] and downs[-1]['eventToken']==b['gestureToken']and downs[-1]['ordinal']==b['downOrdinal']and all(downs[-1]['pointerCapture'][k]==b[k]for k in fields),'exact global capture call actual latest owning down generation')
 need((c['returned']is True and c['returnType']=='undefined'and 'errorName'not in c or c['returned']is False and c['errorName']=='NotFoundError'and 'returnType'not in c),'exact unmodified global native capture API return')
 if c['dispatch'] is not None:
  d=c['dispatch'];rows=[e for e in ev['events']if e['stage']=='early'and e['eventToken']==d['eventToken']]
  need(len(rows)==1 and rows[0]['ordinal']<c['ordinal'] and rows[0]['type']==d['eventType'] and rows[0]['id']==d['target'] and rows[0]['trusted']is d['trusted'] and d['trusted']is True,'exact global native capture current dispatch parent')
  v=rows[0];need(d.get('pointerId')==v.get('pointerId') and 'pointerId'in d and (d['pointerId'] is None or type(d['pointerId'])is int and d['pointerId']>=0),'exact native captured dispatch PointerEvent identity or nonpointer null')
  current,phase=d['current'],d['phase'];typ=d['eventType'];target=d['target']
  need(type(current)is str and bool(current) and type(phase)is int and phase in(1,2,3),'native dispatch current receiver and nonzero event phase')
  if typ in('pointermove','pointerup'):
   need((current=='document'and phase==3)or(current==target==b['canvas']and phase==2),'source native pointer-move/release receiver is document bubble or owned canvas target')
  elif typ in('pointerdown','pointercancel','pointerleave','gotpointercapture','lostpointercapture'):
   need(current==target==b['canvas']and phase==2,'source native canvas capture lifecycle receiver at target')
  elif typ=='blur'and target=='window':
   need(current=='window'and phase==2,'source native Window blur target retirement')
  elif typ=='visibilitychange'and target=='document':
   need((current=='document'and phase==2)or(current=='window'and phase==1),'source native document visibility at target or Window capture')
  elif typ=='pagehide'and target in('window','document'):
   need(current=='window'and phase==2,'source native pagehide Window at-target receiver, including browser legacy Document target override')
  else:
   need((current==target and phase==2)or(current in('document','window') and current!=target and phase in(1,3)),'native source control/other event current receiver is own target or root capture/bubble, never a foreign element')
  if c['method']=='setPointerCapture':need(v==downs[-1]and current==b['canvas']and phase==2,'actual native set exactly current source down')
 else:need(c['method']=='releasePointerCapture','only native release can occur outside a current dispatch')
 capture_stack_match(c,urls)
 if c['method']=='setPointerCapture':need(z['captured'] is True and (b['captured'] is False or b['pointerType']=='touch'),'actual native set establishes current pending capture')
 elif c['returned'] is True:need(z['captured'] is False,'actual native release retires pending capture')
 return True
def overlay_verify(q,snap,gs,transport,index):
 a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'actual foreign physical overlay cannot append');need(drawing_view(a)==drawing_view(z),'actual foreign overlay cannot select documentary part')
 renderer=q['renderer'];need(renderer in('desk','documentary'),'exact eligible current source renderer');cam=q['camera'];g=gs[q['geometry']];canvas=DOC if renderer=='documentary'else DESK
 camera_check(cam,renderer);need(g['kind']==renderer and g['documentToken']==a['documentToken'] and g['ordinal']<a['ordinal']and g['raw']==a['raw']and g['rawUnits']==units(a['raw'])and g['writes']==a['writes']and g['lease']==a['lease']and (g['page'],g['frame'],g['loader'])==(a['page'],a['frame'],a['loader'])and g['scene']==cam['scene']and g['context']==cam['context']==a['graphics'][canvas]['context']==z['graphics'][canvas]['context'],'actual source physical overlay same independent current geometry, camera/scene/context and custody')
 hit=(nearest_documentary if renderer=='documentary'else nearest)(cam,g,*q['point']);need(hit and equal_numeric(hit,q['hit']),'independent current source-covered ray target')
 p,d,ev=doc(transport,a);e=between(a,z,transport);dn=ptr(e,q['pointer'],canvas,*q['point'],'pointerdown');need(len(dn)==1,'actual trusted source down before foreign physical overlay')
 camera_snapshot(cam,a,ev);camera_snapshot(q['afterCamera'],z,ev);stable_camera(cam,q['afterCamera']);stable_camera(cam,dn[0]['camera'])
 urls=native_capture_urls(p,d,index)
 nativeLeaveOnly=overlay_capture_proof(q,a,z,ev,e,dn[0],cam,urls)
 return overlay_owner_proof(q,a,z,ev,e,dn[0],cam,nativeLeaveOnly)
def action_verify(q,snap,gs,transport,expected,used,index,part_used):
 k=q['kind']
 if k in ('drag','touchCancel','focus','unheld'):nonaction_verify(q,snap,gs,transport);return
 if k in ('overlayRelease','overlayMove'):overlay_verify(q,snap,gs,transport,index);return
 if k=='loopForm':
  a,z=snap[q['before']],snap[q['after']];ev=between(a,z,transport);act=q['action'];selector=q['selector'];roster={'form-reset':('#evga-cov-reset',['reset']),'form-face-B':('#evga-cov-face',['face','B']),'form-mark':('#evga-cov-mark',['mark']),'form-profile-centre':('#evga-cov-profile',['profile','centre']),'form-profile-rim':('#evga-cov-profile',['profile','rim']),**{'form-site-'+f+'-'+id:('#evga-cov-site',['site',id])for f in FACES for id in SITE_IDS}}
  for theme in ('light','dark'):
   for name,field,arg in [('reset','reset',None),('centre','profile','centre'),('markA','mark',None),('faceB','face','B'),('rim','profile','rim'),('markB','mark',None)]:roster['visual-'+theme+'-'+name]=('#evga-cov-'+field,[field] if arg is None else[field,arg])
  need(q['name']in roster and (selector,act)==roster[q['name']],'exact planned native source form control/action')
  if q['name'].startswith('form-site-'):need(state(a['raw'])['face']==q['name'].split('-')[2],'exact source active face for each native site form')
  if act[0]in ('face','profile','site'):
   matches=[x for x in ev if x['type']=='change'and x['id']==selector[1:]and x['tag']=='SELECT'and x.get('selectValue')==str(act[1])and x.get('selectCurrent')is True and x['trusted']is True and x['stage']=='early']
   need(len(matches)==1,'one exact trusted native source select change')
   options={'face':FACES,'profile':PROFILES,'site':SITE_IDS}[act[0]]
   need(matches[0]['selectOptions']==[dict(value='',disabled=True,selected=False),*[dict(value=str(v),disabled=False,selected=v==act[1])for v in options]],'actual exact finite source selectable options; Unknown disabled display-only')
  else:matches=[x for x in ev if x['type']=='click'and x['id']==selector[1:]and x['tag']=='BUTTON'and x['trusted']is True and x['stage']=='early']
  need(len(matches)==1 and matches[0]['raw']==a['raw']and matches[0]['writes']==a['writes']and matches[0]['lease']==a['lease'],'actual native source form and lease');bracket_write(transport,a,z,transition(state(a['raw']),act),used);return
 if k=='preview':
  a,z=snap[q['before']],snap[q['after']];g=gs[q['geometry']];c=q['camera'];control=q['control'];need(control in ('lid','flip','load')and a['documentary']['assetMode']==z['documentary']['assetMode']=='direct'and a['documentary'][control+'Preview']!=z['documentary'][control+'Preview']and all(a['documentary'][k+'Preview']==z['documentary'][k+'Preview']for k in ('lid','flip','load')if k!=control) and a['documentary'][control+'Disabled'] is False,'exact one original authored source visual pose toggled')
  e=[v for v in between(a,z,transport)if v['type']=='click'and v['id']=='evga-doc-'+control+'-preview'and v['trusted']and v['stage']=='early'and v['tag']=='BUTTON'];need(len(e)==1,'actual trusted native original source preview control');unchanged(a,z,'original pose has no fictional write')
  need(g['kind']=='documentary'and g['asset']=='direct'and preview_key(g)==preview_key(z['documentary'])==preview_key(c)and g['documentToken']==z['documentToken']and g['ordinal']>z['ordinal']and g['scene']==c['scene']and g['context']==c['context'],'exact geometry of post-preview original source state')
  camera_snapshot(c,z,doc(transport,z)[2]);return
 if k in ('part','partPrime'):
  a,z=snap[q['before']],snap[q['after']];part=q['id'];asset=q['asset'];need(asset==a['documentary']['assetMode']==z['documentary']['assetMode']and part in parts(asset),'exact source original or installed part roster');native_part_change(a,z,part,between(a,z,transport),doc(transport,a)[2],part_used);unchanged(a,z,'documentary part choice no fictional write')
  camera_snapshot(q['camera'],z,doc(transport,z)[2]);check_preset(q['camera'],'documentary',parts(asset)[part][1],expected);need(floating_label_geometry(q,z,z,q['camera'],expected,screen=False) is not None,'actual every source-selected documentary group label visible within its native owner, including narrow high header');return
 if k=='assetSwitch':
  a,z=snap[q['before']],snap[q['after']];asset=q['asset'];p,d,ev=doc(transport,a)
  need(q['selector']=='#evga-doc-asset-mode' and q['name'].startswith('asset-switch-'),'exact named source asset selector action')
  native_asset_events(a,z,asset,q['key'],between(a,z,transport),ev,part_used)
  if asset=='history':
   hist=[j for j in d['ids']if p['bodies'][j]['path']==HISTORY_PATH];need(len(hist)==1 and p['requests'][hist[0]]['type']=='Fetch' and p['bodies'][hist[0]]['bytes']==128077 and p['bodies'][hist[0]]['sha256']=='0648ba1bfbe0adfb65b13c0e9ec484b684076a8f013d4317a36ada6c1eda4e13','exact observed same current document validated historical source body, cached later selections reuse it')
  return
 if k=='partPath':
  a,z=snap[q['before']],snap[q['after']];need(q['asset']==a['documentary']['assetMode']==z['documentary']['assetMode'],'exact named native part path source asset');native_part_events(a,z,q['id'],between(a,z,transport),doc(transport,a)[2],part_used,q['path']);return
 if k=='visualCam':
  g=gs[q['geometry']];name=q['name'];view=name.split('-')[-1];kind=g['kind'];check_preset(q['camera'],kind,view,expected);return
 a,z=snap[q['before']],snap[q['after']]
 if k=='gl':
  h=snap[q['held']];u=snap[q['heldAction']];id=q['canvas'];unchanged(a,h,'held raw');unchanged(h,u,'held action');unchanged(u,z,'restored raw')
  x=a['graphics'][id];ctx=x['context'];need(h['graphics'][id]['lost']is True and u['graphics'][id]['lost']is True and z['graphics'][id]['lost']is False and all(t['graphics'][id]['context']==ctx for t in (h,u,z)),'actual one native context identity')
  ev=doc(transport,a)[2];events=between(a,z,transport);loss,res=gl_event_pair(events,id,ctx,h['ordinal'])
  iv=[r for r in ev['interventions']if a['ordinal']<r['ordinal']<z['ordinal']and r['kind']=='nativeGL'and r['id']==id]
  need([r['action']for r in iv]==['lose','restore']and all(r['context']==ctx and r['currentCanvas']is True for r in iv)and iv[0]['ordinal']<loss[0]['ordinal']<loss[1]['ordinal']<iv[1]['ordinal']<res[0]['ordinal']<res[1]['ordinal'],'exact single native loss and restore extension invocations')
  need(iv[0]['before']is False and iv[0]['after']is True and iv[1]['before']is True and iv[0]['epoch']==iv[1]['epoch'],'actual native GL extension healthy/lost prior witness')
  for r,v in zip(iv,(a,u)):
   need(r['raw']==v['raw']and r['units']==units(v['raw'])and r['writes']==v['writes']and r['lease']==lease_at(ev,r['ordinal'])==v['lease']and r['draws']==v['graphics'][id]['draws']and ((r['bound']is True and r['nativeContextSame']is True)or(q['pendingAsset']and r['bound']is False and r['nativeContextSame']is None)),'actual native GL invocation exact raw/lease/draw/context')
  for event in (*loss,*res):need(event['raw']==a['raw']and event['rawUnits']==units(a['raw'])and event['writes']==a['writes']and event['documentToken']==a['documentToken'],'actual own native GL event raw/write integrity')
  need(h['graphics'][id]['draws']==x['draws']==u['graphics'][id]['draws'],'no actual native draw during hold')
  if id==DESK:need(u['ledger']['controls']and u['ledger']['authority']=='Read only'and z['ledger']['authority']=='Exclusive writer','actual held source controls and genuine restored writer')
  else:need(u['documentary']['ready']is None and u['documentary']['labelHidden']is True and h['theme']!=u['theme'],'actual document held theme/part cannot render or project stale label')
  if id==DOC and not q['pendingAsset']:
   part=snap[q['name']+':held-passive-part'];need(part['documentary']['labelHidden']is True and drawing_view(part)!=drawing_view(h)and part['graphics'][id]['draws']==h['graphics'][id]['draws'],'actual held trusted source passive part selection cannot revive projected label')
  if q['pendingAsset']:need(z['documentary']['ready']is None and z['graphics'][id]['draws']==0 and not a['glbTiming']and not z['glbTiming']and snap['delayed-ready']['glbTiming'][0]['responseEnd']>res[1]['time'],'native GLB genuinely pending before restoration')
  else:
   restored=[r for r in ev['frames']if r['id']==id and r['context']==ctx and res[0]['ordinal']<r['ordinal']<z['ordinal']and r['kind']=='draw']
   need(z['graphics'][id]['draws']>h['graphics'][id]['draws']and restored and any(r['id']==id and r['context']==ctx and r['kind']=='clear'and res[0]['ordinal']<r['ordinal']<restored[-1]['ordinal']for r in ev['frames']),'actual current native restored clear and draw after genuine event')
 elif k=='viewport':
  ev=doc(transport,a)[2];id=q['canvas'];iv=[x for x in ev['interventions']if a['ordinal']<x['ordinal']<z['ordinal']and x['kind']=='nativeEventLayout']
  need(len(iv)==1 and iv[0]['canvas']==id and iv[0]['target']=='themeToggle'and any(x['eventToken']==iv[0]['eventToken']and x['trusted']and x['type']=='click'and x['id']=='themeToggle'for x in ev['events']),'native trusted source layout intervention before actual theme handler')
  unchanged(a,z,'layout never writes source')
  if q['name']in('collapsed','subpixel'):
   need(z['graphics'][id]['draws']==a['graphics'][id]['draws'],'actual native invalid backing cannot draw')
   if id==DOC:need(z['documentary']['labelHidden']is True and z['documentary']['ready']is None,'actual zero/subpixel native frame has no stale source projection')
  else:
   expect=[270,300]if q['name']=='recovered'else[242,300];need(z['graphics'][id]['backing']==expect and z['graphics'][id]['badDraws']==a['graphics'][id]['badDraws']and z['graphics'][id]['draws']>a['graphics'][id]['draws'],'actual positive fractional native backing')
 elif k=='chooserCancel':
  unchanged(a,z,'native chooser cancellation no write');need(any(x['type']=='cancel'and x['trusted']and x['id']=='evga-cov-file'and not x.get('files')for x in between(a,z,transport)),'actual native chooser cancel and empty native FileList')
 elif k=='consent':
  need(a['ledger']['modal']and not z['ledger']['modal'],'actual native modal before and after replacement');need(any(x['type']=='click'and x['trusted']and x['id']=='evga-cov-accept'for x in between(a,z,transport)),'actual trusted affirmative source consent')
 elif k=='authority':
  unchanged(a,z,'ABA cannot append');p=snap[q['peer']];need(z['ledger']['claim']and z['ledger']['authority']=='Read only'and p['ledger']['authority']=='Exclusive writer','native exclusive successor after sticky retirement')
  old=[x for x in a['locks']['held']if x['name']==KEY and x['mode']=='exclusive'];new=[x for x in p['locks']['held']if x['name']==KEY and x['mode']=='exclusive'];need(len(old)==len(new)==1 and old[0]['clientId']!=new[0]['clientId'],'actual distinct native lock owners')
  ev=between(a,z,transport);st=[x for x in ev if x['type']=='storage'and x['trusted']and x.get('storageLocal')and x.get('key')==KEY];need(len(st)==2 and st[0]['oldValue']==a['raw']and st[0]['newValue']==st[1]['oldValue']and st[1]['newValue']==a['raw'],'exact native old/new B to A storage transition')
  d=doc(transport,p)[2];iv=[x for x in d['interventions']if x['kind']=='driverRaw'];need(len(iv)==2 and [(x['before'],x['after'])for x in iv]==[(st[0]['oldValue'],st[0]['newValue']),(st[1]['oldValue'],st[1]['newValue'])]and all(x['writes']==0 for x in iv),'exact independent peer native ABA driver transition, no peer product append during intervention')
 elif k=='lifecycle':
  peer=snap[q['peer']];p,d,ev=doc(transport,a);pairs=[x for x in p['pagehide']if x['early']['url']==a['url']and x['early']['ordinal']>a['ordinal']];need(len(pairs)==1,'actual source pagehide receipt')
  e,l=pairs[0]['early'],pairs[0]['late'];need(type(e['eventToken'])is int and e['eventToken']==l['eventToken']and e['trusted']is True and l['trusted']is True and e['currentWindow']and l['currentWindow']and e['targetWindow']!=e['targetDocument']and l['targetWindow']==e['targetWindow']and l['targetDocument']==e['targetDocument']and e['persisted']is l['persisted']and e['rawUnits']==l['rawUnits']==units(a['raw'])and e['raw']==l['raw']==a['raw']and e['writes']==l['writes']==a['writes']and a['ordinal']<e['ordinal']<l['ordinal'] and e['time']<=l['time'],'genuine early/late source pagehide conserved')
  need(e['documentToken']==l['documentToken']==a['documentToken']and e['timeOrigin']==l['timeOrigin']==a['timeOrigin'],'actual pagehide same exact native document clock/token')
  empty=snap['life-peer-empty'];need(empty['ledger']['authority']=='Read only'and not any(x['name']==KEY for x in empty['locks']['held'])and empty['page']==peer['page']and empty['loader']==peer['loader']and empty['ordinal']<peer['ordinal'],'actual peer saw empty native lock before fresh claim')
  need(l['authority']=='Read only'and all(l[k]is True for k in ('controlsDisabled','saveDisabled','reportDisabled','fileDisabled'))and peer['ledger']['authority']=='Exclusive writer'and z['ledger']['authority']=='Read only'and z['loader']!=a['loader']and z['raw']==peer['raw'],'native departure retirement, successor and fresh peer-held source reload')
 else:need(False,'unknown action kind '+k)
ROLE_TAGS={'h1.pageTitle':'H1','#evga-doc-asset':'P','#evga-doc-part-info':'P','#evga-cov-reading':'OUTPUT','#evga-cov-comparison':'P','#evga-cov-selection':'P','#evga-cov-chart-note':'P','#evga-cov-authority':'STRONG','#evga-cov-status':'SPAN'}
def source_image_owner(q,selector):
 need(q['connected']is True and q['ownerDocument']is True,'actual current exact source image owner')
 if selector in ROLE_TAGS:need(q['tag']==q['rootTag']==ROLE_TAGS[selector]and(q['id']==selector[1:]if selector.startswith('#')else'pageTitle'in q['classes']),'native typed source text role')
 elif selector in ('#'+DOC,'#'+DESK):need(q['tag']=='CANVAS'and q['id']==selector[1:],'native exact source canvas')
 elif selector in ('#evga-cov-map-A','#evga-cov-map-B','#evga-cov-zone-chart'):need(q['tag']=='svg'and q['id']==selector[1:],'native exact source SVG')
 elif selector=='.evga-io label:has(#evga-cov-file)':need(q['tag']=='LABEL','exact native file label')
 elif selector in ('img[src="/equipment/08-07/station.webp"]','img[src="/equipment/08-07/chamber.webp"]'):need(q['tag']=='IMG'and q['photo']['owner']is True,'exact original site-authored documentary image owner')
 else:need(False,'unknown source visual owner')
def current_frame_rect(frame,camera):
 a,b=frame['rect'],camera['rect'];x,y=frame['scroll'];u,v=camera['scroll'];need(all(math.isfinite(t)for t in (x,y,u,v)),'finite exact native scroll')
 need(equal_numeric([a['width'],a['height'],a['x']+x,a['y']+y],[b['width'],b['height'],b['x']+u,b['y']+v]),'same document-space source-owned native current viewport and CSS extent')
 return True
def matte_palette(theme):return (232,223,206)if theme=='light'else(48,47,45)
def color_distance(a,b):return max(abs(x-y)for x,y in zip(a,b))
def exact_pair_image(root,row,other,g,h,snap):
 a=row['detail']['camera'];b=other['detail']['camera'];theme=row['detail']['theme'];opp='dark'if theme=='light'else'light'
 need(other['name']==opp+row['name'][len(theme):]and other['selector']==row['selector']and other['kind']=='webgl'and other['detail']['theme']==opp and row['clip']==other['clip'] and row['page']==other['page'],'exact matched other-theme native source model image')
 fields=('matrix','projection','inverse','position','zoom','aspect','fov','rect','scroll','backing','scene','camera','context','rendererCanvas','kind')
 need(all(a[k]==b[k]for k in fields)and {k:v for k,v in g.items()if k not in('id','raw','rawUnits','ordinal','time','writes','lease')}=={k:v for k,v in h.items()if k not in('id','raw','rawUnits','ordinal','time','writes','lease')},'exact same current independent source projection and geometry across themes');need(row['detail'].get('floatingLabelBefore',None)==row['detail'].get('floatingLabelAfter',None)and other['detail'].get('floatingLabelBefore',None)==other['detail'].get('floatingLabelAfter',None),'stable paired native source label receipts')
 aa=snap[row['nativeBefore']];bb=snap[other['nativeBefore']]
 need((aa['page'],aa['loader'],aa['frame'],aa['documentToken'],aa['executionContext'])==(bb['page'],bb['loader'],bb['frame'],bb['documentToken'],bb['executionContext'])and {k:v for k,v in state(aa['raw']).items()if k!='revision'}=={k:v for k,v in state(bb['raw']).items()if k!='revision'}and aa['theme']==theme and bb['theme']==opp,'same actual source context/raw across exact other-theme model')
 return image_bytes(root,other),opp
def paired_material_support(mesh,here,there,other_theme):
 # Exact original/preserved opaque material palette, and exact authored detached mesh palette.
 name=mesh['name'];mat=mesh['material']
 palette={'29323d','353f40','4b565d','4da4aa','6c8990','76cda8','bf544b','c7ced3','cdaf5b','d6d6c8','2a353a','2c353b','35646c','556569','90d4ba','badbdb','bfcbcb','ce4435','dde1d7','e2ece6','e3b661','ebc853','ffffff','373631','647c83','9c8060','9f9586','d6ad6a','ded0b5','968b77'}
 return mat in palette and color_distance(there,matte_palette(other_theme))>=12 and color_distance(here,there)<=4
def label_native_ranges(v):
 # Exact source CSS .94rem with the fixed document root 16px and regular
 # Schola body face. Keep the source typography, line and Range owner
 # proof even for all 66 offscreen part sweep receipts (no pixel claim).
 s=v['style'];need(v['rootFontSize']=='16px'and s['size']=='15.04px'and s['weight']=='400'and s['fontStyle']=='normal'and s['font'].split(',')[0].strip().strip(chr(34)).strip(chr(39))=='TeX Gyre Schola','exact source .94rem documentary label font descriptor')
 key,size=fontkey({**s,'fontReady':v['fontReady'],'fontQuery':v['fontQuery']},v['fonts']);need(key=='TeX Gyre Schola/400'and size==15.04,'exact independently pinned native label typeface and size')
 with TTFont(FONT_PATHS[key],lazy=True)as f:
  height=round(size*(f['hhea'].ascent-f['hhea'].descent)/f['head'].unitsPerEm)
 face=ImageFont.truetype(FONT_PATHS[key],round(size));prior={}
 for n in v['nodes']:
  mm=[m for m in v['members']if m['node']==n['node']]
  need(mm and all(finite_rect(r)and r[2]>0 and abs(r[3]-height)<=.51 for r in n['lines']),'exact pinned Schola native source line extent')
  lines=n['lines'];line_anchor(mm,lines,key,size,n['rect'])
  need(all(a[1]<b[1] for a,b in zip(lines,lines[1:])),'native source label lines strictly increase vertically in DOM Range order')
  used=[]
  for m in mm:
   r=m['rect'];i=next(i for i,L in enumerate(lines)if abs(r[1]-L[1])<=1 and contains(L,r,1))
   if not used or i!=used[-1]:used.append(i)
  need(used==list(range(len(lines))),'every source label native line consumed exactly once in first-seen member order')
  for m in mm:
   x,y,w,h=m['rect'];advance=face.getlength(m['char']);need(advance>0 and .45*advance<=w<=1.8*advance+1 and abs(h-height)<=.51,'actual native source label member advance and font height')
   if n['node'] in prior:
    earlier,aw=prior[n['node']];X,Y,W,H=earlier['rect']
    if abs(y-Y)<=1:need(x>=X+max(.25,.45*aw)and x>=X+W-1.5,'ordered native same-line label advances, no swapped/co-located source member')
    else:need(y>Y+max(1,min(h,H)*.35),'ordered native label wraps to distinct next line')
   prior[n['node']]=(m,advance)
 return True
def floating_label_geometry(q,a,z,c,expected,screen=True):
 before=q['floatingLabelBefore'];after=q['floatingLabelAfter']
 if c['kind']=='desk':
  need(before is None and after is None,'no foreign documentary floating label on detached tray')
  return None
 need(before==after and isinstance(before,dict),'exact native source label before/after same current DOM/compositor')
 v=before;d=a['documentary'];need(d==z['documentary']and v['id']=='evga-doc-part-label'and v['tag']==v['rootTag']=='DIV'and v['owner']is True and v['parent']=='evga-doc-viewport'and v['canvas']==DOC and v['checked']is d['label'] and v['theme']==a['theme']==z['theme'] and c['asset']==d['assetMode'] and preview_key(c)==preview_key(d) and v['documentToken']==a['documentToken']==z['documentToken'] and v['timeOrigin']==a['timeOrigin']==z['timeOrigin'] and v['client']==a['client']==z['client'],'exact current document/source-owned floating label identity and selected asset')
 need(v['hidden'] is d['labelHidden'] and v['dataset']==d['labelDataset'],'exact same current source snapshot label visibility and native datasets')
 r=c['rect'];cx,cy,CW,CH=v['viewport'];need(equal_numeric([cx,cy,CW,CH],[r[k]for k in ('x','y','width','height')]),'actual current owning source label viewport and canvas')
 point0=(expected['directPreviewAnchors'][preview_key(c)] if d['assetMode']=='direct'else expected['labelAnchors']['history'])[d['part']]
 visible=False
 if point0 is not None:
  X,Y,depth=project(c,point0);nx=2*(X-cx)/CW-1;ny=1-2*(Y-cy)/CH;visible=v['checked'] and abs(nx)<=.95 and abs(ny)<=.90 and abs(depth)<=1
 need(v['hidden'] is (not visible),'exact independent original group projected label visibility')
 if not visible:need(v['display']=='none' and v['visibility']=='hidden' and v['dataset']=={},'actual hidden label cannot retain stale anchor/asset/part/shift metadata');return None
 text=parts(d['assetMode'])[d['part']][0];need(v['text']==d['labelText']==text and v['position']=='absolute'and v['pointerEvents']=='none'and v['zIndex']=='1'and v['visibility']=='visible'and v['opacity']=='1'and v['display']!='none'and v['offsetOwner'] is True and v['boxSizing']=='border-box'and v['whiteSpace']=='normal'and v['overflowWrap']=='anywhere'and v['wordBreak']=='normal'and v['transform']=='none','exact native source label text, owner and unclipped noninteractive measured-box styles')
 R=v['rect'];x,y,w,h=(R[k]for k in ('x','y','width','height'));need(finite_rect([x,y,w,h]) and w>0 and h>0 and w<=.8*CW+.04 and h<=CH and cx<=x and cy<=y and x+w<=cx+CW and y+h<=cy+CH,'actual fitted native label border box entirely inside its owning canvas')
 need([x,y,w,h]==[d['labelRect'][k]for k in ('x','y','width','height')],'exact same current source native measured label snapshot')
 if screen:need(x>=0 and y>=0 and x+w<=v['client'][0] and y+h<=v['client'][1],'actual visible screenshot label wholly inside native viewport')
 client=v['labelClient'];scroll=v['labelScroll'];need(len(client)==len(scroll)==2 and all(type(n)is int and n>0 for n in client+scroll)and all(a<=b for a,b in zip(scroll,client))and all(abs(a-(b+2))<=.51 for a,b in zip((w,h),client)),'native measured label content and scroll not clipped; exact integer client and one-pixel borders')
 data=v['dataset'];need(set(data)=={'anchorX','anchorY','sourcePart','sourceAsset','shifted'}and data['sourcePart']==d['part'] and data['sourceAsset']==d['assetMode'] and data['shifted'] in('true','false') and all(type(data[k])is str for k in ('anchorX','anchorY')),'exact native group anchor and current source part/asset/shift metadata')
 ax,ay=float(data['anchorX']),float(data['anchorY']);need(math.isfinite(ax)and math.isfinite(ay)and abs(ax-(X-cx))<=1e-6 and abs(ay-(Y-cy))<=1e-6,'native group anchor independently reprojected; never replace it with fitted label center or a ray-hit surface')
 def px(k):
  n=v[k];need(type(n)is str and n.endswith('px'),'native finite authored pixel style '+k);v0=float(n[:-2]);need(math.isfinite(v0),'native finite authored pixel style '+k);return v0
 need(abs(px('maxWidth')-.8*CW)<=.001,'exact current source measured-border-box width cap')
 ix=min(.5,(CW-w)/2);iy=min(.5,(CH-h)/2);wantX=cx+ax-w/2;wantY=cy+ay-1.1*h;clamp=lambda n,a,z:min(max(n,a),z)
 left=clamp(wantX,cx+ix,cx+CW-w-ix);top=clamp(wantY,cy+iy,cy+CH-h-iy)
 need(abs(x-left)<=.04 and abs(y-top)<=.04 and abs(px('left')-(left-cx))<=.04 and abs(px('top')-(top-cy))<=.04 and data['shifted']==str(left!=wantX or top!=wantY).lower(),'exact independently rederived native source clamp from actual measured positive border-box and original anchor')
 paper,ink=paper_ink(v['theme']);border=(41,39,32)if v['theme']=='light'else(213,196,165);need(rgb(v['background'])==paper and rgb(v['border'])==border,'exact source panel and border palette for visible label')
 same_text_owner(v,text,ink);label_native_ranges(v)
 return (x,y,w,h)
def floating_label_check(root,row,q,a,z,c,expected):
 bounds=floating_label_geometry(q,a,z,c,expected)
 if bounds is None:return None
 v=q['floatingLabelBefore'];x,y,w,h=bounds;text=a['documentary']['partInfo'].split(' · ',1)[0];paper,ink=paper_ink(v['theme'])
 full=Image.open(root/row['full']).convert('RGB');need(full.width>=v['client'][0] and full.height==v['client'][1],'actual full native compositor label image')
 role_verify(full,v,v['theme'],[0,0,full.width,full.height],text)
 # Distributed interior source label paper must be actual pixels; the
 # foreground glyph proof is separate and cannot be replaced by a flat patch.
 pix=[full.getpixel((px,py))for py in range(math.ceil(y+1),math.floor(y+h-1))for px in range(math.ceil(x+1),math.floor(x+w-1))]
 need(pix and sum(color_distance(z,paper)<=4 for z in pix)>=len(pix)*.45,'actual source floating label panel pixels')
 return (x,y,w,h)
def label_pixel_owned(bounds,sx,sy,pixel,theme):
 if bounds is None:return False
 x,y,w,h=bounds
 if not(x<=sx<=x+w and y<=sy<=y+h):return False
 paper,ink=paper_ink(theme);border=(41,39,32)if theme=='light'else(213,196,165)
 edge=min(sx-x,x+w-sx,sy-y,y+h-sy)<=1.25
 def blend(target):
  delta=[b-a for a,b in zip(paper,target)];den=sum(x*x for x in delta);alpha=sum((v-a)*d for v,a,d in zip(pixel,paper,delta))/den
  return -.01<=alpha<=1.01 and max(abs(v-(a+alpha*d))for v,a,d in zip(pixel,paper,delta))<=2
 return any(blend(target)for target in ([ink,border]if edge else[ink]))
def photo_verify(im,row,q,p,d,expected):
 v=q['photo'];path=row['selector'].split('"')[1];need(v['src']==p['origin']+path and v['complete']is True and v['owner']is True and v['padding'] in ('0px','0px 0px')and v['border']=='0px'and v['fit']=='fill','exact native original authored photo owner and fit')
 raw=pathlib.Path('public'+path).read_bytes();src=Image.open(io.BytesIO(raw)).convert('RGB');need(list(src.size)==[v['width'],v['height']],'exact independent source original authored image pixels')
 matches=[i for i in d['ids']if p['requests'][i]['url']==p['origin']+path and p['requests'][i]['type']=='Image'];need(len(matches)==1 and p['bodies'][matches[0]]['sha256']==p['serverBodies'][matches[0]]['sha256']==SHA(raw),'exact same-document original source photo native body')
 rect=q['rect'];clip=row['clip'];scores=[];colors=set()
 for iy in range(1,9):
  for ix in range(1,9):
   sx=rect['x']+rect['width']*ix/9;sy=rect['y']+rect['height']*iy/9;px=math.floor(sx)-clip[0];py=math.floor(sy)-clip[1];X=(clip[0]+px+.5-rect['x'])/rect['width']*src.width;Y=(clip[1]+py+.5-rect['y'])/rect['height']*src.height
   dx=max(1,src.width/rect['width']);dy=max(1,src.height/rect['height']);box=(max(0,math.floor(X-dx/2)),max(0,math.floor(Y-dy/2)),min(src.width,math.ceil(X+dx/2)),min(src.height,math.ceil(Y+dy/2)));pts=list(src.crop(box).getdata());need(pts,'exact positive source projected photo footprint');avg=tuple(sum(v[k]for v in pts)/len(pts)for k in range(3));pixel=im.getpixel((px,py));scores.append(all(min(v[k]for v in pts)-5<=pixel[k]<=max(v[k]for v in pts)+5 for k in range(3))and color_distance(pixel,avg)<=20);colors.add(tuple(round(x/16)for x in avg))
 need(sum(scores)>=52 and len(colors)>=8,'actual distributed original authored photo source pixels, no flat substitute')
 return True

def image_verify(root,row,snap,transport,expected,geometry=None,geometryBefore=None,pair=None,pairGeometry=None):
 im=image_bytes(root,row);a,z=snap[row['nativeBefore']],snap[row['nativeAfter']];unchanged(a,z,'actual captured image no source write')
 need(a['page']==z['page']==row['page']and a['loader']==z['loader']and a['frame']==z['frame']and a['documentToken']==z['documentToken']and a['executionContext']==z['executionContext']and a['theme']==z['theme'] and a['ordinal']<z['ordinal'] and a['scroll']==z['scroll'] and row['originalScroll']==row['restoredScroll'],'current actual compositor document/theme and restored source scroll')
 p,d,ev=doc(transport,a)
 k=row['kind'];q=row.get('detail',{});theme=a['theme']
 if k!='table':
  source_image_owner(q,row['selector']);
  r=q['rect'];need(q['theme']==theme and row['clip']==[max(0,math.floor(r['x'])),max(0,math.floor(r['y'])),math.ceil(r['x']+r['width']),math.ceil(r['y']+r['height'])],'exact native source owner crop enclosure')
 else:
  r=row['actual'];need(r['ownerTag']=='DIV'and 'evga-scroll'in r['ownerClass'].split()and r['ownerConnected']is True and r['ownerTable']in('evga-cov-record-table','evga-cov-summary-table')and r['documentOwner']is True,'exact actual record table scroll owner')
  x,y,w,h=table_row_port(row);rx,ry,rw,rh=r['rowRect'];need(row['clip']==[max(0,math.floor(x)),math.floor(ry),math.ceil(x+w),math.ceil(ry+rh)] and x>=0 and x+w<=a['client'][0] and y-1/32<=ry and ry+rh<=y+h+1/32 and ry>=0 and ry+rh<=a['client'][1],'actual table tile exact owner physical scrollport crop enclosure and native viewport')
 if k=='webgl':
  c=q['camera'];cb=q['cameraBefore'];kind=c['kind'];id=c['rendererCanvas'];camera_check(c,kind);camera_snapshot(cb,a,ev);camera_snapshot(c,z,ev);stable_camera(cb,c)
  need(not any(x['id']==id and a['ordinal']<x['ordinal']<z['ordinal']for x in ev['frames'])and cb['renderOrdinal']==c['renderOrdinal'],'static native screenshot no source draw or clear between pre/post source camera/snapshot')
  need(geometry is not None and geometryBefore is not None and geometry['id']==q['geometry']and geometryBefore['id']==q['geometryBefore']and geometry['id']!=geometryBefore['id']and {k:v for k,v in geometry.items()if k not in('id','ordinal','time')}=={k:v for k,v in geometryBefore.items()if k not in('id','ordinal','time')}and geometry['raw']==a['raw']==z['raw'] and geometryBefore['ordinal']<a['ordinal']<geometry['ordinal']<z['ordinal'] and all(g['documentToken']==a['documentToken']and g['rawUnits']==units(a['raw'])and g['writes']==a['writes']and g['lease']==a['lease']for g in (geometry,geometryBefore)),'exact current pre/post native screenshot geometry source ordinal/identity/raw')
  need(c['context']==a['graphics'][id]['context']==z['graphics'][id]['context'],'actual source image same owned native context')
  ev=doc(transport,a)[2];frames=[x for x in ev['frames']if x['id']==id and x['kind']=='clear'and x['ordinal']<=z['ordinal']];need(frames and frames[-1]['context']==c['context']and equal_numeric(frames[-1]['color'],expected['matte'][theme],2e-7),'actual image latest native source clear/matte');draws=[x for x in ev['frames']if x['id']==id and x['kind']=='draw'and frames[-1]['ordinal']<x['ordinal']<=z['ordinal']];need(draws and draws[-1]['ordinal']==c['renderOrdinal']and draws[-1]['context']==c['context']and draws[-1]['bound']['scene']==c['scene']and draws[-1]['bound']['camera']==c['camera']and equal_numeric(draws[-1]['bound']['matrix'],c['matrix'])and equal_numeric(draws[-1]['bound']['projection'],c['projection'])and draws[-1]['actual']==c['backing']and draws[-1]['raw']==a['raw']and draws[-1]['writes']==a['writes']and draws[-1]['lease']==a['lease']and current_frame_rect(draws[-1],c),'exact latest source-owned native draw/current scene camera context viewport backing raw and lease')
  palette=(232,223,206)if theme=='light'else(48,47,45);pixels=im.getdata();matte=sum(max(abs(x-y)for x,y in zip(s,palette))<=4 for s in pixels);distinct=len({s for s in pixels});need(distinct>40,'actual visible native model nonflat geometry; matte support derived from exact reciprocal ray misses below')
  need(geometry is not None and geometry['scene']==c['scene']and geometry['context']==c['context'],'actual image same independently verified source scene')
  if kind=='desk':
   texture_roster(geometry,expected);texture_roster(geometryBefore,expected)
   tex=[m['texture']for m in geometry['meshes']if m.get('texture')is not None];need(len(tex)==88 and len({t['texture']for t in tex})==88 and len({t['call']['ordinal']for t in tex})==88,'exact unique source mesh texture and actual text call roster')
   cs=read(pathlib.Path(root).parent/'scan.json');site=next(x for x in cs if x['phase']=='trayLabel');need(any(p['requests'][i]['url']==p['origin']+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'actual tray label painter exact same observed compiled document module body')
   for t in tex:
    call=t['call'];need(call['documentToken']==a['documentToken'] and type(call['ordinal'])is int and 0<call['ordinal']<a['ordinal']and type(call['time'])in(int,float)and math.isfinite(call['time'])and call['time']<=a['time'],'actual source texture current document and pre-image chronology');source_stack(call['stack'],cs,'trayLabel','desk',p['origin'])
   if row['name'].endswith('-cards')and a['client'][0]>=1000:need(texture_projected(im,row['clip'],c,geometry,expected),'actual projected full desktop source label texture roster')
  elif c['asset']=='history':need(history_texture_projected(im,row['clip'],c,geometry,expected),'actual original installed no embedded image textures')

  distributed={};background={};clip=row['clip'];other,other_theme=exact_pair_image(root,row,pair,geometry,pairGeometry,snap);near=[];label=floating_label_check(root,row,q,a,z,c,expected);covered=0;glass=[]
  for i in range(12):
   for j in range(12):
    X=min(im.width-1,max(0,int((i+.5)*im.width/12)));Y=min(im.height-1,max(0,int((j+.5)*im.height/12)));p=im.getpixel((X,Y));sx=X+clip[0]+.5;sy=Y+clip[1]+.5;group=(i//4,j//4)
    if label_pixel_owned(label,sx,sy,p,theme):covered+=1;continue
    hit=nearest(c,geometry,sx,sy);nonmatte=max(abs(x-y)for x,y in zip(p,palette))>=12
    if hit:
     mesh=geometry['meshes'][hit['mesh']]
     if mesh['glazing'] is True:
      # Original clear inspection surfaces are deliberately translucent.
      # Exterior-only glass is not counted as an opaque source foreground
      # or a true background miss. Exact underlying source nearest ray
      # determines whether an opaque model body should still be visible.
      need(kind=='documentary'and mesh['transparent']is True and mesh['materialName']in('Transparent inspection enclosure','Clear cabinet glazing')and min(abs(mesh['opacity']-x)for x in(.11,.15))<1e-7,'exact admitted original source glazing material')
      below=nearest(c,geometry,sx,sy,documentary=True)
      if below is None:
       glass.append((mesh,X,Y,p));continue
      mesh=geometry['meshes'][below['mesh']]
     a1,a2=distributed.get(group,(0,0));distributed[group]=(a1+1,a2+nonmatte)
     if not nonmatte:near.append((group,mesh,X,Y,p))
    else:
     a1,a2=background.get(group,(0,0));background[group]=(a1+1,a2+(not nonmatte))
  need(covered<=24,'finite native source floating label cannot replace model image geometry')
  # Actual theme difference on glass-only reciprocal rays can legitimately
  # be near the matte: source is 11/15%-opacity clear glazing, not an opaque
  # case. Verify bounded paired matte response separately. Never credit
  # those rays as opaque model or empty model-free background.
  for mesh,X,Y,p in glass:
   there=other.getpixel((X,Y));back=matte_palette(other_theme)
   L,D=(p,there)if theme=='light'else(there,p)
   need(color_distance(p,palette)<=110 and color_distance(there,back)<=110 and sum(L)>sum(D),'actual clear-only source rays retain bounded separate theme-dependent transmission')
  def sufficient():
   n=sum(x[0]for x in distributed.values());return n>=8 and sum(x[1]for x in distributed.values())>=.8*n and all(y>=.6*x for x,y in distributed.values()if x>=2)
  if not sufficient():
   for group,mesh,X,Y,p in near:
    # Only independently verified opaque source material, not arbitrary
    # unknown colors, may match a matte in one theme and be proven in the
    # exact same geometry/pixel of the opposite theme.
    if mesh['transparent'] is False and re.fullmatch(r'[0-9a-f]{6}',mesh['material']or'') and color_distance(other.getpixel((X,Y)),matte_palette(other_theme))>=12 and color_distance(p,other.getpixel((X,Y)))<=4:
     a1,a2=distributed[group];distributed[group]=(a1,a2+1)
  need(sufficient(),'distributed actual opaque model foreground across independent source geometry')
  miss=sum(x[0]for x in background.values());bgood=sum(x[1]for x in background.values())
  if miss:need(bgood>=math.ceil(.6*miss)and all(y>=math.ceil(.5*x)for x,y in background.values()if x>=2),'actual source matte at independent reciprocal background misses and distributed tiles')
 elif k=='photo':
  photo_verify(im,row,q,p,d,expected)
 elif k=='file':
  need(q['input']['id']=='evga-cov-file'and q['input']['type']=='file'and q['input']['tag']=='INPUT'and contains([q['rect'][k]for k in ('x','y','width','height')],q['input']['rect'],1),'actual complete native contained chooser image')
 return im
def verify_preassert(pre,images):
 need(pre and all(x.get('bbox')for x in pre),'complete retained preassert native source bounds')
 for image in images:
  if image['kind']=='table':
   name=image['name'].rsplit('-',1)[0];q=[x for x in pre if x['name']==name and x['page']==image['page']]
   need(len(q)==1 and q[0]['owner']['tag']=='TR','exact retained native table row preassert')
   r=q[0]['bbox'];a=image['actual']['rowRect'];need(r['y']==a[1]and r['height']==a[3]and r['y']>=0 and r['y']+r['height']<=q[0]['owner']['client'][1],'exact visible native table row preassert before tile')
  else:
   q=[x for x in pre if x['name']==image['name']and x['page']==image['page']];need(len(q)==1,'exact unique native image preassert')
   q=q[0];r=q['bbox'];o=q['owner'];a=image['detail']['rect'];need(o['owner']is True and o['id']==image['detail']['id']and o['tag']==image['detail']['tag']and r=={k:a[k]for k in ('x','y','width','height')}and o['rect']==r and r['x']>=0 and r['y']>=0 and r['x']+r['width']<=o['client'][0]and r['y']+r['height']<=o['client'][1],'actual exact original native preassert owner/rectangle before screenshot')
 return True
def compiled_graph_receipt(a,b):
 graph=read(a/'route-graph.json');need(graph==read(b/'route-graph.json') and graph['entry']==ENTRY,'exact independently rebuilt current route-rooted graph')
 files=graph['files'];reachable={ENTRY};todo=[ENTRY]
 while todo:
  parent=todo.pop()
  for e in files[parent]['edges']:
   need(e['parent']==parent and e['path']in files,'exact route graph parent edge')
   if e['path']not in reachable:reachable.add(e['path']);todo.append(e['path'])
 need(reachable==set(files),'exact finite route graph transitive closure')
 expected={p for p in files if p==ENTRY or re.search(r'\.m?js$',p)}
 raw=read(a/'raw-manifest.json');need(raw==read(b/'raw-manifest.json')and len(raw)==len(expected)==len({r['file']for r in raw}) and {r['file']for r in raw}==expected,'complete exact emitted route and ESM raw manifest')
 want={'raw/'+p.lstrip('/')for p in expected}
 for root in (a,b):
  observed={p.relative_to(root).as_posix()for p in (root/'raw').rglob('*')if p.is_file()}
  need(observed==want,'no extra/unretained route-rooted raw code path')
 own=[]
 for r in raw:
  p=r['file'];need(r['raw']=='raw/'+p.lstrip('/') and not any(x in ('','.','..')for x in p.lstrip('/').split('/')),'exact safe retained source graph path')
  body=(a/r['raw']).read_bytes();need(body==(b/r['raw']).read_bytes() and (len(body),SHA(body))==(r['bytes'],r['sha256'])==(files[p]['bytes'],files[p]['sha256']),'exact finite raw route/code bytes against independent build')
  if not p.startswith('/_astro/')or not re.search(r'\.m?js$',p):continue
  text=body.decode('utf-8')
  marker=[name for name,tokens in [('documentary',('legacy visual poses can be previewed.','Original metric GLB loaded')),('desk',('Detached fictional surface index base','Matched locus ring')),('state',('Saved fictional coverage revision','evg810-fictional-coverage-report-')),('vendor',('THREE.GLTFLoader:','is missing URI and bufferView'))]if all(t in text for t in tokens)]
  if marker:own.append({**r,'classes':marker})
 candidates=read(a/'candidate-manifest.json');need(candidates==read(b/'candidate-manifest.json') and candidates==own and candidates,'independently derived exact finite candidate classification')
 diag=read(a/'candidate-ast.json');need(diag==read(b/'candidate-ast.json') and [{k:v for k,v in d.items()if k not in ('candidates','error')}for d in diag]==candidates and all(d['error']is None and isinstance(d['candidates'],list)for d in diag),'exact separate pre-site source AST diagnostic')
 need(read(a/'retention-status.json')==read(b/'retention-status.json')=={'stage':'accepted','error':None},'strict structural scan acceptance, not diagnostic-only retention')
 return {r['file']:r for r in diag}
def compiled_receipt(root,fresh,sites):
 a=pathlib.Path(root)/'compiled';b=pathlib.Path(fresh)/'compiled';diag=compiled_graph_receipt(a,b);rows=read(a/'manifest.json');need(rows==read(b/'manifest.json'),'exact independent emitted AST diagnostic manifest')
 expected={q['file']:(q['bytes'],q['sha256'])for q in sites};need(set(expected)=={r['file']for r in rows} and len(rows)==len(expected)and set(expected)<=set(diag)and all(not diag[f]['candidates']for f in set(diag)-set(expected)),'exact separate site-bearing file roster and no diagnostic-only action ray')
 for r in rows:
  name=r['name'];need(r['candidates']==diag[r['file']]['candidates'],'exact pre-site native ray AST diagnostic retained');need(r['file']=='/_astro/'+name and '/'not in name and '..'not in name,'exact flat compiled source name');raw=(a/name).read_bytes();need(raw==(b/name).read_bytes()==(a/diag[r['file']]['raw']).read_bytes()and (len(raw),SHA(raw))==expected[r['file']]==(r['bytes'],r['sha256']),'exact actual retained compiled bytes')
  declared=[{k:v for k,v in q.items()if k not in('bytes','sha256')}for q in sites if q['file']==r['file']];need(r['accepted']==declared,'exact compiled accepted structural site roster')
  accepted=[q for q in declared if q['phase']=='ray'];need(len(r['candidates'])==len(accepted),'no extra source action ray candidate')
  for q in accepted:
   hits=[x for x in r['candidates']if x['line']==q['line']and x['column']==q['column']and x['call']==q['call']and x['recognized']is q['recursive']and x['ownerArgument']==q['owners'] and x['glazingArgument']==q['glazing'] and x['argumentCount']==(3 if q['recursive']else 2)]
   need(len(hits)==1 and hits[0]['parent']=='CallExpression'and hits[0]['functionBytes']==q['functionBytes']and hits[0]['functionSha256']==q['functionSha256'],'exact native compiled actual ray AST/owner')
 return True
HIST_V2_COMMIT='4422a50d0de6666bc3da92452a86af9697d08d75';HIST_V2_TREE='f85ec5aa95f2b0c997fc4d1d9e85c99107cfc937'
HIST_V3_COMMIT='37383bab8be356a55c9f771537616778833cdc98';HIST_V3_TREE='911691d346a35841a75cc265e9b97faca4085306'
HIST_V3_PINS_SHA='79fc0374891ef163315df490204fc30ce5e039744228f5aa75a0fe99d5b0997a'
HIST_SOURCE_DELTA={'docs/equipment-development/08-07-review.md': {'old': {'git': 'bc62552adbaa85c49cf8481fe11b709c97b02dbf', 'bytes': 9001, 'sha256': '04253bbdfd31df0e2a8e0cee7491d189d22e1df699c5dd2a9c257f34fda34580'}, 'new': {'git': '55fadb8ec22358205d27e9b7666173eaa900b897', 'bytes': 9847, 'sha256': '656740b56fbe37eefc105dc65ffbc859f5a7a88815aac49b96ab9a23ccac5e53'}}, 'src/pages/simulations/equipment/08-07/review.astro': {'old': {'git': '636bdf321a4860cfd00b295c16cb0a96bae9317e', 'bytes': 18103, 'sha256': '6d058269dda21bd416188faa6f1c7cda327c259ad9ccc83eb75fbaeee01a4444'}, 'new': {'git': '72fed65e861661c10f380b8d8ce04b6dab320ece', 'bytes': 18103, 'sha256': 'e30d36355d88633f4c9346ced128f3e3f61e0ffc8a2df4cf785d108651d886cb'}}, 'tests/equipment-08-07-review-geometry.test.mjs': {'old': {'git': 'd16a28071350c0ee99f597ddfa1e5c281c643304', 'bytes': 19261, 'sha256': '5fa1158a1349220c83e7fe3fd615715c2c18736185b6333fd297a47605402199'}, 'new': {'git': 'feecef2a469937669658933c054499af38f93dd3', 'bytes': 21169, 'sha256': '96cf90cd093d7aaa13ec2d2490868e4ee3aed7e5c7e5b7107e52649e7ce3e7ce'}}}
def historical_map_caption_transform(raw):
 # Independently derive only two exact source map static HTML spans.
 # The original exact emitted source body is retained in both official
 # historical runs; no generated JS or scientific values are changed.
 text=raw.decode('utf8')
 for face in ('A','B'):
  marker='id="evga-cov-map-'+face+'"'
  need(text.count(marker)==1,'exact historical map static source owner')
  start=text.index(marker);end=text.index('</svg>',start)+6
  old=text[start:end]
  need(old.count('viewBox="0 0 320 300"')==old.count('height="300"')==old.count('y="285"')==1 and 'Locus ID / integer score' in old and 'id="evga-cov-grid-'+face+'"' in old,'exact old static source map paper/caption geometry')
  new=old.replace('viewBox="0 0 320 300"','viewBox="0 0 320 320"').replace('height="300"','height="320"').replace('y="285"','y="305"')
  text=text[:start]+new+text[end:]
 return text.encode('utf8')
def historical_source_receipt(z,current):
 current=pathlib.Path(current);raw=z.read('source-pins.json');need(SHA(raw)==HIST_V3_PINS_SHA,'exact old V3 frozen source pin bytes')
 old=json.loads(raw);fresh=read(current/'source-pins.json');need(len(old)==len(fresh)==72 and [q['path']for q in old]==[q['path']for q in fresh],'same exact old/new ordered source pin roster')
 for a,b in zip(old,fresh):
  p=a['path'];expected=copy.deepcopy(a)
  if p in HIST_SOURCE_DELTA:
   d=HIST_SOURCE_DELTA[p];need({k:a[k]for k in d['old']}==d['old'],'exact prior source caption delta old pin');expected.update(d['new'])
  need(b==expected,'exact source V4 only three pinned caption/test/doc deltas')
 entry='compiled/raw/'+ENTRY.lstrip('/');old_html=z.read(entry);new_html=(current/entry).read_bytes()
 need(SHA(old_html)=='866369c72b42ccb70b53eff71e1c01f405ee5b39f4a41e773dff84b795e59ad6' and historical_map_caption_transform(old_html)==new_html,'exact independently rederived source V4 two-caption emitted HTML delta')
 need(all(z.read(x)==(current/x).read_bytes()for x in z.namelist()if x.startswith('compiled/raw/')and x!=entry),'every other independently rebuilt compiled historical raw source body unchanged')
 graph=read(current/'graph.json');need(graph==read(current/'compiled'/'route-graph.json')and graph['files'][ENTRY]['bytes']==len(new_html) and graph['files'][ENTRY]['sha256']==SHA(new_html),'exact independently rebuilt current source route graph and transformed HTML body')
 normalized=copy.deepcopy(graph);normalized['files'][ENTRY].update(bytes=len(old_html),sha256=SHA(old_html))
 return normalized
def prior_history(root,current):
 root=pathlib.Path(root);current=pathlib.Path(current)
 need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json','normal.zip','strict.zip'},'exact retained first official historical root')
 r=read(root/'run.json');need(r['id']==PRIOR_RUN and r['head_sha']==PRIOR_HEAD and r['head_branch']==PRIOR_BRANCH and r['event']=='push'and r['status']=='completed'and r['conclusion']=='failure'and r['run_attempt']==1,'exact historical first natural failed run')
 j=read(root/'jobs.json');jobs=j['jobs'];need(j['total_count']==len(jobs)==14 and len({q['id']for q in jobs})==14 and {q['name']for q in jobs}=={'strict-union',*['capture ('+c+')'for c in CASES]} and all(q['run_id']==PRIOR_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR_HEAD and q['head_branch']==PRIOR_BRANCH and q['status']=='completed'and q['conclusion']=='failure'for q in jobs),'all thirteen capture and strict exact official prior RED')
 normal=lambda rows:SHA(json.dumps(sorted(rows,key=lambda q:q['name']),sort_keys=True,separators=(',',':')).encode())
 rows=[dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:t[k]for k in ('name','status','conclusion')}for t in q['steps']])for q in jobs]
 need(normal(rows)==PRIOR_ROSTER['jobs'],'exact prior jobs and step identities/statuses')
 a=read(root/'artifacts.json');ar=a['artifacts'];need(a['total_count']==len(ar)==14 and len({q['id']for q in ar})==14 and {q['name']for q in ar}=={'evg-0807-strict-union',*['evg-0807-'+c for c in CASES]},'exact prior fourteen official artifacts')
 need(normal([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in ar])==PRIOR_ROSTER['artifacts'],'exact prior artifact IDs, names, lengths and official digests')
 direct='/equipment/08-07/evg810.glb';history='/simulations/crystal-palace/working-models/08-07.glb.gz'
 glbs={direct:('direct',1155392,'f69261644aba539cd74955e4552a8208ced2e41dee8b2666d2290aabb608c29e',26566),history:('history',128077,'0648ba1bfbe0adfb65b13c0e9ec484b684076a8f013d4317a36ada6c1eda4e13',26750)}
 parent='/_astro/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js'
 for name in ('normal','strict'):
  b=(root/(name+'.zip')).read_bytes();v=PRIOR_ROSTER['archives'][name];need((len(b),SHA(b))==(v['bytes'],v['sha256']),'exact prior official '+name+' raw bytes')
  with zipfile.ZipFile(io.BytesIO(b))as z:
   n=z.namelist();need(len(n)==len(set(n))and set(n)==set(v['members'])and z.testzip()is None and all(not x.startswith('/')and '..'not in pathlib.PurePosixPath(x).parts for x in n),'exact original prior archive members and CRC')
   need(all(SHA(z.read(q))==v['members'][q]for q in n),'every exact retained prior member digest')
   need(z.read('built-index.json')==b'' and not any(q.startswith('browser/')for q in n),'historical graph failure empty index; no native browser result')
   if name=='normal':
    line=json.loads(z.read('lineage.json'));need(line['base']==BASE and line['baseTree']==BASE_TREE and line['previousSourceCommit']==HIST_V2_COMMIT and line['previousSourceTree']==HIST_V2_TREE and line['sourceCommit']==HIST_V3_COMMIT and line['sourceTree']==HIST_V3_TREE and line['qa']==PRIOR_HEAD and line['qaTree']==PRIOR_TREE,'exact immutable historical source and failed QA')
    natural=json.loads(z.read('first-natural-event.json'));need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':PRIOR_HEAD,'ref':'refs/heads/'+PRIOR_BRANCH},'exact prior first natural push')
    run=json.loads(z.read('runner.json'));need(run['QA_CASE']=='normal'and run['GITHUB_RUN_ID']==str(PRIOR_RUN)and run['GITHUB_SHA']==PRIOR_HEAD and run['GITHUB_RUN_ATTEMPT']=='1'and run['GITHUB_REF']=='refs/heads/'+PRIOR_BRANCH,'exact prior runner identity')
    inv=json.loads(z.read('artifact-inventory.json'));need(inv['runner']==run and inv['files']=={q:{'bytes':len(z.read(q)),'sha256':SHA(z.read(q))}for q in n if q!='artifact-inventory.json'},'exact historical prebrowser inventory')
    for version in ('22','24'):
     for file,count in [('source'+version+'.tap',64),('original'+version+'.tap',4)]:
      tap=z.read(file).decode();need(re.search(r'^# tests '+str(count)+r'$',tap,re.M)and re.search(r'^# pass '+str(count)+r'$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M),'exact historical dual source64 and legacy4 tests passed before missing GLB graph edge')
    need(z.read('expected22.json')==z.read('expected24.json')==(current/'expected24.json').read_bytes(),'unchanged dual exact independent geometry after source caption-only correction')
    old=json.loads(z.read('graph.json'));fresh=historical_source_receipt(z,current);need(old['entry']==fresh['entry']==ENTRY and len(old['files'])==39 and set(fresh['files'])==set(old['files'])|set(glbs) and not set(old['files'])&set(glbs),'exact only two missing original donor closure members now restored, after proved caption-only route normalization')
    proof='compiled/raw'+parent;need(z.read(proof)==(current/proof).read_bytes() and (len(z.read(proof)),SHA(z.read(proof)))==(66894,'4b43e73087748d91e298d192eaa11622505c8518728608ead26bd128c580b218'),'exact prior and independently compiled current source body unchanged')
    need(old==json.loads(z.read('compiled/route-graph.json')),'exact prior separately retained route graph identity; current graph already normalized after exact caption transform')
    reduced=copy.deepcopy(fresh)
    for path,(key,size,digest,registryCol) in glbs.items():
     leaf=reduced['files'].pop(path);need(leaf==dict(bytes=size,sha256=digest,edges=[]),'exact original source donor bytes and no extra dependency')
     edge=dict(raw=path,kind='explicit-loader',loaderMethod='fetch',assetKey=key,registrySha256=digest,line=0,column=37255,callStartLine=0,callStartColumn=37249,callEndLine=0,callEndColumn=37261,registryLine=0,registryColumn=registryCol,functionSha256='5f7ce3334ea91e4552126f9111b198cf8a5050596cfaf8f016724b44499ce12c',parent=parent,path=path,url=path)
     edges=reduced['files'][parent]['edges'];need(edges.count(edge)==1,'exact sole prior retained compiled native indexed Fetch source edge');edges.remove(edge)
    need(reduced==old,'all unchanged prior dependency edges retained, exact delta only both source-owned original donor fetch leaves')
 return dict(PRIOR_MARK)

PRIOR2_RUN=53092064045
PRIOR2_HEAD='f9fdd505ac91f39e3520fff6a565975bdbc4da7d'
PRIOR2_BRANCH='equipment/qa-08-07-evg810-second-source-v3'
PRIOR2_TREE='da2067621317a1cd8417a022cc95b0ab621f767a'
PRIOR2_FAILED={'normal','visual','narrow_320','narrow_390','narrow_768'}
PRIOR2_ROSTER={'jobs': 'c1bb3efc347076b0ea3620015af358c7cb3a0acedf23075207220a881a5d4fcb', 'artifacts': '2ba583e13bc5a356122b443089c784c6445a27fb7f849dbfa480da0069c87068', 'archives': {'normal': {'bytes': 27451012, 'sha256': '7f30de2091dd69ca96a753bfe4382b1bbd965682d33d7c3420a64fc09838d05b', 'members': {'artifact-inventory.json': '016cac3d995ac03b13c45ea15aefd8c7c24a5c7ae264cfb0965bc2cf49d84e0d', 'browser-selftest.json': '9ef8629bd4816884b7308d8345dc4f3aeea82a8efc7072d89723e22a70000caa', 'browser.log': 'c670ec9d141bd192f78773001024ed1d20c7c274bed47805bd5651b7e06580c8', 'browser/actions.json': '0d5401c8af5456baa8f4c97b83e7957f88a1028e5f2db7ebff9576b22dc76121', 'browser/downloads.json': 'ce13bb7e1d23100933e3303be2772468b412cfee266308411d20c65b0c8b4c51', 'browser/failure-cleanup.json': 'e0b365ba7eb526073027c961c0f8902a8d7e940d10cab86f132a0a01e53e512f', 'browser/files.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/focus-controls.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/geometry.json': 'e6ca72f7039c34c717e387274c5e1c086f97304089a71c534095eba2cb7733b2', 'browser/images.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/layout.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/normal-report.bin': '0de4c849988f69d3db221d206787fc3f9aab5d20e3f6e7cc2c323940340689d6', 'browser/normal-state.bin': 'bb32e1293c361a1c3a1bc277e7085c133ad8c69b3486d7b35b48bba7a85f08a8', 'browser/preassert.json': '8e0a54cbd159e3c7a59419357c39bed529ac18b1730cbeeef2342326f3bf802d', 'browser/rays.json': '312bb6b90cb39541ebcaa26be5105e77997202a66d7cecd51d37cd7faa66ba58', 'browser/roles.json': '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570', 'browser/snapshots.json': '14fdbe303b741d804354339d2e239a4113c855f958a3e6017662fbe396b0c09c', 'browser/status.json': 'd462d264c4170c44fecd7f6ced52a3e5d789deafb92586e6c0f1a10bc3a3a8af', 'browser/transport.json': '322f99611f5d66d082d897a3f8a01eb83e0e838109f8c1414ba875dfee6a9185', 'build.log': '0d9ae7338002277c71ad2fe440f861e97eede8e4ded9c7a5fecab8adcb95e872', 'built-index.json': 'b7d6a68b0527f1144e9d16128ab7c4d3f732fd6e17d0216ca448c64fbd068d74', 'chrome.txt': '1b760db0cb2585be77acb82d52f9d56bd22b3afdf9b91ba7532aa3bbc724b71f', 'compiled/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/candidate-ast.json': 'd6d4947a10aa2aed6913e13ac248b9cd2f18c102669a05d46a881e14a70c85dd', 'compiled/candidate-manifest.json': 'd8d61e9d625d17657b80e873240d0e36fe11db82d1a5c679dc92f711aad4d7e2', 'compiled/manifest.json': 'e73771bf67dd55e2b7cc5fbd81d2f7a446f88d1abe96dd5b896321c7c2e7f256', 'compiled/raw-manifest.json': 'a8df41b46d1b8bee41c68b522884de08289bff0f91d03d97144a1a0259e35f57', 'compiled/raw/_astro/BufferGeometryUtils.C2ZuqmFE.js': '842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756', 'compiled/raw/_astro/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/raw/_astro/OrbitControls.CvX0IEyR.js': 'd20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367', 'compiled/raw/_astro/SiteSearch.CyoqXoau.js': 'b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2', 'compiled/raw/_astro/client.BpK0GUeu.js': '50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10', 'compiled/raw/_astro/hooks.module.Dtm_W4Ov.js': '017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703', 'compiled/raw/_astro/jsxRuntime.module.DyQSt29u.js': '898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089', 'compiled/raw/_astro/preact.module.D9mvYqus.js': 'ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3', 'compiled/raw/_astro/preload-helper.BlTxHScW.js': '1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b', 'compiled/raw/_astro/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js': '4b43e73087748d91e298d192eaa11622505c8518728608ead26bd128c580b218', 'compiled/raw/_astro/signals.module.B3kLpxlL.js': 'fe6b61f48267a414ecdde88131c89cfc708b0c684c2fdb84b547061e97b259fd', 'compiled/raw/_astro/three.core.NlUKceL7.js': '892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d', 'compiled/raw/_astro/three.module.CPZQEbcc.js': '4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef', 'compiled/raw/scripts/theme.js': 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9', 'compiled/raw/scripts/viewer-theme.js': 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6', 'compiled/raw/simulations/equipment/08-07/review/index.html': '866369c72b42ccb70b53eff71e1c01f405ee5b39f4a41e773dff84b795e59ad6', 'compiled/retention-status.json': 'b8ade906d6e6e547438748a06f802a6cf4869916d1644cda41dc693858e8c506', 'compiled/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js': '4b43e73087748d91e298d192eaa11622505c8518728608ead26bd128c580b218', 'compiled/route-graph.json': '39bf7deee50c2b7785d9e45cfa9b45b73bb40df443c45e1cda8b6a6c2338294d', 'expected22.json': '942ab3226db723aee8657002db13365149d9cef00820c57d771677550636592a', 'expected24.json': '942ab3226db723aee8657002db13365149d9cef00820c57d771677550636592a', 'first-natural-event.json': '00b54b9db5f2328e98438bf82864724bd7344dd81c9caa250bf37a37625da825', 'graph.json': 'a1d78d4fe0e0db3c267e41c75702cb587098ac849f91b53556008832345e6640', 'lineage.json': 'dc812211ec687e70c48e2a590917269b8df969a2cd8624e19c5e20b956a4a4de', 'minifier-fixture.json': 'd2447c2a9830bae2d6382e7249265f0b07e5a8a407da0f7973a1d17d5ed3b3f2', 'node22.txt': 'bf858723f13b5c583ba79ce46e4812e300122960b425a935d7facd7d95eb4d7a', 'node24.txt': 'b97641592daa193e7ff61a44969dabe6aeff702ee4a0e12ca0c53760af079466', 'original22.tap': '030e642188d0305591e4badc434703afd2151ea2b41c700ee3d287eadcdff11a', 'original24.tap': '9aa26d41afa8c22f434578d05f496f74ccefd66245d9ef48e1a76111f59255f2', 'prior-verified.json': 'b7ee594927ef4efe7d7d58b9020d2089d226bf8811c0852d1dc02cb83c2b6def', 'prior/artifacts.json': '0ea51f42500f2dbfbe5b495237b07e924aef97fac4cce29ed5a09ab19eccc525', 'prior/jobs.json': '5ec9326305b120af0339bf53aab792137d13c50f91745b2e81a847a9d7b89aed', 'prior/normal.zip': 'd0e90f543be9b84bbda074f6083f7789d7283f43f6e81b8a9128cb88f7f5ef14', 'prior/run.json': 'a805de196faa3042c0bb1f9e577f1f441614a8713428b24279ffed5a0e314a20', 'prior/strict.zip': '79d0216f5069a35ab6bb552b35ac5bcb410946cc4426601795276bc8ea515763', 'ray-selftest.txt': '2c9010dd34ae2001e7eb5ec62a84f06fe62aadb6edd46f5511efaadf45c7ca17', 'runner.json': 'e2a987006ef3177ec47984cad54004766d2b761b19182612b14fe1b031500562', 'scan.json': '0ed5b5d4628a970fffb88e142bd58d84ae0c26ff985ea8de5d9d0e4e85f38620', 'scan22-selftest.json': '3a4e8cf8e22e5393c4efe53744d4ef56f38f5893f3e317765771200af597c572', 'scan24-selftest.json': '3a4e8cf8e22e5393c4efe53744d4ef56f38f5893f3e317765771200af597c572', 'source-pins.json': '79fc0374891ef163315df490204fc30ce5e039744228f5aa75a0fe99d5b0997a', 'source22.tap': '9f848e35d8d159609d1f2c60f4912c6191d256bdfcbb9f5cd8ffde36b44f1da2', 'source24.tap': 'a217a94a5817a42fb511a4f674d91e25089803a32682e5669e4720655b79a899', 'union-selftest.json': 'f00858f0499a1f13238f2154830aef40b84a7c614cb13cfb4928aba15875e410'}}, 'strict': {'bytes': 10794375, 'sha256': '676b08214729817397a1a536f761818cec38aa8696daf1de8fa125a319ec48bd', 'members': {'build.log': '039af14a4f631085bb5938f4525a92ec2dac38149854b0b7b47513a272ace6de', 'built-index.json': 'b7d6a68b0527f1144e9d16128ab7c4d3f732fd6e17d0216ca448c64fbd068d74', 'compiled/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/candidate-ast.json': 'd6d4947a10aa2aed6913e13ac248b9cd2f18c102669a05d46a881e14a70c85dd', 'compiled/candidate-manifest.json': 'd8d61e9d625d17657b80e873240d0e36fe11db82d1a5c679dc92f711aad4d7e2', 'compiled/manifest.json': 'e73771bf67dd55e2b7cc5fbd81d2f7a446f88d1abe96dd5b896321c7c2e7f256', 'compiled/raw-manifest.json': 'a8df41b46d1b8bee41c68b522884de08289bff0f91d03d97144a1a0259e35f57', 'compiled/raw/_astro/BufferGeometryUtils.C2ZuqmFE.js': '842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756', 'compiled/raw/_astro/GLTFLoader.DEQ_xH2x.js': '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61', 'compiled/raw/_astro/OrbitControls.CvX0IEyR.js': 'd20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367', 'compiled/raw/_astro/SiteSearch.CyoqXoau.js': 'b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2', 'compiled/raw/_astro/client.BpK0GUeu.js': '50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10', 'compiled/raw/_astro/hooks.module.Dtm_W4Ov.js': '017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703', 'compiled/raw/_astro/jsxRuntime.module.DyQSt29u.js': '898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089', 'compiled/raw/_astro/preact.module.D9mvYqus.js': 'ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3', 'compiled/raw/_astro/preload-helper.BlTxHScW.js': '1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b', 'compiled/raw/_astro/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js': '4b43e73087748d91e298d192eaa11622505c8518728608ead26bd128c580b218', 'compiled/raw/_astro/signals.module.B3kLpxlL.js': 'fe6b61f48267a414ecdde88131c89cfc708b0c684c2fdb84b547061e97b259fd', 'compiled/raw/_astro/three.core.NlUKceL7.js': '892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d', 'compiled/raw/_astro/three.module.CPZQEbcc.js': '4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef', 'compiled/raw/scripts/theme.js': 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9', 'compiled/raw/scripts/viewer-theme.js': 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6', 'compiled/raw/simulations/equipment/08-07/review/index.html': '866369c72b42ccb70b53eff71e1c01f405ee5b39f4a41e773dff84b795e59ad6', 'compiled/retention-status.json': 'b8ade906d6e6e547438748a06f802a6cf4869916d1644cda41dc693858e8c506', 'compiled/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js': '4b43e73087748d91e298d192eaa11622505c8518728608ead26bd128c580b218', 'compiled/route-graph.json': '39bf7deee50c2b7785d9e45cfa9b45b73bb40df443c45e1cda8b6a6c2338294d', 'expected24.json': '942ab3226db723aee8657002db13365149d9cef00820c57d771677550636592a', 'graph.json': 'a1d78d4fe0e0db3c267e41c75702cb587098ac849f91b53556008832345e6640', 'jobs.json': 'c04170ec879cd52be93943ae133529502271789769112a3bfcccaec92fe20896', 'lineage.json': 'dc812211ec687e70c48e2a590917269b8df969a2cd8624e19c5e20b956a4a4de', 'minifier-fixture.json': 'd2447c2a9830bae2d6382e7249265f0b07e5a8a407da0f7973a1d17d5ed3b3f2', 'prior/artifacts.json': '0ea51f42500f2dbfbe5b495237b07e924aef97fac4cce29ed5a09ab19eccc525', 'prior/jobs.json': '5ec9326305b120af0339bf53aab792137d13c50f91745b2e81a847a9d7b89aed', 'prior/normal.zip': 'd0e90f543be9b84bbda074f6083f7789d7283f43f6e81b8a9128cb88f7f5ef14', 'prior/run.json': 'a805de196faa3042c0bb1f9e577f1f441614a8713428b24279ffed5a0e314a20', 'prior/strict.zip': '79d0216f5069a35ab6bb552b35ac5bcb410946cc4426601795276bc8ea515763', 'scan.json': '0ed5b5d4628a970fffb88e142bd58d84ae0c26ff985ea8de5d9d0e4e85f38620', 'source-pins.json': '79fc0374891ef163315df490204fc30ce5e039744228f5aa75a0fe99d5b0997a', 'union.json': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'}}}}
PRIOR2_MARK={'run':PRIOR2_RUN,'head':PRIOR2_HEAD,'conclusion':'failure','captureGreen':8,'captureRed':5,'strict':'failure'}
def prior2_history(root,current):
 root=pathlib.Path(root);current=pathlib.Path(current)
 need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json','normal.zip','strict.zip'},'exact second historical root')
 r=read(root/'run.json');need(r['id']==PRIOR2_RUN and r['head_sha']==PRIOR2_HEAD and r['head_branch']==PRIOR2_BRANCH and r['event']=='push' and r['status']=='completed' and r['conclusion']=='failure' and r['run_attempt']==1,'exact second failed natural run')
 j=read(root/'jobs.json');jobs=j['jobs'];need(j['total_count']==len(jobs)==14 and len({q['id']for q in jobs})==14 and {q['name']for q in jobs}=={'strict-union',*['capture ('+c+')'for c in CASES]} and all(q['run_id']==PRIOR2_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR2_HEAD and q['head_branch']==PRIOR2_BRANCH and q['status']=='completed'and q['conclusion']==('failure'if q['name']=='strict-union' or q['name'][9:-1]in PRIOR2_FAILED else'success')for q in jobs),'exact eight green/five red native captures and strict official RED')
 normal=lambda rows:SHA(json.dumps(sorted(rows,key=lambda q:q['name']),sort_keys=True,separators=(',',':')).encode())
 rows=[dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:t[k]for k in ('name','status','conclusion')}for t in q['steps']])for q in jobs]
 need(normal(rows)==PRIOR2_ROSTER['jobs'],'exact second official jobs and step roster')
 a=read(root/'artifacts.json');ar=a['artifacts'];need(a['total_count']==len(ar)==14 and len({q['id']for q in ar})==14 and {q['name']for q in ar}=={'evg-0807-strict-union',*['evg-0807-'+c for c in CASES]},'exact second official artifact roster')
 need(normal([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in ar])==PRIOR2_ROSTER['artifacts'],'exact second artifact identities sizes digests')
 for name in ('normal','strict'):
  b=(root/(name+'.zip')).read_bytes();v=PRIOR2_ROSTER['archives'][name];need((len(b),SHA(b))==(v['bytes'],v['sha256']),'exact second official '+name+' ZIP')
  with zipfile.ZipFile(io.BytesIO(b))as z:
   n=z.namelist();need(len(n)==len(set(n))and set(n)==set(v['members'])and z.testzip()is None and all(not x.startswith('/')and '..'not in pathlib.PurePosixPath(x).parts for x in n),'exact second archive membership and CRC')
   need(all(SHA(z.read(x))==v['members'][x]for x in n),'every second exact raw retained member digest')
   line=json.loads(z.read('lineage.json'));need(line['base']==BASE and line['baseTree']==BASE_TREE and line['previousSourceCommit']==HIST_V2_COMMIT and line['previousSourceTree']==HIST_V2_TREE and line['sourceCommit']==HIST_V3_COMMIT and line['sourceTree']==HIST_V3_TREE and line['qa']==PRIOR2_HEAD and line['qaTree']==PRIOR2_TREE,'immutable second exact old source and QA lineage')
   need(z.read('expected24.json')==(current/'expected24.json').read_bytes(),'unchanged exact independent source geometry')
   fresh=historical_source_receipt(z,current);old=json.loads(z.read('graph.json'));need(old==fresh==json.loads(z.read('compiled/route-graph.json')),'exact second old complete graph vs normalized independently rebuilt source V4')
   if name=='normal':
    need(json.loads(z.read('first-natural-event.json'))=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':PRIOR2_HEAD,'ref':'refs/heads/'+PRIOR2_BRANCH},'exact second first natural push')
    run=json.loads(z.read('runner.json'));need(run['QA_CASE']=='normal'and run['GITHUB_RUN_ID']==str(PRIOR2_RUN)and run['GITHUB_SHA']==PRIOR2_HEAD and run['GITHUB_RUN_ATTEMPT']=='1'and run['GITHUB_REF']=='refs/heads/'+PRIOR2_BRANCH,'exact second prior runner identity')
    inv=json.loads(z.read('artifact-inventory.json'));need(inv['runner']==run and inv['files']=={q:{'bytes':len(z.read(q)),'sha256':SHA(z.read(q))}for q in n if q!='artifact-inventory.json'},'exact second failed native partial inventory')
    status=json.loads(z.read('browser/status.json'));need(status['case']=='normal' and status['revision']==PRIOR2_HEAD and status['error'].splitlines()[-1]=='AssertionError: native keyboard selection #evga-doc-asset-mode'and status['pageerrors']==[] and 'browser/failure-cleanup.json'in n and json.loads(z.read('prior-verified.json'))==PRIOR_MARK,'exact previous normal native partial failure and immutable first prior, no successful capture')
   else:need(z.read('union.json')==b'','actual second strict official failure produced no accepted aggregate')
 return dict(PRIOR2_MARK)

def verify(root,case,revision,independent):
 need(prior_history(root/'prior',root)==read(root/'prior-verified.json')==PRIOR_MARK,'exact prior failed receipt on each native capture')
 need(prior2_history(root/'prior2',root)==read(root/'prior2-verified.json')==PRIOR2_MARK,'exact second failed actual receipt on each native capture')
 b=root/'browser';need(not any((b/x).exists()for x in ('failure-cleanup.json','pause-timeout.json','terminal-timeout.json')),'failed or timeout native partial evidence cannot assert successful aggregate');status=read(b/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'official native case producer status')
 expected=read(independent/'expected24.json');need((root/'expected24.json').read_bytes()==(independent/'expected24.json').read_bytes()==(root/'expected22.json').read_bytes(),'actual independent dual Node geometry and canonical oracle')
 src=expected['source'];need(src=={'three':'182','modelBytes':1155392,'modelSha':'f69261644aba539cd74955e4552a8208ced2e41dee8b2666d2290aabb608c29e','historyBytes':128077,'historySha':'0648ba1bfbe0adfb65b13c0e9ec484b684076a8f013d4317a36ada6c1eda4e13','historyRawSha':'52b3ec839d862e497b16ed3a87f6a26a48ddede14cefba978e11fd01d5a5e371','embedded':[]},'exact original and unchanged historical GLB identities; neither embeds images')
 source_embedded('public/equipment/08-07/evg810.glb');source_embedded('public'+HISTORY_PATH)
 proof=expected['coverageProof'];need(proof==dict(pairs=15625,digest='bdc6c1523f7d9626011003f1ae74ae739d5d29eae1d636d6f3271252a353c1dd',siteCount=37,scoreColors=[score_color(i)for i in range(13)],markerInks=[marker_ink(i)for i in range(13)]),'exact independent complete fictional count-pair geometry and color proof')
 faceFixtures=expected['faceFixtures'];need(len(faceFixtures)==125 and set(faceFixtures)=={':'.join(map(str,(e,c,r)))for e in range(5)for c in range(5)for r in range(5)},'all 125 exact per-face fictional count states')
 for key,row in faceFixtures.items():need(equal_numeric(row,solve_face(dict(zip(PROFILES,map(int,key.split(':')))))),'exact independent fictional face solver')
 need(len(expected['fixtures'])==30,'exact thirty canonical fixture rows')
 seen=set()
 for row in expected['fixtures']:
  v=state(row['raw']);key=layout_key(v);need(key not in seen,'unique canonical fixture');seen.add(key);body=row['reportJSON'];need(row['reportDigest']==SHA(body.encode())and equal_numeric(json.loads(body),report(v),eps=1e-10),'exact independent canonical fictional coverage report')
  chart_fixture(v,row['chart'])
 build=read(independent/'built-index.json');sites=read(independent/'scan.json');need(read(root/'built-index.json')==build and read(root/'graph.json')==read(independent/'graph.json')and read(root/'scan.json')==sites,'independent standard rebuilt exact emitted route/AST closure and compiled source sites')
 site_roster={'desk-blob','desk-ray','desk-render','desk-trayLabel','desk-write','documentary-ray','documentary-render','vendor-embeddedBlob'}
 need(len(sites)==8 and {q['kind']+'-'+q['phase']for q in sites}==site_roster,'exact eight native source sites')
 need(read(root/'compiled'/'route-graph.json')==read(root/'graph.json') and read(independent/'compiled'/'route-graph.json')==read(independent/'graph.json'),'same raw retained and independently parsed exact route graph');compiled_receipt(root,independent,sites)
 minifier=read(root/'minifier-fixture.json');need(minifier==read(independent/'minifier-fixture.json')and minifier['version']=='0.25.12'and [(x['type'],x['raw'],x['decoded'])for x in minifier['rows']]==[('UnaryExpression','!0',True),('UnaryExpression','!1',False)]and [(r['file'],r['classes'])for r in minifier['markerMinified']]==[('review-client.mjs',['documentary']),('coverage-rig.mjs',['desk']),('coverage-client.mjs',['state']),('GLTFLoader.js',['vendor'])] and all(type(r['bytes'])is int and r['bytes']>0 and re.fullmatch(r'[0-9a-f]{64}',r['sha256'])for r in minifier['markerMinified']) and minifier['combinedClasses']==['documentary','desk','state','vendor'] and {q for r in minifier['markerMinified']for q in r['sites']}==site_roster,'exact independent minifier source identities')
 wrapper='('+pathlib.Path(__file__).with_name('runtime.js').read_text()+')('+json.dumps(dict(key=KEY,seed=None,seedEnabled=False,seedId='fixture'),separators=(',',':'))+')'
 need(minifier['runtimeWrapperSha']==SHA(wrapper.encode()),'exact parsed native injection wrapper')
 bundled=minifier['bundled'];need(type(bundled['bytes'])is int and bundled['bytes']>0 and re.fullmatch(r'[0-9a-f]{64}',bundled['sha256']) and len(bundled['sites'])==7 and {x['kind']+'-'+x['phase']for x in bundled['sites']}==site_roster-{'vendor-embeddedBlob'}and all(type(x['owners'])is str and (type(x['glazing'])is str and x['glazing']!=x['owners']if x['kind']=='documentary'else x['glazing'] is None) for x in bundled['sites']if x['phase']=='ray'),'exact modeled source module closure preserves independent lexical distinct owner/glazing')

 sourcepins=read(root/'source-pins.json');need(sourcepins==read(pathlib.Path(__file__).with_name('source-pins.json'))==read(independent/'source-pins.json')and len(sourcepins)==72,'exact source pin roster retained');pins={q['path']:q for q in sourcepins}
 for p,q in pins.items():
  raw=pathlib.Path(p).read_bytes();need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==q['git'],'independent raw source pin '+p)
 lineage=read(root/'lineage.json');need(lineage==read(independent/'lineage.json')and lineage['base']==BASE and lineage['baseTree']==BASE_TREE and lineage['sourceTree']==SOURCE_TREE and lineage['qa']==revision and lineage['sourceCommit']==SOURCE_COMMIT and lineage['previousSourceCommit']==PREVIOUS_SOURCE_COMMIT and lineage['previousSourceTree']==PREVIOUS_SOURCE_TREE and lineage['olderSourceCommit']==HIST_V2_COMMIT and lineage['olderSourceTree']==HIST_V2_TREE,'exact approved direct-source and first natural isolated QA lineage')
 natural=read(root/'first-natural-event.json');need(natural=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH}and natural['created']is True and natural['forced']is False and natural['deleted']is False,'exact first natural branch event')
 for version in ('22','24'):
  tap=(root/('source'+version+'.tap')).read_text();need(re.search(r'^# tests 65$',tap,re.M)and re.search(r'^# pass 65$',tap,re.M)and re.search(r'^# fail 0$',tap,re.M)and re.search(r'^# cancelled 0$',tap,re.M)and re.search(r'^# skipped 0$',tap,re.M),'exact dual source65 TAP')
  orig=(root/('original'+version+'.tap')).read_text();need(re.search(r'^# pass 4$',orig,re.M)and re.search(r'^# fail 0$',orig,re.M),'original exact model/drawing source tests')
 index=capture_site_index(str(independent/'compiled'));transport=read(b/'transport.json');count=transport_check(transport,build,sites,case,expected['matte'],pins,index)
 ss=read(b/'snapshots.json');snap={q['name']:q for q in ss};need(len(ss)==len(snap)>0,'actual unique source snapshots')
 native_history(transport,ss)
 for s in ss:
  verify_snap(s,case,transport);ev=doc(transport,s)[2]
  for id,d in s['graphics'].items():
   frames=[q for q in ev['frames']if q['id']==id and q['ordinal']<s['ordinal']]
   need(d.get('draws',0)==sum(q['kind']=='draw'for q in frames)and d.get('clears',0)==sum(q['kind']=='clear'for q in frames)and d.get('badDraws',0)==0,'exact source snapshot native draw-prefix receipt')
   if frames:need(all(q['context']==d['context']for q in frames),'actual same claimed native context')
 gs=read(b/'geometry.json');need([q['id']for q in gs]==list(range(len(gs))),'unique actual geometry identity')
 capture_external_ordinals(transport,ss,gs)
 textureHistory={}
 for g in gs:
  geom_check(g,expected);p,d,ev=doc(transport,g)
  need(type(g['ordinal'])is int and g['ordinal']>0 and g['ordinal']<d['terminal']['ordinal']and g['rawUnits']==units(g['raw'])and g['writes']==sum(w['ordinal']<g['ordinal']for w in ev['writes'])and g['lease']==lease_at(ev,g['ordinal']),'exact current native geometry document ordinal/raw/write/lease')
  bound=[x for x in ev['bindEvents']if x['kind']==g['kind']and x['ordinal']<g['ordinal']];need(bound and bound[-1]['scene']==g['scene']and bound[-1]['context']==g['context'],'current exact native geometry scene/context binding')
  if g['kind']=='desk':
   texture_roster(g,expected,textureHistory)
   site=next(x for x in sites if x['phase']=='trayLabel');need(any(p['requests'][i]['url']==p['origin']+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'native source texture owner observed in same exact document')
   for mesh in g['meshes']:
    if mesh.get('texture'):
     call=mesh['texture']['call'];source_stack(call['stack'],sites,'trayLabel','desk',p['origin'])

 rays=read(b/'rays.json');actions=read(b/'actions.json');used=set();hits_used=set();part_used=set()
 for q in rays:native_ray_verify(q,snap,gs,transport,expected,used,hits_used)
 for q in actions:action_verify(q,snap,gs,transport,expected,used,index,part_used)
 verify_part_event_ledger(transport,part_used)
 files=read(b/'files.json');downloads=read(b/'downloads.json')
 for q in files:
  a,z=snap[q['before']],snap[q['after']];raw=(b/q['file']).read_bytes();need(q['actualChooser']is True and pathlib.Path(q['sourcePath']).name==q['name'] and q['name']==q['file'] and (len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact user-authorized test file bytes')
  e=between(a,z,transport);selected=[x for x in e if x['type']=='change'and x['id']=='evga-cov-file'and x['trusted']and len(x.get('files',[]))==1];need(len(selected)==1,'exact native file selection')
  f=selected[0]['files'][0];need(f['name']==q['name']and f['size']==len(raw)and abs(f['lastModified']-q['mtimeNs']/1e6)<=2,'exact native selected file identity/bytes');unchanged(a,z,'file selection itself cannot write')
  ev=doc(transport,a)[2];reads=[x for x in ev['fileReads']if selected[0]['ordinal']<x['ordinal']<z['ordinal']and x['name']==q['name']];need(len(reads)==1 and reads[0]['documentToken']==a['documentToken']and reads[0]['size']==len(raw)and reads[0]['lastModified']==f['lastModified']and selected[0]['ordinal']<reads[0]['ordinal']<reads[0]['resolvedOrdinal']<z['ordinal']and base64.b64decode(reads[0]['base64'],validate=True)==raw and reads[0]['raw']==reads[0]['resolvedRaw']==a['raw']and reads[0]['writes']==reads[0]['resolvedWrites']==a['writes']and reads[0]['lease']==reads[0]['resolvedLease']==a['lease']==lease_at(ev,reads[0]['ordinal'])==lease_at(ev,reads[0]['resolvedOrdinal']) and reads[0]['units']==reads[0]['resolvedUnits']==units(a['raw']),'actual native File read exact bytes and current lease')
  need(any(x['type']=='click'and x['trusted']and x['id']=='evga-cov-file'and x['ordinal']<selected[0]['ordinal']for x in e),'actual native file chooser click before selection')
  if q['name']=='valid-import.json':
   x=next(y for y in actions if y['kind']=='consent');before,after=snap[x['before']],snap[x['after']];need(z['ordinal']<=before['ordinal']and before['raw']==a['raw'],'exact current offered file linked to affirmative modal')
   s=state(raw.decode());s['revision']=max(state(before['raw'])['revision']+1,s['revision']);bracket_write(transport,before,after,s,used)
   ev=doc(transport,a)[2];modals=[x for x in ev['modals']if reads[0]['resolvedOrdinal']<x['ordinal']<after['ordinal']];need([x['method']for x in modals]==['showModal','close']and modals[0]['before']is False and modals[0]['after']is True and modals[1]['before']is True and modals[1]['after']is False and all(x['id']=='evga-cov-consent'and x['documentToken']==a['documentToken']and x['raw']==a['raw']and x['writes']==a['writes']and x['lease']==a['lease']for x in modals)and modals[0]['afterOrdinal']<before['ordinal']<modals[1]['ordinal']and all(lease_at(ev,x['ordinal'])==a['lease']for x in modals),'actual exact selected file opens current modal then native consent closes')
   need(not any(x['id']=='evga-cov-file'and x['type']in('change','cancel')and x['trusted']and selected[0]['ordinal']<x['ordinal']<after['ordinal']for x in ev['events']),'no later selection/cancellation invalidates current offered file')
  elif q['name'].startswith('bad-'):need(not z['ledger']['modal']and 'Import refused:'in z['ledger']['status'],'actual malformed file refusal')
 for q in downloads:
  a,z=snap[q['before']],snap[q['after']];unchanged(a,z,'native export cannot write')
  raw=(b/q['file']).read_bytes();need((len(raw),SHA(raw))==(q['bytes'],q['sha256']),'exact downloaded native file bytes')
  sel=q['selector'];kind='desk';v=state(a['raw'])
  if sel=='#evga-cov-save':need(raw==canonical(v).encode(),'exact canonical native state export');filename='evg810-fictional-coverage-'+str(v['revision'])+'.json'
  else:
   need(sel=='#evga-cov-report'and raw.endswith(b'\n')and equal_numeric(json.loads(raw),report(v)),'independent native neutral report');filename='evg810-fictional-coverage-report-'+str(v['revision'])+'.json'
  need(q['suggested']==filename,'exact native suggested filename')
  p,d,ev=doc(transport,a);blobs=[x for x in ev['blobs']if a['ordinal']<x['ordinal']<z['ordinal']and x['url']==q['url']];need(len(blobs)==1,'exact generated native Blob owner')
  blob=blobs[0];need(base64.b64decode(blob['base64'],validate=True)==raw and blob['size']==len(raw)and blob['type']=='application/json'and blob['raw']==a['raw']and blob['units']==units(a['raw'])and blob['writes']==a['writes'],'actual Blob exact body and current raw')
  source_stack(blob['stack'],sites,'blob',kind,p['origin']);need(len(blob.get('revocations',[]))==1 and blob['revocations'][0]['ordinal']>blob['ordinal'],'exact native Blob lifecycle')
  if kind=='desk':need(a['ledger']['authority']=='Exclusive writer'and blob['lease']==a['lease']==lease_at(ev,blob['ordinal']),'actual source export live lease')
  need(any(x['type']=='click'and x['trusted']and x['id']==sel[1:]and x['ordinal']<blob['ordinal']for x in between(a,z,transport)),'actual trusted source export click')
 # Every native product write and native source ray consumed exactly once, including terminal prefixes.
 actualWrites={(p['id'],d['frame']['loaderId'],q['ordinal'])for p in transport for d in p['documents']for q in d['evidence']['writes']}
 actualHits={(p['id'],d['frame']['loaderId'],q['ordinal'])for p in transport for d in p['documents']for q in d['evidence']['nativeHits']}
 need(used==actualWrites and hits_used==actualHits,'exact complete terminal per-document source write/ray roster, no unbracketed native append')
 ak=Counter(q['kind']for q in actions);rn={q['name']for q in rays};images=read(b/'images.json');layout=read(b/'layout.json');roles=read(b/'roles.json');glyphs=0
 if case=='normal':
  expectedRays={'doc-coupon','doc-console','history-console','history-rack','desk-passive','locus-A-P19','locus-B-P37',*['desk-'+k for k in ('faceA','faceB','even','centre','rim','mark','reset')]}
  preview=[q for q in actions if q['kind']=='preview'];need(rn==expectedRays and len(rays)==len(expectedRays)and len(preview)==14 and {preview_key(gs[q['geometry']])for q in preview}=={format(i,'03b')for i in range(8)} and [q['control']for q in preview]==['lid','flip','load','lid','lid','load','lid','lid','flip','load','lid','lid','load','lid'],'exact eight original direct inert lid/flip/load states and prescribed native preview chronology')
  forms=[q for q in actions if q['kind']=='loopForm'];need(len(forms)==79 and {x['name']for x in forms}=={'form-reset','form-face-B','form-profile-centre','form-profile-rim','form-mark',*['form-site-'+f+'-'+id for f in FACES for id in SITE_IDS]},'native selector visits every locus of each surface and profiles')
  need(ak=={'preview':14,'loopForm':79,'partPrime':2,'part':66,'assetSwitch':2}and [(x['name'],x['asset'])for x in actions if x['kind']=='assetSwitch']==[('asset-switch-0','history'),('asset-switch-1','direct')]and [(x['asset'],x['id'])for x in actions if x['kind']=='part']==[('direct',x)for x in DIRECT_PARTS]+[('history',x)for x in HISTORY_PARTS]and len(downloads)==2,'complete native all66 documentary groups and nine detached owned ray actions')
 elif case=='pointer':need(rn=={*['pointer-desk-'+x for x in('mouse','pen','touch')],*['pointer-doc-'+x for x in('mouse','pen','touch')],'touch-recovery',*['overlay-recovery-'+r+'-'+x for r in('desk','documentary')for x in('mouse','pen','touch')]}and ak=={'preview':1,'drag':1,'touchCancel':1,'unheld':2,'overlayRelease':6,'overlayMove':6} and {q['name']for q in actions if q['kind']in('overlayRelease','overlayMove')}=={'overlay-'+r+'-'+m+'-'+x for r in('desk','documentary')for m in('release','move')for x in('mouse','pen','touch')},'complete native pointer/physical overlay roster')
 elif case=='focus':
  need(ak=={'focus':3}and rn=={'focus-recovery-'+x for x in ('mouse','pen','touch')},'complete native focus recovery roster');controls=read(b/'focus-controls.json');need(len(controls)==9,'actual native X11 focus control roster')
  for x in controls:need(x['window']==x['focused']and x['nativeTitle']and x['targetId'] and ((x['target']=='source'and x['source']['focused'])or(x['target']=='peer'and x['peer']['focused']and(not x['source']['focused']or x['source']['hidden']))),'native actual OS focus and Document visibility')
  a,h,z=(snap[k]for k in('hidden-theme-before','hidden-theme-held','hidden-theme-returned'));unchanged(a,h,'actual hidden theme change no archive write');unchanged(h,z,'actual visible theme return no archive write')
  need(a['hidden']is True and h['hidden']is True and z['hidden']is False and a['theme']=='light'and h['theme']==z['theme']=='dark'and h['documentary']['labelHidden']is True and a['graphics'][DOC]['context']==h['graphics'][DOC]['context']==z['graphics'][DOC]['context'] and a['graphics'][DOC]['draws']==h['graphics'][DOC]['draws'] and z['graphics'][DOC]['draws']>h['graphics'][DOC]['draws'],'actual native hidden theme then visible redraw on same owned document context')
  ev=doc(transport,a)[2];iv=[x for x in ev['interventions']if x['kind']=='hiddenTheme'and a['ordinal']<x['ordinal']<h['ordinal']]
  need(len(iv)==1 and iv[0]['before']=='light'and iv[0]['after']=='dark'and iv[0]['raw']==a['raw']and iv[0]['rawUnits']==units(a['raw'])and iv[0]['writes']==a['writes'],'exact isolated hidden document theme mutation')
  events=ev['events'];need(any(x['type']=='visibilitychange'and x['trusted']and x['targetDocument']and x['hidden']and x['ordinal']<a['ordinal']for x in events)and any(x['type']=='visibilitychange'and x['trusted']and x['targetDocument']and not x['hidden']and h['ordinal']<x['ordinal']<z['ordinal']for x in events),'actual trusted native hidden and visible current document events')
  frames=[x for x in ev['frames']if x['id']==DOC and h['ordinal']<x['ordinal']<z['ordinal']];need(frames and frames[-1]['kind']=='draw'and all(x['context']==a['graphics'][DOC]['context']and x['theme']=='dark'for x in frames)and any(x['kind']=='clear'for x in frames),'actual source-owned new dark clear and draw after visible return')
  driver=read(root/'focus-driver.json');need(driver['originalSHA256']=='71aab16b0912f23cb9aa3095b8072bfc6fbd6e47e4e13a7be3684b796aa1cd28'and driver['patchedSHA256']=='13b187fcf0558fb182751ada23d5864f5ba1daba7a7b5b585cfd7a7b974c63cd'and SHA((root/'focus-crPage-original.js').read_bytes())==driver['originalSHA256']and SHA((root/'focus-crPage-patched.js').read_bytes())==driver['patchedSHA256'],'exact independent focus-only driver patch')
 elif case=='authority':
  need(ak=={'authority':1}and rn=={'writer-select','exclusive-successor'},'complete native authority roster')
  a,z=snap['peer-denied-before'],snap['peer-denied-after'];unchanged(a,z,'native denied peer no write');need(z['ledger']['authority']=='Read only' and 'No exclusive lock'in z['ledger']['status'],'actual peer denial')
 elif case=='consent':
  need(ak=={'chooserCancel':1,'consent':1}and len(files)==5 and len(downloads)==2 and snap['import-reload']['raw']==snap['valid-accepted']['raw'],'complete native file/consent/reload roster')
  a,z=snap['valid-cancel.json:after'],snap['dialog-rejected'];unchanged(a,z,'native reject');need(a['ledger']['modal']and not z['ledger']['modal']and any(x['trusted']and x['type']=='click'and x['id']=='evga-cov-reject'for x in between(a,z,transport)),'exact actual native reject')
 elif case=='gl':
  need(ak=={'gl':3,'partPath':1}and {q['name']for q in actions if q['kind']=='gl'}=={'delayed-documentary','ledger-live','documentary-live'},'complete actual native GL roster')
  q=next(q for q in actions if q['kind']=='partPath');a,z=snap[q['before']],snap[q['after']];h=snap['documentary-live:held'];s=snap['documentary-live:held-passive-part'];need(q['name']=='documentary-live-held-part-path'and q['asset']=='direct'and q['id']==('125'if h['documentary']['part']!='125'else'118')and h['documentary']['part']==a['documentary']['part']and z['documentary']['part']==s['documentary']['part']and h['ordinal']<a['ordinal']<z['ordinal']<s['ordinal']and all(t['documentToken']==h['documentToken']and t['documentary']['labelHidden'] is True and t['graphics'][DOC]['draws']==h['graphics'][DOC]['draws']for t in(a,z,s)),'actual named held documentary part path does not revive source projection')
 elif case=='lifecycle':need(ak=={'lifecycle':1}and rn=={'lifecycle-write','lifecycle-successor'},'complete actual native lifecycle')
 elif case=='integrity':
  a,z=snap['corrupt-start'],snap['integrity-recovered'];need(a['raw']=='wrong\x00\ud800\n'and a['writes']==z['writes']==0 and len(downloads)==1 and any(q['type']=='storage'and q['trusted']and q.get('storageLocal')and q.get('key')==KEY and q.get('oldValue')==a['raw']and q.get('newValue')==z['raw']for q in between(a,z,transport)),'actual lossless corrupt source raw/peer recovery')
  end=snap['integrity-retired'];need(end['raw']==a['raw']and end['writes']==z['writes']==0 and end['ledger']['authority']=='Read only'and end['ledger']['reading'].startswith('Last verified snapshot, not current · ')and end['ledger']['chartNote']=='Last verified fictional maps only; current record unknown.' and end['ledger']['save']and end['ledger']['report'],'exact native later peer corruption, no fabricated current state or export')

 elif case=='viewport':need(ak=={'viewport':10}and {(q['canvas'],q['name'])for q in actions}=={(i,n)for i in(DOC,DESK)for n in ('collapsed','positive','fractional','subpixel','recovered')},'complete both-source native layout intervention cases')
 else:
  need(ak=={'visualCam':34,'loopForm':12,'preview':4,'partPrime':2,'part':66,'partPath':28,'assetSwitch':6}and [(x['name'],x['asset'])for x in actions if x['kind']=='assetSwitch']==[('asset-switch-'+str(i),'history'if i%2==0 else'direct')for i in range(6)]and [(x['asset'],x['id'])for x in actions if x['kind']=='part']==[('direct',x)for x in DIRECT_PARTS]+[('history',x)for x in HISTORY_PARTS] and {q['name']for q in actions if q['kind']=='preview'}=={theme+'-visual-lid-'+state for theme in ('light','dark')for state in ('open','close')}and not rn and len(roles)==18 and len([q for q in images if q['kind']=='webgl'])==34 and len([q for q in images if q['kind']=='chart'])==18 and len([q for q in images if q['kind']=='file'])==2,'exact both-theme native image and action roster')
  planned={}
  for theme in ('light','dark'):
   for asset,targets in [('direct',{'whole':'0','front':'2','chamber':'129','coupon':'125','console':'63','rack':'43','rear':'0'}),('history',{'whole':'119','front':'127','chamber':'120','coupon':'115','console':'113','rack':'162','rear':'138','top-header-front':'194'})]:
    for view,id in targets.items():planned[theme+'-'+asset+'-'+view]=(asset,id)
  paths=[q for q in actions if q['kind']=='partPath'];wanted={'visual-'+n+'-part-path':(asset,id)for n,(asset,id)in planned.items()if not n.endswith('-direct-whole')}
  need(len(paths)==len(wanted)==28 and {q['name']:(q['asset'],q['id'])for q in paths}==wanted,'actual exact named documentary selection paths for both visual themes/all views')
  for n,(asset,id)in planned.items():
   matches=[r for r in images if r['name']==n and r['kind']=='webgl'];need(len(matches)==1,'exact named source image for current documentary part')
   a=snap[matches[0]['nativeBefore']];need(a['documentary']['assetMode']==asset and a['documentary']['part']==id,'actual planned native documentary image part selection')
   path=next((q for q in paths if q['name']=='visual-'+n+'-part-path'),None)
   if path:
    z=snap[path['after']];need((z['page'],z['loader'],z['frame'],z['documentToken'])==(a['page'],a['loader'],a['frame'],a['documentToken'])and z['ordinal']<a['ordinal'] and not source_part_events(between(z,a,transport)),'exact named part path completed before its actual current native view')
  layout_checks(layout,case,snap)
  views=('whole','front','chamber','coupon','console','rack','rear')
  want={(theme+'-'+asset+'-'+view,'#'+id,'webgl')for theme in('light','dark')for asset,id,opts in [('direct',DOC,views),('history',DOC,views),('desk',DESK,('overview','cards'))]for view in opts}
  for theme in ('light','dark'):
   want.add((theme+'-history-top-header-front','#'+DOC,'webgl'))
   want.update((theme+'-'+view+'-'+tag,'#evga-cov-'+view,'chart')for tag in('initial','centreA','rimB')for view in('map-A','map-B','zone-chart'));want.add((theme+'-file-control','.evga-io label:has(#evga-cov-file)','file'));want.update((theme+'-photo-'+name,'img[src="/equipment/08-07/'+name+'.webp"]','photo')for name in ('station','chamber'))
   want.update((theme+'-role-'+v.replace('#','').replace('.','-'),v,'role')for v in ROLE_TAGS)
  ordinary=[(x['name'],x['selector'],x['kind'])for x in images if x['kind']!='table'];need(len(ordinary)==len(want)and set(ordinary)==want and len({x['name']for x in images})==len(images),'exact source visual names/selectors and theme roster')
  need({(x['name'],x['selector'])for x in roles}=={(n,v)for n,v,k in want if k=='role'},'exact typed native role census')
  need(all(x['selector'] in ('.evga-scroll:has(#evga-cov-summary-table)','.evga-scroll:has(#evga-cov-record-table)') and re.fullmatch(r'(light|dark)-table-[01]-\d+-\d+',x['name'])for x in images if x['kind']=='table'),'exact native table owner/name roster')
  pre=read(b/'preassert.json');verify_preassert(pre,images)
  for q in images:
   action=next((x for x in actions if x['kind']=='visualCam'and x['name']==q['name']),None);g=gs[action['geometry']]if action else None
   if action:need(action['geometry']==q['detail']['geometry']and equal_numeric(action['camera'],q['detail']['camera']),'exact actual captured model camera and geometry')
   gb=gs[q['detail']['geometryBefore']]if action else None;pair=None;pg=None
   if action:
    theme=q['detail']['theme'];opp='dark'if theme=='light'else'light';matches=[x for x in images if x['name']==opp+q['name'][len(theme):]];need(len(matches)==1,'exact counterpart model image');pair=matches[0];pg=gs[pair['detail']['geometry']]
   im=image_verify(b,q,snap,transport,expected,g,gb,pair,pg);a=snap[q['nativeBefore']];theme=a['theme'];need(q['name'].startswith(theme+'-'),'actual image theme')
   if q['name'].endswith('-history-top-header-front'):need(a['documentary']['assetMode']=='history'and a['documentary']['part']=='194'and a['documentary']['labelHidden'] is False and a['documentary']['labelDataset']['sourcePart']=='194','exact current historical high header native label screenshot in every width/theme')
   if q['kind']=='chart':glyphs+=chart_verify(im,b,q,a)
   elif q['kind']=='role':
    d,l=a['documentary'],a['ledger'];want={'h1.pageTitle':TITLE,'#evga-doc-asset':d['asset'],'#evga-doc-part-info':d['partInfo'],'#evga-cov-reading':l['reading'],'#evga-cov-comparison':l['comparison'],'#evga-cov-selection':l['selection'],'#evga-cov-chart-note':l['chartNote'],'#evga-cov-authority':l['authority'],'#evga-cov-status':l['status']}[q['selector']]
    need(sum(r['name']==q['name']and r['selector']==q['selector']and r['detail']==q['detail']for r in roles)==1,'actual source role image receipt');glyphs+=role_verify(im,q['detail'],theme,q['clip'],want,b,(*doc(transport,a)[:2],a))
  for theme in ('light','dark'):
   for i in (0,1):
    subset=[q for q in images if q['kind']=='table'and q['name'].startswith(theme+'-table-'+str(i)+'-')];need(subset,'native source summary/locus table tiles');glyphs+=table_verify(b,subset,theme,state(snap[theme+'-visual-end']['raw']))
 return dict(case=case,requests=count,snapshots=len(ss),geometry=len(gs),rays=len(rays),actions=len(actions),images=len(images),files=len(files),downloads=len(downloads),glyphs=glyphs)
def inventory(root):
 d=read(root/'artifact-inventory.json');actual={p.relative_to(root).as_posix():{'bytes':p.stat().st_size,'sha256':SHA(p.read_bytes())}for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==d['files'],'exact complete retained archive member identity');return d['runner']
def selftest():
 positive=negative=0
 def yes(v):nonlocal positive;need(v,'modeled source/QA positive');positive+=1
 def no(f):
  nonlocal negative
  try:f()
  except (AssertionError,ValueError,KeyError,TypeError,IndexError):negative+=1;return
  raise AssertionError('modeled forged native receipt accepted')
 origin='http://127.0.0.1:8123';sites=[dict(phase='write',kind='desk',file='/_astro/EVG.js',line=3,column=11,call='store.setItem(k,v)')]
 site=sites[0];u=origin+site['file']+':4:12'
 for frame in ('    at own ('+u+')','    at '+u):source_stack('Error\n'+frame,sites,'write','desk',origin);positive+=1
 for bad in ('Error\n    at foreign (https://other.invalid/app.js:4:12)\nfound '+u,'Error\n    at foreign (https://other.invalid/app.js:4:12)\nsource url: '+u,'Error\n    at own ('+origin+site['file']+':5:12)','Error\n    at own ('+origin+site['file']+':4:1)','Error\n    at own (https://other.invalid/_astro/EVG.js:4:12)'):no(lambda:source_stack(bad,sites,'write','desk',origin))
 source_embedded('public/equipment/08-07/evg810.glb');source_embedded('public'+HISTORY_PATH);positive+=2
 request=dict(timestamp=10.,order=1,type='Script');response=dict(timestamp=12.,order=2,type='Script');finished=dict(time=11.,order=3,bytes=42);yes(native_transport_order(request,response,finished))
 for bad in [dict(response,type='Image'),dict(response,order=1),dict(response,timestamp=9.),dict(response,order=True)]:no(lambda bad=bad:native_transport_order(request,bad,finished))
 for bad in [dict(finished,order=1),dict(finished,bytes=-1),dict(finished,time=9.),dict(finished,bytes=True)]:no(lambda bad=bad:native_transport_order(request,response,bad))

 # Exact source-specific modeled route edge; prospective native Fetch
 # shape deliberately modeled, not claimed from the prebrowser RED.
 parent='/_astro/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js';rooturl=origin+ROOT;module=origin+parent
 modelrows=[('/equipment/08-07/evg810.glb','direct','f69261644aba539cd74955e4552a8208ced2e41dee8b2666d2290aabb608c29e',26566),(HISTORY_PATH,'history','0648ba1bfbe0adfb65b13c0e9ec484b684076a8f013d4317a36ada6c1eda4e13',26750)]
 for path,key,digest,registrycol in modelrows:
  edge=dict(raw=path,kind='explicit-loader',loaderMethod='fetch',assetKey=key,registrySha256=digest,registryLine=0,registryColumn=registrycol,functionSha256='5f7ce3334ea91e4552126f9111b198cf8a5050596cfaf8f016724b44499ce12c',line=0,column=37255,callStartLine=0,callStartColumn=37249,callEndLine=0,callEndColumn=37261,parent=parent,path=path,url=path)
  build={ENTRY:{'edges':[dict(parent=ENTRY,path=parent,url=parent,kind='html-script')]},parent:{'edges':[edge]},path:{}}
  live={ENTRY:{ROOT},parent:{parent}}
  req=dict(url=origin+path,type='Fetch',initiator=dict(type='script',stack=dict(callFrames=[dict(url=module,lineNumber=0,columnNumber=37249)])))
  yes(exact_parent(req,path,path,origin,build,rooturl,live))
  yes(exact_parent(dict(req,initiator=dict(type='script',stack=dict(callFrames=[dict(url=module,lineNumber=0,columnNumber=37255)]))),path,path,origin,build,rooturl,live))
  for changed in (dict(edge,loaderMethod='loadAsync'),dict(edge,assetKey='foreign'),dict(edge,registrySha256='0'*64),dict(edge,functionSha256='bad'),dict(edge,registryColumn=-1),dict(edge,kind='html-inline-explicit-loader'),dict(edge,raw='/foreign.glb'),{k:v for k,v in edge.items()if k!='assetKey'}):
   bad=copy.deepcopy(build);bad[parent]['edges']=[changed];no(lambda bad=bad:exact_parent(req,path,path,origin,bad,rooturl,live))
  for changed in (dict(req,type='Other'),dict(req,initiator=dict(type='script',stack=dict(callFrames=[dict(url=module,lineNumber=0,columnNumber=37262)]))),dict(req,initiator=dict(type='script',stack=dict(callFrames=[dict(url=module+'?alien=1',lineNumber=0,columnNumber=37249)]))),dict(req,initiator=dict(type='other'))):
   no(lambda changed=changed:exact_parent(changed,path,path,origin,build,rooturl,live))
  no(lambda:exact_parent(req,path,path,origin,build,rooturl,{ENTRY:{ROOT}}))
  validFrame=dict(url=module,lineNumber=0,columnNumber=37255)
  foreignFrame=dict(url='https://foreign.invalid/fetch.js',lineNumber=0,columnNumber=37255)
  wrongImmediate=dict(url=module,lineNumber=0,columnNumber=37262)
  for st in (dict(type='script',stack=dict(callFrames=[dict(url=module,lineNumber=0,columnNumber=37261)])),
             dict(type='script',stack=dict(callFrames=[foreignFrame,validFrame])),
             dict(type='script',stack=dict(callFrames=[wrongImmediate,validFrame])),
             dict(type='script',stack=dict(callFrames=[foreignFrame],parent=dict(callFrames=[validFrame]))),
             dict(type='script',url=module,lineNumber=0,columnNumber=37255)):
   no(lambda st=st:exact_parent(dict(req,initiator=st),path,path,origin,build,rooturl,live))
  yes(exact_parent(dict(req,initiator=dict(type='script',stack=dict(callFrames=[validFrame,foreignFrame]))),path,path,origin,build,rooturl,live))
 font=dict(font='"Twentieth Century", Arial',weight='700',size='16px',fontStyle='normal',fontQuery='normal 700 16px "Twentieth Century"',fontReady=True);loaded=[dict(family='Twentieth Century',status='loaded',weight='700',style='normal')]
 yes(fontkey(font,loaded)==('Twentieth Century/700',16.0))
 chart=dict(font,weight='400',fontQuery='normal 400 16px "Twentieth Century"');yes(fontkey(chart,loaded)==('Twentieth Century/400',16.0))
 for field,val in [('fontQuery','normal 400 16px "Twentieth Century"'),('fontQuery','normal 700 16px "Twentieth Century", Arial'),('fontReady',False),('fontStyle','italic'),('weight','500')]:no(lambda field=field,val=val:fontkey(dict(font,**{field:val}),loaded))
 for q in [dict(loaded[0],weight='400'),dict(loaded[0],status='unloaded'),dict(loaded[0],style='italic'),dict(loaded[0],family='Arial')]:no(lambda q=q:fontkey(font,[q]))
 no(lambda:fontkey(dict(font,font='"TeX Gyre Schola", serif',weight='400',fontStyle='italic',fontQuery='italic 400 16px "TeX Gyre Schola"'),[dict(family='TeX Gyre Schola',status='loaded',weight='400',style='italic')]))


 initial=state(None);yes(len(SITES)==37 and CENTRE=='P19' and len(DIRECT_PARTS)==24 and len(HISTORY_PARTS)==42)
 for face in FACES:
  for profile in PROFILES:
   for id in SITE_IDS:
    v=transition(transition(transition(initial,['face',face]),['profile',profile]),['site',id]);yes(state(canonical(v))==v and v['face']==face and v['profile']==profile and v['site']==id and v['revision']==3)
 for e in range(5):
  for c in range(5):
   for r in range(5):
    v=solve_face(dict(even=e,centre=c,rim=r));yes(v['loci']==37 and v['total']==sum(x['score']for x in v['rows'])and all(0<=x['score']<=12 for x in v['rows'])and sum(x['count']for x in v['zones'])==37)
 v=copy.deepcopy(initial);v['counts']['A']['even']=4;v['revision']=4;no(lambda:transition(v,['mark']));no(lambda:state(canonical(dict(initial,revision=True))));no(lambda:state(canonical(dict(initial,site='P38'))));no(lambda:state(canonical(dict(initial,face='C'))));no(lambda:state(canonical(dict(initial,profile='unknown'))));no(lambda:state(canonical(dict(initial,revision=-1))))
 no(lambda:state(canonical(initial).replace('"revision":0','"revision":0,"revision":0')))
 yes(len({score_color(n)for n in range(13)})==13)
 def pos(v,msg):yes(v)
 def neg(f,msg):no(f)
 # Both original EVG donor JSON rosters have no image definitions;
 # the actual direct and history resource paths cannot authorize a Blob.
 for live in ({},{HISTORY_PATH:{HISTORY_PATH}},{'/equipment/08-07/evg810.glb':{'/equipment/08-07/evg810.glb'},HISTORY_PATH:{HISTORY_PATH}}):
  pos(embedded_blob_receipt({'blobs':[]},'http://127.0.0.1:4000',[],live)=={},'exact zero embedded source images even with historical path fetched')
  pos(embedded_blob_receipt({'blobs':[{'type':'application/json'}]},'http://127.0.0.1:4000',[],live)=={},'source JSON export remains separate from absent donor image roster')
  for mime in ('image/png','image/jpeg','application/octet-stream','text/plain',None):
   neg(lambda mime=mime:embedded_blob_receipt({'blobs':[{'type':mime}]},'http://127.0.0.1:4000',[],live),'foreign non-JSON source blob with zero embedded images')
 neg(lambda:embedded_resource({}, {}, {}, {}, {}, '',{},'',{},None,{}),'no original embedded source request possible')
 origin='http://127.0.0.1:4000';site=dict(phase='write',kind='desk',file='/_astro/current.js',line=3,column=10,call='localStorage.setItem(k,v)')
 url=origin+site['file']
 for line in ('    at commit ('+url+':4:13)','    at '+url+':4:13','    at async commit ('+url+':4:13)'):
  pos(source_stack('Error\n    at wrapper (https://foreign.invalid/a.js:1:1)\n'+line,[site],'write','desk',origin),'actual source-owned anchored native operation frame')
 for line in ('forged diagnostic '+url+':4:13','    at foreign (https://foreign.invalid/a.js:1:1) '+url+':4:13','    at foreign (prefix '+url+':4:13)','    at foreign ('+url+'?query:4:13)','    at foreign ('+url+':4:10)','    at foreign ('+url+':5:13)','    at foreign ('+url+':4:999)','    at foreign ('+url+':4:13) suffix','    at '+url+':4:13 garbage'):
  neg(lambda line=line:source_stack('Error\n    at wrapper (https://foreign.invalid/a.js:1:1)\n'+line,[site],'write','desk',origin),'foreign malformed/nonframe native source operation stack')
 # Exact native source lease lifecycle, including pending/denied/error
 # prefixes and irreversible completed token authority.
 def lr(o,t,stage,**extra):return dict(ordinal=o,time=o/2,stage=stage,token=t,raw=None,units=None,writes=0,documentToken='D',**extra)
 def rq(o,t):return lr(o,t,'request',name=KEY,mode='exclusive',ifAvailable=True)
 def cb(o,t,grant=True):return lr(o,t,'callback',name=KEY if grant else None,mode='exclusive'if grant else None,granted=grant)
 def lev(rows,o=99):return lease_at(dict(documentToken='D',leaseEvents=rows),o)
 complete=[rq(1,1),cb(2,1),lr(5,1,'callback-settled'),lr(6,1,'request-complete')]
 pos(lev(complete,1)is None and lev(complete,2)is None and lev(complete,3)==1 and lev(complete,5)==1 and lev(complete,6)is None and lev(complete)is None,'actual native successful exclusive request exact current prefix lifetime')
 pos(lev([rq(1,1)])is None and lev([rq(1,1),cb(2,1)])==1,'actual pending and open native grant')
 denied=[rq(1,1),cb(2,1,False),lr(3,1,'callback-settled'),lr(4,1,'request-complete')]
 pos(lev(denied)is None and lev(denied+[rq(5,2),cb(6,2)])==2,'actual denied and independent next native grant')
 pos(lev([rq(1,1),lr(2,1,'request-error',error='AbortError')])is None,'native request failure without callback')
 pos(lev([rq(1,1),cb(2,1),lr(3,1,'callback-error',error='Error'),lr(4,1,'request-error',error='Error')])is None,'native callback rejection and request error')
 for rows in ([rq(1,-1),cb(2,-1)],[rq(1,0),cb(2,0)],[rq(1,True),cb(2,True)],[rq(1,2),cb(2,2)],[cb(1,1)],complete+[cb(7,1)],complete+[rq(7,1)],complete+[lr(7,1,'request-complete')],[rq(1,1),cb(2,1),cb(3,1)],[rq(1,1),cb(2,1),rq(3,2),cb(4,2)],[rq(1,1),lr(2,1,'callback-settled')],[rq(1,1),lr(2,1,'request-complete')],[rq(1,1),cb(2,1),lr(3,1,'request-complete')],[rq(1,1),cb(2,1),lr(3,1,'request-error',error='Error')],[rq(1,1),cb(2,1),lr(3,1,'callback-error',error='Error'),lr(4,1,'request-complete')],[rq(1,1),dict(cb(2,1,False),name=KEY)],[rq(1,1),dict(cb(2,1),granted=1)],[rq(1,1),dict(cb(2,1),documentToken='foreign')],[rq(1,1),dict(cb(2,1),ordinal=1)],[rq(1,1),dict(cb(2,1),time=0)],[rq(1,1),dict(cb(2,1),units=[0])],[rq(1,1),dict(cb(2,1),writes=True)],[rq(1,1),dict(cb(2,1),stage='invented')]):
  neg(lambda rows=rows:lev(rows),'invalid native lease lifecycle cannot grant or revive authority')
 neg(lambda:lev(complete+[cb(7,1)],3),'terminal forged duplicate callback cannot be hidden beyond earlier prefix')
 # Exact actual-shaped bound camera/frame receipt from the source
 # document: a valid prior event ordinal cannot fabricate a future time.
 f=1/math.tan(math.radians(42)/2);near=.01;far=8;projection=[f,0,0,0,0,f,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*far*near/(far-near),0]
 inverse=[1/f,0,0,0,0,1/f,0,0,0,0,0,1/projection[14],0,0,-1,projection[10]/projection[14]]
 matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];binding=dict(kind='desk',canvas=DESK,documentToken='D',currentCanvas=True,ownersMap=True,glazingSet=False,ordinal=1,time=9,context=1,scene='S',camera='C')
 br=dict(site=dict(phase='render',kind='desk'),binding=binding)
 bound=dict(scene='S',camera='C',context=1,matrix=matrix,projection=projection,inverse=inverse,position=[0,0,0],zoom=1,aspect=1,fov=42,pixelRatio=1,current=True)
 rect=dict(x=0,y=0,width=100,height=100,right=100,bottom=100);mat=[.1,.2,.3,1.]
 clear=dict(id=DESK,ordinal=2,time=10,context=1,currentCanvas=True,sourceBound=True,rect=rect,ratio=1,expected=[100,100],actual=[100,100],viewport=[0,0,100,100],nativeLost=False,valid=True,theme='light',color=mat,documentToken='D',bound=bound,raw=None,rawUnits=None,writes=0,lease=None,kind='clear',method='clear',frame=1,scroll=[0,0])
 draw=dict(clear,ordinal=3,time=11,kind='draw',method='drawElements')
 ev=dict(documentToken='D',bindEvents=[binding],frames=[clear,draw],stats={DESK:dict(draws=1,clears=1,frame=1,badDraws=0)})
 pos(frame_check(ev,{'light':mat},receipts=[br])[DESK]['draws']==1,'exact native prior binding and current clear/draw time')
 for t in (999,-1,True,None,float('nan'),float('inf'),'9'):
  bad=copy.deepcopy(ev);bad['bindEvents'][0]['time']=t;rec=dict(br,binding=bad['bindEvents'][0]);neg(lambda bad=bad,rec=rec:frame_check(bad,{'light':mat},receipts=[rec]),'forged nonfinite/future native binding time')
 # Source documentary native SELECT pair and path, modeled receipts only.
 def part_select_fixture(asset,old,target,path=False,lease=None):
  rr=parts(asset);url='http://127.0.0.1:4000'+ROOT;common=dict(page=0,loader='L',frame='F',documentToken='D',url=url,timeOrigin=1.,raw=None,rawUnits=None,writes=0,lease=lease)
  a=dict(common,ordinal=10,time=10.,documentary=dict(assetMode=asset,part=old));z=dict(common,ordinal=200,time=200.,documentary=dict(assetMode=asset,part=target,partInfo=rr[target][0]+' · source',labelText=rr[target][0]))
  route=expected_part_path(asset,old,target)if path else None;vs=[v for _,v in route]if route is not None else[target];rows=[]
  for i,v in enumerate(vs):
   for j,t in enumerate(('input','change')):
    o=11+2*i+j;rows.append(dict(type=t,ordinal=o,time=float(o),eventToken=o,stage='early',id='evga-doc-part',tag='SELECT',trusted=True,currentWindow=True,targetWindow=False,targetDocument=False,currentTargetNull=False,phase=1,selectValue=v,selectCurrent=True,selectOptions=[dict(value=k,disabled=False,selected=k==v)for k in rr],documentToken='D',url=url,timeOrigin=1.,raw=None,rawUnits=None,writes=0,lease=lease))
  le=[]
  if lease is not None:
   base=dict(token=lease,documentToken='D',raw=None,units=None,writes=0,name=KEY,mode='exclusive');le=[dict(base,ordinal=1,time=1.,stage='request',ifAvailable=True),dict(base,ordinal=2,time=2.,stage='callback',granted=True)]
  return a,z,rows,dict(documentToken='D',events=rows,leaseEvents=le),route
 for asset,old,target,multi,lease in [('direct','134','0',False,None),('history','0','194',False,1),('direct','0','125',True,1),('history','138','194',True,None),('history','194','0',True,None)]:
  a,z,rows,ev,route=part_select_fixture(asset,old,target,multi,lease);used=set();yes(native_part_events(a,z,target,rows,ev,used,route));yes(verify_part_event_ledger([dict(id=0,documents=[dict(frame={'loaderId':'L'},evidence=ev)])],used))
  no(lambda:native_part_events(a,z,target,rows,ev,used,route))
  mutations=[lambda r:r[1].update(selectOptions=[]),lambda r:r[1]['selectOptions'][0].update(selected=not r[1]['selectOptions'][0]['selected']),lambda r:r[1]['selectOptions'][0].update(disabled=True),lambda r:r[1].update(selectOptions=[dict(value=k,disabled=False,selected=k==r[1]['selectValue'])for k in parts('history'if asset=='direct'else'direct')]),lambda r:r[1]['selectOptions'].reverse(),lambda r:r[1]['selectOptions'][0].update(disabled=0),lambda r:r[0].update(selectCurrent=False),lambda r:r[0].update(trusted=False),lambda r:r[1].update(documentToken='X'),lambda r:r[1].update(raw='foreign'),lambda r:r[1].update(lease=-1),lambda r:r[1].update(time=999.),lambda r:r[1].update(eventToken=r[0]['eventToken']),lambda r:r[1].update(ordinal=r[0]['ordinal']),lambda r:r.pop(0),lambda r:r.append(copy.deepcopy(r[-1]))]
  for mut in mutations:
   rr=copy.deepcopy(rows);mut(rr);ee=dict(ev,events=rr);no(lambda rr=rr,ee=ee:native_part_events(a,z,target,rr,ee,set(),route))
  with_extra=copy.deepcopy(ev);with_extra['events'].append(dict(rows[-1],ordinal=999,eventToken=999));no(lambda:verify_part_event_ledger([dict(id=0,documents=[dict(frame={'loaderId':'L'},evidence=with_extra)])],used))
  if route is not None:
   bad=copy.deepcopy(route);bad[0][0]='Foreign';no(lambda:native_part_events(a,z,target,rows,ev,set(),bad))
 # Unique exact EVG both-face table oracle, not a stale distance-matrix
 # source helper. All finite geometry rows remain in source ID/zone order.
 import ast
 tree=ast.parse(pathlib.Path(__file__).read_text());yes(sum(isinstance(n,ast.FunctionDef)and n.name=='table_values'for n in tree.body)==1)
 for v in (state(None),transition(state(None),['mark']),transition(transition(state(None),['face','B']),['mark'])):
  rows=table_values(v);r=solve(v)
  yes(len(rows)==37 and rows==[[p['id'],p['zone'],str(a['score']),str(b['score'])]for p,a,b in zip(SITES,r['faces']['A']['rows'],r['faces']['B']['rows'])])
 # Independently retained static chart source scope, dynamic nested members
 # have no scoped attribute. No global native SVG attribute waiver.
 for id,tags in {'evga-cov-map-A':['rect','text','g','text'],'evga-cov-map-B':['rect','text','g','text'],'evga-cov-zone-chart':['rect','text','path','text','text','text','g','text','text','text']}.items():
  raw=('<svg id="'+id+'" '+STATIC_CHART_SCOPE+'>'+''.join('<'+tag+' '+STATIC_CHART_SCOPE+'></'+tag+'>'for tag in tags)+'</svg>').encode();scope=chart_scope_from_html(raw,id);yes(scope=={(i,)for i in range(len(tags))})
  for bad in (raw.replace(STATIC_CHART_SCOPE.encode(),b'data-astro-cid-foreign',1),raw.replace(b'<g ',b'<g><rect></rect></g><g ',1),raw.replace(b'<rect '+STATIC_CHART_SCOPE.encode(),b'<rect',1)):no(lambda bad=bad:chart_scope_from_html(bad,id))
  yes(native_chart_attrs({'attrs':{STATIC_CHART_SCOPE:''}},{'attrs':{},'tag':'g','path':[2]},scope))
  yes(native_chart_attrs({'attrs':{}},{'attrs':{},'tag':'rect','path':[2,0]},scope))
  no(lambda:native_chart_attrs({'attrs':{STATIC_CHART_SCOPE:''}},{'attrs':{},'tag':'rect','path':[2,0]},scope))
  no(lambda:native_chart_attrs({'attrs':{STATIC_CHART_SCOPE:'foreign'}},{'attrs':{},'tag':'g','path':[2]},scope))
 # Modeled source fractional physical row viewport with exact retained
 # narrow320 summary dimensions, including the classic scrollbar gutter.
 m=dict(rect=[25,321.03125,255,126.15625],client=[255,111],offset=[255,126],scroll=[768,111],clientInset=[0,0],border=['0px']*4,transform='none',direction='ltr',overflow=['auto','auto'],connected=True,documentOwner=True,tag='DIV')
 q=dict(dimensions=dict(client=m['client'],scroll=m['scroll'],rows=3),actual=dict(rect=m['rect'],rowRect=[25,411,768,21.1875],top=0),verticalOffset=0,rowContent=dict(top=89.96875,height=21.1875,clientTop=0),ownerMetricsBefore=m,ownerMetricsAfter=copy.deepcopy(m));v=table_row_port(q);yes(v==[25,321.03125,255,111.15625] and q['rowContent']['top']+q['rowContent']['height']==v[3])
 for delta in (.25,1):
  bad=copy.deepcopy(q);bad['rowContent']['height']+=delta;bad['actual']['rowRect'][3]+=delta;no(lambda bad=bad:table_row_port(bad))
 for field,val in [('offset',[255,127]),('client',[255,112]),('clientInset',[0,1]),('border',['0px','1px','0px','0px']),('transform','matrix(1,0,0,1,0,2)'),('direction','rtl'),('connected',False),('overflow',['visible','visible']),('documentOwner',False)]:
  bad=copy.deepcopy(q);bad['ownerMetricsBefore'][field]=val;bad['ownerMetricsAfter'][field]=val;no(lambda bad=bad:table_physical_port(bad))
 bad=copy.deepcopy(q);bad['ownerMetricsAfter']['rect'][1]+=1;no(lambda:table_physical_port(bad))
 # Modeled actual-shaped native selection with asynchronous pending old
 # source at the same native change bubble, and synchronous cached return.
 def asset_fixture(asset,pending):
  old='history'if asset=='direct'else'direct';oldpart=next(iter(parts(old)));first=next(iter(parts(asset)))
  common=dict(page=0,frame='F',loader='L',documentToken='D',url='http://127.0.0.1:4000'+ROOT,timeOrigin=1.,executionContext=2,raw=None,rawUnits=None,writes=0,lease=None)
  a=dict(common,ordinal=10,time=10.,documentary=dict(assetMode=old,asset=ASSET_STATUS[old],ready='true',assetDisabled=False,part=oldpart))
  z=dict(common,ordinal=20,time=20.,documentary=dict(assetMode=asset,asset=ASSET_STATUS[asset],ready='true',assetDisabled=False,part=first,partInfo=parts(asset)[first][0]+' · source',labelText=parts(asset)[first][0],lidPreview='false',flipPreview='false',loadPreview='true'))
  base=dict(id='evga-doc-asset-mode',tag='SELECT',trusted=True,currentWindow=True,targetWindow=False,targetDocument=False,currentTargetNull=False,selectCurrent=True,documentToken='D',url=common['url'],timeOrigin=1.,raw=None,rawUnits=None,writes=0,lease=None)
  options=lambda value:[dict(value=k,disabled=False,selected=k==value)for k in ('direct','history')]
  rows=[dict(base,type=t,ordinal=11+i,time=11.+i,eventToken=11+i,stage='early',phase=1,selectValue=asset,selectDisabled=False,selectOptions=options(asset),assetStatus=ASSET_STATUS[old],assetPart=oldpart)for i,t in enumerate(('input','change'))]
  value=old if pending else asset;rows.append(dict(base,type='change',ordinal=13,time=13.,eventToken=12,stage='asset-bubble',phase=3,selectValue=value,selectDisabled=pending,selectOptions=options(value),assetStatus=ASSET_LOADING if pending else ASSET_STATUS[asset],assetPart=oldpart if pending else first))
  return a,z,rows,dict(documentToken='D',events=rows,writes=[],leaseEvents=[])
 for asset,pending in (('history',True),('history',False),('direct',False)):
  a,z,rows,ev=asset_fixture(asset,pending);key='Home'if asset=='direct'else'End';used=set();yes(native_asset_events(a,z,asset,key,rows,ev,used));yes(verify_part_event_ledger([dict(id=0,documents=[dict(frame={'loaderId':'L'},evidence=ev)])],used))
  mutations=[lambda r:r[0].update(trusted=False),lambda r:r[1].update(selectCurrent=False),lambda r:r[1].update(selectDisabled=True),lambda r:r[1].update(assetStatus=ASSET_LOADING),lambda r:r[2].update(eventToken=999),lambda r:r[2].update(stage='early'),lambda r:r[2].update(phase=1),lambda r:r[2].update(selectValue='alien'),lambda r:r[2].update(selectDisabled=not pending),lambda r:r[2].update(assetStatus='foreign'),lambda r:r[2].update(documentToken='foreign'),lambda r:r[2].update(raw='foreign'),lambda r:r.pop(2)]
  for mut in mutations:
   bad=copy.deepcopy(rows);mut(bad);ee=dict(ev,events=bad);no(lambda bad=bad,ee=ee:native_asset_events(a,z,asset,key,bad,ee,set()))
  no(lambda:native_asset_events(a,z,asset,'ArrowUp',rows,ev,set()))
  bad=copy.deepcopy(z);bad['documentary']['assetDisabled']=True;no(lambda:native_asset_events(a,bad,asset,key,rows,ev,set()))
 # Exact locus source one-pixel border and score-eight native-shaped
 # lower AA fringe; all other source palette/extent checks unchanged.
 paper=(238,227,206);ink=(40,38,32);border=(72,66,58);im=Image.new('RGB',(74,43),paper);px=im.load()
 for y in range(43):
  for x in range(74):
   a=texture_border_coverage(74,43,2,1,x,y)
   px[x,y]=tuple(rnd(v+(w-v)*a)for v,w in zip(paper,border))
 yes(exact_locus_midpoint_border(74,43,'P01',1,2,im,paper,border))
 for pt in ((2,21),(71,21),(37,2),(37,40)):
  for color in (paper,border,(255,0,255)):
   bad=im.copy();bad.putpixel(pt,color);no(lambda bad=bad:need(exact_locus_midpoint_border(74,43,'P01',1,2,bad,paper,border),'actual source midpoint'))
 no(lambda:need(exact_locus_midpoint_border(74,43,'foreign',1,2,im,paper,border),'source locus owner'))
 c=dict(x=37.5,y=128,charMetrics=[dict(char='8',left=-10,right=87,ascent=116,descent=1)]);boxes=[(46,11,126,130)];im=Image.new('RGB',(172,141),paper);px=im.load()
 for x in range(78,95):
  for y,a in ((128,1),(129,.65),(130,.1)):px[x,y]=tuple(rnd(v+(w-v)*a)for v,w in zip(paper,ink))
 for x in range(78,95):
  yes(exact_score8_lower_fringe(172,141,'8',183,c,boxes,px,x,130,paper,ink))
  for y,color in ((128,paper),(129,paper),(130,ink),(130,(255,0,255)),(131,ink)):
   bad=im.copy();bad.putpixel((x,y),color);no(lambda bad=bad,x=x:need(exact_score8_lower_fringe(172,141,'8',183,c,boxes,bad.load(),x,130,paper,ink),'source score-eight exact adjacent AA tail'))
  no(lambda x=x:need(exact_score8_lower_fringe(172,141,'4',183,c,boxes,px,x,130,paper,ink),'foreign score owner'))
 # Source actual held pointer leaves exact original documented DOM ancestry.
 yes(source_leave_ancestors(DESK)==[('evga-coverage','SECTION'),('evga0807','ARTICLE'),('MAIN','MAIN')]);yes(source_leave_ancestors(DOC)==[('evga-doc-viewport','DIV'),('evga-documentary','SECTION'),('evga0807','ARTICLE'),('MAIN','MAIN')])
 no(lambda:need(source_leave_ancestors(DESK)==[('evga-covistration','SECTION'),('evga0807','ARTICLE'),('MAIN','MAIN')],'copied foreign coverage owner rejected'))
 # Independent rendered model for the exact source zone-bar edges, using
 # CairoSVG only as a modeled raster backend, never a native observation.
 import cairosvg
 def color(x):return '#'+''.join('%02x'%v for v in x)
 s0=state(None);s1=transition(transition(s0,['profile','centre']),['mark']);s2=transition(transition(transition(s1,['face','B']),['profile','rim']),['mark'])
 for st in (s1,s2):
  E=svg_expected(st,'evga-cov-zone-chart')
  for theme in ('light','dark'):
   paper=matte_palette(theme);ink=paper_ink(theme)[1];grid=(146,134,116)if theme=='dark'else(136,125,110);fA=(231,184,120)if theme=='dark'else(146,90,37);fB=(167,182,179)if theme=='dark'else(100,124,131)
   for w in (255,672):
    h=round(w*224/320);scale=min(w/320,h/224);tx=(w-320*scale)/2;ty=(h-224*scale)/2
    svg=[f'<rect x="0" y="0" width="320" height="224" fill="{color(paper)}"/>','<path d="M38 40 H292 M38 109 H292 M38 178 H292 M38 40 V178" fill="none" stroke="'+color(grid)+'" stroke-width=".8"/>']
    bars=[e for e in E if e['paint']=='bar'and e['attrs']['height']>0]
    for e in bars:
     a=e['attrs'];f=fA if e['bar']['face']=='A'else fB;svg.append('<rect '+' '.join(f'{k}="{a[k]}"'for k in ('x','y','width','height'))+f' fill="{color(f)}" stroke="{color(ink)}" stroke-width=".5"/>')
    body='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 224" width="320" height="224">'+''.join(svg)+'</svg>';im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=body.encode(),output_width=w,output_height=h))).convert('RGB');T=[scale,0,0,scale,tx,ty]
    for e in bars:
     f=fA if e['bar']['face']=='A'else fB;yes(evg_zone_bar_edges(im,T,[0,0,w,h],e,f,ink,paper,E)>=12)
    e=bars[0];a=e['attrs'];f=fA if e['bar']['face']=='A'else fB;cx=tx+a['x']*scale;top=ty+(a['y']+3)*scale;bottom=ty+(a['y']+a['height']-3)*scale
    for v in (paper,(255,0,255)):
     bad=im.copy();draw=ImageDraw.Draw(bad);draw.rectangle((math.floor(cx)-2,math.ceil(top),math.floor(cx)+2,math.floor(bottom)),fill=v)
     no(lambda bad=bad:evg_zone_bar_edges(bad,T,[0,0,w,h],e,f,ink,paper,E))
 # Independent rendered source map edge model, separate from retained native
 # old-map positives and the mandatory fresh native caption-corrected map.
 e0=next(e for e in svg_expected(state(None),'evga-cov-map-A')if e['paint']=='cell'and e['cell']['id']=='P19')
 for theme in ('light','dark'):
  paper=matte_palette(theme)
  for role,scores in (('cell',range(13)),('cell selected',(0,1,4,8,12)),('cell matched',(0,1,4,8,12))):
   for score in scores:
    e=copy.deepcopy(e0);a=e['attrs'];a['class']=role;e['cell']['score']=score;fill=tuple(bytes.fromhex(score_color(score)[1:]));a['fill']=score_color(score);outline=(255,245,223)if role=='cell selected'else(214,173,106)if role=='cell matched'else(98,87,73);stroke=2.5 if role=='cell selected'else 2 if role=='cell matched'else .7
    for w in (255,672):
     scale=w/320;X,Y=a['x'],a['y'];body=f'<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><rect width="320" height="320" fill="{color(paper)}"/><rect x="{X}" y="{Y}" width="32" height="32" rx="2" fill="{color(fill)}" stroke="{color(outline)}" stroke-width="{stroke}"/></svg>'
     im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=body.encode(),output_width=w,output_height=w))).convert('RGB');T=[scale,0,0,scale,0,0]
     yes(evg_cell_edges(im,T,[0,0,w,w],e,fill,outline,paper,[e])>=12)
     if score in(0,1)and w==255:
      # Remove the actual source outer edge entirely or replace it with
      # off-palette pixels while preserving the source interior.
      for badcolor in (paper,(255,0,255)):
       bad=im.copy();draw=ImageDraw.Draw(bad);cx=X*scale;yy=Y*scale
       draw.rectangle((math.ceil(cx+4*scale),math.floor(yy)-2,math.floor(cx+28*scale),math.floor(yy)+1),fill=badcolor)
       no(lambda bad=bad:evg_cell_edges(bad,T,[0,0,w,w],e,fill,outline,paper,[e]))
 # Source V3 modeled label receipt for exact historic top header geometry,
 # independently reprojected from the preserved group centre, never native.
 anchor=[-.12075000151991844,1.9182500056922436,-.7905000084638596];expected={'labelAnchors':{'history':{'194':anchor}},'directPreviewAnchors':{}}
 def label_model(W,cy=251.765625,check=True):
  H=340;cx=25;p,t=HISTORY_VIEWS['front'];B=HISTORY_BOUNDS['front'];z=normalized(sub(p,t));x=normalized(cross([0,1,0],z));y=cross(z,x);aspect=W/H
  depthFit=0
  for X in (B[0][0],B[1][0]):
   for Y in (B[0][1],B[1][1]):
    for Z in (B[0][2],B[1][2]):
     d=sub([X,Y,Z],p);depth=-sum(i*j for i,j in zip(d,z));depthFit=max(depthFit,abs(sum(i*j for i,j in zip(d,x)))/(depth*aspect),abs(sum(i*j for i,j in zip(d,y)))/depth)
  fov=max(38,math.degrees(2*math.atan(depthFit/.88)));f=1/math.tan(math.radians(fov)/2);near,far=.006,15
  c=dict(kind='documentary',asset='history',lidPreview='false',flipPreview='false',loadPreview='true',matrix=[*x,0,*y,0,*z,0,*p,1],projection=[f/aspect,0,0,0,0,f,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*far*near/(far-near),0],rect=dict(x=cx,y=cy,width=W,height=H,right=cx+W,bottom=cy+H))
  XX,YY,_=project(c,anchor);ax,ay=XX-cx,YY-cy;need(abs(ax-(W/2+.438157))<.00001 and abs(ay-38.466454)<.00001,'source known modeled original historic group-centre coordinates')
  w,h=150.,49.347;wantX=XX-w/2;wantY=YY-1.1*h;left=min(max(wantX,cx+.5),cx+W-w-.5);top=min(max(wantY,cy+.5),cy+H-h-.5);bounds=[left,top,w,h]
  data=dict(anchorX=str(ax),anchorY=str(ay),sourcePart='194',sourceAsset='history',shifted=str(left!=wantX or top!=wantY).lower()) if check else {}
  style=dict(font='"TeX Gyre Schola", serif',size='15.04px',weight='400',fontStyle='normal',color='rgb(17, 17, 17)',opacity='1',transform='none',letterSpacing='normal');query=font_query(style);fonts=[dict(family='TeX Gyre Schola',status='loaded',weight='400',style='normal')]
  text=HISTORY_PARTS['194'][0];owner=dict(path=[],tag='DIV',connected=True,within=True,rect=bounds);face=ImageFont.truetype(FONT_PATHS['TeX Gyre Schola/400'],15);lines=[];members=[]
  for j,(start,word)in enumerate(((0,'Historical top'),(15,'headers'))):
   length=face.getlength(word);X=left+(w-length)/2;Y=top+6+18.8*j;lines.append([X,Y,length,14.])
   for i,ch in enumerate(word):
    if ch.isspace():continue
    adv=face.getlength(word[:i+1])-face.getlength(word[:i]);members.append(dict(style,char=ch,node=0,offset=start+i,end=start+i+1,owner=owner.copy(),rect=[X+face.getlength(word[:i]),Y,adv,14.],fontReady=True,fontQuery=query))
  nodes=[dict(owner,node=0,text=text,lines=lines)]
  rect=dict(zip(('x','y','width','height'),bounds));d=dict(assetMode='history',part='194',label=check,labelText=text,labelHidden=not check,labelDataset=data,labelRect=dict(rect,right=left+w,bottom=top+h),lidPreview='false',flipPreview='false',loadPreview='true')
  v=dict(id='evga-doc-part-label',tag='DIV',rootTag='DIV',owner=True,parent='evga-doc-viewport',canvas=DOC,checked=check,theme='light',documentToken='D',timeOrigin=1.,hidden=not check,dataset=data,viewport=[cx,cy,W,H],text=text,position='absolute',pointerEvents='none',zIndex='1',visibility='visible'if check else'hidden',opacity='1',display='block'if check else'none',offsetOwner=True,boxSizing='border-box',whiteSpace='normal',overflowWrap='anywhere',wordBreak='normal',transform='none',rect=rect,client=[W+50,844],labelClient=[148,47],labelScroll=[148,47],rootFontSize='16px',left=str(left-cx)+'px',top=str(top-cy)+'px',maxWidth=str(.8*W)+'px',background='rgb(245, 241, 230)',border='rgb(41, 39, 32)',style=style,fontReady=True,fontQuery=query,nodes=nodes,members=members,fonts=fonts)
  a=dict(documentary=d,theme='light',documentToken='D',timeOrigin=1.,client=v['client']);return dict(floatingLabelBefore=v,floatingLabelAfter=copy.deepcopy(v)),a,c
 for W in (255,325):
  q,a,c=label_model(W);yes(floating_label_geometry(q,a,a,c,expected)[1]==252.265625)
  for mutation in ('anchorX','anchorY','wrong-part','wrong-asset','wrong-shift','outside','scroll','owner','root-size','member-style','all-size0','all-size999','all-size2','tiny-width','swapped-range','foreign-lines','root-rem','foreign-node','transformed','wrong-max','snapshot','hidden-data'):
   q1=copy.deepcopy(q);a1=copy.deepcopy(a);v=q1['floatingLabelBefore'];d=a1['documentary']
   if mutation in ('anchorX','anchorY'):v['dataset'][mutation]=str(float(v['dataset'][mutation])+10);d['labelDataset']=v['dataset']
   elif mutation=='wrong-part':v['dataset']['sourcePart']='77';d['labelDataset']=v['dataset']
   elif mutation=='wrong-asset':v['dataset']['sourceAsset']='direct';d['labelDataset']=v['dataset']
   elif mutation=='wrong-shift':v['dataset']['shifted']='false';d['labelDataset']=v['dataset']
   elif mutation=='outside':v['rect']['y']-=16;d['labelRect']['y']-=16;v['top']='-15.5px'
   elif mutation=='scroll':v['labelScroll'][1]=v['labelClient'][1]+1
   elif mutation=='owner':v['offsetOwner']=False
   elif mutation=='root-size':v['style']['size']='999px';v['fontQuery']=font_query(v['style'])
   elif mutation=='member-style':v['members'][0]['size']='999px';v['members'][0]['fontQuery']=font_query(v['members'][0])
   elif mutation.startswith('all-size'):
    size=mutation.removeprefix('all-size')+'px';v['style']['size']=size;v['fontQuery']=font_query(v['style'])
    for member in v['members']:member['size']=size;member['fontQuery']=font_query(member)
   elif mutation=='tiny-width':
    for member in v['members']:member['rect'][2]=.001
   elif mutation=='swapped-range':v['members'][0]['rect'],v['members'][1]['rect']=v['members'][1]['rect'],v['members'][0]['rect']
   elif mutation=='foreign-lines':v['nodes'][0]['lines']=[[0,0,1,1]]
   elif mutation=='root-rem':v['rootFontSize']='99px'
   elif mutation=='foreign-node':v['nodes'][0]['path']=[1];v['members'][0]['owner']['path']=[1]
   elif mutation=='transformed':v['transform']='matrix(1, 0, 0, 1, 0, -15)'
   elif mutation=='wrong-max':v['maxWidth']='999px'
   elif mutation=='snapshot':d['labelRect']['x']+=5
   else:v['hidden']=True;d['labelHidden']=True
   q1['floatingLabelAfter']=copy.deepcopy(v);no(lambda q1=q1,a1=a1,c=c:floating_label_geometry(q1,a1,a1,c,expected))
  q,a,c=label_model(W,cy=-50);yes(floating_label_geometry(q,a,a,c,expected,screen=False) is not None);no(lambda:floating_label_geometry(q,a,a,c,expected))
  for mutation in ('reversed-lines','unused-line'):
   q1=copy.deepcopy(q);v=q1['floatingLabelBefore'];lines=v['nodes'][0]['lines']
   if mutation=='reversed-lines':lines.reverse()
   else:
    # Exact owner-contained third rectangle with no source glyph and valid height.
    # Overlap of extents is allowed by generic line_anchor but no member owns it.
    X,Y,L,H=lines[-1];lines.append([X,Y+2,L,H])
   q1['floatingLabelAfter']=copy.deepcopy(v);no(lambda:floating_label_geometry(q1,a,a,c,expected,screen=False))
  q,a,c=label_model(W,check=False);yes(floating_label_geometry(q,a,a,c,expected) is None);q['floatingLabelBefore']['dataset']=dict(anchorX='1');q['floatingLabelAfter']['dataset']=dict(anchorX='1');a['documentary']['labelDataset']=dict(anchorX='1');no(lambda:floating_label_geometry(q,a,a,c,expected))
 print(json.dumps(dict(positive=positive,negative=negative)))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--selftest',action='store_true');ap.add_argument('--input');ap.add_argument('--jobs');ap.add_argument('--revision');ap.add_argument('--run');ap.add_argument('--independent');ap.add_argument('--prior-root');ap.add_argument('--prior-check-only',action='store_true');ap.add_argument('--prior2-root');ap.add_argument('--prior2-check-only',action='store_true');a=ap.parse_args()
 if a.selftest:selftest();return
 need(a.independent,'exact independently built current root');ind=pathlib.Path(a.independent)
 if a.prior2_check_only:
  need(a.prior2_root and not a.prior_check_only,'exact second historical root');print(json.dumps(prior2_history(a.prior2_root,ind)));return
 need(a.prior_root,'exact first historical root');m=prior_history(a.prior_root,ind)
 if a.prior_check_only:print(json.dumps(m));return
 need(a.prior2_root,'exact second historical root');prior2_history(a.prior2_root,ind)
 root=pathlib.Path(a.input);jobs=read(a.jobs)['jobs'];need(len(jobs)==14 and len({j['id']for j in jobs})==14,'exact thirteen capture jobs plus strict union');official={j['name']:j for j in jobs};need(set(official)=={'strict-union',*['capture ('+c+')'for c in CASES]},'exact official job roster')
 need({p.name for p in root.iterdir()if p.is_dir()}=={'evg-0807-'+c for c in CASES},'exact thirteen actual artifact directories')
 rows=[]
 for case in CASES:
  job=official['capture ('+case+')'];need(job['conclusion']=='success'and str(job['run_id'])==a.run and job['head_sha']==a.revision and job['run_attempt']==1,'official third natural actual capture GREEN '+case)
  d=root/('evg-0807-'+case);runner=inventory(d);need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==a.run and runner['GITHUB_SHA']==a.revision and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']==BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64'and bool(runner['RUNNER_NAME']),'exact actual official artifact runner identity')
  rows.append(verify(d,case,a.revision,ind))
 need(len(rows)==13,'all exact actual native case receipts');print(json.dumps({'revision':a.revision,'run':a.run,'rows':rows},indent=2))
if __name__=='__main__':main()
