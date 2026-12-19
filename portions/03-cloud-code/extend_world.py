import bpy, math, os, json
from mathutils import Vector
from math import sin, cos, pi
from pathlib import Path
# Open the approved combined Portion 1–2 master and add only Portion 3.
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
target=bpy.data.collections.new('03 · Cloud and code')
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
# Portion 3: a supported, higher terrace behind the lower router.
# Each component depicts a specific stage in the real internship project.
roadmat=mat('Ivory road inlay')
orange=mat('Tangerine')
mintglass=glass.copy();mintglass.name='Mint optical glass';mp=mintglass.node_tree.nodes.get('Principled BSDF')
mp.inputs['Base Color'].default_value=(.19,.92,.74,1);mp.inputs['Transmission Weight'].default_value=.78;mp.inputs['Roughness'].default_value=.12
ambglass=glass.copy();ambglass.name='Amber optical glass';ap=ambglass.node_tree.nodes.get('Principled BSDF');ap.inputs['Base Color'].default_value=(1,.54,.10,1);ap.inputs['Transmission Weight'].default_value=.65;ap.inputs['Roughness'].default_value=.13
screenblue=color_mat('Blue-black display ceramic',(.025,.09,.15),.15,.24)
screenwhite=color_mat('Display ivory',(.85,.9,.91),0,.38)
emint=color_mat('Mint luminous data',(.09,.83,.61),.1,.25)
for m,col,strength in [(emint,(.09,.83,.61),1.6)]:
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=strength
zbase=3.20
ramp_pts=[(18.70,-.38,.53),(19.35,.46,.64),(19.94,1.45,1.22),(20.19,2.58,1.95),(20.13,3.68,2.72),(20.63,4.75,3.20),(21.12,5.55,3.20)]
ramp_path=chain(ramp_pts,14)
ribbon('CLOUD ascending sandstone road',ramp_path,1.62,.38,sand)
ribbon('CLOUD road ivory inlay',[(x,y,z+.014) for x,y,z in ramp_path],1.27,.025,roadmat)
# Sweeping rise buttresses grounded beneath the road, sculpted to taper upward.
for i,(x,y,top,w) in enumerate([(19.90,1.51,1.12,.78),(20.14,2.80,1.90,.90),(20.32,4.03,2.53,1.08)]):
    # Foot width decreases under the deck; rounded contours match the original stone arches.
    h=top-.32
    box('CLOUD road foot '+str(i),(x,y,.10),(w*1.35,1.22,.18),sand,.12)
    box('CLOUD tapered road pier '+str(i),(x,y,.10+h/2),(w,1.03,h),sand,.11)
# Rounded crescent deck, shallow beveled cast sandstone. The open arches remain on ground.
outline=[(19.46,5.1),(19.28,6.55),(19.48,8.34),(20.48,9.34),(22.9,9.74),(26.1,9.55),(29.52,9.45),(31.12,8.7),(31.48,7.15),(31.0,5.63),(29.6,5.03),(26.8,4.76),(23.3,4.74),(20.8,4.78),(19.46,5.1)]
outline=chain(outline,10)[:-1];N=len(outline);verts=[(x,y,z) for z in (2.67,3.20) for x,y in outline]
faces=[tuple(range(N)),tuple(range(2*N-1,N-1,-1))]+[(i,i+N,(i+1)%N+N,(i+1)%N) for i in range(N)]
bevel(mesh('CLOUD TERRACE',verts,faces,sand),.18,6)
arch_support('CLOUD left sculpted arch',22.5,7.25,6.35,3.45,2.68,2.27,1.98)
arch_support('CLOUD right sculpted arch',28.5,7.25,5.55,3.4,2.68,1.92,1.98)
# Outer luminous boundary circles the new terrace. It starts at the approved path endpoint.
signal=[(18.92,-.5,.70),(19.56,.19,.89),(20.52,1.27,1.37),(20.86,2.55,2.10),(20.91,3.60,2.82),(21.39,4.60,3.38),(22.35,5.18,3.38),(24.18,5.14,3.38),(26.18,5.14,3.38),(28.22,5.31,3.38),(30.02,5.64,3.38),(30.88,6.62,3.38),(30.77,7.93,3.38),(29.98,8.71,3.38)]
curve('CLOUD outer conduit',signal,.086,pipeglass);curve('CLOUD blue filament',signal,.022,glow)
for i,p in enumerate(signal):
    if i==0 or i%2:continue
    a=Vector(signal[i-1]);b=Vector(signal[min(i+1,len(signal)-1)]);direction=(b-a).normalized()
    o=cyl('CLOUD conduit coupling '+str(i),p,.122,.09,brass,b=.009,verts=32);o.rotation_euler=direction.to_track_quat('Z','Y').to_euler()
