import bpy, math, random, os
from mathutils import Vector
from math import sin, cos, pi
MODULE_DIR=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(MODULE_DIR,'geometry')
RENDERS=os.path.join(MODULE_DIR,'renders')
os.makedirs(OUT,exist_ok=True)
os.makedirs(RENDERS,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for m in list(bpy.data.materials): bpy.data.materials.remove(m)
random.seed(14)
scene=bpy.context.scene
def mat(name, color, metallic=0, rough=.4, transmission=0, emission=None, noise=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    n=m.node_tree.nodes; l=m.node_tree.links; p=n.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1); p.inputs['Metallic'].default_value=metallic
    p.inputs['Roughness'].default_value=rough; p.inputs['Transmission Weight'].default_value=transmission
    if emission:
        p.inputs['Emission Color'].default_value=(*color,1); p.inputs['Emission Strength'].default_value=emission
    if noise:
        tex=n.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value=125/noise; tex.inputs['Detail'].default_value=3; tex.inputs['Roughness'].default_value=.68
        bump=n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value=.22; bump.inputs['Distance'].default_value=.013*noise
        l.new(tex.outputs['Fac'],bump.inputs['Height']); l.new(bump.outputs['Normal'],p.inputs['Normal'])
        if name.startswith('Sandstone'):
            ramp=n.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position=.12; ramp.color_ramp.elements[0].color=(*[x*.76 for x in color],1); ramp.color_ramp.elements[1].position=.87; ramp.color_ramp.elements[1].color=(*[min(1,x*1.14) for x in color],1); l.new(tex.outputs['Fac'],ramp.inputs[0]); l.new(ramp.outputs[0],p.inputs['Base Color'])
    return m
sand=mat('Sandstone • fine mineral pores',(.53,.34,.20),0,.73,noise=1.3)
ivory=mat('Ivory • glazed ceramic',(.88,.79,.61),.06,.29,noise=.3)
brass=mat('Brass • machined satin',(.68,.37,.105),.89,.28,noise=.25)
gold=mat('Brass • polished edge',(.83,.55,.19),.92,.21)
steel=mat('Brushed stainless steel',(.4,.41,.41),.85,.27,noise=.25)
dark=mat('Graphite seal',(.045,.047,.05),.24,.35)
ink=mat('Inset lettering',(.035,.055,.065),.2,.38)
coral=mat('Coral lacquer',(.68,.115,.055),.20,.30)
blue=mat('Cobalt enamel',(.027,.23,.58),.4,.25)
mint=mat('Mint enamel',(.12,.59,.44),.25,.31)
amber=mat('Amber enamel',(.9,.47,.08),.35,.27)
glass=mat('Optical borosilicate',(.89,.96,1),0,.095,.97)
pipeglass=mat('Clear conduit glass',(.82,.93,.99),0,.12,.87)
glow=mat('Signal blue emissive',(.035,.5,1),.2,.21,emission=1.7)
glowcore=mat('Signal white-blue core',(.14,.73,1),.1,.18,emission=4)
groundmat=mat('Studio warm surface',(.65,.52,.38),0,.72)
def assign(obj,m):
    obj.data.materials.append(m); return obj
def smooth(obj):
    if obj.type=='MESH':
        for p in obj.data.polygons:p.use_smooth=True
    return obj
def bevel(obj,w=.06,s=3):
    if w:
        mod=obj.modifiers.new('Machined radius','BEVEL'); mod.width=w; mod.segments=s
        mod=obj.modifiers.new('Weighted surface normals','WEIGHTED_NORMAL')
    return obj
def box(name,loc,size,m,b=.05):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o=bpy.context.object; o.name=name; o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); assign(o,m); bevel(o,b); return o
def cyl(name,loc,r,d,m,axis='Z',b=.028,verts=64):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=d,location=loc)
    o=bpy.context.object; o.name=name
    if axis=='X': o.rotation_euler[1]=pi/2
    if axis=='Y': o.rotation_euler[0]=pi/2
    assign(o,m);smooth(o);bevel(o,b);return o
def ring(name,loc,major,minor,m,axis='Z'):
    bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=12,location=loc,major_radius=major,minor_radius=minor)
    o=bpy.context.object;o.name=name
    if axis=='X':o.rotation_euler[1]=pi/2
    if axis=='Y':o.rotation_euler[0]=pi/2
    return smooth(assign(o,m))
