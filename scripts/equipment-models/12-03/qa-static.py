import json,copy,io,pathlib,tempfile
from PIL import Image
from validate import exact,inventory_identity,route_roster,favicon_roster,rosters,clear,write_one,POISON,STATIC_ROUTES,SOURCE_ROUTES,KEY,H,body,native_events
tests=[]
def good(name,f):
 f();tests.append(name)
def bad(name,f):
 try:f()
 except (AssertionError,KeyError,TypeError,ValueError):tests.append(name);return
 raise AssertionError('adverse accepted: '+name)
def inv():
 return {'case':'normal','external':{'GITHUB_RUN_ID':'42','GITHUB_SHA':'a'*40,'GITHUB_RUN_ATTEMPT':'1','GITHUB_REF':'refs/heads/equipment/qa-12-03-lsm980-lineage-d23ddd','GITHUB_JOB':'capture','RUNNER_NAME':'runner'}}
good('exact first natural inventory',lambda:inventory_identity(inv(),'normal','42','a'*40))
for key,value in [('GITHUB_RUN_ATTEMPT','2'),('GITHUB_REF','refs/heads/main'),('GITHUB_JOB','union'),('GITHUB_RUN_ID','other'),('GITHUB_SHA','other'),('RUNNER_NAME','')]:
 def altered(k=key,v=value):
  z=inv();z['external'][k]=v;inventory_identity(z,'normal','42','a'*40)
 bad('inventory rejects '+key,altered)
good('exact station route roster',lambda:route_roster('normal',STATIC_ROUTES+SOURCE_ROUTES))
bad('omitted original source route',lambda:route_roster('normal',STATIC_ROUTES+SOURCE_ROUTES[:-1]))
bad('arbitrary extra route',lambda:route_roster('normal',STATIC_ROUTES+SOURCE_ROUTES+['/unverified']))
bad('duplicate original history',lambda:route_roster('normal',STATIC_ROUTES+SOURCE_ROUTES+[SOURCE_ROUTES[-1]]))
good('optional pinned favicon',lambda:route_roster('normal',STATIC_ROUTES+SOURCE_ROUTES+['/favicon.ico']))
good('two distinct native navigation loaders',lambda:favicon_roster('lifecycle-origin','/favicon.ico',[{'loader':'first','frame':'f','document':'/equipment-prototypes/12-03/current/'},{'loader':'second','frame':'f','document':'/qa-peer.html'}]))
bad('duplicate same loader rejected',lambda:favicon_roster('lifecycle-origin','/favicon.ico',[{'loader':'same','frame':'f','document':'/equipment-prototypes/12-03/current/'},{'loader':'same','frame':'f','document':'/qa-peer.html'}]))
bad('non-lifecycle favicon double',lambda:favicon_roster('normal','/favicon.ico',[{'loader':'a','frame':'f','document':'/equipment-prototypes/12-03/current/'},{'loader':'b','frame':'f','document':'/qa-peer.html'}]))
assert len(rosters('visual_direct'))==34 and len(rosters('narrow_320'))==24
good('strict roster counts',lambda:None)
def matte():
 return {'at':10,'frame':{'contextLost':False,'canvas':{'hidden':False,'contextId':1},'theme':'light','draw':3,'documentURL':'x','timeOrigin':4},'lastClear':{'defaultFramebuffer':True,'canvasOwner':True,'receiver':True,'returned':True,'lost':False,'id':1,'draw':3,'theme':'light','documentURL':'x','timeOrigin':4,'at':8,'end':9,'mask':16384,'color':[232/255,223/255,206/255,1]}}
good('native light matte modeled',lambda:clear(matte()))
for field,value in [('defaultFramebuffer',False),('canvasOwner',False),('draw',2),('theme','dark'),('id',2),('color',[.1,.2,.3,1]),('mask',0)]:
 def altered(f=field,v=value):
  a=matte();a['lastClear'][f]=v;clear(a)
 bad('matte rejects '+field,altered)

