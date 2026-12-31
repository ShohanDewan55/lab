"""Symbolic and numerical mathematics engine powered by SymPy, NumPy, and SciPy."""

from __future__ import annotations

import ast
import math
from typing import Any, Dict, List, Optional

import numpy as np
import scipy.integrate as integrate
import scipy.optimize as optimize
import sympy as sp
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    standard_transformations,
)

ALLOWED_NAMES = {
    "x",
    "y",
    "t",
    "a",
    "b",
    "k",
    "pi",
    "e",
    "E",
    "sin",
    "cos",
    "tan",
    "asin",
    "acos",
    "atan",
    "sinh",
    "cosh",
    "tanh",
    "exp",
    "log",
    "ln",
    "sqrt",
    "abs",
    "Abs",
    "sign",
    "floor",
    "ceiling",
    "sinc",
}

ALLOWED_AST_NODES = (
    ast.Expression,
    ast.BinOp,
    ast.UnaryOp,
    ast.Call,
    ast.Name,
    ast.Constant,
    ast.Load,
    ast.Add,
    ast.Sub,
    ast.Mult,
    ast.Div,
    ast.Pow,
    ast.Mod,
    ast.USub,
    ast.UAdd,
)

X_SYM, Y_SYM, T_SYM, A_SYM, B_SYM, K_SYM = sp.symbols("x y t a b k", real=True)

SYMPY_LOCAL_DICT = {
    "x": X_SYM,
    "y": Y_SYM,
    "t": T_SYM,
    "a": A_SYM,
    "b": B_SYM,
    "k": K_SYM,
    "pi": sp.pi,
    "e": sp.E,
    "E": sp.E,
    "sin": sp.sin,
    "cos": sp.cos,
    "tan": sp.tan,
    "asin": sp.asin,
    "acos": sp.acos,
    "atan": sp.atan,
    "sinh": sp.sinh,
    "cosh": sp.cosh,
    "tanh": sp.tanh,
    "exp": sp.exp,
    "log": sp.log,
    "ln": sp.log,
    "sqrt": sp.sqrt,
    "abs": sp.Abs,
    "Abs": sp.Abs,
    "sign": sp.sign,
    "floor": sp.floor,
    "ceiling": sp.ceiling,
    "sinc": sp.sinc,
}

TRANSFORMATIONS = standard_transformations + (
    implicit_multiplication_application,
    convert_xor,
)


def validate_and_parse_expression(expr_text: str) -> sp.Expr:
    """Safely validate AST and parse mathematical expression with SymPy."""
    cleaned = (expr_text or "").strip()
    if not cleaned:
        raise ValueError("Expression cannot be empty.")
    if len(cleaned) > 240:
        raise ValueError("Expression exceeds maximum length of 240 characters.")
    if "__" in cleaned:
        raise ValueError("Invalid token in expression.")

    ast_candidate = cleaned.replace("^", "**")
    try:
        tree = ast.parse(ast_candidate, mode="eval")
    except SyntaxError:
        allowed_chars = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_+-*/^.(), ")
        if not all(ch in allowed_chars for ch in cleaned):
            raise ValueError("Expression contains unsupported characters.")
        tree = None

    if tree is not None:
        for node in ast.walk(tree):
            if not isinstance(node, ALLOWED_AST_NODES):
                raise ValueError(f"Unsupported syntax element: {type(node).__name__}")
            if isinstance(node, ast.Name) and node.id not in ALLOWED_NAMES:
                raise ValueError(
                    f"Unknown symbol or function '{node.id}'. Allowed: x, y, t, a, b, k, sin, cos, exp, sqrt..."
                )
            if isinstance(node, ast.Call):
                if not isinstance(node.func, ast.Name) or node.func.id not in ALLOWED_NAMES:
                    raise ValueError("Only standard mathematical function calls are allowed.")
            if isinstance(node, ast.Constant):
                if not isinstance(node.value, (int, float)):
                    raise ValueError("Only numeric constants are allowed.")

    try:
        parsed = parse_expr(cleaned, local_dict=SYMPY_LOCAL_DICT, transformations=TRANSFORMATIONS, evaluate=True)
    except Exception as exc:
        raise ValueError(f"Could not parse formula: {exc}") from exc

    allowed_syms = {X_SYM, Y_SYM, T_SYM, A_SYM, B_SYM, K_SYM}
    unknown_syms = parsed.free_symbols - allowed_syms
    if unknown_syms:
        names = ", ".join(sorted(str(s) for s in unknown_syms))
        raise ValueError(f"Unsupported variables: {names}")

    return parsed


