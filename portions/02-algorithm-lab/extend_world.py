import bpy, math, os, json
from mathutils import Vector
from math import sin, cos, pi
from pathlib import Path
# Open the existing master (or the approved Build 1 baseline). Rebuild only
# its shared ribbon and conduit, leaving the reel assembly unchanged.
ROOT=Path(__file__).resolve().parent
SOURCE=Path(os.environ['WORLD_SOURCE'])  # exact Build 1 baseline, extracted from Git history or rebuilt
OUT=Path(os.environ['WORLD_OUT'])
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
scene=bpy.context.scene
scene.frame_set(1)
if bpy.data.objects.get('SORTER_GATE'): raise RuntimeError('Use the Build 1 master as input; sorter already exists.')
def mat(prefix): return next(m for m in bpy.data.materials if m.name.startswith(prefix))
sand=mat('Sandstone'); ivory=mat('Ivory'); brass=mat('Brass • machined'); gold=mat('Brass • polished')
steel=mat('Brushed stainless'); dark=mat('Graphite'); ink=mat('Inset lettering'); coral=mat('Coral')
blue=mat('Cobalt'); mint=mat('Mint'); amber=mat('Amber'); pipeglass=mat('Clear conduit'); glass=pipeglass.copy();glass.name='Optical borosilicate';p=glass.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.89,.96,1,1);p.inputs['Transmission Weight'].default_value=.97;p.inputs['Roughness'].default_value=.095
glow=mat('Signal blue'); glowcore=mat('Signal white')
def collection(name):
    c=bpy.data.collections.new(name); scene.collection.children.link(c); return c
roller=collection('01 · Signal Origin')
shared=collection('00 · Continuous world')
sorter=collection('02 · Algorithm laboratory')
studio=collection('90 · Studio')
def put(o,c):
    for old in list(o.users_collection): old.objects.unlink(o)
    c.objects.link(o); return o
for o in list(scene.objects):
    target=studio if o.type in ('LIGHT','CAMERA') or o.name=='STUDIO_GROUND' else shared if o.name.startswith(('WORLD_','Signal guide','Pipe compression','Pipe coupling','Pipe support','DATA_PACKET')) else roller
    put(o,target)
bpy.context.view_layer.active_layer_collection=bpy.context.view_layer.layer_collection.children[sorter.name]
for c in list(bpy.data.collections):
    if c not in (roller, shared, sorter, studio) and not c.objects and not c.children: bpy.data.collections.remove(c)
target=sorter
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
# ---- Seamless shared ribbon: the Build 1 control points are preserved.
target=shared
oldpath=[tuple(p.co) for p in bpy.data.objects['WORLD_SIGNAL_PIPE_01'].data.splines[0].bezier_points]
back=[(-4.88,.06),(-4.69,1.03),(-3.87,1.80),(-2.36,2.03),(-.90,1.84),(.66,1.71),(2.32,1.89),(3.60,1.45),(4.80,1.04),(5.52,2.10),(6.60,2.52),(8.40,2.84),(10.25,2.63),(11.62,2.00),(12.45,1.45)]
front=[(12.45,-.42),(11.85,-1.51),(10.8,-2.25),(9.02,-2.62),(7.35,-2.53),(6.18,-1.91),(5.27,-1.22),(4.80,-.83),(3.52,-1.16),(1.94,-1.88),(.35,-2.24),(-1.37,-2.33),(-3.00,-2.14),(-4.28,-1.33),(-4.78,-.65),(-4.88,.06)]
def chain(points,steps=10):
    arr=[]
    for i in range(len(points)-1):
        a,b,c,d=(Vector(points[k]) for k in (max(0,i-1),i,i+1,min(i+2,len(points)-1)))
        for k in range(steps):
            t=k/steps;arr.append(tuple(.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)))
    return arr+[points[-1]]
outline=list(reversed(chain(back)+chain(front)[:-1]))
N=len(outline);verts=[(x,y,z) for z in (.02,.52) for x,y in outline]
faces=[tuple(range(N-1,-1,-1)),tuple(range(N,2*N))]+[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)]
for n in ['WORLD_RIBBON_01','WORLD_SIGNAL_PIPE_01','Signal guide blue filament']:
    bpy.data.objects.remove(bpy.data.objects[n],do_unlink=True)
