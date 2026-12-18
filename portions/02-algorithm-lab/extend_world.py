import bpy, math, os, json
from mathutils import Vector
from math import sin, cos, pi
from pathlib import Path
# Open the existing master (or the approved Build 1 baseline). Rebuild only
# its shared ribbon and conduit, leaving the reel assembly unchanged.
ROOT=Path(__file__).resolve().parent
SOURCE=Path(os.environ['WORLD_SOURCE'])  # approved standalone Portion 1 Blender master
OUT=Path(os.getenv('WORLD_OUT',str(ROOT)))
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
sorter=collection('02 · Portfolio routing laboratory')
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
# New materials are chosen for the approved palette and six identifiable paths.
def color_mat(name, color, metal=0.0, rough=.28):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    return m
purple=color_mat('Amethyst · ceramic',(.36,.11,.63),.12)
green=color_mat('Verdant · ceramic',(.06,.55,.28),.12)
orange=color_mat('Tangerine · ceramic',(1,.27,.035),.12)
red=color_mat('Vermilion · ceramic',(.75,.045,.055),.12)
yellow=color_mat('Sunflower · ceramic',(1,.71,.05),.1)
roadmat=color_mat('Ivory road inlay',(.77,.65,.49),.0,.65)
colors=[blue,green,orange,red,purple,yellow]
keys=['TOOLS','SKILLS','PROJECTS','ACHIEVEMENTS','RESEARCH','CONTACT']
names=['Tools & languages','Hard & soft skills','Projects','Certifications & achievements','Research & publications','Contact & profiles']
# Shift the entire approved identity machine, its path and its plinth onto level one.
HEIGHT=2.18
for o in list(roller.objects)+list(shared.objects):
    if o.parent is None:o.location.z+=HEIGHT
bpy.context.view_layer.update()
target=shared
# One sculpted sandstone arch holds the first-floor ribbon, with a broad open cutout.
# The rounded top is actually aligned to the underside of the elevated base.
def arch_support(n,xmid,ymid,width,depth,top,inner_rx,inner_rz):
    L=xmid-width/2;R=xmid+width/2
    poly=[(L,.03),(L,top-.32),(L+.22,top),(R-.22,top),(R,top-.32),(R,.03),(xmid+inner_rx,.03)]
    poly += [(xmid+inner_rx*cos(t*pi/36),.03+inner_rz*sin(t*pi/36)) for t in range(1,36)]
    poly += [(xmid-inner_rx,.03)]
    N=len(poly);vs=[(x,ymid+y,z) for y in (-depth/2,depth/2) for x,z in poly]
    fs=[tuple(range(N-1,-1,-1)),tuple(range(N,2*N))]+[(i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N)]
    return bevel(mesh(n,vs,fs,sand),.135,6)
arch_support('Carved first-floor sandstone arch',-.92,.15,7.15,1.76,2.19,2.47,1.62)
# Curved lower deck. Rounded outline instead of a sharp rectangle.
cx=13.1; station_x=[8.30,10.22,12.14,14.06,15.98,17.90]; sy=-1.5
def chain(points,steps=12):
    arr=[]
    for i in range(len(points)-1):
        a,b,c,d=(Vector(points[k]) for k in (max(0,i-1),i,i+1,min(i+2,len(points)-1)))
        for k in range(steps):
            t=k/steps;arr.append(tuple(.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)))
    return arr+[points[-1]]
outline=[(7.14,-.13),(7.33,1.65),(8.46,2.92),(11.45,3.31),(15.0,3.33),(18.35,2.75),(19.2,1.7),(19.42,-.4),(19.0,-2.47),(17.53,-3.29),(13.15,-3.52),(9.6,-3.26),(7.56,-2.48),(7.14,-.13)]
# outline clockwise; reverse for top normals.
outline=chain(outline,9)[:-1];N=len(outline)
verts=[(x,y,z) for z in (.015,.53) for x,y in outline]
faces=[tuple(range(N)),tuple(range(2*N-1,N-1,-1))]+[(i,i+N,(i+1)%N+N,(i+1)%N) for i in range(N)]
platform=bevel(mesh('GROUND_LEVEL_SANDSTONE',verts,faces,sand),.16,6)
# Downhill road has a continuous sculpted top, variable gradient and precisely aligned endpoints.
ramp_pts=[(4.22,-.27,2.71),(4.90,-.05,2.71),(5.90,.34,2.48),(6.65,.64,1.80),(7.32,.70,1.05),(8.08,.55,.55)]
center=chain(ramp_pts,16)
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
ribbon('Descending sculpted sandstone road',center,1.68,.37,sand)
ribbon('Road inset',[(x,y,z+.014) for x,y,z in center],1.32,.023,roadmat)
# Copper-lined blue conduit descends along the road front edge.
signal=[(4.80,-.48,.69+HEIGHT),(5.3,-.63,2.82),(6.0,-.46,2.52),(6.65,-.23,1.95),(7.35,-.18,1.31),(8.06,-.35,.70),(8.00,-.80,.70),(8.0,-2.05,.70),(10.0,-2.65,.70),(13.1,-2.95,.70),(16.8,-2.75,.70),(18.53,-1.95,.70),(18.92,-.5,.70)]
curve('Descending signal casing',signal,.084,pipeglass);curve('Descending luminous blue core',signal,.024,glow)
for i,p in enumerate(signal[1:]):
    if i%2:continue
    a=Vector(signal[max(0,i)]);b=Vector(signal[min(i+2,len(signal)-1)]);t=(b-a).normalized()
    o=cyl('Channel collar',(p[0],p[1],p[2]),.125,.105,brass,b=.012);o.rotation_euler=t.to_track_quat('Z','Y').to_euler()
