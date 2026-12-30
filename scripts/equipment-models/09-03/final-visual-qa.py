import hashlib,json,math,os,pathlib
from PIL import Image
out=pathlib.Path(os.environ['BTS_OUT']);browser=out/'browser';r=json.loads((browser/'result.json').read_bytes())
chart_names=[t+'-'+m for t in ['desktop-light','desktop-dark','narrow-light','narrow-dark'] for m in ['timeline','summary']]
expected=[x for n in chart_names for x in ['actual native composed '+n+'.png','actual source native chart backing and glyph ink '+n]]
receipt={'scope':'Independent exact materialized PNG/crop/TextMetrics visual replay of original predicates; zero visual failures required after both canonical material validators','materialComplete':r.get('materialComplete'),'rederived':[],'rows':[],'visualFailures':None,'status':'incomplete'}
def retain():
 (out/'final-independent-chart-visual-gate.json').write_text(json.dumps(receipt,indent=2,allow_nan=False)+'\n')
def sha(b):return hashlib.sha256(b).hexdigest()
def one(rows,key,val):
 found=[q for q in rows if q[key]==val];assert len(found)==1,(key,val,len(found));return found[0]
def image_exact(file,sha256,size=None):
 assert pathlib.PurePosixPath(file).name==file and file.endswith('.png'),file
 path=browser/file;data=path.read_bytes();assert sha(data)==sha256 and (size is None or len(data)==size),file
 with Image.open(path) as im:assert im.format=='PNG';im.verify()
 with Image.open(path) as im:return im.convert('RGB')
def overlap(a,b):return a[0]<b[2] and a[2]>b[0] and a[1]<b[3] and a[3]>b[1]
def rederive_chart(s,d):
 L=s['layout'];rect=L['rect'];viewport=L['viewport'];im=image_exact(s['file'],s['sha256']);assert s['format']=='PNG' and list(im.size)==[s['width'],s['height']]==viewport
 box=(math.ceil(rect['x']),math.ceil(rect['y']),math.floor(rect['x']+rect['width']),math.floor(rect['y']+rect['height']));crop=im.crop(box);colors=crop.getcolors(crop.width*crop.height);crop_metrics={'width':crop.width,'height':crop.height,'distinctColors':len(colors),'mostFrequent':max(n for n,_ in colors),'pixels':crop.width*crop.height}
 immutable=L['dpr']==1 and L['rootWidth']==L['rootScroll'] and L['bodyScroll']<=L['rootWidth'] and L['scrollX']==0 and s['cameraBefore']==s['cameraAfter'] and s['rawBefore']==s['rawAfter'] and s['writesBefore']==s['writesAfter']
 full=rect['x']>=0 and rect['y']>=0 and rect['x']+rect['width']<=viewport[0] and rect['y']+rect['height']<=viewport[1]
 composed={'actualCrop':crop_metrics,'recordedCrop':s['composedCrop'],'immutable':immutable,'fullRect':full,'visibleColors':crop_metrics['distinctColors']>12,'visibleNonUniform':crop_metrics['mostFrequent']<crop_metrics['pixels']*.995,'rect':rect,'viewport':viewport,'composedSHA256':s['sha256']}
 assert immutable and crop_metrics==s['composedCrop'],composed
 composed_pass=full and composed['visibleColors'] and composed['visibleNonUniform']
 native=image_exact(d['file'],d['sha256'],d['bytes']);W,H=native.size;f=d['frame'];proof=d['sourceProof'];LW,LH=f['logical'];bg=tuple(int(f['background'].lstrip('#')[i:i+2],16) for i in (0,2,4))
 identity=d['format']=='PNG' and [W,H]==[d['width'],d['height']]==f['backing'] and f['matrix']==[2,0,0,2,0,0] and f['logical']==[proof['width'],proof['height']] and len(f['texts'])==len(proof['texts'])==(4 if d['diagnostic']['refused'] else 16 if d['map']=='timeline-map' else 12) and all(all(a[k]==b[k] for k in ['text','x','y','font','align']) for a,b in zip(f['texts'],proof['texts']))
 assert identity and d['composedFile']==s['file'] and d['raw']==s['rawAfter'] and all(d['rect'][k]==rect[k] for k in ['x','y','width','height'])
 text_rows=[];text_predicates=[]
 for item in f['texts']:
  m=item['metrics'];b=[item['x']-m['left'],item['y']-m['ascent'],item['x']+m['right'],item['y']+m['descent']];sx=W/LW;sy=H/LH;px=[math.floor(b[0]*sx),math.floor(b[1]*sy),math.ceil(b[2]*sx),math.ceil(b[3]*sy)]
  ink=sum(1 for pix in native.crop(px).getdata() if sum(abs(pix[i]-bg[i]) for i in range(3))>=60)
  css=(m['ascent']+m['descent'])*d['client'][1]/LH;row={'text':item['text'],'bounds':b,'nativeCrop':px,'inkPixels':ink,'cssGlyphHeight':css,'font':item['font']};text_rows.append(row)
  text_predicates.append({'text':item['text'],'glyphAtLeast9':css>=9,'fontAtLeast14':float(item['font'].split('px',1)[0])>=14,'inkAtLeast5':ink>=5,'inside':0<=b[0]<b[2]<=LW and 0<=b[1]<b[3]<=LH})
 assert text_rows==d['textRows'],{'rederived':text_rows,'recorded':d['textRows']}
 collisions=[{'first':a['text'],'second':b['text'],'firstBounds':a['bounds'],'secondBounds':b['bounds']} for i,a in enumerate(text_rows) for b in text_rows[i+1:] if overlap(a['bounds'],b['bounds'])]
 glyph_pass=identity and all(all(v for k,v in t.items() if k!='text') for t in text_predicates) and not collisions
 return {'composed':composed,'native':{'identity':identity,'backing':[W,H],'logical':[LW,LH],'nativeSHA256':d['sha256'],'client':d['client'],'textRows':text_rows,'textPredicates':text_predicates,'collisions':collisions},'composedPass':composed_pass,'glyphPass':glyph_pass}