ribbon=bevel(mesh('WORLD_RIBBON',verts,faces,sand),.19,7)
path=oldpath+[(5.30,-.64,.69),(6.10,-1.40,.69),(7.43,-2.09,.69),(9.13,-2.19,.69),(10.66,-1.89,.69),(11.67,-1.17,.69),(12.45,-.08,.69)]
curve('WORLD_SIGNAL_PIPE',path,.092,pipeglass);curve('Signal guide blue filament',path,.018,glow)
for i in [13,15,17,18]:
    p=Vector(path[i]);v=(Vector(path[min(i+1,len(path)-1)])-Vector(path[i-1])).normalized()
    o=cyl('Pipe compression coupling',p,.126,.10,brass,b=.012);o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    for s in [-.038,.038]:
        o=ring('Pipe coupling gold ridge',p+v*s,.124,.014,gold);o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    cyl('Pipe support anchor',(p.x,p.y,.557),.123,.074,steel,b=.012);box('Pipe support clamp bridge',(p.x,p.y,.61),(.12,.12,.10),brass,.02)
# ---- Sorter itself. The base, posts and brackets carry every elevated part.
target=sorter
cx=8.53
box('Sorter lower mounting deck',(cx,.28,.60),(5.92,3.15,.18),steel,.13)
box('Sorter brass deck',(cx,.28,.728),(5.78,3.01,.10),brass,.085)
for x in [5.75,11.31]:
    for y in [-1.12,1.68]:bolt('Deck anchor',x,y,.792)
# Physical title on the front face of the deck, not floating text.
box('Algorithm laboratory plaque',(cx,-1.37,.79),(2.92,.11,.23),ivory,.035)
text('ALGORITHM LABORATORY','ALGORITHM LABORATORY',(cx,-1.432,.79),.126,ink)
# Rack: two bolted rear posts and a crossbar supporting decision manifold/hopper.
for x in [7.86,9.20]:
    box('Sorter foot',(x,1.23,.855),(.47,.60,.15),coral,.055)
    for y in [.99,1.47]:bolt('Foot bolt',x,y,.944,.035)
    box('Rear upright',(x,1.23,1.59),(.24,.28,1.31),steel,.045)
    box('Upright brass cap',(x,1.23,2.25),(.34,.40,.13),brass,.04)
box('Hopper load-bearing crossbeam',(cx,1.23,2.28),(1.67,.39,.18),steel,.04)
box('Manifold support bracket',(cx,.86,2.14),(1.10,.80,.17),brass,.055)
# Open, thick-walled glass hopper, lathed with separate inner and outer shells.
def hopper():
    profile=[(.255,2.43),(.30,2.55),(.46,2.78),(.82,3.32),(.92,3.43),(.87,3.43),(.77,3.30),(.42,2.77),(.25,2.53),(.205,2.43)]
    n=80;vs=[(cx+r*cos(j*2*pi/n),1.13+r*sin(j*2*pi/n),z) for r,z in profile for j in range(n)]
    fs=[(k*n+j,k*n+(j+1)%n,((k+1)%len(profile))*n+(j+1)%n,((k+1)%len(profile))*n+j) for k in range(len(profile)) for j in range(n)]
    return smooth(mesh('Glass hopper · hollow wall',vs,fs,glass))
hopper();ring('Hopper polished glass lip',(cx,1.13,3.43),.895,.025,glass)
cyl('Hopper brass neck housing',(cx,1.13,2.40),.34,.28,brass)
ring('Hopper neck retainer',(cx,1.13,2.54),.29,.033,gold)
ring('Hopper neck lower retainer',(cx,1.13,2.27),.30,.03,gold)
# The classifier is a grounded, visible brass/ivory housing with a front dial.
box('Classifier housing',(cx,.74,2.19),(1.15,.65,.54),steel,.10)
box('Classifier faceplate',(cx,.395,2.19),(.96,.07,.43),ivory,.055)
cyl('SORTER_GATE',(cx,.335,2.19),.18,.085,brass,'Y',.015)
cyl('Gate dark face',(cx,.28,2.19),.122,.040,dark,'Y',.009)
text('Gate mark','Y',(cx,.256,2.19),.14,ivory)
for x in [cx-.36,cx+.36]:
    cyl('Classifier face screw',(x,.35,2.19),.041,.055,gold,'Y',.004,12)
