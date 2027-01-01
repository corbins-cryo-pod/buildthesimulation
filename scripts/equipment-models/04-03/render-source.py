import bpy,sys,json,math,os,base64,hashlib,array
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];data=json.load(open(args[0]));out=args[1];os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=8;scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=4
scene.render.resolution_x=840;scene.render.resolution_y=656;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=-.60
scene.world=bpy.data.worlds.new('Matched neutral studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.23,.22,.20,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.50
def wire(q,kind):
 assert q['type']==kind and type(q['count'])is int and q['count']>=0
 a=array.array('d'if kind=='f64'else'I');raw=base64.b64decode(q['base64'],validate=True);assert a.itemsize==(8 if kind=='f64'else 4) and len(raw)==q['count']*a.itemsize;a.frombytes(raw)
 if sys.byteorder!='little':a.byteswap()
 return a
def V(p):return Vector((p[0],-p[2],p[1]))
def look(o,target):o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,p,energy,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=V(p);look(o,V((.15,.88,0)))
light('Key',(2.7,3.7,3.1),520,2.4,(1,.97,.93));light('Fill',(-2.8,2.9,-2.2),360,2.3,(.94,.97,1));light('Rim',(1.1,3.4,-2.7),340,2.0,(1,.96,.90));light('External front inspection softbox',(0,1.3,2.4),240,1.6,(.97,.98,1))
textures=[]
for i,t in enumerate(data['images']):
 b=base64.b64decode(t['base64'],validate=True);assert hashlib.sha256(b).hexdigest()==t['sha256'];p=os.path.join(out,'source-plaque-'+str(i)+'.png');open(p,'wb').write(b);img=bpy.data.images.load(p);assert tuple(img.size)==(t['width'],t['height']);img.pack();textures.append(img)
mats={}
def material(spec):
 key=json.dumps(spec,sort_keys=True)
 if key in mats:return mats[key]
 m=bpy.data.materials.new(spec['name'] or 'Original');m.use_nodes=True;nodes=m.node_tree.nodes;links=m.node_tree.links;b=nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=tuple(spec['color'])+(1,);b.inputs['Metallic'].default_value=spec['metal'];b.inputs['Roughness'].default_value=spec['rough']
 if spec.get('sourceImage') is not None:
  tex=nodes.new('ShaderNodeTexImage');tex.image=textures[spec['sourceImage']];links.new(tex.outputs['Color'],b.inputs['Base Color']);links.new(tex.outputs['Alpha'],b.inputs['Alpha'])
 if spec.get('opacity',1)<1:b.inputs['Alpha'].default_value=spec['opacity']
 if spec.get('labelImage'):
  tex=nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(os.path.join(out,spec['labelImage']),check_existing=True);links.new(tex.outputs['Color'],b.inputs['Base Color']);links.new(tex.outputs['Alpha'],b.inputs['Alpha'])
 mats[key]=m;return m
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,0,-.002));ground=bpy.context.object
ground.data.materials.append(material({'name':'Neutral studio floor','color':[.24,.22,.19],'metal':0,'rough':.95}))
camd=bpy.data.cameras.new('Matched metric source camera');cam=bpy.data.objects.new('Matched metric source camera',camd);scene.collection.objects.link(cam);scene.camera=cam;camd.type='ORTHO'
pairs=[('enhanced','overview'),('enhanced','front'),('enhancedLoad','load'),('enhancedTransfer','carrier'),('enhancedSeated','clamp'),('enhancedEmptyCut','clamp'),('enhancedEmptyCut','chamber'),('enhancedCut','clamp'),('enhancedCut','chamber'),('enhancedCut','coil'),('enhancedCut','carrier'),('enhancedClamped','overview'),('enhanced','controls'),('enhanced','side'),('enhanced','rear'),('enhanced','services')]+[(asset,view)for asset in ('direct','binary','history')for view in ('overview','front','side','rear')]
if len(args)>2:pairs=[tuple(x.split(':'))for x in args[2:]]
# Build only one model collection at a time, releasing previous immutable
# world-geometry copies instead of storing all dry poses in GPU/CPU memory.
active=None;col=None
for model,view in pairs:
 if model!=active:
  if col is not None:
   for ob in list(col.objects):
    mesh=ob.data;bpy.data.objects.remove(ob,do_unlink=True)
    if mesh.users==0:bpy.data.meshes.remove(mesh)
   bpy.data.collections.remove(col)
  col=bpy.data.collections.new(model);scene.collection.children.link(col);active=model
  for q in data['models'][model]:
   if not q['visible']:continue
   v=wire(q['positions'],'f64');idx=wire(q['indices'],'u32');mesh=bpy.data.meshes.new(q['name']);mesh.from_pydata([v[i:i+3] for i in range(0,len(v),3)],[],[idx[i:i+3] for i in range(0,len(idx),3)]);mesh.update()
   ob=bpy.data.objects.new(q['name'],mesh);col.objects.link(ob);spec=dict(q['material'])
   if isinstance(q.get('label'),dict):spec['labelImage']='label-'+hashlib.sha256(json.dumps(q['label'],sort_keys=True,separators=(',',':')).encode()).hexdigest()+'.png'
   mesh.materials.append(material(spec))
   if q['uvs']['count']:
    uv=mesh.uv_layers.new(name='Source UV');u=wire(q['uvs'],'f64');flip=spec.get('sourceImage') is not None and not spec.get('flipY',False)
    for loop in mesh.loops:uv.data[loop.index].uv=(u[loop.vertex_index*2],1-u[loop.vertex_index*2+1] if flip else u[loop.vertex_index*2+1])
   # Preserve actual source authored normals where supported, not a
   # remeshing or manual feature/edge smoothing stage.
   n=wire(q['normals'],'f64')
   if n:
    assert len(n)==len(v)
    if hasattr(mesh,'normals_split_custom_set_from_vertices'):
     for poly in mesh.polygons:poly.use_smooth=True
     mesh.normals_split_custom_set_from_vertices([n[i:i+3]for i in range(0,len(n),3)])
 v=data['views'][view];cam.location=V(v['p']);look(cam,V(v['t']));camd.ortho_scale=v['span']*scene.render.resolution_x/scene.render.resolution_y;camd.clip_start=v['near'];camd.clip_end=v['far']
 scene.render.filepath=os.path.join(out,model+'-'+view+'.png');bpy.ops.render.render(write_still=True)
