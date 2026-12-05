"""Camera, night lighting, materials and render settings shared by every hero layer."""
import sys, math
import bpy
from mathutils import Vector
import os
from fx import MOON
LIGHT = os.environ.get('LIGHT', 'night')
# key sun (energy, colour, softness), side fill (share, colour), sky (colour, strength), rim tint, exposure
LIGHTS = {
    'night': dict(sun=1., color=(.72, .84, 1), soft=.025, fill=(.12, (.5, .66, 1)), sky=((.28, .42, .8), 1.), rim=(.66, .82, 1), warm=(1, .55, .25), rimk=1.),
    'dawn': dict(sun=1.5, color=(1, .78, .58), soft=.06, fill=(.30, (.75, .78, 1)), sky=((.62, .62, .78), 6.), rim=(1, .82, .66), warm=(.9, .8, 1), rimk=1.1),
    'dusk': dict(sun=1.7, color=(1, .46, .18), soft=.05, fill=(.16, (.55, .42, .8)), sky=((.5, .3, .42), 3.2), rim=(1, .52, .22), warm=(.6, .45, 1), rimk=1.5),
    'snow': dict(sun=.9, color=(.80, .89, 1), soft=.12, fill=(.30, (.7, .8, 1)), sky=((.45, .55, .75), 4.), rim=(.8, .9, 1), warm=(1, .6, .3), rimk=.8),
}
LT = LIGHTS[LIGHT]
SNOW = LIGHT == 'snow'
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
LENS = 35.
TX = 18 / LENS          # tan of half the horizontal view
TZ = TX * 9 / 16
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def at(u, v, d):
    """World point that lands at (u, v) on screen, d metres away."""
    return Vector(((2 * u - 1) * TX * d, d, (1 - 2 * v) * TZ * d))
def link(o):
    scene.collection.objects.link(o)
    return o