# Isolated mandatory role admission fixtures; no native proof is fabricated.
from validate import prove_role_contract,model_roster,group_schema,TAPS,TEXT_ROLES,raw_roles,prove_served_body,consent_inputs,valid_font,ROOT
from unittest.mock import patch
def pointer_contract():
 gs=[];models=[]
 for name in rosters('pointer'):
  asset,view,probe,kind,action,mode=TAPS[name];fr={'camera':{'id':name}};raw='prior-'+name;post='after-'+name
  gs.append({'name':name,'before':{'raw':raw},'after':{'raw':post},'geometry':name+'-geometry','point':[7,8],'action':action,'mode':mode,'preposition':{'target':'#lsm-model'},'driver':{}})
  models.append({'kind':'science-geometry','name':name+'-geometry','raw':raw,'theme':'light','asset':asset,'view':view,'geometry':{'frame':fr},'plot':{},'profile':[],'audit':{'raw':raw,'dom':{'theme':'light'}},'probe':{'request':{'asset':asset,'frame':fr,'name':probe,'kind':kind},'derived':{'point':[7,8]},'native':{'point':[7,8]}}})
  models.append({'kind':'raw','name':name,'raw':post})
 return gs,models
good('mandatory all eleven pointer roles and twenty-two ordered model rows',lambda:prove_role_contract('pointer',*pointer_contract()))
bad('name-only pointer roles and zero models refused',lambda:prove_role_contract('pointer',[{'name':n}for n in rosters('pointer')],[]))
def alter_pointer(target,what,value):
 gs,m=pointer_contract();g=next(x for x in gs if x['name']==target);model=next(x for x in m if x['name']==target+'-geometry')
 if what in ('action','mode','geometry','point'):g[what]=value
 elif what in ('asset','view'):model[what]=value
 elif what in ('name','kind'):model['probe']['request'][what]=value
 elif what=='raw':next(x for x in m if x['name']==target)['raw']=value
 elif what=='missing':del g[value]
 prove_role_contract('pointer',gs,m)
for label,target,what,value in [
 ('owned cycle omitted action','owned-cycle','missing','action'),('touch cannot self elect passive','touch-cycle','action',False),('pen cannot self elect mouse','pen-cycle','mode','left'),('rear cannot self elect nearest','rear-occluder','kind','nearest'),('historical slide wrong source','historical-passive','asset','direct'),('historical keypad wrong probe','historical-keypad','name','large_active_tabletop'),('table wrong camera','passive-table','view','display'),('right pan reuses owned geometry','right-pan','geometry','owned-cycle-geometry'),('chord wrong pointer point','chord','point',[2,2]),('wheel forged raw model','wheel','raw','foreign')]:
 bad(label,lambda t=target,w=what,v=value:alter_pointer(t,w,v))
bad('pointer missing one geometry row',lambda:prove_role_contract('pointer',pointer_contract()[0],pointer_contract()[1][1:]))
def visual_contract():
 vals={'grid':'g','plane':'p','fixed':'f','cross':'c','width-x':'wx','width-y':'wy','width-z':'wz','revision':'r','plot-caption':'plot caption'}
 text={'head':'12-03 · MICROSCOPY · DOCUMENTARY SIDE-PORT SYSTEM ZEISS LSM 980 Airyscan 2 and the inverted microscope assembly. Inspect the original source, the detailed historical instrument and the registered cross-sections of a separate analytic intensity phantom.','scope':'* Inert analytic field only. No live laser, fluorescence sample, acquired image, measured PSF, biological result, device calibration, optical prescription, proprietary Airyscan reconstruction, clinical claim or physical instrument operation. No headset test is implied.','records':'Exact virtual record Export journal Measurement JSON Plane CSV Plane PNG','plot':'plot caption','profile':'X µm','data':'Registered sample grid g Current plane and track p Fixed coordinate f Shared XYZ point c Center-line X width* wx Center-line Y width* wy Center-line Z width* wz Measurement revision r'}
 gs=[];models=[]
 for name in rosters('visual_direct'):
  theme=name.split('-')[1];a={'raw':None,'dom':{'theme':theme,'values':vals}}
  if name.startswith('theme-'):
   before=copy.deepcopy(a);before['dom']['theme']='light';gs.append({'name':name,'before':before,'after':a,'preposition':{'target':'#theme'},'changed':theme!='light'})
  elif name.startswith('visual-'):
   label=name[7:];_,asset,*rest=label.split('-');view=rest[0]if rest else 'phantom';gs.append({'name':name,'model':label,'shot':{'file':'images/'+label+'.png'},'preposition':{'target':'#lsm-model'}})
   models.append({'kind':'science-geometry','name':label,'raw':None,'theme':theme,'asset':asset,'view':view,'geometry':{},'plot':{},'profile':[{'tag':'text','text':'X µm'}],'audit':a})
  else:
   role=name.split('-')[-1];sel,tag,ident,cls=TEXT_ROLES[role];rect=[1,2,3,4]
   owner={'selector':sel,'matches':True,'unique':True,'owner':True,'connected':True,'tag':tag,'id':ident,'classes':[cls]if cls else [],'inData':role in ('data','records','profile','plot')}
   gs.append({'name':name,'audit':a,'measurement':{'role':owner,'rect':rect,'text':text[role]},'shot':{'file':'images/'+theme+'-text-'+role+'.png'},'preposition':{'target':sel,'rect':rect}})
 return gs,models
