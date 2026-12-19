import bpy, math, os, json
from mathutils import Vector
from math import sin, cos, pi
from pathlib import Path
# Build the complete seven-portion world from the approved Build 4 master.
ROOT=Path(__file__).resolve().parent
SOURCE=Path(os.environ['WORLD_SOURCE'])
SOURCE_MANIFEST=Path(os.environ['WORLD_SOURCE_MANIFEST'])
OUT=Path(os.environ['WORLD_OUT'])
if SOURCE.resolve() == (OUT/'Engineering_World.blend').resolve(): raise ValueError('Use a separate Build 4 input master')
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
scene=bpy.context.scene
scene.frame_set(1)
def mat(prefix): return next(m for m in bpy.data.materials if m.name.startswith(prefix))
sand=mat('Sandstone'); ivory=mat('Ivory'); brass=mat('Brass • machined'); gold=mat('Brass • polished')
steel=mat('Brushed stainless'); dark=mat('Graphite'); ink=mat('Inset lettering'); coral=mat('Coral')
blue=mat('Cobalt'); mint=mat('Mint'); amber=mat('Amber'); pipeglass=mat('Clear conduit'); glass=mat('Optical borosilicate')
glow=mat('Signal blue'); glowcore=mat('Signal white')
target=bpy.data.collections.new('05 · Contribution observatory')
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
# Contribution observatory assets.
zbase=7.70;roadmat=mat('Ivory road inlay')
outline=[(7.52,19.46),(6.96,20.75),(7.20,22.76),(8.32,23.65),(11.2,23.92),(14.48,23.38),(15.25,22.43),(15.16,20.71),(14.39,19.87),(11.54,19.19),(8.65,19.25),(7.52,19.46)]
outline=chain(outline,12)[:-1];N=len(outline);verts=[(x,y,z) for z in (zbase-.55,zbase) for x,y in outline];faces=[tuple(range(N)),tuple(range(2*N-1,N-1,-1))]+[(i,i+N,(i+1)%N+N,(i+1)%N) for i in range(N)]
bevel(mesh('P5 rounded contribution terrace',verts,faces,sand),.18,6)
arch_support('P5 engraved stone arch',11.2,21.45,7.65,3.40,7.16,2.72,5.7)
# Curved-edge contribution calendar, ivory ceramic inset protected by transparent glass.
cx=11.17;cy=22.02;cz=9.25
box('P5 calendar support',(cx,cy,7.89),(6.82,1.76,.37),steel,.135)
for xx in [8.40,13.95]:
 box('P5 bracket',(xx,cy,8.45),(.22,.83,1.12),brass,.08)
box('P5 polished brass calendar frame',(cx,cy,cz),(6.75,.30,2.74),brass,.21)
box('P5 glass calendar enclosure',(cx,cy-.19,cz),(6.59,.15,2.57),glass,.17)
box('P5 ivory calendar backplane',(cx,cy-.276,cz),(6.38,.042,2.40),ivory,.13)
# Placeholder contribution levels are explicitly illustrative, not retrieved GitHub history.
colors=[(.81,.87,.77),(.56,.73,.47),(.30,.59,.29),(.13,.43,.15),(.045,.25,.095)]
greens=[color_mat('P5 concept contribution '+str(i),c,0,.33) for i,c in enumerate(colors)]
import random
random.seed(602)
for i in range(26):
 for j in range(7):
  a=min(4,max(0,int((i/25)*2.8+random.gauss(.7,.8))))
  if random.random()<.16:a=0
  x=cx+(i-12.5)*.226;zz=cz+.21+(3-j)*.218
  box('P5 heatmap concept cell '+str(i)+' '+str(j),(x,cy-.311,zz),(.201,.035,.191),greens[a],.025)