def ball(name,loc,r,m,scale=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=r,location=loc);o=bpy.context.object;o.name=name
    if scale:o.scale=scale
    return smooth(assign(o,m))
def between(name,a,b,r,m):
    a,b=Vector(a),Vector(b); delta=b-a
    o=cyl(name,(a+b)/2,r,delta.length,m,b=.012,verts=32);o.rotation_euler=delta.to_track_quat('Z','Y').to_euler();return o
def curve(name,pts,r,m,res=20):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=res;cu.bevel_depth=r;cu.bevel_resolution=5
    sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for bp,p in zip(sp.bezier_points,pts):bp.co=p;bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(o);assign(o,m);return o
def text(name,body,loc,size,m,rot=(pi/2,0,0),align='CENTER',depth=.004,bold=False):
    cu=bpy.data.curves.new(name,'FONT');cu.body=body;cu.align_x=align;cu.align_y='CENTER';cu.size=size;cu.extrude=depth;cu.bevel_depth=0;cu.resolution_u=7
    f='/usr/share/fonts/truetype/artifacts/inter/Inter_400Regular.ttf'
    if bold: f='/usr/share/fonts/truetype/artifacts/inter/Inter_700Bold.ttf'
    if os.path.exists(f):cu.font=bpy.data.fonts.load(f)
    o=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=rot;assign(o,m);return o
def bolts(name,x,y,z,r=.052):
    cyl(name,(x,y,z),r,.034,gold,verts=6,b=.003)
    box(name+' slot',(x,y,z+.02),(r*1.25,.012,.004),dark,.001)
# ---------- MODULE GEOMETRY ---------- 
# An organic continuous ribbon segment. The right seam is an explicit interface
# for the adjacent algorithm exhibit; no closed oval plinth.
from mathutils.geometry import interpolate_bezier
def catmull(p0,p1,p2,p3,t):
    return .5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t)
# planar ribbon outline, with a clearly tapered straight joining edge at x=4.8
back=[(-4.88,.06),(-4.69,1.03),(-3.87,1.80),(-2.36,2.03),(-.90,1.84),(.66,1.71),(2.32,1.89),(3.60,1.45),(4.80,1.04)]
front=[(4.80,-.83),(3.52,-1.16),(1.94,-1.88),(.35,-2.24),(-1.37,-2.33),(-3.00,-2.14),(-4.28,-1.33),(-4.78,-.65),(-4.88,.06)]
def interp_chain(points,steps=10):
    arr=[]
    for i in range(len(points)-1):
        a=Vector(points[max(0,i-1)]);b=Vector(points[i]);c=Vector(points[i+1]);d=Vector(points[min(i+2,len(points)-1)])
        for k in range(steps):
            pt=catmull(a,b,c,d,k/steps);arr.append(tuple(pt))
    arr.append(points[-1]);return arr
outline=list(reversed(interp_chain(back)+interp_chain(front)[:-1]))
# build thick ribbon with subtly softened edge. Solid side wall, no floating top.
N=len(outline);verts=[];faces=[]
for zz in [0.02,.52]:
    for xx,yy in outline:verts.append((xx,yy,zz))
faces.append(tuple(range(N-1,-1,-1)));faces.append(tuple(range(N,2*N)))
for i in range(N):faces.append((i,(i+1)%N,(i+1)%N+N,i+N))
me=bpy.data.meshes.new('World ribbon 01 — interface at x=4.8');me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new('WORLD_RIBBON_01',me);bpy.context.collection.objects.link(o);assign(o,sand);bevel(o,.19,7)
# use a material-consistent top, genuine base stands and a custom bent metal equipment platform 
yc=.48;zc=1.84;r=.83
box('Machine mounting base',(-.67,yc,.59),(5.96,1.76,.17),steel,.12)
box('Machine upper deck',(-.67,yc,.73),(5.78,1.61,.14),brass,.09)
for x in [-3.40,2.08]:
    for y in [-.15,1.09]:bolts('Deck fastener',x,y,.812,.054)
