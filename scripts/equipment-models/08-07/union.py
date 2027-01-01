"""Independent additive actual-native QA verifier. No instrument or biological claim."""
import argparse,base64,copy,functools,gzip,struct,hashlib,io,json,math,pathlib,re,sys,urllib.parse,subprocess,zipfile
from fontTools.ttLib import TTFont
from collections import Counter
from PIL import Image,ImageDraw,ImageFont
from ray import nearest,nearest_documentary,ray as independent_ray,project,point
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/08-07/review/';ENTRY=ROOT+'index.html'
BRANCH='refs/heads/equipment/qa-08-07-evg810-fifth-source-v4'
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
def registered_p36_pixels(im,clip,c,g,idx,m,tex,w,h,expected,row,a,kind,accepted,other):
 # Only the independently retained actual P36 plaque in this exact
 # desktop cards compositor. Whole backing origin is witnessed by
 # distributed native paper/matte perimeter; current original texture,
 # UV footprint, five reciprocal source rays and original support
 # thresholds remain mandatory. No arbitrary shift or lower count.
 if other is None or other.size!=im.size or row is None or a is None or row['name']not in ('light-desk-cards','dark-desk-cards')or row['selector']!='#'+DESK or a['client']!=[1425,1000] or c['kind']!='desk' or c['rendererCanvas']!=DESK or c['pixelRatio']!=1 or clip!=[32,160,1393,841] or im.size!=(1361,681) or c['backing']!=[1360,680]:return set()
 R=c['rect']
 if R!={'x':32.5,'y':160.421875,'width':1360,'height':680,'right':1392.5,'bottom':840.421875}:return set()
 if idx!=152 or any(m.get(k)!=v for k,v in dict(name='Locus plaque B P36',path=[152],owner=['inspect','B','P36'],material='ffffff',materialName='',visible=True,ancestorVisible=True,transparent=False,opacity=1,side=2,glazing=False).items()) or expected['texts'].get(m['name'])!={'text':'P36','size':[74,43],'face':[.036,.021]}or tex.size!=(74,43)or abs(w-.036)>1e-8 or abs(h-.021)>1e-8:return set()
 matte=matte_palette(a['theme']);paper=paper_ink(a['theme'])[0]
 for yy in (10,90,340,540,670):
  if im.getpixel((0,yy))!=paper or any(im.getpixel((xx,yy))!=matte for xx in (1,2,1359,1360)):return set()
 for xx in (18,68,1168,1348):
  if im.getpixel((xx,680))!=paper or any(im.getpixel((xx,yy))!=matte for yy in (0,1,678,679)):return set()
 W,H=tex.size;dst=(math.floor(R['x']+.5),math.floor(R['y']+.5))
 uv_offsets=((0,0),(1,0),(1,1),(0,1));projected=[project(c,point(m['matrix'],[u*w,v*h,0]))for u,v in ((-.5,-.5),(-.5,.5),(.5,-.5),(.5,.5))]
 if not all(-1<z<1 for X,Y,z in projected):return set()
 p=[(dst[0]+(X-R['x'])*c['backing'][0]/R['width']-clip[0],dst[1]+(Y-R['y'])*c['backing'][1]/R['height']-clip[1])for X,Y,z in projected]
 lx,rx=math.floor(min(q[0]for q in p)),math.ceil(max(q[0]for q in p));ly,ry=math.floor(min(q[1]for q in p)),math.ceil(max(q[1]for q in p))
 if not(0<=lx<rx<=im.width and 0<=ly<ry<=im.height and rx-lx<=20 and ry-ly<=14):return set()
 ok=set()
 for py in range(ly,ry):
  for px in range(lx,rx):
   if (px,py)in accepted:continue
   sx=R['x']+(clip[0]+px-dst[0])*R['width']/c['backing'][0];sy=R['y']+(clip[1]+py-dst[1])*R['height']/c['backing'][1]
   uv=[local_uv(c,m,sx+dx,sy+dy,w,h,W,H)for dx,dy in uv_offsets]
   pixel=im.getpixel((px,py))
   # These are exact independently retained source-opaque P36 colors in
   # both matched themes, bounded to one native integer RGB unit. Keep
   # the original source UV/ink/paper gates as separate necessary proof.
   palette=((228,217,197),(230,220,199),(231,220,200),(232,221,201),(233,222,202),(234,223,203))if kind=='paper'else((115,110,99),(129,123,111),(132,126,113),(143,136,123),(145,138,125),(146,139,126),(152,145,131),(155,148,133),(162,154,139),(163,155,140),(165,157,142),(169,161,145),(175,167,151),(176,167,151),(177,168,152),(178,169,153),(182,174,157),(184,175,159))
   if pixel!=other.getpixel((px,py))or min(color_distance(pixel,v)for v in palette)>1 or any(v is None for v in uv)or not projected_plaque_pixel(tex,uv,pixel,kind):continue
   hits=[nearest(c,g,sx+dx,sy+dy)for dx,dy in ((.5,.5),*uv_offsets)]
   if all(v and v['mesh']==idx and v['uuid']==m['uuid']for v in hits):ok.add((px,py))
 return ok

def texture_projected(im,clip,c,g,expected,row=None,a=None,other=None):
 rows=[(i,m)for i,m in enumerate(g['meshes'])if m['name']in expected['texts']];need(len(rows)==88,'exact all eighty-eight authored plaque meshes')
 for idx,m in rows:
  if not m['visible']:continue
  tex=texture_pixels(m['texture'],m['uuid'],expected['texts'][m['name']]);W,H=tex.size;xs=m['position'][0::3];ys=m['position'][1::3];w=max(xs)-min(xs);h=max(ys)-min(ys)
  call=m['texture']['call'];b=call['whole'];region=[max(1,math.floor(call['x']-b['left'])-1),max(1,math.floor(call['y']-b['ascent'])-1),min(W-1,math.ceil(call['x']+b['right'])+1),min(H-1,math.ceil(call['y']+b['descent'])+1)]
  accepted=set();registered=False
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
   if registered or not(len(ok)>=3 and any(abs(A[0]-B[0])+abs(A[1]-B[1])>=2 for A in ok for B in ok)):
    if m['name']=='Locus plaque B P36':
     ok=registered_p36_pixels(im,clip,c,g,idx,m,tex,w,h,expected,row,a,kind,accepted,other);registered=True
   need(len(ok)>=3 and any(abs(A[0]-B[0])+abs(A[1]-B[1])>=2 for A in ok for B in ok),'actual exact nearest projected source plaque '+kind+' support '+m['name']);accepted.update(ok)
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
 delta=r[0]+r[2]-last
 exact_seven=e['paint']=='cellInk' and e['text'] in('P07','P17','P27','P37')and e['path']==[2,int(e['text'][1:])-1,2]and t[0]==2.1 and size==14
 need(abs(r[0]-first)<=.10 and (abs(delta)<=1.125 or exact_seven and 1.125<delta<=1.125+1/64),'actual native chart text row spans exact anchored character advances')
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
   if not legal and s==2.375 and not horizontal and e['path'] in ([6,i,1]for i in range(6)) and .43<=moment-center<=.62:
    outside=bool(farOut)and all(c[2]>=.98 and abs(c[1])<=.025 for c in farOut)
    if not outside and side==3 and e['path']==[6,2,1] and abs(center%1-.125)<=1e-9:
     fringe=math.floor(center)+1;other=[c for k,c,d in zip(used,coeff,inside)if d<=-max(1.0,.25*s+.55)and k!=fringe];f=[c for k,c,d in zip(used,coeff,inside)if k==fringe and d<=-max(1.0,.25*s+.55)]
     outside=len(other)>=2 and len(f)==1 and .23<=f[0][1]<=.27 and f[0][0]<=.015 and f[0][2]>=.72 and all(c[2]>=.98 and abs(c[1])<=.025 for c in other)
    legal=bool(farIn)and outside and all(c[0]>=.98 and abs(c[1])<=.025 for c in farIn)and max(.16,.5*s-.23)<=stroke<=.5*s+.25
   if not legal and side==0 and s in (1.015625,2.1968470982142856)and e['bar']['zone']=='middle' and e['attrs']['y']==155 and e['attrs']['height']==23 and e['path'] in ([6,2,1],[6,3,1]):
    fringe=math.floor(center)-1
    other=[c for k,c,d in zip(used,coeff,inside)if d<=-max(1.0,.25*s+.55) and k!=fringe]
    f=[c for k,c,d in zip(used,coeff,inside)if k==fringe and d<=-max(1.0,.25*s+.55)]
    legal=bool(farIn)and len(other)>=2 and len(f)==1 and .035<=f[0][1]<=.075 and f[0][0]<=.012 and f[0][2]>=.92 and all(c[0]>=.98 and abs(c[1])<=.025 for c in farIn)and all(c[2]>=.98 and abs(c[1])<=.025 for c in other)and max(.16,.5*s-.23)<=stroke<=.5*s+.25 and abs(moment-center)<=.45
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
   sealed_external_rows(ev,d['terminal'],rows)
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

def direct_console_edge_support(row,c,g,mesh,X,Y,im,other,a,other_theme,label,other_label):
 # Exact independently reproduced native antialiased transition at the
 # narrow 320 direct cabinet edge. It is not opaque solid color evidence:
 # independently resolve all 16 source surface samples plus both adjacent
 # pixels and require the same fixed 12/16 source coverage in both themes.
 if not(row['name']=='dark-direct-console'and row['selector']=='#'+DOC and a['client']==[305,844] and a['documentary']['part']=='63' and c['kind']=='documentary'and c['asset']=='direct'and preview_key(c)=='001' and c['backing']==[255,340]and c['pixelRatio']==1 and other_theme=='light'):return False
 ident=dict(name='Lower_chamber_cabinet',originalName='Lower_chamber_cabinet',path=[0,0,0],owner='0',material='2f3235',materialName='Black coated cabinetry',transparent=False,opacity=1,side=2,glazing=False,visible=True,ancestorVisible=True)
 if any(mesh.get(k)!=v for k,v in ident.items()) or not (0<X<im.width-1 and 0<=Y<im.height):return False
 sx=X+row['clip'][0]+.5;sy=Y+row['clip'][1]+.5
 for b in (label,other_label):
  if b is not None:
   x,y,w,h=b
   if x-1.5<=sx<=x+w+1.5 and y-.5<=sy<=y+h+.5:return False
 offsets=(-.375,-.125,.125,.375)
 def source_class(x,y):
  hit=nearest(c,g,x,y)
  if hit is None:return 'miss'
  return 'cabinet'if g['meshes'][hit['mesh']]['uuid']==mesh['uuid']else'other'
 if any(source_class(sx+dx,sy+dy)!=('cabinet'if dx<.375 else'miss')for dy in offsets for dx in offsets):return False
 if any(source_class(sx-1+dx,sy+dy)!='cabinet'or source_class(sx+1+dx,sy+dy)!='miss'for dy in offsets for dx in offsets):return False
 opaque=(41,44,46);light_matte=matte_palette('light');dark_matte=matte_palette('dark')
 if im.getpixel((X-1,Y))!=opaque or other.getpixel((X-1,Y))!=opaque or im.getpixel((X+1,Y))!=dark_matte or other.getpixel((X+1,Y))!=light_matte:return False
 return all(color_distance(image.getpixel((X,Y)),tuple(.75*q+.25*m for q,m in zip(opaque,matte)))<=1 for image,matte in ((im,dark_matte),(other,light_matte)))
def direct_console_lcd_support(row,c,a,q,pair,oa,oq,label,other_label,sx,sy,pixel,other_pixel):
 # Only the actual Schola monitor label LCD fringe on the exact source
 # direct-console captures. The full label glyph/range/palette proofs are
 # independently checked in both screenshots before this ownership test.
 if row['name'] not in ('light-direct-console','dark-direct-console') or a['client'] not in ([375,844],[753,844]) or a['documentary']['part']!='63' or oa['documentary']['part']!='63' or c['kind']!='documentary' or c['asset']!='direct' or preview_key(c)!='001':return False
 if label is None or label!=other_label or a['client']!=oa['client'] or q['floatingLabelBefore'] is None or oq['floatingLabelBefore'] is None:return False
 v,w=q['floatingLabelBefore'],oq['floatingLabelBefore']
 if v['text']!=w['text'] or v['text']!='Monitor enclosure and screen' or v['theme']==w['theme'] or v['dataset']!=w['dataset'] or v['dataset'].get('sourcePart')!='63' or v['dataset'].get('sourceAsset')!='direct' or v['dataset'].get('shifted')!='false':return False
 # Require the exact current native source member rather than any
 # arbitrary colored patch inside the floating label border box.
 char,offset,sign=('n',2,1)if a['client'][0]==375 else('M',0,-1)
 def member(t):
  z=[m for m in t['members']if m['node']==0 and m['char']==char and m['offset']==offset and m['end']==offset+1]
  return z[0]if len(z)==1 else None
 m,n=member(v),member(w)
 if m is None or n is None or {k:t for k,t in m.items()if k!='color'}!={k:t for k,t in n.items()if k!='color'}:return False
 if m['size']!='15.04px' or m['fontStyle']!='normal' or m['weight']!='400' or m['fontReady'] is not True or m['fontQuery']!='normal 400 15.04px "TeX Gyre Schola"' or m['letterSpacing']!='-0.376px' or m['opacity']!='1' or m['owner']!={'path':[],'tag':'DIV','connected':True,'within':True,'rect':list(label)}:return False
 x,y,W,H=m['rect']
 if not (x<=sx<=x+W and y<=sy<=y+H):return False
 lp,li=paper_ink('light');dp,di=paper_ink('dark')
 L,D=(pixel,other_pixel)if a['theme']=='light'else(other_pixel,pixel)
 if m['color']!=('rgb(17, 17, 17)'if a['theme']=='light'else'rgb(238, 229, 213)')or n['color']!=('rgb(238, 229, 213)'if a['theme']=='light'else'rgb(17, 17, 17)'):return False
 A=[(p-q)/(r-q)for p,q,r in zip(L,lp,li)];B=[(p-q)/(r-q)for p,q,r in zip(D,dp,di)]
 if not all(0<=v<=1 for v in A+B) or max(abs(x-y)for x,y in zip(A,B))>.08:return False
 profiles=(((.17,.22),(.43,.49),(.75,.81)),((.23,.29),(.50,.55),(.78,.84))) if char=='n' else (((.98,1),(.93,.98),(.75,.80)),((.98,1),(.95,.99),(.81,.86)))
 return all(all(lo<=v<=hi for v,(lo,hi)in zip(x,bounds)) and all(sign*(v-u)>=0 for u,v in zip(x,x[1:]))for x,bounds in zip((A,B),profiles))
