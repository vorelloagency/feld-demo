"""Renderiza una toma de Feld a EXR con todas sus pasadas.

blender -b --factory-startup --python render.py -- <toma> [--escala 0.33] [--muestras 64]
"""

import argparse
import json
import math
import os
import sys
import time

import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import approach as ap
import engine
import feld_model as fm
import feld_scenes as fs

OUT = os.path.join(HERE, "out")
AXIS = 314.0


def paint():
    """Pintura calibrada de las muestras A y B (la escribe `grade.py -- carta --calibrar`)."""
    path = os.path.join(HERE, "muestras.json")
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)
    return {fs.SAMPLE_A: data["A"], fs.SAMPLE_B: data["B"]}


def screen_image(model_id):
    name = "papel-21x9.png" if model_id == "feld-38-wide" else "papel-16x9.png"
    path = os.path.join(OUT, name)
    return path if os.path.exists(path) else None


def monitor(model_id, m, stand, axis=AXIS, group=None, color=(0.03, 0.03, 0.03), image=True, glass="standard"):
    screen = fm.screen_material(color, screen_image(model_id) if image else None, glass=glass)
    root = fm.build_monitor(model_id, m, screen, axis, "vesa" if stand == "vesa" else "stand")
    if group:
        for obj in root.children:
            if obj.name.startswith("pantalla"):
                obj.lightgroup = group
    if stand != "vesa":
        fm.build_stand(stand, model_id, m, axis)
    return root


def project(x, z, y, cam_z=0.314, dist=2.9):
    """Punto de la escena llevado al plano de la pantalla (y = 0)."""
    k = dist / (dist + y)
    return x * k, cam_z + (z - cam_z) * k


def shot_papel(args, wide):
    width, height = (2560, 1080) if wide else (2560, 1440)
    engine.setup(int(width * args.escala), int(height * args.escala), args.muestras or 96, exr=True)
    fs.build_papers(64 / 27 if wide else 16 / 9)


def room(args, width, height, framing, samples=160):
    engine.setup(width, height, args.muestras or samples, fs.GROUPS, exr=True)
    m = fm.materials()
    fs.build_room(m)
    fs.build_chart(m, paint())
    fs.desk_papers(0.585, 0.045)
    monitor("feld-32-ref", m, "fixed", group="pantalla")
    fs.room_camera(width / height, **framing)


SALA = {"width": 1.30, "center": (0.13, 0.29)}
SALA_PX = (2880, 1800)
BLEED = 698  # píxeles de más a cada lado, para ventanas muy anchas


def shot_sala(args):
    """Toda la habitación. El encuadre 16:10 es el centro exacto de esta imagen."""
    width = SALA_PX[0] + 2 * BLEED
    framing = {"width": SALA["width"] * width / SALA_PX[0], "center": SALA["center"]}
    room(args, int(width * args.escala), int(SALA_PX[1] * args.escala), framing)


# La base queda al 84 % del alto: entra completa con la barra del navegador a la vista.
SALA_V = {"x": (-0.425, 0.765), "z": (-0.284, 1.466)}


def shot_sala_v(args):
    """La misma habitación en vertical, con la carta adentro para poder acercarse."""
    (x0, x1), (z0, z1) = SALA_V["x"], SALA_V["z"]
    width = 1428
    framing = {"width": x1 - x0, "center": ((x0 + x1) / 2, (z0 + z1) / 2)}
    room(args, int(width * args.escala), int(width * (z1 - z0) / (x1 - x0) * args.escala), framing)


CHART_SPAN = fs.CHART_SPAN  # ancho del encuadre 16:10; deja pared arriba y abajo para el texto
CHART_V_SPAN = 0.160


def chart_center(shift=0.0):
    return project(fs.CHART["x"] + shift, fs.CHART["z"], fs.WALL_Y - 0.009)


def shot_carta(args):
    """Solo la carta, desde la misma cámara que la sala.

    Al ser la misma proyección, el acercamiento de la web puede pasar de un
    archivo al otro sin salto. También es ancha, con el 16:10 en el centro exacto.
    """
    width = SALA_PX[0] + 2 * BLEED
    framing = {"width": CHART_SPAN * width / SALA_PX[0], "center": chart_center()}
    room(args, int(width * args.escala), int(SALA_PX[1] * args.escala), framing, samples=128)


def shot_carta_v(args):
    """La carta en vertical, centrada entre las dos muestras."""
    step = (fs.CHART["cell"] + fs.CHART["gap"]) * 0.001
    middle = (fs.SAMPLE_A[0] + fs.SAMPLE_B[0]) / 2 - (fs.CHART["cols"] - 1) / 2
    width = int(1260 * args.escala)
    room(args, width, round(width * 19.5 / 9), {"width": CHART_V_SPAN, "center": chart_center(middle * step)}, samples=128)


