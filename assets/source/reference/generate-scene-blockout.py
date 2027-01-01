#!/usr/bin/env python3
"""M8-02-0 (Issue #193) isometric scale-calibration blockout generator.

Tested with Blender 5.3.1 (build hash 6dba84d904e6, Windows/Linux).
One command rebuilds the original graybox scene and every reference figure:

    blender --factory-startup --background --python-exit-code 1 \
      --python assets/source/reference/generate-scene-blockout.py -- \
      --out assets/source/reference

For concurrent runs on a shared machine, isolate Blender's user/temp folders
(the script also creates its own unique temp directory and writes output files
through uniquely named temp files before atomically replacing the targets):

    BLENDER_USER_RESOURCES=/tmp/kmr-blender-$$ \
    BLENDER_USER_CONFIG=/tmp/kmr-blender-$$/config \
    BLENDER_USER_SCRIPTS=/tmp/kmr-blender-$$/scripts \
    BLENDER_USER_EXTENSIONS=/tmp/kmr-blender-$$/ext \
    BLENDER_USER_DATAFILES=/tmp/kmr-blender-$$/data \
    TMP=/tmp/kmr-blender-$$/tmp TEMP=/tmp/kmr-blender-$$/tmp \
    blender --factory-startup --background --python-exit-code 1 ...

All geometry is original, deterministic basic primitives built in this script:
no third-party models, textures, HDRIs, fonts, or generative AI assets.
The reference figures are rulers only (not runtime assets, not final style).
"""

from __future__ import annotations

import argparse
import json
import math
import os
import shutil
import sys
import tempfile
import uuid

import bpy
from mathutils import Matrix, Vector

BLENDER_VERSION_TESTED = "5.3.1"
BLENDER_BUILD_HASH_TESTED = "6dba84d904e6"

# ---------------------------------------------------------------------------
# Projection / scale constants (2x source pixels; 1x export is exactly half).
# ---------------------------------------------------------------------------
TILE_W_2X = 256.0
TILE_H_2X = 128.0
HALF_W = TILE_W_2X / 2.0
HALF_H = TILE_H_2X / 2.0
PPU_2X = TILE_W_2X / math.sqrt(2.0)  # 181.0193 px / world unit (= 1 tile side)
PPU_1X = PPU_2X / 2.0  # 90.5097 px / world unit at 1x base export
PX_PER_UNIT_Z_2X = PPU_2X * math.cos(math.radians(30.0))  # 64*sqrt(6) = 156.7673

# Orthographic camera basis: azimuth 45 deg, elevation 30 deg, fixed orientation.
RIGHT = Vector((math.sqrt(2.0) / 2.0, math.sqrt(2.0) / 2.0, 0.0))
UP = Vector((-math.sqrt(2.0) / 4.0, math.sqrt(2.0) / 4.0, math.sqrt(3.0) / 2.0))
CAM_DIR = Vector((math.sqrt(6.0) / 4.0, -math.sqrt(6.0) / 4.0, 0.5))  # target -> camera

# Lighting: warm key sun from screen top-left (world -X), shadow falls along +X.
SUN_ELEVATION_DEG = 45.0
SUN_TRAVEL = Vector((math.cos(math.radians(45.0)), 0.0, -math.sin(math.radians(45.0))))
SHADOW_PER_UNIT_PX_2X = Vector((HALF_W, HALF_H))  # ground +X projects to (+128, +64) px
SHADOW_PER_UNIT_LEN_PX_2X = math.hypot(HALF_W, HALF_H)  # 64*sqrt(5) = 143.1084

# Grid and layout (grid coordinates: gx east, gy south; tile (tx, ty) = [tx, tx+1] x [ty, ty+1]).
GRID_W = 10
GRID_H = 7
ROAD_Y = 3
ROAD_X0 = 1
ROAD_X1 = 7

# Calibrated asset measurements (world units = 1 tile side; canvas = plan frameSize, 2x source).
CHAR_HEIGHT = 1.10
CHAR_CANVAS = (192, 256)
CHAR_ANCHOR_PX = (96.0, 236.0)
CHAR_CARRY_Z = 0.72
CHAR_HEAD_HANG_Y_PX = 48.0

BUILDING_CANVAS = (512, 512)
BUILDING_ANCHOR_PX = (256.0, 448.0)
FOOTPRINT_CENTER_PX = (256.0, 320.0)

WAREHOUSE = {
    "bx": 2,
    "by": 1,
    "wall_inset": 0.12,
    "eaves": 1.42,
    "ridge": 1.58,
    "roof_overhang": 0.03,
    "door_height": 1.35,
    "door_width": 0.50,
    "door_center_gx": 0.50,
}
HOUSE = {
    "bx": 5,
    "by": 1,
    "wall_inset": 0.35,
    "eaves": 1.30,
    "ridge": 1.40,
    "roof_overhang": 0.03,
    "door_height": 1.23,
    "door_width": 0.44,
    "door_center_gx": 0.50,
}
SIGN_CLEARANCE_PX = 18.0

PALETTE = {
    "ink": "#2B241B",
    "parchment": "#E8D5A8",
    "olive": "#6F7A42",
    "olive_dark": "#55623A",
    "wheat": "#C9A24B",
    "terracotta": "#9A5B3A",
    "slate": "#5B6B73",
    "linen": "#EDE4D0",
    "grass_a": "#6F7A42",
    "grass_b": "#68733E",
    "road_a": "#A99B7B",
    "road_b": "#9C8D6D",
    "plaster": "#D9CDB4",
    "house_plaster": "#E2D6BB",
    "timber": "#4A3A2A",
    "door": "#5C4630",
    "stone": "#8D9194",
    "roof": "#9A5B3A",
    "thatch": "#B89343",
    "soila": "#7A6440",
    "trunk": "#5A4632",
    "sky": "#1F2428",
    "sheet_bg": "#252B30",
    "annotation_cyan": "#4FD1FF",
    "annotation_yellow": "#FFE066",
    "annotation_magenta": "#FF5CC8",
    "annotation_white": "#F4F1E8",
    "annotation_foot": "#2DD4BF",
    "annotation_carry": "#FBBF24",
    "annotation_head": "#F472B6",
}


def srgb_to_linear(hex_color: str) -> tuple[float, float, float]:
    value = hex_color.lstrip("#")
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


def project_relative(point: Vector, anchor_world: Vector, ppu: float) -> tuple[float, float]:
    delta = point - anchor_world
    return delta.dot(RIGHT) * ppu, -delta.dot(UP) * ppu


def project_to_canvas(
    point: Vector, anchor_world: Vector, anchor_px: tuple[float, float], ppu: float
) -> tuple[float, float]:
    dx, dy = project_relative(point, anchor_world, ppu)
    return anchor_px[0] + dx, anchor_px[1] + dy


def building_canvas_point(
    bx: int, by: int, gx: float, gy: float, z: float
) -> tuple[float, float]:
    anchor_world = grid_to_world(bx + 2.0, by + 2.0, 0.0)
    return project_to_canvas(
        grid_to_world(gx, gy, z), anchor_world, BUILDING_ANCHOR_PX, PPU_2X
    )


def round_norm(value: float, digits: int = 6) -> float:
    return round(value, digits)


