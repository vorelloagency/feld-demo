"""Convierte las pasadas en imágenes finales.

blender -b --factory-startup --python grade.py -- <toma> [--calibrar]
"""

import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import feld_scenes as fs
import passes as ps

OUT = os.path.join(HERE, "out")

# Gris Feld: #777777, L* 50. El punto medio exacto de la escala de luminosidad.
FELD_GRAY = 119 / 255

# Cada hora es la misma toma con otra mezcla de luces (ganancia por canal).
HOURS = {
    "manana": {"sol_manana": (1.02, 0.91, 0.77), "cielo": (0.26, 0.345, 0.485)},
    "mediodia": {"sol_manana": (0.05, 0.05, 0.05), "cielo": (1.50, 1.54, 1.58)},
    "tarde": {"sol_tarde": (0.95, 0.37, 0.095), "cielo": (0.17, 0.165, 0.215)},
    "noche": {"lampara": (0.44, 0.295, 0.16), "cielo": (0.0045, 0.0075, 0.016)},
}
SCREEN_SPILL = 0.9  # luz que la pantalla deja en la habitación, igual a toda hora


def clean(passes, groups):
    albedo, normal = passes["Denoising Albedo"], passes["Denoising Normal"]
    return {g: ps.denoise(passes[f"Combined_{g}"], albedo, normal) for g in groups}


def mix(groups, emission, hour):
    light = sum(groups[g] * np.array(gain, np.float32) for g, gain in HOURS[hour].items())
    return (light + np.maximum(groups["pantalla"] - emission, 0) * SCREEN_SPILL).astype(np.float32)


def finish(linear, emission):
    """La escena pasa por AgX; la pantalla se suma en luz de monitor, sin tocarla."""
    return ps.to_srgb(ps.to_linear(ps.view(linear)) + emission)


def neutral_for(target):
    """Valor lineal neutro que AgX convierte en `target`."""
    lo, hi = 0.0, 4.0
    for _ in range(40):
        mid = (lo + hi) / 2
        value = ps.view(np.full((1, 1, 3), mid, np.float32))[0, 0, 1]
        lo, hi = (mid, hi) if value < target else (lo, mid)
    return (lo + hi) / 2


def sample_boxes(shape):
    """Recorte central de A y B dentro de la toma `carta`."""
    h, w = shape[:2]
    c, span = fs.CHART, fs.CHART_SPAN * (w / h) / 1.6
    k = 2.9 / (2.9 + fs.WALL_Y - 0.0095)
    step = (c["cell"] + c["gap"]) * 0.001 * k
    out = {}
    for name, (col, row) in (("A", fs.SAMPLE_A), ("B", fs.SAMPLE_B)):
        x = w / 2 + (col - (c["cols"] - 1) / 2) * step / span * w
        y = h / 2 + (row - (c["rows"] - 1) / 2) * step / span * w
        half = c["cell"] * 0.001 * k / span * w / 2
        out[name] = (x, y, half)
    return out


def calibrate(linear):
    """Ajusta la pintura de A y B para que la cámara las registre como #777777."""
    target = neutral_for(FELD_GRAY)
    # La pintura con la que se renderizó, no la última guardada: así repetir es inocuo.
    with open(os.path.join(OUT, "carta.json"), encoding="utf-8") as fh:
        paint = json.load(fh)
    report = {}
    for name, (x, y, half) in sample_boxes(linear.shape).items():
        q = half * 0.7
        px = linear[int(y - q):int(y + q), int(x - q):int(x + q)].mean((0, 1))
        report[name] = [float(v) for v in np.array(paint[name]) * target / px]
        print("MUESTRA", name, "medida", px.round(4), "objetivo", round(target, 4), "pintura", np.round(report[name], 3))
    with open(os.path.join(HERE, "muestras.json"), "w", encoding="utf-8") as fh:
        json.dump(report, fh, indent=2)


LIGHT = 235 / 255  # segundo fondo, solo para despejar la transparencia


def studio(passes, backgrounds=(FELD_GRAY,), content=None, rotate=False):
    """Compone el producto sobre fondos lisos; el alfa ya trae la sombra de apoyo."""
    albedo, normal = passes["Denoising Albedo"], passes["Denoising Normal"]
    color = ps.denoise(passes["Combined"], albedo, normal)
    alpha = ps.denoise(np.repeat(passes["Combined.A"], 3, 2), albedo, normal).clip(0, 1)
    emission = passes["Emission"]
    light = emission if content is None else emission * fit_content(emission[..., 0], content, rotate)
    out = []
    for background in backgrounds:
        base = np.maximum(color - emission, 0) + (1 - alpha) * neutral_for(background)
        out.append(finish(base.astype(np.float32), light))
    return out


def matte(passes, content=None, rotate=False):
    """Producto con transparencia. Se revela sobre dos fondos y se despeja el alfa.

    Sobre el gris Feld el resultado es idéntico al render opaco, así el fondo lo
    pone el CSS y no hay borde que delate a la imagen.
    """
    dark, light = studio(passes, (FELD_GRAY, LIGHT), content, rotate)
    alpha = 1 - (light - dark).mean(2, keepdims=True) / (LIGHT - FELD_GRAY)
    # Las sombras oscurecen más al gris que al claro: manda lo que pide el gris.
    alpha = np.maximum(alpha, needed(FELD_GRAY, dark))
    alpha = np.where(alpha > 0.996, 1.0, np.where(alpha < 0.006, 0.0, alpha)).astype(np.float32)
    color = np.where(alpha > 0, (dark - (1 - alpha) * FELD_GRAY) / np.maximum(alpha, 1e-4), 0)
    return np.concatenate([np.clip(color, 0, 1), alpha], 2).astype(np.float32)