def _safe_float(val: Any) -> Optional[float]:
    try:
        f = float(val)
        if math.isfinite(f):
            return round(f, 6)
        return None
    except Exception:
        return None


def _format_math_readable(expr: sp.Expr) -> str:
    """Format a SymPy expression into clean, human-readable mathematical notation."""
    txt = str(expr)
    txt = txt.replace("**", "^").replace("Abs(", "|").replace("*", " · ")
    return txt


def _refine_roots_brentq(xs: np.ndarray, vals: np.ndarray, valid_mask: np.ndarray, scalar_fn: Any, limit: int = 12) -> List[float]:
    """Find high-precision roots using SciPy Brent's method across sign-changing brackets."""
    roots: List[float] = []
    for i in range(len(xs) - 1):
        if not (valid_mask[i] and valid_mask[i + 1]):
            continue
        v0, v1 = float(vals[i]), float(vals[i + 1])
        if abs(v0) < 1e-12:
            roots.append(round(float(xs[i]), 6))
        elif v0 * v1 < 0:
            try:
                root_x = optimize.brentq(scalar_fn, float(xs[i]), float(xs[i + 1]), xtol=1e-9, maxiter=40)
                if not roots or abs(root_x - roots[-1]) > 1e-4:
                    roots.append(round(float(root_x), 6))
            except Exception:
                frac = abs(v0) / (abs(v0) + abs(v1))
                roots.append(round(float(xs[i] + frac * (xs[i + 1] - xs[i])), 6))
        if len(roots) >= limit:
            break
    return roots


def compute_2d_curve(params: Dict[str, Any], t_override: Optional[float] = None) -> Dict[str, Any]:
    """Evaluate 2D y = f(x, t, a, b), derivative, integral, Brentq roots, and extrema."""
    formula = str(params.get("formula", "a * sin(k * x - t) * exp(-0.08 * x^2) + b * cos(0.5 * x)"))
    x_max = float(params.get("x_max", 8.0))
    x_min = float(params.get("x_min", -abs(x_max)))
    if "x_max" in params:
        x_min = -abs(x_max)
    if x_max <= x_min:
        x_max = x_min + 1.0
    resolution = int(np.clip(int(params.get("resolution", 240)), 40, 800))
    a_val = float(params.get("a", 1.5))
    b_val = float(params.get("b", 0.35))
    k_val = float(params.get("k", 2.0))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))
    show_derivative = bool(params.get("show_derivative", True))
    show_integral = bool(params.get("show_integral", True))

    expr = validate_and_parse_expression(formula)
    deriv_expr = sp.diff(expr, X_SYM)

    subs_map = {T_SYM: t_val, A_SYM: a_val, B_SYM: b_val, K_SYM: k_val, Y_SYM: 0.0}
    expr_1d = expr.subs(subs_map)
    deriv_1d = deriv_expr.subs(subs_map)

    fn = sp.lambdify(X_SYM, expr_1d, modules=["numpy"])
    dfn = sp.lambdify(X_SYM, deriv_1d, modules=["numpy"])

    xs = np.linspace(x_min, x_max, resolution)
    with np.errstate(all="ignore"):
        ys_raw = fn(xs)
        dys_raw = dfn(xs)

    ys = np.broadcast_to(np.asarray(ys_raw, dtype=np.float64), xs.shape).copy()
    dys = np.broadcast_to(np.asarray(dys_raw, dtype=np.float64), xs.shape).copy()

    valid_mask = np.isfinite(ys) & (np.abs(ys) < 1e4)
    ys_clean = [round(float(v), 5) if ok else None for v, ok in zip(ys, valid_mask)]
    d_valid = np.isfinite(dys) & (np.abs(dys) < 1e4)
    dys_clean = [round(float(v), 5) if ok else None for v, ok in zip(dys, d_valid)] if show_derivative else []

    def scalar_f(xv: float) -> float:
        res = float(fn(xv))
        return res if math.isfinite(res) else 0.0

    def scalar_df(xv: float) -> float:
        res = float(dfn(xv))
        return res if math.isfinite(res) else 0.0

    integral_val: Optional[float] = None
    if show_integral:
        try:
            val, _ = integrate.quad(scalar_f, x_min, x_max, limit=100)
            integral_val = _safe_float(val)
        except Exception:
            integral_val = None

    finite_ys = ys[valid_mask]
    y_min_val = _safe_float(np.min(finite_ys)) if finite_ys.size > 0 else -1.0
    y_max_val = _safe_float(np.max(finite_ys)) if finite_ys.size > 0 else 1.0
    rms_val = _safe_float(np.sqrt(np.mean(finite_ys ** 2))) if finite_ys.size > 0 else 0.0

    roots = _refine_roots_brentq(xs, ys, valid_mask, scalar_f, limit=12)

    extrema: List[Dict[str, Any]] = []
    ext_xs = _refine_roots_brentq(xs, dys, d_valid, scalar_df, limit=10)
    for ex in ext_xs:
        ey = scalar_f(ex)
        if math.isfinite(ey) and abs(ey) < 1e4:
            left_slope = scalar_df(ex - 1e-3)
            right_slope = scalar_df(ex + 1e-3)
            kind = "max" if left_slope > 0 and right_slope < 0 else "min" if left_slope < 0 and right_slope > 0 else "inflection"
            extrema.append({"x": round(ex, 4), "y": round(ey, 4), "kind": kind})

    return {
        "mode": "math_2d",
        "formula": formula,
        "latex": _format_math_readable(expr),
        "derivative_latex": _format_math_readable(deriv_expr),
        "x": [round(float(v), 5) for v in xs],
        "y": ys_clean,
        "dy": dys_clean,
        "roots": roots,
        "extrema": extrema,
        "bounds": {"x_min": x_min, "x_max": x_max, "y_min": y_min_val, "y_max": y_max_val},
        "metrics": {
            "definite_integral": integral_val,
            "y_min": y_min_val,
            "y_max": y_max_val,
            "rms": rms_val,
            "root_count": len(roots),
            "extrema_count": len(extrema),
        },
    }


