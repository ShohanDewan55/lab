"""Matplotlib figure renderer for server-side publication plots and multi-format export across all modules."""

from __future__ import annotations

import base64
import io
from typing import Any, Dict

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from mpl_toolkits.mplot3d import Axes3D  # noqa: F401
from PIL import Image


def render_matplotlib_figure(payload: Dict[str, Any], title: str = "Math & Science Visual Lab") -> plt.Figure:
    mode = payload.get("mode", "math_2d")
    plt.rcParams.update({
        "figure.facecolor": "#0B1120",
        "axes.facecolor": "#0F172A",
        "axes.edgecolor": "#334155",
        "axes.labelcolor": "#CBD5E1",
        "xtick.color": "#94A3B8",
        "ytick.color": "#94A3B8",
        "text.color": "#F8FAFC",
        "grid.color": "#1E293B",
    })

    if mode in ("fractal", "math_complex_domain"):
        fig, ax = plt.subplots(figsize=(8.0, 5.8), dpi=150)
        b64_data = payload["image_base64"].split(",", 1)[1]
        img = Image.open(io.BytesIO(base64.b64decode(b64_data)))
        b = payload["bounds"]
        ax.imshow(img, extent=[b["x_min"], b["x_max"], b["y_min"], b["y_max"]], aspect="auto", origin="lower")
        ax.set_xlabel("Re(z)")
        ax.set_ylabel("Im(z)")
        ax.set_title(f"{title} — {payload.get('fn_name', payload.get('subtype', 'plot')).replace('_', ' ').title()}", pad=10)
        fig.tight_layout()
        return fig

    if mode in ("math_3d", "wave_2d"):
        fig = plt.figure(figsize=(8.2, 6.0), dpi=150)
        ax = fig.add_subplot(111, projection="3d")
        ax.set_facecolor("#0F172A")
        xs = np.array(payload["x"])
        ys = np.array(payload["y"])
        X, Y = np.meshgrid(xs, ys)
        Z = np.array(payload["z"])
        cmap = "coolwarm" if mode == "wave_2d" else "viridis"
        surf = ax.plot_surface(X, Y, Z, cmap=cmap, edgecolor="none", alpha=0.92, antialiased=True)
        fig.colorbar(surf, shrink=0.55, aspect=14, pad=0.08)
        ax.set_xlabel("X")
        ax.set_ylabel("Y")
        ax.set_zlabel("Z")
        ax.set_title(title, pad=10)
        fig.tight_layout()
        return fig

    if mode == "physics_lorenz":
        fig = plt.figure(figsize=(8.0, 5.8), dpi=150)
        ax = fig.add_subplot(111, projection="3d")
        ax.set_facecolor("#0F172A")
        trail = np.array(payload.get("trail", [[0, 0, 0]]))
        ax.plot(trail[:, 0], trail[:, 1], trail[:, 2], color="#38BDF8", linewidth=1.2)
        ax.scatter(trail[-1, 0], trail[-1, 1], trail[-1, 2], color="#F59E0B", s=40)
        ax.set_title(f"{title} — Lorenz Attractor (t={payload.get('t', 0)}s)")
        fig.tight_layout()
        return fig

    if mode in ("chemistry_molecule", "bio_dna_protein_3d"):
        fig = plt.figure(figsize=(8.0, 5.8), dpi=150)
        ax = fig.add_subplot(111, projection="3d")
        ax.set_facecolor("#0F172A")
        atoms = payload["atoms"]
        for a_i, b_i, order in payload["bonds"]:
            p1, p2 = atoms[a_i], atoms[b_i]
            ax.plot([p1["x"], p2["x"]], [p1["y"], p2["y"]], [p1["z"], p2["z"]], color="#94A3B8", linewidth=1.6 * order)
        for a in atoms:
            ax.scatter(a["x"], a["y"], a["z"], s=(a["radius"] * 420), color=a["color"], edgecolors="#0F172A", linewidth=1.0)
        ax.set_title(f"{title}")
        fig.tight_layout()
        return fig

    if mode == "bio_cell_3d":
        fig = plt.figure(figsize=(8.0, 5.8), dpi=150)
        ax = fig.add_subplot(111, projection="3d")
        ax.set_facecolor("#0F172A")
        for o in payload["organelles"]:
            ax.scatter(o["x"], o["y"], o["z"], s=o["r"] * 1200, color=o["color"], alpha=0.85, label=o["name"])
        ax.legend(facecolor="#0F172A", edgecolor="#334155", fontsize=7, loc="upper left")
        ax.set_title(f"3D Cell Structure — {payload.get('cell_type', '').replace('_', ' ').title()}")
        fig.tight_layout()
        return fig

    if mode == "math_linear_3d":
        fig = plt.figure(figsize=(8.0, 5.8), dpi=150)
        ax = fig.add_subplot(111, projection="3d")
        ax.set_facecolor("#0F172A")
        tv = np.array(payload["transformed_vertices"])
        bv = np.array(payload["base_vertices"])
        for e0, e1 in payload["edges"]:
            ax.plot([bv[e0, 0], bv[e1, 0]], [bv[e0, 1], bv[e1, 1]], [bv[e0, 2], bv[e1, 2]], color="#475569", linestyle=":")
            ax.plot([tv[e0, 0], tv[e1, 0]], [tv[e0, 1], tv[e1, 1]], [tv[e0, 2], tv[e1, 2]], color="#38BDF8", linewidth=2.0)
        ax.set_title("3D Linear Matrix Transformation")
        fig.tight_layout()
        return fig

    if mode == "math_geometry_3d":
        fig = plt.figure(figsize=(8.0, 5.8), dpi=150)
        ax = fig.add_subplot(111, projection="3d")
        ax.set_facecolor("#0F172A")
        verts = np.array(payload["vertices"])
        for e0, e1 in payload["edges"]:
            ax.plot([verts[e0, 0], verts[e1, 0]], [verts[e0, 1], verts[e1, 1]], [verts[e0, 2], verts[e1, 2]], color="#38BDF8", linewidth=1.8)
        ax.scatter(verts[:, 0], verts[:, 1], verts[:, 2], color="#F59E0B", s=45)
        ax.set_title(f"3D Geometry — {payload.get('solid_type', 'solid').title()}")
        fig.tight_layout()
        return fig

    if mode == "chemistry_orbital":
        fig = plt.figure(figsize=(8.0, 5.8), dpi=150)
        ax = fig.add_subplot(111, projection="3d")
        ax.set_facecolor("#0F172A")
        pts = np.array(payload["points"])
        phases = np.array(payload["phases"])
        if len(pts) > 0:
            colors = np.where(phases > 0, "#38BDF8", "#F97316")
            ax.scatter(pts[:, 0], pts[:, 1], pts[:, 2], c=colors, s=12, alpha=0.72)
        qn = payload.get("quantum_numbers", {})
        ax.set_title(f"Hydrogen Orbital ψ(n={qn.get('n')}, l={qn.get('l')}, m={qn.get('m')})")
        fig.tight_layout()
        return fig

    fig, ax = plt.subplots(figsize=(8.2, 5.2), dpi=150)
    ax.grid(True, linestyle="--", alpha=0.45)

    if mode == "math_2d":
        xs = np.array(payload["x"], dtype=float)
        ys = np.array([np.nan if v is None else v for v in payload["y"]], dtype=float)
        ax.plot(xs, ys, color="#38BDF8", linewidth=2.2, label="f(x)")
        if payload.get("dy"):
            dys = np.array([np.nan if v is None else v for v in payload["dy"]], dtype=float)
            ax.plot(xs, dys, color="#F59E0B", linewidth=1.5, linestyle="--", label="f'(x)")
        if payload.get("roots"):
            ax.scatter(payload["roots"], [0.0] * len(payload["roots"]), color="#10B981", s=36, zorder=5, label="Roots")
        if payload.get("extrema"):
            exs = [e["x"] for e in payload["extrema"]]
            eys = [e["y"] for e in payload["extrema"]]
            ax.scatter(exs, eys, color="#F43F5E", marker="^", s=44, zorder=6, label="Extrema")
        ax.axhline(0, color="#475569", linewidth=0.9)
        ax.axvline(0, color="#475569", linewidth=0.9)
        ax.legend(facecolor="#0F172A", edgecolor="#334155")
        ax.set_title(f"f(x) = {payload.get('formula', '')}")

    elif mode == "math_taylor":
        xs = np.array(payload["x"], dtype=float)
        ys = np.array([np.nan if v is None else v for v in payload["y"]], dtype=float)
        pys = np.array([np.nan if v is None else v for v in payload["dy"]], dtype=float)
        ax.plot(xs, ys, color="#38BDF8", linewidth=2.2, label="Exact f(x)")
        ax.plot(xs, pys, color="#F59E0B", linewidth=1.8, linestyle="--", label=f"Taylor P_{payload.get('order', 5)}(x)")
        ax.legend(facecolor="#0F172A", edgecolor="#334155")
        ax.set_title(f"Taylor Expansion Order {payload.get('order', 5)}")

    elif mode == "math_ode":
        vecs = np.array(payload.get("vectors", []))
        if len(vecs) > 0:
            ax.quiver(vecs[:, 0], vecs[:, 1], vecs[:, 2], vecs[:, 3], color="#475569", alpha=0.75, scale=22)
        for tr in payload.get("trajectories", []):
            arr = np.array(tr)
            if len(arr) > 1:
                ax.plot(arr[:, 0], arr[:, 1], color="#38BDF8", linewidth=1.5, alpha=0.85)
        b = payload["bounds"]
        ax.set_xlim(b["x_min"], b["x_max"])
        ax.set_ylim(b["y_min"], b["y_max"])
        ax.set_title(f"ODE Phase Portrait — {payload.get('ode_system', '').replace('_', ' ').title()}")

    elif mode in ("math_vector_calculus", "physics_fluid", "physics_heat_2d"):
        xs = np.array(payload["x"])
        ys = np.array(payload["y"])
        Z = np.array(payload["z"])
        cmap = "coolwarm" if mode in ("physics_fluid", "math_vector_calculus") else "inferno"
        cf = ax.contourf(xs, ys, Z, levels=20, cmap=cmap, alpha=0.88)
        fig.colorbar(cf, ax=ax, shrink=0.85)
        vecs = np.array(payload.get("vectors", []))
        if len(vecs) > 0:
            ax.quiver(vecs[:, 0], vecs[:, 1], vecs[:, 2], vecs[:, 3], color="#F8FAFC", alpha=0.7)
        if payload.get("path"):
            p = np.array(payload["path"])
            ax.plot(p[:, 0], p[:, 1], color="#10B981", linewidth=2.0, label="Closed Contour C")
            ax.legend(facecolor="#0F172A", edgecolor="#334155")
        ax.set_title(title)

    elif mode == "math_linear_2d":
        uc = np.array(payload["unit_circle"])
        el = np.array(payload["transformed_ellipse"])
        ax.plot(uc[:, 0], uc[:, 1], color="#64748B", linestyle="--", label="Unit Circle")
        ax.plot(el[:, 0], el[:, 1], color="#38BDF8", linewidth=2.2, label="A(Unit Circle)")
        ax.quiver([0, 0], [0, 0], [payload["basis_i"][0], payload["basis_j"][0]], [payload["basis_i"][1], payload["basis_j"][1]], angles="xy", scale_units="xy", scale=1, color=["#F43F5E", "#10B981"])
        b = payload["bounds"]
        ax.set_xlim(b["x_min"], b["x_max"])
        ax.set_ylim(b["y_min"], b["y_max"])
        ax.set_aspect("equal")
        ax.legend(facecolor="#0F172A", edgecolor="#334155")
        ax.set_title("2D Matrix Transformation & Eigenbasis")

    elif mode in ("math_prob_dist", "math_prime_gaps", "physics_heat_1d", "physics_circuit", "physics_sound_resonance", "chemistry_ph", "chemistry_stoichiometry"):
        xs = np.array(payload["x"], dtype=float)
        ys = np.array(payload["y"], dtype=float)
        ax.plot(xs, ys, color="#38BDF8", linewidth=2.2, label="Primary Curve")
        if payload.get("dy"):
            dys = np.array(payload["dy"], dtype=float)
            ax.plot(xs, dys, color="#F59E0B", linewidth=1.6, linestyle="--", label="Secondary Curve")
        ax.legend(facecolor="#0F172A", edgecolor="#334155")
        ax.set_title(title)

    elif mode == "math_regression":
        sc = np.array(payload["scatter"])
        ax.scatter(sc[:, 0], sc[:, 1], color="#38BDF8", s=26, alpha=0.8, label="Samples")
        ax.plot(payload["x"], payload["y"], color="#F59E0B", linewidth=2.2, label="OLS Regression")
        ax.legend(facecolor="#0F172A", edgecolor="#334155")
        ax.set_title("Linear Regression & Correlation")

    elif mode == "math_monte_carlo":
        sc = np.array(payload["scatter"])
        ins = sc[sc[:, 2] == 1]
        out = sc[sc[:, 2] == 0]
        if len(ins):
            ax.scatter(ins[:, 0], ins[:, 1], color="#10B981", s=10, alpha=0.75, label="Inside r<=1")
        if len(out):
            ax.scatter(out[:, 0], out[:, 1], color="#F43F5E", s=10, alpha=0.65, label="Outside")
        th = np.linspace(0, 2 * np.pi, 180)
        ax.plot(np.cos(th), np.sin(th), color="#F8FAFC", linewidth=1.2)
        ax.set_aspect("equal")
        ax.legend(facecolor="#0F172A", edgecolor="#334155")
        ax.set_title("Monte Carlo Pi Estimation")

    elif mode in ("math_random_walk", "math_conformal"):
        lines = payload.get("trajectories") or payload.get("grid_w", [])
        for ln in lines:
            pts = [p for p in ln if p is not None]
            if len(pts) > 1:
                arr = np.array(pts)
                ax.plot(arr[:, 0], arr[:, 1], linewidth=1.3, alpha=0.85)
        ax.set_aspect("equal")
        ax.set_title(title)

    elif mode == "math_conic":
        pts = [p for p in payload["curve_points"] if p is not None]
        if pts:
            arr = np.array(pts)
            ax.scatter(arr[:, 0], arr[:, 1], color="#38BDF8", s=8)
        ax.scatter([0], [0], color="#F59E0B", s=60, label="Focus")
        ax.set_aspect("equal")
        ax.set_xlim(-6, 6)
        ax.set_ylim(-6, 6)
        ax.set_title(f"Conic Section: {payload.get('conic_kind', '')}")

    elif mode == "math_number_theory":
        pts = np.array(payload.get("points", []))
        if len(pts):
            ax.scatter(pts[:, 0], pts[:, 1], color="#38BDF8", s=12, label="Primes / Seeds")
        tpts = np.array(payload.get("twin_points", []))
        if len(tpts):
            ax.scatter(tpts[:, 0], tpts[:, 1], color="#F59E0B", s=16, label="Twin Primes")
        ax.set_aspect("equal")
        ax.legend(facecolor="#0F172A", edgecolor="#334155")
        ax.set_title(title)

    elif mode == "physics_optics":
        if payload.get("optics_mode") == "diffraction":
            ax.plot(payload["x"], payload["y"], color="#38BDF8", linewidth=2.0, label="Intensity I(θ)")
            ax.plot(payload["x"], payload["dy"], color="#F59E0B", linestyle="--", linewidth=1.3, label="Envelope")
            ax.legend(facecolor="#0F172A", edgecolor="#334155")
        elif payload.get("optics_mode") == "refraction":
            inc = np.array(payload["incident_ray"])
            ref = np.array(payload["reflected_ray"])
            ax.plot(inc[:, 0], inc[:, 1], color="#38BDF8", linewidth=2.2, label="Incident")
            ax.plot(ref[:, 0], ref[:, 1], color="#F59E0B", linewidth=1.8, linestyle="--", label="Reflected")
            if payload.get("refracted_ray"):
                rfr = np.array(payload["refracted_ray"])
                ax.plot(rfr[:, 0], rfr[:, 1], color="#10B981", linewidth=2.2, label="Refracted")
            ax.axhline(0, color="#94A3B8", linewidth=1.2)
            ax.axvline(0, color="#475569", linestyle=":")
            ax.set_aspect("equal")
            ax.legend(facecolor="#0F172A", edgecolor="#334155")
        elif payload.get("optics_mode") == "prism":
            verts = np.array(payload.get("prism_vertices", []))
            if len(verts) == 3:
                poly = plt.Polygon(verts, closed=True, facecolor="#1E293B", edgecolor="#38BDF8", linewidth=2.0, alpha=0.65)
                ax.add_patch(poly)
            for ray in payload.get("prism_rays", []):
                pts = np.array(ray["points"])
                ax.plot(pts[:2, 0], pts[:2, 1], color="#F8FAFC", linewidth=2.2, alpha=0.85)
                ax.plot(pts[1:, 0], pts[1:, 1], color=ray["color"], linewidth=1.8)
            b = payload["bounds"]
            ax.set_xlim(b["x_min"], b["x_max"])
            ax.set_ylim(b["y_min"], b["y_max"])
            ax.set_aspect("equal")
        else:
            for r in payload.get("rays", []):
                arr = np.array(r)
                ax.plot(arr[:, 0], arr[:, 1], color="#38BDF8", linewidth=1.5)
            ax.axvline(0, color="#22D3EE", linewidth=3.0)
            ax.axhline(0, color="#475569", linewidth=0.9)
        ax.set_title(title)

    elif mode == "physics_relativity":
        b = payload["bounds"]
        ax.plot([-5, 5], [-5, 5], color="#F59E0B", linestyle="--", label="Light Cone (c=1)")
        ax.plot([-5, 5], [5, -5], color="#F59E0B", linestyle="--")
        ctp = np.array(payload["ct_prime_axis"])
        xp = np.array(payload["x_prime_axis"])
        ax.plot(ctp[:, 0], ctp[:, 1], color="#38BDF8", linewidth=2.0, label="ct' axis")
        ax.plot(xp[:, 0], xp[:, 1], color="#10B981", linewidth=2.0, label="x' axis")
        hyp = np.array(payload["hyperbola"])
        ax.plot(hyp[:, 0], hyp[:, 1], color="#A855F7", linewidth=1.5, label="Invariant Proper Time")
        ax.set_xlim(b["x_min"], b["x_max"])
        ax.set_ylim(b["y_min"], b["y_max"])
        ax.set_aspect("equal")
        ax.legend(facecolor="#0F172A", edgecolor="#334155")
        ax.set_title("Minkowski Spacetime Diagram")

    elif mode == "physics_doppler":
        for wf in payload.get("wavefronts", []):
            circ = plt.Circle((wf["cx"], wf["cy"]), wf["r"], color="#38BDF8", fill=False, alpha=0.65)
            ax.add_patch(circ)
        src = payload["source"]
        ax.scatter([src[0]], [src[1]], color="#F59E0B", s=80, zorder=5)
        b = payload["bounds"]
        ax.set_xlim(b["x_min"], b["x_max"])
        ax.set_ylim(b["y_min"], b["y_max"])
        ax.set_aspect("equal")
        ax.set_title("Acoustic Doppler Wavefronts")

    elif mode == "chemistry_periodic":
        shells = payload.get("shells", [1])
        ax.scatter([0], [0], color="#F59E0B", s=180, zorder=5)
        for idx, count in enumerate(shells):
            r = idx + 1.0
            circ = plt.Circle((0, 0), r, color="#475569", fill=False, linestyle="--")
            ax.add_patch(circ)
            angs = np.linspace(0, 2 * np.pi, count, endpoint=False)
            ax.scatter(r * np.cos(angs), r * np.sin(angs), color="#38BDF8", s=45, zorder=6)
        lim = len(shells) + 1.2
        ax.set_xlim(-lim, lim)
        ax.set_ylim(-lim, lim)
        ax.set_aspect("equal")
        ax.set_title(f"{payload.get('name')} ({payload.get('symbol')}, Z={payload.get('atomic_number')})")

    elif mode == "wave_1d":
        xs = np.array(payload["x"])
        ys = np.array(payload["y"])
        ax.plot(xs, ys, color="#22D3EE", linewidth=2.2)
        ax.fill_between(xs, ys, 0, color="#22D3EE", alpha=0.14)
        ax.set_title(f"Fourier Wave Superposition (t={payload.get('t', 0)}s)")

    elif mode == "wave_tunneling":
        xs = np.array(payload["x"])
        prob = np.array(payload["prob"])
        re_psi = np.array(payload["re_psi"])
        bar = np.array(payload["barrier"])
        scale_b = max(float(np.max(prob)), 0.4) / max(float(np.max(bar)), 1e-3)
        ax.fill_between(xs, bar * scale_b, 0, color="#F43F5E", alpha=0.22, label="Potential Barrier V(x)")
        ax.plot(xs, re_psi * 0.35, color="#F59E0B", linewidth=1.1, alpha=0.7, label="Re(ψ)")
        ax.plot(xs, prob, color="#38BDF8", linewidth=2.2, label="|ψ(x, t)|²")
        ax.legend(facecolor="#0F172A", edgecolor="#334155")
        ax.set_title(f"1D Quantum Tunneling SSFM (t={payload.get('t', 0)}s)")

    elif mode == "chemistry_kinetics":
        xs = np.array(payload["x"])
        ys = np.array(payload["y"])
        ax.plot(xs, ys, color="#38BDF8", linewidth=2.2, label="Maxwell-Boltzmann f(v)")
        v_act = float(payload.get("v_act", 0.0))
        mask_act = xs >= v_act
        if np.any(mask_act):
            ax.fill_between(xs[mask_act], ys[mask_act], 0, color="#10B981", alpha=0.35, label="Reactive")
        ax.legend(facecolor="#0F172A", edgecolor="#334155")
        ax.set_title("Maxwell-Boltzmann Speed Distribution & Arrhenius Threshold")

    elif mode == "physics_double_pendulum":
        joints = payload["joints"]
        trail = np.array(payload.get("trail", []))
        if len(trail) > 1:
            ax.plot(trail[:, 0], trail[:, 1], color="#38BDF8", linewidth=1.0, alpha=0.65)
        ax.plot([j[0] for j in joints], [j[1] for j in joints], color="#F8FAFC", linewidth=2.5, marker="o", markersize=8, markerfacecolor="#F59E0B")
        r = payload["bounds"]["range"]
        ax.set_xlim(-r, r)
        ax.set_ylim(-r, r)
        ax.set_aspect("equal")
        ax.set_title(f"Double Pendulum Twin Chaos (t={payload.get('t', 0)}s)")

    elif mode == "physics_gravity":
        for idx, body in enumerate(payload["bodies"]):
            tr = np.array(body["trail"])
            col = "#F59E0B" if idx == 0 else "#38BDF8"
            if len(tr) > 1:
                ax.plot(tr[:, 0], tr[:, 1], color=col, linewidth=1.0, alpha=0.65)
            ax.scatter(body["x"], body["y"], s=max(40, body["mass"] * 22), color=col, zorder=5)
        r = payload["bounds"]["range"]
        ax.set_xlim(-r, r)
        ax.set_ylim(-r, r)
        ax.set_aspect("equal")
        ax.set_title(f"N-Body Orbital Gravity (t={payload.get('t', 0)}s)")

    elif mode == "physics_particles":
        pts = payload["particles"]
        xs = [p["x"] for p in pts]
        ys = [p["y"] for p in pts]
        cols = ["#38BDF8" if p["charge"] > 0 else "#F97316" for p in pts]
        ax.scatter(xs, ys, c=cols, s=36, alpha=0.88)
        r = payload["bounds"]["range"]
        ax.set_xlim(-r, r)
        ax.set_ylim(-r, r)
        ax.set_aspect("equal")
        ax.set_title(f"Elastic Charged Particle Chamber (t={payload.get('t', 0)}s)")

    elif mode == "physics_em_field":
        vecs = np.array(payload.get("vectors", []))
        if len(vecs) > 0:
            ax.quiver(vecs[:, 0], vecs[:, 1], vecs[:, 2], vecs[:, 3], color="#64748B", alpha=0.8, scale=22)
        for src in payload.get("sources", []):
            col = "#38BDF8" if src["q"] > 0 else "#F43F5E"
            ax.scatter([src["x"]], [src["y"]], color=col, s=110, edgecolors="#F8FAFC", zorder=5)
        for pr in payload.get("probes", []):
            tr = np.array(pr.get("trail", []))
            col = "#22D3EE" if pr["q"] > 0 else "#F59E0B"
            if len(tr) > 1:
                ax.plot(tr[:, 0], tr[:, 1], color=col, linewidth=1.6)
            ax.scatter([pr["x"]], [pr["y"]], color=col, s=55, zorder=6)
        r = payload["bounds"]["range"]
        ax.set_xlim(-r, r)
        ax.set_ylim(-r, r)
        ax.set_aspect("equal")
        ax.set_title(f"Electromagnetic Field (t={payload.get('t', 0)}s)")

    fig.tight_layout()
    return fig
