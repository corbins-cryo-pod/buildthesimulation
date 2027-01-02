import bpy,sys,json,math,os,base64,hashlib,struct
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];data=json.load(open(args[0]));out=args[1];os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=int(os.getenv('BTS_SOURCE_SAMPLES','32'));scene.cycles.use_denoising=os.getenv('BTS_SOURCE_DENOISE','0')=='1';scene.render.threads_mode='FIXED';scene.render.threads=4
scene.render.resolution_x=int(os.getenv('BTS_SOURCE_WIDTH','1100'));scene.render.resolution_y=int(os.getenv('BTS_SOURCE_HEIGHT','850'));scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
assert data['cameraSize']==[scene.render.resolution_x,scene.render.resolution_y], 'Exact exported matched source camera dimensions'
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=-.65;scene.world=bpy.data.worlds.new('Matched neutral studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.23,.22,.20,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.40
def V(p):return Vector((p[0],-p[2],p[1]))
def look(o,target):o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,p,energy,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=V(p);look(o,V((-.28,.90,.13)))
light('Key',(3.3,4.5,4.4),1200,3.0,(1,.95,.87));light('Fill',(-3.5,4.1,-3.8),1050,3.0,(.84,.93,1));light('Rim',(2.7,4.2,-4.0),1000,2.8,(1,.95,.85))
light_positions={o.name:o.location.copy() for o in scene.objects if o.type=='LIGHT'}
textures=[]
for i,t in enumerate(data['images']):
 b=base64.b64decode(t['base64'],validate=True);assert len(b)==t['bytes'] and hashlib.sha256(b).hexdigest()==t['sha256'] and b[:8]==b'\x89PNG\r\n\x1a\n';p=os.path.join(out,'source-plaque-'+str(i)+'.png');open(p,'wb').write(b);img=bpy.data.images.load(p);img.pack();textures.append(img)
mats={}
def material(spec):
 key=json.dumps(spec,sort_keys=True)
 if key in mats:return mats[key]
 m=bpy.data.materials.new(spec['name'] or 'Original');m.use_nodes=True;nodes=m.node_tree.nodes;links=m.node_tree.links;b=nodes.get('Principled BSDF');outnode=nodes.get('Material Output');b.inputs['Base Color'].default_value=tuple(spec['color'])+(1,);b.inputs['Metallic'].default_value=spec['metal'];b.inputs['Roughness'].default_value=spec['rough']
 tex=None
 if spec.get('sourceImage') is not None:
  tex=nodes.new('ShaderNodeTexImage');tex.image=textures[spec['sourceImage']]
 if spec.get('labelImage'):
  assert tex is None
  tex=nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(os.path.join(out,spec['labelImage']),check_existing=True)
 if spec.get('unlit'):
  # Exact authored MeshBasic exterior plaques and retained original bitmap
  # are unlit source materials. Do not re-light them as metallic surfaces.
  emit=nodes.new('ShaderNodeEmission');emit.inputs['Color'].default_value=tuple(spec['color'])+(1,);emit.inputs['Strength'].default_value=1
  if tex:links.new(tex.outputs['Color'],emit.inputs['Color'])
  if spec.get('transparent') and tex:
   trans=nodes.new('ShaderNodeBsdfTransparent');mix=nodes.new('ShaderNodeMixShader');links.new(tex.outputs['Alpha'],mix.inputs[0]);links.new(trans.outputs['BSDF'],mix.inputs[1]);links.new(emit.outputs['Emission'],mix.inputs[2]);links.new(mix.outputs['Shader'],outnode.inputs['Surface'])
  else:links.new(emit.outputs['Emission'],outnode.inputs['Surface'])
 else:
  if tex:links.new(tex.outputs['Color'],b.inputs['Base Color'])
  if spec.get('opacity',1)<1:b.inputs['Alpha'].default_value=spec['opacity']
 mats[key]=m;return m
def wire(q,t):
 assert q['type']==t and isinstance(q['count'],int) and q['count']>=0
 b=base64.b64decode(q['base64'],validate=True);code,n=('d',8)if t=='f64'else('I',4);assert len(b)==n*q['count']
 return struct.unpack('<'+str(q['count'])+code,b)
floor=min(r['worldBounds'][0][1] for r in data['cameraProof'].values())-.001
bpy.ops.mesh.primitive_plane_add(size=220,location=(0,0,floor));ground=bpy.context.object
ground.data.materials.append(material({'name':'Neutral studio floor','color':[.14,.12,.10],'metal':0,'rough':.95}))
camd=bpy.data.cameras.new('Matched metric source camera');cam=bpy.data.objects.new('Matched metric source camera',camd);scene.collection.objects.link(cam);scene.camera=cam;camd.type='ORTHO'
collections={}
for name,parts in data['models'].items():
 col=bpy.data.collections.new(name);scene.collection.children.link(col);collections[name]=col
 for q in parts:
  if not q['visible']:continue
  v=wire(q['positions'],'f64');idx=wire(q['indices'],'u32');assert len(v)%3==0 and len(idx)%3==0 and all(i<len(v)//3 for i in idx);mesh=bpy.data.meshes.new(q['name']);mesh.from_pydata([v[i:i+3] for i in range(0,len(v),3)],[],[idx[i:i+3] for i in range(0,len(idx),3)]);mesh.update()
  ob=bpy.data.objects.new(q['name'],mesh);col.objects.link(ob);spec=dict(q['material']);
  if q.get('label'):spec['labelImage']='label-'+hashlib.sha256(json.dumps(q['label'],sort_keys=True,separators=(',',':')).encode()).hexdigest()+'.png'
  mesh.materials.append(material(spec))
  if q['uvs']['count']:
   uv=mesh.uv_layers.new(name='Source UV');u=wire(q['uvs'],'f64');assert len(u)==2*len(v)//3
   for loop in mesh.loops:uv.data[loop.index].uv=(u[loop.vertex_index*2],u[loop.vertex_index*2+1] if q.get('label') else 1-u[loop.vertex_index*2+1])
  if q['normals']['count']:
   n=wire(q['normals'],'f64');assert len(n)==len(v)
   for poly in mesh.polygons:poly.use_smooth=True
   mesh.normals_split_custom_set_from_vertices([n[i:i+3] for i in range(0,len(n),3)])
pairs=[('enhanced','overview'),('enhanced','front'),('enhanced','chamber'),('enhanced','analyzer'),('enhanced','intro'),('enhanced','rack'),('enhanced','controls'),('enhanced','workstation'),('enhanced','cabinet'),('enhanced','rear'),('enhancedOpen','cover'),('enhancedOpen','intro'),('enhancedSection','transfer'),('enhancedSection','holder'),('enhancedShifted','analysis'),('enhancedShifted','transfer'),('direct','overview'),('history','overview'),('direct','front'),('history','front')]
if len(args)>2:pairs=[tuple(x.split(':'))for x in args[2:]]
for model,view in pairs:
 # Whole matched comparisons retain identical exposure; macro interior
 # illustrations use the same geometry/camera with a lower exposure to
 # retain the bright steel contour detail. No native renderer change.
 scene.view_settings.exposure=-1.30 if view in ('holder','analysis') else -.65
 for k,col in collections.items():col.hide_render=k!=model
 v=data['cameraProof'][model]['views'][view]['camera'];ref=data['cameraProof']['enhanced']['views'][view]['camera'];offset=(-.238,.016,-1.25525) if model=='history' else (0,0,0)
 assert all(abs(v[k][i]-ref[k][i]-offset[i])<1e-10 for k in ('eye','target') for i in range(3)) and all(v[k]==ref[k] for k in ('orthographicWidth','orthographicHeight','near','far')), 'Exact matched source camera scale/orientation and documented Palace offset only'
 ground.location.z=data['cameraProof'][model]['worldBounds'][0][1]-.001
 for name,p in light_positions.items():
  o=bpy.data.objects[name];o.location=p+V(offset);look(o,V(tuple(a+b for a,b in zip((-.28,.90,.13),offset))))
 cam.location=V(v['eye']);look(cam,V(v['target']));camd.ortho_scale=v['orthographicWidth'];camd.clip_start=v['near'];camd.clip_end=v['far']
 scene.render.filepath=os.path.join(out,model+'-'+view+'.png');bpy.ops.render.render(write_still=True)
