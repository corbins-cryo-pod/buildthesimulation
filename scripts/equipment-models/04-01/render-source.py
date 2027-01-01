import bpy,sys,json,math,os,base64,hashlib
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];data=json.load(open(args[0]));out=args[1];os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=4
scene.render.resolution_x=1050;scene.render.resolution_y=820;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX';scene.world=bpy.data.worlds.new('Matched neutral studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.23,.22,.20,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.50
def V(p):return Vector((p[0],-p[2],p[1]))
def look(o,target):o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,p,energy,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=V(p);look(o,V((-.18,.83,0)))
light('Key',(2.7,3.7,3.1),520,2.4,(1,.97,.93));light('Fill',(-2.8,2.9,-2.2),360,2.3,(.94,.97,1));light('Rim',(1.1,3.4,-2.7),340,2.0,(1,.96,.90));light('External front inspection softbox',(0,1.3,2.4),240,1.6,(.97,.98,1))
textures=[]
for i,t in enumerate(data['images']):
 b=base64.b64decode(t['base64']);assert hashlib.sha256(b).hexdigest()==t['sha256'];p=os.path.join(out,'source-plaque-'+str(i)+'.png');open(p,'wb').write(b);img=bpy.data.images.load(p);img.pack();textures.append(img)
mats={}
def material(spec):
 key=json.dumps(spec,sort_keys=True)
 if key in mats:return mats[key]
 m=bpy.data.materials.new(spec['name'] or 'Original');m.use_nodes=True;nodes=m.node_tree.nodes;links=m.node_tree.links;b=nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=tuple(spec['color'])+(1,);b.inputs['Metallic'].default_value=spec['metal'];b.inputs['Roughness'].default_value=spec['rough']
 if spec.get('sourceImage') is not None:
  tex=nodes.new('ShaderNodeTexImage');tex.image=textures[spec['sourceImage']];links.new(tex.outputs['Color'],b.inputs['Base Color']);links.new(tex.outputs['Alpha'],b.inputs['Alpha'])
 if spec.get('opacity',1)<1:b.inputs['Alpha'].default_value=spec['opacity']
 if spec.get('labelImage'):
  tex=nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(os.path.join(out,spec['labelImage']),check_existing=True);links.new(tex.outputs['Color'],b.inputs['Base Color'])
 mats[key]=m;return m
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,0,-.002));ground=bpy.context.object
ground.data.materials.append(material({'name':'Neutral studio floor','color':[.24,.22,.19],'metal':0,'rough':.95}))
camd=bpy.data.cameras.new('Matched metric source camera');cam=bpy.data.objects.new('Matched metric source camera',camd);scene.collection.objects.link(cam);scene.camera=cam;camd.type='ORTHO'
collections={}
for name,parts in data['models'].items():
 col=bpy.data.collections.new(name);scene.collection.children.link(col);collections[name]=col
 for q in parts:
  if not q['visible']:continue
  v=q['positions'];idx=q['indices'];mesh=bpy.data.meshes.new(q['name']);mesh.from_pydata([v[i:i+3] for i in range(0,len(v),3)],[],[idx[i:i+3] for i in range(0,len(idx),3)]);mesh.update()
  ob=bpy.data.objects.new(q['name'],mesh);col.objects.link(ob);spec=dict(q['material']);
  if isinstance(q.get('label'),dict):spec['labelImage']='label-'+hashlib.sha256(json.dumps(q['label'],sort_keys=True,separators=(',',':')).encode()).hexdigest()+'.png'
  mesh.materials.append(material(spec))
  if q.get('uvs'):
   uv=mesh.uv_layers.new(name='Source UV');u=q['uvs']
   for loop in mesh.loops:uv.data[loop.index].uv=(u[loop.vertex_index*2],u[loop.vertex_index*2+1] if isinstance(q.get('label'),dict) else 1-u[loop.vertex_index*2+1])
  if any(k in q['name'].lower() for k in ('barrel','tube','rod','needle','shaft','cone','lens','collar','ring','chuck','drum','flange','apex','knob','sleeve','handle','dome','shell','bell jar')):
   for poly in mesh.polygons:poly.use_smooth=True
pairs=[('direct','overview'),('history','overview'),('enhanced','overview'),('direct','front'),('history','front'),('enhanced','front'),('enhancedOpen','overview'),('enhanced','side'),('enhanced','rear'),('enhanced','controls'),('enhancedOpen','chamber'),('enhancedOpen','platen'),('enhancedOpen','upper'),('enhancedOpen','hoist'),('enhanced','workstation'),('enhancedLifted','open'),('enhancedMoving','open')]
if len(args)>2:pairs=[tuple(x.split(':'))for x in args[2:]]
for model,view in pairs:
 scene.cycles.samples=48 if view in ('chamber','platen','upper','controls','hoist') else 32
 for k,col in collections.items():col.hide_render=k!=model
 v=data['views'][view];cam.location=V(v['p']);look(cam,V(v['t']));camd.ortho_scale=v['span']*scene.render.resolution_x/scene.render.resolution_y;camd.clip_start=.003;camd.clip_end=30
 scene.render.filepath=os.path.join(out,model+'-'+view+'.png');bpy.ops.render.render(write_still=True)
