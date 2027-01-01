import hashlib,json,pathlib,subprocess,sys
root=pathlib.Path(sys.argv[1]).resolve();repo=pathlib.Path.cwd();graph=json.loads(pathlib.Path(sys.argv[2]).read_text());out={}
def receipt(p):
 b=p.read_bytes();return dict(bytes=len(b),sha256=hashlib.sha256(b).hexdigest())
def add(rel,expected=None):
 p=(root/rel.lstrip('/')).resolve();assert p.is_relative_to(root)and p.is_file()and not p.is_symlink(),rel
 v=receipt(p)
 if expected is not None:assert (v['bytes'],v['sha256'])==(expected['bytes'],expected['sha256']),rel;v['edges']=expected['edges']
 if expected is not None and 'bitmapFetch'in expected:v['bitmapFetch']=expected['bitmapFetch']
 source=repo/'public'/rel.lstrip('/')
 if source.is_file():
  raw=source.read_bytes();git=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
  exact=subprocess.check_output(['git','ls-tree','HEAD','--','public/'+rel.lstrip('/')]).decode().strip()
  if exact:
   assert exact.split('\t')[0]=='100644 blob '+git,rel
   v['source']=dict(path='public/'+rel.lstrip('/'),git=git,**receipt(source))
  else:v['untrackedPublicSource']=True
 out[rel]=v
for rel,expected in graph['files'].items():add(rel,expected)
for rel in ('/favicon.ico','/favicon-16.png','/favicon-32.png','/apple-touch-icon.png','/site.webmanifest','/android-chrome-192.png','/android-chrome-512.png'):
 if rel not in out:add(rel)
assert graph['entry']=='/simulations/equipment/08-09/review/index.html'and graph['entry'] in out
models={
 '/equipment/08-09/hlt160.glb':('direct',533128,'092656c80f0bed4857309bb369443dc3407ea5041e4ee4a5dc05cc7a8a58b062'),
 '/simulations/crystal-palace/working-models/08-09.glb.gz':('history',379788,'ad6ee76cdfe2b74582783057b7df8776f6d41fa8f4696ac6054321b3d7a5d25f')}
owned=[e for v in out.values() for e in v.get('edges',[]) if e.get('assetKey') is not None]
assert len(owned)==2 and len({e['parent']for e in owned})==1 and len({(e['callStartLine'],e['callStartColumn'],e['callEndLine'],e['callEndColumn'],e['functionSha256'])for e in owned})==1
for rel,(key,count,sha) in models.items():
 assert rel in out and (out[rel]['bytes'],out[rel]['sha256'])==(count,sha),rel
 edge=[e for e in owned if e['assetKey']==key]
 assert len(edge)==1 and edge[0]['kind']=='explicit-loader' and edge[0]['loaderMethod']=='fetch' and edge[0]['path']==edge[0]['url']==edge[0]['raw']==rel and edge[0]['registrySha256']==sha,rel
 assert edge[0]['parent'].startswith('/_astro/') and edge[0]['parent'].endswith('.js') and edge[0]['parent'] in out,rel
bitmap=[(k,v['bitmapFetch'])for k,v in out.items()if 'bitmapFetch'in v]
assert len(bitmap)==1 and bitmap[0][0]==bitmap[0][1]['file'] and bitmap[0][0].startswith('/_astro/three.core.') and bitmap[0][0].endswith('.js')
for rel,v in out.items():
 if rel in ('/equipment/08-09/hlt160.glb','/simulations/crystal-palace/working-models/08-09.glb.gz'):
  assert (v['bytes'],v['sha256'])==(v['source']['bytes'],v['source']['sha256']),rel
 for e in v.get('edges',[]):assert e['parent']==rel and e['path']in out,rel
print(json.dumps(out,sort_keys=True,separators=(',',':')))
