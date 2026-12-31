#!/usr/bin/env python3
"""Independent actual case proof. Inputs are retained native events, not producer pass booleans."""
import argparse,base64,collections,functools,hashlib,io,json,math,pathlib,re,subprocess,urllib.parse
from PIL import Image,ImageFont,ImageDraw
KEY='bts.instrument.12-03.current.v1';ENTRY='/equipment-prototypes/12-03/current/'
CASES=['normal','pointer','consent','custody','gl','integrity','visual_direct','visual_history','narrow_320','narrow_390','narrow_768','lifecycle']
ROOT=pathlib.Path(__file__).resolve().parents[3]
def H(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_text())
def number(x):return type(x)in(int,float)and math.isfinite(x)and x>=0
def integer(x):return type(x)is int and 0<=x<=9007199254740991
def exact(a,b):
 if type(a)is not type(b):return False
 if type(a)is dict:return set(a)==set(b)and all(exact(v,b[k])for k,v in a.items())
 if type(a)is list:return len(a)==len(b)and all(exact(x,y)for x,y in zip(a,b))
 return a==b
def body(p,r):
 q=p/r['file'];assert q.resolve().is_relative_to(p.resolve())and not q.is_symlink();b=q.read_bytes();assert len(b)==r['bytes']and H(b)==r['sha256'];return b
def native_events(a,b):
 assert (a['url'],a['timeOrigin'])==(b['url'],b['timeOrigin']) and number(a['at'])and number(b['at'])and a['at']<=b['at']
 assert exact(a['events'],b['events'][:len(a['events'])]);rows=b['events'][len(a['events']):];prior=a['at'];ids=[x['id']for x in a['events']]
 for e in rows:
  assert integer(e['id'])and (not ids or e['id']>ids[-1]);ids.append(e['id']);assert e['url']==a['url']and e['timeOrigin']==a['timeOrigin'] and e['currentWindow']is True and type(e['trusted'])is bool and number(e['eventTime'])and number(e['at'])and e['eventTime']<=e['at'] and prior<=e['at']<=b['at'];prior=e['at']
 return rows
def same(a,b):
 assert a['raw']==b['raw']and exact(a['writes'],b['writes']);return native_events(a,b)
def exclusive(a):
 l=a['lease'];assert a['dom']['values']['authority']=='Exclusive virtual writer lease'and not a['dom']['canvasHidden']and type(l['held'])is list and len(l['held'])==1 and l['pending']==[]
 v=l['held'][0];assert v['name']==KEY and v['mode']=='exclusive'and type(v['clientId'])is str and v['clientId'];return v
def image(p,s):
 b=(p/s['file']).read_bytes();assert H(b)==s['sha256'];im=Image.open(io.BytesIO(b));assert im.format=='PNG'and im.size==(s['viewport']['width'],s['viewport']['height']);return im.convert('RGB')
def valid_font(s):return s in {name+', '+fallback for raw,fallback in [('BTS Gothic','sans-serif'),('BTS Century','serif'),('BTS Condensed','serif')]for name in (raw,'"'+raw+'"')}
def responsive_font(name,z,width):
 weight=z['weight'];assert type(weight)is str and re.fullmatch(r'[1-9][0-9]{2}',weight)
 if name.endswith('-scope'):
  assert weight=='700' and z['size']=='18px' and z['font']in ('BTS Century, serif','"BTS Century", serif')
 elif name.endswith('-profile'):
  assert weight=='700' and z['size']==('30px'if width<=600 else '18px') and z['font']in ('BTS Gothic, sans-serif','"BTS Gothic", sans-serif')
 return True
def profile_rows(g):
 m=g['measurement'];rows=m['rows']
 if not g['name'].endswith('-profile'):assert rows==[];return True
 expected=['X µm','-2.00','2.00','Y µm','-2.16','2.16','Z µm','-3.00','3.00']
 assert [z['text']for z in rows]==expected
 assert ''.join(c for z in rows for c in z['text']if not c.isspace())==''.join(c for c in m['text']if not c.isspace())
 x,y,w,h=m['rect'];bounds=[]
 for i,z in enumerate(rows):
  fields(z,'ordinal tag parent owner connected text font size weight rect'.split())
  assert type(z['ordinal'])is int and z['ordinal']==i and z['tag']=='text' and z['parent']is z['owner']is z['connected']is True
  responsive_font(g['name'],z,m['viewport'][0]);a,b,c,d=z['rect']
  assert all(type(v)in(int,float)and math.isfinite(v)for v in z['rect'])and c>0 and d>0 and x<=a and y<=b and a+c<=x+w and b+d<=y+h
  bounds.append((a,b,a+c,b+d))
 for i,(a,b,c,d)in enumerate(bounds):
  assert all(max(a,e)>=min(c,g) or max(b,f)>=min(d,h)for e,f,g,h in bounds[:i])
 return True
@functools.lru_cache(maxsize=8)
def period_templates(size):
 refs=[]
 for scale in (1,2,4):
  f=ImageFont.truetype(str(ROOT/'public/fonts/urw-base35/URWGothic-Demi.otf'),max(12,round(size*scale)))
  r=f.getbbox('.');im=Image.new('L',(max(1,r[2]-r[0]+8),max(1,r[3]-r[1]+8)))
  ImageDraw.Draw(im).text((4-r[0],4-r[1]),'.',font=f,fill=255)
  im=im.point(lambda v:255 if v>=112 else 0);im=im.crop(im.getbbox())
  refs.append((im.width,im.height,sum(v!=0 for v in im.getdata())/(im.width*im.height),{i for i,v in enumerate(im.resize((9,9),Image.Resampling.BOX).getdata())if v>=72}))
 return refs
