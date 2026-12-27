"""Modelo paramétrico de Feld.

Todas las cotas llegan en milímetros desde geometry.json (generado por
export-geometry.ts). Blender trabaja en metros: MM hace la conversión.

Ejes: x hacia la derecha visto de frente, y hacia atrás, z hacia arriba.
El origen del monitor es el centro de su cara frontal.
"""

import json
import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon

HERE = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(HERE, "geometry.json"), encoding="utf-8") as fh:
    GEO = json.load(fh)
MM = 0.001


# --- Contornos 2D -----------------------------------------------------------


def rrect(w, h, r, cx=0.0, cz=0.0, n=9, k=2.35):
    """Rectángulo con esquinas de curvatura continua (superelipse de grado k)."""
    r = max(0.05, min(r, w / 2, h / 2))
    out = []
    for sx, sz, start in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
        for i in range(n + 1):
            t = i / n * math.pi / 2
            if start % 2:
                t = math.pi / 2 - t
            a = r * math.cos(t) ** (2 / k)
            b = r * math.sin(t) ** (2 / k)
            out.append((cx + sx * (w / 2 - r + a), cz + sz * (h / 2 - r + b)))
    return out


def circle(d, cx=0.0, cz=0.0, n=48):
    return [
        (cx + d / 2 * math.cos(2 * math.pi * i / n), cz + d / 2 * math.sin(2 * math.pi * i / n))
        for i in range(n)
    ]


def dport(w, h, cx, cz, cut=2.2):
    x0, x1, z0, z1 = cx - w / 2, cx + w / 2, cz - h / 2, cz + h / 2
    return [(x1, z1), (x0, z1), (x0, z0 + cut), (x0 + cut, z0), (x1, z0)]


def rectangle(w, h, cx=0.0, cz=0.0):
    return [
        (cx + w / 2, cz + h / 2),
        (cx - w / 2, cz + h / 2),
        (cx - w / 2, cz - h / 2),
        (cx + w / 2, cz - h / 2),
    ]


# --- Constructor de mallas --------------------------------------------------

PLANES = {
    "xz": lambda a, b, d: Vector((a * MM, d * MM, b * MM)),  # avanza en y
    "xy": lambda a, b, d: Vector((a * MM, b * MM, d * MM)),  # avanza en z
    "yz": lambda a, b, d: Vector((d * MM, a * MM, b * MM)),  # avanza en x
}


class Solid:
    """Acumula anillos, los une y los cierra. `mat` indexa la lista de materiales."""

    def __init__(self, plane="xz"):
        self.to3d = PLANES[plane]
        self.v, self.f, self.m = [], [], []

    def ring(self, pts, d):
        start = len(self.v)
        self.v += [self.to3d(a, b, d) for a, b in pts]
        return list(range(start, len(self.v)))

    def bridge(self, a, b, mat=0):
        n = len(a)
        for i in range(n):
            j = (i + 1) % n
            self.f.append((a[i], a[j], b[j], b[i]))
            self.m.append(mat)

    def loft(self, sections, mat=0):
        """sections: [(contorno, profundidad), ...] con la misma cantidad de puntos."""
        rings = [self.ring(pts, d) for pts, d in sections]
        for a, b in zip(rings, rings[1:]):
            self.bridge(a, b, mat)
        return rings

    def cap(self, outer, holes=(), mat=0):
        loops = [outer, *holes]
        flat = [i for loop in loops for i in loop]
        for tri in tessellate_polygon([[self.v[i] for i in loop] for loop in loops]):
            self.f.append(tuple(flat[i] for i in tri))
            self.m.append(mat)

    def build(self, name, mats, parent=None, angle=34):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.v, [], self.f)
        for mat in mats:
            mesh.materials.append(mat)
        mesh.polygons.foreach_set("material_index", self.m)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(mesh)
        bm.free()
        return finish(mesh, name, parent, angle)


def finish(mesh, name, parent=None, angle=34):
    mesh.shade_smooth()
    mesh.set_sharp_from_angle(angle=math.radians(angle))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    wn = obj.modifiers.new("normales", "WEIGHTED_NORMAL")
    wn.keep_sharp = True
    wn.weight = 100
    if parent:
        obj.parent = parent
    return obj


def arc(r, steps=5):
    """Pares (avance, retiro) de un cuarto de círculo de radio r."""
    return [
        (r * math.sin(i / steps * math.pi / 2), r * (1 - math.cos(i / steps * math.pi / 2)))
        for i in range(steps + 1)
    ]


def slab(plane, outline, d0, d1, r0, r1, mats, name, parent=None, mat=0):
    """Placa entre d0 y d1 con cantos redondeados r0 y r1. outline(inset) da el contorno."""
    s = Solid(plane)
    lo = [(outline(r0 - a), d0 + b) for a, b in arc(r0)] if r0 else [(outline(0), d0)]
    hi = [(outline(b), d1 - r1 + a) for a, b in arc(r1)] if r1 else [(outline(0), d1)]
    rings = s.loft(lo + hi, mat)
    s.cap(rings[0], mat=mat)
    s.cap(rings[-1], mat=mat)
    return s.build(name, mats, parent)