good('visual group model and unique image roles exact',lambda:prove_role_contract('visual_direct',*visual_contract()))
def alter_visual(name,kind,value):
 gs,m=visual_contract();g=next(x for x in gs if x['name']==name)
 if kind=='model':g['model']=value
 elif kind=='file':g['shot']['file']=value
 elif kind in ('theme','asset','view'):next(x for x in m if x['name']==g['model'])[kind]=value
 elif kind=='selector':g['measurement']['role']['selector']=value
 elif kind=='owner':g['measurement']['role']['owner']=value
 elif kind=='id':g['measurement']['role']['id']=value
 elif kind=='text':g['measurement']['text']=value
 elif kind=='rect':g['measurement']['rect']=value
 prove_role_contract('visual_direct',gs,m)
for label,name,kind,value in [
 ('visual duplicate model link refused','visual-light-direct-front','model','light-direct-whole'),('visual duplicate screenshot link refused','visual-light-direct-front','file','images/light-direct-whole.png'),('visual wrong theme','visual-light-direct-front','theme','dark'),('visual wrong source asset','visual-light-direct-front','asset','history'),('visual wrong fixed view','visual-light-direct-front','view','rear'),('text reused screenshot','text-light-data','file','images/light-text-head.png'),('text wrong selector','text-light-data','selector','main .head'),('text foreign DOM owner','text-light-profile','owner',False),('text wrong actual element','text-light-plot','id','scope-footer'),('text unrelated label','text-light-scope','text','other'),('text wrong actual element rect','text-light-records','rect',[2,2,3,4])]:
 bad(label,lambda n=name,k=kind,v=value:alter_visual(n,k,v))
for label,target in POISON.items():
 raw=(ROOT/'public'/target[1:]).read_bytes();changed=bytes([raw[0]^1])+raw[1:];ref={'bytes':len(raw),'sha256':H(raw),'sourceBytes':len(raw),'sourceSHA':H(raw)}
 good('exact native poison admitted '+label,lambda l=label,t=target,b=changed,r=ref:prove_served_body(l,t,b,r))
 bad('unmutated poison refused '+label,lambda l=label,t=target,b=raw,r=ref:prove_served_body(l,t,b,r))
 bad('wrong label mutation refused '+label,lambda t=target,b=changed,r=ref:prove_served_body('verified-reopen',t,b,r))
 bad('extra byte mutation refused '+label,lambda l=label,t=target,b=changed[:-1]+bytes([changed[-1]^1]),r=ref:prove_served_body(l,t,b,r))
def consent_fixture():
 good=b'{"fixture":"role-only"}';g={'make-good':{'after':{'raw':good.decode()}}};payloads={}
 for i,b in enumerate([b'\xef\xbb\xbf'+good,b'\xc3\x28',good+b' ',b'{}',b' '*131073]):
  name='bad-'+str(i)+'.dat';p='inputs/'+name;payloads[p]=b;g['invalid-'+str(i)]={'input':{'name':name,'file':p}}
 for name in ('cancel','escape','affirm','identical'):
  p='inputs/'+name+'.json';payloads[p]=good;g[name]={'input':{'name':name+'.json','file':p}}
 return g,payloads
def check_consent(change=None):
 g,b=consent_fixture()
 if change:b[change]=b'wrong'
 with patch('validate.body',side_effect=lambda p,r:b[r['file']]):consent_inputs(pathlib.Path('.'),g)
