import hashlib,json,math,os,pathlib,gzip,struct,io
from PIL import Image
from texture_proof import compare_texture
out=pathlib.Path(os.environ['BTS_OUT']);browser=out/'browser';r=json.loads((browser/'result.json').read_bytes())
chart_names=[t+'-'+m for t in ['desktop-light','desktop-dark','narrow-light','narrow-dark'] for m in ['timeline','summary']]
expected_chart_check_names=tuple(x for n in chart_names for x in ['actual native composed '+n+'.png','actual source native chart backing and glyph ink '+n])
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
 identity=d['format']=='PNG' and [W,H]==[d['width'],d['height']]==f['backing'] and f['matrix']==[1,0,0,1,0,0] and f['logical']==[proof['width'],proof['height']] and len(f['texts'])==len(proof['textRows'])==(4 if d['diagnostic']['fixtureId'] is None else 18) and all(all(a[k]==b[k] for k in ['text','x','y','font','align']) for a,b in zip(f['texts'],proof['textRows']))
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
native_transport=json.loads((out/'independent-native-network.json').read_bytes());assert native_transport['status']=='green' and native_transport['fullNativeRequestClosure'] is True and native_transport['secondPoisonNeverDelivered'] is True and len(native_transport['sevenExactPoisonNegatives'])==7 and native_transport['namedSourceDocuments']>0 and native_transport['namedTupleCount']>0 and len(native_transport['verifiedPreActionHeldSourceReceipts'])==15 and native_transport['exactFinalDocumentBijection'] is True and native_transport['fullNativeTypedUnion'] is True and native_transport['strictNativeTimingSemanticProof'] is True and native_transport['verifiedOriginalFontServerGate']['sameNativeBodyAndSeparateRefetch'] is True and native_transport['verifiedOriginalFontServerGate']['noRouteInterception'] is True and len(native_transport['nativeTimingReceipts'])==native_transport['cdpRequests'] and native_transport['fullPWCurrentFramePhaseOwnership'] is True and len(native_transport['verifiedPWFrameOwnership'])==native_transport['pwRequests'] and native_transport['fullTypedPWCount']==native_transport['pwRequests'] and native_transport['fullTypedCDPCount']==native_transport['cdpRequests']==native_transport['pwRequests']+len(native_transport['nativeOnlyActualPinnedFavicon'])
assert len(r['screens'])==61 and len(r['displayProofs'])==10 and len(r['featureLabelPairs'])==4 and not r['captureFailures']
# Independently reopen every original mandatory composed image and bind the
# actual existing native rendered scene, source, camera, DOM and lease
# before/after it. No repaired images, additional camera or new screenshots.
METRIC=['overall','front','rear','left','right'];MACROS=['stage','controls']
WORLD={**{k:.90 for k in METRIC},'stage':.32,'controls':.19}
BARS={**{k:.10 for k in METRIC},'stage':.05,'controls':.02}
KEY='bts.instrument.10-07.inert-coordinate-archive.v1'
def clock(x):return type(x) in (int,float) and math.isfinite(x) and x>=0
required=['ordinary-desktop-light.png']+['metric-'+t+'-'+k+'.png' for t in ['light','dark'] for k in METRIC+MACROS]+['historical-'+t+'-'+k+'.png' for t in ['light','dark'] for k in METRIC]+['historical-'+t+'-texture-labels-'+v+'.png' for t in ['light','dark'] for v in ['on','off']]+['narrow-'+x+'-'+t+'.png' for t in ['light','dark'] for x in ['top','ordinary']]+['narrow-focus-'+t+'-'+k+'.png' for t in ['light','dark'] for k in ['overall','stage','controls']]+['narrow-historical-'+t+'-'+k+'.png' for t in ['light','dark'] for k in ['overall','front']]+[t+'-'+m+'.png' for t in ['desktop-light','desktop-dark','narrow-light','narrow-dark','neutral-dark'] for m in ['timeline','summary']]+[t+'-control-pair-labels-'+v+'.png' for t in ['desktop-light','desktop-dark','narrow-light','narrow-dark'] for v in ['on','off']]
assert len(required)==len(set(required))==61 and {q['file'] for q in r['screens']}==set(required)
native_ledger=json.loads((browser/'native-network-ledger.json').read_bytes())
def frame_immutable(f):return {k:v for k,v in f.items()if k not in ['at','sequence']}
def verify_doc(f):
 d=f['document'];assert d['topWindow'] is True and clock(d['timeOrigin']) and d['frameName']=='' and d['documentURL']==native_ledger['origin']+'/equipment-prototypes/10-07/current/index.html?evidence=1'
 init=[q for q in r['blobDocumentReceipts'] if q['receipt']['documentId']==d['documentId'] and q['receipt']['event']=='document-init']
 assert len(init)==1 and all(init[0]['receipt'][k]==d[k]for k in ['documentURL','timeOrigin','frameName','topWindow'])
 docs=[q for q in native_ledger['documents'] if q['page']==init[0]['pageId'] and q['url']==d['documentURL'] and q['mainFrame'] is True and q['frameName']==d['frameName']]
 assert len(docs)==1 and len(docs[0]['commits'])==1
 return [docs[0][k]for k in ['page','frameId','ordinal']]
