"""Escenas de Feld: estudio de producto, habitación y carta de grises."""

import math

import bpy
from mathutils import Vector

import feld_model as fm

MM = 0.001


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new("mundo")
    return scene


def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def area(name, loc, target, size, power, color=(1, 1, 1), size_y=None, group=None, spread=180, gradient=False):
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "RECTANGLE"
    data.size, data.size_y = size, size_y or size
    data.energy, data.color, data.spread = power, color, math.radians(spread)
    if gradient:
        # Caja de luz con caída: evita el reflejo plano sobre el aluminio.
        data.use_nodes = True
        nt = data.node_tree
        em = next(n for n in nt.nodes if n.type == "EMISSION")
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        mr = nt.nodes.new("ShaderNodeMapRange")
        nt.links.new(geo.outputs["Parametric"], sep.inputs["Vector"])
        nt.links.new(sep.outputs["X" if gradient == "x" else "Y"], mr.inputs["Value"])
        mr.inputs["To Min"].default_value = 0.08
        mr.inputs["To Max"].default_value = 1.6
        nt.links.new(mr.outputs["Result"], em.inputs["Strength"])
    obj = link(bpy.data.objects.new(name, data))
    obj.location = loc
    obj.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    if group:
        obj.lightgroup = group
    return obj


def camera(loc, target=None, lens=70, shift=(0, 0), fstop=None, focus=None):
    data = bpy.data.cameras.new("camara")
    data.lens, data.sensor_width = lens, 36
    data.shift_x, data.shift_y = shift
    data.clip_start, data.clip_end = 0.01, 50
    obj = link(bpy.data.objects.new("camara", data))
    obj.location = loc
    if target is None:
        obj.rotation_euler = (math.radians(90), 0, 0)
    else:
        obj.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    if fstop:
        data.dof.use_dof = True
        data.dof.aperture_fstop = fstop
        data.dof.focus_distance = (Vector(focus) - Vector(loc)).length
    bpy.context.scene.camera = obj
    return obj