def cylinder(plane, d, d0, d1, r, mats, name, parent=None, cx=0.0, cz=0.0, n=72):
    return slab(plane, lambda i: circle(d - 2 * i, cx, cz, n), d0, d1, r, r, mats, name, parent)


def text(body, size_mm, loc_mm, mat, parent=None, align="LEFT", rot=(90, 0, 180), spacing=1.0, bold=0.0):
    """Texto plano, legible desde atrás por defecto. size_mm es la altura de caja."""
    path = os.path.join(HERE, "fonts", "InstrumentSans-latin.woff2")
    font = next((f for f in bpy.data.fonts if f.name.startswith("Instrument")), None)
    font = font or bpy.data.fonts.load(path)
    cu = bpy.data.curves.new("texto", "FONT")
    cu.body, cu.font, cu.size = body, font, size_mm * MM
    cu.align_x, cu.align_y, cu.space_character = align, "CENTER", spacing
    cu.offset = bold * MM
    cu.materials.append(mat)
    obj = bpy.data.objects.new("texto", cu)
    obj.rotation_euler = [math.radians(a) for a in rot]
    obj.location = [c * MM for c in loc_mm]
    bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


# --- Materiales -------------------------------------------------------------


def principled(name, **inputs):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    for key, value in inputs.items():
        key = key.replace("_", " ")
        bsdf.inputs[key].default_value = (*value, 1.0) if isinstance(value, tuple) else value
    return mat


def add_bump(mat, height, strength, distance):
    nt = mat.node_tree
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = distance
    nt.links.new(height, bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], nt.nodes["Principled BSDF"].inputs["Normal"])
    return bump


def noise(mat, scale, detail=2.0, rough=0.5, coords="Object"):
    nt = mat.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tex = nt.nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = scale
    tex.inputs["Detail"].default_value = detail
    tex.inputs["Roughness"].default_value = rough
    nt.links.new(tc.outputs[coords], tex.inputs["Vector"])
    return tex.outputs["Fac"]


def ramp(mat, fac, lo, hi):
    nt = mat.node_tree
    node = nt.nodes.new("ShaderNodeMapRange")
    node.inputs["To Min"].default_value = lo
    node.inputs["To Max"].default_value = hi
    nt.links.new(fac, node.inputs["Value"])
    return node.outputs["Result"]


def materials(macro=False):
    """Juego de materiales del producto. `macro` agrega el grano del arenado, de 0 a 1."""
    alu = principled("aluminio", Base_Color=(0.70, 0.705, 0.715), Metallic=1.0, Roughness=0.36)
    if not alu.get("listo"):
        alu["listo"] = True
        nt = alu.node_tree
        rough = ramp(alu, noise(alu, 9, 2), 0.35, 0.375)
        nt.links.new(rough, nt.nodes["Principled BSDF"].inputs["Roughness"])
        if macro:
            add_bump(alu, noise(alu, 5200, 2, 0.6), 0.22 * macro, 0.00004)
    return {
        "alu": alu,
        "steel": principled("acero", Base_Color=(0.62, 0.61, 0.59), Metallic=1.0, Roughness=0.24),
        "gold": principled("oro", Base_Color=(0.83, 0.60, 0.26), Metallic=1.0, Roughness=0.28),
        "dark": principled("interior", Base_Color=(0.006, 0.006, 0.007), Roughness=0.62),
        "plastic": principled("plastico", Base_Color=(0.014, 0.014, 0.015), Roughness=0.42),
        "rubber": principled("goma", Base_Color=(0.02, 0.02, 0.021), Roughness=0.75),
        "etch": principled("grabado", Base_Color=(0.055, 0.056, 0.06), Metallic=0.35, Roughness=0.6),
        "mask": principled(
            "borde", Base_Color=(0.0022, 0.0022, 0.0025), Roughness=0.045, Specular_IOR_Level=0.2
        ),
    }


def screen_material(color=(0.0, 0.0, 0.0), image=None, strength=1.0, glass="standard"):
    """Pantalla: emisión más el reflejo del vidrio, pulido o nanotexturado."""
    mat = principled("pantalla", Base_Color=(0.002, 0.002, 0.002), Roughness=0.045, Specular_IOR_Level=0.14)
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    if glass == "nano":
        bsdf.inputs["Roughness"].default_value = 0.34
        bsdf.inputs["Specular IOR Level"].default_value = 0.30
    bsdf.inputs["Emission Color"].default_value = (*color, 1.0)
    bsdf.inputs["Emission Strength"].default_value = strength
    if image:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(image, check_existing=True)
        tex.extension = "EXTEND"
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    return mat


# --- Monitor ----------------------------------------------------------------


def port_outline(port, grow=0.0):
    bay = GEO["portBay"]
    cx = -(bay["centerXMm"] - bay["widthMm"] / 2 + port["offsetMm"])
    cz = bay["centerZMm"]
    kind = port["kind"]
    if kind == "usb-c":
        return rrect(9.2 + grow, 3.4 + grow, 1.7 + grow / 2, cx, cz, n=8, k=2)
    if kind == "displayport":
        return dport(17.0 + grow, 5.8 + grow, cx, cz)
    if kind == "power":
        return rrect(27.0 + grow, 20.0 + grow, 2.0, cx, cz, n=4)
    return circle(6.6 + grow, cx, cz, 32)