# Organic downhill support has an open arched side below the sloping roadway.
# The solid ends meet the foundation and deck; it follows the incline rather than using box pillars.
outline2=[(4.94,.04),(4.94,2.32),(5.70,2.22),(6.40,1.72),(7.22,.73),(7.72,.18),(7.72,.04),(7.05,.04),(6.82,.55),(6.53,.91),(6.18,1.14),(5.85,1.19),(5.56,1.03),(5.34,.71),(5.24,.04)]
N2=len(outline2);v2=[(x,.33+y,z) for y in (-.49,.49) for x,z in outline2];f2=[tuple(range(N2-1,-1,-1)),tuple(range(N2,2*N2))]+[(i,(i+1)%N2,(i+1)%N2+N2,i+N2) for i in range(N2)]
bevel(mesh('Carved descending road support',v2,f2,sand),.11,5)
# ---- Destination deck: a functional sorter, not anonymous color bins.
target=sorter
box('Navigation machine steel chassis',(cx,.42,.63),(11.67,4.70,.20),steel,.14)
box('Navigation machine brass top',(cx,.42,.763),(11.52,4.56,.09),brass,.10)
for x in [7.49,18.71]:
    for y in [-1.76,2.50]: bolt('Chassis anchor',x,y,.824,.055)
# central support frame and branching manifold
hy=1.6; hz=3.7
for x in [cx-.78,cx+.78]:
    box('Manifold mounting foot',(x,1.81,.92),(.71,.80,.21),coral,.085)
    box('Manifold steel upright',(x,1.81,1.73),(.32,.35,1.54),steel,.055)
    box('Manifold brass top bracket',(x,1.81,2.52),(.46,.5,.15),brass,.055)
    for dy in [-.27,.27]:bolt('Manifold support bolt',x,1.81+dy,1.045,.05)
box('Main manifold body',(cx,1.14,2.53),(2.77,1.08,.62),steel,.13)
box('Main ivory fascia',(cx,.573,2.52),(2.60,.07,.47),ivory,.06)
# six visible gate apertures.
for i,c in enumerate(colors):
    xx=cx+(i-2.5)*.42
    cyl('Gate bezel '+str(i),(xx,.52,2.52),.17,.085,gold,'Y',.012)
    cyl('Gate light '+str(i),(xx,.466,2.52),.105,.035,c,'Y',.01)
# open glass hopper with rim and shaped thickness
profile=[(.29,2.88),(.34,3.00),(.56,3.30),(.93,3.85),(1.07,4.04),(1.02,4.04),(.88,3.82),(.51,3.28),(.29,2.98),(.24,2.88)]
n=72;vs=[(cx+r*cos(j*2*pi/n),hy+r*sin(j*2*pi/n),z) for r,z in profile for j in range(n)]
fs=[(k*n+j,k*n+(j+1)%n,((k+1)%len(profile))*n+(j+1)%n,((k+1)%len(profile))*n+j) for k in range(len(profile)) for j in range(n)]
smooth(mesh('DRAW_HOPPER',vs,fs,glass));ring('Hopper upper polished lip',(cx,hy,4.04),1.045,.032,glass)
cyl('Hopper neck brass',(cx,hy,2.89),.39,.27,brass);ring('Hopper neck polished ring',(cx,hy,3.02),.35,.035,gold)
for k,(dx,dy,z) in enumerate([(0,0,3.20),(-.28,0,3.45),(.27,.02,3.45),(0,-.26,3.46),(0,.26,3.47),(-.38,-.16,3.70),(-.10,-.22,3.70),(.18,-.24,3.69),(.38,.09,3.71),(.07,.28,3.72),(-.24,.24,3.72),(.00,.03,3.70)]):
    ball('Hopper ball '+str(k),(cx+dx,hy+dy,z),.13,colors[k%6])
