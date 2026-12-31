"""Multi-format export service (PNG, JPG, SVG, GIF, CSV, and MP4 via ffmpeg) using Matplotlib, Pillow, and csv."""

from __future__ import annotations

import csv
import io
import os
import shutil
import subprocess
import tempfile
from typing import Any, Dict, List, Tuple

import matplotlib.pyplot as plt
from PIL import Image

from .dispatcher import dispatch_compute
from .fractals import compute_fractal
from .physics import PhysicsSimulationState
from .physics_advanced import FluidDynamicsState
from .visualization import render_matplotlib_figure


def _payload_to_csv_bytes(payload: Dict[str, Any]) -> bytes:
    buf = io.StringIO()
    writer = csv.writer(buf)

    if isinstance(payload.get("x"), list) and isinstance(payload.get("y"), list) and not isinstance(payload.get("z"), list):
        xs = payload["x"]
        ys = payload["y"]
        dys = payload.get("dy")
        header = ["x", "y"] + (["secondary"] if isinstance(dys, list) else [])
        writer.writerow(header)
        for i, xv in enumerate(xs):
            row = [xv, ys[i] if i < len(ys) else ""]
            if isinstance(dys, list):
                row.append(dys[i] if i < len(dys) else "")
            writer.writerow(row)
    elif isinstance(payload.get("z"), list) and isinstance(payload.get("x"), list) and isinstance(payload.get("y"), list):
        xs = payload["x"]
        ys = payload["y"]
        z = payload["z"]
        writer.writerow(["y \\ x"] + xs)
        for j, yv in enumerate(ys):
            if j < len(z):
                writer.writerow([yv] + z[j])
    elif isinstance(payload.get("atoms"), list):
        writer.writerow(["id", "element", "x", "y", "z", "radius", "color"])
        for a in payload["atoms"]:
            writer.writerow([a.get("id"), a.get("element"), a.get("x"), a.get("y"), a.get("z"), a.get("radius"), a.get("color")])
    elif isinstance(payload.get("organelles"), list):
        writer.writerow(["name", "x", "y", "z", "radius", "role"])
        for o in payload["organelles"]:
            writer.writerow([o.get("name"), o.get("x"), o.get("y"), o.get("z"), o.get("r"), o.get("role")])
    elif isinstance(payload.get("bodies"), list):
        writer.writerow(["body_index", "x", "y", "vx", "vy", "mass"])
        for idx, b in enumerate(payload["bodies"]):
            writer.writerow([idx, b.get("x"), b.get("y"), b.get("vx"), b.get("vy"), b.get("mass")])
    elif isinstance(payload.get("particles"), list):
        writer.writerow(["particle_index", "x", "y", "vx", "vy", "charge"])
        for idx, p in enumerate(payload["particles"]):
            writer.writerow([idx, p.get("x"), p.get("y"), p.get("vx"), p.get("vy"), p.get("charge")])
    else:
        writer.writerow(["metric", "value"])
        for k, v in (payload.get("metrics") or {}).items():
            writer.writerow([k, v])

    return buf.getvalue().encode("utf-8")


def _generate_animation_png_frames(
    module: str,
    subtype: str,
    params: Dict[str, Any],
    t_val: float,
    title: str,
    n_frames: int = 18,
) -> List[bytes]:
    png_frames: List[bytes] = []
    if module == "physics" and subtype == "fluid_dynamics":
        sim = FluidDynamicsState(params=params)
        for _ in range(n_frames):
            snap = sim.step(0.05)
            fig = render_matplotlib_figure(snap, title=title)
            buf = io.BytesIO()
            fig.savefig(buf, format="png", dpi=105)
            plt.close(fig)
            png_frames.append(buf.getvalue())
    elif module == "physics" and subtype in ("double_pendulum", "gravity", "particles", "em_field", "lorenz"):
        sim = PhysicsSimulationState(subtype=subtype, params=params)
        for _ in range(n_frames):
            snap = sim.step(0.045)
            fig = render_matplotlib_figure(snap, title=title)
            buf = io.BytesIO()
            fig.savefig(buf, format="png", dpi=105)
            plt.close(fig)
            png_frames.append(buf.getvalue())
    elif module == "fractals":
        base_zoom = float(params.get("zoom", 1.0))
        for i in range(n_frames):
            factor = 1.0 + i * 0.14
            snap = compute_fractal({**params, "subtype": subtype, "zoom": base_zoom * factor, "width": 320, "height": 240})
            fig = render_matplotlib_figure(snap, title=title)
            buf = io.BytesIO()
            fig.savefig(buf, format="png", dpi=100)
            plt.close(fig)
            png_frames.append(buf.getvalue())
    else:
        for i in range(n_frames):
            frame_t = t_val + i * 0.18
            snap = dispatch_compute(module, subtype, params, t_val=frame_t)
            fig = render_matplotlib_figure(snap, title=title)
            buf = io.BytesIO()
            fig.savefig(buf, format="png", dpi=105)
            plt.close(fig)
            png_frames.append(buf.getvalue())
    return png_frames


