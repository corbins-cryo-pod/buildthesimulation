"""Run blender -b ks4523-workshop.blend -P verify-geometry.py. Source convention m, +Z up."""
import bpy,json,math,struct
from mathutils import Vector
from pathlib import Path
out=Path(__file__).resolve().parent;s=bpy.context.scene;O=s.objects
def pt(k):return O[k].matrix_world.translation.copy()
def dims(objs):
 lo=Vector((10,10,10));hi=-lo
 for ob in objs:
  if ob.type not in ('MESH','CURVE'):continue
  eo=ob.evaluated_get(bpy.context.evaluated_depsgraph_get());me=eo.to_mesh()
  for vv in me.vertices:
   P=eo.matrix_world@vv.co
   for k in range(3):lo[k]=min(lo[k],P[k]);hi[k]=max(hi[k],P[k])
  eo.to_mesh_clear()
 return list(hi-lo)
records=[]
def test(n,e,r,tol,unit):
 assert len(e)==len(r)
 err=max(abs(float(a-b)) for a,b in zip(r,e));result='PASS' if err<=tol else 'FAIL';records.append(dict(test=n,expected=e,actual=[round(v,8) for v in r],unit=unit,tolerance=tol,outcome=result))
 assert result=='PASS',(n,e,r)
test('Native W, D, H (manufacturer manual pp. 1-5 and 1-6)',[680,700,530],[v*1e3 for v in dims(s.objects)],.1,'mm')
base=list(s.objects);nmesh=sum(o.type in ('MESH','CURVE') for o in base)
tip0=pt('Tool_Tip');origin=pt('Work_Origin');h=O['Tool_Z'];st=O['Stage_XY'];s0=st.location.copy()
test('Contact marker equals specimen top XY origin',[0],[(tip0-origin).length*1e6],.1,'µm')
insert=O['Machined teaching fixture insert']; z=max((insert.matrix_world@Vector(v)).z for v in insert.bound_box)
test('Mount seat lies one virtual substrate depth under bond plane',[230],[(origin.z-z)*1e6],.1,'µm')
for val in [.0066,.0127]:
 h.rotation_euler.x=math.atan2(-.061,.148)-math.asin((val-.061)/math.hypot(.148,.061))
 bpy.context.view_layer.update();d=pt('Tool_Tip')-tip0
 expected=math.sqrt(.148**2+.061**2-(val-.061)**2)-.148
 test('Rigid pivot: lift and operator-forward arc drift (drift is authored)',[val*1e3,expected*1e3],[d.z*1e3,-d.y*1e3],.001,'mm')
 test('Moving head leaves specimen and workholder stationary',[0],[(pt('Work_Origin')-origin).length*1e6],.1,'µm')
h.rotation_euler.x=0
for dx,dy in [(-.007,.007),(.007,-.007)]:
 st.location=s0+Vector((dx,dy,0));bpy.context.view_layer.update();d=pt('Work_Origin')-origin
 test('Fine-stage boundary moves specimen; tip remains fixed',[dx*1e3,dy*1e3,0],[d.x*1e3,d.y*1e3,(pt('Tool_Tip')-tip0).length*1e3],.001,'mm')
st.location=s0;bpy.context.view_layer.update()
sp=O['Feed_Spool']
fl=next(x for x in sp.children if 'Pearl spool flange' in x.name);rr=[(p.co.z**2+p.co.y**2)**.5 for p in fl.data.vertices]
# Cylinder axes are local Z, transformed to X by object rotation pre-export. Diameter use local X/Y.
test('2-inch ribbon spool outside diameter',[50.8],[max((v.co.x**2+v.co.y**2)**.5 for v in fl.data.vertices)*2000],.01,'mm')
keep={'Stage_XY','Tool_Z','Tool_Tip','Work_Origin','Manual_Z_Trigger','Semi_Auto_Trigger','Stitch_Trigger','Multi_Mouse','Feed_Spool','Workholder','Gross_Workholder','Optics_Cluster','Power_Rocker','Tool_Lifter','Clamp_Jaw_Movable'}
assert keep<=set(O.keys());assert O['Tool_Tip'].parent==h and O['Feed_Spool'].parent==h and O['Workholder'].parent.parent==st;assert O['Semi_Auto_Trigger'].parent==O['Multi_Mouse']
assert all((O[n].matrix_world.to_scale()-Vector((1,1,1))).length<1e-6 for n in keep)
b=(out/'ks4523-workshop.glb').read_bytes();j=json.loads(b[20:20+struct.unpack('<I',b[12:16])[0]]);assert keep<={n['name'] for n in j['nodes']}
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(out/'ks4523-workshop.glb'));s=bpy.context.scene;O=s.objects;bpy.context.view_layer.update()
test('Reimported GLB nominal W, D, H',[680,700,530],[v*1e3 for v in dims(s.objects)],.1,'mm')
test('Reimported glTF neutral tip and specimen coincide',[0],[(pt('Work_Origin')-pt('Tool_Tip')).length*1e6],.1,'µm')
r={'instrument':'08-02 K&S 4523D, vertical ribbon','scope':'Envelope and flange are manufacturer nominal. Other pose tests verify software geometry, not independent metrology or actual bond performance.','native_editable_mesh_or_curve_objects':nmesh,'web_bytes':len(b),'web_named_nodes':len(j['nodes']),'web_draw_primitives':sum(len(m['primitives']) for m in j['meshes']),'web_triangles':sum(j['accessors'][a['indices']]['count']//3 for m in j['meshes'] for a in m['primitives']),'motion_nodes':sorted(keep),'checks':records}
(out/'geometry-verification.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=1))
