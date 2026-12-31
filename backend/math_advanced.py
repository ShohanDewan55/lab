"""Advanced Mathematics module: Vector Calculus, Linear Algebra, Probability & Statistics, Complex Analysis, Geometry, and Number Theory."""

from __future__ import annotations

import base64
import colorsys
import io
import math
from typing import Any, Dict, List, Tuple

import numpy as np
from PIL import Image
from scipy import stats
import sympy as sp


def _to_float_list(arr: np.ndarray) -> List[float]:
    return [round(float(v), 5) if np.isfinite(v) else 0.0 for v in arr]


def compute_vector_calculus(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    vc_mode = str(params.get("vc_mode", "gradient"))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))
    scale = max(0.2, min(3.0, float(params.get("a", 1.2))))
    freq = max(0.3, min(3.5, float(params.get("k", 1.2))))
    span = max(2.0, min(6.0, float(params.get("span", 3.5))))
    radius = max(0.5, min(span * 0.85, float(params.get("path_radius", 2.0))))

    nx, ny = 30, 30
    xs = np.linspace(-span, span, nx)
    ys = np.linspace(-span, span, ny)
    X, Y = np.meshgrid(xs, ys)

    # Scalar field or vector field components
    if vc_mode == "gradient":
        Z = scale * (np.sin(freq * X + 0.35 * t_val) * np.cos(freq * Y) + 0.15 * (X**2 - Y**2))
        dZ_dy, dZ_dx = np.gradient(Z, ys, xs)
        U, V = dZ_dx, dZ_dy
        scalar_field = Z
        latex = f"f(x,y) = {scale:.2f}\\sin({freq:.2f}x + 0.35t)\\cos({freq:.2f}y) + 0.15(x^2-y^2)"
        deriv_latex = "\\nabla f = (\\partial_x f,\\, \\partial_y f)"
    elif vc_mode == "divergence":
        # Sink + source dipole + radial expansion
        U = scale * (X * np.exp(-0.22 * (X**2 + Y**2)) * np.cos(0.4 * t_val) + 0.35 * np.sin(freq * X))
        V = scale * (Y * np.exp(-0.22 * (X**2 + Y**2)) * np.cos(0.4 * t_val) - 0.25 * np.cos(freq * Y))
        dU_dy, dU_dx = np.gradient(U, ys, xs)
        dV_dy, dV_dx = np.gradient(V, ys, xs)
        scalar_field = dU_dx + dV_dy  # Divergence
        latex = "\\mathbf{F}(x,y) = (P(x,y),\\, Q(x,y))"
        deriv_latex = "\\nabla \\cdot \\mathbf{F} = \\partial_x P + \\partial_y Q"
    elif vc_mode == "curl":
        # Vortex / rotational field
        r2 = X**2 + Y**2 + 0.35
        U = scale * (-Y / r2 + 0.25 * np.sin(freq * Y + 0.4 * t_val))
        V = scale * (X / r2 + 0.25 * np.cos(freq * X - 0.4 * t_val))
        dU_dy, dU_dx = np.gradient(U, ys, xs)
        dV_dy, dV_dx = np.gradient(V, ys, xs)
        scalar_field = dV_dx - dU_dy  # Scalar 2D curl (vorticity)
        latex = "\\mathbf{F}(x,y) = \\frac{a}{r^2+0.35}(-y, x) + \\text{harmonic shear}"
        deriv_latex = "(\\nabla \\times \\mathbf{F})_z = \\partial_x Q - \\partial_y P"
    else:
        # Surface integral flux across z = g(x, y)
        Z = scale * np.exp(-0.25 * (X**2 + Y**2)) * np.cos(0.5 * freq * np.sqrt(X**2 + Y**2) - 0.5 * t_val)
        dZ_dy, dZ_dx = np.gradient(Z, ys, xs)
        U, V = -dZ_dx, -dZ_dy
        scalar_field = Z
        # Flux of radial upward field F = (0.3x, 0.3y, 1.0) through surface
        integrand = (0.3 * X) * (-dZ_dx) + (0.3 * Y) * (-dZ_dy) + 1.0
        flux = float(np.trapezoid(np.trapezoid(integrand, xs, axis=1), ys, axis=0))
        return {
            "mode": "math_3d",
            "subtype": "vector_calculus_surface",
            "t": round(t_val, 3),
            "latex": "z = a\\,e^{-0.25r^2}\\cos(0.5kr - 0.5t)",
            "derivative_latex": "\\Phi = \\iint_S \\mathbf{F} \\cdot \\hat{n}\\, dS",
            "x": [round(float(v), 4) for v in xs],
            "y": [round(float(v), 4) for v in ys],
            "z": [[round(float(val), 4) for val in row] for row in Z],
            "metrics": {
                "surface_flux": round(flux, 4),
                "z_min": round(float(np.min(Z)), 4),
                "z_max": round(float(np.max(Z)), 4),
                "domain_area": round(float((2 * span) ** 2), 2),
            },
        }

    # Subsample vector arrows (13x13) for clear rendering
    step = 2
    vectors: List[List[float]] = []
    for j in range(1, ny - 1, step):
        for i in range(1, nx - 1, step):
            vectors.append([
                round(float(xs[i]), 3),
                round(float(ys[j]), 3),
                round(float(U[j, i]), 4),
                round(float(V[j, i]), 4),
            ])

    # Parametric circular closed path C: r(theta) = R (cos theta, sin theta)
    thetas = np.linspace(0.0, 2.0 * np.pi, 160)
    px = radius * np.cos(thetas)
    py = radius * np.sin(thetas)
    path_pts = [[round(float(x0), 4), round(float(y0), 4)] for x0, y0 in zip(px, py)]

    # Interpolate field on closed loop for circulation and outward flux integrals
    from scipy.interpolate import RegularGridInterpolator
    interp_u = RegularGridInterpolator((ys, xs), U, bounds_error=False, fill_value=0.0)
    interp_v = RegularGridInterpolator((ys, xs), V, bounds_error=False, fill_value=0.0)
    pts = np.column_stack([py, px])
    u_path = interp_u(pts)
    v_path = interp_v(pts)
    dx_dth = -radius * np.sin(thetas)
    dy_dth = radius * np.cos(thetas)
    circulation = float(np.trapezoid(u_path * dx_dth + v_path * dy_dth, thetas))
    outward_flux = float(np.trapezoid(u_path * dy_dth - v_path * dx_dth, thetas))

    return {
        "mode": "math_vector_calculus",
        "vc_mode": vc_mode,
        "t": round(t_val, 3),
        "latex": latex,
        "derivative_latex": deriv_latex,
        "x": [round(float(v), 4) for v in xs],
        "y": [round(float(v), 4) for v in ys],
        "z": [[round(float(val), 4) for val in row] for row in scalar_field],
        "vectors": vectors,
        "path": path_pts,
        "bounds": {"x_min": -span, "x_max": span, "y_min": -span, "y_max": span},
        "metrics": {
            "line_circulation": round(circulation, 4),
            "closed_flux": round(outward_flux, 4),
            "field_min": round(float(np.min(scalar_field)), 4),
            "field_max": round(float(np.max(scalar_field)), 4),
            "path_radius": round(radius, 2),
        },
    }


