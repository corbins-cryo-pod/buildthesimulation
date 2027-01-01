# Matched optical presentation of canonical widget geometry: source triangles unchanged.
# Blender CPU fallback intentionally disables unavailable OIDN denoiser.
import bpy,sys,json,math,os
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];data=json.load(open(args[0]));out=args[1];os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=4
scene.render.resolution_x=840;scene.render.resolution_y=660;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=-1.6
scene.world=bpy.data.worlds.new('Matched charcoal/tan studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.35,.33,.30,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.52
def V(p):return Vector((p[0],-p[2],p[1]))
def material(spec):
 key=repr(spec)
 if key in mats:return mats[key]
 m=bpy.data.materials.new(spec['name']);m.use_nodes=True
 b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=tuple(spec['color'])+(1,);b.inputs['Metallic'].default_value=spec['metal'];b.inputs['Roughness'].default_value=spec['rough']
 
 if spec.get('opacity',1)<1:
  tree=m.node_tree;out=tree.nodes.get('Material Output');trans=tree.nodes.new('ShaderNodeBsdfTransparent');mix=tree.nodes.new('ShaderNodeMixShader');mix.inputs[0].default_value=spec['opacity'];tree.links.new(trans.outputs[0],mix.inputs[1]);tree.links.new(b.outputs[0],mix.inputs[2]);tree.links.new(mix.outputs[0],out.inputs['Surface'])
 mats[key]=m;return m
mats={}
def look(o,target):o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,p,energy,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=V(p);look(o,V((.1,.82,0)))
light('Key',(2.2,3.2,3.4),980,3.0,(1,.95,.88));light('Fill',(-2,2.7,-1.6),700,2.3,(.90,.94,1));light('Rim',(1.4,2.6,-3.5),800,2.5,(1,.95,.88))
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,0,-.002));ground=bpy.context.object
ground.data.materials.append(material({'name':'Neutral paper floor','color':[.44,.39,.31],'metal':0,'rough':.95}))
camdat=bpy.data.cameras.new('Matched source viewpoint');cam=bpy.data.objects.new('Matched source viewpoint',camdat);scene.collection.objects.link(cam);scene.camera=cam;camdat.type='ORTHO'
collections={}
for name,parts in data['models'].items():
 col=bpy.data.collections.new(name);scene.collection.children.link(col);collections[name]=col
 for j,q in enumerate(parts):
  v=q['positions'];idx=q['index'];mesh=bpy.data.meshes.new(q['name']);mesh.from_pydata([v[i:i+3] for i in range(0,len(v),3)],[],[idx[i:i+3] for i in range(0,len(idx),3)]);mesh.update()
  ob=bpy.data.objects.new(q['name'],mesh);col.objects.link(ob);mesh.materials.append(material(q['material']))
  # The indexed source has exact positions, and smooth shading for round parts.
  if len(v)>120 and not any(t in q['name'].lower() for t in ('legend','box','blank','panel','face','bay','plate','rail','carcass','fork')): 
   for poly in mesh.polygons:poly.use_smooth=True
pairs=[(m,v) for v in ['overview','front','side','rear','interior','controls'] for m in ['original','closed']]+[('open','interior'),('open','basin'),('closed','hinge'),('open','hinge'),('open','wand')]
if len(args)>2:pairs=[tuple(x.split(':')) for x in args[2:]]
for model,view in pairs:
 for k,col in collections.items():col.hide_render=k!=model
 v=data['views']['physical-'+view];cam.location=V(v['p']);look(cam,V(v['t']));camdat.ortho_scale=v['span']*scene.render.resolution_x/scene.render.resolution_y
 scene.render.filepath=os.path.join(out,model+'-'+view+'.png');bpy.ops.render.render(write_still=True)