text('P5 profile name','GITHUB  /  @vasan06',(cx,cy-.318,cz+1.065),.18,ink)
text('P5 milestone','1,100 CONTRIBUTIONS',(cx,cy-.322,cz-.71),.161,ink)
text('P5 sample label','MILESTONE  /  SAMPLE GRID',(cx,cy-.322,cz-.995),.081,ink)
# Compact wireless signal device reflects the reference; in final design it can link to confirmed profile/contact.
wx=11.24;wy=20.37;wz=8.23
box('P5 wireless dock',(wx,wy,7.86),(2.74,1.22,.29),steel,.115)
box('P5 wireless housing',(wx,wy,wz),(2.05,.78,.81),ivory,.16)
box('P5 wireless bronze bezel',(wx,wy-.408,wz),(1.78,.09,.61),brass,.09)
darkblue=color_mat('P5 wireless dark display',(.024,.065,.09),.16,.28)
box('P5 wireless display',(wx,wy-.463,wz),(1.62,.034,.48),darkblue,.08)
for rad in [.105,.22,.34]:
 pts=[(wx+rad*cos(t*pi/180),wy-.489,wz-.13+rad*sin(t*pi/180)) for t in range(43,138,9)]
 curve('P5 Wifi luminous arc '+str(rad),pts,.019,glow,5)
ball('P5 wifi signal dot',(wx,wy-.49,wz-.13),.035,glow)
for dx in [-1.14,1.14]:
 cyl('P5 wireless bronze socket',(wx+dx,wy,wz),.20,.27,brass,'X',.025)
 ring('P5 signal port',(wx+dx*1.05,wy,wz),.16,.036,gold,'X')
curve('P5 wifi signal line',[(wx+1.23,wy,wz),(wx+1.73,wy,wz),(wx+2.02,wy-.31,zbase+.20)],.061,pipeglass)
curve('P5 wifi blue core',[(wx+1.23,wy,wz),(wx+1.73,wy,wz),(wx+2.02,wy-.31,zbase+.20)],.016,glow)
# Greenery climbs around the back of the calendar, as in the reference.
leaf=color_mat('P5 olive leaves',(.12,.27,.06),0,.64);leaf2=color_mat('P5 moss leaves',(.29,.43,.11),0,.58)
for ix,iy in [(7.91,22.71),(8.08,23.10),(14.28,22.83),(14.46,22.48),(8.03,20.17)]:
 for k in range(12):
  xx=ix+random.uniform(-.23,.23);yy=iy+random.uniform(-.23,.23);zz=zbase+random.uniform(.06,.35)
  rod('P5 botanical sprig',(ix,iy,zbase+.03),(xx,yy,zz),.013,leaf)
  o=ball('P5 leaf',(xx,yy,zz),.095,[leaf,leaf2][k%2]);o.scale=(.68,1.5,.3);o.rotation_euler=(random.random(),random.random(),random.random()*6)
# Lower central terraces for Portions 6 and 7.
def deck(n,x0,x1,y0,y1,z):
 p=[(x0+.62,y0),(x0,y0+.66),(x0,y1-.65),(x0+.65,y1),(x1-.72,y1),(x1,y1-.65),(x1,y0+.68),(x1-.72,y0),(x0+.62,y0)]
 pp=chain(p,12)[:-1];N=len(pp);vs=[(x,y,h) for h in (z-.48,z) for x,y in pp];fs=[tuple(range(N)),tuple(range(2*N-1,N-1,-1))]+[(i,i+N,(i+1)%N+N,(i+1)%N) for i in range(N)]
 return bevel(mesh(n,vs,fs,sand),.16,5)
def downroad(n,pts):
 p=chain(pts,12);ribbon(n+' sandstone',p,1.45,.40,sand);ribbon(n+' ivory road',[(x,y,z+.013) for x,y,z in p],1.11,.026,roadmat)
 sig=[(x,y,z+.16) for x,y,z in pts];curve(n+' outer glass',sig,.078,pipeglass);curve(n+' blue core',sig,.018,glow)
 for i,(x,y,z) in enumerate(pts[1:-1]):
  if i%2==0:box(n+' ground pier '+str(i),(x,y,(z-.40)/2),(.74,.9,z-.40),sand,.12)
