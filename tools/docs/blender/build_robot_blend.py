# B4 · Blender (external tool, not part of the simulator): imports the GLB exported from the REAL robot builder, saves an
# editable .blend with separate collections, measures per-object bounding boxes, renders orthographic silhouettes
# (Workbench) for the geometric comparison and presentation renders (Cycles). Geometry is never modified: studio
# cameras/lights, exploded offsets and state line-ups live in their own collections (linked duplicates / instances).
# E (D-035): the names of collections, objects, cameras, lights and materials stay in Spanish: they are identifiers inside
# the published .blend files, which are not rebuilt for the language change; comments and messages are English.
# Usage: Blender -b --factory-startup -P tools/docs/blender/build_robot_blend.py -- <config.json>
import bpy, json, math, sys
from mathutils import Vector

cfg = json.load(open(sys.argv[sys.argv.index('--') + 1]))
repo = cfg['repo']
P = lambda p: f"{repo}/{p}"

# ------------------------------------------------------------------ helpers
def g2b(v):
    """glTF / three.js (x, y up, z forward) -> Blender (x, y, z up): (x, -z, y)."""
    return Vector((v[0], -v[2], v[1]))

def new_collection(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c

def set_active(coll):
    def find(lc):
        if lc.collection == coll: return lc
        for ch in lc.children:
            r = find(ch)
            if r: return r
    bpy.context.view_layer.active_layer_collection = find(bpy.context.view_layer.layer_collection)

def import_glb(path, coll):
    set_active(coll)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=P(path))
    return [o for o in bpy.data.objects if o not in before]

def world_bbox(o):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = o.evaluated_get(dg); me = ev.to_mesh()
    pts = [o.matrix_world @ v.co for v in me.vertices]
    ev.to_mesh_clear()
    mn = Vector((min(p[i] for p in pts) for i in range(3))); mx = Vector((max(p[i] for p in pts) for i in range(3)))
    return mn, mx

# ------------------------------------------------------------------ scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
scene = bpy.context.scene
bpy.context.preferences.filepaths.save_version = 0  # no .blend1 backup next to the model
scene.render.dither_intensity = 0  # exact flat silhouettes (no noise), small PNG
scene.unit_settings.system = 'METRIC'; scene.unit_settings.scale_length = 1.0

c_orig = new_collection('Original · companero_geometry.glb (geometría exacta, no editar)')
orig = import_glb(cfg['geometryGlb'], c_orig)
meshes = [o for o in orig if o.type == 'MESH']

states = {}
c_states = new_collection('Estados · GLB por estado (texturas canvas)')
for sid in cfg['stateGlbs']:
    c = new_collection(f'Estado · {sid}', c_states)
    import_glb(f"docs/technical/models/robot/companero_{sid}.glb", c)
    states[sid] = c

# exploded view: linked duplicates (same mesh data) displaced by the documented illustrative offsets
c_exp = new_collection('Despiece · duplicados enlazados desplazados (ilustrativo)')
for o in meshes:
    d = o.copy()  # shares the mesh data block: geometry identical to the original
    d.parent = None; d.matrix_world = o.matrix_world.copy()
    off = cfg['explode'].get(o.name)
    if off: d.location = d.location + g2b(off)
    d.location = d.location + Vector((0, 0, cfg['explodeLift']))  # illustrative lift: nothing below the studio floor
    c_exp.objects.link(d)

