#!/usr/bin/env python3
"""Independent current-run union checks; no acceptance for missing or partial cases."""
import argparse,hashlib,json,math,pathlib,statistics,sys,functools,struct,gzip,re
from PIL import Image,ImageDraw
SHA=lambda b:hashlib.sha256(b).hexdigest()
GETTERS=['writable','leaseHeld','unknownSaved','corrupt','canRepair','busy','snapshot','checkpoint','diagnostic','sourceArchiveVerified','scene','metrics','lastInput','target','targetCell','hit']
EXPECTED={
 'normal':['initial-documentary-and-chart','passive-original-inactive_panel','passive-original-casters','exclusive-documentary-comparison','stationary-source-passive-mount_A','stationary-source-passive-mount_B','stationary-source-passive-breadboard','original-select-A','original-place-A','original-select-B','original-place-B','trusted-index-form','nominal-clear','nominal-collision','nominal-edge','nominal-reset','dry-export-canonical-reload'],
 'math':[x for seed in ['initial','selectA','placeA','placeB','collision','edge','touch','diagonal','maxCell','minCell','returnClear','reset','selectionRestore','capacity'] for x in ['exact-canonical-'+seed]+(['exact-dry-report-'+seed] if seed in ['edge','touch','diagonal'] else ['canonical-capacity-refusal'] if seed=='capacity' else [])],
 'pointer':['genuine-primary-'+k for k in ['mouse','touch','pen']]+['negative-pointer-'+k for k in ['right-button','mixed-buttons','drag-out-back','covered-target','synthetic-pair','lost-capture']]+['native-context-'+k for k in ['view-ABA','same-view-reset','resize-ABA','semantic-crossing','semantic-reverse','actual-touch-cancel','tiny-same-source']],
 'shared':['published-healthy-native-shared-callback','published-stale-native-shared-callback'],
 'authority':[f'first-getter-{d}-{k}' for d in ['change','clear','denial'] for k in GETTERS]+['captured-roundtrip','captured-clear-key-null','captured-other-area']+[f'captured-accessor-denied-{k}' for k in ['roundtrip','clear','clear-then-restore']]+['denied-startup-no-default','trusted-export-denied','actual-native-growing-quota'],
 'consent':[f'valid-refused-{k}' for k in ['untrusted-buffer','noncanonical-space','duplicate-schema','utf8-bom','malformed-utf8']]+['valid-native-cancel','valid-native-accept-exact','damaged-exact-utf16-forensic']+[f'damaged-refused-{k}' for k in ['untrusted-buffer','noncanonical-space','duplicate-schema','utf8-bom','malformed-utf8']]+['damaged-native-cancel','damaged-native-accept-exact']+[f'{s}-{k}' for s in ['valid','damaged'] for k in ['peer-notification-cancels','peer-before-native-affirmative']],
 'lifecycle':['synthetic-pagehide-inert','genuine-pagehide-established-writer','actual-native-lock-offered-delayed','genuine-pagehide-delayed-native-offer'],
 'early':[f'early-{stage}-{kind}' for stage in ['source','font-load','font-ready'] for kind in ['roundtrip','clear','clear-then-restore','inert']]+['early-genuine-pagehide'],
 'startup':['startup-'+k for k in ['accessor-denied','raw-read-denied','source-silent-change','font-load-silent-change','font-ready-silent-change','source-read-denied','deferred-native-lease-drift','null-healthy-no-write']],
 'gl':['synthetic-gl-refused']+[f'native-gl-{k}' for k in ['healthy','peer-restore','read-denied-restore']],
 'broad':[f'matched-light-{v}' for v in ['whole','front','rear','side','top']]+['matched-dark-whole'],
 'macros':[g for v in ['anchors','recess','panel','casters'] for g in ['matched-light-'+v,'native-labels-'+v]],
 'lattice':['actual-source-recess-centers-and-occluders'],
 'narrow':[f'{o}-charts-{t}-{w}' for o in ['initial','collision','edge','diagonal','touch'] for t in ['light','dark'] for w in [390,430,1000,1440]],
 'integrity':[x for n in ['sciencedesk-sdpm7590.glb','solver.mjs'] for x in [f'same-length-digest-refusal-{n}',f'independent-icon-{n}']]
}
FIELDS=['zoom','left','right','top','bottom','position','target','projection','worldInverse','drawingBuffer']
CANONICAL='78a57323beca6df4f085125bab6a62fadd5eef598fc3802699ae0046a31082e3'
MODULE_SHA='578665850605e46592d0489f779c62fba500b18c7b661f98c1b70a1cf2e08b0b'
MODULE_PATH='/equipment/11-06/solver.mjs'
def demand(condition,message):
 if not condition:raise AssertionError(message)
def check_groups(case,groups):
 names=[g['group'] for g in groups];demand(names==EXPECTED[case],f'{case}: missing/duplicate/order/extra {names}');return {g['group']:g for g in groups}
def match(g):
 rows=g['rows'];v=g['group'].removeprefix('matched-').split('-',1)[1];modes=['source','refined'] if v in ['anchors','recess','panel','casters'] else ['source','prior','refined'];demand([r['mode'] for r in rows]==modes,'metric modes');demand(g['pairs']==len(rows)-1,'pair count');r=rows[-1]
 for x in rows:
  demand(all(x['scene'][k]==r['scene'][k] for k in FIELDS) and x['raw']==r['raw'],'not common camera/raw');demand(x['backing']==[1600,1200] and x['client']==[1600,1200] and x['dpr']==1 and x['image']['size']==[1600,1200] and all(x['hits']) and all(q==int(q) for q in x['docRect']),'actual metric screenshot geometry');demand('boxNdc' in x and 'wholeBoxClipped' in x,'explicit bounds/clip')
 return len(rows),g['pairs']
VIEWS={'whole':([1.65,1.55,2.15],[0,.42,0],1.95),'front':([0,.42,2.40],[0,.42,0],1.45),'rear':([0,.42,-2.40],[0,.42,0],1.45),'side':([2.40,.42,0],[0,.42,0],1.45),'top':([0,2.8,.000001],[0,.782,0],1.50),'anchors':([.48,1.38,.70],[-.0875,.803,-.0125],.44),'recess':([.79,1.40,.75],[.395,.782,.320],.23),'panel':([.58,.94,.85],[.348,.718,.472],.28),'casters':([.84,.38,.83],[.49,.060,.405],.34)}
def mul(m,v):return [sum(m[r+k*4]*v[k] for k in range(4)) for r in range(4)]
def compose(t,q,s):
 x,y,z,w=q;sx,sy,sz=s;tx,ty,tz=t;x2,y2,z2=x+x,y+y,z+z
 return [(1-y*y2-z*z2)*sx,(x*y2+w*z2)*sx,(x*z2-w*y2)*sx,0,(x*y2-w*z2)*sy,(1-x*x2-z*z2)*sy,(y*z2+w*x2)*sy,0,(x*z2+w*y2)*sz,(y*z2-w*x2)*sz,(1-x*x2-y*y2)*sz,0,tx,ty,tz,1]
def combine(a,b):return [x for k in range(4) for x in mul(a,b[k*4:k*4+4])]
def cell_center(p):return[-.4375+.025*p['col'],-.3625+.025*p['row']]
def original_geometry(path,history=False,pos=None):
 import struct,gzip
 file='metric/actual-'+('historical.glb.gz' if history else 'original.glb');want=ROUTE_PINS['/simulations/crystal-palace/working-models/11-06.glb.gz' if history else '/equipment/11-06/sciencedesk-sdpm7590.glb'];raw=(path/file).read_bytes();data=gzip.decompress(raw) if history else raw
 demand((len(raw),SHA(raw))==tuple(want) and SHA(data)==(SOURCE['installedDecoded'] if history else SOURCE['model']),'exact retained original body and decompression')
 magic,ver,total,n,t=struct.unpack_from('<5I',data);demand((magic,ver,total,t)==(0x46546c67,2,len(data),0x4e4f534a),'exact GLB header');j=json.loads(data[20:20+n]);bl,typ=struct.unpack_from('<2I',data,20+n);start=28+n;demand(typ==0x004e4942 and start+bl==len(data),'exact GLB binary')
 def access(i):
  ac=j['accessors'][i];bv=j['bufferViews'][ac['bufferView']];fmt,size={5126:('f',4),5122:('h',2),5123:('H',2),5125:('I',4),5121:('B',1)}[ac['componentType']];c={'SCALAR':1,'VEC3':3,'VEC4':4}[ac['type']];demand(bv['buffer']==0 and not ac.get('sparse'),'exact original accessor');offset=start+bv.get('byteOffset',0)+ac.get('byteOffset',0);stride=bv.get('byteStride',c*size);out=[]
  for k in range(ac['count']):
   v=list(struct.unpack_from('<'+fmt*c,data,offset+k*stride));out.append([max(-1,x/32767) for x in v] if fmt=='h' and ac.get('normalized') else v)
  return out
 entries=[];rawMatrices=[]
 def walk(i,parent):
  node=j['nodes'][i];name=node.get('name','historical.node.'+str(i));translation=node.get('translation',[0,0,0]);matrix=node.get('matrix');rawMatrices.append([i,matrix]);demand(not node.get('extensions'),'no actual instanced/other geometry extension')
  if not history and pos is not None and name in ['mount_A','mount_B']:x,z=cell_center(pos[name[-1]]);translation=[x,.782,z]
  m=combine(parent,matrix or compose(translation,node.get('rotation',[0,0,0,1]),node.get('scale',[1,1,1])))
  for pi,p in enumerate(j['meshes'][node['mesh']]['primitives'] if 'mesh' in node else []):
   demand('NORMAL' in p['attributes'] and p.get('mode',4)==4,'original source supplied normals/triangle primitive')
   vertices=[mul(m,v+[1])[:3] for v in access(p['attributes']['POSITION'])];idx=[v[0] for v in access(p['indices'])] if 'indices' in p else list(range(len(vertices)));mat=j['materials'][p['material']]
   entries.append({'node':name,'nodeIndex':i,'primitive':pi,'vertices':vertices,'indices':idx,'doubleSided':mat.get('doubleSided',False),'unlit':'KHR_materials_unlit' in mat.get('extensions',{}),'matrix':m})
  for c in node.get('children',[]):walk(c,m)
 root=compose([0,0,1.22] if history else [0,0,0],[0,0,0,1],[1,1,1])
 for i in j['scenes'][j.get('scene',0)]['nodes']:walk(i,root)
 demand((len(j['nodes']),len(entries),sum(len(e['vertices']) for e in entries),sum(len(e['indices'])//3 for e in entries))==((29,29,133431,72880) if history else (8,25,19807,22280)),'exact original source topology')
 return entries,{'file':file,'bytes':len(raw),'sha256':SHA(raw),'decodedSHA':SHA(data),'rawMatrixSHA':SHA(json.dumps(rawMatrices,separators=(',',':')).encode()),'nodeCount':len(j['nodes'])}
def close_vector(a,b,eps=2e-10):
 return type(a) is list and type(b) is list and len(a)==len(b) and all(type(x) in (int,float) and math.isfinite(x) and abs(x-y)<=eps for x,y in zip(a,b))
def native_unit(v):
 z=math.sqrt(sum(x*x for x in v));demand(z>0 and math.isfinite(z),'finite native direction');return [x/z for x in v]
def native_owner_identity(f):
 # The original Three scene, camera and common rig Group are distinct
 # actual native objects; no numeric/Boolean truthiness or null alias is
 # admitted. Renderer UUID is genuinely optional (WebGLRenderer has no
 # required UUID), never manufacture one.
 roots=f['roots'];demand(type(roots) is list and len(roots)==2 and [x['name'] for x in roots]==['Exact original documentary desk','Separate exact historical documentary desk'],'exact current native original two source roots')
 parent=roots[0]['parent'];ids=[f['sceneUUID'],f['cameraUUID'],parent,roots[0]['uuid'],roots[1]['uuid']]
 demand(all(type(x) is str and bool(x) for x in ids) and len(set(ids))==len(ids) and type(roots[1]['parent']) is str and roots[1]['parent']==parent,'exact raw nonempty distinct native scene/camera/common original Group/source child UUID strings')
 renderer=f.get('rendererUUID');demand(renderer is None or (type(renderer) is str and bool(renderer)),'actual renderer UUID optional null or genuine string, no invented native identity')
 return ids
def native_camera(admitted,declared,rect,fixed=True):
 f=admitted['frame'];o=admitted['observation'];c=f['camera'];native_owner_identity(f);demand(not admitted['failures'] and f['documentId']==o['documentId'] and f['url']==o['url'] and f['top'] is f['canvasOwner'] is f['connected'] is o['connected'] is o['owner'] is True and f['nativeLost'] is o['nativeLost'] is False and f['rendererCanvas']=='instrument' and type(f['id']) is int and f['id']>0 and type(f['drawBefore']) is type(f['drawAfter']) is type(o['draws']) is int and type(o['admittedID']) is int and o['admittedID']==f['id'] and f['drawBefore']<f['drawAfter']==o['draws'] and absolute_clock(f['started']) and absolute_clock(f['returned']) and absolute_clock(o['at']) and f['started']<=f['returned']<=o['at'],'actual admitted native inner render completed against same current document/canvas')
 demand(f['mode']==declared['mode'] and f['view']==declared['view'] and f['sceneUUID'] and f['cameraUUID'] and f['backing']==o['backing']==declared['drawingBuffer'] and f['client']==o['client'] and o['rect']==rect and c['orthographic'] is True and c['near']==.00004 and c['far']==25 and all(c[k]==declared[k] for k in ['position','zoom','left','right','top','bottom','worldInverse','projection']),'actual native admitted orthographic camera, backing, source view and current rect, not declared-only')
 l,t,r,b=rect;demand(r>l and b>t and f['client'][0]>0 and f['client'][1]>0 and close_vector([r-l,b-t],f['client'],1.),'current actual effective viewport')
 eye=c['position'];target=declared['target'];mode=declared['mode'];view=declared['view'];z=native_unit(sub(eye,target));x=native_unit(cross([0,1,0],z));y=cross(z,x)
 demand(c['up']==[0,1,0],'original native upright camera')
 world=x+[0]+y+[0]+z+[0]+eye+[1];inverse=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]
 # OrbitControls can rotate modestly during legitimate native drag. The
 # actual world camera still derives from eye, current target and original up.
 demand(close_vector(c['world'],world) and close_vector(c['worldInverse'],inverse),'independently reconstructed actual native world/inverse camera basis, no translated proxy')
 width=c['width'];aspect=f['client'][0]/f['client'][1];demand(type(width) in (int,float) and math.isfinite(width) and width>0 and close_vector([c['left'],c['right'],c['bottom'],c['top']],[-width/2,width/2,-width/(2*aspect),width/(2*aspect)],1e-12),'exact source viewport-derived orthographic frustum')
 if fixed:
  pos,tar,span=VIEWS[view];demand(width==span and c['zoom']==1 and close_vector(target,tar,1e-12),'exact fixed original nominal common camera, no per-model fit')
  if view=='top':
   radius=math.hypot(pos[1]-tar[1],pos[2]);phi=max(1e-6,math.acos((pos[1]-tar[1])/radius));pos=[0,tar[1]+radius*math.cos(phi),radius*math.sin(phi)]
  demand(close_vector(eye,pos,1e-12),'exact original fixed native eye including pinned Orbit pole normalization')
 L,R,B,T=[c[k]/c['zoom'] for k in ['left','right','bottom','top']];n,fv=c['near'],c['far'];P=[2/(R-L),0,0,0,0,2/(T-B),0,0,0,0,-2/(fv-n),0,-(R+L)/(R-L),-(T+B)/(T-B),-(fv+n)/(fv-n),1]
 demand(close_vector(c['projection'],P,1e-12) and close_vector(combine(c['projection'],c['projectionInverse']),compose([0,0,0],[0,0,0,1],[1,1,1]),1e-10),'independently reconstructed actual native orthographic projection and inverse')
 return c
@functools.lru_cache(maxsize=24)
def glb_native_expected(path,history,posA,posB):
 data=pathlib.Path(path).read_bytes();start_data=gzip.decompress(data) if history else data;want=SOURCE['installedDecoded'] if history else SOURCE['model'];demand(SHA(start_data)==want,'pinned exact original decoded geometry')
 _,_,_,n,_=struct.unpack_from('<5I',start_data);j=json.loads(start_data[20:20+n],parse_int=lambda x:-0.0 if x=='-0' else int(x));offset=28+n
 demand(not j.get('images') and not j.get('textures'),'exact both original GLBs have no texture/image, no invented bitmap')
 types={5120:('Int8Array',1),5121:('Uint8Array',1),5122:('Int16Array',2),5123:('Uint16Array',2),5125:('Uint32Array',4),5126:('Float32Array',4)};shapes={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
 def attr(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t,b=types[a['componentType']];c=shapes[a['type']];stride=v.get('byteStride',c*b);start=offset+v.get('byteOffset',0)+a.get('byteOffset',0);raw=b''.join(start_data[start+q*stride:start+q*stride+c*b] for q in range(a['count']))
  return {'type':t,'itemSize':c,'count':a['count'],'normalized':a.get('normalized',False),'bytes':len(raw),'sha256':SHA(raw)}
 root=compose([0,0,1.22] if history else [0,0,0],[0,0,0,1],[1,1,1]);nodes={};meshes={}
 def walk(i,parent,parentindex):
  v=j['nodes'][i];name=v.get('name','historical.node.'+str(i));t=v.get('translation',[0,0,0]);m=v.get('matrix')
  if not history and name in ['mount_A','mount_B'] and posA is not None:
   x,z=cell_center(dict(zip(['col','row'],posA if name=='mount_A' else posB)));t=[x,.782,z]
  local=m if m is not None else compose(t,v.get('rotation',[0,0,0,1]),v.get('scale',[1,1,1]));world=combine(parent,local);nodes[i]={'name':name,'parent':parentindex,'auto':m is None,'matrix':local,'world':world,'rawSignedZero':[float(x)==0 and math.copysign(1.,x)<0 for x in local]}
  for pi,p in enumerate(j['meshes'][v['mesh']]['primitives'] if 'mesh' in v else []):
   k=p['material'];mat=j['materials'][k];q=mat.get('pbrMetallicRoughness',{});rgba=q.get('baseColorFactor',[1,1,1,1]);unlit='KHR_materials_unlit' in mat.get('extensions',{});mt={'type':'MeshBasicMaterial' if unlit else 'MeshStandardMaterial','name':mat.get('name','documentary material '+str(k)),'color':rgba[:3],'opacity':rgba[3],'transparent':mat.get('alphaMode')=='BLEND','depthWrite':mat.get('alphaMode')!='BLEND','side':2 if mat.get('doubleSided') else 0,'metalness':None if unlit else q.get('metallicFactor',1),'roughness':None if unlit else q.get('roughnessFactor',1),'emissive':None if unlit else mat.get('emissiveFactor',[0,0,0]),'flatShading':None if unlit else False,'map':None}
   attrs={dict(POSITION='position',NORMAL='normal',TEXCOORD_0='uv')[k]:attr(n) for k,n in p['attributes'].items()}
   meshes[(i,pi)]={'name':name+'/primitive-'+str(pi),'node':name,'attrs':attrs,'index':attr(p['indices']) if 'indices' in p else None,'material':mt,'world':world}
  for k in v.get('children',[]):walk(k,world,i)
 for i in j['scenes'][j.get('scene',0)]['nodes']:walk(i,root,None)
 return root,nodes,meshes
def native_roots(d,admitted,declared,rawText,metrics=None):
 f=admitted['frame'];native_owner_identity(f);mode=declared['mode'];st=raw(rawText)['state'];roots=f['roots'];names=['Exact original documentary desk','Separate exact historical documentary desk'];demand([x['name'] for x in roots]==names and len({x['uuid'] for x in roots})==2 and roots[0]['parent']==roots[1]['parent'] and roots[0]['parentVisible'] is roots[1]['parentVisible'] is True,'two distinct original actual native roots in one admitted scene')
 seen=set();meshUUID={};identity=lambda a:isinstance(a,str) and bool(a) and a not in seen and not seen.add(a)
 for root,history in zip(roots,[False,True]):
  origin='historical-documentary-source' if history else 'original-documentary-source';path=d/'metric'/('actual-historical.glb.gz' if history else 'actual-original.glb');active=(mode=='prior')==history;A,B=(tuple(st['pos'][id][k] for k in ['col','row']) for id in ['A','B']) if mode=='refined' and not history else (None,None)
  rm,ns,ms=glb_native_expected(str(path.resolve()),history,A,B);demand(identity(root['uuid']) and root['visible'] is active and close_vector(root['matrix'],rm) and close_vector(root['world'],rm),'exact native original root visibility and prescribed rigid matrix')
  groups={v['nodeIndex']:v for v in root['groups']};meshes={(v['nodeIndex'],v['primitive']):v for v in root['meshes']};demand(len(groups)==len(root['groups'])==len(ns) and set(groups)==set(ns) and len(meshes)==len(root['meshes'])==len(ms) and set(meshes)==set(ms),'exact actual original full native nodes/primitives, no duplicates/omissions')
  for i,n in ns.items():
   a=groups[i];demand(type(a['nodeIndex']) is int and a['name']==n['name'] and a['origin']==origin and a['auto'] is n['auto'] and a['visible'] is True and identity(a['uuid']) and a['parent']==(root['uuid'] if n['parent'] is None else groups[n['parent']]['uuid']) and close_vector(a['matrix'],n['matrix']) and close_vector(a['world'],n['world']),'exact original native hierarchy/local/world matrix')
   if not n['auto']:demand(a['rawSignedZero']==n['rawSignedZero'] and all(type(x) is bool for x in a['rawSignedZero']),'exact original historical signed zero raw matrix')
  for k,m in ms.items():
   a=meshes[k];g=a['geometry'];mat=a['material'];demand(type(a['nodeIndex']) is type(a['primitive']) is int and a['origin']==origin and a['name']==m['name'] and a['node']==m['node'] and a['parent']==groups[k[0]]['uuid'] and identity(a['uuid']) and a['visible'] is True and a['instanced'] is False and a['castShadow'] is False and a['materialScalar'] is True and mat['transparent'] is False and close_vector(a['matrix'],compose([0,0,0],[0,0,0,1],[1,1,1])) and close_vector(a['world'],m['world']),'actual original unique mesh/native world transform')
   demand(isinstance(g['uuid'],str) and g['uuid'] and set(g['attributes'])==set(m['attrs']),'exact native original attribute roster')
   for z,w in [(g['attributes'][key],v) for key,v in m['attrs'].items()]+[(g['index'],m['index'])]:
    demand((z is None and w is None) or (type(z) is dict and type(z['serial']) is int and z['serial']>0 and exact_typed_witness({key:z[key] for key in w},w)),'exact original native typed raw attribute/index bytes/hash/count/normalization')
   demand(isinstance(mat['uuid'],str) and mat['uuid'] and all((close_vector(mat[key],val,1e-12) if type(val) is list else (type(mat[key]) in (int,float) and abs(mat[key]-val)<=1e-12 if type(val) in (int,float) else exact_typed_witness(mat[key],val))) for key,val in m['material'].items()),'exact native original material factors/normal policy/texture absence')
   meshUUID[(origin,*k)]=a['uuid']
  if metrics is not None:
   demand(metrics['historyBodyUUID' if history else 'sourceBodyUUID']==root['uuid'],'actual admitted original source root UUID matches existing product metrics')
   if not history:demand(metrics['sourceNodes']=={v['name']:v['uuid'] for v in groups.values()},'actual original same source group UUID roster')
 # Require native actual submitted original meshes, not merely a visible
 # scene graph. Every receipt from exact underlying renderBufferDirect carries
 # real native GL draw counter increment and original geometry/material UUID.
 submitted=f['submissions'];by={m['uuid']:(r,m) for r in roots for m in r['meshes']};other=f['other'];demand(len(other)==2 and len({x['uuid'] for x in other})==2 and {x['type'] for x in other}=={'Mesh','GridHelper'} and f['shadows'] is False and all(x['visible'] is True and x['name']=='' and x['transparent'] is False and x['castShadow'] is False and x['materialScalar'] is True and type(x['uuid']) is type(x['geometryUUID']) is type(x['materialUUID']) is str and bool(x['uuid']) and bool(x['geometryUUID']) and bool(x['materialUUID']) for x in other),'only original fixed authored ground/grid noninstrument meshes, no substitute body')
 ground=next(x for x in other if x['type']=='Mesh');grid=next(x for x in other if x['type']=='GridHelper');demand(ground['geometry']=='PlaneGeometry' and close_vector(ground['position'],[0,-.0042,0],1e-12) and grid['geometry']=='BufferGeometry' and close_vector(grid['position'],[0,-.00415,0],1e-12),'exact existing original background ground/grid identities and authored locations')
 extra={x['uuid']:x for x in other};bgGeometry={x['geometryUUID'] for x in other};bgMaterial={x['materialUUID'] for x in other};demand(not set(extra)&set(by) and not set(extra)&seen and len(bgGeometry)==len(bgMaterial)==len(other) and not bgGeometry&{m['geometry']['uuid'] for _,m in by.values()} and not bgMaterial&{m['material']['uuid'] for _,m in by.values()},'actual original source and separately authored backdrop object/geometry/material UUIDs never alias');# All pinned instrument materials are opaque, no original alpha BLEND or
 # shadow pass, with one primitive/material per source mesh and original
 # opaque plane/grid. Pinned Three renderObject uses double-side two calls
 # only for transparent material. Therefore each completed admitted direct
 # submission accounts for one actual underlying native GL draw. Culling
 # legitimately changes the number of submitted primitives: never hardcode it.
 demand(submitted and type(f['drawBefore']) is type(f['drawAfter']) is int and f['drawBefore']<f['drawAfter'] and len(submitted)==f['drawAfter']-f['drawBefore'] and all(type(x['ordinal']) is type(x['drawBefore']) is type(x['drawAfter']) is int and x['ordinal']==i+1 and x['drawBefore']==f['drawBefore']+i and x['drawAfter']==x['drawBefore']+1 for i,x in enumerate(submitted)) and submitted[0]['drawBefore']==f['drawBefore'] and submitted[-1]['drawAfter']==f['drawAfter'],'complete actual original renderBufferDirect roster in exact contiguous one-native-GL-draw intervals; no counter gaps, hidden submission or many-draw attribution')
 # Exact pinned scalar opaque materials and one mesh per primitive in
 # original Three render list issue group=null and no second source pass.
 # Actual culling may omit any source mesh; do not assert a fixed count.
 demand(all(type(x['uuid']) is str and bool(x['uuid']) and x['group'] is None for x in submitted) and len({x['uuid'] for x in submitted})==len(submitted),'each actual native original or backdrop object submitted once in its scalar-material null group; no repeated object alias')
 source=[]
 for x in submitted:
  if x['uuid'] in by:
   rr,m=by[x['uuid']];demand(rr['visible'] is True and m['visible'] is True and x['origin']==m['origin'] and type(x['nodeIndex']) is type(x['primitive']) is int and x['nodeIndex']>=0 and x['primitive']>=0 and exact_typed_witness(x['nodeIndex'],m['nodeIndex']) and exact_typed_witness(x['primitive'],m['primitive']) and x['geometry']==m['geometry']['uuid'] and x['material']==m['material']['uuid'],'actual native draw submission same exact visible original source mesh/geometry/material');source.append(x['uuid'])
  else:demand(x['uuid'] in extra and x['origin'] is x['nodeIndex'] is x['primitive'] is None and x['geometry']==extra[x['uuid']]['geometryUUID'] and x['material']==extra[x['uuid']]['materialUUID'],'actual original separately named current admitted ground/grid support draw exact geometry and material UUID')
 demand(source,'actual native original instrument renderBufferDirect draw receipts required')
 return meshUUID
def native_admitted(d,admitted,declared,rawText,rect,metrics=None,fixed=True):
 native_camera(admitted,declared,rect,fixed);return native_roots(d,admitted,declared,rawText,metrics)
def immutable_admitted_frames(obj):
 frames={};observations={}
 def retain(f,o=None):
  demand(type(f) is dict,'actual native admitted frame object');native_owner_identity(f);demand(type(f['documentId']) is str and bool(f['documentId']) and type(f['id']) is int and f['id']>0 and type(f['drawBefore']) is type(f['drawAfter']) is int and 0<=f['drawBefore']<f['drawAfter'] and absolute_clock(f['started']) and absolute_clock(f['returned']) and f['started']<=f['returned'],'exact positive typed actual admitted frame identity and completed native draw interval')
  key=(f['documentId'],f['id']);old=frames.get(key)
  if old is not None:demand(exact_typed_witness(old,f),'same actual current document/frame ID MUST retain the complete immutable native scene/camera/geometry/owner/time/counters snapshot, no altered fields')
  else:frames[key]=f
  if o is not None:
   demand(type(o) is dict and o['documentId']==f['documentId'] and o['url']==f['url'] and type(o['admittedID']) is int and o['admittedID']==f['id'] and type(o['draws']) is int and o['draws']==f['drawAfter'] and absolute_clock(o['at']) and f['returned']<=o['at'],'actual passive current latest completed native frame and same observed counter at the actual observation')
   observations.setdefault(f['documentId'],[]).append((o['at'],f['id'],o['draws']))
 def walk(x):
  if isinstance(x,dict):
   if {'frame','observation','failures'}<=x.keys() and isinstance(x['frame'],dict):
    demand(not x['failures'],'actual admitted snapshot has no recorder failure');retain(x['frame'],x['observation']);return
   for k,v in x.items():
    if k=='eventFrames':demand(type(v) is list,'retained native event frame roster');[retain(y) for y in v]
    else:walk(v)
  elif isinstance(x,list):
   for y in x:walk(y)
 walk(obj)
 bydoc={}
 for (doc,i),f in frames.items():bydoc.setdefault(doc,[]).append(f)
 for doc,rows in bydoc.items():
  rows.sort(key=lambda f:f['id'])
  demand(all(x['id']<y['id'] and x['returned']<=y['started'] and x['drawAfter']<=y['drawBefore'] and (y['id']-x['id']-1)<=y['drawBefore']-x['drawAfter'] for x,y in zip(rows,rows[1:])),'genuine separately observed distinct native admissions monotone in actual completed draw intervals and timestamps; skipped admissions permitted only with genuine counter room')
  # Native clock resolution can be equal. Sort equal-clock observations by
  # genuine observed frame ID, never impose an invented ordering on equality.
  obs=sorted(observations.get(doc,[]))
  demand(all(x[1]<=y[1] and x[2]<=y[2] for x,y in zip(obs,obs[1:])),'actual native observations cannot move backwards in admitted frame ID or original GL counter, equal clock resolution valid')
 return frames
def admitted_identity(a):
 f=a['frame'];return (f['documentId'],f['sceneUUID'],f['cameraUUID'],[(r['uuid'],[(g['nodeIndex'],g['uuid']) for g in r['groups']],[(m['nodeIndex'],m['primitive'],m['uuid'],m['geometry']['uuid'],m['material']['uuid']) for m in r['meshes']]) for r in f['roots']])
def project_source(row,path):
 immutable_admitted_frames(row)
 a=row['scene'];mode=row['mode'];view=row['view'];history=mode=='prior';pos,target,w=VIEWS[view];demand(a['mode']==mode and a['view']==view and a['zoom']==1 and all(abs(x-y)<1e-12 for x,y in zip([a['left'],a['right'],a['bottom'],a['top']],[-w/2,w/2,-w*3/8,w*3/8])),'exact fixed common camera, no fit')
 if view=='top':
  radius=math.hypot(pos[1]-target[1],pos[2]);phi=max(1e-6,math.acos((pos[1]-target[1])/radius));derived=[0,target[1]+radius*math.cos(phi),radius*math.sin(phi)];demand(a['position'][0]==0 and abs(a['position'][1]-derived[1])<1e-12 and abs(a['position'][2]-derived[2])<1e-12 and all(abs(x-y)<1e-12 for x,y in zip(a['target'],target)),'specific pinned Orbit normalized top pose')
 else:demand(all(abs(x-y)<1e-12 for x,y in zip(a['position']+a['target'],pos+target)),'exact fixed native camera pose')
 m1=native_admitted(path,row['admittedBefore'],a,row['raw'],row['rect'],row['metrics']);m2=native_admitted(path,row['admittedAfter'],a,row['raw'],row['rect'],row['metrics']);demand(m1==m2 and admitted_identity(row['admittedBefore'])==admitted_identity(row['admittedAfter']),'same actual admitted original source identities through native metric capture')
 entries,source=original_geometry(path,history,raw(row['raw'])['state']['pos'] if mode=='refined' else None)
 totals=0;count=0;clip=0;mins=[math.inf]*3;maxs=[-math.inf]*3;counts={}
 def roi(n,v):
  if view=='anchors':return n in ['mount_A','mount_B']
  if view=='panel':return n=='inactive_panel'
  if view=='recess':return n=='breadboard' and abs(v[0]-(.3875))<=.028 and abs(v[2]-.3125)<=.028 and v[1]>=.778
  if view=='casters':return n=='casters' and v[0]>.35 and v[2]>.30
  return True
 for e in entries:
  n=e['node'];totals+=len(e['vertices'])
  for v in e['vertices']:
   if not roi(n,v):continue
   p=mul(a['projection'],mul(a['worldInverse'],v+[1]));p=[x/p[3] for x in p[:3]];demand(all(math.isfinite(x) for x in p),'finite source projection')
   for i,x in enumerate(p):mins[i]=min(mins[i],x);maxs[i]=max(maxs[i],x)
   clip+=int(any(abs(x)>1 for x in p[:2]));count+=1;counts[n]=counts.get(n,0)+1
 demand(count>0 and (not history or view in ['whole','front','rear','side','top']) and clip==0,'exact original common full body or explicit named local macro ROI contained')
 return {'source':source,'view':view,'mode':mode,'totalVertices':totals,'count':count,'counts':counts,'bounds':{'min':mins,'max':maxs},'clippedVertices':clip,'scope':'exact original vertices through actual fixed native camera; named local recess/caster ROI only, no physical fit'}
def metric_pixels(row,path):
 im=Image.open(path/row['image']['file']).convert('RGB');demand(im.size==(1600,1200),'actual common native metric screenshot')
 f=row['admittedBefore']['frame'];after=row['admittedAfter']['frame'];demand(f['clearColor']==after['clearColor'] and f['background']==after['background'],'same native background through existing metric screenshot')
 clear=f['clearColor'];demand(type(clear) is list and len(clear)==4 and all(type(x) in (int,float) and math.isfinite(x) and 0<=x<=1 for x in clear),'observed actual native GL clearColor original argument')
 bg=tuple(round(255*x) for x in clear[:3]);corners=[tuple(v[:3]) for v in row['cornersRGBA']];known={bg};scene=row['scene'];state=raw(row['raw'])['state'];rect=row['rect'];l,t,r,b=rect
 # Real corner consensus is another existing native image reference, not a
 # fabricated color when the source fills the macro.
 for (x,y),rgb in zip([(2,2),(1597,2),(2,1197),(1597,1197)],corners):
  if actual_ray(path,scene,state,rect,l+(x+.5)*(r-l)/1600,t+(y+.5)*(b-t)/1200) is None:known.add(rgb)
 scene=row['scene'];state=raw(row['raw'])['state'];mode=row['mode'];view=row['view'];roi=row['sourceExactProjection']['bounds'];rect=row['rect'];l,t,r,b=rect;W,H=im.size;left=max(3,math.floor((roi['min'][0]+1)*W/2));right=min(W-3,math.ceil((roi['max'][0]+1)*W/2));top=max(3,math.floor((1-roi['max'][1])*H/2));bottom=min(H-3,math.ceil((1-roi['min'][1])*H/2))
 demand(right-left>5 and bottom-top>5,'original current projected source ROI in native screenshot')
 samples=[];seen=set();nativeMeshes={(m['nodeIndex'],m['primitive']):m['uuid'] for root in f['roots'] if root['visible'] for m in root['meshes']};submitted={z['uuid'] for z in f['submissions']};submittedAfter={z['uuid'] for z in after['submissions']}
 for i in range(1,10):
  for j in range(1,10):
   x=round(left+(right-left)*i/10);y=round(top+(bottom-top)*j/10)
   if (x,y) in seen:continue
   X,Y=l+(x+.5)*(r-l)/W,t+(y+.5)*(b-t)/H
   if any(v['cssRect'][0]-2<=X<=v['cssRect'][0]+v['cssRect'][2]+2 and v['cssRect'][1]-2<=Y<=v['cssRect'][1]+v['cssRect'][3]+2 for v in scene.get('annotationLabels',[])):continue
   seen.add((x,y));hit=actual_ray(path,scene,state,rect,l+(x+.5)*(r-l)/W,t+(y+.5)*(b-t)/H)
   if hit is None:continue
   n=hit['sourceNode'];v=hit['point'];qual=(view=='anchors' and n in ['mount_A','mount_B']) or (view=='panel' and n=='inactive_panel') or (view=='recess' and n=='breadboard' and abs(v[0]-.3875)<=.028 and abs(v[2]-.3125)<=.028 and v[1]>=.778) or (view=='casters' and n=='casters' and v[0]>.35 and v[2]>.30) or view in ['whole','front','rear','side','top']
   if not qual:continue
   u=nativeMeshes[(hit['nodeIndex'],hit['primitive'])];demand(u in submitted and u in submittedAfter,'actual visible nearest original source primitive genuinely submitted a draw on both same current metric captures')
   block=[im.getpixel((x+dx,y+dy)) for dx in [-1,0,1] for dy in [-1,0,1]];nonbg=sum(p not in known for p in block);samples.append({'pixel':[x,y],'node':n,'primitive':hit['primitive'],'nonBackground':nonbg})
 # Genuine distinct spatial first-hit ROI and native nonblank blocks. No
 # expected shaded color, OCR, physical appearance criterion or extra shot.
 positives=[v for v in samples if v['nonBackground']==9]
 demand(len(positives)>=3 and any(math.dist(a['pixel'],b['pixel'])>4 for a in positives for b in positives),'actual spatial native original source ROI pixel support, not isolated speck')
 return {'scope':'actual original ray-owned ROI native screenshot pixel blocks; no exact shaded color or OCR','samples':samples,'positive':len(positives),'backgroundRGB':[list(x) for x in sorted(known)]}
def check_source_projection(row,path):
 proof=project_source(row,path);demand(row['sourceExactProjection']==proof and read(path/'metric'/f"{row['theme']}-{row['view']}-{row['mode']}-exact-source-projection.json")==proof,'independent original placed source projection');demand(row['spatialPixels']==metric_pixels(row,path),'independent actual same metric screenshot original source ROI spatial pixels')
def sub(a,b):return [a[i]-b[i] for i in range(3)]
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def dot(a,b):return sum(a[i]*b[i] for i in range(3))
def exact_cpu_ray(entries,origin,direction,mode):
 closest=None;best=math.inf
 for e in entries:
  vs=e['vertices'];lo=[min(v[i] for v in vs) for i in range(3)];hi=[max(v[i] for v in vs) for i in range(3)];near=-math.inf;far=math.inf
  for i in range(3):
   if abs(direction[i])<1e-15:
    if origin[i]<lo[i]-1e-12 or origin[i]>hi[i]+1e-12:near=math.inf;break
   else:
    x=(lo[i]-origin[i])/direction[i];y=(hi[i]-origin[i])/direction[i];near=max(near,min(x,y));far=min(far,max(x,y))
  if far<max(near,0) or near>best:continue
  idx=e['indices']
  for i in range(0,len(idx),3):
   a,b,c=[vs[k] for k in idx[i:i+3]];ab=sub(b,a);ac=sub(c,a);p=cross(direction,ac);det=dot(ab,p)
   if (abs(det)<=1e-14 if e['doubleSided'] else det<=1e-14):continue
   t=sub(origin,a);u=dot(t,p)/det
   if u<0 or u>1:continue
   q=cross(t,ab);v=dot(direction,q)/det
   if v<0 or u+v>1:continue
   distance=dot(ac,q)/det
   if distance<0 or distance>=best:continue
   best=distance;point=[origin[i]+direction[i]*distance for i in range(3)];n=cross(ab,ac);length=math.sqrt(dot(n,n));normal=[x/length for x in n] if length else [0,0,0];action=value=None
   if mode=='refined':
    if e['node'] in ['mount_A','mount_B']:action='select';value=e['node'][-1]
    elif e['node']=='breadboard' and normal[1]>.99 and point[1]>=.778 and abs(point[0])<=.45 and abs(point[2])<=.375:
     col=min(35,math.floor((point[0]*1000+437.5)/25+.5));row=min(29,math.floor((point[2]*1000+362.5)/25+.5));action='place';value=f'{col},{row}'
   closest={'sourceNode':e['node'],'nodeIndex':e['nodeIndex'],'primitive':e['primitive'],'action':action,'value':value,'point':point,'distance':distance}
 return closest
@functools.lru_cache(maxsize=20)
def cached_original(path,history,A,B):
 positions=None if A is None else {'A':dict(zip(['col','row'],A)),'B':dict(zip(['col','row'],B))}
 return original_geometry(pathlib.Path(path),history,positions)[0]
# Exact original triangle broad-phase. Build independent deterministic bounding
# volumes only; every candidate still uses original vertices, winding and
# real native ray. Earliest original primitive/triangle wins exact ties.
@functools.lru_cache(maxsize=20)
def original_bvh(path,history,A,B):
 entries=cached_original(path,history,A,B);tri=[]
 for ei,e in enumerate(entries):
  vs=e['vertices'];idx=e['indices']
  for i in range(0,len(idx),3):
   v=[vs[k] for k in idx[i:i+3]];lo=[min(w[k] for w in v) for k in range(3)];hi=[max(w[k] for w in v) for k in range(3)];tri.append((ei,i,v,lo,hi))
 def node(rows):
  lo=[min(t[3][i] for t in rows) for i in range(3)];hi=[max(t[4][i] for t in rows) for i in range(3)]
  if len(rows)<=12:return (lo,hi,rows,None)
  k=max(range(3),key=lambda i:hi[i]-lo[i]);rows.sort(key=lambda r:r[3][k]+r[4][k]);n=len(rows)//2;return (lo,hi,None,(node(rows[:n]),node(rows[n:])))
 return entries,node(tri)
def ray_box(lo,hi,origin,direction,best):
 near=-math.inf;far=math.inf
 for i in range(3):
  if abs(direction[i])<1e-15:
   if origin[i]<lo[i]-1e-12 or origin[i]>hi[i]+1e-12:return False
  else:
   a=(lo[i]-origin[i])/direction[i];b=(hi[i]-origin[i])/direction[i];near=max(near,min(a,b));far=min(far,max(a,b))
 return far>=max(near,0)-1e-12 and near<=best+1e-12
def exact_bvh_ray(entries,tree,origin,direction,mode):
 closest=None;best=math.inf;tie=(math.inf,math.inf)
 def visit(node):
  nonlocal closest,best,tie
  lo,hi,rows,children=node
  if not ray_box(lo,hi,origin,direction,best):return
  if children:
   for n in children:visit(n)
   return
  for ei,i,vertices,lo,hi in rows:
   if not ray_box(lo,hi,origin,direction,best):continue
   e=entries[ei];a,b,c=vertices;ab=sub(b,a);ac=sub(c,a);p=cross(direction,ac);det=dot(ab,p)
   if (abs(det)<=1e-14 if e['doubleSided'] else det<=1e-14):continue
   t=sub(origin,a);u=dot(t,p)/det
   if u<0 or u>1:continue
   q=cross(t,ab);v=dot(direction,q)/det
   if v<0 or u+v>1:continue
   distance=dot(ac,q)/det
   if distance<0 or distance>best or (distance==best and (ei,i)>=tie):continue
   best=distance;tie=(ei,i);point=[origin[j]+direction[j]*distance for j in range(3)];n=cross(ab,ac);length=math.sqrt(dot(n,n));normal=[x/length for x in n] if length else [0,0,0];action=value=None
   if mode=='refined':
    if e['node'] in ['mount_A','mount_B']:action='select';value=e['node'][-1]
    elif e['node']=='breadboard' and normal[1]>.99 and point[1]>=.778 and abs(point[0])<=.45 and abs(point[2])<=.375:
     col=min(35,math.floor((point[0]*1000+437.5)/25+.5));row=min(29,math.floor((point[2]*1000+362.5)/25+.5));action='place';value=f'{col},{row}'
   closest={'sourceNode':e['node'],'nodeIndex':e['nodeIndex'],'primitive':e['primitive'],'action':action,'value':value,'point':point,'distance':distance}
 visit(tree);return closest
def ray_input(scene,rect,x,y):
 p=scene['projection'];w=scene['worldInverse'];left,top,right,bottom=rect;demand(left<=x<right and top<=y<bottom and right>left and bottom>top,'actual native canvas coordinates')
 nx=2*(x-left)/(right-left)-1;ny=1-2*(y-top)/(bottom-top);cx=(nx-p[12])/p[0];cy=(ny-p[13])/p[5];pos=scene['position'];origin=[pos[i]+w[i*4]*cx+w[i*4+1]*cy for i in range(3)];direction=native_unit([-w[i*4+2] for i in range(3)])
 return origin,direction
def actual_ray(d,scene,state,rect,x,y):
 origin,direction=ray_input(scene,rect,x,y);mode=scene['mode'];A,B=(tuple(state['pos'][k][z] for z in ['col','row']) for k in ['A','B']) if mode=='refined' else (None,None);entries,tree=original_bvh(str(d.resolve()),mode=='prior',A,B)
 return exact_bvh_ray(entries,tree,origin,direction,mode)
def same_ray(cpu,native):
 demand(cpu is not None and native is not None and all(exact_typed_witness(cpu[k],native[k]) for k in ['sourceNode','nodeIndex','primitive','action','value']) and all(abs(a-b)<1e-7 for a,b in zip(cpu['point'],native['point'])),'independent original actual camera ray and exact native first visible primitive/value')
 return cpu
def images(obj,path,found):
 if isinstance(obj,list):
  for v in obj:images(v,path,found)
 elif isinstance(obj,dict):
  if {'file','sha256','size'}<=obj.keys():
   f=(path/obj['file']).resolve();demand(f.is_relative_to(path.resolve()) and f.is_file(),'missing/unsafe image');demand(SHA(f.read_bytes())==obj['sha256'] and list(Image.open(f).size)==obj['size'],'image bytes/geometry mismatch');found.add(str(f))
  for v in obj.values():images(v,path,found)
def read(p):return json.loads(p.read_text())
def raw(x):return json.loads(x)
DAMAGED_UNITS=[65,0,55296,66,56320,13,10]
def raw_field(obj,key='raw'):
 k=key+'MalformedUTF16'
 if k not in obj:return obj[key]
 z=obj[k];demand(obj[key] is None and isinstance(z,dict) and set(z)=={'encoding','units'} and z['encoding']=='malformed UTF-16 code units' and isinstance(z['units'],list) and all(type(v) is int and 0<=v<=65535 for v in z['units']),'malformed-only numeric UTF-16 marker required')
 try:b''.join(v.to_bytes(2,'little') for v in z['units']).decode('utf-16-le','strict')
 except UnicodeDecodeError:pass
 else:raise AssertionError('valid UTF-16 must remain normal scalar string, not malformed marker')
 return {'raw':None,'rawMalformedUTF16':z}
def scalar_tree(v):
 # Independent audit of every retained group output including nested
 # storage-event/peer/chooser receipts. No unpaired scalar in JSON.
 if isinstance(v,str):demand(all(not 0xd800<=ord(x)<=0xdfff for x in v),'unsafe malformed scalar crossed driver')
 elif isinstance(v,list):
  for x in v:scalar_tree(x)
 elif isinstance(v,dict):
  for k,x in v.items():
   scalar_tree(k)
   if k.endswith('MalformedUTF16'):
    raw_field(v,k.removesuffix('MalformedUTF16'))
   scalar_tree(x)
def damaged(value,units=DAMAGED_UNITS):
 demand(value=={'raw':None,'rawMalformedUTF16':{'encoding':'malformed UTF-16 code units','units':units}},'exact malformed original code units, before driver transport')
def check_damaged_event(a,target):
 e=[v for v in a['storageEvents'] if v['isTrusted'] and v['key']=='bts.instrument.11-06.current.v1' and v['newValue']==target]
 demand(len(e)==1,'actual one trusted damaged-record peer transition');damaged(raw_field(e[0],'oldValue'))
def file_receipt(d,g,native):
 x=g['file'];p=(d/x['fixture']).resolve();demand(p.is_relative_to(d.resolve()) and p.is_file(),'exact retained native input bytes');b=p.read_bytes();demand(len(b)==x['expectedBytes'] and SHA(b)==x['expectedSHA'] and raw_field(x,'beforeRaw')==raw_field(x,'afterRaw'),'exact chosen raw/bytes')
 def owner(fs,rows,events,trust):
  demand([e['type'] for e in fs]==['input','change'] and all(e['isTrusted'] is trust and e['targetOwner'] is True and e['currentWindow'] is True and e['ownerDocument'] is True for e in fs),'exact genuine or deliberately untrusted input owner')
  demand([(v['type'],v['phase']) for v in rows]==[('input','before'),('input','after'),('change','before'),('change','after')] and all(v['trusted'] is trust and v['targetOwner'] is True and v['currentOwner'] is True and v['documentOwner'] is True and v['connected'] is True and absolute_clock(v['at']) for v in rows),'exact native per-input target/currentTarget')
  demand([e['type'] for e in events if e['id']=='file-session' and e['type'] in ['input','change']]==['input','change'] and all(e['isTrusted'] is trust for e in events if e['id']=='file-session' and e['type'] in ['input','change']),'exact native event roster')
 owner(x['files'],x['owners'],x['events'],native);demand(any(e['type']=='click' and e['id'] in ['import-session','repair-session'] and e['isTrusted'] is True for e in x['events']),'trusted chooser opening')
 if native:demand(x['mode']=='native local filesystem path chooser' and all(e['sha256']==SHA(b) and e['bytes']==e['size']==len(b) and e['name']==p.name for e in x['files']),'exact trusted native File bytes')
 else:
  demand(x['mode']=='explicit synthetic payload-buffer negative and genuine same chooser recovery' and all('sha256' not in e and 'bytes' not in e for e in x['files']),'synthetic no File reads')
  for a,z in [(x['owners'][0],x['owners'][1]),(x['owners'][2],x['owners'][3])]:demand(all(a[k]==z[k] for k in ['reads','writes','draws','modals','value']) and bool(a['value']) and a['at']<=z['at'],'synthetic no native product read/write/draw/clear')
  r=x['sameChooserRecovery'];owner(r['files'],r['owners'],r['events'],True);demand(all(e['name']==p.name and e['bytes']==e['size']==len(b) and e['sha256']==SHA(b) for e in r['files']) and not any(e['type']=='click' and e['id'] in ['import-session','repair-session'] for e in r['events']) and raw_field(r)==raw_field(x,'beforeRaw') and r['writes']==x['writesBefore'] and r['modals']==x['modalsBefore']+1,'same pending native chooser genuine exact File and consent without second click')
  c=x['cancelObserved'];demand(c['modal'] is False and c['writes']==x['writesBefore'] and raw_field(c)==raw_field(x,'beforeRaw') and any(e['type']=='click' and e['id']=='consent-cancel' and e['isTrusted'] is True for e in c['events']),'genuine separate native consent cancellation')
  demand(read(d/'native-inputs'/('same-chooser-recovery-'+p.name.split('-')[0]+'.json'))==r,'exact separate recovery receipt')
 return b
def neutral(a):
 d=a['dom'];demand(a['unknown'] and not a['writable'] and not a['lease'] and a['metrics'] is None and a['scene'] is None and a['diagnostic'] is None and d['visibility']=='hidden' and d['unknown'] and d['body']==d['selected']=='Unavailable' and d['sourceAnnotations']==0 and d['panelChildren']==d['networkChildren']==0 and d['exportDisabled'] and d['caseDisabled'],'unknown saved state leaked or retained authority')
def captured_accessor(d,x,kind):
 key='bts.instrument.11-06.current.v1';r=x['receipt'];a=x['actual'];rows=a['rows'];before=r['before'];seed=r['raw'];target=r['target'];expected=None if kind=='clear' else seed
 demand(r['kind']==kind and r['distinct'] and r['nativeFault']['configured'] and r['nativeFault']['probe']['name']=='SecurityError' and before['dom']['visibility']=='visible' and before['dom']['panelChildren']>0 and before['dom']['networkChildren']>0,'actual controlled fresh accessor fault with healthy starting state')
 demand(r['afterPeer']=={'reads':before['reads'],'writes':before['writes'],'events':r['eventStart']} and r['finalRaw']==a['raw']==expected,'exact native separate peer before queued event')
 expected_events=[(key,seed,target),(key,target,seed)] if kind=='roundtrip' else [(None,None,None)]+([(key,None,seed)] if kind=='clear-then-restore' else [])
 demand(r['readback']==([target,seed] if kind=='roundtrip' else [None,seed] if kind=='clear-then-restore' else [None]) and [(v['event']['key'],v['event']['oldValue'],v['event']['newValue']) for v in rows]==expected_events and rows[0]['event']['before']['dom']['visibility']=='visible','exact trusted storage event order/readback')
 for v in rows:
  e=v['event'];b=e['before'];q=v['after'];z=q['dom'];cover=q['cover'];demand(v['sameTrusted'] and v['sameKey'] and e['isTrusted'] and e['local'] and not e['session'] and b['raw']==q['raw']==expected and b['reads']==q['reads']==before['reads'] and b['writes']==q['writes']==before['writes'] and b['draws']==q['draws'],'actual captured Storage event same dispatch, without read/write/draw')
  demand(z['visibility']=='hidden' and z['unknown'] and z['body']=='Unavailable' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'] and z['caseDisabled'] and 'External storage event' in z['authority'] and cover['display']!='none' and cover['visibility']=='visible' and cover['opacity']=='1' and q['centerOwner']=='scene-unavailable','actual immediate neutral DOM/canvas cover before getter')
 demand(a['reads']==before['reads'] and len(a['writes'])==before['writes']==0 and len(a['accessorFaults'])>=1 and all('/equipment-prototypes/11-06/current/app.mjs' not in z['stack'] for z in a['accessorFaults']) and not any(z['name']==key for z in a['releasedBeforeGetter']['held']),'native lease released before any own getter; no source global reacquisition')
 g=a['beforeFirstGetter'];demand(g['raw']==expected and g['reads']==before['reads'] and not g['writes'] and g['dom']['visibility']=='hidden','no intermediate own read/write before first inspection getter')
 p=a['pixelEvidence'];bg=rows[-1]['after']['cover']['background'];demand(bg.startswith('rgb(') and p['background']==list(map(int,bg[4:-1].split(', '))),'native computed opaque palette')
 imgs=x['images'];demand(len(imgs)==2 and imgs[0]['sha256']!=imgs[1]['sha256'],'actual differing viewport evidence')
 with Image.open(d/imgs[0]['file']) as im1,Image.open(d/imgs[1]['file']) as im2:
  im1=im1.convert('RGB');im2=im2.convert('RGB');demand(im1.size==im2.size,'same actual viewport size');rgb=tuple(p['background']);xy=[(int(im2.width*u/10),int(im2.height*v/10)) for u in [1,3,5,7,9] for v in [1,3,7,9]];samples=[{'xy':list(pt),'before':list(im1.getpixel(pt)),'after':list(im2.getpixel(pt))} for pt in xy];coverage=sum(px==rgb for px in im2.getdata())/(im2.width*im2.height);demand(samples==p['samples'] and all(v['after']==p['background'] for v in samples) and any(v['before']!=v['after'] for v in samples) and coverage==p['coverage'] and coverage>=.9,'independent actual hidden opaque cover pixels')
 neutral(x['audit']);demand(x['audit']['raw']==expected and not x['audit']['writes'],'actual first inspection after passive proof')
 q=x['reentry'];z=x['restored'];demand(q['documentId']!=r['documentId'] and q['accessorOK'] and not q['faults'] and q['raw']==z['raw']==expected and z['writable'] and z['lease'] and not z['writes'] and z['dom']['visibility']=='visible','actual separate native reentry restores correct state, zero writes')
def early_inert_stages(x,stage):
 r=x['peer'];rows=x['rows'];a=r['initial'];b=r['target'];key='bts.instrument.11-06.current.v1';cases=[('synthetic-current',key,a,b,False,True,False),('trusted-unrelated-local','qa-irrelevant',None,'independent-inert-local',True,True,False),('trusted-same-top-session',key,None,b,True,False,True)]
 demand(len(r['inertStages'])==len(rows)==3 and r['readback']==[a,b],'all three sequential native event stages and exact final peer readback')
 for i,(name,k,old,new,trust,local,session) in enumerate(cases):
  s=r['inertStages'][i];q=s['action'];obs=s['observed'];row=rows[i];e=row['event']
  demand(q['distinct'] and q['sameTop'] and q['documentId']==r['documentId'] and (q['name'],q['key'],q['old'],q['new'])==(name,k,old,new),'exact staged native peer documents and payload')
  demand(q['start']==i and q['nativeStart']==i and obs['rows']==rows[:i+1] and len(obs['events'])==i+1 and obs['events'][i]==e,'actual event captured before next independently staged event')
  demand(row['sameTrusted'] and row['sameKey'] and (e['key'],e['oldValue'],e['newValue'],e['isTrusted'],e['local'],e['session'])==(k,old,new,trust,local,session),'actual synthetic current or true unrelated local/session correct captured identity')
  if not trust:demand(q['dispatch'] is True and q['oldRead']==q['newRead']==a and q['capturedAfterAction']==i+1 and q['nativeAfterAction']==i+1,'actual synchronous synthetic event on current native area, no mutation')
  else:demand(q['dispatch'] is None and q['oldRead']==old and q['newRead']==new and q['capturedAfterAction']==i and q['nativeAfterAction']==i,'actual separate native peer storage write/readback before trusted event delivery')
  for v in [q['before'],q['afterAction'],e['before'],row['after'],obs['after']]:
   z=v['dom'];demand(v['raw']==a and v['reads']==q['before']['reads'] and v['reads']>0 and v['writes']==v['draws']==v['boot']['leaseRequests']==0 and not v['gl'] and not v['boot']['released'] and z['visibility']=='hidden' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'] and 'during initialization' not in z['authority'],'no early writer/read/render/withdrawal latch on benign event')
def early_receipt(x,stage,kind):
 r=x['peer'];rows=x['rows'];p=x['passive'];key='bts.instrument.11-06.current.v1';a=r['initial'];b=r['target'];final=None if kind=='clear' else a
 demand(r['distinct'] and r['before']['boot']['stage']==stage and r['before']['boot']['reached'] and not r['before']['boot']['released'] and r['before']['reads']>0 and r['before']['writes']==r['before']['draws']==r['before']['boot']['leaseRequests']==0 and not r['before']['gl'],'actual paused before session/renderer/lease and separate peer')
 demand(p['boot']['stage']==stage and p['boot']['returned'] and p['boot']['released'] and [v['kind'] for v in p['boot']['events']]==['native-promise-resolved','controlled-release','native-result-returned'] and all(v['name']==stage for v in p['boot']['events']) and p['boot']['events'][0]['at']<=p['boot']['events'][1]['at']<=p['boot']['events'][2]['at'],'actual native source/font promise and controlled release')
 if kind=='inert':
  early_inert_stages(x,stage)
 else:
  expected=[(key,a,b),(key,b,a)] if kind=='roundtrip' else [(None,None,None)]+([(key,None,a)] if kind=='clear-then-restore' else [])
  demand(r['nativeFault']['configured'] and r['nativeFault']['probe']['name']=='SecurityError' and r['readback']==([b,a] if kind=='roundtrip' else [None,a] if kind=='clear-then-restore' else [None]) and [(v['event']['key'],v['event']['oldValue'],v['event']['newValue']) for v in rows]==expected and all(v['sameTrusted'] and v['sameKey'] and v['event']['isTrusted'] and v['event']['local'] and not v['event']['session'] for v in rows),'actual exact captured local events despite denied fresh accessor')
 for v in rows:
  before=v['event']['before'];after=v['after'];z=after['dom'];demand(before['raw']==after['raw']==final and before['reads']==after['reads']==r['before']['reads'] and before['reads']>0 and before['writes']==after['writes']==before['draws']==after['draws']==after['boot']['leaseRequests']==0 and not after['gl'] and z['visibility']=='hidden' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'],'immediate actual same-event before getter hidden/no reads/writes/draws/lease')
  demand(('during initialization' not in z['authority']) if kind=='inert' else ('during initialization' in z['authority']),'correct early event classification')
 if kind=='inert':demand(p['boot']['leaseRequests']==1 and p['gl'] and p['raw']==a and x['audit']['writable'] and x['audit']['lease'] and not x['audit']['writes'],'benign actual startup can later acquire one native lease')
 else:
  demand(p['raw']==final and p['reads']==r['before']['reads'] and p['reads']>0 and p['draws']==p['boot']['leaseRequests']==0 and not p['writes'] and not p['gl'] and not any(v['name']==key for v in p['locks']['held']) and p['dom']['visibility']=='hidden' and p['dom']['panelChildren']==p['dom']['networkChildren']==0 and 'during initialization' in p['dom']['authority'] and not any('/equipment-prototypes/11-06/current/app.mjs' in v['stack'] for v in p['accessorFaults']),'actual post-release passive no late session/draw/lease/read/write and sticky hidden')
  neutral(x['audit']);q=x['reentry'];demand(x['audit']['raw']==final and not x['audit']['writes'] and q['documentId']!=r['documentId'] and q['accessorOK'] and q['audit']['raw']==final and q['audit']['lease'] and q['audit']['writable'] and not q['audit']['writes'],'actual new native document restores only current exact raw')
def early_cover(d,p):
 q=p['cover'];bg=q['background'];demand(bg.startswith('rgb(') and bg.endswith(')'),'native computed opaque cover RGB')
 rgb=tuple(map(int,bg[4:-1].split(', ')));demand(len(rgb)==3 and all(0<=v<=255 for v in rgb),'valid native RGB')
 f=(d/q['image']['file']).resolve();demand(f.is_relative_to(d.resolve()) and f.is_file() and SHA(f.read_bytes())==q['image']['sha256'],'exact retained native cover image bytes')
 with Image.open(f) as raw_image:
  im=raw_image.convert('RGB');demand(list(im.size)==q['image']['size'] and im.width>0 and im.height>0,'exact retained native cover dimensions')
  coverage=sum(v==rgb for v in im.getdata())/(im.width*im.height)
 demand(coverage==q['coverage'] and coverage>=.9 and q['raw']==p['raw'] and q['reads']==p['reads'] and q['reads']>0 and q['writes']==q['draws']==0 and q['opacity']=='1' and q['visibility']=='visible' and q['center']=='scene-unavailable','independently rederived actual native early opaque pixel fraction and no late read/write/draw before own getter')
def independent_source_body(boot,base,released,appExpected=0):
 r=boot['sourceBody'];x=r['response'];times=[x['fetchResolvedAt'],r['bodyCalledAt'],r['nativeResolvedAt'],r['qaDigestAt'],boot['events'][0]['at']]
 demand(r['seam']=='native original Response.arrayBuffer result held before application digest' and r['fetchCalls']==r['bodyCalls']==r['qaDigestCalls']==1 and r['sameResponse'] is True and r['argsLength']==0 and r['nativeArrayBuffer'] is True and r['bodyUsedAfter'] is True and r['originalResultHeld'] is True and r['bytes']==3559 and r['sha256']==MODULE_SHA,'native original exact ArrayBuffer identity/body proof, no clone/replay/extra digest')
 demand(x['url']==base+MODULE_PATH and x['type']=='basic' and x['status']==200 and x['ok'] is True and x['instance'] is True and x['bodyUsedBefore'] is False and x['redirected'] is False and x['contentType']=='text/javascript; charset=utf-8' and x['contentLength']=='3559' and x['contentEncoding'] is None and x['cacheControl']=='no-store' and all(absolute_clock(t) for t in times) and times==sorted(times),'exact actual original fetch Response/native body timing')
 demand(boot['stage']=='source' and boot['reached'] and boot['events'][0]['kind']=='native-promise-resolved' and boot['events'][0]['name']=='source','actual named source-body gate')
 if released:
  e=boot['events'];demand(boot['released'] and boot['returned'] and r['returnedSameObject'] is True and [v['kind'] for v in e]==['native-promise-resolved','controlled-release','native-result-returned'] and all(v['name']=='source' for v in e) and len(r['appDigests'])==appExpected,'same actual buffer returned after controlled release, one application source digest')
  if not appExpected:return
  z=r['appDigests'][0];ts=[e[0]['at'],e[1]['at'],e[2]['at'],r['returnedAt'],z['at']]
  demand(z['sameBuffer'] is True and z['algorithm']=='SHA-256' and z['released'] and z['returned'] and z['delivered'] and z['hash']==MODULE_SHA and z['resolvedAt']>=z['at'] and all(absolute_clock(t) for t in ts) and ts==sorted(ts),'genuine application digest of same native buffer only after return')
 else:demand(not boot['released'] and not boot['returned'] and r['returnedSameObject'] is False and r['appDigests']==[] and 'returnedAt' not in r,'native source result still withheld, no app source digest or continuation')

def early_network_gate(directory,base,responses,docs,groups,prov,aligned):
 events=read(directory/'early-request-lifecycle.json');demand(events and all(absolute_clock(x['at']) for x in events) and all(a['at']<=b['at'] for a,b in zip(events,events[1:])),'native lifecycle observer order')
 by={};identfields=['page','document','id','url','resourceType','method','mainNavigation','frameId','mainFrame','documentURL','previousDocumentURL','frameURLAtRequest','frameName','navigationRequest']
 for e in events:
  ident={k:e[k] for k in identfields};rr=by.setdefault(e['id'],[]);demand(not rr or all(rr[0][k]==v for k,v in ident.items()),'native identity changed');rr.append(e)
 responseby={r['requestId']:r for r in responses};demand(len(responseby)==len(responses)==len(by),'one observed response per actual request; no omitted/fabricated ID')
 for k,rr in by.items():
  demand([e['event'] for e in rr]==['request','response','finished','metadata-read'],'actual request->response->finished->deferred metadata sequence, no failed or missing request')
  r=responseby[k];e=rr[0];demand(e['method']=='GET' and e['document']>=1 and r['page']==e['page'] and r['document']==e['document'] and r['url']==e['url'] and r['resourceType']==e['resourceType'] and rr[1]['status']==r['status']==200,'response tied to same native request ID')
  demand(rr[-1]['receipt']=={a:b for a,b in r.items() if a not in ['page','url','resourceType','requestId','document']},'actual deferred metadata receipt equals full source provenance')
 # Independent expected body pins derived from original and actual transformed standard build.
 required={p:[prov['routes'][p]['bytes'],prov['routes'][p]['sha256']] for p in prov['mandatory']}
 demand(required[MODULE_PATH]==[3559,MODULE_SHA],'original exact native source module pin')
 seen=set();startup='startup-accessor-denied' in groups;stage_cases=[('source','startup-silent-change'),('font-load','startup-silent-change'),('font-ready','startup-silent-change'),('source','startup-read-denied')] if startup else [(stage,kind) for stage in ['source','font-load','font-ready'] for kind in ['roundtrip','clear','clear-then-restore','inert']]+[('source','genuine-pagehide')]
 for stage,kind in stage_cases:
  x=read(directory/f'early-{stage}-{kind}-network-before-peer.json');a=x['proof'];n=x['network'];key=(n['page'],n['document'])
  g=groups['startup-'+stage+'-'+kind.removeprefix('startup-') if startup else 'early-genuine-pagehide' if kind=='genuine-pagehide' else 'early-'+stage+'-'+kind]
  docid=g['before']['documentId'] if startup else g['receipt']['documentId'] if kind=='genuine-pagehide' else g['peer']['documentId']
  demand(x['stage']==stage and x['kind']==kind and key not in seen and n['document']==1 and a['documentId']==docid and any(d['documentId']==docid and d['page']==n['page'] for d in docs),'unique named actual pre-peer document');seen.add(key)
  b=a['boot'];demand(b['stage']==stage and b['reached'] and not b['released'] and not b['returned'] and a['reads']>0 and b['leaseRequests']==a['draws']==0 and not a['writes'] and not a['gl'] and a['raw']==aligned and a['origin']==base and a['dom']['visibility']=='hidden' and a['dom']['exportDisabled'] and [v['kind'] for v in b['events']]==['native-promise-resolved'],'actual native stage unreleased, no read/draw/write/lease, exact aligned raw')
  if stage=='source':independent_source_body(b,base,False);demand(a['sourceObjects']==0,'no application panel Blob before exact source digest/release')
  demand(0<n['eventCount']<=len(events),'valid actual lifecycle prefix')
  prefix=[e for e in events[:n['eventCount']] if (e['page'],e['document'])==key];started={e['id']:e for e in prefix if e['event']=='request'};end={e['id']:e for e in prefix if e['event'] in ['finished','failed']};metadata={e['id']:e for e in prefix if e['event']=='metadata-read'}
  snapshot={v['identity']['id']:v for v in n['requests']}
  demand(len(snapshot)==len(n['requests']) and set(snapshot)==set(started) and n['pending']==[k for k in started if k not in end],'actual pending identity set retained at held native gate')
  for k,v in snapshot.items():
   demand(v['identity']=={a:started[k][a] for a in identfields} and v['ended']==(end[k]['event'] if k in end else None) and v['complete']==(k in metadata),'actual snapshot identity/finish state tied to prefix')
   if k in metadata:demand(v['row']==responseby[k],'actual deferred metadata row preserved')
  pre=read(directory/f'early-{stage}-{kind}-network-before-body.json');pn=pre['network']
  demand(pre['proof']==a and (pn['page'],pn['document'])==key and 0<pn['eventCount']<=n['eventCount'],'same held native stage before/after deferred body observation')
  pe=[e for e in events[:pn['eventCount']] if (e['page'],e['document'])==key];ps={e['id'] for e in pe if e['event']=='request'};pf={e['id'] for e in pe if e['event']=='finished'};pm={e['id'] for e in pe if e['event']=='metadata-read'}
  demand(not pm and len(pn['requests'])==len(ps) and {v['identity']['id'] for v in pn['requests']}==ps and set(pn['pending'])==ps-pf and all(v['complete'] is False and v['ended']==('finished' if v['identity']['id'] in pf else None) for v in pn['requests']),'pre-body actual finished and pending IDs; no metadata read in native callbacks')
  demand(x['required']==required and set(x['matched'])==set(required),'all required exact native source/published paths')
  for path,pin in required.items():
   want=[k for k,v in started.items() if v['url']==base+path]
   demand(len(want)==1 and x['matched'][path]==want and want[0] in metadata and want[0] in pf and want[0] not in pm,'exact one named native request finished before deferred actual body read before peer')
   r=responseby[want[0]];demand([prov['routes'][path]['bytes'],prov['routes'][path]['sha256']]==pin and snapshot[want[0]]['row']==r,'exact pre-peer independently pinned response');typed_receipt(base,path,r,prov)
  if kind!='genuine-pagehide':
   rr=read(directory/f'early-{stage}-{kind}-network-peer-ready.json')
   if stage=='source':independent_source_body(rr['boot'],base,False)
   demand(rr['documentId']==docid and rr['distinct'] and rr['origin']==rr['ownOrigin']==base and rr['readback']==rr['raw']==aligned and rr['reads']==a['reads'] and rr['reads']>0 and rr['draws']==rr['boot']['leaseRequests']==0 and not rr['writes'] and not rr['gl'] and not rr['boot']['released'] and not rr['boot']['returned'],'genuine distinct same-origin peer exact readback before native events')
 demand(len(seen)==(4 if startup else 13),'every unique held-stage native gate receipt')
 # Each main document's actual network navigation, including the distinct sink.
 main=[e for e in events if e['event']=='request' and e['mainNavigation']]
 keys={(e['page'],e['document']) for e in main};demand(len(keys)==len(main)==len(docs)+(0 if startup else 1) and len([e for e in main if e['url']==base+'/qa-lifecycle-sink.html'])==(0 if startup else 1) and all(e['url'] in [base+'/equipment-prototypes/11-06/current/',base+'/qa-lifecycle-sink.html'] for e in main),'actual first/reload documents and one explicit navigation sink')
 demand(all((e['page'],e['document']) in keys for e in events),'no request attributed outside actual main-document lifecycle')


ROUTE_PINS={'/favicon.ico': [2630, '6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5'], '/fonts/bodoni/BodoniMT-Compressed.ttf': [80580, '0f1f746f293e547f8189783c49aee22a8b839698f7493b5915cc5b432c65d843'], '/fonts/urw-base35/C059-Roman.otf': [97476, 'e00cc7b88f0cf25ae43f0e48de39d0043fe042b55719a3ac32669ab3369542ec'], '/fonts/urw-base35/URWGothic-Demi.otf': [83580, '5b009410cf5231dcb1e45b155c1afedcfc63d82042fd8c414d0dd7705c9fbbae'], '/scripts/theme.js?v=3': [1801, 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9'], '/scripts/viewer-theme.js': [4093, 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6'], '/styles/viewer-theme.css': [1283, 'a1c3edce94e2d806dfccbf8642e7d375f9de6616e85cfecdbcc4ba22c6a10b61'], '/styles/technical-publication.css': [5799, 'c552dbbcd5712b1bcf949ae4e6cb06c2dc3813e8f9ceb1e7cfba8e427b331b79'], '/styles/theme.css': [1496, '8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b'], '/vendor/three/three.module.js': [631039, 'd835eab0b3bca3fdfd51e2ce7d06911f4a089b08db73cc3cd70fe5e3005a623f'], '/vendor/three/three.core.js': [1408569, '283be43b2229e15f46dac84cd19354ede5f06cac7ffb185e765cfcfb2c1eec90'], '/vendor/three/OrbitControls.js': [38797, '6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48'], '/equipment/11-06/sciencedesk-sdpm7590.glb': [628332, 'becd9e1effd6272c546601737dea0cdd09bf696ea7c06e9ccc48cca11b4cfcdc'], '/equipment/11-06/solver.mjs': [3559, '578665850605e46592d0489f779c62fba500b18c7b661f98c1b70a1cf2e08b0b'], '/equipment/11-06/example-layout.json': [1418, 'f2271e5b1622ad06af0dd28b256fcdb2117a9139b3448635266373f0278cf5c5'], '/equipment/11-06/interactions.json': [1119, '03a4f04e289239e1808584360fba47b507a87353103c6d1787217b6db6da5cd4'], '/simulations/crystal-palace/working-models/11-06.glb.gz': [580293, '20f2b71ce625c1ccafd8c0bc0c14edde9f9df4d1c886803e36468f4aa3893485'], '/equipment-prototypes/11-06/current/app.mjs?viewer-theme=1': [39916, '2db56bf7f63b76bfb909199ae11e81154a50e2e7e25b1c9b895bd55504266951'], '/equipment-prototypes/11-06/current/rig.mjs': [12310, '64d29da1bf28733c8e889b03952eb64cab48bafd365af43ff72fa03d541a3337'], '/equipment-prototypes/11-06/current/session.mjs': [10179, '3f9e5036a1406ed8490d67873c2dcf10d7e74dec1506cd8390f6c15d713a2105'], '/equipment-prototypes/11-06/current/state.mjs': [6498, 'ecf0bf4f72448161f4ce534796f1bf1340b627ba8d5d24970b2afb5cb5b3edaf'], '/equipment-prototypes/11-06/current/station.css': [9473, 'c2307a832b4fd992a6fd339d783acb96f080a8e9b679584646a5e7c86b331d0e'], '/equipment-prototypes/11-06/current/': [9283, '04b6f28a2c513a7561f5deebc2d4d322a7b8211a4ecd2d39cc1afb123244eb32'], '/equipment/11-06/reference-plan.json': [1738, 'c4bf9e1296a7fa85a32537b118c36eec5a0a697d8aa9998f8ca5520e76d70835'], '/equipment-prototypes/11-06/current/pointer.mjs': [2957, 'f68e1a90d5b11112eda87e766aa003501d4e494667a9d49f4444c5df36d11b57']}
TAMPER_PINS={'/equipment/11-06/solver.mjs': 'be9caad1f008ee9e02010d5d03316c6c363528a307e7a24ad4ae05f00b6da5a3', '/equipment/11-06/sciencedesk-sdpm7590.glb': '5bbf90b475c80e8fdad83f7339b8cede49723ba64cda99a56bf15d2415755fd3'}
MANDATORY=['/scripts/theme.js?v=3', '/scripts/viewer-theme.js', '/styles/viewer-theme.css', '/vendor/three/three.module.js', '/vendor/three/three.core.js', '/vendor/three/OrbitControls.js', '/equipment/11-06/sciencedesk-sdpm7590.glb', '/equipment/11-06/solver.mjs', '/equipment/11-06/example-layout.json', '/equipment/11-06/interactions.json','/equipment/11-06/reference-plan.json', '/simulations/crystal-palace/working-models/11-06.glb.gz', '/equipment-prototypes/11-06/current/app.mjs?viewer-theme=1', '/equipment-prototypes/11-06/current/rig.mjs', '/equipment-prototypes/11-06/current/session.mjs', '/equipment-prototypes/11-06/current/state.mjs','/equipment-prototypes/11-06/current/pointer.mjs', '/equipment-prototypes/11-06/current/station.css', '/equipment-prototypes/11-06/current/']
NAMED_PATHS=[k for k in MANDATORY if k.startswith('/equipment/11-06/') or k.startswith('/simulations/crystal-palace/working-models/')]
TECH_PATH="/styles/technical-publication.css"
TECH_RAW=(5799,"c552dbbcd5712b1bcf949ae4e6cb06c2dc3813e8f9ceb1e7cfba8e427b331b79")
TECH_PREFIX=(1234,"9e3eb7b94e51fa5e241e5936f4048dc56ae938ac0ae31efbed3601076c4d1811")
TECH_SERVED=(7033,"11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb")
THEME_SHA="8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b"
PUBLISHER_SHA="98509eab56af7d71220d70b71e13c6cf2c751cd6fb7ed6f194359a316cf6b91b"
TRANSFORM={"/equipment-prototypes/11-06/current/","/vendor/three/three.module.js",TECH_PATH}
IDENTITIES=['sourceBodyUUID','historyBodyUUID','mountAUUID','mountBUUID','sourceNodes','historyBox']
# Independent exact typed route rules, not browser MIME inference or shared implementation.
ORBIT='/vendor/three/OrbitControls.js'
ORBIT_RAW=(38797,'6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48')
ORBIT_DECODED=(38794,'a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991')
CONDITIONAL_FIELDS={'if-match','if-none-match','if-modified-since','if-unmodified-since','if-range','range'}
def type_rule(path):
 if path in ['/equipment-prototypes/11-06/current/','/qa-lifecycle-sink.html']:return 'text/html; charset=utf-8',['document']
 if path in ['/equipment/11-06/solver.mjs']:return 'text/javascript; charset=utf-8',['fetch']
 if path in ['/equipment/11-06/example-layout.json','/equipment/11-06/interactions.json','/equipment/11-06/reference-plan.json']:return 'application/json; charset=utf-8',['fetch']
 if path=='/equipment/11-06/sciencedesk-sdpm7590.glb':return 'model/gltf-binary',['fetch']
 if path=='/simulations/crystal-palace/working-models/11-06.glb.gz':return 'application/gzip',['fetch']
 if path=='/favicon.ico':return 'image/x-icon',['other','image']
 demand(path in ROUTE_PINS,'no inferred unregistered route type')
 raw=path.split('?')[0]
 if raw.endswith('.otf'):return 'font/otf',['font']
 if raw.endswith('.ttf'):return 'font/ttf',['font']
 if raw.endswith('.css'):return 'text/css; charset=utf-8',['stylesheet']
 demand(raw.endswith(('.js','.mjs')),'unknown exact route type');return 'text/javascript; charset=utf-8',['script']
def typed_receipt(base,path,r,prov,integrity=False):
 routes=prov['routes'];demand(path in routes,'unknown actual direct path');p=routes[path];mime,types=type_rule(path)
 demand(p['contentType']==mime and p['resourceTypes']==types and (r['url'],r['status'],r['contentType'],r['contentEncoding'],r['contentLength'],r['cacheControl'])==(base+path,200,mime,None,str(p['bytes']),'no-store') and r['conditional']==dict.fromkeys(CONDITIONAL_FIELDS) and r['redirectedFrom']==r['redirectedTo']==[] and r['location'] is None and r['resourceType'] in types and 'bodyError' not in r and 'headerError' not in r,'actual typed same-origin direct HTTP native headers/status/no cache, conditional or redirects, fixed resource type')
 h=r.get('requestHeaders');z0=r.get('responseHeaders');demand(h is not None and z0 is not None and not any(k in h for k in CONDITIONAL_FIELDS) and not any(k in z0 for k in ['content-encoding','content-range','location']) and r.get('contentRange') is None and z0.get('content-type')==mime and z0.get('content-length')==str(p['bytes']) and z0.get('cache-control')=='no-store','actual complete native request/response typed header proof')
 actual=(r['bytes'],r['sha256']);want=(p['bytes'],p['sha256'])
 if actual==want or integrity and path in TAMPER_PINS and actual==(p['bytes'],TAMPER_PINS[path]):
  demand('orbitRawCounterpart' not in r,'unexpected alternate proof on exact direct body');return
 demand(path==ORBIT and actual==ORBIT_DECODED and want==ORBIT_RAW,'only exact historical OrbitControls browser representation permitted')
 z=r.get('orbitRawCounterpart');demand(z is not None,'BOM-stripped body requires independent raw original counterpart')
 demand(z['url']==z['requestedURL']==base+ORBIT and z['status']==200 and z['contentType']==mime and z['contentEncoding'] is None and z['contentLength']==str(ORBIT_RAW[0]) and z['cacheControl']=='no-store' and z['location'] is None and z['conditional']==dict.fromkeys(CONDITIONAL_FIELDS) and (z['bytes'],z['sha256'])==ORBIT_RAW and z['leadingBytes']==[239,187,191] and z['scope']=='independent direct same-loopback server HTTP raw byte request; not product fetch, browser auto request or substituted module bytes','actual separately labeled original raw HTTP BOM counterpart with exact bytes and no redirect')

def independent_alias_prefix(theme):
 # Only the exact pinned static theme is allowed. Reconstruct its two source
 # rule bodies independently of the browser harness's PostCSS AST path.
 demand(SHA(theme)==THEME_SHA,'exact pinned source theme required')
 text=theme.decode('utf-8','strict');rules=[]
 for selector in [':root','html[data-theme="dark"]']:
  anchor=selector+' {';demand(text.count(anchor)==1,'one exact root rule')
  body=text.split(anchor,1)[1].split(chr(10)+'}',1)[0];lines=[v for v in body.splitlines() if v.startswith('  --')]
  demand(len(lines)==(24 if selector==':root' else 7) and all(v.endswith(';') and ': ' in v for v in lines),'fixed exact custom-property rows')
  vals=[v.replace('  --','  --bts-site-',1).replace('var(--','var(--bts-site-') for v in lines]
  rules.append(anchor+chr(10)+chr(10).join(vals)+chr(10)+'}')
 result=(chr(10).join(rules)+chr(10)).encode('utf-8');demand((len(result),SHA(result))==TECH_PREFIX,'exact independently reconstructed alias prefix')
 return result
def independent_technical_css(d,prov):
 p=prov['published']['technicalCSS'];root=(d/'technical-publisher-proof').resolve()
 demand(p['path']==TECH_PATH and p['postcssVersion']=='8.5.6' and p['publisherSHA']==PUBLISHER_SHA and p['scope']=='actual standard built served CSS and exact official alias prefix, not native browser request','exact publisher scope')
 demand(read(root/'receipt.json')==p,'exact retained pre-Chrome technical CSS receipt')
 names={'raw':'raw.css','theme':'theme.css','prefix':'alias-prefix.css','expected':'expected.css','served':'served.css','ledger':'technical-publication.json'};b={}
 for key,name in names.items():
  r=p[key];f=(d/r['file']).resolve();demand(f==root/name and f.is_file(),'exact retained publisher file path')
  x=f.read_bytes();demand(len(x)==r['bytes'] and SHA(x)==r['sha256'] and x.decode('utf-8','strict').encode('utf-8')==x,'strict exact retained publication byte/hash/UTF8');b[key]=x
 demand((len(b['raw']),SHA(b['raw']))==TECH_RAW and (len(b['prefix']),SHA(b['prefix']))==TECH_PREFIX and (len(b['expected']),SHA(b['expected']))==TECH_SERVED and (len(b['served']),SHA(b['served']))==TECH_SERVED,'exact one known transformed CSS identity')
 demand(b['prefix']==independent_alias_prefix(b['theme']) and b['expected']==b['prefix']+b['raw']==b['served'],'exact complete independently recomputed alias + original = actual served bytes')
 ledger=json.loads(b['ledger']);demand(ledger.get(TECH_PATH)==TECH_SERVED[1] and SHA(b['ledger'])==prov['published']['technicalPublicationSHA'],'actual full standard publisher ledger byte hash and exact CSS entry')
 q=prov['routes'][TECH_PATH];demand(q['sourceSHA']==TECH_RAW[1] and (q['bytes'],q['sha256'])==TECH_SERVED and not q['sourceEqual'],'exact typed optional transformed path, not arbitrary inequality')
def exact_retained(d,file,size,sha):
 p=(d/file).resolve();demand(p.is_relative_to(d.resolve()) and p.is_file(),'exact retained native body path');v=p.read_bytes();demand(len(v)==size and SHA(v)==sha,'actual retained native body exact bytes');return v
NATIVE_NETWORK={'Network.requestWillBeSent':'start','Network.responseReceived':'response','Network.loadingFinished':'finished','Network.loadingFailed':'failed','Network.requestServedFromCache':'cached','Network.requestWillBeSentExtraInfo':'requestExtraInfo','Network.responseReceivedExtraInfo':'responseExtraInfo'}
ENTRY='/equipment-prototypes/11-06/current/'
SINK='/qa-lifecycle-sink.html'
def reconstruct_native(raw,base,page,frame):
 # Independently replay raw duplicate-preserving observations. Raw identity
 # and order are never inferred from a lossy normalized final dictionary.
 local=[x for x in raw if x['page']==page];demand(all(type(x['sequence']) is int and x['sequence']>0 for x in local),'actual typed native event sequence identity');nav=[];groups={}
 for x in local:
  e=x['event'];v=x['record'];demand(e in NATIVE_NETWORK or e=='Page.frameNavigated','unknown native raw event')
  if e=='Page.frameNavigated':
   f=v['frame']
   if f['id']==frame and not f.get('parentId'):
    if f['url'] in [base+ENTRY,base+SINK]:nav.append(x)
    else:demand(f['url']=='about:blank' and not nav,'unexpected unregistered main document commit')
  else:demand(isinstance(v.get('requestId'),str),'native request id present');groups.setdefault(v['requestId'],[]).append(x)
 loads={};main={}
 for ordinal,x in enumerate(nav,1):
  f=x['record']['frame'];l=f['loaderId'];demand(l and l not in loads,'unique committed actual main-document loader');loads[l]=ordinal;main[str(ordinal)]={'document':ordinal,'commit':x}
 allrows={};named={}
 for rid,events in groups.items():
  by={}
  for x in events:
   k=NATIVE_NETWORK[x['event']];demand(k not in by,'duplicate native raw lifecycle event '+k);by[k]=x
  demand('start' in by,'missing original actual native start');e=by['start']['record'];doc=loads.get(e.get('loaderId'));r={'id':rid,'page':page,'document':doc,'start':e,'eventSequences':[x['sequence'] for x in events],'startSequence':by['start']['sequence']}
  for k,x in by.items():
   if k=='start':continue
   if k.endswith('ExtraInfo'):r[k]=[x['record']]
   else:r[k]=x['record'];r[k+'Sequence']=x['sequence']
  allrows[rid]=r
  if e['request']['url'] in [base+x for x in NAMED_PATHS]:named[rid]=r
  if e.get('type')=='Document' and doc is not None and e.get('frameId')==frame:
   demand('id' not in main[str(doc)],'more than one main Document start for committed loader');main[str(doc)].update(r)
 demand(all('id' in x for x in main.values()),'each observed main commit has original Document request')
 return {'mainFrame':frame,'document':len(main),'loaders':loads,'main':main,'rows':named,'allRows':allrows}
def absolute_clock(x):return type(x) in (int,float) and math.isfinite(x) and x>=0
def exact_header_rows(rows):
 h={}
 for k,v in rows:
  demand(type(k) is str and type(v) is str and k.lower() not in h,'unique raw case-insensitive string header');h[k.lower()]=v
 return h
def independent_optional_icon(n,anchor):
 st=n['start'];rr=n['response'];demand(type(st.get('hasUserGesture')) is bool and rr.get('hasExtraInfo') is True and len(n.get('requestExtraInfo',[]))==len(n.get('responseExtraInfo',[]))==1,'actual optional icon raw Boolean either and genuine paired HTTP ExtraInfo')
 h=exact_header_rows(st['request']['headers'].items());z=exact_header_rows(n['requestExtraInfo'][0]['headers'].items());demand(h.get('referer')==z.get('referer')==anchor['url'],'exact committed current native icon document Referer, no alternate owner')
 for k,value in [('sec-fetch-dest','image'),('sec-fetch-mode','no-cors'),('sec-fetch-site','same-origin')]:demand(z.get(k)==value and (k not in h or h[k]==value),'actual current native optional icon Fetch class')
 return z
def exact_solver_blob_clock(row,anchor):
 # Narrow raw candidate only. Final native document stage still needs real
 # independent CDP and PW exact retained solver bytes + creation/revoke/body.
 a=row['start'];b=row['response'];c=row['finished'];resp=b['response'];req=a['request'];url=anchor['url']
 if not url.endswith(ENTRY):return False
 base=url[:-len(ENTRY)];app=base+ENTRY+'app.mjs?viewer-theme=1'
 if not re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',base):return False
 if not re.fullmatch(re.escape('blob:'+base+'/')+r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',req['url']):return False
 h=exact_header_rows(req['headers'].items());z=exact_header_rows(resp['headers'].items());i=a['initiator'];frames=i.get('stack',{}).get('callFrames',[])
 times=[a['timestamp'],b['timestamp'],c['timestamp']];seq=[row[k] for k in ('startSequence','responseSequence','finishedSequence')]
 return all(absolute_clock(t) for t in times) and times[0]<=times[2]<times[1] and all(type(t) is int and t>0 for t in seq) and seq[0]<seq[1]<seq[2] and a['type']==b['type']=='Script' and a['requestId']==b['requestId']==c['requestId']==row['id'] and a['frameId']==b['frameId']==anchor['frameId'] and a['loaderId']==b['loaderId']==anchor['loaderId'] and a['documentURL']==url and req['method']=='GET' and resp['url']==req['url'] and type(resp['status']) is int and resp['status']==200 and resp.get('protocol')=='blob' and resp.get('mimeType')=='text/javascript' and z.get('content-type')=='text/javascript' and z.get('content-length')=='3559' and not any(k in z for k in ('content-encoding','content-range','location')) and not any(k in h for k in CONDITIONAL_FIELDS) and h.get('origin')==base and h.get('referer')==app and type(a.get('hasUserGesture')) is bool and a.get('redirectHasExtraInfo') is False and not a.get('redirectResponse') and not any(k in row for k in ('failed','cached')) and all(resp.get(k) is False for k in ('fromDiskCache','fromServiceWorker','fromPrefetchCache')) and b.get('hasExtraInfo') is False and not row.get('requestExtraInfo') and not row.get('responseExtraInfo') and type(c.get('encodedBodyLength')) is int and c['encodedBodyLength']==3559 and i.get('type')=='script' and len(frames)==1 and frames[0].get('functionName')=='init' and frames[0].get('url')==app and isinstance(frames[0].get('scriptId'),str) and bool(frames[0]['scriptId']) and type(frames[0].get('lineNumber')) is int and frames[0]['lineNumber']==270 and type(frames[0].get('columnNumber')) is int and frames[0]['columnNumber']==128 and set(i.get('stack',{}))=={'callFrames'}
def native_complete(row,anchor):
 # Network.loadingFinished has actual requestId/time, no frame/loader fields.
 # Bind it to exact real start and real response's populated IDs.
 a=row['start'];b=row.get('response');c=row.get('finished');demand(b is not None and c is not None and not any(k in row for k in ['failed','cached']) and not a.get('redirectResponse') and not a.get('redirectHasExtraInfo'),'native exactly one complete unredirected noncached lifecycle')
 demand(a['requestId']==b['requestId']==c['requestId']==row['id'] and a['frameId']==b['frameId']==anchor['frameId'] and a['loaderId']==b['loaderId']==anchor['loaderId'] and a['documentURL']==anchor['url'] and a['type']==b['type'] and a['request']['method']=='GET' and b['response']['url']==a['request']['url'] and b['response']['status']==200 and not any(b['response'].get(k) for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache']),'actual native frame/loader/document/type/status and exact request and response identity')
 times=[a['timestamp'],b['timestamp'],c['timestamp']];demand(row['startSequence']<row['responseSequence']<row['finishedSequence'] and all(absolute_clock(t) for t in times),'actual native callback event sequence and finite clocks')
 if a['request']['url'].startswith('http://'):
  t=b['response']['timing'];q=t['requestTime'];send0,send1,hs,he=(t[k] for k in ['sendStart','sendEnd','receiveHeadersStart','receiveHeadersEnd'])
  demand(all(absolute_clock(v) for v in [q,send0,send1,hs,he]) and 0<=send0<=send1<=hs<=he and times[0]<=q<=q+hs/1000<=q+he/1000<=times[2] and q+he/1000<=times[1],'actual strict native HTTP transport timing distinct from response callback generation')
  demand(b['hasExtraInfo'] is True and len(row.get('requestExtraInfo',[]))==len(row.get('responseExtraInfo',[]))==1,'actual genuine native HTTP ExtraInfo, no interception sentinel')
 else:demand((times==sorted(times) or exact_solver_blob_clock(row,anchor)) and type(b.get('hasExtraInfo')) is bool and len(row.get('requestExtraInfo',[]))==len(row.get('responseExtraInfo',[]))==int(b['hasExtraInfo']),'observed non-HTTP Blob native exact flag/paired ExtraInfo count and timestamp order')
 h=exact_header_rows(a['request']['headers'].items());z=exact_header_rows(b['response']['headers'].items());demand(not any(k in h for k in CONDITIONAL_FIELDS) and not any(k in z for k in ['content-encoding','content-range','location']),'actual native direct current docs no conditional/redirect')
 for x in row.get('requestExtraInfo',[]):demand(x['requestId']==row['id'] and not any(k in CONDITIONAL_FIELDS for k in exact_header_rows(x['headers'].items())),'actual extra native direct request')
 for x in row.get('responseExtraInfo',[]):
  zz=exact_header_rows(x['headers'].items());demand(x['requestId']==row['id'] and x['statusCode']==200 and not any(k in zz for k in ['content-encoding','content-range','location']) and all(zz.get(k)==z.get(k) for k in ['content-type','content-length','cache-control']),'actual extra native response headers agree')
 return h,z
def exact_typed_witness(a,b):
 return type(a) is type(b) and (all(k in b and exact_typed_witness(v,b[k]) for k,v in a.items()) and set(a)==set(b) if isinstance(a,dict) else len(a)==len(b) and all(exact_typed_witness(x,y) for x,y in zip(a,b)) if isinstance(a,list) else a==b)
def verify_blob_response(base,r,objects):
 u=r['url'];demand(u in objects and u.startswith('blob:'+base+'/'),'observed same-origin Blob URL only')
 key,o=objects[u];kind=r['resourceType'];demand((r['page'],r['document'])==key and (r['bytes'],r['sha256'])==(o['size'],o['sha256']) and r['status']==200 and r['redirectedFrom']==r['redirectedTo']==[] and r['conditional']==dict.fromkeys(CONDITIONAL_FIELDS) and r['contentType']==o['type'] and r['contentEncoding'] is None and r['contentLength'] in [None,str(o['size'])] and r['location'] is None and r['contentRange'] is None,'actual native Blob URL and byte identity')
 demand((kind=='script')==(o['type']=='text/javascript') and (kind=='script' or kind in ['other','document']),'exact module script only, native export separate')
def validate_module_blob(base,o,row,source,appSource,native):
 import re
 demand(o['origin']==base and re.fullmatch(re.escape('blob:'+base+'/')+r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',o['url']) and o['type']=='text/javascript' and (o['size'],o['observedBytes'],o['sha256'])==(3559,3559,MODULE_SHA),'exact original solver module Blob bytes/type/same origin')
 demand(type(o['createdAt']) in (int,float) and absolute_clock(o['createdAt']) and absolute_clock(o['revokedAt']) and source['path']==MODULE_PATH and source['sha256']==MODULE_SHA and source['returnedSameObject'] is True and len(source['appDigests'])==1 and source['appDigests'][0]['hash']==MODULE_SHA and source['appDigests'][0]['sameBuffer'] is True and source['appDigests'][0]['delivered'] is True and source['appDigests'][0]['resolvedAt']<=o['createdAt']<=o['revokedAt'],'actual native original body digest before exact source module creation and revoke')
 app=base+ENTRY+'app.mjs?viewer-theme=1';demand(appSource['url']==app and appSource['status']==200 and appSource['sha256']==ROUTE_PINS[ENTRY+'app.mjs?viewer-theme=1'][1] and re.search(r'\bat init \('+re.escape(app)+r':271:16\)',o['stack']) is not None,'actual pinned current original source Blob creation stack')
 st=native['start'];r=native['response'];demand(st['type']==r['type']=='Script' and st['request']['url']==row['url']==o['url'] and st['initiator']['type']=='script' and r['response']['mimeType']=='text/javascript' and type(r['hasExtraInfo']) is bool and len(native.get('requestExtraInfo',[]))==len(native.get('responseExtraInfo',[]))==int(r['hasExtraInfo']),'actual native Blob Script lifecycle and observed ExtraInfo count; no invented HTTP or source header')
 frames=st['initiator'].get('stack',{}).get('callFrames',[]);demand(any(f['functionName']=='init' and f['url']==app and type(f['lineNumber']) is int and f['lineNumber']==270 and type(f.get('columnNumber')) is int and f['columnNumber']==128 for f in frames),'actual native import initiation from exact current app source line')
 demand(row['bytes']==3559 and row['sha256']==MODULE_SHA and row['resourceType']=='script' and row['contentType']=='text/javascript' and row['redirectedFrom']==row['redirectedTo']==[],'actual native module response body and MIME')
def verify_stage_source_blob(base,rec,pw):
 b=rec['blobStage'];stage=rec['rasterStage'];demand(b['documentId']==stage['documentId'] and b['origin']==base,'same current actual native document source stage')
 o=[v for v in b['objects'] if v['type']=='text/javascript'];p=[v for v in pw if v['url'].startswith('blob:') and v['resourceType']=='script'];n=[v for v in rec['pairs'] if v['http']['url'].startswith('blob:') and v['http']['resourceType']=='script']
 sources=b['sources'];valid=len(sources)==6 and all(x['path'] in NAMED_PATHS and x['sha256']==ROUTE_PINS[x['path']][1] and len(x['appDigests'])==1 and x['appDigests'][0]['hash']==x['sha256'] for x in sources)
 demand(len(o)==len(p)==len(n)==int(valid),'exact actual current solver module roster; poison/denied/held before source digest none')
 if valid:
  src=next(x for x in sources if x['path']==MODULE_PATH);apps=[x for x in pw if x['url']==base+ENTRY+'app.mjs?viewer-theme=1'];demand(len(apps)==1,'actual current original app body')
  row=n[0]['http'];native=next(x for x in rec['rawNativeRows'] if x['id']==n[0]['requestId']);demand(p[0]['url']==row['url']==o[0]['url'] and p[0]['bytes']==row['bytes']==o[0]['size'] and p[0]['sha256']==row['sha256']==o[0]['sha256'] and p[0]['resourceType']==row['resourceType']=='script','one genuine native PW/CDP module identity')
  validate_module_blob(base,o[0],p[0],src,apps[0],native)
 return len(o)
def verify_document_blobs(base,d,here,observed,downloads,used,objects):
 key=(d['page'],d['navigation']);expected=len(d['sources'])==6 and all(x['sha256']==ROUTE_PINS[x['path']][1] and len(x['appDigests'])==1 and x['appDigests'][0]['hash']==x['sha256'] for x in d['sources']);js=[]
 for o in d['objects']:
  demand(o['url'].startswith('blob:'+base+'/') and o['origin']==base and o['url'] not in objects and o['size']==o['observedBytes'] and absolute_clock(o['createdAt']) and absolute_clock(o['revokedAt']) and o['createdAt']<=o['revokedAt'] and ENTRY+'app.mjs' in o['stack'],'exact current original Blob create/revoke');objects[o['url']]=(key,o)
  if o['type']=='text/javascript':js.append(o);demand((o['size'],o['sha256'])==(3559,MODULE_SHA),'verified source only');continue
  mime={'application/json':'.json','application/octet-stream':'.utf16le'};demand(o['type'] in mime,'no unrelated Blob class')
  eligible=[i for i,r in enumerate(downloads) if i not in used and (r['page'],r['navigation'],r['bytes'],r['sha256'])==(*key,o['size'],o['sha256']) and r['name'].endswith(mime[o['type']])]
  demand(bool(eligible),'one actual exact independently matched export download');used.add(eligible[0])
 demand(len(js)==int(expected) and len([r for r in here if r['resourceType']=='script' and r['url'].startswith('blob:')])==len(js),'exact final source module count')
 for r in here:
  if r['url'].startswith('blob:'):verify_blob_response(base,r,objects)
def verify_resource_timing(base,rec,pw):
 import collections
 t=rec['resourceTiming'];stage=rec['rasterStage'];demand(t['documentId']==stage['documentId'] and t['url']==rec['anchor']['url'] and absolute_clock(t['timeOrigin']) and absolute_clock(t['observedAt']),'actual same current native performance document')
 n=t['navigation'];demand(len(n)==1 and n[0]['entryType']=='navigation' and n[0]['name']==t['url'] and type(n[0]['responseStatus']) is int and n[0]['responseStatus']==200,'one genuine current NavigationTiming entry')
 def basic(e):
  a=[e[k] for k in ['startTime','fetchStart','responseStart','responseEnd']];demand(all(absolute_clock(x) for x in a) and a==sorted(a) and a[-1]<=t['observedAt'],'actual native timing finite ordered within observation')
 basic(n[0]);http=collections.defaultdict(list)
 for r in pw:
  if r['resourceType']!='document':http[r['url']].append(r)
 for v in rec.get('optionalCDPIcon',[]):
  row=v.get('http',v);http[base+'/favicon.ico'].append({'url':base+'/favicon.ico','resourceType':'image','contentLength':'2630'})
 by=collections.Counter()
 for e in t['resources']:
  u=e['name'];demand(e['entryType']=='resource' and u in http and by[u]<len(http[u]),'each exposed actual timing matches independently observed current native request');a=http[u][by[u]];by[u]+=1;basic(e)
  if u.startswith(base+'/'):
   demand(type(e['responseStatus']) is int and e['responseStatus']==200 and type(e['encodedBodySize']) is int and type(e['decodedBodySize']) is int and type(e['transferSize']) is int and e['encodedBodySize']==e['decodedBodySize']==int(a['contentLength']) and e['transferSize']>=e['encodedBodySize'],'exact exposed native no-encoding resource sizes/status')
   if u[len(base):] in NAMED_PATHS:demand(e['initiatorType']=='fetch' and e['responseEnd']>0,'actual named native ResourceTiming fetch')
  else:demand(u.startswith('blob:'+base+'/') and a['resourceType']=='script','only observed source native Blob timing')
 required=collections.Counter(r['url'] for r in pw if r['resourceType']!='document' and r['url'].startswith(base+'/') and r['url']!=base+'/favicon.ico')
 demand(all(by[u]==count for u,count in required.items()),'every ordinary current native HTTP subresource timing; no invented icon or Blob timing')
 return sum(by.values())
def no_local_data(d,base,rec,local,pw):
 stage=rec['rasterStage'];demand(not local and not rec['localDataPNG'] and stage['calls']==[] and stage['scope']=='no station raster instrumentation; no runtime local data image expected' and stage['url']==rec['anchor']['url'] and stage['origin']==base and absolute_clock(stage['snapshotAt']),'no unobserved or unsupported native inline local data class')
 return 0
def native_pw_frame(r,es):
 fields=['frameId','mainFrame','documentURL','previousDocumentURL','frameURLAtRequest','frameName','navigationRequest','mainNavigation']
 demand(r['mainFrame'] and r['fromServiceWorker'] is False and r['responseURL']==r['url'] and r['documentURL'] and r['frameId'] and len(es)==4,'actual native main frame and current document')
 for e in es:
  v=e['frameAtEvent'];demand(all(e[k]==r[k] for k in fields) and v['id']==r['frameId'] and v['sameRequestFrame'] and v['mainFrame'] and v['name']==r['frameName'],'actual same native Request.frame object identity at each stage')
 demand(es[0]['frameAtEvent']['url']==r['frameURLAtRequest'] and es[1]['responseURL']==r['url'] and es[1]['fromServiceWorker'] is False and es[2]['frameAtEvent']['url']==es[3]['frameAtEvent']['url']==r['documentURL'],'native exact frame URL on response and finish')
 if r['navigationRequest']:demand(r['mainNavigation'] and r['url']==r['documentURL'] and all(e['frameAtEvent']['url'] in [r['previousDocumentURL'],r['documentURL']] for e in es[:2]),'actual main navigation previous/new URL')
 else:demand(not r['mainNavigation'] and all(e['frameAtEvent']['url']==r['documentURL'] for e in es),'all subresources native current URL at every stage')
def full_native_document(d,base,r,raw,es,rs,prov,case,poisons,body_cache):
 import collections
 anchor=r['anchor'];frame=r['frameTree']['frameTree']['frame'];key=(r['page'],r['document']);prefix=r['cdpPrefix'];pwPrefix=r['pwPrefix']
 demand(0<prefix<=len(raw) and 0<pwPrefix<=len(es) and absolute_clock(r['capturedAt']) and r['capturedAt']>=max(raw[prefix-1]['observedAt'],es[pwPrefix-1]['at']) and not frame.get('parentId') and anchor=={'frameId':frame['id'],'loaderId':frame['loaderId'],'url':frame['url']} and frame['url'] in [base+ENTRY,base+SINK] and r['actualPWFrameURL']==frame['url'],'actual Page.getFrameTree committed main current document witness')
 data=reconstruct_native(raw[:prefix],base,key[0],anchor['frameId']);m=data['main'][str(key[1])];demand(data['document']==key[1] and m==r['main'] and m['commit']['record']['frame']['loaderId']==anchor['loaderId'] and m['commit']['record']['frame']['url']==anchor['url'] and m['start']['type']=='Document' and m['startSequence']<m['commit']['sequence']<m['finishedSequence'],'actual raw Page.frameNavigated main Document commit matching current anchor')
 current={a['id']:a for a in data['allRows'].values() if a['document']==key[1]}
 pp=[x for x in es[:pwPrefix] if x['event']=='metadata-read' and (x['page'],x['document'])==key];ids=[x['id'] for x in pp];demand(len(ids)==len(set(ids)),'native PW unique complete metadata prior to stage')
 actual_ids=[x['id'] for x in es[:pwPrefix] if x['event']=='request' and (x['page'],x['document'])==key];demand(set(ids)==set(actual_ids) and len(ids)==len(actual_ids),'all actually observed current PW requests complete at exact stage')
 pw=[x for x in rs if x['requestId'] in ids];demand(len(pw)==len(ids) and all(x['frameId']==r['actualPWFrame'] and x['mainFrame'] and x['documentURL']==r['actualPWFrameURL'] and x['document']==key[1] and x['page']==key[0] for x in pw),'actual independent PW same document frame identity')
 demand(len([x for x in pw if x['navigationRequest']])==1 and next(x for x in pw if x['navigationRequest'])['url']==anchor['url'],'one actual PW Document in this stage')
 for x in pw:exact_retained(d,x['bodyFile'],x['bytes'],x['sha256'])
 def tuple_for(x):
  actual=(x['bytes'],x['sha256']);path=x['url'][len(base):]
  if path==ORBIT and actual==ORBIT_DECODED:actual=ORBIT_RAW
  return [x['url'],'GET',x['resourceType'],x['status'],*actual,x['contentType'],x['contentLength'],x['contentEncoding'],x['contentRange'],x['location'],x['cacheControl'],[x['conditional'][k] for k in ('if-match','if-none-match','if-modified-since','if-unmodified-since','if-range','range')]]
 designated=[x for x in poisons if (x['page'],x['document'])==key];demand(len(designated)==(1 if case=='integrity' else 0),'exact designated one local poison document')
 seen=set();paired=[]
 for v,optional in [(x,False) for x in r['pairs']]+[(x,True) for x in r['optionalCDPIcon']]:
  rid=v['requestId'];demand(rid in current and rid not in seen,'every individual actual CDP request once');seen.add(rid);n=current[rid];h,z=native_complete(n,anchor)
  demand((v['startSequence'],v['responseSequence'],v['finishedSequence'])==(n['startSequence'],n['responseSequence'],n['finishedSequence']),'exact retained raw lifecycle event sequence')
  b=v['actualBody'];cacheKey=(key[0],rid);demand(b['bodyFile']=='native-bodies/'+b['sha256']+'.bin' and n['finishedSequence']<=b['readAfterCdpPrefix']<=b['readCompletedCdpPrefix']<=prefix and absolute_clock(b['readCompletedAt']) and r['capturedAt']>=b['readCompletedAt']>=raw[n['finishedSequence']-1]['observedAt'] and type(b['base64Encoded']) is bool,'actual CDP native getResponseBody after actual finish and before this raw stage')
  demand(body_cache.setdefault(cacheKey,b)==b,'subsequent evidence reuses exact original observed CDP body');original=exact_retained(d,b['bodyFile'],b['bytes'],b['sha256'])
  st=n['start'];rr=n['response']['response'];u=st['request']['url'];path=u[len(base):];mime=z.get('content-type');kind=st['type'].lower();want={'url':u,'resourceType':kind,'status':rr['status'],'bytes':len(original),'sha256':SHA(original),'contentType':mime,'contentLength':z.get('content-length'),'contentEncoding':z.get('content-encoding'),'contentRange':z.get('content-range'),'location':z.get('location'),'cacheControl':z.get('cache-control'),'conditional':{k:h.get(k) for k in CONDITIONAL_FIELDS},'redirectedFrom':[],'redirectedTo':[],'requestHeaders':h,'responseHeaders':z}
  if path==ORBIT and (len(original),SHA(original))==ORBIT_DECODED:want['orbitRawCounterpart']=v['http'].get('orbitRawCounterpart')
  demand(v['http']==want,'independent raw CDP response and actual body exact typed receipt')
  if u.startswith(base+'/'):
   typed_receipt(base,path,want,prov,case=='integrity');demand(rr['mimeType'].lower()==mime.split(';')[0],'actual native declared typed response MIME')
   if path in NAMED_PATHS:
    expect=TAMPER_PINS[path] if designated and designated[0]['path']==path else ROUTE_PINS[path][1];demand(SHA(original)==expect,'exact desired source poison confined to designated current document')
  else:demand(u.startswith('blob:'+base+'/') and kind in ['script','other'],'only same-origin actual registered Blob')
  t=tuple_for(want);demand(v['typedTuple']==t,'independent raw typed native body tuple')
  if optional:demand(path=='/favicon.ico' and kind=='other' and st['initiator']['type']=='other' and mime=='image/x-icon' and (len(original),SHA(original))==tuple(ROUTE_PINS[path]) and not any(x['url']==u for x in pw) and v['optionalNativeHeaders']==independent_optional_icon(n,anchor),'only actually observed exact current native CDP-only automatic icon, no PW attribution')
  else:paired.append(v)
 local={k:v for k,v in current.items() if v['start']['request']['url'].startswith('data:image/png;base64,')};demand(not seen&set(local),'no local data native HTTP/body attribution');no_local_data(d,base,r,local,pw);seen|=set(local);demand(r['rawNativeRows']==list(current.values()),'actual exact raw current native row roster');verify_resource_timing(base,r,pw);verify_stage_source_blob(base,r,pw)
 demand(seen==set(current) and len(r['optionalCDPIcon'])<=1,'complete actual current CDP raw request coverage')
 j=lambda x:json.dumps(x,separators=(',',':'));wp=[tuple_for(x) for x in pw];cp=[x['typedTuple'] for x in paired];demand(collections.Counter(map(j,wp))==collections.Counter(map(j,cp)),'complete independent current-doc typed CDP/PW multiset, no arbitrary cross-namespace pairing')
 # Each class records *all* equivalent observed identities, not fictitious
 # per-ID equivalences when a tuple is indistinguishable.
 classes=[{'typedTuple':t,'cdpIDs':[x['requestId'] for x in paired if x['typedTuple']==t],'playwrightIDs':[x['requestId'] for x in pw if tuple_for(x)==t]} for t in sorted({j(x):x for x in wp}.values())];demand(r['typedClasses']==classes,'actual full native distinct identifier multiset')
 return data
def independent_document_roster(d,base,raw,receipts,cdp,es,rs,prov,case,poisons):
 demand(all(type(x['sequence']) is int for x in raw) and [x['sequence'] for x in raw]==list(range(1,len(raw)+1)) and all(absolute_clock(x['observedAt']) for x in raw) and all(a['observedAt']<=b['observedAt'] for a,b in zip(raw,raw[1:])),'complete duplicate-preserving raw native event sequence')
 keys=[(r['page'],r['document'],r['label']) for r in receipts];demand(len(keys)==len(set(keys)),'unique actual native document-stage receipts')
 finals=[r for r in receipts if r['label'] in ['final','final-sink']];fkeys={(r['page'],r['document']) for r in finals};demand(fkeys=={(x['page'],x['document']) for x in rs} and len(fkeys)==len(finals) and {r['page'] for r in raw}==set(cdp),'all exact final native current document receipts')
 by={};cache={};rasterStages={};documentIDs={}
 for r in receipts:
  key=(r['page'],r['document'],r['label']);by[key]=full_native_document(d,base,r,raw,es,rs,prov,case,poisons,cache)
  stage=r['rasterStage'];k=key[:2];demand(documentIDs.setdefault(stage['documentId'],k)==k,'unique actual source Document ID');previous=rasterStages.get(k);demand(previous is None or stage['documentId']==previous['documentId'] and stage['snapshotAt']>=previous['snapshotAt'] and all(stage[k]>=previous[k] for k in ['reads','writes','storageEvents','draws']),'same monotonic original passive counters across current native document stages');rasterStages[k]=stage

 for pid in set(cdp):
  ff=[r for r in finals if r['page']==pid];frames={r['anchor']['frameId'] for r in ff};demand(len(frames)==1,'one actual main frame object across page navigations');data=reconstruct_native(raw,base,pid,next(iter(frames)));demand(data==cdp[pid] and {str(r['document']) for r in ff}==set(data['main']),'independent raw final main commits and full original CDP roster')
  seen=set()
  for r in ff:
   ids={x['id'] for x in data['allRows'].values() if x['document']==r['document']};demand(ids=={x['requestId'] for x in r['pairs']+r['optionalCDPIcon']+r['localDataPNG']} and not ids&seen,'no omitted late native source or overlapping documents');seen|=ids
  demand(seen==set(data['allRows']),'no orphan/foreign CDP network event outside committed observed final document')
 summary={'documents':len(finals),'receipts':len(receipts),'rawEvents':len(raw),'optionalCDPIcons':sum(len(x['optionalCDPIcon']) for x in finals),'localDataPNG':sum(len(x['localDataPNG']) for x in finals)}
 return by,summary
def native_receipt(d,base,receipt,prov,cdp,rs,case):
 import collections,re
 q=receipt['observed'];key=(receipt['page'],receipt['document']);demand(q['documentId']==receipt['documentId'],'distinct exact current document')
 net=cdp[key[0]];main=net['main'][str(key[1])];demand(receipt['main']==main and main['start']['type']=='Document' and main['start']['request']['url']==base+'/equipment-prototypes/11-06/current/' and receipt['loaderId']==main['start']['loaderId'] and receipt['frameId']==main['start']['frameId'] and net['loaders'][receipt['loaderId']]==key[1],'actual recorded main frame/loader/current document')
 originals={k:v for k,v in net['rows'].items() if v['document']==key[1]};pw=[r for r in rs if (r['page'],r['document'])==key and r['url'] in [base+x for x in NAMED_PATHS]]
 names=sorted(v['path'] for v in q['sources']);demand(names==receipt['namedPaths'] and names in [[],sorted(NAMED_PATHS)] and len(receipt['matched'])==len(originals)==len(pw)==len(names) and receipt['playwright']==pw and len(set(names))==len(names),'independently exact named per-document native multiset')
 def pos(st):return {(u,int(l)-1,int(c)-1) for u,l,c in re.findall(r'(https?://[^\s()]+?):(\d+):(\d+)',st)}
 def frames(st):
  out=set()
  while st:
   out.update((f['url'],f['lineNumber'],f['columnNumber']) for f in st.get('callFrames',[]) if f.get('url'));st=st.get('parent')
  return out
 def typed_pw(r):return [r['url'],'GET',r['resourceType'],r['status'],r['bytes'],r['sha256'],r['bodyFile'],r['contentType'],r['contentLength'],r['contentEncoding'],r['contentRange'],r['location'],r['cacheControl'],[r['conditional'][k] for k in ('if-match','if-none-match','if-modified-since','if-unmodified-since','if-range','range')]]
 used=set();tuples=[];sources={x['path']:x for x in q['sources']}
 for r in receipt['matched']:
  x=r['source'];n=r['native'];e=n['start'];resp=n['response']['response'];path=x['path'];pin=prov['routes'][path];mime=type_rule(path)[0]
  demand(sources[path]==x and n==originals[n['id']] and n['id'] not in used and n['page']==key[0] and n['document']==key[1] and e['loaderId']==receipt['loaderId'] and e['frameId']==receipt['frameId'] and e['request']['method']=='GET' and e['type']=='Fetch' and e['request']['url']==x['url']==base+path and not n.get('redirects') and not n.get('failed') and n['finished']['requestId']==n['response']['requestId']==e['requestId']==n['id'],'actual individual named source native frame/loader/fetch/no redirect or failure')
  used.add(n['id']);overlap={v for v in pos(x['stack']) if v[0]!=base+'/equipment-prototypes/11-06/current/'}&frames(e['initiator'].get('stack',{}));demand({tuple(v) for v in r['overlap']}==overlap and any(v[0]==base+'/equipment-prototypes/11-06/current/session.mjs' for v in overlap),'independent actual native JS initiating source stack')
  h=exact_header_rows(e['request']['headers'].items());z=exact_header_rows(resp['headers'].items());demand(r['requestHeaders']==h and r['responseHeaders']==z and not any(k in h for k in CONDITIONAL_FIELDS) and not any(k in z for k in ['content-encoding','content-range','location']) and z['content-type'].lower()==mime and z['content-length']==str(pin['bytes']) and z['cache-control']=='no-store' and resp['url']==base+path and resp['status']==200 and n['response']['type']=='Fetch' and resp['mimeType'].lower()==mime.split(';')[0] and not any(resp.get(k) for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache']),'actual native independent complete response metadata')
  for a in n.get('requestExtraInfo',[]):demand(a['requestId']==n['id'] and not any(k.lower() in CONDITIONAL_FIELDS for k in a['headers']),'native observed extra request headers')
  for a in n.get('responseExtraInfo',[]):demand(a['requestId']==n['id'] and a['statusCode']==200 and not any(k.lower() in ['content-encoding','content-range','location'] for k in a['headers']),'native observed extra response no hidden conditional')
  want=pin['sha256'];actual=x['sha256']
  demand(actual==want or case=='integrity' and actual==TAMPER_PINS.get(path),'exact source or specific poison hash')
  demand(r['bytes']==x['bytes']==pin['bytes'] and r['sha256']==actual and isinstance(r['cdpBodyBase64'],bool) and r['bodyFile']=='native-bodies/'+actual+'.bin','exact native body identity')
  exact_retained(d,r['bodyFile'],r['bytes'],actual)
  y=x['response'];demand(x['fetchCalls']==x['bodyCalls']==x['qaDigestCalls']==1 and x['sameResponse'] and x['argsLength']==0 and x['nativeArrayBuffer'] and x['bodyUsedAfter'] and y['instance'] and y['url']==base+path and y['status']==200 and y['type']=='basic' and y['ok'] and not y['redirected'] and not y['bodyUsedBefore'] and y['contentType']==mime and y['contentLength']==str(pin['bytes']) and y['contentEncoding'] is None and y['cacheControl']=='no-store','exact one actual original Response/arrayBuffer and separately observed native digest')
  t=[x['requestAt'],y['fetchResolvedAt'],x['bodyCalledAt'],x['nativeResolvedAt'],x['qaDigestAt']];demand(t==sorted(t) and all(absolute_clock(z) for z in t),'actual native ordered source lifecycle')
  if x['returnedSameObject']:demand(x['returnedAt']>=x['qaDigestAt'],'same actual native buffer returned')
  else:demand(receipt['held'] and path==MODULE_PATH and x['originalResultHeld'] and not x['appDigests'],'actual deliberately held original native source buffer')
  demand(len(x['appDigests'])<=1 and all(z['sameBuffer'] and z['delivered'] and z['algorithm']=='SHA-256' and z['hash']==actual and x['returnedAt']<=z['at']<=z['resolvedAt'] for z in x['appDigests']),'actual application digest only of exact delivered native buffer')
  t=[x['url'],'GET','fetch',200,r['bytes'],actual,r['bodyFile'],mime,str(pin['bytes']),None,None,None,'no-store',[None]*6];demand(r['typedTuple']==t,'independently reconstructed native typed CDP tuple');tuples.append(t)
 demand(used==set(originals),'all named native CDP IDs')
 for r in pw:
  typed_receipt(base,r['url'][len(base):],r,prov,case=='integrity');exact_retained(d,r['bodyFile'],r['bytes'],r['sha256'])
 pp=[typed_pw(r) for r in pw];k=lambda r:json.dumps(r,separators=(',',':'));demand(collections.Counter(map(k,tuples))==collections.Counter(map(k,pp)),'independent named PW/CDP exact typed receipt multiset')
 classes=[{'typedTuple':t,'cdpIDs':[r['native']['id'] for r in receipt['matched'] if r['typedTuple']==t],'playwrightIDs':[r['requestId'] for r in pw if typed_pw(r)==t]} for t in sorted(tuples)]
 demand(receipt['typedEquivalentClasses']==classes,'exact independently paired native transport identifiers')
def verify_server_fixtures(base,case,rows,poisons,rs,independent,sink):
 # Independently correlate actual original server stream with native HTTP
 # request/response ExtraInfo, current document and exact browser body bytes.
 def same_native(s,page,document,path):
  candidates=[x for x in rs if (x['page'],x['document'],x['url'])==(page,document,base+path)]
  demand(len(candidates)==1,'exact one real native browser request per fixture document');r=candidates[0]
  native=[v for v in independent[page]['allRows'].values() if v['document']==document and v['start']['request']['url']==base+path]
  demand(len(native)==1,'exact one real native CDP request per fixture document');n=native[0]
  extra=exact_header_rows(n['requestExtraInfo'][0]['headers'].items())
  demand(s['requestHeaders']==extra and n['response']['hasExtraInfo'] is True and r['status']==s['status']==200 and r['sha256']==s['sha256'] and r['bytes']==s['bytes'] and r['contentType']==s['contentType'] and r['contentLength']==s['contentLength'] and r['cacheControl']==s['cacheControl'],'real native HTTP fixture request headers/body/status/direct stream exact')
 def stream(s):
  demand(s['method']=='GET' and s['status']==200 and s['cacheControl']=='no-store' and s['contentLength']==str(s['bytes']) and s['written']==s['bytes'] and s['finished'] is True and s['scope']=='actual loopback HTTP handler; no Playwright routing or published filesystem mutation' and not any(k in s['requestHeaders'] for k in CONDITIONAL_FIELDS),'actual exact complete local HTTP stream, no conditional or interception')
 if case=='integrity':
  demand(len(rows)==len(poisons)==2 and len({(s['page'],s['document'],s['path']) for s in rows})==2,'two unique designated actual origin streams')
  for t in poisons:
   s=t['serverReceipt'];stream(s);demand(s in rows and t['scope']=='separate explicit unmodified loopback HTTP origin before arming; not a product source request' and s['kind']=='one designated native HTTP poison' and (s['page'],s['document'],s['path'])==(t['page'],t['document'],t['path']) and s['sha256']==t['poisonSHA']==TAMPER_PINS[t['path']] and s['bytes']==t['poisonBytes'] and s['contentType']==type_rule(t['path'])[0] and s['requestHeaders'].get('referer')==base+ENTRY,'one actual designated stream original exact one-byte poison and same document')
   same_native(s,t['page'],t['document'],t['path'])
 elif case in ['early','lifecycle']:
  actual=[x for x in rs if x['url']==base+SINK];demand(len(rows)==len(actual) and len(rows)==(1 if case=='early' else 2),'exact genuine QA sink stream count')
  # Requests are sequential exact fixture navigations. Independently demand
  # the complete native matching request headers/body, without claiming ID equivalence.
  remaining=list(actual)
  for s in rows:
   stream(s);demand(s['path']==SINK and s['kind']=='exact QA-owned native HTTP navigation destination' and (s['bytes'],s['sha256'])==(len(sink),SHA(sink)) and s['contentType']==type_rule(SINK)[0] and 'page' not in s and 'document' not in s,'exact preserved synthetic sink bytes served by genuine HTTP')
   matches=[]
   for r in remaining:
    n=[v for v in independent[r['page']]['allRows'].values() if v['document']==r['document'] and v['start']['request']['url']==base+SINK]
    demand(len(n)==1,'one committed native sink request')
    if exact_header_rows(n[0]['requestExtraInfo'][0]['headers'].items())==s['requestHeaders']:matches.append(r)
   demand(bool(matches),'actual matching exact native sink header multiset');r=matches[0];same_native(s,r['page'],r['document'],SINK);remaining.remove(r)
  demand(not remaining,'all native sink streams accounted')
 else:demand(not rows,'no QA-owned HTTP response fixture in ordinary case')
def verify_icon_streams(base,case,streams,nativeDocs,cdp,groups=None):
 import collections
 def key(h):return tuple(sorted(h.items()))
 actual=[]
 for s in streams:
  h=exact_header_rows(s['requestHeadersRaw']);demand(h==s['requestHeaders'] and s['path']=='/favicon.ico' and s['method']=='GET' and s['status']==200 and s['contentType']=='image/x-icon' and s['cacheControl']=='no-store' and s['contentLength']=='2630' and (s['bytes'],s['sha256'])==tuple(ROUTE_PINS['/favicon.ico']) and s['written']==s['bytes'] and s['finished'] is True and absolute_clock(s['issuedAt']) and absolute_clock(s['finishedAt']) and s['issuedAt']<=s['finishedAt'] and not any(k in h for k in CONDITIONAL_FIELDS) and s['scope']=='actual original immutable favicon server stream; no browser namespace ID or automatic classification asserted by server','actual exact completed pinned native/independent icon server stream')
  actual.append(h)
 direct=[h for h in actual if h.get('x-bts-qa-icon-probe')=='independent-integrity-probe'];demand(len(direct)==(2 if case=='integrity' else 0) and all(not any(k in h for k in ['referer','sec-fetch-dest','sec-fetch-mode','sec-fetch-site']) for h in direct),'only two explicitly separate integrity direct probes, never browser automatic attribution')
 browser=[h for h in actual if 'x-bts-qa-icon-probe' not in h];demand(len(browser)+len(direct)==len(actual),'no unrecognized probe class')
 expected=[]
 for r in [x for x in nativeDocs if x['label'] in ['final','final-sink']]:
  for p in r['pairs']+r['optionalCDPIcon']:
   if p['http']['url']!=base+'/favicon.ico':continue
   n=cdp[r['page']]['allRows'][p['requestId']];demand(n['document']==r['document'] and n['start']['documentURL']==r['anchor']['url'] and n['response']['hasExtraInfo'] is True and len(n['requestExtraInfo'])==1,'actual own current native icon HTTP lifecycle')
   extra=exact_header_rows(n['requestExtraInfo'][0]['headers'].items());demand('x-bts-qa-icon-probe' not in extra,'native request not direct probe');expected.append(extra)
   if p in r['optionalCDPIcon']:demand(p['optionalNativeHeaders']==independent_optional_icon(n,r['anchor']),'same raw owning current optional native icon')
 demand(collections.Counter(map(key,browser))==collections.Counter(map(key,expected)),'complete actual native icon and independent genuine server stream header/body multiset, no fabricated PW, unobserved optional means no browser stream')
 if groups is not None and case=='integrity':
  for name in ['sciencedesk-sdpm7590.glb','solver.mjs']:demand(groups['independent-icon-'+name]['receipt']['probeHeader']=='independent-integrity-probe','explicit separate probe receipt class')
 return {'nativeIconStreams':len(browser),'directIndependentProbes':len(direct)}
def independent_host_actions(d,case,groups,nativeDocs,named,raw,events):
 rows=read(d/'host-actions.json');scalar_tree(rows);expect={}
 if case=='lifecycle':
  for k,g in [('False','genuine-pagehide-established-writer'),('True','genuine-pagehide-delayed-native-offer')]:
   z=groups[g];expect['lifecycle-pagehide-'+k]=('final',z['hostNavigation'],{'receipt':z['receipt'],'successor':z['successor']},z['receipt']['documentId'],True,True)
 if case=='early':
  for stage in ['source','font-load','font-ready']:
   for kind in ['roundtrip','clear','clear-then-restore','inert']:
    z=groups['early-'+stage+'-'+kind];pre='before-peer-'+stage+'-'+kind;docid=z['peer']['documentId']
    if kind=='inert':
     for q in z['peer']['inertStages']:expect['early-'+stage+'-inert-'+q['action']['name']]=(pre,q['action'],q['observed'],docid,False,False)
    else:
     expect['early-'+stage+'-'+kind]=(pre,z['peer'],z['rows'],docid,False,False)
     expect['early-reentry-'+stage+'-'+kind]=('final',z['hostNavigation'],z['reentry'],docid,True,False)
    # release observation was actually captured before the later screenshot/cover
    proof={k:v for k,v in z['passive'].items() if k!='cover'}
    expect['early-release-'+stage+'-'+kind]=(pre,None,proof,docid,False,False)
  z=groups['early-genuine-pagehide'];expect['early-genuine-pagehide']=('final',z['hostNavigation'],{'receipt':z['receipt'],'successor':z['successor']},z['receipt']['documentId'],True,True)
 if case=='startup':
  for stage,k in [('source','silent-change'),('font-load','silent-change'),('font-ready','silent-change'),('source','read-denied')]:
   z=groups['startup-'+stage+'-'+k];expect['startup-'+stage+'-'+k]=('before-peer-'+stage+'-startup-'+k,z['peer'],z['after'],z['before']['documentId'],False,False)
  z=groups['startup-deferred-native-lease-drift'];expect['startup-deferred-native-lease-drift']=('before-peer-native-lease',z['peer'],z['after'],z['before']['documentId'],False,False)
 demand(len(rows)==len(expect) and {r['action'] for r in rows}==set(expect),'exact complete host action roster, no missing/fake/duplicate native issue/observation')
 H=lambda x:SHA(json.dumps(x,ensure_ascii=True,sort_keys=True,separators=(',',':')).encode())
 for r in rows:
  stage,result,obs,docid,moved,sink=expect[r['action']];key=(r['page'],r['document'],stage);f=[x for x in nativeDocs if (x['page'],x['document'],x['label'])==key];n=[x for x in named if (x['page'],x['document'],x['label'])==key]
  demand(len(f)==len(n)==1 and r['preStage']==stage and n[0]['documentId']==r['documentId']==docid and f[0]['anchor']==r['anchor'] and r['cdpPrefix']==f[0]['cdpPrefix'] and r['pwPrefix']==f[0]['pwPrefix'] and r['fullCapturedAt']==f[0]['capturedAt'] and r['namedCapturedAt']==n[0]['capturedAt'] and r['bodyIDs']==sorted(x['requestId'] for x in f[0]['pairs']+f[0]['optionalCDPIcon']) and r['localDataIDs']==sorted(x['requestId'] for x in f[0]['localDataPNG']),'actual exact current doc/loader/body and separate local data preaction certificate')
  cp,pp=r['issueCDPPrefix'],r['issuePWPrefix'];f0=r['issueFrame'];demand(type(cp) is int and type(pp) is int and f[0]['cdpPrefix']<=cp<=len(raw) and f[0]['pwPrefix']<=pp<=len(events) and not f0.get('parentId') and r['anchor']=={'frameId':f0['id'],'loaderId':f0['loaderId'],'url':f0['url']} and raw[cp-1]['observedAt']<=r['issuedAt'] and events[pp-1]['at']<=r['issuedAt'] and (cp==len(raw) or raw[cp]['observedAt']>=r['issuedAt']) and (pp==len(events) or events[pp]['at']>=r['issuedAt']),'actual host preissue raw native observation prefixes and current Page frame metadata')
  current=reconstruct_native(raw[:cp],r['anchor']['url'].split('/equipment-prototypes/')[0],r['page'],r['anchor']['frameId']);currentRows={x['id']:x for x in current['allRows'].values() if x['document']==r['document']};bodyIDs=r['bodyIDs'];localIDs=r['localDataIDs']
  demand(current['document']==r['document'] and current['main'][str(r['document'])]['start']['loaderId']==r['anchor']['loaderId'] and all(type(a) is list and all(type(k) is str and k for k in a) and len(a)==len(set(a)) for a in [bodyIDs,localIDs]) and not set(bodyIDs)&set(localIDs) and set(currentRows)==set(bodyIDs)|set(localIDs) and set(localIDs)=={k for k,x in currentRows.items() if x['start']['request']['url'].startswith('data:image/png;base64,')},'no unproven current native request before genuine action, independently disjoint true body versus local data')
  demand(not localIDs and not f[0]['localDataPNG'],'no local source data roster in this station')
  pwstart={x['id'] for x in events[:pp] if x['page']==r['page'] and x['document']==r['document'] and x['event']=='request'};pwend={x['id'] for x in events[:pp] if x['page']==r['page'] and x['document']==r['document'] and x['event']=='metadata-read'};demand(pwstart==pwend=={i for c in f[0]['typedClasses'] for i in c['playwrightIDs']},'all actual current PW native body receipts before genuine host action')
  times=[r['fullCapturedAt'],r['namedCapturedAt'],r['issuedAt'],r['returnedAt'],r['observedAt'],r['observedDocumentAt']];demand(all(absolute_clock(t) for t in times) and times==sorted(times) and times[1]<times[2] and times[2]<times[3]<=times[4] and r['resultSHA']==H(result) and r['observationSHA']==H(obs),'actual host issue before original call, host return and actual observed receipt, exact source receipts not fabricated')
  a=r['observedDocument'];demand(a['page']==r['page'],'actual same native page during action')
  if moved:
   demand(a['document']==r['document']+1 and a['documentId']!=docid and a['anchor']['frameId']==r['anchor']['frameId'] and a['anchor']['loaderId']!=r['anchor']['loaderId'] and a['anchor']['url'].endswith(SINK if sink else ENTRY),'true successive main document/current loader after genuine departure or reload');nxt=[x for x in nativeDocs if (x['page'],x['document'],x['label'])==(a['page'],a['document'],'final-sink' if sink else 'final')];demand(len(nxt)==1 and nxt[0]['anchor']==a['anchor'] and nxt[0]['capturedAt']>=r['observedDocumentAt'],'actual subsequent complete successor native document')
   commit=nxt[0]['main']['commit']['observedAt'];demand(result=={'url':a['anchor']['url'],'status':200,'resourceType':'document','isNavigationRequest':True,'fromServiceWorker':False} and r['issuedAt']<=commit<=r['observedDocumentAt'],'actual native main commit observer within real issued action and successor native observation; PW return and CDP callback delivery distinct')
   if not sink:demand(a['documentId']==obs['documentId'],'actual reentry UUID exact')
  else:demand(a=={'page':r['page'],'document':r['document'],'documentId':docid,'anchor':r['anchor']},'same native document current authority action, no alternate loader')
 for p in {r['page'] for r in rows}:
  rr=[r for r in rows if r['page']==p];demand(all(a['observedDocumentAt']<=b['issuedAt'] for a,b in zip(rr,rr[1:])),'host actual existing actions in observed sequence, no overlap or rewrite')
 return len(rows)
def provenance(d,res,case):
 base=res['url'].split('/equipment-prototypes/')[0];prov=read(d/'provenance.json');routes=prov['routes'];rs=read(d/'responses.json');docs=read(d/'blob-provenance.json');es=read(d/'early-request-lifecycle.json');downloads=read(d/'download-receipts.json');actual=read(d/'verified-provenance.json');named=read(d/'named-source-native-receipts.json');cdp=read(d/'native-cdp-network.json');poisons=read(d/'tamper-origin.json');nativeDocs=read(d/'native-document-receipts.json');bodyReceipts=read(d/'native-cdp-body-receipts.json');demand(not read(d/'pw-frame-faults.json'),'actual native Request.frame unavailable or changed must fail, not inferred');rawCDP=[json.loads(v) for v in (d/'native-cdp-events.jsonl').read_text().splitlines()]
 demand(prov['published']['htmlSHA']!=prov['published']['htmlSourceSHA'] and prov['published']['vendorSHA']!=prov['published']['vendorSourceSHA'],'actual standard transformed not raw')
 for path,pin in ROUTE_PINS.items():
  v=routes[path];demand(v['sourceSHA']==pin[1] and (v['sourceEqual'] and (v['bytes'],v['sha256'])==tuple(pin) if path not in TRANSFORM else not v['sourceEqual'] and v['sha256']!=pin[1]),'exact independently pinned raw source '+path)
 demand(set(routes)==set(ROUTE_PINS)|{'/qa-lifecycle-sink.html'},'no arbitrary route allowance');independent_technical_css(d,prov)
 for path,v in routes.items():
  mime,types=type_rule(path);demand(v['contentType']==mime and v['resourceTypes']==types,'truthful exact typed registry')
 expected_sink=b'<!doctype html><title>Local QA navigation destination</title>'+ (b'' if case=='early' else b'<p>Independent local QA destination</p>');demand((routes['/qa-lifecycle-sink.html']['bytes'],routes['/qa-lifecycle-sink.html']['sha256'])==(len(expected_sink),SHA(expected_sink)) and prov['tamper']==TAMPER_PINS and set(prov['mandatory'])==set(MANDATORY),'exact mandatory/poison/QA sink route registry')
 for obj in [rs,docs,es,downloads,named,cdp,poisons,nativeDocs,rawCDP,bodyReceipts]:scalar_tree(obj)
 by={};rr={}
 for e in es:by.setdefault(e['id'],[]).append(e)
 for r in rs:
  k=r['requestId'];demand(k not in rr,'duplicate HTTP response');rr[k]=r
 demand(set(rr)==set(by) and all(absolute_clock(x['at']) for x in es) and all(a['at']<=b['at'] for a,b in zip(es,es[1:])),'native exact request IDs/lifecycle')
 for k,seq in by.items():
  r=rr[k];f=seq[0];demand([e['event'] for e in seq]==['request','response','finished','metadata-read'] and f['method']=='GET' and all(e['url']==r['url'] and e['page']==r['page'] and e['document']==r['document'] and e['resourceType']==r['resourceType'] for e in seq) and seq[1]['status']==r['status']==200,'genuine native response, finished, body sequence')
  demand(seq[-1]['receipt']=={a:b for a,b in r.items() if a not in ['page','url','resourceType','requestId','document']} and not any(x in r for x in ['bodyError','headerError','failure']),'complete exact native body metadata')
  native_pw_frame(r,seq);exact_retained(d,r['bodyFile'],r['bytes'],r['sha256'])
  if r['url'].startswith(base+'/'):typed_receipt(base,r['url'][len(base):],r,prov,case=='integrity')
  else:demand(r['url'].startswith('blob:'+base+'/'),'foreign response')
 independent,roster=independent_document_roster(d,base,rawCDP,nativeDocs,cdp,es,rs,prov,case,poisons);demand(roster==read(d/'verified-native-document-roster.json'),'independent full original native document roster union')
 groups={x['group']:x for x in read(d/'groups.json')};demand(read(d/'verified-host-actions.json')=={'count':independent_host_actions(d,case,groups,nativeDocs,named,rawCDP,es)},'actual independent host action receipt count');fixture_rows=read(d/'fixture-server-receipts.json');scalar_tree(fixture_rows);verify_server_fixtures(base,case,fixture_rows,poisons,rs,cdp,expected_sink);iconStreams=read(d/'icon-server-receipts.json');scalar_tree(iconStreams);demand(read(d/'verified-icon-streams.json')==verify_icon_streams(base,case,iconStreams,nativeDocs,cdp,groups),'actual independently reconstructed exact icon stream result')

 bodies={(r['page'],r['requestId']):{k:v for k,v in r.items() if k not in ['page','requestId']} for r in bodyReceipts};demand(len(bodies)==len(bodyReceipts),'each actual original native CDP body read once')
 allbody={}
 for r in nativeDocs:
  stageFile=d/f"native-{r['page']}-{r['document']}-{r['label']}-raster-stage.json";receiptFile=d/f"native-{r['page']}-{r['document']}-{r['label']}-local-data-receipt.json";demand(read(stageFile)==r['rasterStage'] and read(receiptFile)=={'rasterStage':r['rasterStage'],'localDataPNG':r['localDataPNG']},'actual separate preassertion raster stage and local native receipt exact')
  for b in r['pairs']+r['optionalCDPIcon']:demand(allbody.setdefault((r['page'],b['requestId']),b['actualBody'])==b['actualBody'],'exact observed body read same native identity across stages')
 demand(bodies==allbody,'every incrementally retained actual native body receipt independently bound to current stage')
 inlineFiles={v['embeddedPNG']['file'] for r in nativeDocs for v in r['localDataPNG']};demand(inlineFiles=={str(p.relative_to(d)) for p in (d/'native-inline-data').glob('*') if p.is_file()},'every exact embedded local URL byte file is retained once and independently bound, no native body or screenshot attribution')
 finals=[x for x in named if x['label']=='final'];demand(len(finals)==len(docs) and len({(x['page'],x['document'],x['label']) for x in named})==len(named),'all unique actual final and pre-peer named source receipts')
 for rec in named:
  key=(rec['page'],rec['document'],rec['label']);full=[v for v in nativeDocs if (v['page'],v['document'],v['label'])==key];demand(len(full)==1 and rec['nativeDocumentLabel']==full[0]['label'] and rec['cdpPrefix']==full[0]['cdpPrefix'] and rec['eventCount']==full[0]['pwPrefix'] and absolute_clock(rec['capturedAt']) and rec['capturedAt']>=full[0]['capturedAt'] and full[0]['rasterStage']['documentId']==rec['documentId'],'exact actual prepeer/final named source and raster proof derived from lossless current raw prefix')
  native_receipt(d,base,rec,prov,{rec['page']:independent[key]},rs,case);n=rec['eventCount'];demand(0<n<=len(es),'actual named receipt event prefix');prefix=es[:n]
  for row in rec['playwright']:demand([e['event'] for e in prefix if e['id']==row['requestId']]==['request','response','finished','metadata-read'],'native named receipt observed full body before this exact stage')
  if rec['label'].startswith('before-peer'):
   demand(all(sum(e['event']=='metadata-read' and e['page']==rec['page'] and e['document']==rec['document'] and e['url']==base+path for e in prefix)==1 for path in MANDATORY),'all required actual static and named complete before peer')
 demand({(r['page'],r['document'],r['label']) for r in nativeDocs if r['label']!='final-sink'}=={(r['page'],r['document'],r['label']) for r in named},'all and only declared original source stages, no substituted final/prepeer')
 keys=set();objects={};used=set();matched=[];withheld=[];denied=[]
 for doc in docs:
  key=(doc['page'],doc['navigation']);demand(key not in keys and doc['origin']==base,'actual distinct current document');keys.add(key)
  here=[r for r in rs if (r['page'],r['document'])==key];demand(all(sum(r['url']==base+p for r in here)==1 for p in MANDATORY if p not in NAMED_PATHS),'mandatory actual static exact native routes')
  f=[r for r in finals if (r['page'],r['document'])==key];demand(len(f)==1 and f[0]['documentId']==doc['documentId'],'exact matched final current named source');f=f[0];o=f['observed'];demand(doc['sources']==o['sources'] and doc['boot']==o['boot'],'actual final same source receipt')
  paths=sorted(r['url'][len(base):] for r in here if r['url'] in [base+p for p in NAMED_PATHS])
  if not paths:
   demand(not doc['sources'] and not f['matched'] and (doc['startupAccessorFault'] or doc['denyRead'] and doc['readTrace'] and doc['readTrace'][0]['fault']) and o['boot']['leaseRequests']==o['draws']==0 and not o['gl'] and not o['writes'] and o['dom']['visibility']=='hidden','actual explicit initial read denial before any named source');denied.append(list(key))
  else:
   demand(paths==sorted(NAMED_PATHS)==f['namedPaths'] and len(f['matched'])==6,'all six exact named source requests')
   designation=[v for v in poisons if (v['page'],v['document'])==key];demand(len(designation)==int(case=='integrity'),'exact named source designation unique per native document')
   for x in doc['sources']:
    expected=TAMPER_PINS[x['path']] if designation and designation[0]['path']==x['path'] else ROUTE_PINS[x['path']][1];demand(x['sha256']==expected,'exact original or one designated source poison in each native current document')
    if case=='integrity':demand(o['raw']==doc['readTrace'][0]['raw'] and o['boot']['leaseRequests']==o['draws']==0 and not o['gl'] and not o['writes'] and o['dom']['visibility']=='hidden' and not o['dom']['modal'],'actual poison native current no mutation/lease/renderer')
    if len(x['appDigests'])!=1:
     demand(doc['boot']['stage']=='source' and x['path']==MODULE_PATH and x['originalResultHeld'] and not x['appDigests'] and doc['boot']['leaseRequests']==0 and o['dom']['visibility']=='hidden' and not o['gl'] and not o['writes'],'withheld actual source before original digest due retirement');withheld.append(list(key))
    else:demand(x['returnedSameObject'] and x['appDigests'][0]['hash']==x['sha256'],'original native source digest exact')
   matched.append({'page':key[0],'navigation':key[1],'documentId':doc['documentId'],'named':paths})
  verify_document_blobs(base,doc,here,o,downloads,used,objects)
 for r in rs:
  if r['url'].startswith('blob:'):verify_blob_response(base,r,objects)
  elif r['url']!=base+'/qa-lifecycle-sink.html':demand((r['page'],r['document']) in keys,'unattached actual native doc')
 demand(used==set(range(len(downloads))) and len(denied)==({'authority':1,'startup':2}.get(case,0)) and len(withheld)==({'early':4,'startup':2}.get(case,0)) and len(named)-len(finals)==({'early':13,'startup':5}.get(case,0)),'every actual download and exact expected denied/withheld/held source document counts')
 for r in downloads:exact_retained(d,r['file'],r['bytes'],r['sha256'])
 mains=[e for e in es if e['event']=='request' and e['mainNavigation']];demand({(x['page'],x['document']) for x in mains if x['url']==base+'/equipment-prototypes/11-06/current/'}==keys and len(mains)==len(keys)+sum(x['url']==base+'/qa-lifecycle-sink.html' for x in mains),'all actual native page current-document navigations')
 if case=='integrity':
  demand(len(docs)==2 and len(matched)==2 and not withheld and not denied and len(poisons)==2 and len({r['page'] for r in poisons})==2 and all(r['document']==1 for r in poisons) and len({(r['page'],r['document']) for r in poisons})==2 and {r['path'] for r in poisons}==set(TAMPER_PINS),'both actual exact native source poison cases')
  for t in poisons:
   path=t['path'];pin=ROUTE_PINS[path];a=exact_retained(d,t['originFile'],t['originalBytes'],t['originalSHA']);b=exact_retained(d,t['poisonFile'],t['poisonBytes'],t['poisonSHA']);h=t['headers'];demand((len(a),SHA(a))==tuple(pin) and b==bytes([a[0]^1])+a[1:] and len(b)==len(a) and SHA(b)==TAMPER_PINS[path] and t['url']==base+path and t['status']==200 and h['content-type']==type_rule(path)[0] and h['cache-control']=='no-store' and h['content-length']==str(len(a)) and not any(k in h for k in ['content-encoding','content-range','location']) and sum(r['url']==base+path and r['sha256']==SHA(b) and (r['page'],r['document'])==(t['page'],t['document']) for r in rs)==1,'actual independent original route response and exact one-byte poison, no source fallback')
 else:demand(not poisons,'no tamper in ordinary case')
 demand(actual['documents']==len(docs) and actual['matchedNamedSources']==matched and actual['withheldBeforeOriginalDigest']==withheld and actual['deniedBeforeSource']==denied and actual['actualNativeRequests']==len(rs),'independent exact provenance union')
 return base,prov,rs,docs
SEEDS=['initial','selectA','placeA','placeB','collision','edge','touch','diagonal','maxCell','minCell','returnClear','reset','selectionRestore','capacity']
FLAGS={'virtualOnly':True,'documentaryGeometryOnly':True,'authoredDryEnvelope':True,'physicalMounting':False,'physicalClearance':False,'physicalControl':False,'physicalMeasurement':False,'opticalTrain':False,'opticalResponse':False,'vibrationModel':False,'calibration':False,'actualMaterial':False}
SOURCE={'model':ROUTE_PINS['/equipment/11-06/sciencedesk-sdpm7590.glb'][1],'solver':MODULE_SHA,'archive':ROUTE_PINS['/equipment/11-06/example-layout.json'][1],'interactions':ROUTE_PINS['/equipment/11-06/interactions.json'][1],'plan':ROUTE_PINS['/equipment/11-06/reference-plan.json'][1],'installed':ROUTE_PINS['/simulations/crystal-palace/working-models/11-06.glb.gz'][1],'installedDecoded':'1e83df8a31c930b8043a95b3ef9d6496e811a2f7cb5dbecee6dbb0b5fc1b35c6'}
GRID={'width':900,'depth':750,'pitch':25,'columns':36,'rows':30,'border':12.5,'originX':-437.5,'originZ':-362.5}
MOUNTS={'A':{'width':80,'depth':60,'height':35},'B':{'width':70,'depth':50,'height':30}}
PRESETS={'clear':{'A':{'col':12,'row':14},'B':{'col':16,'row':14}},'collision':{'A':{'col':12,'row':14},'B':{'col':12,'row':14}},'edge':{'A':{'col':12,'row':14},'B':{'col':35,'row':29}}}
def token(v):return str(v['col'])+','+str(v['row'])
def canonical_chart(text):
 import copy,re
 x=json.loads(text);demand(set(x)=={'schema','deviceId','source','flags','journal','state'} and x['schema']=='bts.11-06.dry-placement-journal.v1' and x['deviceId']=='11-06' and exact_typed_witness(x['source'],SOURCE) and exact_typed_witness(x['flags'],FLAGS) and type(x['journal']) is list and len(x['journal'])<=192,'independent exact canonical source schema')
 pos=copy.deepcopy(PRESETS['clear']);active='B';rev=1
 for i,e in enumerate(x['journal'],1):
  demand(set(e)=={'seq','type','payload'} and type(e['seq']) is int and e['seq']==i and type(e['type']) is str,'exact event keys and order')
  t,v=e['type'],e['payload'];old=copy.deepcopy(pos);prev=active
  if t=='select':demand(v in ['A','B'],'only exact dry prop');active=v
  elif t=='place':
   demand(type(v) is str and re.fullmatch(r'(0|[1-9][0-9]?),(0|[1-9][0-9]?)',v),'canonical exact integer cell token');c,r=map(int,v.split(','));demand(0<=c<36 and 0<=r<30,'exact original nominal cell');pos[active]={'col':c,'row':r}
  elif t=='preset':demand(type(v) is str and v in PRESETS,'exact original mathematical preset');pos=copy.deepcopy(PRESETS[v])
  else:demand(t=='reset' and v is None,'exact dry reset');pos=copy.deepcopy(PRESETS['clear']);active='B'
  demand(old!=pos or prev!=active,'no no-op event');rev+=int(old!=pos)
 s={'bodyId':'BTS-DRY-DESK-01','phase':'idle','revision':len(x['journal']),'layoutRevision':rev,'active':active,'pos':pos}
 demand(exact_typed_witness(x['state'],s),'independently exact discrete journal replay; no floating authority')
 canonical={'schema':x['schema'],'deviceId':'11-06','source':SOURCE,'flags':FLAGS,'journal':x['journal'],'state':s};demand(json.dumps(canonical,ensure_ascii=False,separators=(',',':'))==text,'exact raw bytes, no parse normalization or duplicate key')
 a,b=pos['A'],pos['B'];centers={k:{'x':GRID['originX']+25*v['col'],'y':0,'z':GRID['originZ']+25*v['row']} for k,v in pos.items()};boxes={}
 for k,c in centers.items():
  m=MOUNTS[k];boxes[k]={'x0':c['x']-m['width']/2,'x1':c['x']+m['width']/2,'y0':0,'y1':m['height'],'z0':c['z']-m['depth']/2,'z1':c['z']+m['depth']/2}
 g=[min(boxes['A'][k+'1'],boxes['B'][k+'1'])-max(boxes['A'][k+'0'],boxes['B'][k+'0']) for k in ['x','y','z']];overlap=math.prod(max(0,i) for i in g);gap=None if overlap else math.hypot(*(max(0,-i) for i in g));distance=math.hypot(25*(a['col']-b['col']),25*(a['row']-b['row']))
 def ov(b):return{'left':max(0,-450-b['x0']),'right':max(0,b['x1']-450),'rear':max(0,-375-b['z0']),'front':max(0,b['z1']-375)}
 oa,ob=ov(boxes['A']),ov(boxes['B']);spills=any(v>0 for v in list(oa.values())+list(ob.values()));touching=not overlap and gap==0
 report={'schema':'bts.breadboard-placement.v1','deviceId':'11-06','kind':'simulated rigid envelope','revision':rev,'frame':'B7590A: +X right, +Y up, +Z toward operator; origin center at surface','units':{'length':'mm','volume':'mm^3'},'indices':'zero-based columns increasing +X, rows increasing +Z','hardware':'SDPM7590+B7590A','grid':GRID,'mounts':{k:{'id':'dry-base-'+k,'hole':v,'center':centers[k],'size':MOUNTS[k]} for k,v in pos.items()},'centerDistanceMm':distance,'edgeGapMm':gap,'overlapMm3':overlap,'overhangA':oa,'overhangB':ob,'collision':overlap>0,'touching':touching,'fit':not spills,'status':'collision' if overlap>0 else 'overhang' if spills else 'touching' if touching else 'clear'}
 return s,{'schema':'bts.11-06.dry-envelope-report.v1','authoritative':False,'bodyId':s['bodyId'],'revision':s['revision'],'layoutRevision':rev,'active':active,'source':SOURCE,'scope':'Runtime original mathematical rectangular envelopes; no physical mounting, clearance, vibration or hardware control','report':report,'flags':FLAGS}
def diagnostic_equal(actual,expect):
 # Runtime hypot is expressly not canonical. Only its separate finite
 # diagnostic is compared numerically; exact axes, integer events and every
 # fixed integral original output are always exact. No physical equivalence.
 demand(set(actual)==set(expect) and all(exact_typed_witness(actual[k],expect[k]) for k in actual if k!='report'),'exact nonauthoritative report scope/source/input identity')
 a,b=actual['report'],expect['report'];demand(set(a)==set(b),'exact original report fields')
 for k in a:
  if k in ['centerDistanceMm','edgeGapMm']:
   if b[k] is None:demand(a[k] is None,'exact undefined ideal gap')
   elif float(b[k]).is_integer():demand(type(a[k]) in (int,float) and a[k]==b[k],'exact finite integral original length')
   else:demand(type(a[k]) in (int,float) and math.isfinite(a[k]) and abs(a[k]-b[k])<=2*math.ulp(b[k]),'bounded independent runtime hypot consistency only; not canonical or physical')
  else:demand(a[k]==b[k],'exact original deterministic field '+k)
 return True
def check_pose(a,s):
 m=a['metrics'];demand(m['sourceStationaryExceptAuthoredGroups'] and m['historyTransformStable'] and m['physicalAction'] is False and m['sourceDraws']==25 and m['historicalDraws']==29 and m['modeledHoleCount']==1080 and m['sourceBodyVisible']==(m['mode']!='prior') and m['historyBodyVisible']==(m['mode']=='prior') and a['sourceArchiveVerified'] is True,'one exact original source and distinct stationary historic')
 position=s['pos'] if m['mode']=='refined' else PRESETS['clear']
 for k in ['A','B']:
  p=position[k];want=[(-437.5+25*p['col'])/1000,.782,(-362.5+25*p['row'])/1000];demand(m['mount'+k+'Local']==want and m['mount'+k+'World']==want,'same exact original virtual prop group only')
 demand(m['deckLocal']==[0,.782,0] and m['sourceStationaryComparisonMode']==(m['mode']!='refined') and m['sourceAtRest']==(position==PRESETS['clear']),'fixed original datum/static comparator')
 demand(m['historyBox']['min']==[-.5557500123977661,0,-.4807499945163727] and m['historyBox']['max']==[.5557500123977661,.8170199937820435,.48749999970235025],'exact distinct fixed historic after original rigid translation, no installed equivalence')
def exact_graph(a,expected=None):
 source=expected if a['raw'] is None else a['raw'];demand(type(source) is str,'explicit known default only via pinned exact initial fixture')
 s,d=canonical_chart(source);diagnostic_equal(a['diagnostic'],d);check_pose(a,s)
 if expected is not None:demand(a['raw']==expected,'exact saved canonical bytes')
 return s,a['diagnostic']
def same_identity(a,b):
 m=a['metrics'];demand(all(m[k]==b[k] for k in IDENTITIES) and m['sourceStationaryExceptAuthoredGroups'] and m['historyTransformStable'] and m['physicalAction'] is False,'same source desk and two authored inert prop UUIDs')
def authority_pair(b,a):
 A,B=b['authority'],a['authority'];f=b['admitted']['frame'];g=a['admitted']['frame'];demand(A['documentId']==B['documentId']==f['documentId']==g['documentId'] and A['url']==B['url']==f['url']==g['url'] and admitted_identity(b['admitted'])==admitted_identity(a['admitted']),'same actual current admitted document/source identity')
 for q in [A,B]:
  demand(q['authority']=='Exclusive writer lease' and q['unknown'] is False and q['visibility']=='visible' and q['exportDisabled'] is False and q['modal'] is False and q['nativeLost'] is False and '[native code]' in q['nativeQuery'] and q['before']==q['after'],'passive actual current DOM/exclusive native authority without new source read/write/draw/input')
 demand(A['locks']==B['locks'] and not A['locks']['pending'] and len(A['locks']['held'])==1 and A['locks']['held'][0]['name']=='bts.instrument.11-06.current.v1' and A['locks']['held'][0]['mode']=='exclusive' and type(A['locks']['held'][0]['clientId']) is str and bool(A['locks']['held'][0]['clientId']),'same exact actual native exclusive nonempty client and no pending')
def clock_order(rows):
 times=[x['at'] for x in rows];return all(absolute_clock(t) for t in times) and times==sorted(times)
def legacy_native_same(y,x,doc):
 # Native legacy listener is registered after the separate window pointer
 # capture and before the canvas capture. Same WeakMap event object ID,
 # actual document, target, pointer provenance, coordinates and context.
 return type(y['eventID']) is int and y['eventID']==x['eventID'] and y['documentId']==x['documentId']==doc and y['ownerDocument'] is x['ownerDocument'] is True and y['currentWindow'] is x['currentWindow'] is True and y['nativeLost'] is x['nativeLost'] is False and all(exact_typed_witness(y[k],x[z]) for k,z in [('pointerId','id'),('pointerType','pointerType'),('primary','primary'),('isTrusted','trusted'),('button','button'),('buttons','buttons'),('type','type'),('x','x'),('y','y'),('admitted','admitted'),('targetCanvas','targetCanvas'),('targetCover','targetCover'),('targetDocument','targetDocument')]) and absolute_clock(y['at']) and x['at']<=y['at'] and ((x['targetCanvas'] and y['id']=='instrument' and y['tag']=='CANVAS') or (x['targetCover'] and y['id']=='qa-pointer-cover') or (x['targetDocument'] and y['id'] is None))
def ordinary_native_targets(kind,pair,globalRows):
 # Real touch completion may dispatch one final Document pointerleave
 # separately from the same native canvas leave. Do not manufacture a
 # canvas event, suppress the native row, or generalize other targets.
 def canvas(x):return x['targetCanvas'] is True and x['targetCover'] is x['targetDocument'] is False
 if all(canvas(x) for x in globalRows):return True
 if kind!='touch' or not globalRows or not all(canvas(x) for x in globalRows[:-1]) or not pair:return False
 tail=globalRows[-1];left=pair[-1];up=[x for x in pair if x['type']=='pointerup'];lost=[x for x in pair if x['type']=='lostpointercapture']
 if len(up)!=1 or len(lost)!=1 or left['type']!='pointerleave' or not pair.index(up[0])<pair.index(lost[0])<len(pair)-1:return False
 if len(globalRows)<2 or globalRows[-2]['eventID']!=left['eventID']:return False
 previous=globalRows[-2]
 return tail['type']=='pointerleave' and tail['targetDocument'] is True and tail['targetCanvas'] is tail['targetCover'] is False and tail['trusted'] is tail['primary'] is tail['ownerDocument'] is tail['currentWindow'] is True and tail['nativeLost'] is False and tail['pointerType']=='touch' and type(tail['id']) is int and type(tail['button']) is type(tail['buttons']) is int and tail['button']==tail['buttons']==0 and type(tail['eventID']) is int and tail['eventID']==left['eventID']+1 and all(exact_typed_witness(tail[k],previous[k]) for k in ['documentId','id','pointerType','trusted','primary','button','buttons','x','y','admitted','ownerDocument','currentWindow','nativeLost']) and all(exact_typed_witness(left[k],tail[k]) for k in ['documentId','id','pointerType','trusted','primary','button','buttons','x','y','admitted','nativeLost']) and absolute_clock(left['at']) and absolute_clock(tail['at']) and left['at']<=tail['at'] and all(x['trusted'] is x['primary'] is True and x['id']==tail['id'] and x['pointerType']=='touch' and x['buttons']==0 for x in [up[0],lost[0],left])
def native_frame_join(r,kind,ordinary=False):
 a=r['after'];b=r['before'];pair=a['pair'];globalRows=a['globalPointers'];frames=a['eventFrames'];authority_pair(b,a);immutable_admitted_frames(r)
 types=['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture','pointerleave']
 demand([x['eventID'] for x in globalRows]==sorted({x['eventID'] for x in globalRows}) and all(type(x['eventID']) is int and x['eventID']>0 and type(x['id']) is int and x['id']>0 and type(x['primary']) is type(x['trusted']) is bool and type(x['button']) is type(x['buttons']) is int and x['pointerType'] in ['mouse','touch','pen'] and x['type'] in types and all(type(x[z]) is bool for z in ['targetCanvas','targetCover','targetDocument']) and sum(x[z] for z in ['targetCanvas','targetCover','targetDocument'])==1 and x['currentWindow'] is True and x['nativeLost'] is False and absolute_clock(x['at']) and type(x['admitted']) is int for x in globalRows),'actual exact unique native global typed event roster, current healthy context')
 start=b['globalPointers'];end=a['globalPointerEnd'];demand(type(start) is type(end) is int and 0<=start<=end and len(globalRows)==end-start and [x['eventID'] for x in globalRows]==list(range(start+1,end+1)),'exact observed native pointer sequence boundary and complete current event roster within actual before/after, no invented event ID')
 doc=b['admitted']['frame']['documentId'];demand(clock_order(globalRows) and clock_order(pair) and all(x['documentId']==doc and x['ownerDocument'] is True for x in globalRows),'monotone native callback clock and exact actual owning document, equal clock resolution allowed')
 legacy=[x for x in a['events'] if x['type'] in ['pointerdown','pointerup'] and (x['targetCanvas'] or x['targetCover'] or x['targetDocument'])];endpoints=[x for x in globalRows if x['type'] in ['pointerdown','pointerup']]
 demand(len(legacy)==len(endpoints) and clock_order(legacy) and all(legacy_native_same(y,x,doc) for y,x in zip(legacy,endpoints)),'exact third legacy/window endpoint roster joined to same native event ID and typed pointer fields')
 legacyBy={y['eventID']:y for y in legacy}
 by={v['eventID']:v for v in globalRows};demand(len(pair)==len({x['eventID'] for x in pair}) and all(x['eventID'] in by for x in pair) and set(x['eventID'] for x in pair)=={q['eventID'] for q in globalRows if q['targetCanvas'] is True},'exact complete actual canvas/window same native event object identity')
 for x in pair:
  y=by[x['eventID']];demand(type(x['eventID']) is int and x['targetCanvas'] is x['currentCanvas'] is x['canvasConnected'] is x['documentOwner'] is True and type(x['own']) is bool and x['nativeLost'] is False and y['targetCanvas'] is True and all(exact_typed_witness(x[k],y[k]) for k in ['id','type','pointerType','trusted','primary','button','buttons','x','y','admitted']) and x['documentId']==doc and absolute_clock(x['at']) and y['at']<=x['at'] and (x['eventID'] not in legacyBy or legacyBy[x['eventID']]['at']<=x['at']),'same native event pointer ID/type/coordinates/ownership/trust and healthy context at each genuine observer')
 wanted=list(dict.fromkeys(x['admitted'] for x in globalRows));demand(wanted==sorted(wanted) and [x['id'] for x in frames]==wanted and all(x['documentId']==b['admitted']['frame']['documentId'] and x['sceneUUID']==b['admitted']['frame']['sceneUUID'] and x['cameraUUID']==b['admitted']['frame']['cameraUUID'] and x['nativeLost'] is False and x['drawBefore']<x['drawAfter'] for x in frames),'actual native event associated already completed admitted frame IDs and same scene/source owner')
 B,A=b['admitted']['frame'],a['admitted']['frame'];bo,ao=b['admitted']['observation'],a['admitted']['observation'];demand(B['id']<=A['id'] and all(B['id']<=f['id']<=A['id'] and B['drawBefore']<=f['drawBefore']<f['drawAfter']<=A['drawAfter'] and (f['id']==B['id'] or (bo['at']<=f['started'] and bo['draws']<=f['drawBefore'])) and (f['id']==A['id'] or (f['returned']<=A['started'] and f['drawAfter']<=A['drawBefore'])) for f in frames),'event admitted ID and actual already observed native draw/time intervals coherently between genuine before/after, no forged future/older frame ID')
 byframe={x['id']:x for x in frames};demand(all(type(x['id']) is int and type(x['drawBefore']) is type(x['drawAfter']) is int and absolute_clock(x['started']) and absolute_clock(x['returned']) and x['started']<=x['returned'] for x in frames) and all(x['returned']<=y['started'] for x,y in zip(frames,frames[1:])) and all(byframe[e['admitted']]['returned']<=e['at'] for e in globalRows+pair+legacy) and absolute_clock(b['admitted']['observation']['at']) and absolute_clock(a['admitted']['observation']['at']) and all(b['admitted']['observation']['at']<=e['at']<=a['admitted']['observation']['at'] for e in globalRows+pair+legacy),'actual original native admitted draw completed BEFORE every genuine/native event observer, within exact before/after current native observation; monotone frame clocks')
 if ordinary:
  demand(not any(x['type']=='pointercancel' or not x['trusted'] or not x['primary'] for x in pair) and ordinary_native_targets(kind,pair,globalRows),'ordinary genuine native pointer cannot hide contradictory cancel/other target; at most one exact final genuine primary touch Document leave')
  endpoints=[x for x in pair if x['type'] in ['pointerdown','pointerup']];demand([x['type'] for x in endpoints]==['pointerdown','pointerup'],'one actual ordinary native pair')
  captures=[x for x in pair if x['type'] in ['gotpointercapture','lostpointercapture']];demand([x['type'] for x in captures] in [[],['gotpointercapture','lostpointercapture']] and all(x['id']==endpoints[0]['id'] for x in captures),'genuine optional established+lost capture only; no invented event')
  if captures:demand(pair.index(endpoints[0])<pair.index(captures[0])<pair.index(captures[1]) and pair.index(captures[1])>=pair.index(endpoints[1]),'actual ordinary capture chronology')
  demand(all(x['id']==endpoints[0]['id'] and x['pointerType']==kind for x in pair) and all(pair.index(x)>pair.index(endpoints[1]) for x in pair if x['type']=='pointerleave'),'ordinary same native pointer, separate actual postup leave only')
 return by
def pointer_geometry(d,r,fixed=True):
 b,a=r['before'],r['after'];h=r['target'];m=native_admitted(d,b['admitted'],b['scene'],b['raw'],b['admitted']['observation']['rect'],b['metrics'],fixed);n=native_admitted(d,a['admitted'],a['scene'],a['raw'],a['admitted']['observation']['rect'],a['metrics'],fixed)
 demand(m==n and admitted_identity(b['admitted'])==admitted_identity(a['admitted']),'same exact actual original source handles before/after genuine pointer')
 for v in h['samples']:
  x=v['hit'];demand(v['meshUUID']==m[('original-documentary-source',x['nodeIndex'],x['primitive'])] and v['admitted']==h['admitted'] and v['meshUUID'] in {z['uuid'] for z in b['admitted']['frame']['submissions']},'same admitted original visible source primitive UUID, no substitute proxy')
 for e in [x for x in a['pair'] if x['type'] in ['pointerdown','pointerup'] and x['trusted']]:
  f=next(v for v in a['eventFrames'] if v['id']==e['admitted']);expect=b['admitted']['frame'] if e['type']=='pointerdown' else a['admitted']['frame']
  demand(admitted_identity({'frame':f})==admitted_identity({'frame':expect}) and f['cameraUUID']==expect['cameraUUID'],'same actual event admitted original mesh geometry/camera owner')
  if fixed:demand(f['camera']==expect['camera'] and f['backing']==expect['backing'] and f['mode']==expect['mode'] and f['view']==expect['view'],'actual ordinary source pointer event admitted same real camera projection/backing')
  # Canvas event capture happens before the original source handler; both
  # endpoints must retain their actual pre-action native original geometry.
  demand(native_roots(d,{'frame':f},{'mode':f['mode']},b['raw'])==m,'actual native input event frame exact current original world/typed geometry and source identity')
 return m
def negative_pointer_proof(d,r):
 kind=r['kind'];a=r['after'];pair=a['pair'];by=native_frame_join(r,'mouse');pointer_geometry(d,r,fixed=kind not in ['drag-out-back','lost-capture']);ep=[x for x in pair if x['type'] in ['pointerdown','pointerup','pointercancel']];demand(not any(x['type']=='pointercancel' for x in pair),'no contradictory actual cancel in specified native negative')
 if kind=='covered-target':
  q=[x for x in a['globalPointers'] if x['type'] in ['pointerdown','pointerup']];demand(not ep and [x['type'] for x in q]==['pointerdown','pointerup'] and all(x['trusted'] is True and x['primary'] is True and x['targetCover'] is True and x['targetCanvas'] is False for x in q) and q[0]['id']==q[1]['id'] and [x['buttons'] for x in q]==[1,0],'actual distinct covered native target pair, no underlying canvas press');return
 demand([x['type'] for x in ep]==['pointerdown','pointerup'] and ep[0]['id']==ep[1]['id'],'exact actual specified negative native pair')
 if kind=='synthetic-pair':demand([x['type'] for x in pair]==['pointerdown','pointerup'] and all(x['trusted'] is False and x['id']==123 and x['primary'] is True and x['pointerType']=='mouse' for x in pair),'exact actual explicit untrusted malformed native-shaped pair, no genuine camera input');return
 demand(all(x['trusted'] is True and x['id']==ep[0]['id'] and x['primary'] is True and x['pointerType']=='mouse' for x in pair),'actual same genuine native negative pointer, no hidden synthetic/cancel')
 if kind=='right-button':demand([x['button'] for x in ep]==[2,2] and [x['buttons'] for x in ep]==[2,0],'actual exact right native pair')
 elif kind=='mixed-buttons':demand(ep[0]['button']==0 and ep[0]['buttons']==1 and ep[1]['buttons']==0 and any(x['buttons']==3 for x in pair),'actual exclusive→mixed→released native pointer roster')
 else:demand([x['buttons'] for x in ep]==[1,0] and all(x['button']==0 for x in ep),'actual native ordinary button pair for drag/lost')
 if kind!='lost-capture':
  caps=[x['type'] for x in pair if x['type'] in ['gotpointercapture','lostpointercapture']];demand(caps in [[],['gotpointercapture','lostpointercapture']],'actual optional paired native capture metadata')
def native_pair(r,kind='mouse'):
 demand(not any(e['type']=='pointercancel' for e in r['after']['pair']+r['after']['events']) and all(e.get('nativeLost') is False for e in r['after']['pair']+r['after']['events'] if e['type'] in ['pointerdown','pointerup']),'no contradictory normal native pointer cancellation or lost context')
 pair=[e for e in r['after']['pair'] if e['type'] in ['pointerdown','pointerup']]
 demand([e['type'] for e in pair]==['pointerdown','pointerup'] and all(type(e['id']) is int and e['id']>0 and e['trusted'] is True and e['primary'] is True and e['targetCanvas'] is True and e['currentCanvas'] is True and e['own'] is True and e['canvasConnected'] is True and e['documentOwner'] is True and e['pointerType']==kind and type(e['button']) is int and e['button']==0 for e in pair) and [e['buttons'] for e in pair]==[1,0] and all(type(e['buttons']) is int for e in pair) and pair[0]['id']==pair[1]['id'] and pair[0]['at']<=pair[1]['at'] and math.dist([pair[0]['x'],pair[0]['y']],[pair[1]['x'],pair[1]['y']])<=4,'genuine exact primary native same-owner pointer chronology')
 globals=[e for e in r['after']['events'] if e['type'] in ['pointerdown','pointerup']];demand(clock_order(globals) and clock_order(pair) and [e['type'] for e in globals]==['pointerdown','pointerup'] and all(e['isTrusted'] is True and e['id']=='instrument' and e['tag']=='CANVAS' and type(e['eventID']) is int and e['eventID']==v['eventID'] and e['documentId']==v['documentId'] and e['ownerDocument'] is e['currentWindow'] is e['targetCanvas'] is True and e['targetCover'] is e['targetDocument'] is False and all(exact_typed_witness(e[k],v[z]) for k,z in [('pointerId','id'),('pointerType','pointerType'),('primary','primary'),('button','button'),('buttons','buttons'),('admitted','admitted'),('x','x'),('y','y')]) and absolute_clock(e['at']) and absolute_clock(v['at']) and e['at']<=v['at'] for e,v in zip(globals,pair)),'actual exact separate native global/canvas endpoint join')
 return pair
def rect_of(e):r=e['rect'];return[r['left'],r['top'],r['right'],r['bottom']]
def native_source_ray(d,r,name,action=None,kind='mouse',value=None):
 native_frame_join(r,kind,True);pointer_geometry(d,r)
 h=r['target'];b=r['before'];a=r['after'];p=native_pair(r,kind);demand(len(h['samples'])==9 and abs(h['dx'])<=4 and abs(h['dy'])<=4 and all(x['own'] is True and x['hit']['source'] is True and x['hit']['passive']==(action is None) and x['hit']['sourceNode']==name and x['hit']['action']==action and x['hit']['value']==value and x['hit']['origin']=='original-documentary-source' and x['hit']['nodeIndex']==h['samples'][4]['hit']['nodeIndex'] and x['hit']['primitive']==h['samples'][4]['hit']['primitive'] and x['hit']['instance']==h['samples'][4]['hit']['instance'] and x['hit']['authored'] is False for x in h['samples']),'nine actual robust nearest original source ray samples')
 state=raw(b['raw'])['state'];native=h['samples'][4]['hit'];demand(all(e['rect']==p[0]['rect'] for e in p),'stable actual owned Canvas rect for genuine same-source pair')
 # The exact no-drag source pair has unchanged view/projection/orientation.
 # Native actual event coords are replayed against original triangle data.
 demand(all(b['scene'][k]==a['scene'][k] for k in FIELDS),'actual before/after stable admitted view for no-drag source pair')
 for e in p:
  cpu=actual_ray(d,b['scene'],state,rect_of(e),e['x'],e['y']);demand(cpu and all(exact_typed_witness(cpu[k],native[k]) for k in ['sourceNode','nodeIndex','primitive','action','value']),'exact actual native original endpoints')
 demand(all(abs(x-y)<1e-7 for x,y in zip(cpu['point'],a['last']['point'])),'independent actual original source hit point')
 demand(a['last']['sourceNode']==name and a['last']['source'] is True and a['last']['action']==action and a['last']['type']==('inspect' if action is None else action),'actual exact original source semantics')
 if action is None:demand(a['raw']==b['raw'] and a['writes']==b['writes'] and a['metrics']==b['metrics'],'actual passive no mutation')
 else:
  n=len(raw(b['raw'])['journal']);v=r['audit'];demand(a['raw']==v['raw'] and raw(a['raw'])['journal']==raw(b['raw'])['journal']+[{'seq':n+1,'type':action,'payload':value}] and len(a['writes'])==len(b['writes'])+1 and a['writes'][:-1]==b['writes'] and a['writes'][-1]['raw']==a['raw'] and a['writes'][-1]['outcome']=='native-returned' and a['last']['seq']==n+1 and a['last']['bodyId']=='BTS-DRY-DESK-01','one exact genuine native source-only virtual journal event');exact_graph(v);same_identity(v,b['metrics'])
 return True
def chart_proof(q):
 st,d=canonical_chart(q['raw']);diagnostic_equal(q['diagnostic'],d);r=q['diagnostic']['report'];p=q['plan'];data=p['data'];scale=float(data['scale']);demand(data['columns']=='36' and data['rows']=='30' and data['pitch']=='25' and data['active']==st['active'] and data['cellA']==token(st['pos']['A']) and data['cellB']==token(st['pos']['B']) and scale>0,'exact original nominal lattice')
 demand(len(p['cells'])==1080 and [x['cell'] for x in p['cells']]==[f'{i},{j}' for j in range(30) for i in range(36)],'actual 1080 indexed SVG cells')
 cx=p['cells'][0]['cx']+437.5*scale;cy=p['cells'][0]['cy']+362.5*scale;demand(min(abs(cx-180),abs(cx-360))<1e-10 and abs(cy-181)<1e-10,'exact chart center')
 for c in p['cells']:
  i,j=map(int,c['cell'].split(','));demand(abs(c['cx']-(cx+(-437.5+i*25)*scale))<1e-10 and abs(c['cy']-(cy+(-362.5+j*25)*scale))<1e-10,'exact original symbolic grid')
 for v,k in zip(p['props'],['A','B']):
  c=r['mounts'][k]['center'];m=MOUNTS[k];demand(v['id']==k and v['active']==str(st['active']==k).lower() and all(abs(v[z]-e)<1e-10 for z,e in {'x':cx+(c['x']-m['width']/2)*scale,'y':cy+(c['z']-m['depth']/2)*scale,'width':m['width']*scale,'height':m['depth']*scale}.items()),'same exact nominal prop footprint')
 demand(len(p['props'])==2 and len(p['intersection'])==int(r['overlapMm3']>0),'positive overlap exact')
 if p['intersection']:
  g=p['intersection'][0];a,b=p['props'];expect={'x':max(a['x'],b['x']),'y':max(a['y'],b['y']),'width':min(a['x']+a['width'],b['x']+b['width'])-max(a['x'],b['x']),'height':min(a['y']+a['height'],b['y']+b['height'])-max(a['y'],b['y'])};demand(all(abs(g[k]-v)<1e-10 for k,v in expect.items()),'exact positive ideal rectangle')
 z=q['report'];t=z['data'];demand(float(t['centerDistanceMm'])==r['centerDistanceMm'] and (t['edgeGapMm']=='null' if r['edgeGapMm'] is None else float(t['edgeGapMm'])==r['edgeGapMm']) and float(t['overlapMm3'])==r['overlapMm3'] and t['lengthScale']=='0,1200' and t['volumeScale']=='0,105000','separate native mathematical data')
 values=[(k,v,n) for k,v,n in [('lengthbar',r['centerDistanceMm'],1200),('gapbar',r['edgeGapMm'],1200),('volumebar',r['overlapMm3'],105000)] if v is not None];demand(len(values)==len(z['lengths']),'undefined gap has no bar')
 for bar,(k,v,n) in zip(z['lengths'],values):demand(bar['cls']==k and bar['x']==29 and bar['height']==14 and abs(bar['width']-(2*cx-58)*v/n)<1e-10,'exact separate runtime length/volume scales')
 demand(z['texts'][-1]=='Not a physical clearance result' and [v[:2] for v in q['table']]==[['A',token(st['pos']['A'])],['B',token(st['pos']['B'])]],'exact actual result table and scope')
def context_pointer(d,r):
 native_frame_join(r,'touch' if r['kind']=='actual-touch-cancel' else 'mouse',r['kind'] not in ['actual-touch-cancel','view-ABA','same-view-reset','resize-ABA']);pointer_geometry(d,r,fixed=r['kind'] not in ['semantic-crossing','semantic-reverse','tiny-same-source']);
 kind=r['kind'];b=r['before'];a=r['after'];q=r['detail'];A=q['authorityBefore'];B=q['authorityAfter'];demand(A['documentId']==B['documentId'] and A['url']==B['url'] and A['top'] is B['top'] is A['canvasOwner'] is B['canvasOwner'] is A['writable'] is B['writable'] is A['lease'] is B['lease'] is True and A['unknown'] is B['unknown'] is False and A['locks']==B['locks'] and len(A['locks']['held'])==1 and A['locks']['held'][0]['name']=='bts.instrument.11-06.current.v1' and A['locks']['held'][0]['mode']=='exclusive' and type(A['locks']['held'][0]['clientId']) is str and bool(A['locks']['held'][0]['clientId']) and not A['locks']['pending'] and A['at']<=B['at'] and all(x['dom']['visibility']=='visible' and x['dom']['authority']=='Exclusive writer lease' and x['dom']['unknown'] is False and x['dom']['exportDisabled'] is False and x['dom']['modal'] is False for x in [A,B]),'exact current native lease authority bracket')
 pair=[e for e in a['pair'] if e['type'] in ['pointerdown','pointerup','pointercancel']];want=['pointerdown','pointercancel'] if kind=='actual-touch-cancel' else ['pointerdown','pointerup'];demand([e['type'] for e in pair]==want and all(type(e['id']) is int and e['id']==pair[0]['id'] and e['trusted'] is True and e['primary'] is True and e['targetCanvas'] is True and e['currentCanvas'] is True and e['canvasConnected'] is True and e['documentOwner'] is True and e['pointerType']==('touch' if kind=='actual-touch-cancel' else 'mouse') for e in pair),'actual unique native same-owner pair/cancel')
 v=raw(b['raw'])['state'];h0=actual_ray(d,b['scene'],v,rect_of(pair[0]),pair[0]['x'],pair[0]['y']);demand(h0 and h0['sourceNode']=='breadboard' and h0['action']=='place','independent original down source triangle')
 if kind!='actual-touch-cancel':
  demand(all(e['own'] is True for e in pair) and [e['buttons'] for e in pair]==[1,0] and pair[0]['at']<=pair[1]['at'],'trusted exact owned buttons/chronology');globals=[e for e in a['events'] if e['type'] in ['pointerdown','pointerup']];demand([e['type'] for e in globals]==['pointerdown','pointerup'] and all(e['isTrusted'] is True and e['tag']=='CANVAS' and e['id']=='instrument' and (e['x'],e['y'])==(v['x'],v['y']) and e['at']<=v['at'] for e,v in zip(globals,pair)),'strict native global/canvas join')
  if kind in ['view-ABA','same-view-reset','resize-ABA']:
   h1=actual_ray(d,a['scene'],v,rect_of(pair[1]),pair[1]['x'],pair[1]['y']);demand(h1 and all(h1[k]==h0[k] for k in ['sourceNode','nodeIndex','primitive','action','value']) and all(b['scene'][k]==a['scene'][k] for k in FIELDS),'same restored native ray/camera, no unrelated miss')
   poses=q['poses'];
   for p in poses:
    z=p['rect'];rr=[z[k] for k in ['left','top','right','bottom']];native_admitted(d,p['admitted'],p['scene'],p['raw'],rr,b['metrics']);demand(admitted_identity(p['admitted'])==admitted_identity(b['admitted']) and p['admitted']['frame']['backing']==p['scene']['drawingBuffer'],'actual intermediate native admitted same source plus real camera and backing')
   names=['whole','top'] if kind=='view-ABA' else ['top'] if kind=='same-view-reset' else ['top','top'];demand([v['scene']['view'] for v in poses]==names and all(v['raw']==b['raw'] for v in poses),'actual fixed view/resize history')
   if kind=='resize-ABA':demand([v['viewport'][0] for v in poses]==[1200,1440] and poses[0]['rect']['width']!=poses[1]['rect']['width'],'actual CSS viewport ABA')
   else:
    clicks=[v for v in a['events'] if v['type']=='click'];buttons=[v for v in clicks if v['tag']=='BUTTON'];canvas=[v for v in clicks if v['tag']=='CANVAS'];demand([v['view'] for v in buttons]==names and all(v['isTrusted'] is True for v in buttons) and len(canvas)<=1 and all(v['isTrusted'] is True and v['id']=='instrument' and v['view'] is None and v['act'] is None and pair[1]['at']<=v['at'] for v in canvas) and len(clicks)==len(buttons)+len(canvas),'exact actual buttons and optional genuine canvas click distinct')
  else:
   h1=actual_ray(d,b['scene'],v,rect_of(pair[1]),pair[1]['x'],pair[1]['y']);demand(h1 and h1['sourceNode']=='breadboard' and h1['action']=='place' and h1['primitive']==h0['primitive'],'exact native same primitive')
   if kind in ['semantic-crossing','semantic-reverse']:demand(h0['value']!=h1['value'] and math.dist([pair[0]['x'],pair[0]['y']],[pair[1]['x'],pair[1]['y']])<=4,'actual different nominal cell on same primitive')
   else:
    demand(kind=='tiny-same-source' and h0['value']==h1['value']=='25,20' and 0<math.dist([pair[0]['x'],pair[0]['y']],[pair[1]['x'],pair[1]['y']])<=1 and all(b['scene'][k]==a['scene'][k] for k in FIELDS) and all(abs(x-y)<1e-7 for x,y in zip(h1['point'],a['last']['point'])),'genuine tiny same source exact event point')
    n=len(raw(b['raw'])['journal']);demand(raw(a['raw'])['journal']==raw(b['raw'])['journal']+[{'seq':n+1,'type':'place','payload':'25,20'}] and len(a['writes'])==len(b['writes'])+1 and a['writes'][-1]['raw']==a['raw'] and a['last']['p']=='25,20','one exact genuine virtual event');exact_graph(r['audit']);same_identity(r['audit'],b['metrics']);return
 demand(a['raw']==b['raw'] and a['writes']==b['writes'] and a['last']==b['last'] and a['status']==b['status'] and a['inspection']==b['inspection'] and A['raw']==B['raw'] and A['writes']==B['writes'] and A['last']==B['last'],'actual retired source press no mutation')
def css_rgb(v):
 import re
 demand(type(v) is str,'actual native computed text/background color');m=re.fullmatch(r'rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*(?:[0-9.]+))?\s*\)',v);demand(m is not None,'actual supported computed native color');return tuple(map(int,m.groups()))
def source_text_order(line,footer):
 # Replay actual native text node/code-point/UTF-16 Range ordinals against
 # the whole source string, plus original full-span line rects and actual
 # collapsed native caret facts. No glyph OCR, widths or source text changes.
 spans=line['sourceSpans'];whole=line['wholeRange'];chars=line['chars'];demand(line['footer'] is footer and type(spans) is list and spans and ''.join(q['text'] for q in spans)==line['text'] and [q['node'] for q in spans]==list(range(len(spans))) and all(type(q['node']) is int for q in spans),'exact native source text node identity and complete source span')
 demand(whole and whole==[r for q in spans for r in q['rects']] and all(type(r) is list and len(r)==4 and all(type(x) in (int,float) and math.isfinite(x) for x in r) and r[0]<=r[2] and r[1]<r[3] for r in whole),'actual native whole-text Range and exact source span line rects')
 expected=[];cp=0
 for q in spans:
  i=0
  for ch in q['text']:
   end=i+len(ch.encode('utf-16-le'))//2
   if not ch.isspace():expected.append({'ch':ch,'ordinal':len(expected),'codepoint':cp,'node':q['node'],'start':i,'end':end})
   i=end;cp+=1
 demand(len(chars)==len(expected) and all(exact_typed_witness({k:v[k] for k in z},z) for v,z in zip(chars,expected)),'exact complete actual source nonspace char ordinal and original UTF16 offsets, no aliased/skipped source character')
 info=[];priorLine=-1;prev=None
 def locate(rect,boxes,allowZero=False):
  x,y,z,w=rect;mid=(y+w)/2;return [i for i,(L,T,R,B) in enumerate(boxes) if T<=mid<=B and (L<=x+1e-7 and z<=R+1e-7 if not allowZero else L-1e-7<=x<=R+1e-7)]
 firstByNode={};offset=0
 for q in spans:firstByNode[q['node']]=offset;offset+=len(q['rects'])
 for v in chars:
  demand(len(v['rects'])==1,'native source character must retain its actual Range rect')
  r=v['rects'][0];node=spans[v['node']];match=locate(r,node['rects']);demand(len(match)==1,'actual character belongs to exactly one native source span line')
  j=firstByNode[v['node']]+match[0];x,y,z,w=r;L,T,R,B=whole[j];demand(j>=priorLine and (j!=priorLine or (x+1e-7>=prev[0] and z+1e-7>=prev[2])),'actual ordered left-to-right native character boxes, legitimate adjacent overlap and real wrap only')
  interval=[x,z]
  if footer:
   q=v['carets'];demand(set(q)=={'before','after'} and all(len(q[k])==1 and len(q[k][0])==4 and all(type(u) in (int,float) and math.isfinite(u) for u in q[k][0]) and q[k][0][0]<=q[k][0][2] and q[k][0][1]<q[k][0][3] for k in ['before','after']),'actual separate original collapsed native caret Range at each UTF16 source boundary')
   f,b=q['before'][0],q['after'][0];lf,lb=locate(f,whole,True),locate(b,whole,True)
   # Native wrap affinity can place a boundary caret on an adjacent line.
   # Such a caret is admitted only at the actual first/last original
   # character Range touching the native whole-span line boundary.
   beforeOwn=j in lf;afterOwn=j in lb
   demand((beforeOwn or afterOwn) and (beforeOwn or (j>0 and j-1 in lf and abs(x-L)<=1e-7)) and (afterOwn or (j+1<len(whole) and j+1 in lb and abs(z-R)<=1e-7)),'actual native collapsed caret belongs to same line or genuine adjacent wrap boundary')
   start=f[0] if beforeOwn else x;end=b[0] if afterOwn else z
   demand(x-1e-7<=start<end<=z+1e-7 and L-1e-7<=start<end<=R+1e-7,'actual positive native caret progression within current source Range; overlap is allowed, no arbitrary glyph width')
   if info and j==priorLine:
    demand(start+1e-7>=info[-1]['interval'][1],'non-overlapping ordered native caret advances, adjacent glyph boxes may overlap')
    previous=chars[v['ordinal']-1]
    if v['node']==previous['node'] and v['start']==previous['end']:demand(abs(start-info[-1]['interval'][1])<=1e-7,'same original adjacent UTF16 source boundary yields one shared native caret, no gaps/alias')

   interval=[start,end]
  else:demand(v['carets'] is None,'no invented native caret proof on non-footer source text')
  info.append({'ordinal':v['ordinal'],'line':j,'interval':interval});priorLine=j;prev=r
 demand(set(q['line'] for q in info)==set(range(len(whole))),'every actual nonempty native full-span line represented by genuine source characters')
 if footer:
  demand(len({(q['line'],*q['interval']) for q in info})==len(info),'distinct native source caret interval for every footer character, no recycled aliases')
 return info
def distinct_native_ink_pair(qualifying):
 def outside(p,r):return not(r[0]<=p[0]<r[2] and r[1]<=p[1]<r[3])
 return any(i!=j and ra!=rb and sum(outside(p,rb) for p in pa)>=2 and sum(outside(p,ra) for p in pb)>=2 for i,(ra,pa) in enumerate(qualifying) for j,(rb,pb) in enumerate(qualifying))
def pinned_locator_clip(rect,scroll):
 l,t,r,z=rect;dx,dy=scroll
 demand(all(type(v) in (int,float) and math.isfinite(v) for v in (l,t,r,z,dx,dy)),'finite actual native clip and scroll')
 return (math.floor(l+dx+1e-3),math.floor(t+dy+1e-3),math.ceil(r+dx-1e-3),math.ceil(z+dy-1e-3))
def exact_visual_clip(a):
 W,H=a['viewport'];q=[0,0,W,H]
 for n in a['ancestors']:
  cl=n['client']
  if n['overflow'][0] in ['hidden','clip','scroll','auto']:q[0]=max(q[0],cl[0]);q[2]=min(q[2],cl[2])
  if n['overflow'][1] in ['hidden','clip','scroll','auto']:q[1]=max(q[1],cl[1]);q[3]=min(q[3],cl[3])
 return q
def only_one_pixel_bottom_spill(a):
 # Scope only real original chart after ordinary locator scroll. No generic
 # viewport tolerance: this identifies a necessary pre-capture scroll only.
 l,t,r,z=a['rect'];W,H=a['viewport'];L,T,R,B=a['clip']
 return a['id'] in ['panel-plot','network-plot'] and a['selector']=='#'+a['id'] and a['tag']=='svg' and a['top'] is a['documentOwner'] is a['connected'] is True and type(a['dpr']) in (int,float) and a['dpr']==1 and a['visualViewport']['scale']==1 and a['visualViewport']['offsetTop']==a['visualViewport']['offsetLeft']==0 and all(absolute_clock(x) for x in (l,t,r,z,W,H,*a['scroll'])) and a['scroll'][0]==0 and 0<=l<r<=W and 0<=t<z and z-t<=H and 0<z-H<=1 and L<=l<r<=R and T<=t<B==H and exact_visual_clip(a)==a['clip'] and all(n['visibility']=='visible' and n['display']!='none' and float(n['opacity'])>0 and (n['overflow'][0] not in ['hidden','clip','scroll','auto'] or n['client'][0]<=l<r<=n['client'][2]) and (n['overflow'][1] not in ['hidden','clip','scroll','auto'] or n['client'][1]<=t<z<=n['client'][3]) for n in a['ancestors'])
def verify_native_scroll_result(e):
 # The old native V8 receipt identified a nonundefined value, not its kind.
 # New acceptance requires actual same-realm branded Promise and exact typed
 # native plain ScrollResult dictionary, with observed callback chronology.
 o=e['returnObservation']
 demand(type(o) is dict and set(o)=={'type','sameRealmPrototype','instanceOf','intrinsicThen','brandAccepted','outcome','fulfilledAt','fulfilled'} and o['type']=='object' and o['sameRealmPrototype'] is o['instanceOf'] is o['brandAccepted'] is True and o['intrinsicThen']=='function then() { [native code] }' and o['outcome']=='fulfilled','exact original same-realm native Promise prototype and successful captured intrinsic then brand, no other thenable/direct return')
 v=o['fulfilled']
 expected={'type':'object','plain':True,'keys':['interrupted'],'data':True,'valueType':'boolean','value':False,'writable':True,'enumerable':True,'configurable':True}
 demand(exact_typed_witness(v,expected),'actual native Promise fulfilled exact plain ScrollResult own data property interrupted Boolean false, no interrupted/extra/accessor/alternate result')
 demand(absolute_clock(o['fulfilledAt']) and e['issuedAt']<=e['returnedAt']<=o['fulfilledAt']<=e['settledAt'],'actual finite native Promise fulfillment chronology after return and before settled snapshot')
 return True
def verify_locator_alignment(receipt,actual,raw):
 import copy
 q=receipt;demand(type(q) is dict and set(q)=={'before','action','after'},'exact actual preexisting locator scroll alignment receipt')
 b=q['before'];a=q['after'];e=q['action'];vb=b['visual'];va=a['visual']
 demand(type(e) is dict and set(e)=={'documentId','url','top','from','requested','to','nativeFunction','returnObservation','issuedAt','returnedAt','settledAt','events'},'exact current native scrollTo action witness roster, no stale/unknown/missing result or clock field')
 demand(only_one_pixel_bottom_spill(vb),'sole measured native original chart bottom excess (0,1] before genuine scroll, no other ancestor clip')
 demand(exact_typed_witness(va,actual) and b['raw']==a['raw']==raw and type(b['writes']) is type(a['writes']) is int and b['writes']==a['writes']==vb['writes']==va['writes']==0 and exact_typed_witness(b['dom'],a['dom']) and b['dom']['authority']=='Exclusive writer lease' and b['dom']['visibility']=='visible' and b['dom']['unknown'] is b['dom']['exportDisabled'] is b['dom']['modal'] is False and b['nativeLost'] is a['nativeLost'] is False and all(absolute_clock(x) for x in (vb['at'],b['at'],e['issuedAt'],e['returnedAt'],e['settledAt'],va['at'],a['at'])) and vb['at']<=b['at']<=e['issuedAt']<=e['returnedAt']<=e['settledAt']<=va['at']<=a['at'],'genuine current raw/authority/DOM/native context and actual pre/post visual receipt clock')
 demand(e['documentId']==vb['documentId']==va['documentId'] and e['url']==vb['url']==va['url'] and e['top'] is True and type(e['nativeFunction']) is str and e['nativeFunction']=='function scrollTo() { [native code] }' and exact_typed_witness(e['from'],vb['scroll']) and exact_typed_witness(e['to'],va['scroll']) and exact_typed_witness(e['requested'],[vb['scroll'][0],vb['scroll'][1]+1]) and exact_typed_witness(e['to'],e['requested']),'one genuine native window scrollTo exact +1 vertical CSS px, actual current owner and completed position, no inferred scroll')
 demand(verify_native_scroll_result(e),'exact observed native scroll Promise result')
 events=e['events'];demand(len(events)==1,'one actual corresponding native scroll observation');n=events[0];demand(n['isTrusted'] is n['currentWindow'] is True and type(n['targetDocument']) is type(n['targetWindow']) is bool and n['targetDocument']!=n['targetWindow'] and n['documentId']==e['documentId'] and exact_typed_witness(n['scroll'],e['to']) and absolute_clock(n['at']) and e['issuedAt']<=n['at']<=e['settledAt'],'genuine current native scroll event with exact actual resulting coordinates')
 # The actual native DOM after scroll must be a strict translation of the
 # existing same source, not resized/reflowed/scaled or clipped by another owner.
 shift=lambda r:[r[0],r[1]-1,r[2],r[3]-1]
 c=copy.deepcopy(vb);c['scroll']=e['to'];c['rect']=shift(c['rect'])
 for n in c['ancestors']:n['rect']=shift(n['rect']);n['client']=shift(n['client'])
 c['clip']=exact_visual_clip(c)
 for line in c['texts']:
  line['rect']=shift(line['rect'])
  for ch in line['chars']:ch['rects']=[shift(z) for z in ch['rects']]
  for span in line['sourceSpans']:span['rects']=[shift(z) for z in span['rects']]
  if line['wholeRange'] is not None:line['wholeRange']=[shift(z) for z in line['wholeRange']]
 for k in ['admitted','reads','draws','at']:c[k]=va[k]
 demand(exact_typed_witness(c,va) and type(vb['reads']) is type(va['reads']) is type(vb['draws']) is type(va['draws']) is int and vb['reads']<=va['reads'] and vb['draws']<=va['draws'],'actual same native element/source text, geometry, ancestors, viewport and whole chart data, exact observed +1 translation only')
 l,t,r,z=va['rect'];W,H=va['viewport'];L,T,R,B=va['clip'];demand(0<=l<r<=W and 0<=t<z<=H and L<=l<r<=R and T<=t<z<=B,'actual native post-scroll whole chart fully visible; no tolerance or crop waiver')
 return True
def visual_source_bracket(a,b,image,viewport_shot=False):
 fields=['selector','id','tag','documentId','url','top','documentOwner','connected','viewport','scroll','dpr','visualViewport','rect','clip','ancestors','texts','sourceName','viewBox','data','shapes','writes']
 demand(all(exact_typed_witness(a[k],b[k]) for k in fields) and a['top'] is a['documentOwner'] is a['connected'] is True and a['dpr']==1 and a['visualViewport']['scale']==1 and a['visualViewport']['offsetTop']==a['visualViewport']['offsetLeft']==0 and a['scroll'][0]==0 and type(a['writes']) is int and absolute_clock(a['at']) and absolute_clock(b['at']) and a['at']<=b['at'],'same actual native source element before and after existing screenshot, no hidden scroll or source write')
 l,t,r,z=a['rect'];W,H=a['viewport'];L,T,R,B=a['clip'];demand(0<=l<r<=W and 0<=t<z<=H and L<=l<r<=R and T<=t<z<=B and all(n['visibility']=='visible' and n['display']!='none' and float(n['opacity'])>0 for n in a['ancestors']),'actual full existing native element visible within viewport and ancestor clips')
 # Explicit recomputation from actual native ancestor client clip, not trusted
 # declared final clip rectangle.
 q=[0,0,W,H]
 for n in a['ancestors']:
  cl=n['client']
  if n['overflow'][0] in ['hidden','clip','scroll','auto']:q[0]=max(q[0],cl[0]);q[2]=min(q[2],cl[2])
  if n['overflow'][1] in ['hidden','clip','scroll','auto']:q[1]=max(q[1],cl[1]);q[3]=min(q[3],cl[3])
 demand(q==a['clip'],'actual independently reconstructed native viewport/ancestor clipping')
 # Pinned Playwright 1.57 screenshotElement uses document coordinates and
 # helper.enclosingIntRect (1e-3 edge epsilon), Chromium doc clip scale 1.
 iw,ih=image.size;dx,dy=a['scroll'];docclip=pinned_locator_clip(a['rect'],a['scroll'])
 demand((iw,ih)==(W,H) if viewport_shot else (iw,ih)==(docclip[2]-docclip[0],docclip[3]-docclip[1]),'actual existing viewport or pinned exact enclosing locator screenshot extent')
 sx=sy=1;x0,y0=(0,0) if viewport_shot else (docclip[0]-dx,docclip[1]-dy)
 result=[]
 for line in a['texts']:
  x,y,X,Y=line['rect'];demand(line['visible'] is True and line['owner'] is True and l<=x<X<=r and t<=y<Y<=z and line['text'] and ''.join(c['ch'] for c in line['chars'])==''.join(ch for ch in line['text'] if not ch.isspace()),'actual exact native source label text, no empty/wrong owner')
  fg=css_rgb(line['foreground']);bg=css_rgb(line['background']);demand(fg!=bg,'actual native source foreground distinct from background')
  footer=a['id'] in ['scope-footer','rights-footer'];progress=source_text_order(line,True) if footer else [{'ordinal':i,'line':0,'interval':[x['rects'][0][0],x['rects'][0][2]]} for i,x in enumerate(line['chars'])];chars=[];ink=[];lastPixel={};inkLines=set();qualifying=[]
  for item,ordpoint in zip(line['chars'],progress):
   demand(len(item['ch'])==1 and len(item['rects'])==len(item['owners'])==1 and item['owners'][0] is True,'actual complete nonspace native character Range and source DOM owner')
   A,C,D,E=item['rects'][0];demand(l<=A<D<=r and t<=C<E<=z and E-C>=9,'actual full nonspace source-relative Range within current visible element')
   lo,hi=ordpoint['interval'] if footer else (A,D)
   u=max(0,math.floor((max(A,lo)-x0)*sx));v=max(0,math.floor((C-y0)*sy));uu=min(iw,math.ceil((min(D,hi)-x0)*sx));vv=min(ih,math.ceil((E-y0)*sy));demand(u<uu and v<vv,'actual native glyph Range/caret projected to screenshot source pixels')
   region=(u,v,uu,vv)
   if footer:
    prev=lastPixel.get(region);demand(prev is None,'native adjacent glyph-region overlap permitted, but every nonspace original source caret has its own distinct raster region, no recycled alias')
    lastPixel[region]=ordpoint['ordinal']
   # Actual CSS contrast direction, not exact OCR or font raster equivalence:
   # demand support at distinct real character ranges in every actual label.
   pixels=[image.getpixel((xx,yy)) for xx in range(u,uu) for yy in range(v,vv)];amount=sum(math.dist(px,fg)<math.dist(px,bg) for px in pixels);directional=sum(sum((px[k]-bg[k])*(fg[k]-bg[k]) for k in range(3))>0 for px in pixels)
   # Nonzero presence in this exact distinct native caret raster interval,
   # rather than a fixed ink coverage, character width or OCR threshold.
   if footer:demand(directional>0,'actual nonzero native foreground-direction pixel within every distinct footer source character interval')
   chars.append({'char':item['ch'],'ordinal':ordpoint['ordinal'],'line':ordpoint['line'],'rect':[u,v,uu,vv],'pixels':amount,'foregroundPresence':directional})
   if amount>=2:ink.append([u,v,uu,vv]);inkLines.add(ordpoint['line']);qualifying.append((region,{(xx,yy) for xx in range(u,uu) for yy in range(v,vv) if math.dist(image.getpixel((xx,yy)),fg)<math.dist(image.getpixel((xx,yy)),bg)}))
  demand(len(ink)>=min(3,len(chars)) and (len(chars)==1 or len({tuple(v) for v in ink})>=min(2,len(chars))),'actual spatial native ink within multiple genuine source text Ranges, not unrelated one-pixel PNG')
  if len(chars)>1:demand(distinct_native_ink_pair(qualifying),'distinct actual qualifying source character ink outside the other character enclosure')
  if footer:demand(inkLines=={q['line'] for q in progress},'actual distinct source-relative image support on every true native footer line, never a recycled patch')
  result.append({'text':line['text'],'chars':chars,'supported':len(ink)})
 demand(result,'actual nonempty source text geometry/image support')
 return result
def exact_chart_visual(name,v,chart):
 # Actual DOM original shape/text roster from existing locator capture;
 # independent math proof alone is insufficient.
 source=chart['plan'] if name=='panel-plot' else chart['report'];demand(v['id']==name and v['tag']=='svg' and v['data']==source['data'],'actual same exact original chart/source dataset')
 shapes=v['shapes'];tags=[e['tag'] for e in shapes];texts=[e['text'] for e in shapes if e['tag']=='text'];demand(texts==[e['text'] for e in v['texts']],'actual native SVG text children match visible source label roster')
 if name=='panel-plot':
  wanted=['Nominal lattice · dry footprints*','36 × 30 nominal cells · 25 mm pitch*','A · brass','B · teal','Read-only symbolic plan'];demand(texts==wanted and tags==['text','rect']+['circle']*1080+['rect','rect']+['rect']*len(source['intersection'])+['text']*4,'actual full original nonempty lattice text/shape roster')
  cells=[x['attrs'] for x in shapes if x['tag']=='circle'];demand(all(c['data-cell']==z['cell'] and float(c['cx'])==z['cx'] and float(c['cy'])==z['cy'] and float(c['r'])==.72 and c['class']=='lattice-dot' for c,z in zip(cells,source['cells'])),'exact visible original native lattice geometry')
  props=[x['attrs'] for x in shapes if 'data-mount' in x['attrs']];demand(len(props)==2 and all(a['data-mount']==b['id'] and a['data-active']==b['active'] and all(float(a[k])==b[k] for k in ['x','y','width','height']) for a,b in zip(props,source['props'])),'exact same visible original virtual prop shapes')
  overlaps=[x['attrs'] for x in shapes if 'data-ideal-overlap' in x['attrs']];demand(len(overlaps)==len(source['intersection']) and all(all(float(a[k])==b[k] for k in ['x','y','width','height']) for a,b in zip(overlaps,source['intersection'])),'exact original visible ideal overlap region')
 else:
  r=chart['diagnostic']['report'];rnd=lambda x:format(math.floor(x*1000+.5)/1000,'.3f').rstrip('0').rstrip('.') or '0';dtext=lambda x:'Not defined' if x is None else rnd(x)+' mm'
  wanted=['Ideal envelope comparison*','Center distance',dtext(r['centerDistanceMm']),'Edge gap',dtext(r['edgeGapMm']),'0','400','800','1200','Nominal length (mm)*','Volume intersection',rnd(r['overlapMm3'])+' mm³','0k','35k','70k','105k','Ideal intersection (mm³)*','Not a physical clearance result'];demand(texts==wanted==source['texts'] and tags.count('text')==18 and tags.count('line')==9 and tags.count('rect')==3+len(source['lengths']) and set(tags)=={'text','rect','line'},'actual full original nonempty finite report plot text/shape roster')
  bars=[x['attrs'] for x in shapes if x['attrs'].get('class') in ['lengthbar','gapbar','volumebar']];demand(len(bars)==len(source['lengths']) and all(a['class']==b['cls'] and all(float(a[k])==b[k] for k in ['x','y','width','height']) for a,b in zip(bars,source['lengths'])),'exact visible original finite report plot bar geometry')
def label_proof(v,q,d):
 immutable_admitted_frames(q)
 names={'anchors':['mount_A','mount_B'],'recess':['breadboard'],'panel':['inactive_panel'],'casters':['casters']}[v];labels={'mount_A':'* Dry prop A','mount_B':'* Dry prop B','breadboard':'* Recess floor','inactive_panel':'* Inactive faceplate','casters':'* Fixed caster silhouette'};metric=q['metric'];scene=q['scene'];state=raw(q['raw'])['state'];rect=[q['canvas'][k] for k in ['left','top','right','bottom']]
 source=native_admitted(d,q['admittedBefore'],scene,q['raw'],rect,metric['metrics']);demand(source==native_admitted(d,q['admittedAfter'],scene,q['raw'],rect,metric['metrics']) and admitted_identity(q['admittedBefore'])==admitted_identity(q['admittedAfter'])==admitted_identity(metric['admittedAfter']),'same actual admitted metric source and camera through native existing macro label screenshot')
 im=Image.open(d/q['image']['file']).convert('RGB');demand(len(q['visualBefore'])==len(q['visualAfter'])==len(names),'exact actual native macro label visual roster')
 for x,b,a,name in zip(q['labels'],q['visualBefore'],q['visualAfter'],names):
  demand(x['text']==labels[name] and b['sourceName']==a['sourceName']==name and b['documentId']==a['documentId']==q['admittedBefore']['frame']['documentId'] and b['rect']==a['rect']==x['rect'] and [z['text'] for z in b['texts']]==[labels[name]],'exact actual native original macro label, source bounds and literal text')
  same_ray(actual_ray(d,scene,state,rect,*x['anchor']),x['hit']);visual_source_bracket(b,a,im,True)
 demand([x['name'] for x in q['labels']]==names and not q['writes'],'actual exact named source label roster');c=q['canvas']
 for x in q['labels']:
  l,t,r,b=x['rect'];demand(x['own'] is True and x['hit']['sourceNode']==x['name'] and x['hit']['source'] is True and x['pointerEvents']=='none' and x['text'].startswith('* ') and x['height']>=12 and c['left']<=l<r<=c['right'] and c['top']<=t<b<=c['bottom'] and x['range'] and all(l<=a<z<=r and t<=y<w<=b and w-y>=9 for a,y,z,w in x['range']),'actual native source label and visible Range DOM geometry, not OCR')
def narrow_proof(q,w,h,theme,seeds,d):
 demand(q['root'][0]==q['root'][1] and q['body']<=q['root'][1] and q['scrollX']==0 and q['viewport']==[w,h] and q['theme']==theme and q['raw']==seeds[q['fixture']]['raw'] and q['writes']==0,'actual narrow viewport no horizontal page overflow/write')
 _,e=canonical_chart(q['raw']);diagnostic_equal(q['state'],e);chart_proof(q['chartProof'])
 demand(list(q['charts'])==['panel-plot','network-plot'],'exact two original native chart IDs, never empty visual roster')
 for name,c in q['charts'].items():
  l,t,r,b=c['rect'];width=r-l;kind='compact' if width<=540 else 'intermediate' if width<=720 else 'wide';W=360 if kind=='compact' else 720;H=388 if name=='panel-plot' else 344
  demand(c['presentation']==kind and c['viewBox']==f'0 0 {W} {H}' and 0<=l<r<=q['root'][1] and all(v['height']>=9 for v in c['texts']),'actual native responsive chart all text >=9 CSS')
  for i,a in enumerate(c['texts']):
   x,y,z,k=a['rect'];demand(l<=x<z<=r and t<=y<k<=b,'actual native complete SVG text')
   for f in c['texts'][i+1:]:
    X,Y,Z,K=f['rect'];demand(z<=X or Z<=x or k<=Y or K<=y,'actual SVG text boxes nonoverlap')
  im=Image.open(d/c['image']['file']).convert('RGB');demand('alignment' in c,'current actual chart alignment presence, no retrofit of old capture');if_alignment=c['alignment'];aline=d/f"chart-{q['fixture']}-{theme}-{w}-{name}-alignment-actual.json";preline=d/f"chart-{q['fixture']}-{theme}-{w}-{name}-alignment-before.json"
  if if_alignment is not None:demand(exact_typed_witness(read(aline),if_alignment) and exact_typed_witness(read(preline),if_alignment['before']),'exact retained native pre-action and full alignment witnesses');verify_locator_alignment(if_alignment,c['visualBefore'],q['raw'])
  else:demand(not aline.exists() and not preline.exists(),'no unreported measured native alignment for already full-visible chart')
  exact_chart_visual(name,c['visualBefore'],q['chartProof']);demand(c['visualBefore']['viewport']==[w,h] and c['visualBefore']['writes']==q['writes']==0 and c['visualBefore']['viewBox']==c['viewBox'] and [x['text'] for x in c['texts']]==[x['text'] for x in c['visualBefore']['texts']],'same native original current chart text/geometry after real locator scroll');visual_source_bracket(c['visualBefore'],c['visualAfter'],im);demand(im.getextrema()[0][0]!=im.getextrema()[0][1] and im.width>0 and im.height>0,'actual native nonblank chart')
 demand([v['id'] for v in q['footers']]==['scope-footer','rights-footer'] and len({x['visualBefore']['documentId'] for x in [*q['charts'].values(),*q['footers']]})==1,'both exact native footer elements and same actual current chart/footer document')
 for f in q['footers']:
  l,t,r,b=f['rect'];expect={'scope-footer':'* Authored documentary annotations and mathematical envelope comparison. No actual mounting, optical path, vibration, clearance, calibration, measurement or instrument operation is simulated.','rights-footer':'Reference links identify documentary family and nominal source dimensions only. No manufacturer images, meshes or manual pages are reproduced; no installed configuration or qualified hardware is asserted.'}[f['id']]
  demand(f['text']==expect and ''.join(v['ch'] for v in f['chars'])==''.join(ch for ch in expect if not ch.isspace()) and all(len(v['ch'])==1 and len(v['rects'])==1 and all(l<=x<z<=r and t<=y<k<=b and k-y>=9 for x,y,z,k in v['rects']) for v in f['chars']),'actual every native nonspace source footer character Range, no clip')
  demand(f['visibility']=='visible' and f['client']==f['scroll'] and 0<=l<r<=q['root'][1] and f['range'] and all(l<=x<z<=r and t<=y<k<=b and k-y>=9 for x,y,z,k in f['range']),'actual intact footer text Range')
  im=Image.open(d/f['image']['file']).convert('RGB');vb,va=f['visualBefore'],f['visualAfter'];demand(vb['id']==va['id']==f['id'] and vb['viewport']==[w,h] and vb['writes']==q['writes']==0 and [x['text'] for x in vb['texts']]==[expect],'exact visible actual same original footer source text and viewport after locator scroll');visual_source_bracket(vb,va,im);demand(im.width>0 and im.height>0 and im.getextrema()[0][0]!=im.getextrema()[0][1],'actual native full footer screenshot nonblank, no OCR claim')
 demand(len(q['table'])==2 and q['table']==q['chartProof']['table'],'actual complete virtual math table')
def lattice_proof(q,d):
 immutable_admitted_frames(q)
 a=q['before'];b=q['after'];scene=q['scene'];rows=q['cells'];demand(a['raw']==b['raw'] and a['writes']==b['writes']==0 and b['reads']>a['reads'] and b['draws']==a['draws'] and scene['mode']=='refined' and scene['view']=='top' and len(rows)==1080,'actual exhaustive read-only native original source lattice')
 row=q['metric'];rect=q['rect'];f=q['admittedBefore'];z=q['admittedAfter'];demand(row['mode']=='refined' and row['view']=='top' and row['raw']==a['raw'] and row['rect']==rect and all(scene[k]==row['scene'][k] for k in FIELDS) and f==row['admittedAfter'] and f['frame']['id']==z['frame']['id'] and admitted_identity(f)==admitted_identity(z),'same actual top fixed metric/admitted image/camera/source frame throughout read-only lattice')
 m=native_admitted(d,f,scene,a['raw'],rect,row['metrics']);demand(m==native_admitted(d,z,scene,a['raw'],rect,row['metrics']),'same actual top original mesh UUID/attributes/current native camera')
 state=raw(a['raw'])['state'];demand(state['pos']==PRESETS['clear'],'original rest fixture');floor=occluded=0
 for n,e in enumerate(rows):
  col,row=n%36,n//36;h=e['hit'];demand(e['col']==col and e['row']==row and e['own'] is True and h['source'] is True and h['origin']=='original-documentary-source','exact native ordered original ray owner');X,Z=cell_center({'col':col,'row':row});p=mul(scene['projection'],mul(scene['worldInverse'],[X,.782,Z,1]));ndc=[v/p[3] for v in p[:3]];x=rect[0]+(ndc[0]+1)*(rect[2]-rect[0])/2;y=rect[1]+(1-ndc[1])*(rect[3]-rect[1])/2
  demand(all(abs(v-w)<1e-9 for v,w in zip(ndc,e['ndc'])) and abs(x-e['x'])<1e-7 and abs(y-e['y'])<1e-7 and abs(h['point'][0]-X)<1e-7 and abs(h['point'][2]-Z)<1e-7,'actual exact native nominal center projection/real intersection')
  cpu=actual_ray(d,scene,state,rect,e['x'],e['y']);same_ray(cpu,h);demand(h['authored'] is False and h['instance'] is None and e['admitted']==f['frame']['id'] and isinstance(e['meshUUID'],str) and e['meshUUID']==m[('original-documentary-source',cpu['nodeIndex'],cpu['primitive'])] and e['meshUUID'] in {z['uuid'] for z in f['frame']['submissions']},'actual original nearest source mesh UUID/primitive same current admitted camera; not authored proxy')
  A=11<=col<=13 and 13<=row<=15;B=15<=col<=17 and 13<=row<=15
  if A or B:occluded+=1;demand(h['sourceNode']==('mount_A' if A else 'mount_B') and h['action']=='select' and h['value']==('A' if A else 'B') and h['point'][1]>.782,'actual original prop occlusion wins')
  else:floor+=1;demand(h['sourceNode']=='breadboard' and h['primitive']==0 and h['action']=='place' and h['value']==f'{col},{row}' and abs(h['point'][1]-.778599999954924)<1e-8,'actual original recess floor no through hit')
 demand((floor,occluded)==(1062,18),'complete actual 1080 original source rays');return {'floor':floor,'occluded':occluded}
def native_capture_activation(c,target,name,before):
 i=c['id'];d=c['down'];probe=c['moveProbe'];a=c['activated'];pair=a['pair'];down=d['event'];got=a['got'];move=a['move']
 demand(d['pending'] is True and down in pair and got in pair and move in pair and pair.index(down)<pair.index(got)<pair.index(move) and down['type']=='pointerdown' and got['type']=='gotpointercapture' and move['type']=='pointermove' and sum(v['type']=='pointerdown' for v in pair)==sum(v['type']=='gotpointercapture' for v in pair)==1 and all(v['trusted'] and v['primary'] and v['pointerType']=='mouse' and v['id']==i and v['targetCanvas'] and v['currentCanvas'] for v in [down,got,move]) and down['primary'] and down['buttons']==1 and down['own'] and move['buttons']==1 and move['own'],'actual trusted native down then established same-ID capture then tiny move, not pending only')
 demand(a['held'] and a['own'] and probe['own'] and 0<math.dist([target['x'],target['y']],[probe['x'],probe['y']])<=1 and 0<math.dist([down['x'],down['y']],[move['x'],move['y']])<=1 and all(h['sourceNode']==name and h['source'] and h['passive'] and not h['authored'] and h['action'] is None for h in [probe['hit'],a['hit']]),'actual same original source nearest/owner through genuine tiny movement')
 demand(all(a[k]==before[k] for k in ['raw','writes','last','status','inspection']) and not any(v['type'] in ['pointercancel','pointerleave','lostpointercapture','pointerup'] for v in pair),'actual no unrelated cancel or state/write/selection during capture acquisition')
def native_document_synthetic(d,q):
 native_frame_join(q,'mouse');pointer_geometry(d,q,fixed=False)
 name='casters';native_ray(q,name);native_capture_activation(q['capture'],q['target'],name,q['before']);c=q['capture'];r=q['documentSynthetic'];a=q['after'];b=q['before'];i=c['id'];pair=[e for e in a['pair'] if e['type'] in ['pointerdown','pointerup']]
 demand(r['before']==r['after'] and r['before']['held'] and r['before']['writable'] and r['before']['lease'] and not r['before']['unknown'] and r['before']['camera'] is not None and r['before']['raw']==b['raw'] and r['before']['writes']==b['writes'] and r['before']['last']==b['last'] and r['before']['status']==b['status'] and r['before']['inspection']==b['inspection'] and r['before']['metrics']==b['metrics'],'actual unchanged camera/capture/body/authority/raw/input across direct document-target synthetic events')
 demand([e['type'] for e in r['events']]==['pointermove','pointerup'] and [e['buttons'] for e in r['events']]==[1,0] and all(not e['isTrusted'] and e['id']==i and e['targetDocument'] and e['currentDocument'] and math.dist([e['x'],e['y']],[c['moveProbe']['x'],c['moveProbe']['y']])>4 for e in r['events']) and q['errorsBefore']==q['errorsAfter']==0,'actual distinctly untrusted same-active-ID ownerDocument events, no native error')
 demand(all(e['id']==i for e in pair) and math.dist([pair[0]['x'],pair[0]['y']],[pair[1]['x'],pair[1]['y']])<=1 and a['last']['sourceNode']==name and a['last']!=b['last'],'subsequent genuine up still makes correct distinct passive inspection')
 state=raw(b['raw'])['state'];h=actual_ray(d,b['scene'],state,rect_of(pair[0]),pair[0]['x'],pair[0]['y']);j=actual_ray(d,r['before']['camera'],state,rect_of(pair[1]),pair[1]['x'],pair[1]['y']);demand(h and j and h['sourceNode']==j['sourceNode']==name and h['action'] is j['action'] is None and all(h[k]==j[k] for k in ['nodeIndex','primitive','value']) and all(abs(x-y)<1e-7 for x,y in zip(j['point'],a['last']['point'])),'independent actual source during genuine tiny camera movement')
def native_lost_authority(d,c,b,a,target):
 phases=['beforeDown','established','lostBeforeUp','afterUp'];labels=['before-down','established','lost-before-up','after-up'];rows=c['authority'];demand(set(rows)==set(phases),'four distinct native lock authority phases')
 anchor=rows[phases[0]];i=c['id'];pair=a['pair'];seq=[v for v in pair if v['type'] in ['pointerdown','gotpointercapture','lostpointercapture','pointerup']]
 for k,label in zip(phases,labels):
  q=rows[k];before=q['before'];locks=q['locks'];dom=before['dom']
  demand(q['phase']==label and isinstance(q['documentId'],str) and len(q['documentId'])==36 and q['documentId']==anchor['documentId'] and q['page']==anchor['page'] and q['document']==anchor['document']==1 and q['url']==anchor['url']==q['origin']+'/equipment-prototypes/11-06/current/' and q['origin']==anchor['origin'] and q['origin'].startswith('http://127.0.0.1:') and q['top'] is True and q['canvasConnected'] is True and q['lockManager'] is True and '[native code]' in q['nativeQuery'],'same exact actual current top document and unpatched native LockManager query')
  demand(q['writable'] is True and q['lease'] is True and q['unknown'] is False and q['metrics']==b['metrics'] and q['last']==b['last'] and q['own'] is True and q['hit']['sourceNode']=='inactive_panel' and q['hit']['origin']=='original-documentary-source' and q['hit']['source'] is True and q['hit']['passive'] is True and q['hit']['authored'] is False and q['hit']['action'] is None,'current exact writer/lease/known/source ray and geometry at all native phases')
  demand(before==q['preQuery']==q['postQuery'] and q['preQueryReads']==q['postQueryReads'] and before['status']==b['status'] and before['inspection']==b['inspection'] and before['raw']==b['raw'] and before['writes']==b['writes'] and dom['visibility']=='visible' and dom['unknown'] is False and dom['authority']=='Exclusive writer lease' and dom['exportDisabled'] is False and dom['modal'] is False,'passive query and current authority DOM unchanged: no own write, input or underlying draw')
  demand(locks==anchor['locks'] and not locks['pending'] and len(locks['held'])==1 and locks['held'][0]['name']=='bts.instrument.11-06.current.v1' and locks['held'][0]['mode']=='exclusive' and isinstance(locks['held'][0]['clientId'],str) and bool(locks['held'][0]['clientId']),'exact same native exclusive lock name/client with zero pending')
  demand(q['pointerId']==(None if k=='beforeDown' else i) and q['capture'] is (None if k=='beforeDown' else k=='established'),'same actual capture identity at four phases')
  rect=q['rect'];same_ray(actual_ray(d,q['scene'],raw(b['raw'])['state'],[rect[z] for z in ['left','top','right','bottom']],q['x'],q['y']),q['hit']);demand(native_admitted(d,q['admitted'],q['scene'],b['raw'],[rect[z] for z in ['left','top','right','bottom']],b['metrics'],False)==native_roots(d,b['admitted'],b['scene'],b['raw'],b['metrics']) and admitted_identity(q['admitted'])==admitted_identity(b['admitted']),'actual native admitted original current source and camera in all four native capture phases')
 expected=[(v['x'],v['y']) for v in [target,c['activated']['move'],target,target]];demand(all((rows[k]['x'],rows[k]['y'])==xy for k,xy in zip(phases,expected)),'four actual native nearest source ray coordinates correspond to exact native down/move/return')
 ts=[rows[k]['at'] for k in phases];demand(all(math.isfinite(x) for x in ts) and ts[0]<=seq[0]['at']<=seq[1]['at']<=ts[1]<=seq[2]['at']<=ts[2]<=seq[3]['at']<=ts[3] and all(x<y for x,y in zip(ts,ts[1:])),'native four-phase authority chronological bracket around genuine input')
 cs=[rows[k]['before']['canvasEvents'] for k in phases];demand(all(x<y for x,y in zip(cs,cs[1:])) and cs[0]>=b['canvasEvents'] and cs[3]>=b['canvasEvents']+len(pair),'actual native input counters increase only across distinct genuine phases')
def native_lost_capture(d,r):
 c=r['extra'];target=r['target'];b=r['before'];a=r['after'];i=c['id'];native_capture_activation(c,target,'inactive_panel',b);l=c['beforeUp'];pair=a['pair'];seq=[v for v in pair if v['type'] in ['pointerdown','gotpointercapture','lostpointercapture','pointerup']]
 demand([v['type'] for v in seq]==['pointerdown','gotpointercapture','lostpointercapture','pointerup'] and all(v['trusted'] and v['id']==i and v['targetCanvas'] and v['currentCanvas'] for v in seq) and seq[0]==c['down']['event'] and seq[1]==c['activated']['got'] and seq[2]==l['lost'] and seq[2] in l['pair'] and l['pair']==pair[:len(l['pair'])] and not any(v['type']=='pointerup' for v in l['pair']) and c['wasHeld'] and not c['heldAfterRelease'] and not l['held'],'actual established got then native release and observed trusted lost before actual native up, exact raw event chronology')
 demand(l['own'] and l['hit']['sourceNode']=='inactive_panel' and l['hit']['source'] and l['hit']['passive'] and l['hit']['action'] is None and all(l[k]==b[k] for k in ['raw','writes','last','status','inspection']) and all(v['own'] and v['id']==i and math.dist([seq[0]['x'],seq[0]['y']],[v['x'],v['y']])<=1 for v in pair if v['type']=='pointermove' and v['buttons']==1) and not any(v['type'] in ['pointercancel','pointerleave'] for v in pair),'genuine tiny bounded movement; actual no unrelated drag/leave/cancel or selection')
 demand(b['last']['sourceNode']=='casters' and a['last']==b['last'] and a['metrics']==b['metrics'] and a['own'] and a['hit']['sourceNode']=='inactive_panel' and a['hit']['source'] and a['hit']['passive'] and a['hit']['action'] is None,'prior distinct inspection remains unchanged after capture loss, same original nearest source and stationary geometry')
 native_lost_authority(d,c,b,a,target)
def native_ray(q,name,kind='mouse'):
 h=q['target'];a=q['after'];b=q['before'];pair=[e for e in a['pair'] if e['type'] in ['pointerdown','pointerup']];demand(len(h['samples'])==9 and abs(h['dx'])<=4 and abs(h['dy'])<=4 and all(z['own'] and z['hit']['action'] is None and z['hit']['source'] and not z['hit']['authored'] and z['hit']['passive'] and z['hit']['sourceNode']==name and z['hit']['origin']=='original-documentary-source' for z in h['samples']),'native robust nearest passive source rays')
 demand([x['type'] for x in pair]==['pointerdown','pointerup'] and all(x['trusted'] and x['primary'] and x['button']==0 and x['targetCanvas'] and x['currentCanvas'] and x['own'] and x['pointerType']==kind for x in pair) and [x['buttons'] for x in pair]==[1,0] and pair[0]['id']==pair[1]['id'] and math.dist([pair[0]['x'],pair[0]['y']],[pair[1]['x'],pair[1]['y']])<=4,'actual genuine primary pair, exact canvas source owner and native type')
 demand(a['own'] and a['hit']['sourceNode']==name and a['hit']['action'] is None and a['last']['type']=='inspect' and a['last']['sourceNode']==name and a['last']['action'] is None and a['last']['source'] and a['metrics']==b['metrics'] and a['raw']==b['raw'] and a['writes']==b['writes'] and a['inspection']==a['last']['name'] and a['status'].startswith('Trusted native pointer · passive surface:'),'actual passive documentary name no change or write')
def validate(root,run,revision):
 metrics=pairs=charts=0;allimages=set();summary={};worker_receipts=[];publication=None
 for case in EXPECTED:
  p=root/f'sciencedesk-v9-{case}';demand(p.is_dir(),'missing actual case '+case);rec=read(p/'runner.json');res=read(p/'browser/case-result.json');d=p/'browser'
  demand((rec['run'],rec['attempt'],rec['sha'],rec['case'],rec['job'])==(run,'1',revision,case,'capture') and rec['runnerName'] and 'trackingID' in rec,'exact natural current-run hosted job receipt');worker_receipts.append(rec)
  demand(res['case']==case and res['revision']==revision and res['pass'] and not res['rawSourceOnly'] and not res['actualHardware'] and not res['actualProcess'] and not res['physicalQuest'],'actual standard-dist bounded case successful')
  if case!='integrity':demand(res['rendererReceipts'] and all('WebGL 2.0' in x['version'] and x['renderer'] for x in res['rendererReceipts']),'native actual WebGL2')
  local=read(p/'actual-http-selftest.json');rows=local['actualLoopbackHTTP'];demand(len(rows)==len(ROUTE_PINS)+1 and {r['path'] for r in rows}==set(ROUTE_PINS)|{'/qa-lifecycle-sink.html'} and local['scope']=='actual local raw pinned source HTTP server test, no browser or production dist claim','actual separate raw HTTP typed server fixture')
  for r in rows:
   path=r['path'];mime,_=type_rule(path);want=ROUTE_PINS[path] if path in ROUTE_PINS else [len(b'<!doctype html><title>Local QA navigation destination</title>'),SHA(b'<!doctype html><title>Local QA navigation destination</title>')];demand((r['bytes'],r['sha256'])==tuple(want) and r['contentType']==mime and r['contentLength']==str(want[0]) and r['actualLocalHTTP'],'actual original direct local response typed exact bytes without browser')
  fixture_tests=local['nativeFixtureHTTP'];demand([x['case'] for x in fixture_tests]==['integrity','lifecycle','early'] and all(x['actualLocalHTTP'] for x in fixture_tests),'actual separate loopback server fixture test case roster')
  for ft in fixture_tests:
   demand(ft['iconStreams'] and all(x['finished'] and x['written']==x['bytes']==2630 and x['sha256']==ROUTE_PINS['/favicon.ico'][1] and absolute_clock(x['issuedAt']) and absolute_clock(x['finishedAt']) and x['issuedAt']<=x['finishedAt'] and exact_header_rows(x['requestHeadersRaw'])==x['requestHeaders'] for x in ft['iconStreams']),'actual loopback raw-only icon server selftest receipts, not browser');probes={x['requestHeaders'].get('x-bts-qa-icon-probe'):x['requestHeaders'] for x in ft['iconStreams'] if x['requestHeaders'].get('x-bts-qa-icon-probe')};demand(set(probes)=={'local-fixture-direct-only','local-fixture-fetch-shaped-only'} and probes['local-fixture-fetch-shaped-only'].get('sec-fetch-dest')=='image' and probes['local-fixture-fetch-shaped-only'].get('sec-fetch-mode')=='no-cors' and probes['local-fixture-fetch-shaped-only'].get('sec-fetch-site')=='same-origin' and 'referer' in probes['local-fixture-fetch-shaped-only'] and not any(k in probes['local-fixture-direct-only'] for k in ['referer','sec-fetch-dest','sec-fetch-mode','sec-fetch-site']),'actual local direct and typed-fetch-shaped stream only, explicitly not browser');streams=ft['streams'];case_id=ft['case'];demand(len(streams)==(1 if case_id=='early' else 2),'exact actual local fixture streams')
   for stream in streams:
    path=stream['path'];rawsink=b'<!doctype html><title>Local QA navigation destination</title>'+ (b'' if case_id=='early' else b'<p>Independent local QA destination</p>')
    want=(ROUTE_PINS[path][0],TAMPER_PINS[path]) if case_id=='integrity' else (len(rawsink),SHA(rawsink));demand((stream['bytes'],stream['sha256'])==want and stream['written']==want[0] and stream['finished'] is True and stream['contentLength']==str(want[0]) and stream['contentType']==type_rule(path)[0] and stream['status']==200 and stream['cacheControl']=='no-store' and stream['method']=='GET' and not any(k in stream['requestHeaders'] for k in CONDITIONAL_FIELDS),'actual local independently pinned fixture body/header/stream, not native browser')
   if case_id=='integrity':demand({x['path'] for x in streams}==set(TAMPER_PINS) and len({x['page'] for x in streams})==2 and all(x['document']==1 and x['kind']=='one designated native HTTP poison' for x in streams),'exact two separate local fixture designations')
   else:demand(all(x['path']==SINK and x['kind']=='exact QA-owned native HTTP navigation destination' for x in streams),'exact local fixture sink variant')
  o=local['orbitRaw'];demand((o['bytes'],o['sha256'])==ORBIT_RAW and o['leadingBytes']==[239,187,191] and o['contentType']=='text/javascript; charset=utf-8' and o['contentLength']==str(ORBIT_RAW[0]) and o['cacheControl']=='no-store' and o['contentEncoding'] is None and o['conditional']==dict.fromkeys(CONDITIONAL_FIELDS) and o['url']==o['requestedURL'] and o['url'].endswith(ORBIT) and o['location'] is None and o['status']==200,'actual separate raw original OrbitControls counterpart verified at fixture, not new browser evidence')
  groups=read(d/'groups.json');scalar_tree(groups);g=check_groups(case,groups);immutable_admitted_frames(groups);demand(res['groups']==EXPECTED[case] and not read(d/'page-errors.json'),'no actual page errors/missing groups');images(groups,d,allimages)
  base,prov,responses,docs=provenance(d,res,case);demand(publication is None or publication==prov['published'],'same exact standard build publisher evidence');publication=prov['published']
  console=read(d/'console.json');demand(not [x for x in console if x['type'] in ['error','warning'] and not(case=='integrity' and x['type']=='error' and 'digest mismatch' in x['text'].lower()) and not(case=='gl' and ('context lost' in x['text'].lower() or 'context restored' in x['text'].lower()) and 'delete' not in x['text'].lower())],'unexpected actual warning/error')
  for runtime in ['node22','node24']:
   z=read(p/f'{runtime}-seeds.json');corpus=json.loads(z['canonical']);demand(z['canonicalSha256']==CANONICAL and SHA(z['canonical'].encode())==CANONICAL and len(z['canonical'].encode())==24178 and list(corpus['records'])==SEEDS and len(z['records'])==14 and all(z['records'][k]['raw']==json.dumps(v,ensure_ascii=False,separators=(',',':')) and SHA(z['records'][k]['raw'].encode())==z['records'][k]['sha256'] for k,v in corpus['records'].items()),'exact dual 14 portable canonical')
   for seed in z['records'].values():canonical_chart(seed['raw'])
   log=(p/f'{runtime}-tests.log').read_text();demand('# tests 109' in log and '# pass 109' in log and '# fail 0' in log and 'true CPU nearest original recess centers, 1062 floor actions' in log and 'actual integrated chooser trust/ownership gate' in log and 'each native response, body and digest boundary' in log and 'actual extracted genuine restored caption reflects retained current dry authority' in log,'exact both pinned tests and specific source regressions')

  demand((p/'node22-seeds.json').read_bytes()==(p/'node24-seeds.json').read_bytes(),'dual exact full seeds')
  seeds=read(p/'node22-seeds.json')['records']
  if case=='normal':
   x=g['initial-documentary-and-chart'];a=x['audit'];exact_graph(a,seeds['initial']['raw']);chart_proof(x['chart']);ident=a['metrics'];demand(not a['writes'],'initial unchanged')
   for name in ['inactive_panel','casters']:
    z=g['passive-original-'+name];native_source_ray(d,z['ray'],name);exact_graph(z['audit'],seeds['initial']['raw']);same_identity(z['audit'],ident);demand(not z['audit']['writes'],'passive no write')
   z=g['exclusive-documentary-comparison'];demand([v['metrics']['mode'] for v in z['rows']]==['source','prior','refined'],'three actual separate models')
   for a in z['rows']:exact_graph(a,seeds['initial']['raw']);same_identity(a,ident);demand(not a['writes'] and a['dom']['caseDisabled']==(a['metrics']['mode']!='refined'),'comparators readonly')
   for name in ['mount_A','mount_B','breadboard']:
    z=g['stationary-source-passive-'+name];native_source_ray(d,z['ray'],name);exact_graph(z['audit'],seeds['initial']['raw']);same_identity(z['audit'],ident);demand(z['audit']['metrics']['mode']=='source' and not z['audit']['writes'],'original stationary passive')
   before=seeds['initial']['raw']
   for label,name,t,v in [('select-A','mount_A','select','A'),('place-A','breadboard','place','0,0'),('select-B','mount_B','select','B'),('place-B','breadboard','place','20,15')]:
    z=g['original-'+label];r=z['ray'];native_source_ray(d,r,name,t,'mouse',v);chart_proof(z['chart']);same_identity(r['audit'],ident);demand(r['before']['raw']==before and z['chart']['raw']==r['audit']['raw'],'actual ordered source sequence');before=r['audit']['raw']
   for group,t,v in [('trusted-index-form','place','15,14'),('nominal-clear','preset','clear'),('nominal-collision','preset','collision'),('nominal-edge','preset','edge'),('nominal-reset','reset',None)]:
    z=g[group];a=z['audit'];exact_graph(a);same_identity(a,ident);chart_proof(z['chart']);demand(z['before']==before and raw(a['raw'])['journal']==raw(before)['journal']+[{'seq':len(raw(before)['journal'])+1,'type':t,'payload':v}] and a['writes'][-1]['raw']==a['raw'],'one genuine virtual event')
    if group=='trusted-index-form':demand(any(e['type']=='click' and e['id']=='place-cell' and e['isTrusted'] is True for e in z['events']) and all(any(e['type']=='input' and e['id']==k and e['isTrusted'] is True for e in z['events']) for k in ['field-col','field-row']),'actual native index form')
    else:demand(any(e['type']=='click' and e['act']==t and e['isTrusted'] is True for e in a['events']),'actual trusted preset/reset')
    before=a['raw']
   z=g['dry-export-canonical-reload'];a=z['audit'];exact_graph(a,before);b=(d/'downloads/canonical.json').read_bytes();q=(d/'downloads/diagnostic.json').read_bytes();demand(b.decode()==a['raw'] and SHA(b)==z['rawSHA'] and SHA(q)==z['reportSHA'] and json.loads(q)==a['diagnostic'] and not a['writes'] and z['oldDocument']!=z['newDocument'],'exact actual canonical reload and separate diagnostic')
  if case=='math':
   for seed in SEEDS:
    x=g['exact-canonical-'+seed];a=x['audit'];exact_graph(a,seeds[seed]['raw']);chart_proof(x['chart']);demand(read(d/'charts'/f'{seed}.json')==x['chart'] and not a['writes'] and not x['chart']['writes'],'exact actual 14 source inputs/chart')
   for seed in ['edge','diagonal','touch']:
    x=g['exact-dry-report-'+seed];a=x['audit'];exact_graph(a,seeds[seed]['raw']);b=(d/f'downloads/{seed}-dry-report.json').read_bytes();demand(SHA(b)==x['reportSHA'] and json.loads(b)==a['diagnostic'] and not a['writes'],'separate original runtime diagnostic')
   x=g['canonical-capacity-refusal'];a=x['audit'];exact_graph(a,seeds['capacity']['raw']);demand(x['before']==a['raw'] and len(raw(a['raw'])['journal'])==192 and not a['writes'] and a['dom']['caseDisabled'],'actual capacity refusal')
  if case=='pointer':
   for kind in ['mouse','touch','pen']:native_source_ray(d,g['genuine-primary-'+kind]['ray'],'inactive_panel',None,kind,None)
   for kind in ['right-button','mixed-buttons','drag-out-back','covered-target','synthetic-pair','lost-capture']:
    r=g['negative-pointer-'+kind]['receipt'];negative_pointer_proof(d,r);a=r['after'];b=r['before'];demand(a['raw']==b['raw'] and a['writes']==b['writes'] and a['last']==b['last'] and a['status']==b['status'] and a['inspection']==b['inspection'],'native negative no source write/action')
    pair=a['pair']
    if kind=='synthetic-pair':
     demand([x['type'] for x in pair if x['type'] in ['pointerdown','pointerup']]==['pointerdown','pointerup'] and all(x['trusted'] is False and x['id']==123 for x in pair if x['type'] in ['pointerdown','pointerup']),'actual malformed synthetic pointer pair')
     native_document_synthetic(d,r['activeDocumentSynthetic']);demand(read(d/'active-document-synthetic-actual.json')==r['activeDocumentSynthetic'] and read(d/'pointer-negative-synthetic-pair.json')==r,'retained actual active native pointer synthetic direct doc subreceipt')
    elif kind=='covered-target':demand(r['extra']['own'] and any(x['type']=='pointerup' and x['isTrusted'] and x['id']=='qa-pointer-cover' for x in a['events']) and not any(x['type']=='pointerdown' for x in pair),'actual real overlay owner')
    else:
     demand(any(x['type']=='pointerdown' and x['trusted'] for x in pair) and any(x['type']=='pointerup' and x['trusted'] for x in pair),'actual genuine native negative')
     if kind=='right-button':demand(any(x['type']=='pointerdown' and x['button']==2 for x in pair),'actual right pointer')
     if kind=='mixed-buttons':demand(any(x['buttons']==3 for x in pair),'actual mixed buttons')
     if kind=='drag-out-back':demand(any(x['type']=='pointermove' and math.dist([x['x'],x['y']],[r['target']['x'],r['target']['y']])>4 for x in pair),'actual out/back drag')
     if kind=='lost-capture':native_lost_capture(d,r)
   for kind in ['view-ABA','same-view-reset','resize-ABA','semantic-crossing','semantic-reverse','actual-touch-cancel','tiny-same-source']:
    r=g['native-context-'+kind]['receipt'];demand(read(d/f'pointer-epoch-{kind}.json')==r,'exact actual pointer context receipt');context_pointer(d,r)
  if case=='shared':
   h=g[EXPECTED[case][0]]['row'];s=g[EXPECTED[case][1]]['row'];demand('renderer.render(...last)' in h['src'] and 'renderer.render(...last)' in s['src'],'exact actual publisher callback')
   demand(h['after']['draws']>h['before']['draws'] and h['after']['reads']==h['before']['reads']+1 and h['after']['raw']==h['before']['raw'] and h['after']['writes']==h['before']['writes'],'healthy native draw')
   demand(s['peer']['distinct'] and s['peer']['before']!=s['peer']['after'] and s['peer']['after']==s['before']['raw']==s['after']['raw'] and s['before']['draws']==s['after']['draws'] and s['after']['reads']==s['before']['reads']+1 and s['before']['writes']==s['after']['writes'] and s['before']['storageEvents']==s['after']['storageEvents'],'actual controlled stale shared callback no draw/read/write race')
   z=s['after']['dom'];demand(z['visibility']=='hidden' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'],'immediate actual hidden before own getter');neutral(g[EXPECTED[case][1]]['audit']);demand(not any(x['name']=='bts.instrument.11-06.current.v1' for x in g[EXPECTED[case][1]]['locks']['held']),'actual released writer')
   p=g[EXPECTED[case][1]]['passive'];rgb=tuple(map(int,p['cover']['background'][4:-1].split(', ')));im=Image.open(d/p['image']['file']).convert('RGB');coverage=sum(x==rgb for x in im.getdata())/(im.width*im.height);demand(coverage==p['coverage'] and coverage>=.9 and p['reads']==s['after']['reads'] and p['writes']==s['after']['writes'] and p['draws']==s['after']['draws'] and p['raw']==s['after']['raw'] and p['center']=='scene-unavailable' and p['cover']['visibility']=='visible' and p['cover']['opacity']=='1','actual stale shared opaque cover before any own getter')
  if case=='authority':
   for n in EXPECTED[case][:len(GETTERS)*3]:
    x=g[n]['first'];expected=True if n.endswith('-unknownSaved') else False if any(n.endswith('-'+k) for k in GETTERS[:6]) else None
    demand(x['first']==expected and x['after']['writes']==x['writes'] and x['after']['storageEvents']==x['events'] and x['after']['dom']['visibility']=='hidden' and x['after']['dom']['panelChildren']==x['after']['dom']['networkChildren']==0,'actual nominated first getter before native notification')
    neutral(g[n]['audit'])
   x=g['captured-roundtrip'];event=x['audit']['storageEvents'][x['peer']['events']:];v=x['peer']['readback'];demand(len(event)>=2 and [(e['oldValue'],e['newValue']) for e in event[:2]]==[(v[1],v[0]),(v[0],v[1])] and all(e['isTrusted'] and e['local'] for e in event[:2]) and x['audit']['raw']==v[1],'captured actual B→A event with exact final raw');neutral(x['audit'])
   x=g['captured-clear-key-null'];demand(any(e['isTrusted'] and e['local'] and e['key'] is None for e in x['audit']['storageEvents']) and x['audit']['raw'] is None,'actual trusted key-null clear');neutral(x['audit'])
   x=g['captured-other-area'];demand(any(e['isTrusted'] and e['session'] and not e['local'] for e in x['audit']['storageEvents']) and x['audit']['writable'] and x['audit']['lease'],'actual wrong storage area inert')
   for kind in ['roundtrip','clear','clear-then-restore']:captured_accessor(d,g['captured-accessor-denied-'+kind],kind)
   neutral(g['denied-startup-no-default']['audit']);neutral(g['trusted-export-denied']['audit'])
   x=g['actual-native-growing-quota'];demand(x['quota']['observedNativeQuota'] and not x['audit']['writable'] and len(x['audit']['writes'])==1 and x['audit']['writes'][-1]['fault'] is False and x['audit']['writes'][-1]['nativeCalls']==1 and x['audit']['writes'][-1]['outcome']=='native-threw' and x['audit']['raw']==seeds['initial']['raw'],'actual native quota, not injected fault')
  if case=='consent':
   b=(d/'downloads/damaged-original.utf16le.bin').read_bytes();x=g['damaged-exact-utf16-forensic'];demand(b==b''.join(v.to_bytes(2,'little') for v in DAMAGED_UNITS) and len(b)==14 and x['units']==DAMAGED_UNITS and SHA(b)==x['sha'],'exact original damaged UTF16LE');damaged(raw_field(x['audit']))
   for name,x in g.items():
    if name=='damaged-exact-utf16-forensic':continue
    data=file_receipt(d,x,'untrusted-buffer' not in name);f=x['file'];a=x['audit']
    if name.startswith('damaged-'):
     damaged(raw_field(f,'beforeRaw'));damaged(raw_field(f,'afterRaw'))
     if '-refused-' in name or 'native-cancel' in name:damaged(raw_field(a))
    else:demand(isinstance(raw_field(f,'beforeRaw'),str) and isinstance(raw_field(f,'afterRaw'),str),'valid canonical raw string unchanged')
    if '-refused-' in name:
     demand(raw_field(a)==raw_field(f,'beforeRaw') and len(a['writes'])==f['writesBefore']==f['writesAfter'] and (name.endswith('untrusted-buffer') or f['modalsBefore']==f['modalsAfter']) and not a['dom']['modal'],'actual refusal before consent/write')
     if name.endswith('untrusted-buffer'):
      demand(f['modalsAfter']==f['modalsBefore']+1 and f['writesAfter']==f['writesBefore'] and not a['dom']['modal'],'actual synthetic inert then genuine same chooser recovery/cancel');continue
     z=f['refusalStatus'];changes=[x for x in f['events'] if x['type']=='change' and x['id']=='file-session'];demand(type(z['start']) is int and z['start']>=0 and len(changes)==1 and z['events'] and z['events'][-1]['text']==z['text'] and z['text'].startswith('Import refused:') and changes[0]['at']<=z['events'][-1]['at']<=z['at'] and all(math.isfinite(x['at']) for x in z['events']) and all(x['at']<=y['at'] for x,y in zip(z['events'],z['events'][1:])),'actual new MutationObserver refusal persists in DOM before public audit, after actual input/change')
     number=pathlib.Path(f['fixture']).name.split('-')[0];demand(read(d/'native-inputs'/('refusal-status-'+number+'.json'))==z,'exact independently retained actual explicit refusal receipt')
     if name.endswith('duplicate-schema'):demand(data.startswith(b'{"schema":"shadow","schema":'),'actual duplicate-schema bytes')
     if name.endswith('utf8-bom'):demand(data[:3]==b'\xef\xbb\xbf','actual BOM bytes')
     if name.endswith('malformed-utf8'):
      try:data.decode('utf-8','strict')
      except UnicodeDecodeError:pass
      else:raise AssertionError('invalid UTF8 fixture not invalid')
    elif 'native-cancel' in name:demand(f['modalBeforeDecision']['open'] and raw_field(a)==raw_field(f,'beforeRaw') and len(a['writes'])==f['writesBefore'] and any(e['type']=='click' and e['id']=='consent-cancel' and e['isTrusted'] for e in a['events']),'actual canceled no mutation')
    elif 'native-accept-exact' in name:demand(f['modalBeforeDecision']['open'] and a['raw'].encode()==data and len(a['writes'])==f['writesBefore']+1 and a['writable'] and any(e['type']=='click' and e['id']=='consent-accept' and e['isTrusted'] for e in a['events']),'actual trusted exact canonical replace')
    elif 'peer-notification-cancels' in name:
     demand(x['peer']['distinct'] and a['raw']==x['peer']['after'] and not a['writes'] and not a['dom']['modal'] and raw_field(x['peer'],'before')==raw_field(f,'beforeRaw'),'actual peer closes modal without affirmative');neutral(a)
     if name.startswith('damaged-'):damaged(raw_field(x['peer'],'before'));check_damaged_event(a,x['peer']['after'])
    elif 'peer-before-native-affirmative' in name:
     demand(x['peer']['event']['isTrusted'] and x['peer']['modal'] and x['peer']['peer']['distinct'] and a['raw']==x['peer']['after'] and not a['writes'] and raw_field(x['peer'],'before')==raw_field(x['peer']['peer'],'before')==raw_field(f,'beforeRaw'),'actual peer before genuine affirmative no overwrite');neutral(a)
     if name.startswith('damaged-'):damaged(raw_field(x['peer'],'before'));damaged(raw_field(x['peer']['peer'],'before'));check_damaged_event(a,x['peer']['after'])
  if case=='lifecycle':
   z=g['synthetic-pagehide-inert'];demand(z['images'][0]['sha256']==z['images'][1]['sha256'] and z['audit']['writable'] and z['audit']['lease'] and any(e['type']=='pagehide' and not e['isTrusted'] for e in z['audit']['events']),'actual synthetic healthy inert')
   stage=g['actual-native-lock-offered-delayed']['stage'];demand(stage['events'][0]['kind']=='native-offer-before-app' and stage['events'][0]['mode']=='exclusive' and not stage['writer'] and not stage['lease'] and any(x['name']=='bts.instrument.11-06.current.v1' for x in stage['locks']['held']),'actual issued native pending exclusive offer')
   for name in ['genuine-pagehide-established-writer','genuine-pagehide-delayed-native-offer']:
    x=g[name];r=x['receipt'];q=x['successor'];demand(r['trusted'] and r['current'] and r['target'] in ['window','document'] and r['unknown'] and not r['lease'] and not r['writable'] and not r['writes'] and r['dom']['visibility']=='hidden' and r['dom']['panelChildren']==r['dom']['networkChildren']==0,'genuine native page departure')
    demand(q['raw']==r['raw'] and q['offer']=={'name':'bts.instrument.11-06.current.v1','mode':'exclusive'} and not any(x['name']=='bts.instrument.11-06.current.v1' for x in q['after']['held']),'actual successor released lock and raw exact')
    late=q['lateAppEvents'];c=x['classification']
    if name.endswith('delayed-native-offer'):
     demand(late and late[0]==r['lockEvents'][0]==stage['events'][0] and all(v['raw']==r['raw'] and v['writes']==0 and v['name']=='bts.instrument.11-06.current.v1' and v['mode']=='exclusive' for v in late),'actual native offer receipt exact raw')
     if len(late)==1:demand(c=='native offer observed; old app callback delivery not observed; no cancellation claim','absent actual old callback observation must not be called canceled')
     else:demand([v['kind'] for v in late]==['native-offer-before-app','native-offer-delivered-to-app','app-callback-returned'] and late[0]['at']<=late[1]['at']<=late[2]['at'] and late[1]['pagehideObserved'] and late[2]['pagehideObserved'] and not late[-1]['writable'] and not late[-1]['lease'] and late[-1]['unknown'] and c=='actual old app callback delivery and return observed after trusted pagehide; successor proves native lock released','actual late delivery and return after pagehide plus successor release')
    else:demand(late is None and c=='not applicable; established writer','established writer not delayed native case')
  if case=='early':
   early_network_gate(d,base,responses,docs,g,prov,read(p/'node22-seeds.json')['records']['edge']['raw'])
   for stage in ['source','font-load','font-ready']:
    for kind in ['roundtrip','clear','clear-then-restore','inert']:
     x=g[f'early-{stage}-{kind}'];early_receipt(x,stage,kind)
     if stage=='source':
      independent_source_body(x['peer']['before']['boot'],base,False);independent_source_body(x['peer']['afterPeer']['boot'],base,False)
      for z in x['rows']:independent_source_body(z['event']['before']['boot'],base,False);independent_source_body(z['after']['boot'],base,False)
      if kind=='inert':
       for z in x['peer']['inertStages']:
        for t in [z['action']['before'],z['action']['afterAction'],z['observed']['after']]:independent_source_body(t['boot'],base,False)
      independent_source_body(x['passive']['boot'],base,True,int(kind=='inert'))
      own=next(z for z in docs if z['documentId']==x['peer']['documentId']);independent_source_body(own['boot'],base,True,int(kind=='inert'))
     demand(read(d/f'early-{stage}-{kind}-events.json')==x['rows'],'actual preassertion native event rows preserved')
     if kind=='inert':
      r=x['peer'];demand(read(d/f'early-{stage}-inert-stages.json')==r['inertStages'],'exact staged native action and observed records')
      for q in r['inertStages']:
       name=q['action']['name'];demand(read(d/f'early-{stage}-inert-{name}-action.json')==q['action'] and read(d/f'early-{stage}-inert-{name}-observed.json')==q['observed'],'exact native stage action/observation saved before assertion')
      allrows=read(d/f'early-{stage}-inert-all-before-assert.json');demand(allrows['rows']==x['rows'] and allrows['readback']==r['readback'],'native readback and all three prior rows')
     if kind!='inert':
      early_cover(d,x['passive'])
   x=g['early-genuine-pagehide'];r=x['receipt'];q=x['successor'];key='bts.instrument.11-06.current.v1';independent_source_body(r['boot'],base,False);own=next(z for z in docs if z['documentId']==r['documentId']);independent_source_body(own['boot'],base,False);demand(r['trusted'] and r['synthetic'] and r['target'] in ['window','document'] and r['current'] and r['raw']==q['raw'] and r['reads']>0 and r['draws']==r['boot']['leaseRequests']==0 and not r['writes'] and not r['gl'] and r['dom']['visibility']=='hidden' and 'Page departed' in r['dom']['authority'] and q['offer']=={'name':key,'mode':'exclusive'} and not any(v['name']==key for v in q['after']['held']) and 'not observed' in x['classification'],'actual native early departure and successor, no inferred cancellation')
  if case=='startup':
   early_network_gate(d,base,responses,docs,g,prov,seeds['edge']['raw'])
   for kind in ['accessor-denied','raw-read-denied']:
    x=g['startup-'+kind];q=x['passive'];neutral(x['audit']);demand(q['raw']==seeds['edge']['raw'] and not q['sources'] and q['reads']==(0 if kind=='accessor-denied' else 1) and q['boot']['leaseRequests']==q['draws']==0 and not q['writes'] and not q['gl'] and not any(x['name']=='bts.instrument.11-06.current.v1' for x in q['locks']['held']),'actual initial denied before named sources/lease')
    if kind=='accessor-denied':demand(q['startupAccessorFault']['configured'] and q['startupAccessorFault']['probe']['name']=='SecurityError','actual controlled native accessor fault')
    else:demand(len(q['readTrace'])==1 and q['readTrace'][0]['fault'],'actual initial denied read')
   for stage,kind in [('source','silent-change'),('font-load','silent-change'),('font-ready','silent-change'),('source','read-denied')]:
    x=g['startup-'+stage+'-'+kind];r=x['peer'];q=x['after'];neutral(x['audit']);t=seeds['collision']['raw'] if kind=='silent-change' else seeds['edge']['raw'];k=r['before'];trace=q['readTrace'][k['trace']:]
    demand(k['events']==r['afterPeer']['events'] and k['reads']==r['afterPeer']['reads'] and k['writes']==r['afterPeer']['writes']==0 and r['afterPeer']['raw']==q['raw']==t and len(trace)==1 and trace[0]['events']==k['events'] and (trace[0]['raw'] is None and trace[0]['known'] is False if kind=='read-denied' else trace[0]['raw']==t and trace[0]['known'] is True) and trace[0]['fault']==(kind=='read-denied') and q['reads']==k['reads']+1 and not q['writes'] and q['boot']['leaseRequests']==q['draws']==0 and not q['gl'] and not any(x['name']=='bts.instrument.11-06.current.v1' for x in q['locks']['held']) and q['dom']['visibility']=='hidden' and q['dom']['panelChildren']==q['dom']['networkChildren']==0 and q['dom']['exportDisabled'],'actual own post-await read before queued event, no adoption/reveal')
    if kind=='silent-change':demand(r['peer']['distinct'] and r['peer']['before']==seeds['edge']['raw'] and r['peer']['after']==t,'actual distinct peer readback')
    else:demand(r['peer'] is None,'actual controlled read denial, no peer')
    if stage=='source':independent_source_body(q['boot'],base,True)
   x=g['startup-deferred-native-lease-drift'];q=x['after'];r=x['peer'];b=x['before'];pr=x['peerReady'];demand(pr['connected'] and pr['distinct'] and pr['sameOrigin'] and pr['origin']==pr['ownOrigin']==base and pr['url']=='about:blank' and pr['raw']==b['raw']==r['before']['raw']==r['peer']['before']==seeds['edge']['raw'] and not pr['writes'] and pr['documentId']==b['documentId'] and pr['offer']==b['leaseEvents'] and len(pr['offer'])==1 and pr['offer'][0]['kind']=='native-offer-before-app' and pr['reads']==b['reads']==r['before']['reads']==r['afterPeer']['reads'] and math.isfinite(pr['at']) and pr['offer'][0]['at']<=pr['at']<=r['peer']['at'] and read(d/'startup-native-lease-peer-ready.json')==pr,'actual distinct same-origin peer document ready and exact prior raw before named native receipt/lease release, no own write')
   pre=x['preReceipt'];named=[v for v in read(d/'named-source-native-receipts.json') if v['label']=='before-peer-native-lease' and v['documentId']==pr['documentId']];demand(len(named)==1 and named[0]==pre and pre['namedPaths']==sorted(NAMED_PATHS) and pre['observed']['raw']==pr['raw'] and pre['observed']['reads']==pr['reads'] and pre['observed']['writes']==pr['writes'] and pre['observed']['draws']==0 and pre['observed']['gl'] and pre['observed']['boot']['leaseRequests']==1 and pre['observed']['dom']['visibility']=='hidden','actual full current named native source receipt retained after distinct peer ready and before real action/release')
   trace=q['readTrace'][r['before']['trace']:];neutral(x['audit']);demand(b['gl'] and b['draws']==0 and b['boot']['leaseRequests']==1 and b['dom']['visibility']=='hidden' and r['peer']['distinct'] and q['raw']==r['peer']['after']==seeds['collision']['raw'] and trace and trace[0]['events']==r['before']['events'] and trace[0]['raw']==q['raw'] and not trace[0]['fault'] and [v['kind'] for v in q['leaseEvents']]==['native-offer-before-app','native-offer-delivered-to-app','app-callback-returned'] and not q['leaseEvents'][-1]['writable'] and not q['leaseEvents'][-1]['lease'] and q['leaseEvents'][-1]['unknown'] and not any(v['name']=='bts.instrument.11-06.current.v1' for v in q['locks']['held']) and not q['writes'] and not q['draws'],'actual delayed native offer cannot adopt drift')
   x=g['startup-null-healthy-no-write'];q=x['passive'];a=x['audit'];demand(q['raw'] is None and not q['writes'] and a['writable'] and a['lease'] and not a['unknown'] and a['diagnostic']['active']=='B' and a['diagnostic']['report']['revision']==1,'actual absent initial raw stays absent')
  if case=='gl':
   z=g['synthetic-gl-refused'];demand(z['images'][0]['sha256']==z['images'][1]['sha256'] and z['audit']['writable'] and z['audit']['lease'] and not z['audit']['writes'],'actual synthetic GL no change')
   for name in EXPECTED[case][1:]:
    x=g[name];l=x['lost'];e=x['end'];demand(any(z['type']=='webglcontextlost' and z['isTrusted'] and z['nativeLost'] for z in l['events']) and any(z['type']=='webglcontextrestored' and z['isTrusted'] and z['nativeLost'] is False for z in e['events']),'actual native genuine GL loss and restore')
    demand(not l['writable'] and l['scene'] is None and l['metrics'] is None and l['dom']['visibility']=='hidden' and l['dom']['panelChildren']==l['dom']['networkChildren']==0 and l['raw']==x['receipt']['raw']==x['initial'] and not l['writes'] and not e['writes'] and l['checkpoint']=={'phase':'idle','revision':raw(x['initial'])['state']['revision']},'actual native loss no fake state/hold')
    if name=='native-gl-healthy':
     demand(e['raw']==x['initial'] and e['lease'] and e['writable'] and x['reentry'] is None,'same exact raw after native restore');exact_graph(e,seeds['edge']['raw']);same_identity(e,x['identity'])
     z=x['afterRestore'];native_source_ray(d,z['ray'],'inactive_panel');exact_graph(z['passive'],e['raw']);same_identity(z['passive'],x['identity']);a=z['abstract'];exact_graph(a);same_identity(a,x['identity']);demand(z['before']==e['raw'] and raw(a['raw'])['journal']==raw(e['raw'])['journal']+[{'seq':len(raw(e['raw'])['journal'])+1,'type':'preset','payload':'clear'}] and len(a['writes'])==1 and a['diagnostic']['report']['status']=='clear' and a['diagnostic']['report']['centerDistanceMm']==100,'actual passive restored source and separate abstract new event')
    else:
     demand(x['afterRestore'] is None,'denied or peer restore no action');target=x['initial'] if name=='native-gl-read-denied-restore' else x['peer']['after'];demand(e['raw']==target and (name!='native-gl-peer-restore' or x['peer']['distinct']),'exact raw after denied/peer restore');neutral(e);q=x['reentry'];a=q['audit'];demand(q['oldDocument']!=q['newDocument'] and a['raw']==target and a['lease'] and a['writable'] and not a['writes'] and a['dom']['visibility']=='visible','new native doc exact current raw')
  if case in ['broad','macros','lattice']:
   def metric(row):
    l,t,r,b=row['rect'];ol,ot,orr,ob=row['operator'];demand(0<=l<r<=row['viewport'][0] and 0<=t<b<=row['viewport'][1] and (r<=ol or orr<=l or b<=ot or ob<=t) and r-l==1600 and b-t==1200 and len(row['hits'])==9 and all(v is True for v in row['hits']) and row['dpr']==1 and row['backing']==row['client']==[1600,1200] and all(x==int(x) for x in row['docRect']),'actual integral native metric canvas ownership')
    ss=row['scene'];m=row['metrics'];demand(ss['zoom']==1 and abs((ss['right']-ss['left'])/(ss['top']-ss['bottom'])-4/3)<1e-12 and m['sourceStationaryExceptAuthoredGroups'] and m['historyTransformStable'] and m['sourceAtRest'] and m['physicalAction'] is False,'fixed actual original at rest')
    want={'source':(True,False),'prior':(False,True),'refined':(True,False)}[row['mode']];demand(tuple(m[k] for k in ['sourceBodyVisible','historyBodyVisible'])==want and m['historicalDraws']==29 and m['sourceDraws']==25 and m['modeledHoleCount']==1080,'exclusive exact original/historical')
    demand(m['sourceBox']['min']==[-.5557500123977661,0,-.4807499945163727] and m['sourceBox']['max']==[.5557500123977661,.8170000001490116,.4869999885559082] and m['historyBox']['min']==m['sourceBox']['min'] and m['historyBox']['max']==[.5557500123977661,.8170199937820435,.48749999970235025],'exact source/historic rigid bounds')
    sh=row['nativeShading'];demand(sh['after']['draws']>sh['before']['draws'] and sh['before']['mode']==sh['after']['mode']==row['mode'] and sh['before']['view']==sh['after']['view']==row['view'] and sh['before']['raw']==sh['after']['raw']==row['raw'] and any(e['type']=='click' and e['isTrusted'] and e['view']==row['view'] for e in sh['after']['events'][sh['before']['eventStart']:]) and sh['after']['flatDraws']==sh['before']['flatDraws']==0 and not sh['after']['instancedDraws'][sh['before']['instancedStart']:] and not sh['after']['flatShaders'],'genuine native original supplied normals and regular draw')
    check_source_projection(row,d);im=Image.open(d/row['image']['file']).convert('RGBA');demand(im.size==(1600,1200) and [list(im.getpixel(pt)) for pt in [(2,2),(1597,2),(2,1197),(1597,1197)]]==row['cornersRGBA'] and len(im.getcolors(maxcolors=1600*1200))>1,'native exact nonblank actual metric PNG, not OCR')
   if case=='lattice':
    x=groups[0];metric(x['metric']);metrics+=1;demand(read(d/'lattice-1080-actual-nearest.json')==x['proof'],'complete separate native actual source ray receipt');lattice_proof(x['proof'],d)
   else:
    for group in groups:
     if group['group'].startswith('native-labels-'):
      view=group['group'].removeprefix('native-labels-');label_proof(view,group['proof'],d);demand(read(d/'metric'/f'labels-{view}.json')==group['proof'],'exact native label receipt');continue
     n,q=match(group);metrics+=n;pairs+=q
     for row in group['rows']:metric(row)
    if case=='broad':demand(all(a['raw']==b['raw'] and a['image']['sha256']!=b['image']['sha256'] and a['cornersRGBA']!=b['cornersRGBA'] for a,b in zip(g['matched-light-whole']['rows'],g['matched-dark-whole']['rows'])),'same raw exact native theme pixels')
  if case=='narrow':
   for group in groups:
    seed,_,theme,w=group['group'].split('-');w=int(w);h={390:844,430:932,1000:844,1440:900}[w];q=group['metric'];narrow_proof(q,w,h,theme,seeds,d);charts+=2
  if case=='integrity':
   poisons=read(d/'tamper-origin.json');names=read(d/'named-source-native-receipts.json')
   for n in ['sciencedesk-sdpm7590.glb','solver.mjs']:
    z=g['same-length-digest-refusal-'+n];x=z['audit'];neutral(x);r=g['independent-icon-'+n]['receipt'];q=z['passive'];path='/equipment/11-06/'+n;key=(z['page'],z['document']);origin=[t for t in poisons if (t['page'],t['document'])==key];final=[t for t in names if (t['page'],t['document'],t['label'])==(*key,'final')]
    demand(len(origin)==len(final)==1 and origin[0]==z['origin'] and origin[0]['path']==z['designatedPath']==path and final[0]['documentId']==z['documentId']==q['documentId'] and q['sources']==final[0]['observed']['sources'] and q['raw']==x['raw']==seeds['edge']['raw'] and not q['writes'] and not x['writes'] and not q['gl'] and q['draws']==q['boot']['leaseRequests']==0 and not any(v['name']=='bts.instrument.11-06.current.v1' for v in q['locks']['held']) and not q['dom']['modal'] and x['checkpoint'] is None and x['sourceArchiveVerified'] is None,'actual designated poison same native current document, prior canonical exact no mutation/lease/renderer or abstract result')
    demand(sorted(v['path'] for v in q['sources'])==sorted(NAMED_PATHS) and all(v['sha256']==(TAMPER_PINS[path] if v['path']==path else ROUTE_PINS[v['path']][1]) for v in q['sources']),'one designated actual poisoned body and five original source bytes in each document')
    demand(r['status']==200 and r['cacheControl']=='no-store' and r['bytes']==2630 and r['sha256']=='6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5','independent icon server probe distinct from any actual automatic native browser icon');demand(r['probeHeader']=='independent-integrity-probe','actual explicitly tagged independent probe')
  demand({str(x.resolve()) for x in d.rglob('*.png')}<={str(x) for x in allimages},'unreferenced actual PNG evidence');summary[case]={'groups':len(groups),'browser':res['browser'],'seconds':res['seconds'],'runner':rec,'provenance':prov['published'],'localDataPNG':read(d/'verified-native-document-roster.json')['localDataPNG']}
 demand(set(x.name for x in root.glob('sciencedesk-v9-*'))=={'sciencedesk-v9-'+x for x in EXPECTED},'current-run-only exact case union')
 demand((metrics,pairs,charts)==(27,16,80),'six broad triples, four exact source/refined macros, one exhaustive top and both native charts')
 return {'pass':True,'run':run,'revision':revision,'cases':summary,'workerReceipts':worker_receipts,'workerIdentity':'official allocated Worker UUID independently corroborated via job logs, no guest-hostname inference','metrics':metrics,'pairs':pairs,'charts':charts,'groups':sum(map(len,EXPECTED.values())),'uniquePngs':len(allimages),'observedLocalDataPNG':sum(x['localDataPNG'] for x in summary.values()),'scope':'actual standard built standalone documentary original and separate historical body, inert exact nominal lattice and separate nonauthoritative dry-envelope math; no physical mounting, clearance, vibration, optical train, hardware operation, measurement, calibration, native Palace or physical Quest'}
def typed_receipt_selftest():
 import copy
 base='http://127.0.0.1:12345';paths=[ORBIT,MODULE_PATH,'/equipment/11-06/sciencedesk-sdpm7590.glb','/equipment-prototypes/11-06/current/',TECH_PATH];prov={'routes':{},'tamper':TAMPER_PINS}
 for path in paths:
  n,h=TECH_SERVED if path==TECH_PATH else ROUTE_PINS[path];mime,types=type_rule(path);prov['routes'][path]={'bytes':n,'sha256':h,'contentType':mime,'resourceTypes':types}
 def make(path):
  p=prov['routes'][path];return {'url':base+path,'status':200,'cacheControl':'no-store','contentType':p['contentType'],'contentEncoding':None,'contentLength':str(p['bytes']),'conditional':dict.fromkeys(CONDITIONAL_FIELDS),'redirectedFrom':[],'redirectedTo':[],'location':None,'resourceType':p['resourceTypes'][0],'bytes':p['bytes'],'sha256':p['sha256'],'requestHeaders':{},'responseHeaders':{'content-type':p['contentType'],'content-length':str(p['bytes']),'cache-control':'no-store'},'contentRange':None}
 for path in paths:typed_receipt(base,path,make(path),prov)
 x=make(ORBIT);x.update(bytes=ORBIT_DECODED[0],sha256=ORBIT_DECODED[1]);z={'url':base+ORBIT,'requestedURL':base+ORBIT,'status':200,'contentType':'text/javascript; charset=utf-8','contentLength':str(ORBIT_RAW[0]),'contentEncoding':None,'cacheControl':'no-store','location':None,'conditional':dict.fromkeys(CONDITIONAL_FIELDS),'bytes':ORBIT_RAW[0],'sha256':ORBIT_RAW[1],'leadingBytes':[239,187,191],'scope':'independent direct same-loopback server HTTP raw byte request; not product fetch, browser auto request or substituted module bytes'};x['orbitRawCounterpart']=z;typed_receipt(base,ORBIT,x,prov)
 negatives=[]
 r=make(TECH_PATH);r.update(bytes=TECH_RAW[0],sha256=TECH_RAW[1],contentLength=str(TECH_RAW[0]));negatives.append((TECH_PATH,r))
 for k,v in [('status',304),('contentType','text/javascript'),('contentType','text/javascript; charset=latin-1'),('contentEncoding','gzip'),('contentLength','2490'),('resourceType','script'),('redirectedFrom',[base+'/old']),('redirectedTo',[base+'/other']),('location',base+'/other'),('cacheControl','max-age=1')]:
  r=make(MODULE_PATH);r[k]=v;negatives.append((MODULE_PATH,r))
 for k in CONDITIONAL_FIELDS:
  r=make(MODULE_PATH);r['conditional'][k]='adversarial';negatives.append((MODULE_PATH,r))
 r=copy.deepcopy(x);r.pop('orbitRawCounterpart');negatives.append((ORBIT,r))
 for k,v in [('leadingBytes',[0,0,0]),('url',base+'/arbitrary'),('contentLength','38794'),('sha256','0'*64),('status',302),('contentEncoding','gzip'),('location',base+'/other')]:
  r=copy.deepcopy(x);r['orbitRawCounterpart'][k]=v;negatives.append((ORBIT,r))
 r=make(MODULE_PATH);r.update(bytes=ORBIT_DECODED[0],sha256=ORBIT_DECODED[1],orbitRawCounterpart=z);negatives.append((MODULE_PATH,r))
 for path,r in negatives:
  for prepeer in [True,False]:
   try:typed_receipt(base,path,r,prov,False)
   except AssertionError:pass
   else:raise AssertionError('unsafe typed/conditional/redirect/BOM variant accepted')
 print(str(len(negatives))+' focused typed native prepeer/final negative fixtures refused; exact direct and exact paired Orbit BOM fixture accepted (synthetic only).')
def complete_native_lifecycle_selftest():
 # Synthetic replay only, actual frozen local source bytes; no actual browser.
 import copy,tempfile
 base='http://127.0.0.1:12345'
 with tempfile.TemporaryDirectory() as tmp:
  d=pathlib.Path(tmp);routes={k:{'bytes':v[0],'sha256':v[1],'sourceSHA':v[1],'sourceEqual':True,'contentType':type_rule(k)[0],'resourceTypes':type_rule(k)[1]} for k,v in ROUTE_PINS.items()}
  sink=b'<!doctype html><title>Local QA navigation destination</title>';routes[SINK]={'bytes':len(sink),'sha256':SHA(sink),'contentType':type_rule(SINK)[0],'resourceTypes':['document']}
  prov={'routes':routes,'tamper':TAMPER_PINS}
  def fixture(integrity=False,icon=True):
   cd=[];pw=[];rs=[];receipts=[];pois=[]
   pid='page-1';frame='mainF';pf='pw-actual-F';previous='about:blank'
   def emit(event,record):
    n=len(cd)+1;cd.append({'page':pid,'event':event,'sequence':n,'observedAt':float(n),'record':record});return n
   def document(ord,path,paths,designated=None):
    nonlocal previous
    loader='L'+str(ord);url=base+path;anchor={'frameId':frame,'loaderId':loader,'url':url};f={'id':frame,'loaderId':loader,'url':url};pairs=[];optional=[];classes=[]
    if designated:pois.append({'page':pid,'document':ord,'path':designated})
    for i,(route,kind,cdponly) in enumerate(paths):
     u=base+route;rid=pid+'-cd-'+str(ord)+'-'+str(i);prid=pid+'-pw-'+str(ord)+'-'+str(i);typ=kind[0].upper()+kind[1:];file=pathlib.Path('public')/(route.split('?',1)[0].lstrip('/')+('index.html' if route==ENTRY else ''));b=sink if route==SINK else file.read_bytes()
     if route==designated:b=bytes([b[0]^1])+b[1:]
     sha=SHA(b);bodyfile='native-bodies/'+sha+'.bin';(d/bodyfile).parent.mkdir(exist_ok=True);(d/bodyfile).write_bytes(b);mime=routes[route]['contentType'];h=({'Referer':url,'Sec-Fetch-Dest':'image','Sec-Fetch-Mode':'no-cors','Sec-Fetch-Site':'same-origin'} if cdponly else {});z={'content-type':mime,'content-length':str(len(b)),'cache-control':'no-store'}
     emit('Network.requestWillBeSentExtraInfo',{'requestId':rid,'headers':h});start=emit('Network.requestWillBeSent',{'requestId':rid,'request':{'url':u,'method':'GET','headers':h},'type':typ,'loaderId':loader,'frameId':frame,'documentURL':url,'timestamp':float(len(cd)+1),'initiator':{'type':'other' if cdponly else 'script'},'hasUserGesture':False})
     # Synthetic native transport chronology with an actual-style response
     # callback generated after network finish, but delivered in raw order.
     response=emit('Network.responseReceived',{'requestId':rid,'type':typ,'frameId':frame,'loaderId':loader,'timestamp':float(start)+1,'hasExtraInfo':True,'response':{'url':u,'status':200,'mimeType':mime.split(';')[0],'headers':z,'timing':{'requestTime':float(start)+.1,'sendStart':1.,'sendEnd':2.,'receiveHeadersStart':3.,'receiveHeadersEnd':4.}}})
     if route==path:emit('Page.frameNavigated',{'frame':f,'type':'Navigation'})
     emit('Network.responseReceivedExtraInfo',{'requestId':rid,'statusCode':200,'headers':z})
     finished=emit('Network.loadingFinished',{'requestId':rid,'timestamp':float(start)+.2,'encodedDataLength':len(b)})
     t=[u,'GET',kind,200,len(b),sha,mime,str(len(b)),None,None,None,'no-store',[None]*6]
     http={'url':u,'resourceType':kind,'status':200,'bytes':len(b),'sha256':sha,'contentType':mime,'contentLength':str(len(b)),'contentEncoding':None,'contentRange':None,'location':None,'cacheControl':'no-store','conditional':dict.fromkeys(CONDITIONAL_FIELDS),'redirectedFrom':[],'redirectedTo':[],'requestHeaders':h,'responseHeaders':z}
     pair={'requestId':rid,'startSequence':start,'responseSequence':response,'finishedSequence':finished,'typedTuple':t,'http':http,'actualBody':{'bytes':len(b),'sha256':sha,'bodyFile':bodyfile,'base64Encoded':kind in ['other','font'],'readAfterCdpPrefix':finished,'readCompletedCdpPrefix':finished,'readCompletedAt':float(finished)}}
     if cdponly:pair['http']['requestHeaders']={k.lower():v for k,v in h.items()};pair['optionalNativeHeaders']={k.lower():v for k,v in h.items()};optional.append(pair);continue
     pairs.append(pair);classes.append({'typedTuple':t,'cdpIDs':[rid],'playwrightIDs':[prid]})
     nav=route==path;fields={'frameId':pf,'mainFrame':True,'documentURL':url,'previousDocumentURL':previous,'frameURLAtRequest':previous if nav else url,'frameName':'','navigationRequest':nav,'mainNavigation':nav};rr={**http,**fields,'page':pid,'document':ord,'requestId':prid,'bodyFile':bodyfile,'fromServiceWorker':False,'responseURL':u};rs.append(rr)
     for k,event in enumerate(['request','response','finished','metadata-read']):
      frameURL=previous if nav and k<2 else url;v={'page':pid,'document':ord,'id':prid,'url':u,'resourceType':kind,'method':'GET','event':event,'at':float(len(pw)+1),**fields,'frameAtEvent':{'id':pf,'sameRequestFrame':True,'mainFrame':True,'url':frameURL,'name':''}}
      if k==1:v.update(status=200,fromServiceWorker=False,responseURL=u)
      if k==3:v['receipt']={a:b for a,b in rr.items() if a not in ['page','url','resourceType','requestId','document']}
      pw.append(v)
    data=reconstruct_native(cd,base,pid,frame);main=data['main'][str(ord)];rec={'page':pid,'document':ord,'label':'final-sink' if path==SINK else 'final','anchor':anchor,'actualPWFrame':pf,'actualPWFrameURL':url,'frameTree':{'frameTree':{'frame':f}},'cdpPrefix':len(cd),'pwPrefix':len(pw),'main':main,'pairs':pairs,'optionalCDPIcon':optional,'localDataPNG':[],'rasterStage':{'documentId':pid+'-doc-'+str(ord),'url':url,'origin':base,'reads':0,'writes':0,'storageEvents':0,'draws':0,'snapshotAt':float(max(len(cd),len(pw))+1),'calls':[],'readWitnesses':[],'originalWriteAttempts':[],'writeAttempts':[]},'typedClasses':sorted(classes,key=lambda x:x['typedTuple']),'capturedAt':float(max(len(cd),len(pw))+1)}
    rec['rasterStage']={'documentId':pid+'-doc-'+str(ord),'url':url,'origin':base,'reads':0,'writes':0,'draws':0,'storageEvents':0,'snapshotAt':float(max(len(cd),len(pw))+1),'calls':[],'scope':'no station raster instrumentation; no runtime local data image expected'}
    rec['blobStage']={'documentId':pid+'-doc-'+str(ord),'origin':base,'objects':[],'sources':[]};rec['rawNativeRows']=[x for x in data['allRows'].values() if x['document']==ord]
    timing={'responseStatus':200,'startTime':0,'fetchStart':.1,'responseStart':.2,'responseEnd':.3}
    rec['resourceTiming']={'documentId':pid+'-doc-'+str(ord),'url':url,'timeOrigin':1.,'observedAt':2.,'navigation':[{'entryType':'navigation','name':url,**timing}],'resources':[{'entryType':'resource','name':v['url'],'initiatorType':'fetch' if v['resourceType']=='fetch' else 'script','encodedBodySize':int(v['contentLength']),'decodedBodySize':int(v['contentLength']),'transferSize':int(v['contentLength'])+300,**timing} for v in rs if v['page']==pid and v['document']==ord and v['resourceType']!='document']}
    receipts.append(rec);previous=url
   if integrity:
    for i,poison in enumerate(sorted(TAMPER_PINS),1):
     pid='page-'+str(i);frame='mainF-'+str(i);pf='pw-actual-F-'+str(i);previous='about:blank';document(1,ENTRY,[(ENTRY,'document',False)]+[(x,'fetch',False) for x in sorted(NAMED_PATHS)],poison)
   else:
    document(1,ENTRY,[(ENTRY,'document',False),('/scripts/theme.js?v=3','script',False),(MODULE_PATH,'fetch',False)]+([('/favicon.ico','other',True)] if icon else []));first=copy.deepcopy(receipts[0]);first['label']='before-peer-source-test';receipts.insert(0,first);document(2,SINK,[(SINK,'document',False)])
   network={f['page']:reconstruct_native(cd,base,f['page'],f['anchor']['frameId']) for f in receipts}
   return cd,receipts,network,pw,rs,pois
  def validate_fixture(x,case):
   cd,rr,nn,pw,rs,pois=x
   for r in rs:native_pw_frame(r,[v for v in pw if v['id']==r['requestId']])
   return independent_document_roster(d,base,cd,rr,nn,pw,rs,prov,case,pois)
  good=fixture();_,summary=validate_fixture(good,'normal');demand(summary['documents']==2 and summary['receipts']==3 and summary['optionalCDPIcons']==1,'synthetic current native complete first/second document and actual icon positive')
  _,summary=validate_fixture(fixture(icon=False),'normal');demand(summary['optionalCDPIcons']==0,'no icon evidence when no native request observed')
  poisonGood=fixture(integrity=True);validate_fixture(poisonGood,'integrity')
  def append_native(cd,record):
   v=copy.deepcopy(record);v['sequence']=len(cd)+1;v['observedAt']=float(len(cd)+1);cd.append(v)
  negatives=['duplicate-main-start','duplicate-response-206-then-200','duplicate-finish','duplicate-extra','missing-main-commit','wrong-main-commit-loader','wrong-response-frame','wrong-response-loader','wrong-documentURL','response-time-regression','transport-start-before-request','transport-headers-after-finish','transport-send-order','transport-headers-start-sentinel','transport-extra-false','transport-extra-absent','transport-missing-timing','cache-event','failed-event','redirect','missing-finish','missing-PW-frame','wrong-PW-currentURL','wrong-PW-response-frame','wrong-main-anchor','wrong-raw-prefix','wrong-body-prefix','extra-final-receipt','omitted-static-CDP','omitted-PW','forged-icon-body','wrong-icon-initiator','wrong-icon-type','unexpected-CDP-only','late-unassigned-native','wrong-class-ID','unknown-stage-source']
  for kind in negatives:
   x=copy.deepcopy(good);cd,rr,nn,pw,rs,pois=x
   mainStart=next(v for v in cd if v['event']=='Network.requestWillBeSent' and v['record']['type']=='Document');resp=next(v for v in cd if v['event']=='Network.responseReceived' and v['record']['type']=='Fetch');fin=next(v for v in cd if v['event']=='Network.loadingFinished' and v['record']['requestId']==resp['record']['requestId']);commit=next(v for v in cd if v['event']=='Page.frameNavigated');static=next(v for v in cd if v['event']=='Network.requestWillBeSent' and v['record']['type']=='Script');icon=next(v for v in cd if v['event']=='Network.requestWillBeSent' and v['record']['type']=='Other')
   if kind=='duplicate-main-start':append_native(cd,mainStart)
   if kind=='duplicate-response-206-then-200':old=copy.deepcopy(resp);resp['record']['response']['status']=206;append_native(cd,old)
   if kind=='duplicate-finish':append_native(cd,fin)
   if kind=='duplicate-extra':append_native(cd,next(v for v in cd if v['event']=='Network.responseReceivedExtraInfo'))
   if kind=='missing-main-commit':cd.remove(commit)
   if kind=='wrong-main-commit-loader':commit['record']['frame']['loaderId']='foreign'
   if kind=='wrong-response-frame':resp['record']['frameId']='foreign'
   if kind=='wrong-response-loader':resp['record']['loaderId']='foreign'
   if kind=='wrong-documentURL':static['record']['documentURL']=base+SINK
   if kind=='response-time-regression':resp['record']['timestamp']=-1
   if kind=='transport-start-before-request':resp['record']['response']['timing']['requestTime']=-1
   if kind=='transport-headers-after-finish':resp['record']['response']['timing']['receiveHeadersEnd']=1000000
   if kind=='transport-send-order':resp['record']['response']['timing']['sendEnd']=0
   if kind=='transport-headers-start-sentinel':resp['record']['response']['timing']['receiveHeadersStart']=-1
   if kind=='transport-extra-false':resp['record']['hasExtraInfo']=False
   if kind=='transport-extra-absent':cd.remove(next(v for v in cd if v['event']=='Network.responseReceivedExtraInfo' and v['record']['requestId']==resp['record']['requestId']))
   if kind=='transport-missing-timing':resp['record']['response'].pop('timing')
   if kind=='cache-event':append_native(cd,{'page':'page-1','event':'Network.requestServedFromCache','record':{'requestId':resp['record']['requestId']}})
   if kind=='failed-event':append_native(cd,{'page':'page-1','event':'Network.loadingFailed','record':{'requestId':resp['record']['requestId']}})
   if kind=='redirect':static['record']['redirectResponse']={'status':302}
   if kind=='missing-finish':cd.remove(fin)
   if kind=='missing-PW-frame':pw[1]['frameAtEvent']['sameRequestFrame']=False
   if kind=='wrong-PW-currentURL':next(v for v in pw if not v['navigationRequest'])['frameAtEvent']['url']=base+SINK
   if kind=='wrong-PW-response-frame':pw[1]['frameAtEvent']['id']='foreign'
   if kind=='wrong-main-anchor':rr[0]['anchor']['loaderId']='foreign'
   if kind=='wrong-raw-prefix':rr[0]['cdpPrefix']=resp['sequence']
   if kind=='wrong-body-prefix':rr[0]['pairs'][0]['actualBody']['readAfterCdpPrefix']=1
   if kind=='extra-final-receipt':rr.append(copy.deepcopy(rr[1]))
   if kind=='omitted-static-CDP':rr[0]['pairs']=[v for v in rr[0]['pairs'] if v['requestId']!=static['record']['requestId']]
   if kind=='omitted-PW':rs.pop(1)
   if kind=='forged-icon-body':rr[0]['optionalCDPIcon'][0]['actualBody']['sha256']='f'*64
   if kind=='wrong-icon-initiator':icon['record']['initiator']['type']='script'
   if kind=='wrong-icon-type':icon['record']['type']='Script'
   if kind=='unexpected-CDP-only':rr[0]['optionalCDPIcon'].append(rr[0]['pairs'].pop(1))
   if kind=='late-unassigned-native':
    new=copy.deepcopy(static);new['record']['requestId']='late-new';append_native(cd,new)
   if kind=='wrong-class-ID':rr[0]['typedClasses'][0]['playwrightIDs']=['invented']
   if kind=='unknown-stage-source':rr[0]['actualPWFrame']='foreign'
   try:validate_fixture(x,'normal')
   except (AssertionError,KeyError):pass
   else:raise AssertionError('unsafe complete native lifecycle accepted '+kind)
  # Explicit cross-document poison binding: same exact bytes do not grant a
  # case-wide waiver if assigned to the wrong actual native document.
  for kind in ['swapped-poison-designation','both-poisons-one-document','wrong-poison-document','removed-poison-designation','duplicate-poison-designation']:
   x=copy.deepcopy(poisonGood);po=x[-1]
   if kind=='swapped-poison-designation':po[0]['path'],po[1]['path']=po[1]['path'],po[0]['path']
   if kind=='both-poisons-one-document':po[1]['page']=po[0]['page'];po[1]['document']=po[0]['document']
   if kind=='wrong-poison-document':po[0]['document']=3
   if kind=='removed-poison-designation':po.pop()
   if kind=='duplicate-poison-designation':po.append(copy.deepcopy(po[0]))
   try:validate_fixture(x,'integrity')
   except (AssertionError,KeyError):pass
   else:raise AssertionError('unsafe cross-document poison binding accepted '+kind)
  print('37 complete raw lifecycle/current frame/document/prefix/icon/typed multiset/transport adversaries and 5 cross-document poison adversaries refused (synthetic only).')
def server_fixture_selftest():
 import copy
 base='http://127.0.0.1:12345';sink=b'<!doctype html><title>Local QA navigation destination</title>'
 def make(case):
  rows=[];po=[];rs=[];cd={}
  paths=sorted(TAMPER_PINS) if case=='integrity' else [SINK]*(1 if case=='early' else 2)
  for i,path in enumerate(paths,1):
   page='page-'+str(i);doc=1 if case=='integrity' else 2
   h={'referer':base+ENTRY,'host':'127.0.0.1:12345','sec-fetch-mode':'cors' if case=='integrity' else 'navigate'}
   n,sha=(ROUTE_PINS[path][0],TAMPER_PINS[path]) if case=='integrity' else (len(sink),SHA(sink))
   mime=type_rule(path)[0];r={'page':page,'document':doc,'url':base+path,'status':200,'bytes':n,'sha256':sha,'contentType':mime,'contentLength':str(n),'cacheControl':'no-store'};rs.append(r)
   o={'path':path,'kind':'one designated native HTTP poison' if case=='integrity' else 'exact QA-owned native HTTP navigation destination','method':'GET','requestHeaders':h,'status':200,'contentType':mime,'cacheControl':'no-store','contentLength':str(n),'bytes':n,'sha256':sha,'written':n,'finished':True,'scope':'actual loopback HTTP handler; no Playwright routing or published filesystem mutation'}
   if case=='integrity':
    o.update(page=page,document=doc);po.append({'page':page,'document':doc,'path':path,'poisonSHA':sha,'poisonBytes':n,'serverReceipt':o,'scope':'separate explicit unmodified loopback HTTP origin before arming; not a product source request'})
   rows.append(o);cd[page]={'allRows':{'native-'+str(i):{'document':doc,'start':{'request':{'url':base+path}},'requestExtraInfo':[{'headers':h}],'response':{'hasExtraInfo':True}}}}
  return rows,po,rs,cd
 for case in ['integrity','early','lifecycle']:verify_server_fixtures(base,case,*make(case),sink)
 verify_server_fixtures(base,'normal',[],[],[],{},sink)
 negatives=['partial-write','uncompleted','wrong-native-header','wrong-poison-body','wrong-designated-page','wrong-document','wrong-path','duplicate-receipt','extra-fixture','wrong-actual-native-hash','wrong-actual-native-extra','fake-interception','conditional','missing-native','wrong-scope','wrong-sink']
 for kind in negatives:
  case='early' if kind=='wrong-sink' else 'integrity';v=copy.deepcopy(make(case));rows,po,rs,cd=v;r=rows[0]
  if kind=='partial-write':r['written']-=1
  if kind=='uncompleted':r['finished']=False
  if kind=='wrong-native-header':r['requestHeaders']={'referer':base+'/other'}
  if kind=='wrong-poison-body':r['sha256']='0'*64
  if kind=='wrong-designated-page':r['page']='foreign'
  if kind=='wrong-document':r['document']=2
  if kind=='wrong-path':r['path']=rows[1]['path']
  if kind in ['duplicate-receipt','extra-fixture']:rows.append(copy.deepcopy(r))
  if kind=='wrong-actual-native-hash':rs[0]['sha256']='f'*64
  if kind=='wrong-actual-native-extra':next(iter(cd.values()))['allRows']['native-1']['response']['hasExtraInfo']=False
  if kind=='fake-interception':r['kind']='route.fulfill synthetic response'
  if kind=='conditional':r['requestHeaders']['range']='bytes=0-1'
  if kind=='missing-native':rs.pop(0)
  if kind=='wrong-scope':r['scope']='not actual HTTP'
  if kind=='wrong-sink':r['sha256']='f'*64
  try:verify_server_fixtures(base,case,*v,sink)
  except (AssertionError,KeyError):pass
  else:raise AssertionError('unsafe genuine native HTTP fixture accepted '+kind)
 print('16 exact synthetic server stream/current document/ExtraInfo/no-interception adversaries refused; both genuine-designated and both sink roster shapes accepted.')
def native_transport_correction_selftest():
 import copy,tempfile
 base='http://127.0.0.1:12345';anchor={'frameId':'frame','loaderId':'loader','url':base+ENTRY};hs={'Referer':anchor['url'],'Sec-Fetch-Dest':'image','Sec-Fetch-Mode':'no-cors','Sec-Fetch-Site':'same-origin'};z={'Content-Type':'image/x-icon','Content-Length':'2630','Cache-Control':'no-store'}
 def row(blob=False,extra=True):
  url=('blob:'+base+'/export' if blob else base+'/favicon.ico');r={'id':'id','document':1,'startSequence':1,'responseSequence':3,'finishedSequence':5,'start':{'requestId':'id','frameId':'frame','loaderId':'loader','documentURL':anchor['url'],'type':'Other','timestamp':10.,'initiator':{'type':'other'},'hasUserGesture':False,'request':{'url':url,'method':'GET','headers':dict(hs)}},'response':{'requestId':'id','frameId':'frame','loaderId':'loader','timestamp':11.,'hasExtraInfo':extra,'type':'Other','response':{'url':url,'status':200,'headers':dict(z),'timing':{'requestTime':10.1,'sendStart':1.,'sendEnd':2.,'receiveHeadersStart':3.,'receiveHeadersEnd':4.}}},'finished':{'requestId':'id','timestamp':12. if blob else 10.8}}
  if extra:r['requestExtraInfo']=[{'requestId':'id','headers':dict(hs)}];r['responseExtraInfo']=[{'requestId':'id','statusCode':200,'headers':dict(z)}]
  return r
 native_complete(row(),anchor);native_complete(row(True,False),anchor);native_complete(row(True,True),anchor)
 for k in ['negative-absolute','bool-start','bool-response','nonfinite-finish','negative-requestTime','bool-requestTime','bool-offset','blob-missing-flag','blob-nonbool','blob-true-missing-pair','blob-false-with-pair','blob-unpaired','blob-wrong-extra-id']:
  r=row(k.startswith('blob'))
  if k=='negative-absolute':r['start']['timestamp']=-10.;r['response']['timestamp']=-9.;r['finished']['timestamp']=-9.8;r['response']['response']['timing']['requestTime']=-9.9
  if k=='bool-start':r['start']['timestamp']=True
  if k=='bool-response':r['response']['timestamp']=True
  if k=='nonfinite-finish':r['finished']['timestamp']=float('inf')
  if k=='negative-requestTime':r['response']['response']['timing']['requestTime']=-1.
  if k=='bool-requestTime':r['response']['response']['timing']['requestTime']=True
  if k=='bool-offset':r['response']['response']['timing']['sendStart']=True
  if k=='blob-missing-flag':del r['response']['hasExtraInfo']
  if k=='blob-nonbool':r['response']['hasExtraInfo']=1
  if k=='blob-true-missing-pair':del r['requestExtraInfo'];del r['responseExtraInfo']
  if k=='blob-false-with-pair':r['response']['hasExtraInfo']=False
  if k=='blob-unpaired':del r['responseExtraInfo']
  if k=='blob-wrong-extra-id':r['requestExtraInfo'][0]['requestId']='fake'
  try:native_complete(r,anchor)
  except (AssertionError,KeyError):pass
  else:raise AssertionError('unsafe native absolute/Blob fixture '+k)
 for gesture in [False,True]:r=row();r['start']['hasUserGesture']=gesture;independent_optional_icon(r,anchor)
 for k in ['no-referer','foreign-start','foreign-extra','duplicate-alias-start','duplicate-alias-extra','wrong-dest','wrong-mode','wrong-site','missing-fetch','missing-gesture','nonbool-gesture','no-extra','non-string-header','contradict-start-fetch']:
  r=row();a=r['start']['request']['headers'];b=r['requestExtraInfo'][0]['headers']
  if k=='no-referer':del a['Referer']
  if k=='foreign-start':a['Referer']='http://foreign.invalid'
  if k=='foreign-extra':b['Referer']='http://foreign.invalid'
  if k=='duplicate-alias-start':a['referer']=anchor['url']
  if k=='duplicate-alias-extra':b['referer']=anchor['url']
  if k=='wrong-dest':b['Sec-Fetch-Dest']='script'
  if k=='wrong-mode':b['Sec-Fetch-Mode']='cors'
  if k=='wrong-site':b['Sec-Fetch-Site']='cross-site'
  if k=='missing-fetch':del b['Sec-Fetch-Site']
  if k=='missing-gesture':del r['start']['hasUserGesture']
  if k=='nonbool-gesture':r['start']['hasUserGesture']='not-a-bool'
  if k=='no-extra':r['response']['hasExtraInfo']=False
  if k=='non-string-header':b['Sec-Fetch-Dest']=1
  if k=='contradict-start-fetch':a['Sec-Fetch-Dest']='script'
  try:independent_optional_icon(r,anchor)
  except (AssertionError,KeyError):pass
  else:raise AssertionError('unsafe optional icon class '+k)
 r=row();h=independent_optional_icon(r,anchor);ico={'requestId':'id','http':{'url':base+'/favicon.ico'},'optionalNativeHeaders':h};docs=[{'label':'final','page':'page','document':1,'anchor':anchor,'pairs':[],'optionalCDPIcon':[ico]}];net={'page':{'allRows':{'id':r}}};stream={'path':'/favicon.ico','method':'GET','requestHeadersRaw':list(hs.items()),'requestHeaders':h,'status':200,'contentType':'image/x-icon','cacheControl':'no-store','contentLength':'2630','bytes':2630,'sha256':ROUTE_PINS['/favicon.ico'][1],'written':2630,'finished':True,'issuedAt':1.,'finishedAt':2.,'scope':'actual original immutable favicon server stream; no browser namespace ID or automatic classification asserted by server'}
 verify_icon_streams(base,'normal',[stream],docs,net);verify_icon_streams(base,'normal',[],[],{})
 for k in ['missing-stream','extra-stream','wrong-header','duplicate-header','wrong-pin','partial-stream','unobserved-finish','invalid-clock','wrong-owner','unobserved-native']:
  streams,dd,nn=copy.deepcopy(([stream],docs,net))
  if k=='missing-stream':streams=[]
  if k=='extra-stream':streams.append(copy.deepcopy(stream))
  if k=='wrong-header':streams[0]['requestHeadersRaw'][0]=('Referer','http://foreign.invalid');streams[0]['requestHeaders']['referer']='http://foreign.invalid'
  if k=='duplicate-header':streams[0]['requestHeadersRaw'].append(('referer',anchor['url']))
  if k=='wrong-pin':streams[0]['sha256']='f'*64
  if k=='partial-stream':streams[0]['written']=1
  if k=='unobserved-finish':streams[0]['finished']=False
  if k=='invalid-clock':streams[0]['finishedAt']=False
  if k=='wrong-owner':nn['page']['allRows']['id']['document']=2
  if k=='unobserved-native':dd=[]
  try:verify_icon_streams(base,'normal',streams,dd,nn)
  except (AssertionError,KeyError):pass
  else:raise AssertionError('unsafe icon stream fixture '+k)
 # Synthetic host-only verifier fixture. No action executed or browser claim.
 with tempfile.TemporaryDirectory() as tmp:
  path=pathlib.Path(tmp);g={};nd=[];named=[];actions=[];hostRaw=[];hostPW=[];H=lambda x:SHA(json.dumps(x,ensure_ascii=True,sort_keys=True,separators=(',',':')).encode())
  for i,(kind,label) in enumerate([('False','genuine-pagehide-established-writer'),('True','genuine-pagehide-delayed-native-offer')],1):
   page='page-'+str(i);docid='old-'+str(i);offset=(i-1)*10;f={'frameId':'frame-'+str(i),'loaderId':'loader-'+str(i),'url':base+ENTRY};to={**f,'loaderId':'next-'+str(i),'url':base+SINK};receipt={'documentId':docid};succ={'offer':{'name':'lock'}};nav={'url':to['url'],'status':200,'resourceType':'document','isNavigationRequest':True,'fromServiceWorker':False};g[label]={'receipt':receipt,'successor':succ,'hostNavigation':nav}
   rid=page+'-old';pid=page+'-pw';hostRaw.extend([{'page':page,'event':'Network.requestWillBeSent','sequence':len(hostRaw)+1,'observedAt':offset+.2,'record':{'requestId':rid,'type':'Document','request':{'url':f['url']},'loaderId':f['loaderId'],'frameId':f['frameId']}},{'page':page,'event':'Page.frameNavigated','sequence':len(hostRaw)+2,'observedAt':offset+.3,'record':{'frame':{'id':f['frameId'],'loaderId':f['loaderId'],'url':f['url']}}}]);hostPW.extend([{'page':page,'document':1,'event':'request','id':pid,'at':offset+.4},{'page':page,'document':1,'event':'metadata-read','id':pid,'at':offset+.5}]);cp=len(hostRaw);pp=len(hostPW)
   nd.extend([{'page':page,'document':1,'label':'final' ,'anchor':f,'capturedAt':offset+1.,'cdpPrefix':cp,'pwPrefix':pp,'pairs':[{'requestId':rid}],'optionalCDPIcon':[],'localDataPNG':[],'typedClasses':[{'playwrightIDs':[pid]}]},{'page':page,'document':2,'label':'final-sink','anchor':to,'capturedAt':offset+6.,'main':{'commit':{'observedAt':offset+3.}}}]);named.append({'page':page,'document':1,'label':'final','documentId':docid,'capturedAt':offset+1.5})
   actions.append({'action':'lifecycle-pagehide-'+kind,'page':page,'document':1,'documentId':docid,'anchor':f,'preStage':'final','cdpPrefix':cp,'pwPrefix':pp,'fullCapturedAt':offset+1.,'namedCapturedAt':offset+1.5,'issueCDPPrefix':cp,'issuePWPrefix':pp,'issueFrame':{'id':f['frameId'],'loaderId':f['loaderId'],'url':f['url']},'bodyIDs':[rid],'localDataIDs':[],'issuedAt':offset+2.,'returnedAt':offset+4.,'observedAt':offset+5.,'observedDocumentAt':offset+5.5,'resultSHA':H(nav),'observationSHA':H({'receipt':receipt,'successor':succ}),'observedDocument':{'page':page,'document':2,'documentId':'new-'+str(i),'anchor':to}})
  def check(rr):
   (path/'host-actions.json').write_text(json.dumps(rr));return independent_host_actions(path,'lifecycle',g,nd,named,hostRaw,hostPW)
  assert check(actions)==2
  for k in ['extra-local','missing','duplicate','wrong-stage','wrong-body','wrong-cdp','wrong-old-doc','wrong-issue','bool-issue','negative-issue','return-before-issue','observe-before-return','wrong-result','wrong-observation','wrong-successor','same-loader','wrong-frame','same-docid','wrong-url','wrong-issue-cdp','wrong-issue-pw','wrong-issue-frame','wrong-named-time','wrong-observed-doc-time']:
   a=copy.deepcopy(actions);r=a[0]
   if k=='missing':a.pop()
   if k=='duplicate':a.append(copy.deepcopy(r))
   if k=='wrong-stage':r['preStage']='later'
   if k=='wrong-body':r['bodyIDs']=[]
   if k=='extra-local':r['localDataIDs']=['unobserved-data']
   if k=='wrong-cdp':r['cdpPrefix']=11
   if k=='wrong-old-doc':r['documentId']='foreign'
   if k=='wrong-issue':r['issuedAt']=.9
   if k=='bool-issue':r['issuedAt']=True
   if k=='negative-issue':r['issuedAt']=-1
   if k=='return-before-issue':r['returnedAt']=1.5
   if k=='observe-before-return':r['observedAt']=3.5
   if k=='wrong-result':r['resultSHA']='f'*64
   if k=='wrong-observation':r['observationSHA']='f'*64
   if k=='wrong-successor':r['observedDocument']['document']=3
   if k=='same-loader':r['observedDocument']['anchor']['loaderId']=r['anchor']['loaderId']
   if k=='wrong-frame':r['observedDocument']['anchor']['frameId']='foreign'
   if k=='same-docid':r['observedDocument']['documentId']=r['documentId']
   if k=='wrong-url':r['observedDocument']['anchor']['url']=base+ENTRY
   if k=='wrong-issue-cdp':r['issueCDPPrefix']=0
   if k=='wrong-issue-pw':r['issuePWPrefix']=0
   if k=='wrong-issue-frame':r['issueFrame']['loaderId']='foreign'
   if k=='wrong-named-time':r['namedCapturedAt']=False
   if k=='wrong-observed-doc-time':r['observedDocumentAt']=4.5
   try:check(a)
   except (AssertionError,KeyError):pass
   else:raise AssertionError('unsafe host actual-order fixture '+k)
 print('13 native absolute/Blob, 14 raw optional icon class, 10 stream, 24 host chronology/local identity adversaries refused; synthetic only, no browser claim.')
def station_current_selftest():
 import copy
 base='http://127.0.0.1:12345';app=base+ENTRY+'app.mjs?viewer-theme=1';u='blob:'+base+'/12345678-1234-abcd-1234-123456789abc';pin=ROUTE_PINS[ENTRY+'app.mjs?viewer-theme=1']
 o={'origin':base,'url':u,'type':'text/javascript','size':3559,'observedBytes':3559,'sha256':MODULE_SHA,'createdAt':3.,'revokedAt':4.,'stack':'Error\n    at init ('+app+':271:16)'}
 row={'url':u,'bytes':3559,'sha256':MODULE_SHA,'resourceType':'script','contentType':'text/javascript','redirectedFrom':[],'redirectedTo':[]}
 source={'path':MODULE_PATH,'sha256':MODULE_SHA,'returnedSameObject':True,'appDigests':[{'hash':MODULE_SHA,'sameBuffer':True,'delivered':True,'resolvedAt':2.}]}
 a={'url':app,'status':200,'sha256':pin[1]};n={'start':{'type':'Script','request':{'url':u},'initiator':{'type':'script','stack':{'callFrames':[{'functionName':'init','url':app,'lineNumber':270,'columnNumber':128}]} }},'response':{'type':'Script','hasExtraInfo':False,'response':{'mimeType':'text/javascript'}}}
 validate_module_blob(base,o,row,source,a,n)
 for bad in ['wrong-hash','wrong-origin','wrong-url','wrong-stack','wrong-time','wrong-type','wrong-body','wrong-returned','wrong-digest','wrong-app','wrong-native-flag','wrong-line','old-line','wrong-column','old-creation-stack','wrong-source-content']:
  x,y,z,b,w=copy.deepcopy((o,row,source,a,n))
  if bad=='wrong-hash':x['sha256']='f'*64
  if bad=='wrong-origin':x['origin']='https://foreign.invalid'
  if bad=='wrong-url':x['url']='blob:'+base+'/not-native-id'
  if bad=='wrong-stack':x['stack']='other application'
  if bad=='wrong-time':x['createdAt']=True
  if bad=='wrong-type':x['type']='image/png'
  if bad=='wrong-body':y['bytes']=3558
  if bad=='wrong-returned':z['returnedSameObject']=False
  if bad=='wrong-digest':z['appDigests'][0]['sameBuffer']=False
  if bad=='wrong-app':b['sha256']='f'*64
  if bad=='wrong-native-flag':w['response']['hasExtraInfo']=0
  if bad=='wrong-line':w['start']['initiator']['stack']['callFrames'][0]['lineNumber']=269
  if bad=='old-line':w['start']['initiator']['stack']['callFrames'][0]['lineNumber']=265
  if bad=='wrong-column':w['start']['initiator']['stack']['callFrames'][0]['columnNumber']=127
  if bad=='old-creation-stack':x['stack']=x['stack'].replace(':271:16)',':266:16)')
  if bad=='wrong-source-content':z['sha256']='f'*64
  try:validate_module_blob(base,x,y,z,b,w)
  except (AssertionError,KeyError):pass
  else:raise AssertionError('unsafe exact source module control '+bad)
 url=base+ENTRY;t={'responseStatus':200,'startTime':0,'fetchStart':.1,'responseStart':.2,'responseEnd':.3};resource={'entryType':'resource','name':base+MODULE_PATH,'initiatorType':'fetch','encodedBodySize':3559,'decodedBodySize':3559,'transferSize':3859,**t};rec={'rasterStage':{'documentId':'current'},'anchor':{'url':url},'optionalCDPIcon':[],'resourceTiming':{'documentId':'current','url':url,'timeOrigin':1.,'observedAt':2.,'navigation':[{'entryType':'navigation','name':url,**t}],'resources':[resource]}};pw=[{'resourceType':'fetch','url':base+MODULE_PATH,'contentLength':'3559'}]
 demand(verify_resource_timing(base,rec,pw)==1,'controlled exact native fetch timing')
 for bad in ['status','foreign','missing','duplicate','length','fault','nav-status','clock']:
  q=copy.deepcopy(rec);a=q['resourceTiming'];r=a['resources'][0]
  if bad=='status':r['responseStatus']=304
  if bad=='foreign':r['name']='https://foreign.invalid/solver.mjs'
  if bad=='missing':a['resources']=[]
  if bad=='duplicate':a['resources'].append(copy.deepcopy(r))
  if bad=='length':r['encodedBodySize']=3558
  if bad=='fault':r['initiatorType']='script'
  if bad=='nav-status':a['navigation'][0]['responseStatus']=304
  if bad=='clock':r['responseEnd']=True
  try:verify_resource_timing(base,q,pw)
  except (AssertionError,KeyError):pass
  else:raise AssertionError('unsafe resource timing control '+bad)
 e={'eventID':1,'documentId':'modeled','admitted':1,'id':10,'trusted':True,'primary':True,'targetCanvas':True,'currentCanvas':True,'own':True,'canvasConnected':True,'documentOwner':True,'nativeLost':False,'pointerType':'mouse','button':0,'buttons':1,'type':'pointerdown','x':12.,'y':20.,'at':1.};f={**e,'eventID':2,'type':'pointerup','buttons':0,'at':2.};g=[{**{k:v[k] for k in ['eventID','documentId','admitted','primary','button','buttons','pointerType','type','x','y','at']},'pointerId':v['id'],'isTrusted':True,'id':'instrument','tag':'CANVAS','nativeLost':False,'ownerDocument':True,'currentWindow':True,'targetCanvas':True,'targetCover':False,'targetDocument':False} for v in [e,f]];r={'after':{'pair':[e,f],'events':g}};native_pair(r)
 for bad in ['bool-id','owner','wrong-target','wrong-current','wrong-trust','primary','mixed','wrong-id','time','distance','global-id','global-coordinate','duplicate']:
  q=copy.deepcopy(r);p=q['after']['pair'];g=q['after']['events']
  if bad=='bool-id':p[0]['id']=True
  if bad=='owner':p[0]['own']=False
  if bad=='wrong-target':p[0]['targetCanvas']=False
  if bad=='wrong-current':p[0]['currentCanvas']=False
  if bad=='wrong-trust':p[0]['trusted']=1
  if bad=='primary':p[0]['primary']=False
  if bad=='mixed':p[0]['buttons']=3
  if bad=='wrong-id':p[1]['id']=11
  if bad=='time':p[1]['at']=.5
  if bad=='distance':p[1]['x']=90.
  if bad=='global-id':g[0]['id']='foreign'
  if bad=='global-coordinate':g[0]['x']=0.
  if bad=='duplicate':p.append(copy.deepcopy(p[0]))
  try:native_pair(q)
  except (AssertionError,KeyError):pass
  else:raise AssertionError('unsafe native pair control '+bad)
 print('16 source-module + 8 timing + 13 typed pointer local controlled adversaries refused; no actual browser claim.')
def actual_v6_correction_selftest():
 import copy
 base='http://127.0.0.1:12345';url=base+ENTRY;app=url+'app.mjs?viewer-theme=1';blob='blob:'+base+'/12345678-1234-abcd-1234-123456789abc';anchor={'url':url,'frameId':'frame','loaderId':'loader'}
 rid='request';core={'requestId':rid,'frameId':'frame','loaderId':'loader','type':'Script'}
 row={'id':rid,'startSequence':1,'responseSequence':2,'finishedSequence':3,'start':{**core,'timestamp':10.,'documentURL':url,'request':{'url':blob,'method':'GET','headers':{'Origin':base,'Referer':app}},'hasUserGesture':False,'redirectHasExtraInfo':False,'initiator':{'type':'script','stack':{'callFrames':[{'functionName':'init','url':app,'scriptId':'7','lineNumber':270,'columnNumber':128}]}}},'response':{**core,'timestamp':10.003,'hasExtraInfo':False,'response':{'url':blob,'status':200,'protocol':'blob','mimeType':'text/javascript','headers':{'Content-Type':'text/javascript','Content-Length':'3559'},'fromDiskCache':False,'fromServiceWorker':False,'fromPrefetchCache':False}},'finished':{'requestId':rid,'timestamp':10.001,'encodedBodyLength':3559}}
 demand(exact_solver_blob_clock(row,anchor),'modeled exact native current source-local clock inversion');native_complete(row,anchor)
 for bad in ['foreign-url','wrong-uuid','other-type','wrong-frame','wrong-loader','wrong-doc','bool-time','before-start','bool-seq','reversed-callback','wrong-source-line','wrong-source-column','wrong-source-stack','wrong-script-id','wrong-origin','wrong-referrer','wrong-header-length','wrong-body-length','wrong-mime','wrong-protocol','true-extra','false-extra-pair','wrong-status','cache','conditional','redirect','missing-finish','duplicate-frame']:
  r=copy.deepcopy(row);a=r['start'];b=r['response'];c=r['finished'];z=b['response'];f=a['initiator']['stack']['callFrames'][0]
  if bad=='foreign-url':a['request']['url']=z['url']='blob:http://foreign.invalid/12345678-1234-abcd-1234-123456789abc'
  if bad=='wrong-uuid':a['request']['url']=z['url']='blob:'+base+'/not-a-native-uuid'
  if bad=='other-type':a['type']=b['type']='Other'
  if bad=='wrong-frame':b['frameId']='foreign'
  if bad=='wrong-loader':b['loaderId']='foreign'
  if bad=='wrong-doc':a['documentURL']=base+'/foreign'
  if bad=='bool-time':b['timestamp']=True
  if bad=='before-start':c['timestamp']=9.
  if bad=='bool-seq':r['startSequence']=True
  if bad=='reversed-callback':r['finishedSequence']=2
  if bad=='wrong-source-line':f['lineNumber']=269
  if bad=='wrong-source-column':f['columnNumber']=127
  if bad=='wrong-source-stack':f['url']=base+'/other'
  if bad=='wrong-script-id':f['scriptId']=False
  if bad=='wrong-origin':a['request']['headers']['Origin']='http://foreign.invalid'
  if bad=='wrong-referrer':a['request']['headers']['Referer']=url
  if bad=='wrong-header-length':z['headers']['Content-Length']='3558'
  if bad=='wrong-body-length':c['encodedBodyLength']=3558
  if bad=='wrong-mime':z['mimeType']='application/json'
  if bad=='wrong-protocol':z['protocol']='http/1.1'
  if bad=='true-extra':b['hasExtraInfo']=True
  if bad=='false-extra-pair':r['requestExtraInfo']=[{'requestId':rid,'headers':{}}]
  if bad=='wrong-status':z['status']=304
  if bad=='cache':z['fromDiskCache']=True
  if bad=='conditional':a['request']['headers']['Range']='bytes=0-8'
  if bad=='redirect':a['redirectHasExtraInfo']=True
  if bad=='missing-finish':del r['finished']
  if bad=='duplicate-frame':a['initiator']['stack']['callFrames'].append(copy.deepcopy(f))
  try:native_complete(r,anchor)
  except (AssertionError,KeyError,TypeError):pass
  else:raise AssertionError('unsupported solver clock class '+bad)
 demand(pinned_locator_clip([10.390625,231.6875,364.609375,613.296875],[0,1955])==(10,2186,365,2569),'old actual pinned panel document clip')
 demand(pinned_locator_clip([10.390625,252.796875,364.609375,591.359375],[0,2631])==(10,2883,365,3223),'old actual pinned network document clip')
 demand(pinned_locator_clip([10.9995,20.9995,50.0005,60.0005],[0,0])==(11,21,50,60),'pinned boundary epsilon exact')
 A=(29,264,38,280);B=(37,264,47,280);left={(30,265),(31,265)};right={(38,265),(39,265)};shared={(37,265),(37,266)}
 demand(distinct_native_ink_pair([(A,left),(B,right)]),'actual-shaped overlapping enclosing rectangles with genuinely separate qualifying pixels')
 for q in [[(A,shared),(B,shared)],[(A,left),(B,shared)],[(A,{(30,265)}|shared),(B,right)],[(A,left),(A,left)]]:
  demand(not distinct_native_ink_pair(q),'borrowed/shared ink or one qualifying outside pixel is not genuine separate native source support')
 print('28 exact source-local Blob chronology adversaries and exact pinned locator edge/origin/4 borrowed-ink controls pass; no actual browser claim.')
def actual_v7_correction_selftest():
 import copy
 # Controlled event-shaped witness matching the retained distinct native
 # touch terminal leave; no synthetic event is asserted as actual.
 base={'documentId':'owned','ownerDocument':True,'currentWindow':True,'id':2,'pointerType':'touch','primary':True,'trusted':True,'button':0,'buttons':0,'x':399.5104675292969,'y':356.312744140625,'nativeLost':False,'admitted':2,'targetCanvas':True,'targetCover':False,'targetDocument':False}
 globalRows=[{**base,'eventID':i+1,'type':t,'at':u,'buttons':1 if i==0 else 0} for i,(t,u) in enumerate(zip(['pointerdown','gotpointercapture','pointerup','lostpointercapture','pointerleave'],[922.4,924.9,924.9,926.3,927.1]))]
 pair=[{**x,'currentCanvas':True} for x in globalRows];globalRows.append({**base,'eventID':6,'type':'pointerleave','at':927.2,'targetCanvas':False,'targetDocument':True})
 demand(ordinary_native_targets('touch',pair,globalRows) and ordinary_native_targets('touch',pair,globalRows[:-1]),'controlled exact separately retained genuine-shaped terminal touch Document leave only')
 for bad in ['untrusted','wrong-id','wrong-modality','cancel','wrong-document-flag','pressed-buttons','backward-time','foreign-document','wrong-frame','duplicate-tail','missing-canvas-leave','missing-lost','nonprimary','wrong-coordinate']:
  a,b=copy.deepcopy((pair,globalRows));t=b[-1]
  if bad=='untrusted':t['trusted']=False
  if bad=='wrong-id':t['id']=9
  if bad=='wrong-modality':t['pointerType']='mouse'
  if bad=='cancel':t['type']='pointercancel'
  if bad=='wrong-document-flag':t['targetDocument']=False
  if bad=='pressed-buttons':t['buttons']=1
  if bad=='backward-time':t['at']=926.
  if bad=='foreign-document':t['documentId']='foreign'
  if bad=='wrong-frame':t['admitted']=3
  if bad=='duplicate-tail':b.append(copy.deepcopy(t))
  if bad=='missing-canvas-leave':a.pop()
  if bad=='missing-lost':a.pop(3)
  if bad=='nonprimary':t['primary']=False
  if bad=='wrong-coordinate':t['x']+=1
  demand(not ordinary_native_targets('touch',a,b),'unsafe terminal native touch tail '+bad)
 demand(not ordinary_native_targets('mouse',pair,globalRows),'no unrelated mouse Document tail class')
 # Model the single real measured V7 spill, not an actual subsequent scroll.
 v={'selector':'#network-plot','id':'network-plot','tag':'svg','documentId':'owned','url':'local','top':True,'documentOwner':True,'connected':True,'viewport':[1440,900],'scroll':[0,926],'dpr':1,'visualViewport':{'width':1425,'height':900,'scale':1,'offsetLeft':0,'offsetTop':0},'rect':[813.625,622.59375,1392.984375,900.4375],'clip':[813.625,622.59375,1392.984375,900],'ancestors':[{'rect':[813.625,622.59375,1392.984375,900.4375],'client':[813.625,622.59375,1392.984375,900.4375],'overflow':['hidden','hidden'],'display':'block','visibility':'visible','opacity':'1'}],'texts':[{'text':'0k','rect':[838,838,854,852],'chars':[{'rects':[[838,838,845,852]]},{'rects':[[845,838,854,852]]}],'sourceSpans':[],'wholeRange':None}],'viewBox':'0 0 720 344','data':{'scope':'dry'},'shapes':[],'admitted':2,'reads':16,'writes':0,'draws':24,'at':1.}
 w=copy.deepcopy(v);w['scroll']=[0,927];shift=lambda a:[a[0],a[1]-1,a[2],a[3]-1];w['rect']=shift(w['rect']);w['ancestors'][0]['rect']=shift(w['ancestors'][0]['rect']);w['ancestors'][0]['client']=shift(w['ancestors'][0]['client']);w['clip']=exact_visual_clip(w);w['texts'][0]['rect']=shift(w['texts'][0]['rect'])
 for ch in w['texts'][0]['chars']:ch['rects']=[shift(x) for x in ch['rects']]
 w['at']=4.;dom={'authority':'Exclusive writer lease','visibility':'visible','unknown':False,'exportDisabled':False,'modal':False};rb={'visual':v,'raw':'canonical','writes':0,'dom':dom,'nativeLost':False,'at':1.1};ra={'visual':w,'raw':'canonical','writes':0,'dom':copy.deepcopy(dom),'nativeLost':False,'at':4.1}
 e={'documentId':'owned','url':'local','top':True,'nativeFunction':'function scrollTo() { [native code] }','returnObservation':{'type':'object','sameRealmPrototype':True,'instanceOf':True,'intrinsicThen':'function then() { [native code] }','brandAccepted':True,'outcome':'fulfilled','fulfilledAt':2.6,'fulfilled':{'type':'object','plain':True,'keys':['interrupted'],'data':True,'valueType':'boolean','value':False,'writable':True,'enumerable':True,'configurable':True}},'from':[0,926],'requested':[0,927],'to':[0,927],'issuedAt':2.,'returnedAt':2.1,'settledAt':3.,'events':[{'documentId':'owned','isTrusted':True,'currentWindow':True,'targetDocument':True,'targetWindow':False,'scroll':[0,927],'at':2.5}]}
 q={'before':rb,'action':e,'after':ra};demand(verify_locator_alignment(q,w,'canonical'),'modeled strictly measured whole native chart after exact +1 vertical scroll, no actual replay claim')
 for bad in ['untrusted-scroll','wrong-target','wrong-document','no-native','wrong-request','wrong-completed-position','no-movement','clock','wrong-raw','writes','readonly','native-lost','reflow','char-reflow','ancestor-clip','too-large','different-source','wrong-post-receipt']:
  x=copy.deepcopy(q);b=x['before'];a=x['after'];e=x['action'];v=b['visual'];w=a['visual'];actual=w
  if bad=='untrusted-scroll':e['events'][0]['isTrusted']=False
  if bad=='wrong-target':e['events'][0]['targetWindow']=True
  if bad=='wrong-document':e['documentId']='foreign'
  if bad=='no-native':e['nativeFunction']='fake'
  if bad=='wrong-request':e['requested']=[0,928]
  if bad=='wrong-completed-position':e['to']=[0,928]
  if bad=='no-movement':w['rect'][1]+=1
  if bad=='clock':e['events'][0]['at']=1.
  if bad=='wrong-raw':a['raw']='foreign'
  if bad=='writes':a['writes']=1
  if bad=='readonly':a['dom']['authority']='Inspection only'
  if bad=='native-lost':a['nativeLost']=True
  if bad=='reflow':w['rect'][2]+=1
  if bad=='char-reflow':w['texts'][0]['chars'][0]['rects'][0][1]+=.25
  if bad=='ancestor-clip':v['ancestors'][0]['client'][3]-=.25
  if bad=='too-large':v['rect'][3]=901.1
  if bad=='different-source':w['data']['scope']='different'
  if bad=='wrong-post-receipt':actual=copy.deepcopy(w);actual['documentId']='foreign'
  try:verify_locator_alignment(x,actual,'canonical')
  except (AssertionError,KeyError,TypeError):pass
  else:raise AssertionError('unsafe measured native chart alignment '+bad)
 for bad in ['undefined-return','direct-return','wrong-prototype','wrong-instance','thenable-no-brand','fake-then','rejected-promise','missing-result','nonplain-result','extra-key','accessor','interrupted','numeric-false','wrong-type','wrong-descriptor','backward-fulfillment','future-fulfillment','bool-clock','invalid-clock','unknown-return-field']:
  x=copy.deepcopy(q);e=x['action'];o=e['returnObservation'];v=o['fulfilled']
  if bad=='undefined-return':del e['returnObservation'];e['returnedUndefined']=True
  if bad=='direct-return':o['type']='undefined'
  if bad=='wrong-prototype':o['sameRealmPrototype']=False
  if bad=='wrong-instance':o['instanceOf']=False
  if bad=='thenable-no-brand':o['brandAccepted']=False
  if bad=='fake-then':o['intrinsicThen']='function then() { return true }'
  if bad=='rejected-promise':o['outcome']='rejected'
  if bad=='missing-result':o['fulfilled']=None
  if bad=='nonplain-result':v['plain']=False
  if bad=='extra-key':v['keys'].append('extra')
  if bad=='accessor':v['data']=False
  if bad=='interrupted':v['value']=True
  if bad=='numeric-false':v['value']=0
  if bad=='wrong-type':v['valueType']='number'
  if bad=='wrong-descriptor':v['writable']=False
  if bad=='backward-fulfillment':o['fulfilledAt']=2.0
  if bad=='future-fulfillment':o['fulfilledAt']=3.1
  if bad=='bool-clock':o['fulfilledAt']=True
  if bad=='invalid-clock':o['fulfilledAt']=float('nan')
  if bad=='unknown-return-field':o['extra']=True
  try:verify_locator_alignment(x,x['after']['visual'],'canonical')
  except (AssertionError,KeyError,TypeError):pass
  else:raise AssertionError('unsafe native ScrollResult '+bad)
 x=copy.deepcopy(q);x['action']['returnObservation']['fulfilledAt']=x['action']['returnedAt'];demand(verify_locator_alignment(x,x['after']['visual'],'canonical'),'equal measured timestamp is valid, not inferred chronology')
 for bad in ['fake-source-string','old-undefined-true','old-undefined-false','unknown-action-field','missing-action-field','invalid-action-clock']:
  x=copy.deepcopy(q);e=x['action']
  if bad=='fake-source-string':e['nativeFunction']='function scrollTo() { return "[native code]" }'
  if bad=='old-undefined-true':e['returnedUndefined']=True
  if bad=='old-undefined-false':e['returnedUndefined']=False
  if bad=='unknown-action-field':e['extra']=None
  if bad=='missing-action-field':del e['nativeFunction']
  if bad=='invalid-action-clock':e['settledAt']=True
  try:verify_locator_alignment(x,x['after']['visual'],'canonical')
  except (AssertionError,KeyError,TypeError):pass
  else:raise AssertionError('unsafe current native scrollTo action '+bad)
 print('15 terminal touch target, 18 measured native-scroll alignment, 20 native Promise/ScrollResult and 6 exact native method/action-roster adversaries refused; controlled native-shaped fixtures only.')
def selftest():
 import copy
 for case,groups in EXPECTED.items():
  valid=[{'group':n} for n in groups];check_groups(case,valid)
  for bad in [valid[:-1],valid+[valid[0]],list(reversed(valid))]:
   if bad==valid:continue
   try:check_groups(case,bad)
   except AssertionError:pass
   else:raise AssertionError('incomplete/duplicate/out of order group accepted')
 for bad in [{'raw':None,'rawMalformedUTF16':{'encoding':'malformed UTF-16 code units','units':[65]}},{'raw':'\ud800'}]:
  try:scalar_tree(bad)
  except AssertionError:pass
  else:raise AssertionError('malformed transport adversary accepted')
 typed_receipt_selftest();complete_native_lifecycle_selftest();server_fixture_selftest();native_transport_correction_selftest();station_current_selftest();actual_v6_correction_selftest();actual_v7_correction_selftest();print('Exact case order, missing/duplicate case groups and malformed-only UTF16 negative checks passed.')
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--selftest',action='store_true');a.add_argument('--root',type=pathlib.Path);a.add_argument('--run');a.add_argument('--revision');a.add_argument('--out',type=pathlib.Path);args=a.parse_args()
 if args.selftest:selftest()
 else:
  r=validate(args.root,args.run,args.revision);args.out.write_text(json.dumps(r,indent=2)+'\n');print(json.dumps({k:v for k,v in r.items() if k not in ['cases','workerReceipts']},indent=2))
