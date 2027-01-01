# Matched world-scale offline source geometry, not browser/device evidence.
import bpy,sys,json,math,os,base64,hashlib
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];data=json.load(open(args[0]));out=args[1];os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=18;scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=4
scene.render.resolution_x=1050;scene.render.resolution_y=820;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX';scene.world=bpy.data.worlds.new('Matched neutral studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.34,.33,.31,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.40
def V(p):return Vector((p[0],-p[2],p[1]))
def look(o,target):o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,p,energy,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=V(p);look(o,V((0,.72,0)))
light('Key',(2.8,4.2,3.6),870,3.0,(1,.95,.87));light('Fill',(-3.0,3.1,-2.6),740,2.7,(.84,.93,1));light('Rim',(1.2,3.8,-3.5),650,2.6,(1,.95,.85))
textures=[]
for i,t in enumerate(data['images']):
 b=base64.b64decode(t['base64']);assert hashlib.sha256(b).hexdigest()==t['sha256'];p=os.path.join(out,'original-source-image-'+str(i)+'.png');open(p,'wb').write(b);img=bpy.data.images.load(p);img.pack();textures.append(img)
mats={}
def material(spec):
 key=json.dumps(spec,sort_keys=True)
 if key in mats:return mats[key]
 m=bpy.data.materials.new(spec['name'] or 'Original');m.use_nodes=True;nodes=m.node_tree.nodes;links=m.node_tree.links;b=nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=tuple(spec['color'])+(1,);b.inputs['Metallic'].default_value=spec['metal'];b.inputs['Roughness'].default_value=spec['rough']
 if spec.get('sourceImage') is not None:
  tex=nodes.new('ShaderNodeTexImage');tex.image=textures[spec['sourceImage']];links.new(tex.outputs['Color'],b.inputs['Base Color'])
 if spec.get('opacity',1)<1:b.inputs['Alpha'].default_value=spec['opacity']
 if spec.get('livePlan'):
  tex=nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(os.path.join(out,'source-plan.png'),check_existing=True);links.new(tex.outputs['Color'],b.inputs['Base Color']);links.new(tex.outputs['Color'],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=.35
 mats[key]=m;return m
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,0,-.002));ground=bpy.context.object;ground.data.materials.append(material({'name':'Neutral studio floor','color':[.30,.28,.25],'metal':0,'rough':.95}))
camd=bpy.data.cameras.new('Matched original metric camera');cam=bpy.data.objects.new('Matched original metric camera',camd);scene.collection.objects.link(cam);scene.camera=cam;camd.type='ORTHO'
collections={}
for name,parts in data['models'].items():
 col=bpy.data.collections.new(name);scene.collection.children.link(col);collections[name]=col
 for q in parts:
  v=q['positions'];idx=q['indices'];mesh=bpy.data.meshes.new(q['name']);mesh.from_pydata([v[i:i+3] for i in range(0,len(v),3)],[],[idx[i:i+3] for i in range(0,len(idx),3)]);mesh.update()
  ob=bpy.data.objects.new(q['name'],mesh);col.objects.link(ob);spec=dict(q['material']);spec['livePlan']=q.get('livePlan',False)
  mesh.materials.append(material(spec))
  if q.get('uvs'):
   uv=mesh.uv_layers.new(name='Source UV');u=q['uvs']
   for loop in mesh.loops:uv.data[loop.index].uv=(u[loop.vertex_index*2],u[loop.vertex_index*2+1] if q.get('livePlan') else 1-u[loop.vertex_index*2+1])
  if any(k in q['name'].lower() for k in ('cable','collar','post','pivot','shell','case','body','foot','fan','guard','lamp','button','screw','knob','rounded','upright','cap')):
   for poly in mesh.polygons:poly.use_smooth=True
pairs=[('direct','whole'),('history','whole'),('enhanced','whole'),('direct','front'),('enhanced','front'),('history','rear'),('enhanced','rear'),('enhanced','crt'),('enhanced','keys'),('enhancedPressed','keys'),('enhanced','keyboard'),('enhanced','under')]
if len(args)>2:pairs=[tuple(x.split(':'))for x in args[2:]]
for model,view in pairs:
 for k,col in collections.items():col.hide_render=k!=model
 v=data['views'][view];cam.location=V(v['p']);look(cam,V(v['t']));camd.ortho_scale=v['span']*(1.12 if view=='whole' else 1.04 if view in ('front','rear') else 1)*scene.render.resolution_x/scene.render.resolution_y;camd.clip_start=.00003;camd.clip_end=30
 scene.render.filepath=os.path.join(out,model+'-'+view+'.png');bpy.ops.render.render(write_still=True)

