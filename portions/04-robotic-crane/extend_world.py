import bpy, math, os, json
from mathutils import Vector
from math import sin, cos, pi
from pathlib import Path
# Add only the approved fourth exhibit to the canonical Build 3 master.
ROOT=Path(__file__).resolve().parent
SOURCE=Path(os.environ['WORLD_SOURCE'])
OUT=Path(os.environ['WORLD_OUT'])
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
scene=bpy.context.scene
scene.frame_set(1)
def mat(prefix): return next(m for m in bpy.data.materials if m.name.startswith(prefix))
sand=mat('Sandstone'); ivory=mat('Ivory'); brass=mat('Brass • machined'); gold=mat('Brass • polished')
steel=mat('Brushed stainless'); dark=mat('Graphite'); ink=mat('Inset lettering'); coral=mat('Coral')
blue=mat('Cobalt'); mint=mat('Mint'); amber=mat('Amber'); pipeglass=mat('Clear conduit'); glass=mat('Optical borosilicate')
glow=mat('Signal blue'); glowcore=mat('Signal white')
target=bpy.data.collections.new('04 · Robotic automation laboratory')
scene.collection.children.link(target)
def put(o,c):
    for old in list(o.users_collection):old.objects.unlink(o)
    c.objects.link(o);return o
def assign(o,m):
    o.data.materials.append(m); return put(o,target)
def smooth(o):
    for p in o.data.polygons:p.use_smooth=True
    return o
def bevel(o,w=.04,s=3):
    if w:
        m=o.modifiers.new('Machined edge radius','BEVEL');m.width=w;m.segments=s
        o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
def box(n,p,d,m,b=.04):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=n;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return bevel(assign(o,m),b)
def cyl(n,p,r,d,m,axis='Z',b=.018,verts=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=d,location=p);o=bpy.context.object;o.name=n
    if axis=='X':o.rotation_euler.y=pi/2
    if axis=='Y':o.rotation_euler.x=pi/2
    return bevel(smooth(assign(o,m)),b)
def ring(n,p,r,t,m,axis='Z'):
    bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=10,location=p,major_radius=r,minor_radius=t);o=bpy.context.object;o.name=n
    if axis=='X':o.rotation_euler.y=pi/2
    if axis=='Y':o.rotation_euler.x=pi/2
    return smooth(assign(o,m))
def ball(n,p,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=r,location=p);o=bpy.context.object;o.name=n;return smooth(assign(o,m))
def rod(n,a,b,r,m):
    a,b=Vector(a),Vector(b);o=cyl(n,(a+b)/2,r,(b-a).length,m,b=.008,verts=32);o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return o
def curve(n,pts,r,m,res=16):
    cu=bpy.data.curves.new(n,'CURVE');cu.dimensions='3D';cu.resolution_u=res;cu.bevel_depth=r;cu.bevel_resolution=4
    sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for bp,p in zip(sp.bezier_points,pts):bp.co=p;bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
    o=bpy.data.objects.new(n,cu);target.objects.link(o);o.data.materials.append(m);return o
def text(n,s,p,size,m,rot=(pi/2,0,0)):
    cu=bpy.data.curves.new(n,'FONT');cu.body=s;cu.align_x='CENTER';cu.align_y='CENTER';cu.size=size;cu.extrude=.001;cu.resolution_u=5
    f='/usr/share/fonts/truetype/artifacts/inter/Inter_700Bold.ttf'
    if os.path.exists(f):cu.font=bpy.data.fonts.load(f)
    o=bpy.data.objects.new(n,cu);target.objects.link(o);o.location=p;o.rotation_euler=rot;o.data.materials.append(m);return o
def bolt(n,x,y,z,r=.044):
    cyl(n,(x,y,z),r,.034,gold,b=.003,verts=6);box(n+' slot',(x,y,z+.018),(r*1.2,.012,.005),dark,.001)
def mesh(n,verts,faces,m):
    d=bpy.data.meshes.new(n);d.from_pydata(verts,[],faces);d.update();o=bpy.data.objects.new(n,d);target.objects.link(o);d.materials.append(m);return o
