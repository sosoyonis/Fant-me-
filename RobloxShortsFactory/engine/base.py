"""Briques communes : matériaux, maillages, clés d'animation."""
import math, os, random, sys
import bpy, bmesh
from mathutils import Matrix, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "..", ".claude", "skills", "blender-3d-shorts", "tools"))
FONT = os.path.join(ROOT, "assets", "fonts", "Anton-Regular.ttf")


def rgb(h):
    h = h.lstrip("#")
    return tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))


def smooth(x):
    x = max(0., min(1., x))
    return x * x * (3 - 2 * x)


def mat(name, color, rough=.6, metal=0., emit=0., bump=0., scale=30., vary=0., cracks=None):
    """Matériau : relief (bump), variation de teinte par bloc (vary), fissures lumineuses (cracks=(couleur, force))."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    c = rgb(color)
    b.inputs["Base Color"].default_value = (*c, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*c, 1)
        b.inputs["Emission Strength"].default_value = emit
    if not (bump or vary or cracks):
        return m
    N, L = nt.nodes.new, nt.links.new
    tc = N("ShaderNodeTexCoord")
    nz = N("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value, nz.inputs["Detail"].default_value = scale, 5
    L(tc.outputs["Object"], nz.inputs["Vector"])
    if bump:
        bp = N("ShaderNodeBump")
        bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = bump, .03
        L(nz.outputs[0], bp.inputs["Height"])
        L(bp.outputs[0], b.inputs["Normal"])
    if vary:
        geo, add, hsv = N("ShaderNodeNewGeometry"), N("ShaderNodeMath"), N("ShaderNodeHueSaturation")
        mr = N("ShaderNodeMapRange")
        L(geo.outputs["Random Per Island"], add.inputs[0])
        L(nz.outputs[0], add.inputs[1])
        L(add.outputs[0], mr.inputs[0])
        for i, v in ((1, .3), (2, 1.6), (3, 1 - vary), (4, 1 + vary)):
            mr.inputs[i].default_value = v
        L(mr.outputs[0], hsv.inputs["Value"])
        hsv.inputs["Color"].default_value = (*c, 1)
        L(hsv.outputs[0], b.inputs["Base Color"])
    if cracks:
        vo, cr = N("ShaderNodeTexVoronoi"), N("ShaderNodeMapRange")
        vo.feature = "DISTANCE_TO_EDGE"
        vo.inputs["Scale"].default_value = 3.2
        L(tc.outputs["Object"], vo.inputs["Vector"])
        L(vo.outputs[0], cr.inputs[0])
        for i, v in ((1, .0), (2, .02), (3, cracks[1]), (4, 0)):
            cr.inputs[i].default_value = v
        L(cr.outputs[0], b.inputs["Emission Strength"])
        b.inputs["Emission Color"].default_value = (*rgb(cracks[0]), 1)
    return m


def _obj(name, bm, m, parent, bevel, seg=2):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    if bevel:
        bv = o.modifiers.new("b", "BEVEL")
        bv.width, bv.segments, bv.limit_method = bevel, seg, "ANGLE"
    me.shade_smooth()
    me.set_sharp_from_angle(angle=.7)
    return o


def boxes(name, items, m, parent=None, bevel=.03, seg=2):
    """items : [(centre, dimensions[, (rx,ry,rz)])] fusionnés dans un seul objet (rapide à rendre)."""
    bm = bmesh.new()
    for it in items:
        r = Matrix.Identity(4)
        if len(it) > 2:
            for a, ax in zip(it[2], "XYZ"):
                r = Matrix.Rotation(a, 4, ax) @ r
        bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(it[0]) @ r @ Matrix.Diagonal((*it[1], 1)))
    return _obj(name, bm, m, parent, bevel, seg)


def spikes(name, items, m, parent=None, sides=5, bevel=.012):
    """items : [(base, direction, longueur, rayon)]"""
    bm = bmesh.new()
    for p, d, ln, r in items:
        d = Vector(d).normalized()
        mx = Matrix.Translation(Vector(p) + d * ln / 2) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=r, radius2=r * .06, depth=ln, matrix=mx)
    return _obj(name, bm, m, parent, bevel, 1)


def ball(name, loc, dim, m, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=.5)
    o = _obj(name, bm, m, parent, 0)
    o.location, o.scale = loc, dim
    return o


def torus(name, loc, R, r, m, parent=None, seg=64, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=8, location=loc, rotation=rot)
    o = bpy.context.object
    o.name, o.parent = name, parent
    o.data.materials.append(m)
    o.data.shade_smooth()
    return o


def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.parent = loc, parent
    return o


def light(kind, loc, energy, color, size=1., target=None, parent=None):
    d = bpy.data.lights.new("lum", kind)
    d.energy, d.color = energy, rgb(color)
    if kind == "AREA":
        d.size = size
    elif kind in ("POINT", "SPOT"):
        d.shadow_soft_size = size
    o = bpy.data.objects.new("lum", d)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.parent = loc, parent
    if target is not None:
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


def key(o, f, *paths):
    for p in paths or ("location", "rotation_euler", "scale"):
        o.keyframe_insert(p, frame=f)