def source_mesh_identity(mesh,name,path,owner,material,materialName,transparent,opacity):
 return mesh is not None and all(mesh.get(k)==v for k,v in dict(name=name,originalName=name,path=path,owner=owner,material=material,materialName=materialName,transparent=transparent,side=2,glazing=transparent,visible=True,ancestorVisible=True).items()) and type(mesh.get('opacity'))in(int,float)and abs(mesh['opacity']-opacity)<=1e-9
def original_glass_pair(L,D):
 return color_distance(L,matte_palette('light'))<=110 and color_distance(D,matte_palette('dark'))<=110 and sum(L)>sum(D)
def historical_glass_edge_support(row,c,g,glass,X,Y,im,other,a,other_theme,label,other_label):
 # Separate native edge evidence, never counted as opaque model foreground
 # or ordinary clear transmission and no relaxation of the old glass gate.
 if c['kind']!='documentary'or c['asset']!='history'or c['pixelRatio']!=1 or preview_key(c)!='001'or row['selector']!='#'+DOC:return False
 sx=X+row['clip'][0]+.5;sy=Y+row['clip'][1]+.5;theme=a['theme']
 if theme not in ('light','dark')or other_theme==theme:return False
 for b in (label,other_label):
  if b is not None:
   x,y,w,h=b
   if x-1.5<=sx<=x+w+1.5 and y-1.5<=sy<=y+h+1.5:return False
 def pixel(x,y):
  here=im.getpixel((x,y));there=other.getpixel((x,y))
  return (here,there)if theme=='light'else(there,here)
 def own(x,y,documentary=False):
  h=nearest(c,g,x,y,documentary=documentary)
  return g['meshes'][h['mesh']]if h is not None else None
 offsets=(-.375,-.125,.125,.375)
 if row['name'] in ('light-history-whole','dark-history-whole')and a['documentary']['part']=='119' and a['client'][0]>=1000 and c['backing']==[1360,676] and c['rect']['x']==32.5 and im.size==(1361,678):
  if not (1<X<im.width-2 and 2<=Y<im.height-2 and source_mesh_identity(glass,'Side_clear_inspection001',[0,0,155],'154','cedfdd','Clear cabinet glazing',True,.15000000596046448)):return False
  def opaque(m):return source_mesh_identity(m,'Main_glass_frame_upright002',[0,0,125],'123','556569','Carriage hard coat',False,1)
  def clear(m):return m is not None and m['uuid']==glass['uuid']
  # Four-by-four source subpixels split horizontally 8 opaque / 8 clear.
  for dy in offsets:
   for dx in offsets:
    m=own(sx+dx,sy+dy);u=own(sx+dx,sy+dy,True)
    if dx<0:
     if not(opaque(u)and opaque(m)):return False
    elif u is not None or not clear(m):return False
    if not opaque(own(sx-1+dx,sy+dy,True))or own(sx+1+dx,sy+dy,True)is not None or not clear(own(sx+1+dx,sy+dy)):return False
  # The actual retained paired image proves the fractional CSS left
  # margin occupies the first screenshot column; the remaining 1360
  # physical pixel columns are the native 1360-wide backing. Verify
  # distributed matte at both sides, not merely the source crop box.
  for yy in range(Y-2,Y+3):
   if pixel(0,yy)!=(paper_ink('light')[0],paper_ink('dark')[0])or any(pixel(xx,yy)!=(matte_palette('light'),matte_palette('dark'))for xx in (1,2,im.width-2,im.width-1)):return False
  R=c['rect'];px=R['x']+(sx-math.floor(R['x']+.5))*R['width']/c['backing'][0];py=R['y']+(sy-math.floor(R['y']+.5))*R['height']/c['backing'][1]
  # Same source vertical edge is stable over the actual compositor
  # one-pixel-height interpolation; both registered ordinates must hit
  # the same exact original opaque owner.
  if not opaque(own(px,py,True))or not opaque(own(px,sy,True)):return False
  L,D=pixel(X,Y);left=pixel(X-1,Y);right=pixel(X+1,Y)
  # The source transparent right neighbor is an independently retained
  # actual light/dark glass transmission anchor, not arbitrary pixels
  # satisfying the looser ordinary clear-only predicate. One 8-bit
  # channel quantization step is permitted around each exact native RGB.
  if left!=((64,76,77),(64,76,77))or not original_glass_pair(*right)or color_distance(right[0],(207,209,196))>1 or color_distance(right[1],(111,117,111))>1:return False
  return L==D and color_distance(L,left[0])<=2 and L==(62,74,75)
 if row['name'] in ('light-history-rack','dark-history-rack')and a['documentary']['part']=='162' and a['client']==[753,844] and c['backing']==[703,360] and c['rect']['width']==703 and im.size==(703,362):
  if not (0<=X<im.width and 1<=Y<im.height-1 and source_mesh_identity(glass,'Side_clear_inspection',[0,0,154],'154','cedfdd','Clear cabinet glazing',True,.15000000596046448)):return False
  def opaque(m):return source_mesh_identity(m,'Sidecar_accessory_rack',[0,0,156],'156','d7d7cd','Secondary module warm cream',False,1)
  def clear(m):return m is not None and m['uuid']==glass['uuid']
  # The independent original source ray roster is exactly three clear
  # rows and one lower row of the same opaque rack; bounding neighbors
  # must be actual glass and same source solid, respectively.
  for dy in offsets:
   for dx in offsets:
    m=own(sx+dx,sy+dy,True)
    if dy<.375:
     if m is not None or not clear(own(sx+dx,sy+dy)):return False
    elif not opaque(m):return False
    if own(sx+dx,sy-1+dy,True)is not None or not clear(own(sx+dx,sy-1+dy))or not opaque(own(sx+dx,sy+1+dy,True)):return False
  L,D=pixel(X,Y);above=pixel(X,Y-1);below=pixel(X,Y+1)
  if above!=((203,208,197),(107,115,113))or below!=((247,244,222),(247,244,222))or not original_glass_pair(*above):return False
  def legal(p,start,end,lo,hi,maxerr):
   delta=[v-u for u,v in zip(start,end)];den=sum(d*d for d in delta)
   alpha=sum((x-u)*d for x,u,d in zip(p,start,delta))/den
   return lo<=alpha<=hi and max(abs(x-(u+alpha*d))for x,u,d in zip(p,start,delta))<=maxerr
  return legal(L,above[0],below[0],.62,.72,4)and legal(D,above[1],below[1],.78,.86,3)
 return False
def history_rack_toe_support(row,c,g,mesh,X,Y,im,other,a,other_theme,label,other_label):
 # Exact original 320 dark history rack diagonal toe silhouette. Two
 # independent finite ray quadratures identify the same source boundary;
 # they are geometric witnesses, never a claim of the unknown native
 # multisample positions. Both adjacent pixels and exact shared half
 # coverage of the source matte and source solid must be present.
 if not(row['name']=='dark-history-rack'and row['selector']=='#'+DOC and a['client']==[305,844] and a['documentary']['part']=='162' and c['kind']=='documentary'and c['asset']=='history'and preview_key(c)=='001' and c['backing']==[255,340]and c['pixelRatio']==1 and other_theme=='light'):return False
 if not source_mesh_identity(mesh,'Sidecar_toe',[0,0,171],'166','1f2c2b','Dry shadowing gasket',False,1)or not(0<X<im.width-1 and 0<=Y<im.height):return False
 sx=X+row['clip'][0]+.5;sy=Y+row['clip'][1]+.5
 for b in (label,other_label):
  if b is not None:
   x,y,w,h=b
   if x-1.5<=sx<=x+w+1.5 and y-.5<=sy<=y+h+.5:return False
 def actual(x,y):
  v=nearest(c,g,x,y)
  if v is None:return 'M'
  return 'H'if g['meshes'][v['mesh']]['uuid']==mesh['uuid']else'O'
 offsets=(-.375,-.125,.125,.375)
 want=('MHHH','MHHH','MMHH','MMHH')
 if any(''.join(actual(sx+dx,sy+dy)for dx in offsets)!=wanted for dy,wanted in zip(offsets,want)):return False
 if ''.join(actual(sx+dx,sy+dy)for dx,dy in ((-.125,.375),(.375,.125),(-.375,-.125),(.125,-.375)))!='MHMH':return False
 if any(actual(sx-1+dx,sy+dy)!='M'or actual(sx+1+dx,sy+dy)!='H'for dy in offsets for dx in offsets):return False
 opaque=(26,39,40);L=matte_palette('light');D=matte_palette('dark')
 if im.getpixel((X-1,Y))!=D or other.getpixel((X-1,Y))!=L or im.getpixel((X+1,Y))!=opaque or other.getpixel((X+1,Y))!=opaque:return False
 return all(color_distance(image.getpixel((X,Y)),tuple(.5*q+.5*m for q,m in zip(opaque,matte)))<=1 for image,matte in ((im,D),(other,L)))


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
  other,other_theme=exact_pair_image(root,row,pair,geometry,pairGeometry,snap)
  if kind=='desk':
   texture_roster(geometry,expected);texture_roster(geometryBefore,expected)
   tex=[m['texture']for m in geometry['meshes']if m.get('texture')is not None];need(len(tex)==88 and len({t['texture']for t in tex})==88 and len({t['call']['ordinal']for t in tex})==88,'exact unique source mesh texture and actual text call roster')
   cs=read(pathlib.Path(root).parent/'scan.json');site=next(x for x in cs if x['phase']=='trayLabel');need(any(p['requests'][i]['url']==p['origin']+site['file']and p['requests'][i]['type']=='Script'and p['bodies'][i]['sha256']==site['sha256']for i in d['ids']),'actual tray label painter exact same observed compiled document module body')
   for t in tex:
    call=t['call'];need(call['documentToken']==a['documentToken'] and type(call['ordinal'])is int and 0<call['ordinal']<a['ordinal']and type(call['time'])in(int,float)and math.isfinite(call['time'])and call['time']<=a['time'],'actual source texture current document and pre-image chronology');source_stack(call['stack'],cs,'trayLabel','desk',p['origin'])
   if row['name'].endswith('-cards')and a['client'][0]>=1000:need(texture_projected(im,row['clip'],c,geometry,expected,row,a,other),'actual projected full desktop source label texture roster')
  elif c['asset']=='history':need(history_texture_projected(im,row['clip'],c,geometry,expected),'actual original installed no embedded image textures')

  distributed={};background={};clip=row['clip'];near=[];label=floating_label_check(root,row,q,a,z,c,expected);covered=0;glass=[]
  other_label=None;oa=snap[pair['nativeBefore']];oq=pair['detail']
  # These finite source owner scopes additionally prove the other theme's
  # actual native label glyphs and panel before they can exclude a sample.
  if kind=='documentary'and row['name'] in ('light-direct-console','dark-direct-console','light-history-whole','dark-history-whole','light-history-rack','dark-history-rack'):
   other_label=floating_label_check(root,pair,oq,oa,snap[pair['nativeAfter']],oq['camera'],expected)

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
       if direct_console_lcd_support(row,c,a,q,pair,oa,oq,label,other_label,sx,sy,p,other.getpixel((X,Y))):covered+=1;continue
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
   need(original_glass_pair(L,D) or historical_glass_edge_support(row,c,geometry,mesh,X,Y,im,other,a,other_theme,label,other_label),'actual clear-only source rays retain bounded separate theme-dependent transmission or exact independent source edge, never opaque credit')
  def sufficient():
   n=sum(x[0]for x in distributed.values());return n>=8 and sum(x[1]for x in distributed.values())>=.8*n and all(y>=.6*x for x,y in distributed.values()if x>=2)
  if not sufficient():
   for group,mesh,X,Y,p in near:
    # Only independently verified opaque source material, not arbitrary
    # unknown colors, may match a matte in one theme and be proven in the
    # exact same geometry/pixel of the opposite theme.
    if mesh['transparent'] is False and re.fullmatch(r'[0-9a-f]{6}',mesh['material']or'') and color_distance(other.getpixel((X,Y)),matte_palette(other_theme))>=12 and color_distance(p,other.getpixel((X,Y)))<=4 or direct_console_edge_support(row,c,geometry,mesh,X,Y,im,other,a,other_theme,label,other_label) or history_rack_toe_support(row,c,geometry,mesh,X,Y,im,other,a,other_theme,label,other_label):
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