# Individual precision bases, each one mounted on the raised sandstone.
xs=[20.95,23.16,25.37,27.58,29.77]
labels=['NEXT.JS','API GATEWAY','AWS LAMBDA','ZOOM API','DYNAMODB']
short=['Live sessions','Request intake','Orchestration','Meeting service','Session records']
node_cols=[blue,ivory,orange,blue,mint]
for i,(x,label,desc,m) in enumerate(zip(xs,labels,short,node_cols)):
    box('CLOUD_STAGE_'+str(i)+'_BASE',(x,7.08,3.306),(1.97,2.24,.20),steel,.115)
    box('CLOUD_STAGE_'+str(i)+'_DECK',(x,7.08,3.435),(1.86,2.12,.085),brass,.08)
    # Front readable housing, left-hand status light and text.
    box('CLOUD_STAGE_'+str(i)+'_NAME',(x,5.945,3.565),(1.86,.145,.32),ivory,.05)
    text('CLOUD_STAGE_'+str(i)+'_LABEL',label,(x,5.865,3.615),.125,ink)
    text('CLOUD_STAGE_'+str(i)+'_SUB',desc,(x,5.863,3.495),.079,ink)
    for dx in [-.81,.81]:
        for dy in [-.92,.92]:bolt('CLOUD node anchor '+str(i),x+dx,7.08+dy,3.49,.043)
    cyl('CLOUD lamp socket '+str(i),(x-.72,6.12,3.56),.125,.13,brass,b=.012,verts=32)
    ball('CLOUD_LAMP_'+str(i),(x-.72,6.12,3.65),.092,m)
# 0 — frontend device. Real physical mock screen, not a fabricated screenshot of the production UI.
x=xs[0]
box('CLOUD_STAGE_0_screen pedestal',(x,7.2,3.67),(1.16,.80,.36),coral,.09)
box('CLOUD_STAGE_0_tablet frame',(x,7.18,4.39),(1.58,.24,1.52),graphite if 'graphite' in globals() else dark,.12)
box('CLOUD_STAGE_0_bezel',(x,7.035,4.40),(1.45,.07,1.36),ivory,.075)
box('CLOUD_STAGE_0_display',(x,6.988,4.40),(1.32,.027,1.22),screenblue,.05)
text('CLOUD_STAGE_0_display heading','LIVE SESSIONS',(x,6.965,4.90),.119,screenwhite)
box('CLOUD_STAGE_0_schedule card',(x,6.961,4.57),(1.14,.02,.30),screenwhite,.035)
text('CLOUD_STAGE_0_date','SCHEDULE',(x,6.947,4.60),.095,ink)
text('CLOUD_STAGE_0_video','VIDEO SESSION',(x,6.947,4.48),.060,ink)
box('CLOUD_STAGE_0_send card',(x,6.959,4.13),(1.07,.024,.25),mint,.037)
text('CLOUD_STAGE_0_screen action','CREATE SESSION',(x,6.942,4.132),.073,ink)
# 1 — sculpted cloud silhouette, solid extruded ceramic with a bevel.
x=xs[1]
box('CLOUD_STAGE_1_foot',(x,7.17,3.67),(1.38,1.13,.36),ivory,.095)
for dx in [-.45,.45]:cyl('CLOUD cloud brass stanchion',(x+dx,7.14,3.95),.09,.41,steel,b=.01,verts=24)
# Use a closed smoothly sampled cloud-shaped profile; clean front, organic round edges.
shape=[(-.88,-.30),(-.96,-.08),(-.92,.17),(-.78,.34),(-.59,.40),(-.46,.71),(-.19,.83),(.09,.74),(.30,.52),(.50,.58),(.75,.45),(.87,.20),(.94,-.01),(.89,-.24),(.72,-.37),(-.70,-.37),(-.88,-.30)]
cloud=chain(shape,7)[:-1];nc=len(cloud);verts=[(x+u,7.20+side,4.42+v) for side in (-.26,.26) for u,v in cloud]
faces=[tuple(range(nc-1,-1,-1)),tuple(range(nc,2*nc))]+[(i,(i+1)%nc,(i+1)%nc+nc,i+nc) for i in range(nc)]
bevel(mesh('CLOUD_STAGE_1_ceramic cloud',verts,faces,ivory),.12,5)
text('CLOUD_STAGE_1_code symbol','</>',(x,6.927,4.54),.44,ink)
for dx in [-.88,.88]:
    cyl('Gateway brass port',(x+dx,7.18,4.40),.15,.28,brass,'X',.014,verts=32)
    ring('Gateway port ring',(x+dx*1.05,7.18,4.40),.145,.025,gold,'X')
