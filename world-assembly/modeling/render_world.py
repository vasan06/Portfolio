import bpy,math,os
from pathlib import Path
p=Path(os.getenv('WORLD_OUT',str(Path(__file__).resolve().parent.parent/'geometry')))
bpy.ops.wm.open_mainfile(filepath=str(p/'Engineering_World.blend'))
s=bpy.context.scene;s.cycles.samples=100;s.cycles.use_denoising=False;s.cycles.adaptive_threshold=.035
s.render.resolution_x=1680;s.render.resolution_y=1000;s.render.resolution_percentage=100
s.render.filepath=str(Path(os.getenv('WORLD_RENDER',str(p.parent/'renders'/'Engineering_World_Render.png'))))
bpy.ops.render.render(write_still=True)
