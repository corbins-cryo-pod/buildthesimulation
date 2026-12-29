"""K&S 4523D vertical-feed ribbon workshop. Earth-scale metres; glTF +Y up and +Z facing the operator."""
import bpy,math,os
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path(__file__).resolve().parent
s=bpy.context.scene;s.unit_settings.system='METRIC'
def m(n,rgb,metal=0):
 a=bpy.data.materials.new(n);a.diffuse_color=(*rgb,1);a.use_nodes=True;p=a.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=a.diffuse_color;p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=.38;return a
def finish(n,mat):
 o=bpy.context.object;o.name=n;o.data.materials.append(mat);return o
def p(x):return tuple(v*.001 for v in x)
def b(n,pos,dim,mat,bevel=0):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p(pos));o=finish(n,mat);o.dimensions=p(dim);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  q=o.modifiers.new('Fillet','BEVEL');q.width=bevel*.001;q.segments=3;q=o.modifiers.new('Normals','WEIGHTED_NORMAL')
 return o
def cyl(n,pos,diam,depth,mat,axis='Y'):
 rot={'X':(0,math.pi/2,0),'Y':(math.pi/2,0,0),'Z':(0,0,0)}[axis]
 bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=diam*.0005,depth=depth*.001,location=p(pos),rotation=rot);return finish(n,mat)
def tube(n,pts,diam,mat):
 c=bpy.data.curves.new(n,'CURVE');c.dimensions='3D';c.resolution_u=8;c.bevel_resolution=2;c.bevel_depth=diam*.0005
 sp=c.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
 for v,pt in zip(sp.bezier_points,pts):v.co=p(pt);v.handle_left_type=v.handle_right_type='AUTO'
 c.materials.append(mat);o=bpy.data.objects.new(n,c);s.collection.objects.link(o);return o
 c.materials.append(mat);o=bpy.data.objects.new(n,c);s.collection.objects.link(o);return o
iv=m('Muted porcelain enamel',(.72,.78,.72)); face=m('Raked gray fascia',(.16,.20,.19),.26)
dk=m('Anodized charcoal',(.035,.044,.049),.23); alloy=m('Satin tool metal',(.45,.53,.56),.68)
steel=m('Brushed platen',(.35,.44,.42),.63); gold=m('Inert training foil',(.89,.56,.14),.70)
red=m('Clear dark red indicator',(.44,.07,.033)); gray=m('Gray keycaps',(.25,.33,.31))
green=m('LCD green',(.027,.17,.101)); alt=m('Blue translucent key',(.085,.36,.50))
cer=m('Wedge ceramic approximation',(.80,.82,.75)); lens=m('Green coating',(.044,.13,.15),.42)
teal=m('Printed teaching coupon',(.10,.26,.22)); signs=m('Printed bone',(.82,.84,.74))
def root(n,pos,parent=None):
 o=bpy.data.objects.new(n,None);s.collection.objects.link(o);o.parent=parent;o.location=p(pos);return o
def parent(o,q):
 v=o.location.copy();o.parent=q;o.location=v;return o
def bb(n,pos,dim,mat,fil=0,pa=None):return parent(b(n,pos,dim,mat,fil),pa)
def cc(n,pos,diam,h,mat,a='Z',pa=None):return parent(cyl(n,pos,diam,h,mat,a),pa)
def rod(n,p1,p2,d,mat,pa=None):
 a,b=Vector(p(p1)),Vector(p(p2));v=b-a;o=cc(n,tuple((a+b)*500),d,v.length*1000,mat,'Z',pa)
 o.rotation_mode='QUATERNION';o.rotation_quaternion=v.to_track_quat('Z','Y');return o
def txt(n,t,pos,sz,mat,pa=None,flat=False):
 bpy.ops.object.text_add(location=p(pos),rotation=(0,0,0) if flat else (math.pi/2,0,0));o=bpy.context.object;o.data.body=t;o.data.size=sz*.001;o.data.align_x='LEFT';o.data.materials.append(mat)
 bpy.ops.object.convert(target='MESH');o=bpy.context.object;o.name=n;return parent(o,pa)