# studio
c_studio = new_collection('Estudio · cámaras, luces y suelo (no forman parte del modelo)')
set_active(c_studio)
bpy.ops.mesh.primitive_circle_add(vertices=96, radius=6, fill_type='NGON', location=(0, 0, 0))
floor = bpy.context.active_object; floor.name = 'Estudio · suelo'
fm = bpy.data.materials.new('Estudio · suelo'); fm.use_nodes = True
fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.72, 0.70, 0.66, 1); fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.8
floor.data.materials.append(fm)
def area(name, loc, power, size, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = power; d.size = size; d.color = color
    o = bpy.data.objects.new(name, d); o.location = loc; c_studio.objects.link(o)
    o.rotation_euler = (Vector((0, 0, 1.0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o
area('Estudio · clave', g2b((2.5, 4, 3)), 900, 3)       # same directions as the app's key and fill lights
area('Estudio · relleno', g2b((-2.5, 3, -3)), 450, 3)
area('Estudio · contra', g2b((0, 2.5, -4)), 300, 2)
scene.world = bpy.data.worlds.new('Estudio · fondo'); scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.93, 0.94, 0.95, 1); scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6

def camera(name, loc_gltf, look_gltf, fov_deg=30, ortho=None):
    d = bpy.data.cameras.new(name)
    if ortho: d.type = 'ORTHO'; d.ortho_scale = ortho
    else: d.sensor_fit = 'VERTICAL'; d.angle = math.radians(fov_deg)
    o = bpy.data.objects.new(name, d); c_studio.objects.link(o)
    o.location = g2b(loc_gltf); o.rotation_euler = (g2b(look_gltf) - o.location).to_track_quat('-Z', 'Y').to_euler()
    return o

# ------------------------------------------------------------------ bounding boxes (glTF axes, meters)
bb = {}
for o in meshes:
    mn, mx = world_bbox(o)
    # Blender (x, y, z) -> glTF (x, z, -y)
    bb[o.name] = {'min': [mn.x, mn.z, -mx.y], 'max': [mx.x, mx.z, -mn.y]}
json.dump({'blender': bpy.app.version_string, 'importer': 'io_import_scene_gltf2 (bundled)', 'axes': 'glTF (x, y up, z forward), meters; converted from Blender Z-up', 'objects': bb}, open(P(cfg['bboxOut']), 'w'), indent=2)

def layer(coll):
    def find(lc):
        if lc.collection == coll: return lc
        for ch in lc.children:
            r = find(ch)
            if r: return r
    return find(bpy.context.view_layer.layer_collection)

def visible_only(*colls):
    # collections not rendered are EXCLUDED from the view layer: they can still be rendered through collection instances
    for c in [c_orig, c_exp, *states.values()]: layer(c).exclude = c not in colls
    for o in c_studio.objects:
        if o.type in ('MESH',): o.hide_render = c_studio not in colls

# ------------------------------------------------------------------ orthographic silhouettes (Workbench), 1 px = 1 mm
scene.render.engine = 'BLENDER_WORKBENCH'
scene.display.shading.light = 'FLAT'; scene.display.shading.color_type = 'SINGLE'; scene.display.shading.single_color = (0, 0, 0)
scene.display.render_aa = 'OFF'; scene.view_settings.view_transform = 'Standard'
scene.world.color = (1, 1, 1)
visible_only(c_orig)
for view, ext in cfg['extent'].items():
    w = ext['r'] - ext['l']; h = ext['t'] - ext['b']
    scene.render.resolution_x = round(w * 1000); scene.render.resolution_y = round(h * 1000); scene.render.resolution_percentage = 100
    cx = (ext['l'] + ext['r']) / 2; cy = (ext['b'] + ext['t']) / 2
    if view == 'front': cam = camera('Silueta · frontal', (cx, cy, 10), (cx, cy, 0), ortho=max(w, h))
    elif view == 'leftSide': cam = camera('Silueta · lateral', (-10, cy, cx), (0, cy, cx), ortho=max(w, h))
    else:
        cam = camera('Silueta · planta', (cx, 10, -cy), (cx, 0, -cy), ortho=max(w, h))
        cam.rotation_euler = (0, 0, 0)  # looking down -Z (Blender), image up = +Y (Blender) = -Z (glTF)
        cam.location = Vector((cx, cy, 10))
    scene.camera = cam
    scene.render.filepath = P(f"{cfg['valDir']}/blender_{view}_mask.png")
    bpy.ops.render.render(write_still=True)

# ------------------------------------------------------------------ Cycles presentation renders
scene.render.engine = 'CYCLES'
if cfg.get('device', 'CPU') == 'GPU':
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type = 'METAL'
        (getattr(prefs, 'refresh_devices', None) or prefs.get_devices)()
        for d in prefs.devices: d.use = True
        scene.cycles.device = 'GPU'
    except Exception as e:
        print('GPU not available, CPU render:', e)
else:
    scene.cycles.device = 'CPU'  # default: Metal hung on this machine in headless mode (documented in TOOLS.md)
scene.cycles.samples = cfg['samples']; scene.cycles.use_denoising = True
scene.view_settings.view_transform = 'Khronos PBR Neutral'; scene.view_settings.look = 'None'
scene.render.film_transparent = False
floor.is_shadow_catcher = False

def render(name, cam, colls, size=(1600, 1600)):
    visible_only(*colls)
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.camera = cam
    scene.render.filepath = P(f"{cfg['cyclesDir']}/{name}.png")
    bpy.ops.render.render(write_still=True)

g = states['guiding']
render('companero_guiding_3q-front_cycles', camera('Cámara · 3/4 frontal', (2.5, 1.55, 3.6), (0, 1.0, 0)), [g, c_studio])
render('companero_guiding_3q-back_cycles', camera('Cámara · 3/4 trasera', (-2.4, 1.65, -3.7), (0, 1.0, 0)), [g, c_studio])
render('companero_idle_front_cycles', camera('Cámara · frontal', (0, 1.05, 4.9), (0, 1.0, 0)), [states['idle'], c_studio])
# state line-up: collection instances displaced along x (the imported state objects stay at the origin)
lineup = cfg['lineup']
insts = []
for i, sid in enumerate(lineup):
    e = bpy.data.objects.new(f'Instancia · {sid}', None); e.instance_type = 'COLLECTION'; e.instance_collection = states[sid]
    e.location = Vector(((i - (len(lineup) - 1) / 2) * 0.95, 0, 0)); c_studio.objects.link(e); insts.append(e)
render('companero_states_lineup_cycles', camera('Cámara · fila de estados', (0.6, 1.5, 5.6), (0, 0.95, 0), fov_deg=34), [c_studio], size=(2400, 1350))
for e in insts: c_studio.objects.unlink(e)
render('companero_exploded_cycles', camera('Cámara · despiece', (3.2, 2.2, 4.8), (0, 0.95 + cfg['explodeLift'], 0), fov_deg=36), [c_exp, c_studio], size=(1600, 1800))

# ------------------------------------------------------------------ save the editable model
visible_only(c_orig, c_studio)
for c in [c_exp, *states.values()]: layer(c).exclude = False; c.hide_viewport = True; c.hide_render = True
scene.camera = bpy.data.objects['Cámara · 3/4 frontal']
bpy.ops.wm.save_as_mainfile(filepath=P(cfg['blendOut']), compress=True)
print('BLEND_DONE', bpy.app.version_string)