def hollow_tube(n,pts,outer=.194,inner=.158):
    temp=curve(n+' centerline',pts,.01,glass)
    spline=temp.data.splines[0]
    # sample cubic segments using the actual evaluated Bezier handles
    from mathutils.geometry import interpolate_bezier
    bpy.context.view_layer.update()
    samples=[]
    for i in range(len(spline.bezier_points)-1):
        a,b=spline.bezier_points[i:i+2]
        seg=interpolate_bezier(a.co,a.handle_right,b.handle_left,b.co,12)
        samples.extend(seg[:-1])
    samples.append(spline.bezier_points[-1].co.copy());bpy.data.objects.remove(temp,do_unlink=True)
    nseg=24;v=[];frames=[]
    for i,p in enumerate(samples):
        t=(samples[min(i+1,len(samples)-1)]-samples[max(0,i-1)]).normalized();u=t.cross(Vector((0,1,0)))
        if u.length<.001:u=t.cross(Vector((1,0,0)))
        u.normalize();w=t.cross(u).normalized();frames.append((p,t))
        for r in (outer,inner):
            for j in range(nseg):v.append(tuple(p+r*(cos(j*2*pi/nseg)*u+sin(j*2*pi/nseg)*w)))
    fs=[]
    for i in range(len(samples)-1):
        for j in range(nseg):
            k=(j+1)%nseg;a=i*2*nseg;b=(i+1)*2*nseg
            fs.extend([(a+j,a+k,b+k,b+j),(a+nseg+k,a+nseg+j,b+nseg+j,b+nseg+k)])
    for i in [0,len(samples)-1]:
        a=i*2*nseg
        for j in range(nseg):
            k=(j+1)%nseg;fs.append((a+j,a+nseg+j,a+nseg+k,a+k))
    smooth(mesh(n,v,fs,glass));return [list(p) for p in samples]
def color_mat(name, color, metal=0.0, rough=.28):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    return m
def arch_support(n,xmid,ymid,width,depth,top,inner_rx,inner_rz):
    L=xmid-width/2;R=xmid+width/2
    poly=[(L,.03),(L,top-.32),(L+.22,top),(R-.22,top),(R,top-.32),(R,.03),(xmid+inner_rx,.03)]
    poly += [(xmid+inner_rx*cos(t*pi/36),.03+inner_rz*sin(t*pi/36)) for t in range(1,36)]
    poly += [(xmid-inner_rx,.03)]
    N=len(poly);vs=[(x,ymid+y,z) for y in (-depth/2,depth/2) for x,z in poly]
    fs=[tuple(range(N-1,-1,-1)),tuple(range(N,2*N))]+[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)]
    return bevel(mesh(n,vs,fs,sand),.135,6)
def chain(points,steps=12):
    arr=[]
    for i in range(len(points)-1):
        a,b,c,d=(Vector(points[k]) for k in (max(0,i-1),i,i+1,min(i+2,len(points)-1)))
        for k in range(steps):
            t=k/steps;arr.append(tuple(.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)))
    return arr+[points[-1]]
def ribbon(n,path,width,thickness,m):
    v=[]
    for i,p in enumerate(path):
        a,b=Vector(path[max(0,i-1)]),Vector(path[min(len(path)-1,i+1)])
        q=Vector((-(b.y-a.y),b.x-a.x,0)).normalized()
        for h in (0,-thickness):
            for sign in (-1,1):
                v.append(tuple(Vector(p)+sign*width/2*q+Vector((0,0,h))))
    f=[]
    for i in range(len(path)-1):
        a=4*i;b=a+4
        f.extend([(a,b,b+1,a+1),(a+2,a+3,b+3,b+2),(a,a+2,b+2,b),(a+1,b+1,b+3,a+3)])
    f += [(0,1,3,2),(len(v)-4,len(v)-2,len(v)-1,len(v)-3)]
    return smooth(bevel(mesh(n,v,f,m),.045,3))
# Stone switchback climbs behind the cloud terrace, then runs left across the upper platform.
roadmat=mat('Ivory road inlay'); orange=mat('Tangerine'); zbase=5.72
ramp=[(29.98,8.71,3.20),(30.95,9.47,3.32),(31.82,10.7,3.80),(32.13,12.05,4.53),(31.81,13.05,5.17),(30.99,13.9,5.72),(29.95,14.29,5.72)]
rp=chain(ramp,16)
ribbon('ARM ascending sandstone road',rp,1.62,.44,sand)
ribbon('ARM road ivory inlay',[(x,y,z+.013) for x,y,z in rp],1.30,.027,roadmat)
for i,(x,y,h,w) in enumerate([(31.56,10.38,3.31,.76),(31.98,11.75,3.97,.86),(31.78,13.02,4.65,1.05)]):
 box('ARM stone pier foot '+str(i),(x,y,.11),(w*1.6,1.44,.21),sand,.12)
 box('ARM rounded stone pier '+str(i),(x,y,h/2+.08),(w,1.07,h),sand,.14)