# hard mounted axle and bearing pedestals. Shaft and reel clearances are physical.
for i,xx in enumerate([-3.13,1.79]):
    box('Vibration isolator',(xx,yc,.87),(.56,1.06,.16),coral,.065)
    box('Bearing support lower body',(xx,yc,1.20),(.40,.72,.58),ivory,.075)
    box('Bearing support steel face',(xx,yc,1.37),(.43,.48,.29),steel,.055)
    cyl('Bearing brass housing',(xx,yc,zc),.43,.36,brass,'X',.032)
    cyl('Bearing liner',(xx+( -.20 if i==0 else .20),yc,zc),.31,.065,dark,'X',.015)
    cyl('Bearing axle head',(xx+(-.30 if i==0 else .30),yc,zc),.23,.24,steel,'X',.021)
    ring('Bearing outer detail',(xx+(-.39 if i==0 else .39),yc,zc),.18,.025,gold,'X')
    for y in [yc-.36,yc+.36]:bolts('Isolator anchoring bolt',xx,y,.963,.045)
# shared rigid axle, bronze bearing bushings, gap between moving reels
cyl('Common shaft',(-.67,yc,zc),.22,5.03,steel,'X',.022)
for xx in [-2.91,-1.65,-.39,.87,1.65]:
    cyl('Shaft spacer ring',(xx,yc,zc),.38,.055,brass,'X',.012)
cyl('Outboard axle extension',(-3.50,yc,zc),.235,.24,steel,'X',.015)
# fixed end cap with code mark, visibly bolted to axle assembly
cyl('Fixed end flange',(-3.57,yc,zc),.765,.09,brass,'X',.028,96)
cyl('Ivory code end cap',(-3.638,yc,zc),.687,.055,ivory,'X',.02,96)
ring('Fixed flange polished rim',(-3.675,yc,zc),.69,.022,gold,'X')
text('Fixed code emblem','</>',(-3.674,yc,zc),.36,ink,rot=(pi/2,0,-pi/2),bold=True)
for j in range(12):
    angle=2*pi*j/12
    cyl('End cap recessed screw',(-3.69,yc+.65*cos(angle),zc+.65*sin(angle)),.035,.019,steel,'X',.004,12)
# physical icon primitives drawn precisely on the cylindrical face.
def surface_p(xx,u,v,angle,offset=.014):
    radius=r+offset
    yy=-math.sqrt(max(.001,radius*radius-v*v));zz=v
    return (xx+u,yc+yy*cos(angle)-zz*sin(angle),zc+yy*sin(angle)+zz*cos(angle))
def stroke(name,xx,points,angle,material=ink,th=.014):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=th;cu.bevel_resolution=3;cu.resolution_u=3
    sp=cu.splines.new('POLY');sp.points.add(len(points)-1)
    for p,(u,v) in zip(sp.points,points):p.co=(*surface_p(xx,u,v,angle),1)
    ob=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(ob);assign(ob,material);return ob