TERMINAL_ARRAYS=('modals','fileReads','events','writes','frames','interventions','blobs','nativeHits','leaseEvents','bindEvents','captureCalls','captureObservations')
TERMINAL_BUDGET={'checkpoint':120,'body':120,'native':300,'serialize':120,'cleanup':60}
TERMINAL_MAX=720
def terminal_compact(x):return json.dumps(x,ensure_ascii=True,separators=(',',':'),allow_nan=False)
def sealed_native_rows(ev,t):
 # These are actual globally generated owning runtime oids, not reference
 # ordinals such as renderOrdinal, armOrdinal, eventOrdinal or downOrdinal.
 boot=ev['bootstrap'];token=ev['documentToken'];cut=t['ordinal'];clock=t['time']
 need(t['documentToken']==boot['documentToken']==token and type(boot['ordinal'])is int and boot['ordinal']==1 and type(cut)is int and cut>1 and type(clock)in(int,float)and math.isfinite(clock)and type(boot['time'])in(int,float)and math.isfinite(boot['time'])and 0<=boot['time']<=clock,'exact current sealed native bootstrap and terminal cutoff')
 rows=[]
 def add(q,label,okey='ordinal',tkey='time'):
  o=q[okey];when=q[tkey]if tkey else None
  need(q.get('documentToken',token)==token and type(o)is int and 1<o<cut and (tkey is None or type(when)in(int,float)and math.isfinite(when)and boot['time']<=when<=clock),'actual own native '+label+' strictly precedes exact terminal seal')
  rows.append((o,when,label))
 for family in ('modals','fileReads','events','writes','frames','interventions','blobs','nativeHits','leaseEvents','bindEvents','captureCalls'):
  for q in ev[family]:
   add(q,family)
   if family=='events'and 'pointerCapture'in q:add(q['pointerCapture'],'event owned pointer capture')
   if family=='modals'and 'afterOrdinal'in q:
    need(q['ordinal']<q['afterOrdinal'],'native modal completion follows invocation');add(q,'modal after','afterOrdinal',None)
   if family=='fileReads'and 'resolvedOrdinal'in q:
    need(q['ordinal']<q['resolvedOrdinal']and q['time']<=q['resolvedTime'],'native file resolution follows actual invocation');add(q,'file resolved','resolvedOrdinal','resolvedTime')
   if family=='blobs':
    for v in q.get('revocations',[]):
     need(q['ordinal']<v['ordinal']and q['time']<=v['time'],'actual Blob revoke follows creator');add(v,'Blob revoke')
   if family=='interventions':
    for k in ('captureBefore','captureAfter'):
     if k in q:add(q[k],'intervention '+k)
    if 'afterTime'in q:need(type(q['afterTime'])in(int,float)and math.isfinite(q['afterTime'])and q['time']<=q['afterTime']<=clock,'native intervention completion before seal')
   if family=='captureCalls':
    for k in ('before','after'):add(q[k],'capture call '+k)
   if family in ('writes','interventions')and 'startTime'in q:need(type(q['startTime'])in(int,float)and math.isfinite(q['startTime'])and boot['time']<=q['startTime']<=q['time'],'native write invocation before own completion and terminal')
 for q in ev['captureObservations']:add(q['state'],'post-task native capture state')
 # Out-of-band pagehide/console receipts remain external, never inserted in
 # the sealed native owned ledger. Modal after oids have no native time.
 need(len({o for o,_,_ in rows})==len(rows),'unique current source owned sealed ordinals, including all nested generated observations')
 timed=sorted((o,when)for o,when,_ in rows if when is not None)
 need(all(a[1]<=b[1]for a,b in zip(timed,timed[1:])),'globally monotonic own sealed native performance clock by source-generated ordinal')
 return rows
def sealed_external_rows(ev,t,rows,own=None):
 token=ev['documentToken'];boot=ev['bootstrap'];cut=t['ordinal'];clock=t['time'];own=sealed_native_rows(ev,t)if own is None else own
 ords=[q['ordinal']for q in rows];need(sum(q==t for q in rows)==1 and all(q['documentToken']==token and type(q['ordinal'])is int and 1<q['ordinal']<=cut and (q['ordinal']!=cut or q==t) and type(q['time'])in(int,float)and math.isfinite(q['time'])and boot['time']<=q['time']<=clock for q in rows)and len(ords)==len(set(ords))and not set(ords).intersection(o for o,_,_ in own),'exact unique terminal source snapshot and all current external snapshot/geometry strictly earlier, no owned native oid alias')
 timed=sorted([(o,when)for o,when,_ in own if when is not None]+[(q['ordinal'],q['time'])for q in rows])
 need(all(a[1]<=b[1]for a,b in zip(timed,timed[1:])),'globally monotonic source native and external observation clock')
 return True
def sealed_native_stats(ev,t):
 graphics=t['graphics'];stats=ev['stats'];keys={'clears','draws','lossCalls','restoreCalls','frame','badDraws','operations'}
 need(type(graphics)is dict and set(graphics)=={DOC,DESK}and type(stats)is dict and set(stats)=={k for k,v in graphics.items()if v['context']is not None},'exact current native renderer/context summary roster, peer legally empty')
 contexts=[]
 for id,g in graphics.items():
  if g['context'] is None:
   need(not keys.intersection(g),'no counters from nonexistent native renderer context');continue
  ctx=g['context'];contexts.append(ctx);v=stats[id]
  need(type(ctx)is int and ctx>0 and type(v)is dict and set(v)==keys and all(type(v[k])is int and v[k]>=0 and type(g[k])is int and g[k]==v[k]for k in keys),'exact typed sealed native counters identical terminal graphics')
  ff=[q for q in ev['frames']if q['id']==id]
  need(all(q['context']==ctx and q['kind']in('clear','draw')for q in ff),'exact current source default framebuffer operation owner')
  clears=sum(q['kind']=='clear'for q in ff);draws=sum(q['kind']=='draw'for q in ff);bad=sum(q['kind']=='draw'and q['valid']is not True for q in ff)
  iv=[q for q in ev['interventions']if q['kind']=='nativeGL'and q['id']==id]
  need(all(q['context']==ctx and q['action']in('lose','restore')for q in iv),'exact native GL intervention context and typed operation')
  need((v['clears'],v['draws'],v['frame'],v['badDraws'],v['lossCalls'],v['restoreCalls'])==(clears,draws,clears,bad,sum(q['action']=='lose'for q in iv),sum(q['action']=='restore'for q in iv)) and v['operations']>=clears+draws,'exact independently counted default clear/draw/frame and native loss/restore operations; total includes nondefault framebuffer operations')
 need(len(contexts)==len(set(contexts)) and all(q['id']in stats for q in ev['frames'])and all(q['id']in stats for q in ev['interventions']if q['kind']=='nativeGL'),'no foreign or unowned current renderer/counter operation')
 return True
def sealed_loader_phase(p,d,phases,process,hard):
 # The producer used the current cached root before actual body collection.
 # Same monotonic OS clock as actual CDP Page/Runtime callback observations.
 f=d['frame'];term=d['terminal'];events=p['frameEvents'];ctx=term['executionContext'];need(type(ctx)is int and ctx>0 and term['frame']==f['id']and term['loader']==f['loaderId']and term['url']==f['url'],'exact source terminal frame and default execution context')
 commits=[q for q in events if q['kind']=='Page.frameNavigated'and 'parentId'not in q['params']['frame'] and all(q['params']['frame'].get(k)==f[k]for k in ('id','loaderId','url'))]
 contexts=[q for q in events if q['kind']=='Runtime.executionContextCreated'and q['params']['context']['id']==ctx and q['params']['context'].get('origin')==p['origin']and q['params']['context'].get('auxData',{}).get('isDefault')is True and q['params']['context']['auxData'].get('type')=='default' and q['params']['context']['auxData'].get('frameId')==f['id']]
 need(len(commits)==len(contexts)==1,'unique actual current committed source root and default context before retention')
 c,x=commits[0],contexts[0];start=phases[0]['startNs'];end=phases[1]['endNs']
 need(all(type(q['ordinal'])is int and type(q['observedNs'])is int for q in (c,x))and c['ordinal']<x['ordinal'] and process<=c['observedNs']<x['observedNs']<start<=end<=hard,'actual body/native terminal phase after current loader commit and default context observed on same monotonic clock')
 later=[]
 for q in events:
  if q['ordinal']<=x['ordinal']:continue
  k,v=q['kind'],q['params']
  if (k=='Page.frameStartedLoading'and v['frameId']==f['id'])or(k=='Page.frameDetached'and v['frameId']==f['id'])or(k=='Page.frameNavigated'and 'parentId'not in v['frame'])or(k=='Runtime.executionContextDestroyed'and v['executionContextId']==ctx)or k=='Runtime.executionContextsCleared':later.append(q)
 need(all(type(q['observedNs'])is int and end<q['observedNs']for q in later),'actual intermediate source collection completes before next root navigation/loader or context retirement')
 return True

def terminal_retention(j,transport,snapshots,wire_load,wire_paths):
 need(type(j)is dict and set(j)=={'processStartNs','hardDeadlineNs','terminalStartNs','phases','documents','bodies','finalized'}and j['finalized']is True,'exact completed terminal evidence journal')
 process,hard,terminal=(j[k]for k in ('processStartNs','hardDeadlineNs','terminalStartNs'))
 need(all(type(x)is int for x in (process,hard,terminal))and 0<process<=terminal<hard and hard==process+43*60*1_000_000_000,'actual bounded monotonic process and terminal deadlines')
 phases=j['phases'];need(type(phases)is list and len(phases)>=5 and [p['id']for p in phases]==list(range(len(phases))),'exact contiguous terminal phase IDs')
 previous=process;byDoc={};checkpoint=serialized=cleaned=None;nativeOrder=[]
 for q in phases:
  need(set(q)=={'id','kind','page','loader','startNs','deadlineNs','endNs','status'}and q['status']=='done'and q['kind']in TERMINAL_BUDGET and all(type(q[k])is int for k in ('id','startNs','deadlineNs','endNs')),'exact completed terminal stage')
  start,deadline,end=(q[k]for k in ('startNs','deadlineNs','endNs'));need(previous<=start<=end<=deadline and start<deadline,'bounded non-overlapping exact phase clocks');previous=end
  kind=q['kind'];expected=min(start+TERMINAL_BUDGET[kind]*1_000_000_000,hard)
  if start>=terminal:expected=min(expected,terminal+TERMINAL_MAX*1_000_000_000)
  need(deadline==expected and not(start<terminal<end),'exact fixed stage budgets, no unbounded extension')
  if kind in ('body','native'):
   need(type(q['page'])is int and q['page']>=0 and type(q['loader'])is str and bool(q['loader']) and serialized is None,'exact current source document stage')
   key=(q['page'],q['loader']);seen=byDoc.setdefault(key,[])
   need([p['kind']for p in seen]==([]if kind=='body'else['body']) and (kind!='native'or seen[0]['id']==q['id']-1),'one sequential body then native seal phase per document');seen.append(q)
   if kind=='native':nativeOrder.append(key)
  else:
   need(q['page']is None and q['loader']is None and start>=terminal,'exact global terminal phase after cutoff')
   if kind=='checkpoint':need(checkpoint is None and serialized is None and cleaned is None,'one initial pending checkpoint');checkpoint=q
   elif kind=='serialize':need(checkpoint is not None and serialized is None and cleaned is None,'one final complete serialization');serialized=q
   else:need(serialized is not None and cleaned is None and q['id']==len(phases)-1,'one successful browser/driver/server cleanup');cleaned=q
 need(checkpoint is not None and serialized is not None and cleaned is not None and cleaned['id']==serialized['id']+1 and all(len(rows)==2 for rows in byDoc.values())and all(p['id']<checkpoint['id'] if p['startNs']<terminal else checkpoint['id']<p['id']<serialized['id'] for rows in byDoc.values()for p in rows),'complete intermediate/final native source and global terminal phase order')
 docs={(p['id'],d['frame']['loaderId']):(p,d)for p in transport for d in p['documents']};need(len(docs)==sum(len(p['documents'])for p in transport)and set(docs)==set(byDoc)==set(nativeOrder),'exact all native source/peer documents and completed phase roster')
 bodies=j['bodies'];need(type(bodies)is list and [(x['page'],x['loader'])for x in bodies]==nativeOrder,'exact native current document body collection roster')
 for key,br in zip(nativeOrder,bodies):
  p,d=docs[key];ids=d['ids'];need(len(ids)==len(set(ids))and set(br)=={'page','frame','loader','phase','ids','bodies','serverBodies','complete'}and br['frame']==d['frame']['id']and br['phase']==byDoc[key][0]['id']and br['complete']is True and br['ids']==ids and set(br['bodies'])==set(br['serverBodies'])==set(ids)and br['bodies']=={i:p['bodies'][i]for i in ids}and br['serverBodies']=={i:p['serverBodies'][i]for i in ids}and all('error'not in v for v in br['bodies'].values()),'complete source native body checkpoint exactly matches actual final current document transport')
 receipts=j['documents'];need(type(receipts)is list and [(x['page'],x['loader'])for x in receipts]==nativeOrder,'exact source document seals in native collection order')
 used=set()
 for i,k in enumerate(nativeOrder):
  row=receipts[i];p,d=docs[k];ev=d['evidence'];t=d['terminal'];phase=byDoc[k][1];need(set(row)=={'page','frame','loader','phase','terminal','before','after','chunks'}and row['frame']==d['frame']['id']and row['phase']==phase['id']and row['terminal']==t['name']and snapshots.get(t['name'])==t and row['before']==row['after'],'same exact current source terminal snapshot and unchanged native seal')
  s=row['before'];need(type(s)is dict and set(s)=={'documentToken','url','ordinal','timeOrigin','raw','rawUnits','writes','lease','lengths','scalars'}and all(type(s[x])is type(t[x])and s[x]==t[x]for x in ('documentToken','url','ordinal','timeOrigin','raw','rawUnits','writes','lease'))and s['documentToken']==ev['documentToken']and s['url']==d['frame']['url']and s['rawUnits']==units(s['raw']),'exact source seal equals terminal native snapshot')
  needed={'documentToken','timeOrigin','bootstrap','initialTime','seedApplied','initialRaw','initialUnits','stats','refs'}
  need(set(s['scalars'])==needed and set(ev)==needed|set(TERMINAL_ARRAYS)and terminal_compact(s['scalars'])==terminal_compact({x:ev[x]for x in s['scalars']})and set(s['lengths'])==set(TERMINAL_ARRAYS)and all(type(s['lengths'][x])is int and type(ev[x])is list and s['lengths'][x]==len(ev[x])for x in TERMINAL_ARRAYS)and s['lengths']['writes']==s['writes'],'complete sealed native scalar and array roster')
  sealed_loader_phase(p,d,byDoc[k],process,hard);own=sealed_native_rows(ev,t);sealed_native_stats(ev,t);sealed_external_rows(ev,t,[v for v in snapshots.values()if v['documentToken']==ev['documentToken']],own)
  chunks=row['chunks'];need(type(chunks)is list,'native wire chunk list');cursor=0;last=phase['startNs']
  for family in TERMINAL_ARRAYS:
   start=0
   while start<s['lengths'][family]:
    need(cursor<len(chunks),'no missing native source chunk');c=chunks[cursor];cursor+=1
    need(set(c)=={'family','start','end','documentToken','ordinal','bytes','sha256','nativeSha256','file','beginNs','endNs'}and c['family']==family and type(c['start'])is int and c['start']==start and type(c['end'])is int and start<c['end']<=min(start+512,s['lengths'][family])and c['documentToken']==s['documentToken']and type(c['ordinal'])is int and c['ordinal']==s['ordinal'],'ordered current native source family and exact contiguous bounded rows')
    name='terminal-chunks/'+str(i)+'-'+family+'-'+str(start)+'.json'
    need(c['file']==name and name not in used and type(c['beginNs'])is int and type(c['endNs'])is int and last<=c['beginNs']<=c['endNs']<=phase['endNs'],'exact unique native chunk path and clock within phase');last=c['endNs'];used.add(name)
    wire=wire_load(name);need(type(wire)is bytes and type(c['bytes'])is int and 0<c['bytes']<=2097152 and len(wire)==c['bytes']and SHA(wire)==c['sha256']==c['nativeSha256'],'exact actual retained native wire bytes and independently native-computed chunk digest')
    part=json.loads(wire,object_pairs_hook=unique_pairs,parse_constant=lambda x:(_ for _ in ()).throw(ValueError('nonfinite native terminal JSON')))
    need(type(part)is list and len(part)==c['end']-start and terminal_compact(part)==terminal_compact(ev[family][start:c['end']]),'exact type-preserving reconstruction of every native source row')
    start=c['end']
  need(cursor==len(chunks),'no extra/unowned terminal chunks')
 need(used==wire_paths,'complete native wire file roster without extra/partial files')
 return True

