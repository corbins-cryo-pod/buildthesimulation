import json,pathlib,hashlib,sys,re,gzip
from html.parser import HTMLParser
P=pathlib.Path
def sha(b):return hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
pins=json.loads(P(__file__).with_name('pins.json').read_text());dist=P(sys.argv[1]);out=P(sys.argv[2])
rows=[]
for p in pins['inherited']+pins['source']:
 raw=P(p['path']).read_bytes();assert len(raw)==p['bytes'] and sha(raw)==p['sha256'] and git(raw)==p['git'],p
 if p['path'].startswith('public/'):
  rel=p['path'][7:];built=(dist/rel).read_bytes()
  if rel=='vendor/three/three.module.js':
   hook=b';globalThis.BTSViewer?.attach(this);';assert built.count(hook)==1 and built.replace(hook,b'',1)==raw
  elif rel=='styles/technical-publication.css':
   theme=P('public/styles/theme.css').read_text();rules=[]
   for m in re.finditer(r'(?m)^(:root|html\[data-theme="dark"\]) \{\n([\s\S]*?)^\}',theme):
    decl=re.findall(r'(?m)^  (--[^:\n]+): (.*);$',m[2]);rules.append(m[1]+' {\n'+''.join('  --bts-site-'+k[2:]+': '+v.replace('var(--','var(--bts-site-')+';\n' for k,v in decl)+'}')
   prefix=('\n'.join(rules)+'\n').encode();assert len(rules)==2 and len(prefix)==1234 and built==prefix+raw
  else:assert built==raw,rel
  rows.append({'path':rel,'sourceBytes':len(raw),'sourceSha':sha(raw),'builtBytes':len(built),'builtSha':sha(built)})
history=json.loads(P('src/data/equipment-model-history.json').read_text())['assets']['06-08']
assert history['path']=='public/equipment/06-08/fluigent-flow-ez.glb' and history['original'][0]['blob']=='339d58ec2d9f56e127c508e8ec2d298521659f83' and history['installed'][0]['blob']=='22afde848370dc3eaafb0ceb94684ce3e4b1e524'
assert history['original'][0]['sha']=='f15c21571ffed7e22ec5e331790a7965aa20e8db' and history['installed'][0]['sha']=='5fb7d3daf38361b3fae214e89d09b95e27ace824'
original=P(history['path']).read_bytes();installed=gzip.decompress(P('public/simulations/crystal-palace/working-models/06-08.glb.gz').read_bytes())
def glb(b):
 assert b[:4]==b'glTF' and int.from_bytes(b[8:12],'little')==len(b)
 return json.loads(b[20:20+int.from_bytes(b[12:16],'little')])
a,b=glb(original),glb(installed)
assert len(a['nodes'])==12
route='/simulations/equipment/06-08/simulator/'
class Tags(HTMLParser):
 def __init__(self):super().__init__();self.scripts=[];self.links=[];self.ids=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='script' and a.get('src'):self.scripts.append(a['src'])
  if tag=='a' and a.get('href'):self.links.append(a['href'])
  if a.get('id'):self.ids.append(a['id'])
reg=Tags();reg.feed((dist/'simulations/equipment/06-08/index.html').read_text());assert route in reg.links
html=(dist/(route.lstrip('/')+'index.html')).read_bytes();t=Tags();t.feed(html.decode());assert len(t.ids)==len(set(t.ids));assert {'fez-model','fez-h-model','fez-h-controls','fez-h-trace','fez-h-consent'}<=set(t.ids)
scripts=[]
for src in t.scripts:
 if src.startswith('/_astro/'):
  f=dist/src.split('?')[0].lstrip('/');raw=f.read_bytes();scripts.append({'url':src,'bytes':len(raw),'sha256':sha(raw)})
assert scripts,'no built entry module'
assert any(b'BTSViewer' in (dist/x['url'].split('?')[0].lstrip('/')).read_bytes() for x in scripts),'compiled viewer hook absent'
record={'pins':len(pins['inherited'])+len(pins['source']),'publications':rows,'routeSha':sha(html),'scripts':scripts,'history':{'direct':{'bytes':len(original),'sha256':sha(original),'nodes':len(a['nodes'])},'installed':{'bytes':len(installed),'sha256':sha(installed),'nodes':len(b['nodes'])}}}
out.write_text(json.dumps(record,indent=2)+'\n')