def rect_box(x):return [x[k]for k in ['left','top','right','bottom']]
def verify_labels(row,frame):
 labels=row['native'];L=row['layout'];assert labels==frame['labelRows'] and L is not None and len(labels)>0
 assert len({q['kind']for q in labels})==len(labels) and all(q['pointer']=='none' and q['font']>=10 and 'Century'in q['fontFamily'] and q['kind']in L['eligible'] and q['relative']['left']>=0 and q['relative']['top']>=0 and q['relative']['right']<=L['width']+.02 and q['relative']['bottom']<=L['height']+.02 for q in labels)
 assert all(not overlap(rect_box(a['relative']),rect_box(b['relative'])) for i,a in enumerate(labels)for b in labels[i+1:])
 assert all(not overlap(rect_box(a['relative']),rect_box(b)) for a in labels for b in L['protectedRects'])
 assert {x['kind']for x in labels}=={x['kind']for x in L['visible']} and {x['kind']for x in labels}.isdisjoint(set(L['omitted']))
 assert L['width']==frame['canvas']['width'] and L['height']==frame['canvas']['height']
all_screens=[]
for name in required:
 s=one(r['screens'],'file',name);a=s['nativeFrameBefore'];b=s['nativeFrameAfter'];L=s['layout'];c=a['camera'];sc=a['canvas']
 im=image_exact(name,s['sha256']);assert s['format']=='PNG' and list(im.size)==[s['width'],s['height']]==L['viewport']==a['viewport']
 assert frame_immutable(a)==frame_immutable(b) and clock(a['at']) and clock(b['at']) and a['at']<=b['at'] and type(a['sequence']) is int and type(b['sequence']) is int and 0<=a['sequence']<=b['sequence'] and verify_doc(a)==verify_doc(b)
 assert a['sourceVisible'] is True and sc['hidden'] is False and len(a['held'])==1 and a['held'][0]['name']==KEY and a['held'][0]['mode']=='exclusive' and type(a['held'][0]['clientId']) is str and a['held'][0]['clientId'] and a['authorityText']=='Exclusive writer · exact session'
 assert s['rawBefore']==s['rawAfter']==a['raw'] and s['writesBefore']==s['writesAfter']==a['writes'] and s['cameraBefore']==s['cameraAfter'] and c['orthographic'] and c['position']==s['cameraAfter']['position'] and c['zoom']==s['cameraAfter']['zoom'] and (c['right']-c['left'])/c['zoom']==s['cameraAfter']['horizontalWidthM']
 assert all(sc[k]==L['canvas'][k]for k in ['x','y','width','height']) and sc['backing']==a['panel']==[sc['clientWidth'],sc['clientHeight']] and a['focus']==L['focus'] and a['metricBarWidth']==L['barWidth']
 assert L['dpr']==1 and L['rootWidth']==L['rootScroll'] and L['bodyScroll']<=L['rootWidth'] and L['scrollX']==0
 assert a['theme']==('dark' if '-dark' in name else 'light') and a['historical']==('historical-' in name) and a['sourceUUID']==(a['historicalUUID']if a['historical'] else a['originalUUID']) and a['historicalUUID']!=a['originalUUID'] and a['historicalVisible']==a['historical'] and a['originalVisible']==(not a['historical'])
 if '-labels-off.png' in name:assert not a['labelsEnabled'] and a['labelsHidden'] and a['labelRows']==[]
 if '-labels-on.png' in name:assert a['labelsEnabled'] and not a['labelsHidden'] and a['labelRows']
 full=not name.startswith('narrow-top-');rect=L['rect'];box=(math.ceil(rect['x']),math.ceil(rect['y']),math.floor(rect['x']+rect['width']),math.floor(rect['y']+rect['height']))
 if full:
  crop=im.crop(box);colors=crop.getcolors(crop.width*crop.height);actual={'width':crop.width,'height':crop.height,'distinctColors':len(colors),'mostFrequent':max(n for n,_ in colors),'pixels':crop.width*crop.height}
  assert actual==s['composedCrop']
  if name.removesuffix('.png') not in chart_names:assert rect['x']>=0 and rect['y']>=0 and rect['x']+rect['width']<=L['viewport'][0] and rect['y']+rect['height']<=L['viewport'][1] and actual['distinctColors']>12 and actual['mostFrequent']<actual['pixels']*.995
 else:assert 'composedCrop' not in s
 metric=s.get('actualVertices')
 if metric:
  k=name.removesuffix('.png').rsplit('-',1)[-1];assert k==a['view'] and k in WORLD and metric['sourceUUID']==a['sourceUUID'] and metric['visible'] and not metric['otherVisible'] and metric['orthographic'] and metric['zoom']==1 and metric['width']==WORLD[k] and abs(L['barWidth']-BARS[k]/WORLD[k]*sc['width'])<=1 and max(metric['x'],metric['y'],metric['z'])<=1
  assert len(metric['owned'])==9 and all(q['owned'] for q in metric['owned']) and {(q['x'],q['y'])for q in metric['owned']}=={(x,y)for x in [sc['left']+1,sc['left']+sc['width']/2,sc['right']-1]for y in [sc['top']+1,sc['top']+sc['height']/2,sc['bottom']-1]} and all(q['typed']for q in metric['rows'])
  assert metric['n']==sum(q['vertices']for q in metric['rows'])
  label=one(r['labelChecks'],'name',name);assert label['historical']==a['historical'];verify_labels(label,a)
  palette=s['palette'];assert palette['mode']==a['theme'] and palette['model']==('302d28'if a['theme']=='dark'else'e5dcc8') and palette['css']=='#'+palette['model'] and 'Schola'in palette['bodyFont'] and 'Bodoni'in palette['titleFont'] and all(palette['fonts'])
 elif '-control-pair-labels-on.png' in name:
  label=one(r['labelChecks'],'name',name.replace('-labels-on.png','-on'));verify_labels(label,a)
 all_screens.append({'name':name,'sha256':s['sha256'],'nativeDocument':verify_doc(a),'sourceUUID':a['sourceUUID'],'sceneUUID':a['sceneUUID'],'cameraUUID':c['uuid'],'actualSameFrame':True,'fullRectRequired':full,'actualFullRect':rect['x']>=0 and rect['y']>=0 and rect['x']+rect['width']<=L['viewport'][0] and rect['y']+rect['height']<=L['viewport'][1],'labelCount':len(a['labelRows']),'metric':metric is not None})
