"""Lectura, limpieza y mezcla de pasadas. Corre dentro del Python de Blender."""

import ctypes
import os

import bpy
import numpy as np
import OpenImageIO as oiio
import PyOpenColorIO as ocio

RES = bpy.utils.resource_path("LOCAL")


def read_exr(path):
    """Devuelve {pasada: arreglo alto x ancho x 3} con las pasadas de la capa."""
    img = oiio.ImageInput.open(path)
    out, sub = {}, 0
    while img.seek_subimage(sub, 0):
        spec = img.spec()
        data = img.read_image(sub, 0, 0, spec.nchannels, oiio.FLOAT).reshape(spec.height, spec.width, spec.nchannels)
        groups = {}
        for i, name in enumerate(spec.channelnames):
            base, _, chan = name.rpartition(".")
            groups.setdefault(base.split(".")[-1], {})[chan] = i
        for base, chans in groups.items():
            order = [chans[c] for c in ("R", "G", "B") if c in chans] or [chans[c] for c in ("X", "Y", "Z") if c in chans]
            if len(order) == 3:
                out[base] = np.ascontiguousarray(data[..., order])
            elif "V" in chans or "A" in chans:
                out[base] = np.ascontiguousarray(data[..., [chans.get("V", chans.get("A"))]])
            if "A" in chans and len(order) == 3:
                out[base + ".A"] = np.ascontiguousarray(data[..., [chans["A"]]])
        sub += 1
    img.close()
    return out


_lib = None


def _oidn():
    global _lib
    if _lib is None:
        root = os.path.join(os.path.dirname(bpy.app.binary_path), "..", "Resources", "lib")
        _lib = ctypes.CDLL(os.path.join(root, "libOpenImageDenoise.dylib"))
        _lib.oidnNewDevice.restype = ctypes.c_void_p
        _lib.oidnNewDevice.argtypes = [ctypes.c_int]
        _lib.oidnCommitDevice.argtypes = [ctypes.c_void_p]
        _lib.oidnNewFilter.restype = ctypes.c_void_p
        _lib.oidnNewFilter.argtypes = [ctypes.c_void_p, ctypes.c_char_p]
        _lib.oidnSetSharedFilterImage.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_void_p, ctypes.c_int] + [ctypes.c_size_t] * 5
        _lib.oidnSetFilterBool.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_bool]
        for fn in ("oidnCommitFilter", "oidnExecuteFilter", "oidnReleaseFilter"):
            getattr(_lib, fn).argtypes = [ctypes.c_void_p]
        _lib.oidnGetDeviceError.argtypes = [ctypes.c_void_p, ctypes.POINTER(ctypes.c_char_p)]
        _lib.oidnGetDeviceError.restype = ctypes.c_int
        _lib.dev = _lib.oidnNewDevice(1)
        _lib.oidnCommitDevice(_lib.dev)
    return _lib


def denoise(color, albedo=None, normal=None):
    lib = _oidn()
    src = np.ascontiguousarray(color, np.float32)
    out = np.empty_like(src)
    h, w = src.shape[:2]
    flt = lib.oidnNewFilter(lib.dev, b"RT")
    keep = [src]
    for name, arr in ((b"color", src), (b"albedo", albedo), (b"normal", normal), (b"output", out)):
        if arr is None:
            continue
        arr = arr if arr is out else np.ascontiguousarray(arr, np.float32)
        keep.append(arr)
        lib.oidnSetSharedFilterImage(flt, name, arr.ctypes.data, 3, w, h, 0, 0, 0)
    lib.oidnSetFilterBool(flt, b"hdr", True)
    lib.oidnCommitFilter(flt)
    lib.oidnExecuteFilter(flt)
    msg = ctypes.c_char_p()
    if lib.oidnGetDeviceError(lib.dev, ctypes.byref(msg)):
        raise RuntimeError(msg.value)
    lib.oidnReleaseFilter(flt)
    return out


_views = {}


def view(linear, look="AgX - Medium High Contrast", exposure=0.0):
    """Lineal de escena a sRGB de pantalla (0..1), con el mismo AgX de Blender."""
    if look not in _views:
        cfg = ocio.Config.CreateFromFile(os.path.join(RES, "datafiles", "colormanagement", "config.ocio"))
        tr = ocio.DisplayViewTransform(src=ocio.ROLE_SCENE_LINEAR, display="sRGB", view="AgX")
        lvt = ocio.LegacyViewingPipeline()
        lvt.setDisplayViewTransform(tr)
        lvt.setLooksOverrideEnabled(True)
        lvt.setLooksOverride(look)
        _views[look] = lvt.getProcessor(cfg).getDefaultCPUProcessor()
    px = np.ascontiguousarray(linear * (2.0 ** exposure), np.float32).copy()
    h, w = px.shape[:2]
    _views[look].apply(ocio.PackedImageDesc(px, w, h, 3))
    return np.clip(px, 0, 1)


def to_linear(srgb):
    return np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)


def to_srgb(linear):
    linear = np.clip(linear, 0, 1)
    return np.where(linear <= 0.0031308, linear * 12.92, 1.055 * linear ** (1 / 2.4) - 0.055)


def write_png(path, srgb, seed=1):
    """Ocho bits con ruido de cuantización, para que los degradados no hagan bandas."""
    rng = np.random.default_rng(seed)
    noise = rng.random(srgb.shape, np.float32) - 0.5
    if srgb.shape[2] == 4:  # el recorte no lleva ruido donde es pleno o vacío
        noise[..., 3] *= (srgb[..., 3] > 0) & (srgb[..., 3] < 1)
    data = np.clip(srgb * 255 + noise * 0.9 + 0.5, 0, 255).astype(np.uint8)
    h, w, c = data.shape
    out = oiio.ImageOutput.create(path)
    spec = oiio.ImageSpec(w, h, c, oiio.UINT8)
    if c == 4:
        spec.alpha_channel = 3
        spec.attribute("oiio:UnassociatedAlpha", 1)
    out.open(path, spec)
    out.write_image(np.ascontiguousarray(data))
    out.close()


def read_png(path, channels=3):
    # Sin esto, OpenImageIO multiplica el color por el alfa al leer.
    config = oiio.ImageSpec()
    config.attribute("oiio:UnassociatedAlpha", 1)
    img = oiio.ImageInput.open(path, config)
    spec = img.spec()
    data = img.read_image(0, 0, 0, channels, oiio.FLOAT).reshape(spec.height, spec.width, channels)
    img.close()
    return data


def resize(data, width, height):
    src = oiio.ImageBuf(np.ascontiguousarray(data, np.float32))
    dst = oiio.ImageBufAlgo.resize(src, roi=oiio.ROI(0, width, 0, height, 0, 1, 0, 3))
    return dst.get_pixels(oiio.FLOAT).reshape(height, width, 3)
