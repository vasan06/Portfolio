import bpy, os
MODULE_DIR=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(MODULE_DIR,'geometry')
bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT,'Portion_01_Roller.blend'))
bpy.context.scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT')
# convert curve/text with economical tessellation, but leave distinct pivots intact
for obj in bpy.context.scene.objects:
    if obj.name=='STUDIO_GROUND':continue
    if obj.type in ('MESH','CURVE','FONT'):
        if obj.type=='FONT':obj.data.resolution_u=3;obj.data.bevel_depth=0;obj.data.extrude=.0007
        elif obj.type=='CURVE':obj.data.resolution_u=6;obj.data.bevel_resolution=2
        obj.select_set(True)
bpy.context.view_layer.objects.active=next(o for o in bpy.context.selected_objects if o.type=='MESH')
bpy.ops.object.convert(target='MESH')
for obj in bpy.context.scene.objects:
    if obj.type=='EMPTY' and (obj.name.startswith('REEL_') or obj.name=='READOUT_HINGE'):obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'Portion_01_Roller.glb'),export_format='GLB',use_selection=True,export_apply=True,export_lights=False,export_cameras=False,export_yup=True,export_animations=False)