def build_port(port, floor_y, m, parent):
    """Conector con su cavidad. Se abre hacia atrás (+y) desde el piso de la bahía."""
    bay = GEO["portBay"]
    cx = -(bay["centerXMm"] - bay["widthMm"] / 2 + port["offsetMm"])
    cz = bay["centerZMm"]
    kind = port["kind"]
    s = Solid("xz")
    if kind in ("usb-c", "displayport"):
        lip = floor_y + 0.12
        rings = s.loft(
            [
                (port_outline(port, 0.0), floor_y - 0.4),
                (port_outline(port, -0.1), lip),
                (port_outline(port, -0.55), lip),
                (port_outline(port, -0.7), lip - 0.15),
                (port_outline(port, -0.7), floor_y - 6.2),
            ]
        )
        s.cap(rings[-1], mat=1)
        s.build("conector", [m["steel"], m["dark"]], parent)
        w, h = (6.6, 0.75) if kind == "usb-c" else (11.6, 1.5)
        slab("xz", lambda i: rrect(w - 2 * i, h - 2 * i, 0.3, cx, cz, n=3), floor_y - 6, floor_y - 1.1,
             0, 0.2, [m["plastic"]], "lengueta", parent)
        slab("xz", lambda i: rectangle(w - 1.0, h + 0.05, cx, cz), floor_y - 4.6, floor_y - 1.9,
             0, 0, [m["gold"]], "contactos", parent)
    elif kind == "power":
        def cavity(g):
            w, h, cut = 23.6 + g, 15.6 + g, 4.2
            x0, x1, z0, z1 = cx - w / 2, cx + w / 2, cz - h / 2, cz + h / 2
            return [(x1, z1 - cut), (x1 - cut, z1), (x0 + cut, z1), (x0, z1 - cut), (x0, z0), (x1, z0)]
        outer = s.loft([(port_outline(port), floor_y - 0.4), (port_outline(port), floor_y + 0.25),
                        (port_outline(port, -0.5), floor_y + 0.5)])
        inner = s.loft([(cavity(0.6), floor_y + 0.5), (cavity(0), floor_y + 0.2), (cavity(-0.4), floor_y - 13)])
        s.cap(outer[-1], [inner[0]])
        s.cap(inner[-1], mat=1)
        s.build("corriente", [m["plastic"], m["dark"]], parent, angle=20)
        for dx, dz in ((0, 2.4), (-7, -1.6), (7, -1.6)):
            slab("xz", lambda i, dx=dx, dz=dz: rectangle(2 - 2 * i, 4 - 2 * i, cx + dx, cz + dz),
                 floor_y - 13, floor_y - 3.4, 0, 0.4, [m["steel"]], "espiga", parent)
    else:
        rings = s.loft([(circle(6.6, cx, cz, 32), floor_y - 0.4), (circle(6.4, cx, cz, 32), floor_y + 0.3),
                        (circle(4.0, cx, cz, 32), floor_y + 0.3), (circle(3.6, cx, cz, 32), floor_y + 0.05),
                        (circle(3.6, cx, cz, 32), floor_y - 9)])
        s.cap(rings[-1], mat=1)
        s.build("audio", [m["plastic"], m["dark"]], parent)