# Revision: handbook-operated inert interconnect trainer, 4523D 90 degree ribbon.
# Parametric authoring values below are millimetres; authored and exported meshes are metres.
import sys, json
from mathutils import Matrix
s.unit_settings.scale_length=1
iv.diffuse_color=(.77,.754,.68,1);iv.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=iv.diffuse_color
for material, color, roughness in [(dk,(.032,.032,.033),.34),(face,(.105,.111,.108),.73),(alt,(.065,.50,.65),.41),(gray,(.48,.75,.73),.40),(green,(.37,.42,.18),.44),(steel,(.53,.52,.49),.37),(gold,(.90,.59,.18),.28)]:
 pr=material.node_tree.nodes.get('Principled BSDF');material.diffuse_color=(*color,1);pr.inputs['Base Color'].default_value=material.diffuse_color;pr.inputs['Roughness'].default_value=roughness
chrome=m('Turned nickel',(.55,.56,.54),.82); inside=m('Contact shadow and engraved marks',(.016,.022,.024));warm=m('Bronze holder and tool alloy',(.68,.49,.27),.78)
cream=m('Warm white buttons',(.77,.76,.71));ink=m('Display ink',(.025,.046,.026));mdark=m('Graphite anodized housing',(.085,.095,.10),.45)
def assembly(n,pos=(0,0,0),pa=None,description=None):
 o=root(n,pos,pa);o.empty_display_type='PLAIN_AXES';o.empty_display_size=.012
 if description:o['scope']=description
 return o
def solid(n,verts,faces,mat,pa=None,fil=0):
 me=bpy.data.meshes.new(n);me.from_pydata([p(q) for q in verts],[],faces);me.update();me.materials.append(mat);ob=bpy.data.objects.new(n,me);s.collection.objects.link(ob);ob.parent=pa
 if fil:
  q=ob.modifiers.new('Edge break','BEVEL');q.width=.001*fil;q.segments=3;ob.modifiers.new('Weighted corner normals','WEIGHTED_NORMAL')
 return ob
def slab(n,profile,zlo,zhi,mat,pa=None,fil=0):
 N=len(profile);V=[(x,y,z) for z in (zlo,zhi) for x,y in profile]
 return solid(n,V,[tuple(reversed(range(N))),tuple(range(N,2*N))]+[(j,(j+1)%N,(j+1)%N+N,j+N) for j in range(N)],mat,pa,fil)
def tor(n,pos,d,t,mat,axis='Z',pa=None):
 bpy.ops.mesh.primitive_torus_add(major_segments=52,minor_segments=8,major_radius=d*.0005,minor_radius=t*.0005,location=p(pos),rotation={'X':(0,math.pi/2,0),'Y':(math.pi/2,0,0),'Z':(0,0,0)}[axis]);o=finish(n,mat);return parent(o,pa)
def egg(n,pos,dim,ma,pa=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=14,radius=1,location=p(pos));o=finish(n,ma);o.dimensions=p(dim);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return parent(o,pa)
def screw(n,pos,diam,axis,pa,mat=chrome):
 cc(n+' cap',pos,diam,1.1,mat,axis,pa); x,y,z=pos
 if axis=='Z':bb(n+' key slot',(x,y,z+.57),(diam*.58,diam*.11,.14),dk,0,pa)
 elif axis=='Y':bb(n+' key slot',(x,y-.57,z),(diam*.58,.14,diam*.11),dk,0,pa)
def rings(n,a,b,c,rad,d,mat,pa):
 for i in range(c):
  t=i/(c-1);q=tuple(x*(1-t)+y*t for x,y in zip(a,b));cc(n+' '+str(i),q,rad,d,mat,'X',pa)
R=assembly('KS4523D',description='Right-hand 4523D; 90 degree vertical ribbon accessory; a training reconstruction, not CAD')
body=assembly('Enclosure',(0,0,0),R)
# Broad base with operator re-entrant edge (visible between palm supports), rear cabinet on base;
# both at real nominal envelope, but shape coordinates are photograph-based not as-built.
plan=[(-267,-350),(-144,-350),(-124,-346),(-108,-333),(-88,-315),(-63,-308),(63,-308),(88,-315),(108,-333),(124,-346),(144,-350),(267,-350),(299,-339),(323,-315),(336,-285),(340,-265),(340,257),(332,282),(309,322),(275,346),(246,350),(-246,350),(-275,346),(-309,322),(-332,282),(-340,257),(-340,-265),(-336,-285),(-323,-315),(-299,-339)]
slab('Radiused cast base with relieved operator edge',plan,18,75,iv,body,9)
slab('Lower parting line',[(x*.98,y*.98) for x,y in plan],14,20,dk,body,2.2)
for x in [-257,257]:
 for y in [-265,247]:cc('Anti-vibration foot',(x,y,7),49,14,dk,'Z',body)
