"""Configuración de Cycles compartida por todas las escenas."""

import addon_utils
import bpy


def setup(width, height, samples, groups=(), exr=False, denoise=True, threshold=0.012, border=None):
    scene = bpy.context.scene
    addon_utils.enable("cycles")
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == "METAL"
    scene.render.engine = "CYCLES"
    cy = scene.cycles
    cy.device, cy.samples, cy.adaptive_threshold = "GPU", samples, threshold
    cy.use_denoising = denoise and not exr
    cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces = 8, 5, 4
    cy.sample_clamp_indirect, cy.caustics_reflective = 4, False
    cy.tile_size = 1024  # memoria acotada: la máquina tiene 8 GB
    render = scene.render
    render.resolution_x, render.resolution_y, render.resolution_percentage = width, height, 100
    render.use_persistent_data = False
    if border:
        render.use_border = render.use_crop_to_border = True
        render.border_min_x, render.border_max_x, render.border_min_y, render.border_max_y = border
    image = render.image_settings
    if exr:
        layer = bpy.context.view_layer
        layer.cycles.denoising_store_passes = True
        layer.use_pass_emit = True
        for name in groups:
            layer.lightgroups.add(name=name)
        if hasattr(image, "media_type"):
            image.media_type = "MULTI_LAYER_IMAGE"
        image.file_format, image.color_depth = "OPEN_EXR_MULTILAYER", "16"
    return scene


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
