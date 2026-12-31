"""Vectorized NumPy fractal generator: Mandelbrot, Julia, Burning Ship, and Newton basins."""

from __future__ import annotations

import base64
import io
import time
from typing import Any, Dict

import matplotlib
import numpy as np
from PIL import Image


def compute_fractal(params: Dict[str, Any]) -> Dict[str, Any]:
    """Compute fractal escape-time or Newton basin image using vectorized NumPy."""
    t0 = time.perf_counter()
    subtype = str(params.get("subtype", "mandelbrot"))
    width = int(np.clip(int(params.get("width", 440)), 160, 720))
    height = int(np.clip(int(params.get("height", 320)), 120, 540))
    max_iter = int(np.clip(int(params.get("max_iter", 80)), 20, 260))
    zoom = float(np.clip(float(params.get("zoom", 1.0)), 0.25, 1e6))
    center_x = float(params.get("center_x", -0.5 if subtype == "mandelbrot" else 0.0))
    center_y = float(params.get("center_y", 0.0))
    julia_re = float(params.get("julia_re", -0.7269))
    julia_im = float(params.get("julia_im", 0.1889))
    colormap_name = str(params.get("colormap", "inferno"))
    if colormap_name not in ("inferno", "viridis", "plasma", "magma", "cividis", "twilight"):
        colormap_name = "inferno"

    aspect = width / height
    span_y = 2.6 / zoom
    span_x = span_y * aspect

    x = np.linspace(center_x - span_x / 2, center_x + span_x / 2, width)
    y = np.linspace(center_y - span_y / 2, center_y + span_y / 2, height)
    X, Y = np.meshgrid(x, y)
    Z0 = X + 1j * Y

    if subtype == "newton":
        Z = Z0.copy()
        Z = np.where(np.abs(Z) < 1e-6, 1e-6 + 1e-6j, Z)
        roots = np.array([1.0 + 0j, -0.5 + 0.8660254j, -0.5 - 0.8660254j])
        iters = np.zeros(Z.shape, dtype=np.float64)
        for _ in range(max_iter):
            Z_next = Z - (Z ** 3 - 1.0) / (3.0 * Z ** 2 + 1e-12)
            diff = np.abs(Z_next - Z)
            Z = Z_next
            iters += (diff > 1e-4)

        dists = np.stack([np.abs(Z - r) for r in roots], axis=0)
        root_idx = np.argmin(dists, axis=0)
        shade = 1.0 - np.clip(iters / max_iter, 0.0, 0.85)
        palette = np.array([[0.12, 0.56, 0.94], [0.95, 0.62, 0.14], [0.16, 0.78, 0.58]])
        rgb = palette[root_idx] * shade[..., None]
        rgba = np.dstack([np.clip(rgb * 255, 0, 255).astype(np.uint8), np.full(Z.shape, 255, dtype=np.uint8)])
        escaped_fraction = 1.0
        mean_iter = float(np.mean(iters))
    else:
        if subtype == "julia":
            Z = Z0.copy()
            C = np.full_like(Z0, julia_re + 1j * julia_im)
        else:
            Z = np.zeros_like(Z0)
            C = Z0

        smooth = np.zeros(Z.shape, dtype=np.float64)
        mask = np.ones(Z.shape, dtype=bool)

        for i in range(max_iter):
            if subtype == "burning_ship":
                Z[mask] = (np.abs(Z[mask].real) + 1j * np.abs(Z[mask].imag)) ** 2 + C[mask]
            else:
                Z[mask] = Z[mask] ** 2 + C[mask]
            abs_z = np.abs(Z)
            escaped_now = mask & (abs_z > 4.0)
            if np.any(escaped_now):
                log_zn = np.log(abs_z[escaped_now])
                nu = np.log(np.maximum(log_zn / np.log(2.0), 1e-9)) / np.log(2.0)
                smooth[escaped_now] = i + 1.0 - nu
                mask[escaped_now] = False
            if not np.any(mask):
                break

        norm = np.clip(smooth / max_iter, 0.0, 1.0)
        cmap = matplotlib.colormaps[colormap_name]
        rgba_float = cmap(norm)
        rgba_float[mask, :3] = [0.03, 0.05, 0.09]
        rgba = (rgba_float * 255).astype(np.uint8)
        escaped_fraction = float(np.mean(~mask))
        mean_iter = float(np.mean(np.where(mask, max_iter, smooth)))

    img = Image.fromarray(rgba, mode="RGBA")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    elapsed_ms = (time.perf_counter() - t0) * 1000.0

    return {
        "mode": "fractal",
        "subtype": subtype,
        "image_base64": f"data:image/png;base64,{b64}",
        "width": width,
        "height": height,
        "bounds": {
            "x_min": round(center_x - span_x / 2, 6),
            "x_max": round(center_x + span_x / 2, 6),
            "y_min": round(center_y - span_y / 2, 6),
            "y_max": round(center_y + span_y / 2, 6),
        },
        "metrics": {
            "compute_ms": round(elapsed_ms, 2),
            "zoom": round(zoom, 2),
            "max_iter": max_iter,
            "escaped_pct": round(escaped_fraction * 100.0, 1),
            "mean_iter": round(mean_iter, 2),
        },
    }