bb('Lower electronics chassis',(0,151,134),(589,365,119),iv,5,body)
bb('Control fascia left',(-190,-32.4,135.2),(185,5,101),face,2,body)
bb('Control fascia right',(188,-32.4,135.2),(190,5,101),face,2,body)
bb('Front panel equipment fascia',(0,-32,134),(159,4.8,100),iv,2,body)
# Distinct seams and attached rear panel: no undocumented connector identities.
bb('Head enclosure lower flange',(0,126,201),(264,282,18),iv,4,body)
bb('Head enclosure',(0,131,357),(264,294,310),iv,7,body)
bb('Top inset lid',(0,131,521),(257,278,18),iv,6,body)
for x in [-127,127]:bb('Cabinet side folded return',(x,107,357),(2,231,286),iv,1,body)
bb('Head door shadow',(0,-18,349),(237,3,275),dk,4,body)
bb('Head surround upper',(0,-22,406),(240,9,164),iv,4,body)
for x in [-88,88]:bb('Lower access cheek',(x,-22,266),(63,9,118),iv,4,body)
bb('Visible central head opening',(0,-24,269),(109,2,122),dk,1,body)
for x in [-110,110]:
 for z in [225,315,463]:screw('Head service fastener',(x,-27,z),5.2,'Y',body)
bb('Rear face mounting gasket',(0,334,135),(500,4,92),dk,3,body)
bb('Rear service cover inferred',(0,336.5,135),(495,3,87),mdark,3,body)
for x in [-232,232]:
 for z in [102,168]:cc('Captive rear cover fastener',(x,338.8,z),5,2,chrome,'Y',body)
for i in range(22):bb('Rear ventilation slit',(-69+i*6.4,338.4,139),(2.4,1.2,33),dk,.5,body)
# Right side handwheel on head and identification in the appropriate area.
txt('Enclosure badge','K&S   4523D',(-111,-27.5,456),8.8,dk,body)
display=assembly('Digital_Control',(-184,-38,144),body)
bb('Folded display bezel',(0,0,0),(117,9,51),alloy,4,display)
bb('Display recessed rim',(0,-5.1,-1),(91,3,33),dk,1.4,display)
bb('20 x 4 LCD glass',(0,-6.8,-1),(87,.8,29),green,1,display)
txt('Panel title','Digital Control',(-37,-5.3,16),4.7,signs,display)
for k,ttext in enumerate(['SEARCH 1','POWER','TIME','FORCE']):txt('LCD row '+str(k),ttext,(-40,-7.3,7-5.3*k),3.8,ink,display)
# Individual legends are engraved, not a working preset/readout.
power=assembly('Power_Rocker',(-265,-38,153),body)
bb('Rocker retaining frame',(0,0,0),(23,5,30),dk,2,power)
bb('Line power rocker',(0,-3.3,0),(17,4,25),red,2,power)
txt('Rocker I','I',(-.9,-5.5,4),4,signs,power);txt('Rocker O','O',(-1.5,-5.5,-8),4,signs,power)
temp=assembly('Temperature_Panel',(195,-37,146),body)
bb('Heater control bezel',(-46,0,9),(66,4,24),dk,2,temp);bb('Heater dark display',(-47,-2.5,9),(54,1.7,16),red,.7,temp)
for j in range(2):
 for i in range(3):
  cc('Auxiliary membrane control',(10+i*15,-2.5,9-j*15),11,3,gray,'Y',temp)
for i,name in enumerate(['TC','HEATER','MOTOR']):
 x=-44+i*42
 txt('Accessory legend '+name,name,(x-7,-34.8,136),3.4,dk,body)
 cc('Fixture interface ring',(x,-35.5,119),13,3,chrome,'Y',body);cc('Fixture interface inset',(x,-37,119),10,2,dk,'Y',body)
