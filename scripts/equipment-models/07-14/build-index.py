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
assert graph['entry']=='/simulations/equipment/07-14/simulator/index.html'and graph['entry'] in out and '/equipment/07-14/tsx60086a-documentary.glb'in out and '/simulations/crystal-palace/working-models/07-14.glb.gz'in out
for rel,v in out.items():
 if rel in ('/equipment/07-14/tsx60086a-documentary.glb','/simulations/crystal-palace/working-models/07-14.glb.gz','/equipment/07-14/reference-front.webp','/equipment/07-14/reference-rear.webp'):
  assert (v['bytes'],v['sha256'])==(v['source']['bytes'],v['source']['sha256']),rel
 for e in v.get('edges',[]):assert e['parent']==rel and e['path']in out,rel
print(json.dumps(out,sort_keys=True,separators=(',',':')))