good('all nine selected file payload identities exact',check_consent)
bad('invalid file role substituted',lambda:check_consent('inputs/bad-0.dat'))
bad('affirm file role substituted',lambda:check_consent('inputs/affirm.json'))
good('exact canonical source CSS families admitted',lambda:all(valid_font(x)for x in ['"BTS Gothic", sans-serif','BTS Century, serif','BTS Condensed, serif'])or (_ for _ in ()).throw(AssertionError()))
good('invented family and fallback refused',lambda:not any(valid_font(x)for x in ['"Not BTS Gothic", sans-serif','BTS Gothic Fake, sans-serif','BTS Gothic, serif','Arial, sans-serif'])or (_ for _ in ()).throw(AssertionError()))


# The approved role order is first light, then dark. The first may be a
# genuine no-op or a dark-to-light change; the latter must start light.
def theme_fixture(name,before,after,changed):
 return {'name':name,'before':{'raw':None,'dom':{'theme':before}},'after':{'raw':None,'dom':{'theme':after}},'changed':changed,'preposition':{'target':'#theme'}}
from validate import theme_transition
good('valid actual light to dark role requires change',lambda:theme_transition(theme_fixture('theme-dark','light','dark',True),'light'))
good('valid initial dark to light role requires change',lambda:theme_transition(theme_fixture('theme-light','dark','light',True)))
good('valid initial light no-op does not demand click',lambda:theme_transition(theme_fixture('theme-light','light','light',False)) is False or (_ for _ in ()).throw(AssertionError()))
bad('material dark transition cannot self elect no-op',lambda:theme_transition(theme_fixture('theme-dark','light','dark',False),'light'))
bad('unchanged light cannot self elect change',lambda:theme_transition(theme_fixture('theme-light','light','light',True)))
bad('dark role cannot start dark after ordered light role',lambda:theme_transition(theme_fixture('theme-dark','dark','dark',False),'light'))
bad('invalid theme before cannot be admitted',lambda:theme_transition(theme_fixture('theme-light','unknown','light',True)))
def role_false_flag():
 gs,models=visual_contract();next(q for q in gs if q['name']=='theme-dark')['changed']=False;prove_role_contract('visual_direct',gs,models)
bad('full visual role contract refuses false dark transition flag',role_false_flag)

# Exact native focus and responsive glyph-role controls; no modeled
# transport is promoted to actual evidence.
from validate import descendant_focus_proof,forensic_exact,responsive_font,profile_rows
def focus_fixture():
 before={'active':{'tag':'BUTTON','id':'','view':'display','asset':None,'owner':True,'connected':True,'canvas':False}}
 after={'active':{'tag':'BODY','id':'','view':None,'asset':None,'owner':True,'connected':True,'canvas':False}}
 d={'at':10,'targetWindow':False};u={'at':14,'targetWindow':False}
 blur={'type':'blur','at':12,'trusted':True,'target':'','tag':'BUTTON','view':'display','owner':True,'currentWindow':True,'pathStart':True,'pathDocument':True,'pathWindow':True,'targetWindow':False,'canvas':False,'document':False,'root':False}
 return before,after,[blur],d,u
good('native owned descendant display blur admitted',lambda:descendant_focus_proof(*focus_fixture()))
def wrong_focus(field,value):
 a,b,rows,d,u=focus_fixture();rows[0][field]=value;descendant_focus_proof(a,b,rows,d,u)
for field,value in [('targetWindow',True),('view','whole'),('trusted',False),('at',15),('pathDocument',False),('owner',False)]:
 bad('descendant blur rejects '+field,lambda f=field,v=value:wrong_focus(f,v))
def missing_focus():
 a,b,rows,d,u=focus_fixture();descendant_focus_proof(a,b,[],d,u)
bad('native descendant blur cannot be omitted',missing_focus)
def false_focus_before():
 a,b,rows,d,u=focus_fixture();a['active']['view']='whole';descendant_focus_proof(a,b,rows,d,u)
