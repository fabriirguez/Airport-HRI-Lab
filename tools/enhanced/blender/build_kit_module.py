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
    if spec.get('singleSided'): m.use_backface_culling = True  # closed solids: glTF doubleSided = false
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

# ---- G.2 helpers (glTF axes in the comments: x east, y up, z south; Blender: (x, -z, y))
def g2b(x, y, z): return (x, -z, y)

def roof_y(cfg_roof, X):
    # the SAME function as src/scene/Terminal.tsx: ROOF_BASE + ROOF_AMPLITUDE * cos(2π (X - 6) / 18), X = plan x
    return cfg_roof['base'] + cfg_roof['amplitude'] * math.cos(2 * math.pi * (X - cfg_roof['crestAt']) / cfg_roof['period'])

def mesh_from(name, verts, faces, mat, uvs=None, smooth_deg=None):
    me = bpy.data.meshes.new(name); me.from_pydata([g2b(*v) for v in verts], [], faces)
    if uvs is not None:
        layer = me.uv_layers.new(name='UVMap')
        for poly in me.polygons:
            for li in poly.loop_indices: layer.data[li].uv = uvs[me.loops[li].vertex_index]
    bm = bmesh.new(); bm.from_mesh(me)
    if smooth_deg is not None: smooth_with_sharp_edges(bm, smooth_deg)
    bm.to_mesh(me); bm.free(); me.materials.append(mat)
    return bpy.data.objects.new(name, me)

def box_strip(xs, bottom, top, z0, z1):
    # a closed rectangular tube along x: for every sample x, bottom(x) and top(x) heights; z from z0 to z1
    V, F, n = [], [], len(xs)
    for x in xs:
        b, t = bottom(x), top(x); V += [(x, b, z0), (x, t, z0), (x, t, z1), (x, b, z1)]
    for i in range(n - 1):
        a, c = 4 * i, 4 * (i + 1)
        for k in range(4): F.append((a + k, a + (k + 1) % 4, c + (k + 1) % 4, c + k))  # outward
    F.append((3, 2, 1, 0)); e = 4 * (n - 1); F.append((e, e + 1, e + 2, e + 3))
    return V, F

def sweep(xs, ring):
    # a closed tube along x: ring(x) gives the cross-section as a list of (y, z) points, counter-clockwise seen from +x
    V, F, n = [], [], None
    for x in xs:
        pts = ring(x); n = len(pts); V += [(x, y, z) for (y, z) in pts]
    for i in range(len(xs) - 1):
        a, c = n * i, n * (i + 1)
        for k in range(n): F.append((a + k, c + k, c + (k + 1) % n, a + (k + 1) % n))  # outward
    F.append(tuple(range(n))); e = n * (len(xs) - 1); F.append(tuple(e + k for k in range(n))[::-1])
    return V, F

def chamfered_rect(yc, zc, h, w, c):
    # rectangle h (y) × w (z) centred on (yc, zc) with 45° chamfers of size c
    y0, y1, z0, z1 = yc - h / 2, yc + h / 2, zc - w / 2, zc + w / 2
    return [(y0 + c, z0), (y0, z0 + c), (y0, z1 - c), (y0 + c, z1), (y1 - c, z1), (y1, z1 - c), (y1, z0 + c), (y1 - c, z0)]

def boxes(bxs):
    # closed axis-aligned boxes (x0, x1, y0, y1, z0, z1), outward faces, merged into one vertex/face list
    V, F = [], []
    for (x0, x1, y0, y1, z0, z1) in bxs:
        b = len(V)
        V += [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        F += [tuple(b + i for i in q) for q in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (3, 7, 6, 2), (0, 4, 7, 3), (1, 2, 6, 5))]
    return V, F

def tile_noise(np, n, cells, rng):
    # tileable value noise: a cells × cells random grid, smooth-step bilinear interpolation, wrapping at the edges
    g = rng.random((cells, cells)); t = np.arange(n) * cells / n; i0 = np.floor(t).astype(int); f = t - i0
    f = f * f * (3 - 2 * f); i1 = (i0 + 1) % cells
    a = g[np.ix_(i0, i0)] * (1 - f)[None, :] + g[np.ix_(i0, i1)] * f[None, :]
    b = g[np.ix_(i1, i0)] * (1 - f)[None, :] + g[np.ix_(i1, i1)] * f[None, :]
    return a * (1 - f)[:, None] + b * f[:, None]

def tex_material(spec, images):
    m = material(spec); nt = m.node_tree; p = nt.nodes['Principled BSDF']
    if 'baseColor' in images:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = images['baseColor']; nt.links.new(t.outputs['Color'], p.inputs['Base Color'])
    if 'normal' in images:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = images['normal']; nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = spec.get('normalStrength', 1.0)
        nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], p.inputs['Normal'])
    if spec.get('emission'):
        p.inputs['Emission Color'].default_value = srgb_to_linear(spec['emission']); p.inputs['Emission Strength'].default_value = spec.get('emissionStrength', 1.0)
    if spec.get('alpha') is not None:
        p.inputs['Alpha'].default_value = spec['alpha']
        if hasattr(m, 'surface_render_method'): m.surface_render_method = 'BLENDED'
    return m

