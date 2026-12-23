# blender -b --factory-startup -P styles/toy.py -- plate|atlas|ground out.png [percent] [samples]
import bpy, json, math, random, sys, os
from mathutils import Vector
mode, out, pct, spp = (sys.argv[sys.argv.index("--")+1:] + ["100", "96"])[:4]
here = os.path.dirname(os.path.abspath(__file__))
T = math.radians(10); S, C = math.sin(T), math.cos(T); R = random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def at(x, y, d=0): return (x/100, d, ((1080-y)/100 - d*S)/C)
# ---- materials -------------------------------------------------------------
def srgb(h):
    v = [int(h[i:i+2], 16)/255 for i in (1, 3, 5)]
    return [c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in v] + [1]
mats = {}
def mat(name, col=None, kind="paint"):
    key = (name, col, kind)
    if key in mats: return mats[key]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
    b = next(n for n in N if n.type == "BSDF_PRINCIPLED"); co = N.new("ShaderNodeTexCoord"); obj = N.new("ShaderNodeObjectInfo")
    def noise(scale, stretch=(1, 1, 1), detail=6, rough=.6):
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch; geo = N.new("ShaderNodeNewGeometry"); L.new(geo.outputs["Position"], mp.inputs["Vector"])
        n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; n.inputs["Roughness"].default_value = rough; L.new(mp.outputs[0], n.inputs["Vector"]); return n.outputs[0]
    def ramp(v, stops):
        r = N.new("ShaderNodeValToRGB"); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (p, c) in zip(e, stops): q.position = p; q.color = c
        L.new(v, r.inputs[0]); return r.outputs[0]
    def mix(f, a, c, blend="MIX"):
        n = N.new("ShaderNodeMix"); n.data_type = "RGBA"; n.blend_type = blend
        for sock, v in ((n.inputs[0], f), (n.inputs[6], a), (n.inputs[7], c)):
            if isinstance(v, (int, float, list, tuple)): sock.default_value = v
            else: L.new(v, sock)
        return n.outputs[2]
    def bump(v, s, d=.02):
        n = N.new("ShaderNodeBump"); n.inputs["Strength"].default_value = s; n.inputs["Distance"].default_value = d; L.new(v, n.inputs["Height"]); L.new(n.outputs[0], b.inputs["Normal"])
    grain = noise(2.2, (.55, 9, 9) if kind != "upright" else (9, 9, .55), 9, .66)
    wood = ramp(grain, [(.28, srgb("#a97546")), (.5, srgb("#d3a672")), (.72, srgb("#e6c493"))])
    if kind in ("wood", "upright"):
        base = wood if not col else mix(.72, wood, srgb(col), "MULTIPLY"); L.new(base, b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .48; bump(grain, .22)
    elif kind == "paint":
        # Milk paint: brushed on, rubbed through to the wood on the edges.
        brush = noise(3.5, (1, 6, 6), 5); tone = mix(ramp(brush, [(.3, (.78, .78, .78, 1)), (.7, (1.08, 1.08, 1.08, 1))]), srgb(col), srgb(col)); t2 = mix(1.0, srgb(col), ramp(brush, [(.3, (.76, .76, .76, 1)), (.7, (1, 1, 1, 1))]), "MULTIPLY")
        bv = N.new("ShaderNodeBevel"); bv.samples = 6; bv.inputs[0].default_value = .035; g = N.new("ShaderNodeNewGeometry"); dp = N.new("ShaderNodeVectorMath"); dp.operation = "DOT_PRODUCT"; L.new(bv.outputs[0], dp.inputs[0]); L.new(g.outputs["Normal"], dp.inputs[1])
        edge = N.new("ShaderNodeMath"); edge.operation = "SUBTRACT"; edge.inputs[0].default_value = 1; L.new(dp.outputs["Value"], edge.inputs[1])
        scuff = N.new("ShaderNodeMath"); scuff.operation = "MULTIPLY"; L.new(edge.outputs[0], scuff.inputs[0]); L.new(noise(9, (1, 1, 1), 8), scuff.inputs[1])
        f = ramp(scuff.outputs[0], [(.05, (0, 0, 0, 1)), (.12, (1, 1, 1, 1))]); L.new(mix(f, t2, wood), b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .62; bump(brush, .16)
    elif kind == "snow":
        b.inputs["Base Color"].default_value = srgb(col or "#f4f1ec"); b.inputs["Roughness"].default_value = .95; b.inputs["Subsurface Weight"].default_value = .25; b.inputs["Subsurface Radius"].default_value = (.12, .1, .1); b.inputs["Sheen Weight"].default_value = .4; bump(noise(26, detail=10, rough=.75), .75, .03)
    elif kind == "brass":
        b.inputs["Base Color"].default_value = srgb(col or "#d8a648"); b.inputs["Metallic"].default_value = 1; rr = ramp(noise(7, detail=8), [(.3, (.2, .2, .2, 1)), (.75, (.46, .46, .46, 1))]); L.new(rr, b.inputs["Roughness"])
    elif kind == "resin":
        b.inputs["Base Color"].default_value = srgb(col or "#bfe6f0"); b.inputs["Transmission Weight"].default_value = .3; b.inputs["Subsurface Weight"].default_value = .5; b.inputs["Subsurface Radius"].default_value = (.1, .2, .25); b.inputs["Roughness"].default_value = .16; b.inputs["IOR"].default_value = 1.35; bump(noise(6), .25)
    elif kind == "gloss":
        b.inputs["Base Color"].default_value = srgb(col); b.inputs["Roughness"].default_value = .22; b.inputs["Coat Weight"].default_value = .6; bump(noise(4, detail=3), .06)
    elif kind == "glow":
        b.inputs["Base Color"].default_value = srgb(col); b.inputs["Emission Color"].default_value = srgb(col); b.inputs["Emission Strength"].default_value = 3.2
    mats[key] = m; return m
WOOD = mat("birch", None, "wood"); POST = mat("post", None, "upright"); BRASS = mat("brass", None, "brass"); SNOW = mat("snow", None, "snow")
OX, SAGE, PLUM, MUST, NAVY, IVORY = "#a83a32", "#6f8a68", "#5a3f57", "#d99a35", "#3c6491", "#efe4cf"
paint = lambda c: mat("paint", c)
# ---- shapes ----------------------------------------------------------------
def done(o, m, smooth=False):
    if o.data.materials: o.data.materials[0] = m
    else: o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o
def cut(poly, d, thick, m, bevel=.018, holes=()):
    cu = bpy.data.curves.new("cut", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = thick/2 - bevel; cu.bevel_depth = bevel; cu.bevel_resolution = 3; cu.offset = -bevel
    for q in (poly, *holes):
        sp = cu.splines.new("POLY"); sp.points.add(len(q)-1); sp.use_cyclic_u = True
        for p, (x, y) in zip(sp.points, q): _, _, z = at(x, y, d); p.co = (x/100, z, 0, 1)
    o = bpy.data.objects.new("cut", cu); o.rotation_euler = (math.pi/2, 0, 0); o.location = (0, d, 0); sc.collection.objects.link(o); cu.materials.append(m); return o
def box(x, y, w, h, d0, d1, m, bevel=.025):
    a = at(x, y, 0); b = at(x+w, y+h, 0); bpy.ops.mesh.primitive_cube_add(size=1, location=((a[0]+b[0])/2, (d0+d1)/2, (a[2]+b[2])/2)); o = bpy.context.object
    o.scale = (w/100, d1-d0, a[2]-b[2]); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel: q = o.modifiers.new("b", "BEVEL"); q.width = min(bevel, w/250, h/250, (d1-d0)/3); q.segments = 3
    return done(o, m)
def cyl(x, y, d, r, depth, m, axis="Y", r2=None, verts=64):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(radius=r/100, depth=depth, vertices=verts, location=at(x, y, d))
    else: bpy.ops.mesh.primitive_cone_add(radius1=r/100, radius2=r2/100, depth=depth, vertices=verts, location=at(x, y, d))
    o = bpy.context.object
    if axis == "Y": o.rotation_euler = (math.pi/2, 0, 0)
    if axis == "X": o.rotation_euler = (0, math.pi/2, 0)
    q = o.modifiers.new("b", "BEVEL"); q.width = .02; q.segments = 3; q.limit_method = "ANGLE"
    done(o, m, True); return o
def ball(x, y, d, r, m, squash=1):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r/100, segments=48, ring_count=24, location=at(x, y, d)); o = bpy.context.object; o.scale = (1, 1, squash); return done(o, m, True)
def torus(x, y, d, r, t, m, flat=False):
    bpy.ops.mesh.primitive_torus_add(major_radius=r/100, minor_radius=t/100, major_segments=64, minor_segments=16, location=at(x, y, d)); o = bpy.context.object
    if not flat: o.rotation_euler = (math.pi/2, 0, 0)
    return done(o, m, True)
def wire(pts, d, r, m, closed=False):
    cu = bpy.data.curves.new("wire", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r/100; cu.bevel_resolution = 4; cu.use_fill_caps = True; sp = cu.splines.new("POLY"); sp.points.add(len(pts)-1); sp.use_cyclic_u = closed
    for p, q in zip(sp.points, pts): p.co = (*at(q[0], q[1], q[2] if len(q) > 2 else d), 1)
    o = bpy.data.objects.new("wire", cu); sc.collection.objects.link(o); cu.materials.append(m); return o
cloud = bpy.data.textures.new("drift", "CLOUDS"); cloud.noise_scale = .42
def drift(x, y, w, thick=26, d0=-.55, d1=.75):
    o = box(x-4, y+1, w+8, thick, d0, d1, SNOW, 0); q = o.modifiers.new("b", "BEVEL"); q.width = thick/240; q.segments = 4; r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = .035; r.use_smooth_shade = True
    k = o.modifiers.new("d", "DISPLACE"); k.texture = cloud; k.texture_coords = "GLOBAL"; k.strength = .13; k.mid_level = .62; s = o.modifiers.new("s", "SMOOTH"); s.iterations = 3; return o
def lathe_tree(x, y, h, d):
    cyl(x, y-6, d, h*.035, h*.16/100, POST, "Z")
    for i in range(4):
        r = h*(.27-i*.052); hh = h*.36; cyl(x, y-h*.1-h*.2*i-hh/2, d, r, hh/100, paint(["#4d6b55", "#577862", "#62846b", "#6c8f74"][i]), "Z", r*.12)
        if i: torus(x, y-h*.1-h*.2*i, d, r*.97, 2, SNOW, True)
    ball(x, y-h*.1-h*.2*3-h*.37, d, h*.035, BRASS)
def ring(cx, cy, r, n=40, a0=0, a1=2*math.pi): return [(cx+math.cos(a0+(a1-a0)*i/n)*r, cy+math.sin(a0+(a1-a0)*i/n)*r) for i in range(n + (a1-a0 < 6.2))]
def gear(cx, cy, r, teeth, dep=.24): return [(cx+math.cos((i+f)/teeth*2*math.pi)*r*k, cy+math.sin((i+f)/teeth*2*math.pi)*r*k) for i in range(teeth) for f, k in ((-.3, 1-dep), (-.2, 1), (.2, 1), (.3, 1-dep))]
def star(cx, cy, r, n=5, inner=.48): return [(cx+math.cos(-math.pi/2+i*math.pi/n)*r*(inner if i % 2 else 1), cy+math.sin(-math.pi/2+i*math.pi/n)*r*(inner if i % 2 else 1)) for i in range(n*2)]
def arch(x, y, w, h): return [(x-w, y)] + ring(x, y-h+w, w, 24, math.pi, 2*math.pi) + [(x+w, y)]
# ---- the theatre -----------------------------------------------------------
def plate():
    box(-80, -90, 2100, 1300, 4.2, 4.3, paint("#7d4f48"), 0)
    for i in range(12):  # Backboard planks, dusk painted straight across the joints.
        box(-60+i*172, -80, 171, 1300, 4.0, 4.2, paint(["#d89a7c", "#d59679", "#db9e80"][i % 3]), .02)
    for y, c, h in ((-80, "#a5718a", 250), (150, "#c08489", 170), (300, "#d79a84", 120)):
        top = [(-60, y-100), (2000, y-100)]; edge = [(2000-i*70, y+h*.6+math.sin(i*1.7)*13+math.sin(i*.6)*18) for i in range(31)]; cut(top+edge, 3.86-(y+80)*-.0004, .1, paint(c))
    def range_(pts, base, d, col, cap):
        cut(pts+[(2000, base), (-80, base)], d, .16, paint(col), .02)
        for i in range(1, len(pts)-1):  # A separate white cap is pegged to every summit.
            (ax, ay), (x, y), (bx, by) = pts[i-1], pts[i], pts[i+1]
            if y < ay and y < by:
                k1, k2 = min(.9, cap/(ay-y)), min(.9, cap/(by-y)); a, b = (x+(ax-x)*k1, y+(ay-y)*k1), (x+(bx-x)*k2, y+(by-y)*k2); n = 5
                zig = [(b[0]+(a[0]-b[0])*j/n, b[1]+(a[1]-b[1])*j/n+(26 if j % 2 else -10)) for j in range(1, n)]
                cut([a, (x, y-3), b, *zig], d-.13, .1, SNOW, .03); cyl(x, y+cap*.45, d-.19, 4.5, .06, BRASS)
    range_([(-80, 640), (60, 520), (180, 425), (330, 560), (450, 470), (585, 345), (760, 540), (880, 600), (1010, 470), (1120, 540), (1270, 390), (1420, 530), (1560, 600), (1700, 430), (1830, 520), (2000, 470)], 1100, 3.0, "#93657a", 78)
    range_([(-80, 700), (110, 610), (260, 720), (400, 640), (560, 750), (700, 650), (850, 760), (1010, 690), (1130, 625), (1300, 760), (1480, 665), (1600, 750), (1760, 640), (2000, 760)], 1100, 2.2, "#77697f", 56)
    hill = [(-80, 850)] + [(x, 838+math.sin(x*.0061)*34+math.sin(x*.0143+1)*14) for x in range(0, 1960, 40)] + [(2000, 850), (2000, 1180), (-80, 1180)]; cut(hill, 1.5, .2, SNOW, .05)
    for x, y, s, c in ((800, 866, 1, OX), (862, 872, 1.15, MUST), (1092, 846, 1, NAVY), (1146, 852, .9, OX), (946, 880, .95, SAGE)):
        w, h = 46*s, 32*s; box(x, y-h, w, h, 1.05, 1.4, paint(c)); cut([(x-7, y-h+3), (x+w/2, y-h-26*s), (x+w+7, y-h+3), (x+w+7, y-h-5), (x+w/2, y-h-36*s), (x-7, y-h-5)], 1.2, .5, SNOW, .02); box(x+w*.3, y-h*.72, w*.2, h*.34, 1.0, 1.05, mat("lamp", "#ffcf73", "glow"), 0); box(x+w*.62, y-h*.72, w*.2, h*.34, 1.0, 1.05, mat("lamp", "#ffcf73", "glow"), 0)
    for x, y, h, d in ((792, 985, 185, .75), (1158, 972, 160, .8), (1036, 962, 120, 1.0), (1630, 852, 210, .7), (1578, 858, 140, .95)): lathe_tree(x, y, h, d)
    for bx in (1268, 1884): box(bx-9, 30, 18, 66, 0, .35, paint(OX)); ball(bx, 24, .17, 11, BRASS)
    wire([(1270, 62), (1882, 62)], .17, 3, BRASS)
    for x, y, s in ((960, 96, 1), (600, 120, .8), (1720, 250, .9)): cut(ring(x-42*s, y, 24*s, 12, math.pi*.5, math.pi*1.55)+ring(x, y-14*s, 33*s, 14, math.pi*1.08, math.pi*1.92)+ring(x+44*s, y+2*s, 22*s, 12, math.pi*1.45, math.pi*2.5), 2.6, .14, paint(IVORY)); wire([(x, -40), (x, y-40*s)], 2.6, 1, BRASS)
    box(-30, 1036, 1980, 60, -1.1, -.7, mat("rail", "#8a5a3c", "wood"), .04)
def lump(x, y, r, m, a=0, band=None):
    """A hand-packed snowball: lumps that turn with it, and a wool band when somebody owns it."""
    o = ball(x, y, 0, r, m); q = o.modifiers.new("l", "DISPLACE"); q.texture = lumps; q.texture_coords = "LOCAL"; q.strength = .085; q.mid_level = .5; kids = [o]
    for u, v, s in ((-.45, -.5, .16), (.5, .35, .2), (-.35, .55, .13), (.55, -.45, .11)):
        n = math.sqrt(max(0, 1-u*u-v*v)); p = ball(x+u*r, y+v*r, -n*r/100, r*s, mat("dent", "#8fb0cc", "snow"), .5); kids.append(p)
    if band: t = torus(x, y, 0, r*.95, r*.15, band); t.rotation_euler = (math.pi/2, 0, 0); kids.append(t)
    piv = bpy.data.objects.new("p", None); piv.location = at(x, y, 0); sc.collection.objects.link(piv); bpy.context.view_layer.update()
    for q in kids: q.parent = piv; q.matrix_parent_inverse = piv.matrix_world.inverted()
    piv.rotation_euler = (0, a, 0)
lumps = bpy.data.textures.new("lumps", "CLOUDS"); lumps.noise_scale = .11
# ---- lengths of scenery, cut to fit any room, and the pieces that stand on them
def ground():
    drift(10, 30, 1900, 30); box(14, 100, 1892, 24, -.4, .7, WOOD); box(6, 150, 1908, 24, -.5, .72, mat("ice", None, "resin"), .03); box(10, 210, 1900, 34, -.45, .72, mat("ice", None, "resin"), .03)
    yy, i = 290, 0
    while yy < 668: h = [26, 17, 34, 21][i % 4]; j = R.uniform(-5, 5); box(13+j, yy, 1894, h-1.6, -.42+R.uniform(-.03, .03), .7, WOOD if i % 3 else mat("walnut", "#b98a63", "wood"), .012); yy += h; i += 1
    box(10, 720, 900, 38, -.62, .7, paint(PLUM)); [cyl(30+i*32, 736, -.64, 9, .08, BRASS) for i in range(28)]
    box(940, 720, 130, 26, -.6, .7, paint(NAVY)); [cyl(954+i*20.5, 727, -.62, 6, .06, BRASS) for i in range(6)]
    cut([(1103, 712), (1117, 712), (1117, 754), (1103, 744)], .15, .5, paint(OX)); cyl(1110, 726, -.12, 4, .06, BRASS); box(1150, 712, 14, 54, -.52, .74, BRASS, .02)
    # Jack-in-the-box: a painted frame round a dark well. Coil and cushion are played inside it.
    box(1196, 720, 88, 64, -.3, -.2, mat("dark", "#4a2b38", "paint")); [box(*q, -.62, -.4, paint(MUST), .03) for q in ((1188, 716, 13, 74), (1279, 716, 13, 74), (1188, 777, 104, 13))]
    for sx, sy in ((1194.5, 784), (1285.5, 784), (1194.5, 726), (1285.5, 726)): cyl(sx, sy, -.72, 3.6, .05, BRASS)
    for x, a, b in ((1380, OX, IVORY), (1500, "#8a7f86", "#c9bfb8")):
        for i in range(7): o = cyl(x-42+i*14, 730, -.35, 9.5, .142, mat("cushion", a if i % 2 == 0 else b, "gloss"), "X")
        box(x-50, 738, 100, 5, -.6, 0, BRASS)
    cyl(1600, 765, 0, 15, .5, mat("spike", "#d81e26", "gloss"), "Z", 5.4); cyl(1600, 727.5, 0, 5.4, .25, mat("tip", "#fbf4e8", "gloss"), "Z", .3)
    for x, m in ((1670, paint(OX)), (1720, paint("#5b7f9f"))): cut([(x-17, 742), (x, 726), (x+17, 742), (x+17, 753), (x, 737), (x-17, 753)], 0, .14, m, .02)
    box(1834, 724, 9, 107, -.04, .05, POST); box(1791, 718, 54, 9, -.05, .06, POST)
    for st in json.load(open(os.path.join(here, "title.json"))): wire([(x, y+820) for x, y in st], .1, 6.2, paint("#96302b"))
    box(28, 1026, 396, 11, -.1, .3, WOOD)
    for i in range(12): lump(500+i*60, 860, 19, SNOW, i/12*2*math.pi)
# ---- loose parts, all in one sheet -----------------------------------------
def atlas():
    J = lambda n: (100+(n % 9)*210, 120+(n//9)*150)
    for i in range(24): lump(40+i*78, 40, 19, SNOW, i/24*2*math.pi, mat("wool", OX, "snow"))
    for i in range(24): lump(40+i*78, 100, 19, mat("bluesnow", "#5f9bcc", "snow"), i/24*2*math.pi, mat("cream", "#f1e6cf", "snow"))
    for i, c in enumerate(("#c9584a", "#d9a23c", "#4f9a63", "#8b6aa0", "#e07f35")): lump(40+i*78, 170, 19, SNOW, .5, mat("guest", c, "snow"))
    lump(40+5*78, 170, 19, mat("ghost", "#bcd3e4", "snow"), .5)
    for i in range(3): cyl(560+i*60, 170, 0, 20, .22, paint([MUST, OX, SAGE][i]), "X")          # beads
    box(740, 164, 88, 13, -.35, .35, paint(OX)); box(860, 170, 88, 7, -.35, .35, BRASS)          # plate up, down
    for i, m in enumerate((WOOD, BRASS)):                                                         # nests, front lip only
        x = 1030+i*150; o = cyl(x, 176, -.1, 40, .17, m, "Z", 56)
    for i, (c, op) in enumerate(((OX, 0), (OX, 1), (NAVY, 0), (NAVY, 1))):                        # doors
        x, y = 80+i*130, 340; cut(arch(x, y, 42, 114), .1, .34, WOOD, .03, [arch(x, y-1, 28, 94)[::-1]])
        if op: cut(arch(x, y, 28, 94), .25, .04, mat("lamp", "#ffcf73", "glow"), .005); cut([(x+28, y), (x+52, y+8), (x+52, y-70), (x+28, y-76)], -.1, .06, paint(c))
        else: cut(arch(x, y, 28, 94), .08, .1, paint(c)); ball(x+17, y-34, -.02, 4, BRASS); box(x-20, y-54, 40, 5, -.0, .06, BRASS); box(x-20, y-20, 40, 5, -.0, .06, BRASS)
        cyl(x, y-86, -.1, 17, .07, BRASS); cyl(x, y-86, -.14, 14, .04, mat("dial", "#f6efe0", "gloss")); wire([(x, y-96), (x, y-86), (x+7, y-81)], -.18, 1.5, mat("ink", "#2b2022", "gloss"))
    bell = [(-4, 0), (-13, 8), (-17, 30), (-26, 46)]                                             # bell, turned from its outline
    me = bpy.data.meshes.new("bell"); n = 48; vs = []; fs = []; bx, by, bz = at(640, 260, 0)
    for i in range(n):
        a = i/n*2*math.pi
        for q in bell: vs.append((bx+math.cos(a)*q[0]/100, by+math.sin(a)*q[0]/100, bz-q[1]/100))
    for i in range(n):
        for j in range(3): fs.append((i*4+j, ((i+1) % n)*4+j, ((i+1) % n)*4+j+1, i*4+j+1))
    me.from_pydata(vs, [], fs); o = bpy.data.objects.new("bell", me); sc.collection.objects.link(o); o.modifiers.new("s", "SOLIDIFY").thickness = .035; ss = o.modifiers.new("u", "SUBSURF"); ss.levels = ss.render_levels = 2; done(o, BRASS, True); ball(640, 313, 0, 6, BRASS); torus(640, 257, 0, 6, 2, BRASS)
    for i, m in enumerate((WOOD, BRASS)): x = 740+i*90; cut(gear(x, 290, 30, 9), 0, .16, m, .02, [ring(x, 290, 9)[::-1]]); cyl(x, 290, 0, 12, .24, paint(OX), "Y")
    for i, m in enumerate((WOOD, BRASS)): cut(star(940+i*100, 290, 38), 0, .16, m, .03); ball(940+i*100, 290, -.08, 7, paint(OX))
    torus(1150, 290, 0, 26, 5, BRASS); torus(1150, 257, 0, 6, 2, BRASS)
    pts = [(1240+math.sin(i/12*2*math.pi)*20, 320-i*.72, -math.cos(i/12*2*math.pi)*.2) for i in range(72)]; wire(pts, 0, 3.6, BRASS)    # coil
    box(1310, 280, 70, 12, -.38, .38, paint(OX)); box(1410, 280, 70, 12, -.38, .38, WOOD)
    box(1520, 250, 190, 44, -.45, .45, paint(OX)); box(1514, 248, 202, 9, -.5, .5, WOOD); [cyl(1552+i*42, 275, -.46, 11, .05, BRASS) for i in range(4)]; [cyl(1552+i*42, 275, -.49, 8, .03, mat("dial", "#f6efe0", "gloss")) for i in range(4)]
    cyl(1790, 275, 0, 16, .16, BRASS); cyl(1790, 275, -.05, 9, .16, paint(OX))                    # pulley
    box(60, 420, 146, 22, -.5, .5, BRASS); box(240, 420, 146, 22, -.5, .5, WOOD)                 # lift on, off
    box(420, 420, 20.5, 15, -.4, .4, paint(MUST), .02); box(460, 420, 20.5, 15, -.4, .4, paint(OX), .02)
    box(520, 420, 220, 20, -.45, .45, mat("ice", None, "resin"), .04)                             # shelf
    cut([(800, 625), (799, 446), (811, 420), (823, 446), (822, 625)], 0, .5, mat("ice", None, "resin"), .03)
    [wire([(815, 470+i*38), (806, 477+i*38), (815, 484+i*38)], -.27, 1.8, BRASS) for i in range(4)]
    for i in range(4): cut(star(880+i*50, 440, 15, 3, .55), 0, .12, mat("ice", None, "resin"), .02)
    for i in range(6):                                                                            # paper windmill frames
        x = 140+i*130; cx, cy = x, 700
        for k in range(4):
            a = i/6*math.pi/2+k*math.pi/2; p = lambda r, t: (cx+math.cos(a+t)*r, cy+math.sin(a+t)*r); cut([p(3, 0), p(42, .05), p(40, .75), p(14, .95)], -.05*(k % 2), .03, paint([OX, IVORY][k % 2]), .008)
        cyl(cx, cy, -.12, 6, .1, BRASS)
    cut([(1130, 424), (1156, 424), (1143, 442)], 0, .12, BRASS, .02)
{"plate": plate, "atlas": atlas, "ground": ground}[mode]()
# ---- light and camera ------------------------------------------------------
def lamp(loc, target, size, power, col):
    d = bpy.data.lights.new("a", "AREA"); d.size = size; d.energy = power; d.color = col; o = bpy.data.objects.new("a", d); o.location = loc; o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o)
lamp((-3, -12, 19), (9, 1.5, 5), 3.2, 4700, (1, .87, .72)); lamp((24, -13, 8), (10, 1, 5), 9, 900, (.66, .78, 1))
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = (.82, .72, .7, 1); bg.inputs[1].default_value = .5
cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = 19.2; co = bpy.data.objects.new("c", cam); co.rotation_euler = (math.pi/2-T, 0, 0); t = at(960, 540, 0); co.location = (t[0], -30*C, t[2]+30*S); sc.collection.objects.link(co); sc.camera = co
sc.render.engine = "CYCLES"; pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "OPTIX"; pr.get_devices()
for d in pr.devices: d.use = d.type == "OPTIX"
sc.cycles.device = "GPU"; sc.cycles.samples = int(spp); sc.cycles.use_denoising = True; sc.cycles.max_bounces = 7
sc.render.resolution_x, sc.render.resolution_y = 2560, 1440; sc.render.resolution_percentage = int(pct); sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = .35
sc.render.film_transparent = mode != "plate"; sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB" if mode == "plate" else "RGBA"; sc.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