target=bpy.data.collections.new('06 · Analytics and media');scene.collection.children.link(target)
z6=4.50
deck('P6 dashboard terrace',5.22,14.42,11.2,15.92,z6)
arch_support('P6 grounded wide arch',9.78,13.65,8.85,3.2,z6-.45,3.40,3.32)
# Dashboard monitor from the geometry reference: framed data visualisation and video strip.
cx=9.55;cy=13.86;cz=6.42
box('P6 machined dashboard dock',(cx,cy,z6+.16),(7.25,2.36,.32),steel,.15)
box('P6 glass and bronze dashboard frame',(cx,cy,cz),(6.81,.48,3.46),brass,.21)
box('P6 inside dark bezel',(cx,cy-.274,cz),(6.52,.16,3.15),dark,.14)
box('P6 dashboard display',(cx,cy-.365,cz+.35),(6.19,.049,2.30),ivory,.080)
navy=color_mat('P6 navy chart ink',(.06,.12,.19),.06,.4)
purple=color_mat('P6 lavender chart',(.35,.31,.70),.0,.4)
cyan=color_mat('P6 cyan chart',(.17,.56,.78),.0,.4)
text('P6 dashboard label','INTELLIGENT LOG FORENSICS',(cx,cy-.397,cz+1.26),.165,navy)
# Chart shapes are sample visualizations not actual statistics.
for j in range(4):
 zz=cz-.38+j*.40;rod('P6 light chart grid',(cx-2.8,cy-.40,zz),(cx+.85,cy-.4,zz),.012,steel)
for row,col in enumerate([cyan,purple]):
 xx=[-2.77,-2.24,-1.72,-1.20,-.66,-.13,.40,.91]
 h=[.28,.35,.75,.56,.98,.74,1.32,1.20] if row==0 else [.20,.30,.44,.30,.65,.45,.91,1.02]
 v=[(cx+x,cy-.42-row*.012,cz-.40+a) for x,a in zip(xx,h)]+[(cx+x,cy-.42-row*.012,cz-.40) for x in reversed(xx)]
 mesh('P6 chart area '+str(row),v,[tuple(range(len(v)))],col)
# Donut ring built with colored arc sectors.
for k,(f,t,m) in enumerate([(0,118,blue),(118,208,mint),(208,279,amber),(279,360,purple)]):
 v=[]
 for r in [.47,.68]:
  for j in range(25):
   a=math.radians(f+(t-f)*j/24);v.append((cx+2.06+r*cos(a),cy-.425,cz+.32+r*sin(a)))
 fs=[(i,i+1,25+i+1,25+i) for i in range(24)];mesh('P6 donut sector '+str(k),v,fs,m)
# Separate physical editing timeline with sample thumbnails.
box('P6 lower timeline strip',(cx,cy-.365,cz-1.05),(6.19,.045,.79),dark,.055)
text('P6 timeline label','CHAOTICCLIPS',(cx-2.35,cy-.396,cz-.81),.095,ivory)
for k in range(8):
 x=cx-2.67+k*.74;box('P6 film preview '+str(k),(x,cy-.402,cz-1.11),(.64,.022,.36),[purple,cyan,coral,amber][k%4],.025)
 box('P6 film highlight '+str(k),(x,cy-.417,cz-1.15),(.54,.014,.13),[blue,mint,orange if 'orange' in globals() else amber,coral][k%4],.01)
rod('P6 timeline scrub rail',(cx-2.85,cy-.429,cz-1.39),(cx+2.85,cy-.429,cz-1.39),.019,steel)
ball('P6 scrub handle',(cx+.05,cy-.449,cz-1.39),.078,ivory)
for xx in [cx-3.07,cx+3.07]:
 for zz in [cz-1.45,cz+1.45]:cyl('P6 industrial frame bolt',(xx,cy-.369,zz),.085,.045,gold,'Y',.008,verts=12)
