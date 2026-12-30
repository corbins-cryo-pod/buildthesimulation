"""Actual standard production build byte gate: exact pinned source, specific reversible publication only."""
import pathlib,hashlib,json,os,struct
root=pathlib.Path('.');out=pathlib.Path(os.environ['BTS_OUT']);sha=lambda b:hashlib.sha256(b).hexdigest()
entry='equipment-prototypes/09-03/current/index.html';vendor='vendor/three/three.module.js'
paths=["equipment/09-03/check-geometry.mjs","equipment/09-03/example-result.json","equipment/09-03/example-waveform.json","equipment/09-03/front.webp","equipment/09-03/geometry-check.json","equipment/09-03/interactions.json","equipment/09-03/keithley-2450.glb","equipment/09-03/model.py","equipment/09-03/output-schema.json","equipment/09-03/pack.py","equipment/09-03/rear.webp","equipment/09-03/reference-cases.json","equipment/09-03/side.webp","equipment/09-03/solver.mjs","equipment/09-03/verification.json","equipment/09-03/work.webp","simulations/crystal-palace/working-models/09-03.glb.gz","scripts/theme.js","scripts/viewer-theme.js","styles/theme.css","styles/viewer-theme.css","fonts/bodoni/BodoniMT-Compressed.ttf","fonts/tex-gyre-schola/texgyreschola-bold.otf","fonts/tex-gyre-schola/texgyreschola-regular.otf","fonts/twentieth-century/Twentieth-Century-Bold.ttf","vendor/three/three.module.js","vendor/three/three.core.js","vendor/three/OrbitControls.js","favicon.ico","equipment-prototypes/09-03/current/app.mjs","equipment-prototypes/09-03/current/controller.mjs","equipment-prototypes/09-03/current/display.mjs","equipment-prototypes/09-03/current/identity.mjs","equipment-prototypes/09-03/current/index.html","equipment-prototypes/09-03/current/labels.mjs","equipment-prototypes/09-03/current/model-manifest.json","equipment-prototypes/09-03/current/rig.mjs","equipment-prototypes/09-03/current/state.mjs","equipment-prototypes/09-03/current/station.css"]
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
glb='equipment/09-03/keithley-2450.glb';graw=(root/'public'/glb).read_bytes();gpub=(root/'dist'/glb).read_bytes()
def embedded(b):
 assert b[:4]==b'glTF' and struct.unpack_from('<I',b,8)[0]==len(b)
 n=struct.unpack_from('<I',b,12)[0];assert n==35672 and b[16:20]==b'JSON' and b[24+n:28+n]==b'BIN\x00'
 j=json.loads(b[20:20+n]);binary=b[28+n:];assert len(binary)==struct.unpack_from('<I',b,20+n)[0]
 return {'bytes':len(b),'SHA':sha(b),'binaryBytes':len(binary),'binarySHA':sha(binary),'nodes':len(j['nodes']),'meshes':len(j['meshes']),'materials':len(j['materials'])}
result['embeddedOriginal']={'raw':embedded(graw),'published':embedded(gpub),'exact':graw==gpub}
(out/'production-byte-gate.json').write_text(json.dumps(result,indent=2)+'\n')
assert all(result['paths'][r]['equal'] for r in result['expectedExact'])
e,v=result['entryTransform'],result['vendorTransform']
assert e['rawSHA']=='0da5a62d36f67a8b901606e56f1442c2d663228c053812b2238c574e00d42f44' and e['rawBytes']==10100 and e['publishedBytes']==10233 and e['predictedSHA']==e['actualPublishedSHA']=='c5e30db77715684c498d77cd7e9b1047dcbc653dacbe60da9feb58a720e0e2dc' and e['headCount']==e['appCount']==e['themeCount']==1 and e['actualMatchesDerived'] and e['exactReverse'] and e['exactExpected'] and e['coverage']==[{'file':entry,'bundled':0}] and e['technicalLedgerRow'] is None,e
assert v['rawSHA']=='d835eab0b3bca3fdfd51e2ce7d06911f4a089b08db73cc3cd70fe5e3005a623f' and v['publishedSHA']=='5808864a9b3b341b971e12018c2df30ffeb3ade38e78c3f34e9e6ee31a8eaa79' and v['rawBytes']==631039 and v['publishedBytes']==631075 and v['exactExpected'] and v['exactReverse'] and v['actualMatchesDerived'] and v['coverage']==[{'file':vendor,'bundled':1}] and v['technicalLedgerRow'] is None,v
expect={'bytes': 668796, 'SHA': 'ed3d7971ca1657ae31a1e9cd03dd6b4c5ef12d938eb6db9c2ed6826dd108beee', 'binaryBytes': 633096, 'binarySHA': 'a316b99286e227a731c86f596073c7cdb09727b768f9935aca9769cc4fd78a3a', 'nodes': 18, 'meshes': 18, 'materials': 20}
assert result['embeddedOriginal']=={'raw':expect,'published':expect,'exact':True},result['embeddedOriginal']
historical=root/'dist/simulations/equipment/09-03/simulator/index.html';assert historical.is_file(),'Historical original reader missing';(out/'actual-historical-entry.html').write_bytes(historical.read_bytes())
print('Exact actual standard production-dist source byte gate passed.')