bad('native source tap requires actual prior focused display',false_focus_before)
raw='foreign'+chr(0)+chr(0xd800);exact_forensic=raw.encode('utf-16le','surrogatepass')
good('exact lone surrogate and NUL forensic export admitted',lambda:forensic_exact(raw,exact_forensic))
bad('Playwright replacement character refused',lambda:forensic_exact(raw[:-1]+chr(0xfffd),exact_forensic))
bad('forensic byte loss refused',lambda:forensic_exact(raw,exact_forensic[:-2]))
bad('forensic replacement bytes refused',lambda:forensic_exact(raw,(raw[:-1]+chr(0xfffd)).encode('utf-16le')))
bad('forensic wrong endian refused',lambda:forensic_exact(raw,raw.encode('utf-16be','surrogatepass')))
good('exact narrow source profile typography admitted',lambda:responsive_font('text-light-profile',{'weight':'700','size':'30px','font':'"BTS Gothic", sans-serif'},320))
good('exact desktop source profile typography admitted',lambda:responsive_font('text-light-profile',{'weight':'700','size':'18px','font':'BTS Gothic, sans-serif'},1600))
good('exact source footer typography admitted',lambda:responsive_font('text-light-scope',{'weight':'700','size':'18px','font':'"BTS Century", serif'},320))
bad('old 14px narrow profile refused',lambda:responsive_font('text-light-profile',{'weight':'700','size':'14px','font':'BTS Gothic, sans-serif'},320))
bad('thin 30px narrow profile refused',lambda:responsive_font('text-light-profile',{'weight':'400','size':'30px','font':'BTS Gothic, sans-serif'},320))
bad('old 16px footer refused',lambda:responsive_font('text-light-scope',{'weight':'700','size':'16px','font':'BTS Century, serif'},320))
def rows_fixture():
 names=['X µm','-2.00','2.00','Y µm','-2.16','2.16','Z µm','-3.00','3.00']
 rows=[{'ordinal':i,'tag':'text','parent':True,'owner':True,'connected':True,'text':v,'font':'BTS Gothic, sans-serif','size':'30px','weight':'700','rect':[10+(i%3)*80,10+(i//3)*25,40,15]}for i,v in enumerate(names)]
 return {'name':'text-dark-profile','measurement':{'rows':rows,'text':''.join(names),'rect':[0,0,300,100],'viewport':[320,844]}}
good('all nine exact native profile label roles separated',lambda:profile_rows(rows_fixture()))
def row_change(i,field,v):
 q=rows_fixture();q['measurement']['rows'][i][field]=v;profile_rows(q)
bad('overlapping profile labels refused',lambda:row_change(1,'rect',[20,12,40,15]))
bad('source profile row outside SVG refused',lambda:row_change(2,'rect',[291,10,40,15]))
bad('source profile foreign label refused',lambda:row_change(2,'text','3.00'))
bad('source profile foreign DOM owner refused',lambda:row_change(2,'owner',False))
bad('source profile duplicate ordinal refused',lambda:row_change(2,'ordinal',1))


from validate import prior_actual_guard,lineage_guard,FIRST_RED,SECOND_RED,PRIOR_JOB_ROWS,ORIGINAL_QA_PATHS,RUNNER_MODS,SOURCE_CORRECTIONS,QA_MODS,THIRD_RED,THIRD_JOB_ROWS,LCD_MODS,FOURTH_RED,FOURTH_JOB_ROWS,LINEAGE_MODS
def red_fixture():
 keys=('id','head_sha','head_branch','event','run_attempt','status','conclusion')
 return dict(zip(keys,FIRST_RED)),{'total_count':0,'jobs':[]},dict(zip(keys,SECOND_RED)),{'total_count':13,'jobs':[{'name':n,'id':i,'status':s,'conclusion':c,'steps':[{'name':f,'conclusion':'failure'}]if f else []}for n,i,s,c,f in PRIOR_JOB_ROWS]},dict(zip(keys,THIRD_RED)),{'total_count':13,'jobs':[{'name':n,'id':i,'status':s,'conclusion':c,'steps':[{'name':f,'conclusion':'failure'}]if f else []}for n,i,s,c,f in THIRD_JOB_ROWS]},dict(zip(keys,FOURTH_RED)),{'total_count':13,'jobs':[{'name':n,'id':i,'status':s,'conclusion':c,'steps':[{'name':f,'conclusion':'failure'}]if f else []}for n,i,s,c,f in FOURTH_JOB_ROWS]}
good('exact actual first no-job RED and second 13-job RED lineage admitted',lambda:prior_actual_guard(*red_fixture()))
def red_mutation(w,k,v):
 a,b,c,d,e,f,g,h=red_fixture();target=[a,b,c,d,e,f,g,h][w];target[k]=v;prior_actual_guard(a,b,c,d,e,f,g,h)
for w,k,v in [(1,'total_count',1),(2,'head_sha','bad'),(2,'run_attempt',2),(2,'conclusion','success'),(3,'total_count',12)]:
 bad('prior RED rejects '+str(w)+' '+k,lambda w=w,k=k,v=v:red_mutation(w,k,v))
def red_job_mutation(field,value):
 a,b,c,d,e,f,g,h=red_fixture();d['jobs'][0][field]=value;prior_actual_guard(a,b,c,d,e,f,g,h)
bad('prior RED wrong native job id refused',lambda:red_job_mutation('id',0))
bad('prior RED wrong job conclusion refused',lambda:red_job_mutation('conclusion','cancelled'))
bad('prior RED wrong first failure gate refused',lambda:red_job_mutation('steps',[{'name':'wrong','conclusion':'failure'}]))
def lineage_fixture():
 return {'base':'297db965b87f77216791451dea6f39d837d3f4d6','originalSource':'b3c8586be67780bf10bd39a4e08d7b62cf6dc762','originalSourceTree':'c67bdb6be2980f5c34290524a105867660b4ee3a','firstActual':'a99f5485c420e9197632ac6091f317206ae98291','firstActualTree':'f6f6c45ce92afd881bb91b0e20703afdddf11d81','firstActualRun':52960489739,'priorActual':'7565345d9f492e5c8679cf70e3e87fcddba48f85','priorActualTree':'a4c06f304a03cf7df7faf702089b58442fbff155','priorActualRun':52994017812,'source':'b'*40,'sourceTree':'fc105e85379252864ea629716d5fff0aeece0500','qa':'a'*40,'baseLeaves':9589,'originalSourceLeaves':9600,'firstActualQALeaves':9610,'priorActualQALeaves':9610,'sourceLeaves':9610,'qaLeaves':9610,'qaPaths':ORIGINAL_QA_PATHS,'runnerMods':RUNNER_MODS,'sourceCorrections':SOURCE_CORRECTIONS,'qaMods':QA_MODS,'thirdActual':THIRD_RED[1],'thirdActualTree':'02bb04454295837bfc437eb4b00c2b4b6c3cf5d1','thirdActualRun':THIRD_RED[0],'thirdActualLeaves':9610,'lcdMods':LCD_MODS,'fourthActual':FOURTH_RED[1],'fourthActualTree':'87b88cdd7be2246cce00173dcbfab8eb51b7b681','fourthActualRun':FOURTH_RED[0],'fourthActualLeaves':9610,'lineageMods':LINEAGE_MODS}
good('source correction and QA successor exact separate lineage admitted',lambda:lineage_guard(lineage_fixture(),'a'*40))
def line_mutation(k,v):
 x=lineage_fixture();x[k]=v;lineage_guard(x,'a'*40)
bad('incorrect corrective source tree refused',lambda:line_mutation('sourceTree','0'*40))
bad('prior actual cannot be omitted',lambda:line_mutation('priorActual','0'*40))
bad('source correction paths cannot be omitted',lambda:line_mutation('sourceCorrections',SOURCE_CORRECTIONS[:-1]))
bad('QA scope cannot be omitted',lambda:line_mutation('qaMods',QA_MODS[:-1]))

from validate import profile_lcd_period
from PIL import Image
def lcd_fixture():
 g=rows_fixture();g['name']='text-light-profile';m=g['measurement'];m['role']={'selector':'#profiles','matches':True,'unique':True,'owner':True,'connected':True,'tag':'svg','id':'profiles','classes':[],'inData':True};m['rect']=[10,360.265625,285,123.5]
 m['rows'][1]['rect']=[53.43077087402344,391.85601806640625,33.479881286621094,15]
 z={'text':'.','rect':[67.14951864389272,392.8560093366183,3.9218748697867767,13.999999677217943],'color':'rgb(37, 37, 34)','font':'"BTS Gothic", sans-serif','size':'30px','weight':'700','opacity':'1','parent':'text','disabled':False,'backdrop':'rgb(231, 223, 207)','ctm':[0.4673076923076923,0,0,0.4673076923076923,12.307692307692294,361.265625]}
 im=Image.new('RGB',(5,15),(231,223,207))
 for x in (2,3):
  for y in (10,11):im.putpixel((x,y),(110,100,95))
 return g,z,5,im,(37,37,34),70,320
good('narrow native profile decimal LCD dot shape accepted',lambda:profile_lcd_period(*lcd_fixture())or (_ for _ in ()).throw(AssertionError()))
def reject_lcd(kind):
 a=list(lcd_fixture());g,z,ordinal,im,ink,contrast,width=a
 if kind=='blank':a[3]=Image.new('RGB',(5,15),(231,223,207))
 elif kind=='neighbor':a[3]=Image.new('RGB',(5,15),(231,223,207));[a[3].putpixel((0,y),(110,100,95))for y in (2,3,4,5,6,7,8,9,10,11)]
 elif kind in ('far left edge','vertical stripe','horizontal stripe','faint centered plus unrelated edge'):
  a[3]=Image.new('RGB',(5,15),(231,223,207))
  points={'far left edge':[(x,y)for x in (0,1)for y in (9,10)],'vertical stripe':[(2,9),(2,10)],'horizontal stripe':[(1,10),(2,10)],'faint centered plus unrelated edge':[(x,y)for x in (1,2)for y in (9,10)]}[kind]
  for point in points:a[3].putpixel(point,(169,163,152)if kind=='faint centered plus unrelated edge'else(95,93,86))
  if kind=='faint centered plus unrelated edge':a[3].putpixel((4,8),(95,93,86))
 elif kind=='wrong font':z['font']='Arial'
 elif kind=='wrong CTM':z['ctm'][0]=.5
 elif kind=='wrong owner':g['measurement']['role']['owner']=False
 elif kind=='wrong ordinal':a[2]=0
 elif kind=='wrong width':a[-1]=390
 elif kind=='wrong glyph':z['text']='2'
 elif kind=='wrong palette':z['backdrop']='rgb(0, 0, 0)'
 elif kind=='wrong contrast':a[-2]=0
 assert profile_lcd_period(*a)
for kind in ('blank','neighbor','far left edge','vertical stripe','horizontal stripe','faint centered plus unrelated edge','wrong font','wrong CTM','wrong owner','wrong ordinal','wrong width','wrong glyph','wrong palette','wrong contrast'):bad('LCD decimal refuses '+kind,lambda k=kind:reject_lcd(k))
good('exact third actual RED and all twelve green captures preserved',lambda:prior_actual_guard(*red_fixture()))
bad('third actual cannot be relabeled green',lambda:red_mutation(4,'conclusion','success'))
bad('third actual 13-job roster cannot be truncated',lambda:red_mutation(5,'total_count',12))
bad('third actual tree cannot be replaced',lambda:line_mutation('thirdActualTree','0'*40))
bad('LCD scope cannot be omitted',lambda:line_mutation('lcdMods',LCD_MODS[:-1]))
good('fourth early lineage RED retains all thirteen failed jobs',lambda:prior_actual_guard(*red_fixture()))
bad('fourth RED cannot be relabeled green',lambda:red_mutation(6,'conclusion','success'))
bad('fourth RED cannot be omitted',lambda:red_mutation(7,'total_count',12))
def fourth_job_mutation(field,value):
 a,b,c,d,e,f,g,h=red_fixture();h['jobs'][0][field]=value;prior_actual_guard(a,b,c,d,e,f,g,h)
bad('fourth early lineage failure cannot be relabeled browser failure',lambda:fourth_job_mutation('steps',[{'name':'Actual native headful Chromium capture','conclusion':'failure'}]))
bad('fourth job cannot change exact ID',lambda:fourth_job_mutation('id',0))
bad('fourth actual tree cannot be replaced',lambda:line_mutation('fourthActualTree','0'*40))
bad('lineage scope cannot be omitted',lambda:line_mutation('lineageMods',LINEAGE_MODS[:-1]))
print(json.dumps({'mode':'strict modeled evidence verifier controls, no native browser','tests':tests},indent=2))
