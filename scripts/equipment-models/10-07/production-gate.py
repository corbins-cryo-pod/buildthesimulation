"""Actual standard production build byte gate: exact pinned source, specific reversible publication only."""
import pathlib,hashlib,json,os,struct,gzip
root=pathlib.Path('.');out=pathlib.Path(os.environ['BTS_OUT']);sha=lambda b:hashlib.sha256(b).hexdigest()
entry='equipment-prototypes/10-07/current/index.html';vendor='vendor/three/three.module.js'
paths=['equipment-prototypes/10-07/current/app.mjs', 'equipment-prototypes/10-07/current/controller.mjs', 'equipment-prototypes/10-07/current/display.mjs', 'equipment-prototypes/10-07/current/history.mjs', 'equipment-prototypes/10-07/current/identity.mjs', 'equipment-prototypes/10-07/current/index.html', 'equipment-prototypes/10-07/current/labels.mjs', 'equipment-prototypes/10-07/current/model-manifest.json', 'equipment-prototypes/10-07/current/pointer.mjs', 'equipment-prototypes/10-07/current/rig.mjs', 'equipment-prototypes/10-07/current/state.mjs', 'equipment-prototypes/10-07/current/station.css', 'equipment/10-07/example-pose.json', 'equipment/10-07/geometry-source.mjs', 'equipment/10-07/interactions.json', 'equipment/10-07/make-model.mjs', 'equipment/10-07/mesh-writer.mjs', 'equipment/10-07/original-front.svg', 'equipment/10-07/original-work.svg', 'equipment/10-07/reference-plan.json', 'equipment/10-07/solver.mjs', 'equipment/10-07/sutter-mp285.glb', 'equipment/10-07/verification.json', 'favicon.ico', 'fonts/bodoni/BodoniMT-Compressed.ttf', 'fonts/tex-gyre-schola/texgyreschola-bold.otf', 'fonts/tex-gyre-schola/texgyreschola-regular.otf', 'fonts/twentieth-century/Twentieth-Century-Bold.ttf', 'scripts/theme.js', 'scripts/viewer-theme.js', 'simulations/crystal-palace/working-models/10-07.glb.gz', 'styles/theme.css', 'styles/viewer-theme.css', 'vendor/three/OrbitControls.js', 'vendor/three/three.core.js', 'vendor/three/three.module.js']
result={'paths':{},'missing':[],'expectedExact':[]}
for rel in paths:
 a=root/'public'/rel;b=root/'dist'/rel
 if not a.is_file() or not b.is_file():result['missing'].append(rel);continue
 raw=a.read_bytes();published=b.read_bytes();result['paths'][rel]={'raw':{'bytes':len(raw),'sha256':sha(raw)},'published':{'bytes':len(published),'sha256':sha(published)},'equal':raw==published}
 for kind,contents in [('raw',raw),('published',published)]:
  f=out/'byte-artifacts'/kind/rel;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(contents)
 if rel not in [entry,vendor]:result['expectedExact'].append(rel)
(out/'production-byte-gate.json').write_text(json.dumps(result,indent=2)+'\n')
assert not result['missing'],result['missing']
ledger=json.loads((root/'dist/technical-publication.json').read_text());coverage=json.loads((root/'dist/viewer-theme-coverage.json').read_text())
for n in ['technical-publication.json','viewer-theme-coverage.json']:(out/n).write_bytes((root/'dist'/n).read_bytes())
raw=(root/'public'/entry).read_bytes();published=(root/'dist'/entry).read_bytes();head=b'<head>';hook=b'<link rel="stylesheet" href="/styles/viewer-theme.css"><script src="/scripts/viewer-theme.js"></script>';app=b'src="./app.mjs"';query=b'src="./app.mjs?viewer-theme=1"';theme=b'src="/scripts/theme.js"';themequery=b'src="/scripts/theme.js?viewer-theme=1"'
expected=raw.replace(head,head+hook,1).replace(app,query,1).replace(theme,themequery,1)
vra=(root/'public'/vendor).read_bytes();vpu=(root/'dist'/vendor).read_bytes();ins=b';globalThis.BTSViewer?.attach(this);';offset=626785;vex=vra[:offset]+ins+vra[offset:]
result['entryTransform']={'rawSHA':sha(raw),'rawBytes':len(raw),'publishedBytes':len(published),'predictedSHA':sha(expected),'actualPublishedSHA':sha(published),'headCount':raw.count(head),'appCount':raw.count(app),'themeCount':raw.count(theme),'actualMatchesDerived':published==(out/'expected-entry.html').read_bytes(),'exactReverse':published.replace(head+hook,head,1).replace(query,app,1).replace(themequery,theme,1)==raw,'exactExpected':published==expected,'coverage':[x for x in coverage['changed'] if x['file']==entry],'technicalLedgerRow':ledger.get('/'+entry)}
result['vendorTransform']={'rawSHA':sha(vra),'publishedSHA':sha(vpu),'rawBytes':len(vra),'publishedBytes':len(vpu),'exactExpected':vpu==vex,'exactReverse':vpu[:offset]+vpu[offset+len(ins):]==vra,'actualMatchesDerived':vpu==(out/'expected-vendor.mjs').read_bytes(),'coverage':[x for x in coverage['changed'] if x['file']==vendor],'technicalLedgerRow':ledger.get('/'+vendor)}
glb='equipment/10-07/sutter-mp285.glb';graw=(root/'public'/glb).read_bytes();gpub=(root/'dist'/glb).read_bytes()
def embedded(b):
 assert b[:4]==b'glTF' and struct.unpack_from('<I',b,8)[0]==len(b)
 n=struct.unpack_from('<I',b,12)[0];assert n in [25092,61592] and b[16:20]==b'JSON' and b[24+n:28+n]==b'BIN\x00'
 j=json.loads(b[20:20+n]);binary=b[28+n:];assert len(binary)==struct.unpack_from('<I',b,20+n)[0]
 return {'bytes':len(b),'SHA':sha(b),'binaryBytes':len(binary),'binarySHA':sha(binary),'nodes':len(j['nodes']),'meshes':len(j['meshes']),'materials':len(j['materials'])}