outline=[(17.4,14.1),(16.91,15.26),(17.13,17.45),(18.65,18.35),(22.5,18.6),(26.3,18.53),(30.3,18.15),(31.62,17.11),(31.65,15.01),(30.8,13.83),(27.8,13.66),(23.0,13.65),(19.30,13.77),(17.4,14.1)]
outline=chain(outline,12)[:-1];N=len(outline)
verts=[(x,y,z) for z in (zbase-.58,zbase) for x,y in outline]
faces=[tuple(range(N)),tuple(range(2*N-1,N-1,-1))]+[(i,i+N,(i+1)%N+N,(i+1)%N) for i in range(N)]
bevel(mesh('ARM TERRACE sandstone',verts,faces,sand),.20,6)
for x,w,r in [(20.6,7.1,2.67),(27.9,7.45,2.83)]: arch_support('ARM sculpted grounded arch '+str(x),x,16.15,w,3.44,zbase-.53,r,4.10)
signal=[(29.98,8.71,3.38),(31.15,9.45,3.5),(32.05,10.69,4.00),(32.39,12.04,4.73),(32.07,13.10,5.35),(31.21,13.90,5.9),(29.76,14.10,5.9),(27.4,14.10,5.9),(25.1,14.10,5.9),(22.6,14.12,5.9),(19.88,14.32,5.9),(17.92,14.94,5.9),(17.54,16.72,5.9),(18.2,17.62,5.9)]
curve('ARM continuous glass conduit',signal,.085,pipeglass);curve('ARM continuous signal filament',signal,.023,glow)
for i in range(1,len(signal),2):
 p=signal[i];d=(Vector(signal[min(i+1,len(signal)-1)])-Vector(signal[i-1])).normalized()
 o=cyl('ARM perimeter brass union '+str(i),p,.126,.105,gold,b=.009,verts=32);o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
# Precision robotic base and two articulated lever arms with anodised joint covers.
sy=16.22; S=(19.43,sy,7.02); l1=2.23;l2=2.05; rest=(22.40,sy,8.22)
def ik(x,z):
 dx=x-S[0];dz=z-S[2];q=math.acos(max(-1,min(1,(dx*dx+dz*dz-l1*l1-l2*l2)/(2*l1*l2))))
 a=math.atan2(dz,dx)+math.atan2(l2*sin(q),l1+l2*cos(q));b=a-q
 E=(S[0]+l1*cos(a),sy,S[2]+l1*sin(a))
 return a,b,E
a,b,E=ik(rest[0],rest[2]);W=rest
box('ARM_STAGE_0_station cast plate',(19.52,16.22,5.87),(2.34,2.37,.28),steel,.16)
cyl('ARM_STAGE_0_turntable bronze',(19.43,sy,6.12),.87,.31,brass,b=.065)
ring('ARM_STAGE_0_rotor inset',(19.43,sy,6.29),.69,.054,gold)
cyl('ARM_STAGE_0_turntable top',(19.43,sy,6.38),.64,.21,ivory,b=.05)
for i in range(8):
 t=2*pi*i/8;bolt('ARM base bolt',19.43+.76*cos(t),sy+.76*sin(t),6.28,.052)
box('ARM_STAGE_0_motor base',(19.43,sy,6.64),(1.02,.87,.56),ivory,.14)
for dy in [-.46,.46]:
 box('ARM_STAGE_0_fork support',(19.43,sy+dy,6.82),(.58,.19,.79),steel,.078)
def joint(prefix,p,r=.37):
 x,y,z=p
 cyl(prefix+'joint shell',p,r,.66,ivory,'Y',.045,verts=64)
 for side in (-1,1):
  cyl(prefix+'brass bearing',(x,y+side*.358,z),r*.91,.11,brass,'Y',.018)
  ring(prefix+'bearing rim',(x,y+side*.425,z),r*.71,.035,gold,'Y')
  cyl(prefix+'blue cap',(x,y+side*.445,z),r*.62,.06,blue,'Y',.018)
  for k in range(5):
   t=2*pi*k/5
   cyl(prefix+'bearing fastener',(x+r*.81*cos(t),y+side*.423,z+r*.81*sin(t)),.033,.026,steel,'Y',.003,verts=8)
