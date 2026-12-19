import bpy, os
from mathutils import Vector
from pathlib import Path
p=Path(os.getenv('WORLD_OUT',str(Path(__file__).resolve().parent.parent/'geometry')))
bpy.ops.wm.open_mainfile(filepath=str(p/'Engineering_World.blend'))
s=bpy.context.scene
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
cam=s.camera;cam.location=(1.8,-39,36);aim(cam,(.8,8.0,4.0));cam.data.lens=35
s.render.resolution_x=1920;s.render.resolution_y=1200;s.render.resolution_percentage=100
s.cycles.use_denoising=False;s.cycles.samples=48;s.cycles.adaptive_threshold=.055
s.render.filepath=os.getenv('WORLD_RENDER',str(p.parent/'renders'/'Engineering_World_Render.png'));bpy.ops.render.render(write_still=True)