# Color-coded classifier lamps inset into the supporting crossbeam.
for j,c in enumerate([blue,amber,coral]):
    xx=cx+(j-1)*.32
    cyl('Classifier lamp bezel',(xx,.99,2.30),.085,.055,brass,'Y',.009)
    cyl('Classifier lamp '+str(j),(xx,.955,2.30),.057,.036,c,'Y',.009)
# Three diverging paths: each leaves the housing, descends into a tray.
# Each tube has brass compression collars and a physical brace.
routes=[
 [(cx,1.13,3.02),(cx,1.13,2.55),(cx,.74,2.19),(7.94,.72,2.12),(7.08,.40,1.88),(6.91,.02,1.39),(6.91,-.31,1.095)],
 [(cx,1.13,3.02),(cx,1.13,2.55),(cx,.74,2.19),(cx,.35,1.99),(cx,.03,1.48),(cx,-.31,1.095)],
 [(cx,1.13,3.02),(cx,1.13,2.55),(cx,.74,2.19),(9.12,.72,2.12),(9.98,.40,1.88),(10.15,.02,1.39),(10.15,-.31,1.095)]]
colors=[blue,amber,coral];labels=['DATA','LOGIC','SYSTEMS'];sub=['Python · SQL','DSA · Decisions','APIs · Cloud']
# Each output chute is a true hollow glass tube, not a solid glass rod.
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
motion_routes=[]
for k,(x,c,lab,desc,route) in enumerate(zip([6.91,cx,10.15],colors,labels,sub,routes)):
    # Separate tube starts at its own face of the manifold rather than overlapping the other channels.
    pts=[(cx+[-.46,0,.46][k],.43 if k==1 else .74,2.11 if k==1 else 2.19)]+route[3:]
    samples=hollow_tube('Output glass '+lab,pts)
    motion_routes.append([[cx,1.13,3.07],[cx,1.13,2.55],[cx,.74,2.19]]+samples)
    for idx in (0,len(pts)-1):
        p=Vector(pts[idx]);d=(Vector(pts[min(idx+1,len(pts)-1)])-Vector(pts[max(0,idx-1)])).normalized()
        o=ring('Chute collar '+lab,p,.199,.032,brass);o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    # Low front tray, actual glass walls enclosing balls; steel rail under every wall.
    by=-.39
    box('Tray base '+lab,(x,by,.86),(1.42,1.17,.17),steel,.055)
    box('Tray colored inset '+lab,(x,by,.963),(1.29,1.04,.045),c,.04)
    for dx in [-.66,.66]:
        box('Glass sidewall '+lab,(x+dx,by,1.165),(.065,1.13,.39),glass,.012)
        box('Brass sidewall rail '+lab,(x+dx,by,.995),(.09,1.13,.055),brass,.012)
    box('Glass rear '+lab,(x,by+.54,1.165),(1.27,.065,.39),glass,.012)
    box('Glass front '+lab,(x,by-.54,1.11),(1.27,.065,.28),glass,.012)
    # Braces support output collars over the rear lip.
    for dx in [-.43,.43]:
        rod('Outlet support '+lab,(x+dx,by+.47,.99),(x+dx,by+.47,1.39),.045,brass)
    
    # Clamp ring perpendicular to the tube; braces meet the outer ring only.
    q=Vector(route[-2]);v=(Vector(route[-1])-Vector(route[-3])).normalized()
    clamp=ring('Outlet support clamp '+lab,q,.205,.035,brass);clamp.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    for dx in [-1,1]:rod('Clamp side arm '+lab,(x+dx*.43,by+.47,1.39),(q.x+dx*.23,q.y,q.z),.044,steel)
    # Rounded solid label fascia bolted to tray base; text occupies the face.
    box('Tray label '+lab,(x,-1.04,1.00),(1.30,.15,.25),ivory,.035)
    text('Category '+lab,lab,(x,-1.122,1.04),.151,ink)
    text('Skills '+lab,desc,(x,-1.123,.951),.070,ink)
    # Five stored beads in each output: radius .12; centres safely inside.
    for j,(dx,dy) in enumerate([(-.38,-.17),(-.12,-.17),(.14,-.17),(.40,-.17),(-.26,.11)]):
        ball('Stored '+lab+' '+str(j),(x+dx,by+dy,1.116),.119,c)