CABLE_ROUTE = [(-118, 118, 236), (-124, 140, 150), (-140, 168, 62), (-178, 196, 9),
               (-260, 240, 3.2), (-420, 300, 3.2), (-900, 420, 3.2), (-1700, 560, 3.2)]


CABLE_HANG = [(-118, 118, 236), (-124, 140, 150), (-126, 146, 30), (-126, 146, -400)]


def product(model_id, stand, angle=0.0, cable=False, axis=AXIS, macro=False, floor=True, extra=None, pull=0.0, vertical=False, **screen):
    """Producto en el estudio. Devuelve el pivote de giro."""
    m = fm.materials(macro)
    if screen.get("glass") == "nano":  # el vidrio es una sola pieza: el borde también es mate
        m["mask"].node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.34
    fs.studio(floor)
    root = monitor(model_id, m, stand, axis, **screen)
    if extra == "barra":
        fm.build_light_bar(model_id, m, root)
    if extra == "visera":
        fm.build_hood(model_id, m, root)
    if vertical:
        root.rotation_euler = (0, math.radians(-90), 0)
    roots = [root]
    if stand != "vesa":
        roots.append(bpy.data.objects["peana"])
    if cable:
        roots.append(fm.build_usb_c_cable(model_id, 1, axis, CABLE_HANG if stand == "vesa" else CABLE_ROUTE, m, pull))
    return fs.turntable(roots, angle)


GRAY = (0.1845, 0.1845, 0.1845)  # #777777 en luz de monitor
WHITE = (1.0, 1.0, 1.0)  # se usa como máscara: el contenido se compone después
BACK_ANGLE = 162.0
TURN_ANGLE = ap.TURN_ANGLE
FRONT_H = {"normal": (580, 0.265), "vertical": (800, 0.375)}  # alto en mm y centro en m
AXIS_VERTICAL = float(fm.GEO["stand"]["minAxisHeightMm"] + fm.GEO["stand"]["travelMm"])


def turn_camera():
    fs.room_camera(4 / 3, width=ap.TURN_FRAME_M, center=ap.TURN_CENTER)


def shot_dorso(args, stand="pro-height", model_id="feld-32-ref", cable=True, extra=None):
    """Vista trasera, con el mismo encuadre para los tres modelos."""
    engine.setup(int(2000 * args.escala), int(1250 * args.escala), args.muestras or 112, exr=True)
    product(model_id, stand, BACK_ANGLE, cable, floor=stand != "vesa", extra=extra, color=GRAY, image=False)
    fs.room_camera(1.6, width=1.20, center=(0.0, 0.285))


def shot_frente(args, model_id, stand="fixed", extra=None, vertical=False):
    """Frente a escala fija: 2 px por milímetro en los tres modelos."""
    model = fm.GEO["models"][model_id]
    height, center = FRONT_H["vertical" if vertical else "normal"]
    width = (model["heightMm"] if vertical else model["widthMm"]) + 80
    engine.setup(int(width * 2 * args.escala), int(height * 2 * args.escala), args.muestras or 320, exr=True)
    product(model_id, "pro-pivot" if vertical and stand != "vesa" else stand, 0.0, color=WHITE, image=False, floor=stand != "vesa",
            extra=extra, vertical=vertical, axis=AXIS_VERTICAL if vertical else AXIS)
    fs.room_camera(width / height, width=width / 1000, center=(0.0, center), dist=4.2)


def shot_hoy(args, kind):
    """
    El monitor que la persona tiene hoy: genérico, a la misma escala que los Feld.
    Apagado: en gris, sobre un fondo liso, parecería un marco vacío.
    """
    g = fm.GEO["currentMonitors"][kind]
    width, (height, center) = g["widthMm"] + 80, FRONT_H["normal"]
    engine.setup(int(width * 2 * args.escala), int(height * 2 * args.escala), args.muestras or 256, exr=True)
    fs.studio()
    fm.build_current_monitor(kind, fm.materials(), fm.screen_material())
    fs.room_camera(width / height, width=width / 1000, center=(0.0, center), dist=4.2)


def shot_notebook(args):
    """La que va al lado del monitor en «Tu mesa», también apagada."""
    engine.setup(int(784 * args.escala), int(600 * args.escala), args.muestras or 256, exr=True)
    fs.studio()
    fm.build_laptop(fm.materials(), fm.screen_material())
    fs.room_camera(392 / 300, width=0.392, center=(0.0, 0.125), dist=4.2)


