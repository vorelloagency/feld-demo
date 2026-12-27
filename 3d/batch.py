"""Renderiza y revela una lista de tomas, borrando cada EXR al terminar.

blender -b --factory-startup --python batch.py -- <toma> [<toma> ...] [--escala 0.4] [--muestras 48]

Acepta comodines: `frente-*`, `dorso-27-*`. Saltea las tomas que ya tienen PNG,
salvo con `--rehacer`. El giro se pide como `giro`.
"""

import argparse
import fnmatch
import math
import os
import sys
import time
import types

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bpy

import engine
import feld_scenes as fs
import grade as gr
import passes as ps
import render as rd


def finish(name, keep):
    path = os.path.join(gr.OUT, f"{name}.exr")
    gr.grade(name, ps.read_exr(path))
    if not keep:
        os.remove(path)


def run(name, opts):
    start = time.time()
    fs.reset()
    rd.SHOTS[name](opts)
    engine.render(os.path.join(gr.OUT, f"{name}.exr"))
    finish(name, opts.guardar)
    print(f"LISTO {name} {time.time() - start:.0f} s", flush=True)


def run_turn(opts):
    """Una sola escena para todo el giro: solo cambia el ángulo."""
    fs.reset()
    engine.setup(int(1440 * opts.escala), int(1080 * opts.escala), opts.muestras or 112, exr=True)
    pivot = rd.product("feld-32-ref", "pro-height", 0.0, color=rd.GRAY, image=False)
    rd.turn_camera()
    bpy.context.scene.render.use_persistent_data = True
    for i in range(rd.TURN_STEPS):
        name = f"giro-{i:02d}"
        if opts.cuadros and str(i) not in opts.cuadros.split(","):
            continue
        if os.path.exists(os.path.join(gr.OUT, f"{name}.png")) and not opts.rehacer:
            continue
        start = time.time()
        pivot.rotation_euler.z = math.radians(rd.TURN_ANGLE * i / (rd.TURN_STEPS - 1))
        engine.render(os.path.join(gr.OUT, f"{name}.exr"))
        finish(name, opts.guardar)
        print(f"LISTO {name} {time.time() - start:.0f} s", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("tomas", nargs="+")
    parser.add_argument("--escala", type=float, default=1.0)
    parser.add_argument("--muestras", type=int)
    parser.add_argument("--rehacer", action="store_true")
    parser.add_argument("--guardar", action="store_true", help="no borrar los EXR")
    parser.add_argument("--destino", help="otra carpeta, para pruebas")
    parser.add_argument("--cuadros", help="solo estos cuadros del giro: 0,14")
    opts = parser.parse_args(sys.argv[sys.argv.index("--") + 1:], types.SimpleNamespace())
    source = gr.OUT
    if opts.destino:
        os.makedirs(opts.destino, exist_ok=True)
        for name in ("papel-16x9.png", "papel-21x9.png"):
            link = os.path.join(opts.destino, name)
            if not os.path.exists(link):
                os.symlink(os.path.join(source, name), link)
        gr.OUT = opts.destino
    for pattern in opts.tomas:
        if pattern == "giro":
            run_turn(opts)
            continue
        names = [n for n in rd.SHOTS if fnmatch.fnmatch(n, pattern)]
        if not names:
            print("Error: no hay tomas con ese nombre:", pattern)
        for name in names:
            done = f"{name}-manana.png" if name.startswith("sala") else f"{name}.png"
            if os.path.exists(os.path.join(gr.OUT, done)) and not opts.rehacer:
                continue
            run(name, opts)


if __name__ == "__main__":
    main()