# Continuous outer guide on the terrace.
path6=[(6.22,15.29,z6+.16),(5.75,14.19,z6+.16),(5.83,12.32,z6+.16),(7.01,11.58,z6+.16),(10.37,11.52,z6+.16),(13.49,11.71,z6+.16)]
target=bpy.data.collections.new('07 · Mobile and architecture');scene.collection.children.link(target)
z7=2.65
deck('P7 mobile terrace',5.2,14.10,5.78,9.76,z7)
arch_support('P7 grounded stone arch',9.70,7.8,8.55,2.86,z7-.45,3.39,1.69)
# Upright phone mounted in coral and brass frame; screen is a conceptual DayLoop view.
px=8.36;py=8.02;pz=4.83
box('P7 phone machined pedestal',(px,py,z7+.18),(3.27,2.25,.35),steel,.15)
box('P7 phone rear mount',(px,py+.33,pz),(.68,.58,3.77),brass,.12)
box('P7 phone coral cradle',(px,py,pz),(2.50,.34,4.00),coral,.19)
box('P7 phone metallic rim',(px,py-.23,pz),(2.30,.21,3.82),steel,.155)
box('P7 phone graphite bezel',(px,py-.365,pz),(2.14,.07,3.64),dark,.13)
box('P7 phone ivory active display',(px,py-.41,pz),(1.95,.028,3.45),ivory,.12)
text('P7 phone title','DayLoop',(px,py-.432,pz+1.42),.18,ink)
ring('P7 completion ring',(px,py-.447,pz+.79),.46,.066,mint,'Y')
curve('P7 check icon',[(px-.19,py-.459,pz+.81),(px-.03,py-.459,pz+.65),(px+.24,py-.459,pz+.98)],.044,mint,5)
for k in range(4):
 zz=pz+.13-k*.37
 box('P7 task row '+str(k),(px,py-.437,zz),(1.62,.02,.27),[ivory,ivory,ivory,ivory][k],.038)
 ball('P7 task check '+str(k),(px+.62,py-.456,zz),.090,mint if k<3 else amber)
 rod('P7 task sample line '+str(k),(px-.63,py-.455,zz),(px+.34,py-.455,zz),.025,steel)
text('P7 phone footer','HABITS   /   TASKS',(px,py-.434,pz-1.47),.112,ink)
# Stacked transparent technology layers alongside mobile in the visual reference.
for i,(label,m) in enumerate([('DATABASE',mint),('API',amber),('LOGIC',coral),('UI',blue)]):
 zz=z7+.75+i*.69
 for dx in [-.83,.83]:
  if i==0:rod('P7 technology support',(11.57+dx,8.05,z7+.25),(11.57+dx,8.05,z7+3.04),.047,steel)
 box('P7 glass layer '+str(i),(11.57,8.04,zz),(2.39,1.64,.12),glass,.095)
 box('P7 colored tech inset '+str(i),(11.57,8.04,zz+.084),(2.16,1.45,.08),m,.075)
 text('P7 tech layer label '+str(i),label,(11.57,8.04,zz+.128),.15,ivory,(0,0,0))
path7=[(13.92,8.75,z7+.16),(13.50,7.18,z7+.16),(11.87,6.16,z7+.16),(9.08,6.15,z7+.16),(6.32,6.35,z7+.16)]
# Add a physical research terminal to the contribution terrace. No paper claims are invented.
target=next(c for c in bpy.data.collections if c.name.startswith('05 ·'))
box('P5_RESEARCH_BASE',(13.62,20.55,7.86),(1.28,1.08,.25),steel,.09)
box('P5_RESEARCH_CASE',(13.62,20.55,8.12),(1.10,.82,.40),ivory,.06)
for k in range(3):
 box('P5_RESEARCH_PAGE_'+str(k),(13.58+k*.035,20.52+k*.025,8.35+k*.043),(.84,.58,.042),[ivory,steel,ivory][k],.012)
text('P5_RESEARCH_LABEL','RESEARCH',(13.62,20.116,8.12),.115,ink)
# Relocate the complete retained mechanisms as rigid modules, while replaced connectors follow the reference layout.
D={'01':(-10,-7,0),'02':(-13,-1,0),'03':(-38,4,0),'04':(-24,6,0),'05':(6.4,-.7,0),'06':(5,-3.8,0),'07':(-10,.9,0)}
def move(o,d):o.location+=Vector(d)
for c in bpy.data.collections:
 code=c.name[:2]
 if code not in D:continue
 for o in list(c.objects):
  n=o.name
  obsolete=(code=='03' and n.startswith(('CLOUD ascending sandstone road','CLOUD road ivory inlay','CLOUD road foot','CLOUD tapered road pier','CLOUD outer conduit','CLOUD blue filament','CLOUD conduit coupling'))) or (code=='04' and n.startswith(('ARM ascending sandstone road','ARM road ivory inlay','ARM stone pier foot','ARM rounded stone pier','ARM continuous glass conduit','ARM continuous signal filament','ARM perimeter brass union')))
  if obsolete:bpy.data.objects.remove(o,do_unlink=True);continue
  if o.parent is None or o.parent.name not in c.objects:move(o,D[code])