def window(center, normal, w, h, power):
    """Ventana de cuatro paños: lo que se refleja en el vidrio."""
    bar = 0.045
    right = normal.cross(Vector((0, 0, 1))).normalized()
    for sx in (-1, 1):
        for sz in (-1, 1):
            pos = center + right * (sx * (w + bar) / 4) + Vector((0, 0, sz * (h + bar) / 4))
            fs.area("paño", pos, pos + normal, (w - bar) / 2, power / 4, size_y=(h - bar) / 2)


def shot_vidrio(args, model_id, glass):
    """La esquina superior izquierda con una ventana reflejada: pulido o nanotexturado."""
    engine.setup(int(2000 * args.escala), int(1250 * args.escala), args.muestras or 160, exr=True)
    product(model_id, "fixed", 0.0, macro=True, floor=False, glass=glass)
    model = fm.GEO["models"][model_id]
    corner = Vector((-model["widthMm"] / 2000, 0.0, AXIS / 1000 + model["heightMm"] / 2000))
    focus = corner + Vector((0.088, 0.0, -0.052))
    eye = focus + Vector((-0.235, -0.40, 0.125))
    # La ventana va donde el vidrio, como espejo, la muestra en el centro del cuadro.
    ray = (focus - eye).normalized()
    ray.y = -ray.y
    center = focus + Vector((0.035, 0, -0.01)) + ray * 2.1
    window(center, -ray, 0.62, 0.86, 19)
    fs.camera(eye, focus, 72, fstop=20, focus=focus)


def shot_reposo(args):
    """El último cuadro del giro a más resolución, para la versión sin movimiento."""
    engine.setup(int(2160 * args.escala), int(1620 * args.escala), args.muestras or 144, exr=True)
    product("feld-32-ref", "pro-height", TURN_ANGLE, color=GRAY, image=False)
    turn_camera()


# Hasta dónde llegan el cable y su sombra, desde la esquina de abajo a la izquierda.
# El resto de cada cuadro del cable es la toma `puertos`: lo completa `grade.py`.
CABLE_BORDER = (0.0, 0.46, 0.0, 0.66)


def shot_puertos(args, cable=True, pull=0.0, border=None):
    engine.setup(int(2400 * args.escala), int(1500 * args.escala), args.muestras or 144, exr=True, border=border)
    product("feld-32-ref", "pro-height", TURN_ANGLE, cable=cable, pull=pull, macro=True, color=GRAY, image=False)
    fs.camera(ap.PORTS_EYE, ap.PORTS_TARGET, ap.PORTS_LENS, fstop=ap.PORTS_FSTOP, focus=ap.FOCUS)


def shot_acerca(args, step):
    """Un cuadro del camino entre el giro y los puertos."""
    engine.setup(int(ap.SIZE[0] * args.escala), int(ap.SIZE[1] * args.escala), args.muestras or 128, exr=True)
    t = step / ap.STEPS
    product("feld-32-ref", "pro-height", TURN_ANGLE, macro=t, color=GRAY, image=False)
    eye, axes = ap.camera(t)
    left, top, span = ap.window(step)
    lens = ap.SENSOR / span
    shift = (left / span + 0.5, top / span - 0.5 * ap.SIZE[1] / ap.SIZE[0])
    # Con la misma abertura que la toma de puertos, no el mismo número f: el lente cambia.
    cam = fs.camera(eye, None, lens, shift, fstop=lens * ap.PORTS_FSTOP / ap.PORTS_LENS, focus=ap.FOCUS)
    right, up, forward = (Vector(axis) for axis in axes)
    cam.rotation_euler = Matrix((right, up, -forward)).transposed().to_euler()
    with open(os.path.join(OUT, "acerca.json"), "w", encoding="utf-8") as fh:
        json.dump(ap.zones(), fh)


MODELS = {"27": "feld-27", "32": "feld-32-ref", "38": "feld-38-wide"}
STANDS = {"fija": "fixed", "altura": "pro-height", "giro": "pro-pivot", "vesa": "vesa"}
HOODED = ("27", "32")  # la visera y el giro a vertical no existen para el 38 Wide


