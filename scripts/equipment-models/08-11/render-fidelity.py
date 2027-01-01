"""Offline evidence of actual canonical Three source mesh; no OEM image or independent cosmetic substitute.
Usage: blender -b -t 4 --python render-fidelity.py -- source.json original.glb out-dir [whole front side stage head console coupon]
Pass BTS_FIDELITY_SAMPLES=20 to override CPU Cycles samples. Before/after camera, scale and lighting are identical.
"""
import bpy, json, math, sys, pathlib, os
from mathutils import Vector, Matrix
args=sys.argv[sys.argv.index('--')+1:]
source, legacy, out=map(pathlib.Path,args[:3]); views=args[3:] or ['whole','front','side','rear','open','bed','head','coupon']
out.mkdir(parents=True,exist_ok=True)
q=json.loads(source.read_text());assert q['schema']=='bts.lpkf.s104.fidelity-render.v1'
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.unit_settings.system='METRIC'
bpy.ops.import_scene.gltf(filepath=str(legacy));old=[o for o in s.objects]
guard=next(o for o in old if o.name=='acoustic_hood')
guard_rest=guard.matrix_basis.copy()
legacy_box=[o for o in old if o.type=='MESH']
print('LEGACY MESHES',len(legacy_box),flush=True)
# Three authored coordinates (x,y,z) -> Blender (x,-z,y), same glTF world metric convention.
conv=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def xyz(v):return Vector((v[0],-v[2],v[1]))
def matrix(a):
 return Matrix(tuple(tuple(a[c*4+r]for c in range(4))for r in range(4)))
def world(a):return conv@matrix(a)@conv.inverted()
def material(name,rgb,metal,rough,opacity=1):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if opacity<1:
  nodes=m.node_tree.nodes;links=m.node_tree.links;out=nodes.get('Material Output');transparent=nodes.new('ShaderNodeBsdfTransparent');mix=nodes.new('ShaderNodeMixShader');mix.inputs[0].default_value=opacity;links.new(transparent.outputs[0],mix.inputs[1]);links.new(p.outputs[0],mix.inputs[2]);links.new(mix.outputs[0],out.inputs['Surface']);m.diffuse_color=(*rgb,opacity)
 return m
mats={};new=[]
for spec in q['source']:
 p=spec['positions'];verts=[xyz(p[i:i+3])for i in range(0,len(p),3)];idx=spec['indices'] if spec['indices'] is not None else list(range(len(verts)));assert len(idx)%3==0
 faces=[tuple(idx[i:i+3])for i in range(0,len(idx),3)]
 me=bpy.data.meshes.new(spec['name']);me.from_pydata(verts,[],faces);me.update()
 obj=bpy.data.objects.new(spec['name'],me);s.collection.objects.link(obj);obj.matrix_world=world(spec['world']);obj['sourceOwner']=spec['owner']
 key=spec['material'];m=mats.get(key)
 if m is None:m=mats[key]=material(key,spec['color'],spec['metalness'],spec['roughness'],spec['opacity'])
 me.materials.append(m)
 if spec['normal']:
  n=spec['normal'];assert len(n)==len(p)
  for poly in me.polygons:poly.use_smooth=True
  me.normals_split_custom_set_from_vertices([xyz(n[i:i+3]).normalized()for i in range(0,len(n),3)])
 obj.hide_render=not spec['visible'];new.append(obj)
print('CANONICAL NEW',len(new),'triangles',sum(len(o.data.polygons)for o in new),'owner groups',len(q['ownerMeshCounts']),flush=True)
# Neutral studio, no synthetic photo or machine graphics. One light rig for both.
floor=material('Neutral studio floor',(0.20,0.19,0.17),0,.76)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.004));f=bpy.context.object;f.name='Comparison studio floor';f.data.materials.append(floor)
s.world=bpy.data.worlds.new('Comparison soft studio');s.world.use_nodes=True;s.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.70,.73,.76,1);s.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.38
for name,loc,energy,size,target in [('Key',(1.1,-1.6,1.65),155,1.6,(0,0,.3)),('Fill',(-1.1,-1.0,1.25),85,1.25,(0,0,.33)),('Rim',(.6,1.3,1.6),125,1.3,(0,0,.33)),('Deck softbox',(-.45,-.2,1.5),40,.8,(0,-.03,.32))]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();cam=bpy.context.object;s.camera=cam
cam.data.type='PERSP';cam.data.sensor_fit='VERTICAL';cam.data.sensor_height=36;cam.data.clip_start=.006;cam.data.clip_end=15
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=int(os.getenv('BTS_FIDELITY_SAMPLES','16'));s.cycles.use_denoising=False
s.render.resolution_x=1200;s.render.resolution_y=840;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=-1.6
def visible(objects,v):
 for o in objects:o.hide_render=not v
def pose(key):
 rows=q['source'] if key=='closed' else q[key]
 for o,base,alt in zip(new,q['source'],rows):
  o.matrix_world=world(alt['world']);o.hide_render=not alt['visible']
  if alt['positions']!=base['positions']:
   assert len(alt['positions'])==len(o.data.vertices)*3
   for i,ve in enumerate(o.data.vertices):ve.co=xyz(alt['positions'][i*3:i*3+3])
   o.data.update()
  else:
   for i,ve in enumerate(o.data.vertices):ve.co=xyz(base['positions'][i*3:i*3+3])
  if alt['normal']:
   n=alt['normal'];o.data.normals_split_custom_set_from_vertices([xyz(n[i:i+3]).normalized()for i in range(0,len(n),3)])
def camera(v):
 cam.location=xyz(v['position']);cam.rotation_euler=(xyz(v['target'])-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=36/(2*math.tan(math.radians(v['fov'])/2))
def render(name):
 s.render.filepath=str(out/(name+'.png'));bpy.context.view_layer.update();bpy.ops.render.render(write_still=True);print('RENDERED',s.render.filepath,flush=True)
for v in views:
 camera(q['views'][v])
 if v!='coupon':
  visible(old,True);visible(new,False);guard.matrix_basis=guard_rest@Matrix.Rotation(-.78 if q['views'][v]['pose']!='closed' else 0,4,'X')
  render('before-'+v)
 visible(old,False);visible(new,True);pose(q['views'][v]['pose']);render('after-'+v)

print('ALL MATCHED SOURCE RENDERS COMPLETE',flush=True)