def loop(cx,cy,r,n=28):return [(cx+r*cos(2*pi*i/n),cy+r*sin(2*pi*i/n)) for i in range(n+1)]
def icon_shapes(icon):
    # symbols aligned within +/- .24 of reel centre; no clipping at sleeve edges.
    if icon=='person':return [loop(0,.12,.085),[(-.20,-.14),(-.18,-.03),(-.10,.025),(.10,.025),(.18,-.03),(.20,-.14),(-.20,-.14)]]
    if icon=='cap':return [[(-.25,.075),(0,.208),(.25,.075),(0,-.05),(-.25,.075)],[(-.15,.025),(-.15,-.09),(0,-.17),(.15,-.09),(.15,.025)],[(.25,.075),(.25,-.13)]]
    if icon=='laptop':return [[(-.20,-.09),(-.20,.17),(.20,.17),(.20,-.09),(-.20,-.09)],[(-.20,-.09),(-.25,-.17),(.25,-.17),(.20,-.09)]]
    if icon=='code':return [[(-.10,.16),(-.24,0),(-.10,-.16)],[(.10,.16),(.24,0),(.10,-.16)],[(.055,.19),(-.055,-.19)]]
    if icon=='target':return [loop(0,0,.205),loop(0,0,.11),loop(0,0,.025)]
    if icon=='spark':return [[(0,.23),(.06,.06),(.23,0),(.06,-.06),(0,-.23),(-.06,-.06),(-.23,0),(-.06,.06),(0,.23)]]
    if icon=='book':return [[(0,-.16),(-.22,-.09),(-.22,.17),(0,.10),(.22,.17),(.22,-.09),(0,-.16),(0,.10)]]
    if icon=='building':return [[(-.22,.11),(0,.24),(.22,.11),(-.22,.11)],[(-.18,.09),(-.18,-.15)],[(0,.09),(0,-.15)],[(.18,.09),(.18,-.15)],[(-.24,-.15),(.24,-.15)]]
    if icon=='calendar':return [[(-.21,-.18),(-.21,.15),(.21,.15),(.21,-.18),(-.21,-.18)],[(-.21,.055),(.21,.055)],[(-.1,.22),(-.1,.11)],[(.1,.22),(.1,.11)]]
    if icon=='cloud':return [[(-.13,-.12),(-.22,-.065),(-.23,.025),(-.17,.10),(-.09,.11),(-.01,.21),(.11,.19),(.17,.10),(.23,.05),(.23,-.05),(.15,-.12),(-.13,-.12)]]
    if icon=='network':return [loop(-.15,.13,.065),loop(.15,.13,.065),loop(0,-.16,.065),[(-.10,.075),(-.02,-.10)],[(.10,.075),(.02,-.10)],[(-.085,.13),(.085,.13)]]
    if icon=='check':return [[(-.20,0),(-.06,-.13),(.22,.15)]]
    return [loop(0,0,.18)]
reels=[
    (-2.24,'ABOUT',[('person','ABOUT'),('code','BUILD'),('target','FOCUS'),('spark','MINDSET')]),
    (-.89,'EDUCATION',[('cap','EDUCATION'),('building','PSG CAS'),('calendar','2023–28'),('book','SYSTEMS')]),
    (.46,'EXPERIENCE',[('laptop','EXPERIENCE'),('cloud','CLOUD'),('network','SYSTEMS'),('check','DELIVERY')]),
]
# Axle dimensions are fixed; each ceramic barrel can rotate independently.
for k,(xx,name,faceset) in enumerate(reels):
    pivot=bpy.data.objects.new('REEL_'+str(k+1),None);bpy.context.collection.objects.link(pivot);pivot.location=(xx,yc,zc);bpy.context.view_layer.update()
    pivot.empty_display_type='PLAIN_AXES';pivot.empty_display_size=.16
    pieces=[]
    pieces.append(cyl('Ceramic sleeve '+name,(xx,yc,zc),r,1.18,ivory,'X',.03,96))
    # metallic edge collars physically on same rotating sleeve
    for lx in [xx-.585,xx+.585]:
        pieces.append(cyl('Reel edge collar '+name,(lx,yc,zc),.854,.055,brass,'X',.012,96))
        pieces.append(ring('Reel polished collar '+name,(lx,yc,zc),.85,.014,gold,'X'))
    # four deliberately legible physical engravings, one at each 90-degree detent.
    for j,(icon,label) in enumerate(faceset):
        angle=j*pi/2
        for q,pts in enumerate(icon_shapes(icon)):
            pts=[(u,v+.085) for u,v in pts]
            pieces.append(stroke('Reel '+name+' face '+str(j)+' icon '+str(q),xx,pts,angle))
        pl=surface_p(xx,0,-.245,angle,.018)
        pieces.append(text('Reel '+name+' face '+str(j)+' engraving',label,pl,.113,ink,rot=(pi/2+angle,0,0),depth=.001,bold=True))
        # a fine colored indexing tick on the outer edge.
        p1=surface_p(xx,.46,.31,angle,.025);p2=surface_p(xx,.46,.38,angle,.025)
        pieces.append(between('Index tick '+name,p1,p2,.022,[blue,mint,coral][k]))
    for ob in pieces:ob.parent=pivot;ob.matrix_parent_inverse=pivot.matrix_world.inverted()
# fixed mechanical idler rings after each independently rotating reel; gap clearance
for xx in [-1.565,-.215]:
    cyl('Fixed narrow axle spacer',(xx,yc,zc),.49,.065,steel,'X',.008)