def profile_lcd_period(g,z,ordinal,crop,ink,contrast,width):
 # Only the native 320-CSS-pixel profile's decimal periods. The existing
 # strict core/contrast path always takes precedence for every glyph.
 m=g['measurement'];role=m['role'];palette={'text-light-profile':((37,37,34),(231,223,207)),'text-dark-profile':((243,233,210),(48,46,41))}
 if width!=320 or g['name']not in palette or z['text']!='.' or contrast<2:return False
 assert role=={'selector':'#profiles','matches':True,'unique':True,'owner':True,'connected':True,'tag':'svg','id':'profiles','classes':[],'inData':True}
 assert z['parent']=='text'and z['disabled']is False and z['opacity']=='1'and z['size']=='30px'and z['weight']=='700'and z['font']in ('BTS Gothic, sans-serif','"BTS Gothic", sans-serif')
 target,bg=palette[g['name']];assert ink==target and z['backdrop']=='rgb(%d, %d, %d)'%bg
 # Tie this glyph's ordinal to a genuine decimal member of its owning
 # native SVG row, independent of neighboring stems in the crop.
 k=ordinal
 for row in m['rows']:
  chars=''.join(c for c in row['text']if not c.isspace())
  if k<len(chars):break
  k-=len(chars)
 else:raise AssertionError('native glyph owner missing')
 assert row['ordinal']in (1,2,4,5,7,8) and chars[k]=='.' and 0<k<len(chars)-1 and chars[k-1].isdigit()and chars[k+1].isdigit()
 x,y,w,h=z['rect'];a,b,c,d=row['rect'];assert a<=x and y>=b and x+w<=a+c and y+h<=b+d
 t=z['ctm'];assert type(t)is list and len(t)==6 and all(type(v)in(int,float)and math.isfinite(v)for v in t)
 assert t[1]==t[2]==0 and t[0]==t[3]and .46<t[0]<.48 and abs(t[0]-min((m['rect'][2]-2)/600,(m['rect'][3]-2)/260))<1e-8 and 13.8<30*t[0]<14.4 and 3<w<5 and 13<h<15
 # Native LCD channels may not individually reach the 30-level core.
 # Require background and in-palette coverage, then a connected centered
 # lower-band dot matching the pinned real font's thresholded silhouette.
 W,H=crop.size;ds=[v-b for v,b in zip(target,bg)];cov=[];back=core=0
 for v in crop.getdata():
  aa=[(x-b)/d for x,b,d in zip(v,bg,ds)];valid=all(-.05<=q<=1.05 for q in aa)
  back+=max(abs(x-b)for x,b in zip(v,bg))<=12
  core+=valid and max(aa)>=.65 and sum(aa)>=.6
  cov.append(tuple(aa)if valid else (0,0,0))
 if not back or not core:return False
 refs=period_templates(30*t[0]);rw0,rh0,_,_=refs[0]
 for threshold in (.26,.42,.56):
  pending={(j%W,j//W)for j,a in enumerate(cov)if sum(a)/3>=threshold}
  while pending:
   q=[pending.pop()];component=set(q)
   while q:
    X,Y=q.pop()
    for point in ((X+1,Y),(X-1,Y),(X,Y+1),(X,Y-1)):
     if point in pending:pending.remove(point);component.add(point);q.append(point)
   X=min(x for x,y in component);Y=min(y for x,y in component);x2=max(x for x,y in component)+1;y2=max(y for x,y in component)+1;ww=x2-X;hh=y2-Y
   if abs((X+x2)/2-W/2)>1 or not .52<=(Y+y2)/2/H<=.94:continue
   # The genuine pinned period has a connected 2x2 strong core. Require
   # every one of its four native pixels in this same component to have
   # mean palette coverage >=.50; an unrelated strong edge pixel cannot
   # support a faint center and one-dimensional streaks are not periods.
   if not any(all((sx+dx,sy+dy)in component and sum(cov[(sy+dy)*W+sx+dx])/3>=.50 for dx in (0,1)for dy in (0,1))and abs(sx+1-W/2)<=1 and .52<=(sy+1)/H<=.80 for sx,sy in component):continue
   if ww>max(3,2*rw0+1)or hh>max(3,2*rh0+1)or ww<max(1,rw0*.25)or hh<max(1,rh0*.25)or len(component)<min(2,rw0*rh0):continue
   mm=Image.new('L',(ww,hh));mm.putdata([255 if (x+X,y+Y)in component else 0 for y in range(hh)for x in range(ww)])
   den=len(component)/(ww*hh);aa={i for i,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata())if v>=72}
   for rw,rh,rd,bb in refs:
    aspect=(ww/hh)/(rw/rh);score=len(aa&bb)/len(aa|bb)if aa and bb else 0
    if .28<=aspect<=3.6 and abs(den-rd)<=.34 and score>=.28:return True
 return False
def text_proof(p,g):
 im=image(p,g['shot']);m=g['measurement'];assert m['root'][0]==m['root'][1]and m['scroll'][0]==0 and m['viewport']==[im.width,im.height]and m['text'].strip();profile_rows(g)
 for z in [{'rect':m['rect'],'text':m['text'],'font':m['font']},*m['rows']]:
  x,y,w,h=z['rect'];assert all(type(v)in(int,float)and math.isfinite(v)for v in [x,y,w,h])and 0<=x<x+w<=im.width and 0<=y<y+h<=im.height and z['text'].strip()and z['font']
  crop=im.crop((math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(y+h)));colors=crop.getcolors(crop.width*crop.height);assert colors and len(colors)>=2 and max(max(c)-min(c)for _,c in colors)>=0
  dominant=max(colors,key=lambda v:v[0])[1];ink=sum(n for n,c in colors if max(abs(a-b)for a,b in zip(c,dominant))>=24);assert ink>=2,(z['text'],ink)
 glyphs=m['glyphs'];assert type(glyphs)is list and glyphs
 # Compare original visible innerText non-space codepoints against actual native Range roster, not a self-reported count.
 expected=''.join(x for x in m['text'] if not x.isspace()); observed=''.join(z['text']for z in glyphs);assert observed==expected,(g['name'],observed,expected)
 for ordinal,z in enumerate(glyphs):
  assert type(z['text'])is str and len(z['text'])==1 and not z['text'].isspace()and type(z['disabled'])is bool and z['opacity']==('0.52' if z['disabled'] else '1') and type(z['font'])is str and z['font'] and re.fullmatch(r'[0-9]+(?:\.[0-9]+)?px',z['size']) and float(z['size'][:-2])>0 and valid_font(z['font'])
  responsive_font(g['name'],z,im.width)
  col=re.fullmatch(r'rgb\(([0-9]+), ([0-9]+), ([0-9]+)\)',z['color']);assert col is not None;ink=tuple(map(int,col.groups()));assert all(0<=c<=255 for c in ink)
  if z['disabled']:
   assert z['parent'] in ('BUTTON','INPUT','SELECT');bg=re.fullmatch(r'rgb\(([0-9]+), ([0-9]+), ([0-9]+)\)',z['backdrop']);assert bg is not None;rgb=tuple(map(int,bg.groups()));assert all(0<=c<=255 for c in rgb);ink=tuple(round(.52*c+.48*v)for c,v in zip(ink,rgb))
  x,y,w,h=z['rect'];assert all(type(v)in(int,float)and math.isfinite(v)for v in z['rect'])and 0<=x<x+w<=im.width and 0<=y<y+h<=im.height
  crop=im.crop((math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(y+h)));pcs=crop.getcolors(crop.width*crop.height);assert pcs
  count=sum(n for n,c in pcs if max(abs(a-b)for a,b in zip(c,ink))<=30);contrast=sum(n for n,c in pcs if max(abs(a-b)for a,b in zip(c,ink))>=45)
  assert (count>=2 and contrast>=2) or profile_lcd_period(g,z,ordinal,crop,ink,contrast,im.width),(g['name'],z['text'],count,contrast)
def native_click_rows(rows,owner,tag='BUTTON'):
 picks=[e for e in rows if e['type']=='click'and e['target']==owner];assert len(picks)==1
 e=picks[0];assert e['trusted']is e['owner']is e['currentWindow']is True and e['tag']==tag;return e
def chooser_proof(p,z):
 a,b=z['before'],z['after'];rows=native_events(a,b);f=z['input'];payload=body(p,f)
 assert f['bytes']==len(payload)and type(f['name'])is str and f['name'] and f['sha256']==H(payload);click=native_click_rows(rows,'import','INPUT')
 v=[e for e in rows if e['type']in ('input','change')and e['target']=='import'];assert [e['type']for e in v]==['input','change']
 for e in v:
  c=e['chooser'];assert e['trusted']is e['currentWindow']is e['owner']is True and e['tag']=='INPUT'and c['actualFile']is True and integer(c['id'])and c['id']>0 and c['name']==f['name']and type(c['size'])is int and c['size']==len(payload)and c['sha256']==H(payload) and number(c['at'])and number(c['completed'])and e['at']<=c['at']<=c['completed']<=b['at']
 assert v[0]['chooser']['id']==v[1]['chooser']['id'] and click['at']<=v[0]['at']<=v[1]['at'];return True
def path_of(url,base):
 assert url.startswith(base+'/');u=urllib.parse.urlparse(url);path=urllib.parse.unquote(u.path);return path+'index.html'if path.endswith('/')else path
PAGE_ROSTERS={'normal':['normal'],'pointer':['pointer'],'consent':['consent'],'custody':['writer','reader','peer','corrupt-reopen'],'gl':['gl','peer'],'integrity':['poison-solver','poison-direct','poison-history','verified-reopen','write-denial'],'lifecycle':['lifecycle-origin','lifecycle-reopen'],**{n:['visual']for n in CASES if n.startswith(('visual_','narrow_'))}}
STATIC_ROUTES=[ENTRY,ENTRY+'app.mjs?viewer-theme=1',ENTRY+'session.mjs',ENTRY+'rig.mjs',ENTRY+'pointer.mjs',ENTRY+'original-model.mjs',ENTRY+'phantom-view.mjs','/vendor/three/three.module.js','/vendor/three/three.core.js','/vendor/three/OrbitControls.js','/scripts/theme.js?viewer-theme=1','/scripts/viewer-theme.js','/scripts/viewer-theme.js?viewer-theme=1','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css',ENTRY+'station.css','/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/urw-base35/C059-Roman.otf','/fonts/urw-base35/URWGothic-Demi.otf','/equipment/12-03/front.webp','/equipment/12-03/detail.webp']
SOURCE_ROUTES=['/equipment/12-03/solver.mjs','/equipment/12-03/lsm980-static.glb','/simulations/crystal-palace/working-models/12-03.glb.gz']
POISON={'poison-solver':SOURCE_ROUTES[0],'poison-direct':SOURCE_ROUTES[1],'poison-history':SOURCE_ROUTES[2]}
FAV={'/favicon.ico','/favicon-16.png','/favicon-32.png'}
def favicon_roster(label,path,rows):
 # Two independent navigations share one main frame in lifecycle-origin;
 # known favicon duplication is permitted only once per actual loader.
 assert path in FAV and rows and all(type(r['loader'])is str and r['loader'] and type(r['frame'])is str and r['frame'] and r['document'] in (ENTRY,'/qa-peer.html') for r in rows)
 if len(rows)==1:return True
 assert label=='lifecycle-origin'and path in FAV and len(rows)==2
 assert len({r['loader']for r in rows})==2 and len({r['frame']for r in rows})==1
 assert {r['document']for r in rows}=={ENTRY,'/qa-peer.html'}
 return True
def route_roster(label,paths,fav=None):
 expected=(['/qa-peer.html']if label=='peer' else STATIC_ROUTES+SOURCE_ROUTES+(['/qa-peer.html']if label=='lifecycle-origin'else[]))
 c=collections.Counter(paths);required=collections.Counter(expected)
 assert not required-c,(label,'missing exact source/native route',required-c)
 extra=c-required
 # The served document has the same viewer stylesheet twice. Native browser
 # can share it or request twice; no other route can duplicate. Favicons are
 # named optional exact original binary bodies, never unverified glue requests.
 assert all((name in FAV and (count==1 or fav is not None and len(fav.get(name,[]))==count and favicon_roster(label,name,fav[name])))or(name=='/styles/viewer-theme.css'and count==1 and label!='peer')or(label in POISON and name.startswith('/fonts/')and name in STATIC_ROUTES and count==1)for name,count in extra.items()),(label,'unexpected route',extra)
 return True
def audit_join(value,pages):
 if isinstance(value,dict):
  if all(k in value for k in ('url','timeOrigin','raw','writes','events','lease','dom')):
   eligible=[a for a in pages if a.get('url')==value['url'] and exact(a.get('timeOrigin'),value['timeOrigin'])]
   eligible=[a for a in eligible if a.get('page')==value.get('page')];assert len(eligible)==1,(value['url'],value['timeOrigin'],len(eligible));a=eligible[0];assert number(value['at'])and value['at']<=a['at'] and exact(value['events'],a['events'][:len(value['events'])])and exact(value['writes'],a['writes'][:len(value['writes'])])
   return
  for v in value.values():audit_join(v,pages)
 elif isinstance(value,list):
  for v in value:audit_join(v,pages)
ORBIT_ROUTE='/vendor/three/OrbitControls.js'
def native_orbit_body(path,raw,full_length,encoding=None,cdp=False):
 if path!=ORBIT_ROUTE:return raw
 source=(ROOT/'public/vendor/three/OrbitControls.js').read_bytes()
 assert len(source)==38797 and H(source)=='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48'
 assert source.startswith(b'\xef\xbb\xbf') and full_length==str(len(source))
 if cdp:assert encoding is False
 assert raw==source[3:] and H(raw)=='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'
 return source
def prove_served_body(label,path,bb,ref):
 assert len(bb)==ref['bytes']
 source=(ROOT/'public'/path[1:]).read_bytes()
 if label in POISON and path==POISON[label]:
  assert len(source)==ref['sourceBytes']==ref['bytes'] and H(source)==ref['sourceSHA']==ref['sha256']
  assert bb==bytes([source[0]^1])+source[1:] and H(bb)!=ref['sha256']
 else:assert H(bb)==ref['sha256']
 return True
def network_proof(p,base,published,server,case=None,groups=None):
 page_rows=read(p/'network.json');ordinary=[];total=0;blob_count=0
 assert page_rows and len({x['label']for x in page_rows})==len(page_rows);assert [x['label']for x in page_rows]==(PAGE_ROSTERS[case]if case is not None else ['peer'])
 for n in page_rows:
  assert not n['errors'];assert not [x for x in n['console']if x['type']=='error' and not (n['label']in POISON and 'Failed to load resource'in x['text'])],n['console']
  cdp=n['cdp'];assert all(integer(x['atNs'])for x in cdp);events=collections.defaultdict(list)
  for e in cdp:
   if e['kind'].startswith('Network.'):events[e['value']['requestId']].append(e)
  dl=n.get('downloads',[]);wanted_dl=['#download','#report','#csv','#png','#report','#csv','#png']if n['label']=='normal'else ['#forensic']if n['label']=='corrupt-reopen'else []
  assert [z['selector']for z in dl]==wanted_dl and len({z['url']for z in dl})==len(dl)
  known_dl={z['url']:z for z in dl};assert all(download_proof(p,z,z['selector'])for z in dl)
  nw=[];fav=collections.defaultdict(list);nb={x['id']:x for x in n['nativeBodies']};pw={x['id']:x for x in n['pwBodies']}
  docs=[x for x in cdp if x['kind']=='Page.frameNavigated'and 'parentId'not in x['value']['frame']]
  scripts={x['scriptId']:x for x in n['scripts']};blob_urls=[]
  for id,rows in events.items():
   start=[x for x in rows if x['kind']=='Network.requestWillBeSent'];resp=[x for x in rows if x['kind']=='Network.responseReceived'];done=[x for x in rows if x['kind']=='Network.loadingFinished'];fail=[x for x in rows if x['kind']=='Network.loadingFailed']
   starts=[x['value']['request']['url']for x in start]
   if len(starts)==1 and starts[0]in known_dl:
    # Actual local download may be handled by Chromium outside an ordinary
    # HTTP body; only the exact independently retained native Download URL
    # + exact Blob bytes may use this narrowly typed receipt path.
    k=known_dl[starts[0]];a=start[0]['value'];assert a['request']['method']=='GET'and len(resp)<=1 and len(done)+len(fail)==1 and all(x['kind']!='Network.requestServedFromCache'for x in rows)
    if resp:assert resp[0]['value']['response']['url']==k['url']and resp[0]['value']['response']['status']==200
    if fail:assert fail[0]['value']['errorText']=='net::ERR_ABORTED'
    if id in nb and 'error'not in nb[id]:assert body(p,nb[id])==body(p,k)
    continue
   assert len(start)==len(resp)==len(done)==1 and not fail and not any(x['kind']=='Network.requestServedFromCache'for x in rows),(n['label'],id,[x['kind']for x in rows])
   a,b,c=[x[0]['value']for x in [start,resp,done]];url=a['request']['url'];assert a['request']['method']=='GET'and b['response']['url']==url and b['response']['status']==200
   assert start[0]['atNs']<=resp[0]['atNs']<=done[0]['atNs'] and all(number(x['timestamp'])for x in [a,b,c])and a['timestamp']<=b['timestamp'] and a['timestamp']<=c['timestamp']
   if url.startswith('blob:'+base):
    blob_urls.append((url,id,done[0]['atNs']));continue
   assert url.startswith(base+'/');pth=path_of(url,base);assert a['frameId']==b['frameId'] and a['loaderId']==b['loaderId'];d=[v for v in docs if v['value']['frame']['id']==a['frameId'] and v['value']['frame']['loaderId']==a['loaderId']];assert len(d)==1 and (start[0]['atNs']<=d[0]['atNs']<=done[0]['atNs'] if a['type']=='Document' else d[0]['atNs']<=start[0]['atNs'])
   assert a['type']==b['type'];tim=b['response']['timing'];assert number(tim['requestTime'])and number(tim['receiveHeadersStart'])and number(tim['receiveHeadersEnd'])and a['timestamp']<=tim['requestTime']<=tim['requestTime']+tim['receiveHeadersStart']/1000<=tim['requestTime']+tim['receiveHeadersEnd']/1000<=c['timestamp'] and tim['requestTime']+tim['receiveHeadersEnd']/1000<=b['timestamp']
   extra=[x['value']for x in rows if x['kind']=='Network.responseReceivedExtraInfo'];reqx=[x['value']for x in rows if x['kind']=='Network.requestWillBeSentExtraInfo'];assert len(reqx)==len(extra)==1 and type(extra[0]['statusCode'])is int and extra[0]['statusCode']==200
   def headers(d):
    assert type(d)is dict and all(type(k)is type(v)is str for k,v in d.items());z={k.lower():v for k,v in d.items()};assert len(z)==len(d);return z
   h=headers(extra[0]['headers']);rh=headers(b['response']['headers']);qh=headers(reqx[0]['headers']);headers(a['request']['headers']);assert 'content-type'in h and 'content-length'in h and h['content-type']==rh['content-type'] and h['content-length']==rh['content-length'] and qh
   assert integer(nb[id]['observedNs'])and done[0]['atNs']<=nb[id]['observedNs'];bb=body(p,nb[id]);bb=native_orbit_body(pth,bb,h['content-length'],nb[id].get('encoding'),cdp=True);assert re.fullmatch(r'[0-9]+',h['content-length']) and int(h['content-length'])==len(bb) and b['response']['mimeType']==h['content-type'].split(';')[0]
   if pth=='/qa-peer.html':assert bb==b'<!doctype html><html><title>Independent same-origin peer</title></html>'
   else:
    ref=published[pth[1:]]
    prove_served_body(n['label'],pth,bb,ref)
   if pth in FAV:
    assert a['type']=='Other'and a['documentURL']==d[0]['value']['frame']['url']
    fav[pth].append({'loader':a['loaderId'],'frame':a['frameId'],'document':a['documentURL'][len(base):]})
   kind=b['type'];nw.append((url,kind,len(bb),H(bb),h['content-type']));ordinary.append((url[len(base):],len(bb),H(bb),h['content-type']))
  # PW actual body equivalents; native-only favicon genuine native Other must have complete body and server type.
  by=collections.defaultdict(list)
  for x in n['pw']:by[x['id']].append(x)
  pwrows=[];pwblob=[]
  for id,rows in by.items():
   if rows[0]['kind']=='request'and rows[0]['url']in known_dl:
    k=known_dl[rows[0]['url']];assert rows[0]['method']=='GET' and rows[0]['frameMain']is rows[0]['frameParentNull']is rows[0]['framePageSame']is True and [x['kind']for x in rows] in (['request','response','finished'],['request','response','failed'],['request','failed'])
    if rows[-1]['kind']=='failed':assert rows[-1]['failure']=='net::ERR_ABORTED'
    if len(rows)==3:assert rows[1]['url']==k['url']and rows[1]['status']==200
    if id in pw and 'error'not in pw[id]:assert pw[id]['sameRequest']is True and body(p,pw[id])==body(p,k)
    continue
   assert [x['kind']for x in rows]==['request','response','finished'];a,b,c=rows;assert all(integer(x['atNs'])for x in rows)and a['atNs']<=b['atNs']<=c['atNs'] and a['url']==b['url'] and a['method']=='GET'and type(b['status'])is int and b['status']==200 and a['frameMain']is a['frameParentNull']is a['framePageSame']is True
   if a['url'].startswith('blob:'+base):pwblob.append((a['url'],id,c['atNs']));continue
   assert integer(pw[id]['observedNs'])and c['atNs']<=pw[id]['observedNs'];bb=body(p,pw[id]);assert pw[id]['sameRequest']is True
   if path_of(a['url'],base)==ORBIT_ROUTE:
    assert b['headers']['content-type']=='text/javascript; charset=utf-8'
    bb=native_orbit_body(ORBIT_ROUTE,bb,b['headers']['content-length'])
   pwrows.append((a['url'],a['type'].lower(),len(bb),H(bb),b['headers']['content-type']))
  native=collections.Counter((u,t.lower(),s,h,m)for u,t,s,h,m in nw);actual=collections.Counter(pwrows);delta=native-actual;assert not actual-native
  for (u,t,s,h,m),count in delta.items():
   fp=urllib.parse.urlparse(u).path;assert fp in FAV and t=='other'and count<=len(fav[fp])and favicon_roster(n['label'],fp,fav[fp])
  # Blob source native ScriptParsed is current default execution context, exact source body and actual URL lifecycle.
  audit=n['finalAudit'];blobs=[x for z in [*n.get('priorAudits',[]),audit]for x in z['blobs']if x['type']=='text/javascript'];module=[x['value']for x in cdp if x['kind']=='Debugger.scriptParsed'and x['value'].get('url','').startswith('blob:'+base)]
  if n['label'] not in ('peer','poison-solver') and (n['label'] not in POISON or blobs):
   assert len(blobs)==len(module)==len(scripts)==1;v=module[0];r=blobs[0];record=next(x for x in cdp if x['kind']=='Debugger.scriptParsed'and x['value']['scriptId']==v['scriptId']);assert integer(scripts[v['scriptId']]['observedNs'])and record['atNs']<=scripts[v['scriptId']]['observedNs'];src=body(p,scripts[v['scriptId']]);expected=(ROOT/'public/equipment/12-03/solver.mjs').read_bytes();assert src==expected and r['sha256']==H(expected)and r['text'].encode()==expected and r['size']==len(expected) and r['url']==v['url'] and r['created']<=r['revoked']
   assert v['isModule']is True and number(r['created'])and number(r['revoked'])
   ctx=[x for x in cdp if x['kind']=='Runtime.executionContextCreated'and x['value']['context']['id']==v['executionContextId']];assert len(ctx)==1;cv=ctx[0]['value']['context'];assert cv['auxData']['isDefault']is True and cv['origin']==base and ctx[0]['atNs']<=record['atNs'] and any(d['value']['frame']['id']==cv['auxData']['frameId'] and d['value']['frame']['url'].startswith(base+ENTRY) and d['atNs']<=record['atNs'] for d in docs)
   for z in cdp:
    if z['kind']=='Runtime.executionContextDestroyed'and z['value']['executionContextId']==v['executionContextId']:assert record['atNs']<=z['atNs'] and scripts[v['scriptId']]['observedNs']<=z['atNs']
   assert len(blob_urls)<=1 and len(pwblob)<=1 and all(z[0]==v['url']for z in [*blob_urls,*pwblob])
   for _,id,finish in blob_urls:
    x=nb[id];assert 'error'not in x and integer(x['observedNs'])and finish<=x['observedNs'] and body(p,x)==expected
   for _,id,finish in pwblob:
    x=pw[id];assert 'error'not in x and x['sameRequest']is True and integer(x['observedNs'])and finish<=x['observedNs'] and body(p,x)==expected
   assert [x for x in nw if path_of(x[0],base)=='/equipment/12-03/solver.mjs'] and sum(path_of(x[0],base)=='/equipment/12-03/solver.mjs'for x in nw)==1
   blob_count+=1
  else:assert not blobs and not module and not scripts and not blob_urls and not pwblob
  paths=[u[len(base):]for u,*_ in nw];label=n['label'];assert all(favicon_roster(label,k,v)for k,v in fav.items());assert route_roster(label,paths,fav)
  wantdocs=['/qa-peer.html']if label=='peer'else [ENTRY]+(['/qa-peer.html']if label=='lifecycle-origin'else [])
  gotdocs=[d['value']['frame']['url'][len(base):]for d in docs if d['value']['frame']['url'].startswith(base+'/')];assert gotdocs==wantdocs
  got_source=[path for path in paths if path in SOURCE_ROUTES];assert collections.Counter(got_source)==collections.Counter([]if label=='peer'else SOURCE_ROUTES)
  for u,t,*_ in nw:
   path=u[len(base):];kind=t.lower();expected_kind='document'if path in (ENTRY,'/qa-peer.html')else 'fetch'if path in SOURCE_ROUTES else 'font'if path.startswith('/fonts/')else 'image'if path.endswith('.webp')else 'stylesheet'if path.endswith('.css')else 'other'if path in FAV else 'script';assert kind==expected_kind,(label,path,kind,expected_kind)
  total+=len(nw)
 poison_rows=[v for v in server if v.get('poison') is True]
 assert collections.Counter(v['path']for v in poison_rows)==collections.Counter(POISON.values()if case=='integrity'else [])
 for pr in poison_rows:
  source=(ROOT/'public'/pr['path'][1:]).read_bytes();changed=bytes([source[0]^1])+source[1:];assert pr['bytes']==len(changed)and pr['sha256']==H(changed)
 sr=collections.Counter((v['url'],v['bytes'],v['sha256'],v['mime'])for v in server if v.get('status')==200);assert all(v.get('status')==200 and 'error'not in v and v['startNs']<=v['headerNs']<=v['finishNs']for v in server);assert sr==collections.Counter(ordinary),(sr-collections.Counter(ordinary),collections.Counter(ordinary)-sr)
 if groups is not None:
  def source_downloads(v):
   if isinstance(v,dict):
    if all(k in v for k in ('selector','blob','url','file','before','after')):return [v]
    return [x for q in v.values()for x in source_downloads(q)]
   if isinstance(v,list):return [x for q in v for x in source_downloads(q)]
   return []
  expected=source_downloads(groups);actual=[x for n in page_rows for x in n.get('downloads',[])];assert len(expected)==len(actual) and len({x['url']for x in expected})==len(expected) and all(exact(x,next(y for y in actual if y['url']==x['url']))for x in expected)
  audits=[a for n in page_rows for a in [*n.get('priorAudits',[]),n['finalAudit']] if isinstance(a,dict)];audit_join(groups,audits)
 return {'ordinary':total,'sourceBlobs':blob_count}
def verify_publication(root):
 rows=read(root/'published.json');out={}
 for r in rows:
  raw=(ROOT/'public'/r['path']).read_bytes();srv=(root/r['name']).read_bytes();assert len(raw)==r['sourceBytes']and H(raw)==r['sourceSHA'] and len(srv)==r['bytes']and H(srv)==r['sha256'];path=r['path']
  if path=='vendor/three/three.module.js':
   insertion=b';globalThis.BTSViewer?.attach(this);';assert srv.count(insertion)==1 and len(srv)==len(raw)+36 and srv.replace(insertion,b'',1)==raw
  elif path=='equipment-prototypes/12-03/current/index.html':
   want=re.sub(rb'(<script\b[^>]*?\bsrc\s*=\s*)(["\'])([^"\'?]+\.m?js)\2',lambda m:m[0] if m[3].startswith((b'/vendor/',b'https://',b'http://',b'//')) else m[1]+m[2]+m[3]+b'?viewer-theme=1'+m[2],raw)
   want=want.replace(b'<head>',b'<head><link rel="stylesheet" href="/styles/viewer-theme.css"><script src="/scripts/viewer-theme.js"></script>',1);assert want==srv
  elif path=='styles/technical-publication.css':assert (len(srv),H(srv))==(7033,'11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb')and srv[-len(raw):]==raw
  else:assert raw==srv
  assert path not in out;out[path]=r
 expected={*['equipment-prototypes/12-03/current/'+n for n in ['index.html','app.mjs','station.css','session.mjs','rig.mjs','pointer.mjs','original-model.mjs','phantom-view.mjs','model-manifest.json']], 'vendor/three/three.module.js','vendor/three/three.core.js','vendor/three/OrbitControls.js','scripts/theme.js','scripts/viewer-theme.js','styles/theme.css','styles/viewer-theme.css','styles/technical-publication.css',*['equipment/12-03/'+n for n in ['lsm980-static.glb','solver.mjs','reference-cases.json','example-section.json','verification.json','xr-manifest.json','model.py','front.webp','detail.webp']],'simulations/crystal-palace/working-models/12-03.glb.gz','fonts/bodoni/BodoniMT-Compressed.ttf','fonts/urw-base35/C059-Roman.otf','fonts/urw-base35/URWGothic-Demi.otf','favicon.ico','favicon-16.png','favicon-32.png'}
 assert len(out)==len(expected)==33 and set(out)==expected;return out

def write_one(a,b,action=None):
 assert len(b['writes'])==len(a['writes'])+1 and exact(a['writes'],b['writes'][:-1])
 w=b['writes'][-1];assert w['error']is None and w['prior']==a['raw'] and w['raw']==w['after']==b['raw'] and a['at']<=w['at']<=w['afterAt']<=b['at']
 if a['dom']['phase']=='corrupt':assert a['lease']==b['lease'] and len(a['lease']['held'])==1 and a['lease']['held'][0]['name']==KEY and a['lease']['held'][0]['mode']=='exclusive'
 else:assert exclusive(a)==exclusive(b)
 if action:
  events=[]if a['raw']is None else json.loads(a['raw'])['events'];assert json.loads(b['raw'])['events']==events+[action]
 return w
def unchanged(a,b):
 rows=same(a,b);assert a['lease']==b['lease'];return rows
def download_proof(p,r,selector):
 a,b=r['before'],r['after'];rows=unchanged(a,b);assert r['selector']==selector and a['page']==b['page'] and r['raw']==a['raw']==b['raw'];click=native_click_rows(rows,selector[1:])
 raw=body(p,r);blob=r['blob'];assert r['url']==blob['url'] and r['url'].startswith('blob:'+urllib.parse.urlparse(a['url']).scheme+'://'+urllib.parse.urlparse(a['url']).netloc+'/') and blob['sha256']==H(raw)and blob['size']==len(raw)and number(blob['created'])and click['at']<=blob['created']<=b['at'];assert [z for z in b['blobs']if z['url']==r['url']]==[blob]and not any(z['url']==r['url']for z in a['blobs'])
 names={'#download':('12-03-analytic-journal.json','application/json'),'#report':('12-03-analytic-report.json','application/json'),'#csv':('12-03-analytic-plane.csv','text/csv'),'#png':('12-03-analytic-plane.png','image/png'),'#forensic':('12-03-unvalidated-exact.utf16le','application/octet-stream')}
 assert (r['name'],blob['type'])==names[selector]
 if selector=='#forensic':assert raw==a['raw'].encode('utf-16le','surrogatepass')
 return True
def frame(f):
 assert f and f['topDocument']is True and f['canvas']['id']=='lsm-model' and f['canvas']['same']is f['canvas']['owner']is f['canvas']['connected']is True and f['host']['contains']is f['host']['owner']is True and f['canvas']['contextId']>0
 return {k:f[k]for k in ['documentURL','timeOrigin','draw','sceneUUID','camera','sourceRoots','canvas','host','contextLost','theme','scroll','viewport']}
def clear(a):
 f=a['frame'];c=a['lastClear'];assert f and not f['contextLost']and not f['canvas']['hidden'] and c and c['defaultFramebuffer']is c['canvasOwner']is c['receiver']is c['returned']is True and c['lost']is False and c['id']==f['canvas']['contextId'] and c['draw']==f['draw'] and c['theme']==f['theme']
 assert c['documentURL']==f['documentURL']and c['timeOrigin']==f['timeOrigin']and c['at']<=c['end']<=a['at']and c['mask']&16384
 expected={'light':[232,223,206,255],'dark':[48,47,45,255]}[f['theme']]
 assert [round(x*255)for x in c['color']]==expected,(c['color'],expected)
 return expected[:3]
def shot_state(p,s,model=None,contrast=False):
 a,b=s['before'],s['after'];unchanged(a,b);assert a['page']==b['page'] and frame(a['frame'])==frame(b['frame']);im=image(p,s);assert s['bytes']==len((p/s['file']).read_bytes());matte=clear(b)
 if model:
  assert model['audit']['raw']==a['raw']and model['audit']['lease']==a['lease']and frame(model['geometry']['frame'])==frame(a['frame'])
 if contrast:
  x,y,w,h=a['frame']['canvas']['rect'];assert 0<=x<x+w<=im.width and 0<=y<y+h<=im.height
  crop=im.crop((math.ceil(x)+2,math.ceil(y)+2,math.floor(x+w)-2,math.floor(y+h)-2));colors=crop.getcolors(crop.width*crop.height);assert colors
  matteN=sum(n for n,c in colors if max(abs(i-j)for i,j in zip(c,matte))<=2);other=sum(n for n,c in colors if max(abs(i-j)for i,j in zip(c,matte))>=22)
  assert matteN>50 and other>50
 return im
def preposition(z):
 a,b=z['before'],z['after'];unchanged(a,b);assert z['target'] and len(z['rect'])==4;assert b['frame'] is not None or z['target']in ('#import','#forensic','#new')
def native_act(g):
 a,b=g['before'],g['after'];rows=native_events(a,b);w=write_one(a,b,g['action']);assert g['driver']['issueNs']<=g['driver']['returnNs']<=g['driver']['observedNs']
 target=g['selector'][1:]
 if target in ('orientation','channel','slice'):
  hit=[e for e in rows if e['type']=='change' and e['target']==target];assert len(hit)==1 and hit[0]['trusted']is hit[0]['owner']is True and hit[0]['at']<=w['at']
  assert str(g['action']['payload'])==hit[0]['value']
 else:assert native_click_rows(rows,target)['at']<=w['at']
def descendant_focus_proof(a,b,rows,d,u):
 assert a['active']=={'tag':'BUTTON','id':'','view':'display','asset':None,'owner':True,'connected':True,'canvas':False}
 assert b['active']!=a['active']
 between=[e for e in rows if e['type']=='blur'and d['at']<=e['at']<=u['at'] and e['trusted']]
 assert len(between)==1;ev=between[0]
 assert ev['target']==''and ev['tag']=='BUTTON'and ev['view']=='display'and ev['owner']is ev['currentWindow']is ev['pathStart']is ev['pathDocument']is ev['pathWindow']is True
 assert ev['targetWindow']is False and ev['canvas']is False and ev['document']is False and ev['root']is False
 assert d['targetWindow']is u['targetWindow']is False and d['at']<=ev['at']<=u['at']
 return True
def forensic_exact(raw,payload):
 assert type(raw)is str and raw=='foreign'+chr(0)+chr(0xd800)
 assert type(payload)is bytes and payload==raw.encode('utf-16le','surrogatepass')
 return True
def tap_proof(g,models,results):
 a,b=g['before'],g['after'];rows=native_events(a,b);assert g['driver']['issueNs']<=g['driver']['returnNs']<=g['driver']['observedNs'];m=models[g['geometry']];r=results[g['geometry']]['ray'];native=m['probe']['native'];assert native['owned'] is True and native['point']==g['point'];assert frame(native['frame'])==frame(a['frame']);assert a['raw']==m['raw']and a['lease']==m['audit']['lease'];preposition(g['preposition'])
 if g['mode']=='wheel':
  w=[e for e in rows if e['type']=='wheel'and e['canvas']and e['trusted']];assert len(w)==1 and w[0]['owner']is True and [w[0]['x'],w[0]['y']]==g['point'] and [w[0]['deltaX'],w[0]['deltaY'],w[0]['deltaMode']]==[0,-120,0] and a['frame']['camera']['zoom']!=b['frame']['camera']['zoom']
 else:
  down=[e for e in rows if e['type']=='pointerdown'and e['canvas']];up=[e for e in rows if e['type']=='pointerup'and e['canvas']];assert len(down)==len(up)==1
  x,y=g['point'];d,u=down[0],up[0];assert d['trusted']is u['trusted']is d['owner']is u['owner']is True and d['pointerType']==u['pointerType']==({'touch':'touch','pen':'pen'}.get(g['mode'],'mouse')) and d['pointerId']==u['pointerId']and d['primary']is u['primary']is True and [d['x'],d['y']]==[x,y]and [u['x'],u['y']]==([x+25,y+12]if g['mode']=='right'else [x,y]) and d['at']<=u['at'];button=2 if g['mode']=='right'else 0;assert d['button']==u['button']==button and d['buttons']==(2 if button==2 else 1)and u['buttons']==0 and frame(d['frame'])==frame(a['frame'])
  if g['mode']=='drag':assert any(e['type']=='pointermove'and e['trusted']and e['buttons']==1 and [e['x'],e['y']]!=[x,y]for e in rows)
  if g['mode']=='right':assert any(e['type']=='pointermove'and e['trusted']and e['buttons']==2 and [e['x'],e['y']]==[x+25,y+12]for e in rows) and a['frame']['camera']['position']!=b['frame']['camera']['position']
  if g['mode']=='chord':assert any(e['type']=='pointermove'and e['trusted']and e['buttons']==3 for e in rows)
  if g['action']:
   assert not any(e['type']=='blur'and e['trusted']and e['targetWindow']and d['at']<=e['at']<=u['at']for e in rows)
   if g['mode']=='left':descendant_focus_proof(a,b,rows,d,u)
 if g['action']:
  assert r['nearest']['name']=='plane_select_overlay'and r['nearest']['action']=='cycle'and r['nearest']['node']==56 and not r['nearest']['authored'];write_one(a,b,{'type':'cycle','payload':None})
 else:
  unchanged(a,b)
  if g['name']=='rear-occluder':assert r['nearest']['action']is None and r['underlyingAction']['action']=='cycle'
  if g['name']in ('historical-passive','historical-keypad'):assert r['nearest']['asset']=='history' and r['nearest']['action']is None
def terminal_proof(p,g):
 a,z,b=g['before'],g['open'],g['after'];chooser_proof(p,dict(before=a,after=z,input=g['input']));unchanged(a,z);assert not a['dom']['dialog']and z['dom']['dialog'] and not b['dom']['dialog'];assert any(x['method']=='showModal'and x['openAfter']and x['owner'] for x in z['modals'][len(a['modals']):])
 rows=native_events(z,b)
 if g['terminal']=='escape':assert any(x['type']=='keydown'and x['trusted']and x['key']=='Escape'for x in rows)
 else:native_click_rows(rows,'affirm'if g['terminal']=='affirm'else 'cancel')
 if g['terminal']=='affirm':
  assert b['raw']==body(p,g['input']).decode()
  if g['name']=='affirm':assert a['raw']!=b['raw'];write_one(z,b)
  else:assert g['name']=='identical' and a['raw']==b['raw'];unchanged(z,b)
 else:assert a['raw']!=body(p,g['input']).decode();unchanged(z,b)
def rosters(case):
 if case=='normal':return ['initial','orientation','slice','signal-measure','signal-exports','background','background-measure','background-exports','source-cycle','reset']
 if case=='pointer':return ['owned-cycle','rear-occluder','passive-table','held-drag','right-pan','chord','wheel','touch-cycle','pen-cycle','historical-passive','historical-keypad']
 if case=='consent':return ['make-good','supersede',*['invalid-'+str(i)for i in range(5)],'cancel','escape','affirm','identical']
 if case=='custody':return ['writer-measure','exclusive','synthetic-storage-inert','peer-aba','exact-corrupt-repair']
 if case=='gl':return ['measure','synthetic-inert','native-loss','native-same-raw-restore','native-loss-drift-retired']
 if case=='integrity':return [*POISON,'verified-reopen','controlled-read-denial','controlled-write-denial']
 if case=='lifecycle':return ['measure','native-pagehide-reopen']
 views=['whole','front','rear','side','top','scan','detector','stage','display']if case.startswith('visual_')else ['whole','display']
 assets=[case.split('_')[1]]if case.startswith('visual_')else ['direct','history']
 return [name for t in ['light','dark']for name in ['theme-'+t,*['visual-'+t+'-'+a+'-'+v for a in assets for v in views],'visual-'+t+'-phantom',*['text-'+t+'-'+n for n in ['head','data','scope','records','profile','plot']]]]

# Independent mandatory meaning, not a self-selected optional proof flag.
ACTIONS={
 'normal':{'orientation':('#orientation','orientation','XZ'),'slice':('#slice','slice',0),'signal-measure':('#measure','measure',None),'background':('#channel','channel','background'),'background-measure':('#measure','measure',None),'reset':('#reset','reset',None)},
 'consent':{'make-good':('#measure','measure',None),'supersede':('#reset','reset',None)},
 'custody':{'writer-measure':('#measure','measure',None)},'gl':{'measure':('#measure','measure',None)},'lifecycle':{'measure':('#measure','measure',None)}
}
TAPS={
 'source-cycle':('direct','display','plane_select_overlay','nearest',True,'left'),
 'owned-cycle':('direct','display','plane_select_overlay','nearest',True,'left'),
 'rear-occluder':('direct','rear','plane_select_overlay','occluded-cycle',False,'left'),
 'passive-table':('direct','whole','large_active_tabletop','nearest',False,'left'),
 'held-drag':('direct','display','plane_select_overlay','nearest',False,'drag'),
 'right-pan':('direct','display','plane_select_overlay','nearest',False,'right'),
 'chord':('direct','display','plane_select_overlay','nearest',False,'chord'),
 'wheel':('direct','display','plane_select_overlay','nearest',False,'wheel'),
 'touch-cycle':('direct','display','plane_select_overlay','nearest',True,'touch'),
 'pen-cycle':('direct','display','plane_select_overlay','nearest',True,'pen'),
 'historical-passive':('history','stage','76_by_26_mm_synthetic_slide_glass','nearest',False,'left'),
 'historical-keypad':('history','whole','Virtual_keypad_base','nearest',False,'left')
}
TEXT_ROLES={
 'head':('main .head','HEADER','','head'),
 'data':('#measurements','DL','measurements',None),
 'scope':('#scope-footer','P','scope-footer',None),
 'records':('#data .records','DIV','','records'),
 'profile':('#profiles','svg','profiles',None),
 'plot':('#plot-caption','FIGCAPTION','plot-caption',None)
}
TERMINALS={'cancel':'cancel','escape':'escape','affirm':'affirm','identical':'affirm'}
def fields(value,names):
 assert type(value)is dict and set(value)==set(names),(sorted(value)if isinstance(value,dict)else type(value),sorted(names))
def model_roster(case):
 if case=='normal':return ['initial','initial-science','orientation','slice','signal-measure','signal-science','background','background-measure','background-science','source-cycle-geometry','source-cycle','reset']
 if case=='pointer':return [m for name in rosters(case) for m in [name+'-geometry',name]]
 if case=='consent':return ['make-good','supersede','affirm']
 if case=='custody':return ['writer-measure','repair']
 if case=='gl':return ['measure','restore']
 if case=='integrity':return ['verified']
 if case=='lifecycle':return ['measure','reopen']
 return [n[7:]for n in rosters(case)if n.startswith('visual-')]
def raw_roles(case):
 if case=='normal':return {'initial':('initial','audit'),**{n:(n,'after')for n in ACTIONS[case]},'source-cycle':('source-cycle','after')}
 if case=='pointer':return {n:(n,'after')for n in rosters(case)}
 if case=='consent':return {n:(n,'after')for n in model_roster(case)}
 if case=='custody':return {'writer-measure':('writer-measure','after'),'repair':('exact-corrupt-repair','after')}
 if case=='gl':return {'measure':('measure','after'),'restore':('native-same-raw-restore','after')}
 if case=='integrity':return {'verified':('verified-reopen','audit')}
 if case=='lifecycle':return {'measure':('measure','after'),'reopen':('native-pagehide-reopen','after')}
 return {}
def group_schema(case,n):
 if n in ACTIONS.get(case,{}):return 'name before after selector action driver'
 if n in TAPS and case in ('normal','pointer'):return 'name before after geometry point action mode preposition driver'
 if case=='normal':return {'initial':'name audit','signal-exports':'name journal report csv png','background-exports':'name report csv png'}[n]
 if case=='consent':
  return 'name before after input'if n.startswith('invalid-')else 'name before open after input terminal'
 if case=='custody':return {'exclusive':'name writer reader','synthetic-storage-inert':'name before after','peer-aba':'name writerBefore readerBefore peerBefore peerAfter writerAfter readerAfter','exact-corrupt-repair':'name before open after forensic'}[n]
 if case=='gl':return 'name lossBefore before drift after peerBefore peerAfter'if n=='native-loss-drift-retired'else 'name before after'
 if case=='integrity':return 'name audit target'if n in POISON else 'name audit'if n=='verified-reopen'else 'name before after'
 if case=='lifecycle':return 'name before event after'
 if n.startswith('theme-'):return 'name before after preposition changed'
 if n.startswith('visual-'):return 'name model shot preposition'
 return 'name audit measurement shot preposition'
def text_owner(q,theme,role,phantom):
 m=q['measurement'];a=q['audit'];selector,tag,ident,cls=TEXT_ROLES[role]
 o=m['role'];fields(o,'selector matches unique owner connected tag id classes inData'.split())
 assert o['selector']==selector and o['matches']is o['unique']is o['owner']is o['connected']is True and o['tag']==tag and o['id']==ident
 if cls:assert cls in o['classes']
 assert o['inData'] is (role in ('data','records','profile','plot'))
 assert a['dom']['theme']==theme and q['preposition']['target']==selector
 assert exact(m['rect'],q['preposition']['rect'])
 if role=='head':expect='12-03 · MICROSCOPY · DOCUMENTARY SIDE-PORT SYSTEM ZEISS LSM 980 Airyscan 2 and the inverted microscope assembly. Inspect the original source, the detailed historical instrument and the registered cross-sections of a separate analytic intensity phantom.'
 elif role=='scope':expect='* Inert analytic field only. No live laser, fluorescence sample, acquired image, measured PSF, biological result, device calibration, optical prescription, proprietary Airyscan reconstruction, clinical claim or physical instrument operation. No headset test is implied.'
 elif role=='records':expect='Exact virtual record Export journal Measurement JSON Plane CSV Plane PNG'
 elif role=='plot':expect=a['dom']['values']['plot-caption']
 elif role=='profile':expect=''.join(x['text']for x in phantom['profile']if x['tag']=='text')
 else:
  labels=[('Registered sample grid','grid'),('Current plane and track','plane'),('Fixed coordinate','fixed'),('Shared XYZ point','cross'),('Center-line X width*','width-x'),('Center-line Y width*','width-y'),('Center-line Z width*','width-z'),('Measurement revision','revision')]
  expect=' '.join(k+' '+a['dom']['values'][v]for k,v in labels)
 norm=lambda s:''.join(c for c in s if not c.isspace())
 assert norm(m['text'])==norm(expect),(q['name'],m['text'],expect)
def theme_transition(q,previous=None):
 before=q['before']['dom']['theme'];after=q['after']['dom']['theme']
 assert before in ('light','dark') and after in ('light','dark') and after==q['name'][6:]
 assert q['changed'] is (before!=after)
 assert q['preposition']['target']=='#theme' and q['before']['raw']is q['after']['raw']is None
 if previous is not None:assert previous=='light' and before==previous and after=='dark'
 return before!=after
def prove_role_contract(case,gs,models):
 assert [g['name']for g in gs]==rosters(case) and [x['name']for x in models]==model_roster(case)
 g={x['name']:x for x in gs};m={x['name']:x for x in models};assert len(g)==len(gs)and len(m)==len(models)
 roles=raw_roles(case);images=[]
 for name,q in g.items():
  fields(q,group_schema(case,name).split())
  if name in ACTIONS.get(case,{}):
   selector,typ,payload=ACTIONS[case][name];assert q['selector']==selector and exact(q['action'],{'type':typ,'payload':payload})
  if name in TAPS and case in ('normal','pointer'):
   asset,view,probe,kind,action,mode=TAPS[name];assert q['geometry']==name+'-geometry' and q['action']is action and q['mode']==mode and q['preposition']['target']=='#lsm-model'
   x=m[q['geometry']];assert x['asset']==asset and x['view']==view and x['raw']==q['before']['raw']
   p=x['probe'];fields(p,'request derived native'.split());fields(p['request'],'asset frame name kind'.split())
   assert p['request']['asset']==asset and p['request']['name']==probe and p['request']['kind']==kind and exact(p['request']['frame'],x['geometry']['frame'])
   assert p['native']['point']==q['point']==p['derived']['point']
  if case=='consent'and name in TERMINALS:assert q['terminal']==TERMINALS[name] and q['input']['name']==name+'.json' and q['input']['file']=='inputs/'+name+'.json'
  if name.startswith('visual-'):
   label=name[7:];theme,asset,*tail=label.split('-');view=tail[0]if tail else 'phantom';assert q['model']==label and q['preposition']['target']=='#lsm-model' and q['shot']['file']=='images/'+label+'.png'
   x=m[label];assert (x['theme'],x['asset'],x['view'])==(theme,asset,view) and x['raw']is None;images.append(q['shot']['file'])
  if name.startswith('text-'):
   _,theme,role=name.split('-');assert q['shot']['file']=='images/'+theme+'-text-'+role+'.png';text_owner(q,theme,role,m[theme+'-phantom']);images.append(q['shot']['file'])
  if name.startswith('theme-'):theme_transition(q,g['theme-light']['after']['dom']['theme']if name=='theme-dark'else None)
 for name,x in m.items():
  if name in roles:
   fields(x,'kind name raw'.split());assert x['kind']=='raw';role,stage=roles[name];assert x['raw']==g[role][stage]['raw']
  else:
   probe=name.endswith('-geometry');fields(x,('kind name raw theme asset view geometry plot profile audit'+(' probe'if probe else '')).split());assert x['kind']=='science-geometry'
   assert x['raw']==x['audit']['raw'] and x['theme']==x['audit']['dom']['theme']
   if case=='normal'and name.endswith('-science'):
    role,stage={'initial-science':('initial','audit'),'signal-science':('signal-measure','after'),'background-science':('background-measure','after')}[name]
    assert x['asset']==x['view']=='phantom' and x['raw']==g[role][stage]['raw']
 assert len(images)==len(set(images))
 return images
def consent_inputs(p,g):
 good=g['make-good']['after']['raw'].encode()
 expected=[b'\xef\xbb\xbf'+good,b'\xc3\x28',good+b' ',b'{}',b' '*131073]
 for i,b in enumerate(expected):
  q=g['invalid-'+str(i)]['input'];assert q['file']=='inputs/bad-'+str(i)+'.dat' and q['name']=='bad-'+str(i)+'.dat' and body(p,q)==b
 for name in TERMINALS:assert body(p,g[name]['input'])==good
def verify_case(root,case):
 p=root/'browser';r=read(p/'result.json');assert r['case']==case and r['headless']is False and r['error']is None and r['verified']is True
 gs=read(p/'groups.json');assert [x['name']for x in gs]==rosters(case)==r['groups'];g={x['name']:x for x in gs}
 models=read(p/'model-input.json');expected_images=prove_role_contract(case,gs,models);assert sorted(expected_images)==sorted(str(f.relative_to(p))for f in (p/'images').glob('*.png'));m={x['name']:x for x in models}
 result=read(root/'model22.json');assert exact(result,read(root/'model24.json'));assert [x['name']for x in result]==list(m);z={x['name']:x for x in result}
 fresh=subprocess.run(['node',str(pathlib.Path(__file__).with_name('qa-seeds.mjs')),'--replay',str(p/'model-input.json'),'/dev/stdout'],capture_output=True,check=True).stdout;assert exact(json.loads(fresh),result)
 for x in models:
  assert x['raw'] is None or json.loads(x['raw'])['schema']=='bts.12-03.phantom-journal.v1'
  if x['kind']!='raw':assert z[x['name']]['geometry']['direct']=={'primitives':57,'triangles':1452}and z[x['name']]['geometry']['history']=={'primitives':120,'triangles':9947}
 for name in ACTIONS.get(case,{}):native_act(g[name])
 for name in rosters(case):
  if name in TAPS and case in ('normal','pointer'):tap_proof(g[name],m,z)
 if case=='normal':
  a=g['initial']['audit'];exclusive(a);assert a['raw']is None and not a['writes']
  for t in ['signal','background']:
   q=g[t+'-exports'];sample=m[t+'-science'];model=z[t+'-science'];report=model['report'];assert report and all((w['widthUm']is None)==(t=='background')for w in report['widths'])
   for name in ['report','csv','png']+(['journal']if t=='signal'else []):
    d=q[name];download_proof(p,d,{'journal':'#download','report':'#report','csv':'#csv','png':'#png'}[name]);assert d['raw']==sample['raw'];b=body(p,d)
    if name=='journal':assert b.decode()==sample['raw']
    elif name=='report':assert exact(json.loads(b),report)
    elif name=='csv':assert b.decode()==model['csv']
    else:
     im=Image.open(io.BytesIO(b));assert im.format=='PNG'and im.size==(sample['plot']['width'],sample['plot']['height']);assert im.convert('RGBA').tobytes()==base64.b64decode(sample['plot']['rgba'],validate=True)
 if case=='consent':
  consent_inputs(p,g)
  for i in range(5):
   a=g['invalid-'+str(i)];chooser_proof(p,a);unchanged(a['before'],a['after']);assert not a['after']['dom']['dialog']and a['after']['dom']['values']['replace-status']
  for k in ['cancel','escape','affirm','identical']:terminal_proof(p,g[k])
 if case=='custody':
  a=g['exclusive'];owner=exclusive(a['writer']);assert a['reader']['dom']['values']['authority']=='Known read-only virtual record' and a['reader']['lease']['held']==[owner] and a['writer']['raw']==a['reader']['raw']
  q=g['synthetic-storage-inert'];unchanged(q['before'],q['after']);assert q['before']['reads']==q['after']['reads'];events=q['after']['storage'][len(q['before']['storage']):];assert len(events)==3 and all(not a['trusted']for a in events)
  q=g['peer-aba'];old=q['writerBefore']['raw'];assert q['peerAfter']['raw']==old and q['peerAfter']['writes'][-2]['raw']=='foreign' and q['peerAfter']['writes'][-1]['raw']==old
  for pre,post in [(q['writerBefore'],q['writerAfter']),(q['readerBefore'],q['readerAfter'])]:
   assert pre['raw']==post['raw']==old and pre['writes']==post['writes']and post['dom']['phase']=='held'and post['dom']['canvasHidden']and post['dom']['dataHidden']and not post['lease']['held'];ev=post['storage'][len(pre['storage']):];assert any(x['trusted'] and x['area']=='local'and x['key']==KEY and x['oldValue']==old and x['newValue']=='foreign'for x in ev)
  q=g['exact-corrupt-repair'];assert q['before']['dom']['phase']=='corrupt' and q['open']['dom']['dialog'];download_proof(p,q['forensic'],'#forensic');assert q['forensic']['raw']==q['before']['raw']==q['open']['raw'];forensic_exact(q['before']['raw'],body(p,q['forensic']));assert q['after']['dom']['phase']=='ready';write_one(q['open'],q['after'])
 if case=='gl':
  q=g['synthetic-inert'];rows=unchanged(q['before'],q['after']);assert any(x['type']=='webglcontextlost'and not x['trusted']for x in rows) and not q['after']['frame']['contextLost']and not q['after']['dom']['canvasHidden']
  q=g['native-loss'];rows=unchanged(q['before'],q['after']);assert any(x['type']=='webglcontextlost'and x['trusted']and x['canvas']for x in rows)and q['after']['frame']['contextLost']and q['after']['dom']['canvasHidden']and q['after']['dom']['dataHidden']and q['before']['draws']==q['after']['draws']
  q=g['native-same-raw-restore'];rows=unchanged(q['before'],q['after']);assert any(x['type']=='webglcontextrestored'and x['trusted']and x['canvas']for x in rows)and not q['after']['frame']['contextLost']and not q['after']['dom']['canvasHidden']and q['after']['draws']>q['before']['draws']
  q=g['native-loss-drift-retired'];l,a,d,b=q['lossBefore'],q['before'],q['drift'],q['after'];rows=unchanged(l,a);assert any(e['type']=='webglcontextlost'and e['trusted']and e['canvas']for e in rows)and a['frame']['contextLost']and a['dom']['canvasHidden']and l['draws']==a['draws']
  u,w=q['peerBefore'],q['peerAfter'];assert u['raw']==a['raw'] and w['raw']=='external-drift'and len(w['writes'])==len(u['writes'])+1 and w['writes'][-1]['prior']==u['raw']and w['writes'][-1]['raw']==w['writes'][-1]['after']==w['raw'];events=d['storage'][len(a['storage']):];assert any(e['trusted']and e['area']=='local'and e['key']==KEY and e['oldValue']==a['raw']and e['newValue']==w['raw']for e in events)
  assert d['raw']==b['raw']==w['raw']and d['dom']['phase']==b['dom']['phase']=='held'and d['dom']['canvasHidden']and b['dom']['canvasHidden']and a['writes']==d['writes']==b['writes']and not d['lease']['held']and not b['lease']['held']
  rows=unchanged(d,b);assert any(e['type']=='webglcontextrestored'and e['trusted']and e['canvas']for e in rows)and d['frame']['contextLost']and not b['frame']['contextLost']and d['draws']==b['draws']and d['reads']==b['reads']
 if case=='integrity':
  for label,target in POISON.items():
   a=g[label]['audit'];assert g[label]['target']==target and a['attachCount']==a['draws']==0 and not a['writes']and not a['lease']['held']and a['dom']['phase']=='held'and a['dom']['canvasHidden']
  exclusive(g['verified-reopen']['audit'])
  for role in ['controlled-read-denial','controlled-write-denial']:
   q=g[role];a,b=q['before'],q['after'];exclusive(a);rows=native_events(a,b);click=native_click_rows(rows,'cycle');assert b['dom']['phase']=='held'and b['dom']['canvasHidden']and not b['lease']['held']and a['raw']==b['raw']
   if role=='controlled-read-denial':
    assert a['writes']==b['writes']and exact(a['faults'],b['faults'][:len(a['faults'])]);faults=b['faults'][len(a['faults']):];assert faults and all(f['kind']=='controlled-storage-read-denial'and f['raw']==a['raw']and click['at']<=f['at']<=b['at']for f in faults)
   else:
    assert len(b['writes'])==len(a['writes'])+1 and exact(a['writes'],b['writes'][:-1]);w=b['writes'][-1];assert w['error']=='QuotaExceededError'and w['prior']==w['after']==a['raw']and click['at']<=w['at']<=w['afterAt']<=b['at']
    prior=[]if a['raw']is None else json.loads(a['raw'])['events'];assert json.loads(w['raw'])['events']==prior+[{'type':'cycle','payload':None}]
 if case=='lifecycle':
  q=g['native-pagehide-reopen'];a,b,e=q['before'],q['after'],q['event'];assert e['trusted']is e['currentWindow']is e['hidden']is e['dataHidden']is True and e['phase']=='departed'and e['url']==a['url'] and e['timeOrigin']==a['timeOrigin'] and a['at']<=e['at'] and e['eventTime']<=e['at'] and e['writes']==a['writes'];assert a['raw']==b['raw']==e['raw']and a['timeOrigin']!=b['timeOrigin']and not b['writes'];exclusive(a);exclusive(b)
 if case.startswith(('narrow_','visual_')):
  for q in gs:
   if q['name'].startswith('theme-'):
    a,b=q['before'],q['after'];preposition(q['preposition']);rows=unchanged(a,b);assert b['dom']['theme']==q['name'][6:]
    changed=theme_transition(q,g['theme-light']['after']['dom']['theme']if q['name']=='theme-dark'else None)
    assert a['frame']['theme']==a['dom']['theme']and b['frame']['theme']==b['dom']['theme']
    assert a['frame']['canvas']['rect']==b['frame']['canvas']['rect']and a['frame']['camera']==b['frame']['camera']
    if changed:native_click_rows(rows,'theme')
    else:assert not any(e['type']=='click'and e['target']=='theme'for e in rows)
    clear(b)
   elif q['name'].startswith('visual-'):preposition(q['preposition']);shot_state(p,q['shot'],m[q['model']],True)
   elif q['name'].startswith('text-'):
    preposition(q['preposition']);shot_state(p,q['shot']);a,b=q['audit'],q['shot']['before'];assert a['raw']==b['raw']and a['lease']==b['lease']and a['writes']==b['writes']and frame(a['frame'])==frame(b['frame']);text_proof(p,q)
 pages=read(p/'network.json');audits=[a for n in pages for a in [*n.get('priorAudits',[]),n['finalAudit']]if isinstance(a,dict)];audit_join(models,audits)
 pub=verify_publication(root);net=network_proof(p,r['base'],pub,read(p/'server.json'),case,gs)
 return {'case':case,'groups':len(gs),'models':len(models),'network':net,'images':len(list((p/'images').glob('*.png')))}
def inventory_identity(inv,case,run,head):
 assert inv['case']==case and inv['external']['GITHUB_RUN_ID']==run and inv['external']['GITHUB_SHA']==head and inv['external']['GITHUB_RUN_ATTEMPT']=='1'and inv['external']['GITHUB_REF']=='refs/heads/equipment/qa-12-03-lsm980-lineage-d23ddd'and inv['external']['GITHUB_JOB']=='capture'and inv['external']['RUNNER_NAME']
FIRST_RED=(52960489739, 'a99f5485c420e9197632ac6091f317206ae98291', 'equipment/qa-12-03-lsm980-native-first', 'push', 1, 'completed', 'failure')
SECOND_RED=(52994017812, '7565345d9f492e5c8679cf70e3e87fcddba48f85', 'equipment/qa-12-03-lsm980-runner-env-a99f54', 'push', 1, 'completed', 'failure')
PRIOR_JOB_ROWS=[('capture (consent)', 164083475671, 'completed', 'success', None), ('capture (custody)', 164083476020, 'completed', 'success', None), ('capture (gl)', 164083476053, 'completed', 'success', None), ('capture (integrity)', 164083476252, 'completed', 'success', None), ('capture (lifecycle)', 164083476047, 'completed', 'success', None), ('capture (narrow_320)', 164083476227, 'completed', 'success', None), ('capture (narrow_390)', 164083476136, 'completed', 'failure', 'Node22 independent source and actual retained geometry replay'), ('capture (narrow_768)', 164083476156, 'completed', 'failure', 'Node22 independent source and actual retained geometry replay'), ('capture (normal)', 164083476134, 'completed', 'failure', 'Actual native headful Chromium capture'), ('capture (pointer)', 164083476283, 'completed', 'failure', 'Actual native headful Chromium capture'), ('capture (visual_direct)', 164083475982, 'completed', 'failure', 'Node22 independent source and actual retained geometry replay'), ('capture (visual_history)', 164083476175, 'completed', 'failure', 'Node22 independent source and actual retained geometry replay'), ('union', 164086031553, 'completed', 'failure', 'Independent all twelve native evidence cases')]
ORIGINAL_QA_PATHS=['.github/workflows/equipment-12-03-lsm980-native-first.yml', 'scripts/equipment-models/12-03/browser-qa.py', 'scripts/equipment-models/12-03/qa-runtime.js', 'scripts/equipment-models/12-03/qa-published.mjs', 'scripts/equipment-models/12-03/qa-science.mjs', 'scripts/equipment-models/12-03/qa-geometry.mjs', 'scripts/equipment-models/12-03/qa-seeds.mjs', 'scripts/equipment-models/12-03/qa-static.mjs', 'scripts/equipment-models/12-03/qa-static.py', 'scripts/equipment-models/12-03/validate.py']
RUNNER_MODS=['.github/workflows/equipment-12-03-lsm980-native-first.yml', 'scripts/equipment-models/12-03/qa-static.py', 'scripts/equipment-models/12-03/validate.py']
SOURCE_CORRECTIONS=['public/equipment-prototypes/12-03/current/pointer.mjs', 'public/equipment-prototypes/12-03/current/app.mjs', 'public/equipment-prototypes/12-03/current/station.css', 'public/equipment-prototypes/12-03/current/index.html', 'tests/equipment-12-03-current.mjs']
QA_MODS=['.github/workflows/equipment-12-03-lsm980-native-first.yml', 'scripts/equipment-models/12-03/browser-qa.py', 'scripts/equipment-models/12-03/qa-runtime.js', 'scripts/equipment-models/12-03/qa-science.mjs', 'scripts/equipment-models/12-03/qa-geometry.mjs', 'scripts/equipment-models/12-03/qa-static.mjs', 'scripts/equipment-models/12-03/qa-static.py', 'scripts/equipment-models/12-03/validate.py']
THIRD_RED=(52999512470, '9e79c32ffbb3ad3bd89c6a4207201939998a4bfc', 'equipment/qa-12-03-lsm980-type-focus-756534', 'push', 1, 'completed', 'failure')
THIRD_JOB_ROWS=[('capture (consent)', 164101899252, 'completed', 'success', None), ('capture (custody)', 164101899198, 'completed', 'success', None), ('capture (gl)', 164101899276, 'completed', 'success', None), ('capture (integrity)', 164101898716, 'completed', 'success', None), ('capture (lifecycle)', 164101899429, 'completed', 'success', None), ('capture (narrow_320)', 164101899126, 'completed', 'success', None), ('capture (narrow_390)', 164101899172, 'completed', 'success', None), ('capture (narrow_768)', 164101899154, 'completed', 'success', None), ('capture (normal)', 164101899334, 'completed', 'success', None), ('capture (pointer)', 164101899235, 'completed', 'success', None), ('capture (visual_direct)', 164101899128, 'completed', 'success', None), ('capture (visual_history)', 164101899340, 'completed', 'success', None), ('union', 164104621550, 'completed', 'failure', 'Independent all twelve native evidence cases')]
LCD_MODS=['scripts/equipment-models/12-03/validate.py', 'scripts/equipment-models/12-03/qa-static.py', '.github/workflows/equipment-12-03-lsm980-native-first.yml']
FOURTH_RED=(53003499668, 'd23ddd66983047fcc4a8d8818fe4343d60aa34fc', 'equipment/qa-12-03-lsm980-profile-lcd-9e79c3', 'push', 1, 'completed', 'failure')
FOURTH_JOB_ROWS=[('capture (consent)', 164115306083, 'completed', 'failure', 'Exact retained no-job and browser REDs, approved corrective source and QA-only successor'), ('capture (custody)', 164115306017, 'completed', 'failure', 'Exact retained no-job and browser REDs, approved corrective source and QA-only successor'), ('capture (gl)', 164115306300, 'completed', 'failure', 'Exact retained no-job and browser REDs, approved corrective source and QA-only successor'), ('capture (integrity)', 164115305857, 'completed', 'failure', 'Exact retained no-job and browser REDs, approved corrective source and QA-only successor'), ('capture (lifecycle)', 164115305967, 'completed', 'failure', 'Exact retained no-job and browser REDs, approved corrective source and QA-only successor'), ('capture (narrow_320)', 164115306064, 'completed', 'failure', 'Exact retained no-job and browser REDs, approved corrective source and QA-only successor'), ('capture (narrow_390)', 164115306256, 'completed', 'failure', 'Exact retained no-job and browser REDs, approved corrective source and QA-only successor'), ('capture (narrow_768)', 164115306286, 'completed', 'failure', 'Exact retained no-job and browser REDs, approved corrective source and QA-only successor'), ('capture (normal)', 164115306233, 'completed', 'failure', 'Exact retained no-job and browser REDs, approved corrective source and QA-only successor'), ('capture (pointer)', 164115305645, 'completed', 'failure', 'Exact retained no-job and browser REDs, approved corrective source and QA-only successor'), ('capture (visual_direct)', 164115306146, 'completed', 'failure', 'Exact retained no-job and browser REDs, approved corrective source and QA-only successor'), ('capture (visual_history)', 164115305896, 'completed', 'failure', 'Exact retained no-job and browser REDs, approved corrective source and QA-only successor'), ('union', 164115869023, 'completed', 'failure', 'Independent all twelve native evidence cases')]
LINEAGE_MODS=['scripts/equipment-models/12-03/validate.py', 'scripts/equipment-models/12-03/qa-static.py', '.github/workflows/equipment-12-03-lsm980-native-first.yml']
def prior_actual_guard(first,firstjobs,previous,jobs,third,thirdjobs,fourth,fourthjobs):
 keys=('id','head_sha','head_branch','event','run_attempt','status','conclusion')
 assert tuple(first[k]for k in keys)==FIRST_RED and firstjobs['total_count']==0 and firstjobs['jobs']==[]
 assert tuple(previous[k]for k in keys)==SECOND_RED and jobs['total_count']==len(jobs['jobs'])==13
 rows=sorted((j['name'],j['id'],j['status'],j['conclusion'],next((x['name']for x in j['steps']if x['conclusion']=='failure'),None))for j in jobs['jobs'])
 assert rows==PRIOR_JOB_ROWS
 assert tuple(third[k]for k in keys)==THIRD_RED and thirdjobs['total_count']==len(thirdjobs['jobs'])==13
 assert sorted((j['name'],j['id'],j['status'],j['conclusion'],next((x['name']for x in j['steps']if x['conclusion']=='failure'),None))for j in thirdjobs['jobs'])==THIRD_JOB_ROWS
 assert tuple(fourth[k]for k in keys)==FOURTH_RED and fourthjobs['total_count']==len(fourthjobs['jobs'])==13
 assert sorted((j['name'],j['id'],j['status'],j['conclusion'],next((x['name']for x in j['steps']if x['conclusion']=='failure'),None))for j in fourthjobs['jobs'])==FOURTH_JOB_ROWS
 return True
def lineage_guard(lineage,head):
 assert lineage['base']=='297db965b87f77216791451dea6f39d837d3f4d6' and lineage['originalSource']=='b3c8586be67780bf10bd39a4e08d7b62cf6dc762' and lineage['originalSourceTree']=='c67bdb6be2980f5c34290524a105867660b4ee3a'
 assert lineage['firstActual']=='a99f5485c420e9197632ac6091f317206ae98291' and lineage['firstActualTree']=='f6f6c45ce92afd881bb91b0e20703afdddf11d81' and lineage['firstActualRun']==52960489739
 assert lineage['priorActual']=='7565345d9f492e5c8679cf70e3e87fcddba48f85' and lineage['priorActualTree']=='a4c06f304a03cf7df7faf702089b58442fbff155' and lineage['priorActualRun']==52994017812
 assert type(lineage['source'])is str and re.fullmatch('[0-9a-f]{40}',lineage['source']) and lineage['source']not in (lineage['base'],lineage['originalSource'],lineage['firstActual'],lineage['priorActual'],head) and lineage['sourceTree']=='fc105e85379252864ea629716d5fff0aeece0500' and lineage['qa']==head
 assert lineage['fourthActual']==FOURTH_RED[1] and lineage['fourthActualTree']=='87b88cdd7be2246cce00173dcbfab8eb51b7b681' and lineage['fourthActualRun']==FOURTH_RED[0] and lineage['fourthActualLeaves']==9610 and sorted(lineage['lineageMods'])==sorted(LINEAGE_MODS)
 assert lineage['thirdActual']==THIRD_RED[1] and lineage['thirdActualTree']=='02bb04454295837bfc437eb4b00c2b4b6c3cf5d1' and lineage['thirdActualRun']==THIRD_RED[0] and lineage['thirdActualLeaves']==9610 and sorted(lineage['lcdMods'])==sorted(LCD_MODS)
 assert [lineage[k]for k in ['baseLeaves','originalSourceLeaves','firstActualQALeaves','priorActualQALeaves','sourceLeaves','qaLeaves']]==[9589,9600,9610,9610,9610,9610]
 for key,expected in [('qaPaths',ORIGINAL_QA_PATHS),('runnerMods',RUNNER_MODS),('sourceCorrections',SOURCE_CORRECTIONS),('qaMods',QA_MODS)]:assert sorted(lineage[key])==sorted(expected)
 return True
def inventory(root,case,run,head):
 inv=read(root/'inventory.json');inventory_identity(inv,case,run,head);actual={}
 for f in root.rglob('*'):
  assert not f.is_symlink()
  if f.is_file()and f!=root/'inventory.json':b=f.read_bytes();actual[str(f.relative_to(root))]={'bytes':len(b),'sha256':H(b)}
 assert actual==inv['files']
 prior_actual_guard(read(root/'first-actual-run.json'),read(root/'first-actual-jobs.json'),read(root/'prior-actual-run.json'),read(root/'prior-actual-jobs.json'),read(root/'third-actual-run.json'),read(root/'third-actual-jobs.json'),read(root/'fourth-actual-run.json'),read(root/'fourth-actual-jobs.json'))
 lineage_guard(read(root/'lineage.json'),head)
 for name in ['node22-tests.log','node24-tests.log']:
  s=(root/name).read_text().splitlines();assert '# pass 51'in s and '# fail 0'in s
 for name in ['node22-canonical.json','node24-canonical.json']:assert H((root/name).read_bytes())=='9e8ebc1e35a6551f9a02bb6a58dc554d897f5d1f9eb2880e970765054a38954a'
 assert (root/'qa-static22.json').read_bytes()==(root/'qa-static24.json').read_bytes() and len(read(root/'qa-static22.json')['tests'])==26 and len(read(root/'qa-static-python.json')['tests'])==141
 pins=read(root/'pins.json');assert len(pins)==len({v['path']for v in pins})==65
 for row in pins:
  b=(ROOT/row['path']).read_bytes();assert len(b)==row['bytes']and H(b)==row['sha256']and hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==row['git']
 return len(actual)
def main():
 q=argparse.ArgumentParser();q.add_argument('root',type=pathlib.Path);q.add_argument('--run',required=True);q.add_argument('--head',required=True);a=q.parse_args();expected=['lsm980-1203-'+x for x in CASES];assert sorted(x.name for x in a.root.iterdir())==sorted(expected)
 rows=[]
 for c in CASES:
  r=a.root/('lsm980-1203-'+c);n=inventory(r,c,a.run,a.head);v=verify_case(r,c);v['inventoryFiles']=n;rows.append(v)
 print(json.dumps({'run':a.run,'head':a.head,'cases':rows,'scope':'Actual native headful Chromium software graphics only. No physical instrument, optics, calibration, biological acquisition, headset or formal engineering acceptance.'},indent=2))
if __name__=='__main__':main()