PRIOR3_RUN=53096295883
PRIOR3_HEAD='60baf63d98f52c2596635f4c41b8ab80490bfaa3'
PRIOR3_BRANCH='equipment/qa-08-07-evg810-third-source-v4'
PRIOR3_TREE='f1a59c8f1667613f9233a18d5f1d074b3aa928f4'
PRIOR3_FAILED={'normal','visual','narrow_320','narrow_390','narrow_768'}
PRIOR3_MARK=dict(run=PRIOR3_RUN,head=PRIOR3_HEAD,conclusion='failure',captureGreen=8,captureRed=5,strict='failure')
PRIOR3_LINEAGE=json.loads("{\"base\":\"f61a565f8e28431fab814ec4996d48542cd3a3de\",\"baseTree\":\"be02ea4d232a3c6db5989f4f9feedb3854cdd550\",\"olderSourceCommit\":\"4422a50d0de6666bc3da92452a86af9697d08d75\",\"olderSourceTree\":\"f85ec5aa95f2b0c997fc4d1d9e85c99107cfc937\",\"previousSourceCommit\":\"37383bab8be356a55c9f771537616778833cdc98\",\"previousSourceTree\":\"911691d346a35841a75cc265e9b97faca4085306\",\"sourceCommit\":\"da813e81bc2b3a56565135e8462cce71c18b8c53\",\"sourceTree\":\"539f5625a9deace8231f0cef6ef8cd67675ad6cc\",\"qa\":\"60baf63d98f52c2596635f4c41b8ab80490bfaa3\",\"qaTree\":\"f1a59c8f1667613f9233a18d5f1d074b3aa928f4\",\"qaPaths\":[\".github/workflows/equipment-08-07-evg810-native-first.yml\",\"docs/equipment-development/08-07-native-qa.md\",\"scripts/equipment-models/08-07/browser.py\",\"scripts/equipment-models/08-07/build-index.py\",\"scripts/equipment-models/08-07/geometry.mjs\",\"scripts/equipment-models/08-07/ray.py\",\"scripts/equipment-models/08-07/runtime.js\",\"scripts/equipment-models/08-07/scan.mjs\",\"scripts/equipment-models/08-07/source-pins.json\",\"scripts/equipment-models/08-07/union.py\"]}")
PRIOR3_ROSTER=json.loads("{\"jobs\":\"2052919fcdd10b61b335225f588f22ddef6600941e7eb597d2252c6ffdb5f7c6\",\"artifacts\":\"fd45e8af5ee33eae4ffcfe9ee9d25226bbfd17565aab22be8d1e69f26dba4d42\",\"archives\":{\"normal\":{\"bytes\":63155509,\"sha256\":\"cabe2f3fb20cfb4d61c759ea1e8d73028b29d5a1b8fe48012806746c344a56b8\",\"members\":{\"browser/actions.json\":{\"bytes\":3313337,\"sha256\":\"61e7ad1ba5054468022feae67045aebf399c6fa5eceef022603bb386b7578e60\"},\"browser/downloads.json\":{\"bytes\":860,\"sha256\":\"ee98d62230e42304d6939148e4376d4b5e51918fb580669dce505706aef2e938\"},\"artifact-inventory.json\":{\"bytes\":11493,\"sha256\":\"a33b6dc56282c92370d7181a59c4cacc044d1af49ee06f316ff8118728bfced7\"},\"browser/files.json\":{\"bytes\":3,\"sha256\":\"37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570\"},\"browser/focus-controls.json\":{\"bytes\":3,\"sha256\":\"37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570\"},\"browser/geometry.json\":{\"bytes\":162353028,\"sha256\":\"071e6451e880d4216397aec9007e86e2f55589917280d71e05985dc3a09e7029\"},\"browser/images.json\":{\"bytes\":3,\"sha256\":\"37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570\"},\"browser/layout.json\":{\"bytes\":3,\"sha256\":\"37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570\"},\"browser/normal-report.bin\":{\"bytes\":11583,\"sha256\":\"0de4c849988f69d3db221d206787fc3f9aab5d20e3f6e7cc2c323940340689d6\"},\"browser/normal-state.bin\":{\"bytes\":195,\"sha256\":\"bb32e1293c361a1c3a1bc277e7085c133ad8c69b3486d7b35b48bba7a85f08a8\"},\"browser/preassert.json\":{\"bytes\":5859,\"sha256\":\"9d09d866301ea2c0a9dce9af702e38dcc06afff610bd8c7c8d6b57146dff6869\"},\"browser/rays.json\":{\"bytes\":32369,\"sha256\":\"d76b4999936202b836679b0ad8b1327f34c17b859d9aa5706739d4dc4a8572bd\"},\"browser/roles.json\":{\"bytes\":3,\"sha256\":\"37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570\"},\"browser/snapshots.json\":{\"bytes\":3467554,\"sha256\":\"bb13523c92c3e07a9440f994f20aa37802bb0d172aaee3e1b3146663c60d693e\"},\"browser/status.json\":{\"bytes\":209,\"sha256\":\"abe9cd7a18ff515c8af65807d455734dbbf61099258b331c7bf7bd842ba1a3e9\"},\"browser/terminal-timeout.json\":{\"bytes\":128,\"sha256\":\"d0b806426faaed7b2733f2c50749b99e25b4b9a55fd1ed3d98cbeda9680eadef\"},\"browser/transport.json\":{\"bytes\":8467605,\"sha256\":\"f50c13f8a4d2a2222a2b21cd6a3e7b0237afff1905a454315fe56c1f8b3e4191\"},\"browser-selftest.json\":{\"bytes\":34,\"sha256\":\"51723d88a3b69c3080c52251361afe5291eb458cda0f35ed8cdcd1237b33eded\"},\"browser.log\":{\"bytes\":497,\"sha256\":\"6950e61eb83011ef2a2294916205583978a594a5583c1d64a5115675b753a2c8\"},\"build.log\":{\"bytes\":406339,\"sha256\":\"a18c1ddd017acab1a123c0b09f86e2a959e3f9585af8a1ce2728831e89a334a0\"},\"built-index.json\":{\"bytes\":24530,\"sha256\":\"52e02d110ca140e3e154de0995c83f67295740aa317f97baa936360908c63b9e\"},\"chrome.txt\":{\"bytes\":29,\"sha256\":\"1b760db0cb2585be77acb82d52f9d56bd22b3afdf9b91ba7532aa3bbc724b71f\"},\"compiled/GLTFLoader.DEQ_xH2x.js\":{\"bytes\":43970,\"sha256\":\"6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61\"},\"compiled/candidate-ast.json\":{\"bytes\":3049,\"sha256\":\"d6d4947a10aa2aed6913e13ac248b9cd2f18c102669a05d46a881e14a70c85dd\"},\"compiled/candidate-manifest.json\":{\"bytes\":589,\"sha256\":\"d8d61e9d625d17657b80e873240d0e36fe11db82d1a5c679dc92f711aad4d7e2\"},\"compiled/manifest.json\":{\"bytes\":6237,\"sha256\":\"e73771bf67dd55e2b7cc5fbd81d2f7a446f88d1abe96dd5b896321c7c2e7f256\"},\"compiled/raw/_astro/BufferGeometryUtils.C2ZuqmFE.js\":{\"bytes\":6319,\"sha256\":\"842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756\"},\"compiled/raw/_astro/GLTFLoader.DEQ_xH2x.js\":{\"bytes\":43970,\"sha256\":\"6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61\"},\"compiled/raw/_astro/OrbitControls.CvX0IEyR.js\":{\"bytes\":19242,\"sha256\":\"d20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367\"},\"compiled/raw/_astro/SiteSearch.CyoqXoau.js\":{\"bytes\":5586,\"sha256\":\"b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2\"},\"compiled/raw/_astro/client.BpK0GUeu.js\":{\"bytes\":1251,\"sha256\":\"50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10\"},\"compiled/raw/_astro/hooks.module.Dtm_W4Ov.js\":{\"bytes\":3025,\"sha256\":\"017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703\"},\"compiled/raw/_astro/jsxRuntime.module.DyQSt29u.js\":{\"bytes\":415,\"sha256\":\"898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089\"},\"compiled/raw/_astro/preact.module.D9mvYqus.js\":{\"bytes\":10567,\"sha256\":\"ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3\"},\"compiled/raw/_astro/preload-helper.BlTxHScW.js\":{\"bytes\":1110,\"sha256\":\"1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b\"},\"compiled/raw/_astro/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js\":{\"bytes\":66894,\"sha256\":\"4b43e73087748d91e298d192eaa11622505c8518728608ead26bd128c580b218\"},\"compiled/raw/_astro/signals.module.B3kLpxlL.js\":{\"bytes\":7523,\"sha256\":\"fe6b61f48267a414ecdde88131c89cfc708b0c684c2fdb84b547061e97b259fd\"},\"compiled/raw/_astro/three.module.CPZQEbcc.js\":{\"bytes\":350228,\"sha256\":\"4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef\"},\"compiled/raw/scripts/theme.js\":{\"bytes\":1801,\"sha256\":\"fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9\"},\"compiled/raw/_astro/three.core.NlUKceL7.js\":{\"bytes\":375414,\"sha256\":\"892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d\"},\"compiled/raw/scripts/viewer-theme.js\":{\"bytes\":4093,\"sha256\":\"abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6\"},\"compiled/raw/simulations/equipment/08-07/review/index.html\":{\"bytes\":27965,\"sha256\":\"a6b4345dce3a010d66482fc20cb43269b3188e7843502e41dc5a79720915757d\"},\"compiled/raw-manifest.json\":{\"bytes\":3379,\"sha256\":\"a011a9b4910b943c270c63891caee456e23a06d88dc329d398e50271bb5d284d\"},\"compiled/retention-status.json\":{\"bytes\":43,\"sha256\":\"b8ade906d6e6e547438748a06f802a6cf4869916d1644cda41dc693858e8c506\"},\"compiled/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js\":{\"bytes\":66894,\"sha256\":\"4b43e73087748d91e298d192eaa11622505c8518728608ead26bd128c580b218\"},\"compiled/route-graph.json\":{\"bytes\":28520,\"sha256\":\"55a3239eef76c6a2a9766d73e1527213fdf0e855b18155b8f2627126db641071\"},\"expected22.json\":{\"bytes\":46379462,\"sha256\":\"942ab3226db723aee8657002db13365149d9cef00820c57d771677550636592a\"},\"expected24.json\":{\"bytes\":46379462,\"sha256\":\"942ab3226db723aee8657002db13365149d9cef00820c57d771677550636592a\"},\"first-natural-event.json\":{\"bytes\":237,\"sha256\":\"576905518d415751d6826e9a18c9f0b698a9bd17268153e70abdeeac36f6aab9\"},\"graph.json\":{\"bytes\":19896,\"sha256\":\"de49b9df669c8830ca19474fbf500a014832b6507525c502d342e1e1dfc5bbfc\"},\"minifier-fixture.json\":{\"bytes\":1928,\"sha256\":\"2e4d8ced42f41feee0270bb561c8a8799c77f044f3884e9765ac47bc72a5da17\"},\"lineage.json\":{\"bytes\":1148,\"sha256\":\"8965f1aee4280e5c45643be5df150a089d181a9e839b6e7057cb3a1cd37fa876\"},\"node22.txt\":{\"bytes\":9,\"sha256\":\"bf858723f13b5c583ba79ce46e4812e300122960b425a935d7facd7d95eb4d7a\"},\"node24.txt\":{\"bytes\":9,\"sha256\":\"b97641592daa193e7ff61a44969dabe6aeff702ee4a0e12ca0c53760af079466\"},\"original22.tap\":{\"bytes\":1009,\"sha256\":\"105df69f66a236e5c9b582f424580d69a9350117bc776d193d293853424b186b\"},\"original24.tap\":{\"bytes\":1009,\"sha256\":\"9b30fa726dd26750709d9628890d26e852ca738b91e467a48efd82402eb05444\"},\"prior/artifacts.json\":{\"bytes\":10585,\"sha256\":\"0ea51f42500f2dbfbe5b495237b07e924aef97fac4cce29ed5a09ab19eccc525\"},\"prior/jobs.json\":{\"bytes\":55730,\"sha256\":\"5ec9326305b120af0339bf53aab792137d13c50f91745b2e81a847a9d7b89aed\"},\"prior/run.json\":{\"bytes\":14151,\"sha256\":\"a805de196faa3042c0bb1f9e577f1f441614a8713428b24279ffed5a0e314a20\"},\"prior/normal.zip\":{\"bytes\":7732719,\"sha256\":\"d0e90f543be9b84bbda074f6083f7789d7283f43f6e81b8a9128cb88f7f5ef14\"},\"prior/strict.zip\":{\"bytes\":358639,\"sha256\":\"79d0216f5069a35ab6bb552b35ac5bcb410946cc4426601795276bc8ea515763\"},\"prior-verified.json\":{\"bytes\":248,\"sha256\":\"b7ee594927ef4efe7d7d58b9020d2089d226bf8811c0852d1dc02cb83c2b6def\"},\"prior2/artifacts.json\":{\"bytes\":10614,\"sha256\":\"01e25db757e50e2357ce16341797fa4ba383e9494882f3c3283a23099aafc7a2\"},\"prior2/jobs.json\":{\"bytes\":60820,\"sha256\":\"243cbc6d136882f6c27c3d2173bdbb8c9818243940b085bcf1ea37dfba0e9d4d\"},\"prior2/normal.zip\":{\"bytes\":27451012,\"sha256\":\"7f30de2091dd69ca96a753bfe4382b1bbd965682d33d7c3420a64fc09838d05b\"},\"prior2/run.json\":{\"bytes\":14169,\"sha256\":\"c6d06a7752a1397f98e4c768a4845df110c355677aa9a871a117731c6e372083\"},\"prior2/strict.zip\":{\"bytes\":10794375,\"sha256\":\"676b08214729817397a1a536f761818cec38aa8696daf1de8fa125a319ec48bd\"},\"ray-selftest.txt\":{\"bytes\":27,\"sha256\":\"2c9010dd34ae2001e7eb5ec62a84f06fe62aadb6edd46f5511efaadf45c7ca17\"},\"prior2-verified.json\":{\"bytes\":155,\"sha256\":\"f94dd68e91dbdbf3d6e8f9dbf424b8a373de9378f7d19d79f0271816d4c439b3\"},\"runner.json\":{\"bytes\":342,\"sha256\":\"9d7e05b02cb213bf47050b463b1f8ee2d14e454b0755582320ee71b80a89f081\"},\"scan.json\":{\"bytes\":3745,\"sha256\":\"0ed5b5d4628a970fffb88e142bd58d84ae0c26ff985ea8de5d9d0e4e85f38620\"},\"scan22-selftest.json\":{\"bytes\":29,\"sha256\":\"3a4e8cf8e22e5393c4efe53744d4ef56f38f5893f3e317765771200af597c572\"},\"scan24-selftest.json\":{\"bytes\":29,\"sha256\":\"3a4e8cf8e22e5393c4efe53744d4ef56f38f5893f3e317765771200af597c572\"},\"source-pins.json\":{\"bytes\":20759,\"sha256\":\"1cccf43c60481ef07283d1a5258d82ebc899b3c0122e6b33fd97c1c2e5697eeb\"},\"source22.tap\":{\"bytes\":17899,\"sha256\":\"b0b76496a6a695cceb4c08515fdd30b05ea7f225b73ee5dc7afcca1b5be89182\"},\"source24.tap\":{\"bytes\":17894,\"sha256\":\"f05261b8c5b504670b372791165d6a4d276bf2d3332773d8b0b2ea07dbf5bcc0\"},\"union-selftest.json\":{\"bytes\":35,\"sha256\":\"c6972831be7e57962faac9d7a31a3e2781f577d78740a8c59cccb189dfe57b0c\"}}},\"strict\":{\"bytes\":45415903,\"sha256\":\"e8d20840b3a47d470ad97cd6dda0373f64e9bdb8d9fc2d4cfe457d30822c5d04\",\"members\":{\"build.log\":{\"bytes\":406514,\"sha256\":\"20c8d862040b3e0a2dad814803b1253d9ca4a60c7d3ba2c0db760c965372a8c9\"},\"built-index.json\":{\"bytes\":24530,\"sha256\":\"52e02d110ca140e3e154de0995c83f67295740aa317f97baa936360908c63b9e\"},\"compiled/GLTFLoader.DEQ_xH2x.js\":{\"bytes\":43970,\"sha256\":\"6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61\"},\"compiled/candidate-ast.json\":{\"bytes\":3049,\"sha256\":\"d6d4947a10aa2aed6913e13ac248b9cd2f18c102669a05d46a881e14a70c85dd\"},\"compiled/candidate-manifest.json\":{\"bytes\":589,\"sha256\":\"d8d61e9d625d17657b80e873240d0e36fe11db82d1a5c679dc92f711aad4d7e2\"},\"compiled/manifest.json\":{\"bytes\":6237,\"sha256\":\"e73771bf67dd55e2b7cc5fbd81d2f7a446f88d1abe96dd5b896321c7c2e7f256\"},\"compiled/raw/_astro/BufferGeometryUtils.C2ZuqmFE.js\":{\"bytes\":6319,\"sha256\":\"842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756\"},\"compiled/raw/_astro/GLTFLoader.DEQ_xH2x.js\":{\"bytes\":43970,\"sha256\":\"6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61\"},\"compiled/raw/_astro/OrbitControls.CvX0IEyR.js\":{\"bytes\":19242,\"sha256\":\"d20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367\"},\"compiled/raw/_astro/SiteSearch.CyoqXoau.js\":{\"bytes\":5586,\"sha256\":\"b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2\"},\"compiled/raw/_astro/client.BpK0GUeu.js\":{\"bytes\":1251,\"sha256\":\"50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10\"},\"compiled/raw/_astro/hooks.module.Dtm_W4Ov.js\":{\"bytes\":3025,\"sha256\":\"017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703\"},\"compiled/raw/_astro/jsxRuntime.module.DyQSt29u.js\":{\"bytes\":415,\"sha256\":\"898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089\"},\"compiled/raw/_astro/preact.module.D9mvYqus.js\":{\"bytes\":10567,\"sha256\":\"ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3\"},\"compiled/raw/_astro/preload-helper.BlTxHScW.js\":{\"bytes\":1110,\"sha256\":\"1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b\"},\"compiled/raw/_astro/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js\":{\"bytes\":66894,\"sha256\":\"4b43e73087748d91e298d192eaa11622505c8518728608ead26bd128c580b218\"},\"compiled/raw/_astro/signals.module.B3kLpxlL.js\":{\"bytes\":7523,\"sha256\":\"fe6b61f48267a414ecdde88131c89cfc708b0c684c2fdb84b547061e97b259fd\"},\"compiled/raw/_astro/three.core.NlUKceL7.js\":{\"bytes\":375414,\"sha256\":\"892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d\"},\"compiled/raw/_astro/three.module.CPZQEbcc.js\":{\"bytes\":350228,\"sha256\":\"4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef\"},\"compiled/raw/scripts/theme.js\":{\"bytes\":1801,\"sha256\":\"fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9\"},\"compiled/raw/scripts/viewer-theme.js\":{\"bytes\":4093,\"sha256\":\"abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6\"},\"compiled/raw/simulations/equipment/08-07/review/index.html\":{\"bytes\":27965,\"sha256\":\"a6b4345dce3a010d66482fc20cb43269b3188e7843502e41dc5a79720915757d\"},\"compiled/raw-manifest.json\":{\"bytes\":3379,\"sha256\":\"a011a9b4910b943c270c63891caee456e23a06d88dc329d398e50271bb5d284d\"},\"compiled/retention-status.json\":{\"bytes\":43,\"sha256\":\"b8ade906d6e6e547438748a06f802a6cf4869916d1644cda41dc693858e8c506\"},\"compiled/review.astro_astro_type_script_index_0_lang.D6lvA2b7.js\":{\"bytes\":66894,\"sha256\":\"4b43e73087748d91e298d192eaa11622505c8518728608ead26bd128c580b218\"},\"compiled/route-graph.json\":{\"bytes\":28520,\"sha256\":\"55a3239eef76c6a2a9766d73e1527213fdf0e855b18155b8f2627126db641071\"},\"expected24.json\":{\"bytes\":46379462,\"sha256\":\"942ab3226db723aee8657002db13365149d9cef00820c57d771677550636592a\"},\"graph.json\":{\"bytes\":19896,\"sha256\":\"de49b9df669c8830ca19474fbf500a014832b6507525c502d342e1e1dfc5bbfc\"},\"jobs.json\":{\"bytes\":60411,\"sha256\":\"023db781eb3c7fcb05c2089172d5dcad8c8686004be5b3e79df495e9a2938403\"},\"lineage.json\":{\"bytes\":1148,\"sha256\":\"8965f1aee4280e5c45643be5df150a089d181a9e839b6e7057cb3a1cd37fa876\"},\"minifier-fixture.json\":{\"bytes\":1928,\"sha256\":\"2e4d8ced42f41feee0270bb561c8a8799c77f044f3884e9765ac47bc72a5da17\"},\"prior/artifacts.json\":{\"bytes\":10585,\"sha256\":\"0ea51f42500f2dbfbe5b495237b07e924aef97fac4cce29ed5a09ab19eccc525\"},\"prior/jobs.json\":{\"bytes\":55730,\"sha256\":\"5ec9326305b120af0339bf53aab792137d13c50f91745b2e81a847a9d7b89aed\"},\"prior/run.json\":{\"bytes\":14151,\"sha256\":\"a805de196faa3042c0bb1f9e577f1f441614a8713428b24279ffed5a0e314a20\"},\"prior/normal.zip\":{\"bytes\":7732719,\"sha256\":\"d0e90f543be9b84bbda074f6083f7789d7283f43f6e81b8a9128cb88f7f5ef14\"},\"prior/strict.zip\":{\"bytes\":358639,\"sha256\":\"79d0216f5069a35ab6bb552b35ac5bcb410946cc4426601795276bc8ea515763\"},\"prior2/artifacts.json\":{\"bytes\":10614,\"sha256\":\"01e25db757e50e2357ce16341797fa4ba383e9494882f3c3283a23099aafc7a2\"},\"prior2/jobs.json\":{\"bytes\":60820,\"sha256\":\"243cbc6d136882f6c27c3d2173bdbb8c9818243940b085bcf1ea37dfba0e9d4d\"},\"prior2/normal.zip\":{\"bytes\":27451012,\"sha256\":\"7f30de2091dd69ca96a753bfe4382b1bbd965682d33d7c3420a64fc09838d05b\"},\"prior2/run.json\":{\"bytes\":14169,\"sha256\":\"c6d06a7752a1397f98e4c768a4845df110c355677aa9a871a117731c6e372083\"},\"prior2/strict.zip\":{\"bytes\":10794375,\"sha256\":\"676b08214729817397a1a536f761818cec38aa8696daf1de8fa125a319ec48bd\"},\"prior2-verified.json\":{\"bytes\":155,\"sha256\":\"f94dd68e91dbdbf3d6e8f9dbf424b8a373de9378f7d19d79f0271816d4c439b3\"},\"scan.json\":{\"bytes\":3745,\"sha256\":\"0ed5b5d4628a970fffb88e142bd58d84ae0c26ff985ea8de5d9d0e4e85f38620\"},\"source-pins.json\":{\"bytes\":20759,\"sha256\":\"1cccf43c60481ef07283d1a5258d82ebc899b3c0122e6b33fd97c1c2e5697eeb\"},\"union.json\":{\"bytes\":0,\"sha256\":\"e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\"}}}}}")
def streaming_digest(f):
 n=0;h=hashlib.sha256()
 for b in iter(lambda:f.read(4*1024*1024),b''):n+=len(b);h.update(b)
 return dict(bytes=n,sha256=h.hexdigest())
