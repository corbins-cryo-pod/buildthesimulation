"""Exact prospective native one-pixel alignment; never a visibility tolerance."""
import math
# Exact pinned Three r182 Color.getRGB(...,SRGBColorSpace) -> native float32.
MATTE={'light':[0.9098052978515625,0.8745116591453552,0.8078458905220032,1],'dark':[0.18824100494384766,0.184319406747818,0.17647621035575867,1]}
ALLOWED={'#v12-host','#v12-model','#v12-left','#v12-right','#scope-footer','#rights-footer','.records'}
KEY='bts.12-01.inert-stereo-journal.v1'
def finite(x):return type(x)in(int,float)and math.isfinite(x)and x>=0
def typed(a,b):
 if type(a)is not type(b):return False
 if type(a)is dict:return set(a)==set(b)and all(typed(a[k],b[k])for k in a)
 if type(a)is list:return len(a)==len(b)and all(typed(x,y)for x,y in zip(a,b))
 return a==b
def spill(selector,box,v):
 if selector not in ALLOWED or box is None:return False
 return set(box)=={'x','y','width','height'}and set(v)=={'width','height','client','dpr','scrollX','scrollY'}and all(finite(x)for x in [*box.values(),*v.values()]) and v['dpr']==1 and v['scrollX']==0 and 0<v['client']<=v['width'] and 0<box['width'] and 0<box['height']<=v['height'] and box['y']>=0 and box['x']+box['width']<=v['client'] and 0<box['y']+box['height']-v['height']<=1
