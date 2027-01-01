"""Shared Blender helpers for the M8-02-0 reference package (Issues #202-#207).

Tested with Blender 5.3.1. All geometry, shaders and textures are original and
deterministic. Every script uses unique temp files + atomic replace; the caller
should also pass isolated BLENDER_USER_* / TMP env vars when running concurrently.
"""

from __future__ import annotations

import json
import math
import os
import random
import uuid

import bpy
from mathutils import Matrix, Vector

BLENDER_VERSION_TESTED = "5.3.1"
TILE_W_2X = 256.0
TILE_H_2X = 128.0
HALF_W = TILE_W_2X / 2.0
HALF_H = TILE_H_2X / 2.0
PPU_2X = TILE_W_2X / math.sqrt(2.0)
PPU_1X = PPU_2X / 2.0
PX_PER_UNIT_Z_2X = PPU_2X * math.cos(math.radians(30.0))
RIGHT = Vector((math.sqrt(2.0) / 2.0, math.sqrt(2.0) / 2.0, 0.0))
UP = Vector((-math.sqrt(2.0) / 4.0, math.sqrt(2.0) / 4.0, math.sqrt(3.0) / 2.0))
CAM_DIR = Vector((math.sqrt(6.0) / 4.0, -math.sqrt(6.0) / 4.0, 0.5))
SUN_TRAVEL = Vector((math.cos(math.radians(45.0)), 0.0, -math.sin(math.radians(45.0))))

REF_ROOT = os.path.dirname(os.path.abspath(__file__))
STYLE_DIR = os.path.join(REF_ROOT, "style-exploration")
TEXTURE_DIR = os.path.join(STYLE_DIR, "textures")

PALETTE = {
    "ink": "#2B241B",
    "parchment": "#E8D5A8",
    "olive": "#6F7A42",
    "olive_dark": "#55623A",
    "wheat": "#C9A24B",
    "terracotta": "#9A5B3A",
    "slate": "#5B6B73",
    "linen": "#EDE4D0",
    "paper": "#E8D5A8",
    "white": "#F4F1E8",
    "annotation_cyan": "#4FD1FF",
    "annotation_yellow": "#FFE066",
    "annotation_magenta": "#FF5CC8",
    "annotation_foot": "#2DD4BF",
    "annotation_carry": "#FBBF24",
    "annotation_head": "#F472B6",
    "sheet_bg": "#252B30",
    "sky": "#1F2428",
}


