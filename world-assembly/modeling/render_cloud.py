import bpy,math,os
from mathutils import Vector
from pathlib import Path
p=Path(os.environ['WORLD_OUT'])
bpy.ops.wm.open_mainfile(filepath=str(p/'Engineering_World.blend'))
s=bpy.context.scene;s.cycles.samples=76;s.cycles.use_denoising=False;s.cycles.adaptive_threshold=.045
s.render.resolution_x=1680;s.render.resolution_y=1000;s.render.resolution_percentage=100
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
cam=s.camera
# The close view is the visual approval target: all five components plus the raised terrace.
cam.location=(23.0,-5.2,13.5);aim(cam,(25.25,7.1,4.0));cam.data.lens=37
lights=[(o,o.location.copy()) for o in s.objects if o.type=='LIGHT']
for o,loc in lights:
 o.location.x+=7.0;o.location.y+=3.0;aim(o,(25,7,4))
s.render.filepath=str(p/'Portion_03_Cloud_Code_Render.png');bpy.ops.render.render(write_still=True)
# Combined scene shares the same lighting and geometry.
for o,loc in lights:o.location=loc;aim(o,(15,3,2.5))
cam.location=(14.5,-28,22);aim(cam,(13.6,2.9,2.4));cam.data.lens=33
s.cycles.samples=64;s.render.resolution_x=1800;s.render.resolution_y=1080
s.render.filepath=str(p/'Engineering_World_Render.png');bpy.ops.render.render(write_still=True)