result['embeddedOriginal']={'raw':embedded(graw),'published':embedded(gpub),'exact':graw==gpub}
(out/'production-byte-gate.json').write_text(json.dumps(result,indent=2)+'\n')
assert all(result['paths'][r]['equal'] for r in result['expectedExact'])
e,v=result['entryTransform'],result['vendorTransform']
assert e['rawSHA']=='960573ec2039983413be1d089ab1f9facab207446b051d8b4021529789161ad4' and e['rawBytes']==9992 and e['publishedBytes']==10125 and e['predictedSHA']==e['actualPublishedSHA']=='c1d7bed29a7ca12ec527c145ab6411fe2d9e552d383baf96b9d981c5a88a42ca' and e['headCount']==e['appCount']==e['themeCount']==1 and e['actualMatchesDerived'] and e['exactReverse'] and e['exactExpected'] and e['coverage']==[{'file':entry,'bundled':0}] and e['technicalLedgerRow'] is None,e
assert v['rawSHA']=='d835eab0b3bca3fdfd51e2ce7d06911f4a089b08db73cc3cd70fe5e3005a623f' and v['publishedSHA']=='5808864a9b3b341b971e12018c2df30ffeb3ade38e78c3f34e9e6ee31a8eaa79' and v['rawBytes']==631039 and v['publishedBytes']==631075 and v['exactExpected'] and v['exactReverse'] and v['actualMatchesDerived'] and v['coverage']==[{'file':vendor,'bundled':1}] and v['technicalLedgerRow'] is None,v
expect={'bytes':156712,'SHA':'5b97fa1faac27716a7cf899b40cead94b734ed5b9876d1e6867e91e7cd28d1b7','binaryBytes':131592,'binarySHA':'48f78806f98ff4cc9a458170073373612f215a4c10cfd39a76a27f9a5004480c','nodes':13,'meshes':13,'materials':14}
assert result['embeddedOriginal']=={'raw':expect,'published':expect,'exact':True},result['embeddedOriginal']
history_path='simulations/crystal-palace/working-models/10-07.glb.gz';hraw=(root/'public'/history_path).read_bytes();hpub=(root/'dist'/history_path).read_bytes()
def history(b):
 x=gzip.decompress(b);row=embedded(x);n=struct.unpack_from('<I',x,12)[0];j=json.loads(x[20:20+n]);binary=x[28+n:];v=j['bufferViews'][j['images'][0]['bufferView']];png=binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];return {'gzipBytes':len(b),'gzipSHA256':sha(b),'decoded':row,'textureBytes':len(png),'textureSHA256':sha(png),'textureSize':list(struct.unpack_from('>II',png,16))}
hexpect={'gzipBytes':294301,'gzipSHA256':'7301452c3f78df75bf7b929c6cc5a1edab56678e9dd9e92db911cd4241da146a','decoded':{'bytes':1597124,'SHA':'a9ea09fb9acd6facbb561ec5c4e0a7d31b86bff34443d4078a18d5b157498ea1','binaryBytes':1535504,'binarySHA':'732bdbcce1d7f9f91fec0d1ddbe6839cce68c200f79b3b133bf9d1d606f40141','nodes':54,'meshes':54,'materials':20},'textureBytes':14216,'textureSHA256':'4b931fafd2287d1990c9f98bf463470b2e349e1ad6d0ad8bceeeba68cc647995','textureSize':[1100,128]}
result['embeddedHistorical']={'raw':history(hraw),'published':history(hpub),'exact':hraw==hpub}
(out/'production-byte-gate.json').write_text(json.dumps(result,indent=2)+'\n')
assert result['embeddedHistorical']=={'raw':hexpect,'published':hexpect,'exact':True},result['embeddedHistorical']
historical=root/'dist/simulations/equipment/10-07/simulator/index.html';assert historical.is_file(),'Historical original reader missing';(out/'actual-historical-entry.html').write_bytes(historical.read_bytes())
print('Exact actual standard production-dist source byte gate passed.')
