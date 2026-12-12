"""Rebuild the fixed-shell daylight and moonlit reflection layers.

blender -b --factory-startup -t 2 --python-exit-code 1 -P scripts/bake_palace_probes.py

Cycles, +Y up. Omit clear panes and every movable object. Include the
Palace pendants, the rendered grove and the original forest horizon.
"""
from math import cos, pi, sin
from pathlib import Path
import json
import subprocess
import sys
import tempfile

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bake_palace_irradiance import ROOT, scene, shell, sky, daylight, lamplight, diffuse, make_mesh, place

# Layer bits: east=1, south=2, night=4. Mirrored by palace-probes.js.
POSITIONS = [(-8.5, -8.5), (6.75, -6.75), (-8.5, 8.5), (8.5, 8.5)]
WIDTH, HEIGHT = 256, 128


def fixed_exterior(folder):
    subprocess.run(['node', str(ROOT / 'scripts/palace-probe-exterior.mjs'), str(folder)], check=True)
    for name in ['forest', 'fittings', 'opal']:
        bpy.ops.wm.ply_import(filepath=str(folder / f'{name}.ply'), forward_axis='Y', up_axis='Z')
        obj = bpy.context.object
        material = diffuse(name, (.5, .5, .5))
        obj.data.materials.append(material)
        tree = material.node_tree
        colors = tree.nodes.new('ShaderNodeVertexColor')
        colors.layer_name = obj.data.color_attributes[0].name
        tree.links.new(colors.outputs['Color'], tree.nodes['Diffuse BSDF'].inputs['Color'])


def horizon(folder):
    # The embedded ridge gives the trunks and palm crowns a distant backdrop.
    raw = (ROOT / 'public/models/crystal-palace-vr/forest.glb').read_bytes()
    length = int.from_bytes(raw[12:16], 'little')
    gltf = json.loads(raw[20:20+length])
    mat = next(m for m in gltf['materials'] if m['name'].startswith('Distant forest'))
    tex = gltf['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]
    view = gltf['bufferViews'][gltf['images'][tex['source']]['bufferView']]
    start = 28+length+view.get('byteOffset', 0)
    path = folder / 'ridge.png'
    path.write_bytes(raw[start:start+view['byteLength']])
    material = bpy.data.materials.new('Horizon')
    material.use_nodes = True
    tree = material.node_tree
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(str(path))
    shader = tree.nodes.new('ShaderNodeEmission')
    shader.inputs['Strength'].default_value = 1.65
    tree.links.new(tex.outputs['Color'], shader.inputs['Color'])
    tree.links.new(shader.outputs[0], tree.nodes['Material Output'].inputs[0])
    vertices, faces, uv = [], [], []
    for i in range(65):
        a = pi * i / 32
        for y in [-7, 17]:
            vertices.append((34*cos(a), y, 34*sin(a)))
        if i:
            faces.append((2*i-2, 2*i, 2*i+1, 2*i-1))
            uv.extend([(i-1)/64, 0, i/64, 0, i/64, 1, (i-1)/64, 1])
    mesh = make_mesh('Horizon', vertices, faces, material)
    mesh.uv_layers.new().data.foreach_set('uv', uv)
    ridge = place(mesh)
    ridge.visible_shadow = ridge.visible_diffuse = False
    return shader


def night(fixtures, sun, ridge):
    # Align the moon with the 22:00 reference. The dome and gallery lamps
    # use the same net flux correction as the indirect illumination field.
    sun.data.energy = .34
    sun.data.color = (.42, .63, 1)
    sun.rotation_euler = Vector((-.5, -.719, -.485)).to_track_quat('-Z', 'Y').to_euler()
    lamplight([{**row, 'power': .22 * row['power']} for row in fixtures])
    sky.inputs['Color'].default_value = (.055, .091, .19, 1)
    sky.inputs['Strength'].default_value = .78
    ridge.inputs['Strength'].default_value = .115
    # Light energy comes from the bulbs. Display the actual shades to the
    # camera without re-emitting the light or blocking the bulbs' shadows.
    for name, rgb in [('opal', (1.94, 1.20, .58)), ('Services | opal LED diffuser', (1.7, 1.46, 1.12))]:
        mat = bpy.data.materials[name]
        tree = mat.node_tree
        shader = tree.nodes.new('ShaderNodeEmission')
        shader.inputs['Color'].default_value = (*rgb, 1)
        output = next(n for n in tree.nodes if n.type == 'OUTPUT_MATERIAL')
        tree.links.new(shader.outputs[0], output.inputs[0])
        for obj in scene.objects:
            if obj.active_material == mat:
                obj.visible_shadow = obj.visible_diffuse = False


def verify_frame(path, state):
    # The runtime packs each half into a different linear RGBA8 range.
    # Check the encoded result before replacing the working asset. Blender
    # reads scanlines bottom first, and scales RGBE by 1/256 vs Three's 1/255.
    image = bpy.data.images.load(str(path))
    rgba = np.empty((HEIGHT, WIDTH, 4), dtype=np.float32)
    image.pixels.foreach_get(rgba.ravel())
    bpy.data.images.remove(image)
    rgb = rgba[:, :, :3] * (256 / 255)
    limit = 2.0 if state == 'day' else 2.5
    if not np.isfinite(rgb).all() or rgb.max() > limit:
        raise ValueError(f'{path.name} exceeds the runtime range of {limit}')
    if rgb[HEIGHT//2:, :, 2].mean() <= rgb[:HEIGHT//2, :, 2].mean():
        raise ValueError(f'{path.name} has no visible skylight above the floor')
    print(path.name, 'peak', rgb.max(), 'mean RGB', rgb.mean(axis=(0, 1)), flush=True)


def capture(folder, fixtures, sun, ridge):
    scene.render.threads = 2
    scene.render.use_persistent_data = True
    scene.cycles.samples = 96
    scene.cycles.max_bounces = 2
    scene.render.resolution_x, scene.render.resolution_y = WIDTH, HEIGHT
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'HDR'
    camera = bpy.data.cameras.new('Probe')
    camera.type = 'PANO'
    camera.panorama_type = 'EQUIRECTANGULAR'
    obj = place(camera)
    scene.camera = obj
    # Three.equirectUv has +X at centre, +Z right, +Y up.
    obj.rotation_euler = Matrix(((0, 0, -1), (0, 1, 0), (1, 0, 0))).to_euler()
    atlas = bytearray(f'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y {HEIGHT*len(POSITIONS)*2} +X {WIDTH}\n'.encode())
    for state in ['day', 'night']:
        if state == 'night':
            night(fixtures, sun, ridge)
        for i, (x, z) in enumerate(POSITIONS):
            obj.location = (x, 1.65, z)
            path = folder / f'{state}-{i}.hdr'
            scene.render.filepath = str(path)
            bpy.ops.render.render(write_still=True)
            verify_frame(path, state)
            # Radiance scanlines encode independently. Preserve top-first order.
            header = f'-Y {HEIGHT} +X {WIDTH}\n'.encode()
            atlas.extend(path.read_bytes().split(header, 1)[1])
    (ROOT / 'src/assets/palace-probes.hdr').write_bytes(atlas)


if __name__ == '__main__':
    rows = shell()
    key = daylight()
    sky.inputs['Strength'].default_value = 2.75
    with tempfile.TemporaryDirectory() as temp:
        directory = Path(temp)
        fixed_exterior(directory)
        capture(directory, rows, key, horizon(directory))
