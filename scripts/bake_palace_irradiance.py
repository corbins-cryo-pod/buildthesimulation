"""Run from the repo with npm dependencies installed and Blender 4.3+.

blender -b --factory-startup -t 3 --python-exit-code 1 -P scripts/bake_palace_irradiance.py

All coordinates use the Three.js basis (+Y up). Bake only secondary diffuse
transport from the fixed shell. Movable objects, clear panes, bench lights and
direct lighting are deliberately excluded. Node decodes the shipped GLB and
reconstructs the procedural gallery, retaining the same instancing as the app.
"""
import base64
import json
from math import pi, sin, cos, radians
from pathlib import Path
import subprocess

import bpy
from mathutils import Matrix, Vector
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
N, H = 32, 15
STEP_Y, Y0 = 1.5, .26
SAMPLES = 256
W, T = N * 2, N * H

if not bpy.app.background:
    raise RuntimeError('Use background Blender to build the bake scene')
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.render.threads_mode = 'FIXED'
scene.render.threads = 3
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = False
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 3
scene.cycles.diffuse_bounces = 3
scene.cycles.seed = 19
scene.world = bpy.data.worlds.new('Palace sky')
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes['Background']


def diffuse(name, rgb):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    bsdf = tree.nodes.new('ShaderNodeBsdfDiffuse')
    bsdf.inputs['Color'].default_value = (*rgb, 1)
    output = tree.nodes.new('ShaderNodeOutputMaterial')
    tree.links.new(bsdf.outputs[0], output.inputs[0])
    return mat


def albedo(name):
    # Mean diffuse reflectance, in linear RGB, excluding specular return.
    key = name.lower()
    if any(k in key for k in ['parquet', 'wood', 'oak', 'handrail', 'tread']):
        return .25, .144, .076
    if 'ground & lab' in key:
        return .44, .453, .432
    if 'services' in key:
        return .48, .455, .418
    if 'bronze' in key:
        return .124, .077, .037
    return .054, .063, .068


def make_mesh(name, vertices, faces, mat):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    mesh.update()
    return mesh


def place(mesh):
    obj = bpy.data.objects.new(mesh.name, mesh)
    scene.collection.objects.link(obj)
    return obj


def shell():
    source = json.loads(subprocess.check_output(['node', str(ROOT / 'scripts/palace-bake-scene.mjs')]))
    for obj in source['objects']:
        name = obj['name']
        indices = obj['indices']
        faces = list(zip(*[iter(indices)] * 3))
        mesh = make_mesh(name, obj['vertices'], faces, diffuse(name, albedo(name)))
        for transform in obj['matrices']:
            place(mesh).matrix_world = Matrix(np.array(transform).reshape(4, 4).T)
    return source['fixtures']


def sensors():
    # Two co-located virtual diffuse receivers per site, looking up and down.
    # Each quad maps to its own texel. Receivers never occlude other paths.
    vertices, faces, uvs = [], [], []
    for iz in range(N):
        for iy in range(H):
            for ix in range(N):
                x, y, z = ix + .5 - N/2, Y0 + iy * STEP_Y, iz + .5 - N/2
                for direction in [1, -1]:
                    u = ix + (.5 if direction == 1 else N + .5)
                    v = iz * H + iy + .5
                    a = len(vertices)
                    for s, t in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
                        vertices.append((x + .04 * s, y, z - direction * .04 * t))
                        uvs.extend([(u + s * .48) / W, (v + t * .48) / T])
                    faces.append((a, a+1, a+2, a+3))
    mat = diffuse('Unit diffuse', (1, 1, 1))
    mesh = make_mesh('Irradiance probes', vertices, faces, mat)
    mesh.uv_layers.new().data.foreach_set('uv', uvs)
    obj = place(mesh)
    obj.visible_diffuse = obj.visible_shadow = False
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    image = bpy.data.images.new('Transport', width=W, height=T, float_buffer=True)
    image.colorspace_settings.name = 'Non-Color'
    receiver = mat.node_tree.nodes.new('ShaderNodeTexImage')
    receiver.image = image
    mat.node_tree.nodes.active = receiver
    return image