# Figure 4-4 and KTH membrane keypad. Labelled multi-step key groups, center +/- pair, three pairs for search/loop/tail.
panel=assembly('Keypad',(-201,-203,76),R)
bb('Moulded keypad tray',(0,0,0),(137,154,11),iv,6,panel)
bb('Membrane keypad charcoal',(0,0,5.7),(118,137,1.5),face,4,panel)
def key(n,x,y,w,h,color,lab):
 pa=assembly('Key_'+n,(x,y,7.25),panel);bb(n+' keycap',(0,0,0),(w,h,1.8),color,1.0,pa);o=txt(n+' ink',lab,(-.42*len(lab)*2.8,-2,1.05),4.2,dk,pa,True);return pa
for i,lab in enumerate(['ESC','ADD','SAVE','LOAD']):key(lab,-43+i*28,54,23,13,gray,lab)
key('ENTER',-43,31,23,15,gray,'ENTER');key('MANUAL',-43,-13,24,15,gray,'MAN')
for x,y,n,lab in [(13,31,'UP','^'),(13,-9,'DOWN','v'),(-9,10,'LEFT','<'),(35,10,'RIGHT','>'),(13,16,'ADDVALUE','+'),(13,3,'SUBVALUE','-')]:
 key(n,x,y,16 if n in ('LEFT','RIGHT') else 22,10 if n in ('ADDVALUE','SUBVALUE') else 13,gray if n in ('UP','DOWN','LEFT','RIGHT') else alt,lab)
for k,label in enumerate(['SEARCH','LOOP','TAIL']):
 x=-39+36*k
 key(label+'_PLUS',x,-34,22,12,alt,'+');key(label+'_MINUS',x,-57,22,12,alt,'-');txt(label+' printed group',label,(x-9,-47,6.6),4.1,cream,panel,True)
# Multi Mouse, fixed black well; the upper left and right pushbuttons are separate curved shells. Front = -Y in Blender.
cc('Mouse well black perimeter',(217,-215,75.8),152,3.5,dk,'Z',body)
mouse=assembly('Multi_Mouse',(217,-215,80),R,'6:1 fine manipulator (manual p. 1-5, fig 4-2)')
egg('Mouse saucer',(0,0,5),(140,134,23),iv,mouse)
egg('Central hand rest',(0,-11,17),(71,87,43),iv,mouse)
for x,n in [(-16,'Semi_Auto_Trigger'),(16,'Stitch_Trigger')]:
 a=assembly(n,(x,25,25),mouse);o=egg('Press surface',(0,0,0),(31,39,19),cream,a);o.rotation_euler.x=-.23
a=assembly('Manual_Z_Trigger',(-40,-3,15),mouse);bb('Black thumb slider',(0,0,0),(14,24,7),dk,2,a)
# Mechanism: fixed pintles, slotted upper clamp arm, lower horizontal transducer and 0.828in-drop vertical-feed arrangement.
# Fig 5-2 supports topology; pivot offset and mechanism dimensions (except input nominal tool stock) reconstructed.
for x in [-43,43]:cc('Fixed shaft bushing',(x,-16,216),27,13,alloy,'X',body)
head=assembly('Tool_Z',(0,-16,216),R,'Rock about X, not Z translation; negative angle raises tip. 0 = contact.')
cc('Pivot shaft',(0,0,0),19,96,chrome,'X',head)
bb('Pivot yoke',(0,-9,8),(76,51,52),dk,4,head)
cc('Transducer rear seat',(0,-22,-29),39,34,mdark,'Y',head)
cc('Connector retaining ring',(0,-41,-29),34,7,chrome,'Y',head)
cc('Piezo housing',(0,-63,-30),27,41,chrome,'Y',head)
for i in range(3):cc('Coupling groove',(0,-46-i*6,-30),27.4,1,dk,'Y',head)
rod('Tapered transducer shank',(0,-81,-30),(0,-140,-36),13,chrome,head)
rod('Fine front collet',(0,-134,-36),(0,-149,-37),11,warm,head)
cc('Wedge set screw',(5.7,-146,-37),4.1,4.9,chrome,'X',head)
# Blade-like open cantilever pair supporting opposed clamp jaws. Lighter profile vs former solid black block.
for x in [-12,12]:
 vs=[]
 poly=[(-23,16),(-38,22),(-110,12),(-153,-20),(-148,-25),(-103,-2),(-35,-2),(-23,-5)]
 for xa in (x-2,x+2):vs.extend([(xa,y,z) for y,z in poly])
 N=len(poly);solid('Visible clamp link',vs,[tuple(range(N)),tuple(reversed(range(N,2*N)))]+[(j,j+N,(j+1)%N+N,(j+1)%N) for j in range(N)],dk,head,.9)