motion_routes=[]
for i,(xx,c,key) in enumerate(zip(station_x,colors,keys)):
    outlet_x=cx+(i-2.5)*.42
    # branching curves fan out from six distinct sockets without crossings.
    pts=[(outlet_x,.45,2.52),(outlet_x,.12,2.39),(outlet_x+(xx-outlet_x)*.56,-.23,2.05),(xx,-.73,1.59),(xx,-1.04,1.22),(xx,-1.50,1.225)]
    path=hollow_tube('ROUTE_'+str(i),pts,.155,.128)
    motion_routes.append([[cx,hy,3.55],[cx,hy,3.11],[cx,hy,2.89],[cx,1.12,2.53]]+path)
    for j in (0,2,4):
        p=Vector(pts[j]);d=(Vector(pts[min(j+1,5)])-Vector(pts[max(0,j-1)])).normalized()
        o=ring('Route collar '+key,p,.159,.028,brass);o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
        if j==4:
            rod('Route brace '+key,(xx,-.92,.85),(xx,-.92,1.21),.056,steel)
    box('STATION_'+str(i)+'_BASE',(xx,sy,.927),(1.77,1.39,.22),steel,.07)
    box('STATION_'+str(i)+'_INSET',(xx,sy,1.06),(1.62,1.22,.06),c,.05)
    for dx in [-.80,.80]:
        box('STATION_'+str(i)+'_SIDE',(xx+dx,sy,1.27),(.067,1.30,.40),glass,.015)
        box('Tray brass rail '+key,(xx+dx,sy,1.097),(.09,1.31,.045),gold,.012)
    box('STATION_'+str(i)+'_FRONT',(xx,sy-.63,1.24),(1.53,.065,.32),glass,.012)
    box('STATION_'+str(i)+'_BACK',(xx,sy+.63,1.27),(1.53,.065,.37),glass,.012)
    # engraved front fascia large enough to read, no outside UI.
    box('STATION_'+str(i)+'_NAME',(xx,sy-.71,1.005),(1.75,.145,.35),ivory,.047)
    text('STATION_'+str(i)+'_LABEL',key,(xx,sy-.787,1.052),.126 if i==3 else .162,ink)
    short=['Languages / tools','Hard / soft','Portfolio work','Certificates / awards','Papers / study','Media / contact'][i]
    text('STATION_'+str(i)+'_SUB',short,(xx,sy-.787,.938),.082,ink)
    # a small illuminated bead with an engraved icon marks each destination.
    for j,dx in enumerate([-.52,-.26,.0,.26,.52]):
        ball('Station sample '+key+str(j),(xx+dx,sy-.34,1.218),.108,c)
    # hinged display body; interactive browser animates an equivalent physical portrait panel.
    box('STATION_'+str(i)+'_DISPLAY_BASE',(xx,sy+.42,1.45),(1.55,.29,.11),ivory,.035)
    cyl('STATION_'+str(i)+'_HINGE',(xx,sy+.44,1.49),.085,1.42,brass,'X',.012)
    # Per-station physical redraw button, available without returning manually.
    cyl('Station redraw collar '+key,(xx+.64,sy+.42,1.59),.105,.08,brass,b=.01)
    cyl('REDRAW_STATION_'+str(i),(xx+.64,sy+.42,1.64),.079,.043,ivory,b=.008)
    text('REDRAW_MARK_'+str(i),'R',(xx+.64,sy+.42,1.665),.073,ink,(0,0,0))
# Two large grounded physical controls on center front; set clear visual direction.
for name,label,x,col in [('DRAW_CONTROL','TAP TO DRAW',10.55,mint),('REDRAW_CONTROL','REDRAW',15.67,ivory)]:
    yy=-2.72
    box(name+'_BASE',(x,yy,.615),(1.76,.58,.17),steel,.05)
    box(name+'_PLATE',(x,yy,.73),(1.64,.47,.09),brass,.04)
    box(name,(x,yy,.824),(1.38,.35,.109),col,.058)
    text(name+'_TEXT',label,(x,yy,.882),.115,ink,(0,0,0))
# Connected portfolio insignia on the machine's top, readable during descent.
box('Physical routing identification',(cx,2.22,.866),(3.05,.51,.09),ivory,.05)
text('Physical routing label','PORTFOLIO ROUTER',(cx,2.22,.918),.18,ink,(0,0,0))
# Optional subtle metal fasteners and accent joints; no decorative filler.
for a in [8.3,12.14,15.98,17.9]:
    for b in [-1.85,2.38]:bolt('Precision deck fastener',a,b,.821,.035)
# ---- Stage lighting and camera.
target=studio
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for o in studio.objects:
    if o.type=='LIGHT':
        o.location.x+=7.0;o.location.z+=3.4;o.data.energy*=2.2;o.data.size*=1.5;aim(o,(7.5,0,1.3))
cam=scene.camera;cam.location=(0.5,-24.5,15.6);aim(cam,(7.1,0,2.0));cam.data.lens=38
scene.cycles.samples=48;scene.cycles.use_denoising=False;scene.cycles.adaptive_threshold=.05
scene.render.resolution_x=1600;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.render.filepath=str(OUT/'Portfolio_World_Render.png')
old=json.loads((ROOT.parent/'01-identity-roller/world_module.json').read_text())
manifest={'height':HEIGHT,'path':[[x,y,z+HEIGHT] for x,y,z in old['path']]+signal[1:], 'routes':motion_routes,'station_centers':[[x,sy,1.35] for x in station_x], 'hopper':[cx,hy,3.55], 'labels':names,'keys':keys,'colors':['#257bb8','#32ae71','#ee7b26','#d63f45','#9c65d6','#e3b32e'],'ramp':ramp_pts}
(OUT/'world_module.json').write_text(json.dumps(manifest,indent=2))
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Engineering_World.blend'),compress=True)