# 2 — function chamber with visible gear and amber acrylic shell.
x=xs[2]
box('CLOUD_STAGE_2_base',(x,7.11,3.66),(1.55,1.35,.33),coral,.09)
box('CLOUD_STAGE_2_amber enclosure',(x,7.12,4.33),(1.50,1.08,1.17),ambglass,.11)
for dx in [-.67,.67]:
    for dy in [-.46,.46]:rod('CLOUD function corner post',(x+dx,7.12+dy,3.82),(x+dx,7.12+dy,4.87),.045,brass)
for z in [3.81,4.87]:
    box('CLOUD function enclosure edge',(x,7.12,z),(1.54,1.10,.105),gold,.038)
# Real toothed ring, separate pivot with local coordinates for animation.
def gear(n,p,r=.46,inner=.18,depth=.13,teeth=16):
    N=teeth*4;vs=[]
    for y in [-depth/2,depth/2]:
        for k in range(N):
            a=2*pi*k/N;rr=r if k%4 in (1,2) else r*.82;vs.append((rr*cos(a),y,rr*sin(a)))
        for k in range(N):
            a=2*pi*k/N;vs.append((inner*cos(a),y,inner*sin(a)))
    fs=[]
    for k in range(N):
        l=(k+1)%N
        fs += [(k,l,N+l,N+k),(2*N+k,3*N+k,3*N+l,2*N+l),(k,2*N+k,2*N+l,l),(N+k,N+l,3*N+l,3*N+k)]
    o=bevel(mesh(n,vs,fs,gold),.025,3);o.location=p;return o
gear('CLOUD_GEAR',(x,6.98,4.29));cyl('Function brushed pivot',(x,6.81,4.29),.17,.24,steel,'Y',.015,verts=32)
text('CLOUD_STAGE_2_function symbol','λ',(x,6.53,4.31),.36,ivory)
# 3 — video API enclosure, front-facing video image symbol and blue status indicator.
x=xs[3]
box('CLOUD_STAGE_3_mount',(x,7.18,3.67),(1.30,.98,.36),coral,.10)
box('CLOUD_STAGE_3_display bezel',(x,7.13,4.34),(1.64,.60,1.18),glass,.12)
box('CLOUD_STAGE_3_display frame',(x,6.79,4.34),(1.56,.10,1.07),steel,.09)
box('CLOUD_STAGE_3_blue screen',(x,6.72,4.34),(1.42,.035,.94),blue,.09)
# video glyph constructed from tangible geometry
box('CLOUD_STAGE_3_video camera',(x-.13,6.693,4.43),(.65,.035,.43),ivory,.06)
shape=[(x+.19,4.53),(x+.52,4.68),(x+.52,4.19),(x+.19,4.34)]
verts=[(a,6.675+b,c) for b in (0,.035) for a,c in shape]
mesh('CLOUD_STAGE_3_video lens',verts,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],ivory)
text('CLOUD_STAGE_3_meeting service','MEETING API',(x,6.691,4.01),.093,ivory)
# 4 — DynamoDB acrylic storage stack with machined rings and illuminated green core.
x=xs[4]
cyl('CLOUD_STAGE_4_database foundation',(x,7.10,3.62),.78,.29,brass,b=.055)
cyl('CLOUD_STAGE_4_database core',(x,7.10,4.28),.48,1.16,dark,b=.045)
for i in range(3):
    z=3.96+i*.43
    cyl('CLOUD_STAGE_4_storage tier '+str(i),(x,7.10,z),.72,.35,mintglass,b=.045)
    ring('CLOUD_STAGE_4_storage rim '+str(i),(x,7.10,z+.16),.697,.034,emint)
    ring('CLOUD database bronze seam '+str(i),(x,7.10,z-.16),.699,.026,gold)
    # narrow inlaid record markers visible through glass
    for a in [0,pi/2,pi,3*pi/2]:
        box('CLOUD database record',(x+.47*cos(a),7.10+.47*sin(a),z),(.08,.08,.21),emint,.008)
