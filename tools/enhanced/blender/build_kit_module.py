# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (c) 2026 Fabricio Andree Rodriguez Laura. Uses Blender's Python API (bpy): GPL-3.0-or-later (LICENSE, section 8).
#
# Enhanced Edition · G.1 Hello Module (Master Plan v1.0 §6): builds ONE kit module in Blender from the parameters of
# tools/enhanced/kit.json, saves its editable .blend, exports the raw GLB with every exporter parameter written explicitly
# (several defaults do not suit the kit: export_apply and export_extras are False by default) and renders two captures
# (Workbench and Cycles on CPU; Metal hung headless on this Mac, docs/technical/TOOLS.md). Units: metres, scale 1.0.
# Blender is Z-up; the GLB is exported +Y up, so the module's floor-contact pivot (0, 0, 0) stays the glTF origin.
# Run (from tools/enhanced/build-assets.ts):  blender -b --factory-startup -P build_kit_module.py -- <config.json>
import bpy, bmesh, json, math, sys

cfg = json.load(open(sys.argv[sys.argv.index('--') + 1]))
mod = cfg['module']
print('BLENDER', bpy.app.version_string)

# ---- clean factory scene, metric units, scale 1.0 (the glTF exporter ignores the unit scale)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'; scene.unit_settings.scale_length = 1.0; scene.unit_settings.length_unit = 'METERS'

def srgb_to_linear(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]

def material(spec):
    m = bpy.data.materials.new(spec['name']); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = srgb_to_linear(spec['baseColor'])
    p.inputs['Metallic'].default_value = spec['metallic']; p.inputs['Roughness'].default_value = spec['roughness']
    m.diffuse_color = srgb_to_linear(spec['baseColor'])  # viewport/Workbench colour = base colour (not exported to glTF)
    return m

def smooth_with_sharp_edges(bm, degrees):
    for f in bm.faces: f.smooth = True
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle() > math.radians(degrees): e.smooth = False

def frustum(name, r_bottom, r_top, height, z0, segments, chamfer, mat):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segments, radius1=r_bottom, radius2=r_top, depth=height)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, z0 + height / 2))
    if chamfer > 0:  # bevel the top rim only (the bottom rim stands on the floor)
        top = max(v.co.z for v in bm.verts)
        rim = [e for e in bm.edges if all(abs(v.co.z - top) < 1e-6 for v in e.verts) and any(len(f.verts) == 4 for f in e.link_faces)]
        bmesh.ops.bevel(bm, geom=rim, offset=chamfer, segments=3, affect='EDGES', profile=0.5)
    smooth_with_sharp_edges(bm, 35)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me); return ob

# ---- the module: concrete base of the Y-shaped tree (category A). Dimensions from the kit configuration.
g = mod['geometry']
kit = bpy.data.collections.new('kit_' + mod['id']); scene.collection.children.link(kit)
root = bpy.data.objects.new(mod['id'], None); kit.objects.link(root)
for k, v in mod['extras'].items(): root[k] = v
m_concrete, m_steel = material(mod['materials'][0]), material(mod['materials'][1])
r_top_concrete = g['radiusBottom'] - (g['radiusBottom'] - g['radiusTopAtNominal']) * (g['concreteHeight'] / g['height'])
plinth = frustum(mod['id'] + '__plinth', g['radiusBottom'], r_top_concrete, g['concreteHeight'], 0.0, g['segments'], g['chamfer'], m_concrete)
plate = frustum(mod['id'] + '__plate', g['plateRadius'], g['plateRadius'], g['height'] - g['concreteHeight'], g['concreteHeight'], g['segments'], 0.0, m_steel)
for ob in (plinth, plate): kit.objects.link(ob); ob.parent = root

# ---- studio (not exported): floor, camera, lights
studio = bpy.data.collections.new('studio'); scene.collection.children.link(studio)
bpy.ops.mesh.primitive_circle_add(vertices=96, radius=3.0, fill_type='NGON'); floor = bpy.context.active_object; floor.name = 'studio_floor'
for c in floor.users_collection: c.objects.unlink(floor)
studio.objects.link(floor); floor.data.materials.append(material({'name': 'M_studio_floor', 'baseColor': '#d6d6d3', 'metallic': 0.0, 'roughness': 0.6}))
cam_data = bpy.data.cameras.new('studio_camera'); cam_data.lens = 50
cam = bpy.data.objects.new('studio_camera', cam_data); studio.objects.link(cam); scene.camera = cam
# glTF (2.3, 1.55, 2.7) looking at (0, 0.55, 0) → Blender (x, -z, y)
cam.location = (2.3, -2.7, 1.55)
d = (0 - 2.3, 0 - (-2.7), 0.55 - 1.55); cam.rotation_euler = (math.atan2(math.hypot(d[0], d[1]), -d[2]), 0, math.atan2(d[1], d[0]) - math.pi / 2)
for name, energy, loc in (('key', 3.0, (4, -3, 6)), ('fill', 0.8, (-4, 2, 3))):
    ld = bpy.data.lights.new('studio_' + name, 'SUN'); ld.energy = energy
    lo = bpy.data.objects.new('studio_' + name, ld); lo.location = loc; studio.objects.link(lo)
    lo.rotation_euler = (math.radians(40), 0, math.atan2(loc[1], loc[0]) + math.pi / 2)
world = bpy.data.worlds.new('studio_world'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = srgb_to_linear('#dfe6ec'); world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.8

# ---- save the editable .blend (compressed; no .blend1 backup; nothing external to remap)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=cfg['outBlend'], compress=True)

# ---- export ONLY the module (selection), +Y up, modifiers applied, custom properties as extras, no camera/light
bpy.ops.object.select_all(action='DESELECT')
for ob in (root, plinth, plate): ob.select_set(True)
bpy.context.view_layer.objects.active = root
bpy.ops.export_scene.gltf(
    filepath=cfg['outGlb'], export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
    export_extras=True, export_texcoords=True, export_normals=True, export_tangents=False, export_cameras=False,
    export_lights=False, export_animations=False, export_draco_mesh_compression_enable=False,
    export_meshopt_compression_enable=False)

# ---- captures from Blender (no metadata stamps: dates or paths would change the PNG bytes on every run)
r = scene.render
r.resolution_x, r.resolution_y, r.resolution_percentage = 1200, 900, 100
r.image_settings.file_format = 'PNG'
for k in ('use_stamp_date', 'use_stamp_time', 'use_stamp_render_time', 'use_stamp_frame', 'use_stamp_frame_range', 'use_stamp_memory', 'use_stamp_hostname', 'use_stamp_camera', 'use_stamp_lens', 'use_stamp_scene', 'use_stamp_marker', 'use_stamp_filename', 'use_stamp_sequencer_strip', 'use_stamp_note'):
    if hasattr(r, k): setattr(r, k, False)
scene.view_settings.view_transform = 'Khronos PBR Neutral' if 'Khronos PBR Neutral' in [i.identifier for i in scene.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
r.engine = 'BLENDER_WORKBENCH'; scene.display.shading.light = 'STUDIO'; scene.display.shading.color_type = 'MATERIAL'
scene.display.shading.show_cavity = True
r.filepath = cfg['outRenderWorkbench']; bpy.ops.render.render(write_still=True)
r.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.cycles.samples = cfg.get('cyclesSamples', 48); scene.cycles.use_denoising = True
r.filepath = cfg['outRenderCycles']; bpy.ops.render.render(write_still=True)

print('KIT_DONE', json.dumps({'module': mod['id'], 'blender': bpy.app.version_string, 'objects': [o.name for o in kit.objects]}))
