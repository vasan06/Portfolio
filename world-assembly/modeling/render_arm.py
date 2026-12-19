import bpy,math,os
from mathutils import Vector
from pathlib import Path
p=Path(os.environ['WORLD_OUT'])
bpy.ops.wm.open_mainfile(filepath=str(p/'Engineering_World.blend'))
s=bpy.context.scene;s.cycles.use_denoising=False;s.cycles.samples=52;s.cycles.adaptive_threshold=.055
s.render.resolution_x=1680;s.render.resolution_y=1000;s.render.resolution_percentage=100
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
cam=s.camera
cam.location=(25.2,2.5,16.15);aim(cam,(24.50,16.13,7.15));cam.data.lens=37
lights=[(o,o.location.copy()) for o in s.objects if o.type=='LIGHT']
for o,loc in lights:
 o.location.x+=5;o.location.y+=7;aim(o,(24,16,7))
s.render.filepath=str(p/'Portion_04_Robotic_Arm_Render.png');bpy.ops.render.render(write_still=True)
for o,loc in lights:o.location=loc;aim(o,(15,8,3.5))
cam.location=(12.50,-37.4,31.5);aim(cam,(14.0,7.0,4.0));cam.data.lens=37
s.cycles.samples=44;s.render.resolution_x=1800;s.render.resolution_y=1080
s.render.filepath=str(p/'Engineering_World_Render.png');bpy.ops.render.render(write_still=True)