def bamboo_images(tex):
    # own procedural bamboo: one tile = tex['tileMetres'] m with tex['slats'] laminated slats (100 mm, T-21), deterministic
    import numpy as np
    n, slats = tex['size'], tex['slats']
    u = (np.arange(n) + 0.5) / n; U, V = np.meshgrid(u, u)
    s = U * slats; i = np.floor(s); f = s - i
    h = np.mod(np.sin(i * 12.9898 + 4.1) * 43758.5453, 1.0)                  # per-slat value
    h2 = np.mod(np.sin(i * 78.233 + 1.7) * 24634.6345, 1.0)                  # per-slat hue shift
    # honey tones (sRGB, estimate), less yellow than G.1 (art direction 2026-12-16): saturation reduced towards the grey
    honey = np.array([0.80, 0.64, 0.40]); lum = honey @ np.array([0.2126, 0.7152, 0.0722])
    honey = lum + (honey - lum) * tex.get('saturation', 1.0)
    warm = np.array([0.035, 0.0, -0.03]) * (h2 - 0.5)[..., None]             # some slats slightly redder, some paler
    base = (honey + warm) * (0.90 + 0.18 * h)[..., None]
    fibre = 0.028 * np.sin(2 * np.pi * V * (55 + 35 * h) + 6.2832 * h) + 0.018 * np.sin(2 * np.pi * V * (190 + 60 * h))
    # bamboo nodes: thin darker bands across each slat at irregular positions (two per slat and tile)
    nodes = np.zeros_like(V)
    for k in range(2):
        pos = np.mod(h * (0.37 + 0.41 * k) + h2 * 0.53 + 0.29 * k, 1.0)
        d = np.abs(np.mod(V - pos + 0.5, 1.0) - 0.5) * tex['tileMetres']        # distance along the slat, metres
        nodes = np.maximum(nodes, np.clip(1 - d / 0.012, 0, 1))
    col = np.clip(base * (1 + fibre[..., None]) * (1 - tex.get('nodeDarkening', 0.0) * nodes[..., None]), 0, 1)
    joint = np.clip((f - 0.955) / 0.03, 0, 1)
    col = col * (1 - 0.55 * joint[..., None])
    # height: slightly convex slats, a groove at every joint; normal from the derivative across the slats
    height = 0.6 * (1 - (2 * f - 1) ** 2) - 1.2 * joint
    dh = np.gradient(height, axis=1) * n / slats * 0.9
    nx, ny, nz = -dh, np.zeros_like(dh), np.ones_like(dh)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz); nrm = np.stack([nx / ln, ny / ln, nz / ln], -1) * 0.5 + 0.5
    imgs = {}
    for key, arr, cs in (('baseColor', col, 'sRGB'), ('normal', nrm, 'Non-Color')):
        img = bpy.data.images.new(f"{tex['name']}_{key}", n, n, alpha=False)
        img.colorspace_settings.name = cs
        rgba = np.concatenate([arr, np.ones((n, n, 1))], -1).astype(np.float32)
        img.pixels.foreach_set(rgba.ravel())
        img.file_format = 'PNG'; img.update(); img.pack()  # packed in the .blend: no external file, no local path
        imgs[key] = img
    return imgs