old=next(c for c in bpy.data.collections if c.name.startswith('00 ·'))
for o in list(old.objects):
 if o.name=='GROUND_LEVEL_SANDSTONE':move(o,D['02'])
 elif o.name.startswith(('Descending','Road inset','Channel collar','Carved descending')):bpy.data.objects.remove(o,do_unlink=True)
 else:move(o,D['01'])
# Curved supported roads replace the old linear arrangement. In top view the central hub is front/center,
# cloud is left, robot upper-center, heatmap upper-right, and the two project stations fill the middle.
target=old
roads={
 'identity_hub':[(-5.20,-7.48,2.70),(-4.1,-6.83,2.50),(-4.0,-5.7,1.88),(-4.30,-4.70,.96),(-5.66,-3.44,.53)],
 'hub_cloud':[(-5.64,1.00,.53),(-6.86,2.18,.69),(-7.13,4.04,1.30),(-7.65,6.08,2.18),(-8.27,9.04,3.20)],
 'cloud_arm':[(-7.25,12.55,3.20),(-6.45,14.05,3.46),(-6.93,16.06,4.15),(-7.08,18.27,5.13),(-6.45,20.18,5.72)],
 'arm_heatmap':[(6.84,21.54,5.72),(8.46,21.76,5.90),(10.23,21.50,6.53),(11.95,21.15,7.26),(13.66,20.80,7.70)],
 'heatmap_dashboard':[(20.71,19.80,7.70),(22.08,18.8,7.48),(22.24,16.43,6.62),(21.38,14.06,5.72),(19.09,11.41,4.50)],
 'dashboard_mobile':[(10.39,8.54,4.50),(9.38,8.10,4.44),(7.52,7.75,3.85),(5.63,8.25,3.17),(3.94,8.57,2.65)],
 'mobile_hub':[(.60,6.78,2.65),(.75,5.65,2.38),(1.22,4.48,1.60),(1.03,3.30,.84),(1.11,2.40,.53)]
}
roadPaths={}
for k,points in roads.items():
 p=chain(points,15);ribbon('WORLD_'+k+'_ROAD',p,1.48,.40,sand);ribbon('WORLD_'+k+'_INLAY',[(x,y,z+.016) for x,y,z in p],1.17,.026,roadmat)
 sig=[(x,y,z+.17) for x,y,z in p];roadPaths[k]=sig;curve('WORLD_'+k+'_PIPE',sig[::4]+[sig[-1]],.079,pipeglass,8);curve('WORLD_'+k+'_LIGHT',sig[::4]+[sig[-1]],.020,glow,8)
 for j,(x,y,z) in enumerate(points[1:-1]):
  if z>.95:
   h=z-.36;box('WORLD_'+k+'_PIER_'+str(j),(x,y,h/2),(.77,.94,h),sand,.115)
   box('WORLD_'+k+'_FOOT_'+str(j),(x,y,.09),(1.12,1.25,.18),sand,.10)