cc('Upper arm coupling shaft',(0,-45,12),13,38,chrome,'X',head)
cc('Upper clamp back tensioning cylinder',(0,-110,3),18,36,alloy,'X',head);rings('Tensioner knurl',(18,-110,3),(24,-110,3),5,16,1,chrome,head)
clamp0=assembly('Clamp_Jaw_Fixed',(-5.1,-144,-26),head);clamp1=assembly('Clamp_Jaw_Movable',(5.1,-144,-26),head)
for a,xx in [(clamp0,1),(clamp1,-1)]:
 bb('Clamp attachment',(0,0,0),(6,17,7),chrome,1.1,a)
 rod('Finger jaw tip',(0,-3,-2),(xx*4.93,-4.1,-11.5),.84,warm,a)
cc('Wedge cylindrical upper shank',(0,-148,-46.5),1.588,16.2,cer,'Z',head)
# Shaped lower wedge with flat landing foot, rectangular taper at actual microscale.
vs=[]
for z,rx,ry in [(-54.6,.785,.785),(-59.9,.210,.185),(-60.72,.092,.105),(-61,.018,.065)]:
 vs.extend([(-rx,-148-ry,z),(rx,-148-ry,z),(rx,-148+ry,z),(-rx,-148+ry,z)])
solid('Faceted vertical-feed wedge',vs,[(0,1,2,3),(15,14,13,12)]+[(4*k+j,4*k+(j+1)%4,4*k+(j+1)%4+4,4*k+j+4) for k in range(3) for j in range(4)],cer,head)
tip=assembly('Tool_Tip',(0,-148,-61),head,'The rendered apex meets Work_Origin in the neutral pose.')
# Independent manual lifter. Its actual cam shape and travel are not measured.
life=assembly('Tool_Lifter',(-68,-27,222),R)
cc('Cam by left head cheek',(0,0,0),26,10,chrome,'X',life);rod('Tool lifter lever',(0,0,0),(0,-40,-16),5.5,dk,life);cc('Lifter cross handle',(0,-40,-16),10,31,dk,'X',life)
txt('Clamp and tool legend','CLAMP   TOOL',(-119,-27.4,215),4.8,dk,body)
# On-head horizontal spindle. 2-inch spool disc centres 50.8 mm outer diameter.
bb('Cantilever spool bracket',(-14,-89,38),(8,18,55),alloy,2,head)
cc('Spool retaining shaft',(10,-89,59),12,69,chrome,'X',head)
spool=assembly('Feed_Spool',(9,-89,59),head,'Rotation about local X; 50.8 mm outer flange diameter.')
cc('Ribbon wound pack',(0,0,0),41,28,warm,'X',spool)
for x in [-16,16]:
 cc('Pearl spool flange',(x,0,0),50.8,3,cream,'X',spool)
 tor('Spool rolled flange edge',(x,0,0),48.9,1.5,iv,'X',spool)
cc('Spool bore hub',(20,0,0),15,7,chrome,'X',spool);cc('Spool bore through',(24,0,0),6,1,dk,'X',spool)
# Radial witness line on the removable cap lets roll rotation read even at small scale.
bb('Spool cap witness mark',(24.6,2,4),(.5,1.2,6),dk,.1,spool)
for i in range(8):cc('Layered ribbon on spool',(-12+i*3.4,0,0),41.12,.5,gold,'X',spool)
# Inferred guide locations and thread route, model uses teaching ribbon nominal 127 µm by 25 µm.
for i,(x,y,z) in enumerate([(3,-114,48),(0,-143,1)]):
 cc('Ribbon guide axle',(x,y,z),3.1,15,chrome,'X',head)
 cc('Ribbon guide roller',(x,y,z),5.5,7,alloy,'X',head)
for i,(a,b0) in enumerate(zip([(0,-109.49,59),(0,-116.55,48),(0,-145.72,1),(0,-148,-34)],[(0,-116.55,48),(0,-145.72,1),(0,-148,-34),(0,-148,-58)])):
 aa,bb0=Vector(a),Vector(b0); vv=bb0-aa
 ob=bb('Threaded ribbon, inferred visible route',tuple((aa+bb0)*.5),(.127,.025,vv.length),gold,0,head);ob.rotation_mode='QUATERNION';ob.rotation_quaternion=vv.to_track_quat('Z','Y')