def prior3_history(root,current):
 root=pathlib.Path(root);current=pathlib.Path(current)
 need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json','normal.zip','strict.zip'},'exact third historical root')
 r=read(root/'run.json');need(r['id']==PRIOR3_RUN and r['head_sha']==PRIOR3_HEAD and r['head_branch']==PRIOR3_BRANCH and r['event']=='push'and r['status']=='completed'and r['conclusion']=='failure'and r['run_attempt']==1,'exact third prior failed natural run')
 j=read(root/'jobs.json');jobs=j['jobs'];need(j['total_count']==len(jobs)==14 and len({q['id']for q in jobs})==14 and {q['name']for q in jobs}=={'strict-union',*['capture ('+c+')'for c in CASES]}and all(q['run_id']==PRIOR3_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR3_HEAD and q['head_branch']==PRIOR3_BRANCH and q['status']=='completed'and q['conclusion']==('failure'if q['name']=='strict-union'or q['name'][9:-1]in PRIOR3_FAILED else'success')for q in jobs),'exact third eight green/five red captures and strict RED')
 normal=lambda rows:SHA(json.dumps(sorted(rows,key=lambda q:q['name']),sort_keys=True,separators=(',',':')).encode())
 rows=[dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:t[k]for k in ('name','status','conclusion')}for t in q['steps']])for q in jobs]
 need(normal(rows)==PRIOR3_ROSTER['jobs'],'exact third terminal jobs and complete step roster')
 ar0=read(root/'artifacts.json');ar=ar0['artifacts'];need(ar0['total_count']==len(ar)==14 and len({q['id']for q in ar})==14 and {q['name']for q in ar}=={'evg-0807-strict-union',*['evg-0807-'+c for c in CASES]} and all(q['workflow_run']['id']==PRIOR3_RUN and q['workflow_run']['head_sha']==PRIOR3_HEAD and q['workflow_run']['head_branch']==PRIOR3_BRANCH for q in ar),'exact third official artifact ownership/roster')
 need(normal([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in ar])==PRIOR3_ROSTER['artifacts'],'exact third official artifact native SHA and sizes')
 for name in ('normal','strict'):
  path=root/(name+'.zip');v=PRIOR3_ROSTER['archives'][name]
  with path.open('rb')as f:need(streaming_digest(f)=={k:v[k]for k in ('bytes','sha256')},'exact third original '+name+' ZIP')
  with zipfile.ZipFile(path)as z:
   n=z.namelist();need(len(n)==len(set(n))and set(n)==set(v['members']) and all(not x.startswith('/')and '..'not in pathlib.PurePosixPath(x).parts for x in n),'exact third prior raw archive membership')
   for x in n:
    with z.open(x)as f:need(streaming_digest(f)==v['members'][x],'exact third archived raw member bytes and CRC '+x)
   line=json.loads(z.read('lineage.json'));need(line==PRIOR3_LINEAGE and line['sourceCommit']==SOURCE_COMMIT and line['sourceTree']==SOURCE_TREE and line['qa']==PRIOR3_HEAD and line['qaTree']==PRIOR3_TREE,'immutable third exact source and QA lineage')
   with (current/'expected24.json').open('rb')as f:need(streaming_digest(f)==v['members']['expected24.json'],'unchanged exact independent source geometry')
   old=json.loads(z.read('graph.json'));need(old==read(current/'graph.json')==json.loads(z.read('compiled/route-graph.json')),'third exact same-source emitted resource graph')
   need(json.loads(z.read('prior2-verified.json'))==PRIOR2_MARK,'immutable prior two official RED guards')
   if name=='normal':
    need(json.loads(z.read('first-natural-event.json'))=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':PRIOR3_HEAD,'ref':'refs/heads/'+PRIOR3_BRANCH},'third exact first natural isolated push')
    run=json.loads(z.read('runner.json'));need(run['QA_CASE']=='normal'and run['GITHUB_RUN_ID']==str(PRIOR3_RUN)and run['GITHUB_SHA']==PRIOR3_HEAD and run['GITHUB_RUN_ATTEMPT']=='1'and run['GITHUB_REF']=='refs/heads/'+PRIOR3_BRANCH,'third exact normal native runner identity')
    inv=json.loads(z.read('artifact-inventory.json'));need(inv['runner']==run and inv['files']=={q:v['members'][q]for q in n if q!='artifact-inventory.json'},'third exact complete failed partial archive inventory')
    status=json.loads(z.read('browser/status.json'));timeout=json.loads(z.read('browser/terminal-timeout.json'));need(status==dict(case='normal',revision=PRIOR3_HEAD,error='Native terminal evidence/browser cleanup exceeded bounded deadline; partial evidence retained',pageerrors=[])and timeout==dict(case='normal',revision=PRIOR3_HEAD,forcedExit=True,deadlineSeconds=90),'third official normal terminal watchdog failure never accepted')
    ss=json.loads(z.read('browser/snapshots.json'));tr=json.loads(z.read('browser/transport.json'));need(len(json.loads(z.read('browser/actions.json')))==163 and len(ss)==360 and ss[-1]['name']=='direct-restored' and len(json.loads(z.read('browser/downloads.json')))==2 and len(tr)==1 and tr[0]['id']==0 and tr[0]['documents']==[]and tr[0]['bodies']=={} and len(tr[0]['requests'])==27,'third intended native actions retained but terminal transport not completed')
   else:need(z.read('union.json')==b'','third official strict RED retains no accepted aggregate')
 return dict(PRIOR3_MARK)

PRIOR4_RUN=53103748786
PRIOR4_HEAD='a6974cf8f578d734833c39e9477b1d46fc82fae5'
PRIOR4_TREE='473899639ea0a175f15261abee0af54872c3e2c8'
PRIOR4_BRANCH='equipment/qa-08-07-evg810-fourth-source-v4'
PRIOR4_MARK=dict(run=PRIOR4_RUN,head=PRIOR4_HEAD,conclusion='failure',captureGreen=13,captureRed=0,strict='failure')
PRIOR4_JOB_SHA='6e44b787947672a8c2115894cc9849f493223aed00f9797607efaf381405b1a8'
PRIOR4_ART_SHA='6ec0b0403dbc2327c5f35f9dc60cb7d85415d515955a300509510b68a02fc9f3'
PRIOR4_STRICT=dict(id=18387988834,bytes=150215201,sha256='94c3557dba8a643db4993a796f0aaeaaf8801c81ff9cfdc803f5db0f2fc0ba97',memberCount=52,memberRosterSHA='83ee1a72ff207855b017a3dd0da1e5d0ab6cad340485d28549b9e06a9e08b284')
def prior4_receipts(r,j,ar0):
 need(r['id']==PRIOR4_RUN and r['head_sha']==PRIOR4_HEAD and r['head_branch']==PRIOR4_BRANCH and r['event']=='push'and r['status']=='completed'and r['conclusion']=='failure'and r['run_attempt']==1,'exact fourth historical natural strict RED')
 jobs=j['jobs'];need(j['total_count']==len(jobs)==14 and len({q['id']for q in jobs})==14 and {q['name']for q in jobs}=={'strict-union',*['capture ('+c+')'for c in CASES]} and all(q['run_id']==PRIOR4_RUN and q['run_attempt']==1 and q['head_sha']==PRIOR4_HEAD and q['head_branch']==PRIOR4_BRANCH and q['status']=='completed'and q['conclusion']==('failure'if q['name']=='strict-union'else'success')for q in jobs),'exact fourth thirteen capture GREEN and strict RED roster')
 normal=lambda rows:SHA(json.dumps(sorted(rows,key=lambda q:q['name']),sort_keys=True,separators=(',',':')).encode())
 rows=[dict(id=q['id'],name=q['name'],status=q['status'],conclusion=q['conclusion'],steps=[{k:t[k]for k in ('name','status','conclusion')}for t in q['steps']])for q in jobs]
 need(normal(rows)==PRIOR4_JOB_SHA,'exact fourth terminal native jobs/steps')
 ar=ar0['artifacts'];need(ar0['total_count']==len(ar)==14 and len({q['id']for q in ar})==14 and {q['name']for q in ar}=={'evg-0807-strict-union',*['evg-0807-'+c for c in CASES]} and all(q['workflow_run']['id']==PRIOR4_RUN and q['workflow_run']['head_sha']==PRIOR4_HEAD and q['workflow_run']['head_branch']==PRIOR4_BRANCH for q in ar),'exact fourth official artifact ownership and all fourteen native artifact identities')
 need(normal([{k:q[k]for k in ('id','name','size_in_bytes','digest')}for q in ar])==PRIOR4_ART_SHA,'exact fourth official fourteen artifact native digest/length/ID roster')
 q=next(q for q in ar if q['name']=='evg-0807-strict-union');v=PRIOR4_STRICT
 need((q['id'],q['size_in_bytes'],q['digest'])==(v['id'],v['bytes'],'sha256:'+v['sha256']),'exact original strict RED artifact receipt')
 return dict(PRIOR4_MARK)
def prior4_history(root,current,full=False):
 # Metadata (all fourteen original official artifacts) is independently
 # checked on every capture. The very large immutable strict ZIP is
 # retained and byte/CRC verified once on the independent aggregate only.
 root=pathlib.Path(root);current=pathlib.Path(current)
 need({q.name for q in root.iterdir()}==({'run.json','jobs.json','artifacts.json'}|({'strict.zip'}if full else set())),'exact fourth history metadata or independent strict archive scope')
 m=prior4_receipts(read(root/'run.json'),read(root/'jobs.json'),read(root/'artifacts.json'))
 if not full:return m
 v=PRIOR4_STRICT;path=root/'strict.zip'
 with path.open('rb')as f:need(streaming_digest(f)=={k:v[k]for k in ('bytes','sha256')},'exact immutable fourth strict RED raw ZIP')
 with zipfile.ZipFile(path)as z:
  n=z.namelist();need(len(n)==len(set(n))==v['memberCount'] and all(not q.startswith('/')and '..'not in pathlib.PurePosixPath(q).parts for q in n),'exact fourth original strict archive membership')
  raw={}
  for k in n:
   with z.open(k)as f:raw[k]=streaming_digest(f)
  need(SHA(json.dumps(raw,sort_keys=True,separators=(',',':')).encode())==v['memberRosterSHA'],'exact fourth strict original every member SHA and CRC')
  need(json.loads(z.read('lineage.json'))==dict(PRIOR3_LINEAGE,qa=PRIOR4_HEAD,qaTree=PRIOR4_TREE),'immutable fourth exact approved source and old QA lineage')
  with (current/'expected24.json').open('rb')as f:need(streaming_digest(f)==raw['expected24.json'],'unchanged fourth exact source geometry oracle')
  need(json.loads(z.read('graph.json'))==read(current/'graph.json')==json.loads(z.read('compiled/route-graph.json')),'exact fourth unchanged emitted source resource graph')
  need(json.loads(z.read('source-pins.json'))==read(current/'source-pins.json'),'exact fourth unchanged approved raw source pin roster')
  need(json.loads(z.read('prior3-verified.json'))==PRIOR3_MARK and json.loads(z.read('prior2-verified.json'))==PRIOR2_MARK,'exact fourth previously retained earlier immutable RED receipts')
  need(z.read('union.json')==b'','fourth strict official RED no accepted aggregate')
 return m

def verify(root,case,revision,independent):
 need(read(root/'browser-selftest.json')==read(independent/'browser-selftest.json')=={'positive':242,'negative':55},'exact independently reproduced terminal and native modeled browser prerequisite')
 need(prior_history(root/'prior',root)==read(root/'prior-verified.json')==PRIOR_MARK,'exact prior failed receipt on each native capture')
 need(prior2_history(root/'prior2',root)==read(root/'prior2-verified.json')==PRIOR2_MARK,'exact second failed actual receipt on each native capture')
 need(prior3_history(root/'prior3',root)==read(root/'prior3-verified.json')==PRIOR3_MARK,'exact third failed terminal native receipt on each capture')
 need(prior4_history(root/'prior4',root)==read(root/'prior4-verified.json')==PRIOR4_MARK,'exact fourth official native capture and strict RED metadata on each current capture')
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
 terminal_retention(read(b/'terminal-retention.json'),transport,snap,lambda n:(b/n).read_bytes(),{p.relative_to(b).as_posix()for p in (b/'terminal-chunks').rglob('*')if p.is_file()})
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
def terminal_retention_fixture():
 p=n=0
 def yes(v):nonlocal p;need(v,'modeled terminal retention positive');p+=1
 def no(f):
  nonlocal n
  try:f()
  except (AssertionError,KeyError,ValueError,TypeError,IndexError):n+=1;return
  raise AssertionError('modeled altered terminal evidence accepted')
 base=1_000_000_000;terminal=base+100;hard=base+43*60*1_000_000_000
 rows=[]
 for i,(kind,page,loader)in enumerate((('checkpoint',None,None),('body',0,'L'),('native',0,'L'),('serialize',None,None),('cleanup',None,None))):
  start=terminal+i*100;rows.append(dict(id=i,kind=kind,page=page,loader=loader,startNs=start,deadlineNs=min(start+TERMINAL_BUDGET[kind]*1_000_000_000,hard,terminal+TERMINAL_MAX*1_000_000_000),endNs=start+90,status='done'))
 url='http://127.0.0.1:8123'+ROOT;raw='x\x00\ud800\n';t=dict(name='terminal',documentToken='D',url=url,ordinal=3000,time=4.,timeOrigin=100.,raw=raw,rawUnits=units(raw),writes=1,lease=1,frame='F',loader='L',executionContext=3)
 stats=dict(clears=257,draws=257,lossCalls=0,restoreCalls=0,frame=257,badDraws=0,operations=514);t['graphics']={DOC:dict(stats,context=1),DESK:dict(context=None)};scalars=dict(documentToken='D',timeOrigin=100.,bootstrap=dict(documentToken='D',ordinal=1,time=.001),initialTime=0,seedApplied=True,initialRaw=raw,initialUnits=units(raw),stats={DOC:stats},refs=['documentary'])
 ev={**scalars,**{k:[]for k in TERMINAL_ARRAYS}};ev['writes']=[{'raw':raw,'ordinal':3,'startTime':.002,'time':.003}];ev['events']=[{'raw':raw,'ordinal':i+4,'time':(i+4)/1000}for i in range(519)];ev['frames']=[{'v':.12,'ordinal':1000+i,'time':(1000+i)/1000,'id':DOC,'context':1,'kind':'clear'if i%2==0 else'draw','valid':True}for i in range(514)]
 seal={**{k:t[k]for k in ('documentToken','url','ordinal','timeOrigin','raw','rawUnits','writes','lease')},'lengths':{k:len(ev[k])for k in TERMINAL_ARRAYS},'scalars':scalars}
 receipts=[];wires={};clock=rows[2]['startNs']
 for family in TERMINAL_ARRAYS:
  for start in range(0,len(ev[family]),512):
   end=min(start+512,len(ev[family]));wire=terminal_compact(ev[family][start:end]).encode();name='terminal-chunks/0-'+family+'-'+str(start)+'.json';wires[name]=wire
   receipts.append(dict(family=family,start=start,end=end,documentToken='D',ordinal=3000,bytes=len(wire),sha256=SHA(wire),nativeSha256=SHA(wire),file=name,beginNs=clock,endNs=clock+1));clock+=2
 doc=dict(frame=dict(id='F',loaderId='L',url=url),terminal=t,evidence=ev,ids=['request']);frameEvents=[dict(ordinal=1,kind='Page.frameNavigated',observedNs=base+10,params=dict(frame=doc['frame'])),dict(ordinal=2,kind='Runtime.executionContextCreated',observedNs=base+20,params=dict(context=dict(id=3,origin='http://127.0.0.1:8123',auxData=dict(isDefault=True,type='default',frameId='F'))))];transport=[dict(id=0,origin='http://127.0.0.1:8123',frameEvents=frameEvents,documents=[doc],bodies={'request':dict(path=ROOT,bytes=2)},serverBodies={'request':dict(path=ROOT,bytes=2)})]
 j=dict(processStartNs=base,hardDeadlineNs=hard,terminalStartNs=terminal,phases=rows,documents=[dict(page=0,frame='F',loader='L',phase=2,terminal='terminal',before=seal,after=copy.deepcopy(seal),chunks=receipts)],bodies=[dict(page=0,frame='F',loader='L',phase=1,ids=['request'],bodies=transport[0]['bodies'],serverBodies=transport[0]['serverBodies'],complete=True)],finalized=True)
 def run(jj=j,tt=transport,ss={'terminal':t},ww=wires):return terminal_retention(jj,tt,ss,ww.__getitem__,set(ww))
 yes(run())
 # Native valid intermediate source flush before final checkpoint.
 early=copy.deepcopy(j);early['phases']=early['phases'][1:3]+[early['phases'][0]]+early['phases'][3:];early['terminalStartNs']=base+500
 for i,q in enumerate(early['phases']):
  q['id']=i;q['startNs']=base+50+i*100 if i<2 else base+500+(i-2)*100;q['endNs']=q['startNs']+90;q['deadlineNs']=min(q['startNs']+TERMINAL_BUDGET[q['kind']]*1_000_000_000,hard,early['terminalStartNs']+TERMINAL_MAX*1_000_000_000)
 early['documents'][0]['phase']=1;early['bodies'][0]['phase']=0
 for i,c in enumerate(early['documents'][0]['chunks']):c['beginNs']=early['phases'][1]['startNs']+2*i;c['endNs']=c['beginNs']+1
 et=copy.deepcopy(transport);et[0]['frameEvents'].append(dict(kind='Page.frameStartedLoading',ordinal=3,observedNs=base+300,params=dict(frameId='F')));yes(run(early,tt=et))
 def mutate(change):
  bad=copy.deepcopy(j);change(bad);no(lambda:run(bad))
 for change in (lambda x:x.update(finalized=False),lambda x:x['phases'][2].update(deadlineNs=hard),lambda x:x['phases'][2].update(endNs=x['phases'][2]['deadlineNs']+1),lambda x:x['phases'][2].update(startNs=0),lambda x:x['phases'][3].update(status='failed'),lambda x:x['phases'].pop(),lambda x:x['documents'][0]['after'].update(ordinal=3001),lambda x:x['documents'][0]['after'].update(raw='other'),lambda x:x['documents'][0].update(frame='FOREIGN'),lambda x:x['documents'][0]['chunks'].pop(0),lambda x:x['documents'][0]['chunks'].insert(0,x['documents'][0]['chunks'][0]),lambda x:x['documents'][0]['chunks'][0].update(start=1),lambda x:x['documents'][0]['chunks'][0].update(documentToken='ALIEN'),lambda x:x['documents'][0]['chunks'][0].update(ordinal=2999),lambda x:x['documents'][0]['chunks'][0].update(endNs=hard),lambda x:x['documents'][0]['chunks'][0].update(sha256='0'*64)):
  mutate(change)
 mutate(lambda x:x['documents'][0]['chunks'][0].update(nativeSha256='f'*64));mutate(lambda x:x['bodies'][0].update(complete=False));mutate(lambda x:x['bodies'][0].update(bodies={}));mutate(lambda x:x['bodies'][0].update(loader='FOREIGN'))
 no(lambda:run(ww={**wires,'terminal-chunks/extra.partial':b'x'}))
 bad=copy.deepcopy(transport);bad[0]['documents'][0]['evidence']['frames'][0]['v']=999;no(lambda:run(tt=bad))
 bad=copy.deepcopy(transport);bad[0]['documents'][0]['evidence']['frames'].pop();no(lambda:run(tt=bad))
 bad=copy.deepcopy(transport);bad[0]['documents'][0]['evidence']['events'][0]['ordinal']=True;no(lambda:run(tt=bad))
 key=receipts[0]['file'];bad=copy.deepcopy(j);ww=dict(wires);ww[key]=b'[{"raw":"fake","raw":"fake","ordinal":4}]';bad['documents'][0]['chunks'][0].update(bytes=len(ww[key]),sha256=SHA(ww[key]),nativeSha256=SHA(ww[key]));no(lambda:run(bad,ww=ww))
 # Prospective source wire replay with internally rehashed forged rows.
 def rebuilt(change, terminal_change=None):
  tt=copy.deepcopy(transport);jj=copy.deepcopy(j);d=tt[0]['documents'][0];e,z=d['evidence'],d['terminal'];change(e)
  if terminal_change:terminal_change(z)
  zseal={**{k:z[k]for k in ('documentToken','url','ordinal','timeOrigin','raw','rawUnits','writes','lease')},'lengths':{k:len(e[k])for k in TERMINAL_ARRAYS},'scalars':{k:e[k]for k in e if k not in TERMINAL_ARRAYS}}
  q=jj['documents'][0];q['before']=zseal;q['after']=copy.deepcopy(zseal);q['chunks']=[];ww={};ts=jj['phases'][2]['startNs']
  for family in TERMINAL_ARRAYS:
   for i in range(0,len(e[family]),512):
    end=min(i+512,len(e[family]));name='terminal-chunks/0-'+family+'-'+str(i)+'.json';wire=terminal_compact(e[family][i:end]).encode();ww[name]=wire;digest=SHA(wire)
    q['chunks'].append(dict(family=family,start=i,end=end,documentToken=z['documentToken'],ordinal=z['ordinal'],bytes=len(wire),sha256=digest,nativeSha256=digest,file=name,beginNs=ts,endNs=ts+1));ts+=2
  return run(jj,tt,{'terminal':z},ww)
 for mutate_e in (
  lambda e:e['events'].append(dict(documentToken='D',ordinal=t['ordinal']+1,time=t['time']+1,raw=raw)),
  lambda e:e['events'].append(dict(documentToken='D',ordinal=t['ordinal'],time=t['time'],raw=raw)),
  lambda e:e['events'].append(dict(documentToken='D',ordinal=2000,time=t['time']+1,raw=raw)),
  lambda e:e['events'].append(dict(documentToken='D',ordinal=2000,time=.001,raw=raw)),
  lambda e:e.update(stats={}),
  lambda e:e['stats'][DOC].update(operations=0),
 ):
  no(lambda mutate_e=mutate_e:rebuilt(mutate_e))
 no(lambda:rebuilt(lambda e:e['stats'][DOC].update(operations=0),lambda z:z['graphics'][DOC].update(operations=0)))
 no(lambda:rebuilt(lambda e:e['stats'][DOC].update(lossCalls=1),lambda z:z['graphics'][DOC].update(lossCalls=1)))
 no(lambda:rebuilt(lambda e:e['stats'][DOC].update(clears=256),lambda z:z['graphics'][DOC].update(clears=256)))
 yes(rebuilt(lambda e:e['stats'][DOC].update(operations=515),lambda z:z['graphics'][DOC].update(operations=515))) # nondefault operation may exist
 # Exact peer terminal with no current renderer, no native graphics operations.
 peer=copy.deepcopy(ev);peer['stats']={};peer['frames']=[];peer['interventions']=[];peer_term=dict(t,graphics={DOC:dict(context=None),DESK:dict(context=None)});yes(sealed_native_stats(peer,peer_term))
 # Every primary and owning generated nested oid follows bootstrap and
 # precedes the terminal; reference ordinals are deliberately not treated as
 # duplicate generated observations.
 late=dict(documentToken='D',ordinal=t['ordinal']+1,time=t['time']+1);q=dict(documentToken='D',ordinal=1800,time=1.8)
 for fam,append in (
  ('events',dict(q,pointerCapture=late)),('modals',dict(q,afterOrdinal=late['ordinal'])),
  ('fileReads',dict(q,resolvedOrdinal=late['ordinal'],resolvedTime=late['time'])),
  ('blobs',dict(q,revocations=[late])),
  ('interventions',dict(q,captureBefore=late)),('interventions',dict(q,captureAfter=late)),
  ('captureCalls',dict(q,before=late,after=dict(q,ordinal=1801))),
  ('captureCalls',dict(q,before=dict(q,ordinal=1801),after=late)),
  ('captureObservations',dict(state=late)),
 ):
  bad=copy.deepcopy(ev);bad[fam].append(append);no(lambda bad=bad:sealed_native_rows(bad,t))
 a=dict(t,ordinal=2000,time=2.,name='geometry')
 yes(sealed_external_rows(ev,t,[a,t]))
 for bad in (dict(a,ordinal=1),dict(a,ordinal=1000,time=1.),dict(a,time=.001),dict(a,time=5.),dict(a,ordinal=3001)):
  no(lambda bad=bad:sealed_external_rows(ev,t,[bad,t]))
 no(lambda:sealed_external_rows(ev,t,[a]));no(lambda:sealed_external_rows(ev,t,[a,t,t]))
 # Same loader/default context must exist before both actual collection
 # phase clocks, not a foreign context or later/retired Page root.
 for mutate_f in (
  lambda f:f[0].update(observedNs=base+300),
  lambda f:f[1].update(observedNs=base+300),
  lambda f:f[1]['params']['context'].update(id=99),
  lambda f:f[1]['params']['context']['auxData'].update(frameId='FOREIGN'),
  lambda f:f.append(dict(kind='Page.frameStartedLoading',ordinal=3,observedNs=rows[2]['startNs']+1,params=dict(frameId='F'))),
  lambda f:f.append(dict(kind='Runtime.executionContextsCleared',ordinal=3,observedNs=rows[2]['startNs']+1,params={})),
 ):
  bad=copy.deepcopy(transport);mutate_f(bad[0]['frameEvents']);no(lambda bad=bad:run(tt=bad))
 return p,n

def exact_third_native_visual_fixture():
 # The retained source-shaped actual chart receipt byte capsules below are
 # frozen directly from the immutable third official partial captures.
 # They are regression fixtures, never replacement native actual proof.
 p=n=0
 def yes(v):nonlocal p;need(v,'exact retained third chart regression positive');p+=1
 def no(f):
  nonlocal n
  try:f()
  except (AssertionError,ValueError,KeyError,TypeError,IndexError):n+=1;return
  raise AssertionError('third exact native visual malformed fixture accepted')
 bundles={'text': {'b64': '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', 'sha': '77d1acd1322fc399e8e2dbdec5592600aa14ebd552b32ce359de6c5e88a394df'}, 'visual': {'b64': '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', 'sha': '14503c748c6f98812a2e0c9ee1ecc79f526f054a2e2b0f24552b2873a5c3ce7e'}, 'narrow390': {'b64': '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', 'sha': '59a82d01b0049f2264651bc10ae7d42a39fc07197a23ee8f9b6f2211758a03c0'}, 'narrow768': {'b64': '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', 'sha': '7963d5d9608b08fbdd92697f73dfa8d4910cd36446cf1c15a8412acfb4ceb971'}}
 def rows(name):
  f=bundles[name];raw=gzip.decompress(base64.b64decode(f['b64'],validate=True));need(SHA(raw)==f['sha'],'exact immutable independent third native fixture bytes');return json.loads(raw,object_pairs_hook=unique_pairs)
 texts=rows('text');need(len(texts)==48,'exact 48 affected native source cell Range rows')
 for f in texts:
  png=base64.b64decode(f['png'],validate=True);im=Image.open(io.BytesIO(png)).convert('RGB');a,e,q,row=(f[k]for k in ('a','e','q','row'))
  need(re.fullmatch(r'[0-9a-f]{64}',f['sourceImageSHA'])and e['text']in('P07','P17','P27','P37')and q['ctm'][0]==2.1,'exact retained source current desktop failed cell label roster')
  fill=tuple(bytes.fromhex(e['cell']['fill'][1:]));ink=tuple(bytes.fromhex(e['cell']['ink'][1:]))
  def run(a=a,e=e):return chart_native_members(im,row,a,e,q,fill,ink,set())
  yes(run()==3)
  for mutation in ('wide','x','y','end','foreign'):
   aa=copy.deepcopy(a);ee=copy.deepcopy(e)
   if mutation=='wide':aa['rect'][2]+=1/64
   elif mutation=='x':aa['rect'][0]+=1
   elif mutation=='y':aa['rect'][1]+=2
   elif mutation=='end':aa['glyphs'][-1]['end'][0]-=.5
   else:ee['path']=[2,0,2]
   no(lambda aa=aa,ee=ee:run(aa,ee))
 bars=0
 for width in ('visual','narrow390','narrow768'):
  data=rows(width);need(len(data)==4,'exact four retained zone source chart images')
  for f in data:
   png=base64.b64decode(f['png'],validate=True);need(SHA(png)==f['sourceImageSHA'],'exact immutable full prior native zone image');im=Image.open(io.BytesIO(png)).convert('RGB');t,clip=f['ctm'],f['clip'];E=svg_expected(state(f['raw']),f['chartID']);paper=matte_palette(f['theme']);ink=paper_ink(f['theme'])[1]
   colorA=(231,184,120)if f['theme']=='dark'else(146,90,37);colorB=(167,182,179)if f['theme']=='dark'else(100,124,131)
   for record in f['failed']:
    e=next(x for x in E if x['path']==record['path']);fill=colorA if e['bar']['face']=='A'else colorB;side=record['firstFailSide'];a=e['attrs'];x,y,w,h=[a[k]for k in ('x','y','width','height')];scale=t[0];X=lambda q:t[4]+q*scale-clip[0];Y=lambda q:t[5]+q*scale-clip[1];horizontal=side<2;center=Y(y if side==0 else y+h)if horizontal else X(x if side==2 else x+w);lo,hi=(X(x),X(x+w))if horizontal else(Y(y),Y(y+h));L=math.ceil(lo+max(2,2*scale));R=math.floor(hi-max(2,2*scale));mid=(L+R)//2
    def run(image):return evg_zone_bar_edges(image,t,clip,e,fill,ink,paper,E)
    yes(run(im)>0);bars+=1
    for mutation in ('erase','magenta','shiftLeft','shiftRight','sparse'):
     changed=im.copy()
     for z in range(L,R):
      for k in range(math.floor(center)-2,math.floor(center)+3):
       px,py=(z,k)if horizontal else(k,z)
       if not(0<=px<im.width and 0<=py<im.height):continue
       if mutation=='erase':v=paper
       elif mutation=='magenta':v=(255,0,255)
       elif mutation=='sparse':v=im.getpixel((px,py))if z in(mid,mid+1)else paper
       else:
        delta=-2 if mutation=='shiftLeft'else 2;xx,yy=(px,py+delta)if horizontal else(px+delta,py)
        v=im.getpixel((xx,yy))if 0<=xx<im.width and 0<=yy<im.height else paper
       changed.putpixel((px,py),v)
     no(lambda changed=changed:run(changed))
 need(bars==28 and p==76 and n==380,'exact complete prior native visual positive/forged regression roster')
 return p,n

def exact_fourth_native_visual_fixture():
 # Byte-exact scoped sample capsules from the immutable fourth actual.
 # Only selected source mesh rows and selected composed pixels are
 # reconstructed on a modeled sparse canvas for regression. They do not
 # replace full native images, full geometry, or natural run evidence.
 p=n=0
 def yes(v):
  nonlocal p
  need(v,'fourth exact native scoping regression positive');p+=1
 def no(v):
  nonlocal n
  need(not v,'fourth altered source/pixel witness accepted');n+=1
 bundles=[{"bytes":131270,"sha":"67995dee5eb116c08ed20aa5592dbd944a2956f1474cbba31ef384e51680b5bf","b64":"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"},{"bytes":16925,"sha":"1b9c7a4a8427dcf13acff9b2f614cd36ca6f87557d7a80c8042f96c6a49f5398","b64":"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"}]
 rows=[]
 for b in bundles:
  raw=gzip.decompress(base64.b64decode(b['b64'],validate=True));need(len(raw)==b['bytes']and SHA(raw)==b['sha'],'fourth retained exact native source/sampled-pixel capsule')
  rows.extend(json.loads(raw))
 def image(r):
  im=Image.new('RGB',tuple(r['size']),matte_palette(r['a']['theme']))
  for x,y,R,G,B in r['pixels']:im.putpixel((x,y),(R,G,B))
  return im
 for f in rows:
  name=f['name'];X,Y=f['X'],f['Y'];c=f['c'];l,d=f['images']['light'],f['images']['dark']
  if name=='lcd':
   for h,o in ((l,d),(d,l)):
    row=h['row'];a=h['a'];sx=X+row['clip'][0]+.5;sy=Y+row['clip'][1]+.5
    args=[row,c,a,h['q'],o['row'],o['a'],o['q'],tuple(h['label']),tuple(o['label']),sx,sy,tuple(h['pixel']),tuple(o['pixel'])]
    yes(direct_console_lcd_support(*args))
    for j,v in ((0,dict(row,name='light-history-whole')),(2,dict(a,documentary={'part':'0'})),(8,tuple([0,0,1,1])),(9,sx+50),(11,(255,0,255)),(12,(255,0,255)),(11,paper_ink(a['theme'])[0])):
     q=list(args);q[j]=v;no(direct_console_lcd_support(*q))
    # Co-forged legal-looking LCD palette with equal cross-theme channel
    # weights is still not the exact current source glyph profile.
    def mix(t):
     paper,ink=paper_ink(t);return tuple(round(x+(y-x)*z)for x,y,z in zip(paper,ink,(.30,.50,.70)))
    q=list(args);q[-2:]=[mix(a['theme']),mix(o['a']['theme'])];no(direct_console_lcd_support(*q))
   continue
  images=(image(l),image(d));g={'meshes':f['meshes']}
  if name=='desk-cards':
   m=f['meshes'][0];tex=Image.open(io.BytesIO(base64.b64decode(f['texture'].split(',',1)[1],validate=True))).convert('RGB');xs=m['position'][0::3];ys=m['position'][1::3];w=max(xs)-min(xs);h=max(ys)-min(ys)
   expected={'texts':{m['name']:{'text':'P36','size':[74,43],'face':[.036,.021]}}};g={'meshes':[dict(m,visible=False)for _ in range(152)]+[m]}
   for h0,o0,im,other in ((l,d,*images),(d,l,images[1],images[0])):
    def sample(kind,im=im,other=other,mesh=m,cc=c,row=h0['row'],accepted=set()):
     return registered_p36_pixels(im,row['clip'],cc,g,152,mesh,tex,w,h,expected,row,h0['a'],kind,accepted,other)
    paper=sample('paper');ink=sample('ink',accepted=paper);yes(len(paper)==7 and len(ink)==19 and not paper&ink)
    no(sample('paper',mesh=dict(m,owner=['inspect','A','P36'])));no(sample('paper',cc=dict(c,pixelRatio=2)))
    no(sample('paper',row=dict(h0['row'],name='dark-desk-overview')))
    q=im.copy();q.putpixel((0,10),(255,0,255));no(sample('paper',im=q))
    # Same-source pair is required; recoloring both images coherently to
    # an unobserved source-palette combination cannot supply foreground.
    q=im.copy();z=other.copy()
    for pt in paper:q.putpixel(pt,(238,227,206));z.putpixel(pt,(238,227,206))
    no(sample('paper',im=q,other=z))
    q=im.copy();z=other.copy()
    for pt in ink:q.putpixel(pt,(100,100,100));z.putpixel(pt,(100,100,100))
    no(sample('ink',im=q,other=z,accepted=paper))
   continue
  if f['case']=='narrow_320':
   h,o,im,other=d,l,images[1],images[0]
   test=direct_console_edge_support if name=='direct-console'else history_rack_toe_support
   m=f['meshes'][0]
   args=[h['row'],c,g,m,X,Y,im,other,h['a'],o['a']['theme'],tuple(h['label']),tuple(o['label'])]
   yes(test(*args))
   for j,v in ((0,dict(h['row'],name='dark-direct-front')),(3,dict(m,owner='foreign')),(8,dict(h['a'],documentary={'part':'999'})),(10,(X+h['row']['clip'][0]-2,Y+h['row']['clip'][1]-2,4,4))):
    q=list(args);q[j]=v;no(test(*q))
   # Co-forged neighbor and center retain a convincing convex blend
   # relative to each other but do not match actual source opaque RGB.
   p0=im.copy();p1=other.copy();new=(77,81,84);ratio=.75 if name=='direct-console'else.5;side=-1 if name=='direct-console'else 1
   p0.putpixel((X+side,Y),new);p1.putpixel((X+side,Y),new)
   p0.putpixel((X,Y),tuple(round(ratio*q+(1-ratio)*v)for q,v in zip(new,matte_palette('dark'))));p1.putpixel((X,Y),tuple(round(ratio*q+(1-ratio)*v)for q,v in zip(new,matte_palette('light'))))
   q=list(args);q[6:8]=[p0,p1];no(test(*q))
   continue
  m=next(m for m in f['meshes']if m['glazing'])
  for h,o,im,other in ((l,d,*images),(d,l,images[1],images[0])):
   args=[h['row'],c,g,m,X,Y,im,other,h['a'],o['a']['theme'],tuple(h['label']),tuple(o['label'])]
   yes(historical_glass_edge_support(*args))
   for j,v in ((0,dict(h['row'],name='light-history-rear')),(3,dict(m,owner='foreign')),(8,dict(h['a'],documentary={'part':'0'})),(10,(X+h['row']['clip'][0]-2,Y+h['row']['clip'][1]-2,4,4))):
    q=list(args);q[j]=v;no(historical_glass_edge_support(*q))
   p0=im.copy();p1=other.copy()
   # Co-forge endpoint and center together, preserving relative
   # near/convex blend. Exact source anchored neighbors must reject.
   for P0 in (p0,p1):
    for pt in ((X-1,Y),(X,Y))if name=='history-whole'else((X,Y-1),(X,Y),(X,Y+1)):
     P0.putpixel(pt,tuple(min(255,v+5)for v in P0.getpixel(pt)))
   q=list(args);q[6:8]=[p0,p1];no(historical_glass_edge_support(*q))
   if name=='history-whole':
    # The old ordinary clear predicate alone accepted both coherent
    # background mattes and this alternative loose glass pair. The
    # exact observed source transmission beside the opaque edge is
    # mandatory and independently bound to the actual paired images.
    for rgbL,rgbD in ((matte_palette('light'),matte_palette('dark')),((210,209,196),(108,117,111))):
     yes(original_glass_pair(rgbL,rgbD))
     p0=im.copy();p1=other.copy();p0.putpixel((X+1,Y),rgbL if h['a']['theme']=='light'else rgbD);p1.putpixel((X+1,Y),rgbD if h['a']['theme']=='light'else rgbL)
     q=list(args);q[6:8]=[p0,p1];no(historical_glass_edge_support(*q))
    # One actual 8-bit channel quantization step remains source-local.
    p0=im.copy();p1=other.copy();p0.putpixel((X+1,Y),(208,209,196)if h['a']['theme']=='light'else(112,117,111));p1.putpixel((X+1,Y),(112,117,111)if h['a']['theme']=='light'else(208,209,196))
    q=list(args);q[6:8]=[p0,p1];yes(historical_glass_edge_support(*q))
 return p,n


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
 a,b=terminal_retention_fixture();positive+=a;negative+=b
 a,b=exact_third_native_visual_fixture();positive+=a;negative+=b
 a,b=exact_fourth_native_visual_fixture();positive+=a;negative+=b
 print(json.dumps(dict(positive=positive,negative=negative)))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--selftest',action='store_true');ap.add_argument('--input');ap.add_argument('--jobs');ap.add_argument('--revision');ap.add_argument('--run');ap.add_argument('--independent');ap.add_argument('--prior-root');ap.add_argument('--prior-check-only',action='store_true');ap.add_argument('--prior2-root');ap.add_argument('--prior2-check-only',action='store_true');ap.add_argument('--prior3-root');ap.add_argument('--prior3-check-only',action='store_true');ap.add_argument('--prior4-root');ap.add_argument('--prior4-check-only',action='store_true');a=ap.parse_args()
 if a.selftest:selftest();return
 need(a.independent,'exact independently built current root');ind=pathlib.Path(a.independent)
 if a.prior4_check_only:
  need(a.prior4_root and not any((a.prior_check_only,a.prior2_check_only,a.prior3_check_only)),'exact fourth historical metadata root');print(json.dumps(prior4_history(a.prior4_root,ind)));return
 if a.prior3_check_only:
  need(a.prior3_root and not a.prior_check_only and not a.prior2_check_only,'exact third historical root');print(json.dumps(prior3_history(a.prior3_root,ind)));return
 if a.prior2_check_only:
  need(a.prior2_root and not a.prior_check_only,'exact second historical root');print(json.dumps(prior2_history(a.prior2_root,ind)));return
 need(a.prior_root,'exact first historical root');m=prior_history(a.prior_root,ind)
 if a.prior_check_only:print(json.dumps(m));return
 need(a.prior2_root,'exact second historical root');prior2_history(a.prior2_root,ind)
 need(a.prior3_root,'exact third historical root');prior3_history(a.prior3_root,ind)
 need(a.prior4_root,'exact fourth historical root');prior4=prior4_history(a.prior4_root,ind,True);need(prior4==read(ind/'prior4-verified.json')==PRIOR4_MARK,'exact independent fourth original strict RED marker')
 root=pathlib.Path(a.input);jobs=read(a.jobs)['jobs'];need(len(jobs)==14 and len({j['id']for j in jobs})==14,'exact thirteen capture jobs plus strict union');official={j['name']:j for j in jobs};need(set(official)=={'strict-union',*['capture ('+c+')'for c in CASES]},'exact official job roster')
 need({p.name for p in root.iterdir()if p.is_dir()}=={'evg-0807-'+c for c in CASES},'exact thirteen actual artifact directories')
 rows=[]
 for case in CASES:
  job=official['capture ('+case+')'];need(job['conclusion']=='success'and str(job['run_id'])==a.run and job['head_sha']==a.revision and job['run_attempt']==1,'official fifth natural actual capture GREEN '+case)
  d=root/('evg-0807-'+case);runner=inventory(d);need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==a.run and runner['GITHUB_SHA']==a.revision and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_REF']==BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64'and bool(runner['RUNNER_NAME']),'exact actual official artifact runner identity')
  rows.append(verify(d,case,a.revision,ind))
 need(len(rows)==13,'all exact actual native case receipts');print(json.dumps({'revision':a.revision,'run':a.run,'prior4':prior4,'rows':rows},indent=2))
if __name__=='__main__':main()