def needed(base, target):
    """Opacidad mínima para llegar de `base` a `target` con un color que exista."""
    up = (target - base) / np.maximum(1 - base, 1e-3)
    down = (base - target) / np.maximum(base, 1e-3)
    return np.where(target > base, up, down).max(2, keepdims=True)


def overlay(base, target):
    """Capa que, puesta sobre `base`, da `target`. Los dos sobre gris Feld."""
    diff = np.abs(target - base).max(2)
    soft = ps.resize(ps.resize(np.repeat(diff[..., None], 3, 2), diff.shape[1] // 3, diff.shape[0] // 3), diff.shape[1], diff.shape[0])[..., 0]
    alpha = np.clip((np.maximum(diff, soft) - 0.010) / 0.030, 0, 1)
    alpha = alpha[..., None]
    alpha = np.where(alpha > 0, np.maximum(alpha, needed(base, target).clip(0, 1)), 0)
    color = np.where(alpha > 0, (target - (1 - alpha) * base) / np.maximum(alpha, 1e-4), 0)
    return np.concatenate([np.clip(color, 0, 1), alpha], 2).astype(np.float32)


def longest_run(lit):
    """Principio y fin del tramo encendido más largo."""
    edges = np.flatnonzero(np.diff(np.r_[False, lit, False]))
    starts, ends = edges[::2], edges[1::2]
    longest = np.argmax(ends - starts)
    return starts[longest], ends[longest]


def fit_content(mask, name, rotate=False):
    """
    Lleva el contenido al rectángulo exacto de la pantalla (tomas de frente). La barra
    de luz también está encendida: la separa el marco, y conserva su propio color.
    """
    y0, y1 = longest_run(mask.max(1) > 0.5)
    x0, x1 = longest_run(mask[y0:y1].max(0) > 0.5)
    src = ps.to_linear(ps.read_png(os.path.join(OUT, name)))
    if rotate:
        src = np.ascontiguousarray(np.rot90(src, -1))  # la luz sigue llegando desde arriba
    out = np.ones((*mask.shape, 3), np.float32)
    pad = 1  # el borde con antialias toma el color vecino
    out[y0 - pad:y1 + pad, x0 - pad:x1 + pad] = ps.resize(src, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad)
    return out


def balance_on_gray(light, albedo):
    """Balance de blancos y exposición sobre el papel gris: queda en #777777."""
    level = albedo.mean(2)
    gray = (np.ptp(albedo, axis=2) < 0.02) & (level > 0.1) & (level < 0.4)
    gain = ps.to_linear(np.float32(FELD_GRAY)) / light[gray].mean(0)
    print("BALANCE", gain.round(3), f"{gray.mean():.1%} del cuadro")
    return light * gain


def content_for(shot):
    """Los papeles de cada pantalla: 21:9 para el 38 Wide y 16:9 para el resto."""
    return "papel-21x9.png" if "-38" in shot else "papel-16x9.png"


def grade_paper(shot, passes):
    light = ps.denoise(passes["Combined"], passes["Denoising Albedo"], passes["Denoising Normal"])
    ps.write_png(os.path.join(OUT, f"{shot}.png"), ps.to_srgb(balance_on_gray(light, passes["Denoising Albedo"])))


def grade_room(shot, passes):
    """La sala da cuatro horas; la carta, solo la mañana."""
    emission = passes["Emission"]
    groups = clean(passes, fs.GROUPS)
    for hour in HOURS if shot.startswith("sala") else ("manana",):
        name = f"{shot}-{hour}" if shot.startswith("sala") else shot
        ps.write_png(os.path.join(OUT, f"{name}.png"), finish(mix(groups, emission, hour), emission))
        print("IMAGEN", name)


def paste_on_ports(corner):
    """
    Del cable solo se renderiza la esquina que cambia. Sus dos bordes de adentro se
    funden con la toma: si no, se ve dónde queda cortada la sombra.
    """
    height, width = corner.shape[:2]
    ramp = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    right = ramp((width - 0.5 - np.arange(width)) / (width * 0.2))
    top = ramp((np.arange(height) + 0.5) / (height * 0.1))
    kept = (top[:, None] * right[None, :])[..., None]
    full = ps.read_png(os.path.join(OUT, "puertos.png"), 4)
    full[-height:, :width] = corner * kept + full[-height:, :width] * (1 - kept)
    return full


def grade_product(shot, passes):
    front = shot.startswith("frente")
    image = matte(passes, content_for(shot) if front else None, rotate="vertical" in shot)
    if shot.startswith("cable-"):
        image = paste_on_ports(image)
    ps.write_png(os.path.join(OUT, f"{shot}.png"), image)
    print("IMAGEN", shot)


def grade(shot, passes):
    if shot.startswith("papel"):
        grade_paper(shot, passes)
    elif shot.startswith(("sala", "carta")):
        grade_room(shot, passes)
    else:
        grade_product(shot, passes)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    shot = argv[0]
    passes = ps.read_exr(os.path.join(OUT, f"{shot}.exr"))
    if "--calibrar" in argv:
        calibrate(mix(clean(passes, fs.GROUPS), passes["Emission"], "manana"))
        return
    grade(shot, passes)


if __name__ == "__main__":
    main()