def vent_layout(model):
    v = GEO["vent"]
    cols = int((model["widthMm"] - 2 * v["sideMarginMm"]) // v["pitchMm"])
    w, h = cols * v["pitchMm"], v["rows"] * v["pitchMm"]
    cz = model["heightMm"] / 2 - v["topMarginMm"] - h / 2
    return cols, v["rows"], w, h, cz


def build_vent(model, m, parent):
    """Placa perforada: una celda cuadrada con agujero circular, repetida."""
    v = GEO["vent"]
    cols, rows, w, h, cz = vent_layout(model)
    p, r, depth, seg = v["pitchMm"], v["holeDiameterMm"] / 2, model["depthMm"], 16
    cell = []
    for i in range(seg):
        a = 2 * math.pi * (i + 0.5) / seg
        c, s_ = math.cos(a), math.sin(a)
        k = (p / 2) / max(abs(c), abs(s_))
        cell.append((c, s_, c * k, s_ * k))
    # Las esquinas de la celda se insertan para que el borde quede cerrado.
    s = Solid("xz")
    for col in range(cols):
        for row in range(rows):
            x = -w / 2 + (col + 0.5) * p
            z = cz - h / 2 + (row + 0.5) * p
            edge = [(x + e[2], z + e[3]) for e in cell]
            rings = [
                s.ring(edge, depth),
                s.ring([(x + e[0] * (r + 0.18), z + e[1] * (r + 0.18)) for e in cell], depth),
                s.ring([(x + e[0] * r, z + e[1] * r) for e in cell], depth - 0.18),
                s.ring([(x + e[0] * r, z + e[1] * r) for e in cell], depth - 2.2),
            ]
            for a, b in zip(rings, rings[1:]):
                s.bridge(a, b)
            for sx, sz, i in ((1, 1, 1), (-1, 1, 5), (-1, -1, 9), (1, -1, 13)):
                corner = s.ring([(x + sx * p / 2, z + sz * p / 2)], depth)[0]
                s.f.append((rings[0][i], corner, rings[0][(i + 1) % seg]))
                s.m.append(0)
    s.build("rejilla", [m["alu"]], parent, angle=40)
    back = Solid("xz")
    back.cap(back.ring(rectangle(w + 2, h + 2, 0, cz), depth - 2.6))
    back.build("fondo rejilla", [m["dark"]], parent)


def build_monitor(model_id, m, screen, axis_z=314.0, mount="stand", detail=True):
    model = GEO["models"][model_id]
    W, H, D = model["widthMm"], model["heightMm"], model["depthMm"]
    rim, R, corner = GEO["bezel"]["aluminiumMm"], 4.5, 9.0
    root = bpy.data.objects.new(f"{model_id}", None)
    bpy.context.scene.collection.objects.link(root)
    root.location = (0, 0, axis_z * MM)

    def outline(i):
        return rrect(W - 2 * i, H - 2 * i, corner - i)

    # Carcasa: labio frontal, junta entre marco y trasera, canto posterior redondeado.
    s = Solid("xz")
    joint = 8.5
    sections = [(outline(rim), 1.4), (outline(rim), 0.16), (outline(rim - 0.12), 0.04), (outline(rim - 0.25), 0.0)]
    sections += [(outline(0.5 - a), b) for a, b in arc(0.5)]
    sections += [(outline(0), joint - 0.16), (outline(0.4), joint - 0.1), (outline(0.4), joint + 0.1), (outline(0), joint + 0.16)]
    sections += [(outline(b), D - R + a) for a, b in arc(R, 9)]
    shell = s.loft(sections)

    field, bay = GEO["mountField"], GEO["portBay"]
    bx, bz = -bay["centerXMm"], bay["centerZMm"]

    def pocket(w, h, r, cx, cz, depth, edge=0.45):
        secs = [(rrect(w + 2 * (edge - a), h + 2 * (edge - a), r + edge - a, cx, cz), D - b) for a, b in arc(edge, 4)]
        secs.append((rrect(w, h, r, cx, cz), D - depth))
        return s.loft(secs)

    field_rings = pocket(field["sizeMm"], field["sizeMm"], field["cornerRadiusMm"], 0, 0, field["depthMm"])
    bay_rings = pocket(bay["widthMm"], bay["heightMm"], bay["cornerRadiusMm"], bx, bz, bay["depthMm"])
    _, _, vw, vh, vz = vent_layout(model)
    vent_ring = s.ring(rectangle(vw, vh, 0, vz), D)
    s.cap(shell[-1], [field_rings[0], bay_rings[0], vent_ring])

    vesa = field["vesaPatternMm"] / 2
    screws = []
    for sx in (-1, 1):
        for sz in (-1, 1):
            y = D - field["depthMm"]
            hole = s.loft([(circle(7.0, sx * vesa, sz * vesa, 28), y), (circle(4.4, sx * vesa, sz * vesa, 28), y - 1.2),
                           (circle(4.4, sx * vesa, sz * vesa, 28), y - 9)])
            s.cap(hole[-1], mat=1)
            screws.append(hole[0])
    s.cap(field_rings[-1], screws)

    floor = D - bay["depthMm"]
    port_holes = [s.ring(port_outline(p), floor) for p in model["ports"]]
    s.cap(bay_rings[-1], port_holes)
    s.build("carcasa", [m["alu"], m["dark"]], root, angle=28)

    for port in model["ports"]:
        build_port(port, floor, m, root)
        cx = bx + bay["widthMm"] / 2 - port["offsetMm"]
        text(str(port["number"]), 3.6, (cx, D + 0.012, bz - bay["heightMm"] / 2 - 5.2), m["etch"], root, "CENTER")
    if detail:
        build_vent(model, m, root)

    # Vidrio frontal: borde negro y zona activa.
    g = Solid("xz")
    rings = g.loft([(outline(rim + 0.12), 1.3), (outline(rim + 0.12), 0.28), (outline(rim + 0.24), 0.12), (outline(rim + 0.45), 0.07)])
    active = g.ring(rectangle(model["activeWidthMm"], model["activeHeightMm"]), 0.07)
    g.cap(rings[-1], [active])
    g.build("vidrio", [m["mask"]], root)
    aw, ah = model["activeWidthMm"] * MM / 2, model["activeHeightMm"] * MM / 2
    mesh = bpy.data.meshes.new("pantalla")
    mesh.from_pydata([(-aw, 0.00007, -ah), (aw, 0.00007, -ah), (aw, 0.00007, ah), (-aw, 0.00007, ah)], [], [(0, 1, 2, 3)])
    uv = mesh.uv_layers.new(name="UVMap")
    for loop, co in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))):
        loop.uv = co
    mesh.materials.append(screen)
    panel = bpy.data.objects.new("pantalla", mesh)
    bpy.context.scene.collection.objects.link(panel)
    panel.parent = root

    # Grabado láser: marca, modelo y tensión. Sin sellos de certificación.
    names = {"feld-27": "Feld 27", "feld-32-ref": "Feld 32 Reference", "feld-38-wide": "Feld 38 Wide"}
    lx, lz = W / 2 - 36, -H / 2 + 30
    text("Feld", 17, (lx, D + 0.012, lz), m["etch"], root, spacing=0.97, bold=0.16)
    text(f"{names[model_id]}   100-240 V   50/60 Hz", 4.2, (lx - 0.4, D + 0.012, lz - 13.5), m["etch"], root)

    if mount == "vesa":
        plate = lambda i: rrect(118 - 2 * i, 118 - 2 * i, 5)
        slab("xz", plate, D - field["depthMm"], D + 1.6, 0, 0.6, [m["alu"]], "placa vesa", root)
        for sx in (-1, 1):
            for sz in (-1, 1):
                cylinder("xz", 7.4, D + 1.6, D + 3.8, 0.5, [m["steel"]], "tornillo", root, sx * vesa, sz * vesa, 40)
                cylinder("xz", 3.0, D + 3.7, D + 3.85, 0.02, [m["dark"]], "hexagono", root, sx * vesa, sz * vesa, 6)
    return root


