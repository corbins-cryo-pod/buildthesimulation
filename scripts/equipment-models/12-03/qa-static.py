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
 return {'case':'normal','external':{'GITHUB_RUN_ID':'42','GITHUB_SHA':'a'*40,'GITHUB_RUN_ATTEMPT':'1','GITHUB_REF':'refs/heads/equipment/qa-12-03-lsm980-runner-env-a99f54','GITHUB_JOB':'capture','RUNNER_NAME':'runner'}}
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

print(json.dumps({'mode':'strict modeled evidence verifier controls, no native browser','tests':tests},indent=2))
