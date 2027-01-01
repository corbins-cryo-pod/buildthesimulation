# MLA150 exact source world-scale offline comparison, not browser or hardware proof.
import bpy,sys,json,os,base64,hashlib,math
from mathutils import Vector,Matrix
args=sys.argv[sys.argv.index('--')+1:];source=args[0];raw=open(source,'rb').read();data=json.loads(raw);out=args[1];os.makedirs(out,exist_ok=True)
assert data['schema']=='bts.mla150.world-source-render.v1' and data['historyPlacement']=={'translation':[0,0,1.15],'sourceUnmodified':True}
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=18;scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=int(os.environ.get('MLA_RENDER_THREADS','4'))
scene.render.resolution_x=1050;scene.render.resolution_y=820;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX'
scene.world=bpy.data.worlds.new('Matched neutral studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.34,.33,.31,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.55
W=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def V(p):return Vector((p[0],-p[2],p[1]))
def look(o,target):o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,p,energy,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=V(p);look(o,V((-.04,1.02,0)))
# Explicit common studio lighting, not the actual instrument environment.
light('Key',(3.0,5.0,4.0),1650,3.2,(1,.96,.88));light('Fill',(-3.0,4.0,-3.0),1350,3.0,(.84,.93,1));light('Rim',(1.0,3.8,-4.0),800,2.5,(1,.95,.87))
textures=[]
assert len(data['images'])==3
for i,t in enumerate(data['images']):
 b=base64.b64decode(t['base64'],validate=True);assert hashlib.sha256(b).hexdigest()==t['sha256'];p=os.path.join(out,'original-source-image-'+str(i)+'.png')
 if os.path.exists(p):assert open(p,'rb').read()==b
 else:open(p,'wb').write(b)
 img=bpy.data.images.load(p,check_existing=True);assert list(img.size)==[t['width'],t['height']];img.pack();textures.append(img)
mats={}
def material(spec):
 key=json.dumps(spec,sort_keys=True,separators=(',',':'))
 if key in mats:return mats[key]
 m=bpy.data.materials.new(spec['name'] or 'Exact original source material');m.use_nodes=True;nodes=m.node_tree.nodes;links=m.node_tree.links;b=nodes.get('Principled BSDF')
 b.inputs['Base Color'].default_value=tuple(spec['color'])+(1,);b.inputs['Metallic'].default_value=spec['metal'];b.inputs['Roughness'].default_value=spec['rough']
 if spec.get('sourceImage') is not None:
  tex=nodes.new('ShaderNodeTexImage');tex.image=textures[spec['sourceImage']]
  # GLTF source diffuse PNG multiplies exact source base material color.
  mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;mix.inputs[2].default_value=tuple(spec['color'])+(1,);links.new(tex.outputs['Color'],mix.inputs[1]);links.new(mix.outputs['Color'],b.inputs['Base Color'])
  if spec.get('transparent'):
   a=nodes.new('ShaderNodeMath');a.operation='MULTIPLY';a.inputs[1].default_value=spec['opacity'];links.new(tex.outputs['Alpha'],a.inputs[0]);links.new(a.outputs[0],b.inputs['Alpha'])
 elif spec.get('transparent'):b.inputs['Alpha'].default_value=spec['opacity']
 m.use_backface_culling=spec.get('side',2)==0
 mats[key]=m;return m
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,0,-.002));ground=bpy.context.object;ground.data.materials.append(material({'name':'Neutral offline studio floor','color':[.30,.28,.25],'metal':0,'rough':.95,'side':2}))
camd=bpy.data.cameras.new('Exact matched source orthographic camera');cam=bpy.data.objects.new(camd.name,camd);scene.collection.objects.link(cam);scene.camera=cam;camd.type='ORTHO'
collections={}
for name,rows in data['models'].items():
 col=bpy.data.collections.new(name);scene.collection.children.link(col);collections[name]=col
 for q in rows:
  # Cut view is visibility of actual source meshes only; no fabricated
  # clipping plane, invented interior or silently visible removed shell.
  if not q['visible']:continue
  v=q['positions'];ids=q['indices'];p=len(v)//3;assert len(ids)%3==0 and all(0<=i<p for i in ids)
  mesh=bpy.data.meshes.new(q['name']);mesh.from_pydata([v[i:i+3]for i in range(0,len(v),3)],[],[ids[i:i+3]for i in range(0,len(ids),3)]);mesh.update()
  ob=bpy.data.objects.new(q['name'],mesh);col.objects.link(ob);spec=q['material'];mesh.materials.append(material(spec))
  if q.get('uvs'):
   assert len(q['uvs'])==p*2;uv=mesh.uv_layers.new(name='Exact source UV');u=q['uvs'];map0=spec.get('map')
   if map0:
    assert map0['offset']==[0,0] and map0['repeat']==[1,1] and map0['center']==[0,0] and map0['rotation']==0
   for loop in mesh.loops:
    i=loop.vertex_index*2;uv.data[loop.index].uv=(u[i],u[i+1] if map0 and map0['flipY'] else 1-u[i+1])
  if q.get('normals') and not spec.get('flat'):
   assert len(q['normals'])==len(v);n=q['normals'];mesh.normals_split_custom_set_from_vertices([n[i:i+3]for i in range(0,len(n),3)])
   for poly in mesh.polygons:poly.use_smooth=True
closed=['overview','front','left','right','rear'];pairs=[(model,view)for view in closed for model in ('direct','history','enhanced')]+[('enhancedCut',view)for view in ('chamber','optics','stage','wafer','loader','underside')]+[('enhanced','controls'),('enhanced','workstation')]
if len(args)>2:pairs=[tuple(x.split(':'))for x in args[2:]]
receipt=[]
for model,view in pairs:
 assert model in collections and view in data['camera'];v=data['camera'][view]
 if model.startswith('enhanced'):assert (model=='enhancedCut') is v['cut']
 for k,col in collections.items():col.hide_render=k!=model
 c=v['matrix'];assert len(c)==16
 cam.matrix_world=W@Matrix(tuple(tuple(c[col*4+row]for col in range(4))for row in range(4)))
 assert math.isclose(v['width']/v['height'],scene.render.resolution_x/scene.render.resolution_y,abs_tol=1e-12)
 camd.ortho_scale=v['width'];camd.clip_start=v['near'];camd.clip_end=v['far']
 filename=model+'-'+view+'.png';path=os.path.join(out,filename);scene.render.filepath=path;bpy.ops.render.render(write_still=True)
 b=open(path,'rb').read();receipt.append({'model':model,'view':view,'file':filename,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'camera':v})
key=hashlib.sha256(json.dumps(pairs,separators=(',',':')).encode()).hexdigest()[:16]
with open(os.path.join(out,'render-receipt-'+key+'.json'),'w')as f:json.dump({'scope':'Matched source-world offline studio; source geometry only, not actual browser or physical machine','inputSha256':hashlib.sha256(raw).hexdigest(),'size':[1050,820],'rendered':receipt},f,indent=2)
