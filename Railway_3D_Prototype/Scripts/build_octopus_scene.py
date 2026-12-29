#!/usr/bin/env python3
"""
OCTOPUS — Starter Blender 5.x Procedural Nighttime Railway Scene Builder
Builds:
  - Ballast bed, concrete sleepers, polished UIC60 dual rails (with CC0 PBR textures if present)
  - 4 independent electrical zones (ZONE_A..ZONE_D) with OHE masts, cantilevers, catenary & contact wires
  - Animated zone ON (warm amber/white emissive glow) ahead & under train / OFF (dark steel) behind
  - Detailed WAP-7 electric locomotive + LHB passenger coach + pantograph + headlight spotlight
  - Wayside substation transformer & signal post
  - Smooth curve/path train movement + train-following cinematic camera
  - Exports test glTF model (Models/octopus_loco_test.glb), saves Simulation/octopus_railway_starter.blend
  - Renders preview PNG (Rendering/octopus_preview.png) and 36-frame MP4 sequence (Rendering/frames/)
"""
import math
import os
import sys
from pathlib import Path

import bpy
from mathutils import Vector

BASE = Path(__file__).resolve().parent.parent
TEX_DIR = BASE / "Textures"
SIM_DIR = BASE / "Simulation"
MOD_DIR = BASE / "Models"
REN_DIR = BASE / "Rendering"
FRM_DIR = REN_DIR / "frames"
for d in (SIM_DIR, MOD_DIR, REN_DIR, FRM_DIR):
    d.mkdir(parents=True, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def enable_builtin_extensions():
    """Verify & enable compatible built-in Blender add-ons (glTF/FBX/OBJ/Rigify)."""
    wanted = ["io_scene_gltf2", "io_scene_fbx", "io_curve_bvh"]
    enabled = []
    for mod in wanted:
        try:
            bpy.ops.preferences.addon_enable(module=mod)
            enabled.append(mod)
        except Exception as e:
            print(f"Addon note ({mod}): {e}")
    return enabled


def make_pbr_mat(name, base_color, metallic=0.2, roughness=0.55, prefix=None, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    if prefix:
        diff_p = TEX_DIR / f"{prefix}_diff_1k.jpg"
        rough_p = TEX_DIR / f"{prefix}_rough_1k.jpg"
        nor_p = TEX_DIR / f"{prefix}_nor_1k.jpg"
        if diff_p.exists():
            img = bpy.data.images.load(str(diff_p), check_existing=True)
            tex = nt.nodes.new("ShaderNodeTexImage")
            tex.image = img
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if rough_p.exists():
            img = bpy.data.images.load(str(rough_p), check_existing=True)
            img.colorspace_settings.name = "Non-Color"
            tex = nt.nodes.new("ShaderNodeTexImage")
            tex.image = img
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Roughness"])
        if nor_p.exists():
            img = bpy.data.images.load(str(nor_p), check_existing=True)
            img.colorspace_settings.name = "Non-Color"
            tex = nt.nodes.new("ShaderNodeTexImage")
            tex.image = img
            nmap = nt.nodes.new("ShaderNodeNormalMap")
            nmap.inputs["Strength"].default_value = 0.65
            nt.links.new(tex.outputs["Color"], nmap.inputs["Color"])
            nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def add_box(name, size, loc, mat, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def add_cyl(name, radius, depth, loc, rot=(0, 0, 0), mat=None, parent=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def setup_world_night():
    world = bpy.data.worlds.new("OCTOPUS_Night")
    bpy.context.scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 0.25

    hdris = sorted(TEX_DIR.glob("*.hdr"))
    if hdris:
        env = nt.nodes.new("ShaderNodeTexEnvironment")
        env.image = bpy.data.images.load(str(hdris[0]), check_existing=True)
        nt.links.new(env.outputs["Color"], bg.inputs["Color"])
        bg.inputs["Strength"].default_value = 0.14
        print(f"Loaded Night HDRI: {hdris[0].name}")
    else:
        bg.inputs["Color"].default_value = (0.015, 0.03, 0.075, 1.0)
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def setup_render(scene):
    # Use EEVEE Next (fast & cinematic for RTX 4050 preview) with fallback to Cycles
    engine_candidates = ["BLENDER_EEVEE_NEXT", "BLENDER_EEVEE", "CYCLES"]
    for eng in engine_candidates:
        try:
            scene.render.engine = eng
            print(f"Render engine set to: {eng}")
            break
        except Exception:
            continue

    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.fps = 24
    scene.frame_start = 1
    scene.frame_end = 48
    if scene.render.engine == "CYCLES":
        scene.cycles.device = "GPU"
        scene.cycles.samples = 32
    else:
        if hasattr(scene.eevee, "taa_render_samples"):
            scene.eevee.taa_render_samples = 32


def build_corridor():
    ground_mat = make_pbr_mat("Ground_Night", (0.04, 0.06, 0.09), metallic=0.05, roughness=0.92)
    ballast_mat = make_pbr_mat("Ballast_Gravel", (0.14, 0.14, 0.16), metallic=0.05, roughness=0.95, prefix="ballast_gravel")
    sleeper_mat = make_pbr_mat("Concrete_Sleeper", (0.28, 0.30, 0.34), metallic=0.05, roughness=0.85, prefix="concrete_slab")
    rail_mat = make_pbr_mat("Steel_Rail", (0.72, 0.76, 0.82), metallic=0.92, roughness=0.22, prefix="steel_metal")
    mast_mat = make_pbr_mat("OHE_Mast", (0.30, 0.35, 0.42), metallic=0.75, roughness=0.45)
    ins_mat = make_pbr_mat("Insulator_Ceramic", (0.55, 0.10, 0.10), metallic=0.1, roughness=0.3)

    add_box("Ground_Plane", (240, 140, 0.2), (0, 0, -0.1), ground_mat)
    add_box("Ballast_Bed", (160, 4.4, 0.35), (0, 0, 0.17), ballast_mat)

    for x in range(-76, 77, 2):
        add_box(f"Sleeper_{x}", (0.38, 2.75, 0.16), (x, 0, 0.38), sleeper_mat)

    add_box("Rail_Left", (160, 0.14, 0.18), (0, -0.92, 0.54), rail_mat)
    add_box("Rail_Right", (160, 0.14, 0.18), (0, 0.92, 0.54), rail_mat)

    # 4 Independent Electrical Zones (ZONE_A .. ZONE_D)
    zones = [("ZONE_A", -60, -30), ("ZONE_B", -30, 0), ("ZONE_C", 0, 30), ("ZONE_D", 30, 60)]
    zone_mats = {}
    zone_lights = {}

    for zid, x1, x2 in zones:
        mx = (x1 + x2) / 2.0
        length = x2 - x1 - 0.5
        zmat = make_pbr_mat(f"OHE_{zid}", (0.18, 0.22, 0.28), metallic=0.7, roughness=0.25, emission=(1.0, 0.72, 0.18), emission_strength=0.0)
        zone_mats[zid] = zmat
        add_box(f"ContactWire_{zid}", (length, 0.08, 0.08), (mx, 0, 6.25), zmat)
        add_box(f"CatenaryWire_{zid}", (length, 0.06, 0.06), (mx, 0, 7.15), zmat)

        # Masts & cantilever arms
        for mxp in (x1 + 5, x2 - 5):
            add_box(f"Mast_{zid}_{mxp}", (0.26, 0.26, 8.2), (mxp, -2.9, 4.1), mast_mat)
            add_box(f"Arm1_{zid}_{mxp}", (0.11, 3.0, 0.11), (mxp, -1.45, 6.25), mast_mat)
            add_box(f"Arm2_{zid}_{mxp}", (0.11, 3.0, 0.11), (mxp, -1.45, 7.15), mast_mat)
            add_cyl(f"Ins_{zid}_{mxp}", 0.14, 0.55, (mxp, -2.2, 7.15), (math.pi / 2, 0, 0), ins_mat)

        # Localized downward glow pool light per zone
        ldata = bpy.data.lights.new(f"ZoneLight_{zid}", type="POINT")
        ldata.color = (1.0, 0.78, 0.35)
        ldata.energy = 0.0
        ldata.shadow_soft_size = 3.0
        lobj = bpy.data.objects.new(f"ZoneLight_{zid}", ldata)
        lobj.location = (mx, 0, 6.0)
        bpy.context.scene.collection.objects.link(lobj)
        zone_lights[zid] = lobj

        # Status beacon sphere on zone center mast
        b_mat = make_pbr_mat(f"Beacon_{zid}", (0.15, 0.2, 0.28), emission=(1.0, 0.75, 0.2), emission_strength=0.0)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.35, location=(mx, -2.9, 8.4))
        bobj = bpy.context.active_object
        bobj.name = f"ZoneBeacon_{zid}"
        bobj.data.materials.append(b_mat)
        zone_mats[zid + "_beacon"] = b_mat

    # Wayside Substation Transformer (visual context)
    tx_mat = make_pbr_mat("TSS_Steel", (0.28, 0.32, 0.38), metallic=0.65, roughness=0.45)
    add_box("TSS_Pad", (10, 8, 0.4), (-15, -14, 0.2), sleeper_mat)
    add_box("TSS_Transformer", (5.2, 3.6, 3.6), (-15, -14, 2.2), tx_mat)
    add_cyl("TSS_Conservator", 0.6, 3.6, (-15, -13.2, 4.7), (0, math.pi / 2, 0), make_pbr_mat("TSS_Blue", (0.12, 0.28, 0.62), metallic=0.4))

    # Color-light railway signal
    add_cyl("Signal_Pole", 0.12, 5.4, (14, 3.2, 2.7), (0, 0, 0), mast_mat)
    add_box("Signal_Head", (0.55, 0.45, 1.5), (14, 3.2, 5.4), make_pbr_mat("Sig_Dark", (0.05, 0.06, 0.08)))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.22, location=(13.68, 3.2, 5.75))
    sg = bpy.context.active_object
    sg.data.materials.append(make_pbr_mat("Sig_Green", (0.1, 0.9, 0.3), emission=(0.15, 1.0, 0.35), emission_strength=8.0))

    return zones, zone_mats, zone_lights


def build_train():
    root = bpy.data.objects.new("OCTOPUS_Train_Root", None)
    bpy.context.scene.collection.objects.link(root)

    body_white = make_pbr_mat("WAP7_White", (0.90, 0.92, 0.95), metallic=0.25, roughness=0.32)
    red_stripe = make_pbr_mat("WAP7_Red", (0.72, 0.10, 0.10), metallic=0.25, roughness=0.35)
    navy_coach = make_pbr_mat("Coach_Navy", (0.10, 0.22, 0.48), metallic=0.3, roughness=0.35)
    glass_dark = make_pbr_mat("Cab_Glass", (0.04, 0.06, 0.10), metallic=0.6, roughness=0.12)
    panto_gold = make_pbr_mat("Pantograph", (0.88, 0.55, 0.12), metallic=0.85, roughness=0.25)
    win_lit = make_pbr_mat("Window_Lit", (1.0, 0.90, 0.65), emission=(1.0, 0.85, 0.45), emission_strength=6.5)
    wheel_mat = make_pbr_mat("Wheel_Steel", (0.35, 0.38, 0.42), metallic=0.9, roughness=0.3)

    # WAP-7 Locomotive
    add_box("Loco_Body", (9.2, 2.5, 2.8), (0, 0, 2.2), body_white, root)
    add_box("Loco_Stripe", (9.28, 2.54, 0.55), (0, 0, 1.75), red_stripe, root)
    add_box("Loco_Windshield", (0.2, 1.9, 0.78), (4.62, 0, 2.75), glass_dark, root)

    # Pantograph touching y=6.25 contact wire
    add_box("Panto_Base", (1.4, 1.1, 0.2), (-1.2, 0, 3.7), wheel_mat, root)
    add_box("Panto_Arm1", (0.12, 0.12, 1.65), (-1.55, 0, 4.45), panto_gold, root).rotation_euler = (0, 0.38, 0)
    add_box("Panto_Arm2", (0.12, 0.12, 1.65), (-1.2, 0, 5.55), panto_gold, root).rotation_euler = (0, -0.38, 0)
    add_box("Panto_Shoe", (0.4, 1.5, 0.12), (-1.2, 0, 6.2), win_lit, root)

    # Headlight beam pointing strictly forward along +X down the rails
    spot_data = bpy.data.lights.new("Loco_Headlight", type="SPOT")
    spot_data.energy = 18000.0
    spot_data.color = (1.0, 0.94, 0.78)
    spot_data.spot_size = math.radians(34)
    spot_data.spot_blend = 0.42
    spot = bpy.data.objects.new("Loco_Headlight", spot_data)
    spot.location = (4.8, 0, 2.0)
    spot.rotation_euler = (0, math.radians(82), 0)
    spot.parent = root
    bpy.context.scene.collection.objects.link(spot)

    # Passenger Coach coupled behind
    add_box("Coach_Body", (10.5, 2.45, 2.7), (-10.6, 0, 2.15), navy_coach, root)
    add_box("Coach_Roof", (10.6, 2.48, 0.26), (-10.6, 0, 3.55), body_white, root)
    for wx in (-14.2, -12.4, -10.6, -8.8, -7.0):
        add_box(f"Win_{wx}", (0.95, 2.52, 0.65), (wx, 0, 2.35), win_lit, root)

    # Rotating bogie wheels
    for wx in (-14.0, -7.2, -3.0, 3.0):
        add_cyl(f"Wheel_{wx}", 0.44, 2.25, (wx, 0, 0.88), (math.pi / 2, 0, 0), wheel_mat, root)

    return root


def animate_train_and_zones(scene, train_root, zones, zone_mats, zone_lights):
    # Train travels along X from -22 to +22 over frames 1..48
    train_root.location = (-22.0, 0.0, 0.0)
    train_root.keyframe_insert(data_path="location", frame=1)
    train_root.location = (22.0, 0.0, 0.0)
    train_root.keyframe_insert(data_path="location", frame=48)

    # Make zone OHE lights glow ONLY ahead & under the train, dark behind!
    for f in (1, 16, 24, 34, 48):
        t = (f - 1) / 47.0
        tx = -22.0 + 44.0 * t
        for zid, x1, x2 in zones:
            active = (tx + 16.0 >= x1) and (tx - 6.0 <= x2)
            mat = zone_mats[zid]
            bsdf = mat.node_tree.nodes.get("Principled BSDF")
            em = bsdf.inputs["Emission Strength"]
            em.default_value = 11.0 if active else 0.0
            em.keyframe_insert(data_path="default_value", frame=f)

            bmat = zone_mats[zid + "_beacon"]
            bbsdf = bmat.node_tree.nodes.get("Principled BSDF")
            bem = bbsdf.inputs["Emission Strength"]
            bem.default_value = 14.0 if active else 0.0
            bem.keyframe_insert(data_path="default_value", frame=f)

            lo = zone_lights[zid]
            lo.data.energy = 3600.0 if active else 0.0
            lo.data.keyframe_insert(data_path="energy", frame=f)

    # Subtle moon key light for dramatic night contrast
    sun_d = bpy.data.lights.new("Moon_Key", type="SUN")
    sun_d.energy = 0.42
    sun_d.color = (0.58, 0.74, 1.0)
    sun = bpy.data.objects.new("Moon_Key", sun_d)
    sun.rotation_euler = (math.radians(52), math.radians(-18), math.radians(32))
    bpy.context.scene.collection.objects.link(sun)

    # Wide cinematic train-following camera showing dark OFF zone behind & glowing ON zones ahead
    cam_d = bpy.data.cameras.new("OCTOPUS_Cam")
    cam_d.lens = 26
    cam = bpy.data.objects.new("OCTOPUS_Cam", cam_d)
    cam.location = (-36.0, -44.0, 18.0)
    bpy.context.scene.collection.objects.link(cam)
    scene.camera = cam

    trk = cam.constraints.new(type="TRACK_TO")
    trk.target = train_root
    trk.track_axis = "TRACK_NEGATIVE_Z"
    trk.up_axis = "UP_Y"

    cam.keyframe_insert(data_path="location", frame=1)
    cam.location = (12.0, -42.0, 17.5)
    cam.keyframe_insert(data_path="location", frame=48)


def main():
    clear_scene()
    addons = enable_builtin_extensions()
    scene = bpy.context.scene
    setup_world_night()
    setup_render(scene)
    zones, zone_mats, zone_lights = build_corridor()
    train_root = build_train()
    animate_train_and_zones(scene, train_root, zones, zone_mats, zone_lights)

    # Export test GLB model
    try:
        bpy.ops.export_scene.gltf(filepath=str(MOD_DIR / "octopus_starter_scene.glb"), export_format="GLB")
        print("GLB_EXPORT_OK")
    except Exception as e:
        print(f"GLB_EXPORT_NOTE: {e}")

    # Save starter .blend project
    blend_path = SIM_DIR / "octopus_railway_starter.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    print(f"SAVED_BLEND: {blend_path}")
    print(f"ENABLED_ADDONS: {addons}")

    # Render dramatic mid-journey preview frame (frame 20: ZONE_B & ZONE_C ON, ZONE_A & ZONE_D OFF!)
    scene.frame_set(20)
    preview_path = REN_DIR / "octopus_preview.png"
    scene.render.filepath = str(preview_path)
    bpy.ops.render.render(write_still=True)
    print(f"RENDERED_PREVIEW: {preview_path}")

    # Render short 24-frame sequence for FFmpeg MP4 test (640x360 fast preview encode)
    scene.render.resolution_x = 960
    scene.render.resolution_y = 540
    for f in range(1, 37, 2):
        scene.frame_set(f)
        scene.render.filepath = str(FRM_DIR / f"frame_{f:03d}.png")
        bpy.ops.render.render(write_still=True)
    print("RENDERED_SEQUENCE_OK")


if __name__ == "__main__":
    main()
