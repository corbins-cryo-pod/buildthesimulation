"""Actual standard production build byte gate: exact pinned source, specific reversible publication only."""
import pathlib,hashlib,json,os,struct
root=pathlib.Path('.');out=pathlib.Path(os.environ['BTS_OUT']);sha=lambda b:hashlib.sha256(b).hexdigest()
entry='equipment-prototypes/07-01/current/index.html';vendor='vendor/three/three.module.js'
paths=["equipment/07-01/cabinet.glb","equipment/07-01/example-input.json","equipment/07-01/example-session.json","equipment/07-01/geometry-verification.json","equipment/07-01/model-front.webp","equipment/07-01/model-interface.webp","equipment/07-01/model-panel.webp","equipment/07-01/model-rear.webp","equipment/07-01/model-source.py","equipment/07-01/model-workspace.webp","equipment/07-01/output-schema.json","equipment/07-01/ref-front.webp","equipment/07-01/ref-interface.webp","equipment/07-01/ref-panel.webp","equipment/07-01/ref-rear.webp","equipment/07-01/ref-workspace.webp","equipment/07-01/research.json","equipment/07-01/session.mjs","equipment/07-01/verification.json","fonts/bodoni/BodoniMT-Compressed.ttf","fonts/tex-gyre-schola/texgyreschola-bold.otf","fonts/tex-gyre-schola/texgyreschola-regular.otf","fonts/twentieth-century/Twentieth-Century-Bold.ttf","scripts/theme.js","scripts/viewer-theme.js","simulations/crystal-palace/working-models/07-01.glb.gz","vendor/three/OrbitControls.js","vendor/three/three.core.js","vendor/three/three.module.js","equipment-prototypes/07-01/current/app.mjs","equipment-prototypes/07-01/current/controller.mjs","equipment-prototypes/07-01/current/display.mjs","equipment-prototypes/07-01/current/identity.mjs","equipment-prototypes/07-01/current/index.html","equipment-prototypes/07-01/current/labels.mjs","equipment-prototypes/07-01/current/model-manifest.json","equipment-prototypes/07-01/current/rig.mjs","equipment-prototypes/07-01/current/state.mjs","equipment-prototypes/07-01/current/station.css","styles/theme.css","styles/viewer-theme.css","favicon.ico"]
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
glb='equipment/07-01/cabinet.glb';graw=(root/'public'/glb).read_bytes();gpub=(root/'dist'/glb).read_bytes()
def embedded(b):
 assert b[:4]==b'glTF' and struct.unpack_from('<I',b,8)[0]==len(b)
 n=struct.unpack_from('<I',b,12)[0];assert n==106768 and b[16:20]==b'JSON' and b[24+n:28+n]==b'BIN\x00'
 j=json.loads(b[20:20+n]);binary=b[28+n:];assert len(binary)==struct.unpack_from('<I',b,20+n)[0]
 return {'bytes':len(b),'SHA':sha(b),'binaryBytes':len(binary),'binarySHA':sha(binary),'nodes':len(j['nodes']),'meshes':len(j['meshes']),'materials':len(j['materials'])}
result['embeddedOriginal']={'raw':embedded(graw),'published':embedded(gpub),'exact':graw==gpub}
(out/'production-byte-gate.json').write_text(json.dumps(result,indent=2)+'\n')
assert all(result['paths'][r]['equal'] for r in result['expectedExact'])
e,v=result['entryTransform'],result['vendorTransform']
assert e['rawSHA']=='681b709884f4921f619620db2d5ad6faad3d4c92d900926e7a1b54be94e9a4ab' and e['rawBytes']==9876 and e['publishedBytes']==10009 and e['predictedSHA']==e['actualPublishedSHA']=='94ce390b0d3a7c98062f8ea24aba535168e7e1b45cc725e5c6d8ce69071209fc' and e['headCount']==e['appCount']==e['themeCount']==1 and e['actualMatchesDerived'] and e['exactReverse'] and e['exactExpected'] and e['coverage']==[{'file':entry,'bundled':0}] and e['technicalLedgerRow'] is None,e
assert v['rawSHA']=='d835eab0b3bca3fdfd51e2ce7d06911f4a089b08db73cc3cd70fe5e3005a623f' and v['publishedSHA']=='5808864a9b3b341b971e12018c2df30ffeb3ade38e78c3f34e9e6ee31a8eaa79' and v['rawBytes']==631039 and v['publishedBytes']==631075 and v['exactExpected'] and v['exactReverse'] and v['actualMatchesDerived'] and v['coverage']==[{'file':vendor,'bundled':1}] and v['technicalLedgerRow'] is None,v
expect={'bytes':1715436,'SHA':'b015a56e1771f7e0d79582bd2a54daf69f5d97d29af79e1605f35c88e67d1c05','binaryBytes':1608640,'binarySHA':'cbc0729f3f4d6a8a44fc7db41c0d7b8c10398927c5f3eac0204b7a335f8d263a','nodes':135,'meshes':132,'materials':22}
assert result['embeddedOriginal']=={'raw':expect,'published':expect,'exact':True},result['embeddedOriginal']
historical=root/'dist/simulations/equipment/07-01/simulator/index.html';assert historical.is_file(),'Historical original reader missing';(out/'actual-historical-entry.html').write_bytes(historical.read_bytes())
print('Exact actual standard production-dist source byte gate passed.')