# brace shafts between supports are visibly mounted, not suspended as decoration
for yy in [yc-.61,yc+.61]:
    between('Longitudinal stabilizer rod',(-3.13,yy,1.02),(1.79,yy,1.02),.047,steel)
    for xx in [-2.7,1.37]:
        cyl('Stabilizer housing',(xx,yy,1.02),.095,.17,brass,'X',.015)
# Three short anchored physical selector medallions & a spin control
# nameplate is carried by the brass deck, no UI panel floating in front of the scene
box('Control deck',(-.83,-1.14,.607),(4.72,.83,.125),steel,.11)
box('Control deck brass inlay',(-.83,-1.14,.682),(4.49,.66,.07),brass,.065)
for xx in [-2.95,1.29]:bolts('Control panel countersunk anchor',xx,-1.14,.73,.047)
def disk_label(name,label,xx,yy,material):
    # flush physical illuminated disc on a machined button stem
    cyl(name+' base',(xx,yy,.77),.29,.105,brass,b=.024)
    cyl(name+' actuator',(xx,yy,.86),.235,.11,material,b=.024)
    ring(name+' collar',(xx,yy,.825),.25,.018,gold)
    text(name+' engraved label',label,(xx,yy,.924),.08,ivory,rot=(0,0,0),depth=.0008,bold=True)
for xx,lab,mm in [(-2.36,'ABOUT',blue),(-1.51,'EDU',mint),(-.66,'WORK',coral)]:
    disk_label('SELECT_'+lab,lab,xx,-1.14,mm)
disk_label('SPIN_CONTROL','SPIN',.45,-1.14,dark)
# tactile amber indicator next to the spinner and physical legend
ball('Control status lamp',(1.05,-1.14,.769),.056,amber,scale=(1,1,.47))

# Low-profile information readout, mechanically hinged to an inset base.
# The lid lies flush when closed, expands into the free right-hand area only.
dx=3.24;dy=.36
box('Readout base footplate',(dx,dy,.585),(1.78,1.14,.13),steel,.085)
box('Readout brass seating plate',(dx,dy,.665),(1.64,1.02,.045),brass,.052)
for xx in [dx-.70,dx+.70]:
    for yy in [dy-.38,dy+.38]:
        bolts('Readout anchor fastener',xx,yy,.696,.035)
hx=dx;hy=dy-.43;hz=.755
for xx in [hx-.67,hx+.67]:
    box('Readout hinge support block',(xx,hy,.73),(.19,.21,.14),brass,.025)
cyl('Readout hinge shaft',(hx,hy,hz),.066,1.45,steel,'X',.012)
hinge=bpy.data.objects.new('READOUT_HINGE',None);bpy.context.collection.objects.link(hinge);hinge.location=(hx,hy,hz);bpy.context.view_layer.update()
plates=[]
plates.append(box('Readout pivot frame',(hx,hy+.44,hz+.01),(1.50,.87,.075),brass,.052))
plates.append(box('Readout surface panel',(hx,hy+.44,hz+.058),(1.40,.77,.023),ivory,.035))
# visible label sits on this physical lid when closed; browser replaces it with detail texture.
plates.append(text('READOUT_LID_LABEL','SIGNAL ORIGIN',(hx,hy+.44,hz+.073),.145,ink,rot=(0,0,0),depth=.001,bold=True))
for ob in plates:ob.parent=hinge;ob.matrix_parent_inverse=hinge.matrix_world.inverted()
# continuous data pipe runs on the ribbon front and exits through the same
# standardized x=4.8 interface (z=.69, y=-.48). The following section will
# extend this geometry, not add an independent island.
path=[(-4.64,.69,.72),(-4.56,.10,.70),(-4.26,-.80,.69),(-3.67,-1.54,.69),(-2.78,-1.89,.69),(-1.47,-2.04,.69),(-.05,-1.98,.69),(1.46,-1.69,.69),(2.65,-1.37,.69),(3.7,-.92,.69),(4.35,-.59,.69),(4.8,-.48,.69)]
curve('WORLD_SIGNAL_PIPE_01',path,.092,pipeglass)
curve('Signal guide blue filament',path,.018,glow)
for idx in [0,2,4,6,8,10,11]:
    p=Vector(path[idx]);t=(Vector(path[min(idx+1,len(path)-1)])-Vector(path[max(0,idx-1)])).normalized()
    co=cyl('Pipe compression coupling',p,.126,.10,brass,b=.012);co.rotation_euler=t.to_track_quat('Z','Y').to_euler()
    for ss in [-.038,.038]:
        co=ring('Pipe coupling gold ridge',p+t*ss,.124,.014,gold);co.rotation_euler=t.to_track_quat('Z','Y').to_euler()
    # compression mounting foot extends to base, all visible brackets grounded
    cyl('Pipe support anchor',(p.x,p.y,.557),.123,.074,steel,b=.012)
    box('Pipe support clamp bridge',(p.x,p.y,.61),(.12,.12,.10),brass,.02)