receipt['allOriginalComposed']=all_screens;retain()
pair_names=[m+'-control-pair'for m in ['desktop-light','desktop-dark','narrow-light','narrow-dark']]
assert {q['name']for q in r['featureLabelPairs']}==set(pair_names) and all(len(pair['checks'])==2 and all(len(q['pair'])==2 for q in pair['checks']) for pair in r['featureLabelPairs'])
label_names={q['file']for q in r['screens']if 'actualVertices'in q}|{n+'-on'for n in pair_names}
assert len(r['labelChecks'])==len(label_names) and {q['name']for q in r['labelChecks']}==label_names
def frame_without_labels(f):return {k:v for k,v in frame_immutable(f).items() if k not in ['labelsEnabled','labelsHidden','labelRows']}
for pair in r['featureLabelPairs']:
 assert pair['on']==pair['name']+'-labels-on.png' and pair['off']==pair['name']+'-labels-off.png'
 a=one(r['screens'],'file',pair['on']);b=one(r['screens'],'file',pair['off']);A=a['nativeFrameBefore'];B=b['nativeFrameBefore']
 assert frame_without_labels(A)==frame_without_labels(B) and A['at']<=B['at'] and A['sequence']<=B['sequence'] and A['view']==B['view']=='controls' and not A['historical'] and not B['historical']
 assert pair['before']==pair['after'] and pair['cameraBefore']==pair['cameraAfter']==a['cameraAfter']==b['cameraAfter'] and pair['rawBefore']==pair['rawAfter']==A['raw']==B['raw'] and pair['writesBefore']==pair['writesAfter']==A['writes']==B['writes'] and pair['offLayout'] is None and pair['labelRows']==A['labelRows']
 assert pair['before']['sourceUUID']==A['sourceUUID'] and set(pair['probes'])=={'joy_xy','joy_x'}
 assert all(probe['sourceUUID']==A['sourceUUID'] and probe['sceneUUID']==A['sceneUUID'] and probe['cameraUUID']==A['camera']['uuid'] and probe['chosen']['sourceName']==k and probe['chosen']['original'] is True and probe['chosen']['owned'] is True and probe['chosen']['historical'] is False and len(probe['chosen']['neighbors'])==9 and all(q['owned'] is True and q['original'] is True and q['historical'] is False and q['uuid']==probe['chosen']['uuid']and q['groupUUID']==probe['chosen']['groupUUID'] for q in probe['chosen']['neighbors']) for k,probe in pair['probes'].items())
 for crops in pair['checks']:
  for q in crops['pair']:
   img=image_exact(q['file'],q['sha256']);assert list(img.size)==[q['width'],q['height']] and len(img.getcolors(img.width*img.height))==q['distinctColors'] and q['width']>5 and q['height']>5 and q['distinctColors']>8
   role='on' if '-on-native-feature.png' in q['file'] else 'off';source=one(r['screens'],'file',pair[role]);composed=image_exact(source['file'],source['sha256']);assert img.tobytes()==composed.crop(crops['box']).tobytes()