# Hopper contents are physically contained in the cone; no suspended or intersecting spheres.
for i,(dx,dy,z,ci) in enumerate([(0,0,2.77,0),(-.23,0,2.98,1),(.22,0,2.98,2),(0,-.23,2.98,0),(0,.23,2.98,2),(-.36,-.18,3.22,2),(-.12,-.20,3.24,0),(.15,-.22,3.24,1),(.36,.10,3.21,0),(.08,.27,3.23,2),(-.22,.24,3.24,1)]):
    ball('Hopper sample '+str(i),(cx+dx,1.13+dy,z),.115,colors[ci])
# Real moving sphere in the browser; rests visibly inside the hopper at start.
moving=ball('SORTER_PACKET',(cx,1.13,3.07),.114,mint)
# Low physical sample button at the left end, with a grounded power pedestal.
box('Sort switch base',(5.91,.03,.84),(.72,.75,.13),steel,.065)
cyl('Sort switch collar',(5.91,.03,.966),.29,.15,brass)
cyl('SORT_CONTROL',(5.91,.03,1.06),.226,.10,mint)
text('Sort switch engraving','SORT',(5.91,.03,1.116),.10,ivory,(0,0,0))
# Data/input cable from shared signal to switch; ends on actual surfaces.
curve('Sorter input lead',[(5.30,-.64,.69),(5.52,-.53,.76),(5.63,-.32,.86),(5.68,.03,.93)],.044,blue)
# ---- Studio setup: original lighting concept, expanded to cover the combined assembly.
target=studio
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for o in studio.objects:
    if o.type=='LIGHT':
        o.location.x+=3.6;o.data.energy*=1.35;o.data.size*=1.25;aim(o,(3.7,0,1))
cam=scene.camera;cam.location=(-1.9,-18.8,10.2);aim(cam,(3.9,.05,1.05));cam.data.lens=41
scene.cycles.samples=100;scene.cycles.use_denoising=False;scene.cycles.adaptive_threshold=.025
scene.render.resolution_x=1800;scene.render.resolution_y=1050;scene.render.resolution_percentage=100
scene.render.filepath=str(OUT/'Engineering_World_Render.png')
# Save next interface and exact shared route.
manifest={'portion':2,'name':'Algorithm laboratory','path':path,'routes':motion_routes,'classes':labels,'interface':{'x':12.45,'back_y':1.45,'front_y':-.42,'base_top_z':.52,'base_bottom_z':.02,'pipe_center':path[-1],'pipe_radius':.092,'pipe_direction':list((Vector(path[-1])-Vector(path[-2])).normalized())},'sorter':{'packet':'SORTER_PACKET','control':'SORT_CONTROL','gate':'SORTER_GATE','hopper_center':[cx,1.13,3.07],'ball_radius':.114,'tube_inner_radius':.158,'tray_centers':[[x,-.39,1.116] for x in [6.91,cx,10.15]]}}
(OUT/'world_module.json').write_text(json.dumps(manifest,indent=2))
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Engineering_World.blend'),compress=True)
if not os.getenv('SKIP_RENDER'):
    if os.getenv('QUICK'):
        scene.render.resolution_percentage=55;scene.cycles.samples=24;scene.render.filepath=str(OUT/'quick.png')
    bpy.ops.render.render(write_still=True)