def build_measurements() -> dict:
    char_canvas_w, char_canvas_h = CHAR_CANVAS
    b_canvas_w, b_canvas_h = BUILDING_CANVAS

    footprint_vertices_px = {
        "top": list(building_canvas_point(0, 0, 2.0, 0.0, 0.0)),
        "right": list(building_canvas_point(0, 0, 2.0, 2.0, 0.0)),
        "bottom": list(building_canvas_point(0, 0, 0.0, 2.0, 0.0)),
        "left": list(building_canvas_point(0, 0, 0.0, 0.0, 0.0)),
    }
    entrance_px = building_canvas_point(0, 0, 0.5, 2.0, 0.0)

    char_anchor_world = Vector((0.0, 0.0, 0.0))
    char_height_px = CHAR_HEIGHT * PX_PER_UNIT_Z_2X
    crown_px = project_to_canvas(
        Vector((0.0, 0.0, CHAR_HEIGHT)), char_anchor_world, CHAR_ANCHOR_PX, PPU_2X
    )
    carry_px = project_to_canvas(
        Vector((0.0, 0.0, CHAR_CARRY_Z)), char_anchor_world, CHAR_ANCHOR_PX, PPU_2X
    )

    def building_sign_px(meta: dict) -> tuple[float, float]:
        ridge_apex = building_canvas_point(
            meta["bx"], meta["by"], meta["bx"] + 1.0, meta["by"] + 1.0, meta["ridge"]
        )
        return ridge_apex[0], ridge_apex[1] - SIGN_CLEARANCE_PX

    warehouse_sign_px = building_sign_px(WAREHOUSE)
    house_sign_px = building_sign_px(HOUSE)

    def norm(px: tuple[float, float], canvas: tuple[int, int]) -> list[float]:
        return [round_norm(px[0] / canvas[0]), round_norm(px[1] / canvas[1])]

    return {
        "issue": 193,
        "blender_version_tested": BLENDER_VERSION_TESTED,
        "blender_build_hash_tested": BLENDER_BUILD_HASH_TESTED,
        "scale": {
            "tile_diamond_px_2x": [int(TILE_W_2X), int(TILE_H_2X)],
            "tile_diamond_px_1x": [int(TILE_W_2X / 2), int(TILE_H_2X / 2)],
            "ppi_px_per_world_unit_2x": round(PPU_2X, 4),
            "px_per_world_unit_z_2x": round(PX_PER_UNIT_Z_2X, 4),
            "world_unit": "1 tile side",
        },
        "camera": {
            "type": "ORTHO",
            "elevation_deg": 30.0,
            "azimuth_deg": 45.0,
            "right": [round(v, 6) for v in RIGHT],
            "up": [round(v, 6) for v in UP],
            "to_camera": [round(v, 6) for v in CAM_DIR],
            "scene_ortho_scale_100pct": round(1280.0 / PPU_1X, 6),
            "scene_view_size_px": {"50%": [640, 360], "100%": [1280, 720], "200%": [2560, 1440]},
        },
        "lighting": {
            "key": "warm sun from screen top-left (world -X)",
            "sun_elevation_deg": SUN_ELEVATION_DEG,
            "sun_travel": [round(v, 6) for v in SUN_TRAVEL],
            "ambient": "cool slate world ambient",
            "shadow_ground_direction": "+X (screen right-down)",
            "shadow_ground_length_per_height": 1.0,
            "shadow_2x_px_per_world_height": [
                int(SHADOW_PER_UNIT_PX_2X.x),
                int(SHADOW_PER_UNIT_PX_2X.y),
            ],
            "shadow_2x_length_per_world_height": round(SHADOW_PER_UNIT_LEN_PX_2X, 4),
            "character_shadow_2x_px": [
                round(SHADOW_PER_UNIT_PX_2X.x * CHAR_HEIGHT, 2),
                round(SHADOW_PER_UNIT_PX_2X.y * CHAR_HEIGHT, 2),
            ],
            "warehouse_ridge_shadow_2x_px": [
                round(SHADOW_PER_UNIT_PX_2X.x * WAREHOUSE["ridge"], 2),
                round(SHADOW_PER_UNIT_PX_2X.y * WAREHOUSE["ridge"], 2),
            ],
        },
        "building": {
            "canvas_px_2x": list(BUILDING_CANVAS),
            "canvas_px_1x": [b_canvas_w // 2, b_canvas_h // 2],
            "logical_footprint_tiles": [2, 2],
            "footprint_diamond_px_2x": [int(TILE_W_2X * 2), int(TILE_H_2X * 2)],
            "footprint_vertices_px_2x": {
                key: [round(value[0], 2), round(value[1], 2)]
                for key, value in footprint_vertices_px.items()
            },
            "anchor_px_2x": list(BUILDING_ANCHOR_PX),
            "anchor_norm": norm(BUILDING_ANCHOR_PX, BUILDING_CANVAS),
            "entrance_px_2x": [round(entrance_px[0], 2), round(entrance_px[1], 2)],
            "entrance_norm": norm(entrance_px, BUILDING_CANVAS),
            "entrance_label": "logical footprint edge midpoint shared with entranceOffset=(0,2) tile",
            "sign_clearance_above_ridge_px_2x": SIGN_CLEARANCE_PX,
            "warehouse": {
                "footprint_tiles": [WAREHOUSE["bx"], WAREHOUSE["by"], 2, 2],
                "eaves_world_units": WAREHOUSE["eaves"],
                "ridge_world_units": WAREHOUSE["ridge"],
                "ridge_apex_px_2x": list(
                    building_canvas_point(
                        WAREHOUSE["bx"],
                        WAREHOUSE["by"],
                        WAREHOUSE["bx"] + 1.0,
                        WAREHOUSE["by"] + 1.0,
                        WAREHOUSE["ridge"],
                    )
                ),
                "sign_px_2x": [round(warehouse_sign_px[0], 2), round(warehouse_sign_px[1], 2)],
                "sign_norm": norm(warehouse_sign_px, BUILDING_CANVAS),
                "door_height_world_units": WAREHOUSE["door_height"],
                "door_height_px_2x": round(WAREHOUSE["door_height"] * PX_PER_UNIT_Z_2X, 2),
                "door_height_ratio_to_character": round(WAREHOUSE["door_height"] / CHAR_HEIGHT, 4),
            },
            "house": {
                "content_id": "base:farm",
                "footprint_tiles": [HOUSE["bx"], HOUSE["by"], 2, 2],
                "eaves_world_units": HOUSE["eaves"],
                "ridge_world_units": HOUSE["ridge"],
                "ridge_apex_px_2x": list(
                    building_canvas_point(
                        HOUSE["bx"],
                        HOUSE["by"],
                        HOUSE["bx"] + 1.0,
                        HOUSE["by"] + 1.0,
                        HOUSE["ridge"],
                    )
                ),
                "sign_px_2x": [round(house_sign_px[0], 2), round(house_sign_px[1], 2)],
                "sign_norm": norm(house_sign_px, BUILDING_CANVAS),
                "door_height_world_units": HOUSE["door_height"],
                "door_height_px_2x": round(HOUSE["door_height"] * PX_PER_UNIT_Z_2X, 2),
                "door_height_ratio_to_character": round(HOUSE["door_height"] / CHAR_HEIGHT, 4),
            },
        },
        "character": {
            "canvas_px_2x": list(CHAR_CANVAS),
            "canvas_px_1x": [char_canvas_w // 2, char_canvas_h // 2],
            "height_world_units": CHAR_HEIGHT,
            "height_px_2x": round(char_height_px, 2),
            "height_px_1x": round(char_height_px / 2.0, 2),
            "crown_px_2x": [round(crown_px[0], 2), round(crown_px[1], 2)],
            "crown_norm": norm(crown_px, CHAR_CANVAS),
            "anchor_px_2x": list(CHAR_ANCHOR_PX),
            "anchor_norm": norm(CHAR_ANCHOR_PX, CHAR_CANVAS),
            "carry_hang_px_2x": [round(carry_px[0], 2), round(carry_px[1], 2)],
            "carry_hang_norm": norm(carry_px, CHAR_CANVAS),
            "carry_height_world_units": CHAR_CARRY_Z,
            "head_hang_px_2x": [CHAR_ANCHOR_PX[0], CHAR_HEAD_HANG_Y_PX],
            "head_hang_norm": norm(
                (CHAR_ANCHOR_PX[0], CHAR_HEAD_HANG_Y_PX), CHAR_CANVAS
            ),
        },
        "figures": {
            "scene_50": {"size": [640, 360], "pixels_per_unit": round(PPU_1X * 0.5, 4)},
            "scene_100": {"size": [1280, 720], "pixels_per_unit": round(PPU_1X, 4)},
            "scene_200": {"size": [2560, 1440], "pixels_per_unit": round(PPU_1X * 2.0, 4)},
            "characters_8dir": {"cell_px": [192, 256], "scale": "2x source"},
            "characters_three_view": {"cell_px": [192, 256], "scale": "2x source"},
            "topdown": {"orientation": "north up (+Y), east right (+X), orthographic"},
        },
    }


# ---------------------------------------------------------------------------
# Blender helpers
# ---------------------------------------------------------------------------
class Blockout:
    def __init__(self, out_dir: str, temp_dir: str) -> None:
        self.out_dir = out_dir
        self.temp_dir = temp_dir
        self.scene = bpy.context.scene
        self.collections: dict[str, bpy.types.Collection] = {}
        self.materials: dict[str, bpy.types.Material] = {}
        self.run_token = f"{os.getpid()}-{uuid.uuid4().hex[:8]}"

    def collection(self, name: str) -> bpy.types.Collection:
        if name not in self.collections:
            coll = bpy.data.collections.new(name)
            self.scene.collection.children.link(coll)
            self.collections[name] = coll
        return self.collections[name]

    def material(self, key: str, *, emission: float = 0.0, roughness: float = 0.88) -> bpy.types.Material:
        cache_key = f"{key}@{emission}@{roughness}"
        if cache_key in self.materials:
            return self.materials[cache_key]
        color = srgb_to_linear(PALETTE[key] if key in PALETTE else key)
        mat = bpy.data.materials.new(name=key)
        mat.use_nodes = True
        mat.diffuse_color = (*color, 1.0)
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        node = nt.nodes.new("ShaderNodeBsdfPrincipled")
        node.inputs["Base Color"].default_value = (*color, 1.0)
        node.inputs["Roughness"].default_value = roughness
        try_set(node.inputs.get("Metallic"), "default_value", 0.0)
        spec = node.inputs.get("Specular IOR Level")
        if spec is not None:
            spec.default_value = 0.25
        if emission > 0.0:
            emission_color = node.inputs.get("Emission Color")
            if emission_color is not None:
                emission_color.default_value = (*color, 1.0)
            strength = node.inputs.get("Emission Strength")
            if strength is not None:
                strength.default_value = emission
        nt.links.new(node.outputs[0], out.inputs["Surface"])
        self.materials[cache_key] = mat
        return mat

    def primitive(self, op, name: str, collection: str, location, material, **kwargs):
        op(**kwargs, location=location)
        obj = bpy.context.active_object
        obj.name = name
        self.relink(obj, collection)
        if material is not None:
            obj.data.materials.append(material)
        return obj

    def relink(self, obj, collection: str) -> None:
        for coll in list(obj.users_collection):
            coll.objects.unlink(obj)
        self.collection(collection).objects.link(obj)

    def box(
        self,
        name: str,
        collection: str,
        center: Vector,
        size: tuple[float, float, float],
        material: bpy.types.Material,
        *,
        rotation=(0.0, 0.0, 0.0),
        parent=None,
    ):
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
        if parent is not None:
            obj.parent = parent
        return obj

    def box_grid(
        self,
        name: str,
        collection: str,
        gx0: float,
        gx1: float,
        gy0: float,
        gy1: float,
        z0: float,
        z1: float,
        material: bpy.types.Material,
    ):
        return self.box(
            name,
            collection,
            grid_to_world((gx0 + gx1) / 2.0, (gy0 + gy1) / 2.0, (z0 + z1) / 2.0),
            (gx1 - gx0, gy1 - gy0, z1 - z0),
            material,
        )

    def cylinder(
        self,
        name: str,
        collection: str,
        center: Vector,
        radius: float,
        depth: float,
        material: bpy.types.Material,
        *,
        vertices: int = 12,
        radius_top: float | None = None,
        rotation=(0.0, 0.0, 0.0),
        parent=None,
    ):
        if radius_top is None:
            obj = self.primitive(
                bpy.ops.mesh.primitive_cylinder_add,
                name,
                collection,
                center,
                material,
                vertices=vertices,
                radius=radius,
                depth=depth,
                rotation=rotation,
            )
        else:
            obj = self.primitive(
                bpy.ops.mesh.primitive_cone_add,
                name,
                collection,
                center,
                material,
                vertices=vertices,
                radius1=radius,
                radius2=radius_top,
                depth=depth,
                rotation=rotation,
            )
        if parent is not None:
            obj.parent = parent
        return obj

    def sphere(
        self,
        name: str,
        collection: str,
        center: Vector,
        radius: float,
        material: bpy.types.Material,
        *,
        scale: tuple[float, float, float] = (1.0, 1.0, 1.0),
        parent=None,
        segments: int = 16,
        rings: int = 8,
    ):
        obj = self.primitive(
            bpy.ops.mesh.primitive_uv_sphere_add,
            name,
            collection,
            center,
            material,
            segments=segments,
            ring_count=rings,
            radius=radius,
        )
        obj.scale = scale
        if parent is not None:
            obj.parent = parent
        return obj

    def mesh_object(
        self,
        name: str,
        collection: str,
        verts: list[Vector],
        faces: list[tuple[int, ...]],
        materials: list[bpy.types.Material],
        face_materials: list[int] | None = None,
        *,
        parent=None,
    ):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([tuple(v) for v in verts], [], faces)
        mesh.update()
        mesh.validate()
        obj = bpy.data.objects.new(name, mesh)
        self.collection(collection).objects.link(obj)
        for mat in materials:
            mesh.materials.append(mat)
        if face_materials is not None:
            for poly, index in zip(mesh.polygons, face_materials):
                poly.material_index = index
        if parent is not None:
            obj.parent = parent
        return obj

    def text_billboard(
        self,
        name: str,
        collection: str,
        body: str,
        anchor_world: Vector,
        pixel_size: float,
        ppu: float,
        material: bpy.types.Material,
        *,
        depth: float = 4.0,
        align_x: str = "CENTER",
        align_y: str = "CENTER",
    ):
        curve = bpy.data.curves.new(name, type="FONT")
        curve.body = body
        curve.align_x = align_x
        curve.align_y = align_y
        curve.size = pixel_size / ppu * 1.30
        obj = bpy.data.objects.new(name, curve)
        self.collection(collection).objects.link(obj)
        mesh_mat = material
        curve.materials.append(mesh_mat)
        rot = Matrix((RIGHT, UP, CAM_DIR)).transposed().to_4x4()
        obj.matrix_world = Matrix.Translation(anchor_world + CAM_DIR * depth) @ rot
        return obj


# ---------------------------------------------------------------------------
# World / lighting / camera
# ---------------------------------------------------------------------------
def setup_world(blockout: Blockout) -> bpy.types.World:
    scene = blockout.scene
    world = bpy.data.worlds.new("Blockout_World")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    mix = nt.nodes.new("ShaderNodeMixShader")
    light_path = nt.nodes.new("ShaderNodeLightPath")
    ambient = nt.nodes.new("ShaderNodeBackground")
    backdrop = nt.nodes.new("ShaderNodeBackground")
    ambient.name = "Ambient_Cool"
    backdrop.name = "Backdrop_Dark"
    ambient.inputs["Color"].default_value = (*srgb_to_linear(PALETTE["slate"]), 1.0)
    ambient.inputs["Strength"].default_value = 0.78
    backdrop.inputs["Color"].default_value = (*srgb_to_linear(PALETTE["sky"]), 1.0)
    backdrop.inputs["Strength"].default_value = 1.0
    nt.links.new(light_path.outputs["Is Camera Ray"], mix.inputs["Fac"])
    nt.links.new(ambient.outputs["Background"], mix.inputs[1])
    nt.links.new(backdrop.outputs["Background"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return world


def create_light(blockout: Blockout) -> bpy.types.Object:
    sun_data = bpy.data.lights.new("Sun_Key_Warm", type="SUN")
    sun_data.energy = 3.6
    sun_data.color = srgb_to_linear("#FFE0B8")
    sun_data.angle = math.radians(1.2)
    sun = bpy.data.objects.new("Sun_Key_Warm", sun_data)
    blockout.collection("Cameras_Lights").objects.link(sun)
    sun.rotation_euler = SUN_TRAVEL.to_track_quat("-Z", "Y").to_euler()
    sun.location = grid_to_world(5.0, 3.5, 10.0)
    return sun


def make_camera(
    blockout: Blockout,
    name: str,
    location: Vector,
    rotation: Matrix,
    ortho_scale: float,
) -> bpy.types.Object:
    cam_data = bpy.data.cameras.new(name)
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_start = 0.1
    cam_data.clip_end = 200.0
    cam = bpy.data.objects.new(name, cam_data)
    blockout.collection("Cameras_Lights").objects.link(cam)
    cam.matrix_world = Matrix.Translation(location) @ rotation
    return cam


def iso_rotation_matrix() -> Matrix:
    return Matrix((RIGHT, UP, CAM_DIR)).transposed().to_4x4()


# ---------------------------------------------------------------------------
# Scene geometry
# ---------------------------------------------------------------------------
def build_terrain(blockout: Blockout) -> None:
    coll = "Terrain"
    ink = blockout.material("ink", roughness=0.95)
    # Base underlay covering the whole tile grid (shows grid gaps).
    base_mesh = blockout.mesh_object(
        "Terrain_Base_Diamond",
        coll,
        [
            grid_to_world(0, 0, -0.03),
            grid_to_world(GRID_W, 0, -0.03),
            grid_to_world(GRID_W, GRID_H, -0.03),
            grid_to_world(0, GRID_H, -0.03),
        ],
        [(0, 3, 2, 1)],
        [ink],
    )
    base_mesh.name = "Terrain_Base_Diamond"
    grass_a = blockout.material("grass_a")
    grass_b = blockout.material("grass_b")
    gap = 0.035
    for ty in range(GRID_H):
        for tx in range(GRID_W):
            mat = grass_a if (tx + ty) % 2 == 0 else grass_b
            blockout.mesh_object(
                f"Terrain_Tile_{tx}_{ty}",
                coll,
                [
                    grid_to_world(tx + gap, ty + gap, 0.0),
                    grid_to_world(tx + 1 - gap, ty + gap, 0.0),
                    grid_to_world(tx + 1 - gap, ty + 1 - gap, 0.0),
                    grid_to_world(tx + gap, ty + 1 - gap, 0.0),
                ],
                [(0, 3, 2, 1)],
                [mat],
            )

    road_a = blockout.material("road_a")
    road_b = blockout.material("road_b")
    road_gap = 0.02
    for tx in range(ROAD_X0, ROAD_X1 + 1):
        mat = road_a if (tx - ROAD_X0) % 2 == 0 else road_b
        blockout.mesh_object(
            f"Road_Tile_{tx}_{ROAD_Y}",
            coll,
            [
                grid_to_world(tx + road_gap, ROAD_Y + road_gap, 0.03),
                grid_to_world(tx + 1 - road_gap, ROAD_Y + road_gap, 0.03),
                grid_to_world(tx + 1 - road_gap, ROAD_Y + 1 - road_gap, 0.03),
                grid_to_world(tx + road_gap, ROAD_Y + 1 - road_gap, 0.03),
            ],
            [(0, 3, 2, 1)],
            [mat],
        )


def build_roof_prism(
    blockout: Blockout,
    name: str,
    collection: str,
    bx: int,
    by: int,
    *,
    x0: float,
    x1: float,
    y_south_eave: float,
    y_ridge: float,
    y_north_eave: float,
    z_eave: float,
    z_ridge: float,
    roof_mat: bpy.types.Material,
    gable_mat: bpy.types.Material,
):
    verts = [
        grid_to_world(x0, y_south_eave, z_eave),  # A 0
        grid_to_world(x1, y_south_eave, z_eave),  # B 1
        grid_to_world(x1, y_ridge, z_ridge),  # C 2
        grid_to_world(x0, y_ridge, z_ridge),  # D 3
        grid_to_world(x0, y_north_eave, z_eave),  # E 4
        grid_to_world(x1, y_north_eave, z_eave),  # F 5
    ]
    faces = [
        (0, 1, 2, 3),  # south slope
        (3, 2, 5, 4),  # north slope
        (0, 3, 4),  # gable -x
        (1, 5, 2),  # gable +x
        (0, 4, 5, 1),  # underside
    ]
    face_mats = [0, 0, 1, 1, 0]
    return blockout.mesh_object(
        name, collection, verts, faces, [roof_mat, gable_mat], face_mats
    )


def build_buildings(blockout: Blockout) -> None:
    coll = "Buildings"
    plaster = blockout.material("plaster")
    house_plaster = blockout.material("house_plaster")
    timber = blockout.material("timber")
    door_mat = blockout.material("door")
    stone = blockout.material("stone")
    roof_mat = blockout.material("roof")
    thatch = blockout.material("thatch")
    ink = blockout.material("ink")

    def build_building(meta: dict, prefix: str, wall_mat, roof_mat, is_house: bool) -> None:
        bx, by = meta["bx"], meta["by"]
        inset = meta["wall_inset"]
        eaves = meta["eaves"]
        ridge = meta["ridge"]
        overhang = meta["roof_overhang"]
        door_h = meta["door_height"]
        door_w = meta["door_width"]
        door_cx = bx + meta["door_center_gx"]
        wx0, wx1 = bx + inset, bx + 2 - inset
        wy0, wy1 = by + inset, by + 2 - inset
        plinth_h = 0.12 if is_house else 0.15

        blockout.box_grid(
            f"{prefix}_Plinth_Stone", coll, wx0 - 0.04, wx1 + 0.04, wy0 - 0.04, wy1 + 0.04, 0.0, plinth_h, stone
        )
        blockout.box_grid(
            f"{prefix}_Walls", coll, wx0, wx1, wy0, wy1, plinth_h, eaves, wall_mat
        )

        # Timber corner posts and top plate.
        post = 0.065
        for idx, (gx, gy) in enumerate(
            [(wx0, wy0), (wx1 - post, wy0), (wx0, wy1 - post), (wx1 - post, wy1 - post)]
        ):
            blockout.box_grid(
                f"{prefix}_Post_{idx}", coll, gx, gx + post, gy, gy + post, plinth_h, eaves, timber
            )
        blockout.box_grid(
            f"{prefix}_TopPlate_S", coll, wx0 - 0.025, wx1 + 0.025, wy1 - 0.05, wy1 + 0.025, eaves - 0.09, eaves, timber
        )
        blockout.box_grid(
            f"{prefix}_TopPlate_E", coll, wx1 - 0.025, wx1 + 0.025, wy0 - 0.025, wy1 + 0.025, eaves - 0.09, eaves, timber
        )
        # Mid rail on visible faces.
        rail_z0, rail_z1 = 0.52, 0.57
        blockout.box_grid(
            f"{prefix}_Rail_S", coll, wx0, wx1, wy1 - 0.01, wy1 + 0.025, rail_z0, rail_z1, timber
        )
        blockout.box_grid(
            f"{prefix}_Rail_E", coll, wx1 - 0.01, wx1 + 0.025, wy0, wy1, rail_z0, rail_z1, timber
        )

        # Gable roof prism (ridge along grid x).
        x0 = bx + 0.0 + overhang
        x1 = bx + 2.0 - overhang
        y_south_eave = wy1 + overhang
        y_north_eave = wy0 - overhang
        y_ridge = by + 1.0
        # Gable triangles fill the space between wall top and ridge.
        build_roof_prism(
            blockout,
            f"{prefix}_Roof",
            coll,
            bx,
            by,
            x0=x0,
            x1=x1,
            y_south_eave=y_south_eave,
            y_ridge=y_ridge,
            y_north_eave=y_north_eave,
            z_eave=eaves,
            z_ridge=ridge,
            roof_mat=roof_mat,
            gable_mat=wall_mat,
        )

        # Door on the south wall, centred on the entrance tile's x range.
        dx0, dx1 = door_cx - door_w / 2.0, door_cx + door_w / 2.0
        door_y0, door_y1 = wy1 - 0.015, wy1 + 0.04
        blockout.box_grid(
            f"{prefix}_DoorPanel", coll, dx0, dx1, door_y0, door_y1, 0.03, door_h, door_mat
        )
        frame_w = 0.055
        blockout.box_grid(
            f"{prefix}_DoorFrame_L", coll, dx0 - frame_w, dx0, wy1 - 0.02, wy1 + 0.055, 0.0, door_h + 0.06, timber
        )
        blockout.box_grid(
            f"{prefix}_DoorFrame_R", coll, dx1, dx1 + frame_w, wy1 - 0.02, wy1 + 0.055, 0.0, door_h + 0.06, timber
        )
        blockout.box_grid(
            f"{prefix}_DoorFrame_Top", coll, dx0 - frame_w, dx1 + frame_w, wy1 - 0.02, wy1 + 0.055, door_h, door_h + 0.06, timber
        )
        blockout.box_grid(
            f"{prefix}_DoorSeam", coll, door_cx - 0.012, door_cx + 0.012, door_y1, door_y1 + 0.012, 0.04, door_h - 0.02, ink
        )
        # Stone threshold step reaching the logical footprint boundary (gy = by + 2).
        blockout.box_grid(
            f"{prefix}_DoorStep", coll, dx0 - 0.08, dx1 + 0.08, wy1 + 0.04, by + 2.0, 0.0, 0.04, stone
        )
        # Small windows on south and east faces.
        win_mat = blockout.material("slate", roughness=0.7)
        if not is_house:
            for idx, wx in enumerate([wx0 + 0.42, wx0 + 1.10]):
                blockout.box_grid(
                    f"{prefix}_Window_S_{idx}", coll, wx, wx + 0.26, wy1 - 0.01, wy1 + 0.035, 0.78, 1.06, win_mat
                )
                blockout.box_grid(
                    f"{prefix}_WindowFrame_S_{idx}", coll, wx - 0.03, wx + 0.29, wy1 - 0.02, wy1 + 0.05, 0.75, 0.78, timber
                )
            for idx, wy in enumerate([wy0 + 0.42, wy0 + 1.10]):
                blockout.box_grid(
                    f"{prefix}_Window_E_{idx}", coll, wx1 - 0.01, wx1 + 0.035, wy, wy + 0.26, 0.78, 1.06, win_mat
                )
                blockout.box_grid(
                    f"{prefix}_WindowFrame_E_{idx}", coll, wx1 - 0.02, wx1 + 0.05, wy - 0.03, wy + 0.29, 0.75, 0.78, timber
                )
        else:
            blockout.box_grid(
                f"{prefix}_Window_S", coll, wx0 + 0.28, wx0 + 0.50, wy1 - 0.01, wy1 + 0.035, 0.68, 0.96, win_mat
            )
            blockout.box_grid(
                f"{prefix}_Window_S_Frame", coll, wx0 + 0.25, wx0 + 0.53, wy1 - 0.02, wy1 + 0.05, 0.65, 0.68, timber
            )
            blockout.box_grid(
                f"{prefix}_Window_E", coll, wx1 - 0.01, wx1 + 0.035, wy0 + 0.28, wy0 + 0.50, 0.68, 0.96, win_mat
            )
            blockout.box_grid(
                f"{prefix}_Window_E_Frame", coll, wx1 - 0.02, wx1 + 0.05, wy0 + 0.25, wy0 + 0.53, 0.65, 0.68, timber
            )

    build_building(WAREHOUSE, "Warehouse", plaster, roof_mat, is_house=False)
    build_building(HOUSE, "House_Farm", house_plaster, thatch, is_house=True)


def create_mannequin(
    blockout: Blockout,
    prefix: str,
    collection: str,
    role: str,
    location: Vector,
    rotation_z_deg: float = 0.0,
):
    """Original low-poly mannequin; local front is -Y, total body height = CHAR_HEIGHT."""
    root = bpy.data.objects.new(f"{prefix}_Root", None)
    blockout.collection(collection).objects.link(root)
    root.location = location
    root.rotation_euler = (0.0, 0.0, math.radians(rotation_z_deg))

    role_colors = {
        "carrier": "#B08A4F",
        "builder": "#6F7A42",
        "soldier": "#5B6B73",
    }
    tunic = blockout.material(role_colors[role], roughness=0.92)
    trousers = blockout.material("slate")
    leather = blockout.material("timber")
    skin = blockout.material("#C99A73", roughness=0.9)
    linen = blockout.material("linen")
    accent = blockout.material("terracotta")

    # Legs + boots (total leg height 0.47).
    for idx, side in enumerate((-1.0, 1.0)):
        x = side * 0.085
        blockout.box(
            f"{prefix}_Leg_{idx}",
            collection,
            Vector((x, 0.0, 0.24)),
            (0.085, 0.10, 0.44),
            trousers,
            parent=root,
        )
        blockout.box(
            f"{prefix}_Boot_{idx}",
            collection,
            Vector((x, -0.015, 0.06)),
            (0.10, 0.16, 0.12),
            leather,
            parent=root,
        )
    # Torso (waist to shoulders, z 0.46..0.92).
    blockout.cylinder(
        f"{prefix}_Torso",
        collection,
        Vector((0.0, 0.0, 0.69)),
        0.175,
        0.46,
        tunic,
        vertices=10,
        radius_top=0.205,
        parent=root,
    )
    # Belt + team accent cloth.
    blockout.cylinder(
        f"{prefix}_Belt",
        collection,
        Vector((0.0, 0.0, 0.55)),
        0.186,
        0.055,
        accent,
        vertices=10,
        parent=root,
    )
    # Arms hanging slightly outward, hands at ~0.50.
    for idx, side in enumerate((-1.0, 1.0)):
        x = side * 0.245
        blockout.cylinder(
            f"{prefix}_Arm_{idx}",
            collection,
            Vector((x, -0.01, 0.68)),
            0.048,
            0.39,
            tunic,
            vertices=8,
            radius_top=0.056,
            rotation=(0.0, math.radians(8.0 * side), 0.0),
            parent=root,
        )
        blockout.sphere(
            f"{prefix}_Hand_{idx}",
            collection,
            Vector((x + side * 0.025, -0.01, 0.48)),
            0.052,
            skin,
            parent=root,
            segments=10,
            rings=6,
        )
    # Neck + head. Head top is exactly CHAR_HEIGHT (center 1.01 + radius 0.09 = 1.10).
    blockout.cylinder(
        f"{prefix}_Neck",
        collection,
        Vector((0.0, 0.0, 0.935)),
        0.055,
        0.07,
        skin,
        vertices=10,
        parent=root,
    )
    blockout.sphere(
        f"{prefix}_Head",
        collection,
        Vector((0.0, 0.0, 1.01)),
        0.09,
        skin,
        parent=root,
        segments=14,
        rings=8,
    )
    # Nose gives an unambiguous facing cue in all 8 directions.
    blockout.box(
        f"{prefix}_Nose",
        collection,
        Vector((0.0, -0.095, 1.005)),
        (0.032, 0.05, 0.034),
        skin,
        parent=root,
    )

    if role == "carrier":
        # Back satchel at the carry hang height (z = 0.72).
        blockout.box(
            f"{prefix}_CarrierPack",
            collection,
            Vector((0.0, 0.175, 0.72)),
            (0.27, 0.15, 0.30),
            linen,
            parent=root,
        )
        blockout.box(
            f"{prefix}_CarrierStrap",
            collection,
            Vector((0.0, 0.02, 0.80)),
            (0.30, 0.07, 0.055),
            leather,
            parent=root,
        )
    elif role == "builder":
        # Tool belt pouch + wooden mallet held low in the right hand.
        blockout.box(
            f"{prefix}_BuilderPouch",
            collection,
            Vector((-0.18, -0.02, 0.53)),
            (0.12, 0.09, 0.13),
            leather,
            parent=root,
        )
        blockout.cylinder(
            f"{prefix}_MalletShaft",
            collection,
            Vector((0.30, -0.06, 0.46)),
            0.018,
            0.42,
            leather,
            vertices=8,
            rotation=(math.radians(12.0), 0.0, 0.0),
            parent=root,
        )
        blockout.box(
            f"{prefix}_MalletHead",
            collection,
            Vector((0.30, -0.105, 0.255)),
            (0.085, 0.085, 0.16),
            blockout.material("stone"),
            parent=root,
        )
    elif role == "soldier":
        # Kettle helmet stays within the 1.10 body height, plus spear + round shield.
        blockout.cylinder(
            f"{prefix}_Helmet",
            collection,
            Vector((0.0, 0.0, 1.065)),
            0.105,
            0.07,
            blockout.material("slate"),
            vertices=12,
            radius_top=0.075,
            parent=root,
        )
        blockout.box(
            f"{prefix}_HelmetBrim",
            collection,
            Vector((0.0, 0.0, 1.03)),
            (0.25, 0.25, 0.018),
            blockout.material("slate"),
            parent=root,
        )
        # Spear shaft in right hand, vertical, extends above head as equipment.
        blockout.cylinder(
            f"{prefix}_SpearShaft",
            collection,
            Vector((0.31, -0.04, 0.70)),
            0.016,
            1.30,
            leather,
            vertices=8,
            parent=root,
        )
        blockout.cylinder(
            f"{prefix}_SpearTip",
            collection,
            Vector((0.31, -0.04, 1.375)),
            0.05,
            0.10,
            blockout.material("stone"),
            vertices=4,
            radius_top=0.0,
            parent=root,
        )
        # Round shield on left arm facing front-left.
        blockout.cylinder(
            f"{prefix}_Shield",
            collection,
            Vector((-0.29, -0.09, 0.66)),
            0.165,
            0.045,
            accent,
            vertices=16,
            rotation=(math.radians(90.0), 0.0, math.radians(18.0)),
            parent=root,
        )
        blockout.cylinder(
            f"{prefix}_ShieldBoss",
            collection,
            Vector((-0.31, -0.115, 0.66)),
            0.052,
            0.065,
            blockout.material("wheat"),
            vertices=12,
            rotation=(math.radians(90.0), 0.0, math.radians(18.0)),
            parent=root,
        )
    return root


def build_characters(blockout: Blockout) -> None:
    coll = "Characters"
    create_mannequin(blockout, "Carrier", coll, "carrier", tile_center(3, 4), 45.0)
    create_mannequin(blockout, "Builder", coll, "builder", tile_center(6, 4), 0.0)
    create_mannequin(blockout, "Soldier", coll, "soldier", tile_center(1, 3), -45.0)


def build_props(blockout: Blockout) -> None:
    coll = "Props"
    # Tree at tile (0, 2).
    tree_center = tile_center(0, 2)
    blockout.cylinder(
        "Prop_Tree_Trunk", coll, tree_center + Vector((0, 0, 0.42)), 0.10, 0.84,
        blockout.material("trunk"), vertices=10, radius_top=0.075,
    )
    foliage = blockout.material("olive_dark")
    foliage_light = blockout.material("olive")
    blockout.sphere(
        "Prop_Tree_Foliage_A", coll, tree_center + Vector((0.0, 0.0, 1.20)), 0.42,
        foliage, scale=(1.0, 1.0, 0.82), segments=12, rings=6,
    )
    blockout.sphere(
        "Prop_Tree_Foliage_B", coll, tree_center + Vector((0.25, 0.10, 1.38)), 0.30,
        foliage_light, scale=(1.0, 1.0, 0.85), segments=10, rings=6,
    )
    blockout.sphere(
        "Prop_Tree_Foliage_C", coll, tree_center + Vector((-0.22, -0.08, 1.30)), 0.28,
        foliage_light, scale=(1.0, 1.0, 0.85), segments=10, rings=6,
    )

    # Goods pile at tile (4, 2).
    pile = tile_center(4, 2)
    wood_a = blockout.material("#8B6B4A", roughness=0.9)
    wood_b = blockout.material("#77593C", roughness=0.9)
    blockout.box("Prop_Goods_Crate_A", coll, pile + Vector((-0.17, 0.05, 0.14)), (0.32, 0.32, 0.28), wood_a)
    blockout.box("Prop_Goods_Crate_B", coll, pile + Vector((0.17, 0.10, 0.12)), (0.28, 0.28, 0.24), wood_b)
    blockout.box("Prop_Goods_Crate_C", coll, pile + Vector((-0.08, 0.02, 0.38)), (0.24, 0.24, 0.20), wood_b)
    blockout.cylinder(
        "Prop_Goods_Barrel", coll, pile + Vector((0.10, -0.20, 0.17)), 0.115, 0.34,
        blockout.material("terracotta"), vertices=12,
    )
    blockout.sphere(
        "Prop_Goods_Sack_A", coll, pile + Vector((-0.20, -0.20, 0.14)), 0.16,
        blockout.material("linen"), scale=(1.0, 0.85, 0.85), segments=10, rings=6,
    )
    blockout.sphere(
        "Prop_Goods_Sack_B", coll, pile + Vector((0.27, -0.12, 0.12)), 0.12,
        blockout.material("parchment"), scale=(1.0, 0.85, 0.85), segments=10, rings=6,
    )

    # Wheat field at tiles (0,4) and (1,4): soil bed + stalk boxes combined per tile.
    soil = blockout.material("soila")
    wheat = blockout.material("wheat")
    for tile_x in (0, 1):
        blockout.mesh_object(
            f"Prop_Wheat_Soil_{tile_x}",
            coll,
            [
                grid_to_world(tile_x + 0.08, 4.08, 0.035),
                grid_to_world(tile_x + 0.92, 4.08, 0.035),
                grid_to_world(tile_x + 0.92, 4.92, 0.035),
                grid_to_world(tile_x + 0.08, 4.92, 0.035),
            ],
            [(0, 3, 2, 1)],
            [soil],
        )
        verts: list[Vector] = []
        faces: list[tuple[int, ...]] = []
        rows, cols = 4, 4
        for row in range(rows):
            for col in range(cols):
                gx = tile_x + 0.20 + col * 0.19 + (0.03 if row % 2 else 0.0)
                gy = 4.20 + row * 0.19
                height = 0.42 + 0.04 * ((row + col + tile_x) % 3)
                width = 0.035
                base_index = len(verts)
                cx, cy = gx, gy
                for z in (0.04, 0.04 + height):
                    verts.extend(
                        [
                            grid_to_world(cx - width, cy - width, z),
                            grid_to_world(cx + width, cy - width, z),
                            grid_to_world(cx + width, cy + width, z),
                            grid_to_world(cx - width, cy + width, z),
                        ]
                    )
                faces.extend(
                    [
                        (base_index + 0, base_index + 1, base_index + 5, base_index + 4),
                        (base_index + 1, base_index + 2, base_index + 6, base_index + 5),
                        (base_index + 2, base_index + 3, base_index + 7, base_index + 6),
                        (base_index + 3, base_index + 0, base_index + 4, base_index + 7),
                        (base_index + 4, base_index + 5, base_index + 6, base_index + 7),
                    ]
                )
        blockout.mesh_object(f"Prop_Wheat_Stalks_{tile_x}", coll, verts, faces, [wheat])


# ---------------------------------------------------------------------------
# Rendering helpers
# ---------------------------------------------------------------------------
def configure_render(blockout: Blockout) -> None:
    scene = blockout.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    try_set(scene.cycles, "use_denoising", False)
    try_set(scene.cycles, "max_bounces", 4)
    try_set(scene.cycles, "diffuse_bounces", 2)
    try_set(scene.cycles, "glossy_bounces", 1)
    try_set(scene.cycles, "transmission_bounces", 0)
    try_set(scene.cycles, "volume_bounces", 0)
    try_set(scene.cycles, "transparent_max_bounces", 2)
    try_set(scene.cycles, "seed", 0)
    try_set(scene.cycles, "use_animated_seed", False)
    try_set(scene.cycles, "use_adaptive_sampling", True)
    try_set(scene.cycles, "adaptive_threshold", 0.02)
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = False
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "Standard"
    try_set(scene.view_settings, "look", "None")
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0


def temp_output_path(blockout: Blockout, filename: str) -> str:
    return os.path.join(blockout.out_dir, f".tmp-{blockout.run_token}-{filename}")


def render_to_file(blockout: Blockout, camera, width: int, height: int, filename: str) -> str:
    scene = blockout.scene
    scene.camera = camera
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    tmp_path = temp_output_path(blockout, filename)
    scene.render.filepath = tmp_path
    bpy.ops.render.render(write_still=True)
    final_path = os.path.join(blockout.out_dir, filename)
    os.replace(tmp_path, final_path)
    print(f"[blockout] rendered {filename} ({width}x{height})")
    return final_path


def compute_scene_camera_target(scene_background) -> Vector:
    bpy.context.view_layer.update()
    min_r = min_u = float("inf")
    max_r = max_u = float("-inf")
    for coll_name in ("Terrain", "Buildings", "Characters", "Props"):
        coll = bpy.data.collections.get(coll_name)
        if coll is None:
            continue
        for obj in coll.objects:
            if obj.type != "MESH":
                continue
            for corner in obj.bound_box:
                world_point = obj.matrix_world @ Vector(corner)
                r = world_point.dot(RIGHT)
                u = world_point.dot(UP)
                min_r, max_r = min(min_r, r), max(max_r, r)
                min_u, max_u = min(min_u, u), max(max_u, u)
    center_r = (min_r + max_r) / 2.0
    center_u = (min_u + max_u) / 2.0
    print(
        f"[blockout] scene projected size at 1x: "
        f"{(max_r - min_r) * PPU_1X:.1f} x {(max_u - min_u) * PPU_1X:.1f} px"
    )
    return RIGHT * center_r + UP * center_u


def hide_collection(name: str, hidden: bool) -> None:
    coll = bpy.data.collections.get(name)
    if coll is not None:
        coll.hide_render = hidden


# ---------------------------------------------------------------------------
# Top-down reference figure
# ---------------------------------------------------------------------------
def add_topdown_annotations(blockout: Blockout, measurements: dict) -> None:
    coll = "Annotations_TopDown"
    cyan = blockout.material("annotation_cyan", emission=4.0)
    yellow = blockout.material("annotation_yellow", emission=4.0)
    magenta = blockout.material("annotation_magenta", emission=4.0)
    white = blockout.material("annotation_white", emission=3.0)
    z_line = 2.6
    z_text = 3.2

    def line_segment(name: str, a: tuple[float, float], b: tuple[float, float], width: float, mat, z: float = z_line):
        ax, ay = a
        bx, by = b
        dx, dy = bx - ax, by - ay
        length = math.hypot(dx, dy)
        if length < 1e-6:
            return
        nx, ny = -dy / length * width / 2.0, dx / length * width / 2.0
        verts = [
            grid_to_world(ax + nx, ay + ny, z),
            grid_to_world(bx + nx, by + ny, z),
            grid_to_world(bx - nx, by - ny, z),
            grid_to_world(ax - nx, ay - ny, z),
        ]
        blockout.mesh_object(name, coll, verts, [(0, 1, 2, 3)], [mat])

    def rect_outline(name: str, gx0: float, gy0: float, gx1: float, gy1: float, width: float, mat, z: float = z_line):
        corners = [(gx0, gy0), (gx1, gy0), (gx1, gy1), (gx0, gy1)]
        for i in range(4):
            line_segment(f"{name}_{i}", corners[i], corners[(i + 1) % 4], width, mat, z)

    def ring_marker(name: str, gx: float, gy: float, radius: float, mat, z: float = z_text - 0.3):
        segments = 24
        verts = []
        for i in range(segments):
            angle = 2.0 * math.pi * i / segments
            verts.append(grid_to_world(gx + math.cos(angle) * radius, gy + math.sin(angle) * radius, z))
        faces = [(0, i, i + 1) for i in range(1, segments - 1)]
        blockout.mesh_object(name, coll, verts, faces, [mat])

    def cross_marker(name: str, gx: float, gy: float, size: float, mat, z: float = z_text - 0.25):
        line_segment(f"{name}_H", (gx - size, gy), (gx + size, gy), 0.045, mat, z)
        line_segment(f"{name}_V", (gx, gy - size), (gx, gy + size), 0.045, mat, z)

    def text(name: str, body: str, gx: float, gy: float, size: float, mat=white, align: str = "LEFT"):
        curve = bpy.data.curves.new(name, type="FONT")
        curve.body = body
        curve.align_x = align
        curve.align_y = "TOP"
        curve.size = size
        obj = bpy.data.objects.new(name, curve)
        blockout.collection(coll).objects.link(obj)
        curve.materials.append(mat)
        obj.location = grid_to_world(gx, gy, z_text)
        return obj

    # Title and scale bar.
    text(
        "TD_Title",
        "M8-02-0 BLOCKOUT - TOP-DOWN FOOTPRINT / ENTRANCE / HANG-POINT MAP (north up, orthographic)",
        0.25, -0.60, 0.20,
    )
    text(
        "TD_Subtitle",
        "1 tile = 256x128 px @2x (128x64 @1x); 1 world unit = 1 tile side; 2x2 footprint diamond = 512x256 px",
        0.25, -0.33, 0.145,
    )
    text(
        "TD_Legend",
        "CYAN = 2x2 footprint    YELLOW = entrance tile + entrance edge midpoint    MAGENTA = anchor / character foot / sign plan projection",
        0.25, -0.08, 0.115, white,
    )
    line_segment("TD_ScaleBar", (8.1, 7.15), (9.1, 7.15), 0.06, white, z_line)
    line_segment("TD_ScaleTick0", (8.1, 7.05), (8.1, 7.25), 0.04, white, z_line)
    line_segment("TD_ScaleTick1", (9.1, 7.05), (9.1, 7.25), 0.04, white, z_line)
    text("TD_ScaleLabel", "1 tile (gx +1)", 8.0, 7.30, 0.13, white)

    # Road annotation.
    text("TD_RoadLabel", "ROAD y=3: tiles x=1..7", 6.45, 3.95, 0.13, white)

    for prefix, meta, label in (
        ("TD_Warehouse", WAREHOUSE, "WAREHOUSE 2x2 (base:warehouse)"),
        ("TD_House", HOUSE, "HOUSE 2x2 (base:farm)"),
    ):
        bx, by = meta["bx"], meta["by"]
        rect_outline(f"{prefix}_Footprint", bx, by, bx + 2.0, by + 2.0, 0.055, cyan, z_line)
        # Entrance tile outline (bright yellow).
        rect_outline(f"{prefix}_EntranceTile", bx, by + 2.0, bx + 1.0, by + 3.0, 0.04, yellow, z_line + 0.05)
        # Footprint anchor: bottom vertex (bx+2, by+2).
        cross_marker(f"{prefix}_AnchorMark", bx + 2.0, by + 2.0, 0.16, magenta)
        # Entrance boundary midpoint: (bx+0.5, by+2).
        ring_marker(f"{prefix}_EntranceMark", bx + 0.5, by + 2.0, 0.13, yellow)
        # Sign hang point projects to footprint centre on plan.
        ring_marker(f"{prefix}_SignMark", bx + 1.0, by + 1.0, 0.10, magenta, z_text - 0.2)

        label_gy = 5.30 if prefix == "TD_Warehouse" else 5.92
        label_gx = 0.22 if prefix == "TD_Warehouse" else 3.85
        sign_meta = measurements["building"][prefix.split("_")[1].lower()]
        text(
            f"{prefix}_Label",
            f"{label}\nANCHOR (256,448)px = (0.5000, 0.8750)\nENTRANCE (64,352)px = (0.1250, 0.6875)\nSIGN (256,{sign_meta['sign_px_2x'][1]:.1f})px = ({sign_meta['sign_norm'][0]:.4f}, {sign_meta['sign_norm'][1]:.4f})",
            label_gx,
            label_gy,
            0.115,
            white,
        )

    # Characters' foot anchors.
    for name, tx, ty in (("CARRIER", 3, 4), ("BUILDER", 6, 4), ("SOLDIER", 1, 3)):
        gx, gy = tx + 0.5, ty + 0.5
        ring_marker(f"TD_Char_{name}", gx, gy, 0.20, magenta)
        cross_marker(f"TD_Char_{name}_Cross", gx, gy, 0.12, magenta)

    text(
        "TD_CharLegend",
        "MAGENTA circles = character foot anchors (96,236)px = (0.5000, 0.921875): CARRIER tile(3,4) / SOLDIER tile(1,3) / BUILDER tile(6,4)",
        0.22,
        6.55,
        0.11,
        white,
    )

    # Props markers.
    text("TD_TreeLabel", "TREE (prop)", 0.05, 1.75, 0.11, white)
    text("TD_GoodsLabel", "GOODS PILE (prop)", 4.05, 0.30, 0.11, white)
    text("TD_WheatLabel", "WHEAT FIELD (prop, 2 tiles)", 0.05, 3.82, 0.11, white)


def render_topdown(blockout: Blockout, measurements: dict, world) -> None:
    # Flat-ish top-down plan: disable sun, brighten uniform ambient.
    sun = bpy.data.objects.get("Sun_Key_Warm")
    sun_energy = sun.data.energy
    sun.data.energy = 0.0
    ambient = world.node_tree.nodes.get("Ambient_Cool")
    ambient_energy = ambient.inputs["Strength"].default_value
    ambient.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    ambient.inputs["Strength"].default_value = 0.9
    for name in ("Terrain", "Buildings", "Characters", "Props"):
        hide_collection(name, False)
    for name in ("Sheet_8Dir", "Sheet_ThreeView"):
        hide_collection(name, True)

    add_topdown_annotations(blockout, measurements)
    cam_data = bpy.data.cameras.new("Camera_TopDown")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 11.0
    cam_data.clip_start = 0.1
    cam_data.clip_end = 100.0
    cam = bpy.data.objects.new("Camera_TopDown", cam_data)
    blockout.collection("Cameras_Lights").objects.link(cam)
    cam.location = grid_to_world(5.0, 3.5, 20.0)
    cam.rotation_euler = (0.0, 0.0, 0.0)
    render_to_file(blockout, cam, 1600, 1200, "reference-topdown.png")

    # Restore lighting and remove temporary annotations/camera.
    sun.data.energy = sun_energy
    ambient.inputs["Color"].default_value = (*srgb_to_linear(PALETTE["slate"]), 1.0)
    ambient.inputs["Strength"].default_value = ambient_energy
    coll = bpy.data.collections.get("Annotations_TopDown")
    if coll is not None:
        for obj in list(coll.objects):
            data = obj.data
            bpy.data.objects.remove(obj, do_unlink=True)
            if data is not None and data.users == 0 and isinstance(data, bpy.types.Curve):
                bpy.data.curves.remove(data)
        bpy.data.collections.remove(coll)
    bpy.data.objects.remove(cam, do_unlink=True)
    bpy.data.cameras.remove(cam_data)


# ---------------------------------------------------------------------------
# Character sheets
# ---------------------------------------------------------------------------
DIRECTION_LABELS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
# Facing direction angle around +Z where 0 deg = south (-Y) and +90 deg = east (+X).
DIRECTION_ANGLES = {
    "S": 0.0,
    "SE": 45.0,
    "E": 90.0,
    "NE": 135.0,
    "N": 180.0,
    "NW": 225.0,
    "W": 270.0,
    "SW": 315.0,
}


def duplicate_mannequin_template(
    blockout: Blockout,
    template_root,
    collection: str,
    new_name: str,
    foot_world: Vector,
    rotation_z_deg: float,
):
    new_root = bpy.data.objects.new(f"{new_name}_Root", None)
    blockout.collection(collection).objects.link(new_root)
    new_root.location = foot_world
    new_root.rotation_euler = (0.0, 0.0, math.radians(rotation_z_deg))
    for child in template_root.children:
        dupe = child.copy()
        dupe.data = child.data
        dupe.name = f"{new_name}_{child.name.split('_', 1)[-1]}"
        blockout.collection(collection).objects.link(dupe)
        dupe.parent = new_root
        dupe.matrix_parent_inverse = Matrix.Identity(4)
    return new_root


def sheet_pixel_to_world(u: float, v: float, sheet_w: float, sheet_h: float, ppu: float) -> Vector:
    dx = (u - sheet_w / 2.0) / ppu
    dy = -(v - sheet_h / 2.0) / ppu
    return RIGHT * dx + UP * dy


def add_sheet_plane_rect(
    blockout: Blockout,
    collection: str,
    name: str,
    u: float,
    v: float,
    w: float,
    h: float,
    sheet_w: float,
    sheet_h: float,
    ppu: float,
    material,
    depth: float = 6.0,
) -> None:
    p0 = sheet_pixel_to_world(u, v, sheet_w, sheet_h, ppu) + CAM_DIR * depth
    p1 = sheet_pixel_to_world(u + w, v, sheet_w, sheet_h, ppu) + CAM_DIR * depth
    p2 = sheet_pixel_to_world(u + w, v + h, sheet_w, sheet_h, ppu) + CAM_DIR * depth
    p3 = sheet_pixel_to_world(u, v + h, sheet_w, sheet_h, ppu) + CAM_DIR * depth
    blockout.mesh_object(name, collection, [p0, p1, p2, p3], [(0, 1, 2, 3)], [material])


def add_sheet_text(
    blockout: Blockout,
    collection: str,
    name: str,
    body: str,
    u: float,
    v: float,
    sheet_w: float,
    sheet_h: float,
    ppu: float,
    pixel_size: float,
    material,
    *,
    align_x: str = "CENTER",
    align_y: str = "CENTER",
    depth: float = 7.0,
) -> None:
    anchor = sheet_pixel_to_world(u, v, sheet_w, sheet_h, ppu)
    curve = bpy.data.curves.new(name, type="FONT")
    curve.body = body
    curve.align_x = align_x
    curve.align_y = align_y
    curve.size = pixel_size / ppu * 1.30
    obj = bpy.data.objects.new(name, curve)
    blockout.collection(collection).objects.link(obj)
    curve.materials.append(material)
    rot = Matrix((RIGHT, UP, CAM_DIR)).transposed().to_4x4()
    obj.matrix_world = Matrix.Translation(anchor + CAM_DIR * depth) @ rot


def render_character_sheet(
    blockout: Blockout,
    *,
    collection: str,
    filename: str,
    title: str,
    columns: list[str],
    column_angles: dict[str, float],
    cell_w: int = 192,
    cell_h: int = 256,
    margin_left: int = 150,
    header_h: int = 88,
    bottom_margin: int = 12,
    row_labels: list[str] | None = None,
    title_size: float = 18.0,
    legend_size: float = 12.5,
    legend: str = "cell 192x256 @2x | foot anchor y=236 (teal line) | carry hang y=123 (amber +) | head hang y=48 (pink +)",
) -> None:
    coll = collection
    blockout.collection(coll)
    sheet_w = margin_left + len(columns) * cell_w + 20
    sheet_h = header_h + 3 * cell_h + bottom_margin
    ppu = PPU_2X
    white = blockout.material("annotation_white", emission=3.0)
    foot_line_mat = blockout.material("annotation_foot", emission=4.0)
    carry_mat = blockout.material("annotation_carry", emission=4.0)
    head_mat = blockout.material("annotation_head", emission=4.0)

    add_sheet_text(
        blockout, coll, "Sheet_Title", title, sheet_w / 2.0, 24, sheet_w, sheet_h, ppu,
        title_size, white,
    )
    add_sheet_text(
        blockout, coll, "Sheet_Legend", legend, sheet_w / 2.0, 50, sheet_w, sheet_h, ppu,
        legend_size, white,
    )

    roles = ["carrier", "builder", "soldier"]
    templates = {
        "carrier": bpy.data.objects["Carrier_Root"],
        "builder": bpy.data.objects["Builder_Root"],
        "soldier": bpy.data.objects["Soldier_Root"],
    }
    labels = row_labels or ["carrier", "builder", "soldier"]

    for col_idx, column in enumerate(columns):
        u_center = margin_left + col_idx * cell_w + cell_w / 2.0
        add_sheet_text(
            blockout, coll, f"Sheet_Col_{col_idx}", column, u_center, header_h - 16,
            sheet_w, sheet_h, ppu, 16, white,
        )

    for row_idx, role in enumerate(roles):
        row_top = header_h + row_idx * cell_h
        add_sheet_text(
            blockout, coll, f"Sheet_Row_{row_idx}", labels[row_idx], margin_left / 2.0,
            row_top + cell_h / 2.0, sheet_w, sheet_h, ppu, 17, white,
        )
        for col_idx, column in enumerate(columns):
            cell_left = margin_left + col_idx * cell_w
            cell_top = row_top
            foot_u = cell_left + CHAR_ANCHOR_PX[0]
            foot_v = cell_top + CHAR_ANCHOR_PX[1]
            foot_world = sheet_pixel_to_world(foot_u, foot_v, sheet_w, sheet_h, ppu)
            duplicate_mannequin_template(
                blockout,
                templates[role],
                coll,
                f"Sheet_{role}_{column}",
                foot_world,
                column_angles[column],
            )
            # Anchor guides overlaid on top.
            add_sheet_plane_rect(
                blockout, coll, f"Guide_Foot_{role}_{column}",
                cell_left + 10, foot_v - 0.5, cell_w - 20, 1.0,
                sheet_w, sheet_h, ppu, foot_line_mat, depth=6.0,
            )
            for label, y_px, mat in (
                ("Carry", 123.0, carry_mat),
                ("Head", 48.0, head_mat),
            ):
                gu = cell_left + CHAR_ANCHOR_PX[0]
                gv = cell_top + y_px
                add_sheet_plane_rect(
                    blockout, coll, f"Guide_{label}H_{role}_{column}",
                    gu - 7, gv - 0.5, 14, 1.0, sheet_w, sheet_h, ppu, mat, depth=6.1,
                )
                add_sheet_plane_rect(
                    blockout, coll, f"Guide_{label}V_{role}_{column}",
                    gu - 0.5, gv - 7, 1.0, 12, sheet_w, sheet_h, ppu, mat, depth=6.1,
                )

    cam_data = bpy.data.cameras.new("Camera_Sheet")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = max(sheet_w, sheet_h) / ppu
    cam_data.clip_start = 0.1
    cam_data.clip_end = 200.0
    cam = bpy.data.objects.new("Camera_Sheet", cam_data)
    blockout.collection("Cameras_Lights").objects.link(cam)
    cam.matrix_world = Matrix.Translation(CAM_DIR * 30.0) @ iso_rotation_matrix()
    render_to_file(blockout, cam, sheet_w, sheet_h, filename)
    hide_collection(coll, True)
    bpy.data.objects.remove(cam, do_unlink=True)
    bpy.data.cameras.remove(cam_data)


def render_sheets(blockout: Blockout) -> None:
    for name in ("Terrain", "Buildings", "Characters", "Props"):
        hide_collection(name, True)
    render_character_sheet(
        blockout,
        collection="Sheet_8Dir",
        filename="reference-characters-8dir.png",
        title="CHARACTER 8-DIRECTION SHEET - carrier / builder / soldier (fixed 2:1 iso camera, 2x source)",
        columns=DIRECTION_LABELS,
        column_angles=DIRECTION_ANGLES,
    )
    render_character_sheet(
        blockout,
        collection="Sheet_ThreeView",
        filename="reference-characters-three-view.png",
        title="CHARACTER THREE-VIEW: FRONT S / SIDE E / BACK N (2x source)",
        columns=["FRONT S", "SIDE E", "BACK N"],
        column_angles={"FRONT S": DIRECTION_ANGLES["S"], "SIDE E": DIRECTION_ANGLES["E"], "BACK N": DIRECTION_ANGLES["N"]},
        title_size=15.0,
        legend_size=11.5,
        legend="cell 192x256 @2x | foot y=236 | carry y=123 | head y=48",
    )


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
def parse_args() -> argparse.Namespace:
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser(description="Generate M8-02-0 blockout scene and reference figures.")
    parser.add_argument(
        "--out",
        default=os.path.dirname(os.path.abspath(__file__)),
        help="Output directory (default: directory containing this script).",
    )
    return parser.parse_args(argv)


def build_scene(blockout: Blockout, measurements: dict) -> tuple:
    blockout.scene = bpy.context.scene
    blockout.collections = {}
    blockout.materials = {}
    scene = blockout.scene
    scene.name = "Scene_Blockout_M8_02_0"
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    world = setup_world(blockout)
    sun = create_light(blockout)
    configure_render(blockout)

    build_terrain(blockout)
    build_buildings(blockout)
    build_characters(blockout)
    build_props(blockout)

    bpy.context.view_layer.update()
    target = compute_scene_camera_target(blockout)
    cam_iso = make_camera(
        blockout,
        "Camera_Iso",
        target + CAM_DIR * 30.0,
        iso_rotation_matrix(),
        1280.0 / PPU_1X,
    )
    scene.camera = cam_iso

    # Embed measurements and usage notes inside the .blend.
    measurements_text = bpy.data.texts.new("blockout_measurements.json")
    measurements_text.write(json.dumps(measurements, ensure_ascii=False, indent=2))
    readme_text = bpy.data.texts.new("README_blockout.txt")
    readme_text.write(
        "\n".join(
            [
                "M8-02-0 (Issue #193) isometric scale-calibration graybox scene",
                f"Blender version tested: {BLENDER_VERSION_TESTED} (build {BLENDER_BUILD_HASH_TESTED})",
                "Rebuild command:",
                "  blender --factory-startup --background --python-exit-code 1 \\",
                "    --python assets/source/reference/generate-scene-blockout.py -- --out assets/source/reference",
                "Camera: orthographic, 2:1 dimetric (elevation 30 deg, azimuth 45 deg), fixed orientation.",
                "Scale: 1 world unit = 1 tile side; 2x source tile diamond = 256x128 px; 1x export = 128x64 px.",
                "Lighting: warm sun from screen top-left (world -X), 45 deg elevation; cool slate ambient;",
                "shadow ground direction +X (screen right-down, 2:1 slope), ground length = 1.0 x height.",
                "All geometry/materials are original deterministic primitives from the script.",
                "Reference figures are rulers only, not runtime assets and not final art style.",
            ]
        )
    )

    # Save clean .blend BEFORE adding any temporary annotation objects.
    tmp_blend = os.path.join(blockout.out_dir, f".tmp-{blockout.run_token}-scene-blockout.blend")
    final_blend = os.path.join(blockout.out_dir, "scene-blockout.blend")
    try_set(bpy.context.preferences.filepaths, "save_version", 0)
    bpy.ops.wm.save_as_mainfile(filepath=tmp_blend, check_existing=False, compress=True)
    os.replace(tmp_blend, final_blend)
    print(f"[blockout] saved {final_blend}")
    return world, sun, cam_iso


def main() -> int:
    args = parse_args()
    out_dir = os.path.abspath(args.out)
    os.makedirs(out_dir, exist_ok=True)
    temp_dir = tempfile.mkdtemp(prefix=f"kmr-blockout-193-{os.getpid()}-")
    try:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        try_set(bpy.context.preferences.filepaths, "temporary_directory", temp_dir)
        blockout = Blockout(out_dir, temp_dir)
        measurements = build_measurements()
        world, sun, cam_iso = build_scene(blockout, measurements)

        # 50% / 100% / 200% combined scene screenshots (same camera framing, 1x base = 1280x720).
        for filename, (w, h) in (
            ("reference-scene-50.png", (640, 360)),
            ("reference-scene-100.png", (1280, 720)),
            ("reference-scene-200.png", (2560, 1440)),
        ):
            render_to_file(blockout, cam_iso, w, h, filename)

        render_topdown(blockout, measurements, world)
        render_sheets(blockout)

        # Print a compact summary for logs.
        print("[blockout] measurements summary:")
        print(
            json.dumps(
                {
                    "blender": BLENDER_VERSION_TESTED,
                    "scale": measurements["scale"],
                    "building_anchor": measurements["building"]["anchor_norm"],
                    "entrance": measurements["building"]["entrance_norm"],
                    "warehouse_sign": measurements["building"]["warehouse"]["sign_norm"],
                    "house_sign": measurements["building"]["house"]["sign_norm"],
                    "character_anchor": measurements["character"]["anchor_norm"],
                    "character_carry": measurements["character"]["carry_hang_norm"],
                    "character_head": measurements["character"]["head_hang_norm"],
                    "door_ratio_warehouse": measurements["building"]["warehouse"]["door_height_ratio_to_character"],
                    "door_ratio_house": measurements["building"]["house"]["door_height_ratio_to_character"],
                    "shadow": measurements["lighting"],
                },
                ensure_ascii=False,
                indent=2,
            )
        )
        return 0
    finally:
        # Script-created isolated temp directory (best-effort cleanup).
        shutil.rmtree(temp_dir, ignore_errors=True)


if __name__ == "__main__":
    raise SystemExit(main())