retain()
assert r['materialComplete'] is True and r['waitingStage']=='complete' and 'failure' not in r
native_transport=json.loads((out/'independent-native-network.json').read_bytes());assert native_transport['status']=='green' and native_transport['fullNativeRequestClosure'] is True and native_transport['secondPoisonNeverDelivered'] is True and len(native_transport['eightExactPoisonNegatives'])==8 and native_transport['namedSourceDocuments']>0 and native_transport['namedTupleCount']>0 and len(native_transport['verifiedPreActionHeldSourceReceipts'])==10 and native_transport['exactFinalDocumentBijection'] is True and native_transport['fullNativeTypedUnion'] is True and native_transport['strictNativeTimingSemanticProof'] is True and native_transport['verifiedOriginalFontServerGate']['sameNativeBodyAndSeparateRefetch'] is True and native_transport['verifiedOriginalFontServerGate']['noRouteInterception'] is True and len(native_transport['nativeTimingReceipts'])==native_transport['cdpRequests'] and native_transport['fullPWCurrentFramePhaseOwnership'] is True and len(native_transport['verifiedPWFrameOwnership'])==native_transport['pwRequests'] and native_transport['fullTypedPWCount']==native_transport['pwRequests'] and native_transport['fullTypedCDPCount']==native_transport['cdpRequests']==native_transport['pwRequests']+len(native_transport['nativeOnlyActualPinnedFavicon'])
assert len(r['screens'])==43 and len(r['displayProofs'])==10 and len(r['featureLabelPairs'])==4 and not r['captureFailures']
assert all(len(pair['checks'])==2 and all(len(q['pair'])==2 for q in pair['checks']) for pair in r['featureLabelPairs'])
for pair in r['featureLabelPairs']:
 for crops in pair['checks']:
  for q in crops['pair']:
   img=image_exact(q['file'],q['sha256']);assert list(img.size)==[q['width'],q['height']] and len(img.getcolors(img.width*img.height))==q['distinctColors'] and q['width']>5 and q['height']>5 and q['distinctColors']>8
   role='on' if '-on-native-feature.png' in q['file'] else 'off';source=one(r['screens'],'file',pair[role]);composed=image_exact(source['file'],source['sha256']);assert img.tobytes()==composed.crop(crops['box']).tobytes()
for name in chart_names:
 s=one(r['screens'],'file',name+'.png');d=one(r['displayProofs'],'name',name);assert d['map']==name.rsplit('-',1)[-1]+'-map' and d['file']==name+'-native.png' and s['selector']=='#'+d['map']
 q=rederive_chart(s,d);receipt['rows'].append({'name':name,**q});receipt['rederived'] += [{'name':'actual native composed '+name+'.png','pass':q['composedPass'],'deferredVisual':True},{'name':'actual source native chart backing and glyph ink '+name,'pass':q['glyphPass'],'deferredVisual':True}];retain()
for name in ['refusal-dark-timeline','refusal-dark-summary']:
 s=one(r['screens'],'file',name+'.png');d=one(r['displayProofs'],'name',name);assert d['diagnostic']['refused'] is True and d['sourceProof']['refused'] is True and d['sourceProof']['domain'] is None
 q=rederive_chart(s,d);receipt['rows'].append({'name':name,**q});retain();assert q['composedPass'] and q['glyphPass']
assert [x['name'] for x in receipt['rederived']]==expected
assert r['visualChecks']==receipt['rederived'] and [q for q in r['checks'] if 'deferredVisual' in q]==receipt['rederived']
assert all(q['pass'] is True for q in r['checks'] if 'deferredVisual' not in q) and all(sum(q['name']==n for q in r['checks'])==1 for n in expected)
failures=[x['name'] for x in receipt['rederived'] if not x['pass']];assert r['visualFailures']==failures and r['visualGatePassed'] is (not failures)
posts=[]
for version,file in [('v22.15.0','node22-post.json'),('v24.24.0','node24-post.json')]:
 q=json.loads((out/file).read_bytes());assert q['runtime']==version and q['materialComplete'] is True and q['visualFailures']==failures and q['visualGatePassed'] is (not failures) and q['canonicalReceipts']>=180 and q['portable']==71 and q['peers']==22 and len(q['reports'])==77;posts.append(q)
assert {k:v for k,v in posts[0].items() if k!='runtime'}=={k:v for k,v in posts[1].items() if k!='runtime'}
receipt.update(visualFailures=failures,status='red' if failures else 'green',materialPostRuntimes=[p['runtime'] for p in posts],canonicalReceipts=posts[0]['canonicalReceipts'],sourceReports=len(posts[0]['reports']));retain()
assert not failures,'Exact independent chart visual gate RED: '+', '.join(failures)
print('Full actual material and independent exact 16/16 chart visual gate passed.')
