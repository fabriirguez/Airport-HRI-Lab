# F.2 · Read-only inspection of a saved .blend, opened from a COPY (the original is never opened for writing and nothing
# is saved). It reports what the file holds, independently of the scripts that built it:
#   - Blender and file versions, scene units;
#   - the collection tree with its object counts;
#   - every object: type, parent, collections, location / rotation / scale, and for meshes the vertex, face and triangle
#     counts, the material slots and the world bounding box of the evaluated vertices in glTF axes (x, y up, z), meters;
#   - materials (Principled BSDF base color, roughness, metallic, emission, image textures) and images (size, packed or
#     external, color space); cameras and lights;
#   - for the T4 file, the boxes per top-level element and per top-level object of each scenario collection, with the same
#     rules as build_t4_blend.py (so that they can be compared with the boxes recorded when the file was built);
#   - Workbench renders from new orthographic cameras (added to the copy in memory only).
# Usage: Blender -b --factory-startup <copy.blend> -P tools/docs/blender/inspect_blend.py -- <config.json>
#   config: {"kind": "robot" | "t4", "out": "<json>", "renders": "<folder>", "res": 1400}
import bpy, json, math, re, sys
from mathutils import Matrix, Vector

cfg = json.load(open(sys.argv[sys.argv.index('--') + 1]))
dg = bpy.context.evaluated_depsgraph_get()
base = lambda n: re.sub(r'\.\d{3}$', '', n)
g = lambda w: (w.x, w.z, -w.y)  # Blender Z-up -> glTF Y-up

def tree(c):
    return {'name': c.name, 'objects': len(c.objects), 'allObjects': len(c.all_objects), 'children': [tree(ch) for ch in c.children]}

def mesh_info(o):
    ev = o.evaluated_get(dg); me = ev.to_mesh()
    mn = [math.inf] * 3; mx = [-math.inf] * 3
    for v in me.vertices:
        p = g(o.matrix_world @ v.co)
        for i in range(3): mn[i] = min(mn[i], p[i]); mx[i] = max(mx[i], p[i])
    r = {'vertices': len(me.vertices), 'faces': len(me.polygons), 'triangles': sum(len(p.vertices) - 2 for p in me.polygons), 'min': mn, 'max': mx}
    ev.to_mesh_clear()
    return r

objects = []
for o in bpy.data.objects:
    rec = {'name': o.name, 'type': o.type, 'parent': o.parent.name if o.parent else None, 'collections': [c.name for c in o.users_collection],
           'location': list(o.location), 'rotationEuler': list(o.rotation_euler), 'scale': list(o.scale), 'hideRender': o.hide_render}
    if o.type == 'MESH':
        rec.update(mesh_info(o)); rec['materials'] = [s.material.name if s.material else None for s in o.material_slots]
    objects.append(rec)

def principled(m):
    if not m.use_nodes or not m.node_tree: return None
    n = next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None)
    if not n: return None
    val = lambda k: (None if k not in n.inputs else ('linked' if n.inputs[k].is_linked else (list(n.inputs[k].default_value) if hasattr(n.inputs[k].default_value, '__len__') else n.inputs[k].default_value)))
    return {'baseColor': val('Base Color'), 'roughness': val('Roughness'), 'metallic': val('Metallic'), 'emissionColor': val('Emission Color'), 'emissionStrength': val('Emission Strength'), 'alpha': val('Alpha')}
materials = [{'name': m.name, 'users': m.users, 'principled': principled(m), 'images': sorted({x.image.name for x in (m.node_tree.nodes if m.node_tree else []) if x.type == 'TEX_IMAGE' and x.image})} for m in bpy.data.materials]
images = [{'name': i.name, 'size': list(i.size), 'packed': i.packed_file is not None, 'source': i.source, 'filepath': i.filepath, 'colorspace': i.colorspace_settings.name} for i in bpy.data.images]
cameras = [{'name': o.name, 'type': o.data.type, 'orthoScale': o.data.ortho_scale, 'lens': o.data.lens} for o in bpy.data.objects if o.type == 'CAMERA']
lights = [{'name': o.name, 'type': o.data.type, 'energy': o.data.energy} for o in bpy.data.objects if o.type == 'LIGHT']

# ------------------------------------------------------------------ T4: the rules of build_t4_blend.py
groups, tops = {}, {}
if cfg['kind'] == 't4':
    def top_of(o):
        chain = []; p = o
        while p is not None: chain.append(p); p = p.parent
        names = [base(x.name) for x in reversed(chain)]
        if names and names[0] == 'terminal': names = names[1:]
        return names[0] if names else '(sin nombre)'
    def top_object(o):
        p = o
        while p.parent is not None and base(p.parent.name) != 'terminal': p = p.parent
        return p if p.parent is not None else None
    for c in bpy.data.collections:
        if not c.name.startswith('T4 · '): continue
        key = 'ab' if 'terminal_ab' in c.name else 'facturacion' if 'terminal_facturacion' in c.name else c.name
        acc, tacc = {}, {}
        for o in c.all_objects:
            if o.type != 'MESH': continue
            m = mesh_info(o); t = top_of(o)
            a = acc.setdefault(t, [list(m['min']), list(m['max'])])
            for i in range(3): a[0][i] = min(a[0][i], m['min'][i]); a[1][i] = max(a[1][i], m['max'][i])
            to = top_object(o)
            if to is None: continue
            r = tacc.setdefault(to.name, {'name': to.name, 'base': base(to.name), 'meshes': 0, 'min': list(m['min']), 'max': list(m['max'])})
            r['meshes'] += 1
            for i in range(3): r['min'][i] = min(r['min'][i], m['min'][i]); r['max'][i] = max(r['max'][i], m['max'][i])
        groups[key] = {k: {'min': v[0], 'max': v[1]} for k, v in sorted(acc.items())}
        tops[key] = sorted(tacc.values(), key=lambda r: r['name'])