def build_roof_bay(mod, g, cfg_roof):
    L, D, x0 = g['length'], g['depth'], g['planX0']
    Y = lambda xl: roof_y(cfg_roof, x0 + xl)
    nx = g['segmentsX']; xs = [L * i / nx for i in range(nx + 1)]
    # ceiling: the wave surface, UV by ARC LENGTH across the slats (uniform 100 mm slats on the slopes) and z along them
    arc = [0.0]
    for i in range(1, len(xs)): arc.append(arc[-1] + math.hypot(xs[i] - xs[i - 1], Y(xs[i]) - Y(xs[i - 1])))
    zs = [D * k / g['segmentsZ'] for k in range(g['segmentsZ'] + 1)]
    # a closed slab: underside on the wave (normals down, UV by arc length), top face g['thickness'] above it (vertical, so the
    # bay stays exactly inside x 0…L and meets the next bay), rims on the four sides; the skylights are cut through it
    V, F, UV = [], [], []
    nx1, nzv, t = len(xs), len(zs), g['thickness']
    for i, x in enumerate(xs):
        for z in zs: V.append((x, Y(x), z)); UV.append((arc[i] / g['tileMetres'], z / g['tileMetres']))
    for i, x in enumerate(xs):
        for z in zs: V.append((x, Y(x) + t, z)); UV.append((arc[i] / g['tileMetres'], z / g['tileMetres']))
    top0 = nx1 * nzv
    for i in range(nx1 - 1):
        for k in range(nzv - 1):
            a = i * nzv + k
            F.append((a, a + nzv, a + nzv + 1, a + 1))                                      # underside, facing down
            F.append((top0 + a, top0 + a + 1, top0 + a + nzv + 1, top0 + a + nzv))          # top, facing up
    for k in range(nzv - 1):                                                                 # west and east rims
        a, e = k, (nx1 - 1) * nzv + k
        F.append((a, a + 1, top0 + a + 1, top0 + a)); F.append((e, top0 + e, top0 + e + 1, e + 1))
    for i in range(nx1 - 1):                                                                 # north and south rims
        a, c = i * nzv, (i + 1) * nzv
        F.append((a, top0 + a, top0 + c, c)); F.append((a + nzv - 1, c + nzv - 1, top0 + c + nzv - 1, top0 + a + nzv - 1))
    imgs = bamboo_images(g['texture'])
    m_bamboo = tex_material(mod['materials'][0], imgs)
    ceiling = mesh_from(mod['id'] + '__ceiling', V, F, m_bamboo, UV, smooth_deg=60)
    # skylights on the crest line (T-19: «más de 550 lucernarios»; size and spacing: SIMULATION ASSUMPTION, as v1.0)
    crest = [xl for xl in (k * cfg_roof['period'] - ((x0 - cfg_roof['crestAt']) % cfg_roof['period']) for k in range(-1, 3)) if 0 < xl < L]
    sky_z = [z for z in [g['skylights']['firstZ'] + g['skylights']['stepZ'] * k for k in range(40)] if z < D - 1]
    r = g['skylights']['radius']; seg = g['skylights']['segments']
    cut_v, cut_f, well_v, well_f, disc_v, disc_f, ring_v, ring_f = [], [], [], [], [], [], [], []
    for xc in crest:
        yc = Y(xc)
        for zc in sky_z:
            # cutter (not exported): a cylinder through the ceiling
            b = len(cut_v)
            for j in range(seg):
                a = 2 * math.pi * j / seg; cut_v += [(xc + r * math.cos(a), yc - 1.0, zc + r * math.sin(a)), (xc + r * math.cos(a), yc + 1.5, zc + r * math.sin(a))]
            for j in range(seg):
                k2 = (j + 1) % seg; cut_f.append((b + 2 * j + 1, b + 2 * k2 + 1, b + 2 * k2, b + 2 * j))
            cut_f.append(tuple(b + 2 * j for j in range(seg))); cut_f.append(tuple(b + 2 * j + 1 for j in range(seg))[::-1])
            # well: the inner face of the light shaft, from the ceiling up to the diffuser (normals inwards)
            b = len(well_v)
            for j in range(seg):
                # 10 mm inside the cut, so the well lines the opening instead of z-fighting with the cut face of the slab
                a = 2 * math.pi * j / seg; rw = r - 0.01; xv = xc + rw * math.cos(a)
                well_v += [(xv, Y(xv) - 0.005, zc + rw * math.sin(a)), (xv, yc + g['skylights']['wellHeight'], zc + rw * math.sin(a))]
            for j in range(seg):
                k2 = (j + 1) % seg; well_f.append((b + 2 * j, b + 2 * k2, b + 2 * k2 + 1, b + 2 * j + 1))  # inward
            # diffuser (emissive) at the top of the well, facing down
            b = len(disc_v); disc_v.append((xc, yc + g['skylights']['wellHeight'] - 0.02, zc))
            for j in range(seg):
                a = 2 * math.pi * j / seg; disc_v.append((xc + r * math.cos(a), yc + g['skylights']['wellHeight'] - 0.02, zc + r * math.sin(a)))
            for j in range(seg): disc_f.append((b, b + 1 + j, b + 1 + (j + 1) % seg))  # facing down
            # frame: a flat steel ring at the ceiling, hiding the cut edge
            b = len(ring_v); ro = r + g['skylights']['frame']
            for j in range(seg):
                a = 2 * math.pi * j / seg
                ri = r - 0.01; xi, xo = xc + ri * math.cos(a), xc + ro * math.cos(a)
                ring_v += [(xi, Y(xi) - 0.012, zc + ri * math.sin(a)), (xo, Y(xo) - 0.012, zc + ro * math.sin(a))]
            for j in range(seg):
                k2 = (j + 1) % seg; ring_f.append((b + 2 * j, b + 2 * j + 1, b + 2 * k2 + 1, b + 2 * k2))  # facing down
    cutters = bpy.data.collections.new('cutters'); scene.collection.children.link(cutters)
    cutter = bpy.data.objects.new('skylight_cutters', bpy.data.meshes.new('skylight_cutters')); cutter.data.from_pydata([g2b(*v) for v in cut_v], [], cut_f); cutters.objects.link(cutter)
    cutter.hide_render = True; cutter.hide_viewport = True
    bo = ceiling.modifiers.new('skylights', 'BOOLEAN'); bo.operation = 'DIFFERENCE'; bo.object = cutter; bo.solver = 'EXACT'
    ceiling.modifiers.new('triangulate', 'TRIANGULATE')  # the cut leaves n-gons: tangents (normal map) need tris/quads
    m_rib, m_well, m_diff = material(mod['materials'][1]), material(mod['materials'][2]), tex_material(mod['materials'][3], {})
    parts = [ceiling]
    parts.append(mesh_from(mod['id'] + '__skylight_well', well_v, well_f, m_well, smooth_deg=60))
    parts.append(mesh_from(mod['id'] + '__skylight_diffuser', disc_v, disc_f, m_diff))
    parts.append(mesh_from(mod['id'] + '__skylight_frame', ring_v, ring_f, m_rib))
    # primary steel beams following the wave every 9 m across the hall (T-13: beams every 9 m; section: SIMULATION ASSUMPTION)
    rv, rf = [], []
    for zc in [g['beams']['firstZ'] + g['beams']['stepZ'] * k for k in range(20)]:
        if zc > D - g['beams']['width']: break
        bm_ = g['beams']; xb = [L * i / bm_.get('segments', 36) for i in range(bm_.get('segments', 36) + 1)]
        v, f = sweep(xb, lambda x: chamfered_rect(Y(x) - bm_['gap'] - bm_['depth'] / 2, zc, bm_['depth'], bm_['width'], bm_.get('chamfer', 0.02)))
        b = len(rv); rv += v; rf += [tuple(b + i for i in face) for face in f]
    parts.append(mesh_from(mod['id'] + '__beams', rv, rf, m_rib, smooth_deg=40))
    sv, sf = [], []
    for zc in g['lightStrips']['z']:
        b = len(sv); hw = g['lightStrips']['width'] / 2
        for x in xs: sv += [(x, Y(x) - 0.01, zc - hw), (x, Y(x) - 0.01, zc + hw)]
        for i in range(len(xs) - 1): sf.append((b + 2 * i, b + 2 * i + 2, b + 2 * i + 3, b + 2 * i + 1))  # facing down
    parts.append(mesh_from(mod['id'] + '__light_strip', sv, sf, tex_material(mod['materials'][4], {})))
    return parts