def compute_3d_surface(params: Dict[str, Any], t_override: Optional[float] = None) -> Dict[str, Any]:
    """Evaluate 3D surface z = f(x, y, t, a, b) on a NumPy meshgrid."""
    formula = str(params.get("formula", "a * sin(k * sqrt(x^2 + y^2) - t) * exp(-0.08 * (x^2 + y^2))"))
    x_min = float(params.get("x_min", -4.5))
    x_max = float(params.get("x_max", 4.5))
    y_min = float(params.get("y_min", x_min))
    y_max = float(params.get("y_max", x_max))
    grid_n = int(np.clip(int(params.get("grid_size", 34)), 14, 60))
    a_val = float(params.get("a", 1.4))
    b_val = float(params.get("b", 0.5))
    k_val = float(params.get("k", 2.2))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    expr = validate_and_parse_expression(formula)
    dx_expr = sp.diff(expr, X_SYM)
    dy_expr = sp.diff(expr, Y_SYM)

    subs_map = {T_SYM: t_val, A_SYM: a_val, B_SYM: b_val, K_SYM: k_val}
    expr_2d = expr.subs(subs_map)
    fn = sp.lambdify((X_SYM, Y_SYM), expr_2d, modules=["numpy"])

    xs = np.linspace(x_min, x_max, grid_n)
    ys = np.linspace(y_min, y_max, grid_n)
    X, Y = np.meshgrid(xs, ys)

    with np.errstate(all="ignore"):
        Z_raw = fn(X, Y)
    Z = np.broadcast_to(np.asarray(Z_raw, dtype=np.float64), X.shape).copy()
    Z = np.where(np.isfinite(Z) & (np.abs(Z) < 1e3), Z, 0.0)

    z_min = float(np.min(Z))
    z_max = float(np.max(Z))
    volume = float(np.trapezoid(np.trapezoid(Z, xs, axis=1), ys, axis=0))

    return {
        "mode": "math_3d",
        "formula": formula,
        "latex": _format_math_readable(expr),
        "partial_x_latex": _format_math_readable(dx_expr),
        "partial_y_latex": _format_math_readable(dy_expr),
        "x": [round(float(v), 4) for v in xs],
        "y": [round(float(v), 4) for v in ys],
        "z": np.round(Z, 4).tolist(),
        "bounds": {
            "x_min": x_min,
            "x_max": x_max,
            "y_min": y_min,
            "y_max": y_max,
            "z_min": round(z_min, 4),
            "z_max": round(z_max, 4),
        },
        "metrics": {
            "z_min": round(z_min, 4),
            "z_max": round(z_max, 4),
            "volume_integral": round(volume, 4),
            "grid_points": grid_n * grid_n,
            "t": round(t_val, 3),
        },
    }