# Recompute exact original binary accessor receipts and native historical pixels
# from the captured actual published bytes, not a source-expected boolean.
published=out/'byte-artifacts/published'
def glb_parts(raw):
 assert raw[:4]==b'glTF' and struct.unpack_from('<I',raw,8)[0]==len(raw)
 n=struct.unpack_from('<I',raw,12)[0];return json.loads(raw[20:20+n]),raw[28+n:]
direct=glb_parts((published/'equipment/10-07/sutter-mp285.glb').read_bytes())
historical=glb_parts(gzip.decompress((published/'simulations/crystal-palace/working-models/10-07.glb.gz').read_bytes()))
direct_groups={'stage':['stage_base','slide_x','slide_xy','slide_z','sample_base','inert_cube'],'controls':['joy_xy','joy_x','joy_y','joy_z']}
expected_metric_names={n for n in required if n.startswith(('metric-','narrow-focus-')) or (n.startswith(('historical-','narrow-historical-')) and '-texture-labels-' not in n)}
assert {q['file']for q in r['screens']if 'actualVertices'in q}==expected_metric_names
for name in sorted(expected_metric_names):
 s=one(r['screens'],'file',name);a=s['nativeFrameBefore'];j=historical[0] if a['historical'] else direct[0];kind=a['view'];expected=[]
 for i,node in enumerate(j['nodes']):
  group=node.get('name','Historical original node '+str(i))
  if not a['historical'] and kind in direct_groups and group not in direct_groups[kind]:continue
  for k,p in enumerate(j['meshes'][node['mesh']]['primitives']):
   expected.append((group+(' · original'if a['historical'] else ' · '+str(k)),group,j['accessors'][p['attributes']['POSITION']]['count']))
 v=s['actualVertices'];assert [(q['name'],q['group'],q['vertices'])for q in v['rows']]==expected and v['n']==sum(q[2]for q in expected) and len({q['uuid']for q in v['rows']})==len(expected)