def tube(p0, p1, r0, r1, seg, end_plane_y=None):
    # tapered tube between two glTF points, open ends; with end_plane_y the end ring is cut by that horizontal plane (an arm
    # meeting a horizontal bearing plate flush, instead of a tilted ring poking through it)
    import mathutils
    a, b = mathutils.Vector(p0), mathutils.Vector(p1); d = (b - a).normalized()
    up = mathutils.Vector((0, 1, 0)) if abs(d.y) < 0.95 else mathutils.Vector((1, 0, 0))
    u = d.cross(up).normalized(); w = d.cross(u).normalized()
    V, F = [], []
    for j in range(seg):
        t = 2 * math.pi * j / seg; c = math.cos(t) * u + math.sin(t) * w
        e = b + c * r1
        if end_plane_y is not None: e = e + d * ((end_plane_y - e.y) / d.y)
        V += [tuple(a + c * r0), tuple(e)]
    for j in range(seg):
        k = (j + 1) % seg; F.append((2 * j, 2 * k, 2 * k + 1, 2 * j + 1))  # outward
    return V, F

def build_ytree_upper(mod, g, cfg_roof):
    cx = g['planX']; m_paint, m_cap = material(mod['materials'][0]), material(mod['materials'][1])
    V, F = [], []
    def add(v, f):
        b = len(V); V.extend(v); F.extend(tuple(b + i for i in face) for face in f)
    seg = g['segments']
    tv, tf = tube((0, g['trunkBottom'], 0), (0, g['trunkTop'], 0), g['trunkRadiusBottom'], g['trunkRadiusTop'], seg); add(tv, tf)
    # node: a sphere slightly flattened, where the four arms start
    rn = g['nodeRadius']; rings = seg // 2
    nv = [(0, g['trunkTop'] + rn * g['nodeSquash'], 0)]
    for i in range(1, rings):
        ph = math.pi * i / rings
        for j in range(seg):
            th = 2 * math.pi * j / seg; nv.append((rn * math.sin(ph) * math.cos(th), g['trunkTop'] + rn * g['nodeSquash'] * math.cos(ph), rn * math.sin(ph) * math.sin(th)))
    nv.append((0, g['trunkTop'] - rn * g['nodeSquash'], 0))
    nf = [(0, 1 + (j + 1) % seg, 1 + j) for j in range(seg)]
    for i in range(rings - 2):
        for j in range(seg):
            a = 1 + i * seg + j; b2 = 1 + i * seg + (j + 1) % seg; nf.append((a, b2, b2 + seg, a + seg))
    last = len(nv) - 1; base0 = 1 + (rings - 2) * seg
    nf += [(last, base0 + j, base0 + (j + 1) % seg) for j in range(seg)]
    add(nv, nf)
    caps_v, caps_f = [], []
    omit = set(g.get('omitArms', []))  # T4-OBS-1: the end trees lose the arm that would leave the sector
    for name, dx, dz in (('west', -1, 0), ('east', 1, 0), ('north', 0, -1), ('south', 0, 1)):
        if name in omit: continue
        ex, ez = dx * g['armReach'], dz * g['armReach']
        top = roof_y(cfg_roof, cx + ex) - g['capGap'] - g['capThickness']   # the cap's top touches the ceiling (gap below it)
        av, af = tube((0, g['trunkTop'], 0), (ex, top, ez), g['armRadiusNode'], g['armRadiusEnd'], seg, end_plane_y=top + 0.01); add(av, af)
        # cap plate (steel) under the ceiling
        b = len(caps_v); cr = g['capRadius']
        for j in range(seg):
            th = 2 * math.pi * j / seg
            caps_v += [(ex + cr * math.cos(th), top, ez + cr * math.sin(th)), (ex + cr * math.cos(th), top + g['capThickness'], ez + cr * math.sin(th))]
        for j in range(seg):
            k = (j + 1) % seg; caps_f.append((b + 2 * j + 1, b + 2 * k + 1, b + 2 * k, b + 2 * j))  # outward
        caps_f.append(tuple(b + 2 * j for j in range(seg))); caps_f.append(tuple(b + 2 * j + 1 for j in range(seg))[::-1])
    return [mesh_from(mod['id'] + '__structure', V, F, m_paint, smooth_deg=50), mesh_from(mod['id'] + '__caps', caps_v, caps_f, m_cap, smooth_deg=40)]