# Each platform has a continuous inlaid main guide. The central sorter perimeter joins both roads.
perim={
 'hub':[(-5.68,-3.44,.70),(-5.94,-.6,.70),(-5.64,1.0,.70),(-3.2,2.25,.70),(1.11,2.40,.70),(4.94,1.65,.70),(5.68,-.32,.70),(5.54,-3.45,.70),(2.92,-4.05,.70),(-2.96,-4.05,.70),(-5.68,-3.44,.70)],
 'cloud':[(-8.27,9.04,3.37),(-10.18,9.04,3.38),(-14.60,9.16,3.38),(-17.86,10.33,3.38),(-18.02,12.47,3.38),(-16.51,13.18,3.38),(-11.75,13.30,3.38),(-7.25,12.55,3.37)],
 'arm':[(-6.45,20.18,5.89),(-4.95,20.1,5.9),(-1.50,20.12,5.9),(2.15,20.10,5.9),(5.35,20.28,5.9),(6.84,21.54,5.89)],
 'heatmap':[(13.66,20.80,7.87),(14.35,19.70,7.88),(16.19,19.33,7.88),(18.32,19.28,7.88),(20.71,19.80,7.87)],
 'dashboard':[(19.09,11.41,4.67),(18.80,9.22,4.67),(17.79,8.14,4.67),(14.6,7.67,4.67),(11.28,7.76,4.67),(10.39,8.54,4.67)],
 'mobile':[(3.94,8.57,2.82),(3.35,7.55,2.82),(1.70,7.01,2.82),(.60,6.78,2.82),(-2.6,7.04,2.82),(-4.18,7.99,2.82)]
}
for k,p in perim.items():
 curve('WORLD_'+k+'_PERIMETER_GLASS',p,.082,pipeglass,8);curve('WORLD_'+k+'_PERIMETER_SIGNAL',p,.020,glow,8)
 for j,q in enumerate(p[1:-1:2]):
  o=cyl('WORLD_'+k+'_CLAMP_'+str(j),q,.114,.085,brass,b=.008,verts=24);d=(Vector(p[min(len(p)-1,2*j+2)])-Vector(p[2*j])).normalized();o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
# Router tubes continue from each tray into the perimeter and then the branch network.
oldm=json.loads(SOURCE_MANIFEST.read_text())
def tr(p,d): return [p[i]+d[i] for i in range(3)]
def transps(pts,d):return [tr(p,d) for p in pts]
def tpsection(sec,keys,d):
 for k in keys:sec[k]=transps(sec[k],d)
oldm['hopper']=tr(oldm['hopper'],D['02']);oldm['station_centers']=transps(oldm['station_centers'],D['02'])
oldm['routes']=[transps(r,D['02']) for r in oldm['routes']]
cloud=oldm['cloud'];tpsection(cloud,['anchors','stages'],D['03']);cloud['segments']=[transps(r,D['03']) for r in cloud['segments']];cloud['button']=tr(cloud['button'],D['03']);cloud['path']=perim['cloud'];cloud['ramp']=roads['hub_cloud']
arm=oldm['arm'];tpsection(arm,['gearCenters','lamps','transmission','stages'],D['04'])
for k in ['shoulder','elbow','wrist','pickup','place','button']:arm[k]=tr(arm[k],D['04'])
arm['path']=perim['arm'];arm['ramp']=roads['cloud_arm']
oldm['ramp']=roads['identity_hub']
oldm['offsets']=D
# Platform route spokes form a real path from the hopper through its named exit to each exhibit.
# Reach the left rim or right perimeter using a common foreground manifold; no teleport.
for i,r in enumerate(oldm['routes']):
 x,y,z=r[-1];f=[(x,y,z),(x,-3.11,1.12),(x,-3.75,.76),(x,-4.05,.70)]
 curve('WORLD_OUTLET_'+str(i),f,.122,pipeglass,8);curve('WORLD_OUTLET_LIGHT_'+str(i),f,.017,glow,8)
 # Keep local r for old sorter tests and provide a complete direct route separately.