# ------------------------------------------------------------------ renders (Workbench, new orthographic cameras, in memory)
scene = bpy.context.scene
scene.render.engine = 'BLENDER_WORKBENCH'
sh = scene.display.shading; sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_cavity = False; sh.show_object_outline = True
scene.render.film_transparent = False; scene.render.resolution_percentage = 100; scene.render.image_settings.file_format = 'PNG'
# F.3: no metadata in the PNG. Blender would write the render date and time, the render time and the path of the copy
# (which includes the local user folder), so the bytes would change on every run while the pixels do not
for k in [p for p in dir(scene.render) if p.startswith('use_stamp')]: setattr(scene.render, k, False)
def layer_of(coll, lc=None):
    lc = lc or bpy.context.view_layer.layer_collection
    if lc.collection == coll: return lc
    for ch in lc.children:
        r = layer_of(coll, ch)
        if r: return r
def only(colls):
    # the file may keep a collection hidden for rendering (the builder rendered one scenario at a time); in this in-memory
    # copy the target collections are made renderable and the others excluded
    keep = set()
    for c in colls: keep.add(c); keep.update(c.children_recursive)
    for c in bpy.data.collections:
        lc = layer_of(c)
        if lc: lc.exclude = c not in keep
        if c in keep:
            c.hide_render = False
            if lc: lc.hide_viewport = False; lc.holdout = False; lc.indirect_only = False
renders = []
def shoot(name, coll_objs, direction, up, hide=lambda o: False):
    pts = [o.matrix_world @ Vector(cnr) for o in coll_objs if o.type == 'MESH' and not hide(o) for cnr in o.bound_box]
    for o in coll_objs:
        if o.type == 'MESH': o.hide_render = hide(o)
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    c = (mn + mx) / 2; d = Vector(direction).normalized(); size = (mx - mn)
    cam_data = bpy.data.cameras.new(f'inspect · {name}'); cam_data.type = 'ORTHO'
    cam = bpy.data.objects.new(f'inspect · {name}', cam_data); bpy.context.scene.collection.objects.link(cam)
    # explicit orientation: the camera looks along -d; its x axis is «right», its y axis «up» (east to the right, and
    # north up in plan); to_track_quat is not used because it is undetermined for a camera that looks straight down
    upw = Vector({'Z': (0, 0, 1), 'Y': (0, 1, 0)}[up])
    right = (-d).cross(upw).normalized(); upv = right.cross(-d).normalized()
    cam.location = c + d * (size.length + 10); cam.rotation_euler = Matrix((right, upv, d)).transposed().to_euler()
    # extent seen by the camera: project the corners on the camera plane
    w = max(abs((p - c).dot(right)) for p in pts) * 2; h = max(abs((p - c).dot(upv)) for p in pts) * 2
    cam_data.ortho_scale = max(w, h) * 1.06; cam_data.clip_end = size.length * 4 + 100
    res = cfg.get('res', 1400)
    scene.render.resolution_x = res if w >= h else max(64, int(res * w / h)); scene.render.resolution_y = res if h > w else max(64, int(res * h / w))
    scene.camera = cam; scene.render.filepath = f"{cfg['renders']}/{name}.png"
    bpy.ops.render.render(write_still=True)
    renders.append({'name': f'{name}.png', 'direction': list(direction), 'widthM': w, 'heightM': h})
    for o in coll_objs:
        if o.type == 'MESH': o.hide_render = False
def ancestors(o):
    p = o.parent
    while p is not None: yield p; p = p.parent
def in_roof(o): return any(base(x.name) == 'roof' for x in [o, *ancestors(o)])
if cfg['kind'] == 'robot':
    orig = next(c for c in bpy.data.collections if c.name.startswith('Original'))
    only([orig])
    for n, dvec, up in [('robot_front', (0, -1, 0), 'Z'), ('robot_left', (-1, 0, 0), 'Z'), ('robot_top', (0, 0, 1), 'Y')]: shoot(n, list(orig.all_objects), dvec, up)
else:
    for c in [x for x in bpy.data.collections if x.name.startswith('T4 · ')]:
        key = 'ab' if 'terminal_ab' in c.name else 'facturacion'
        only([c]); obs = list(c.all_objects)
        shoot(f't4_{key}_plan', obs, (0, 0, 1), 'Y', hide=in_roof)  # the plan is drawn without the roof, as in T4-002
        shoot(f't4_{key}_south', obs, (0, -1, 0), 'Z')

out = {'blender': bpy.app.version_string, 'file': bpy.data.filepath, 'fileVersion': list(bpy.data.version), 'units': {'system': scene.unit_settings.system, 'scaleLength': scene.unit_settings.scale_length},
       'collections': tree(scene.collection), 'objects': objects, 'materials': materials, 'images': images, 'cameras': cameras, 'lights': lights,
       'groups': groups, 'topObjects': tops, 'renders': renders, 'axes': 'glTF (x, y up, z), meters; converted from Blender Z-up'}
json.dump(out, open(cfg['out'], 'w'), indent=1)
print('INSPECT_DONE', bpy.app.version_string, len(objects), 'objects')