def build_facade(mod, g, cfg_roof):
    x0, L = g['planX0'], g['length']; top = lambda xl: roof_y(cfg_roof, x0 + xl) - g['reveal']
    m_glass, m_frame, m_sill = tex_material(mod['materials'][0], {}), material(mod['materials'][1]), material(mod['materials'][2])
    # mullion positions: primary every 9 m of the plan grid (T-13) and at both ends (inside the pane); secondary every 3 m
    prim, sec = [], []
    for k in range(int((x0 + L) // 3) + 1):
        X = 3 * k
        if x0 < X < x0 + L - 0.01: (prim if X % 9 == 0 else sec).append(X - x0)
    ends = [g['primary']['width'] / 2, L - g['primary']['width'] / 2]
    xs = sorted(set([0.0, L] + [round(0.5 * i, 6) for i in range(1, int(L / 0.5) + 1) if 0.5 * i < L] + prim + sec + ends))
    parts = []
    # glass: one sheet in the facade plane, from the sill to the head, following the roof
    gv, gf = [], []
    for x in xs: gv += [(x, g['sillHeight'], 0.0), (x, top(x) - g['headHeight'], 0.0)]
    for i in range(len(xs) - 1): gf.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    parts.append(mesh_from(mod['id'] + '__glass', gv, gf, m_glass))
    fv, ff = [], []
    def add(v, f):
        b = len(fv); fv.extend(v); ff.extend(tuple(b + i for i in face) for face in f)
    def mullion(xm, w, dpt):
        h = top(xm); v, f = box_strip([xm - w / 2, xm + w / 2], lambda x: 0.0, lambda x: h, -dpt / 2, dpt / 2); add(v, f)
    for xm in ends + prim: mullion(xm, g['primary']['width'], g['primary']['depth'])
    for xm in sec: mullion(xm, g['secondary']['width'], g['secondary']['depth'])
    # head following the roof, transom (secondary section) at a fixed height
    v, f = box_strip(xs, lambda x: top(x) - g['headHeight'], top, -g['primary']['depth'] / 2, g['primary']['depth'] / 2); add(v, f)
    t0 = g['transom']['height']; v, f = box_strip([0.0, L], lambda x: t0 - g['secondary']['width'] / 2, lambda x: t0 + g['secondary']['width'] / 2, -g['secondary']['depth'] / 2, g['secondary']['depth'] / 2); add(v, f)
    parts.append(mesh_from(mod['id'] + '__frame', fv, ff, m_frame, smooth_deg=30))
    v, f = box_strip([0.0, L], lambda x: 0.0, lambda x: g['sillHeight'], -g['primary']['depth'] / 2, g['primary']['depth'] / 2)
    parts.append(mesh_from(mod['id'] + '__sill', v, f, m_sill, smooth_deg=30))
    return parts

def by_material(mod, groups):
    # one mesh object per material (one instanced draw call per material at runtime); groups: [(part, spec index, boxes)]
    out = []
    for part, mi, bxs in groups:
        v, f = boxes(bxs); out.append(mesh_from(f"{mod['id']}__{part}", v, f, material(mod['materials'][mi]), smooth_deg=30))
    return out

def build_checkin_desk(mod, g):
    # one desk bay of an island face (pitch g['pitch']); local axes: +x towards the aisle (the face line is x = 0), z along
    # the face (the bay is centred on z = 0), y up. Passenger side: counter + weigh belt; inside: agent desk, monitor, feeder.
    P, gap, D = g['pitch'], g['gap'], g['frontDepth']
    z0, z1 = -(P - gap) / 2, (P - gap) / 2                    # the v1.0 desk front span
    zc = z0 + g['counterWidth']                               # counter | weigh belt split
    H, kick = g['counterHeight'], g['kickHeight']
    panels = [(0.02, D - 0.01, kick, H - 0.03, z0, zc - 0.01),                       # counter front
              (0.02, D - 0.01, kick, g['scaleTop'] - 0.04, zc + 0.01, z1),          # low front under the weigh belt
              (-0.02, 0.02, kick, H - 0.03, z0, zc - 0.01)]                         # back face of the counter front
    tops = [(-0.28, D, H - 0.03, H + 0.02, z0 - 0.01, zc),                           # transaction ledge (dark stone)
            (-0.80, -0.22, g['agentDeskHeight'] - 0.03, g['agentDeskHeight'], z0 + 0.02, zc - 0.03)]  # agent desk
    steel = [(0.0, D - 0.04, 0.0, kick, z0, z1),                                     # recessed kick plate
             (-g['feederLength'] - 0.75, D - 0.02, 0.10, g['scaleTop'] + 0.12, zc + 0.01, zc + 0.05),   # belt side guards
             (-g['feederLength'] - 0.75, D - 0.02, 0.10, g['scaleTop'] + 0.12, z1 - 0.04, z1),
             (-0.50, -0.47, g['agentDeskHeight'], g['agentDeskHeight'] + 0.18, -0.40, -0.36)]          # monitor stand
    rubber = [(-0.75, D - 0.03, g['scaleTop'] - 0.04, g['scaleTop'], zc + 0.05, z1 - 0.04),          # weigh belt
              (-g['feederLength'] - 0.75, -0.75, g['scaleTop'] - 0.04, g['scaleTop'], zc + 0.05, z1 - 0.04)]  # feeder
    monitor = [(-0.52, -0.49, g['agentDeskHeight'] + 0.14, g['agentDeskHeight'] + 0.46, -0.64, -0.12)]
    return by_material(mod, [('panels', 0, panels), ('tops', 1, tops), ('steel', 2, steel), ('belts', 3, rubber), ('monitor', 4, monitor)])

def build_checkin_gantry(mod, g):
    # the gantry of one island face, as v1.0 (posts every 3.6 m at 0.30 m from the face, beam at 2.0 m, number strip
    # 2.1-2.7 m mounted on it); the strip itself stays code-driven (its texture is configuration content). Local axes as
    # the desk; z spans the face run (centred).
    L, x = g['length'], g['postX']
    zs = [-L / 2 + g['postStep'] * k for k in range(int(L / g['postStep'] + 1e-6) + 1)]
    if zs[-1] < L / 2 - 1e-6: zs.append(L / 2)
    pw, pd = g['postSection']
    posts = [(x - pw / 2, x + pw / 2, 0.0, g['beamBottom'], min(max(z - pd / 2, -L / 2), L / 2 - pd), min(max(z + pd / 2, -L / 2 + pd), L / 2)) for z in zs]
    frame = [(x - 0.07, x + 0.05, g['beamBottom'], g['stripBottom'], -L / 2, L / 2),                 # beam (bottom rail)
             (x - 0.07, x + 0.05, g['stripTop'], g['stripTop'] + 0.05, -L / 2, L / 2),            # top rail
             (x - 0.07, x - 0.015, g['stripBottom'], g['stripTop'], -L / 2, L / 2)]               # back panel behind the strip
    return by_material(mod, [('posts', 0, posts + frame)])

def build_checkin_island(mod, g):
    # island body without its desks: agent floor, central spine (v1.0 0.5 m × 2.8 m), collector belts both sides of the
    # spine, end caps closing the face margins. Local axes: x across (west −w/2 … east +w/2), z along (north −h/2 … south +h/2)
    w, h = g['width'], g['length']; hw, hh = w / 2, h / 2; c = g['endCap']
    floor = [(-hw + 0.02, hw - 0.02, 0.0, 0.05, -hh + c, hh - c)]
    sp = g['spine']
    spine = [(-sp['thickness'] / 2, sp['thickness'] / 2, 0.05, sp['height'], -hh + sp['inset'], hh - sp['inset'])]
    cornice = [(-sp['thickness'] / 2 - 0.04, sp['thickness'] / 2 + 0.04, sp['height'], sp['height'] + 0.06, -hh + sp['inset'] - 0.04, hh - sp['inset'] + 0.04)]
    caps = [(-hw, hw, 0.0, g['capHeight'], -hh, -hh + c), (-hw, hw, 0.0, g['capHeight'], hh - c, hh)]
    captops = [(-hw, hw, g['capHeight'], g['capHeight'] + 0.04, -hh, -hh + c), (-hw, hw, g['capHeight'], g['capHeight'] + 0.04, hh - c, hh)]
    belts, steel = [], []
    for sgn in (-1, 1):
        x0, x1 = sorted((sgn * (sp['thickness'] / 2 + 0.05), sgn * (sp['thickness'] / 2 + 0.05 + g['collectorWidth'])))
        belts.append((x0, x1, g['collectorTop'] - 0.04, g['collectorTop'], -hh + sp['inset'] + 0.3, hh - sp['inset'] - 0.3))
        steel.append((x0 - 0.03, x1 + 0.03, 0.05, g['collectorTop'] - 0.04, -hh + sp['inset'] + 0.3, hh - sp['inset'] - 0.3))
    return by_material(mod, [('floor', 0, floor), ('spine', 1, spine + caps), ('trim', 2, cornice + captops), ('belts', 3, belts), ('steel', 4, steel)])

def stone_images(tex):
    # own procedural polished light stone: one tile = tex['tileMetres'] m with tex['slabs'] × tex['slabs'] slabs, per-slab
    # tint and roughness, low-frequency clouding and fine grain, narrow joints. Deterministic (fixed seed).
    import numpy as np
    rng = np.random.default_rng(tex.get('seed', 4))
    n, k = tex['size'], tex['slabs']
    u = (np.arange(n) + 0.5) / n; U, V = np.meshgrid(u, u)
    si, sj = np.floor(U * k).astype(int), np.floor(V * k).astype(int)
    fu, fv = U * k - si, V * k - sj
    tint = rng.normal(0, 1, (k, k))[sj, si]; rough_s = rng.random((k, k))[sj, si]
    cloud = tile_noise(np, n, 6, rng) * 0.6 + tile_noise(np, n, 17, rng) * 0.4
    grain = tile_noise(np, n, 160, rng)
    base = np.array(tex['baseColor'])
    shade = 1 + tex['tint'] * tint + tex['cloud'] * (cloud - 0.5) + tex['grain'] * (grain - 0.5)
    jw = tex['jointMetres'] / (tex['tileMetres'] / k)                       # joint width as a fraction of a slab
    joint = ((fu < jw / 2) | (fu > 1 - jw / 2) | (fv < jw / 2) | (fv > 1 - jw / 2)).astype(float)
    col = np.clip(base * shade[..., None], 0, 1); col = col * (1 - joint[..., None]) + np.array(tex['jointColor']) * joint[..., None]
    rough = tex['roughness'][0] + (tex['roughness'][1] - tex['roughness'][0]) * rough_s
    rough = np.where(joint > 0, 0.8, rough)
    orm = np.stack([np.ones_like(rough), rough, np.zeros_like(rough)], -1)  # glTF metallicRoughness: G roughness, B metal
    # normal: flat slabs, a shallow groove at the joints
    hgt = -joint
    dx, dy = np.gradient(hgt, axis=1) * 0.5, np.gradient(hgt, axis=0) * 0.5
    ln = np.sqrt(dx * dx + dy * dy + 1); nrm = np.stack([-dx / ln, dy / ln, 1 / ln], -1) * 0.5 + 0.5
    imgs = {}
    for key, arr, cs, fmt in (('baseColor', col, 'sRGB', 'JPEG'), ('orm', orm, 'Non-Color', 'PNG'), ('normal', nrm, 'Non-Color', 'PNG')):
        img = bpy.data.images.new(f"{tex['name']}_{key}", n, n, alpha=False)
        img.colorspace_settings.name = cs
        img.pixels.foreach_set(np.concatenate([arr, np.ones((n, n, 1))], -1).astype(np.float32).ravel())
        if fmt == 'JPEG':
            # a packed generated image is always PNG: write a JPEG in the build cache, load and pack THAT file, and keep only
            # a relative name in the .blend (no local path)
            import os
            path = os.path.join(cfg['cacheDir'], f"{tex['name']}_{key}.jpg"); img.file_format = 'JPEG'
            scene.render.image_settings.file_format = 'JPEG'; scene.render.image_settings.quality = tex.get('jpegQuality', 88)
            img.save_render(path, scene=scene); bpy.data.images.remove(img)
            img = bpy.data.images.load(path); img.name = f"{tex['name']}_{key}"; img.colorspace_settings.name = cs
            img.pack(); rel = f"//{tex['name']}_{key}.jpg"; img.filepath_raw = '/' * 1000; img.filepath_raw = rel
            for pf in img.packed_files: pf.filepath = '/' * 1000; pf.filepath = rel  # fixed buffer: overwrite in full
        else:
            size = tex.get(key + 'Size', n)  # secondary maps may be smaller (GN-1 texture memory); resampled by Blender
            if size != n: img.scale(size, size)
            img.file_format = fmt; img.update(); img.pack()
        imgs[key] = img
    return imgs

def build_floor(mod, g):
    # the pilot section's floor: one plane, UV in world metres / tile (joints aligned with the v1.0 1.5 m slab grid)
    L, D, x0, t = g['length'], g['depth'], g['planX0'], g['texture']['tileMetres']
    V = [(0, 0, 0), (L, 0, 0), (L, 0, D), (0, 0, D)]
    UV = [((x0 + x) / t, z / t) for (x, _, z) in V]
    imgs = stone_images(g['texture'])
    m = tex_material(mod['materials'][0], {k: imgs[k] for k in ('baseColor', 'normal')})
    nt = m.node_tree; pr = nt.nodes['Principled BSDF']
    ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = imgs['orm']; sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(ti.outputs['Color'], sep.inputs['Color']); nt.links.new(sep.outputs['Green'], pr.inputs['Roughness']); nt.links.new(sep.outputs['Blue'], pr.inputs['Metallic'])
    return [mesh_from(mod['id'] + '__stone', V, [(0, 3, 2, 1)], m, UV)]

# ---- the module, by kind (Master Plan v1.0 §6; kit.json). Dimensions from the kit configuration.
g = mod['geometry']; kind = mod.get('kind', 'ytree_base')
kit = bpy.data.collections.new('kit_' + mod['id']); scene.collection.children.link(kit)
root = bpy.data.objects.new(mod['id'], None); kit.objects.link(root)
for k, v in mod['extras'].items(): root[k] = v
if kind == 'ytree_base':
    m_concrete, m_steel = material(mod['materials'][0]), material(mod['materials'][1])
    r_top_concrete = g['radiusBottom'] - (g['radiusBottom'] - g['radiusTopAtNominal']) * (g['concreteHeight'] / g['height'])
    plinth = frustum(mod['id'] + '__plinth', g['radiusBottom'], r_top_concrete, g['concreteHeight'], 0.0, g['segments'], g['chamfer'], m_concrete)
    plate = frustum(mod['id'] + '__plate', g['plateRadius'], g['plateRadius'], g['height'] - g['concreteHeight'], g['concreteHeight'], g['segments'], 0.0, m_steel)
    parts = [plinth, plate]
elif kind == 'roof_bay': parts = build_roof_bay(mod, g, cfg['roof'])
elif kind == 'ytree_upper': parts = build_ytree_upper(mod, g, cfg['roof'])
elif kind == 'facade': parts = build_facade(mod, g, cfg['roof'])
elif kind == 'checkin_desk': parts = build_checkin_desk(mod, g)
elif kind == 'checkin_gantry': parts = build_checkin_gantry(mod, g)
elif kind == 'checkin_island': parts = build_checkin_island(mod, g)
elif kind == 'floor': parts = build_floor(mod, g)
else: raise SystemExit(f'unknown module kind {kind}')
for ob in parts: kit.objects.link(ob); ob.parent = root

# ---- studio (not exported): floor, camera, lights
studio = bpy.data.collections.new('studio'); scene.collection.children.link(studio)
bpy.ops.mesh.primitive_circle_add(vertices=96, radius=3.0, fill_type='NGON'); floor = bpy.context.active_object; floor.name = 'studio_floor'
for c in floor.users_collection: c.objects.unlink(floor)
studio.objects.link(floor); floor.data.materials.append(material({'name': 'M_studio_floor', 'baseColor': '#d6d6d3', 'metallic': 0.0, 'roughness': 0.6}))
cam_data = bpy.data.cameras.new('studio_camera'); cam_data.lens = 50
cam = bpy.data.objects.new('studio_camera', cam_data); studio.objects.link(cam); scene.camera = cam
st = mod.get('studio')
if st:  # G.2 modules: camera from kit.json, glTF coordinates; bigger studio floor
    cam_data.lens = st.get('lens', 35); cam_data.clip_end = 1000
    floor.scale = (st.get('floorScale', 1), st.get('floorScale', 1), 1)
    cam.location = g2b(*st['camera']); tg = g2b(*st['target'])
    d = (tg[0] - cam.location[0], tg[1] - cam.location[1], tg[2] - cam.location[2])
else:  # G.1: glTF (2.3, 1.55, 2.7) looking at (0, 0.55, 0) → Blender (x, -z, y)
    cam.location = (2.3, -2.7, 1.55)
    d = (0 - 2.3, 0 - (-2.7), 0.55 - 1.55)
cam.rotation_euler = (math.atan2(math.hypot(d[0], d[1]), -d[2]), 0, math.atan2(d[1], d[0]) - math.pi / 2)
for name, energy, loc in (('key', 3.0, (4, -3, 6)), ('fill', 0.8, (-4, 2, 3))):
    ld = bpy.data.lights.new('studio_' + name, 'SUN'); ld.energy = energy
    lo = bpy.data.objects.new('studio_' + name, ld); lo.location = loc; studio.objects.link(lo)
    lo.rotation_euler = (math.radians(40), 0, math.atan2(loc[1], loc[0]) + math.pi / 2)
world = bpy.data.worlds.new('studio_world'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = srgb_to_linear('#dfe6ec'); world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.8

# ---- save the editable .blend (compressed; no .blend1 backup; nothing external to remap)
# no local path in the saved file: the factory UI keeps a File Browser (Shading workspace) whose directory is the user's home;
# the field is a fixed buffer, so it is overwritten in full before it is reset
for sc in bpy.data.screens:
    for area in sc.areas:
        for sp in area.spaces:
            prm = getattr(sp, 'params', None) if sp.type == 'FILE_BROWSER' else None
            if prm is not None: prm.directory = b'/' * 1000; prm.directory = b'//'
scene.render.filepath = '/' * 1000; scene.render.filepath = '//'  # default output '/tmp/': no absolute path in the file
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=cfg['outBlend'], compress=True)

# ---- export ONLY the module (selection), +Y up, modifiers applied, custom properties as extras, no camera/light
bpy.ops.object.select_all(action='DESELECT')
for ob in (root, *parts): ob.select_set(True)
bpy.context.view_layer.objects.active = root
bpy.ops.export_scene.gltf(
    filepath=cfg['outGlb'], export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
    export_extras=True, export_texcoords=True, export_normals=True, export_tangents=bool(mod.get('exportTangents')), export_cameras=False,
    export_lights=False, export_animations=False, export_draco_mesh_compression_enable=False,
    export_meshopt_compression_enable=False, export_image_quality=90)

# ---- captures from Blender (no metadata stamps: dates or paths would change the PNG bytes on every run)
if not cfg.get('renders', True):  # iteration runs without captures (the pipeline always renders)
    print('KIT_DONE', json.dumps({'module': mod['id'], 'blender': bpy.app.version_string, 'objects': [o.name for o in kit.objects]})); sys.exit(0)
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