def export_visualization(
    module: str,
    subtype: str,
    params: Dict[str, Any],
    fmt: str,
    t_val: float = 0.0,
) -> Tuple[bytes, str, str]:
    fmt = fmt.lower().strip()
    if fmt not in ("png", "jpg", "jpeg", "svg", "gif", "csv", "mp4"):
        raise ValueError(f"Unsupported export format '{fmt}'. Choose png, jpg, svg, gif, csv, or mp4.")

    title = f"{module.title()} — {subtype.replace('_', ' ').title()}"

    if fmt == "csv":
        payload = dispatch_compute(module, subtype, params, t_val=t_val)
        return _payload_to_csv_bytes(payload), "text/csv; charset=utf-8", f"lab_{module}_{subtype}.csv"

    if fmt == "gif":
        png_frames = _generate_animation_png_frames(module, subtype, params, t_val, title, n_frames=18)
        frames = [Image.open(io.BytesIO(raw)).convert("P", palette=Image.ADAPTIVE) for raw in png_frames]
        out = io.BytesIO()
        frames[0].save(out, format="GIF", save_all=True, append_images=frames[1:], duration=85, loop=0)
        return out.getvalue(), "image/gif", f"lab_{module}_{subtype}.gif"

    if fmt == "mp4":
        ffmpeg_bin = shutil.which("ffmpeg")
        if not ffmpeg_bin:
            raise ValueError("MP4 export requires ffmpeg, which is not installed on this server.")
        png_frames = _generate_animation_png_frames(module, subtype, params, t_val, title, n_frames=24)
        tmp_path = None
        try:
            with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as tf:
                tmp_path = tf.name
            proc = subprocess.run(
                [
                    ffmpeg_bin,
                    "-y",
                    "-f",
                    "image2pipe",
                    "-vcodec",
                    "png",
                    "-framerate",
                    "12",
                    "-i",
                    "-",
                    "-vf",
                    "pad=ceil(iw/2)*2:ceil(ih/2)*2",
                    "-c:v",
                    "libx264",
                    "-pix_fmt",
                    "yuv420p",
                    "-movflags",
                    "+faststart",
                    tmp_path,
                ],
                input=b"".join(png_frames),
                capture_output=True,
                timeout=30.0,
            )
            if proc.returncode != 0:
                raise RuntimeError(f"ffmpeg failed: {proc.stderr.decode('utf-8', errors='ignore')[-300:]}")
            with open(tmp_path, "rb") as f:
                mp4_bytes = f.read()
            return mp4_bytes, "video/mp4", f"lab_{module}_{subtype}.mp4"
        finally:
            if tmp_path and os.path.exists(tmp_path):
                os.remove(tmp_path)

    payload = dispatch_compute(module, subtype, params, t_val=t_val)
    fig = render_matplotlib_figure(payload, title=title)
    try:
        buf = io.BytesIO()
        if fmt == "svg":
            fig.savefig(buf, format="svg")
            return buf.getvalue(), "image/svg+xml", f"lab_{module}_{subtype}.svg"
        if fmt in ("jpg", "jpeg"):
            fig.savefig(buf, format="png", dpi=180)
            buf.seek(0)
            img = Image.open(buf).convert("RGB")
            jpg_buf = io.BytesIO()
            img.save(jpg_buf, format="JPEG", quality=93)
            return jpg_buf.getvalue(), "image/jpeg", f"lab_{module}_{subtype}.jpg"

        fig.savefig(buf, format="png", dpi=180)
        return buf.getvalue(), "image/png", f"lab_{module}_{subtype}.png"
    finally:
        plt.close(fig)