def link(prefix,P,Q,th=.48):
 p,q=Vector(P),Vector(Q); mid=(p+q)/2; d=q-p
 o=box(prefix+'ivory cast link',tuple(mid),(d.length-.16,.45,th),ivory,.13);o.rotation_euler.y=-math.atan2(d.z,d.x)
 for side in (-1,1):
  u=tuple(p+Vector((0,side*.255,0))+d*.19);v=tuple(p+Vector((0,side*.255,0))+d*.81)
  rod(prefix+'steel reinforcement',u,v,.065,steel)
  for point in [u,v]:cyl(prefix+'link fastener',point,.105,.10,brass,'Y',.01,verts=16)
joint('ARM_UPPER_',S,.43);link('ARM_UPPER_',S,E,.55)
joint('ARM_FORE_',E,.37);link('ARM_FORE_',E,W,.44)
joint('ARM_WRIST_',W,.25)
# Gripper remains upright while the shoulder and elbow articulate.
x,y,z=W
box('ARM_WRIST_tool block',(x,y,z-.27),(.40,.39,.32),steel,.05)
cyl('ARM_WRIST_linear actuator',(x,y,z-.49),.12,.29,brass,b=.015)
box('ARM_WRIST_gripper crosshead',(x,y,z-.64),(.44,.35,.13),dark,.035)
for dx in [-.15,.15]:
 box('ARM_WRIST_jaw',(x+dx,y,z-.77),(.10,.24,.28),steel,.023)
 box('ARM_WRIST_jaw pad',(x+dx*.67,y,z-.88),(.12,.18,.07),dark,.012)
# Blue hydraulic cable and base power cord; each segment moves with its link.
for prefix,P,Q in [('ARM_UPPER_',S,E),('ARM_FORE_',E,W)]:
 p,q=Vector(P),Vector(Q);mid=(p+q)/2;curve(prefix+'flex cable',[tuple(p+Vector((-.15,.0,.29))),tuple(mid+Vector((0,.0,.42))),tuple(q+Vector((0,.0,.29)))],.055,dark)
curve('ARM base power hose',[(18.30,16.12,6.0),(18.07,16.13,6.38),(18.37,16.14,6.91),(19.02,16.14,7.16)],.073,dark)
# Circuit board, test socket and pickup cradle.
pcb=color_mat('Deep green soldermask',(.032,.19,.13),.22,.32)
chipmat=color_mat('Ceramic chip package',(.035,.045,.053),.08,.33)
cyan=color_mat('Cyan signal ceramic',(.09,.52,.78),.18,.21)
box('ARM_STAGE_1_testbench metal plinth',(23.08,16.25,5.87),(3.39,2.50,.27),steel,.15)
box('ARM_STAGE_1_testbench coral housing',(23.08,16.25,6.08),(3.12,2.23,.22),coral,.10)
box('ARM_STAGE_1_printed circuit board',(23.08,16.25,6.24),(2.91,2.05,.14),pcb,.042)
for xx in [21.79,24.34]:
 for yy in [15.38,17.12]:bolt('ARM PCB anchor',xx,yy,6.335,.06)
# Board traces, black microcontroller and terminal blocks.
box('ARM_STAGE_1_controller',(22.56,16.75,6.39),(.52,.46,.15),chipmat,.026)
for j in range(6):
 for side in (-1,1):
  box('ARM processor pin',(22.34+j*.088,16.75+side*.27,6.36),(.045,.17,.045),gold,.005)
for j in range(9):
 xx=21.97+j*.28
 curve('ARM PCB copper trace '+str(j),[(xx,15.52,6.317),(xx,15.82,6.317),(xx+.13,15.97,6.317),(xx+.13,16.16,6.317)],.016,gold,4)
 if j%2==0:
  box('ARM_STAGE_1_component '+str(j),(xx,15.55,6.39),(.15,.18,.13),chipmat,.018)
for xx in [23.8,24.08,24.35]:
 cyl('ARM_STAGE_1_capacitor',(xx,16.94,6.48),.092,.31,blue,b=.015,verts=24)
for xx in [21.94,23.36]:
 box('ARM_STAGE_1_socket',(xx,sy,6.35),(.46,.45,.10),dark,.035)
 for side in (-1,1):
  box('ARM gold contact',(xx+side*.15,sy,6.41),(.052,.29,.032),gold,.006)