def compute_linear_algebra(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    la_mode = str(params.get("la_mode", "transform_2d"))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    if la_mode == "transform_3d":
        sx = float(params.get("a11", 1.3))
        sy = float(params.get("a22", 0.9))
        sz = float(params.get("a33", 1.2))
        shear_xy = float(params.get("a12", 0.45))
        rot_deg = float(params.get("rot_deg", 25.0)) + t_val * 12.0
        th = math.radians(rot_deg)

        Rz = np.array([
            [math.cos(th), -math.sin(th), 0.0],
            [math.sin(th), math.cos(th), 0.0],
            [0.0, 0.0, 1.0],
        ])
        S = np.array([
            [sx, shear_xy, 0.0],
            [0.0, sy, 0.15 * shear_xy],
            [0.0, 0.0, sz],
        ])
        A = Rz @ S
        det = float(np.linalg.det(A))
        trace = float(np.trace(A))
        eigvals, eigvecs = np.linalg.eig(A)

        # Unit cube vertices centered at origin [-0.8, 0.8]^3
        c = 0.85
        base_verts = np.array([
            [-c, -c, -c], [c, -c, -c], [c, c, -c], [-c, c, -c],
            [-c, -c, c], [c, -c, c], [c, c, c], [-c, c, c],
        ])
        trans_verts = (A @ base_verts.T).T
        edges = [
            [0, 1], [1, 2], [2, 3], [3, 0],
            [4, 5], [5, 6], [6, 7], [7, 4],
            [0, 4], [1, 5], [2, 6], [3, 7],
        ]
        real_eigs = []
        for idx, ev in enumerate(eigvals):
            if abs(ev.imag) < 1e-6:
                vec = np.real(eigvecs[:, idx])
                real_eigs.append({
                    "lambda": round(float(ev.real), 4),
                    "vec": [round(float(v), 4) for v in vec],
                })

        return {
            "mode": "math_linear_3d",
            "t": round(t_val, 3),
            "latex": f"A \\in \\mathbb{{R}}^{{3\\times 3}},\\; \\det(A)={det:.3f},\\; \\operatorname{{tr}}(A)={trace:.3f}",
            "derivative_latex": "T(\\mathbf{x}) = A\\mathbf{x}",
            "matrix": [[round(float(v), 3) for v in row] for row in A],
            "base_vertices": [[round(float(v), 4) for v in row] for row in base_verts],
            "transformed_vertices": [[round(float(v), 4) for v in row] for row in trans_verts],
            "edges": edges,
            "basis_vectors": [
                {"label": "Ae1", "vec": [round(float(v), 4) for v in A[:, 0]], "color": "#ef4444"},
                {"label": "Ae2", "vec": [round(float(v), 4) for v in A[:, 1]], "color": "#10b981"},
                {"label": "Ae3", "vec": [round(float(v), 4) for v in A[:, 2]], "color": "#38bdf8"},
            ],
            "eigenvectors": real_eigs,
            "metrics": {
                "determinant": round(det, 4),
                "trace": round(trace, 4),
                "volume_scale": round(abs(det), 4),
                "condition_num": round(float(np.linalg.cond(A)), 3),
                "real_eigenvalues": len(real_eigs),
            },
        }

    # 2D Matrix transformation
    a11 = float(params.get("a11", 1.3))
    a12 = float(params.get("a12", 0.5))
    a21 = float(params.get("a21", -0.2))
    a22 = float(params.get("a22", 1.1))
    rot_deg = float(params.get("rot_deg", 0.0)) + (t_val * 10.0 if t_val > 0 else 0.0)
    th = math.radians(rot_deg)
    R = np.array([[math.cos(th), -math.sin(th)], [math.sin(th), math.cos(th)]])
    A = R @ np.array([[a11, a12], [a21, a22]])

    det = float(np.linalg.det(A))
    trace = float(np.trace(A))
    eigvals, eigvecs = np.linalg.eig(A)
    _, svd_s, _ = np.linalg.svd(A)

    # Unit circle & transformed ellipse
    thetas = np.linspace(0, 2 * np.pi, 96)
    circle = np.vstack([np.cos(thetas), np.sin(thetas)])
    ellipse = A @ circle

    # Unit square [0,1]^2 -> parallelogram
    sq = np.array([[0, 1, 1, 0, 0], [0, 0, 1, 1, 0]], dtype=float)
    para = A @ sq

    # Transformed coordinate grid lines
    grid_lines = []
    for k in np.linspace(-2.0, 2.0, 9):
        p1 = A @ np.array([-2.5, k])
        p2 = A @ np.array([2.5, k])
        grid_lines.append([[round(float(p1[0]), 3), round(float(p1[1]), 3)], [round(float(p2[0]), 3), round(float(p2[1]), 3)]])
        q1 = A @ np.array([k, -2.5])
        q2 = A @ np.array([k, 2.5])
        grid_lines.append([[round(float(q1[0]), 3), round(float(q1[1]), 3)], [round(float(q2[0]), 3), round(float(q2[1]), 3)]])

    eig_list = []
    eig_str_parts = []
    for idx, ev in enumerate(eigvals):
        if abs(ev.imag) < 1e-6:
            vec = np.real(eigvecs[:, idx])
            eig_list.append({"lambda": round(float(ev.real), 4), "vec": [round(float(vec[0]), 4), round(float(vec[1]), 4)]})
            eig_str_parts.append(f"{ev.real:.2f}")
        else:
            eig_str_parts.append(f"{ev.real:.2f}{ev.imag:+.2f}i")

    eig_joined = ",\\; ".join(eig_str_parts)
    span = max(3.5, float(np.max(np.abs(ellipse))) * 1.35)
    return {
        "mode": "math_linear_2d",
        "t": round(t_val, 3),
        "latex": f"A = \\begin{{bmatrix}}{A[0,0]:.2f} & {A[0,1]:.2f} \\\\ {A[1,0]:.2f} & {A[1,1]:.2f}\\end{{bmatrix}}",
        "derivative_latex": f"\\det(A)={det:.3f},\\; \\lambda = [{eig_joined}]",
        "matrix": [[round(float(A[0, 0]), 4), round(float(A[0, 1]), 4)], [round(float(A[1, 0]), 4), round(float(A[1, 1]), 4)]],
        "unit_circle": [[round(float(x0), 4), round(float(y0), 4)] for x0, y0 in circle.T],
        "transformed_ellipse": [[round(float(x0), 4), round(float(y0), 4)] for x0, y0 in ellipse.T],
        "parallelogram": [[round(float(x0), 4), round(float(y0), 4)] for x0, y0 in para.T],
        "grid_lines": grid_lines,
        "basis_i": [round(float(A[0, 0]), 4), round(float(A[1, 0]), 4)],
        "basis_j": [round(float(A[0, 1]), 4), round(float(A[1, 1]), 4)],
        "eigenvectors": eig_list,
        "bounds": {"x_min": -span, "x_max": span, "y_min": -span, "y_max": span},
        "metrics": {
            "determinant": round(det, 4),
            "trace": round(trace, 4),
            "area_scale": round(abs(det), 4),
            "sigma_max": round(float(svd_s[0]), 4),
            "sigma_min": round(float(svd_s[1]), 4),
            "eigenvalues": ", ".join(eig_str_parts),
        },
    }


def compute_probability_stats(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    prob_mode = str(params.get("prob_mode", "distributions"))
    dist_name = str(params.get("dist_name", "normal"))
    mu = float(params.get("mu", 0.0))
    sigma = max(0.15, float(params.get("sigma", 1.0)))
    n_trials = int(max(10, min(4000, float(params.get("n_samples", 400)))))
    noise = max(0.05, float(params.get("noise", 0.55)))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    if prob_mode == "distributions":
        if dist_name == "normal":
            rv = stats.norm(loc=mu, scale=sigma)
            xs = np.linspace(mu - 4 * sigma, mu + 4 * sigma, 220)
            pdf = rv.pdf(xs)
            cdf = rv.cdf(xs)
            latex = f"f(x) = \\frac{{1}}{{{sigma:.2f}\\sqrt{{2\\pi}}}} e^{{-\\frac{{(x - {mu:.2f})^2}}{{2\\cdot {sigma:.2f}^2}}}}"
        elif dist_name == "exponential":
            lam = max(0.2, abs(mu) + 0.8)
            rv = stats.expon(scale=1.0 / lam)
            xs = np.linspace(0.0, 6.0 / lam, 220)
            pdf = rv.pdf(xs)
            cdf = rv.cdf(xs)
            latex = f"f(x) = {lam:.2f} e^{{-{lam:.2f}x}},\\; x \\ge 0"
        elif dist_name == "gamma":
            k_shape = max(0.6, abs(mu) + 2.0)
            rv = stats.gamma(a=k_shape, scale=sigma)
            xs = np.linspace(0.01, max(8.0, k_shape * sigma * 3.0), 220)
            pdf = rv.pdf(xs)
            cdf = rv.cdf(xs)
            latex = f"\\text{{Gamma}}(k={k_shape:.2f},\\; \\theta={sigma:.2f})"
        elif dist_name == "student_t":
            df = max(1.5, sigma * 3.0)
            rv = stats.t(df=df, loc=mu)
            xs = np.linspace(mu - 5.5, mu + 5.5, 220)
            pdf = rv.pdf(xs)
            cdf = rv.cdf(xs)
            latex = f"t_{{\\nu={df:.1f}}}(x - {mu:.2f})"
        else:
            # Poisson discrete PMF plotted as stem/curve
            lam = max(1.0, min(25.0, abs(mu) * 2.5 + 4.0))
            rv = stats.poisson(mu=lam)
            xs = np.arange(0, int(lam + 4 * math.sqrt(lam)) + 2)
            pdf = rv.pmf(xs)
            cdf = rv.cdf(xs)
            latex = f"P(X=k) = \\frac{{{lam:.1f}^k e^{{-{lam:.1f}}}}}{{k!}}"

        mean_v, var_v, skew_v, kurt_v = rv.stats(moments="mvsk")
        return {
            "mode": "math_prob_dist",
            "latex": latex,
            "derivative_latex": "F(x) = \\int_{-\\infty}^{x} f(t)\\,dt",
            "x": _to_float_list(xs),
            "y": _to_float_list(pdf),
            "dy": _to_float_list(cdf),
            "metrics": {
                "mean": round(float(mean_v), 4) if np.isfinite(mean_v) else "∞",
                "variance": round(float(var_v), 4) if np.isfinite(var_v) else "∞",
                "std_dev": round(float(math.sqrt(var_v)), 4) if np.isfinite(var_v) else "∞",
                "skewness": round(float(skew_v), 4) if np.isfinite(skew_v) else "—",
                "kurtosis": round(float(kurt_v), 4) if np.isfinite(kurt_v) else "—",
            },
        }

    if prob_mode == "regression":
        rng = np.random.default_rng(42 + int(abs(mu * 10)))
        n_pts = min(140, max(20, n_trials // 4))
        xs = np.linspace(-3.0, 3.0, n_pts)
        slope_true = 1.15 if abs(mu) < 0.05 else mu
        ys = slope_true * xs + 0.4 + rng.normal(0.0, noise, size=n_pts)
        reg = stats.linregress(xs, ys)
        fit_y = reg.slope * xs + reg.intercept
        residuals = ys - fit_y
        rmse = float(np.sqrt(np.mean(residuals**2)))
        return {
            "mode": "math_regression",
            "latex": f"\\hat{{y}} = {reg.slope:.3f}x + {reg.intercept:.3f}",
            "derivative_latex": f"R^2 = {reg.rvalue**2:.4f},\\; r = {reg.rvalue:.4f}",
            "scatter": [[round(float(x0), 4), round(float(y0), 4)] for x0, y0 in zip(xs, ys)],
            "x": _to_float_list(xs),
            "y": _to_float_list(fit_y),
            "metrics": {
                "slope": round(float(reg.slope), 4),
                "intercept": round(float(reg.intercept), 4),
                "pearson_r": round(float(reg.rvalue), 4),
                "r_squared": round(float(reg.rvalue**2), 4),
                "p_value": f"{reg.pvalue:.2e}",
                "rmse": round(rmse, 4),
            },
        }

    if prob_mode == "monte_carlo":
        seed = 100 + int(t_val * 2)
        rng = np.random.default_rng(seed)
        pts_x = rng.uniform(-1.0, 1.0, size=n_trials)
        pts_y = rng.uniform(-1.0, 1.0, size=n_trials)
        inside = (pts_x**2 + pts_y**2) <= 1.0
        cum_pi = 4.0 * np.cumsum(inside) / np.arange(1, n_trials + 1)
        pi_est = float(cum_pi[-1])
        show_n = min(650, n_trials)
        scatter = [
            [round(float(pts_x[i]), 4), round(float(pts_y[i]), 4), 1 if inside[i] else 0]
            for i in range(show_n)
        ]
        step = max(1, n_trials // 120)
        return {
            "mode": "math_monte_carlo",
            "latex": "\\hat{\\pi}_N = 4 \\cdot \\frac{\\#\\{x_i^2 + y_i^2 \\le 1\\}}{N}",
            "derivative_latex": "\\sigma_{\\text{err}} \\propto N^{-1/2}",
            "scatter": scatter,
            "x": [float(i) for i in range(1, n_trials + 1, step)],
            "y": [round(float(cum_pi[i - 1]), 5) for i in range(1, n_trials + 1, step)],
            "metrics": {
                "pi_estimate": round(pi_est, 5),
                "exact_pi": round(math.pi, 5),
                "abs_error": round(abs(pi_est - math.pi), 5),
                "samples_n": n_trials,
                "inside_ratio": round(float(np.mean(inside)), 4),
            },
        }

    # 2D Random Walk ensemble
    rng = np.random.default_rng(77 + int(abs(mu * 5)))
    steps_n = min(450, max(60, n_trials // 2))
    walks_count = 6
    trajectories: List[List[List[float]]] = []
    final_r2 = []
    for _ in range(walks_count):
        angles = rng.uniform(0, 2 * np.pi, size=steps_n)
        dx = np.cos(angles) * sigma * 0.45
        dy = np.sin(angles) * sigma * 0.45
        wx = np.concatenate([[0.0], np.cumsum(dx)])
        wy = np.concatenate([[0.0], np.cumsum(dy)])
        final_r2.append(float(wx[-1] ** 2 + wy[-1] ** 2))
        trajectories.append([[round(float(x0), 3), round(float(y0), 3)] for x0, y0 in zip(wx, wy)])

    rms_emp = math.sqrt(float(np.mean(final_r2)))
    rms_theory = math.sqrt(steps_n) * sigma * 0.45
    span = max(8.0, rms_theory * 2.2)
    return {
        "mode": "math_random_walk",
        "latex": "\\langle r^2(N) \\rangle = N \\ell^2 \\implies r_{\\text{rms}} = \\ell\\sqrt{N}",
        "trajectories": trajectories,
        "bounds": {"x_min": -span, "x_max": span, "y_min": -span, "y_max": span},
        "metrics": {
            "steps_n": steps_n,
            "walkers": walks_count,
            "rms_empirical": round(rms_emp, 3),
            "rms_theoretical": round(rms_theory, 3),
            "step_length": round(sigma * 0.45, 3),
        },
    }


def compute_complex_math(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    complex_mode = str(params.get("complex_mode", "domain_coloring"))
    fn_name = str(params.get("complex_fn", "cubic_roots"))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))
    span = max(1.2, min(4.5, float(params.get("span", 2.4))))
    a_param = float(params.get("a", 1.0))

    def eval_fn(Z: np.ndarray) -> np.ndarray:
        phase_shift = np.exp(1j * 0.4 * t_val)
        if fn_name == "cubic_roots":
            return Z**3 - a_param * phase_shift
        if fn_name == "pole_dipole":
            return (Z**2 + a_param) / (Z**2 - a_param * phase_shift + 1e-6)
        if fn_name == "essential_exp":
            safe_z = np.where(np.abs(Z) < 0.04, 0.04 + 0j, Z)
            return np.exp(a_param / safe_z)
        if fn_name == "joukowsky":
            safe_z = np.where(np.abs(Z) < 0.05, 0.05 + 0j, Z)
            return 0.5 * (safe_z + (a_param**2) / safe_z)
        if fn_name == "sine_complex":
            return a_param * np.sin(Z + 0.3 * t_val)
        return (Z - 1.0) / (Z + 1.0 + 1e-6)

    if complex_mode == "conformal_map":
        grid_lines_z = []
        grid_lines_w = []
        vals = np.linspace(-span, span, 9)
        fine = np.linspace(-span, span, 72)
        for c in vals:
            z_h = fine + 1j * c
            w_h = eval_fn(z_h)
            w_h = np.where(np.abs(w_h) > 12.0, np.nan + 1j * np.nan, w_h)
            grid_lines_z.append([[round(float(z.real), 3), round(float(z.imag), 3)] for z in z_h])
            grid_lines_w.append([
                [round(float(w.real), 3), round(float(w.imag), 3)]
                if np.isfinite(w.real) and np.isfinite(w.imag)
                else None
                for w in w_h
            ])
            z_v = c + 1j * fine
            w_v = eval_fn(z_v)
            w_v = np.where(np.abs(w_v) > 12.0, np.nan + 1j * np.nan, w_v)
            grid_lines_z.append([[round(float(z.real), 3), round(float(z.imag), 3)] for z in z_v])
            grid_lines_w.append([
                [round(float(w.real), 3), round(float(w.imag), 3)]
                if np.isfinite(w.real) and np.isfinite(w.imag)
                else None
                for w in w_v
            ])
        return {
            "mode": "math_conformal",
            "fn_name": fn_name,
            "t": round(t_val, 3),
            "latex": f"w = f(z)\\; [{fn_name.replace('_', ' ')}]",
            "grid_z": grid_lines_z,
            "grid_w": grid_lines_w,
            "bounds": {"span": span},
            "metrics": {
                "function": fn_name,
                "domain_span": round(span, 2),
                "conformal_angle_preserving": "True (f'(z) != 0)",
                "parameter_a": round(a_param, 2),
            },
        }

    # Domain coloring RGBA image
    w, h = 240, 180
    xs = np.linspace(-span, span, w)
    ys = np.linspace(-span * (h / w), span * (h / w), h)
    X, Y = np.meshgrid(xs, ys)
    Z = X + 1j * Y
    W = eval_fn(Z)

    mag = np.abs(W)
    arg = np.angle(W)
    hue = (arg + np.pi) / (2.0 * np.pi)  # 0..1
    # Log-periodic magnitude rings for modulus contour visualization
    log_mag = np.log2(np.clip(mag, 1e-6, 1e6))
    rings = 0.72 + 0.28 * (0.5 + 0.5 * np.cos(2.0 * np.pi * log_mag))
    lightness = (2.0 / np.pi) * np.arctan(mag)
    sat = np.clip(1.0 - 0.35 * np.maximum(0.0, lightness - 0.7), 0.25, 1.0)
    val = np.clip(rings * (0.25 + 0.75 * np.minimum(1.0, lightness * 1.4)), 0.0, 1.0)

    # Vectorized HSV -> RGB conversion
    hi = np.floor(hue * 6.0).astype(int) % 6
    f = hue * 6.0 - np.floor(hue * 6.0)
    p = val * (1.0 - sat)
    q = val * (1.0 - f * sat)
    t_c = val * (1.0 - (1.0 - f) * sat)

    r = np.choose(hi, [val, q, p, p, t_c, val])
    g = np.choose(hi, [t_c, val, val, q, p, p])
    b = np.choose(hi, [p, p, t_c, val, val, q])

    rgb = np.stack([r, g, b], axis=-1)
    rgb = np.nan_to_num(rgb, nan=1.0, posinf=1.0, neginf=0.0)
    img_arr = np.clip(rgb * 255.0, 0, 255).astype(np.uint8)
    img = Image.fromarray(img_arr[::-1], mode="RGB")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    b64 = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")

    return {
        "mode": "math_complex_domain",
        "fn_name": fn_name,
        "t": round(t_val, 3),
        "latex": f"f(z)\\; \\text{{phase}}=\\arg(w),\\; \\text{{contours}}=\\log_2|w|",
        "image_base64": b64,
        "width": w,
        "height": h,
        "bounds": {
            "x_min": round(float(xs[0]), 4),
            "x_max": round(float(xs[-1]), 4),
            "y_min": round(float(ys[0]), 4),
            "y_max": round(float(ys[-1]), 4),
        },
        "metrics": {
            "function": fn_name,
            "max_modulus": round(float(np.nanmax(np.clip(mag, 0, 1e4))), 3),
            "min_modulus": round(float(np.nanmin(mag)), 5),
            "domain_span": round(span, 2),
        },
    }


def compute_geometry(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    geo_mode = str(params.get("geo_mode", "conic_sections"))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    if geo_mode == "geometry_3d":
        solid = str(params.get("solid_type", "icosahedron"))
        scale = max(0.5, min(2.5, float(params.get("a", 1.2))))
        phi = (1.0 + math.sqrt(5.0)) / 2.0

        if solid == "tetrahedron":
            verts = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]
            faces = [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]]
            edges = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]]
            s_len = 2.0 * math.sqrt(2.0) * scale / math.sqrt(3.0)
            vol = (s_len**3) / (6.0 * math.sqrt(2.0))
            area = math.sqrt(3.0) * (s_len**2)
        elif solid == "octahedron":
            verts = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
            faces = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]]
            edges = [[0, 2], [2, 1], [1, 3], [3, 0], [0, 4], [2, 4], [1, 4], [3, 4], [0, 5], [2, 5], [1, 5], [3, 5]]
            s_len = math.sqrt(2.0) * scale
            vol = (math.sqrt(2.0) / 3.0) * (s_len**3)
            area = 2.0 * math.sqrt(3.0) * (s_len**2)
        elif solid == "cube":
            verts = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]
            faces = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]]
            edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]
            s_len = 2.0 * scale / math.sqrt(3.0)
            vol = s_len**3
            area = 6.0 * (s_len**2)
        else:
            # Icosahedron (normalized to unit circumradius)
            raw = [
                [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
                [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
                [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
            ]
            verts = raw
            faces = [
                [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
                [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
                [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
                [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
            ]
            edge_set = set()
            for f in faces:
                for i in range(3):
                    e = tuple(sorted((f[i], f[(i + 1) % 3])))
                    edge_set.add(e)
            edges = [list(e) for e in sorted(edge_set)]
            s_len = (2.0 / math.sqrt(1.0 + phi**2)) * scale
            vol = (5.0 / 12.0) * (3.0 + math.sqrt(5.0)) * (s_len**3)
            area = 5.0 * math.sqrt(3.0) * (s_len**2)

        arr_v = np.array(verts, dtype=float)
        norms = np.linalg.norm(arr_v, axis=1, keepdims=True)
        arr_v = (arr_v / np.max(norms)) * scale * 1.4
        return {
            "mode": "math_geometry_3d",
            "solid_type": solid,
            "t": round(t_val, 3),
            "latex": f"\\chi = V - E + F = {len(arr_v)} - {len(edges)} + {len(faces)} = {len(arr_v) - len(edges) + len(faces)}",
            "vertices": [[round(float(v), 4) for v in row] for row in arr_v],
            "edges": edges,
            "faces": faces,
            "metrics": {
                "solid": solid.title(),
                "vertices_V": len(arr_v),
                "edges_E": len(edges),
                "faces_F": len(faces),
                "euler_chi": len(arr_v) - len(edges) + len(faces),
                "volume": round(vol, 4),
                "surface_area": round(area, 4),
            },
        }

    # Conic Sections parameterized by eccentricity e and semi-latus rectum p
    ecc = max(0.0, min(2.4, float(params.get("eccentricity", 0.65))))
    p_latus = max(0.5, min(3.5, float(params.get("a", 1.8))))
    rot = math.radians(float(params.get("rot_deg", 0.0)) + t_val * 8.0)

    if ecc < 0.02:
        conic_kind = "Circle"
    elif ecc < 0.98:
        conic_kind = "Ellipse"
    elif ecc <= 1.02:
        conic_kind = "Parabola"
        ecc = 1.0
    else:
        conic_kind = "Hyperbola"

    # Polar conic relative to focus at origin: r(theta) = p / (1 + e cos theta)
    thetas = np.linspace(0, 2 * np.pi, 360)
    denom = 1.0 + ecc * np.cos(thetas)
    points: List[List[float] | None] = []
    for th, d in zip(thetas, denom):
        if abs(d) < 0.14:
            points.append(None)
            continue
        r = p_latus / d
        if abs(r) > 10.0:
            points.append(None)
            continue
        x0 = r * math.cos(th)
        y0 = r * math.sin(th)
        xr = x0 * math.cos(rot) - y0 * math.sin(rot)
        yr = x0 * math.sin(rot) + y0 * math.cos(rot)
        points.append([round(xr, 4), round(yr, 4)])

    # Directrix x = p/e (rotated)
    directrix = []
    if ecc > 0.05:
        dx0 = p_latus / ecc
        for dy in [-5.0, 5.0]:
            directrix.append([
                round(dx0 * math.cos(rot) - dy * math.sin(rot), 3),
                round(dx0 * math.sin(rot) + dy * math.cos(rot), 3),
            ])

    span = 6.0
    return {
        "mode": "math_conic",
        "conic_kind": conic_kind,
        "t": round(t_val, 3),
        "latex": f"r(\\theta) = \\frac{{{p_latus:.2f}}}{{1 + {ecc:.2f}\\cos\\theta}}\\quad ({conic_kind})",
        "curve_points": points,
        "focus": [0.0, 0.0],
        "directrix": directrix,
        "bounds": {"x_min": -span, "x_max": span, "y_min": -span, "y_max": span},
        "metrics": {
            "conic_type": conic_kind,
            "eccentricity_e": round(ecc, 3),
            "semi_latus_p": round(p_latus, 3),
            "semi_major_a": round(p_latus / abs(1 - ecc**2), 3) if abs(1 - ecc**2) > 0.04 else "∞",
        },
    }


def _sieve_primes(limit: int) -> np.ndarray:
    is_prime = np.ones(limit + 1, dtype=bool)
    is_prime[:2] = False
    for p in range(2, int(math.isqrt(limit)) + 1):
        if is_prime[p]:
            is_prime[p * p :: p] = False
    return is_prime


def compute_number_theory(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    nt_mode = str(params.get("nt_mode", "ulam_spiral"))
    n_size = int(max(15, min(95, float(params.get("grid_n", 45)))))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    if nt_mode == "fibonacci_golden":
        count = int(max(20, min(600, n_size * 8)))
        golden_angle = math.pi * (3.0 - math.sqrt(5.0))
        pts = []
        for n in range(1, count + 1):
            r = 0.35 * math.sqrt(n)
            th = n * golden_angle + t_val * 0.2
            pts.append([round(r * math.cos(th), 4), round(r * math.sin(th), 4), n])

        # Fibonacci sequence ratios
        fib = [1, 1]
        for _ in range(18):
            fib.append(fib[-1] + fib[-2])
        ratios = [round(fib[i + 1] / fib[i], 6) for i in range(1, len(fib) - 1)]
        phi_exact = (1.0 + math.sqrt(5.0)) / 2.0
        span = 0.38 * math.sqrt(count) + 1.0
        return {
            "mode": "math_number_theory",
            "nt_mode": nt_mode,
            "t": round(t_val, 3),
            "latex": f"\\varphi = \\frac{{1+\\sqrt{{5}}}}{{2}} \\approx {phi_exact:.6f},\\; \\theta_n = n \\cdot 137.508^\\circ",
            "points": pts,
            "fib_ratios": ratios,
            "bounds": {"x_min": -span, "x_max": span, "y_min": -span, "y_max": span},
            "metrics": {
                "seeds_count": count,
                "golden_ratio_phi": round(phi_exact, 6),
                "F20_over_F19": ratios[-1],
                "error_from_phi": f"{abs(ratios[-1] - phi_exact):.2e}",
            },
        }

    if nt_mode == "prime_gaps":
        limit = max(200, n_size * 25)
        sieve = _sieve_primes(limit)
        primes = np.flatnonzero(sieve)
        gaps = np.diff(primes)
        xs = primes[:-1].astype(float)
        # Prime counting pi(x) vs x / ln(x)
        pi_vals = np.arange(1, len(primes) + 1, dtype=float)
        pnt_approx = primes / np.log(np.maximum(primes, 2))
        return {
            "mode": "math_prime_gaps",
            "latex": "\\pi(x) \\sim \\frac{x}{\\ln x}\\quad (\\text{Prime Number Theorem})",
            "x": [float(v) for v in primes[:: max(1, len(primes) // 160)]],
            "y": [float(v) for v in pi_vals[:: max(1, len(primes) // 160)]],
            "dy": [round(float(v), 3) for v in pnt_approx[:: max(1, len(primes) // 160)]],
            "gap_x": [float(v) for v in xs[:120]],
            "gap_y": [float(v) for v in gaps[:120]],
            "metrics": {
                "limit_N": limit,
                "prime_count_pi": int(len(primes)),
                "max_prime_gap": int(np.max(gaps)) if len(gaps) else 0,
                "avg_prime_gap": round(float(np.mean(gaps)), 3) if len(gaps) else 0,
                "pnt_ratio": round(float(pi_vals[-1] / pnt_approx[-1]), 4),
            },
        }

    # Ulam Prime Spiral
    if n_size % 2 == 0:
        n_size += 1
    max_num = n_size * n_size
    sieve = _sieve_primes(max_num)

    prime_pts = []
    twin_pts = []
    x, y = 0, 0
    dx, dy = 1, 0
    seg_len = 1
    seg_passed = 0
    turns = 0
    for k in range(1, max_num + 1):
        if sieve[k]:
            is_twin = (k + 2 <= max_num and sieve[k + 2]) or (k - 2 >= 2 and sieve[k - 2])
            if is_twin:
                twin_pts.append([x, y, k])
            else:
                prime_pts.append([x, y, k])
        x += dx
        y += dy
        seg_passed += 1
        if seg_passed == seg_len:
            seg_passed = 0
            dx, dy = -dy, dx
            turns += 1
            if turns % 2 == 0:
                seg_len += 1

    half = n_size // 2 + 1
    total_primes = len(prime_pts) + len(twin_pts)
    return {
        "mode": "math_number_theory",
        "nt_mode": "ulam_spiral",
        "latex": f"\\text{{Ulam Spiral }} ({n_size}\\times{n_size}),\\; N_{{\\max}}={max_num}",
        "points": prime_pts,
        "twin_points": twin_pts,
        "bounds": {"x_min": -half, "x_max": half, "y_min": -half, "y_max": half},
        "metrics": {
            "max_integer": max_num,
            "total_primes": total_primes,
            "twin_primes": len(twin_pts),
            "prime_density_pct": round(100.0 * total_primes / max_num, 2),
            "pnt_1_over_lnN_pct": round(100.0 / math.log(max_num), 2),
        },
    }