def build_shots():
    """Todas las tomas por nombre. Los nombres son los que usa la web."""
    shots = {
        "reposo-dorso": shot_reposo,
        "puertos": lambda a: shot_puertos(a, cable=False),
        "papel-16x9": lambda a: shot_papel(a, False),
        "papel-21x9": lambda a: shot_papel(a, True),
        "sala": shot_sala,
        "sala-v": shot_sala_v,
        "carta": shot_carta,
        "carta-v": shot_carta_v,
        "hoy-24": lambda a: shot_hoy(a, "24-1080p"),
        "hoy-27": lambda a: shot_hoy(a, "27-4k"),
        "hoy-34": lambda a: shot_hoy(a, "34-uwqhd"),
        "notebook": shot_notebook,
    }
    for k, model in MODELS.items():
        extras = [None, "barra"] + (["visera"] if k in HOODED else [])
        for extra in extras:
            tail = f"-{extra}" if extra else ""
            shots[f"frente-{k}-peana{tail}"] = lambda a, m=model, e=extra: shot_frente(a, m, extra=e)
            shots[f"frente-{k}-vesa{tail}"] = lambda a, m=model, e=extra: shot_frente(a, m, "vesa", e)
            if extra:
                shots[f"dorso-{k}{tail}"] = lambda a, m=model, e=extra: shot_dorso(a, "pro-height", m, False, e)
        for name, stand in STANDS.items():
            if name == "giro" and k not in HOODED:
                continue
            shots[f"dorso-{k}-{name}"] = lambda a, m=model, st=stand: shot_dorso(a, st, m, False)
        shots[f"dorso-{k}-cable"] = lambda a, m=model: shot_dorso(a, "pro-height", m)
        shots[f"dorso-{k}-cable-vesa"] = lambda a, m=model: shot_dorso(a, "vesa", m)
        if k in HOODED:
            shots[f"frente-{k}-vertical"] = lambda a, m=model: shot_frente(a, m, vertical=True)
            shots[f"frente-{k}-vertical-vesa"] = lambda a, m=model: shot_frente(a, m, "vesa", vertical=True)
        for glass, name in (("standard", "estandar"), ("nano", "nano")):
            shots[f"vidrio-{k}-{name}"] = lambda a, m=model, g=glass: shot_vidrio(a, m, g)
    # El cable entra en la bahía: de lejos y fuera de foco hasta quedar enchufado.
    for i in range(CABLE_STEPS):
        t = i / (CABLE_STEPS - 1)
        shots[f"cable-{i:02d}"] = lambda a, p=CABLE_PULL * (1 - t) ** 1.6: shot_puertos(a, pull=p, border=CABLE_BORDER)
    for i in range(1, ap.STEPS + 1):
        shots[f"acerca-{i:02d}"] = lambda a, s=i: shot_acerca(a, s)
    return shots


CABLE_STEPS = 12
CABLE_PULL = 190.0  # milímetros
TURN_STEPS = 28
SHOTS = build_shots()


def turn(args):
    """Secuencia de giro: una escena, un ángulo por fotograma."""
    first, last, count = [float(v) for v in (args.angulos or f"0,{TURN_ANGLE},{TURN_STEPS}").split(",")]
    engine.setup(int(1440 * args.escala), int(1080 * args.escala), args.muestras or 96, exr=True)
    pivot = product("feld-32-ref", "pro-height", 0.0, color=GRAY, image=False)
    turn_camera()
    bpy.context.scene.render.use_persistent_data = True
    for i in range(int(count)):
        t = i / (count - 1)
        pivot.rotation_euler.z = math.radians(first + (last - first) * t)
        start = time.time()
        engine.render(os.path.join(OUT, f"giro-{i:02d}.exr"))
        print(f"LISTO giro-{i:02d} {time.time() - start:.0f} s")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("toma", choices=sorted([*SHOTS, "giro"]))
    parser.add_argument("--escala", type=float, default=1.0)
    parser.add_argument("--muestras", type=int)
    parser.add_argument("--salida")
    parser.add_argument("--borde", help="recorte de prueba a tamaño real: x0,x1,y0,y1 (0 a 1)")
    parser.add_argument("--angulos", help="prueba de giro: inicio,fin,cantidad")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    os.makedirs(OUT, exist_ok=True)
    fs.reset()
    if args.toma == "giro":
        turn(args)
        return
    SHOTS[args.toma](args)
    if args.borde:
        scene = bpy.context.scene.render
        scene.use_border = scene.use_crop_to_border = True
        scene.border_min_x, scene.border_max_x, scene.border_min_y, scene.border_max_y = map(float, args.borde.split(","))
    start = time.time()
    path = args.salida or os.path.join(OUT, f"{args.toma}.exr")
    engine.render(path)
    if args.toma == "carta":
        with open(os.path.join(HERE, "muestras.json"), encoding="utf-8") as fh:
            used = fh.read()
        with open(os.path.join(OUT, "carta.json"), "w", encoding="utf-8") as fh:
            fh.write(used)
    print(f"LISTO {args.toma} {time.time() - start:.0f} s -> {path}")


if __name__ == "__main__":
    main()