# Junction and destination sockets are at the physical visible edge, next to the represented mechanism.
destination_cfg=[
 ('Languages & tools',[-12.7,9.10,3.38],.35,'cloud',[-12.0,11.1,4.30]),
 ('Hard & soft skills',[-4.80,20.1,5.90],.50,'arm',[-4.6,22.2,7.05]),
 ('Projects',[14.6,7.67,4.67],.76,'dashboard',[14.55,10.05,6.42]),
 ('Certifications & achievements',[17.0,19.32,7.88],.63,'heatmap',[17.57,21.32,9.25]),
 ('Research & publications',[19.76,19.88,7.88],.63,'research',[20.02,19.85,8.23]),
 ('Contact & profiles',[17.64,19.30,7.88],.63,'wireless',[17.64,19.67,8.23])
]
# Simplify curve coordinates to meaningful control points. These track the same centreline as the physical conduit.
sigroads={k:[(x,y,z+.17) for x,y,z in points] for k,points in roads.items()}
left=[(-5.6,-4.05,.70),(-5.94,-.6,.70),(-5.64,1.0,.70)]
right=[(5.54,-3.45,.70),(5.68,-.32,.70),(4.94,1.65,.70),(1.11,2.40,.70)]
blue_path=sigroads['hub_cloud']+perim['cloud'][:3]
green_path=sigroads['hub_cloud']+perim['cloud']+sigroads['cloud_arm']+perim['arm'][:2]
# Orange and raised right destinations run backwards along the connected mobile/dashboard links.
right_spine=list(reversed(sigroads['mobile_hub']))+[perim['mobile'][2],perim['mobile'][1],perim['mobile'][0]]+list(reversed(sigroads['dashboard_mobile']))
orange_path=right_spine+list(reversed(perim['dashboard']))[:4]
red_path=right_spine+list(reversed(perim['dashboard']))+list(reversed(sigroads['heatmap_dashboard']))+list(reversed(perim['heatmap']))[:3]
def unique(pts):
 q=[]
 for p in pts:
  a=list(p)
  if not q or (Vector(a)-Vector(q[-1])).length>.015:q.append(a)
 return q
destinations=[]
for i,(name,socket,progress,kind,center) in enumerate(destination_cfg):
 x,y,z=oldm['routes'][i][-1]
 lead=[(x,-3.11,1.12),(x,-3.75,.76),(x,-4.05,.70)]
 path=oldm['routes'][i]+lead+(left+(blue_path if i==0 else green_path) if i<2 else right+(orange_path if i==2 else red_path))
 path=unique(path+[socket])
 oldm.setdefault('hub_routes',[]).append(path)
 # Colored dock physically coincident with destination end (a receptacle above the deck).
 ox,oy,oz=socket
 cyl('DEST_DOCK_'+str(i),(ox,oy,oz-.10),.156,.13,brass,b=.015,verts=24)
 ring('DEST_DOCK_RING_'+str(i),(ox,oy,oz),.126,.024,[blue,mint,mat('Tangerine'),coral,mat('Violet') if any(m.name.startswith('Violet') for m in bpy.data.materials) else blue,amber][i])
 destinations.append(dict(name=name,socket=socket,progress=progress,kind=kind,center=center))
oldm['destinations']=destinations
oldm['identity']={'focus':tr([-1.1,0.0,3.6],D['01']),'readout':tr([2.67,-.35,3.36],D['01'])}
oldm['hub']={'button':tr([10.55,-2.72,.83],D['02']),'redraw':tr([15.67,-2.72,.83],D['02']),'focus':[.0,-1,1.75]}
# New scene anchors match model geometry and in-world screen actions.
oldm['finals']={'heatmap':[17.57,21.32,9.25],'research':[20.02,19.85,8.23],'wireless':[17.64,19.67,8.23],'analytics':[14.55,10.06,6.77],'timeline':[14.55,10.06,5.37],'mobile':[-1.64,8.92,4.83],'layers':[1.57,8.94,4.6]}
# Main carrier is a closed loop: sorter->cloud->robot->observatory->dashboard->mobile->sorter.
oldm['path']=unique(perim['hub'][2:3]+sigroads['hub_cloud']+perim['cloud']+sigroads['cloud_arm']+perim['arm']+sigroads['arm_heatmap']+perim['heatmap']+sigroads['heatmap_dashboard']+perim['dashboard']+sigroads['dashboard_mobile']+perim['mobile'][:4]+sigroads['mobile_hub']+list(reversed(perim['hub'][2:5])))
oldm['path']+=oldm['path'][:1]
(OUT/'world_module.json').write_text(json.dumps(oldm,indent=2))
# Studio: warm architectural lighting. Restore a wide view so all seven portions fit.
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for o in scene.objects:
 if o.type=='LIGHT':
  o.location.x-=10;o.location.y+=1;o.location.z+=4;aim(o,(1,8,4))
cam=scene.camera;cam.location=(3,-39,35);aim(cam,(1,8,4.0));cam.data.lens=37
scene.render.resolution_x=1800;scene.render.resolution_y=1080;scene.render.resolution_percentage=100
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Engineering_World.blend'),compress=True)