# Orange test coupon (movable in the runtime).
pickup=(21.94,sy,6.48);place=(23.36,sy,6.48)
box('ARM_PAYLOAD',(pickup[0],pickup[1],pickup[2]),(.26,.28,.13),orange,.02)
# Transparent hopper behind testbench, like the reference. Individual coloured sample balls.
hx=24.08;hy=17.36
cyl('ARM_STAGE_2_hopper mount',(hx,hy,6.50),.39,.34,brass,b=.055)
# open conical glass vessel with wall thickness, not a solid cone
vs=[];fs=[];nn=48
for zz,rr in [(6.65,.23),(7.66,.67),(7.66,.61),(6.72,.17)]:
 for j in range(nn):t=j*2*pi/nn;vs.append((hx+rr*cos(t),hy+rr*sin(t),zz))
for row in range(4):
 for j in range(nn):fs.append((row*nn+j,row*nn+(j+1)%nn,((row+1)%4)*nn+(j+1)%nn,((row+1)%4)*nn+j))
smooth(mesh('ARM_STAGE_2_glass hopper',vs,fs,glass));ring('ARM_STAGE_2_hopper rim',(hx,hy,7.66),.65,.035,glass)
for i,(dx,dy,zz) in enumerate([(0,0,6.85),(-.15,0,7.1),(.14,0,7.12),(0,-.15,7.34),(-.20,.14,7.37),(.20,.16,7.37),(0,.10,7.56),(.33,-.10,7.55),(-.30,-.16,7.56)]):
 ball('ARM_STAGE_2_sample ball '+str(i),(hx+dx,hy+dy,zz),.149,[orange,blue,mint,coral,amber][i%5])
# Three instrument lamps and their looping black signal cables.
lamp_colors=[mint,amber,coral];lamps=[]
box('ARM_STAGE_3_indicator pedestal',(26.04,16.21,5.91),(2.26,1.75,.36),steel,.11)
for i,xx in enumerate([25.38,26.04,26.70]):
 cyl('ARM_STAGE_3_lamp brass stem '+str(i),(xx,16.18,6.42),.096,.87,brass,b=.014)
 cyl('ARM_STAGE_3_lamp bezel '+str(i),(xx,16.18,6.86),.19,.19,gold,b=.018)
 o=ball('ARM_LAMP_'+str(i),(xx,16.18,7.02),.17,lamp_colors[i]);lamps.append([xx,16.18,7.02])
 curve('ARM signal loop wire '+str(i),[(xx,16.30,6.97),(xx,16.77,7.65),(xx,17.16,7.45),(xx,17.12,6.10)],.048,dark)
# Machined gear teeth around the orange gear, visible through transparent housing.
gx=28.14;gy=16.33;gz=6.93
box('ARM_STAGE_4_gearbox base',(gx,gy,5.91),(1.98,1.91,.36),steel,.12)
box('ARM_STAGE_4_glass housing',(gx,gy,6.92),(1.75,1.42,1.83),glass,.13)
for dx in (-.75,.75):
 for dy in (-.56,.56):rod('ARM gearbox corner post',(gx+dx,gy+dy,6.11),(gx+dx,gy+dy,7.73),.059,brass)
def gear(prefix,p,r,n):
 x,y,z=p;cyl(prefix+'hub',p,r*.81,.22,brass,'Y',.026,verts=48)
 for i in range(n):
  t=2*pi*i/n
  o=box(prefix+'gear tooth',(x+r*cos(t),y,z+r*sin(t)),(.24,.27,.14),gold,.014);o.rotation_euler.y=-t
 cyl(prefix+'central shaft',(x,y-.16,z),r*.28,.22,steel,'Y',.018)
 for k in range(5):
  t=k*2*pi/5;cyl(prefix+'dark hub bolt',(x+r*.50*cos(t),y-.137,z+r*.50*sin(t)),.045,.035,dark,'Y',.005,verts=10)