SCROLL_JS=r"""async(selector)=>{
 const q=window.__v12QA,key='bts.12-01.inert-stereo-journal.v1',node=document.querySelector(selector),canvas=document.getElementById('v12-model'),station=document.getElementById('v12-custody');
 const snap=async()=>{const locks=await navigator.locks.query(),pick=rows=>rows.filter(z=>z.name===key).map(z=>({name:z.name,mode:z.mode,clientId:z.clientId})),b=node.getBoundingClientRect(),scope=q.scrollScope();
 return q.safe({url:location.href,timeOrigin:performance.timeOrigin,top:window===top,box:{x:b.x,y:b.y,width:b.width,height:b.height},viewport:{width:innerWidth,height:innerHeight,client:document.documentElement.clientWidth,dpr:devicePixelRatio,scrollX,scrollY},
 owner:{selector,unique:document.querySelectorAll(selector).length===1,current:document.querySelector(selector)===node,ownerDocument:node.ownerDocument===document,connected:node.isConnected,sameCanvas:canvas===document.getElementById('v12-model'),canvasOwner:canvas.ownerDocument===document,sameStation:station===document.getElementById('v12-custody'),stationOwner:station.ownerDocument===document,rootScrollOwner:document.scrollingElement===document.documentElement},
 raw:q.raw(),locks:{held:pick(locks.held),pending:pick(locks.pending)},...scope})};
 const before=await snap(),from=[scrollX,scrollY],requested=[scrollX,scrollY+1],native=window.scrollTo,NativePromise=window.Promise,then=NativePromise.prototype.then,proto=NativePromise.prototype,nativeFunction=Function.prototype.toString.call(native),intrinsicThen=Function.prototype.toString.call(then),events=[],watch=e=>events.push({isTrusted:e.isTrusted,targetDocument:e.target===document,targetWindow:e.target===window,currentWindow:e.currentTarget===window,documentId:performance.timeOrigin,scroll:[scrollX,scrollY],at:performance.now()});
 const b=before.box,v=before.viewport;
 if(!before.owner.unique||!before.owner.current||!before.owner.ownerDocument||from[0]!==0||v.dpr!==1||!(b.x>=0&&b.y>=0&&b.width>0&&b.height>0&&b.x+b.width<=v.client&&b.height<=v.height&&0<b.y+b.height-v.height&&b.y+b.height-v.height<=1))throw Error('Exact scoped native one-pixel bottom spill absent');
 window.addEventListener('scroll',watch,true);
 try{
  const issuedAt=performance.now(),result=Reflect.apply(native,window,[{left:requested[0],top:requested[1],behavior:'instant'}]),returnedAt=performance.now();
  const observation={type:typeof result,sameRealmPrototype:result!==null&&typeof result==='object'&&Object.getPrototypeOf(result)===proto,instanceOf:result instanceof NativePromise,intrinsicThen,brandAccepted:false,outcome:'unsupported',fulfilledAt:null,fulfilled:null};
  const frames=new NativePromise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const settlement=new NativePromise(done=>{if(!observation.sameRealmPrototype||!observation.instanceOf){done();return}
   try{Reflect.apply(then,result,[value=>{observation.outcome='fulfilled';observation.fulfilledAt=performance.now();try{const type=typeof value,obj=value!==null&&type==='object',keys=obj?Reflect.ownKeys(value):[],plain=obj&&Object.getPrototypeOf(value)===Object.prototype,desc=obj?Object.getOwnPropertyDescriptor(value,'interrupted'):undefined,data=!!desc&&Object.hasOwn(desc,'value'),v=data?desc.value:undefined;observation.fulfilled={type,plain,keys:keys.map(k=>typeof k==='string'?k:null),data,valueType:typeof v,value:typeof v==='boolean'?v:null,writable:data?desc.writable:null,enumerable:data?desc.enumerable:null,configurable:data?desc.configurable:null}}catch{observation.outcome='invalid-fulfillment'}finally{done()}},()=>{observation.outcome='rejected';done()}]);observation.brandAccepted=true}catch{observation.outcome='brand-rejected';done()}
  });
  await frames;await settlement;
  const action={documentId:performance.timeOrigin,url:location.href,top:window===top,from,requested,to:[scrollX,scrollY],nativeFunction,returnObservation:observation,issuedAt,returnedAt,settledAt:performance.now(),events};
  return q.safe({before,action:{...action,events:[...events]},after:await snap()});
 }finally{window.removeEventListener('scroll',watch,true)}
}"""
def check_scope(z,identity):
 fields={'at','reads','writes','draws','leases','nativeLost','source','frame'}
 assert all(k in z for k in fields)and finite(z['at'])and type(z['reads'])is type(z['draws'])is int and z['reads']>=0 and z['draws']>=0 and type(z['writes'])is type(z['leases'])is list
 d=z['source'];assert d['authority']in ['true','false']and d['graphics']in ['true','false'] and type(d['dialog'])is bool and d['theme']in ['light','dark']
 assert d['authority']=='true' if d['graphics']=='true' else d['authority']=='false'
 if d['authority']=='true':
  assert d['phase']in ['ready','sealed']and d['graphics']=='true'and z['nativeLost']is False and d['canvas']['hidden']is False and d['canvas']['ready']=='true'and d['asset']in ['direct','history']and type(d['view'])is str
  f=z['frame'];assert type(f)is dict and all(type(f[k])is str and bool(f[k])for k in ['sceneUUID','cameraUUID','sourceRoot','direct','history'])and len({f[k]for k in ['sceneUUID','cameraUUID','sourceRoot','direct','history']})==5
  assert f['documentURL']==identity['url']and typed(f['timeOrigin'],identity['timeOrigin'])and f['theme']==d['theme']and f['asset']==d['asset']and f['view']==d['view']and f['authority']=='true'and f['phase']==d['phase']
  assert all(type(f[k])is int and f[k]>=0 for k in ['ordinal','reads','writes','drawBefore','drawAfter'])and f['ordinal']>0 and f['drawBefore']<f['drawAfter']==z['draws']and f['reads']<=z['reads']and f['writes']==len(z['writes'])and finite(f['startedAt'])and finite(f['returnedAt'])and f['startedAt']<=f['returnedAt']<=z['at']
  m=f['matte'];palette={'light':'#e8dfce','dark':'#302f2d'}[f['theme']];rgba=MATTE[f['theme']];assert type(m)is dict and set(m)=={'drawOrdinal','at','method','sameContext','theme','palette','rgba'} and m['sameContext']is True and type(m['drawOrdinal'])is int and m['drawOrdinal']==f['drawBefore']+1 and finite(m['at']) and f['startedAt']<=m['at']<=f['returnedAt'] and m['theme']==f['theme'] and m['palette']==palette and m['method']=='drawElements' and typed(m['rgba'],rgba)
 else:
  assert d['phase']=='unknown'and d['graphics']=='false'and z['frame']is None and d['asset']is d['view']is None and d['canvas']['hidden'] is True and d['canvas']['ready']is None and d['dialog']is False and all(v=='—'for v in d['values'].values())
  assert z['nativeLost']is None or type(z['nativeLost'])is bool
 return d['authority']
def scope_chain(a,b,identity):
 phase=check_scope(a,identity);assert check_scope(b,identity)==phase and a['at']<=b['at'] and typed(a['writes'],b['writes']) and typed(a['leases'],b['leases']) and typed(a['source'],b['source']) and a['nativeLost'] is b['nativeLost'] and a['reads']<=b['reads'] and a['draws']<=b['draws']
 if phase=='true':
  x,y=a['frame'],b['frame'];assert all(typed(x[k],y[k])for k in ['documentURL','timeOrigin','sceneUUID','cameraUUID','sourceRoot','direct','history','asset','view','theme','authority','phase'])
  assert x['ordinal']<=y['ordinal']
  if x['ordinal']==y['ordinal']:assert typed(x,y)
  else:assert x['returnedAt']<=y['startedAt'] and x['drawAfter']<=y['drawBefore']
 return phase