# --- Peanas -----------------------------------------------------------------


def build_stand(kind, model_id, m, axis_z=314.0):
    """kind: fixed, pro-height o pro-pivot. Misma base y misma columna en las tres."""
    D = GEO["models"][model_id]["depthMm"]
    st = GEO["stand"]
    base, col = st["base"], st["column"]
    yc = D + col["behindChassisMm"]
    by = yc + col["toBaseRearEdgeMm"] - base["sizeMm"] / 2
    size, pad, top = base["sizeMm"], 1.2, base["thicknessMm"] + 1.2
    root = bpy.data.objects.new("peana", None)
    bpy.context.scene.collection.objects.link(root)

    slab("xy", lambda i: rrect(size - 8 - 2 * i, size - 8 - 2 * i, 8, 0, by), 0, pad, 0, 0, [m["rubber"]], "apoyo", root)
    slab("xy", lambda i: rrect(size - 2 * i, size - 2 * i, base["cornerRadiusMm"] - i, 0, by),
         pad, top, 0.5, 0.9, [m["alu"]], "base", root)

    adjustable = kind != "fixed"
    height = st["minAxisHeightMm"] + st["travelMm"] + 30 if adjustable else axis_z + 27
    dia = col["diameterMm"]
    s = Solid("xy")
    n = 96
    rings = s.loft([(circle(dia - 1.4, 0, yc, n), top - 0.2), (circle(dia - 1.4, 0, yc, n), top + 0.7),
                    (circle(dia, 0, yc, n), top + 0.9)]
                   + [(circle(dia - 2 * b, 0, yc, n), height - 1.2 + a) for a, b in arc(1.2)])
    s.cap(rings[-1])
    s.build("columna", [m["alu"]], root)

    if adjustable:
        # Escala grabada: el recorrido se lee en la columna.
        t = Solid("xy")
        rad = dia / 2 + 0.03
        lo = st["minAxisHeightMm"]
        for i in range(0, st["travelMm"] + 1, 5):
            half = math.radians(15 if i % 20 == 0 else 10 if i % 10 == 0 else 6)
            z = lo - 40 + i
            steps = 8
            lower = [(rad * math.sin(half * (2 * j / steps - 1)), yc + rad * math.cos(half * (2 * j / steps - 1))) for j in range(steps + 1)]
            a, b = t.ring(lower, z - 0.16), t.ring(lower, z + 0.16)
            for j in range(steps):
                t.f.append((a[j], a[j + 1], b[j + 1], b[j]))
                t.m.append(0)
        t.build("escala", [m["etch"]], root)

    # Carro, brazo y bisagra a la altura del eje.
    collar = 52
    s = Solid("xy")
    zc, half_h = axis_z, 21
    prof = [(circle(collar - 2 * b, 0, yc, n), zc - half_h + 1.4 - a) for a, b in reversed(arc(1.4))]
    prof += [(circle(collar, 0, yc, n), zc - 0.5), (circle(collar - 0.9, 0, yc, n), zc - 0.35),
             (circle(collar - 0.9, 0, yc, n), zc + 0.35), (circle(collar, 0, yc, n), zc + 0.5)]
    prof += [(circle(collar - 2 * b, 0, yc, n), zc + half_h - 1.4 + a) for a, b in arc(1.4)]
    rings = s.loft(prof)
    inner = [s.ring(circle(dia + 0.5, 0, yc, n), z) for z in (zc - half_h, zc + half_h)]
    s.cap(rings[0], [inner[0]])
    s.cap(rings[-1], [inner[1]])
    s.build("carro", [m["alu"]], root)

    hinge = D + 19
    slab("xz", lambda i: rrect(38 - 2 * i, 24 - 2 * i, 4, 0, zc), hinge, yc - 18, 0, 0, [m["alu"]], "brazo", root)
    slab("xz", lambda i: rrect(46 - 2 * i, 24 - 2 * i, 4, 0, zc), D + 1.5, hinge, 0, 0, [m["alu"]], "oreja", root)
    s = Solid("yz")
    L, d = 33, 26
    ring = lambda dd: circle(dd, hinge, zc, 72)
    half = [(ring(d), 0.0), (ring(d), L - 0.8), (ring(d - 0.5), L - 0.2), (ring(d - 1.6), L), (ring(d - 5), L), (ring(d - 5.4), L - 0.8)]
    for sign in (1, -1):
        rings = s.loft([(pts, sign * x) for pts, x in half])
        s.cap(rings[-1], mat=1)
    s.build("bisagra", [m["alu"], m["steel"]], root)

    y0, y1 = D - GEO["mountField"]["depthMm"], D + 2.4
    if kind == "pro-pivot":
        cylinder("xz", 128, y0, y1, 0.8, [m["alu"]], "plato", root, 0, zc, 128)
        t = Solid("xz")
        for a in range(0, 360, 6):
            major = a % 90 == 0
            r0, r1, w = 53 if major else 57, 61, 0.5 if major else 0.32
            c, s_ = math.cos(math.radians(a)), math.sin(math.radians(a))
            t.cap(t.ring([(c * r - s_ * o, zc + s_ * r + c * o) for r, o in ((r0, -w), (r1, -w), (r1, w), (r0, w))], y1 + 0.012))
        t.build("marcas", [m["etch"]], root)
    else:
        slab("xz", lambda i: rrect(116 - 2 * i, 116 - 2 * i, 6 - i, 0, zc), y0, y1, 0, 0.8, [m["alu"]], "plato", root)
    return root


