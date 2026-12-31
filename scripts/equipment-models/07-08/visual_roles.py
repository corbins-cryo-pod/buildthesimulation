"""QA-only native text/typed layout ownership and source-pixel verification."""
import copy,functools,hashlib,math,pathlib,re,subprocess,urllib.parse,base64,io
from PIL import Image,ImageDraw,ImageFont,ImageChops
from collections import Counter
SHA=lambda b:hashlib.sha256(b).hexdigest()
def need(q,m):
 if not q:raise AssertionError(m)
def finite(v):return type(v)in(int,float) and math.isfinite(v)
def rgb(s):
 m=re.fullmatch(r'rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)',s);need(m,'exact opaque computed source RGB');r=tuple(map(int,m.groups()));need(all(0<=v<=255 for v in r),'valid source RGB');return r
PAPER={'light':((245,241,230),(17,17,17)),'dark':((38,37,35),(238,229,213))}
ROLE_SPECS={
 'h1.pageTitle':('H1','','Futura Book',400,'normal','heading'),
 '#status':('P','status','system-ui',400,'normal','note'),
 '#asset':('P','asset','system-ui',400,'normal','note'),
 '#macs-ledger-reading':('OUTPUT','macs-ledger-reading','TeX Gyre Schola',600,'normal','body'),
 '#macs-ledger-bounds':('P','macs-ledger-bounds','TeX Gyre Schola',400,'normal','body'),
 '#macs-ledger-authority':('STRONG','macs-ledger-authority','TeX Gyre Schola',400,'italic','body')
}
FONT_FILES={
 ('Futura Book',400,'normal'):'public/fonts/futura/Futura-Book.ttf',
 ('Twentieth Century',400,'normal'):'public/fonts/twentieth-century/Twentieth-Century-Bold.ttf',
 ('TeX Gyre Schola',700,'normal'):'public/fonts/tex-gyre-schola/texgyreschola-bold.otf',
 ('TeX Gyre Schola',600,'normal'):'public/fonts/tex-gyre-schola/texgyreschola-bold.otf',
 ('TeX Gyre Schola',400,'normal'):'public/fonts/tex-gyre-schola/texgyreschola-regular.otf',
 ('TeX Gyre Schola',400,'italic'):'public/fonts/tex-gyre-schola/texgyreschola-italic.otf',
}
@functools.lru_cache(maxsize=2)
def system_font(alias="system-ui"):
 need(alias in ("system-ui","Arial"),"exact platform font resolver scope")
 # system-ui is intentionally source CSS's platform default, not a bundled
 # typeface. Compare fresh independent runner fontconfig resolution + raw hash
 # and native CDP actual postscript identity; never trust a receipt-chosen file.
 r=subprocess.check_output(['fc-match','-f','%{file}\n%{family}\n%{postscriptname}\n',alias+':style=Regular'],text=True,stderr=subprocess.DEVNULL).splitlines();need(len(r)==3 and all(r),'exact native runner system-ui regular font')
 p=pathlib.Path(r[0]).resolve();need(p.is_absolute() and p.is_file()and any(p.is_relative_to(pathlib.Path(x))for x in ('/usr/share/fonts','/usr/local/share/fonts')),'native system font canonical system path')
 return {'path':str(p),'family':r[1],'postscript':r[2],'bytes':p.stat().st_size,'sha256':SHA(p.read_bytes())}
@functools.lru_cache(maxsize=32)
def font_identity(path):
 p=pathlib.Path(path);need(p.is_file(),'exact source font present');q=subprocess.check_output(['fc-scan','-f','%{family}\n%{postscriptname}\n',str(p)],text=True,stderr=subprocess.DEVNULL).splitlines();need(len(q)>=2 and q[1],'source pinned font name');return q[1]
@functools.lru_cache(maxsize=32)
def font_has(path,ch):
 # fc-query reads the actual pinned cmap, not Pillow's missing-glyph box.
 r=subprocess.check_output(['fc-query','--format','%{charset}',str(path)],text=True,stderr=subprocess.DEVNULL).split();v=ord(ch)
 return any(int(t.split('-')[0],16)<=v<=int(t.split('-')[-1],16)for t in r)

def retained_font(d,field,alias,font_root):
 # Every actual native run retains runner raw bytes once in the case
 # artifact. Fresh independent runner fc-match resolves the same font.
 default=system_font(alias);name='runner-font-'+('system-ui' if alias=='system-ui' else 'arial-fallback')+'.ttf'
 want=dict(default,file=name);need(d[field]==want and font_root is not None,'exact independently resolved actual runner font metadata')
 p=pathlib.Path(font_root)/name;b=p.read_bytes();need(len(b)==default['bytes'] and SHA(b)==default['sha256'] and b==pathlib.Path(default['path']).read_bytes(),'exact retained native platform font raw bytes and fresh independent runner font')
 need(font_identity(str(p))==default['postscript'],'exact retained font PostScript identity');return str(p),want

def font_role(selector,d,width,system=None,font_root=None):
 tag,id,family,weight,style,kind=ROLE_SPECS[selector];css=d['style'];first=css['font'].replace('"','').split(',')[0].strip();heading=kind=='heading'
 need(d['tag']==tag and d['id']==id and first==family and str(css['weight'])==str(weight) and css['fontStyle']==style and css['transform']==('uppercase' if heading else 'none') and css['opacity']==1 and css['visibility']=='visible' and css['display']!='none','exact source role computed typography')
 expected=14.24 if kind=='note'else min(76,max(40,width*.048))if heading else 20 if width<=680 else 22
 size=float(css['size'].removesuffix('px'));spacing=(.08 if heading else -.025)*size;need(abs(size-expected)<=.025 and abs(float(css['letterSpacing'].removesuffix('px'))-spacing)<=.025,'exact source role computed font size and letter spacing')
 need(d['fontReady'] is True,'actual source document font load ready');path=FONT_FILES.get((family,weight,style));fallback=None
 if family=='system-ui':
  need(d.get('fallbackFont') is None,'no unrelated native fallback font');path,default=retained_font(d,'systemFont','system-ui',font_root) if system is None else (system['path'],system)
  if system is not None:need(d['systemFont']==default,'explicit diagnostic source system font identity')
  need(default['postscript']=='DejaVuSans' and default['family']=='DejaVu Sans','exact known native system-ui source font');post=default['postscript'];custom=False
 else:
  need(d['systemFont'] is None and path is not None,'exact bundled source font role')
  post=font_identity(path);custom=True
  faceWeight='700'if weight in (600,700)else'400'
  need(any(q['family'].replace('"','')==family and q['weight'] in (faceWeight,'normal'if faceWeight=='400'else'bold')and q['style']==style and q['status']=='loaded'for q in d['fonts']),'actual exact loaded source face')
 fonts=d['platformFonts']
 if heading:
  need(d['text']=='Miltenyi gentleMACS Octo · Documentary exhibit' and len(d['members'])==41,'exact source heading and nonspace roster')
  fallback,fb=retained_font(d,'fallbackFont','Arial',font_root);need(fb['family']=='Liberation Sans'and fb['postscript']=='LiberationSans' and not font_has(path,'·') and font_has(fallback,'·') and all(font_has(path,m['char'].upper())for m in d['members']if m['char']!='·'),'exact source Futura cmap lacks only the native heading middle dot')
  p=[q for q in fonts if q['postScriptName']==post and q['isCustomFont']is True];f=[q for q in fonts if q['postScriptName']==fb['postscript'] and q['isCustomFont']is False]
  need(len(fonts)==2 and len(p)==len(f)==1 and type(p[0]['glyphCount'])is int and 40<=p[0]['glyphCount']<=45 and type(f[0]['glyphCount'])is int and f[0]['glyphCount']==1,'exact CDP Futura native glyph count and one platform fallback middle dot')
 else:
  need(d.get('fallbackFont') is None and len(fonts)==1 and fonts[0]['postScriptName']==post and fonts[0]['isCustomFont']is custom and type(fonts[0]['glyphCount'])is int and fonts[0]['glyphCount']>=1,'actual native CDP font identity, not CSS declaration alone')
 return path,size,fallback,spacing

@functools.lru_cache(maxsize=2048)
def font_ref(font,text,size,scale):
 f=ImageFont.truetype(font,max(12,round(size*scale)));r=f.getbbox(text);im=Image.new('L',(max(1,r[2]-r[0]+8),max(1,r[3]-r[1]+8)));ImageDraw.Draw(im).text((4-r[0],4-r[1]),text,font=f,fill=255);im=im.point(lambda v:255 if v>=112 else 0);b=im.getbbox();need(b,'pinned font glyph absent '+text);return im.crop(b)
