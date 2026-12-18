import bpy, os
from pathlib import Path
p=Path(os.environ['WORLD_OUT'])
bpy.ops.wm.open_mainfile(filepath=str(p/'Engineering_World.blend'))
bpy.context.scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
    if o.name=='STUDIO_GROUND': continue
    if o.type in ('MESH','CURVE','FONT'):
        if o.type=='FONT':o.data.resolution_u=3;o.data.bevel_depth=0;o.data.extrude=.0007
        elif o.type=='CURVE':o.data.resolution_u=6;o.data.bevel_resolution=2
        # reduce mesh bevel tessellation for the live world
        for mod in o.modifiers:
            if mod.type=='BEVEL':mod.segments=min(mod.segments,3)
        o.select_set(True)
bpy.context.view_layer.objects.active=next(o for o in bpy.context.selected_objects if o.type=='MESH')
bpy.ops.object.convert(target='MESH')
for o in bpy.context.scene.objects:
    if o.type=='EMPTY' and (o.name.startswith('REEL_') or o.name=='READOUT_HINGE'):o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(p/'Engineering_World.glb'),export_format='GLB',use_selection=True,export_apply=True,export_lights=False,export_cameras=False,export_yup=True,export_animations=False)