# --- Cable ------------------------------------------------------------------


def smooth_path(points, per=14):
    """Catmull-Rom centrípeta sobre puntos en milímetros."""
    pts = [Vector(p) for p in points]
    pts = [pts[0] * 2 - pts[1], *pts, pts[-1] * 2 - pts[-2]]
    out = []
    for p0, p1, p2, p3 in zip(pts, pts[1:], pts[2:], pts[3:]):
        t1 = (p1 - p0).length ** 0.5
        t2 = t1 + (p2 - p1).length ** 0.5
        t3 = t2 + (p3 - p2).length ** 0.5
        for i in range(per):
            t = t1 + (t2 - t1) * i / per
            a1 = p0 * ((t1 - t) / t1) + p1 * (t / t1)
            a2 = p1 * ((t2 - t) / (t2 - t1)) + p2 * ((t - t1) / (t2 - t1))
            a3 = p2 * ((t3 - t) / (t3 - t2)) + p3 * ((t - t2) / (t3 - t2))
            b1 = a1 * ((t2 - t) / t2) + a2 * (t / t2)
            b2 = a2 * ((t3 - t) / (t3 - t1)) + a3 * ((t - t1) / (t3 - t1))
            out.append(b1 * ((t2 - t) / (t2 - t1)) + b2 * ((t - t1) / (t2 - t1)))
    out.append(pts[-2])
    return out


