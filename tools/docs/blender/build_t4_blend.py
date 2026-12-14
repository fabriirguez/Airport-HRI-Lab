# C · Blender (external tool, not part of the simulator): imports the T4 scene GLBs exported from the REAL <Terminal>
# (textured, both scenarios), saves an editable .blend with one collection per scenario, measures the world bounding
# box of every top-level element, renders the orthographic plan silhouette without the roof (Workbench) for the
# comparison with WebGL and the plan, and presentation renders (Cycles). Geometry is never modified; the studio
# objects (cameras, sun lamps) live in their own collection.
# E (D-035): the names of collections, objects, cameras, lights and materials stay in Spanish: they are identifiers inside
# the published .blend files, which are not rebuilt for the language change; comments and messages are English.
# Usage: Blender -b --factory-startup -P tools/docs/blender/build_t4_blend.py -- <config.json>
import bpy, json, math, re, sys
from mathutils import Vector

cfg = json.load(open(sys.argv[sys.argv.index('--') + 1]))
repo = cfg['repo']
P = lambda p: f"{repo}/{p}"

def g2b(v):
    """glTF / three.js (x, y up, z = plan y south) -> Blender (x, y, z up): (x, -z, y)."""
    return Vector((v[0], -v[2], v[1]))

def new_collection(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c

def layer(coll):
    def find(lc):
        if lc.collection == coll: return lc
        for ch in lc.children:
            r = find(ch)
            if r: return r
    return find(bpy.context.view_layer.layer_collection)

def import_glb(path, coll):
    bpy.context.view_layer.active_layer_collection = layer(coll)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=P(path))
    return [o for o in bpy.data.objects if o not in before]

for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
scene = bpy.context.scene
bpy.context.preferences.filepaths.save_version = 0
scene.render.dither_intensity = 0
scene.unit_settings.system = 'METRIC'; scene.unit_settings.scale_length = 1.0

colls, objs = {}, {}
for key, path in cfg['glbs'].items():
    c = new_collection(f"T4 · {cfg['labels'][key]} · {path.split('/')[-1]}")
    colls[key] = c; objs[key] = import_glb(path, c)

# ------------------------------------------------------------------ bounding boxes per top-level element (glTF axes)
def base(name): return re.sub(r'\.\d{3}$', '', name)
def top_of(o):
    chain = []
    p = o
    while p is not None:
        chain.append(p); p = p.parent
    names = [base(x.name) for x in reversed(chain)]
    # root 'terminal' empty, then the element group (plan id, 'roof', 'checkin', 'kiosks', ...); unnamed groups → '(sin nombre)'
    if names and names[0] == 'terminal': names = names[1:]
    return names[0] if names else '(sin nombre)'
bb = {}
dg = bpy.context.evaluated_depsgraph_get()
for key, ol in objs.items():
    acc = {}
    for o in ol:
        if o.type != 'MESH': continue
        ev = o.evaluated_get(dg); me = ev.to_mesh()
        for v in me.vertices:
            w = o.matrix_world @ v.co
            g = (w.x, w.z, -w.y)  # Blender -> glTF
            t = top_of(o)
            if t not in acc: acc[t] = [list(g), list(g)]
            for i in range(3):
                acc[t][0][i] = min(acc[t][0][i], g[i]); acc[t][1][i] = max(acc[t][1][i], g[i])
        ev.to_mesh_clear()
    bb[key] = {k: {'min': v[0], 'max': v[1]} for k, v in sorted(acc.items())}
# D.1 · one record per top-level OBJECT (child of this import's 'terminal' root) with its RAW Blender name: the
# normalized name (suffix .001 removed) is kept apart, so that two objects with the same normalized name are visible
# as such and cannot be merged into one group by the normalization.
def top_object(o):
    p = o
    while p.parent is not None and base(p.parent.name) != 'terminal': p = p.parent
    return p if p.parent is not None else None
tops = {}
for key, ol in objs.items():
    acc = {}
    for o in ol:
        if o.type != 'MESH': continue
        t = top_object(o)
        if t is None: continue
        ev = o.evaluated_get(dg); me = ev.to_mesh()
        rec = acc.setdefault(t.name, {'name': t.name, 'base': base(t.name), 'meshes': 0, 'min': None, 'max': None})
        rec['meshes'] += 1
        for v in me.vertices:
            w = o.matrix_world @ v.co; g = (w.x, w.z, -w.y)
            if rec['min'] is None: rec['min'] = list(g); rec['max'] = list(g)
            for i in range(3): rec['min'][i] = min(rec['min'][i], g[i]); rec['max'][i] = max(rec['max'][i], g[i])
        ev.to_mesh_clear()
    tops[key] = sorted(acc.values(), key=lambda r: r['name'])
json.dump({'blender': bpy.app.version_string, 'importer': 'io_import_scene_gltf2 (bundled)', 'axes': 'glTF (x east, y up, z = plan y towards the south), meters; converted from Blender Z-up', 'note': 'topObjects: one record per top-level object with its original Blender name (name) and the normalized one without the .NNN suffix (base); groups: boxes grouped by normalized name (read-only, not used for matching)', 'topObjects': tops, 'groups': bb}, open(P(cfg['bboxOut']), 'w'), indent=2)
if cfg.get('bboxesOnly'):
    print('BLEND_DONE', bpy.app.version_string, 'bboxes-only')
    raise SystemExit(0)