def verify_alignment_scope(receipt,identity,owner,initial,aligned,final):
 assert set(identity)=={'page','document','url','timeOrigin'} and set(owner)==set(identity)|{'hostBefore','hostAfter'} and all(typed(owner[k],v)for k,v in identity.items()) and finite(owner['hostBefore'])and finite(owner['hostAfter'])and owner['hostBefore']<=owner['hostAfter']
 b,a=receipt['before'],receipt['after'];assert all(typed(z['url'],identity['url'])and typed(z['timeOrigin'],identity['timeOrigin'])for z in [b,a])
 phase=scope_chain(initial,b,identity);assert scope_chain(b,a,identity)==scope_chain(a,aligned,identity)==scope_chain(aligned,final,identity)==phase
 assert (len(b['locks']['held'])==1 if phase=='true' else b['locks']['held']==[]) and b['locks']['pending']==[] and all(typed(z['locks'],b['locks'])for z in [initial,aligned,final])
 return True
def verify_scroll(x,selector,initial_box,initial_view,box,view):
 assert type(x)is dict and set(x)=={'before','action','after'} and spill(selector,initial_box,initial_view)
 b,e,a=x['before'],x['action'],x['after'];fields={'url','timeOrigin','top','box','viewport','owner','raw','writes','reads','draws','leases','locks','nativeLost','source','frame','at'}
 assert all(type(z)is dict and set(z)in (fields,fields|{'rawMalformed'})for z in [b,a])
 assert typed(b['box'],initial_box)and typed(b['viewport'],initial_view)and typed(a['box'],box)and typed(a['viewport'],view)
 owner={'selector':selector,'unique':True,'current':True,'ownerDocument':True,'connected':True,'sameCanvas':True,'canvasOwner':True,'sameStation':True,'stationOwner':True,'rootScrollOwner':True}
 assert typed(b['owner'],owner)and typed(a['owner'],owner)
 assert all(typed(b.get(k),a.get(k))for k in ['raw','rawMalformed','writes','reads','draws','leases','locks','nativeLost','source','frame'])
 assert type(b['reads'])is type(b['draws'])is int and b['reads']>=0 and b['draws']>=0
 assert b['top']is a['top']is e['top']is True and (b['timeOrigin'],b['url'])==(a['timeOrigin'],a['url'])==(e['documentId'],e['url'])
 assert set(e)=={'documentId','url','top','from','requested','to','nativeFunction','returnObservation','issuedAt','returnedAt','settledAt','events'}
 assert all(finite(y)for y in [b['timeOrigin'],b['at'],e['issuedAt'],e['returnedAt'],e['settledAt'],a['at']])and b['at']<=e['issuedAt']<=e['returnedAt']<=e['settledAt']<=a['at']
 assert e['nativeFunction']=='function scrollTo() { [native code] }' and typed(e['from'],[initial_view['scrollX'],initial_view['scrollY']]) and typed(e['requested'],[initial_view['scrollX'],initial_view['scrollY']+1]) and typed(e['to'],e['requested'])and typed(e['to'],[view['scrollX'],view['scrollY']])
 o=e['returnObservation'];assert set(o)=={'type','sameRealmPrototype','instanceOf','intrinsicThen','brandAccepted','outcome','fulfilledAt','fulfilled'}and o['type']=='object' and o['sameRealmPrototype']is o['instanceOf']is o['brandAccepted']is True and o['intrinsicThen']=='function then() { [native code] }' and o['outcome']=='fulfilled'
 assert typed(o['fulfilled'],{'type':'object','plain':True,'keys':['interrupted'],'data':True,'valueType':'boolean','value':False,'writable':True,'enumerable':True,'configurable':True})
 assert finite(o['fulfilledAt']) and e['returnedAt']<=o['fulfilledAt']<=e['settledAt']
 assert type(e['events'])is list and len(e['events'])==1;n=e['events'][0];assert set(n)=={'isTrusted','targetDocument','targetWindow','currentWindow','documentId','scroll','at'}and n['isTrusted']is n['targetDocument']is n['currentWindow']is True and n['targetWindow']is False and n['documentId']==e['documentId']and finite(n['at'])and e['issuedAt']<=n['at']<=e['settledAt']and typed(n['scroll'],e['to'])
 assert typed(view,{**initial_view,'scrollY':initial_view['scrollY']+1}) and typed(box,{**initial_box,'y':initial_box['y']-1})
 assert box['x']>=0 and box['y']>=0 and box['x']+box['width']<=view['client'] and box['y']+box['height']<=view['height']
 assert set(b['locks'])=={'held','pending'}and not b['locks']['pending'] and all(set(r)=={'name','mode','clientId'}and r['name']==KEY and r['mode']=='exclusive'and type(r['clientId'])is str and r['clientId']for r in b['locks']['held'])
 identity={'url':b['url'],'timeOrigin':b['timeOrigin']};phase=scope_chain(b,a,identity)
 assert len(b['locks']['held'])==1 if phase=='true' else b['locks']['held']==[]
 return True
