"""
Blender script: builds the same guide-robot archetype as tools/robot-proto/robot-geometry.mjs
from tools/robot-proto/robot-params.json and exports a glTF binary.

STATUS (Phase 0): NOT VERIFIED. Blender is not installed on the development machine.
Run with:  blender --background --python tools/blender/robot_procedural.py -- --out out/robot.glb
Requires Blender 4.x (bpy). The script only uses primitives, so it should also work in 3.6+.

Simulation assumption (D-005): this is a schematic archetype, not the real Incheon 2026 robot.
"""
import json
import math
import os
import sys

try:
    import bpy  # type: ignore
except ImportError:  # allows `python -m py_compile` outside Blender
    bpy = None

HERE = os.path.dirname(os.path.abspath(__file__))
PARAMS_PATH = os.path.join(HERE, "..", "robot-proto", "robot-params.json")


def load_params(path=PARAMS_PATH):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def hex_to_rgba(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)) + (1.0,)


def material(name, color_hex, roughness=0.6, emissive=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = hex_to_rgba(color_hex)
    bsdf.inputs["Roughness"].default_value = roughness
    if emissive:
        bsdf.inputs["Emission Color"].default_value = hex_to_rgba(emissive)
        bsdf.inputs["Emission Strength"].default_value = 0.6
    return mat


def add(obj_name, mat, parent):
    obj = bpy.context.active_object
    obj.name = obj_name
    obj.data.materials.append(mat)
    obj.parent = parent
    return obj


def build_robot(p):
    """Blender uses Z up; the three.js prototype uses Y up. glTF export converts (Y up) automatically."""
    root = bpy.data.objects.new("GuideRobotArchetype", None)
    bpy.context.collection.objects.link(root)

    body = material("body", p["bodyColor"])
    accent = material("accent", p["accentColor"], 0.4)
    dark = material("dark", "#2b2f36", 0.8)
    screen = material("screen", p["screenColor"], 0.2, emissive="#1b2a44")

    r = min(p["width"], p["depth"]) / 2.0
    base_h = p["baseHeight"]
    head_r = p["headRadius"]
    head_z = p["height"] - head_r
    body_bottom = base_h
    body_top = head_z - head_r * 0.6
    body_h = body_top - body_bottom

    # Base (drive unit)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=r, depth=base_h, location=(0, 0, base_h / 2))
    add("base", dark, root)
    bpy.ops.mesh.primitive_torus_add(major_radius=r - 0.025, minor_radius=0.025, location=(0, 0, base_h * 0.35))
    add("bumper", accent, root)

    # Tapered body
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=r, radius2=r * p["bodyTaper"], depth=body_h,
                                    location=(0, 0, body_bottom + body_h / 2))
    add("body", body, root)

    # Screen on the front (-Y in Blender == +Z forward after glTF export with default axes)
    t_at = (p["screenCenterHeight"] - body_bottom) / body_h
    r_at = r + (r * p["bodyTaper"] - r) * t_at
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -r_at * 0.92, p["screenCenterHeight"]))
    scr = add("screen", screen, root)
    scr.scale = (p["screenWidth"], 0.02, p["screenHeight"])
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -(r_at * 0.92 - 0.006), p["screenCenterHeight"]))
    bez = add("bezel", dark, root)
    bez.scale = (p["screenWidth"] + 0.03, 0.012, p["screenHeight"] + 0.03)

    # Head and status ring
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=24, radius=head_r, location=(0, 0, head_z))
    add("head", body, root)
    bpy.ops.mesh.primitive_torus_add(major_radius=head_r * 0.9, minor_radius=0.012, location=(0, 0, head_z - head_r * 0.2))
    add("statusRing", accent, root)

    # Generic forward sensor band (placeholder; not a claim about the real robot)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -head_r * 0.95, head_z + 0.02))
    band = add("sensorBand", dark, root)
    band.scale = (head_r * 1.2, 0.02, 0.03)

    # Heading marker inside the footprint
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.05, depth=0.1, location=(0, -(r - 0.08), base_h + 0.03),
                                    rotation=(-math.pi / 2, 0, 0))
    add("headingMarker", accent, root)
    return root


def export_glb(path):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_apply=True, export_yup=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out = argv[argv.index("--out") + 1] if "--out" in argv else os.path.join(HERE, "out", "robot.glb")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    params = load_params()
    build_robot(params)
    export_glb(out)
    print("exported", out)


if __name__ == "__main__" and bpy is not None:
    main()