cyl('CLOUD_STAGE_4_database lid',(x,7.10,4.99),.73,.16,brass,b=.04)
cyl('CLOUD database top inset',(x,7.10,5.09),.55,.05,mint,b=.02)
# Transparent request pipeline runs across the front of the five stations, independent of the perimeter guide.
# Each station receives the data packet at its real visible port, in architecture order.
anchors=[(x,6.23,3.88) for x in xs]
segments=[]
for i in range(4):
    a,b=anchors[i],anchors[i+1]
    pts=[a,(a[0]+.38,6.12,3.88),(b[0]-.40,6.12,3.88),b]
    samples=hollow_tube('CLOUD_REQUEST_TUBE_'+str(i),pts,.119,.095)
    segments.append(samples)
    curve('CLOUD request filament '+str(i),pts,.013,glow)
    for p in [a,b]:
        cyl('CLOUD request collar',p,.15,.11,gold,'X',.012,verts=28)
    x=(a[0]+b[0])/2
    cyl('CLOUD tube support',(x,6.12,3.68),.068,.29,steel,b=.004,verts=24)
for i,(x,y,z) in enumerate(anchors):
    # A riser links the horizontal data line to each physical stage, not merely a detached pipe.
    curve('CLOUD stage connection '+str(i),[(x,y,z),(x,6.43,z+.15),(x,6.75,z+.29)],.067,pipeglass)
    curve('CLOUD stage blue core '+str(i),[(x,y,z),(x,6.43,z+.15),(x,6.75,z+.29)],.014,glow)
# Prominent physical trigger at the entry point, engraved on the mechanism.
button=[21.07,5.46,3.53]
box('CLOUD_SEND_BASE',(button[0],button[1],3.29),(1.63,.59,.16),steel,.06)
box('CLOUD_SEND_CONTROL',(button[0],button[1],3.43),(1.48,.46,.13),mint,.06)
text('CLOUD_SEND_TEXT','RUN PIPELINE',(button[0],button[1],3.501),.115,ink,(0,0,0))
# One inset title plate associates the real system with the exhibit.
box('CLOUD pipeline title plate',(25.37,8.83,3.29),(5.74,.50,.14),ivory,.06)
text('CLOUD pipeline title','ZOOM LIVE SESSIONS · SOFTMANIA',(25.37,8.83,3.368),.185,ink,(0,0,0))
# Pull the original studio lighting toward the new terrace, preserve warm material palette.
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for o in scene.objects:
    if o.type=='LIGHT':
        o.location.x+=9.0;o.location.y+=2.0;o.location.z+=3.6;o.data.energy*=1.25;o.data.size*=1.1;aim(o,(16,3,2.5))
cam=scene.camera;cam.location=(26.0,-21.0,18.0);aim(cam,(17.4,3.6,2.1));cam.data.lens=34
scene.render.resolution_x=1800;scene.render.resolution_y=1080;scene.render.resolution_percentage=100
manifest=json.loads(Path(os.environ['WORLD_MANIFEST']).read_text())
manifest['path']+=signal[1:];manifest['cloud']={'path':signal,'ramp':ramp_pts,'anchors':anchors,'stages':[[x,7.05,4.28] for x in xs],'segments':segments,'labels':labels,'button':button,'elevation':zbase}
(OUT/'world_module.json').write_text(json.dumps(manifest,indent=2))
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Engineering_World.blend'),compress=True)