# Fine carrier, coarse placement nested, attached holder; no invented motorized stepback.
bb('Stationary bearing base',(0,-161,75),(195,232,8),mdark,3,body)
for x in [-67,67]:cc('Ground guide rail',(x,-162,81),12,183,alloy,'Y',body)
stage=assembly('Stage_XY',(0,-164,87),R,'Fine table; ±7mm assumed symmetric around authored neutral, glTF local X/Z.')
stage2=assembly('Gross_Workholder',(0,0,0),stage,'Coarse slide, 140 mm total; cannot infer actual stop locations.')
cc('Floating work table',(0,0,0),215,8,steel,'Z',stage)
tor('Thin turned lip under float table',(0,0,-2.6),211.4,2.8,chrome,'Z',stage)
for i in [-1,1]:screw('Table captive screw',(i*69,21,4.25),4.5,'Z',stage)
wh=assembly('Workholder',(0,0,0),stage2)
cc('Adjustable holder base flange',(0,0,9),88,10,chrome,'Z',wh)
cc('Adjustable height sleeve',(0,0,22),65,21,alloy,'Z',wh);tor('Sleeve join',(0,0,26),66,2,dk,'Z',wh)
cc('Rotary collar wheel',(0,0,37),125,12,mdark,'Z',wh);cc('Rotary inner drum',(0,0,45),111,7,alloy,'Z',wh)
# Segmented cylindrical open-top shield with an operator-front notch. Based on KTH holder views, not an exact accessory part number.
def ringwall(n):
 V=[]; F=[]; N=84
 for i in range(N+1):
  a=math.radians(-64+308*i/N);h=67
  for rr,z in [(62.5,41),(62.5,h),(59.8,h),(59.8,41)]:V.append((rr*math.cos(a),rr*math.sin(a),z))
 for k in range(N):
  j=4*k;F.extend([(j+m,j+4+m,j+4+(m+1)%4,j+(m+1)%4) for m in range(4)])
 F.extend([(0,3,2,1),(4*N,4*N+1,4*N+2,4*N+3)]);return solid(n,V,F,mdark,wh,.15)
ringwall('Open annular fixture guard with front notch')
for i in range(72):
 a=math.radians(-62+304*i/71);rr=62.55
 ob=bb('Serrated guard grip',(rr*math.cos(a),rr*math.sin(a),47),(1.4,.9,10),alloy,0,wh);ob.rotation_euler.z=a
cc('Inner holder bed',(0,0,49),100,10,alloy,'Z',wh)
bb('Machined teaching fixture insert',(0,0,60.27),(78,37,15),warm,1.6,wh)
for k in (-1,1):
 arm=assembly('Coupon_Clamp_L' if k<0 else 'Coupon_Clamp_R',(k*26,0,66),wh)
 for dy in [-7,7]:
  bb('Spring retainer strip',(0,dy,2),(25,3,1.2),chrome,.36,arm)
 bb('Clamp tip bridge',(-k*11,0,2.1),(3,16,1.3),chrome,.4,arm)
 bb('Slotted bar',(k*2,0,3),(11,16,1.9),chrome,.6,arm)
 screw('Fixture thumb screw',(k*2,0,5.1),7,'Z',arm)
 # Side thumb tabs indicate unlocked holder connection. Not a force model.
 cc('Holder side screw',(k*65,-12,37),9,8,dk,'X',wh)
wo=assembly('Work_Origin',(0,0,68),wh,'Specimen bond plane and coupon top center in neutral. No baked pads or fictitious fixed bond.')
# Stereo head and ocular optics: off-white cast body, black tips, separate gloss eyepieces and bifurcating barrel.
opt=assembly('Optics_Cluster',(0,-85,359),R,'Family-level stereoscope, magnification is not an optical calibration.')
bb('Scope rail clamp',(0,32,-3),(106,79,47),dk,4,opt)
for x in [-55,55]:cc('Focus carrier shaft',(x,25,9),22,39,chrome,'X',opt)
cc('Stereo lower objective housing',(0,-87,-32),66,67,iv,'Z',opt);cc('Objective cell',(0,-87,-69),63,12,dk,'Z',opt);cc('Objective coated glass',(0,-87,-75.4),46,1.5,lens,'Z',opt)
egg('Binocular head cast',(0,-57,32),(122,102,84),iv,opt)
bb('Inclined tube barrel mounting',(0,-51,39),(90,41,43),iv,10,opt)
for j,x in enumerate([-27,27]):
 xx=x*1.12
 for st,en,d,m0 in [((x,-58,47),(xx,-79,66),35,iv),((xx,-77,64),(xx,-103,90),28,dk),((xx,-96,84),(xx,-109,96),35,dk),((xx,-108,95),(xx,-111,98),27,mdark),((xx,-110,97),(xx,-111.6,98.6),20,lens)]:
  rod('Ocular barrel '+str(j),st,en,d,m0,opt)
 for a in [0,1,2]:
  rod('Eyepiece diopter knurl',(xx,-98-a*2,86+a*2),(xx,-99-a*2,87+a*2),35.8,mdark,opt)