def compute_taylor_series(params: Dict[str, Any], t_override: Optional[float] = None) -> Dict[str, Any]:
    """Compute SymPy symbolic Taylor series expansion P_N(x) around x0 vs exact f(x)."""
    formula = str(params.get("formula", "a * sin(k * x) * exp(-0.08 * x^2)"))
    x_max = float(params.get("x_max", 5.0))
    x_min = -abs(x_max)
    x0 = float(np.clip(float(params.get("x0", 0.0)), x_min * 0.8, x_max * 0.8))
    order = int(np.clip(int(params.get("order", 5)), 1, 11))
    a_val = float(params.get("a", 1.2))
    b_val = float(params.get("b", 0.3))
    k_val = float(params.get("k", 1.4))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    expr = validate_and_parse_expression(formula)
    subs_map = {T_SYM: t_val, A_SYM: a_val, B_SYM: b_val, K_SYM: k_val, Y_SYM: 0.0}
    expr_1d = expr.subs(subs_map)

    try:
        series_expr = sp.series(expr_1d, X_SYM, x0, order + 1).removeO()
    except Exception as exc:
        raise ValueError(f"Function is not Taylor-expandable around x0={x0:.2f}: {exc}") from exc

    fn = sp.lambdify(X_SYM, expr_1d, modules=["numpy"])
    pfn = sp.lambdify(X_SYM, series_expr, modules=["numpy"])

    xs = np.linspace(x_min, x_max, 240)
    with np.errstate(all="ignore"):
        ys = np.broadcast_to(np.asarray(fn(xs), dtype=np.float64), xs.shape).copy()
        pys = np.broadcast_to(np.asarray(pfn(xs), dtype=np.float64), xs.shape).copy()

    valid_y = np.isfinite(ys) & (np.abs(ys) < 1e3)
    y_amp = max(1.0, float(np.max(np.abs(ys[valid_y])))) if np.any(valid_y) else 3.0
    clamp_lim = max(12.0, y_amp * 3.5)
    valid_p = np.isfinite(pys) & (np.abs(pys) < clamp_lim)

    ys_clean = [round(float(v), 5) if ok else None for v, ok in zip(ys, valid_y)]
    pys_clean = [round(float(v), 5) if ok else None for v, ok in zip(pys, valid_p)]

    both_ok = valid_y & valid_p
    local_mask = both_ok & (np.abs(xs - x0) <= 1.5)
    if np.any(local_mask):
        diffs = np.abs(ys[local_mask] - pys[local_mask])
    elif np.any(both_ok):
        diffs = np.abs(ys[both_ok] - pys[both_ok])
    else:
        diffs = np.array([0.0])

    max_err = _safe_float(np.max(diffs))
    rms_err = _safe_float(np.sqrt(np.mean(diffs ** 2)))
    f_x0 = _safe_float(fn(x0))

    return {
        "mode": "math_taylor",
        "formula": formula,
        "latex": _format_math_readable(expr),
        "derivative_latex": _format_math_readable(sp.nsimplify(series_expr, tolerance=1e-3, rational=False)),
        "x0": round(x0, 3),
        "fx0": f_x0,
        "order": order,
        "x": [round(float(v), 5) for v in xs],
        "y": ys_clean,
        "dy": pys_clean,
        "bounds": {"x_min": x_min, "x_max": x_max, "y_min": -y_amp * 1.4, "y_max": y_amp * 1.4},
        "metrics": {
            "order_n": order,
            "center_x0": round(x0, 2),
            "f_at_x0": f_x0,
            "local_max_err": max_err,
            "local_rms_err": rms_err,
            "t": round(t_val, 2),
        },
    }


