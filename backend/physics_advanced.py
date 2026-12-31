"""Advanced Physics modules: Optics, 2D Fluid Vortex Dynamics, Heat Transfer PDE, RC/RLC Electric Circuits, Special Relativity, and Acoustics."""

from __future__ import annotations

import math
from typing import Any, Dict, List

import numpy as np
from scipy.integrate import solve_ivp


def compute_optics(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    optics_mode = str(params.get("optics_mode", "refraction"))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    if optics_mode == "refraction":
        n1 = max(1.0, min(2.5, float(params.get("n1", 1.0))))
        n2 = max(1.0, min(2.6, float(params.get("n2", 1.52))))
        theta_deg = max(1.0, min(88.0, float(params.get("angle_deg", 42.0))))
        th1 = math.radians(theta_deg)

        sin_th2 = (n1 / n2) * math.sin(th1)
        tir = abs(sin_th2) > 1.0
        th2 = math.asin(max(-1.0, min(1.0, sin_th2))) if not tir else None
        crit_deg = math.degrees(math.asin(n2 / n1)) if n1 > n2 else None
        brewster_deg = math.degrees(math.atan(n2 / n1))

        ray_len = 4.2
        inc_start = [-ray_len * math.sin(th1), ray_len * math.cos(th1)]
        refl_end = [ray_len * math.sin(th1), ray_len * math.cos(th1)]
        refr_end = (
            [ray_len * math.sin(th2), -ray_len * math.cos(th2)]
            if th2 is not None
            else None
        )

        # Fresnel reflectance (unpolarized average)
        if tir:
            reflectance = 1.0
        else:
            assert th2 is not None
            rs = ((n1 * math.cos(th1) - n2 * math.cos(th2)) / (n1 * math.cos(th1) + n2 * math.cos(th2) + 1e-12)) ** 2
            rp = ((n1 * math.cos(th2) - n2 * math.cos(th1)) / (n1 * math.cos(th2) + n2 * math.cos(th1) + 1e-12)) ** 2
            reflectance = 0.5 * (rs + rp)

        return {
            "mode": "physics_optics",
            "optics_mode": "refraction",
            "t": round(t_val, 3),
            "latex": f"n_1\\sin\\theta_1 = n_2\\sin\\theta_2\\; (n_1={n1:.2f},\\; n_2={n2:.2f})",
            "incident_ray": [inc_start, [0.0, 0.0]],
            "reflected_ray": [[0.0, 0.0], refl_end],
            "refracted_ray": [[0.0, 0.0], refr_end] if refr_end else None,
            "tir": tir,
            "n1": n1,
            "n2": n2,
            "bounds": {"x_min": -4.5, "x_max": 4.5, "y_min": -4.0, "y_max": 4.0},
            "metrics": {
                "incident_angle_deg": round(theta_deg, 2),
                "refracted_angle_deg": round(math.degrees(th2), 2) if th2 is not None else "TIR (100%)",
                "critical_angle_deg": round(crit_deg, 2) if crit_deg is not None else "None (n1<=n2)",
                "brewster_deg": round(brewster_deg, 2),
                "reflectance_pct": round(reflectance * 100.0, 2),
            },
        }

    if optics_mode == "thin_lens":
        f = float(params.get("focal_length", 2.0))
        if abs(f) < 0.25:
            f = 0.25 if f >= 0 else -0.25
        do = max(0.4, min(8.0, float(params.get("object_dist", 3.4))))
        ho = max(0.3, min(2.2, float(params.get("object_height", 1.3))))

        inv_di = (1.0 / f) - (1.0 / do)
        if abs(inv_di) < 1e-4:
            di = 999.0
            mag = -999.0
            hi = -999.0
        else:
            di = 1.0 / inv_di
            mag = -di / do
            hi = mag * ho

        # 3 Principal rays
        obj_top = [-do, ho]
        img_top = [di, hi] if abs(di) < 18 else [10.0, hi * (10.0 / max(1.0, abs(di)))]
        rays: List[List[List[float]]] = []
        if abs(di) < 18:
            # Ray 1: Parallel to axis -> through focal point on right (or away from f on left if diverging)
            rays.append([obj_top, [0.0, ho], img_top])
            # Ray 2: Undeviated through optical center (0, 0)
            rays.append([obj_top, [0.0, 0.0], img_top])
            # Ray 3: Through near focal point -> parallel after lens
            rays.append([obj_top, [0.0, hi], img_top])

        span = max(6.5, min(11.0, max(do, abs(di) if abs(di) < 12 else 6.0) + 1.5))
        return {
            "mode": "physics_optics",
            "optics_mode": "thin_lens",
            "latex": f"\\frac{{1}}{{f}} = \\frac{{1}}{{d_o}} + \\frac{{1}}{{d_i}},\\; M = -\\frac{{d_i}}{{d_o}}",
            "focal_length": round(f, 3),
            "object": {"x": round(-do, 3), "h": round(ho, 3)},
            "image": {"x": round(di, 3), "h": round(hi, 3)},
            "rays": rays,
            "bounds": {"x_min": -span, "x_max": span, "y_min": -3.5, "y_max": 3.5},
            "metrics": {
                "focal_length_f": round(f, 3),
                "image_dist_di": round(di, 3) if abs(di) < 500 else "∞ (At Focus)",
                "magnification_M": round(mag, 3) if abs(mag) < 500 else "∞",
                "image_type": "Real Inverted" if di > 0 and f > 0 else "Virtual Upright",
            },
        }

    if optics_mode == "prism":
        alpha_deg = max(30.0, min(75.0, float(params.get("prism_angle", 60.0))))
        alpha = math.radians(alpha_deg)
        n_base = max(1.25, min(2.4, float(params.get("n2", 1.52))))
        theta_inc_deg = max(15.0, min(80.0, float(params.get("angle_deg", 45.0))))
        theta1 = math.radians(theta_inc_deg)

        # Isosceles glass prism with apex at (0, 2.0) and base at y = -1.4
        apex = (0.0, 2.0)
        side_len = 3.4 / math.cos(alpha / 2.0)
        left_bot = (-side_len * math.sin(alpha / 2.0), 2.0 - side_len * math.cos(alpha / 2.0))
        right_bot = (side_len * math.sin(alpha / 2.0), 2.0 - side_len * math.cos(alpha / 2.0))
        p1 = (-0.45 * side_len * math.sin(alpha / 2.0), 2.0 - 0.45 * side_len * math.cos(alpha / 2.0))

        # Left face inward normal (pointing right & slightly down: -alpha/2)
        n1_in = (math.cos(alpha / 2.0), -math.sin(alpha / 2.0))
        # Incoming beam angled upward-right (+theta1 from inward normal)
        d_in = (
            n1_in[0] * math.cos(theta1) - n1_in[1] * math.sin(theta1),
            n1_in[0] * math.sin(theta1) + n1_in[1] * math.cos(theta1),
        )
        ray_start = [round(p1[0] - 2.6 * d_in[0], 3), round(p1[1] - 2.6 * d_in[1], 3)]

        # Right face parameterized from apex along d_r = (sin(alpha/2), -cos(alpha/2))
        d_r = (math.sin(alpha / 2.0), -math.cos(alpha / 2.0))
        n2_out = (math.cos(alpha / 2.0), math.sin(alpha / 2.0))

        spectrum = [
            (650.0, "#EF4444"),
            (605.0, "#F97316"),
            (580.0, "#EAB308"),
            (532.0, "#22C55E"),
            (485.0, "#06B6D4"),
            (450.0, "#3B82F6"),
            (405.0, "#A855F7"),
        ]
        prism_rays: List[Dict[str, Any]] = []
        deviations: List[float] = []

        for wl_nm, col in spectrum:
            wl_um = wl_nm / 1000.0
            # Cauchy dispersion calibrated to n_base at 550 nm
            n_lam = n_base + 0.014 * ((1.0 / (wl_um * wl_um)) - (1.0 / (0.55 * 0.55)))
            sin_r1 = math.sin(theta1) / n_lam
            r1 = math.asin(max(-0.999, min(0.999, sin_r1)))
            # Refracted ray bends toward inward normal -> +r1 from n1_in
            d_glass = (
                n1_in[0] * math.cos(r1) - n1_in[1] * math.sin(r1),
                n1_in[0] * math.sin(r1) + n1_in[1] * math.cos(r1),
            )
            # Intersect p1 + t*d_glass = apex + s*d_r
            det = d_glass[0] * (-d_r[1]) - d_glass[1] * (-d_r[0])
            if abs(det) < 1e-6:
                continue
            rhs_x = apex[0] - p1[0]
            rhs_y = apex[1] - p1[1]
            t_hit = (rhs_x * (-d_r[1]) - rhs_y * (-d_r[0])) / det
            p2 = [p1[0] + t_hit * d_glass[0], p1[1] + t_hit * d_glass[1]]

            # Exit angle at right face
            r2 = alpha - r1
            sin_th2 = n_lam * math.sin(r2)
            tir = abs(sin_th2) > 1.0
            if tir:
                # Internal reflection off right face
                dot = d_glass[0] * n2_out[0] + d_glass[1] * n2_out[1]
                d_exit = (d_glass[0] - 2.0 * dot * n2_out[0], d_glass[1] - 2.0 * dot * n2_out[1])
                p3 = [p2[0] + 2.5 * d_exit[0], p2[1] + 2.5 * d_exit[1]]
            else:
                th2 = math.asin(sin_th2)
                # Exit ray bends downward below outward normal n2_out
                d_exit = (
                    n2_out[0] * math.cos(-th2) - n2_out[1] * math.sin(-th2),
                    n2_out[0] * math.sin(-th2) + n2_out[1] * math.cos(-th2),
                )
                p3 = [p2[0] + 3.0 * d_exit[0], p2[1] + 3.0 * d_exit[1]]
                deviations.append(math.degrees(theta1 + th2 - alpha))

            prism_rays.append(
                {
                    "wavelength_nm": wl_nm,
                    "color": col,
                    "n": round(n_lam, 4),
                    "points": [ray_start, [round(p1[0], 3), round(p1[1], 3)], [round(p2[0], 3), round(p2[1], 3)], [round(p3[0], 3), round(p3[1], 3)]],
                    "tir": tir,
                }
            )

        red_dev = deviations[0] if deviations else 0.0
        violet_dev = deviations[-1] if deviations else 0.0
        return {
            "mode": "physics_optics",
            "optics_mode": "prism",
            "latex": r"n(\lambda) = A + \frac{B}{\lambda^2},\quad \delta = \theta_1 + \theta_2 - \alpha",
            "prism_vertices": [
                [round(apex[0], 3), round(apex[1], 3)],
                [round(right_bot[0], 3), round(right_bot[1], 3)],
                [round(left_bot[0], 3), round(left_bot[1], 3)],
            ],
            "prism_rays": prism_rays,
            "bounds": {"x_min": -5.0, "x_max": 5.0, "y_min": -3.2, "y_max": 3.4},
            "metrics": {
                "apex_angle_deg": round(alpha_deg, 1),
                "red_deviation_deg": round(red_dev, 2),
                "violet_deviation_deg": round(violet_dev, 2),
                "angular_dispersion_deg": round(abs(violet_dev - red_dev), 3),
                "n_550nm": round(n_base, 3),
            },
        }

    # Fraunhofer single/double-slit diffraction
    slit_a = max(0.05, min(1.5, float(params.get("slit_width", 0.35))))
    slit_d = max(slit_a * 1.2, min(4.0, float(params.get("slit_sep", 1.2))))
    wavelength = max(0.35, min(0.85, float(params.get("wavelength", 0.55))))  # scaled um

    thetas = np.linspace(-0.45, 0.45, 320)
    sin_th = np.sin(thetas)
    beta = (np.pi * slit_a * sin_th) / (wavelength * 0.2)
    alpha = (np.pi * slit_d * sin_th) / (wavelength * 0.2)
    sinc_term = np.where(np.abs(beta) < 1e-8, 1.0, np.sin(beta) / beta) ** 2
    interference = np.cos(alpha) ** 2
    intensity = sinc_term * interference

    return {
        "mode": "physics_optics",
        "optics_mode": "diffraction",
        "latex": "I(\\theta) = I_0 \\cos^2\\!\\left(\\frac{\\pi d \\sin\\theta}{\\lambda}\\right) \\operatorname{sinc}^2\\!\\left(\\frac{\\pi a \\sin\\theta}{\\lambda}\\right)",
        "x": [round(float(math.degrees(th)), 3) for th in thetas],
        "y": [round(float(v), 5) for v in intensity],
        "dy": [round(float(v), 5) for v in sinc_term],
        "metrics": {
            "wavelength_nm": round(wavelength * 1000.0, 0),
            "slit_width_a": round(slit_a, 3),
            "slit_separation_d": round(slit_d, 3),
            "fringe_spacing_deg": round(math.degrees((wavelength * 0.2) / slit_d), 3),
            "central_max_I": 1.0,
        },
    }


class FluidDynamicsState:
    """Real 2D incompressible vorticity-streamfunction Navier-Stokes solver via FFT Poisson solve."""

    def __init__(self, params: Dict[str, Any]) -> None:
        self.nx = 56
        self.ny = 42
        self.lx = 8.0
        self.ly = 6.0
        self.dx = self.lx / self.nx
        self.dy = self.ly / self.ny
        self.t = 0.0
        self.params = dict(params or {})

        kx = np.fft.fftfreq(self.nx, d=self.dx) * 2.0 * np.pi
        ky = np.fft.fftfreq(self.ny, d=self.dy) * 2.0 * np.pi
        KX, KY = np.meshgrid(kx, ky)
        self.k2 = KX**2 + KY**2
        self.k2[0, 0] = 1.0

        self.xs = np.linspace(0.0, self.lx, self.nx, endpoint=False)
        self.ys = np.linspace(0.0, self.ly, self.ny, endpoint=False)
        self.X, self.Y = np.meshgrid(self.xs, self.ys)
        self.reset(params)

    def reset(self, params: Dict[str, Any] | None = None) -> Dict[str, Any]:
        if params is not None:
            self.params = dict(params)
        self.t = 0.0
        jet_speed = max(0.3, min(3.5, float(self.params.get("jet_speed", 1.8))))
        vortex_pair = str(self.params.get("fluid_preset", "kelvin_helmholtz"))

        if vortex_pair == "dipole_vortex":
            r1 = (self.X - 2.6) ** 2 + (self.Y - 3.6) ** 2
            r2 = (self.X - 2.6) ** 2 + (self.Y - 2.4) ** 2
            r3 = (self.X - 5.2) ** 2 + (self.Y - 3.0) ** 2
            self.omega = jet_speed * (3.6 * np.exp(-r1 / 0.28) - 3.6 * np.exp(-r2 / 0.28) + 2.4 * np.exp(-r3 / 0.35))
        else:
            # Kelvin-Helmholtz shear layer instability
            y_mid = self.ly * 0.5
            pert = 0.14 * np.sin(2.0 * np.pi * self.X / 2.0) + 0.08 * np.cos(2.0 * np.pi * self.X / 4.0)
            self.omega = (
                jet_speed * 3.0 * (1.0 / np.cosh((self.Y - (y_mid + 0.65 + pert)) / 0.28) ** 2)
                - jet_speed * 3.0 * (1.0 / np.cosh((self.Y - (y_mid - 0.65 - pert)) / 0.28) ** 2)
            )

        self.tracers_x = np.linspace(0.6, self.lx - 0.6, 18)
        tx, ty = np.meshgrid(self.tracers_x, np.linspace(1.2, self.ly - 1.2, 8))
        self.px = tx.ravel()
        self.py = ty.ravel()
        return self.snapshot()

    def update_params(self, params: Dict[str, Any]) -> None:
        old_preset = self.params.get("fluid_preset")
        self.params = dict(params or {})
        if self.params.get("fluid_preset") != old_preset:
            self.reset(self.params)

    def _velocity(self) -> tuple[np.ndarray, np.ndarray]:
        omega_hat = np.fft.fft2(self.omega)
        psi_hat = omega_hat / self.k2
        psi_hat[0, 0] = 0.0
        psi = np.real(np.fft.ifft2(psi_hat))
        u = (np.roll(psi, -1, axis=0) - np.roll(psi, 1, axis=0)) / (2.0 * self.dy)
        v = -(np.roll(psi, -1, axis=1) - np.roll(psi, 1, axis=1)) / (2.0 * self.dx)
        return u, v

    def step(self, dt: float) -> Dict[str, Any]:
        nu = max(0.001, min(0.08, float(self.params.get("viscosity", 0.012))))
        substeps = 3
        h = min(0.02, dt / substeps)
        for _ in range(substeps):
            u, v = self._velocity()
            dw_dx = (np.roll(self.omega, -1, axis=1) - np.roll(self.omega, 1, axis=1)) / (2.0 * self.dx)
            dw_dy = (np.roll(self.omega, -1, axis=0) - np.roll(self.omega, 1, axis=0)) / (2.0 * self.dy)
            lap_w = (
                (np.roll(self.omega, -1, axis=1) - 2.0 * self.omega + np.roll(self.omega, 1, axis=1)) / (self.dx**2)
                + (np.roll(self.omega, -1, axis=0) - 2.0 * self.omega + np.roll(self.omega, 1, axis=0)) / (self.dy**2)
            )
            self.omega = self.omega + h * (-(u * dw_dx + v * dw_dy) + nu * lap_w)

            # Advect passive tracer particles via nearest-grid bilinear lookup
            ix = np.clip((self.px / self.dx).astype(int) % self.nx, 0, self.nx - 1)
            iy = np.clip((self.py / self.dy).astype(int) % self.ny, 0, self.ny - 1)
            self.px = (self.px + u[iy, ix] * h) % self.lx
            self.py = (self.py + v[iy, ix] * h) % self.ly
            self.t += h
        return self.snapshot()

    def snapshot(self) -> Dict[str, Any]:
        u, v = self._velocity()
        speed = np.sqrt(u**2 + v**2)
        ke = 0.5 * float(np.mean(speed**2))
        enstrophy = 0.5 * float(np.mean(self.omega**2))

        vectors: List[List[float]] = []
        for j in range(1, self.ny, 4):
            for i in range(1, self.nx, 4):
                vectors.append([
                    round(float(self.xs[i]), 3),
                    round(float(self.ys[j]), 3),
                    round(float(u[j, i]), 3),
                    round(float(v[j, i]), 3),
                ])

        return {
            "mode": "physics_fluid",
            "t": round(self.t, 3),
            "latex": "\\frac{\\partial \\omega}{\\partial t} + (\\mathbf{u}\\cdot\\nabla)\\omega = \\nu\\nabla^2\\omega,\\; \\nabla^2\\psi = -\\omega",
            "x": [round(float(x0), 3) for x0 in self.xs],
            "y": [round(float(y0), 3) for y0 in self.ys],
            "z": [[round(float(val), 4) for val in row] for row in self.omega],
            "vectors": vectors,
            "tracers": [[round(float(px0), 3), round(float(py0), 3)] for px0, py0 in zip(self.px, self.py)],
            "bounds": {"x_min": 0.0, "x_max": self.lx, "y_min": 0.0, "y_max": self.ly},
            "metrics": {
                "kinetic_energy": round(ke, 4),
                "enstrophy": round(enstrophy, 4),
                "max_speed": round(float(np.max(speed)), 3),
                "max_vorticity": round(float(np.max(np.abs(self.omega))), 3),
                "viscosity_nu": float(self.params.get("viscosity", 0.012)),
            },
        }


def compute_thermodynamics(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    thermo_mode = str(params.get("thermo_mode", "heat_2d"))
    alpha = max(0.02, min(0.8, float(params.get("alpha", 0.18))))
    t_val = max(0.01, float(t_override if t_override is not None else params.get("t", 0.5)))
    t_left = float(params.get("t_left", 100.0))
    t_right = float(params.get("t_right", 20.0))

    if thermo_mode == "heat_1d":
        L = 1.0
        n = 100
        xs = np.linspace(0.0, L, n)
        # Analytical Fourier series solution for 1D rod with initial T0(x)=20 + 80*sin(pi*x) and fixed ends T_L, T_R
        t_steady = t_left + (t_right - t_left) * xs
        # Initial profile T(x, 0) = 60 + 50*exp(-60*(x-0.5)^2)
        T0 = 0.5 * (t_left + t_right) + 45.0 * np.sin(np.pi * xs) + 20.0 * np.sin(3.0 * np.pi * xs)
        # Exact analytical decay of Fourier modes
        b1 = (2.0 / L) * float(np.trapezoid((T0 - t_steady) * np.sin(np.pi * xs), xs))
        b2 = (2.0 / L) * float(np.trapezoid((T0 - t_steady) * np.sin(2.0 * np.pi * xs), xs))
        b3 = (2.0 / L) * float(np.trapezoid((T0 - t_steady) * np.sin(3.0 * np.pi * xs), xs))

        eff_t = t_val * alpha * 0.4
        T = (
            t_steady
            + b1 * np.sin(np.pi * xs) * math.exp(-(np.pi**2) * eff_t)
            + b2 * np.sin(2.0 * np.pi * xs) * math.exp(-((2.0 * np.pi) ** 2) * eff_t)
            + b3 * np.sin(3.0 * np.pi * xs) * math.exp(-((3.0 * np.pi) ** 2) * eff_t)
        )
        return {
            "mode": "physics_heat_1d",
            "t": round(t_val, 3),
            "latex": "\\frac{\\partial T}{\\partial t} = \\alpha \\frac{\\partial^2 T}{\\partial x^2}",
            "x": [round(float(v), 4) for v in xs],
            "y": [round(float(v), 3) for v in T],
            "dy": [round(float(v), 3) for v in t_steady],
            "metrics": {
                "center_temp_C": round(float(T[n // 2]), 2),
                "mean_temp_C": round(float(np.mean(T)), 2),
                "diffusivity_alpha": round(alpha, 3),
                "flux_left": round(float(-alpha * (T[1] - T[0]) / (xs[1] - xs[0])), 2),
            },
        }

    # 2D Heat Diffusion on square plate using explicit finite differences for time steps
    nx, ny = 36, 36
    xs = np.linspace(0.0, 1.0, nx)
    ys = np.linspace(0.0, 1.0, ny)
    dx = xs[1] - xs[0]
    T = np.full((ny, nx), 22.0, dtype=float)
    X, Y = np.meshgrid(xs, ys)
    # Central hot pulse + hot boundary edge
    T += 75.0 * np.exp(-42.0 * ((X - 0.5) ** 2 + (Y - 0.5) ** 2))
    T[:, 0] = t_left
    T[:, -1] = t_right
    T[0, :] = 0.5 * (t_left + t_right)
    T[-1, :] = 0.5 * (t_left + t_right)

    dt_max = 0.2 * (dx**2) / alpha
    steps = min(140, max(1, int((t_val * 0.12) / dt_max)))
    dt = min(dt_max, (t_val * 0.12) / steps) if steps > 0 else dt_max
    r = alpha * dt / (dx**2)
    for _ in range(steps):
        T_inner = T[1:-1, 1:-1] + r * (
            T[1:-1, 2:] + T[1:-1, :-2] + T[2:, 1:-1] + T[:-2, 1:-1] - 4.0 * T[1:-1, 1:-1]
        )
        T[1:-1, 1:-1] = T_inner

    mid_row = T[ny // 2, :]
    return {
        "mode": "physics_heat_2d",
        "t": round(t_val, 3),
        "latex": "\\frac{\\partial T}{\\partial t} = \\alpha \\left(\\frac{\\partial^2 T}{\\partial x^2} + \\frac{\\partial^2 T}{\\partial y^2}\\right)",
        "x": [round(float(v), 4) for v in xs],
        "y": [round(float(v), 4) for v in ys],
        "z": [[round(float(val), 2) for val in row] for row in T],
        "cross_section": [round(float(v), 2) for v in mid_row],
        "metrics": {
            "max_temp_C": round(float(np.max(T)), 2),
            "min_temp_C": round(float(np.min(T)), 2),
            "center_temp_C": round(float(T[ny // 2, nx // 2]), 2),
            "mean_temp_C": round(float(np.mean(T)), 2),
            "diffusivity_alpha": round(alpha, 3),
        },
    }


def compute_electric_circuit(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    circuit_mode = str(params.get("circuit_mode", "rlc_transient"))
    R = max(0.5, min(200.0, float(params.get("resistance", 18.0))))
    L_mh = max(1.0, min(250.0, float(params.get("inductance_mh", 45.0))))
    C_uf = max(1.0, min(500.0, float(params.get("capacitance_uf", 60.0))))
    V_in = max(1.0, min(24.0, float(params.get("voltage", 12.0))))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    L = L_mh * 1e-3
    C = C_uf * 1e-6

    if circuit_mode == "rc_transient":
        tau = R * C
        t_end = max(0.01, 5.0 * tau)
        ts = np.linspace(0.0, t_end, 220)
        vc = V_in * (1.0 - np.exp(-ts / tau))
        current_ma = (V_in / R) * np.exp(-ts / tau) * 1000.0
        return {
            "mode": "physics_circuit",
            "circuit_mode": "rc_transient",
            "t": round(t_val, 3),
            "latex": f"RC\\frac{{dV_C}}{{dt}} + V_C = V_s,\\; \\tau = RC = {tau*1000:.2f}\\,\\text{{ms}}",
            "x": [round(float(t0 * 1000.0), 4) for t0 in ts],  # ms
            "y": [round(float(v), 4) for v in vc],
            "dy": [round(float(i0), 4) for i0 in current_ma],
            "metrics": {
                "time_constant_ms": round(tau * 1000.0, 3),
                "initial_current_mA": round((V_in / R) * 1000.0, 2),
                "stored_energy_mJ": round(0.5 * C * (V_in**2) * 1000.0, 4),
                "final_voltage_V": round(V_in, 2),
            },
        }

    if circuit_mode == "rlc_ac":
        f0 = 1.0 / (2.0 * math.pi * math.sqrt(L * C))
        freqs = np.linspace(max(10.0, f0 * 0.15), f0 * 2.5, 240)
        omega = 2.0 * np.pi * freqs
        reactance = omega * L - 1.0 / (omega * C)
        Z = np.sqrt(R**2 + reactance**2)
        current_amp_ma = (V_in / Z) * 1000.0
        phase_deg = np.degrees(np.arctan2(reactance, R))
        q_factor = (1.0 / R) * math.sqrt(L / C)
        return {
            "mode": "physics_circuit",
            "circuit_mode": "rlc_ac",
            "latex": f"Z(\\omega) = \\sqrt{{R^2 + (\\omega L - \\tfrac{{1}}{{\\omega C}})^2}},\\; f_0 = {f0:.1f}\\,\\text{{Hz}}",
            "x": [round(float(f), 2) for f in freqs],
            "y": [round(float(i), 3) for i in current_amp_ma],
            "dy": [round(float(p), 2) for p in phase_deg],
            "metrics": {
                "resonant_freq_Hz": round(f0, 2),
                "quality_factor_Q": round(q_factor, 3),
                "peak_current_mA": round((V_in / R) * 1000.0, 2),
                "bandwidth_Hz": round(f0 / max(0.01, q_factor), 2),
            },
        }

    # RLC Transient ODE solved with SciPy solve_ivp
    omega0 = 1.0 / math.sqrt(L * C)
    zeta = (R / 2.0) * math.sqrt(C / L)
    t_end = max(0.008, min(0.12, 12.0 / omega0 + 4.0 * (2.0 * L / R)))

    def rlc_rhs(_t: float, s: List[float]) -> List[float]:
        vc, i_curr = s
        dvc = i_curr / C
        di = (V_in - R * i_curr - vc) / L
        return [dvc, di]

    ts = np.linspace(0.0, t_end, 240)
    sol = solve_ivp(rlc_rhs, (0.0, t_end), [0.0, 0.0], t_eval=ts, method="DOP853", rtol=1e-7, atol=1e-9)
    vc = sol.y[0]
    i_ma = sol.y[1] * 1000.0
    regime = "Underdamped" if zeta < 0.98 else ("Critically Damped" if zeta <= 1.02 else "Overdamped")

    return {
        "mode": "physics_circuit",
        "circuit_mode": "rlc_transient",
        "t": round(t_val, 3),
        "latex": f"L\\ddot{{q}} + R\\dot{{q}} + \\frac{{q}}{{C}} = V_s,\\; \\zeta = {zeta:.3f}\\; ({regime})",
        "x": [round(float(t0 * 1000.0), 4) for t0 in ts],
        "y": [round(float(v), 4) for v in vc],
        "dy": [round(float(i0), 4) for i0 in i_ma],
        "metrics": {
            "damping_ratio_zeta": round(zeta, 4),
            "regime": regime,
            "natural_freq_Hz": round(omega0 / (2.0 * math.pi), 2),
            "peak_overshoot_V": round(float(np.max(vc)), 3),
            "peak_current_mA": round(float(np.max(np.abs(i_ma))), 2),
        },
    }


def compute_relativity(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    beta = max(-0.95, min(0.95, float(params.get("beta", 0.6))))
    proper_time = max(0.5, min(4.0, float(params.get("proper_time", 2.0))))
    rest_length = max(0.5, min(4.0, float(params.get("rest_length", 2.0))))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    gamma = 1.0 / math.sqrt(max(1e-6, 1.0 - beta**2))
    dilated_dt = gamma * proper_time
    contracted_len = rest_length / gamma
    doppler = math.sqrt((1.0 + beta) / max(1e-6, 1.0 - beta))

    span = 5.0
    # Boosted axes ct' (x = beta * ct) and x' (ct = beta * x)
    ct_axis = [[-span * beta, -span], [span * beta, span]]
    x_axis = [[-span, -span * beta], [span, span * beta]]
    # Hyperbola ct^2 - x^2 = tau^2
    xs = np.linspace(-4.0, 4.0, 120)
    hyp_ct = np.sqrt(proper_time**2 + xs**2)
    # Moving spaceship front & back worldlines
    worldline_back = [[round(beta * ct - contracted_len * 0.5, 3), round(ct, 3)] for ct in [-span, span]]
    worldline_front = [[round(beta * ct + contracted_len * 0.5, 3), round(ct, 3)] for ct in [-span, span]]

    # Event on moving clock at proper time tau
    ev_x = gamma * beta * proper_time
    ev_ct = gamma * proper_time
    pulse_ct = (t_val * 0.8) % span

    return {
        "mode": "physics_relativity",
        "t": round(t_val, 3),
        "latex": f"\\gamma = \\frac{{1}}{{\\sqrt{{1-\\beta^2}}}} = {gamma:.3f},\\; \\Delta t = \\gamma\\Delta\\tau,\\; L = L_0/\\gamma",
        "beta": round(beta, 3),
        "gamma": round(gamma, 4),
        "ct_prime_axis": ct_axis,
        "x_prime_axis": x_axis,
        "hyperbola": [[round(float(x0), 3), round(float(c0), 3)] for x0, c0 in zip(xs, hyp_ct)],
        "worldlines": [worldline_back, worldline_front],
        "event": [round(ev_x, 3), round(ev_ct, 3)],
        "pulse_ct": round(pulse_ct, 3),
        "bounds": {"x_min": -span, "x_max": span, "y_min": -span, "y_max": span},
        "metrics": {
            "velocity_beta_c": round(beta, 3),
            "lorentz_gamma": round(gamma, 4),
            "dilated_time_dt": round(dilated_dt, 3),
            "contracted_length": round(contracted_len, 3),
            "relativistic_doppler": round(doppler, 3),
        },
    }


def compute_sound_waves(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    sound_mode = str(params.get("sound_mode", "doppler"))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    if sound_mode == "resonance":
        n_harm = int(max(1, min(7, float(params.get("harmonic", 3)))))
        pipe_type = str(params.get("pipe_type", "open_open"))
        length_m = max(0.2, min(3.0, float(params.get("pipe_length", 1.0))))
        c_sound = 343.0
        xs = np.linspace(0.0, length_m, 200)
        if pipe_type == "open_closed":
            eff_n = 2 * n_harm - 1
            k_wave = eff_n * math.pi / (2.0 * length_m)
            freq_hz = eff_n * c_sound / (4.0 * length_m)
            disp = np.sin(k_wave * xs) * math.cos(2.0 * math.pi * t_val * 1.4)
            env = np.abs(np.sin(k_wave * xs))
        else:
            k_wave = n_harm * math.pi / length_m
            freq_hz = n_harm * c_sound / (2.0 * length_m)
            disp = np.cos(k_wave * xs) * math.cos(2.0 * math.pi * t_val * 1.4)
            env = np.abs(np.cos(k_wave * xs))

        return {
            "mode": "physics_sound_resonance",
            "t": round(t_val, 3),
            "latex": f"f_{n_harm} = {freq_hz:.1f}\\,\\text{{Hz}},\\; \\lambda = {c_sound/freq_hz:.3f}\\,\\text{{m}}",
            "x": [round(float(v), 4) for v in xs],
            "y": [round(float(v), 4) for v in disp],
            "dy": [round(float(v), 4) for v in env],
            "metrics": {
                "harmonic_n": n_harm,
                "frequency_Hz": round(freq_hz, 2),
                "wavelength_m": round(c_sound / freq_hz, 3),
                "speed_of_sound": 343.0,
                "pipe_length_m": round(length_m, 2),
            },
        }

    # Moving Doppler acoustic wavefronts & Mach cone
    mach = max(0.0, min(1.8, float(params.get("mach", 0.75))))
    f_emit = max(100.0, min(1000.0, float(params.get("emit_freq", 440.0))))
    c_wave = 2.4
    v_src = mach * c_wave
    cur_t = max(0.4, (t_val % 6.0) + 1.8)
    sx = -3.0 + v_src * (cur_t - 1.8)
    if sx > 4.2:
        sx = -3.0 + ((sx + 3.0) % 7.2)

    wavefronts = []
    n_rings = 14
    dt_emit = 0.28
    for i in range(n_rings):
        age = (i + 1) * dt_emit
        emit_x = sx - v_src * age
        radius = c_wave * age
        wavefronts.append({"cx": round(emit_x, 3), "cy": 0.0, "r": round(radius, 3)})

    f_approach = f_emit / max(0.05, 1.0 - mach) if mach < 1.0 else float("inf")
    f_recede = f_emit / (1.0 + mach)
    mach_angle_deg = math.degrees(math.asin(1.0 / mach)) if mach > 1.0 else None

    return {
        "mode": "physics_doppler",
        "t": round(t_val, 3),
        "latex": f"f' = f_0 \\frac{{c}}{{c \\mp v_s}},\\; M = \\frac{{v_s}}{{c}} = {mach:.2f}",
        "source": [round(sx, 3), 0.0],
        "mach": round(mach, 3),
        "wavefronts": wavefronts,
        "bounds": {"x_min": -6.0, "x_max": 6.0, "y_min": -4.5, "y_max": 4.5},
        "metrics": {
            "mach_number": round(mach, 2),
            "emitted_Hz": round(f_emit, 1),
            "approaching_Hz": round(f_approach, 1) if math.isfinite(f_approach) else "Shockwave (M≥1)",
            "receding_Hz": round(f_recede, 1),
            "mach_cone_deg": round(mach_angle_deg, 1) if mach_angle_deg is not None else "Subsonic",
        },
    }