def srgb_to_linear(hex_color: str) -> tuple[float, float, float]:
    value = hex_color.lstrip("#")
    if len(value) == 3:
        value = "".join(c * 2 for c in value)
    rgb = [int(value[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb)


def try_set(obj, attr: str, value) -> None:
    if hasattr(obj, attr):
        try:
            setattr(obj, attr, value)
        except Exception:
            pass


def grid_to_world(gx: float, gy: float, z: float = 0.0) -> Vector:
    return Vector((gx, -gy, z))


def tile_center(tx: float, ty: float, z: float = 0.0) -> Vector:
    return grid_to_world(tx + 0.5, ty + 0.5, z)


def iso_rotation_matrix() -> Matrix:
    return Matrix((RIGHT, UP, CAM_DIR)).transposed().to_4x4()


def sheet_pixel_to_world(u: float, v: float, sheet_w: float, sheet_h: float, ppu: float) -> Vector:
    dx = (u - sheet_w / 2.0) / ppu
    dy = -(v - sheet_h / 2.0) / ppu
    return RIGHT * dx + UP * dy


class RefScene:
    """One Blender scene with original stylized materials and render helpers."""

    def __init__(self, out_dir: str, style: str = "A") -> None:
        self.out_dir = os.path.abspath(out_dir)
        os.makedirs(self.out_dir, exist_ok=True)
        self.style = style
        self.token = f"{os.getpid()}-{uuid.uuid4().hex[:8]}"
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.scene = bpy.context.scene
        self.collections: dict[str, bpy.types.Collection] = {}
        self.materials: dict[str, bpy.types.Material] = {}
        self.images: dict[str, bpy.types.Image] = {}
        self._setup_world()
        self._setup_render()
        self.sun = self._create_sun()

    # ------------------------------------------------------------------ setup
    def collection(self, name: str) -> bpy.types.Collection:
        if name not in self.collections:
            coll = bpy.data.collections.new(name)
            self.scene.collection.children.link(coll)
            self.collections[name] = coll
        return self.collections[name]

    def _setup_world(self) -> None:
        world = bpy.data.worlds.new("Reference_World")
        self.scene.world = world
        world.use_nodes = True
        nt = world.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputWorld")
        mix = nt.nodes.new("ShaderNodeMixShader")
        lp = nt.nodes.new("ShaderNodeLightPath")
        ambient = nt.nodes.new("ShaderNodeBackground")
        backdrop = nt.nodes.new("ShaderNodeBackground")
        ambient.name = "Ambient_Cool"
        backdrop.name = "Backdrop_Dark"
        ambient.inputs["Color"].default_value = (*srgb_to_linear("#6E7E88"), 1.0)
        ambient.inputs["Strength"].default_value = 0.9
        backdrop.inputs["Color"].default_value = (*srgb_to_linear("#1F2428"), 1.0)
        backdrop.inputs["Strength"].default_value = 1.0
        nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
        nt.links.new(ambient.outputs["Background"], mix.inputs[1])
        nt.links.new(backdrop.outputs["Background"], mix.inputs[2])
        nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
        self.world = world

    def _create_sun(self):
        data = bpy.data.lights.new("Sun_WarmKey", type="SUN")
        data.energy = 3.8
        data.color = srgb_to_linear("#FFE0B8")
        data.angle = math.radians(2.0)
        obj = bpy.data.objects.new("Sun_WarmKey", data)
        self.collection("Cameras_Lights").objects.link(obj)
        obj.rotation_euler = SUN_TRAVEL.to_track_quat("-Z", "Y").to_euler()
        return obj

    def _setup_render(self, samples: int = 24) -> None:
        scene = self.scene
        scene.render.engine = "CYCLES"
        scene.cycles.device = "CPU"
        scene.cycles.samples = samples
        try_set(scene.cycles, "use_denoising", True)
        try_set(scene.cycles, "max_bounces", 4)
        try_set(scene.cycles, "diffuse_bounces", 2)
        try_set(scene.cycles, "glossy_bounces", 1)
        try_set(scene.cycles, "transmission_bounces", 0)
        try_set(scene.cycles, "volume_bounces", 0)
        try_set(scene.cycles, "transparent_max_bounces", 2)
        try_set(scene.cycles, "seed", 0)
        try_set(scene.cycles, "use_animated_seed", False)
        try_set(scene.cycles, "use_adaptive_sampling", True)
        try_set(scene.cycles, "adaptive_threshold", 0.03)
        scene.render.image_settings.file_format = "PNG"
        scene.render.image_settings.color_mode = "RGB"
        scene.render.image_settings.color_depth = "8"
        scene.render.film_transparent = False
        scene.render.resolution_percentage = 100
        scene.view_settings.view_transform = "Standard"
        try_set(scene.view_settings, "look", "None")
        scene.view_settings.exposure = 0.0
        scene.view_settings.gamma = 1.0

    def enable_ink_freestyle(self, thickness: float = 1.3, color_hex: str = "#241B12") -> None:
        """Freestyle ink line pass for stylized renders (original, not copied from UI glyphs)."""
        try:
            self.scene.render.use_freestyle = True
            try_set(self.scene.render, "line_thickness_mode", "ABSOLUTE")
            fs = self.scene.view_layers[0].freestyle_settings
            ls = fs.linesets.new("Ink_Lines")
            linestyle = ls.linestyle
            if linestyle is None:
                linestyle = bpy.data.linestyles.new("Ink_LineStyle")
                ls.linestyle = linestyle
            linestyle.color = srgb_to_linear(color_hex)
            linestyle.thickness = thickness
            try_set(linestyle, "use_chaining", True)
            try_set(ls, "select_silhouette", True)
            try_set(ls, "select_border", True)
            try_set(ls, "select_crease", True)
        except Exception as error:  # pragma: no cover - depends on headless build
            print(f"[reference] freestyle unavailable: {error}")

    # -------------------------------------------------------------- materials
    def _image(self, name: str) -> bpy.types.Image | None:
        path = os.path.join(TEXTURE_DIR, f"{name}.png")
        if not os.path.exists(path):
            return None
        key = f"{name}:{self.token}"
        if key not in self.images:
            self.images[key] = bpy.data.images.load(path, check_existing=True)
        return self.images[key]

    def _material(self, key: str, tex: str, tint: str, roughness: float = 0.9, metallic: float = 0.0, variant: str | None = None) -> bpy.types.Material:
        variant = variant or self.style
        cache_key = f"{key}@{variant}"
        if cache_key in self.materials:
            return self.materials[cache_key]
        mat = bpy.data.materials.new(name=f"{key}_{variant}")
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.name = "Style_Principled"
        bsdf.inputs["Roughness"].default_value = roughness
        if "Metallic" in bsdf.inputs:
            bsdf.inputs["Metallic"].default_value = metallic
        spec = bsdf.inputs.get("Specular IOR Level")
        if spec is not None:
            spec.default_value = 0.22
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

        tint_rgb = srgb_to_linear(tint)
        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        mapping = nt.nodes.new("ShaderNodeMapping")
        mapping.inputs["Scale"].default_value = (2.6, 2.6, 2.6)
        nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])

        img = self._image(tex)
        tex_scale = 0.95 if variant == "A" else 0.72
        if img is not None:
            img_node = nt.nodes.new("ShaderNodeTexImage")
            img_node.image = img
            img_node.extension = "REPEAT"
            img_node.interpolation = "Linear"
            nt.links.new(mapping.outputs["Vector"], img_node.inputs["Vector"])
            base_color_socket = img_node.outputs["Color"]
        else:
            rgb = nt.nodes.new("ShaderNodeRGB")
            rgb.outputs[0].default_value = (*tint_rgb, 1.0)
            base_color_socket = rgb.outputs[0]

        # Tint multiply (keeps original texture colours but harmonises to palette)
        mix_tint = nt.nodes.new("ShaderNodeMixRGB")
        mix_tint.blend_type = "MULTIPLY"
        mix_tint.inputs["Fac"].default_value = 0.55 if tint.upper() != "#FFFFFF" else 0.0
        mix_tint.inputs["Color2"].default_value = (*tint_rgb, 1.0)
        nt.links.new(base_color_socket, mix_tint.inputs["Color1"])

        # Painterly noise mottling (low frequency, no high-frequency noise dominance)
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 5.5 if variant == "A" else 7.5
        noise.inputs["Detail"].default_value = 4.0
        noise.inputs["Roughness"].default_value = 0.55
        nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.28
        ramp.color_ramp.elements[0].color = (0.52, 0.48, 0.42, 1.0)
        ramp.color_ramp.elements[1].position = 0.72
        ramp.color_ramp.elements[1].color = (1.16, 1.12, 1.04, 1.0)
        nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
        mix_mottle = nt.nodes.new("ShaderNodeMixRGB")
        mix_mottle.blend_type = "MULTIPLY"
        mix_mottle.inputs["Fac"].default_value = 0.55 if variant == "A" else 0.42
        nt.links.new(mix_tint.outputs["Color"], mix_mottle.inputs["Color1"])
        nt.links.new(ramp.outputs["Color"], mix_mottle.inputs["Color2"])

        # Ink hatch overlay for the tapestry/woodcut direction A
        last = mix_mottle.outputs["Color"]
        hatch_img = self._image("ink_hatch")
        if variant == "A" and hatch_img is not None:
            hatch_node = nt.nodes.new("ShaderNodeTexImage")
            hatch_node.image = hatch_img
            hatch_node.extension = "REPEAT"
            hatch_node.projection = "BOX"
            nt.links.new(mapping.outputs["Vector"], hatch_node.inputs["Vector"])
            mix_hatch = nt.nodes.new("ShaderNodeMixRGB")
            mix_hatch.blend_type = "OVERLAY"
            mix_hatch.inputs["Fac"].default_value = 0.16
            nt.links.new(last, mix_hatch.inputs["Color1"])
            nt.links.new(hatch_node.outputs["Color"], mix_hatch.inputs["Color2"])
            last = mix_hatch.outputs["Color"]

        hsv = nt.nodes.new("ShaderNodeHueSaturation")
        hsv.inputs["Saturation"].default_value = 0.86 if variant == "A" else 0.78
        hsv.inputs["Value"].default_value = 0.96 if variant == "A" else 1.04
        nt.links.new(last, hsv.inputs["Color"])
        nt.links.new(hsv.outputs["Color"], bsdf.inputs["Base Color"])

        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.22 if variant == "A" else 0.12
        bump.inputs["Distance"].default_value = 0.03
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
        self.materials[cache_key] = mat
        return mat

    # Material shortcuts used across reference scripts
    def mat(self, kind: str, variant: str | None = None) -> bpy.types.Material:
        specs = {
            "grass": ("grass", "#FFFFFF", 0.95, 0.0),
            "grass_dark": ("grass", "#DFE6C4", 0.95, 0.0),
            "soil": ("soil", "#FFFFFF", 0.95, 0.0),
            "road": ("soil", "#E3D2AE", 0.95, 0.0),
            "road_stone": ("stone", "#D8CEB8", 0.93, 0.0),
            "water": ("water", "#FFFFFF", 0.35, 0.0),
            "forest": ("grass", "#AEB09A", 0.95, 0.0),
            "rock": ("stone", "#D5D2C8", 0.93, 0.0),
            "plaster": ("plaster", "#FFFFFF", 0.9, 0.0),
            "plaster_warm": ("plaster", "#F1E2C4", 0.9, 0.0),
            "timber": ("wood", "#D9C3A1", 0.85, 0.0),
            "wood_light": ("wood", "#F2DEC0", 0.85, 0.0),
            "wood_dark": ("wood", "#BFA98C", 0.85, 0.0),
            "roof": ("roof_tiles", "#FFFFFF", 0.88, 0.0),
            "roof_dark": ("roof_tiles", "#BDA892", 0.9, 0.0),
            "thatch": ("thatch", "#FFFFFF", 0.96, 0.0),
            "stone": ("stone", "#FFFFFF", 0.93, 0.0),
            "stone_warm": ("stone", "#E8DCCC", 0.93, 0.0),
            "stone_dark": ("stone", "#B2B0AA", 0.93, 0.0),
            "door": ("wood", "#B9A07F", 0.85, 0.0),
            "slate": ("stone", "#B7C2C8", 0.85, 0.0),
            "linen": ("cloth", "#FFFFFF", 0.92, 0.0),
            "cloth_yellow": ("cloth", "#E7C97B", 0.92, 0.0),
            "cloth_green": ("cloth", "#B2BF84", 0.92, 0.0),
            "cloth_blue": ("cloth", "#9EB4C4", 0.92, 0.0),
            "cloth_red": ("cloth", "#C88368", 0.92, 0.0),
            "skin": ("cloth", "#D7A47A", 0.88, 0.0),
            "leather": ("wood", "#D5B08A", 0.8, 0.0),
            "metal": ("metal", "#FFFFFF", 0.45, 0.75),
            "iron": ("metal", "#C4C6C8", 0.42, 0.85),
            "gold": ("gold", "#FFFFFF", 0.38, 0.8),
            "coal": ("stone", "#6A6660", 0.8, 0.0),
            "wheat": ("thatch", "#E8D08C", 0.9, 0.0),
            "bread": ("thatch", "#D9A15D", 0.85, 0.0),
            "fish": ("stone", "#AEBCC2", 0.55, 0.0),
            "grapes": ("stone", "#8F7A9B", 0.7, 0.0),
            "gold_ore": ("stone", "#C2B08A", 0.8, 0.15),
            "iron_ore": ("stone", "#A9846F", 0.85, 0.15),
            "water_ink": ("water", "#D6E4E6", 0.35, 0.0),
            "ink": ("wood", "#3A3028", 0.9, 0.0),
            "leaf": ("grass", "#B5C28A", 0.95, 0.0),
            "leaf_dark": ("grass", "#7E8C63", 0.95, 0.0),
            "trunk": ("wood", "#BFA787", 0.9, 0.0),
            "straw": ("thatch", "#E8D08C", 0.92, 0.0),
            "paper": ("paper", "#FFFFFF", 0.95, 0.0),
        }
        if kind not in specs:
            raise KeyError(f"unknown material kind: {kind}")
        tex, tint, rough, metal = specs[kind]
        return self._material(kind, tex, tint, rough, metal, variant)

    def flat(self, color_hex: str, emission: float = 1.0, name: str | None = None) -> bpy.types.Material:
        key = f"flat:{color_hex}:{emission}:{name or ''}"
        if key in self.materials:
            return self.materials[key]
        color = srgb_to_linear(color_hex)
        mat = bpy.data.materials.new(name=f"flat_{name or color_hex}")
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Roughness"].default_value = 1.0
        if emission > 0:
            ec = bsdf.inputs.get("Emission Color")
            if ec is not None:
                ec.default_value = (*color, 1.0)
            es = bsdf.inputs.get("Emission Strength")
            if es is not None:
                es.default_value = emission
        nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
        self.materials[key] = mat
        return mat

    # ------------------------------------------------------------- primitives
    def primitive(self, op, name: str, collection: str, location, material, **kwargs):
        op(**kwargs, location=location)
        obj = bpy.context.active_object
        obj.name = name
        for coll in list(obj.users_collection):
            coll.objects.unlink(obj)
        self.collection(collection).objects.link(obj)
        if material is not None:
            obj.data.materials.append(material)
        return obj

    def box(self, name, collection, center: Vector, size, material, rotation=(0, 0, 0), parent=None, bevel=0.0):
        obj = self.primitive(
            bpy.ops.mesh.primitive_cube_add,
            name,
            collection,
            center,
            material,
            size=1.0,
            rotation=rotation,
        )
        obj.scale = size
        if bevel > 0:
            mod = obj.modifiers.new("Bevel", "BEVEL")
            mod.width = bevel
            mod.segments = 1
        if parent is not None:
            obj.parent = parent
        return obj

    def box_grid(self, name, collection, gx0, gx1, gy0, gy1, z0, z1, material, parent=None):
        return self.box(
            name,
            collection,
            grid_to_world((gx0 + gx1) / 2.0, (gy0 + gy1) / 2.0, (z0 + z1) / 2.0),
            (gx1 - gx0, gy1 - gy0, z1 - z0),
            material,
            parent=parent,
        )

    def cylinder(self, name, collection, center, radius, depth, material, vertices=12, radius_top=None, rotation=(0, 0, 0), parent=None):
        op = bpy.ops.mesh.primitive_cylinder_add if radius_top is None else bpy.ops.mesh.primitive_cone_add
        kwargs = dict(vertices=vertices, radius=radius, depth=depth, rotation=rotation) if radius_top is None else dict(vertices=vertices, radius1=radius, radius2=radius_top, depth=depth, rotation=rotation)
        obj = self.primitive(op, name, collection, center, material, **kwargs)
        if parent is not None:
            obj.parent = parent
        return obj

    def sphere(self, name, collection, center, radius, material, scale=(1, 1, 1), parent=None, segments=12, rings=6, rotation=(0, 0, 0)):
        obj = self.primitive(
            bpy.ops.mesh.primitive_uv_sphere_add,
            name,
            collection,
            center,
            material,
            segments=segments,
            ring_count=rings,
            radius=radius,
            rotation=rotation,
        )
        obj.scale = scale
        if parent is not None:
            obj.parent = parent
        return obj

    def mesh_object(self, name, collection, verts, faces, materials, face_materials=None, parent=None):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([tuple(v) for v in verts], [], faces)
        mesh.update()
        mesh.validate()
        obj = bpy.data.objects.new(name, mesh)
        self.collection(collection).objects.link(obj)
        for mat in materials:
            mesh.materials.append(mat)
        if face_materials is not None:
            for poly, idx in zip(mesh.polygons, face_materials):
                poly.material_index = idx
        if parent is not None:
            obj.parent = parent
        return obj

    def empty(self, name, collection, location=None, rotation_z=0.0):
        root = bpy.data.objects.new(name, None)
        self.collection(collection).objects.link(root)
        if location is not None:
            root.location = location
        root.rotation_euler = (0.0, 0.0, math.radians(rotation_z))
        return root

    # ------------------------------------------------------------------ sheets
    def flat_rect(self, coll, name, u, v, w, h, sheet_w, sheet_h, ppu, color_hex, emission=3.0, depth=6.0, alpha=1.0):
        mat = self.flat(color_hex, emission=emission, name=f"ann_{color_hex}")
        p0 = sheet_pixel_to_world(u, v, sheet_w, sheet_h, ppu) + CAM_DIR * depth
        p1 = sheet_pixel_to_world(u + w, v, sheet_w, sheet_h, ppu) + CAM_DIR * depth
        p2 = sheet_pixel_to_world(u + w, v + h, sheet_w, sheet_h, ppu) + CAM_DIR * depth
        p3 = sheet_pixel_to_world(u, v + h, sheet_w, sheet_h, ppu) + CAM_DIR * depth
        return self.mesh_object(name, coll, [p0, p1, p2, p3], [(0, 1, 2, 3)], [mat])

    def sheet_text(self, coll, name, body, u, v, sheet_w, sheet_h, ppu, pixel_size, color_hex="#F4F1E8", align_x="CENTER", align_y="CENTER", depth=7.0):
        mat = self.flat(color_hex, emission=3.0, name=f"txt_{color_hex}")
        curve = bpy.data.curves.new(name, type="FONT")
        curve.body = body
        curve.align_x = align_x
        curve.align_y = align_y
        curve.size = pixel_size / ppu * 1.28
        obj = bpy.data.objects.new(name, curve)
        self.collection(coll).objects.link(obj)
        curve.materials.append(mat)
        anchor = sheet_pixel_to_world(u, v, sheet_w, sheet_h, ppu)
        rot = Matrix((RIGHT, UP, CAM_DIR)).transposed().to_4x4()
        obj.matrix_world = Matrix.Translation(anchor + CAM_DIR * depth) @ rot
        return obj

    def sheet_camera(self, coll, name, sheet_w, sheet_h, ppu):
        data = bpy.data.cameras.new(name)
        data.type = "ORTHO"
        data.ortho_scale = max(sheet_w, sheet_h) / ppu
        data.clip_start = 0.1
        data.clip_end = 200.0
        cam = bpy.data.objects.new(name, data)
        self.collection(coll).objects.link(cam)
        cam.matrix_world = Matrix.Translation(CAM_DIR * 30.0) @ iso_rotation_matrix()
        return cam

    def iso_camera(self, name, target: Vector, ortho_scale: float, collection: str = "Cameras_Lights", distance: float = 30.0):
        data = bpy.data.cameras.new(name)
        data.type = "ORTHO"
        data.ortho_scale = ortho_scale
        data.clip_start = 0.1
        data.clip_end = 200.0
        cam = bpy.data.objects.new(name, data)
        self.collection(collection).objects.link(cam)
        cam.matrix_world = Matrix.Translation(target + CAM_DIR * distance) @ iso_rotation_matrix()
        return cam

    def topdown_camera(self, name, center_xy: tuple[float, float], width_world: float, collection: str = "Cameras_Lights"):
        data = bpy.data.cameras.new(name)
        data.type = "ORTHO"
        data.ortho_scale = width_world
        data.clip_start = 0.1
        data.clip_end = 200.0
        cam = bpy.data.objects.new(name, data)
        self.collection(collection).objects.link(cam)
        cam.location = (center_xy[0], center_xy[1], 30.0)
        cam.rotation_euler = (0.0, 0.0, 0.0)
        return cam


    def join_meshes(self, collection_name: str):
        """Join all mesh objects in a collection into one multi-material mesh for fast rendering."""
        coll = self.collection(collection_name)
        meshes = [obj for obj in coll.objects if obj.type == "MESH"]
        if len(meshes) <= 1:
            return meshes[0] if meshes else None
        mesh = bpy.data.meshes.new(collection_name + "_JoinedMesh")
        anchor = bpy.data.objects.new(collection_name + "_Joined", mesh)
        coll.objects.link(anchor)
        bpy.ops.object.select_all(action="DESELECT")
        for obj in meshes:
            obj.hide_set(False)
            obj.select_set(True)
        anchor.select_set(True)
        bpy.context.view_layer.objects.active = anchor
        bpy.ops.object.join()
        return anchor

    # ----------------------------------------------------------------- render
    def render(self, camera, width: int, height: int, filename: str, samples: int | None = None):
        scene = self.scene
        if samples is not None:
            scene.cycles.samples = samples
        scene.camera = camera
        scene.render.resolution_x = width
        scene.render.resolution_y = height
        tmp = os.path.join(self.out_dir, f".tmp-{self.token}-{filename}")
        scene.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        final = os.path.join(self.out_dir, filename)
        os.replace(tmp, final)
        print(f"[reference] rendered {filename} ({width}x{height})")
        return final

    def render_scales(self, camera, prefix: str, base_w=1280, base_h=720, samples: int | None = None):
        self.render(camera, base_w // 2, base_h // 2, f"{prefix}-50.png", samples)
        self.render(camera, base_w, base_h, f"{prefix}-100.png", samples)
        self.render(camera, base_w * 2, base_h * 2, f"{prefix}-200.png", samples)

    def save_blend(self, filename: str, extra_text: dict | None = None) -> str:
        filename = os.path.basename(filename)
        if extra_text:
            for name, body in extra_text.items():
                text = bpy.data.texts.new(name)
                text.write(body)
        tmp = os.path.join(self.out_dir, f".tmp-{self.token}-{filename}")
        final = os.path.join(self.out_dir, filename)
        try_set(bpy.context.preferences.filepaths, "save_version", 0)
        bpy.ops.wm.save_as_mainfile(filepath=tmp, check_existing=False, compress=True)
        os.replace(tmp, final)
        print(f"[reference] saved {final}")
        return final


# --------------------------------------------------------------- common assets
def make_style_scene_objects(scene: RefScene, collection: str, variant: str = "A", compact: bool = False):
    """Build the original style-exploration composition reused by #203 renders."""
    coll = collection
    scene.collection(coll)
    # Terrain patch: 10x8 tiles with visible low-frequency tile grid.
    grass = scene.mat("grass", variant)
    grass_dark = scene.mat("grass_dark", variant)
    soil = scene.mat("soil", variant)
    rock = scene.mat("rock", variant)
    water = scene.mat("water", variant)
    w, h = 10, 8
    ink_ground = scene.flat("#2B241B", emission=0.0, name="ground")
    scene.box_grid("Style_Base", coll, 0.0, w, 0.0, h, -0.14, -0.02, ink_ground)
    for ty in range(h):
        for tx in range(w):
            mat = grass if (tx + ty) % 2 == 0 else grass_dark
            if tx >= 7 and ty <= 2:
                mat = rock
            if ty == 0 and tx in (4, 5, 6):
                mat = water
            scene.box_grid(f"Style_Tile_{tx}_{ty}", coll, tx + 0.04, tx + 0.96, ty + 0.04, ty + 0.96, -0.02, 0.0, mat)
    # Dirt & stone(ish) road through y=5, curving to buildings.
    road = scene.mat("road", variant)
    for tx in range(1, 9):
        scene.box_grid(f"Style_Road_{tx}", coll, tx + 0.05, tx + 0.95, 5.02, 5.98, 0.0, 0.035, road)
    for ty in (6, 7):
        scene.box_grid(f"Style_Road_Spur_{ty}", coll, 5.02, 5.98, ty + 0.05, ty + 0.95, 0.0, 0.035, road)
    # Diagonal-ish path branch to the farm at x=7
    for ty in (3, 4):
        scene.box_grid(f"Style_Road_Spur2_{ty}", coll, 7.05, 7.95, ty + 0.05, ty + 0.95, 0.0, 0.035, road)

    # Waterside bank / reeds
    straw = scene.mat("straw", variant)
    for i in range(7):
        scene.cylinder(f"Style_Reed_{i}", coll, grid_to_world(4.2 + i * 0.28, 1.08, 0.16), 0.012, 0.34, straw, vertices=5, radius_top=0.002)
    # Wheat field at x=8..9 y=4..5 on grass edge
    wheat = scene.mat("wheat", variant)
    for i in range(18):
        gx = 8.15 + (i % 6) * 0.13
        gy = 6.45 + (i // 6) * 0.14
        scene.cylinder(f"Style_Wheat_{i}", coll, grid_to_world(gx, gy, 0.11), 0.022, 0.22, wheat, vertices=5, radius_top=0.004)
    # Buildings: warehouse (3x3) + farmhouse (3x3) + small workshop (3x2) with stylized materials.
    build_house(scene, coll, "Style_Warehouse", 1.0, 1.0, 3, 3, 1.65, 2.15, variant, style="warehouse")
    build_house(scene, coll, "Style_Farmhouse", 6.0, 2.0, 3, 3, 1.3, 1.75, variant, style="farm")
    build_house(scene, coll, "Style_Workshop", 2.0, 6.5, 4, 2, 1.15, 1.5, variant, style="workshop")
    # Tree + bush
    build_tree(scene, coll, "Style_Tree", grid_to_world(0.7, 4.2, 0.0), 1.8, variant)
    build_tree(scene, coll, "Style_Bush", grid_to_world(9.2, 6.8, 0.0), 1.0, variant, bush=True)
    # Mannequins (role colors / props), placed on road and near door.
    carrier_cfg = {
        "tunic": "cloth_yellow", "trousers": "slate", "role": "carrier", "hat": "cap",
        "tool": None, "pack": True, "scale": 1.0,
    }
    builder_cfg = {
        "tunic": "cloth_green", "trousers": "slate", "role": "builder", "hat": "hood",
        "tool": "mallet", "pack": False, "scale": 1.0,
    }
    soldier_cfg = {
        "tunic": "cloth_blue", "trousers": "slate", "role": "soldier", "hat": "helmet",
        "tool": "spear", "shield": True, "pack": False, "scale": 1.0,
    }
    build_character(scene, coll, "Style_Carrier", carrier_cfg, grid_to_world(6.5, 5.5, 0.04), 35.0, variant)
    build_character(scene, coll, "Style_Builder", builder_cfg, grid_to_world(4.6, 5.5, 0.04), 0.0, variant)
    build_character(scene, coll, "Style_Soldier", soldier_cfg, grid_to_world(2.4, 5.5, 0.04), -25.0, variant)
    # Goods pile / barrels / crates
    build_goods_cluster(scene, coll, grid_to_world(0.9, 6.7, 0.04), variant)
    # Mineral outcrop sample
    build_rock_pile(scene, coll, "Style_Ore", grid_to_world(9.2, 2.2, 0.0), 0.45, variant, ore=True)


def build_house(scene: RefScene, coll: str, prefix: str, gx: float, gy: float, w: int, d: int, eaves: float, ridge: float, variant: str, style: str = "house"):
    plaster = scene.mat("plaster_warm" if style == "farm" else "plaster", variant)
    timber = scene.mat("timber", variant)
    stone = scene.mat("stone_warm" if style == "warehouse" else "stone", variant)
    roof = scene.mat("roof" if style != "farm" else "thatch", variant)
    door = scene.mat("door", variant)
    inset = 0.16
    x0, x1 = gx + inset, gx + w - inset
    y0, y1 = gy + inset, gy + d - inset
    scene.box_grid(f"{prefix}_Plinth", coll, x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.05, 0.0, 0.16, stone)
    scene.box_grid(f"{prefix}_Walls", coll, x0, x1, y0, y1, 0.16, eaves, plaster)
    # timber frame
    for i, (cx, cy) in enumerate([(x0, y0), (x1 - 0.09, y0), (x0, y1 - 0.09), (x1 - 0.09, y1 - 0.09)]):
        scene.box_grid(f"{prefix}_Post_{i}", coll, cx, cx + 0.09, cy, cy + 0.09, 0.16, eaves, timber)
    scene.box_grid(f"{prefix}_Beam_S", coll, x0 - 0.03, x1 + 0.03, y1 - 0.06, y1 + 0.03, eaves - 0.1, eaves, timber)
    scene.box_grid(f"{prefix}_Beam_E", coll, x1 - 0.03, x1 + 0.03, y0 - 0.03, y1 + 0.03, eaves - 0.1, eaves, timber)
    scene.box_grid(f"{prefix}_MidBeam_S", coll, x0, x1, y1 - 0.015, y1 + 0.025, 0.62, 0.67, timber)
    # roof prism (ridge along grid x)
    rx0, rx1 = gx + 0.02, gx + w - 0.02
    ys, yn, yr = y1 + 0.08, y0 - 0.08, gy + d / 2.0
    verts = [
        grid_to_world(rx0, ys, eaves), grid_to_world(rx1, ys, eaves),
        grid_to_world(rx1, yr, ridge), grid_to_world(rx0, yr, ridge),
        grid_to_world(rx0, yn, eaves), grid_to_world(rx1, yn, eaves),
    ]
    faces = [(0, 1, 2, 3), (3, 2, 5, 4), (0, 3, 4), (1, 5, 2), (0, 4, 5, 1)]
    scene.mesh_object(f"{prefix}_Roof", coll, verts, faces, [roof, plaster], [0, 0, 1, 1, 0])
    # door on south wall centered-ish
    dx0, dx1 = gx + w * 0.5 - 0.28, gx + w * 0.5 + 0.28
    scene.box_grid(f"{prefix}_Door", coll, dx0, dx1, y1, y1 + 0.06, 0.05, eaves - 0.14, door)
    scene.box_grid(f"{prefix}_DoorFrame", coll, dx0 - 0.06, dx1 + 0.06, y1 - 0.02, y1 + 0.09, 0.04, eaves - 0.08, timber)
    scene.box_grid(f"{prefix}_Step", coll, dx0 - 0.12, dx1 + 0.12, y1 + 0.06, gy + d, 0.0, 0.06, stone)
    # windows
    window = scene.mat("slate", variant)
    for i in range(2 if w >= 3 else 1):
        wx = x0 + 0.5 + i * 1.0
        if wx + 0.25 < x1:
            scene.box_grid(f"{prefix}_Window_{i}", coll, wx, wx + 0.25, y1 - 0.02, y1 + 0.035, 0.85, 1.12, window)
    if style == "warehouse":
        scene.box_grid(f"{prefix}_Loft", coll, x0 + 0.55, x0 + 1.05, y1 - 0.02, y1 + 0.035, eaves + 0.08, eaves + 0.3, door)
        # flag pole
        pole = scene.mat("timber", variant)
        scene.cylinder(f"{prefix}_Pole", coll, grid_to_world(gx + w * 0.5, gy + d * 0.5, ridge + 0.55), 0.028, 1.1, pole, vertices=6)
        flag = scene.box(f"{prefix}_Flag", coll, grid_to_world(gx + w * 0.5 + 0.26, gy + d * 0.5, ridge + 0.92), (0.52, 0.035, 0.3), scene.mat("cloth_red", variant))
    if style == "farm":
        # small fence & hay bale
        tim = scene.mat("timber", variant)
        for i in range(4):
            scene.box_grid(f"{prefix}_FencePost_{i}", coll, gx + 0.1 + i * 0.45, gx + 0.17 + i * 0.45, gy + d + 0.15, gy + d + 0.22, 0.0, 0.36, tim)
        scene.box_grid(f"{prefix}_FenceRail", coll, gx + 0.1, gx + 1.55, gy + d + 0.16, gy + d + 0.22, 0.22, 0.28, tim)
        scene.cylinder(f"{prefix}_Hay", coll, grid_to_world(gx + 2.35, gy + d + 0.45, 0.24), 0.26, 0.48, scene.mat("thatch", variant), vertices=10, radius_top=0.24)
    if style == "workshop":
        scene.box_grid(f"{prefix}_Chimney", coll, x0 + 0.25, x0 + 0.58, gy + 0.32, gy + 0.66, eaves, ridge + 0.36, stone)
        scene.box_grid(f"{prefix}_Porch", coll, x1 - 0.08, x1 + 0.42, gy + 0.6, y1, 0.16, eaves - 0.04, timber)
    return x0, x1, y0, y1


def build_tree(scene: RefScene, coll: str, prefix: str, base: Vector, height: float, variant: str, bush: bool = False):
    trunk = scene.mat("trunk", variant)
    leaf = scene.mat("leaf", variant)
    leaf_dark = scene.mat("leaf_dark", variant)
    if not bush:
        scene.cylinder(f"{prefix}_Trunk", coll, base + Vector((0, 0, height * 0.28)), 0.11, height * 0.56, trunk, vertices=9, radius_top=0.07)
        scene.sphere(f"{prefix}_CrownA", coll, base + Vector((0, 0, height * 0.68)), height * 0.36, leaf, scale=(1, 1, 0.85), segments=12, rings=6)
        scene.sphere(f"{prefix}_CrownB", coll, base + Vector((height * 0.2, 0.08, height * 0.82)), height * 0.25, leaf_dark, scale=(1, 1, 0.85), segments=10, rings=5)
        scene.sphere(f"{prefix}_CrownC", coll, base + Vector((-height * 0.2, -0.06, height * 0.76)), height * 0.24, leaf, scale=(1, 1, 0.85), segments=10, rings=5)
    else:
        scene.sphere(f"{prefix}_BushA", coll, base + Vector((0, 0, height * 0.32)), height * 0.36, leaf, scale=(1.2, 1.0, 0.8), segments=10, rings=5)
        scene.sphere(f"{prefix}_BushB", coll, base + Vector((height * 0.28, 0.12, height * 0.25)), height * 0.24, leaf_dark, scale=(1.1, 1.0, 0.8), segments=10, rings=5)


def build_goods_cluster(scene: RefScene, coll: str, base: Vector, variant: str):
    wood = scene.mat("wood_light", variant)
    wood_dark = scene.mat("wood_dark", variant)
    linen = scene.mat("linen", variant)
    barrel = scene.mat("leather", variant)
    terracotta = scene.mat("cloth_red", variant)
    scene.box(f"{coll}_CrateA", coll, base + Vector((0, 0, 0.17)), (0.38, 0.34, 0.34), wood)
    scene.box(f"{coll}_CrateB", coll, base + Vector((0.34, 0.12, 0.13)), (0.3, 0.28, 0.26), wood_dark)
    scene.box(f"{coll}_CrateC", coll, base + Vector((0.06, 0.02, 0.44)), (0.26, 0.24, 0.2), wood)
    scene.cylinder(f"{coll}_BarrelA", coll, base + Vector((0.65, -0.18, 0.22)), 0.13, 0.44, barrel, vertices=10)
    scene.cylinder(f"{coll}_BarrelB", coll, base + Vector((0.92, -0.02, 0.19)), 0.11, 0.38, terracotta, vertices=10)
    scene.sphere(f"{coll}_SackA", coll, base + Vector((-0.35, 0.2, 0.17)), 0.18, linen, scale=(1.0, 0.85, 0.85), segments=10, rings=5)
    scene.sphere(f"{coll}_SackB", coll, base + Vector((-0.2, -0.2, 0.14)), 0.15, linen, scale=(0.95, 0.85, 0.8), segments=10, rings=5)


def build_rock_pile(scene: RefScene, coll: str, prefix: str, base: Vector, scale: float, variant: str, ore: bool = False, kind: str = "stone", depleted: bool = False):
    mat = scene.mat({"stone": "stone", "gold_ore": "gold_ore", "iron_ore": "iron_ore", "coal": "coal"}.get(kind, "stone"), variant)
    vein = scene.mat("gold" if kind == "gold_ore" else "iron" if kind == "iron_ore" else "coal", variant)
    if depleted:
        for i in range(4):
            a = i * 1.57 + 0.5
            scene.sphere(f"{prefix}_Rubble_{i}", coll, base + Vector((math.cos(a) * 0.16 * scale, math.sin(a) * 0.16 * scale, 0.04 * scale)), 0.09 * scale, mat, scale=(1.2, 0.9, 0.6), segments=8, rings=4)
        return
    blobs = [
        (-0.16, 0.05, 0.17, 0.24),
        (0.17, -0.04, 0.14, 0.2),
        (0.02, 0.16, 0.28, 0.3),
        (0.0, -0.12, 0.2, 0.22),
    ]
    for i, (dx, dy, dz, r) in enumerate(blobs):
        scene.sphere(f"{prefix}_Rock_{i}", coll, base + Vector((dx * scale, dy * scale, dz * scale)), r * scale, mat, scale=(1.0, 0.85, 0.85), segments=10, rings=5)
    if ore or kind != "stone":
        for i in range(5):
            ang = i * 1.26
            scene.sphere(f"{prefix}_Vein_{i}", coll, base + Vector((math.cos(ang) * 0.14 * scale, -0.06 * scale + math.sin(ang) * 0.08 * scale, (0.26 + (i % 2) * 0.1) * scale)), 0.055 * scale, vein, scale=(1.2, 0.7, 0.8), segments=7, rings=4)


def build_character(scene: RefScene, coll: str, prefix: str, cfg: dict, base: Vector, rotation_deg: float = 0.0, variant: str = "A", parent=None):
    """Original stylized low-poly mannequin. Local front is -Y; base at feet.

    cfg keys: tunic, trousers, hat, tool, shield, pack, mounted, scale,
    body_height (world units, default 1.10), skin, accent, horse.
    """
    scale = cfg.get("scale", 1.0)
    body_h = cfg.get("body_height", 1.10)
    root = scene.empty(f"{prefix}_Root", coll, base, rotation_deg)
    if parent is not None:
        root.parent = parent
    g = body_h / 1.10 * scale
    tunic = scene.mat(cfg.get("tunic", "cloth_yellow"), variant)
    trousers = scene.mat(cfg.get("trousers", "slate"), variant)
    leather = scene.mat("leather", variant)
    skin = scene.mat("skin", variant)
    accent = scene.mat(cfg.get("accent", "cloth_red"), variant)
    wood = scene.mat("wood_light", variant)
    metal = scene.mat("metal", variant)
    if cfg.get("mounted"):
        build_horse(scene, coll, f"{prefix}_Horse", cfg, root, variant)
        mount_lift = 0.82 * g
    else:
        mount_lift = 0.0
    # legs / boots
    for idx, side in enumerate((-1.0, 1.0)):
        x = side * 0.085 * g
        if cfg.get("mounted"):
            scene.box(f"{prefix}_Leg_{idx}", coll, Vector((x, -0.08 * g, mount_lift + 0.2 * g)), (0.09 * g, 0.1 * g, 0.36 * g), trousers, rotation=(0.35, 0, 0), parent=root)
            scene.box(f"{prefix}_Boot_{idx}", coll, Vector((x, -0.22 * g, mount_lift + 0.02 * g)), (0.1 * g, 0.15 * g, 0.11 * g), leather, parent=root)
        else:
            scene.box(f"{prefix}_Leg_{idx}", coll, Vector((x, 0, 0.24 * g)), (0.09 * g, 0.1 * g, 0.44 * g), trousers, parent=root)
            scene.box(f"{prefix}_Boot_{idx}", coll, Vector((x, -0.015 * g, 0.06 * g)), (0.1 * g, 0.16 * g, 0.12 * g), leather, parent=root)
    torso_z = mount_lift + (0.68 * g if not cfg.get("mounted") else 0.64 * g)
    scene.cylinder(f"{prefix}_Torso", coll, Vector((0, 0, torso_z)), 0.175 * g, 0.44 * g, tunic, vertices=10, radius_top=0.205 * g, parent=root)
    scene.cylinder(f"{prefix}_Belt", coll, Vector((0, 0, mount_lift + 0.55 * g)), 0.186 * g, 0.055 * g, accent, vertices=10, parent=root)
    if cfg.get("apron"):
        scene.box(f"{prefix}_Apron", coll, Vector((0, -0.175 * g, mount_lift + 0.63 * g)), (0.30 * g, 0.035 * g, 0.46 * g), scene.mat(cfg["apron"], variant), parent=root)
    arm_z = mount_lift + 0.68 * g
    for idx, side in enumerate((-1.0, 1.0)):
        x = side * 0.245 * g
        scene.cylinder(f"{prefix}_Arm_{idx}", coll, Vector((x, -0.01 * g, arm_z)), 0.048 * g, 0.39 * g, tunic, vertices=8, radius_top=0.056 * g, rotation=(0.0, math.radians(8.0 * side), 0.0), parent=root)
        scene.sphere(f"{prefix}_Hand_{idx}", coll, Vector((x + side * 0.025 * g, -0.01 * g, mount_lift + 0.48 * g)), 0.052 * g, skin, parent=root, segments=9, rings=5)
    neck_z = mount_lift + 0.935 * g
    scene.cylinder(f"{prefix}_Neck", coll, Vector((0, 0, neck_z)), 0.055 * g, 0.07 * g, skin, vertices=9, parent=root)
    head_c = mount_lift + 1.01 * g
    scene.sphere(f"{prefix}_Head", coll, Vector((0, 0, head_c)), 0.09 * g, skin, parent=root, segments=12, rings=7)
    scene.box(f"{prefix}_Nose", coll, Vector((0, -0.095 * g, head_c - 0.005 * g)), (0.032 * g, 0.05 * g, 0.034 * g), skin, parent=root)
    # hats / helmets
    hat = cfg.get("hat")
    hat_mat = scene.mat(cfg.get("hat_mat", "cloth_green" if cfg.get("role") == "builder" else "wheat"), variant)
    if hat == "cap":
        scene.cylinder(f"{prefix}_Cap", coll, Vector((0, 0, head_c + 0.07 * g)), 0.095 * g, 0.045 * g, hat_mat, vertices=12, radius_top=0.07 * g, parent=root)
    elif hat == "hood":
        scene.sphere(f"{prefix}_Hood", coll, Vector((0, 0.01 * g, head_c + 0.01 * g)), 0.105 * g, hat_mat, scale=(1, 1, 0.85), segments=12, rings=6, parent=root)
    elif hat == "helmet":
        scene.cylinder(f"{prefix}_Helmet", coll, Vector((0, 0, head_c + 0.055 * g)), 0.105 * g, 0.07 * g, metal, vertices=12, radius_top=0.075 * g, parent=root)
        scene.box(f"{prefix}_HelmetBrim", coll, Vector((0, 0, head_c + 0.02 * g)), (0.25 * g, 0.25 * g, 0.018 * g), metal, parent=root)
    elif hat == "baker":
        scene.cylinder(f"{prefix}_BakerHat", coll, Vector((0, 0, head_c + 0.09 * g)), 0.095 * g, 0.14 * g, scene.mat("linen", variant), vertices=12, radius_top=0.11 * g, parent=root)
    elif hat == "straw":
        scene.cylinder(f"{prefix}_StrawHat", coll, Vector((0, 0, head_c + 0.05 * g)), 0.16 * g, 0.028 * g, scene.mat("straw", variant), vertices=14, radius_top=0.12 * g, parent=root)
    # accessories
    if cfg.get("pack"):
        scene.box(f"{prefix}_Pack", coll, Vector((0, 0.175 * g, mount_lift + 0.72 * g)), (0.27 * g, 0.15 * g, 0.30 * g), scene.mat("linen", variant), parent=root)
        scene.box(f"{prefix}_Strap", coll, Vector((0, 0.02 * g, mount_lift + 0.80 * g)), (0.30 * g, 0.07 * g, 0.055 * g), leather, parent=root)
    if cfg.get("shield"):
        scene.cylinder(f"{prefix}_Shield", coll, Vector((-0.29 * g, -0.09 * g, mount_lift + 0.66 * g)), 0.165 * g, 0.045 * g, accent, vertices=14, rotation=(math.radians(90), 0, math.radians(18)), parent=root)
        scene.cylinder(f"{prefix}_ShieldBoss", coll, Vector((-0.31 * g, -0.115 * g, mount_lift + 0.66 * g)), 0.052 * g, 0.065 * g, scene.mat("gold", variant), vertices=10, rotation=(math.radians(90), 0, math.radians(18)), parent=root)
    tool = cfg.get("tool")
    if tool == "mallet":
        scene.cylinder(f"{prefix}_MalletShaft", coll, Vector((0.30 * g, -0.06 * g, mount_lift + 0.46 * g)), 0.018 * g, 0.42 * g, leather, vertices=7, rotation=(math.radians(12), 0, 0), parent=root)
        scene.box(f"{prefix}_MalletHead", coll, Vector((0.30 * g, -0.105 * g, mount_lift + 0.255 * g)), (0.085 * g, 0.085 * g, 0.16 * g), scene.mat("stone", variant), parent=root)
    elif tool in ("axe", "handaxe"):
        scene.cylinder(f"{prefix}_AxeShaft", coll, Vector((0.30 * g, -0.05 * g, mount_lift + 0.62 * g)), 0.016 * g, 0.62 * g, wood, vertices=7, parent=root)
        scene.box(f"{prefix}_AxeHead", coll, Vector((0.30 * g, -0.08 * g, mount_lift + 0.9 * g)), (0.05 * g, 0.2 * g, 0.14 * g), metal, parent=root)
    elif tool == "pick":
        scene.cylinder(f"{prefix}_PickShaft", coll, Vector((0.30 * g, -0.05 * g, mount_lift + 0.62 * g)), 0.016 * g, 0.62 * g, wood, vertices=7, parent=root)
        scene.box(f"{prefix}_PickHead", coll, Vector((0.30 * g, -0.05 * g, mount_lift + 0.92 * g)), (0.42 * g, 0.045 * g, 0.055 * g), metal, rotation=(0, 0, 0.2), parent=root)
    elif tool in ("sickle", "hoe"):
        scene.cylinder(f"{prefix}_ToolShaft", coll, Vector((0.30 * g, -0.05 * g, mount_lift + 0.58 * g)), 0.014 * g, 0.72 * g, wood, vertices=7, parent=root)
        scene.box(f"{prefix}_ToolBlade", coll, Vector((0.30 * g, -0.16 * g, mount_lift + 0.9 * g)), (0.05 * g, 0.26 * g, 0.055 * g), metal, rotation=(0.5, 0, 0), parent=root)
    elif tool in ("rod", "staff"):
        scene.cylinder(f"{prefix}_Rod", coll, Vector((0.31 * g, -0.05 * g, mount_lift + 0.74 * g)), 0.012 * g, 1.25 * g, wood, vertices=7, parent=root)
        if tool == "rod":
            scene.box(f"{prefix}_Line", coll, Vector((0.31 * g, -0.16 * g, mount_lift + 1.28 * g)), (0.008 * g, 0.24 * g, 0.008 * g), scene.mat("linen", variant), parent=root)
    elif tool == "saw":
        scene.box(f"{prefix}_SawBlade", coll, Vector((0.31 * g, -0.08 * g, mount_lift + 0.68 * g)), (0.02 * g, 0.42 * g, 0.13 * g), metal, parent=root)
    elif tool == "hammer":
        scene.cylinder(f"{prefix}_HammerShaft", coll, Vector((0.30 * g, -0.05 * g, mount_lift + 0.62 * g)), 0.017 * g, 0.38 * g, wood, vertices=7, parent=root)
        scene.box(f"{prefix}_HammerHead", coll, Vector((0.30 * g, -0.05 * g, mount_lift + 0.80 * g)), (0.16 * g, 0.075 * g, 0.075 * g), metal, parent=root)
    elif tool == "cleaver":
        scene.box(f"{prefix}_Cleaver", coll, Vector((0.31 * g, -0.1 * g, mount_lift + 0.58 * g)), (0.025 * g, 0.3 * g, 0.16 * g), metal, parent=root)
    elif tool == "spear":
        scene.cylinder(f"{prefix}_SpearShaft", coll, Vector((0.31 * g, -0.04 * g, mount_lift + 0.70 * g)), 0.016 * g, 1.30 * g, wood, vertices=7, parent=root)
        scene.cylinder(f"{prefix}_SpearTip", coll, Vector((0.31 * g, -0.04 * g, mount_lift + 1.375 * g)), 0.05 * g, 0.10 * g, metal, vertices=4, radius_top=0.0, parent=root)
    elif tool == "sword":
        scene.box(f"{prefix}_Sword", coll, Vector((0.31 * g, -0.06 * g, mount_lift + 0.72 * g)), (0.035 * g, 0.08 * g, 0.62 * g), metal, parent=root)
        scene.box(f"{prefix}_SwordGuard", coll, Vector((0.31 * g, -0.06 * g, mount_lift + 0.45 * g)), (0.15 * g, 0.07 * g, 0.04 * g), scene.mat("gold", variant), parent=root)
    elif tool in ("longsword", "handaxe"):
        pass
    elif tool == "lance":
        scene.cylinder(f"{prefix}_Lance", coll, Vector((0.31 * g, -0.04 * g, mount_lift + 0.8 * g)), 0.014 * g, 1.55 * g, wood, vertices=7, rotation=(math.radians(20), 0, 0), parent=root)
        scene.cylinder(f"{prefix}_LanceTip", coll, Vector((0.31 * g, -0.04 * g - 0.25 * g, mount_lift + 1.42 * g)), 0.045 * g, 0.16 * g, metal, vertices=4, radius_top=0.0, rotation=(math.radians(20), 0, 0), parent=root)
    elif tool == "pike":
        scene.cylinder(f"{prefix}_Pike", coll, Vector((0.31 * g, -0.04 * g, mount_lift + 0.8 * g)), 0.014 * g, 1.6 * g, wood, vertices=7, rotation=(math.radians(28), 0, 0), parent=root)
        scene.cylinder(f"{prefix}_PikeTip", coll, Vector((0.31 * g, -0.04 * g - 0.36 * g, mount_lift + 1.36 * g)), 0.04 * g, 0.16 * g, metal, vertices=4, radius_top=0.0, rotation=(math.radians(28), 0, 0), parent=root)
    elif tool == "bow":
        scene.cylinder(f"{prefix}_Bow", coll, Vector((-0.27 * g, -0.12 * g, mount_lift + 0.62 * g)), 0.022 * g, 0.88 * g, wood, vertices=6, rotation=(0, math.radians(12), 0), parent=root)
        scene.cylinder(f"{prefix}_BowString", coll, Vector((-0.25 * g, -0.16 * g, mount_lift + 0.62 * g)), 0.006 * g, 0.82 * g, scene.mat("linen", variant), vertices=4, parent=root)
    elif tool == "crossbow":
        scene.box(f"{prefix}_Crossbow", coll, Vector((-0.26 * g, -0.13 * g, mount_lift + 0.62 * g)), (0.42 * g, 0.04 * g, 0.05 * g), wood, parent=root)
        scene.box(f"{prefix}_CrossbowStock", coll, Vector((-0.26 * g, -0.2 * g, mount_lift + 0.59 * g)), (0.055 * g, 0.36 * g, 0.055 * g), wood, parent=root)
    elif tool == "tongs":
        scene.box(f"{prefix}_TongsA", coll, Vector((0.29 * g, -0.08 * g, mount_lift + 0.58 * g)), (0.025 * g, 0.03 * g, 0.36 * g), metal, rotation=(0.12, 0, 0), parent=root)
        scene.box(f"{prefix}_TongsB", coll, Vector((0.35 * g, -0.08 * g, mount_lift + 0.58 * g)), (0.025 * g, 0.03 * g, 0.36 * g), metal, rotation=(-0.12, 0, 0), parent=root)
    elif tool == "basket":
        scene.cylinder(f"{prefix}_Basket", coll, Vector((0.31 * g, -0.12 * g, mount_lift + 0.5 * g)), 0.11 * g, 0.16 * g, scene.mat("thatch", variant), vertices=10, radius_top=0.13 * g, parent=root)
    elif tool == "book":
        scene.box(f"{prefix}_Book", coll, Vector((-0.27 * g, -0.13 * g, mount_lift + 0.6 * g)), (0.18 * g, 0.06 * g, 0.22 * g), accent, parent=root)
    return root


def build_horse(scene: RefScene, coll: str, prefix: str, cfg: dict, parent, variant: str):
    horse_color = cfg.get("horse", "cloth_red" if cfg.get("role") == "knight" else "leather")
    mat = scene.mat(horse_color, variant)
    dark = scene.mat("timber", variant)
    # body along local Y (front is -Y)
    scene.sphere(f"{prefix}_Body", coll, Vector((0.0, 0.02, 0.72)), 0.40, mat, scale=(0.55, 1.15, 0.72), segments=12, rings=6, parent=parent)
    scene.sphere(f"{prefix}_Neck", coll, Vector((0.0, -0.42, 0.98)), 0.24, mat, scale=(0.55, 0.95, 1.1), rotation=(0.6, 0, 0), segments=10, rings=5, parent=parent)
    scene.box(f"{prefix}_Head", coll, Vector((0.0, -0.68, 1.12)), (0.18, 0.34, 0.22), mat, rotation=(0.35, 0, 0), parent=parent)
    scene.box(f"{prefix}_EarA", coll, Vector((-0.07, -0.58, 1.27)), (0.04, 0.06, 0.12), dark, parent=parent)
    scene.box(f"{prefix}_EarB", coll, Vector((0.07, -0.58, 1.27)), (0.04, 0.06, 0.12), dark, parent=parent)
    scene.box(f"{prefix}_Mane", coll, Vector((0.0, -0.22, 1.13)), (0.06, 0.46, 0.18), dark, rotation=(0.5, 0, 0), parent=parent)
    scene.cylinder(f"{prefix}_Tail", coll, Vector((0.0, 0.52, 0.72)), 0.04, 0.5, dark, vertices=6, radius_top=0.02, rotation=(-0.7, 0, 0), parent=parent)
    for i, (lx, ly) in enumerate([(-0.18, -0.34), (0.18, -0.34), (-0.18, 0.32), (0.18, 0.32)]):
        scene.cylinder(f"{prefix}_Leg_{i}", coll, Vector((lx, ly, 0.32)), 0.055, 0.64, mat, vertices=7, radius_top=0.07, parent=parent)
        scene.box(f"{prefix}_Hoof_{i}", coll, Vector((lx, ly, 0.06)), (0.13, 0.16, 0.12), dark, parent=parent)
    # saddle
    scene.box(f"{prefix}_Saddle", coll, Vector((0.0, 0.05, 0.98)), (0.42, 0.44, 0.12), scene.mat("leather", variant), parent=parent)
    scene.box(f"{prefix}_SaddleCloth", coll, Vector((0.0, 0.05, 0.92)), (0.52, 0.55, 0.05), scene.mat(cfg.get("accent", "cloth_red"), variant), parent=parent)