gear('ARM_GEAR_A_',(gx-.16,gy-.30,gz+.05),.48,16)
gear('ARM_GEAR_B_',(gx+.51,gy-.30,gz-.12),.27,10)
# Transparent horizontal data cell with a blue glowing core and metal end caps.
tx=30.34;ty=16.22;tz=6.56
box('ARM_STAGE_5_transmission pedestal',(tx,ty,5.89),(2.14,1.61,.30),steel,.12)
cyl('ARM_STAGE_5_transmission glass cell',(tx,ty,tz),.35,1.63,glass,'X',.03)
for dx in [-.78,.78]:
 cyl('ARM_STAGE_5_transmission brass end',(tx+dx,ty,tz),.43,.18,brass,'X',.025)
 ring('ARM_STAGE_5_transmission inset',(tx+dx*.94,ty,tz),.349,.042,gold,'X')
for dy in [-.24,.24]:
 rod('ARM steel data cell brace',(tx-.78,ty+dy,tz+.24),(tx+.78,ty+dy,tz+.24),.025,steel)
curve('ARM transmission filament',[(tx-.70,ty,tz),(tx,ty,tz),(tx+.70,ty,tz)],.035,glow,4)
for i,x in enumerate([24.93,27.15,29.17]):
 curve('ARM cell interconnect '+str(i),[(x-.40,15.11,6.06),(x,14.97,6.10),(x+.40,15.11,6.06)],.065,pipeglass)
 curve('ARM interconnect blue core '+str(i),[(x-.40,15.11,6.06),(x,14.97,6.10),(x+.40,15.11,6.06)],.015,glow)
# Readable engraved physical control, no floating navigation.
button=(19.43,14.95,6.00)
box('ARM_RUN_BASE',(button[0],button[1],5.86),(1.75,.56,.20),steel,.065)
box('ARM_RUN_CONTROL',(button[0],button[1],5.995),(1.59,.46,.13),mint,.055)
text('ARM_RUN_TEXT','RUN TEST CELL',(button[0],button[1],6.067),.126,ink,(0,0,0))
for i,(xx,title) in enumerate([(19.43,'ROBOTIC ARM'),(23.08,'TEST CIRCUIT'),(26.04,'SENSOR STATUS'),(28.14,'GEARBOX'),(30.34,'DATA LINK')]):
 box('ARM stage fascia '+str(i),(xx,15.15,6.04),(1.71,.13,.29),ivory,.04)
 text('ARM stage label '+str(i),title,(xx,15.077,6.055),.105,ink)
# Natural low foliage along the far edge, echoing the approved visual reference.
leaf=color_mat('Olive miniature leaves',(.12,.26,.045),0,.6);leaf2=color_mat('Sage miniature leaves',(.28,.42,.095),0,.62)
import random
random.seed(16)
for ix,iy in [(17.77,17.43),(18.30,17.75),(25.72,18.05),(30.98,17.45)]:
 for k in range(8):
  xx=ix+random.uniform(-.27,.27);yy=iy+random.uniform(-.24,.24);zz=zbase+random.uniform(.08,.29)
  rod('ARM botanical stem',(ix,iy,zbase+.02),(xx,yy,zz),.016,leaf)
  o=ball('ARM tiny leaf',(xx,yy,zz),.11,[leaf,leaf2][k%2]);o.scale=(.65,1.48,.29);o.rotation_euler=(random.random(),random.random(),random.random()*6)
# Existing geometry stays unchanged; only studio framing is extended.
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for o in scene.objects:
 if o.type=='LIGHT':o.location.x+=2.0;o.location.y+=4.0;o.location.z+=4.0;o.data.energy*=1.12;aim(o,(20,9,4))
cam=scene.camera;cam.location=(26,-27,24);aim(cam,(13,7,4));cam.data.lens=34
manifest=json.loads(Path(os.environ['WORLD_MANIFEST']).read_text())
manifest['path']+=signal[1:]
manifest['arm']={'ramp':ramp,'path':signal,'elevation':zbase,'shoulder':S,'elbow':E,'wrist':W,'lengths':[l1,l2],'angles':[a,b],'pickup':pickup,'place':place,'gripperDepth':.87,'gearCenters':[(gx-.16,gy-.30,gz+.05),(gx+.51,gy-.30,gz-.12)],'lamps':lamps,'button':button,'transmission':[(tx-.70,ty,tz),(tx+.70,ty,tz)],'stages':[[19.43,16.20,7.6],[23.08,16.25,6.6],[hx,hy,7.15],[26.04,16.18,6.8],[gx,gy,7.0],[tx,ty,tz]]}
(OUT/'world_module.json').write_text(json.dumps(manifest,indent=2))
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Engineering_World.blend'),compress=True)