assert len(r['sourceBufferProofs'])==2
for row in r['sourceBufferProofs']:
 j,bin_=historical if row['historical'] else direct;expected=[]
 def accessor(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];width={5123:2,5126:4}[a['componentType']];off=v.get('byteOffset',0)+a.get('byteOffset',0);b=bin_[off:off+a['count']*n*width];return {'count':a['count'],'itemSize':n,'arrayType':'Uint16Array'if width==2 else 'Float32Array','bytes':len(b),'sha256':sha(b)}
 for i,n in enumerate(j['nodes']):
  draws=[]
  for k,p in enumerate(j['meshes'][n['mesh']]['primitives']):
   m=j['materials'][p['material']];draws.append({'primitive':k,'attributes':{a:accessor(b)for a,b in p['attributes'].items()},'index':accessor(p['indices'])if 'indices'in p else None,'mappedTexture':bool(m.get('pbrMetallicRoughness',{}).get('baseColorTexture'))})
  expected.append({'name':n.get('name','Historical original node '+str(i)),'localMatrix':n.get('matrix'),'draws':draws})
 assert expected==row['expected']==row['actual']['nodes'] and row['actual']['scale']==[1,1,1] and row['actual']['quaternion']==[0,0,0,1]
hj,hb=historical;v=hj['bufferViews'][hj['images'][0]['bufferView']];png=hb[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];assert len(png)==14216 and sha(png)=='4b931fafd2287d1990c9f98bf463470b2e349e1ad6d0ad8bceeeba68cc647995'
assert len(r['historicalTexture'])==2 and {x['name']for x in r['historicalTexture']}=={'historical-light','historical-dark'}
texture_rows=[]
for record in r['historicalTexture']:
 d=record['native'];t=d['texture'];b=d['bitmapReceipt'];assert record['sourcePNGExpectedSHA256']==sha(png) and record['decodedRGBExact'] is True and d['actualSameNativeBitmap'] is True and b['sha256']==sha(png) and b['size']==len(png) and b['type']=='image/png' and b['argumentCount']==2 and b['options']=={'imageOrientation':'none'} and b['error'] is None and b['nativePromise'] is True and b['sameBitmap'] is True and '[native code]' in b['nativeSource'] and '/equipment-prototypes/10-07/current/history.mjs' in b['stack'] and 'decodeHistorical' in b['stack']
 assert d['textureSize']==[1100,128] and t['colorSpace']=='srgb' and t['flipY'] is False and [t['mag'],t['min'],t['wrapS'],t['wrapT']]==[1006,1008,1001,1001] and t['uvItemSize']==2 and t['version']>0 and t['gpuPresent'] is True and t['genuineWebGLTexture'] is True and t['material']=='MeshBasicMaterial' and d['sourceVisible'] is True and d['originalVisible'] is False
 file=browser/record['bitmapFile'];assert sha(file.read_bytes())==record['bitmapSHA256']
 with Image.open(io.BytesIO(png))as exp,Image.open(file)as got:
  exp=exp.convert('RGBA');got=got.convert('RGBA');assert exp.size==got.size==(1100,128) and exp.tobytes()==got.tobytes()
  a=one(r['screens'],'file',record['on']);z=one(r['screens'],'file',record['off']);assert a['sha256']==record['onSHA'] and z['sha256']==record['offSHA'] and a['cameraAfter']==z['cameraAfter'] and a['rawAfter']==z['rawAfter'] and a['writesAfter']==z['writesAfter']
  on=image_exact(a['file'],a['sha256']);off=image_exact(z['file'],z['sha256']);box=d['box'];assert all(q['uuid']==d['meshUUID']and q['nodeUUID']==d['nodeUUID']for q in d['samples'])
  spatial=compare_texture(exp,on,off,d['samples'],box);assert spatial==record['spatial'] and spatial['pass']
  texture_rows.append({'name':record['name'],'nativeBitmapSHA256':record['bitmapSHA256'],'exactOriginalAndActualPixels':True,'nativeGPUProperty':True,'nativeSourceUVSpatial':spatial})
