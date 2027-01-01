"""Offline matched-metric source rendering; not browser evidence or calibrated CAD.
blender -b -t 4 --python render-fidelity.py -- geometry.json labels-dir out-dir [view ...]
"""
import bpy,math,sys,json,pathlib,hashlib
from mathutils import Matrix,Vector
args=sys.argv[sys.argv.index('--')+1:]
src,labels,out=map(pathlib.Path,args[:3]);q=json.loads(src.read_text());out.mkdir(parents=True,exist_ok=True)
views=args[3:] or list(q['views'])
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)));CI=C.inverted()
def xyz(v):return (v[0],-v[2],v[1])
def mat(v):return Matrix(tuple(tuple(v[c*4+r]for c in range(4))for r in range(4)))
def material(row):
 m=bpy.data.materials.new(row['name']);m.use_nodes=True;n=m.node_tree.nodes;b=n.get('Principled BSDF');b.inputs['Base Color'].default_value=(*row['color'],1);b.inputs['Metallic'].default_value=row['metalness'];b.inputs['Roughness'].default_value=row['roughness'];b.inputs['Alpha'].default_value=row['opacity']
 if row['transparent'] and row['opacity']<1:
  try:m.surface_render_method='DITHERED'
  except AttributeError:m.blend_method='BLEND'
 if row['label'] or 'historyTexture' in row:
  image='history-%d.png'%row['historyTexture'] if 'historyTexture' in row else hashlib.sha256(row['name'].encode()).hexdigest()+'.png'
  tex=n.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(labels/image),check_existing=True)
  m.node_tree.links.new(tex.outputs['Color'],b.inputs['Base Color']);m.node_tree.links.new(tex.outputs['Alpha'],b.inputs['Alpha'])
  try:m.surface_render_method='DITHERED'
  except AttributeError:m.blend_method='BLEND'
 return m
def add(row,state,offset):
 if not state['visible']:return
 v=row['positions'];verts=[xyz(v[i:i+3])for i in range(0,len(v),3)];idx=row['indices'] or list(range(len(verts)));faces=[idx[i:i+3]for i in range(0,len(idx),3)]
 mesh=bpy.data.meshes.new(row['name']);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(row['name'],mesh);bpy.context.collection.objects.link(o);o.matrix_world=Matrix.Translation(Vector(xyz(offset)))@C@mat(state['world'])@CI
 if row['uv']:
  uv=mesh.uv_layers.new(name='UVMap')
  for poly in mesh.polygons:
   for loop in poly.loop_indices:
    p=mesh.loops[loop].vertex_index;uv.data[loop].uv=(row['uv'][2*p],1-row['uv'][2*p+1] if 'historyTexture' in row else row['uv'][2*p+1])
 if row['normal']:
  try:mesh.normals_split_custom_set_from_vertices([xyz(row['normal'][i:i+3])for i in range(0,len(row['normal']),3)])
  except ValueError:pass
  for p in mesh.polygons:p.use_smooth=True
 mesh.materials.append(material(row))
def point(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=loc;point(o,(0,0,.22))
def render(kind,view):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for m in list(bpy.data.meshes):
  if m.users==0:bpy.data.meshes.remove(m)
 for m in list(bpy.data.materials):
  if m.users==0:bpy.data.materials.remove(m)
 cfg=q['views'][view];rows=q[kind];states=(q[cfg['pose']] if kind=='source' and cfg['pose']!='closed' else q['beforeOpen'] if kind=='before' and cfg['pose'] in ('opened','seated') else rows)
 for a,b in zip(rows,states):assert a['name']==b['name'];add(a,b,q['historyComparisonOffset'] if kind=='historical' else [0,0,0])
 bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.0061));o=bpy.context.object;floor=bpy.data.materials.new('Neutral floor');floor.diffuse_color=(.32,.34,.35,1);o.data.materials.append(floor)
 light('Large neutral key',(-.8,-.8,1.3),42,1.2);light('Soft fill',(1.0,-.1,.7),22,.9);light('Rear rim',(.25,1.1,1.1),38,1.1)
 d=bpy.data.cameras.new('Matched source view');d.type='PERSP';d.sensor_fit='VERTICAL';d.angle_y=math.radians(cfg['fov']);o=bpy.data.objects.new('Matched source view',d);bpy.context.collection.objects.link(o);o.location=xyz(cfg['position']);point(o,xyz(cfg['target']))
 sc=bpy.context.scene;sc.camera=o;sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=False;sc.render.resolution_x=1200;sc.render.resolution_y=840;sc.render.resolution_percentage=100;sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.58,.61,.63,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.38;sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/(view+'-'+kind+'.png'));bpy.ops.render.render(write_still=True)
for v in views:
 assert v in q['views']
 for k in ('source','before','historical') if v in ('whole','front','rear','collector','controller') else ('source','before'):render(k,v)
