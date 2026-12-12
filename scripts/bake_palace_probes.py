"""Regenerate the spatial reflection array from the same shell as the GI bake.

blender -b --factory-startup -t 2 --python-exit-code 1 -P scripts/bake_palace_probes.py

Cycles in Three coordinates (+Y up). Use the approved layout and far mullion
casts, with transparent panes omitted and the GLB's forest around the horizon.
"""
from math import cos, pi, sin
from pathlib import Path
import json
import subprocess
import sys
import tempfile

import bpy
from mathutils import Matrix

sys.path.insert(0, str(Path(__file__).resolve().parent))
from bake_palace_irradiance import ROOT, scene, shell, sky, daylight, diffuse, make_mesh, place

# Four clear points between the installed benches. Layer bits: east=1, south=2.
POSITIONS = [(-8.5, -8.5), (6.75, -6.75), (-8.5, 8.5), (8.5, 8.5)]
WIDTH, HEIGHT = 256, 128


def furnishings(folder):
    ply = folder / 'benches.ply'
    subprocess.run(['node', str(ROOT / 'scripts/palace-probe-furniture.mjs'), str(ply)], check=True)
    bpy.ops.wm.ply_import(filepath=str(ply), forward_axis='Y', up_axis='Z')
    obj = bpy.context.object
    material = diffuse('Installed instruments', (.5, .5, .5))
    obj.data.materials.append(material)
    tree = material.node_tree
    colors = tree.nodes.new('ShaderNodeVertexColor')
    colors.layer_name = obj.data.color_attributes[0].name
    tree.links.new(colors.outputs['Color'], tree.nodes.get('Diffuse BSDF').inputs['Color'])


def forest(folder):
    # Extract the embedded horizon directly from the original forest. This
    # backdrop supplies green reflections without casting a solid wall shadow.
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


def capture(folder):
    scene.render.threads = 2
    scene.cycles.samples = 128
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
    atlas = bytearray(f'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y {HEIGHT*len(POSITIONS)} +X {WIDTH}\n'.encode())
    for i, (x, z) in enumerate(POSITIONS):
        obj.location = (x, 1.65, z)
        path = folder / f'{i}.hdr'
        scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        # Radiance scanlines encode independently. Stack, preserving top-first order.
        header = f'-Y {HEIGHT} +X {WIDTH}\n'.encode()
        atlas.extend(path.read_bytes().split(header, 1)[1])
    (ROOT / 'src/assets/palace-probes.hdr').write_bytes(atlas)


if __name__ == '__main__':
    shell()
    daylight()
    sky.inputs['Strength'].default_value = 2.75
    with tempfile.TemporaryDirectory() as temp:
        folder = Path(temp)
        furnishings(folder)
        forest(folder)
        capture(folder)