receipt['historicalTexture']=texture_rows;receipt['sourceBufferProofs']=2;retain()
for name in chart_names:
 s=one(r['screens'],'file',name+'.png');d=one(r['displayProofs'],'name',name);assert d['map']==name.rsplit('-',1)[-1]+'-map' and d['file']==name+'-native.png' and s['selector']=='#'+d['map']
 q=rederive_chart(s,d);receipt['rows'].append({'name':name,**q});receipt['rederived'] += [{'name':'actual native composed '+name+'.png','pass':q['composedPass'],'deferredVisual':True},{'name':'actual source native chart backing and glyph ink '+name,'pass':q['glyphPass'],'deferredVisual':True}];retain()
for name in ['neutral-dark-timeline','neutral-dark-summary']:
 s=one(r['screens'],'file',name+'.png');d=one(r['displayProofs'],'name',name);assert d['diagnostic']['fixtureId'] is None and d['sourceProof']['neutral'] is True and d['sourceProof']['series']==[]
 q=rederive_chart(s,d);receipt['rows'].append({'name':name,**q});retain();assert q['composedPass'] and q['glyphPass']
assert tuple(x['name'] for x in receipt['rederived'])==expected_chart_check_names
assert r['visualChecks']==receipt['rederived'] and [q for q in r['checks'] if 'deferredVisual' in q]==receipt['rederived']
assert all(q['pass'] is True for q in r['checks'] if 'deferredVisual' not in q) and all(sum(q['name']==n for q in r['checks'])==1 for n in expected_chart_check_names)
failures=[x['name'] for x in receipt['rederived'] if not x['pass']];assert r['visualFailures']==failures and r['visualGatePassed'] is (not failures)
posts=[]
for version,file in [('v22.15.0','node22-post.json'),('v24.24.0','node24-post.json')]:
 q=json.loads((out/file).read_bytes());assert q['runtime']==version and q['materialComplete'] is True and q['visualFailures']==failures and q['visualGatePassed'] is (not failures) and q['canonicalReceipts']>=68 and q['portable']==13 and q['peers']==26 and len(q['reports'])==18;posts.append(q)
assert len(posts[0]['pointerProof'])==12 and len(posts[0]['historicalGeometry'])==2
for h in posts[0]['historicalGeometry']:
 record=one(r['historicalTexture'],'name',h['name']);f=record['rayFrame']
 assert h['document']==f['document'] and h['sourceUUID']==f['sourceUUID'] and h['sceneUUID']==f['sceneUUID'] and h['cameraUUID']==f['camera']['uuid'] and h['exactFixedFrontCamera'] is True and h['exactOriginalMatrices'] is True and h['exactOriginalClosestUV'] is True and h['candidateRays']==len(record['native']['rays']) and h['textureRays']==len(record['native']['samples'])