def plane(name, size_x, size_y, loc, mat, rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    x, y = size_x / 2, size_y / 2
    mesh.from_pydata([(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0)], [], [(0, 1, 2, 3)])
    mesh.materials.append(mat)
    obj = link(bpy.data.objects.new(name, mesh))
    obj.location = loc
    obj.rotation_euler = [math.radians(a) for a in rot]
    return obj


def world_gradient(low, high, strength=1.0, group=None):
    """Entorno liso: oscuro abajo, claro arriba. Da volumen al metal sin dibujar nada."""
    world = bpy.context.scene.world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.interpolation_type = "SMOOTHSTEP"
    mr.inputs["From Min"].default_value = -0.35
    mr.inputs["From Max"].default_value = 0.9
    mr.inputs["To Min"].default_value = low
    mr.inputs["To Max"].default_value = high
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    if group:
        world.lightgroup = group


TURN_CENTER_Y = 0.025


def studio(floor=True):
    """Ciclorama gris: el fondo se compone después, aquí solo queda la sombra de apoyo.

    La cámara y las luces quedan fijas y gira el producto. De frente el vidrio
    no refleja nada; al girar, la caja grande barre el vidrio y después el aluminio.
    """
    scene = bpy.context.scene
    scene.render.film_transparent = True
    world_gradient(0.035, 0.30)
    target = (0, 0, 0.30)
    area("caja principal", (1.45, -1.75, 0.75), target, 1.15, 40, size_y=1.5, gradient="x")
    area("cenital", (-0.2, -0.35, 1.65), (0, 0, 0.2), 1.7, 20, size_y=0.45)
    area("caja trasera", (-1.45, -1.45, 0.85), target, 0.8, 8.5, size_y=1.1, gradient="x")
    area("filo izquierdo", (-1.55, 0.35, 0.55), target, 0.22, 7, size_y=1.5)
    area("filo derecho", (1.35, 0.95, 0.75), target, 0.24, 9, size_y=1.2)
    if floor:
        mat = fm.principled("piso", Base_Color=(0.18, 0.18, 0.18), Roughness=0.7)
        obj = plane("piso", 12, 12, (0, 0, 0), mat)
        obj.is_shadow_catcher = True


def turntable(roots, angle):
    """Gira el producto completo alrededor del centro de la base."""
    pivot = link(bpy.data.objects.new("giro", None))
    pivot.location = (0, TURN_CENTER_Y, 0)
    bpy.context.view_layer.update()
    for root in roots:
        world = root.matrix_world.copy()
        root.parent = pivot
        root.matrix_parent_inverse = pivot.matrix_world.inverted()
        root.matrix_world = world
    pivot.rotation_euler = (0, 0, math.radians(angle))
    return pivot


# --- Habitación -------------------------------------------------------------

WALL_Y = 0.36  # pared del fondo
WINDOW_X = -1.5  # ventana de la mañana, a la izquierda
WEST_X = 2.3  # ventana de la tarde, a la derecha
SUN_AM = Vector((0.72, 0.55, -0.42))
SUN_PM = Vector((-0.80, 0.52, -0.20))
GROUPS = ("sol_manana", "cielo", "sol_tarde", "lampara", "pantalla")

CHART = {"cols": 8, "rows": 4, "cell": 28.0, "gap": 1.4, "margin": 9.0, "x": 0.585, "z": 0.425}
CHART_SPAN = 0.330  # metros que abarca la toma `carta` en 16:10
SAMPLE_A = (2, 2)  # columna, fila contando desde arriba: muestra oscura al sol
SAMPLE_B = (6, 1)  # muestra clara en sombra


def plaster():
    mat = fm.principled("yeso", Base_Color=(0.74, 0.725, 0.69), Roughness=0.92, Specular_IOR_Level=0.2)
    if not mat.get("listo"):
        mat["listo"] = True
        nt = mat.node_tree
        broad, fine = fm.noise(mat, 9, 5, 0.55), fm.noise(mat, 260, 3, 0.6)
        add = nt.nodes.new("ShaderNodeMath")
        add.operation = "MULTIPLY_ADD"
        nt.links.new(fine, add.inputs[0])
        add.inputs[1].default_value = 0.10
        nt.links.new(broad, add.inputs[2])
        fm.add_bump(mat, add.outputs["Value"], 0.55, 0.0035)
    return mat


def oak():
    """Roble claro: vetas largas sobre x, poro fino y brillo irregular."""
    mat = fm.principled("roble", Base_Color=(0.45, 0.31, 0.19), Roughness=0.5, Specular_IOR_Level=0.35)
    if mat.get("listo"):
        return mat
    mat["listo"] = True
    nt = mat.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")

    def streak(scale, detail, seed):
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = scale
        mp.inputs["Location"].default_value = (seed, seed * 1.7, 0)
        tex = nt.nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = 1.0
        tex.inputs["Detail"].default_value = detail
        tex.inputs["Distortion"].default_value = 0.35
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])
        return tex.outputs["Fac"]

    grain, pores = streak((1.5, 38, 38), 7, 3.1), streak((62, 820, 820), 3, 8.4)
    cr = nt.nodes.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = 0.32, 0.70
    cr.color_ramp.elements[0].color = (0.36, 0.235, 0.135, 1)
    cr.color_ramp.elements[1].color = (0.56, 0.41, 0.265, 1)
    nt.links.new(grain, cr.inputs["Fac"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
    mix.inputs["Factor"].default_value = 0.62
    nt.links.new(cr.outputs["Color"], mix.inputs["A"])
    pr = nt.nodes.new("ShaderNodeValToRGB")
    pr.color_ramp.elements[0].position, pr.color_ramp.elements[1].position = 0.33, 0.47
    pr.color_ramp.elements[0].color = (0.45, 0.38, 0.32, 1)
    nt.links.new(pores, pr.inputs["Fac"])
    nt.links.new(pr.outputs["Color"], mix.inputs["B"])
    bsdf = nt.nodes["Principled BSDF"]
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    nt.links.new(fm.ramp(mat, grain, 0.42, 0.58), bsdf.inputs["Roughness"])
    fm.add_bump(mat, pores, 0.18, 0.0002)
    return mat


def wall_with_window(name, x, opening, mat, side):
    """Pared lateral (plano x) con un hueco (y0, y1, z0, z1)."""
    y0, y1, z0, z1 = opening
    s = fm.Solid("yz")
    k = 1000
    outer = s.ring([(-3600, -900), (WALL_Y * k, -900), (WALL_Y * k, 2300), (-3600, 2300)], x * k)
    hole = s.ring([(y0 * k, z0 * k), (y1 * k, z0 * k), (y1 * k, z1 * k), (y0 * k, z1 * k)], x * k)
    back = s.ring([(y0 * k, z0 * k), (y1 * k, z0 * k), (y1 * k, z1 * k), (y0 * k, z1 * k)], (x + side * 0.10) * k)
    s.cap(outer, [hole])
    s.bridge(hole, back)
    return s.build(name, [mat])


def sun(name, direction, angle_deg, power, group):
    data = bpy.data.lights.new(name, "SUN")
    data.energy, data.angle = power, math.radians(angle_deg)
    obj = link(bpy.data.objects.new(name, data))
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    obj.lightgroup = group
    return obj


def chart_cells():
    """Centro de cada muestra en metros, sobre la pared."""
    c = CHART
    step = (c["cell"] + c["gap"]) * MM
    for row in range(c["rows"]):
        for col in range(c["cols"]):
            yield col, row, c["x"] + (col - (c["cols"] - 1) / 2) * step, c["z"] - (row - (c["rows"] - 1) / 2) * step


def chart_reflectance(col, row):
    """Damero de grises: serie clara y serie oscura, con variación entre muestras."""
    wobble = ((col * 7 + row * 13) % 9) / 8
    return 0.46 + 0.36 * wobble if (col + row) % 2 else 0.085 + 0.085 * wobble


def build_chart(m, samples=None):
    """Carta de grises. `samples` fija la pintura exacta de A y B, por canal."""
    c = CHART
    w = c["cols"] * c["cell"] + (c["cols"] - 1) * c["gap"] + 2 * c["margin"]
    h = c["rows"] * c["cell"] + (c["rows"] - 1) * c["gap"] + 2 * c["margin"]
    face = WALL_Y * 1000 - 5.5
    cx, cz = c["x"] * 1000, c["z"] * 1000
    board = fm.principled("tablero", Base_Color=(0.115, 0.115, 0.113), Roughness=0.85)
    fm.slab("xz", lambda i: fm.rrect(w - 2 * i, h - 2 * i, 1.2, cx, cz, n=3), face, WALL_Y * 1000 - 1.5, 0.4, 0, [board], "carta")
    for col, row, x, z in chart_cells():
        rho = chart_reflectance(col, row)
        color = (rho, rho, rho)
        if samples and (col, row) in samples:
            color = samples[(col, row)]
        mat = fm.principled(f"gris {col}-{row}", Base_Color=tuple(color), Roughness=0.95, Specular_IOR_Level=0.0)
        s = c["cell"]
        fm.slab("xz", lambda i, x=x, z=z: fm.rectangle(s - 2 * i, s - 2 * i, x * 1000, z * 1000),
                face - 0.5, face, 0.12, 0, [mat], "muestra")
    for sx in (-1, 1):
        fm.cylinder("xz", 5, face - 1.6, face, 0.4, [m["steel"]], "clavo", None, cx + sx * (w / 2 - 4.6), cz + h / 2 - 4.6, 28)


def desk_papers(x, y, rot=0.0):
    """Las mismas hojas que muestra la pantalla, sueltas sobre la mesa."""
    stack = (("vidiana", -0.105, 0.012, -5), ("ocre", -0.035, -0.006, 3), ("rosa", 0.035, 0.010, -2), ("bermellon", 0.10, -0.010, 6))
    for i, (name, dx, dy, a) in enumerate(stack):
        obj = sheet(name, 0, 0, 1.0, 1.0, rot + a, i * 1.4, unit=0.115, lift=0.004, seed=i + 3)
        obj.location = (x + dx, y + dy, 0.0002)


def build_room(m):
    """Caja cerrada: la luz entra solo por las ventanas, la lámpara y la pantalla."""
    wall, wood = plaster(), oak()
    floor = fm.principled("suelo", Base_Color=(0.34, 0.31, 0.28), Roughness=0.6)
    k = SUN_AM
    # El borde superior de la ventana se ubica para que su sombra cruce la carta.
    t = (CHART["x"] - WINDOW_X) / k.x
    head = CHART["z"] + 0.055 - k.z * t
    y_of = lambda x: WALL_Y - (x - WINDOW_X) / k.x * k.y
    am = (y_of(1.35), y_of(-0.30), 0.62, head)
    wall_with_window("pared izquierda", WINDOW_X, am, wall, -1)
    k = SUN_PM
    y_pm = lambda x: WALL_Y - (x - WEST_X) / k.x * k.y
    z_pm = lambda x, z: z - k.z * (x - WEST_X) / k.x
    pm = (y_pm(-0.62), y_pm(0.34), z_pm(0.0, 0.16), z_pm(0.0, 0.60))
    wall_with_window("pared derecha", WEST_X, pm, wall, 1)
    plane("pared fondo", 6, 4, (0.4, WALL_Y, 0.7), wall, (90, 0, 0))
    plane("pared camara", 6, 4, (0.4, -3.6, 0.7), wall, (90, 0, 0))
    plane("techo", 6, 6, (0.4, -1.6, 2.3), wall)
    plane("piso", 6, 6, (0.4, -1.6, -0.74), floor)
    fm.slab("xy", lambda i: fm.rrect(2600 - 2 * i, 1330 - 2 * i, 4, 150, -325), -28, 0, 1, 1.5, [wood], "mesa")

    sun("sol manana", SUN_AM, 0.62, 16, "sol_manana")
    sun("sol tarde", SUN_PM, 1.1, 14, "sol_tarde")
    yc, zc = (am[0] + am[1]) / 2, (am[2] + am[3]) / 2
    area("cielo izquierda", (WINDOW_X - 0.12, yc, zc), (WINDOW_X + 1, yc + 0.1, zc - 0.25), am[1] - am[0], 26,
         size_y=am[3] - am[2], group="cielo")
    area("cielo camara", (-0.5, -3.3, 1.5), (0.1, 0.3, 0.2), 2.2, 34, size_y=1.3, group="cielo")
    area("lampara", (1.02, 0.02, 0.98), (0.80, WALL_Y, 0.10), 0.16, 5.5, group="lampara", spread=150)


def room_camera(aspect, width=1.30, center=(0.13, 0.29), cam_z=0.314, dist=2.9, crop=None):
    """Cámara perpendicular a la pantalla: el encuadre se corre con shift, no girando.

    Así la zona activa es un rectángulo exacto en píxeles y el contenido se puede
    superponer en CSS sin deformarlo.
    """
    lens = 36 * dist / width
    sx = center[0] / width
    sy = (center[1] - cam_z) / width
    if aspect < 1:  # sensor ajustado al lado mayor
        lens = 36 * dist / (width / aspect)
        sx, sy = center[0] / (width / aspect), (center[1] - cam_z) / (width / aspect)
    return camera((0, -dist, cam_z), None, lens, (sx, sy))


# --- Contenido de pantalla: papeles de color --------------------------------

PAPER = {
    "marfil": "#EFE6D6", "rosa": "#E8AFA6", "bermellon": "#DB3F23", "ocre": "#E3A32A",
    "vidiana": "#0F4A40", "azul": "#23388C", "gris": "#777777", "ciruela": "#4B1D33",
}

# (color, centro x, centro y, ancho, alto, giro). Unidades: alto del cuadro = 1.
SHEETS_16_9 = [
    ("vidiana", 0.0, 0.0, 2.2, 1.3, 0.0),
    ("ocre", 0.76, 0.06, 0.82, 1.30, -0.5),
    ("bermellon", -0.20, -0.03, 0.86, 0.80, 0.6),
    ("rosa", -0.17, -0.085, 0.60, 0.56, -0.8),
    ("gris", -0.145, -0.13, 0.34, 0.32, 0.7),
    ("azul", 0.80, -0.27, 0.54, 0.30, 1.1),
    ("marfil", 0.60, 0.29, 0.17, 0.30, -1.4),
]
SHEETS_21_9 = [
    ("vidiana", 0.0, 0.0, 3.0, 1.3, 0.0),
    ("ocre", 0.99, 0.06, 1.04, 1.30, -0.5),
    ("bermellon", -0.18, -0.03, 0.86, 0.80, 0.6),
    ("rosa", -0.15, -0.085, 0.60, 0.56, -0.8),
    ("gris", -0.125, -0.13, 0.34, 0.32, 0.7),
    ("ciruela", -1.06, 0.05, 0.58, 1.30, 0.4),
    ("bermellon", -0.95, 0.27, 0.20, 0.24, -1.2),
    ("azul", 1.02, -0.27, 0.70, 0.30, 1.1),
    ("marfil", 0.72, 0.29, 0.17, 0.30, -1.4),
]


def hex_linear(value):
    rgb = [int(value[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb)


def paper_material(name):
    mat = fm.principled(f"papel {name}", Base_Color=hex_linear(PAPER[name]), Roughness=0.95, Specular_IOR_Level=0.12)
    if not mat.get("listo"):
        mat["listo"] = True
        nt = mat.node_tree
        fibre = fm.noise(mat, 210, 5, 0.65)
        fm.add_bump(mat, fibre, 0.35, 0.0016)
        hsv = nt.nodes.new("ShaderNodeHueSaturation")
        hsv.inputs["Color"].default_value = (*hex_linear(PAPER[name]), 1)
        nt.links.new(fm.ramp(mat, fm.noise(mat, 90, 4, 0.7), 0.95, 1.05), hsv.inputs["Value"])
        nt.links.new(hsv.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    return mat


def sheet(name, x, y, w, h, rot, level, unit=1.0, lift=0.010, seed=0):
    """Hoja con espesor y puntas apenas levantadas: la sombra cambia a lo largo del borde."""
    n = 36
    verts, faces = [], []
    thick = 0.0024
    for side in (1, 0):
        for j in range(n + 1):
            for i in range(n + 1):
                u, v = i / n * 2 - 1, j / n * 2 - 1
                corner = (0.5 + 0.5 * math.sin(seed * 2.1 + 1.2 * u - 1.9 * v)) * abs(u * v) ** 2.6
                warp = 0.12 * (1 + math.sin(seed * 1.7 + 1.6 * u + 0.8 * v))
                bend = lift * (corner + warp)
                verts.append((u * w / 2 * unit, v * h / 2 * unit, (level * 0.0045 + bend + side * thick) * unit))
    s = n + 1
    for j in range(n):
        for i in range(n):
            a = j * s + i
            faces.append((a, a + 1, a + 1 + s, a + s))
            faces.append((s * s + a + s, s * s + a + 1 + s, s * s + a + 1, s * s + a))
    edge = [i for i in range(s)] + [j * s + n for j in range(1, s)] + [n * s + i for i in range(n - 1, -1, -1)] + [j * s for j in range(n - 1, 0, -1)]
    for a, b in zip(edge, edge[1:] + edge[:1]):
        faces.append((a, a + s * s, b + s * s, b))
    mesh = bpy.data.meshes.new(f"hoja {name}")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(paper_material(name))
    mesh.shade_smooth()
    mesh.set_sharp_from_angle(angle=math.radians(40))
    obj = link(bpy.data.objects.new(f"hoja {name}", mesh))
    obj.location = (x * unit, y * unit, 0)
    obj.rotation_euler = (0, 0, math.radians(rot))
    return obj


def build_papers(aspect):
    """Bodegón cenital de papeles. El cuadro mide 1 de alto y `aspect` de ancho."""
    for i, (name, x, y, w, h, rot) in enumerate(SHEETS_21_9 if aspect > 2 else SHEETS_16_9):
        sheet(name, x, y, w, h, rot, i, lift=0.0 if i == 0 else 0.017, seed=i)
    world_gradient(0.55, 0.55, 0.62)
    area("rasante", (-2.1, 1.5, 1.05), (0.1, 0, 0), 0.34, 78, size_y=0.34, color=(1, 0.965, 0.91))
    cam = camera((0, 0, 3), (0, 0, 0))
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = max(aspect, 1)