def compute_ode_phase(params: Dict[str, Any], t_override: Optional[float] = None) -> Dict[str, Any]:
    """Compute 2D ODE slope/phase vector field and DOP853 trajectories."""
    system = str(params.get("ode_system", "van_der_pol"))
    mu = float(params.get("mu", 1.2))
    coupling = float(params.get("coupling", 0.8))
    span = float(np.clip(float(params.get("span", 3.5)), 2.0, 8.0))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    if system == "lotka_volterra":
        x_min, x_max = 0.0, span * 1.4
        y_min, y_max = 0.0, span * 1.4
        alpha, beta, delta, gamma = max(0.2, mu), max(0.2, coupling), 0.55, 0.9

        def rhs(_t: float, s: np.ndarray) -> List[float]:
            x, y = max(0.0, s[0]), max(0.0, s[1])
            return [alpha * x - beta * x * y, delta * x * y - gamma * y]

        seeds = [[0.8, 0.6], [1.4, 1.1], [2.4, 0.8], [3.0, 1.8], [1.0, 2.5]]
        t_span = (0.0, 16.0)
        eq_pt = [round(gamma / delta, 3), round(alpha / beta, 3)]
        system_eq = f"dx/dt = {alpha:.1f}x - {beta:.1f}xy | dy/dt = 0.55xy - 0.9y"
    elif system == "damped_pendulum":
        x_min, x_max = -span, span
        y_min, y_max = -span, span
        gamma = max(0.0, mu * 0.35)
        omega2 = max(0.4, coupling * 2.2)

        def rhs(_t: float, s: np.ndarray) -> List[float]:
            th, w = s
            return [w, -gamma * w - omega2 * math.sin(th)]

        seeds = [[-2.6, 1.8], [2.6, -1.8], [-1.4, 2.4], [1.1, 0.0], [0.2, -2.5]]
        t_span = (0.0, 14.0)
        eq_pt = [0.0, 0.0]
        system_eq = f"dθ/dt = ω | dω/dt = -{gamma:.2f}ω - {omega2:.2f}sin(θ)"
    elif system == "spiral_node":
        x_min, x_max = -span, span
        y_min, y_max = -span, span
        a_coef = -0.35 * mu
        w_coef = max(0.3, coupling * 1.4)

        def rhs(_t: float, s: np.ndarray) -> List[float]:
            x, y = s
            return [a_coef * x - w_coef * y, w_coef * x + a_coef * y]

        seeds = [[span * 0.75, 0.2], [-span * 0.75, -0.2], [0.2, span * 0.75], [-0.2, -span * 0.75]]
        t_span = (0.0, 14.0)
        eq_pt = [0.0, 0.0]
        system_eq = f"dx/dt = {a_coef:.2f}x - {w_coef:.2f}y | dy/dt = {w_coef:.2f}x + {a_coef:.2f}y"
    else:
        # Van der Pol limit cycle oscillator
        x_min, x_max = -span, span
        y_min, y_max = -span * 1.2, span * 1.2
        vdp_mu = max(0.05, mu)
        k_stiff = max(0.3, coupling)

        def rhs(_t: float, s: np.ndarray) -> List[float]:
            x, y = s
            return [y, vdp_mu * (1.0 - x * x) * y - k_stiff * x]

        seeds = [[0.25, 0.1], [2.6, 1.5], [-2.5, -1.6], [1.4, -2.6], [-1.2, 2.4]]
        t_span = (0.0, 18.0)
        eq_pt = [0.0, 0.0]
        system_eq = f"dx/dt = y | dy/dt = {vdp_mu:.2f}(1 - x²)y - {k_stiff:.2f}x"

    # Build 15x15 vector field
    gx = np.linspace(x_min + 0.08 * (x_max - x_min), x_max - 0.08 * (x_max - x_min), 15)
    gy = np.linspace(y_min + 0.08 * (y_max - y_min), y_max - 0.08 * (y_max - y_min), 15)
    vectors: List[List[float]] = []
    for xv in gx:
        for yv in gy:
            dx, dy = rhs(0.0, np.array([xv, yv], dtype=float))
            mag = math.hypot(dx, dy) + 1e-9
            vectors.append([round(float(xv), 3), round(float(yv), 3), round(dx / mag, 3), round(dy / mag, 3)])

    trajectories: List[List[List[float]]] = []
    tracer_pt = [seeds[0][0], seeds[0][1]]
    t_eval = np.linspace(t_span[0], t_span[1], 180)
    for idx, seed in enumerate(seeds):
        sol = integrate.solve_ivp(rhs, t_span, seed, method="DOP853", t_eval=t_eval, rtol=1e-7, atol=1e-9)
        pts = [[round(float(sol.y[0, j]), 4), round(float(sol.y[1, j]), 4)] for j in range(sol.y.shape[1])]
        trajectories.append(pts)
        if idx == 0 and len(pts) > 0:
            loop_idx = int((t_val * 14.0) % len(pts))
            tracer_pt = pts[loop_idx]

    return {
        "mode": "math_ode",
        "ode_system": system,
        "latex": system_eq,
        "vectors": vectors,
        "trajectories": trajectories,
        "equilibrium": eq_pt,
        "tracer": tracer_pt,
        "bounds": {"x_min": x_min, "x_max": x_max, "y_min": y_min, "y_max": y_max},
        "metrics": {
            "t": round(t_val, 2),
            "tracer_x": round(tracer_pt[0], 3),
            "tracer_y": round(tracer_pt[1], 3),
            "eq_x": eq_pt[0],
            "eq_y": eq_pt[1],
            "trajectories": len(trajectories),
        },
    }