# Independent exact original direct source and actual source gesture join;
# both official post runtimes must reproduce the same full retained proof.
feature_proofs=posts[0]['directFeatures'];source_proofs=posts[0]['directSourceRays']
assert len(feature_proofs)==8 and {(q['name'],q['kind'])for q in feature_proofs}=={(n,k)for n in pair_names for k in ['joy_xy','joy_x']}
assert [q['name']for q in source_proofs]==['inert-original-controller','source-rotated','source-positive','source-negative','source-zero-next','native-mouse-after-pointer-cases','native-touch-after-pointer-cases','native-pen-after-pointer-cases']
def direct_join(q,p):
 f=p['nativeFrameBefore'];g=p['nativeFrameAfter'];assert verify_doc(f)==verify_doc(g) and frame_immutable(f)==frame_immutable(g) and clock(f['at']) and clock(g['at']) and f['at']<=g['at'] and f['authorityText']=='Exclusive writer · exact session' and q['document']==f['document'] and q['sourceUUID']==f['sourceUUID'] and q['rootUUID']==f['directRig']['uuid'] and q['sceneUUID']==f['sceneUUID'] and q['cameraUUID']==f['camera']['uuid'] and q['raw']==f['raw'] and q['writes']==f['writes'] and q['held']==f['held'] and q['frameAt']==f['at'] and q['exactDirectOriginalGLB'] is True and q['exactSchematicOccluders'] is True
 assert q['rays']==len(p['rows'])==p['scanned'] and q['matches']==len(p['matches'])==p['matched'] and q['robust']==p['robust'] and q['chosen']==p['chosen']
for q in feature_proofs:
 pair=one(r['featureLabelPairs'],'name',q['name']);p=pair['probes'][q['kind']];direct_join(q,p);f=one(r['screens'],'file',pair['on'])['nativeFrameAfter']
 assert [q[k]for k in ['document','sourceUUID','sceneUUID','cameraUUID','raw','writes','held']]==[f['document'],f['sourceUUID'],f['sceneUUID'],f['camera']['uuid'],f['raw'],f['writes'],f['held']]
for q in source_proofs:direct_join(q,one(r['rayHits'],'name',q['name'])['probe'])
for i,q in enumerate(posts[0]['pointerProof']):
 direct_join(q['directGeometry'],r['pointerTargets'][i]['probe']);assert q['name']==r['pointerCases'][i]['name']
 if q['name']=='native-small-same-source-with-synthetic-negatives':
  w=q['directMovement'];v=r['pointerCases'][i]['actualNearestAfterMove'];assert w['sample']==v['sample'] and w['actualEvent']==[v['event'][k]for k in ['x','y','nativeTimeStamp','at']] and w['owner']==v['event']['id'] and w['exactSameSemantic'] is True and w['actualCameraChanged'] is True and w['actualMeshChanged'] is (w['sample']['uuid']!=q['directGeometry']['chosen']['uuid'])
 else:assert 'directMovement' not in q
receipt['independentDirectSourceFeatures']=feature_proofs;receipt['independentDirectSourceRays']=source_proofs;retain()
receipt['independentPointerCases']=posts[0]['pointerProof'];receipt['independentHistoricalGeometry']=posts[0]['historicalGeometry'];retain()
assert {k:v for k,v in posts[0].items() if k!='runtime'}=={k:v for k,v in posts[1].items() if k!='runtime'}
receipt.update(visualFailures=failures,status='red' if failures else 'green',materialPostRuntimes=[p['runtime'] for p in posts],canonicalReceipts=posts[0]['canonicalReceipts'],sourceReports=len(posts[0]['reports']));retain()
assert not failures,'Exact independent chart visual gate RED: '+', '.join(failures)
print('Full actual material and independent exact 16/16 chart visual gate passed.')