@functools.lru_cache(maxsize=16384)
def template_shape(font,text,size):
 refs=[font_ref(font,text,size,s) for s in [1,2,4]]
 return [(im.width,im.height,sum(v!=0 for v in im.getdata())/(im.width*im.height),{i for i,v in enumerate(im.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}) for im in refs]
def member_glyph_fit(im,box,text,font,size,target,bg,strong_dot=False):
 x0,y0,x1,y1=box;region=im.crop(box);pix=list(region.getdata());d=[t-b for t,b in zip(target,bg)]
 cov=[];back=0;core=0
 for j,v in enumerate(pix):
  a=[(x-b)/c for x,b,c in zip(v,bg,d)]; valid=all(-.05<=z<=1.05 for z in a)
  back+=max(abs(x-b) for x,b in zip(v,bg))<=12
  core+=valid and max(a)>=.65 and sum(a)>=.6 and abs(j%region.width+.5-region.width/2)<=max(.5,region.width*.35)
  cov.append(tuple(a) if valid else (0,0,0))
 if not back or not core: return 'support',core,back
 # Fit all full outward Range and legal 1pix edge crop variants; use source
 # channel mean threshold for core silhouette (LCD neighboring fringes have one channel).
 refs=template_shape(font,text,size)
 best=0.;md=1.;ma=0.
 for threshold in [.26,.42,.56]:
  mask=Image.new('L',region.size);mask.putdata([255 if sum(a)/3>=threshold else 0 for a in cov])
  for ltrim,rtrim in [(0,0),(1,0),(0,1),(1,1)]:
   if mask.width-ltrim-rtrim<1:continue
   mm=mask.crop((ltrim,0,mask.width-rtrim,mask.height))
   b=mm.getbbox()
   if not b:continue
   mm=mm.crop(b);w,h=mm.size;den=sum(v!=0 for v in mm.getdata())/(w*h)
   if w*h<=8: # require native support and exact real tiny glyph context; aspect compared below
    pass
   aa={i for i,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}
   for rw,rh,rd,bb in refs:
    a=(w/h)/(rw/rh);delta=abs(den-rd)
    score=len(aa&bb)/len(aa|bb) if aa and bb else 0
    if .28<=a<=3.6 and delta<=.34:
     best=max(best,score)
    md=min(md,delta);ma=max(ma,a)
 if (best<.28 and text in ('.',',','-')) or text=='·' or strong_dot:
  # A tiny punctuation stroke can coexist with adjacent anti-aliased stems
  # in the outward-rounded DOM Range. Identify its connected native core,
  # anchored to the member center and expected vertical band, and compare
  # against the same pinned font shape, never waive the glyph proof.
  W,H=region.size
  componentBest=0.
  rw0,rh0,_,_=refs[0]
  for threshold in (.26,.42,.56):
   pending={(j%W,j//W) for j,a in enumerate(cov) if sum(a)/3>=threshold}
   while pending:
    q=[pending.pop()];component=set(q)
    while q:
     x,y=q.pop()
     for pt in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
      if pt in pending:pending.remove(pt);component.add(pt);q.append(pt)
    X=min(x for x,y in component);Y=min(y for x,y in component);x2=max(x for x,y in component)+1;y2=max(y for x,y in component)+1;w=x2-X;h=y2-Y
    cx=(X+x2)/2;cy=(Y+y2)/2/H
    if abs(cx-W/2)>(max(.75,W*.20) if text=='·' else max(1,W*.35)) or not ((.52<=cy<=.94) if text in ('.',',') else (.27<=cy<=.77)):continue
    if w>max(3,2*rw0+1) or h>max(3,2*rh0+1) or w<max(1,rw0*.25) or h<max(1,rh0*.25) or len(component)<min(2,rw0*rh0):continue
    if text=='·' or strong_dot:
     band=(.27,.77)if text=='·'else(.52,.80);limit=max(.75,W*.20)if text=='·'else 1;minimum=.40 if text=='·'else.50
     if not any(abs(sx+1-W/2)<=limit and band[0]<=(sy+1)/H<=band[1] and all((sx+dx,sy+dy)in component and sum(cov[(sy+dy)*W+sx+dx])/3>=minimum for dx in (0,1)for dy in (0,1)) and any(max(cov[(sy+dy)*W+sx+dx])>=.65 and sum(cov[(sy+dy)*W+sx+dx])>=.6 for dx in (0,1) for dy in (0,1))for sx,sy in component):continue
    mm=Image.new('L',(w,h));mm.putdata([255 if (x+X,y+Y) in component else 0 for y in range(h) for x in range(w)])
    den=len(component)/(w*h);aa={i for i,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}
    for rw,rh,rd,bb in refs:
     a=(w/h)/(rw/rh);delta=abs(den-rd);score=len(aa&bb)/len(aa|bb) if aa and bb else 0
     if .28<=a<=3.6 and delta<=.34:componentBest=max(componentBest,score)
  best=componentBest if text=='·' or strong_dot else max(best,componentBest)
 if best<.28:return 'shape',best,md,ma
 return 'ok',best
def ink_support(im,box,text,font,size,target,bg,strong_dot=False):
 x0,y0,x1,y1=box;need(0<=x0<x1<=im.width and 0<=y0<y1<=im.height and max(abs(a-b) for a,b in zip(target,bg))>=40,'actual glyph crop and contrast')
 pixels=list(im.crop(box).getdata());distance=lambda a,b:max(abs(x-y) for x,y in zip(a,b));strict=sum(distance(v,target)<=45 and distance(v,bg)>=30 for v in pixels);back=sum(distance(v,bg)<=12 for v in pixels)
 need(back>0 and strict<len(pixels)*.94 and member_glyph_fit(im,box,text,font,size,target,bg,strong_dot)[0]=='ok','actual native LCD glyph pinned fit/foreground/background '+text)
 return strict,back

def connected_largest(points):
 p=set(points);largest=0
 while p:
  work=[p.pop()];n=0
  while work:
   x,y=work.pop();n+=1
   for q in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
    if q in p:p.remove(q);work.append(q)
  largest=max(largest,n)
 return largest

def exact_member_pixels(im,box,text,font,size,ink,paper):
 # Existing pinned-source shape test retains specific decimal/middle-dot
 # handling. Add independent support area and span for letters/numbers.
 ink_support(im,box,text,font,size,ink,paper,strong_dot=False)
 if text.isalnum():
  reg=im.crop(box);d=[a-b for a,b in zip(ink,paper)];pts=set()
  for i,v in enumerate(reg.getdata()):
   q=[(x-b)/c for x,b,c in zip(v,paper,d)]
   if all(-.05<=z<=1.05 for z in q)and sum(q)/3>=.36:pts.add((i%reg.width,i//reg.width))
  ref=font_ref(font,text,size,1);count=sum(v!=0 for v in ref.getdata())
  need(len(pts)>=max(4,math.ceil(count*.12))and connected_largest(pts)>=max(3,math.ceil(count*.075)),'alphanumeric source glyph cannot be two isolated native pixels')
  need(max(y for x,y in pts)-min(y for x,y in pts)+1>=max(3,math.ceil(ref.height*.35)) and max(x for x,y in pts)-min(x for x,y in pts)+1>=max(1,math.ceil(ref.width*.22)),'actual source glyph two-dimensional pinned shape support')

def narrow_status_dot(im,box,text,font,size,ink,paper):
 need(text=='·' and abs(size-14.24)<.001 and pathlib.Path(font).name=='runner-font-system-ui.ttf' and font_identity(font)=='DejaVuSans','exact narrow source status/platform dot scope')
 region=im.crop(box);need(region.size==(5,17) and len(set(ink))>0,'exact actual narrow status dot Range raster extent')
 D=[a-b for a,b in zip(ink,paper)];cov=[]
 for v in region.getdata():
  aa=[(x-b)/c for x,b,c in zip(v,paper,D)];need(all(-.035<=a<=1.035 for a in aa),'native status dot only exact source palette mixture');cov.append(sum(aa)/3)
 for top in (7,8):
  pts={(x,y)for x in (1,2,3)for y in (top,top+1)}
  if all(cov[y*5+2]>=.85 and .28<=cov[y*5+1]<=.60 and .28<=cov[y*5+3]<=.60 and abs(cov[y*5+1]-cov[y*5+3])<=.12 for y in (top,top+1)) and all(v<=.055 for i,v in enumerate(cov)if(i%5,i//5)not in pts):return True
 raise AssertionError('exact native isolated narrow status dot 3 by 2 coverage')

def rect_values(r):
 need(isinstance(r,list)and len(r)==4 and all(finite(v)for v in r) and r[2]>=0 and r[3]>=0,'exact native CSS rect')
 return r
def contained(inner,outer,eps=.5):
 x,y,w,h=inner;X,Y,W,H=outer;return X-eps<=x<=x+w<=X+W+eps and Y-eps<=y<=y+h<=Y+H+eps
def utf16len(t):return len(t.encode('utf-16le','surrogatepass'))//2
def direct_members(d):
 # All six original roles are direct single text nodes; reject extra nested
 # synthetic owners, reused offset ranges or arbitrary source text.
 nodes=d['textNodes'];need(nodes==[{'path':[0],'text':d['text'],'parentTag':d['tag'],'parentId':d['id']}], 'exact original direct text-node path')
 expected=[];offset=0
 for c in d['text']:
  nxt=offset+utf16len(c)
  if not c.isspace():expected.append((c,[0],offset,nxt))
  offset=nxt
 need([(m['char'],m['path'],m['begin'],m['end'])for m in d['members']]==expected,'exact ordered source nonspace UTF16 text members')
 return expected

def role_ancestry(selector,d):
 a=d['ancestry'];need(a and a[0]['tag']==d['tag']and a[0]['id']==d['id']and all(q['connected']is True and type(q['path'])is list for q in a),'actual connected source role ancestry')
 need(all(a[i]['path'][:-1]==a[i+1]['path']for i in range(len(a)-1))and a[-1]['tag']=='HTML'and a[-1]['path']==[] and a[-2]['tag']=='BODY','exact native role root and full element path')
 if selector=='h1.pageTitle':
  need('pageTitle'in a[0]['classes'] and [x['tag']for x in a[:5]]==['H1','DIV','DIV','HEADER','MAIN'] and all(y in x['classes']for x,y in zip(a[1:5],['titleblock','brand','hero','wrap'])),'exact shared original title ancestry')
 elif selector in ('#status','#asset'):
  need(any(x['tag']=='SECTION'and'dn-card'in x['classes']for x in a[1:]) and any(x['tag']=='ARTICLE'and x['id']=='octo0708'for x in a),'exact documentary note owner')
 else:
  need(any(x['tag']=='SECTION'and'macs-card'in x['classes']for x in a[1:])and any(x['tag']=='SECTION'and x['id']=='macs-record-desk'for x in a)and any(x['tag']=='ARTICLE'and x['id']=='octo0708'for x in a),'exact independent records desk role owner')

def role_check(im,r,system=None,font_root=None,full=None):
 d=r['detail'];selector=r['selector'];need(selector in ROLE_SPECS and d==r['afterDetail'],'stable same native role text and geometry before/after capture')
 role_ancestry(selector,d);path,size,fallback,spacing=font_role(selector,d,d['viewport'][0],system,font_root);direct_members(d);heading=selector=='h1.pageTitle'
 paper,ink=PAPER[d['theme']];need(rgb(d['paper'])==paper and rgb(d['style']['color'])==ink,'exact source light/dark paper and ink, not inferred arbitrary crop color')
 owner=[d['rect'][k]for k in ('x','y','width','height')];rect_values(owner);clip=r['clip']
 need(d['viewport'][2]==1 and owner[2]>0 and owner[3]>0 and 0<=owner[0]<owner[0]+owner[2]<=d['client'][0]+.5 and owner[1]>=0 and owner[1]+owner[3]<=d['viewport'][1]+.5,'source role within true native viewport/client')
 css=d['style'];align=('center',) if heading else ('justify',) if selector in ('#status','#asset','#macs-ledger-bounds','#macs-ledger-authority') else ('left','start');need(css['textAlign']in align and css['direction']=='ltr'and float(css['textIndent'].removesuffix('px'))==0 and len(css['padding'])==len(css['border'])==4,'exact native source role text alignment and content anchor')
 inset=[float(x.removesuffix('px'))+float(y.removesuffix('px'))for x,y in zip(css['padding'],css['border'])];need(all(finite(x)and x>=0 for x in inset),'exact native source role box insets');anchor=owner[0]+inset[0];center=owner[0]+(owner[2]+inset[0]-inset[2])/2;top=owner[1]+inset[1];lineHeight=float(css['lineHeight'].removesuffix('px'));need(abs(lineHeight-1.25*size)<=.035,'exact source native line height')
 ranges=[rect_values(x)for x in d['ranges']];vover=2.05 if heading else 1.25;inside=lambda q:contained(q,[owner[0],owner[1]-max(0,vover-1.25),owner[2],owner[3]+2*max(0,vover-1.25)],1.25);need(ranges and all(inside(q)and q[2]>0 and q[3]>0 and (abs(q[0]+q[2]/2-center)<=.03125 if heading else abs(q[0]-anchor)<=max(1.25,size*.08))for q in ranges)and abs(ranges[0][1]-top)<=max(2,size*.30),'exact full native Range lines anchored to source owner')
 need(all(abs(ranges[i][1]-ranges[i-1][1]-lineHeight)<=1.25 for i in range(1,len(ranges))),'actual source line-range vertical progression')
 if heading:
  need(full is not None and full.size==tuple(d['viewport'][:2]),'actual native full viewport retains heading vertical Range overhang')
  for x,y,w,h in ranges:
   # Exact heading font metrics may extend 1–2 CSS pixels outside H1,
   # but all actually excluded native pixels must be source paper.
   for yy in range(math.floor(y),math.ceil(y+h)):
    if yy<clip[1] or yy>=clip[3]:
     need(0<=yy<full.height and 0<=math.floor(x)<math.ceil(x+w)<=full.width,'heading overhang inside native viewport')
     need(all(max(abs(a-b)for a,b in zip(full.getpixel((xx,yy)),paper))<=12 for xx in range(math.floor(x),math.ceil(x+w))),'only actual source paper may extend beyond heading crop')
 last=None;crops=set();usedLines=set()
 for m in d['members']:
  q=rect_values(m['rect']);x,y,w,h=q
  matches=[i for i,l in enumerate(ranges)if contained(q,l,1.25)and abs(y-l[1])<=1.25];need(len(matches)==1,'exact member Range belongs one source line');usedLines.add(matches[0])
  need(w>0 and h>0 and inside(q)and m['owner']=={'tag':d['tag'],'id':d['id'],'path':d['ancestry'][0]['path'],'within':True,'connected':True}and m['styles']==d['style'],'actual per-glyph native owner, same source computed style and bounded Range')
  # Native Range advances must agree with the pinned source face and its
  # negative letter-spacing. Adjacent italic overhang/kerning may overlap,
  # but a character cannot claim an unrelated advance or reused pixels.
  paint=m['char'].upper()if heading else m['char'];face=fallback if heading and paint=='·'else path;ref=ImageFont.truetype(face,max(16,round(size*64)));advance=ref.getlength(paint)/64
  need(abs(w-(advance+spacing))<=max(1.6,size*.27)and .65*size<=h<=1.7*size,'native glyph advance/height agrees with pinned source face')
  if last is not None:
   # Same line: strictly ordered positions. Wrapped line: strict vertical
   # progression. Both exclude four characters sharing a two-pixel crop.
   if abs(y-last[1])<=max(1,.12*size):need(x>last[0]and x>=last[0]+last[2]-max(1.5,size*.18),'ordered non-reused native glyph advance on same line')
   else:need(y>last[1]+max(1,size*.45),'strict actual line progression')
  last=q;crop=(max(0,math.floor(x)-clip[0]),max(0,math.floor(y)-clip[1]),min(im.width,math.ceil(x+w)-clip[0]),min(im.height,math.ceil(y+h)-clip[1]))
  need(crop not in crops and crop[2]>crop[0]and crop[3]>crop[1],'unique ordered actual per-member crop');crops.add(crop)
  try:exact_member_pixels(im,crop,paint,face,size,ink,paper)
  except AssertionError:
   need(selector=='#status'and d['viewport'][0]in (320,390,768)and paint=='·'and d['systemFont']['sha256']=='b4c632e3cdf9acc7f28758fb5a323c8524d7fc6660d46904d9b6cbe2809c419c','no generic glyph-proof relaxation')
   narrow_status_dot(im,crop,paint,face,size,ink,paper)
 need(len(crops)==len(d['members'])and usedLines==set(range(len(ranges))),'exact full glyph and source line roster proof')
 return len(crops)

MANDATORY={
 'octo-model':('CANVAS','doc','camera'),'macs-ledger-model':('CANVAS','desk','card'),
 'macs-ledger-file':('INPUT','desk','file'),'macs-ledger-fixture':('SELECT','desk','field'),'macs-ledger-group':('SELECT','desk','field'),'macs-ledger-view':('SELECT','desk','field'),
 'macs-ledger-save':('BUTTON','desk','io'),'macs-ledger-report':('BUTTON','desk','io'),
 'shape':('SELECT','doc','label'),'shape-chart':('CANVAS','doc','card'),'octo-part':('SELECT','doc','label'),'octo-label':('BUTTON','doc','bar'),
 'macs-ledger-reading':('OUTPUT','desk','card'),'macs-ledger-bounds':('P','desk','card'),'macs-ledger-authority':('STRONG','desk','card'),
 'status':('P','doc','card'),'asset':('P','doc','card')
}
def layout_checks(rows,case):
 expectedWidth=1440 if case=='visual'else int(case.split('_')[1])if case.startswith('narrow_')else None
 need(len(rows)==(0 if expectedWidth is None else 2),'exact typed layout case roster')
 if not rows:return
 need([x['theme']for x in rows]==['light','dark'],'exact native both theme layout roster')
 for row in rows:
  client=row['client'];viewport=row['viewport'];need(type(client)is int and 0<client<=expectedWidth and 0<=expectedWidth-client<=32 and viewport==[expectedWidth,1000 if expectedWidth>1000 else 844,1]and row['rootScroll']<=client and row['bodyScroll']<=row['bodyClient']<=client and row['scroll'][0]==0,'actual no masked horizontal overflow excluding native scrollbar gutter')
  by={};ids={}
  for x in row['rows']:
   p=tuple(x['path']);b=rect_values(x['rect']);need(p not in by and all(type(i)is int and i>=0 for i in p)and x['connected'] is True and x['parent']==(list(p[:-1])if p else None) and all(type(x[k])is int and x[k]>=0 for k in ('client','scroll','clientHeight','scrollHeight')),'exact unique connected native element path and size')
   by[p]=x
   if x['id']:ids.setdefault(x['id'],[]).append(x)
  need(()in by and by[()]['tag']=='HTML'and by[()]['client']==client and by[()]['scroll']==row['rootScroll'],'exact native root HTML owner')
  need((0,)in by and by[(0,)]['tag']=='HEAD'and (1,)in by and by[(1,)]['tag']=='BODY'and by[(1,)]['client']==row['bodyClient']and by[(1,)]['scroll']==row['bodyScroll'],'exact native HEAD/BODY source and real client')
  for p,x in by.items():
   need(all(p[:i]in by for i in range(len(p))),'complete native element ancestor roster')
   if p:need(all(p[:-1]+(i,)in by for i in range(p[-1])),'complete native sibling path census')
  clipping=('hidden','clip','auto','scroll')
  for id,(tag,zone,parent)in MANDATORY.items():
   matches=ids.get(id,[]);need(len(matches)==1 and matches[0]['tag']==tag,'exact unique mandatory native tag and ID '+id)
   x=matches[0];need((tag=='SELECT' and x['inputType']=='select-one')or(tag=='INPUT'and x['inputType']=='file')or(tag=='BUTTON'and x['inputType']=='button')or(tag=='OUTPUT'and x['inputType']=='output')or(tag in ('CANVAS','P','STRONG')and x['inputType'] is None),'exact source native typed element '+id);p=tuple(x['path']);chain=[by[p[:i]]for i in range(len(p),-1,-1)];b=x['rect'];need(b[2]>0 and b[3]>0 and 0<=b[0]<b[0]+b[2]<=client+.5 and all(t['display']!='none'and t['visibility']=='visible'for t in chain),'actual visible positive in-client source owner '+id)
   need(any(t['tag']=='ARTICLE'and t['id']=='octo0708'for t in chain),'exact station article ancestry')
   if zone=='desk':need(any(t['tag']=='SECTION'and t['id']=='macs-record-desk'for t in chain)and any(t['tag']=='SECTION'and'macs-card'in t['classes']for t in chain),'exact independent desk ancestry')
   else:need(any(t['tag']=='SECTION'and'dn-card'in t['classes']for t in chain) and not any(t['id']=='macs-record-desk'for t in chain),'exact separate documentary ancestry')
   q=chain[1]
   if parent in ('file','field','label'):need(q['tag']=='LABEL','exact source immediate label parent '+id)
   if parent=='file':need(x['inputType']=='file'and q['text']=='Import canonical state'and chain[2]['tag']=='DIV'and'macs-io'in chain[2]['classes'],'exact native chooser typed source parent and label')
   if parent=='field':need(chain[2]['tag']=='FIELDSET'and chain[2]['id']=='macs-ledger-controls','exact native typed fieldset ancestry')
   if parent=='io':need(x['inputType']=='button'and q['tag']=='DIV'and'macs-io'in q['classes'],'exact native source typed export parent')
   if parent=='camera':need(q['tag']=='DIV'and'dn-camera'in q['classes']and contained(b,q['rect']),'exact intentional documentary canvas host')
   if parent=='bar':need(q['tag']=='DIV'and'dn-bar'in q['classes'],'exact documentary button parent')
   for t in chain[1:]:
    if t['tag']in ('HTML','BODY'):continue
    a=t['rect'];need(not(t['overflowX']in clipping and (b[0]<a[0]-.5 or b[0]+b[2]>a[0]+a[2]+.5)) and not(t['overflowY']in clipping and (b[1]<a[1]-.5 or b[1]+b[3]>a[1]+a[3]+.5)),'no hidden or local-scroll clipping of required source control '+id)
  f=row['file'];x=ids['macs-ledger-file'][0];parent=by[tuple(x['path'][:-1])]
  need(f=={'inputPath':x['path'],'labelPath':parent['path'],'input':x['rect'],'label':parent['rect']}and contained(f['input'],f['label']),'exact actual native file source label and input ownership')
 return len(rows)

def identity(q):
 frame=q.get('frame',q.get('frameId'))
 need(type(frame)is str and frame and isinstance(q['loader'],str)and q['loader'] and type(q['page'])is int and q['url'].endswith('/simulations/equipment/07-08/simulator/'),'actual exact source page/frame/loader')
 need(type(q['executionContext'])is int and q['executionContext']>0 and isinstance(q['documentToken'],str)and q['documentToken'],'actual same native default execution context and document token')
 return q['page'],q['loader'],frame,q['url'],q['executionContext'],q['documentToken']
def image_bracket(r,sn,transport=None):
 a,z,o,f=[sn[r[k]]for k in ('before','after','origin','restored')]
 need(a['name']==r['before']and z['name']==r['after']and o['name']==r['origin']and f['name']==r['restored']and all(identity(q)==identity(a)for q in (z,o,f))and a['page']==r['page'],'native exact image owner and named snapshots')
 need(o['ordinal']<a['ordinal']<z['ordinal']<f['ordinal']and all(q['raw']==a['raw']and q['writes']==a['writes']and q['theme']==a['theme'] and q['documentary']==a['documentary']and q['ledger']==a['ledger']and q['locks']==a['locks']for q in (z,o,f)),'native screenshot no source state change or custody drift')
 need(r['originalScroll']==r['restoredScroll']and o['scroll']==f['scroll']==r['originalScroll']['root']and a['scroll']==z['scroll']==r['captureScroll']['root'],'actual exact original/capture/restored page and local scroll ownership')
 actual=r['beforeCameras'];need(set(actual)=={'documentary','desk'}and actual==r['afterCameras'],'actual same source camera/scene before and after screenshot')
 for k,c in actual.items():need(c['kind']==k and c['rendererCanvas']==('octo-model'if k=='documentary'else'macs-ledger-model')and c['scene'] and c['camera'] and c['nativeLost']is False,'actual native current source renderer/scene/camera')
 if r['kind']=='webgl':need(r['detail']['camera']==actual[r['detail']['camera']['kind']],'exact screenshot bound native camera')
 if transport is not None:
  page=next(x for x in transport if x['id']==a['page']);docs=[d for d in page['documents']if d['frame']['loaderId']==a['loader'] and d['frame']['id']==identity(a)[2]];need(len(docs)==1 and docs[0]['frame']['url']==a['url'],'actual image source native document roster')
 return a,z

def census_bracket(r,sn):
 a,z=sn[r['before']],sn[r['after']];need(a['name']==r['before']and z['name']==r['after']and identity(a)==identity(z)and a['page']==r['page']and a['ordinal']<z['ordinal']and a['raw']==z['raw']and a['writes']==z['writes']and a['theme']==z['theme']==r['theme']and a['ledger']==z['ledger']and a['documentary']==z['documentary']and a['locks']==z['locks']and a['client']==z['client']and a['scroll']==z['scroll']==r['scroll']and r['beforeCameras']==r['afterCameras'],'exact native typed layout census snapshot/scene bracket')
 return a

def role_roster(roles,images,layout,sn):
 for theme in ('light','dark'):
  a=sn[theme+'-visual-state'];want={'h1.pageTitle':'Miltenyi gentleMACS Octo · Documentary exhibit','#status':a['documentary']['status'],'#asset':a['documentary']['asset'],'#macs-ledger-reading':a['ledger']['reading'],'#macs-ledger-bounds':a['ledger']['bounds'],'#macs-ledger-authority':a['ledger']['authority']}
  rr=[q for q in roles if q['detail']['theme']==theme];need(len(rr)==6 and set(q['selector']for q in rr)==set(want)and {q['selector']:q['detail']['text']for q in rr}==want and len({q['name']for q in rr})==6,'complete exact unique native role text roster by stable source state')
  census=[q for q in layout if q['theme']==theme];need(len(census)==1,'exact same-theme native census owner')
  paths={tuple(q['path']):q for q in census[0]['rows']}
  for q in rr:
   m=[x for x in images if x['name']==q['name']and x['selector']==q['selector']and x['kind']=='role'];need(len(m)==1 and m[0]['detail']==q['detail'],'exact named role image and source owner')
   d=q['detail'];p=tuple(d['ancestry'][0]['path']);need(p in paths and paths[p]['tag']==d['tag']and paths[p]['id']==d['id'] and set(d['ancestry'][0]['classes'])==set(paths[p]['classes']),'exact role owner agrees native full typed census')
 return len(roles)

def table_check(im,r,a):
 q=r['actual'];need(q==r['afterActual'] and abs(q['left']-r['offset'])<=1 and q['top']==0 and q['client']==r['dimensions']['client']and q['scroll']==r['dimensions']['scroll'],'actual stable exact local table tile')
 desk=q['owner'];need(desk['tag']=='DIV'and'macs-scroll'in desk['classes']and desk['connected'] is True and desk['tableTag']=='TABLE'and desk['bodyTag']=='TBODY','actual source typed scroll/table owner')
 group=desk['bodyId']=='macs-ledger-group-table';need(group or desk['bodyId']=='macs-ledger-record-table','exact source table body')
 headers=['Group','Declared','Reported','A','B','Unclassified','Missing','A range','B range']if group else['Record','Reported label','Provenance','Parent'];rows=[headers]+a['ledger']['groups'if group else'records']
 need(q['rows']==rows and len(rows)==r['dimensions']['rows'],'exact actual complete source table cell identities')
 paper,ink=PAPER[a['theme']];clip=r['clip'];visible=q['visible'];used=set();cells=0;selected=0;seen=set()
 for row in visible:
  i=row['row'];need(type(i)is int and 0<=i<len(rows)and i not in seen and [x['column']for x in row['cells']]==list(range(len(headers)))and [x['text']for x in row['cells']]==rows[i],'exact native visible table row identity');seen.add(i)
  for cell in row['cells']:
   need(cell['tag']==('TH'if i==0 else'TD') and cell['connected']is True and cell['path'][:len(desk['path'])]==desk['path'],'exact native source typed table cell ancestry')
   expectedWeight=700 if i==0 else 400;need(cell['font'].replace('"','').split(',')[0].strip()=='TeX Gyre Schola'and str(cell['weight'])==str(expectedWeight)and cell['style']=='normal'and cell['transform']=='none'and abs(float(cell['size'].removesuffix('px'))-14.4)<=.03 and rgb(cell['color'])==ink,'exact source table font/palette')
   path=FONT_FILES[('TeX Gyre Schola',expectedWeight,'normal')];cellRect=rect_values(cell['rect']);offmap={};offset=0
   for ch in cell['text']:
    end=offset+utf16len(ch)
    if not ch.isspace():offmap[offset]=(ch,end)
    offset=end
   last=-1;n=0
   for m in cell['members']:
    need(offmap.get(m['begin'])==(m['char'],m['end']) and m['begin']>last and m['owner']is True and contained(rect_values(m['rect']),cellRect,1),'actual exact visible table glyph source owner and order');last=m['begin']
    x,y,w,h=m['rect'];crop=(math.floor(x)-clip[0],math.floor(y)-clip[1],math.ceil(x+w)-clip[0],math.ceil(y+h)-clip[1]);need(crop not in used and 0<=crop[0]<crop[2]<=im.width and 0<=crop[1]<crop[3]<=im.height,'unique actual visible table cell member crop');used.add(crop);exact_member_pixels(im,crop,m['char'],path,14.4,ink,paper);n+=1
   if n:cells+=1;selected+=int(i==r['row'])
 need(r['row']in seen and selected>0 and cells>0 and used,'actual planned selected row includes native painted source cell')
 return len(used)

def photo_check(full,r,a=None):
 d=r['detail'];p=d['photo'];u=urllib.parse.urlsplit(p['src']);name=u.path
 need(d==r['afterDetail']and d['tag']=='IMG'and d['owner'][0]['connected']is True and p['complete']is True and p['connected']is True and p['parent']=='FIGURE'and any(x['tag']=='SECTION'and x['id']=='evidence'for x in d['owner'])and not u.query and not u.fragment and name in ('/equipment/07-08/reference-overview.webp','/equipment/07-08/reference-side.webp'),'exact native original documentary render owner and URL')
 if a is not None:
  src=urllib.parse.urlsplit(a['url']);need((u.scheme,u.netloc)==(src.scheme,src.netloc),'exact original documentary render same native source origin')
 ref=Image.open(pathlib.Path('public')/name.lstrip('/')).convert('RGB');need(ref.size==(p['width'],p['height'])==(640,400),'exact original source reference render dimensions')
 b=d['rect'];return composite_samples(full,ref,[b[k]for k in ('x','y','width','height')],.78,25,'actual matched original documentary source pixels')

def composite_samples(frame,raw,rect,ratio,tol,label,mincolors=4):
 x,y,w,h=rect;need(contained(rect,[0,0,frame.width,frame.height],.1),'actual painted source image viewport geometry')
 hit=0;sample=[]
 # Exclude exact edge pixels; smooth native resampling may change the local
 # color by a few units, not arbitrary unrelated screenshot patches.
 for v in (.08,.19,.31,.43,.55,.67,.79,.91):
  for u in (.08,.19,.31,.43,.55,.67,.79,.91):
   a,b=min(raw.width-1,round(u*(raw.width-1))),min(raw.height-1,round(v*(raw.height-1)));px,py=math.floor(x+u*w),math.floor(y+v*h);ref=raw.getpixel((a,b));native=frame.getpixel((px,py));sample.append(ref)
   if max(abs(c-d)for c,d in zip(ref,native))<=tol:hit+=1
 need(hit>=math.ceil(ratio*len(sample)) and len(set(sample))>=mincolors,label+' exact distributed native compositor samples')
 return hit

def chart_dense(raw,shape,overlay,theme):
 # Independently reconstruct the exact source geometry in backing pixels.
 # Native anti-aliased edge pixels are tolerated only within the documented
 # geometric band; class-specific color support must occupy its whole extent.
 bg=(232,223,206)if theme=='light'else(48,47,45);fill=tuple(round((2*a+b)/3)for a,b in zip(bg,(185,139,79)));stroke=(128,83,29)if theme=='light'else(239,200,125);ring=(113,96,75)if theme=='light'else(217,201,172)
 cx,cy=240,336*.51;rad=336*.35;n={'octagon':8,'square':4,'disk':0}[shape]
 vertices=[(cx+rad*math.cos(i*2*math.pi/n),cy-rad*math.sin(i*2*math.pi/n))for i in range(n)]if n else []
 segments=list(zip(vertices,vertices[1:]+vertices[:1]))
 def distseg(x,y,a,b):
  dx,dy=b[0]-a[0],b[1]-a[1];q=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return math.hypot(x-a[0]-q*dx,y-a[1]-q*dy)
 def signed(x,y):
  if not n:return rad-math.hypot(x-cx,y-cy)
  # Vertex order is clockwise on the canvas. Inside if each oriented edge
  # has the same (negative) cross-product; distance is actual pixel extent.
  return min(-((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/math.hypot(b[0]-a[0],b[1]-a[1])for a,b in segments)
 def close(p,c,t):return max(abs(a-b)for a,b in zip(p,c))<=t
 def component(points):
  remaining=set(points);best=0
  while remaining:
   stack=[remaining.pop()];size=0
   while stack:
    x,y=stack.pop();size+=1
    for q in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
     if q in remaining:remaining.remove(q);stack.append(q)
   best=max(best,size)
  return best
 inside=[set()for _ in range(4)];good=[set()for _ in range(4)];sectors=[0]*16;covered=[0]*16
 band=[set()for _ in range(n or 24)];paint=[set()for _ in band];ring_dashes={};ring_ink={};pix=raw.load()
 for y in range(math.floor(cy-rad-4),math.ceil(cy+rad+4)):
  for x in range(math.floor(cx-rad-4),math.ceil(cx+rad+4)):
   X=x+.5;Y=y+.5;dx,dy=X-cx,Y-cy;theta=math.atan2(dy,dx)%(2*math.pi);d=signed(X,Y);r=math.hypot(dx,dy);p=pix[x,y]
   if d>=4 and abs(dx)>3 and abs(dy)>3:
    quadrant=int(theta/(math.pi/2));sect=int(theta/(2*math.pi/16));inside[quadrant].add((x,y));sectors[sect]+=1
    if close(p,fill,8):good[quadrant].add((x,y));covered[sect]+=1
   # The stroke is 2.5 backing pixels wide. Native antialiasing can straddle
   # the two central rows, hence a bounded 1.75-pixel geometric band.
   if n:
    distances=[distseg(X,Y,a,b)for a,b in segments];j=min(range(n),key=lambda k:distances[k]);distance=distances[j]
    if min(math.hypot(X-a[0],Y-a[1])for a in vertices)<5:continue
   else:j=int(theta/(2*math.pi/24));distance=abs(r-rad)
   if distance<=1.75:
    band[j].add((x,y))
    if close(p,stroke,30):paint[j].add((x,y))
   # The dashed reference is drawn first, under the shape. For a polygon,
   # test only ring portions outside its stroke/vertex/axis occlusion.
   if n and d< -4 and abs(dx)>3 and abs(dy)>3 and abs(r-rad)<=1.5:
    path=theta*rad;k=int(path/11);phase=path-11*k
    if 1<=phase<=4:
     ring_dashes.setdefault(k,set()).add((x,y))
     if close(p,ring,30):ring_ink.setdefault(k,set()).add((x,y))
 need(all(len(a)>1000 and len(b)>=math.ceil(.94*len(a))and component(b)>=math.ceil(.90*len(a))for a,b in zip(inside,good))and all(n>0 and k>=math.ceil(.92*n)for n,k in zip(sectors,covered)),'source-extent filled interior with connected quadrant and distributed sector support')
 # Every segment/arc carries continuous class-specific stroke ink. Largest
 # component spans a substantial portion of each band's geometry; allowing
 # AA edge pixels is not permission for disconnected single-pixel probes.
 need(all(len(a)>35 and len(b)>=math.ceil(.38*len(a))and component(b)>=math.ceil(.25*len(a))for a,b in zip(band,paint)),'source-extent distributed connected class-specific circumference')
 if n:
  eligible=[k for k,v in ring_dashes.items()if len(v)>=5];need(len(eligible)>=12,'independent visible polygon reference dash roster')
  present=[k for k in eligible if len(ring_ink.get(k,set()))>=3 and component(ring_ink[k])>=3]
  need(len(present)>=math.ceil(.68*len(eligible))if overlay else len(present)<=math.floor(.08*len(eligible)),'source-specific connected optional dashed reference ring')
 return True

def chart_check(full,r,a):
 d=r['detail'];z=d['chart'];need(d==r['afterDetail'] and d['id']=='shape-chart'and d['tag']=='CANVAS'and d['owner'][0]['connected']is True and z['role']=='img'and z['label']=='Static polygon or disk with optional 48 millimetre diameter reference circle'and z['width']==480 and z['height']==336 and z['png'].startswith('data:image/png;base64,'),'actual raw independently owned source shape canvas')
 raw=Image.open(io.BytesIO(base64.b64decode(z['png'].split(',',1)[1],validate=True))).convert('RGB');need(raw.size==(480,336),'exact real source chart backing')
 theme=d['theme'];bg=(232,223,206)if theme=='light'else(48,47,45);fill=tuple(round((2*a+b)/3)for a,b in zip(bg,(185,139,79)));stroke=(128,83,29)if theme=='light'else(239,200,125);dot=(138,101,46)if theme=='light'else(240,217,152)
 shape=a['documentary']['shape'];overlay=a['documentary']['overlay']=='true';need(shape in ('octagon','square','disk')and a['documentary']['overlay']in ('true','false'),'exact independently known source chart controls')
 cx,cy=240,336*.51;radius=336*.35;n={'octagon':8,'square':4,'disk':0}[shape];vertices=[(cx+radius*math.cos(i*2*math.pi/n),cy-radius*math.sin(i*2*math.pi/n))for i in range(n)]if n else []
 def near(x,y,c,rr=2,tol=22):
  X,Y=round(x),round(y);return any(max(abs(p-q)for p,q in zip(raw.getpixel((xx,yy)),c))<=tol for xx in range(max(0,X-rr),min(raw.width,X+rr+1)) for yy in range(max(0,Y-rr),min(raw.height,Y+rr+1)))
 need(all(raw.getpixel(q)==bg for q in ((8,8),(472,8),(8,328),(472,328))),'exact native raw chart paper')
 # Independently derived polygon/disc interior and exterior points; exclude
 # axis and stroke bands. Complete shape cannot be replaced by a tiny patch.
 interior=[];outside=[]
 for i in range(24):
  ang=(i+.37)*2*math.pi/24
  for frac in (.20,.38,.56):
   xx,yy=cx+radius*frac*math.cos(ang),cy+radius*frac*math.sin(ang)
   if abs(xx-cx)>3 and abs(yy-cy)>3:interior.append((xx,yy))
  xx,yy=cx+radius*1.15*math.cos(ang),cy+radius*1.15*math.sin(ang)
  if abs(xx-cx)>3 and abs(yy-cy)>3:outside.append((xx,yy))
 need(sum(near(x,y,fill,0,8)for x,y in interior)>=math.ceil(.94*len(interior))and sum(near(x,y,bg,0,6)for x,y in outside)>=math.ceil(.90*len(outside)),'actual native independent chart area/paper at distributed source coordinates')
 points=[(cx+radius*math.cos(i*2*math.pi/48),cy+radius*math.sin(i*2*math.pi/48))for i in range(48)]if not n else [(x+(X-x)*q,y+(Y-y)*q)for (x,y),(X,Y)in zip(vertices,vertices[1:]+vertices[:1])for q in (.2,.4,.6,.8)]
 need(sum(near(x,y,stroke,2,22)for x,y in points)>=math.ceil(.82*len(points)),'actual complete independently computed source shape stroke')
 if vertices:need(all(near(x,y,dot,2,22)for x,y in vertices),'actual all original source vertex mark pixels')
 if n:
  # Dashed reference ring is visible outside polygon edges away from vertices.
  ring=(113,96,75)if theme=='light'else(217,201,172);samples=[]
  for k in range(math.floor(2*math.pi*radius/11)):
   ang=(11*k+2.5)/radius;dist=min(abs(math.atan2(math.sin(ang-i*2*math.pi/n),math.cos(ang-i*2*math.pi/n)))for i in range(n))
   x,y=cx+radius*math.cos(ang),cy+radius*math.sin(ang)
   if dist>.14 and abs(x-cx)>4 and abs(y-cy)>4:samples.append((x,y))
  need(samples and (sum(near(x,y,ring,1,25)for x,y in samples)>=math.ceil(.60*len(samples)) if overlay else sum(near(x,y,ring,1,25)for x,y in samples)<=math.floor(.08*len(samples))),'exact independent source optional reference ring stroke')
 chart_dense(raw,shape,overlay,theme)
 # Actual native backing must agree with distributed screenshot pixels.
 b=d['rect'];return composite_samples(full,raw,[b[k]for k in ('x','y','width','height')],.80,22,'actual native shape backing to compositor',2)

MODEL_FRACTIONS=(.08,.185,.29,.395,.5,.605,.71,.815,.92)
def model_check(full,r,a,geometry,expected_geometry=None):
 from ray import nearest
 c=r['detail']['camera'];g=geometry
 need(r['geometryStable'] is True and all(g[key]==r['geometryAfter'][key]for key in ('kind','scene','raw','meshes')) and g['kind']==c['kind'] and g['scene']==c['scene']and g['raw']==a['raw']and g['id']==r['geometry'],'exact native source screenshot scene/geometry/current record owner')
 need(r['detail']==r['afterDetail'] and r['beforeCameras'][c['kind']]==c and c['nativeLost']is False,'actual current source geometry before/after native screenshot')
 b=c['rect'];need(all(abs(b[k]-r['detail']['rect'][k])<=1e-6 for k in ('x','y','width','height')),'exact actual screenshot camera CSS rect')
 width=r['clip'][2]-r['clip'][0];height=r['clip'][3]-r['clip'][1];rows=r['modelSamples'];need(len(rows)==81,'complete exact native compositor sampled model lattice')
 matte=(232,223,206)if a['theme']=='light'else(48,47,45);fg=bg=hit=miss=0
 for row,(U,V)in zip(rows,((U,V)for V in MODEL_FRACTIONS for U in MODEL_FRACTIONS)):
  px=math.floor(U*(width-1)+.5);py=math.floor(V*(height-1)+.5);x=r['clip'][0]+px+.5;y=r['clip'][1]+py+.5
  need(row['px']==px and row['py']==py and row['x']==x and row['y']==y and row['owner']=={'tag':'CANVAS','id':c['rendererCanvas'],'connected':True} and tuple(row['rgb'])==full.getpixel((r['clip'][0]+px,r['clip'][1]+py)),'actual source DOM point and exact native compositor RGB')
  q=nearest(c,g,x,y);distance=max(abs(z-v)for z,v in zip(row['rgb'],matte))
  if q is None:miss+=1;bg+=distance<=3
  else:hit+=1;fg+=distance>5
  if 'nativeHit'in row:
   n=row['nativeHit'];need((q is None)==(n is None),'independent actual native ray hit/miss')
   if q is not None:need(all(n[k]==q[k]for k in ('name','uuid','primitive'))and abs(n['distance']-q['distance'])<=2e-7,'exact native and independent nearest model source mesh/primitive')
 need(fg>=2 and bg>=2 and fg>=hit*.60 and bg>=miss*.60,'distributed exact native rendered model silhouette and matte against independent source geometry')
 return {'foreground':fg,'background':bg,'sourceHits':hit,'sourceMisses':miss}

def selftest():
 import copy
 positive=negative=0
 def pos(fn,name):
  nonlocal positive
  fn();positive+=1
 def neg(fn,name):
  nonlocal negative
  try:fn()
  except (AssertionError,KeyError,TypeError,ValueError,IndexError):negative+=1;return
  raise AssertionError('accepted scoped visual adversary '+name)
 paper,ink=PAPER['light'];path=FONT_FILES[('TeX Gyre Schola',400,'normal')];text='ABCD';size=20;fr=ImageFont.truetype(path,size);large=ImageFont.truetype(path,size*64)
 def member_model():
  owner={'x':10,'y':10,'width':180,'height':28};CSS={'font':'TeX Gyre Schola, serif','size':'20px','weight':'400','fontStyle':'normal','color':'rgb(17, 17, 17)','transform':'none','letterSpacing':'-0.5px','textAlign':'justify','textIndent':'0px','direction':'ltr','lineHeight':'25px','padding':['0px']*4,'border':['0px']*4,'display':'block','visibility':'visible','opacity':1}
  chain=[('P','macs-ledger-bounds',[]),('SECTION','',['macs-card']),('DIV','',['macs-grid']),('SECTION','macs-record-desk',['macs-ledger']),('ARTICLE','octo0708',['equipment']),('MAIN','',['wrap']),('BODY','',[]),('HTML','',[])]
  ancestry=[dict(tag=t,id=i,classes=c,path=[1]+[0]*(len(chain)-2-n) if n<len(chain)-1 else [],connected=True)for n,(t,i,c)in enumerate(chain)]
  im=Image.new('RGB',(180,28),paper);dr=ImageDraw.Draw(im);x=10;glyphs=[]
  for n,c in enumerate(text):
   w=large.getlength(c)/64-.5;rect=[x,10,w,25];dr.text((x-10,4),c,font=fr,fill=ink,anchor='lt');glyphs.append(dict(char=c,path=[0],begin=n,end=n+1,rect=rect,styles=CSS,owner=dict(tag='P',id='macs-ledger-bounds',path=ancestry[0]['path'],within=True,connected=True)));x+=w
  args=dict(tag='P',id='macs-ledger-bounds',text=text,rect=owner,theme='light',style=CSS,fonts=[dict(family='TeX Gyre Schola',weight='400',style='normal',status='loaded')],fontReady=True,paper='rgb(245, 241, 230)',viewport=[320,844,1],client=[305,844],ancestry=ancestry,textNodes=[dict(path=[0],text=text,parentTag='P',parentId='macs-ledger-bounds')],members=glyphs,platformFonts=[dict(postScriptName=font_identity(path),isCustomFont=True,glyphCount=4)],systemFont=None,ranges=[[10,10,x-10,25]])
  # Exact typed source root path: HTML [], BODY [1], MAIN [1,0], ...
  r=dict(selector='#macs-ledger-bounds',detail=args,afterDetail=copy.deepcopy(args),clip=[10,10,190,38]);return im,r
 im,r=member_model();pos(lambda:need(role_check(im,r)==4,'pinned complete direct source glyph model'),'complete source glyphs')
 blank=Image.new('RGB',im.size,paper);lone=blank.copy();lone.putpixel((5,10),ink);lone.putpixel((5,11),ink)
 neg(lambda:role_check(lone,r),'two-pixel glyph false accept')
 bad=copy.deepcopy(r)
 for m in bad['detail']['members']:m['rect']=bad['detail']['members'][0]['rect']
 bad['afterDetail']=copy.deepcopy(bad['detail']);neg(lambda:role_check(lone,bad),'four members reuse one exact two-pixel crop')
 for what,mut in [('bad font',lambda d:d['platformFonts'][0].update(postScriptName='foreign')),('unloaded face',lambda d:d['fonts'][0].update(status='unloaded')),('wrong style',lambda d:d['style'].update(fontStyle='italic')),('wrong source owner',lambda d:d['members'][0]['owner'].update(id='fake')),('wrong node path',lambda d:d['members'][0].update(path=[1])),('wrong UTF16 range',lambda d:d['members'][0].update(end=3)),('missing member',lambda d:d['members'].pop()),('wrong source ancestry',lambda d:d['ancestry'][1].update(tag='DIV')),('co-shifted full Range',lambda d:[q['rect'].__setitem__(0,q['rect'][0]+30)for q in d['members']] or d['ranges'][0].__setitem__(0,40))]:
  bad=copy.deepcopy(r);mut(bad['detail']);bad['afterDetail']=copy.deepcopy(bad['detail']);neg(lambda bad=bad:role_check(im,bad),what)
 bad=copy.deepcopy(r);bad['detail']['ranges'][0][0]+=30
 for m in bad['detail']['members']:m['rect'][0]+=30
 bad['afterDetail']=copy.deepcopy(bad['detail']);neg(lambda:role_check(im,bad),'co-shifted entire source role away from actual left anchor')
 bad=copy.deepcopy(r);bad['afterDetail']['text']='forged';neg(lambda:role_check(im,bad),'source screenshot role changed during capture')
 neg(lambda:role_check(blank,r),'erased native text')
 # Source-specific heading fallback: prove actual Futura cmap, exact single
 # platform dot, exact fresh independently resolved bytes, not arbitrary font.
 import tempfile
 with tempfile.TemporaryDirectory() as td:
  td=pathlib.Path(td);fb=system_font('Arial');f=td/'runner-font-arial-fallback.ttf';f.write_bytes(pathlib.Path(fb['path']).read_bytes());headingText='Miltenyi gentleMACS Octo · Documentary exhibit';futura=FONT_FILES[('Futura Book',400,'normal')]
  hd=dict(tag='H1',id='',text=headingText,members=[{'char':c}for c in headingText if not c.isspace()],style=dict(font='"Futura Book", Arial, sans-serif',weight='400',fontStyle='normal',transform='uppercase',opacity=1,visibility='visible',display='block',size='40px',letterSpacing='3.2px'),fontReady=True,systemFont=None,fallbackFont=dict(fb,file=f.name),fonts=[dict(family='Futura Book',weight='400',style='normal',status='loaded')],platformFonts=[dict(postScriptName=font_identity(futura),isCustomFont=True,glyphCount=43),dict(postScriptName=fb['postscript'],isCustomFont=False,glyphCount=1)])
  pos(lambda:need(font_role('h1.pageTitle',hd,320,font_root=td)[2]==str(f),'exact one heading fallback'), 'source Futura title single native fallback')
  for field,val in [('glyphCount',2),('postScriptName','foreign'),('isCustomFont',True)]:
   q=copy.deepcopy(hd);q['platformFonts'][1][field]=val;neg(lambda q=q:font_role('h1.pageTitle',q,320,font_root=td),'unrelated native title fallback '+field)
  for key,val in [('weight','700'),('transform','none'),('letterSpacing','-1px'),('size','54px')]:
   q=copy.deepcopy(hd);q['style'][key]=val;neg(lambda q=q:font_role('h1.pageTitle',q,320,font_root=td),'foreign title typography '+key)
  q=copy.deepcopy(hd);q['fallbackFont']['sha256']='0'*64;neg(lambda:font_role('h1.pageTitle',q,320,font_root=td),'forged platform fallback digest')
  f.write_bytes(b'not native font');neg(lambda:font_role('h1.pageTitle',hd,320,font_root=td),'forged retained platform fallback bytes')
  # Exact geometric two-row center+flanks model, with a fresh known
  # DejaVu face for modeled tests only. Live narrow exception still needs
  # exact independently resolved/retained prior native system font digest.
  dp=subprocess.check_output(['fc-match','-f','%{file}','DejaVu Sans:style=Regular'],text=True,stderr=subprocess.DEVNULL);df=td/'runner-font-system-ui.ttf';df.write_bytes(pathlib.Path(dp).read_bytes());need(font_identity(str(df))=='DejaVuSans','modeled actual font family')
  for theme,(paper2,ink2)in PAPER.items():
   for top in (7,8):
    dot=Image.new('RGB',(5,17),paper2);mix=lambda a:tuple(round(b+a*(i-b))for b,i in zip(paper2,ink2))
    for y in (top,top+1):
     for x,a in ((1,.45),(2,.95),(3,.45)):dot.putpixel((x,y),mix(a))
    test=lambda image:narrow_status_dot(image,(0,0,5,17),'·',str(df),14.24,ink2,paper2)
    pos(lambda:need(test(dot),'exact 2-row status dot'),'scoped modeled status dot '+theme)
    for name,mut in [('missing center',lambda im:im.putpixel((2,top),paper2)),('asymmetric side',lambda im:im.putpixel((1,top),mix(.29))),('wide dot',lambda im:im.putpixel((0,top),ink2)),('foreign magenta',lambda im:im.putpixel((4,top),(255,0,255))),('extra ink',lambda im:im.putpixel((2,3),ink2)),('missing row',lambda im:[im.putpixel((x,top+1),paper2)for x in (1,2,3)])]:
     bad=dot.copy();mut(bad);neg(lambda bad=bad:test(bad),'scoped status dot '+name)
 # Typed layout fixture exactly mirrors source DOM ancestry and required IDs.
 def native_layout(theme):
  rows=[]
  def add(path,tag,id='',classes=(),typ=None,rect=(0,0,305,2200),text=None):
   rows.append(dict(path=list(path),parent=list(path[:-1])if path else None,id=id,tag=tag,classes=list(classes),connected=True,display='block',visibility='visible',overflowX='visible',overflowY='visible',rect=list(rect),client=305,scroll=305,clientHeight=2200,scrollHeight=2200,inputType=typ,text=text));return list(path)
  add([],'HTML');add([0],'HEAD');add([1],'BODY');main=add([1,0],'MAIN',classes=['wrap']);article=add(main+[0],'ARTICLE','octo0708');grid=add(article+[0],'DIV',classes=['dn-grid']);dc=add(grid+[0],'SECTION',classes=['dn-card']);host=add(dc+[0],'DIV',classes=['dn-camera'],rect=(10,10,280,208));add(host+[0],'CANVAS','octo-model',rect=(10,10,280,208));bar=add(dc+[1],'DIV',classes=['dn-bar']);lab=add(bar+[0],'LABEL');add(lab+[0],'SELECT','octo-part',typ='select-one',rect=(12,220,250,30));add(bar+[1],'BUTTON','octo-label',typ='button',rect=(12,250,250,30));add(dc+[2],'P','asset',rect=(12,280,250,30));card=add(grid+[1],'SECTION',classes=['dn-card']);bar2=add(card+[0],'DIV',classes=['dn-bar']);l=add(bar2+[0],'LABEL');add(l+[0],'SELECT','shape',typ='select-one',rect=(12,310,250,30));add(card+[1],'CANVAS','shape-chart',rect=(12,340,250,175));add(card+[2],'P','status',rect=(12,515,250,30));desk=add(article+[1],'SECTION','macs-record-desk');dg=add(desk+[0],'DIV',classes=['macs-grid']);mc=add(dg+[0],'SECTION',classes=['macs-card']);add(mc+[0],'CANVAS','macs-ledger-model',rect=(12,600,250,300));c=add(dg+[1],'SECTION',classes=['macs-card']);fl=add(c+[0],'FIELDSET','macs-ledger-controls')
  for i,k in enumerate(('fixture','group','view')):
   l=add(fl+[i],'LABEL');add(l+[0],'SELECT','macs-ledger-'+k,typ='select-one',rect=(12,920+i*32,250,30))
  add(c+[1],'OUTPUT','macs-ledger-reading',typ='output',rect=(12,1040,250,40));add(c+[2],'P','macs-ledger-bounds',rect=(12,1100,250,60));add(c+[3],'STRONG','macs-ledger-authority',rect=(12,1170,180,30));io=add(c+[4],'DIV',classes=['macs-io']);add(io+[0],'BUTTON','macs-ledger-save',typ='button',rect=(12,1210,250,35));add(io+[1],'BUTTON','macs-ledger-report',typ='button',rect=(12,1250,250,35));l=add(io+[2],'LABEL',rect=(12,1290,260,65),text='Import canonical state');f=add(l+[0],'INPUT','macs-ledger-file',typ='file',rect=(12,1310,260,35))
  return dict(client=305,rootScroll=305,bodyClient=305,bodyScroll=305,viewport=[320,844,1],scroll=[0,0],theme=theme,rows=rows,file=dict(inputPath=f,labelPath=l,input=[12,1310,260,35],label=[12,1290,260,65]))
 L=[native_layout('light'),native_layout('dark')];pos(lambda:layout_checks(L,'narrow_320'),'exact typed source census')
 def mutate(what,fn):
  q=copy.deepcopy(L);fn(q[0]);neg(lambda:layout_checks(q,'narrow_320'),what)
 for what,fn in [('all controls fake DIV',lambda d:[x.update(tag='DIV')for x in d['rows']if x['id']in MANDATORY]),('duplicate octo-model',lambda d:d['rows'].append(copy.deepcopy(next(x for x in d['rows']if x['id']=='octo-model')))),('missing actual root',lambda d:d['rows'].pop(0)),('missing body',lambda d:d['rows'].pop(2)),('missing ancestor',lambda d:d['rows'].pop(next(i for i,x in enumerate(d['rows'])if x['id']=='macs-ledger-controls'))),('wrong input type',lambda d:next(x for x in d['rows']if x['id']=='macs-ledger-file').update(inputType='text')),('wrong label',lambda d:next(x for x in d['rows']if x['path']==d['file']['labelPath']).update(text='not native label')),('fake input path',lambda d:d['file'].update(inputPath=[1,2])),('root overflow',lambda d:d.update(rootScroll=334)),('body overflow only',lambda d:d.update(bodyScroll=334)),('clipped canvas ancestor',lambda d:next(x for x in d['rows']if'dn-camera'in x['classes']).update(overflowY='hidden',rect=[10,10,280,50])),('clipped desk control ancestor',lambda d:next(x for x in d['rows']if x['id']=='macs-ledger-controls').update(overflowX='auto',rect=[0,0,100,2200])),('source file displaced',lambda d:next(x for x in d['rows']if x['id']=='macs-ledger-file').update(rect=[12,1310,400,35])),('source owner disconnected',lambda d:next(x for x in d['rows']if x['id']=='shape-chart').update(connected=False))]:mutate(what,fn)
 # Source image and actual native shape/model silhouettes are separately
 # modeled; these are not a claim of any native/real instrument capture.
 def chart_model(shape='octagon',overlay=True,theme='light'):
  w,h=480,336;bg=(232,223,206)if theme=='light'else(48,47,45);fill=tuple(round((2*a+b)/3)for a,b in zip(bg,(185,139,79)));stroke=(128,83,29)if theme=='light'else(239,200,125);dot=(138,101,46)if theme=='light'else(240,217,152);ring=(113,96,75)if theme=='light'else(217,201,172);S=4;cx,cy=240,336*.51;rad=336*.35
  im=Image.new('RGB',(w*S,h*S),bg);dr=ImageDraw.Draw(im);sz=lambda x:round(x*S);P=lambda q:tuple(sz(v)for v in q);n={'octagon':8,'square':4,'disk':0}[shape]
  dr.line([P((cx-rad-16,cy)),P((cx+rad+16,cy))],fill=(188,176,155)if theme=='light'else(91,86,74),width=S);dr.line([P((cx,cy-rad-15)),P((cx,cy+rad+15))],fill=(188,176,155)if theme=='light'else(91,86,74),width=S)
  box=(*P((cx-rad,cy-rad)),*P((cx+rad,cy+rad)))
  if overlay:
   for k in range(math.ceil(2*math.pi*rad/11)):dr.arc(box,start=math.degrees(k*11/rad),end=math.degrees((k*11+5)/rad),fill=ring,width=2*S)
  if n:
   pts=[P((cx+rad*math.cos(2*math.pi*i/n),cy-rad*math.sin(2*math.pi*i/n)))for i in range(n)];dr.polygon(pts,fill=fill);dr.line(pts+[pts[0]],fill=stroke,width=round(2.5*S))
   for x,y in pts:dr.ellipse((x-3.2*S,y-3.2*S,x+3.2*S,y+3.2*S),fill=dot)
  else:
   dr.ellipse(box,fill=fill);q=1.25*S;dr.ellipse((box[0]-q,box[1]-q,box[2]+q,box[3]+q),outline=stroke,width=round(2.5*S))
  raw=im.resize((480,336),Image.Resampling.LANCZOS);b=io.BytesIO();raw.save(b,format='PNG');chart=dict(width=480,height=336,role='img',label='Static polygon or disk with optional 48 millimetre diameter reference circle',png='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode())
  d=dict(id='shape-chart',tag='CANVAS',owner=[{'connected':True}],chart=chart,theme=theme,rect=dict(x=0,y=0,width=480,height=336));r=dict(detail=d,afterDetail=copy.deepcopy(d));a=dict(documentary=dict(shape=shape,overlay='true'if overlay else'false'))
  return raw,r,a
 for shape in ('octagon','square','disk'):
  for over in (True,False):
   im,r,a=chart_model(shape,over);pos(lambda:chart_check(im,r,a),'modeled full source chart '+shape+str(over))
   b=Image.new('RGB',im.size,(232,223,206));ImageDraw.Draw(b).rectangle((190,140,210,170),fill=(120,83,29));neg(lambda:chart_check(b,r,a),'arbitrary nonblank compositor patch '+shape)
   raw=Image.new('RGB',im.size,(232,223,206));ImageDraw.Draw(raw).rectangle((190,140,210,170),fill=(120,83,29));p=io.BytesIO();raw.save(p,format='PNG');bad=copy.deepcopy(r);bad['detail']['chart']['png']='data:image/png;base64,'+base64.b64encode(p.getvalue()).decode();bad['afterDetail']=copy.deepcopy(bad['detail']);neg(lambda:chart_check(raw,bad,a),'arbitrary nonblank raw shape patch '+shape)
 for shape in ('octagon','square','disk'):
  for over in (True,False):
   im,r,a=chart_model(shape,over,'dark');pos(lambda:chart_check(im,r,a),'modeled dark full source chart '+shape+str(over))
 # Direct distributed mask adversaries: preserve the old isolated probe
 # points/ink but erase the actual filled and circumference extent.
 for shape in ('octagon','square','disk'):
  for over in (True,False):
   im,r,a=chart_model(shape,over);sparse=Image.new('RGB',im.size,(232,223,206));sp=sparse.load();px=im.load();cx,cy=240,336*.51;rad=336*.35
   for i in range(24):
    ang=(i+.37)*2*math.pi/24
    for frac in (.20,.38,.56):
     x,y=round(cx+rad*frac*math.cos(ang)),round(cy+rad*frac*math.sin(ang));sp[x,y]=px[x,y]
   for i in range(48):
    x,y=round(cx+rad*math.cos(i*2*math.pi/48)),round(cy+rad*math.sin(i*2*math.pi/48));sp[x,y]=px[x,y]
   neg(lambda:chart_dense(sparse,shape,over,'light'),'isolated source sample pixels '+shape)
   erased=im.copy();ImageDraw.Draw(erased).rectangle((240,172,360,290),fill=(232,223,206));neg(lambda:chart_dense(erased,shape,over,'light'),'erased fill sector and circumference '+shape)
   moved=Image.new('RGB',im.size,(232,223,206));moved.paste(im,(14,0));neg(lambda:chart_dense(moved,shape,over,'light'),'shifted source shape '+shape)
   if over and shape!='disk':
    no_ring,_,_=chart_model(shape,False);neg(lambda:chart_dense(no_ring,shape,True,'light'),'erased optional reference ring '+shape)
 for name in ('reference-overview.webp','reference-side.webp'):
  src=pathlib.Path('public/equipment/07-08')/name;im=Image.open(src).convert('RGB');d={'tag':'IMG','owner':[{'connected':True,'tag':'IMG','id':''},{'tag':'SECTION','id':'evidence'}],'photo':{'src':'https://example.invalid/equipment/07-08/'+name,'complete':True,'connected':True,'parent':'FIGURE','width':640,'height':400},'rect':{'x':0,'y':0,'width':640,'height':400}};r={'detail':d,'afterDetail':copy.deepcopy(d)}
  pos(lambda:photo_check(im,r),'modeled exact source reference render '+name)
  neg(lambda:photo_check(Image.new('RGB',im.size,(100,100,100)),r),'arbitrary nonblank rectangular image '+name)
  neg(lambda:photo_check(im,r,{'url':'http://127.0.0.1:1234/simulations/equipment/07-08/simulator/'}),'native original image origin mismatch '+name)
 # Model silhouette modeled exact reciprocal simple planar source geometry.
 n=.1;far=10.;A=-(far+n)/(far-n);B=-2*far*n/(far-n);I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];W=I[:];W[14]=1
 cam=dict(kind='documentary',rendererCanvas='octo-model',scene='S',camera='C',nativeLost=False,rect=dict(x=0,y=0,width=200,height=200,right=200,bottom=200),matrix=W,projection=[1,0,0,0,0,1,0,0,0,0,A,-1,0,0,B,0],inverse=[1,0,0,0,0,1,0,0,0,0,0,1/B,0,0,-1,A/B])
 g=dict(kind='documentary',scene='S',raw=None,id=4,meshes=[dict(visible=True,itemSize=3,side=0,matrix=I,inverse=I,position=[-.45,-.45,0,.45,-.45,0,.45,.45,0,-.45,.45,0],index=[0,1,2,0,2,3],name='source',uuid='U')])
 im=Image.new('RGB',(200,200),(232,223,206));ImageDraw.Draw(im).rectangle((55,55,144,144),fill=(180,80,40));d=dict(camera=cam,rect={k:cam['rect'][k]for k in ('x','y','width','height')});r=dict(detail=d,afterDetail=copy.deepcopy(d),beforeCameras={'documentary':cam},geometry=4,geometryStable=True,geometryAfter={key:g[key]for key in ('kind','scene','raw','meshes')},clip=[0,0,200,200]);samples=[]
 for v in MODEL_FRACTIONS:
  for u in MODEL_FRACTIONS:
   x=math.floor(u*199+.5);y=math.floor(v*199+.5);samples.append(dict(px=x,py=y,x=x+.5,y=y+.5,owner={'tag':'CANVAS','id':'octo-model','connected':True},rgb=list(im.getpixel((x,y)))))
 r['modelSamples']=samples;a={'raw':None,'theme':'light'};pos(lambda:model_check(im,r,a,g),'modeled exact reciprocal source silhouette')
 wrong=Image.new('RGB',im.size,(232,223,206));ImageDraw.Draw(wrong).rectangle((20,20,40,40),fill=(180,80,40));bad=copy.deepcopy(r)
 for x in bad['modelSamples']:x['rgb']=list(wrong.getpixel((x['px'],x['py'])))
 neg(lambda:model_check(wrong,bad,a,g),'arbitrary nonblank model patch')
 bad=copy.deepcopy(r);bad['modelSamples'][0]['owner']['id']='foreign';neg(lambda:model_check(im,bad,a,g),'foreign native model pixel owner')
 bad=copy.deepcopy(r);bad['geometryAfter']['meshes'][0]['uuid']='foreign';neg(lambda:model_check(im,bad,a,g),'forged actual post-screenshot mesh owner')
 return {'positive':positive,'negative':negative}