packet=ball('DATA_PACKET',(-2.94,-1.84,.69),.067,glowcore,scale=(1.8,.95,.95))
# a short attached brass input line, visibly joining axle region to data guide
curve('Mechanism input lead',[(-3.29,.17,1.22),(-3.61,.03,1.16),(-3.76,-.36,.86),(-3.94,-.77,.71),(-4.26,-.80,.69)],.047,blue)
# ground only for rendering, excluded in browser.
ground=box('STUDIO_GROUND',(0,0,-.14),(200,200,.20),groundmat,.01)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,power,color,size,target):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.color=color;o.data.shape='DISK';o.data.size=size;aim(o,target)
area('Large soft warm key',(-5,-5,8),1730,(1,.79,.59),5.2,(0,0,1))
area('Neutral frontal bounce',(4,-6,6),760,(.84,.91,1),4.5,(0,0,1))
area('Warm rim',(1,5,7),1610,(1,.80,.62),4.5,(0,0,1))
area('Gloss strip reflection',(-6,2,5),770,(.86,.92,1),3.5,(-1,0,1))
world=bpy.data.worlds.new('Warm environment');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.48,.40,.32,1);world.node_tree.nodes['Background'].inputs[1].default_value=.35
bpy.ops.object.camera_add(location=(-7.3,-11.9,7.1));cam=bpy.context.object;cam.name='Opening · corner wide';aim(cam,(-.15,-.05,1.10));cam.data.lens=53;scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.samples=120;scene.cycles.use_denoising=False;scene.cycles.adaptive_threshold=.018
scene.render.resolution_x=1600;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-.15
scene.render.image_settings.file_format='PNG';scene.render.filepath=os.path.join(RENDERS,'Portion_01_Roller_Render.png')
# master scene contains actual editable reel pivots and all components.
# Blender animation (optional demonstration) is saved as an explicit action on the reels.
for k in range(3):
    ob=bpy.data.objects['REEL_'+str(k+1)]
    ob.rotation_mode='XYZ';ob.rotation_euler.x=0;ob.keyframe_insert('rotation_euler',frame=1)
    ob.rotation_euler.x=2*pi*(k+2)+pi/2*(k+1);ob.keyframe_insert('rotation_euler',frame=95+k*17)
scene.frame_set(1);scene.frame_end=129
# preserve world interface info for the next partition
import json
with open(os.path.join(MODULE_DIR,'world_module.json'),'w') as f:json.dump({'portion':1,'name':'Signal Origin — identity roller','interface':{'x':4.8,'back_y':1.04,'front_y':-.83,'base_top_z':.52,'base_bottom_z':.02,'pipe_center':[4.8,-.48,.69],'pipe_radius':.092,'pipe_direction':[.97142,.23746,0],'join_strategy':'Extend the existing pipe spline and join sandstone outlines before final bevel.'},'world_order':['Identity roller','Algorithm section','Cloud and code','Crane mechanism','Contributions and research paper','Dashboard','Mobile'],'path':path,'reels':[dict(x=x,name=name,faces=faces) for x,name,faces in reels]},f,indent=2)
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'Portion_01_Roller.blend'))
# render preview of neutral state. 
if os.getenv('QUICK'):
    scene.render.resolution_percentage=57;scene.cycles.samples=28;scene.render.filepath=os.path.join(RENDERS,'quick.png')
if not os.getenv('SKIP_RENDER'):bpy.ops.render.render(write_still=True)