c_studio = new_collection('Estudio · cámaras y luces (no forman parte del modelo)')
def camera(name, loc_gltf, look_gltf, fov_deg=40, ortho=None):
    d = bpy.data.cameras.new(name); d.clip_end = 1000
    if ortho: d.type = 'ORTHO'; d.ortho_scale = ortho
    else: d.sensor_fit = 'VERTICAL'; d.angle = math.radians(fov_deg)
    o = bpy.data.objects.new(name, d); c_studio.objects.link(o)
    o.location = g2b(loc_gltf); o.rotation_euler = (g2b(look_gltf) - o.location).to_track_quat('-Z', 'Y').to_euler()
    return o

def roof_objects(key):
    return [o for o in objs[key] if top_of(o) == 'roof']

def floor_objects(key):
    return [o for o in objs[key] if top_of(o) == 'floor' or base(o.name) == 'floor']

def only(key, roof=True, floor=True):
    for k, c in colls.items(): layer(c).exclude = k != key
    for o in roof_objects(key): o.hide_render = not roof
    for o in floor_objects(key): o.hide_render = not floor

# ------------------------------------------------------------------ plan silhouettes without the roof (Workbench), 1 px = 0.1 m
scene.render.engine = 'BLENDER_WORKBENCH'
scene.display.shading.light = 'FLAT'; scene.display.shading.color_type = 'SINGLE'; scene.display.shading.single_color = (0, 0, 0)
scene.display.render_aa = 'OFF'; scene.view_settings.view_transform = 'Standard'
scene.world = bpy.data.worlds.new('Fondo'); scene.world.color = (1, 1, 1)
ext = cfg['topExtent']; w = ext['r'] - ext['l']; h = ext['t'] - ext['b']
scene.render.resolution_x = round(w / cfg['mPerPx']); scene.render.resolution_y = round(h / cfg['mPerPx']); scene.render.resolution_percentage = 100
cam = camera('Silueta · planta', (0, 0, 0), (0, -1, 0), ortho=max(w, h))
cam.rotation_euler = (0, 0, 0)  # looking down -Z (Blender); image up = +Y (Blender) = north (plan y decreasing)
cam.location = Vector(((ext['l'] + ext['r']) / 2, (ext['b'] + ext['t']) / 2, 200))  # extent in Blender (x, y = -plan y)
scene.camera = cam
for key in colls:
    only(key, roof=False, floor=False)  # without the floor plane, as the WebGL mask
    scene.render.filepath = P(f"{cfg['valDir']}/blender_{key}_top_mask.png")
    bpy.ops.render.render(write_still=True)

# ------------------------------------------------------------------ Cycles presentation renders
scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'  # Metal hangs headless on this machine (TOOLS.md)
scene.cycles.samples = cfg['samples']; scene.cycles.use_denoising = True
scene.view_settings.view_transform = 'Khronos PBR Neutral'; scene.view_settings.look = 'None'
# lighting equivalent in DIRECTION to the scene's lights (Terminal.tsx): warm key, cool facade fill, back fill + sky
wn = scene.world; wn.use_nodes = True
wn.node_tree.nodes['Background'].inputs['Color'].default_value = (0.92, 0.88, 0.80, 1); wn.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
def sun(name, pos_gltf, strength, color):
    d = bpy.data.lights.new(name, 'SUN'); d.energy = strength; d.color = color; d.angle = math.radians(3)
    o = bpy.data.objects.new(name, d); c_studio.objects.link(o)
    o.rotation_euler = (Vector((0, 0, 0)) - g2b(pos_gltf)).to_track_quat('-Z', 'Y').to_euler()
sun('Sol · clave (60, 40, 90)', (60, 40, 90), 3.0, (1.0, 0.96, 0.90))
sun('Sol · fachada (72, 18, 140)', (72, 18, 140), 1.2, (0.85, 0.90, 1.0))
sun('Sol · contra (−40, 30, −60)', (-40, 30, -60), 0.6, (1, 1, 1))
for name, key, pos, look, fov, roof, size in cfg['renders']:
    only(key, roof=roof)
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.camera = camera(f'Cámara · {name}', pos, look, fov_deg=fov)
    scene.render.filepath = P(f"{cfg['cyclesDir']}/{name}.png")
    bpy.ops.render.render(write_still=True)

# ------------------------------------------------------------------ save the editable model (both scenarios, roof visible)
for k, c in colls.items(): layer(c).exclude = False
for key in colls:
    for o in roof_objects(key) + floor_objects(key): o.hide_render = False
layer(colls['ab']).hide_viewport = True; colls['ab'].hide_render = True  # one scenario visible at a time
bpy.ops.wm.save_as_mainfile(filepath=P(cfg['blendOut']), compress=True)
print('BLEND_DONE', bpy.app.version_string)
