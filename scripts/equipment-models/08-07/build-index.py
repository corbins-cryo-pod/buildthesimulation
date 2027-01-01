import hashlib,json,pathlib,subprocess,sys
root=pathlib.Path(sys.argv[1]).resolve();repo=pathlib.Path.cwd();graph=json.loads(pathlib.Path(sys.argv[2]).read_text());out={}
def receipt(p):
 b=p.read_bytes();return dict(bytes=len(b),sha256=hashlib.sha256(b).hexdigest())
def add(rel,expected=None):
 p=(root/rel.lstrip('/')).resolve();assert p.is_relative_to(root)and p.is_file()and not p.is_symlink(),rel
 v=receipt(p)
 if expected is not None:assert (v['bytes'],v['sha256'])==(expected['bytes'],expected['sha256']),rel;v['edges']=expected['edges']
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
assert graph['entry']=='/simulations/equipment/08-07/review/index.html'and graph['entry'] in out
models={
 '/equipment/08-07/evg810.glb':('direct',1155392,'f69261644aba539cd74955e4552a8208ced2e41dee8b2666d2290aabb608c29e'),
 '/simulations/crystal-palace/working-models/08-07.glb.gz':('history',128077,'0648ba1bfbe0adfb65b13c0e9ec484b684076a8f013d4317a36ada6c1eda4e13')}
owned=[e for v in out.values() for e in v.get('edges',[]) if e.get('assetKey') is not None]
assert len(owned)==2 and len({e['parent']for e in owned})==1 and len({(e['callStartLine'],e['callStartColumn'],e['callEndLine'],e['callEndColumn'],e['functionSha256'])for e in owned})==1
for rel,(key,count,sha) in models.items():
 assert rel in out and (out[rel]['bytes'],out[rel]['sha256'])==(count,sha),rel
 edge=[e for e in owned if e['assetKey']==key]
 assert len(edge)==1 and edge[0]['kind']=='explicit-loader' and edge[0]['loaderMethod']=='fetch' and edge[0]['path']==edge[0]['url']==edge[0]['raw']==rel and edge[0]['registrySha256']==sha,rel
 assert edge[0]['parent'].startswith('/_astro/') and edge[0]['parent'].endswith('.js') and edge[0]['parent'] in out,rel
for rel,v in out.items():
 if rel in ('/equipment/08-07/evg810.glb','/simulations/crystal-palace/working-models/08-07.glb.gz'):
  assert (v['bytes'],v['sha256'])==(v['source']['bytes'],v['source']['sha256']),rel
 for e in v.get('edges',[]):assert e['parent']==rel and e['path']in out,rel
print(json.dumps(out,sort_keys=True,separators=(',',':')))
