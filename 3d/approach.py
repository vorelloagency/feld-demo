"""La cámara que va del último cuadro del giro a la toma de los puertos.

Todos los cuadros están sobre una misma trayectoria: la web los encadena sin fundir
dos ángulos distintos. `zones` dice dónde cae la toma de los puertos dentro de cada
uno; con eso se superponen sin que la imagen salte.
"""

import numpy as np

import feld_model as fm
import feld_scenes as fs

TURN_ANGLE = 158.0  # el giro termina en el mismo ángulo que la toma de puertos
BACK_MM = fm.GEO["models"]["feld-32-ref"]["depthMm"]  # el plano del dorso
BAY_MM = (-fm.GEO["portBay"]["centerXMm"], fm.GEO["portBay"]["centerZMm"])
AXIS_M = 0.314

# Las dos puntas: la cámara del giro y la de los puertos.
TURN_EYE, TURN_FRAME_M, TURN_CENTER = (0.0, -2.9, 0.314), 0.98, (0.0, 0.262)
PORTS_EYE, PORTS_TARGET, PORTS_LENS, PORTS_FSTOP = (0.16, -0.62, 0.345), (0.155, 0.0, 0.252), 88.0, 22.0
FOCUS = (0.12, 0.01, 0.254)
SENSOR = 36.0

SIZE = (1600, 1000)
# Qué abarca cada cuadro: izquierda, arriba y ancho, en anchos de la toma de puertos.
# Es lo que llega a ver una ventana en ese punto, de un celular de pie a un 21:9.
WINDOWS = [
    (-1.97, -0.86, 4.17), (-1.98, -0.87, 4.20), (-1.88, -0.88, 4.01), (-1.74, -0.88, 3.74),
    (-1.68, -0.89, 3.52), (-1.64, -0.90, 3.33), (-1.30, -0.72, 2.86), (-1.00, -0.55, 2.43),
    (-0.74, -0.41, 2.06), (-0.51, -0.29, 1.74), (-0.32, -0.18, 1.47), (-0.17, -0.09, 1.24),
]
STEPS = len(WINDOWS)


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def slerp(a, b, t):
    angle = np.arccos(np.clip(a @ b, -1, 1))
    return a if angle < 1e-9 else (np.sin((1 - t) * angle) * a + np.sin(t * angle) * b) / np.sin(angle)


def on_back(x_mm, z_mm):
    """Un punto del dorso, ya girado."""
    a = np.radians(TURN_ANGLE)
    x, y = x_mm / 1000, BACK_MM / 1000 - fs.TURN_CENTER_Y
    return np.array([np.cos(a) * x - np.sin(a) * y, np.sin(a) * x + np.cos(a) * y + fs.TURN_CENTER_Y, AXIS_M + z_mm / 1000])


def camera(t):
    """Posición y ejes (derecha, arriba, adelante): `t` 0 es el giro y 1, los puertos.

    La distancia se acorta en la misma proporción en cada cuadro: a la vista, la
    cámara avanza a velocidad constante.
    """
    bay = on_back(*BAY_MM)
    start, end = np.array(TURN_EYE) - bay, np.array(PORTS_EYE) - bay
    near, far = np.linalg.norm(end), np.linalg.norm(start)
    eye = bay + far * (near / far) ** t * slerp(unit(start), unit(end), t)
    forward = slerp(np.array([0.0, 1.0, 0.0]), unit(np.array(PORTS_TARGET) - np.array(PORTS_EYE)), t)
    right = unit(np.cross(forward, (0, 0, 1)))
    return eye, np.stack([right, np.cross(right, forward), forward])


def project(t, points):
    eye, axes = camera(t)
    local = (points - eye) @ axes.T
    return local[:, :2] / local[:, 2:]


def landmarks(t):
    """Puntos del dorso con los que se calza cada cuadro: todo el monitor al principio, la bahía al final."""
    wide, close = np.array([-340.0, 340.0, -190.0, 190.0]), np.array([-300.0, -66.0, -130.0, 20.0])
    left, right, low, high = wide + (close - wide) * t
    return np.array([on_back(x, z) for x in np.linspace(left, right, 9) for z in np.linspace(low, high, 7)])


def tangent_zones():
    """La toma de los puertos vista desde cada cuadro: esquina de arriba a la izquierda y ancho.

    De atrás para adelante, cada una es la que mejor calza el dorso con el cuadro siguiente.
    """
    half = SENSOR / 2 / PORTS_LENS
    zones = [(np.array([-half, half / 1.6]), 2 * half)]
    for step in range(STEPS - 1, -1, -1):
        points = landmarks(step / STEPS)
        here, there = project(step / STEPS, points), project((step + 1) / STEPS, points)
        p, q = here - here.mean(0), there - there.mean(0)
        scale = (p * q).sum() / (p * p).sum()
        corner, width = zones[0]
        zones.insert(0, ((corner - there.mean(0)) / scale + here.mean(0), width / scale))
    return zones


def window(step):
    """El encuadre del cuadro `step` (de 1 a STEPS): izquierda, arriba y ancho, en tangentes."""
    corner, width = tangent_zones()[step]
    left, top, span = WINDOWS[step - 1]
    return corner[0] + left * width, corner[1] - top * width, span * width


def zones():
    """[izquierda, arriba, ancho] de la toma de los puertos, en fracciones de cada cuadro.

    El primero es el último cuadro del giro.
    """
    span, (cx, cz) = TURN_FRAME_M, TURN_CENTER
    distance, height = -TURN_EYE[1], span * 0.75
    corner, width = tangent_zones()[0]
    out = [[(corner[0] * distance - cx + span / 2) / span, (cz + height / 2 - TURN_EYE[2] - corner[1] * distance) / height,
            width * distance / span]]
    ratio = SIZE[0] / SIZE[1]
    out += [[-left / total, -top / total * ratio, 1 / total] for left, top, total in WINDOWS]
    return [[round(float(v), 5) for v in zone] for zone in out]