for x in [-62,62]:
 fk=assembly('Focus_Knob_L' if x<0 else 'Focus_Knob_R',(x,3,3),opt)
 cc('Knob rim',(0,0,0),39,18,dk,'X',fk);cc('Knob silver cap',(-10 if x<0 else 10,0,0),33,2,chrome,'X',fk)
 for j in range(22):
  a=j*math.tau/22;cc('Knob fluting',(0,19*math.cos(a),19*math.sin(a)),2,15,mdark,'X',fk)
for x in [-46,46]:rod('Fine zoom knurled selector',(x,-55,43),(x*.99,-57,50),13,dk,opt)
lamp=assembly('Spotlight',(91,-21,371),R)
rod('Spotlight aim post',(0,0,0),(0,-20,18),16,iv,lamp)
rod('Spotlight long black barrel',(0,12,112),(0,-72,-80),26,dk,lamp)
rod('Spotlight lower focus',(0,-58,-49),(0,-75,-88),19,mdark,lamp)
rod('Spotlight front optics',(0,-73.2,-84),(0,-75.5,-89),15,lens,lamp)
rod('Steerable work light post',(70,-44,178),(84,-54,205),11,chrome,body)
o=parent(tube('Work light supply/gooseneck',[(84,-54,205),(106,-66,235),(91,-108,244)],7,dk),body)
rod('Work light housing',(91,-108,244),(71,-131,228),24,iv,body);rod('Work light diffuser',(73,-129,229.4),(70.5,-131.6,227.6),19,lens,body)
# Pair of cords into power/head/holder. Visible facsimiles, not electrically specified cabling.
parent(tube('Holder service wire',[(-3,-39,121),(-30,-57,111),(-64,-89,116),(-51,-141,131)],5,dk),body)
# Set a useful local editing view. Visible asset collection has identity transform and local metre scale.
s['Configuration']='K&S 4523D, right-hand hand control; vertical ribbon accessory, 2 inch head spool. Inert training duplicate.'
s['Scale']='m; envelope 0.680 x 0.700 x 0.530 m; internal dimensions approximate except labelled anchors.'
for ar in bpy.context.screen.areas:
 if ar.type=='VIEW_3D':
  view=ar.spaces.active.region_3d;view.view_distance=1.12;view.view_location=(0,0,.24);view.view_rotation=Vector((.69,-1.25,.64)).to_track_quat('Z','Y')
bpy.context.preferences.filepaths.save_version=0;bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(out/'ks4523-workshop.blend'),compress=True)
# Compact web mesh: consolidate rigid cosmetic pieces by moving assembly and material. Keep anatomical/mechanical
# part names and editable fillets in native file. Named Empty nodes retain pivots, split controls and motion ownership.
for ob in list(s.objects):
 if ob.type not in ('CURVE','MESH'):continue
 if ob.type=='CURVE' or ob.modifiers:
  bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.ops.object.convert(target='MESH')
for holder in [o for o in s.objects if o.type=='EMPTY']:
 groups={}
 for ob in list(holder.children):
  if ob.type=='MESH' and ob.data.materials:groups.setdefault(ob.data.materials[0].name,[]).append(ob)
 for matname,sub in groups.items():
  if len(sub)<2:continue
  bpy.ops.object.select_all(action='DESELECT')
  for ob in sub:ob.select_set(True)
  bpy.context.view_layer.objects.active=sub[0];bpy.ops.object.join();bpy.context.object.name=holder.name+' • '+matname
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.export_scene.gltf(filepath=str(out/'ks4523-workshop.glb'),export_format='GLB',export_apply=True,export_extras=True,export_cameras=False,export_lights=False)