def light(name, kind, energy, color):
    source = bpy.data.lights.new(name, kind)
    source.energy, source.color = energy, color
    obj = bpy.data.objects.new(name, source)
    scene.collection.objects.link(obj)
    return obj


def daylight():
    sky.inputs['Color'].default_value = (.32, .47, .67, 1)
    sky.inputs['Strength'].default_value = .42
    sun = light('Afternoon sun', 'SUN', 3.1, (1, .85, .66))
    sun.rotation_euler = Vector((.6088, -.658, -.444)).to_track_quat('-Z', 'Y').to_euler()
    # Integrate a wide patch of sky to soften and average indirect sun shadows.
    sun.data.angle = radians(16)
    return sun


def lamplight(rows):
    sky.inputs['Strength'].default_value = 0
    for row in rows:
        for i in range(row['count']):
            a = radians(row['start'] + i * row['step'])
            r = row['radius']
            y = row['mount'] - row['drop'] - row['size'] * .24
            color = (1, .86, .66) if row.get('task') else (1, .618, .301)
            lamp = light(row['name'], 'POINT', row['power'] * 4 * pi, color)
            lamp.data.shadow_soft_size = .22 * row['size']
            lamp.location = (r*sin(a), y, r*cos(a))


def bake(image, label):
    # Keep secondary paths only. Live direct lighting and the receiving
    # surface albedo are evaluated in the browser.
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'INDIRECT'}, margin=0, use_clear=True)
    pixels = np.empty(W * T * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    rgba = pixels.reshape((N, H, W, 4))
    if not np.isfinite(rgba).all() or rgba[:, :, :, 3].min() < .99:
        raise ValueError(f'Invalid {label} probe coverage')

    # R182 expects irradiance, not outgoing unit-albedo Lambertian radiance.
    up, down = np.split(rgba[:, :, :, :3] * pi, 2, axis=2)
    energy = (up + down) * .5
    if energy.mean() < .001:
        raise ValueError(f'Empty {label} bake')
    print(label, 'mean indirect irradiance', energy.mean(axis=(0, 1, 2)), flush=True)
    # A narrow separable 3-tap filter reduces Monte Carlo noise. Each half of
    # the volume is filtered independently, including its directional moment.
    field = np.concatenate([energy, up.mean(axis=3, keepdims=True)], axis=3)
    for axis in range(3):
        edges = [(0, 0)] * 4
        edges[axis] = (1, 1)
        padded = np.pad(field, edges, mode='edge')
        field = np.apply_along_axis(lambda a: np.convolve(a, [.18, .64, .18], 'valid'), axis, padded)
    field[:, :, :, 3] /= np.maximum(2 * field[:, :, :, :3].mean(axis=3), 1e-6)
    return field


def encode(day, lamps):
    # X is contiguous for a Three Data3DTexture. Pack both lobes side-by-side
    # in one RGBA8 sampler. Night has a wider range near the clerestory.
    lamps[:, :, :, :3] *= .5
    data = np.concatenate([day, lamps], axis=2)
    data = np.rint(np.clip(data, 0, 1) * 255).astype(np.uint8)
    output = ROOT / 'src/lib/crystal-palace/palace-irradiance.json'
    volume = dict(size=N, layers=H, spacingY=STEP_Y, bottom=Y0,
                  rgba=base64.b64encode(data.tobytes()).decode('ascii'))
    output.write_text(json.dumps(volume, indent=2) + '\n')


if __name__ == '__main__':
    fixtures = shell()
    image = sensors()
    sun = daylight()
    day = bake(image, 'day')
    bpy.data.objects.remove(sun, do_unlink=True)
    lamplight(fixtures)
    night = bake(image, 'lamps')
    encode(day, night)
