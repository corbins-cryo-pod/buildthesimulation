"""Run blender -b ks4523-workshop.blend --python render-geometry.py. Original model images only."""
import bpy,math
from pathlib import Path
from mathutils import Vector
out=Path(__file__).resolve().parent;s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=96;s.cycles.use_denoising=False
s.world=bpy.data.worlds.new('Softbox');s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.72,.74,.76,1);s.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.53
s.render.resolution_x=1100;s.render.resolution_y=840;s.render.resolution_percentage=100
def light(pos,dest,pow,size):
 d=bpy.data.lights.new('Broad studio reflection','AREA');d.energy=pow;d.shape='DISK';d.size=size
 o=bpy.data.objects.new('Studio softbox',d);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(dest)-o.location).to_track_quat('-Z','Y').to_euler()
light((-.52,-.90,1.3),(0,-.05,.24),42,.72);light((.73,-.23,1.0),(0,-.08,.25),23,.58);light((.08,.72,.96),(0,0,.31),15,.4)
s.render.image_settings.file_format='WEBP';s.render.image_settings.quality=88
mat=bpy.data.materials.new('Studio sweep');mat.diffuse_color=(.25,.28,.29,1);bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.0005));bpy.context.object.data.materials.append(mat)
d=bpy.data.cameras.new('Inspection lens');d.type='ORTHO';d.clip_start=.001;d.clip_end=30;o=bpy.data.objects.new('Camera',d);s.collection.objects.link(o);s.camera=o
def shot(name,from_,at,width):
 o.location=from_;o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler();d.ortho_scale=width;s.render.filepath=str(out/(name+'.webp'));bpy.ops.render.render(write_still=True)
shot('instrument-front',(-.68,-1.14,.67),(0,-.005,.243),1.00)
shot('mechanism-detail',(-.32,-.63,.29),(0,-.132,.209),.252)