def build_cable(points, dia, mat, parent=None, seg=22):
    path = smooth_path(points)
    verts, faces, uvs = [], [], []
    normal, length = Vector((0, 0, 1)), 0.0
    for i, p in enumerate(path):
        tangent = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        normal = (normal - tangent * normal.dot(tangent)).normalized()
        side = tangent.cross(normal)
        if i:
            length += (p - path[i - 1]).length
        for j in range(seg):
            a = 2 * math.pi * j / seg
            verts.append((p + (normal * math.cos(a) + side * math.sin(a)) * dia / 2) * MM)
        if i:
            for j in range(seg):
                k = (j + 1) % seg
                faces.append(((i - 1) * seg + j, (i - 1) * seg + k, i * seg + k, i * seg + j))
                prev = length - (p - path[i - 1]).length
                uvs += [(prev, j / seg), (prev, (j + 1) / seg), (length, (j + 1) / seg), (length, j / seg)]
    mesh = bpy.data.meshes.new("cable")
    mesh.from_pydata(verts, [], faces)
    layer = mesh.uv_layers.new(name="UVMap")
    for loop, co in zip(layer.data, uvs):
        loop.uv = co
    mesh.materials.append(mat)
    mesh.shade_smooth()
    obj = bpy.data.objects.new("cable", mesh)
    bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def braid_material(name, color):
    """Malla trenzada: dos hélices cruzadas sobre el UV (mm de largo, vuelta)."""
    mat = principled(name, Base_Color=color, Roughness=0.72, Specular_IOR_Level=0.25)
    if mat.get("listo"):
        return mat
    mat["listo"] = True
    nt = mat.node_tree
    uv = nt.nodes.new("ShaderNodeUVMap")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(uv.outputs["UV"], sep.inputs["Vector"])

    def math_node(op, a, b=None):
        node = nt.nodes.new("ShaderNodeMath")
        node.operation = op
        for i, value in enumerate((a, b)):
            if value is None:
                continue
            if isinstance(value, (int, float)):
                node.inputs[i].default_value = value
            else:
                nt.links.new(value, node.inputs[i])
        return node.outputs["Value"]

    along = math_node("MULTIPLY", sep.outputs["X"], 2 * math.pi / 2.6)
    around = math_node("MULTIPLY", sep.outputs["Y"], 2 * math.pi * 6)
    a = math_node("SINE", math_node("ADD", along, around))
    b = math_node("SINE", math_node("SUBTRACT", along, around))
    height = math_node("ABSOLUTE", math_node("MULTIPLY", a, b))
    add_bump(mat, height, 1.0, 0.0006)
    shade = nt.nodes.new("ShaderNodeMix")
    shade.data_type = "RGBA"
    shade.inputs["A"].default_value = (*[c * 0.10 for c in color], 1)
    shade.inputs["B"].default_value = (*color, 1)
    nt.links.new(math_node("POWER", height, 0.5), shade.inputs["Factor"])
    nt.links.new(shade.outputs["Result"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    return mat


def build_usb_c_cable(model_id, port_number, axis_z, route, m, pull=0.0):
    """Cable Thunderbolt enchufado. `pull` lo aleja del puerto, en milímetros."""
    model, bay = GEO["models"][model_id], GEO["portBay"]
    port = next(p for p in model["ports"] if p["number"] == port_number)
    x = -(bay["centerXMm"] - bay["widthMm"] / 2 + port["offsetMm"])
    z = axis_z + bay["centerZMm"]
    y = model["depthMm"] - bay["depthMm"] + pull
    root = bpy.data.objects.new("cable tb5", None)
    bpy.context.scene.collection.objects.link(root)
    slab("xz", lambda i: rrect(8.3 - 2 * i, 2.4 - 2 * i, 1.2 - i, x, z, n=8, k=2), y - 5, y + 0.6, 0.2, 0, [m["steel"]], "ficha", root)
    slab("xz", lambda i: rrect(11.8 - 2 * i, 6.4 - 2 * i, 3.2 - i, x, z, n=10, k=2), y + 0.6, y + 23, 0.5, 0.9, [m["alu"]], "cuerpo", root)
    cylinder("xz", 5.4, y + 22.4, y + 29, 0.5, [m["rubber"]], "alivio", root, x, z, 40)
    start = [(x, y + 26, z), (x, y + 44, z - 1)]
    follow = [(px, py + pull * max(0.0, 1 - i * 0.22), pz) for i, (px, py, pz) in enumerate(route)]
    build_cable(start + follow, 4.7, braid_material("trenzado", (0.86, 0.060, 0.014)), root)
    return root


# --- Accesorios -------------------------------------------------------------


def port_position(model_id, number):
    """Centro del puerto en coordenadas del monitor (x, z) y piso de la bahía (y)."""
    model, bay = GEO["models"][model_id], GEO["portBay"]
    port = next(p for p in model["ports"] if p["number"] == number)
    return -(bay["centerXMm"] - bay["widthMm"] / 2 + port["offsetMm"]), bay["centerZMm"], model["depthMm"] - bay["depthMm"]


def build_light_bar(model_id, m, parent):
    """Barra de luz: perfil de aluminio sobre el canto, contrapeso atrás y cable al puerto 5."""
    model, bar = GEO["models"][model_id], GEO["lightBar"]
    D, top = model["depthMm"], model["heightMm"] / 2
    length, sec = bar["lengthMm"], bar["sectionMm"]
    cy, cz = -2.0, top + bar["gapMm"] + sec["height"] / 2
    profile = lambda i: rrect(sec["depth"] - 2 * i, sec["height"] - 2 * i, 6.2 - i, cy, cz, n=10)
    slab("yz", profile, -length / 2, length / 2, 0.9, 0.9, [m["alu"]], "barra", parent)
    # Franja de luz hundida en la cara inferior, volcada hacia la mesa.
    glow = principled("led", Base_Color=(0.9, 0.9, 0.9), Emission_Color=(1.0, 0.90, 0.76), Emission_Strength=7.0)
    strip, half = Solid("xy"), (length - 26) / 2
    for side in (-1, 1):  # se interrumpe donde está el apoyo
        strip.cap(strip.ring(rectangle(half - 44, 7, side * (half + 44) / 2, cy - 5), top + bar["gapMm"] - 0.05))
    strip.build("franja", [glow], parent)
    # Apoyo: puente fino sobre el canto y contrapeso contra la espalda.
    slab("xy", lambda i: rrect(64 - 2 * i, D + 12 - 2 * i, 4, 0, D / 2 + 6), top + 0.3, top + bar["gapMm"] + 1.5, 0.6, 0, [m["alu"]], "puente", parent)
    slab("xz", lambda i: rrect(64 - 2 * i, 58 - 2 * i, 6 - i, 0, top - 20), D + 0.8, D + 13, 0, 1.2, [m["alu"]], "contrapeso", parent)
    # Alimentación: del contrapeso al puerto 5, pegada a la espalda.
    x, z, y = port_position(model_id, bar["portNumber"])
    slab("xz", lambda i: rrect(11 - 2 * i, 6 - 2 * i, 2.8 - i, x, z, n=8, k=2), y + 0.4, y + 17, 0.4, 0.8, [m["plastic"]], "ficha barra", parent)
    route = [(-8, D + 7, top - 47), (-9, D + 7, top - 60), (-34, D + 4, top - 104), (x + 30, D + 4, z + 54), (x + 4, D + 12, z + 22), (x, D + 18, z + 3), (x, y + 24, z), (x, y + 15, z)]
    build_cable(route, 2.6, m["plastic"], parent, seg=14)


def build_hood(model_id, m, parent):
    """Visera: techo y costados con borde en pendiente, terciopelo negro por dentro."""
    model, hood = GEO["models"][model_id], GEO["hood"]
    W, H = model["widthMm"], model["heightMm"]
    t, depth, grip = hood["thicknessMm"], hood["depthMm"], hood["gripMm"]
    shell = principled("visera", Base_Color=(0.017, 0.017, 0.018), Roughness=0.46)
    velvet = principled("terciopelo", Base_Color=(0.004, 0.004, 0.0042), Roughness=1.0, Specular_IOR_Level=0.0)
    gap = 0.3
    x0, z0 = W / 2 + gap, H / 2 + gap

    def panel(plane, outline, d0, d1, inner_at_low, name):
        s = Solid(plane)
        a, b = s.ring(outline, d0), s.ring(outline, d1)
        s.bridge(a, b, 0)
        s.cap(a, mat=1 if inner_at_low else 0)
        s.cap(b, mat=0 if inner_at_low else 1)
        obj = s.build(name, [shell, velvet], parent)
        bevel = obj.modifiers.new("canto", "BEVEL")
        bevel.width, bevel.segments, bevel.limit_method = 0.7 * MM, 3, "ANGLE"

    roof = rectangle(2 * (x0 + t), depth + grip, 0, (grip - depth) / 2)
    panel("xy", roof, z0, z0 + t, True, "techo visera")
    low = -H / 2 + 26
    side = [(-depth, z0), (grip, z0), (grip, low), (-depth * 0.46, low)]
    panel("yz", side, x0, x0 + t, True, "costado visera")
    panel("yz", side, -x0 - t, -x0, False, "costado visera")


# --- Referencias de tamaño --------------------------------------------------


def build_current_monitor(kind, m, screen):
    """Monitor plástico genérico: el que la persona tiene hoy. Sin marca."""
    g = GEO["currentMonitors"][kind]
    W, H, chin = g["widthMm"], g["heightMm"], g["chinMm"]
    body = principled("plastico mate", Base_Color=(0.022, 0.022, 0.024), Roughness=0.5)
    root = bpy.data.objects.new("monitor actual", None)
    bpy.context.scene.collection.objects.link(root)
    bottom = 112
    cz = bottom + H / 2
    slab("xz", lambda i: rrect(W - 2 * i, H - 2 * i, 5, 0, cz, k=2), 0, 38, 1.2, 9, [body], "carcasa", root)
    aw, ah = g["activeWidthMm"] / 2, g["activeHeightMm"] / 2
    az = bottom + chin + ah
    s = Solid("xz")
    s.cap(s.ring(rectangle(aw * 2, ah * 2, 0, az), -0.2))
    s.build("pantalla", [screen], root)
    slab("xz", lambda i: rrect(58 - 2 * i, 210 - 2 * i, 4, 0, 105), 52, 70, 2, 2, [body], "cuello", root)
    slab("xy", lambda i: rrect(236 - 2 * i, 188 - 2 * i, 30 - i, 0, 40), 0, 9, 0.5, 2.5, [body], "pie", root)
    return root


def build_laptop(m, screen):
    """Notebook genérica de 14 pulgadas, abierta a 110 grados."""
    g = GEO["laptop"]
    W, d, t = g["widthMm"], g["depthMm"], g["thicknessMm"]
    root = bpy.data.objects.new("notebook", None)
    bpy.context.scene.collection.objects.link(root)
    slab("xy", lambda i: rrect(W - 2 * i, d - 2 * i, 11 - i, 0, 0), 1.2, t, 2.2, 0.8, [m["alu"]], "base notebook", root)
    slab("xy", lambda i: rectangle(W - 40, 96, 0, 34), t - 0.4, t + 0.25, 0, 0, [m["plastic"]], "teclas", root)
    lid = bpy.data.objects.new("tapa", None)
    bpy.context.scene.collection.objects.link(lid)
    lid.parent = root
    lid.location = (0, (d / 2 - 4) * MM, (t - 1) * MM)
    lid.rotation_euler = (math.radians(-20), 0, 0)
    h = d - 6
    slab("xz", lambda i: rrect(W - 2 * i, h - 2 * i, 11 - i, 0, h / 2), 0, 4.6, 0.5, 1.2, [m["alu"]], "tapa", lid)
    slab("xz", lambda i: rrect(W - 5 - 2 * i, h - 5 - 2 * i, 9, 0, h / 2), -0.15, 0.2, 0, 0, [m["mask"]], "marco", lid)
    s = Solid("xz")
    s.cap(s.ring(rectangle(W - 17, h - 22, 0, h / 2 + 2), -0.3))
    s.build("pantalla", [screen], lid)
    return root