def mat(name, base=(.1, .1, .1), rough=.7, metal=0., noise=None, bump=0., emit=None, voronoi=None, wave=None, streak=False, trans=0., dist=.25, snow=.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes['Principled BSDF']
    N, L = t.nodes.new, t.links.new
    b.inputs['Base Color'].default_value = (*base, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit[0], 1)
        b.inputs['Emission Strength'].default_value = emit[1]
        b.inputs['Base Color'].default_value = (0, 0, 0, 1)
        return m
    if trans:
        b.inputs['Transmission Weight'].default_value = 0
        b.inputs['Subsurface Weight'].default_value = 0
    co = N('ShaderNodeTexCoord')
    height = None
    if SNOW and snow: _snow(t, b, snow)
    if noise:
        n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = noise[0]; n.inputs['Detail'].default_value = 10; n.inputs['Roughness'].default_value = .62
        L(co.outputs['Object'], n.inputs['Vector'])
        r = N('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .7; r.inputs['To Min'].default_value = 1 - noise[1]; r.inputs['To Max'].default_value = 1 + noise[1]
        L(n.outputs['Fac'], r.inputs['Value'])
        mx = N('ShaderNodeVectorMath'); mx.operation = 'SCALE'; mx.inputs[0].default_value = base
        L(r.outputs['Result'], mx.inputs['Scale']); L(mx.outputs['Vector'], b.inputs['Base Color'])
        rr = N('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = max(.05, rough - .18); rr.inputs['To Max'].default_value = min(1, rough + .18)
        L(n.outputs['Fac'], rr.inputs['Value']); L(rr.outputs['Result'], b.inputs['Roughness'])
        height = n.outputs['Fac']
    if wave:
        w = N('ShaderNodeTexWave'); w.inputs['Scale'].default_value = wave[0]; w.inputs['Distortion'].default_value = .3; w.bands_direction = 'X'
        L(co.outputs['Object'], w.inputs['Vector']); height = w.outputs['Fac']; bump = wave[1]
    if voronoi:
        vo = N('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = voronoi[0]
        L(co.outputs['Object'], vo.inputs['Vector'])
        c = N('ShaderNodeMapRange'); c.inputs['From Max'].default_value = voronoi[1]; L(vo.outputs['Distance'], c.inputs['Value']); height = c.outputs['Result']
    if bump and height:
        bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = min(1, bump); bp.inputs['Distance'].default_value = dist
        L(height, bp.inputs['Height']); L(bp.outputs['Normal'], b.inputs['Normal'])
    return m

def _snow(t, b, amount):
    """White on whatever faces up, broken up by noise. Linked last, over the normal shader."""
    N, L = t.nodes.new, t.links.new
    g, sx, ab, ad, n, r, mx, w = N('ShaderNodeNewGeometry'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeMath'), N('ShaderNodeMath'), N('ShaderNodeTexNoise'), N('ShaderNodeMapRange'), N('ShaderNodeMixShader'), N('ShaderNodeBsdfPrincipled')
    ab.operation, ad.operation = 'ABSOLUTE', 'ADD'
    n.inputs['Scale'].default_value = 3
    w.inputs['Base Color'].default_value, w.inputs['Roughness'].default_value = (.82, .87, .93, 1), .7
    L(g.outputs['Normal'], sx.inputs[0]); L(sx.outputs[2], ab.inputs[0]); L(ab.outputs[0], ad.inputs[0])
    nm = N('ShaderNodeMath'); nm.operation, nm.inputs[1].default_value = 'MULTIPLY', .3
    L(n.outputs['Fac'], nm.inputs[0]); L(nm.outputs[0], ad.inputs[1])
    r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = amount, amount + .22
    L(ad.outputs[0], r.inputs['Value']); L(r.outputs[0], mx.inputs[0]); L(b.outputs[0], mx.inputs[1]); L(w.outputs[0], mx.inputs[2])
    L(mx.outputs[0], t.nodes['Material Output'].inputs['Surface'])

def setup(out, percent=100, samples=160, moon=2.6, fill=.05):
    cam = bpy.data.cameras.new('cam'); cam.lens, cam.clip_end = LENS, 30000
    co = link(bpy.data.objects.new('cam', cam)); co.rotation_euler = (math.pi / 2, 0, 0)
    scene.camera = co
    d = at(MOON[0], MOON[1], 1).normalized()
    s = bpy.data.lights.new('moon', 'SUN'); s.energy, s.color, s.angle = moon * LT['sun'], LT['color'], LT['soft']
    so = link(bpy.data.objects.new('moon', s)); so.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    # a soft cool side key so shapes facing the camera still read
    f = bpy.data.lights.new('fill', 'SUN'); f.energy, f.color, f.angle = moon * LT['fill'][0], LT['fill'][1], .5
    fo = link(bpy.data.objects.new('fill', f)); fo.rotation_euler = Vector((.75, .6, -.5)).to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.new('w'); w.use_nodes = True; scene.world = w
    w.node_tree.nodes['Background'].inputs[0].default_value = (*LT['sky'][0], 1); w.node_tree.nodes['Background'].inputs[1].default_value = fill * LT['sky'][1]
    r = scene.render
    r.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'METAL'; p.get_devices()
    for dv in p.devices: dv.use = dv.type == 'METAL'
    c = scene.cycles
    c.device, c.samples, c.use_denoising, c.max_bounces = 'GPU', samples, True, 5
    r.film_transparent = True
    r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, percent
    scene.view_settings.view_transform = 'Raw'
    vl = scene.view_layers[0]; vl.use_pass_z = True
    scene['out'] = out

def render():
    """Writes <out> (RGBA, linear) and <out minus .exr>-z.exr (distance along the view axis)."""
    out = scene['out']
    r = scene.render
    r.image_settings.media_type = 'MULTI_LAYER_IMAGE'
    r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'
    r.image_settings.color_depth = '32'
    r.filepath = out
    bpy.ops.render.render(write_still=True)
